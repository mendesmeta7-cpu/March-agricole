// Porte G2 (validée par le propriétaire le 2026-12-12) : première connexion contrôlée, comptes et
// données de test existants, « ne crée pas de nouveaux comptes ni de nouvelles données de production ».
// Verrou des écritures (src/services/supabase/writeGate.ts) : lectures transmises, écritures refusées
// sur le téléphone avant tout envoi. Double du client (helpers/fakeSupabase.mjs) : aucun réseau.
// Valeurs d'essai seulement (identifiants 00000000-…, adresses en .invalid) : elles ne sortent pas
// des tests (Règle 2).
import "./helpers/aliases.mjs";
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { fakeDb } from "./helpers/fakeSupabase.mjs";

const gate = await import("../src/services/supabase/writeGate.ts");
const errors = await import("../src/services/supabase/errors.ts");
const supa = await import("../src/services/supabase/index.ts");

const read = (rel) => readFileSync(fileURLToPath(new URL(rel, import.meta.url)), "utf8");
const SERVICES_DIR = new URL("../src/services/supabase/", import.meta.url);
const serviceFiles = readdirSync(SERVICES_DIR).filter((f) => f.endsWith(".ts"));

const USER = "00000000-0000-4000-8000-0000000000f1";
const COMPANY = "00000000-0000-4000-8000-0000000000c1";
const DEMAND = "00000000-0000-4000-8000-0000000000d1";
const PRODUCTION = "00000000-0000-4000-8000-0000000000a1";
const session = { data: { session: { user: { id: USER, email: "compte@essai.invalid" } } }, error: null };
const many = (response, n = 6) => Array.from({ length: n }, () => response);
const WRITE_OPS = new Set(["insert", "update", "upsert", "delete"]);

/** Écritures parvenues au client sous-jacent (opérations d'écriture ou fonctions hors lecture). */
function writesReached(f) {
  const reads = new Set(gate.READ_ONLY_RPCS.map((n) => `rpc:${n}`));
  return f.calls.filter((c) => (c.key.startsWith("rpc:") && !reads.has(c.key)) || c.ops.some(([op]) => WRITE_OPS.has(op)));
}

function assertLocked(result, label) {
  assert.equal(result.ok, false, `${label} : refusé`);
  assert.equal(result.error.code, "NOT_CONNECTED", `${label} : code`);
  assert.equal(result.error.message, errors.READ_ONLY_MESSAGE, `${label} : message`);
}

const config = { url: "https://exemple-essai.supabase.co", anonKey: "sb_publishable_essai", webUrl: "https://web-essai.example" };
function gatedServices(f, policy = gate.WRITE_POLICY_BY_APP.production) {
  return supa.createSupabaseServices(gate.createWriteGatedClient(f.client, policy), {
    config,
    contracts: supa.MOBILE_ENABLED_CONTRACTS,
    securePkce: true, // le PKCE ne doit pas masquer le verrou : il est supposé disponible ici
  });
}

// ── Politique de la porte G2 ───────────────────────────────────────────────────────────────────
test("porte G2 : politique figée, aucune écriture ouverte (tables, fonctions, création de compte, e-mail)", () => {
  // P6.2 : une ligne par application. Depuis le 2026-12-26, seule la production reste en consultation seule ;
  // la politique de Radiza Essai est contrôlée par tests/supabase-verrou-recette-essai.test.mjs.
  assert.deepEqual(Object.keys(gate.WRITE_POLICY_BY_APP).sort(), ["essai", "production"]);
  assert.ok(Object.isFrozen(gate.WRITE_POLICY_BY_APP));
  const p = gate.WRITE_POLICY_BY_APP.production;
  assert.equal(p, gate.G2_WRITE_POLICY);
  assert.match(p.phase, /^G2/);
  assert.deepEqual([...p.rpc], []);
  assert.deepEqual(Object.keys(p.tables), []);
  assert.deepEqual([...p.auth], []);
  assert.equal(p.storage, undefined);
  assert.equal(gate.opensWrites(p), false);
  assert.ok(Object.isFrozen(p) && Object.isFrozen(p.rpc) && Object.isFrozen(p.tables) && Object.isFrozen(p.auth));
});

