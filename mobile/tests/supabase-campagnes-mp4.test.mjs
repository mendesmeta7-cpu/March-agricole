// Campagnes de la Société sur Supabase (W2, 2026-12-07) : formulaire de création (lectures de la page du
// Web), création SEULEMENT par create_campaign_with_destinations (MP-4, préparée, NON APPLIQUÉE en
// production : fonction absente → NOT_CONNECTED, rien n'est écrit), statut, réouverture et report comme
// les actions du Web en production. Modification par MP-5 (2026-12-19). Double du client
// (helpers/fakeSupabase.mjs) : aucun réseau. Valeurs d'essai seulement (Règle 2). Le comportement en base
// est prouvé à part, sur banc PostgreSQL (supabase/tests/mp4_creation_campagne_test.sql).
import "./helpers/aliases.mjs";
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { fakeDb } from "./helpers/fakeSupabase.mjs";

const mod = await import("../src/services/supabase/companyCampaigns.ts");

const USER = "00000000-0000-4000-8000-0000000000a1";
const COMPANY = "00000000-0000-4000-9000-0000000000a1";
const COUNTRY = "00000000-0000-4000-c000-0000000000c0";
const PROD = "00000000-0000-4000-b000-0000000000f1";
const CAMP = "00000000-0000-4000-a000-0000000000c1";
const session = { data: { session: { user: { id: USER, email: "compte@essai.invalid" } } }, error: null };
const noSession = { data: { session: null }, error: null };
const member = { data: { company_id: COMPANY }, error: null };
const nobody = { data: null, error: null };
const ok = (data, extra = {}) => ({ data, error: null, ...extra });
const err = (code, message = "erreur d'essai") => ({ data: null, error: { code, message } });
const networkError = { data: null, error: { message: "TypeError: Network request failed" } };
const inDays = (n) => new Date(Date.now() + n * 86_400_000).toISOString().slice(0, 10);
const rpcCalls = (f) => f.calls.filter((c) => c.key.startsWith("rpc:"));
const writes = (f) => f.calls.filter((c) => c.ops.some((o) => ["insert", "update", "upsert"].includes(o[0])));
const opsOf = (f, key, i = 0) => f.calls.filter((c) => c.key === key)[i].ops;

const input = (over = {}) => ({
  productionId: PROD, title: "Campagne d'essai", description: null, marketableQuantity: 30, unitPrice: 450, currency: "USD",
  minOrderQuantity: 2.5, startDate: inDays(0), endDate: inDays(30), availabilityPeriod: null, status: "draft",
  destinations: [
    { id: null, provinceId: "pv-1", cityName: "Ville A", expectedArrivalDate: inDays(10), orderDeadlineDate: inDays(5),
      depots: [{ id: null, name: "Dépôt A", commune: "Commune A", quartier: null, address: "Adresse A", complement: null }] },
    { id: null, provinceId: "pv-1", cityName: "Ville B", expectedArrivalDate: inDays(12), orderDeadlineDate: null, depots: [] },
    { id: null, provinceId: "pv-2", cityName: "Ville C", expectedArrivalDate: inDays(14), orderDeadlineDate: "", depots: [] },
  ],
  ...over,
});

// ─── Contrat des paramètres : fonction SQL de MP-4 = Web W2 = mobile ─────────

const read = (rel) => readFileSync(fileURLToPath(new URL(rel, import.meta.url)), "utf8").replace(/\r\n/g, "\n");
function migrationMp4() {
  for (const dir of ["../../supabase/pending/", "../../supabase/migrations/"]) {
    const path = fileURLToPath(new URL(dir, import.meta.url));
    if (!existsSync(path)) continue;
    const name = readdirSync(path).find((n) => /_mp4_creation_campagne_par_rpc\.sql$/.test(n));
    if (name) return read(dir + name);
  }
  throw new Error("Migration MP-4 introuvable");
}
const SQL = migrationMp4();
const sqlRead = (variable) => new Set([...SQL.matchAll(new RegExp(`${variable.replace(".", "\\.")}\\s*->>?\\s*'(\\w+)'`, "g"))].map((m) => m[1]));

