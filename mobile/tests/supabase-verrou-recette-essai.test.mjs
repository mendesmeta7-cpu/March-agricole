// Politique de recette complète du mobile (2026-12-19), en vigueur dans Radiza Essai depuis le 2026-12-26.
// Vérifie qu'elle n'est branchée que pour Radiza Essai, qu'elle couvre exactement les écritures des
// services, qu'elle ne s'applique qu'au projet d'essai (garde-fou effectiveWritePolicy, branché dans
// bootstrap.ts) et que l'application de production reste en G2.
// Double du client (helpers/fakeSupabase.mjs) : aucun réseau.
import "./helpers/aliases.mjs";
import { test } from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { fakeDb } from "./helpers/fakeSupabase.mjs";

const { APP_VARIANTS } = await import("../config/appVariants.ts");
const gate = await import("../src/services/supabase/writeGate.ts");
const { READ_ONLY_CODE } = await import("../src/services/supabase/errors.ts");
const P = gate.RECETTE_ESSAI_WRITE_POLICY;
const dir = new URL("../src/services/supabase/", import.meta.url);
const read = (rel) => readFileSync(new URL(rel, import.meta.url), "utf8");
const serviceSources = readdirSync(dir).filter((f) => f.endsWith(".ts")).map((f) => readFileSync(new URL(f, dir), "utf8"));

test("en vigueur : la recette dans Radiza Essai seulement ; Radiza (production) reste en G2", () => {
  assert.deepEqual(Object.keys(gate.WRITE_POLICY_BY_APP).sort(), ["essai", "production"]);
  assert.equal(gate.WRITE_POLICY_BY_APP.essai, P);
  assert.equal(gate.WRITE_POLICY_BY_APP.production, gate.G2_WRITE_POLICY);
  assert.equal(P.app, "essai");
  assert.ok(Object.isFrozen(gate.WRITE_POLICY_BY_APP));
  assert.ok(Object.isFrozen(P) && Object.isFrozen(P.rpc) && Object.isFrozen(P.tables) && Object.isFrozen(P.auth) && Object.isFrozen(P.storage) && Object.isFrozen(P.updateColumns));
});

test("en vigueur : politique appliquée avec l'identité réelle de chaque application, sur chaque projet", async () => {
  const { essai, production } = APP_VARIANTS;
  const effective = (app, url) =>
    gate.effectiveWritePolicy(gate.WRITE_POLICY_BY_APP[app], { variant: app, supabaseOrigin: APP_VARIANTS[app].supabaseOrigin }, url);
  assert.equal(effective("essai", essai.supabaseOrigin), P);
  assert.equal(effective("essai", production.supabaseOrigin), gate.G2_WRITE_POLICY, "Radiza Essai ne peut rien écrire en production");
  for (const url of [production.supabaseOrigin, essai.supabaseOrigin]) assert.equal(effective("production", url), gate.G2_WRITE_POLICY);
  // Une même demande : transmise dans Radiza Essai, refusée avant tout envoi dans Radiza.
  for (const [app, reached] of [["essai", 1], ["production", 0]]) {
    const f = fakeDb({ responses: { "rpc:create_general_demand": [{ data: "d1", error: null }] } });
    const db = gate.createWriteGatedClient(f.client, effective(app, APP_VARIANTS[app].supabaseOrigin));
    const { error } = await db.rpc("create_general_demand", {});
    assert.equal(error?.code ?? null, reached ? null : READ_ONLY_CODE, app);
    assert.equal(f.calls.length, reached, app);
  }
});

