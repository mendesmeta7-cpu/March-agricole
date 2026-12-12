// Lectures Supabase du 2026-12-06 : catalogue, productions, campagnes et demandes du marché de la
// Société ; demandes du Revendeur. Double du client (helpers/fakeSupabase.mjs) : aucun réseau.
// Valeurs d'essai seulement (Règle 2). Les droits réels sont prouvés à part, sur banc PostgreSQL
// (supabase/tests/mission_b_lectures_test.sql).
import "./helpers/aliases.mjs";
import { test } from "node:test";
import assert from "node:assert/strict";
import { fakeDb } from "./helpers/fakeSupabase.mjs";

const catalogMod = await import("../src/services/supabase/companyCatalog.ts");
const campaignsMod = await import("../src/services/supabase/companyCampaigns.ts");
const demandsMod = await import("../src/services/supabase/demands.ts");
const marketMod = await import("../src/services/supabase/marketDemands.ts");
const supa = await import("../src/services/supabase/index.ts");

const USER = "00000000-0000-4000-8000-0000000000a1";
const COMPANY = "00000000-0000-4000-9000-0000000000a1";
const OTHER_COMPANY = "00000000-0000-4000-9000-0000000000b1";
const session = { data: { session: { user: { id: USER, email: "compte@essai.invalid" } } }, error: null };
const noSession = { data: { session: null }, error: null };
const member = { data: { company_id: COMPANY }, error: null };
const nobody = { data: null, error: null };
const networkError = { data: null, error: { message: "TypeError: Network request failed" } };
const malformed = { data: null, error: { code: "22P02", message: "invalid input syntax for type uuid" } };
const opsOf = (f, key, i = 0) => f.calls.filter((c) => c.key === key)[i].ops;
const selectOf = (f, key, i = 0) => opsOf(f, key, i).find((o) => o[0] === "select")[1];
const today = new Date().toISOString().slice(0, 10);
const inDays = (n) => new Date(Date.now() + n * 86_400_000).toISOString().slice(0, 10);

// ─── Catalogue de la Société ──────────────────────────────────────────────────

const companyProductRow = (over = {}) => ({
  id: "cp-1", company_id: COMPANY, product_id: "p-1", custom_name: "Maïs blanc d'essai", description: null, image_url: null, unit: "tonne", is_active: true, created_at: "2026-12-01T00:00:00Z",
  product: { id: "p-1", name: "Maïs", category: "Céréales", description: null, default_unit: "tonne", image_url: null, is_active: true, is_global: true, created_by_company_id: null },
  productions: [{ id: "pr-1", expected_quantity: "10", unit: "tonne", status: "growing" }, { id: "pr-2", expected_quantity: "5", unit: "Tonne ", status: "draft" }, { id: "pr-3", expected_quantity: "40", unit: "caisse", status: "planned" }],
  ...over,
});

test("catalogue Société : périmètre de la société, aucune note interne lue, volumes jamais additionnés entre unités", async () => {
  const f = fakeDb({ auth: { getSession: session }, responses: { company_members: [member], company_products: [{ data: [companyProductRow()], error: null }] } });
  const r = await catalogMod.createSupabaseCompanyProductService(f.client).listMine();
  assert.equal(r.ok, true);
  assert.equal(r.data[0].productionsCount, 3);
  assert.deepEqual(r.data[0].declaredVolumeByUnit.map((u) => [u.unitLabel, u.total]), [["tonne", 15], ["caisse", 40]]);
  assert.deepEqual(opsOf(f, "company_products").slice(2), [["eq", "company_id", COMPANY], ["order", "created_at", { ascending: false }]]);
  assert.ok(!/notes/.test(selectOf(f, "company_products")), "ni la colonne héritée, ni la table privée (035 non appliquée, D-05)");
  assert.equal(f.calls.some((c) => c.key === "company_product_private_notes"), false);
});

