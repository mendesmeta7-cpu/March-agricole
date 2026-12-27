// Notifications du téléphone (ADR-110) : cœur de la fonction Edge « push-notifications »
// (supabase/functions/push-notifications/core.ts), exécuté ici par Node avec un réseau imité. Vérifie
// l'accès par secret, la confidentialité de l'écran verrouillé, les envois par lots, les accusés, les
// nouveaux essais et l'absence de secret dans le code. Ni base, ni Expo, ni réseau.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";

import {
  createPushHandler,
  lockScreenText,
  readEnvironment,
  sameSecret,
  toExpoMessage,
  type ClaimedDelivery,
  type PushEnvironment,
} from "../../supabase/functions/push-notifications/core.ts";

const lire = (chemin: string) => readFileSync(new URL(`../../${chemin}`, import.meta.url), "utf8").replace(/\r\n/g, "\n");

const ENVIRONNEMENT: PushEnvironment = {
  supabaseUrl: "https://essai.invalid",
  serverKey: "sb_secret_essai",
  sharedSecret: "secret-d-essai",
  expoAccessToken: null,
};
const id = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`;
const envoi = (n: number, over: Partial<ClaimedDelivery> = {}): ClaimedDelivery => ({
  delivery_id: id(1000 + n),
  expo_token: `ExponentPushToken[essai-${n}]`,
  channel_id: "radiza-activite-1",
  notification_id: id(n),
  notification_type: "COMMANDE_CREEE",
  related_entity_type: "order",
  related_entity_id: id(5000 + n),
  action_url: `/dashboard/company/orders/${id(5000 + n)}`,
  ...over,
});

interface Appel {
  url: string;
  headers: Record<string, string>;
  body: Record<string, unknown> & unknown[];
}

/** Réseau imité : répond selon l'adresse et garde chaque appel. */
function reseau(reponses: Record<string, (appel: Appel, rang: number) => { status?: number; json?: unknown } | Error>) {
  const appels: Appel[] = [];
  const attentes: number[] = [];
  const fetchFn = async (url: string, init?: RequestInit): Promise<Response> => {
    const appel: Appel = { url, headers: init?.headers as Record<string, string>, body: JSON.parse(String(init?.body)) };
    const rang = appels.filter((a) => a.url === url).length;
    appels.push(appel);
    const cle = Object.keys(reponses).find((k) => url.endsWith(k));
    if (!cle) throw new Error(`appel imprévu : ${url}`);
    const reponse = reponses[cle](appel, rang);
    if (reponse instanceof Error) throw reponse;
    return new Response(reponse.json === undefined ? "" : JSON.stringify(reponse.json), { status: reponse.status ?? 200 });
  };
  const attendre = async (ms: number) => void attentes.push(ms);
  return { appels, attentes, traiter: (env: PushEnvironment | null = ENVIRONNEMENT) => createPushHandler(env, fetchFn, attendre) };
}

const demande = (corps: unknown, secret = "secret-d-essai", method = "POST") =>
  new Request("https://essai.invalid/functions/v1/push-notifications", {
    method,
    headers: { "Content-Type": "application/json", "x-radiza-push-secret": secret },
    ...(method === "POST" ? { body: typeof corps === "string" ? corps : JSON.stringify(corps) } : {}),
  });

// ── Accès ────────────────────────────────────────────────────────────────────
test("accès : sans le secret de la base, rien n'est lu ni envoyé", async () => {
  const r = reseau({});
  const traiter = r.traiter();
  assert.equal((await traiter(demande({ notification_ids: [id(1)] }, ""))).status, 401);
  assert.equal((await traiter(demande({ notification_ids: [id(1)] }, "secret-d-essaj"))).status, 401);
  assert.equal((await traiter(demande(null, "secret-d-essai", "GET"))).status, 405);
  assert.equal((await r.traiter(null)(demande({ receipts: true }))).status, 503, "fonction sans configuration");
  assert.equal((await traiter(demande("{illisible"))).status, 400);
  assert.equal((await traiter(demande({ notification_ids: ["pas-un-identifiant", 4] }))).status, 400);
  assert.equal(r.appels.length, 0);
  assert.equal(await sameSecret("", ""), false, "un secret absent n'ouvre jamais l'accès");
  assert.equal(await sameSecret("a", "a"), true);
});

test("configuration : nouvelle clé du projet, sinon ancienne ; secret partagé obligatoire", () => {
  const lireEnv = (valeurs: Record<string, string>) => readEnvironment((nom) => valeurs[nom]);
  const commun = { SUPABASE_URL: "https://essai.invalid/", RADIZA_PUSH_SECRET: "s" };
  assert.deepEqual(lireEnv({ ...commun, SUPABASE_SECRET_KEYS: '{"default":"sb_secret_1"}', SUPABASE_SERVICE_ROLE_KEY: "ancienne" }), {
    supabaseUrl: "https://essai.invalid", serverKey: "sb_secret_1", sharedSecret: "s", expoAccessToken: null,
  });
  assert.equal(lireEnv({ ...commun, SUPABASE_SECRET_KEYS: "illisible", SUPABASE_SERVICE_ROLE_KEY: "ancienne" })?.serverKey, "ancienne");
  assert.equal(lireEnv({ SUPABASE_URL: "https://essai.invalid", SUPABASE_SERVICE_ROLE_KEY: "x" }), null);
});

// ── Confidentialité ──────────────────────────────────────────────────────────
test("écran verrouillé : textes fixes, sans montant, nom, produit ni quantité", () => {
  const types = [
    "DEMANDE_REPONSE", "DEMANDE_ACCEPTEE", "DEMANDE_REFUSEE", "DEMANDE_GENERALE_RECUE", "DEMANDE_PRODUCTION_RECUE",
    "CAMPAGNE_OUVERTE", "COMMANDE_CREEE", "COMMANDE_LIVREE", "DATE_ARRIVEE_MODIFIEE", "DESTINATION_FERMEE",
  ];
  const defaut = lockScreenText("TYPE_INCONNU");
  for (const type of types) {
    const texte = lockScreenText(type);
    assert.notDeepEqual(texte, defaut, type);
    assert.doesNotMatch(`${texte.title} ${texte.body}`, /\d|\$|USD|CDF|undefined|null/, type);
  }
  // Les types viennent de la base : un type nouveau reste annoncé, sans détail.
  assert.deepEqual(defaut, { title: "Radiza", body: "Vous avez une nouvelle notification." });
  const message = toExpoMessage(envoi(1));
  assert.deepEqual(Object.keys(message).sort(), ["body", "channelId", "data", "priority", "tag", "title", "to", "ttl"]);
  assert.deepEqual(Object.keys(message.data).sort(), ["actionUrl", "notificationId", "relatedEntityId", "relatedEntityType", "type"]);
});

test("types annoncés : tous ceux que les fonctions de la base écrivent, et aucun autre", () => {
  const sql = [
    ...readdirSync(new URL("../../supabase/migrations/", import.meta.url)).map((f) => `supabase/migrations/${f}`),
    ...readdirSync(new URL("../../supabase/pending/", import.meta.url)).map((f) => `supabase/pending/${f}`),
  ].filter((f) => f.endsWith(".sql")).map(lire).join("\n");
  const code = lire("supabase/functions/push-notifications/core.ts");
  const annonces = [...code.matchAll(/^  ([A-Z_]+): \{ title:/gm)].map((m) => m[1]);
  assert.equal(annonces.length, 10);
  for (const type of annonces) assert.ok(sql.includes(`'${type}'`), `${type} : connu de la base`);
});

// ── Envoi ────────────────────────────────────────────────────────────────────
test("envoi : destinataires choisis par la base, lots de 100, chaque résultat enregistré", async () => {
  const reserves = Array.from({ length: 150 }, (_, i) => envoi(i));
  const r = reseau({
    "/rpc/claim_push_deliveries": () => ({ json: reserves }),
    "/push/send": (appel) => ({
      json: { data: appel.body.map((_, i) => (i === 3 ? { status: "error", details: { error: "DeviceNotRegistered" } } : { status: "ok", id: `billet-${i}` })) },
    }),
    "/rpc/record_push_results": () => ({}),
  });
  const reponse = await r.traiter()(demande({ notification_ids: [id(1), id(2)] }));
  assert.equal(reponse.status, 200);
  assert.deepEqual(await reponse.json(), { reserved: 150, sent: 148 });

  const [reservation] = r.appels;
  assert.deepEqual(reservation.body, { p_notification_ids: [id(1), id(2)] } as never);
  assert.equal(reservation.headers.apikey, "sb_secret_essai");
  assert.equal(reservation.headers.Authorization, undefined, "une nouvelle clé ne voyage que dans apikey");
  const lots = r.appels.filter((a) => a.url.endsWith("/push/send"));
  assert.deepEqual(lots.map((l) => l.body.length), [100, 50]);
  for (const lot of lots) assert.equal(lot.headers.Authorization, undefined);
  const resultats = r.appels.filter((a) => a.url.endsWith("/record_push_results")).flatMap((a) => (a.body as { p_results?: unknown }).p_results as Record<string, unknown>[]);
  assert.equal(resultats.length, 150);
  assert.deepEqual(resultats[3], { delivery_id: id(1003), status: "failed", ticket_id: null, error: "DeviceNotRegistered" });
  assert.deepEqual(resultats[4], { delivery_id: id(1004), status: "sent", ticket_id: "billet-4", error: null });
});

test("aucun téléphone à prévenir : Expo n'est pas appelé", async () => {
  const r = reseau({ "/rpc/claim_push_deliveries": () => ({ json: [] }) });
  assert.deepEqual(await (await r.traiter()(demande({ notification_ids: [id(1)] }))).json(), { reserved: 0, sent: 0 });
  assert.equal(r.appels.length, 1);
});

test("Expo saturé ou injoignable : deux nouveaux essais espacés, puis échec noté ; refus net : aucun", async () => {
  const cas: [string, (rang: number) => { status?: number; json?: unknown } | Error, number, string | null][] = [
    ["saturé puis disponible", (rang) => (rang === 0 ? { status: 429, json: {} } : { json: { data: [{ status: "ok", id: "b" }] } }), 2, null],
    ["panne", () => ({ status: 503, json: {} }), 3, "ExpoHttp503"],
    ["réseau coupé", () => new Error("réseau"), 3, "ExpoUnreachable"],
    ["demande refusée", () => ({ status: 400, json: {} }), 1, "ExpoHttp400"],
  ];
  for (const [nom, repondre, essais, erreur] of cas) {
    const r = reseau({
      "/rpc/claim_push_deliveries": () => ({ json: [envoi(1)] }),
      "/push/send": (_, rang) => repondre(rang),
      "/rpc/record_push_results": () => ({}),
    });
    assert.equal((await r.traiter()(demande({ notification_ids: [id(1)] }))).status, 200, nom);
    assert.equal(r.appels.filter((a) => a.url.endsWith("/push/send")).length, essais, nom);
    assert.deepEqual(r.attentes, [1000, 3000].slice(0, essais - 1), nom);
    const [resultat] = (r.appels.at(-1)!.body as unknown as { p_results: { error: string | null }[] }).p_results;
    assert.equal(resultat.error, erreur, nom);
  }
});

test("base indisponible : réponse d'erreur sans détail, aucun jeton dans le journal", async (t) => {
  const journal = t.mock.method(console, "error", () => undefined);
  const r = reseau({ "/rpc/claim_push_deliveries": () => ({ status: 500, json: { message: "ExponentPushToken[essai-1]" } }) });
  const reponse = await r.traiter()(demande({ notification_ids: [id(1)] }));
  assert.equal(reponse.status, 500);
  assert.deepEqual(await reponse.json(), { error: "envoi interrompu" });
  assert.doesNotMatch(JSON.stringify(journal.mock.calls.map((c) => c.arguments)), /ExponentPushToken|sb_secret|secret-d-essai/);
});

// ── Accusés ──────────────────────────────────────────────────────────────────
test("accusés : acceptés, refusés, ou redemandés au passage suivant s'ils manquent", async () => {
  const r = reseau({
    "/rpc/pending_push_receipts": () => ({ json: [1, 2, 3].map((n) => ({ delivery_id: id(n), ticket_id: `billet-${n}` })) }),
    "/push/getReceipts": () => ({ json: { data: { "billet-1": { status: "ok" }, "billet-2": { status: "error", details: { error: "DeviceNotRegistered" } } } } }),
    "/rpc/record_push_results": () => ({}),
  });
  assert.deepEqual(await (await r.traiter()(demande({ receipts: true }))).json(), { checked: 2 });
  assert.deepEqual((r.appels.at(-1)!.body as unknown as { p_results: unknown[] }).p_results, [
    { delivery_id: id(1), status: "accepted", ticket_id: null, error: null },
    { delivery_id: id(2), status: "failed", ticket_id: null, error: "DeviceNotRegistered" },
  ]);
});

// ── Code ─────────────────────────────────────────────────────────────────────
test("code du serveur : aucun secret, aucune adresse de production, canal annoncé par le téléphone", () => {
  for (const fichier of ["core.ts", "index.ts"]) {
    const code = lire(`supabase/functions/push-notifications/${fichier}`);
    assert.doesNotMatch(code, /gonerlgkdnbdewjbebvq|eyJ[A-Za-z0-9_-]{10,}|sb_secret_[A-Za-z0-9]/, fichier);
  }
  const canal = /id: "(radiza-[a-z0-9-]+)"/.exec(lire("mobile/src/domain/push.ts"))?.[1];
  assert.equal(canal, "radiza-activite-1");
  assert.doesNotMatch(lire("supabase/functions/push-notifications/core.ts"), /radiza-activite/, "le canal vient de la base, jamais du code");
});
