// Politique de recette complète du mobile sur radiza-essai (2026-12-19) : PRÉPARÉE, NON BRANCHÉE.
// Vérifie qu'elle couvre exactement les écritures des services, qu'elle ne s'applique qu'au projet
// d'essai (garde-fou effectiveWritePolicy, branché dans bootstrap.ts) et que G2 reste en vigueur.
// Double du client (helpers/fakeSupabase.mjs) : aucun réseau.
import "./helpers/aliases.mjs";
import { test } from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { fakeDb } from "./helpers/fakeSupabase.mjs";

const gate = await import("../src/services/supabase/writeGate.ts");
const { READ_ONLY_CODE } = await import("../src/services/supabase/errors.ts");
const P = gate.RECETTE_ESSAI_WRITE_POLICY;
const dir = new URL("../src/services/supabase/", import.meta.url);
const read = (rel) => readFileSync(new URL(rel, import.meta.url), "utf8");
const serviceSources = readdirSync(dir).filter((f) => f.endsWith(".ts")).map((f) => readFileSync(new URL(f, dir), "utf8"));

test("recette essai : préparée, NON branchée ; G2 reste la politique en vigueur", () => {
  for (const policy of Object.values(gate.WRITE_POLICY_BY_APP)) {
    assert.equal(policy, gate.G2_WRITE_POLICY);
    assert.notEqual(policy, P);
  }
  assert.equal(P.app, "essai");
  assert.ok(Object.isFrozen(P) && Object.isFrozen(P.rpc) && Object.isFrozen(P.tables) && Object.isFrozen(P.auth));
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