test("recette essai : exactement les fonctions d'écriture appelées par les services", () => {
  const called = new Set();
  for (const src of serviceSources) {
    for (const m of src.matchAll(/\.rpc\(\s*"([a-z_]+)"/g)) called.add(m[1]);
    for (const m of src.matchAll(/callDemandRpc\(\s*db,\s*"([a-z_]+)"/g)) called.add(m[1]);
  }
  const writes = [...called].filter((n) => !gate.READ_ONLY_RPCS.includes(n)).sort();
  assert.deepEqual([...P.rpc].sort(), writes);
});

test("recette essai : chaque écriture directe des services est ouverte, et aucune autre table", () => {
  const found = new Map();
  for (const src of serviceSources) {
    // Lien table → écriture : la dernière table nommée avant l'appel d'écriture, dans la même instruction.
    for (const m of src.matchAll(/\.(insert|update|upsert|delete)\(/g)) {
      const before = src.slice(Math.max(0, m.index - 700), m.index);
      const tables = [...before.matchAll(/\.from\("(\w+)"\)/g)];
      assert.ok(tables.length > 0, `écriture ${m[1]} sans table lisible`);
      const table = tables[tables.length - 1][1];
      if (!found.has(table)) found.set(table, new Set());
      found.get(table).add(m[1]);
    }
  }
  const opened = Object.fromEntries(Object.entries(P.tables).map(([t, ops]) => [t, [...ops].sort()]));
  const expected = Object.fromEntries([...found].map(([t, ops]) => [t, [...ops].sort()]));
  assert.deepEqual(opened, expected);
  assert.equal(P.tables.orders, undefined, "commandes : uniquement par fonctions (réservation transactionnelle)");
  assert.equal(P.tables.demands, undefined, "demandes : uniquement par fonctions");
});

test("garde-fou : la politique « essai seulement » ne vaut que pour radiza-essai, G2 ailleurs", () => {
  const essai = { variant: "essai", supabaseOrigin: gate.ESSAI_PROJECT_ORIGIN };
  assert.equal(gate.effectiveWritePolicy(P, essai, gate.ESSAI_PROJECT_ORIGIN), P);
  for (const url of [
    "https://abcdefghijklmnopqrst.supabase.co",
    "https://ptbzpnizrjbsmehwhvby.supabase.co.exemple.invalid",
    "https://exemple.invalid/ptbzpnizrjbsmehwhvby.supabase.co",
    "http://ptbzpnizrjbsmehwhvby.supabase.co",
    "",
  ]) {
    assert.equal(gate.effectiveWritePolicy(P, essai, url), gate.G2_WRITE_POLICY, url);
    // Même si l'identité déclarait cette adresse, l'adresse de l'essai écrite dans le verrou décide.
    assert.equal(gate.effectiveWritePolicy(P, { variant: "essai", supabaseOrigin: url }, url), gate.G2_WRITE_POLICY, url);
  }
  // G3-1 est réservée à l'essai depuis P6.2 : elle n'ouvre plus rien dans l'application de production.
  const url = "https://abcdefghijklmnopqrst.supabase.co";
  const production = { variant: "production", supabaseOrigin: url };
  assert.equal(gate.effectiveWritePolicy(gate.G2_WRITE_POLICY, production, url), gate.G2_WRITE_POLICY);
  assert.equal(gate.effectiveWritePolicy(gate.G3_1_WRITE_POLICY, essai, gate.ESSAI_PROJECT_ORIGIN), gate.G3_1_WRITE_POLICY);
  assert.equal(gate.effectiveWritePolicy(gate.G3_1_WRITE_POLICY, production, url), gate.G2_WRITE_POLICY);
  assert.match(read("../src/services/supabase/bootstrap.ts"), /const gated = createWriteGatedClient\(db, policy\);/);
});

test("recette essai : colonnes limitées (notifications, profils, campagnes) et tables fermées refusées", async () => {
  const f = fakeDb({ responses: { notifications: [{ data: null, error: null }] } });
  const db = gate.createWriteGatedClient(f.client, P);
  assert.equal((await db.from("notifications").update({ read_at: "2026-12-19T00:00:00Z" }).eq("id", "n1")).error, null);
  assert.equal((await db.from("notifications").update({ read_at: "x", user_id: "autre" }).eq("id", "n1")).error.code, READ_ONLY_CODE);
  assert.equal((await db.from("campaigns").update({ status: "active", title: "x" }).eq("id", "c1")).error.code, READ_ONLY_CODE);
  assert.equal((await db.from("orders").insert({ id: "o1" })).error.code, READ_ONLY_CODE);
  assert.equal((await db.from("profiles").update({ role: "admin" }).eq("id", "u1")).error.code, READ_ONLY_CODE, "jamais le rôle");
  assert.equal(f.calls.filter((c) => c.ops.some((o) => ["insert", "update"].includes(o[0]))).length, 1, "seule l'écriture permise a atteint le client");
});