test("paramètres : le mobile envoie exactement ceux de la fonction SQL de MP-4, comme le Web W2", () => {
  const m = /CREATE OR REPLACE FUNCTION public\.create_campaign_with_destinations\(([\s\S]*?)\)\s*RETURNS uuid/.exec(SQL);
  assert.ok(m, "fonction absente de MP-4");
  const params = [...m[1].matchAll(/\b(p_\w+)\s+\w+/g)].map((x) => x[1]);
  const args = mod.createCampaignArgs(input());
  assert.deepEqual(Object.keys(args), params);
  const web = read("../../src/lib/actions/campaigns.ts");
  const start = web.indexOf('rpc("create_campaign_with_destinations", {');
  assert.ok(start >= 0, "appel du Web introuvable");
  assert.deepEqual([...web.slice(start, web.indexOf("\n  });", start)).matchAll(/^\s{4}(p_\w+):/gm)].map((x) => x[1]), params);
  assert.deepEqual(new Set(Object.keys(args.p_fields)), sqlRead("p_fields"), "champs de la campagne");
  assert.deepEqual(new Set(Object.keys(args.p_destinations[0])), sqlRead("v_dest"), "champs d'une destination");
  assert.deepEqual(new Set(Object.keys(args.p_destinations[0].depots[0])), new Set([...sqlRead("v_depot"), ...sqlRead("d.value")]), "champs d'un dépôt");
});

test("charge : provinces dédoublonnées, date limite vide → null, minimum et statut transmis tels quels", () => {
  const args = mod.createCampaignArgs(input({ status: "active" }));
  assert.deepEqual(args.p_province_ids, ["pv-1", "pv-2"]);
  assert.deepEqual(args.p_destinations.map((d) => d.order_deadline_date), [inDays(5), null, null]);
  assert.deepEqual([args.p_fields.min_order_quantity, args.p_fields.status, args.p_fields.currency], [2.5, "active", "USD"]);
  assert.equal("id" in args.p_destinations[0], false, "aucun identifiant de destination à la création");
});

// ─── Création ────────────────────────────────────────────────────────────────

test("création : un seul appel (MP-4), aucune écriture directe ; message du Web selon le statut", async () => {
  const f = fakeDb({ auth: { getSession: session }, responses: { "rpc:create_campaign_with_destinations": [ok(CAMP), ok(CAMP)] } });
  const svc = mod.createSupabaseCompanyCampaignService(f.client);
  const draft = await svc.create(input());
  assert.deepEqual(draft, { ok: true, data: { id: CAMP, message: "Campagne enregistrée comme brouillon." } });
  const active = await svc.create(input({ status: "active" }));
  assert.equal(active.data.message, "Campagne commerciale ouverte avec succès !");
  assert.equal(rpcCalls(f).length, 2);
  assert.equal(writes(f).length, 0, "ni campagne, ni zone, ni destination, ni dépôt écrits hors de la fonction");
  assert.equal(f.calls.some((c) => c.key === "rpc:notify_resellers_on_campaign_opened"), false, "notification faite par la fonction");
});

test("création : MP-4 absente (PGRST202 ou 42883) → NOT_CONNECTED, rien d'autre n'est envoyé", async () => {
  const f = fakeDb({ auth: { getSession: session }, responses: {
    "rpc:create_campaign_with_destinations": [err("PGRST202", "Could not find the function"), err("42883", "function does not exist")],
  } });
  const svc = mod.createSupabaseCompanyCampaignService(f.client);
  for (let i = 0; i < 2; i++) {
    const r = await svc.create(input());
    assert.deepEqual(r, { ok: false, error: { code: "NOT_CONNECTED", message: mod.CAMPAIGN_CREATE_NOT_AVAILABLE_MESSAGE } });
  }
  assert.match(mod.CAMPAIGN_CREATE_NOT_AVAILABLE_MESSAGE, /migration MP-4 non appliquée/);
  assert.equal(f.calls.length, 2, "seulement les deux appels refusés");
});

test("création : refus métier tel quel, droit refusé (message du Web), contrainte et panne sans détail technique ; sans session, aucun appel", async () => {
  const f = fakeDb({ auth: { getSession: session }, responses: {
    "rpc:create_campaign_with_destinations": [
      err("P0001", "Volume insuffisant sur la production : 80 déjà engagé(s) sur 100 ; disponible pour cette campagne : 20."),
      err("42501", "permission denied for function create_campaign_with_destinations"),
      err("22001", "value too long for type character varying(100)"),
      networkError,
      ok(null),
    ],
  } });
  const svc = mod.createSupabaseCompanyCampaignService(f.client);
  const metier = await svc.create(input());
  assert.deepEqual(metier.error, { code: "VALIDATION", message: "Volume insuffisant sur la production : 80 déjà engagé(s) sur 100 ; disponible pour cette campagne : 20." });
  assert.deepEqual((await svc.create(input())).error, { code: "FORBIDDEN", message: "Action non autorisée sur cette campagne." });
  assert.deepEqual((await svc.create(input())).error, { code: "VALIDATION", message: mod.CAMPAIGN_CREATE_FAILED_MESSAGE });
  assert.equal((await svc.create(input())).error.code, "NETWORK");
  assert.deepEqual((await svc.create(input())).error, { code: "UNKNOWN", message: mod.CAMPAIGN_CREATE_FAILED_MESSAGE }, "identifiant absent : pas de faux succès");
  const anon = fakeDb({ auth: { getSession: noSession } });
  assert.equal((await mod.createSupabaseCompanyCampaignService(anon.client).create(input())).error.code, "UNAUTHENTICATED");
  assert.equal(anon.calls.length, 0);
});

