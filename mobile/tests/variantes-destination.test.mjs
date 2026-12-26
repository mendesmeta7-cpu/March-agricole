// P6.2 — barrière 3 : destination de chaque requête et politique d'écriture liée à l'application.
// Le vrai client @supabase/supabase-js est employé, derrière un faux réseau qui note ce qui part.
import "./helpers/aliases.mjs";
import { test } from "node:test";
import assert from "node:assert/strict";
import { fakeDb, fakeJwt, memorySecureStore } from "./helpers/fakeSupabase.mjs";

const { APP_VARIANTS } = await import("../config/appVariants.ts");
const dest = await import("../src/services/supabase/destinationGuard.ts");
const real = await import("../src/services/supabase/realClient.ts");
const gate = await import("../src/services/supabase/writeGate.ts");
const { READ_ONLY_CODE } = await import("../src/services/supabase/errors.ts");
const { createChunkedSecureStorage } = await import("../src/services/supabase/sessionStorage.ts");
const { essai, production } = APP_VARIANTS;

function network() {
  const sent = [];
  const fetchImpl = async (input, init = {}) => {
    sent.push(`${(init.method ?? "GET").toUpperCase()} ${typeof input === "string" ? input : (input.href ?? input.url)}`);
    return new Response("[]", { status: 200, headers: { "content-type": "application/json" } });
  };
  return { sent, fetchImpl };
}
const client = (url, allowedOrigin, fetchImpl) =>
  real.createRadizaSupabaseClient({ url, anonKey: fakeJwt({ role: "anon" }) }, createChunkedSecureStorage(memorySecureStore()), { allowedOrigin, fetch: fetchImpl });

test("destination : seule l'adresse exacte de l'application passe, quelle que soit la forme de la requête", async () => {
  const n = network();
  const f = dest.createDestinationGuardedFetch(essai.supabaseOrigin, n.fetchImpl);
  await f(`${essai.supabaseOrigin}/rest/v1/x`);
  await f(new URL(`${essai.supabaseOrigin}/rest/v1/y`));
  await f(new Request(`${essai.supabaseOrigin}/rest/v1/z`));
  assert.equal(n.sent.length, 3);
  for (const target of [
    `${production.supabaseOrigin}/rest/v1/orders`,
    new URL(`${production.supabaseOrigin}/rest/v1/orders`),
    new Request(`${production.supabaseOrigin}/rest/v1/orders`),
    `${essai.supabaseOrigin}.exemple.invalid/rest/v1/x`,
    `${essai.supabaseOrigin}@exemple.invalid/rest/v1/x`,
    `${essai.supabaseOrigin.replace("https", "http")}/rest/v1/x`,
    essai.supabaseOrigin,
    "", null, undefined, {},
  ]) {
    await assert.rejects(f(target), { message: dest.DESTINATION_REFUSED });
  }
  await assert.rejects(dest.createDestinationGuardedFetch("", n.fetchImpl)("https://exemple.invalid/"), { message: dest.DESTINATION_REFUSED });
  assert.equal(n.sent.length, 3, "aucune requête étrangère n'est partie");
});

test("vrai client de Radiza Essai dirigé par erreur vers la production : aucune requête ne part, lecture, écriture, fonction, fichier ou Auth", async () => {
  const n = network();
  // Le client brut, SANS le verrou des écritures : la barrière réseau doit suffire seule.
  const db = client(production.supabaseOrigin, essai.supabaseOrigin, n.fetchImpl);
  const results = [
    await db.from("campaigns").select("id"),
    await db.from("orders").insert({ id: "x" }),
    await db.from("campaigns").update({ status: "active" }).eq("id", "x"),
    await db.from("demand_responses").upsert({ id: "x" }),
    await db.from("productions").delete().eq("id", "x"),
    await db.rpc("create_order_with_reservation", { p_campaign_id: "x" }),
    await db.storage.from("public-assets").upload("logos/x.jpg", new Uint8Array([1]).buffer, {}),
    await db.auth.signUp({ email: "a@essai.invalid", password: "essai-seulement" }),
    await db.auth.resetPasswordForEmail("a@essai.invalid"),
    await db.auth.signInWithPassword({ email: "a@essai.invalid", password: "essai-seulement" }),
  ];
  for (const [i, r] of results.entries()) assert.ok(r.error, `opération ${i} refusée`);
  assert.deepEqual(n.sent, []);
  // Témoin : le même client, avec la bonne adresse, envoie bien ses requêtes.
  const ok = client(essai.supabaseOrigin, essai.supabaseOrigin, n.fetchImpl);
  assert.equal((await ok.from("campaigns").select("id")).error, null);
  assert.equal(n.sent.length, 1);
  assert.ok(n.sent[0].startsWith(`GET ${essai.supabaseOrigin}/rest/v1/campaigns`));
});

