/**
 * Pastille de l'onglet « Commandes » (ADR-111) : seuls les statuts et les notifications enregistrés par le
 * serveur comptent, une commande compte une fois, un nombre illisible n'est jamais un zéro, et le tableau de
 * bord du revendeur ne porte plus de pastille. Aucun réseau, aucun module natif.
 */
import "./helpers/aliases.mjs";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { fakeDb, memorySecureStore } from "./helpers/fakeSupabase.mjs";

const d = await import("../src/domain/orderChanges.ts");
const { ORDER_NOTIFICATION_TYPES } = await import("../src/domain/notifications.ts");
const { ORDER_STATUS_LABELS } = await import("../src/domain/status.ts");
const { createOrderChangesStore } = await import("../src/orders/orderChangesStore.ts");
const { createChunkedSecureStorage } = await import("../src/services/supabase/sessionStorage.ts");
const orders = await import("../src/services/supabase/orders.ts");
const gate = await import("../src/services/supabase/writeGate.ts");
const read = (path) => readFileSync(new URL(path, import.meta.url), "utf8").replace(/\r\n/g, "\n");

const USER = "00000000-0000-4000-8000-0000000000c1";
const order = (id, status, day = 10) => ({ id, status, createdAt: `2026-12-${day}T08:00:00.000000+00:00` });
const notice = (id, orderId, type = "DATE_ARRIVEE_MODIFIEE", isRead = false) => ({ id, type, orderId, read: isRead });
const news = (list, notices = []) => ({ orders: list, notices });
/** Déroule des lectures successives, comme l'application ; rend la mémoire et les changements. */
const follow = (...readings) => {
  let seen = null;
  for (const reading of readings) seen = d.rememberOrders(seen, reading);
  return { seen, changes: d.orderChanges(readings.at(-1), seen) };
};
const texts = (changes) => changes.map((c) => `${c.orderId} : ${d.orderChangeText(c)}`);

// ─── Règles ──────────────────────────────────────────────────────────────────

test("première utilisation : l'état présent sert de départ ; seules les notifications non lues sont nouvelles", () => {
  const start = news([order("a", "ready"), order("b", "delivered")], [notice("n1", "a"), notice("n2", "b", "COMMANDE_LIVREE", true)]);
  assert.deepEqual(texts(follow(start).changes), ["a : Date d'arrivée modifiée"]);
  assert.deepEqual(follow(news([])).changes, []);
});

test("chaque étape enregistrée par Radiza est signalée, avec le libellé du Web", () => {
  const steps = [["pending", "confirmed"], ["confirmed", "preparing"], ["preparing", "ready"], ["ready", "delivered"], ["pending", "cancelled"], ["confirmed", "cancelled"]];
  for (const [from, to] of steps) {
    const { changes } = follow(news([order("a", from)]), news([order("a", to)]));
    assert.deepEqual(changes, [{ orderId: "a", status: to, notices: [] }], `${from} → ${to}`);
    assert.equal(d.orderChangeText(changes[0]), ORDER_STATUS_LABELS[to].label);
  }
  // Plusieurs étapes entre deux lectures : une seule commande, son dernier statut.
  assert.deepEqual(follow(news([order("a", "pending")]), news([order("a", "ready")])).changes.map((c) => c.status), ["ready"]);
});

test("rien n'est inventé : même statut, lecture en retard, statut inconnu, notification sans commande", () => {
  for (const to of ["ready", "preparing", "pending"]) {
    assert.deepEqual(follow(news([order("a", "ready")]), news([order("a", to)])).changes, [], to);
  }
  // Une lecture en retard n'efface pas non plus un changement : il revient à la lecture suivante.
  assert.equal(follow(news([order("a", "pending")]), news([order("a", "ready")]), news([order("a", "pending")]), news([order("a", "ready")])).changes.length, 1);
  assert.deepEqual(follow(news([order("a", "pending")], [notice("n1", "inconnue")])).changes, []);
  assert.deepEqual(orders.toOrderNews([{ id: "a", status: "etat_futur", created_at: "2026-12-10" }, { status: "ready" }], [{ id: "n", type: "X" }]), {
    orders: [{ id: "a", status: "pending", createdAt: "2026-12-10" }], notices: [],
  });
});

test("nouvelle commande : rien à signaler en attente ; signalée si elle a déjà avancé", () => {
  const before = news([order("a", "pending", 10)]);
  assert.deepEqual(follow(before, news([order("b", "pending", 12), order("a", "pending", 10)])).changes, []);
  assert.deepEqual(texts(follow(before, news([order("b", "confirmed", 12), order("a", "pending", 10)])).changes), ["b : Confirmée par la société"]);
  assert.deepEqual(texts(follow(news([]), news([order("b", "confirmed", 12)])).changes), ["b : Confirmée par la société"], "toute première commande");
});