test("catalogue Société : sans société, FORBIDDEN sans lecture ; panne, erreur (jamais une liste vide) ; référentiel national actif seulement", async () => {
  const f = fakeDb({ auth: { getSession: session }, responses: {
    company_members: [nobody, member], companies: [nobody], company_products: [networkError],
    products: [{ data: [{ id: "p-1", name: "Maïs", category: "Céréales", description: null, default_unit: "tonne", image_url: null }], error: null }],
  } });
  const svc = catalogMod.createSupabaseCompanyProductService(f.client);
  assert.equal((await svc.listMine()).error.code, "FORBIDDEN");
  assert.equal(f.calls.some((c) => c.key === "company_products"), false, "aucune lecture sans société");
  const down = await svc.listMine();
  assert.equal(down.ok, false);
  assert.equal(down.error.code, "NETWORK");
  const cat = await svc.getCatalog();
  assert.deepEqual(cat.data, [{ id: "p-1", name: "Maïs", category: "Céréales", description: null, defaultUnit: "tonne", imageUrl: null }]);
  assert.deepEqual(opsOf(f, "products").slice(2), [["eq", "is_global", true], ["eq", "is_active", true], ["order", "name", { ascending: true }]]);
});

// ─── Productions de la Société ────────────────────────────────────────────────

const productionRow = (over = {}) => ({
  id: "prod-1", company_id: COMPANY, product_id: "p-1", company_product_id: "cp-1", title: "Maïs saison A", description: null, main_image_url: null, location_name: "Lieu d'essai",
  expected_quantity: "100", unit: "tonne", planting_start_month: 3, planting_end_month: 13, harvest_start_month: 8, harvest_end_month: null, period_start: "2026-01-01", period_end: null,
  status: "harvested", is_public: true, created_at: "2026-12-01T00:00:00Z", updated_at: "2026-12-01T00:00:00Z",
  product: { id: "p-1", name: "Maïs", category: "Céréales", default_unit: "tonne", image_url: null },
  company_product: { id: "cp-1", custom_name: "Maïs blanc d'essai", is_active: true },
  campaigns: [{ id: "c-1", status: "paused", title: "C1", end_date: inDays(10), orders: [{ status: "delivered" }], campaign_destinations: [{ order_deadline_date: inDays(5) }] }],
  demands: [{ id: "d-1" }, { id: "d-2" }], orders: [], demand_responses: [{ status: "refused" }],
  ...over,
});

test("productions Société : brouillons et privées comprises, verrous calculés comme le Web, produits illisibles = null (liste conservée)", async () => {
  const f = fakeDb({ auth: { getSession: session }, responses: {
    company_members: [member, member],
    productions: [{ data: [productionRow(), productionRow({ id: "prod-2", status: "draft", is_public: false, campaigns: [{ id: "c-2", status: "cancelled", end_date: null, orders: [], campaign_destinations: [] }], demands: [], demand_responses: [{ status: "proposed" }] })], error: null }],
    company_products: [networkError],
  } });
  const r = await catalogMod.createSupabaseCompanyProductionService(f.client).listMine();
  const [a, b] = r.data.productions;
  assert.deepEqual([a.hasActiveCampaign, a.hasEngagingCampaign, a.hasUnitCommitments, a.campaignsCount, a.demandsCount], [false, true, true, 1, 2], "campagne suspendue encore ouverte : engagée ; unité figée");
  assert.deepEqual([a.plantingStartMonth, a.plantingEndMonth, a.harvestStartMonth], [3, null, 8], "mois hors 1–12 écartés");
  assert.deepEqual([b.status, b.isPublic, b.hasEngagingCampaign, b.hasUnitCommitments], ["draft", false, false, true], "proposition ouverte : unité figée");
  assert.equal(r.data.products, null, "panne des produits : null, jamais « aucun produit »");
  assert.deepEqual(opsOf(f, "productions").slice(2), [["eq", "company_id", COMPANY], ["order", "created_at", { ascending: false }]]);
});

