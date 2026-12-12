// Campagnes de la Société sur Supabase (W2, 2026-12-07) : formulaire de création (lectures de la page du
// Web), création SEULEMENT par create_campaign_with_destinations (MP-4, préparée, NON APPLIQUÉE en
// production : fonction absente → NOT_CONNECTED, rien n'est écrit), statut, réouverture et report comme
// les actions du Web en production. La modification attend MP-5. Double du client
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

test("modification : toujours NOT_CONNECTED (MP-5), aucune requête", async () => {
  const f = fakeDb({ auth: { getSession: session } });
  const svc = mod.createSupabaseCompanyCampaignService(f.client);
  for (const r of [await svc.update(CAMP, input()), await svc.getEditContext(CAMP)]) {
    assert.equal(r.error.code, "NOT_CONNECTED");
    assert.match(r.error.message, /modification de campagne : migration MP-5 non appliquée/);
  }
  assert.equal(f.calls.length, 0);
});