test("une commande compte une fois ; une notification lue sur la page des notifications ne compte plus", () => {
  const before = news([order("a", "ready"), order("b", "pending", 9)]);
  const delivered = [order("a", "delivered"), order("b", "confirmed", 9)];
  const all = follow(before, news(delivered, [notice("n1", "a"), notice("n2", "a", "COMMANDE_LIVREE"), notice("n3", "a", "DESTINATION_FERMEE")]));
  assert.deepEqual(texts(all.changes), [
    "a : Livrée / Réceptionnée • Date d'arrivée modifiée • Offre fermée aux nouvelles commandes",
    "b : Confirmée par la société",
  ]);
  // Livraison lue ailleurs (page des notifications, Web, autre téléphone) : plus nouvelle ici non plus.
  assert.deepEqual(texts(follow(before, news(delivered, [notice("n2", "a", "COMMANDE_LIVREE", true)])).changes), ["b : Confirmée par la société"]);
});

test("vue : la commande ouverte, ou toutes ; une commande terminée et vue ne revient jamais", () => {
  const last = news([order("a", "delivered"), order("b", "confirmed", 9)], [notice("n1", "a"), notice("n2", "b")]);
  const { seen } = follow(news([order("a", "ready"), order("b", "pending", 9)]), last);
  const opened = d.rememberOrders(d.seeOrder(seen, last, "a", "delivered"), last);
  assert.deepEqual(texts(d.orderChanges(last, opened)), ["b : Confirmée par la société • Date d'arrivée modifiée"]);
  assert.equal(opened.status.a, undefined, "terminée et vue : oubliée");
  assert.deepEqual(d.orderChanges(last, d.rememberOrders(opened, last)).length, 1, "stable d'une lecture à l'autre");
  const all = d.rememberOrders(d.seeAllOrders(seen, last), last);
  assert.deepEqual(d.orderChanges(last, all), []);
  // Fiche affichée avec un statut plus récent que la dernière lecture : la suivante ne signale rien.
  const ahead = d.seeOrder(all, last, "b", "ready");
  assert.deepEqual(d.orderChanges(news([order("b", "ready", 9)]), ahead), []);
  // Nouvelle notification après l'ouverture : de nouveau signalée.
  assert.equal(d.orderChanges(news([order("b", "confirmed", 9)], [notice("n9", "b")]), all).length, 1);
});

test("mémoire illisible : ignorée, jamais une erreur", () => {
  const { seen } = follow(news([order("a", "ready")], [notice("n1", "a")]));
  assert.deepEqual(d.parseSeenOrders(JSON.stringify(seen)), seen);
  for (const raw of [null, "", "{", "null", "4", "[]", '{"until":3,"status":{},"notices":[]}', '{"until":"","status":null,"notices":[]}', '{"until":"","status":{}}']) {
    assert.equal(d.parseSeenOrders(raw), null, String(raw));
  }
  assert.deepEqual(d.parseSeenOrders('{"until":"x","status":{"a":"ready","b":"toString","c":4},"notices":["n",5]}'), { until: "x", status: { a: "ready" }, notices: ["n"] });
});

test("onglet lu à voix haute : nombre réel, illisible, ou rien", () => {
  assert.deepEqual([undefined, 0, null, 1, 3].map(d.ordersTabLabel), [
    "Commandes", "Commandes", "Commandes, changements indisponibles", "Commandes, 1 commande a changé", "Commandes, 3 commandes ont changé",
  ]);
});

// ─── Lecture du serveur ──────────────────────────────────────────────────────

const session = { data: { session: { user: { id: USER, email: "compte@essai.invalid" } } }, error: null };
const network = { data: null, error: { message: "TypeError: Network request failed" } };

test("lecture : commandes et notifications de commande du seul revendeur connecté, sans écriture", async () => {
  const f = fakeDb({ auth: { getSession: session }, responses: {
    orders: [{ data: [{ id: "a", status: "ready", created_at: "2026-12-10" }], error: null }],
    notifications: [{ data: [{ id: "n1", type: "COMMANDE_LIVREE", related_entity_id: "a", read_at: null }], error: null }],
  } });
  // Verrou de la production : tout y passe, car rien n'est écrit.
  const service = orders.createSupabaseOrderService(gate.createWriteGatedClient(f.client, gate.WRITE_POLICY_BY_APP.production));
  assert.deepEqual(await service.readNews(), { ok: true, data: news([{ id: "a", status: "ready", createdAt: "2026-12-10" }], [notice("n1", "a", "COMMANDE_LIVREE")]) });
  const ops = (key) => f.calls.find((c) => c.key === key).ops.slice(1).map((op) => op.filter((value) => value !== undefined));
  assert.deepEqual(ops("orders"), [["select", "id, status, created_at"], ["eq", "reseller_id", USER], ["order", "created_at", { ascending: false }], ["limit", orders.ORDER_NEWS_LIMIT]]);
  assert.deepEqual(ops("notifications"), [["select", "id, type, related_entity_id, read_at"], ["eq", "user_id", USER], ["in", "type", ORDER_NOTIFICATION_TYPES], ["order", "created_at", { ascending: false }], ["limit", orders.ORDER_NEWS_LIMIT]]);
});