// ─── Formulaire de création ──────────────────────────────────────────────────

const productionRows = [
  { id: PROD, title: "Maïs saison A", product_id: "p-1", expected_quantity: "100", unit: "tonne", product: { name: "Maïs" } },
  { id: "prod-2", title: "Haricot", product_id: "p-2", expected_quantity: "40", unit: "sac", product: null },
];
const availabilityRows = [
  { production_id: PROD, production_status: "harvested", unit: "tonne", expected_quantity: "100", committed_quantity: "30", available_quantity: "70" },
];

test("formulaire : productions récoltées de la société et leur disponibilité, provinces du pays, demande agrégée", async () => {
  const f = fakeDb({ auth: { getSession: session }, responses: {
    company_members: [member],
    companies: [ok({ country_id: COUNTRY })],
    productions: [ok(productionRows)],
    v_market_demands_aggregated: [ok([{ product_id: "p-1", province_id: "pv-1", unit: "tonne", total_demanded_quantity: "12.5" }, { product_id: null, province_id: "pv-2", unit: "tonne", total_demanded_quantity: "3" }])],
    "rpc:get_productions_campaign_availability": [ok(availabilityRows)],
    provinces: [ok([{ id: "pv-1", name: "Province A" }, { id: null, name: "?" }])],
  } });
  const r = await mod.createSupabaseCompanyCampaignService(f.client).getFormContext();
  assert.equal(r.ok, true);
  assert.deepEqual(r.data.productions, [
    { id: PROD, title: "Maïs saison A", productId: "p-1", productName: "Maïs", expectedQuantity: 100, unit: "tonne", committedQuantity: 30, availableQuantity: 70 },
    { id: "prod-2", title: "Haricot", productId: "p-2", productName: "Produit", expectedQuantity: 40, unit: "sac", committedQuantity: null, availableQuantity: null },
  ], "production absente du résultat : disponibilité inconnue (null), jamais une valeur de repli");
  assert.deepEqual(r.data.provinces, [{ id: "pv-1", name: "Province A" }]);
  assert.deepEqual(r.data.demands, [{ productId: "p-1", provinceId: "pv-1", totalQuantity: 12.5, unit: "tonne" }]);
  assert.deepEqual(opsOf(f, "productions").slice(1), [["select", mod.ELIGIBLE_PRODUCTION_COLUMNS], ["eq", "company_id", COMPANY], ["eq", "status", "harvested"], ["order", "created_at", { ascending: false }]]);
  assert.deepEqual(opsOf(f, "provinces").slice(1), [["select", "id, name"], ["eq", "country_id", COUNTRY], ["order", "name"]]);
  assert.deepEqual(opsOf(f, "rpc:get_productions_campaign_availability")[0][2], { p_production_ids: [PROD, "prod-2"] });
  assert.ok(!/\*/.test(mod.CAMPAIGN_DEMAND_COLUMNS), "vue anonymisée : colonnes nommées");
  assert.equal(writes(f).length, 0);
});

test("formulaire : disponibilité ou demande illisibles → null ; pays ou productions illisibles → erreur (pas de faux vide) ; sans pays, aucune province", async () => {
  const f = fakeDb({ auth: { getSession: session }, responses: {
    company_members: [member, member, member, nobody],
    companies: [ok({ country_id: COUNTRY }), networkError, ok({ country_id: null }), nobody],
    productions: [ok(productionRows), ok([]), err("42501"), ok([])],
    v_market_demands_aggregated: [networkError, ok([]), ok([]), ok([])],
    "rpc:get_productions_campaign_availability": [err("P0001", "Vous ne pouvez gérer que les campagnes de votre exploitation.")],
    provinces: [ok([{ id: "pv-1", name: "Province A" }])],
  } });
  const svc = mod.createSupabaseCompanyCampaignService(f.client);
  const partiel = await svc.getFormContext();
  assert.deepEqual(partiel.data.productions.map((p) => [p.committedQuantity, p.availableQuantity]), [[null, null], [null, null]]);
  assert.equal(partiel.data.demands, null, "demande illisible : null, jamais « aucune demande »");
  assert.equal((await svc.getFormContext()).error.code, "NETWORK");
  const sansProductions = await svc.getFormContext();
  assert.equal(sansProductions.error.code, "FORBIDDEN");
  assert.equal(f.calls.filter((c) => c.key === "provinces").length, 1, "sans pays : aucune lecture des provinces");
  const sansSociete = fakeDb({ auth: { getSession: session }, responses: { company_members: [nobody], companies: [nobody] } });
  assert.equal((await mod.createSupabaseCompanyCampaignService(sansSociete.client).getFormContext()).error.code, "FORBIDDEN");
  assert.equal(sansSociete.calls.some((c) => c.key === "productions"), false);
});