test("fonctions de lecture transmises : exactement six, toutes employées par le mobile, aucune écriture dans leur définition", () => {
  // company_local_today (045, MP-1) ajoutée le 2026-12-19 ; la 045 est appliquée en production depuis le 2026-12-21 (P2, ADR-108).
  // auth_user_has_password (AUTH-6, déjà en production) ajoutée le 2026-12-19 : changement du mot de passe.
  // company_demand_trend (050, en production depuis P2) ajoutée par l'ADR-110 : graphique du tableau de bord Société.
  assert.deepEqual([...gate.READ_ONLY_RPCS].sort(), ["auth_user_has_password", "company_demand_trend", "company_local_today", "get_campaigns_available_quantity", "get_productions_campaign_availability", "lookup_order_for_delivery"]);
  const code = serviceFiles.map((f) => read(`../src/services/supabase/${f}`)).join("\n");
  // Migrations appliquées, puis migrations préparées (supabase/pending/, hors retours arrière) : la dernière définition l'emporte.
  const dirs = [new URL("../../supabase/migrations/", import.meta.url), new URL("../../supabase/pending/", import.meta.url)];
  const migrations = dirs.flatMap((dir) => readdirSync(dir).filter((f) => f.endsWith(".sql") && !f.endsWith(".rollback.sql")).sort().map((f) => new URL(f, dir)));
  for (const name of gate.READ_ONLY_RPCS) {
    assert.ok(code.includes(`db.rpc("${name}"`), `${name} : appelée par un service`);
    // Dernière définition versionnée (les migrations sont appliquées dans l'ordre des noms).
    let last = null;
    for (const file of migrations) {
      const sql = readFileSync(file, "utf8");
      const re = new RegExp(`CREATE\\s+(?:OR\\s+REPLACE\\s+)?FUNCTION\\s+(?:public\\.)?${name}\\s*\\(`, "gi");
      let m;
      while ((m = re.exec(sql))) {
        const rest = sql.slice(m.index);
        const tag = rest.match(/AS\s+(\$[a-zA-Z_]*\$)/);
        const open = rest.indexOf(tag[1]);
        const close = rest.indexOf(tag[1], open + tag[1].length);
        last = { file, body: rest.slice(open, close) };
      }
    }
    assert.ok(last, `${name} : définition trouvée dans les migrations`);
    const body = last.body.replace(/--[^\n]*/g, "");
    assert.doesNotMatch(body, /\b(INSERT\s+INTO|UPDATE\s+[a-z_."]+\s+SET|DELETE\s+FROM|TRUNCATE|PERFORM\s+[a-z_.]*notify)/i, `${name} (${last.file}) : aucune écriture`);
  }
});

test("chaque fonction SQL appelée par le mobile est classée : lecture transmise ou écriture verrouillée", () => {
  // Écritures connues (verrouillées par la porte G2). Une nouvelle fonction doit être classée ici
  // ou dans READ_ONLY_RPCS, après lecture de sa définition : aucune n'entre sans examen.
  const KNOWN_WRITE_RPCS = [
    "cancel_account_deletion_request",
    "cancel_demand",
    "cancel_order_and_release_reservation",
    "complete_user_onboarding",
    "confirm_order_delivery",
    "create_campaign_with_destinations",
    "create_custom_product_and_associate",
    "create_general_demand",
    "create_order_from_demand_response",
    "create_order_with_reservation",
    "create_production_demand",
    "notify_reseller_of_demand_response",
    "notify_resellers_on_campaign_opened",
    // ADR-110, migrations 054 et 055 : refus d'une proposition, téléphones à prévenir.
    "refuse_demand_response",
    "register_push_device",
    "reopen_campaign",
    "request_account_deletion",
    "unregister_push_device",
    "update_campaign_with_destinations",
    "update_demand",
    "update_destination_arrival_date",
    "update_order_status",
  ];
  const found = new Set();
  for (const f of serviceFiles) {
    const src = read(`../src/services/supabase/${f}`);
    for (const m of src.matchAll(/\.rpc\(\s*"([a-z_]+)"/g)) found.add(m[1]);
    for (const m of src.matchAll(/callDemandRpc\(\s*db,\s*"([a-z_]+)"/g)) found.add(m[1]);
  }
  const classified = new Set([...gate.READ_ONLY_RPCS, ...KNOWN_WRITE_RPCS]);
  for (const name of found) assert.ok(classified.has(name), `fonction non classée : ${name}`);
  for (const name of KNOWN_WRITE_RPCS) assert.ok(found.has(name), `écriture listée mais plus appelée : ${name}`);
  assert.equal(KNOWN_WRITE_RPCS.filter((n) => gate.READ_ONLY_RPCS.includes(n)).length, 0);
});

// ── Comportement du client verrouillé ────────────────────────────────────────────────────────────
test("client verrouillé : lectures transmises telles quelles ; écritures refusées sans atteindre le client", async () => {
  const f = fakeDb({ responses: { campaigns: [{ data: [{ id: "c-1" }], error: null }], "rpc:get_campaigns_available_quantity": [{ data: [], error: null }] } });
  const db = gate.createWriteGatedClient(f.client, gate.WRITE_POLICY_BY_APP.production);

  const r = await db.from("campaigns").select("id").eq("status", "active").order("created_at").limit(1);
  assert.deepEqual(r, { data: [{ id: "c-1" }], error: null });
  // `select` passe par le verrou (deux arguments), la suite par le constructeur réel, inchangée.
  assert.deepEqual(f.calls[0].ops, [["from", "campaigns"], ["select", "id", undefined], ["eq", "status", "active"], ["order", "created_at"], ["limit", 1]]);
  assert.equal((await db.rpc("get_campaigns_available_quantity", { p_campaign_ids: [] })).error, null);
  const callsAfterReads = f.calls.length;

  const blocked = [
    await db.from("notifications").update({ read_at: "2026-12-12T00:00:00Z" }).eq("id", "n-1").eq("user_id", USER),
    await db.from("orders").insert({ id: "x" }),
    await db.from("demand_responses").insert({ demand_id: DEMAND }).select("id").single(),
    await db.from("demand_responses").update({ status: "refused" }).eq("id", "r-1").select("id").single(),
    await db.from("companies").update({ city: "x" }).eq("id", COMPANY).select("id"),
    await db.from("demands").delete().eq("id", DEMAND),
    await db.rpc("create_order_with_reservation", { p_campaign_id: "c-1" }),
    await db.rpc("notify_resellers_on_campaign_opened", { p_campaign_id: "c-1" }).maybeSingle(),
    await db.rpc("fonction_inconnue"),
  ];
  for (const b of blocked) {
    assert.equal(b.data, null);
    assert.equal(b.error.code, errors.READ_ONLY_CODE);
    assert.equal(b.error.message, errors.READ_ONLY_MESSAGE);
  }
  assert.equal(f.calls.length, callsAfterReads, "aucune écriture n'a atteint le client (pas même un from())");
});

test("client verrouillé : connexion, session et déconnexion transmises ; création de compte et e-mail de réinitialisation refusés", async () => {
  const f = fakeDb({ auth: { signInWithPassword: { data: { user: { id: USER }, session: session.data.session }, error: null } } });
  const db = gate.createWriteGatedClient(f.client, gate.WRITE_POLICY_BY_APP.production);
  await db.auth.getSession();
  await db.auth.getUser();
  await db.auth.signInWithPassword({ email: "compte@essai.invalid", password: "essai-seulement" });
  await db.auth.signOut({ scope: "local" });
  await db.auth.startAutoRefresh();
  await db.auth.stopAutoRefresh();
  const unsubscribe = db.auth.onAuthStateChange(() => undefined);
  assert.equal(f.listenerCount(), 1);
  unsubscribe.data.subscription.unsubscribe();
  const signUp = await db.auth.signUp({ email: "nouveau@essai.invalid", password: "essai-seulement" });
  const reset = await db.auth.resetPasswordForEmail("compte@essai.invalid");
  assert.equal(signUp.error.code, errors.READ_ONLY_CODE);
  assert.deepEqual(signUp.data, { user: null, session: null });
  assert.equal(reset.error.code, errors.READ_ONLY_CODE);
  assert.deepEqual(f.authCalls.map((c) => c[0]), ["getSession", "getUser", "signInWithPassword", "signOut", "startAutoRefresh", "stopAutoRefresh"]);
  assert.deepEqual(f.authCalls[3], ["signOut", { scope: "local" }]);
});

test("politique ouverte par un lot autorisé : seules les écritures listées passent", async () => {
  const policy = { phase: "essai", rpc: ["update_order_status"], tables: { notifications: ["update"] }, auth: ["resetPasswordForEmail"] };
  const f = fakeDb({ responses: { notifications: [{ data: null, error: null }], "rpc:update_order_status": [{ data: "confirmed", error: null }] } });
  const db = gate.createWriteGatedClient(f.client, policy);
  assert.equal((await db.from("notifications").update({ read_at: "x" }).eq("id", "n-1")).error, null);
  assert.equal((await db.rpc("update_order_status", { p_order_id: "o-1", p_new_status: "confirmed" })).data, "confirmed");
  assert.equal((await db.from("notifications").insert({ id: "n-2" })).error.code, errors.READ_ONLY_CODE, "insert non listé");
  assert.equal((await db.from("orders").update({ status: "x" })).error.code, errors.READ_ONLY_CODE, "autre table");
  assert.equal((await db.rpc("confirm_order_delivery", { p_order_id: "o-1" })).error.code, errors.READ_ONLY_CODE, "autre fonction");
  assert.equal((await db.auth.signUp({ email: "a@essai.invalid", password: "essai-seulement" })).error.code, errors.READ_ONLY_CODE);
  await db.auth.resetPasswordForEmail("a@essai.invalid");
  assert.deepEqual(f.authCalls.map((c) => c[0]), ["resetPasswordForEmail"]);
  assert.equal(f.calls.length, 2);
});

test("traduction : le refus du verrou devient NOT_CONNECTED avec son message ; les erreurs du serveur ne changent pas", () => {
  assert.deepEqual(errors.toServiceError({ message: "x", code: errors.READ_ONLY_CODE }, "Repli."), { code: "NOT_CONNECTED", message: errors.READ_ONLY_MESSAGE });
  assert.equal(errors.toServiceError({ message: "permission denied", code: "42501" }, "Repli.").code, "FORBIDDEN");
  assert.equal(errors.toServiceError({ message: "Stock insuffisant.", code: "P0001" }, "Repli.").code, "VALIDATION");
  assert.equal(errors.toServiceError({ message: "Could not find the function", code: "PGRST202" }, "Repli.").code, "UNKNOWN");
  assert.deepEqual([...errors.UNMASKED_CODES].sort(), ["NETWORK", "NOT_CONNECTED", "UNAUTHENTICATED"]);
});

// ── Chaque écriture des services, par le client verrouillé ───────────────────────────────────────
test("services Revendeur : commandes, annulation, commande depuis une proposition, profil, territoire, demandes → verrouillés", async () => {
  const f = fakeDb({ auth: { getSession: session }, responses: {
    profiles: many({ data: { role: "reseller" }, error: null }),
    resellers: many({ data: { id: USER, province_id: "prov-1", city: "Ville d'essai", delivery_address: null }, error: null }),
    demand_responses: many({ data: { proposed_quantity: "7", currency: "CDF" }, error: null }),
    provinces: many({ data: { id: "prov-1", name: "Province d'essai" }, error: null }),
  } });
  const s = gatedServices(f);
  assertLocked(await s.orders.create({ campaignId: "camp-1", quantity: 3, destinationId: null, depotId: null, deliveryCity: "", deliveryAddress: "", notes: "" }), "commande");
  assertLocked(await s.orders.cancel("ord-1", "Motif d'essai"), "annulation");
  assertLocked(await s.orders.createFromProposal({ proposalId: "resp-1", deliveryProvinceId: "prov-1", deliveryCity: "Ville", deliveryAddress: "", notes: "", expectedUnitPrice: 40 }), "commande depuis une proposition");
  assertLocked(await s.profile.updateResellerGeneral({ fullName: "Nom d'essai", phone: "", businessName: "", resellerType: "wholesaler" }), "profil Revendeur");
  assertLocked(await s.profile.updateResellerLocation({ provinceId: "prov-1", city: "", deliveryAddress: "" }), "territoire");
  const demand = { productId: "pr-1", quantity: 2, unit: "tonne", countryId: "co-1", provinceId: "prov-1", city: "", periodStart: "", periodEnd: "", notes: "" };
  assertLocked(await s.demands.createGeneral(demand), "demande générale");
  assertLocked(await s.demands.update(DEMAND, demand), "modification de demande");
  assertLocked(await s.demands.createOnProduction({ productionId: PRODUCTION, quantity: 2, provinceId: "prov-1", city: "", notes: "" }), "demande sur production");
  assertLocked(await s.demands.cancel(DEMAND), "annulation de demande");
  assertLocked(await s.notifications.markRead("n-1"), "notification lue");
  assertLocked(await s.notifications.markAllRead(), "tout marquer comme lu");
  assert.deepEqual(writesReached(f), [], "aucune écriture n'a atteint le client");
  assert.ok(f.calls.some((c) => c.key === "profiles"), "les lectures préalables ont bien eu lieu");
});

test("services Société : statut et livraison des commandes, refus et proposition, profil, campagnes → verrouillés ; lecture QR transmise", async () => {
  const f = fakeDb({ auth: { getSession: session }, responses: {
    company_members: many({ data: { company_id: COMPANY, role: "owner" }, error: null }),
    productions: many({ data: { id: PRODUCTION, product_id: "pr-1", unit: "tonne", company_id: COMPANY }, error: null }),
    demands: many({ data: { id: DEMAND, product_id: "pr-1" }, error: null }),
    campaigns: many({ data: { id: "camp-1", status: "active", production: { status: "harvested" } }, error: null }),
    demand_responses: many({ data: [], error: null }),
    "rpc:lookup_order_for_delivery": [{ data: [], error: null }],
  } });
  const s = gatedServices(f);
  assertLocked(await s.companyOrders.updateStatus("ord-1", "confirmed"), "statut de commande");
  assertLocked(await s.companyOrders.cancel("ord-1"), "annulation Société");
  assertLocked(await s.companyOrders.confirmDelivery("ord-1", ""), "confirmation de livraison");
  assertLocked(await s.marketDemands.refuse(DEMAND), "refus d'une demande");
  assertLocked(await s.marketDemands.propose({ demandId: DEMAND, productionId: PRODUCTION, proposedQuantity: 5, unitPrice: 10, currency: "USD", message: "" }), "proposition");
  assertLocked(await s.profile.updateCompanyProfile({ name: "Société d'essai", description: "", address: "", phone: "", email: "", city: "" }), "profil Société");
  assertLocked(await s.companyCampaigns.setStatus("camp-1", "paused"), "suspension de campagne");
  assertLocked(await s.companyCampaigns.reopen("camp-1", { newEndDate: "", deadlines: [] }), "réouverture");
  assertLocked(await s.companyCampaigns.postponeDestination("dest-1", "2026-12-31", null), "report de date d'arrivée");
  const campaign = { productionId: PRODUCTION, title: "Campagne d'essai", description: "", marketableQuantity: 1, unitPrice: 1, currency: "USD", minOrderQuantity: null, startDate: "2026-12-12", endDate: "2026-12-31", availabilityPeriod: "", status: "draft", destinations: [] };
  assertLocked(await s.companyCampaigns.create(campaign), "création de campagne");
  // Lecture du QR (fonction de lecture) : transmise ; réponse vide = neutre « introuvable ».
  const lookup = await s.companyOrders.lookupForDelivery("CMD-ESSAI-1");
  assert.equal(lookup.ok, false);
  assert.equal(lookup.error.code, "NOT_FOUND");
  assert.ok(f.calls.some((c) => c.key === "rpc:lookup_order_for_delivery"), "fonction de lecture transmise");
  assert.deepEqual(writesReached(f), [], "aucune écriture n'a atteint le client");
});

test("Auth par le client verrouillé : connexion réussie (rôle lu), inscription et mot de passe oublié refusés sans faux succès", async () => {
  const f = fakeDb({
    auth: { getSession: session, signInWithPassword: { data: { user: { id: USER, email: "compte@essai.invalid" }, session: session.data.session }, error: null } },
    responses: { profiles: [{ data: { role: "company", onboarding_status: "completed" }, error: null }] },
  });
  const s = gatedServices(f);
  const signedIn = await s.auth.signInWithPassword({ email: "compte@essai.invalid", password: "essai-seulement" });
  assert.equal(signedIn.ok, true);
  assert.equal(signedIn.data.role, "company");
  assertLocked(await s.auth.signUp({ email: "nouveau@essai.invalid", password: "essai-seulement", fullName: "Nom d'essai", accountType: "reseller", phone: "" }), "inscription");
  assertLocked(await s.auth.requestPasswordReset("compte@essai.invalid"), "mot de passe oublié");
  assert.equal((await s.auth.signOut()).ok, true);
  assert.deepEqual(f.authCalls.map((c) => c[0]), ["signInWithPassword", "signOut"]);
  assert.deepEqual(f.authCalls[1], ["signOut", { scope: "local" }], "déconnexion de cet appareil seulement");
});

// ── Branchement ──────────────────────────────────────────────────────────────────────────────────
test("amorçage : les services ne reçoivent que le client verrouillé ; aucun autre client n'est créé", () => {
  const boot = read("../src/services/supabase/bootstrap.ts");
  assert.match(boot, /const policy = effectiveWritePolicy\(WRITE_POLICY_BY_APP\[identity\.variant\], identity, reading\.config\.url\);/);
  assert.match(boot, /const gated = createWriteGatedClient\(db, policy\);/);
  assert.match(boot, /createSupabaseServices\(gated, \{/);
  assert.doesNotMatch(boot, /createSupabaseServices\(db\b/);
  // Seul bootstrap.ts crée le vrai client et compose les services de l'application.
  const appFiles = [];
  const walk = (dir) => {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      const full = new URL(entry.name + (entry.isDirectory() ? "/" : ""), dir);
      if (entry.isDirectory()) walk(full);
      else if (/\.(ts|tsx)$/.test(entry.name)) appFiles.push(full);
    }
  };
  walk(new URL("../src/", import.meta.url));
  walk(new URL("../app/", import.meta.url));
  for (const file of appFiles) {
    const src = readFileSync(file, "utf8");
    const name = fileURLToPath(file).replace(/\\/g, "/");
    const isBoot = name.endsWith("/services/supabase/bootstrap.ts");
    // Définitions : realClient.ts (client réel) et index.ts (composition) ; appel : bootstrap.ts seulement.
    if (!isBoot && !name.endsWith("/services/supabase/realClient.ts")) {
      assert.doesNotMatch(src, /createRadizaSupabaseClient\(/, `${name} : client réel créé hors de l'amorçage`);
    }
    if (!isBoot && !name.endsWith("/services/supabase/index.ts")) {
      assert.doesNotMatch(src, /createSupabaseServices\(/, `${name} : services composés hors de l'amorçage`);
    }
    if (!name.endsWith("/services/supabase/realClient.ts")) assert.doesNotMatch(src, /from "@supabase\/supabase-js"/, `${name} : supabase-js importé hors de realClient.ts`);
  }
});