test("lecture : une moitié illisible suffit à dire « illisible » ; sans session, aucune requête", async () => {
  const ok = { data: [], error: null };
  for (const responses of [{ orders: [network], notifications: [ok] }, { orders: [ok], notifications: [network] }]) {
    const f = fakeDb({ auth: { getSession: session }, responses });
    assert.equal((await orders.createSupabaseOrderService(f.client).readNews()).error.code, "NETWORK");
  }
  const f = fakeDb();
  assert.equal((await orders.createSupabaseOrderService(f.client).readNews()).error.code, "UNAUTHENTICATED");
  assert.equal(f.calls.length, 0);
});

// ─── Suivi pendant l'utilisation ─────────────────────────────────────────────

const memory = (secure, account = USER) => {
  const storage = createChunkedSecureStorage(secure);
  const key = `radiza.commandes.vues.${account}`;
  return { load: () => storage.getItem(key), save: (value) => storage.setItem(key, value) };
};
const server = (first) => {
  const s = { answer: { ok: true, data: first }, reads: 0, read: async () => (s.reads++, s.answer), says: (next) => void (s.answer = { ok: true, data: next }) };
  return s;
};
const settle = () => new Promise((resolve) => setImmediate(resolve));
const count = (store) => store.getState().changes?.length ?? store.getState().changes;

test("suivi : gardé d'un lancement à l'autre, séparé d'un compte à l'autre", async () => {
  const secure = memorySecureStore();
  const s = server(news([order("a", "pending")]));
  const first = createOrderChangesStore(s.read, memory(secure));
  assert.equal(count(first), undefined, "rien d'annoncé avant la lecture");
  first.start();
  await first.refresh();
  assert.equal(count(first), 0);
  s.says(news([order("a", "confirmed")]));
  // Application fermée puis rouverte : le changement attend toujours d'être vu.
  await settle();
  const second = createOrderChangesStore(s.read, memory(secure));
  second.start();
  await second.refresh();
  assert.equal(count(second), 1);
  second.viewed("a", "confirmed");
  assert.equal(count(second), 0);
  await settle();
  const third = createOrderChangesStore(s.read, memory(secure));
  third.start();
  await third.refresh();
  assert.equal(count(third), 0, "vu : ne revient pas au lancement suivant");
  // Autre compte sur le même téléphone : son propre point de départ.
  const other = createOrderChangesStore(server(news([order("z", "ready")])).read, memory(secure, "autre-compte"));
  other.start();
  await other.refresh();
  assert.equal(count(other), 0);
});

test("suivi : panne au départ → « ? » ; panne plus tard → dernier nombre connu ; retour du réseau → nombre réel", async () => {
  const s = server(news([order("a", "pending")]));
  s.answer = { ok: false, error: { code: "NETWORK", message: "" } };
  const store = createOrderChangesStore(s.read, memory(memorySecureStore()));
  store.start();
  await store.refresh();
  assert.equal(count(store), null);
  s.says(news([order("a", "pending")], [notice("n1", "a")]));
  await store.refresh();
  assert.equal(count(store), 1);
  s.answer = { ok: false, error: { code: "NETWORK", message: "" } };
  await store.refresh();
  assert.equal(count(store), 1);
});

test("suivi : fiche ouverte avant la première lecture (notification touchée, application fermée)", async () => {
  const secure = memorySecureStore();
  await memory(secure).save(JSON.stringify({ until: order("a", "pending").createdAt, status: { a: "ready" }, notices: [] }));
  const s = server(news([order("a", "delivered")], [notice("n1", "a", "COMMANDE_LIVREE")]));
  const store = createOrderChangesStore(s.read, memory(secure));
  store.start();
  store.viewed("a", "delivered");
  await store.refresh();
  assert.equal(count(store), 0);
});

test("suivi : les écrans ne sont relus que si le serveur a enregistré autre chose", async () => {
  const s = server(news([order("a", "pending")]));
  const store = createOrderChangesStore(s.read, memory(memorySecureStore()));
  store.start();
  await store.refresh();
  await store.refresh();
  store.viewed("a", "pending");
  assert.equal(store.getState().revision, 0);
  s.says(news([order("a", "confirmed")]));
  await store.refresh();
  assert.equal(store.getState().revision, 1);
  s.says(news([order("a", "confirmed")], [notice("n1", "a")]));
  await store.refresh();
  assert.equal(store.getState().revision, 2, "date d'arrivée modifiée : la fiche ouverte est relue");
  store.viewedAll();
  assert.deepEqual([count(store), store.getState().revision], [0, 2]);
});