test("formulaire : plus de 200 productions → disponibilité lue par lots", async () => {
  const many = Array.from({ length: 201 }, (_, i) => ({ id: `prod-${i}`, title: `P${i}`, product_id: "p-1", expected_quantity: "1", unit: "tonne", product: { name: "Maïs" } }));
  const f = fakeDb({ auth: { getSession: session }, responses: {
    company_members: [member], companies: [ok({ country_id: null })], productions: [ok(many)], v_market_demands_aggregated: [ok([])],
    "rpc:get_productions_campaign_availability": [ok([]), ok([])],
  } });
  const r = await mod.createSupabaseCompanyCampaignService(f.client).getFormContext();
  assert.equal(r.data.productions.length, 201);
  assert.deepEqual(rpcCalls(f).map((c) => c.ops[0][2].p_production_ids.length), [200, 1]);
});

// ─── Statut ──────────────────────────────────────────────────────────────────

test("statut : ouverture avec les pré-contrôles du Web, écriture filtrée sur la société, puis notification", async () => {
  const f = fakeDb({ auth: { getSession: session }, responses: {
    company_members: [member],
    campaigns: [
      ok({ id: CAMP, status: "draft", production: { status: "harvested" } }),
      ok({ id: CAMP, end_date: inDays(20), campaign_destinations: [{ id: "d1", order_deadline_date: inDays(-1) }, { id: "d2", order_deadline_date: null }] }),
      ok([{ id: CAMP }]),
    ],
    campaign_delivery_zones: [ok(null, { count: 2 })],
    "rpc:notify_resellers_on_campaign_opened": [ok(null)],
  } });
  const r = await mod.createSupabaseCompanyCampaignService(f.client).setStatus(CAMP, "active");
  assert.deepEqual(r, { ok: true, data: { message: "Campagne commerciale ouverte aux revendeurs avec succès." } });
  assert.deepEqual(opsOf(f, "campaigns", 2).slice(1), [["update", { status: "active" }], ["eq", "id", CAMP], ["eq", "company_id", COMPANY], ["select", "id"]]);
  assert.deepEqual(opsOf(f, "campaign_delivery_zones").slice(1), [["select", "id", { count: "exact", head: true }], ["eq", "campaign_id", CAMP]]);
  assert.deepEqual(opsOf(f, "rpc:notify_resellers_on_campaign_opened")[0][2], { p_campaign_id: CAMP });
});

test("statut : refus du Web avant toute écriture (D2, aucune province, fin passée, destinations expirées) ; panne ≠ « aucune province »", async () => {
  const f = fakeDb({ auth: { getSession: session }, responses: {
    company_members: [member, member, member, member, member],
    campaigns: [
      ok({ id: CAMP, status: "draft", production: { status: "growing" } }),
      ok({ id: CAMP, status: "draft", production: { status: "harvested" } }),
      ok({ id: CAMP, status: "draft", production: { status: "harvested" } }),
      ok({ id: CAMP, status: "draft", production: { status: "harvested" } }),
      ok({ id: CAMP, end_date: inDays(-1), campaign_destinations: [] }),
      ok({ id: CAMP, status: "draft", production: { status: "harvested" } }),
      ok({ id: CAMP, end_date: null, campaign_destinations: [{ id: "d1", order_deadline_date: inDays(-2) }] }),
    ],
    campaign_delivery_zones: [ok(null, { count: 0 }), networkError, ok(null, { count: 1 }), ok(null, { count: 1 })],
  } });
  const svc = mod.createSupabaseCompanyCampaignService(f.client);
  assert.deepEqual((await svc.setStatus(CAMP, "active")).error, {
    code: "VALIDATION",
    message: "Une campagne ne peut être créée ou ouverte que sur une production récoltée (statut actuel de la production : en culture).",
  });
  assert.deepEqual((await svc.setStatus(CAMP, "active")).error, { code: "VALIDATION", message: mod.CAMPAIGN_NO_ZONE_MESSAGE });
  assert.equal((await svc.setStatus(CAMP, "active")).error.code, "NETWORK");
  assert.deepEqual((await svc.setStatus(CAMP, "active")).error, { code: "VALIDATION", message: mod.CAMPAIGN_END_PASSED_MESSAGE });
  assert.deepEqual((await svc.setStatus(CAMP, "active")).error, { code: "VALIDATION", message: mod.CAMPAIGN_ALL_EXPIRED_MESSAGE });
  assert.equal(writes(f).length, 0, "aucune écriture après un refus");
});

