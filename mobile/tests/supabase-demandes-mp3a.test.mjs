// Demandes du Revendeur sur Supabase (2026-12-06) : listes du formulaire (lectures de la page du Web) et
// quatre écritures par les fonctions de MP-3a seulement (create_general_demand, create_production_demand,
// update_demand, cancel_demand), avec les paramètres du Web W2. MP-3a n'est PAS appliquée en production :
// fonction absente → NOT_CONNECTED, rien n'est écrit. Double du client (helpers/fakeSupabase.mjs) : aucun
// réseau. Valeurs d'essai seulement (Règle 2).
import "./helpers/aliases.mjs";
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { fakeDb } from "./helpers/fakeSupabase.mjs";

const demandsMod = await import("../src/services/supabase/demands.ts");

const USER = "00000000-0000-4000-8000-0000000000c1";
const PRODUCT = "00000000-0000-4000-b000-000000000001";
const PRODUCTION = "00000000-0000-4000-b000-0000000000f1";
const DEMAND = "00000000-0000-4000-a000-0000000000d1";
const COUNTRY = "00000000-0000-4000-c000-0000000000c0";
const PROVINCE = "00000000-0000-4000-c000-0000000000a1";
const session = { data: { session: { user: { id: USER, email: "compte@essai.invalid" } } }, error: null };
const noSession = { data: { session: null }, error: null };
const missing = { data: null, error: { code: "PGRST202", message: "Could not find the function public.create_general_demand in the schema cache" } };
const refusal = (message) => ({ data: null, error: { code: "P0001", message } });
const malformed = { data: null, error: { code: "22P02", message: 'invalid input syntax for type uuid: "x"' } };
const constraint = { data: null, error: { code: "23514", message: 'new row for relation "demands" violates check constraint' } };
const networkError = { data: null, error: { message: "TypeError: Network request failed" } };
const rpcCalls = (f) => f.calls.filter((c) => c.key.startsWith("rpc:"));
const writes = (f) => f.calls.filter((c) => c.ops.some((o) => ["insert", "update", "upsert"].includes(o[0])));

const generalInput = {
  productId: PRODUCT, quantity: 12.5, unit: "tonne", countryId: COUNTRY, provinceId: PROVINCE, city: "  Ville R  ",
  periodStart: "2027-01-01", periodEnd: "2027-02-01", targetCompanyId: "00000000-0000-4000-9000-0000000000a1", notes: "  Note  ",
};
const productionInput = { productionId: PRODUCTION, quantity: 3, provinceId: PROVINCE, city: "", periodStart: "2027-03-01", notes: "" };
const { productId: _p, ...updateInput } = generalInput;

// ─── Contrat des paramètres : fonction SQL de MP-3a = Web W2 = mobile ────────

const read = (rel) => readFileSync(fileURLToPath(new URL(rel, import.meta.url)), "utf8").replace(/\r\n/g, "\n");
function migrationMp3a() {
  for (const dir of ["../../supabase/pending/", "../../supabase/migrations/"]) {
    const path = fileURLToPath(new URL(dir, import.meta.url));
    if (!existsSync(path)) continue;
    const name = readdirSync(path).find((n) => /_mp3a_demandes_par_rpc\.sql$/.test(n));
    if (name) return read(dir + name);
  }
  throw new Error("Migration MP-3a introuvable");
}
const sqlParams = (sql, fn) => {
  const m = new RegExp(`CREATE OR REPLACE FUNCTION public\\.${fn}\\(([^)]*)\\)`).exec(sql);
  assert.ok(m, `${fn} absente de MP-3a`);
  return [...m[1].matchAll(/\b(p_\w+)\s+\w+/g)].map((x) => x[1]);
};
const webKeys = (source, fn) => {
  const start = source.indexOf(`rpc("${fn}", {`);
  assert.ok(start >= 0, `${fn} absent du Web`);
  return [...source.slice(start, source.indexOf("})", start)).matchAll(/\b(p_\w+):/g)].map((x) => x[1]);
};

test("paramètres : le mobile envoie exactement ceux de la fonction SQL de MP-3a, comme le Web W2", async () => {
  const sql = migrationMp3a();
  const web = read("../../src/lib/actions/demands.ts");
  const ok = (data) => ({ data, error: null });
  const f = fakeDb({
    auth: { getSession: session },
    responses: {
      "rpc:create_general_demand": [ok(DEMAND)], "rpc:create_production_demand": [ok(DEMAND)],
      "rpc:update_demand": [ok(null)], "rpc:cancel_demand": [ok(null)],
    },
  });
  const svc = demandsMod.createSupabaseDemandService(f.client);
  await svc.createGeneral(generalInput);
  await svc.createOnProduction(productionInput);
  await svc.update(DEMAND, updateInput);
  await svc.cancel(DEMAND);
  for (const call of rpcCalls(f)) {
    const [, fn, args] = call.ops[0];
    assert.deepEqual(Object.keys(args), sqlParams(sql, fn), `${fn} : paramètres de la fonction SQL`);
    assert.deepEqual(Object.keys(args), webKeys(web, fn), `${fn} : paramètres du Web W2`);
  }
  assert.equal(rpcCalls(f).length, 4);
  assert.equal(writes(f).length, 0, "aucune écriture directe dans une table");
});