test("suivi : une lecture à la fois, et une de plus si elle est demandée entre-temps", async () => {
  const s = server(news([]));
  const store = createOrderChangesStore(s.read, memory(memorySecureStore()));
  await store.refresh();
  assert.equal(s.reads, 0, "arrêté : aucune requête");
  store.start();
  await Promise.all([store.refresh(), store.refresh(), store.refresh()]);
  await settle();
  await settle();
  assert.equal(s.reads, 2);
});

test("suivi : déconnexion pendant la lecture, ou stockage en panne : rien d'enregistré, rien de cassé", async () => {
  const secure = memorySecureStore();
  const store = createOrderChangesStore(server(news([order("a", "ready")])).read, memory(secure));
  const stop = store.start();
  const reading = store.refresh();
  stop();
  await reading;
  assert.deepEqual([count(store), secure.map.size], [undefined, 0]);
  const failing = { load: async () => { throw new Error("coffre"); }, save: async () => { throw new Error("coffre"); } };
  const s = server(news([order("a", "pending")]));
  const other = createOrderChangesStore(s.read, failing);
  other.start();
  await other.refresh();
  s.says(news([order("a", "confirmed")]));
  await other.refresh();
  assert.equal(count(other), 1);
});

// ─── Branchement ─────────────────────────────────────────────────────────────

test("barre du bas : une seule pastille, sur « Commandes » ; suivi réservé à l'espace Revendeur", () => {
  const tabs = read("../app/reseller/(tabs)/_layout.tsx");
  assert.equal(tabs.match(/tabBadge\(count\)/g).length, 1);
  assert.match(tabs, /name="orders"\s+options=\{\{[^]*?tabBarAccessibilityLabel: ordersTabLabel\(count\),\s+\.\.\.tabBadge\(count\),/);
  assert.match(read("../app/reseller/_layout.tsx"), /<SpaceGuard space="reseller">\s*<OrderChangesProvider>/);
  assert.doesNotMatch(read("../app/company/_layout.tsx") + read("../app/company/(tabs)/_layout.tsx"), /OrderChanges|tabBadge/);
  const badge = read("../src/navigation/tabBadge.ts");
  assert.match(badge, /if \(count === null\) return \{ tabBarBadge: "\?"/, "illisible : jamais un zéro");
});

test("tableau de bord du revendeur : ni raccourcis, ni « À suivre », ni pastille ; le reste est conservé", () => {
  const home = read("../app/reseller/(tabs)/index.tsx");
  assert.doesNotMatch(home, /<Shortcuts|FollowUp|useUnreadNotifications|badge/);
  assert.doesNotMatch(read("../src/components/reseller/HomeHeader.tsx"), /count=/);
  // Photo et salutation, recherche, bannières, catégories, productions et leurs filtres, campagnes, avantages.
  for (const part of ["<HomeHeader ", "<SearchField", "<BannerCarousel ", "<CategoryScroller ", "<ProductionCard ", "<FilterBar<FeedCycleFilter>", "<CampaignsShortcut ", '<AdvantagesCard accountType="reseller"']) {
    assert.ok(home.includes(part), part);
  }
  // La cloche de la société garde son nombre, et « Plus » celui des notifications non lues.
  assert.match(read("../src/components/company/DashboardOverview.tsx"), /<NotificationBell count=\{unreadCount\}/);
  assert.match(read("../src/navigation/MoreMenu.tsx"), /useUnreadNotifications\(\)/);
});

test("liste et fiche : changement nommé sur la carte, vu à l'ouverture ; page des notifications inchangée", () => {
  assert.match(read("../src/components/reseller/OrderCard.tsx"), /useOrderChangeText\(order\.id\)[^]*Nouveau : \{change\}/);
  assert.match(read("../app/reseller/(tabs)/orders.tsx"), /label="Tout marquer comme vu"[^]*onPress=\{changes\.viewedAll\}/);
  assert.match(read("../app/reseller/orders/[id].tsx"), /useReloadOnFocus\(reload, revision\);\s*useOrderViewed\(state\.status === "success" \? state\.data : null\);/);
  assert.doesNotMatch(read("../app/reseller/notifications.tsx"), /OrderChanges|useOrder/);
  assert.doesNotMatch(read("../src/orders/orderChangesStore.ts") + read("../src/orders/OrderChangesProvider.tsx"), /markRead|markAllRead|\.update\(|\.rpc\(/);
});