test("statut : 0 ligne modifiée → introuvable ; droit refusé → message du Web ; règle du déclencheur telle quelle ; notification en échec sans effet", async () => {
  const f = fakeDb({ auth: { getSession: session }, responses: {
    company_members: [member, member, member, member, member],
    campaigns: [
      ok([]),
      err("42501", "new row violates row-level security policy"),
      ok({ id: CAMP, status: "active", production: { status: "harvested" } }),
      err("P0001", "Une campagne ne peut être créée ou ouverte que sur une production récoltée (statut actuel de la production : en culture)."),
      ok({ id: CAMP, status: "paused", production: { status: "harvested" } }),
      ok({ id: CAMP, end_date: null, campaign_destinations: [] }),
      ok([{ id: CAMP }]),
      ok([{ id: CAMP }]),
    ],
    campaign_delivery_zones: [ok(null, { count: 1 })],
    "rpc:notify_resellers_on_campaign_opened": [new Error("panne de la notification")],
  } });
  const svc = mod.createSupabaseCompanyCampaignService(f.client);
  assert.deepEqual((await svc.setStatus(CAMP, "completed")).error, { code: "NOT_FOUND", message: mod.CAMPAIGN_STATUS_NOT_FOUND_MESSAGE });
  assert.deepEqual((await svc.setStatus(CAMP, "cancelled")).error, { code: "FORBIDDEN", message: "Action non autorisée sur cette campagne." });
  assert.match((await svc.setStatus(CAMP, "paused")).error.message, /production récoltée/);
  const reactivated = await svc.setStatus(CAMP, "active");
  assert.equal(reactivated.ok, true, "l'échec de la notification n'annule pas l'ouverture (comme le Web)");
  const completed = await svc.setStatus(CAMP, "completed");
  assert.equal(completed.data.message, "Campagne commerciale clôturée avec succès.");
  assert.equal(f.calls.filter((c) => c.key === "rpc:notify_resellers_on_campaign_opened").length, 1, "notification à l'ouverture seulement");
  const sansSociete = fakeDb({ auth: { getSession: session }, responses: { company_members: [nobody], companies: [nobody] } });
  assert.equal((await mod.createSupabaseCompanyCampaignService(sansSociete.client).setStatus(CAMP, "active")).error.code, "FORBIDDEN");
  assert.equal(writes(sansSociete).length, 0);
});

// ─── Réouverture et report ───────────────────────────────────────────────────

test("réouverture : reopen_campaign (contrôles et messages du Web), notification si de nouveau ouverte", async () => {
  const f = fakeDb({ auth: { getSession: session }, responses: {
    "rpc:reopen_campaign": [ok("active"), ok("paused"), err("P0001", "Une campagne annulée ne peut pas être réactivée."), err("42501")],
    "rpc:notify_resellers_on_campaign_opened": [ok(null)],
  } });
  const svc = mod.createSupabaseCompanyCampaignService(f.client);
  const r = await svc.reopen(CAMP, { newEndDate: ` ${inDays(40)} `, deadlines: [{ destinationId: "d1", orderDeadlineDate: inDays(9) }] });
  assert.equal(r.data.message, "Campagne rouverte : elle est de nouveau ouverte aux commandes des revendeurs.");
  assert.deepEqual(opsOf(f, "rpc:reopen_campaign")[0][2], {
    p_campaign_id: CAMP, p_new_end_date: inDays(40), p_destination_deadlines: [{ destination_id: "d1", order_deadline_date: inDays(9) }],
  });
  const paused = await svc.reopen(CAMP, { newEndDate: "", deadlines: [] });
  assert.equal(paused.data.message, "Campagne rouverte. Elle reste suspendue : réactivez-la pour accepter de nouvelles commandes.");
  assert.equal(opsOf(f, "rpc:reopen_campaign", 1)[0][2].p_new_end_date, null);
  assert.deepEqual((await svc.reopen(CAMP, { newEndDate: null, deadlines: [] })).error, { code: "VALIDATION", message: "Une campagne annulée ne peut pas être réactivée." });
  assert.equal((await svc.reopen(CAMP, { newEndDate: null, deadlines: [] })).error.message, "Action non autorisée sur cette campagne.");
  assert.equal(f.calls.filter((c) => c.key === "rpc:notify_resellers_on_campaign_opened").length, 1);
  assert.equal(writes(f).length, 0);
});