test("fiche production : filtre id + société ; autre société ou identifiant mal formé = introuvable ; analyse illisible = null, jamais 0", async () => {
  const f = fakeDb({ auth: { getSession: session }, responses: {
    company_members: [member, member, member, member],
    productions: [{ data: productionRow(), error: null }, { data: null, error: null }, malformed, { data: productionRow(), error: null }],
    demands: [{ data: [
      { id: "d-1", quantity: "4", unit: "tonne", province_id: "pv-1", status: "active", province: { id: "pv-1", name: "Province A" } },
      { id: "d-2", quantity: "6", unit: "tonne", province_id: "pv-1", status: "active", province: { id: "pv-1", name: "Province A" } },
      { id: "d-3", quantity: "30", unit: "caisse", province_id: "pv-2", status: "active", province: { id: "pv-2", name: "Province B" } },
    ], error: null }, networkError],
  } });
  const svc = catalogMod.createSupabaseCompanyProductionService(f.client);
  const ok1 = await svc.getMine("prod-1");
  assert.deepEqual(ok1.data.demandAnalysis.quantities.map((u) => [u.unitLabel, u.total]), [["tonne", 10], ["caisse", 30]]);
  assert.equal(ok1.data.demandAnalysis.totalDemands, 3);
  assert.deepEqual(opsOf(f, "productions").slice(2), [["eq", "id", "prod-1"], ["eq", "company_id", COMPANY], ["maybeSingle"]]);
  assert.deepEqual(opsOf(f, "demands").slice(2), [["eq", "production_id", "prod-1"], ["eq", "status", "active"], ["order", "created_at", { ascending: false }]]);
  assert.equal((await svc.getMine("prod-autre-societe")).error.code, "NOT_FOUND");
  assert.equal((await svc.getMine("pas-un-uuid")).error.code, "NOT_FOUND");
  const noAnalysis = await svc.getMine("prod-1");
  assert.equal(noAnalysis.ok, true);
  assert.equal(noAnalysis.data.demandAnalysis, null);
});

// ─── Campagnes de la Société ──────────────────────────────────────────────────

const campaignRow = (over = {}) => ({
  id: "camp-1", company_id: COMPANY, production_id: "prod-1", product_id: "p-1", title: "Campagne d'essai", description: null, marketable_quantity: "20", unit: "tonne", unit_price: "50", currency: "USD",
  min_order_quantity: null, start_date: today, end_date: null, availability_period: null, status: "active", created_at: "2026-12-01T00:00:00Z",
  product: { id: "p-1", name: "Maïs", category: "Céréales", default_unit: "tonne", image_url: "produit.png" },
  production: { id: "prod-1", title: "Maïs saison A", main_image_url: null, expected_quantity: "100", unit: "tonne", status: "harvested" },
  delivery_zones: [{ id: "z-1", province_id: "pv-1", provinces: { id: "pv-1", name: "Province A" } }],
  destinations: [
    { id: "dest-2", province_id: "pv-2", city_name: "Ville B", expected_arrival_date: inDays(9), order_deadline_date: inDays(7), previous_arrival_date: null, created_at: "2026-12-02T00:00:00Z", provinces: { id: "pv-2", name: "Province B" }, depots: [] },
    { id: "dest-1", province_id: "pv-1", city_name: "Ville A", expected_arrival_date: inDays(8), order_deadline_date: inDays(6), previous_arrival_date: null, created_at: "2026-12-01T00:00:00Z", provinces: { id: "pv-1", name: "Province A" }, depots: [{ id: "dep-1", name: "Dépôt A", commune: "Commune A", quartier: null, address: "Adresse du dépôt", complement: null }] },
  ],
  stock_reservations: [{ id: "r1", quantity: "3", status: "active" }, { id: "r2", quantity: "2", status: "confirmed" }, { id: "r3", quantity: "9", status: "released" }],
  ...over,
});