test("vérificateur de mot de passe : même contrôle de destination", async () => {
  const n = network();
  const verify = real.createPasswordVerifier({ url: production.supabaseOrigin, anonKey: fakeJwt({ role: "anon" }) }, { allowedOrigin: essai.supabaseOrigin, fetch: n.fetchImpl });
  assert.ok((await verify("a@essai.invalid", "essai-seulement")).error);
  assert.deepEqual(n.sent, []);
});

test("politique : elle ne vaut que dans l'application qu'elle nomme, sur le projet de cette application", () => {
  const ids = { essai: { variant: "essai", supabaseOrigin: essai.supabaseOrigin }, production: { variant: "production", supabaseOrigin: production.supabaseOrigin } };
  const future = Object.freeze({ ...gate.G3_1_WRITE_POLICY, app: "production" }); // forme d'une future politique de production
  const unnamed = Object.freeze({ ...gate.G3_1_WRITE_POLICY, app: undefined });
  const open = [];
  for (const [policyName, policy] of Object.entries({ recette: gate.RECETTE_ESSAI_WRITE_POLICY, "G3-1": gate.G3_1_WRITE_POLICY, future, "sans nom": unnamed })) {
    for (const [app, identity] of Object.entries(ids)) {
      for (const url of [essai.supabaseOrigin, production.supabaseOrigin, "https://autre.example", ""]) {
        const effective = gate.effectiveWritePolicy(policy, identity, url);
        if (gate.opensWrites(effective)) open.push(`${policyName} / ${app} / ${url === essai.supabaseOrigin ? "essai" : url === production.supabaseOrigin ? "production" : url}`);
        else assert.equal(effective, gate.G2_WRITE_POLICY);
      }
    }
  }
  assert.deepEqual(open, ["recette / essai / essai", "G3-1 / essai / essai", "future / production / production"]);
});

test("aucune politique n'est écrite pour la production ; les deux politiques d'écriture nomment l'essai", () => {
  const policies = Object.values(gate).filter((v) => v !== null && typeof v === "object" && "phase" in v && "rpc" in v);
  assert.equal(policies.length, 3);
  for (const p of policies) {
    assert.notEqual(p.app, "production", p.phase);
    if (gate.opensWrites(p)) assert.equal(p.app, "essai", p.phase);
  }
});

test("application de production : même en branchant par erreur la recette ou G3-1, aucune écriture n'atteint le client", async () => {
  const identity = { variant: "production", supabaseOrigin: production.supabaseOrigin };
  for (const wrong of [gate.RECETTE_ESSAI_WRITE_POLICY, gate.G3_1_WRITE_POLICY]) {
    const f = fakeDb({ responses: {} });
    const db = gate.createWriteGatedClient(f.client, gate.effectiveWritePolicy(wrong, identity, production.supabaseOrigin));
    const writes = [
      db.from("campaigns").update({ status: "active" }).eq("id", "x"),
      db.rpc("create_general_demand", {}),
      db.rpc("create_campaign_with_destinations", {}),
      db.rpc("create_order_with_reservation", {}),
      db.auth.signUp({ email: "a@essai.invalid", password: "essai-seulement" }),
      db.storage.from("public-assets").upload("logos/x.jpg", new ArrayBuffer(1), {}),
    ];
    for (const w of writes) assert.equal((await w).error.code, READ_ONLY_CODE);
    assert.equal(f.calls.length, 0);
    assert.equal(f.authCalls.length, 0);
  }
});