test("report d'une destination : update_destination_arrival_date, message du serveur ; paramètres manquants refusés sans appel", async () => {
  const f = fakeDb({ auth: { getSession: session }, responses: {
    "rpc:update_destination_arrival_date": [ok([{ message: "Date mise à jour ; 2 revendeur(s) notifié(s)." }]), ok([]), err("P0001", "La nouvelle date d'arrivée ne peut pas être dans le passé.")],
  } });
  const svc = mod.createSupabaseCompanyCampaignService(f.client);
  assert.equal((await svc.postponeDestination("d1", inDays(15), inDays(10))).data.message, "Date mise à jour ; 2 revendeur(s) notifié(s).");
  assert.deepEqual(opsOf(f, "rpc:update_destination_arrival_date")[0][2], { p_destination_id: "d1", p_new_arrival_date: inDays(15), p_new_order_deadline: inDays(10) });
  assert.equal((await svc.postponeDestination("d1", inDays(15), null)).data.message, "Date d'arrivée mise à jour et revendeurs notifiés avec succès.");
  assert.equal((await svc.postponeDestination("d1", inDays(15), null)).error.message, "La nouvelle date d'arrivée ne peut pas être dans le passé.");
  const calls = f.calls.length;
  assert.equal((await svc.postponeDestination("d1", "", null)).error.code, "VALIDATION");
  assert.equal(f.calls.length, calls);
});

// ─── Modification (MP-5), branchée le 2026-12-19 (phase Mobile) ───────────────

const D1 = "00000000-0000-4000-d000-0000000000d1";
const D2 = "00000000-0000-4000-d000-0000000000d2";
const DP1 = "00000000-0000-4000-e000-0000000000e1";
const current = (over = {}) => ok({
  id: CAMP, company_id: COMPANY, production_id: PROD, status: "active", end_date: inDays(30), marketable_quantity: "30",
  campaign_destinations: [{ order_deadline_date: inDays(5) }, { order_deadline_date: null }], ...over,
});
const editInput = (over = {}) => input({
  status: "active",
  destinations: [
    { id: D1, provinceId: "pv-1", cityName: "Ville A", expectedArrivalDate: inDays(10), orderDeadlineDate: inDays(6),
      depots: [{ id: DP1, name: "Dépôt A", commune: "Commune A", quartier: null, address: "Adresse A", complement: null }] },
    { id: null, provinceId: "pv-2", cityName: "Ville C", expectedArrivalDate: inDays(14), orderDeadlineDate: null,
      depots: [{ id: null, name: "Dépôt C", commune: "Commune C", quartier: "Q", address: "Adresse C", complement: null }] },
  ],
  ...over,
});
const existingDests = ok([
  { id: D1, city_name: "Ville A", order_deadline_date: inDays(5) },
  { id: D2, city_name: "Ville B", order_deadline_date: null },
]);
const existingDepots = ok([{ id: DP1, campaign_destination_id: D1 }, { id: "dp-b", campaign_destination_id: D2 }]);