test("campagnes Société : réservées = actives + confirmées, disponibles, statut enregistré, destinations dans l'ordre de création ; autre société introuvable", async () => {
  const f = fakeDb({ auth: { getSession: session }, responses: {
    company_members: [member, member, member],
    campaigns: [{ data: [campaignRow()], error: null }, { data: null, error: null }, malformed],
  } });
  const svc = campaignsMod.createSupabaseCompanyCampaignService(f.client, { webUrl: "https://web-essai.invalid" });
  const c = (await svc.listMine()).data[0];
  assert.deepEqual([c.marketableQuantity, c.reservedQuantity, c.availableQuantity, c.minOrderQuantity, c.status], [20, 5, 15, 1, "active"]);
  assert.deepEqual(c.destinations.map((d) => d.id), ["dest-1", "dest-2"]);
  assert.equal(c.destinations[0].depots[0].name, "Dépôt A");
  assert.deepEqual(c.zones, [{ provinceId: "pv-1", provinceName: "Province A" }]);
  assert.deepEqual(opsOf(f, "campaigns").slice(2), [["eq", "company_id", COMPANY], ["order", "created_at", { ascending: false }]]);
  assert.equal((await svc.getMine("camp-autre-societe")).error.code, "NOT_FOUND");
  assert.deepEqual(opsOf(f, "campaigns", 1).slice(2), [["eq", "id", "camp-autre-societe"], ["eq", "company_id", COMPANY], ["maybeSingle"]]);
  assert.equal((await svc.getMine("x")).error.code, "NOT_FOUND");
  assert.equal((await svc.publicLink("camp 1")).data, "https://web-essai.invalid/campaigns/camp%201");
});

test("écritures non branchées : NOT_CONNECTED avec la raison, aucune requête", async () => {
  const f = fakeDb({ auth: { getSession: session } });
  const camp = campaignsMod.createSupabaseCompanyCampaignService(f.client);
  const prod = catalogMod.createSupabaseCompanyProductionService(f.client);
  const prd = catalogMod.createSupabaseCompanyProductService(f.client);
  // Refus et proposition de la Société, formulaire et écritures des demandes du Revendeur (MP-3a) :
  // branchés le 2026-12-06 (tests/supabase-societe-tableau-propositions.test.mjs, supabase-demandes-mp3a.test.mjs).
  // Campagnes : formulaire, création (MP-4), statut, réouverture et report branchés le 2026-12-07
  // (tests/supabase-campagnes-mp4.test.mjs) ; la modification attend toujours MP-5.
  const results = await Promise.all([
    camp.update("c", {}), camp.getEditContext("c"),
    prod.create({}), prod.setStatus("p", "growing"), prd.update({}), prd.remove("cp"),
  ]);
  for (const r of results) assert.equal(r.error.code, "NOT_CONNECTED");
  assert.match((await camp.update("c", {})).error.message, /modification de campagne : migration MP-5 non appliquée/);
  assert.equal(f.calls.length, 0, "aucune requête envoyée");
});

// ─── Demandes du Revendeur ────────────────────────────────────────────────────

const demandRow = (over = {}) => ({
  id: "dem-1", reseller_id: USER, demand_type: "production", product_id: "p-1", production_id: "prod-1", target_company_id: COMPANY, quantity: "12", unit: "tonne",
  country_id: "co-1", province_id: "pv-1", city: "Ville R", target_period_start: "2027-01-01T00:00:00+00:00", target_period_end: null, notes: "Note de la demande", status: "active", created_at: "2026-12-01T00:00:00Z",
  product: { id: "p-1", name: "Maïs", category: "Céréales", default_unit: "tonne", image_url: null },
  province: { id: "pv-1", name: "Province A", code: "PA" }, country: { id: "co-1", name: "Pays d'essai", code: "PE" },
  target_company: { id: COMPANY, name: "Société d'essai" },
  production: { id: "prod-1", title: "Maïs saison A", main_image_url: null, status: "harvested", expected_quantity: "100", unit: "tonne", location_name: "Lieu" },
  responses: [
    { id: "resp-1", status: "proposed", proposed_quantity: "10", unit: null, unit_price: "45", currency: "USD", message: null, created_at: "2026-12-02T00:00:00Z", company: { id: COMPANY, name: "Société d'essai" }, production: { id: "prod-1", title: "Maïs saison A" } },
    { id: "resp-2", status: "statut-inconnu", proposed_quantity: "1", unit: null, unit_price: "1", currency: "USD", message: null, created_at: "2026-12-03T00:00:00Z", company: null, production: null },
  ],
  ...over,
});