// ─── Écritures ───────────────────────────────────────────────────────────────

test("demande générale : fonction de MP-3a, valeurs nettoyées, société ciblée non envoyée, message du Web", async () => {
  const f = fakeDb({ auth: { getSession: session }, responses: { "rpc:create_general_demand": [{ data: DEMAND, error: null }] } });
  const r = await demandsMod.createSupabaseDemandService(f.client).createGeneral(generalInput);
  assert.deepEqual(r, { ok: true, data: { demandId: DEMAND, message: demandsMod.GENERAL_DEMAND_CREATED_MESSAGE } });
  assert.deepEqual(rpcCalls(f)[0].ops[0][2], {
    p_product_id: PRODUCT, p_quantity: 12.5, p_unit: "tonne", p_country_id: COUNTRY, p_province_id: PROVINCE, p_city: "Ville R",
    p_target_period_start: "2027-01-01", p_target_period_end: "2027-02-01", p_notes: "Note",
  });
  assert.ok(!JSON.stringify(rpcCalls(f)[0].ops[0][2]).includes("9000-0000000000a1"), "société ciblée absente (guide §7.10)");
  assert.equal(f.calls.length, 1, "aucune notification séparée : elle est faite par la fonction");
});

test("demande sur production : ni pays, ni unité, ni date envoyés (fixés en base, BR-DEM-05) ; champs vides → null", async () => {
  const f = fakeDb({ auth: { getSession: session }, responses: { "rpc:create_production_demand": [{ data: DEMAND, error: null }] } });
  const r = await demandsMod.createSupabaseDemandService(f.client).createOnProduction(productionInput);
  assert.deepEqual(r.data, { demandId: DEMAND, message: demandsMod.PRODUCTION_DEMAND_CREATED_MESSAGE });
  assert.deepEqual(rpcCalls(f)[0].ops[0][2], { p_production_id: PRODUCTION, p_quantity: 3, p_province_id: PROVINCE, p_city: null, p_notes: null });
});

test("modification et retrait : fonctions de MP-3a, messages du Web ; identifiant mal formé → introuvable", async () => {
  const f = fakeDb({
    auth: { getSession: session },
    responses: { "rpc:update_demand": [{ data: null, error: null }, malformed], "rpc:cancel_demand": [{ data: null, error: null }, malformed] },
  });
  const svc = demandsMod.createSupabaseDemandService(f.client);
  assert.deepEqual((await svc.update(DEMAND, updateInput)).data, { demandId: DEMAND, message: demandsMod.DEMAND_UPDATED_MESSAGE });
  assert.deepEqual((await svc.cancel(DEMAND)).data, { demandId: DEMAND, message: demandsMod.DEMAND_CANCELLED_MESSAGE });
  assert.equal(rpcCalls(f)[0].ops[0][2].p_demand_id, DEMAND);
  assert.deepEqual(rpcCalls(f)[1].ops[0][2], { p_demand_id: DEMAND });
  for (const r of [await svc.update("x", updateInput), await svc.cancel("x")]) {
    assert.deepEqual(r.error, { code: "NOT_FOUND", message: demandsMod.DEMAND_NOT_FOUND_MESSAGE });
  }
});

test("MP-3a non appliquée (fonction absente) : NOT_CONNECTED pour les quatre écritures, rien d'écrit", async () => {
  const missing42883 = { data: null, error: { code: "42883", message: "function public.cancel_demand(uuid) does not exist" } };
  const f = fakeDb({
    auth: { getSession: session },
    responses: {
      "rpc:create_general_demand": [missing], "rpc:create_production_demand": [missing],
      "rpc:update_demand": [missing], "rpc:cancel_demand": [missing42883],
    },
  });
  const svc = demandsMod.createSupabaseDemandService(f.client);
  for (const r of [await svc.createGeneral(generalInput), await svc.createOnProduction(productionInput), await svc.update(DEMAND, updateInput), await svc.cancel(DEMAND)]) {
    assert.deepEqual(r.error, { code: "NOT_CONNECTED", message: demandsMod.DEMAND_WRITES_NOT_AVAILABLE_MESSAGE });
  }
  assert.match(demandsMod.DEMAND_WRITES_NOT_AVAILABLE_MESSAGE, /MP-3a/);
  assert.equal(writes(f).length, 0);
});