test("modification : plan des destinations du Web, une seule écriture par MP-5 (champs, zones, plan)", async () => {
  const f = fakeDb({ auth: { getSession: session }, responses: {
    company_members: [member], campaigns: [current()],
    campaign_destinations: [existingDests], campaign_depots: [existingDepots],
    orders: [ok([]), ok([])],
    "rpc:update_campaign_with_destinations": [ok(null)],
  } });
  const svc = mod.createSupabaseCompanyCampaignService(f.client);
  const r = await svc.update(CAMP, editInput());
  assert.deepEqual(r, { ok: true, data: { message: "Campagne commerciale mise à jour avec succès !" } });
  // Même quantité, campagne déjà ouverte : pas de lecture du volume (comme le Web).
  assert.equal(rpcCalls(f).filter((c) => c.key === "rpc:get_productions_campaign_availability").length, 0);
  // Lecture de la campagne limitée à la société courante.
  assert.deepEqual(opsOf(f, "campaigns").filter((o) => o[0] === "eq"), [["eq", "id", CAMP], ["eq", "company_id", COMPANY]]);
  // Ville B retirée : destination supprimée, son dépôt vérifié avec elle (cascade).
  assert.deepEqual(opsOf(f, "orders", 0).find((o) => o[0] === "in"), ["in", "destination_id", [D2]]);
  assert.deepEqual(opsOf(f, "orders", 1).find((o) => o[0] === "in"), ["in", "depot_id", ["dp-b"]]);
  const args = opsOf(f, "rpc:update_campaign_with_destinations")[0][2];
  assert.equal(args.p_campaign_id, CAMP);
  assert.deepEqual(args.p_province_ids, ["pv-1", "pv-2"]);
  assert.deepEqual(Object.keys(args.p_fields).sort(), ["availability_period", "currency", "description", "end_date", "marketable_quantity", "min_order_quantity", "start_date", "title", "unit_price"]);
  assert.equal("status" in args.p_fields, false, "le statut ne passe jamais par la modification");
  assert.deepEqual(args.p_destination_plan.deletes, [D2]);
  assert.deepEqual(args.p_destination_plan.early_deletes, []);
  assert.deepEqual(args.p_destination_plan.updates_open.map((d) => d.id), [D1]);
  assert.deepEqual(args.p_destination_plan.inserts, [{ id: null, province_id: "pv-2", city_name: "Ville C", expected_arrival_date: inDays(14), order_deadline_date: null }]);
  assert.deepEqual(args.p_destination_plan.depot_deletes, []);
  assert.deepEqual(args.p_destination_plan.depots, [
    { city_name: "Ville A", id: DP1, name: "Dépôt A", commune: "Commune A", quartier: null, address: "Adresse A", complement: null },
    { city_name: "Ville C", id: null, name: "Dépôt C", commune: "Commune C", quartier: "Q", address: "Adresse C", complement: null },
  ]);
  assert.equal(writes(f).length, 0, "aucune écriture directe : tout passe par la fonction");
});

test("modification : quantité accrue → volume relu SANS la campagne ; dépassement refusé avec le message du Web", async () => {
  const availability = ok([{ production_id: PROD, production_status: "harvested", unit: "tonne", expected_quantity: "100", committed_quantity: "80", available_quantity: "20" }]);
  const f = fakeDb({ auth: { getSession: session }, responses: {
    company_members: [member], campaigns: [current()], "rpc:get_productions_campaign_availability": [availability],
  } });
  const r = await mod.createSupabaseCompanyCampaignService(f.client).update(CAMP, editInput({ marketableQuantity: 45 }));
  assert.equal(r.error.code, "CONFLICT");
  assert.equal(r.error.message, `Volume insuffisant sur la production : ${(80).toLocaleString("fr-FR")} tonne déjà engagé(s) sur ${(100).toLocaleString("fr-FR")} tonne ; disponible pour cette campagne : ${(20).toLocaleString("fr-FR")} tonne.`);
  assert.deepEqual(opsOf(f, "rpc:get_productions_campaign_availability")[0][2], { p_production_ids: [PROD], p_exclude_campaign_id: CAMP });
  assert.equal(rpcCalls(f).filter((c) => c.key === "rpc:update_campaign_with_destinations").length, 0);
});

test("modification : refus avant toute écriture (contrôles du serveur, C3, commandes liées, campagne d'une autre société)", async () => {
  const run = async (responses, value) => {
    const f = fakeDb({ auth: { getSession: session }, responses: { company_members: [member], ...responses } });
    const r = await mod.createSupabaseCompanyCampaignService(f.client).update(CAMP, value);
    assert.equal(rpcCalls(f).filter((c) => c.key === "rpc:update_campaign_with_destinations").length, 0);
    return r.error;
  };
  assert.deepEqual(await run({ campaigns: [nobody] }, editInput()), { code: "NOT_FOUND", message: "Campagne introuvable ou non autorisée." });
  assert.equal((await run({ campaigns: [current()] }, editInput({ title: "ab" }))).message, "Le titre doit comporter au moins 3 caractères.");
  assert.equal((await run({ campaigns: [current()] }, editInput({ endDate: inDays(-1) }))).message, "La date de clôture ne peut pas être dans le passé.");
  const twice = editInput();
  twice.destinations[1].cityName = "Ville A";
  assert.equal((await run({ campaigns: [current()] }, twice)).message, "La ville Ville A figure plusieurs fois parmi les destinations.");
  // Campagne fermée par ses destinations : un ajout seul ne la rouvre pas.
  const closed = current({ campaign_destinations: [{ order_deadline_date: inDays(-3) }] });
  const onlyAdd = editInput({ destinations: [editInput().destinations[1]] });
  const c3 = await run({
    campaigns: [closed],
    "rpc:get_productions_campaign_availability": [ok([{ production_id: PROD, production_status: "harvested", unit: "tonne", expected_quantity: 100, committed_quantity: 0, available_quantity: 100 }])],
    campaign_destinations: [ok([{ id: D1, city_name: "Ville A", order_deadline_date: inDays(-3) }])], campaign_depots: [ok([])],
  }, onlyAdd);
  assert.equal(c3.code, "CONFLICT");
  assert.match(c3.message, /^Toutes les destinations de cette campagne sont expirées/);
  const linked = await run({ campaigns: [current()], campaign_destinations: [existingDests], campaign_depots: [existingDepots], orders: [ok([{ id: "o-1" }]), ok([])] }, editInput());
  assert.equal(linked.message, "Une destination que vous avez retirée est liée à des commandes existantes. Conservez-la dans la campagne (vous pouvez avancer sa date limite de commande) puis réessayez.");
});