test("demandes du Revendeur : filtre sur le compte, propositions reçues, sociétés sans coordonnées ; autre revendeur introuvable ; sans session aucune lecture", async () => {
  const f = fakeDb({ auth: { getSession: session }, responses: { demands: [{ data: [demandRow()], error: null }, { data: null, error: null }, networkError] } });
  const svc = demandsMod.createSupabaseDemandService(f.client);
  const d = (await svc.listMine()).data[0];
  assert.deepEqual([d.type, d.status, d.quantity, d.periodStart, d.targetCompany], ["production", "active", 12, "2027-01-01", { id: COMPANY, name: "Société d'essai" }]);
  assert.deepEqual(d.proposals.map((p) => [p.id, p.status, p.companyName, p.unitPrice]), [["resp-1", "proposed", "Société d'essai", 45]], "statut inconnu écarté");
  assert.deepEqual(opsOf(f, "demands").slice(2), [["eq", "reseller_id", USER], ["order", "created_at", { ascending: false }]]);
  assert.ok(!/phone|email|address|logo_url/.test(demandsMod.RESELLER_DEMAND_COLUMNS), "aucune coordonnée de société");
  assert.equal((await svc.getMine("dem-autre-revendeur")).error.code, "NOT_FOUND");
  assert.deepEqual(opsOf(f, "demands", 1).slice(2), [["eq", "id", "dem-autre-revendeur"], ["eq", "reseller_id", USER], ["maybeSingle"]]);
  assert.equal((await svc.listMine()).error.code, "NETWORK", "panne : erreur, jamais « aucune demande »");

  const anon = fakeDb({ auth: { getSession: noSession } });
  assert.equal((await demandsMod.createSupabaseDemandService(anon.client).listMine()).error.code, "UNAUTHENTICATED");
  assert.equal(anon.calls.length, 0);
});

// ─── Demandes du marché (Société) ─────────────────────────────────────────────

const marketRow = (id, over = {}) => ({
  id, reseller_id: "rev-1", demand_type: "general", product_id: "p-1", target_company_id: null, quantity: "8", unit: "tonne", country_id: "co-1", province_id: "pv-1", city: null,
  target_period_start: null, target_period_end: null, notes: null, status: "active", created_at: "2026-12-01T00:00:00Z",
  product: { id: "p-1", name: "Maïs", category: "Céréales", image_url: null }, province: { id: "pv-1", name: "Province A" }, country: { id: "co-1", name: "Pays d'essai" },
  responses: [], ...over,
});
const resp = (company_id, status) => ({ id: `r-${company_id.slice(-2)}-${status}`, company_id, status, proposed_quantity: "5", unit: null, unit_price: "40", currency: "USD", message: null, created_at: "2026-12-02T00:00:00Z", production: { id: "prod-1", title: "Maïs saison A" } });