test("refus métier de la fonction (P0001) montrés tels quels ; erreurs techniques masquées ; réseau", async () => {
  const country = "Le pays de la société productrice n'est pas renseigné : la demande ne peut pas être créée. La société doit d'abord compléter son profil (pays et province).";
  const f = fakeDb({
    auth: { getSession: session },
    responses: {
      "rpc:create_general_demand": [refusal("Le produit sélectionné n'est pas actif dans le catalogue."), constraint, networkError, new TypeError("Network request failed"), { data: null, error: null }],
      "rpc:create_production_demand": [refusal(country)],
      "rpc:update_demand": [refusal("Seules les demandes générales peuvent être modifiées.")],
      "rpc:cancel_demand": [refusal("Seules les demandes actives peuvent être annulées."), constraint],
    },
  });
  const svc = demandsMod.createSupabaseDemandService(f.client);
  assert.deepEqual((await svc.createGeneral(generalInput)).error, { code: "VALIDATION", message: "Le produit sélectionné n'est pas actif dans le catalogue." });
  assert.deepEqual((await svc.createGeneral(generalInput)).error, { code: "VALIDATION", message: demandsMod.GENERAL_DEMAND_FAILED_MESSAGE });
  assert.equal((await svc.createGeneral(generalInput)).error.code, "NETWORK");
  assert.equal((await svc.createGeneral(generalInput)).error.code, "NETWORK");
  assert.deepEqual((await svc.createGeneral(generalInput)).error, { code: "UNKNOWN", message: demandsMod.GENERAL_DEMAND_FAILED_MESSAGE }, "réponse sans identifiant");
  assert.equal((await svc.createOnProduction(productionInput)).error.message, country);
  assert.equal((await svc.update(DEMAND, updateInput)).error.message, "Seules les demandes générales peuvent être modifiées.");
  assert.equal((await svc.cancel(DEMAND)).error.message, "Seules les demandes actives peuvent être annulées.");
  assert.equal((await svc.cancel(DEMAND)).error.message, demandsMod.DEMAND_CANCEL_FAILED_MESSAGE);
});

test("sans session : UNAUTHENTICATED, aucune fonction appelée", async () => {
  const f = fakeDb({ auth: { getSession: noSession } });
  const svc = demandsMod.createSupabaseDemandService(f.client);
  for (const r of [await svc.createGeneral(generalInput), await svc.createOnProduction(productionInput), await svc.update(DEMAND, updateInput), await svc.cancel(DEMAND), await svc.getFormOptions()]) {
    assert.equal(r.error.code, "UNAUTHENTICATED");
  }
  assert.equal(f.calls.length, 0);
});

// ─── Listes du formulaire (page du Web) ──────────────────────────────────────

test("formulaire : mêmes lectures que la page du Web, territoire du profil, aucune coordonnée lue", async () => {
  const f = fakeDb({
    auth: { getSession: session },
    responses: {
      resellers: [{ data: { id: USER, province_id: PROVINCE, country_id: COUNTRY }, error: null }],
      products: [{ data: [{ id: PRODUCT, name: "Maïs", category: "Céréales", default_unit: "tonne" }, { id: null, name: "sans identifiant" }], error: null }],
      countries: [{ data: [{ id: COUNTRY, code: "XX", name: "Pays d'essai" }], error: null }],
      provinces: [{ data: [{ id: PROVINCE, country_id: COUNTRY, name: "Province d'essai" }, { id: "pv-sans-pays", country_id: null, name: "X" }], error: null }],
      companies: [{ data: [{ id: "co-1", name: "Société d'essai" }], error: null }],
    },
  });
  const r = await demandsMod.createSupabaseDemandService(f.client).getFormOptions();
  assert.deepEqual(r.data, {
    products: [{ id: PRODUCT, name: "Maïs", category: "Céréales", defaultUnit: "tonne" }],
    countries: [{ id: COUNTRY, code: "XX", name: "Pays d'essai" }],
    provinces: [{ id: PROVINCE, countryId: COUNTRY, name: "Province d'essai" }],
    companies: [{ id: "co-1", name: "Société d'essai" }],
    resellerCountryId: COUNTRY,
    resellerProvinceId: PROVINCE,
  });
  const ops = (table) => f.calls.find((c) => c.key === table).ops;
  assert.deepEqual(ops("resellers").slice(1), [["select", "id, province_id, country_id"], ["eq", "id", USER], ["maybeSingle"]]);
  assert.deepEqual(ops("products").slice(1), [["select", "id, name, category, default_unit"], ["eq", "is_global", true], ["eq", "is_active", true], ["order", "name", { ascending: true }]]);
  assert.deepEqual(ops("countries").slice(1), [["select", "id, code, name"], ["eq", "is_active", true], ["order", "name"]]);
  assert.deepEqual(ops("provinces").slice(1), [["select", "id, country_id, name"], ["order", "name"]]);
  assert.deepEqual(ops("companies").slice(1), [["select", "id, name"], ["eq", "is_active", true], ["order", "name"]]);
  assert.ok(!f.calls.some((c) => /phone|email|address/.test(JSON.stringify(c.ops))), "aucune coordonnée");
});

test("formulaire : une liste illisible vaut null (jamais vide) ; profil illisible → aucun territoire proposé", async () => {
  const f = fakeDb({
    auth: { getSession: session },
    responses: {
      resellers: [networkError],
      products: [{ data: null, error: { code: "42501", message: "permission denied" } }],
      countries: [new TypeError("Network request failed")],
      provinces: [{ data: [], error: null }],
      companies: [networkError],
    },
  });
  const r = await demandsMod.createSupabaseDemandService(f.client).getFormOptions();
  assert.deepEqual(r.data, { products: null, countries: null, provinces: [], companies: null, resellerCountryId: null, resellerProvinceId: null });
});