test("modification : erreurs de la base traduites comme le Web ; MP-5 absente → NOT_CONNECTED", async () => {
  const run = async (error) => {
    const f = fakeDb({ auth: { getSession: session }, responses: {
      company_members: [member], campaigns: [current()], campaign_destinations: [existingDests], campaign_depots: [existingDepots],
      orders: [ok([]), ok([])], "rpc:update_campaign_with_destinations": [{ data: null, error }],
    } });
    return (await mod.createSupabaseCompanyCampaignService(f.client).update(CAMP, editInput())).error;
  };
  assert.equal((await run({ code: "P0001", message: "Refus rédigé par la base." })).message, "Refus rédigé par la base.");
  assert.equal((await run({ code: "23505", message: "duplicate key uq_campaign_destinations_city" })).message, "Une même ville ne peut figurer qu'une seule fois parmi les destinations d'une campagne.");
  assert.equal((await run({ code: "42501", message: "denied" })).message, "Action non autorisée sur cette campagne.");
  assert.equal((await run({ code: "XX000", message: "interne" })).message, "La mise à jour de la campagne a échoué. Aucune modification n'a été enregistrée. Veuillez réessayer.");
  const missing = await run({ code: "PGRST202", message: "Could not find the function public.update_campaign_with_destinations" });
  assert.equal(missing.code, "NOT_CONNECTED");
  assert.match(missing.message, /migration MP-5 non appliquée/);
});

test("formulaire de modification : campagne de la société, contexte du formulaire et volume SANS la campagne", async () => {
  const campaignRow = {
    id: CAMP, company_id: COMPANY, production_id: PROD, product_id: "p-1", title: "Campagne d'essai", description: null, marketable_quantity: 30, unit: "tonne",
    unit_price: 450, currency: "USD", min_order_quantity: 1, start_date: inDays(-2), end_date: inDays(30), availability_period: null, status: "active", created_at: "2026-12-01T00:00:00Z",
    product: { id: "p-1", name: "Maïs", category: "Céréales", default_unit: "tonne", image_url: null },
    production: { id: PROD, title: "Récolte", main_image_url: null, expected_quantity: 100, unit: "tonne", status: "harvested" },
    delivery_zones: [], destinations: [], stock_reservations: [],
  };
  const f = fakeDb({ auth: { getSession: session }, responses: {
    company_members: [member, member],
    campaigns: [ok(campaignRow)],
    companies: [ok({ country_id: COUNTRY })],
    productions: [ok([])],
    v_market_demands_aggregated: [ok([])],
    provinces: [ok([{ id: "pv-1", name: "Province A" }])],
    "rpc:get_productions_campaign_availability": [ok([{ production_id: PROD, production_status: "harvested", unit: "tonne", expected_quantity: 100, committed_quantity: 40, available_quantity: 60 }])],
  } });
  const r = await mod.createSupabaseCompanyCampaignService(f.client).getEditContext(CAMP);
  assert.equal(r.ok, true);
  assert.equal(r.data.campaign.id, CAMP);
  assert.deepEqual(r.data.availability, { available: 60, committed: 40, expected: 100, unit: "tonne", error: null });
  assert.deepEqual(opsOf(f, "rpc:get_productions_campaign_availability")[0][2], { p_production_ids: [PROD], p_exclude_campaign_id: CAMP });
  // Volume illisible : jamais de valeur de repli, le message du Web bloque l'étape 1.
  const g = fakeDb({ auth: { getSession: session }, responses: {
    company_members: [member, member], campaigns: [ok(campaignRow)], companies: [ok({ country_id: COUNTRY })], productions: [ok([])],
    v_market_demands_aggregated: [ok([])], provinces: [ok([])], "rpc:get_productions_campaign_availability": [err("XX000")],
  } });
  const unreadable = await mod.createSupabaseCompanyCampaignService(g.client).getEditContext(CAMP);
  assert.deepEqual(unreadable.data.availability, { available: null, committed: null, expected: null, unit: "tonne", error: "La disponibilité de la production est momentanément illisible. Veuillez réessayer." });
});