test("demandes du marché : générales ou ciblant la société, refusées retirées, réponse de la société seulement ; lectures secondaires en panne = null", async () => {
  const f = fakeDb({ auth: { getSession: session }, responses: {
    company_members: [member],
    companies: [{ data: { id: COMPANY, name: "Société d'essai" }, error: null }],
    demands: [{ data: [
      marketRow("dm-1", { responses: [resp(OTHER_COMPANY, "proposed")] }),
      marketRow("dm-2", { demand_type: "production", target_company_id: COMPANY, responses: [resp(COMPANY, "proposed")] }),
      marketRow("dm-3", { responses: [resp(COMPANY, "refused")] }),
    ], error: null }],
    v_market_demands_aggregated: [{ data: [{ product_id: "p-1", product_name: "Maïs", product_category: "Céréales", province_id: "pv-1", province_name: "Province A", unit: "tonne", total_demands_count: 3, total_demanded_quantity: "24.00" }], error: null }],
    products: [networkError],
    provinces: [{ data: [{ id: "pv-1", name: "Province A" }], error: null }],
    productions: [{ data: [{ id: "prod-1", title: "Maïs saison A", expected_quantity: "100", unit: "tonne", status: "harvested", product_id: "p-1" }], error: null }],
  } });
  const r = await marketMod.createSupabaseMarketDemandService(f.client).getOverview();
  assert.deepEqual(r.data.demands.map((d) => [d.id, d.myResponse?.status ?? null, d.targetCompanyName]), [["dm-1", null, null], ["dm-2", "proposed", "Société d'essai"]], "réponse d'une autre société ignorée ; refusée retirée");
  assert.deepEqual(opsOf(f, "demands").slice(2, 4), [["or", `demand_type.eq.general,target_company_id.eq.${COMPANY}`], ["eq", "status", "active"]]);
  assert.equal(r.data.catalog, null, "catalogue en panne : null");
  assert.deepEqual(r.data.aggregates[0], { productId: "p-1", productName: "Maïs", productCategory: "Céréales", provinceId: "pv-1", provinceName: "Province A", unit: "tonne", demandsCount: 3, totalQuantity: 24 });
  assert.deepEqual(opsOf(f, "productions").slice(2), [["eq", "company_id", COMPANY], ["in", "status", ["growing", "harvested"]], ["order", "created_at", { ascending: false }]]);
});

test("demandes du marché : lecture principale en panne = erreur ; sans société FORBIDDEN sans lecture des demandes", async () => {
  const f = fakeDb({ auth: { getSession: session }, responses: {
    company_members: [member, nobody], companies: [{ data: { id: COMPANY, name: "S" }, error: null }, nobody], demands: [networkError],
  } });
  const svc = marketMod.createSupabaseMarketDemandService(f.client);
  assert.equal((await svc.getOverview()).error.code, "NETWORK");
  assert.equal((await svc.getOverview()).error.code, "FORBIDDEN");
  assert.equal(f.calls.filter((c) => c.key === "demands").length, 1);
});

test("fiche d'une demande du marché : réponse illisible = proposition bloquée ; revendeur sans coordonnées ; introuvable", async () => {
  const f = fakeDb({ auth: { getSession: session }, responses: {
    company_members: [member, member],
    demands: [{ data: { ...marketRow("dm-2"), target_company: { id: COMPANY, name: "Société d'essai" } }, error: null }, { data: null, error: null }],
    companies: [{ data: { id: COMPANY, name: "Société d'essai" }, error: null }],
    productions: [{ data: [], error: null }],
    demand_responses: [networkError],
    resellers: [{ data: { business_name: "Revendeur d'essai", reseller_type: "retailer", city: "Ville R" }, error: null }],
  } });
  const svc = marketMod.createSupabaseMarketDemandService(f.client);
  const d = (await svc.getDemand("dm-2")).data;
  assert.equal(d.proposalUnavailable, true);
  assert.equal(d.demand.myResponse, null);
  assert.deepEqual(d.reseller, { businessName: "Revendeur d'essai", resellerType: "retailer", city: "Ville R" });
  assert.equal(selectOf(f, "resellers"), "business_name, reseller_type, city", "aucune coordonnée du revendeur");
  assert.deepEqual(opsOf(f, "demand_responses").slice(2), [["eq", "demand_id", "dm-2"], ["eq", "company_id", COMPANY], ["maybeSingle"]]);
  assert.deepEqual(d.productions, [], "lue et vide : liste vide (≠ null)");
  assert.equal((await svc.getDemand("dm-absente")).error.code, "NOT_FOUND");
});

test("composition : les cinq contrats de lecture sont branchés quand l'application est configurée", () => {
  for (const name of ["demands", "companyProducts", "companyProductions", "companyCampaigns", "marketDemands"]) {
    assert.ok(supa.MOBILE_ENABLED_CONTRACTS.includes(name), name);
  }
  assert.equal(supa.MOBILE_ENABLED_CONTRACTS.includes("onboarding"), false, "onboarding attend toujours MP-2");
});
