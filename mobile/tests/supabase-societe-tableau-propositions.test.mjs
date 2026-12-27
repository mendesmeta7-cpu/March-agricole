// Tableau de bord de la Société (lectures directes du Web, D-19) et écritures de la Société sur les
// demandes du marché (refus, proposition : écritures du Web sous la garde de la 030). Double du client
// (helpers/fakeSupabase.mjs) : aucun réseau. Valeurs d'essai seulement (Règle 2).
import "./helpers/aliases.mjs";
import { test } from "node:test";
import assert from "node:assert/strict";
import { fakeDb } from "./helpers/fakeSupabase.mjs";

const dashMod = await import("../src/services/supabase/companyDashboard.ts");
const marketMod = await import("../src/services/supabase/marketDemands.ts");
const supa = await import("../src/services/supabase/index.ts");
const domain = await import("../src/domain/companyDashboard.ts");
const mobTotals = await import("../src/services/supabase/rules/currencyTotals.ts");
const webTotals = await import(new URL("../../src/lib/utils/currencyTotals.ts", import.meta.url).href);

const USER = "00000000-0000-4000-8000-0000000000a1";
const COMPANY = "00000000-0000-4000-9000-0000000000a1";
const OTHER_COMPANY = "00000000-0000-4000-9000-0000000000b1";
const DEMAND = "00000000-0000-4000-a000-0000000000d1";
const PRODUCTION = "00000000-0000-4000-b000-0000000000f1";
const session = { data: { session: { user: { id: USER, email: "compte@essai.invalid" } } }, error: null };
const noSession = { data: { session: null }, error: null };
const member = { data: { company_id: COMPANY }, error: null };
const nobody = { data: null, error: null };
const networkError = { data: null, error: { message: "TypeError: Network request failed" } };
const denied = { data: null, error: { code: "42501", message: "permission denied for table orders" } };
const callsOf = (f, key) => f.calls.filter((c) => c.key === key);
const opsOf = (f, key, i = 0) => callsOf(f, key)[i].ops;
const selectOf = (f, key, i = 0) => opsOf(f, key, i).find((o) => o[0] === "select")[1];
const inDays = (n) => new Date(Date.now() + n * 86_400_000).toISOString().slice(0, 10);

// ─── Parité des totaux (copie du Web) ─────────────────────────────────────────

test("totaux par devise et par unité : mêmes résultats que le module du Web", () => {
  const items = [
    { a: 10.005, c: "usd", q: "2.5", u: " Tonne " }, { a: "3", c: "CDF", q: 1, u: "tonne" }, { a: "x", c: "USD", q: "y", u: "sac_50kg" },
    { a: 7, c: "EUR", q: 4, u: "" }, { a: null, c: null, q: null, u: null }, { a: 0.1, c: "USD", q: 0.2, u: "kg" }, { a: 0.2, c: "USD", q: 0.1, u: "KG" },
  ];
  for (const list of [items, [], null, undefined]) {
    assert.deepEqual(mobTotals.sumByCurrency(list, (i) => i.a, (i) => i.c), webTotals.sumByCurrency(list, (i) => i.a, (i) => i.c));
    assert.deepEqual(mobTotals.sumByUnit(list, (i) => i.q, (i) => i.u), webTotals.sumByUnit(list, (i) => i.q, (i) => i.u));
  }
});

// ─── Tableau de bord ──────────────────────────────────────────────────────────

const companyHead = { data: { id: COMPANY, name: "Société d'essai", verification_status: "verified", provinces: { name: "Province E" }, countries: [{ name: "Pays E" }] }, error: null };
const campaignRow = (over = {}) => ({
  id: "c-1", title: "Campagne d'essai", status: "active", marketable_quantity: "30", unit: "tonne", start_date: inDays(-10), end_date: inDays(5),
  campaign_destinations: [{ id: "dst-1", city_name: "Ville D", order_deadline_date: inDays(3) }],
  stock_reservations: [{ quantity: "4", status: "active" }, { quantity: "6", status: "confirmed" }, { quantity: "9", status: "released" }],
  ...over,
});
const marketRow = (id, over = {}) => ({
  id, reseller_id: "r-1", demand_type: "general", product_id: "p-1", target_company_id: null, quantity: "10", unit: "tonne", country_id: "co-1", province_id: "pv-1",
  city: null, target_period_start: null, target_period_end: null, notes: null, status: "active", created_at: "2026-12-01T00:00:00Z",
  product: { id: "p-1", name: "Maïs", category: "Céréales", image_url: null }, province: { id: "pv-1", name: "Province D" }, country: { id: "co-1", name: "Pays E" }, responses: [],
  ...over,
});
const resp = (company_id, status) => ({ id: `r-${status}`, company_id, status, proposed_quantity: "5", unit: null, unit_price: "40", currency: "USD", message: null, created_at: "2026-12-02T00:00:00Z", production: null });
const financialRow = (status, amount, currency) => ({ status, total_amount: String(amount), currency, created_at: "2026-12-01T00:00:00Z", delivered_at: status === "delivered" ? "2026-12-02T00:00:00Z" : null });

function dashboardResponses(over = {}) {
  return {
    company_members: [member],
    companies: [companyHead],
    company_products: [{ data: null, error: null, count: 2 }],
    productions: [{ data: [{ id: "pr-1", status: "growing" }, { id: "pr-2", status: "harvested" }, { id: "pr-3", status: "draft" }], error: null }],
    campaigns: [{ data: [campaignRow(), campaignRow({ id: "c-2", status: "active", end_date: inDays(-1), unit: "sac_50kg" }), campaignRow({ id: "c-3", status: "draft" })], error: null }],
    demands: [{ data: [
      marketRow("dm-1"),
      marketRow("dm-2", { quantity: "4", unit: "Tonne", responses: [resp(COMPANY, "proposed")] }),
      marketRow("dm-3", { responses: [resp(COMPANY, "refused")] }),
      marketRow("dm-4", { quantity: "3", unit: "sac_50kg", responses: [resp(OTHER_COMPANY, "proposed")] }),
    ], error: null }],
    orders: [
      { data: [{ id: "o-1", order_number: "CMD-ESSAI-1", total_amount: "100", currency: "USD", status: "pending", created_at: "2026-12-03T00:00:00Z", reseller: { business_name: "Revendeur d'essai" } }], error: null },
      { data: [financialRow("pending", 100, "USD"), financialRow("ready", 50, "CDF"), financialRow("delivered", 20, "USD"), financialRow("cancelled", 999, "USD")], error: null },
    ],
    ...over,
  };
}

test("tableau de bord : mêmes lectures et mêmes calculs que le Web, périmètre de la société", async () => {
  const f = fakeDb({ auth: { getSession: session }, responses: dashboardResponses() });
  const r = await dashMod.createSupabaseCompanyDashboardService(f.client).getDashboard();
  assert.equal(r.ok, true);
  const d = r.data;
  // Ni logo ni nom de contact dans cet essai : les deux sont vides, jamais inventés (ADR-110).
  assert.deepEqual(d.company, { name: "Société d'essai", logoUrl: null, userName: null, verificationStatus: "verified", location: "Province E, Pays E" });
  assert.deepEqual(d.productsCount, { ok: true, data: 2 });
  assert.deepEqual(d.productions, { ok: true, data: { total: 3, growing: 1, harvested: 1 } });
  // c-2 est expirée (statut effectif « completed ») ; c-3 est un brouillon : seule c-1 est active.
  assert.equal(d.campaigns.data.activeCount, 1);
  assert.equal(d.campaigns.data.totalCount, 3);
  assert.deepEqual(d.campaigns.data.reservedByUnit, { tonne: 10 }, "réservations actives et livrées, jamais les libérées");
  assert.deepEqual(d.campaigns.data.availableByUnit, { tonne: 20 });
  assert.deepEqual(d.campaigns.data.active[0].destinations, [{ id: "dst-1", cityName: "Ville D", orderDeadlineDate: inDays(3) }]);
  // Demande refusée par la société retirée (A2) ; réponse d'une autre société ignorée.
  assert.deepEqual(d.demands.data, { totalActive: 3, needingResponse: 2, demandedByUnit: { tonne: 14, sac_50kg: 3 } });
  assert.deepEqual(d.pendingDemands.data.map((p) => p.id), ["dm-1", "dm-4"]);
  assert.deepEqual(d.orders.data, { total: 4, toProcess: 2, delivered: 1, revenueByCurrency: { CDF: 50, USD: 120 }, pendingCount: 1 });
  assert.deepEqual(d.ordersToProcess.data[0], { id: "o-1", orderNumber: "CMD-ESSAI-1", resellerName: "Revendeur d'essai", totalAmount: 100, currency: "USD", status: "pending", createdAt: "2026-12-03T00:00:00Z" });
  assert.equal(d.financialOrders.data.length, 4);

  // Chaque lecture est limitée à la société ; aucune coordonnée, aucun jeton, aucune note.
  for (const key of ["company_products", "productions", "campaigns"]) assert.deepEqual(opsOf(f, key)[2], ["eq", "company_id", COMPANY], key);
  assert.deepEqual(opsOf(f, "orders", 0).slice(2, 5), [["eq", "company_id", COMPANY], ["in", "status", ["pending", "confirmed", "preparing", "ready"]], ["order", "created_at", { ascending: false }]]);
  assert.deepEqual(opsOf(f, "orders", 1).slice(2), [["eq", "company_id", COMPANY], ["order", "created_at", { ascending: false }], ["order", "id", { ascending: false }], ["range", 0, 999]]);
  const columns = f.calls.map((c) => c.ops.find((o) => o[0] === "select")?.[1] ?? "").join(" ");
  assert.ok(!/qr_code_token|notes|phone|email|address/.test(columns.replace(/notes,\s*status/, "")), "ni jeton, ni coordonnée");
  assert.ok(!/\bnotes\b/.test(selectOf(f, "company_products")), "aucune note interne");
  assert.equal(selectOf(f, "companies", 0), dashMod.DASHBOARD_COMPANY_COLUMNS);

  // Alertes du domaine (ordre du Web) à partir des blocs lus.
  const alerts = domain.buildDashboardAlerts(d);
  assert.deepEqual(alerts.map((a) => a.type), ["pending_orders", "campaign_ending"]);
});

test("tableau de bord : une lecture en échec rend son bloc indisponible, jamais un zéro", async () => {
  const f = fakeDb({ auth: { getSession: session }, responses: dashboardResponses({
    company_products: [networkError], productions: [denied], campaigns: [networkError], demands: [networkError],
    orders: [denied, networkError],
  }) });
  const r = await dashMod.createSupabaseCompanyDashboardService(f.client).getDashboard();
  assert.equal(r.ok, true, "l'en-tête est lu : le tableau de bord s'affiche");
  for (const key of ["productsCount", "productions", "campaigns", "demands", "orders", "pendingDemands", "ordersToProcess", "financialOrders"]) {
    assert.deepEqual(r.data[key], { ok: false }, key);
  }
  assert.deepEqual(domain.buildFirstSteps(r.data).map((s) => s.done), [null, null, null], "« indisponible », jamais « à faire »");
  assert.equal(domain.buildDashboardAlerts(r.data)[0].id, "partial-data");
});

test("tableau de bord : en-tête illisible, sans société, sans session", async () => {
  const down = fakeDb({ auth: { getSession: session }, responses: { company_members: [member], companies: [networkError] } });
  const r1 = await dashMod.createSupabaseCompanyDashboardService(down.client).getDashboard();
  assert.equal(r1.error.code, "NETWORK");
  assert.equal(callsOf(down, "orders").length, 0, "aucun bloc lu sans en-tête");

  const none = fakeDb({ auth: { getSession: session }, responses: { company_members: [nobody], companies: [nobody] } });
  const r2 = await dashMod.createSupabaseCompanyDashboardService(none.client).getDashboard();
  assert.equal(r2.error.code, "FORBIDDEN");
  assert.equal(callsOf(none, "productions").length, 0);

  const anon = fakeDb({ auth: { getSession: noSession } });
  assert.equal((await dashMod.createSupabaseCompanyDashboardService(anon.client).getDashboard()).error.code, "UNAUTHENTICATED");
  assert.equal(anon.calls.length, 0);
});

test("tableau de bord : commandes financières lues par pages de 1 000, sans troncature", async () => {
  const page = Array.from({ length: 1000 }, () => financialRow("delivered", 1, "USD"));
  const f = fakeDb({ auth: { getSession: session }, responses: dashboardResponses({
    orders: [{ data: [], error: null }, { data: page, error: null }, { data: [financialRow("pending", 5, "CDF")], error: null }],
  }) });
  const r = await dashMod.createSupabaseCompanyDashboardService(f.client).getDashboard();
  assert.equal(r.data.financialOrders.data.length, 1001);
  assert.deepEqual(opsOf(f, "orders", 2).at(-1), ["range", 1000, 1999]);
  assert.deepEqual(r.data.orders.data.revenueByCurrency, { CDF: 5, USD: 1000 });
  // Une page en échec rend tout le bloc indisponible (aucun total partiel).
  const g = fakeDb({ auth: { getSession: session }, responses: dashboardResponses({ orders: [{ data: [], error: null }, { data: page, error: null }, networkError] }) });
  const r2 = await dashMod.createSupabaseCompanyDashboardService(g.client).getDashboard();
  assert.deepEqual(r2.data.financialOrders, { ok: false });
  assert.deepEqual(r2.data.orders, { ok: false });
});

test("composition : tableau de bord branché quand l'application est configurée ; onboarding attend MP-2", () => {
  assert.ok(supa.MOBILE_ENABLED_CONTRACTS.includes("companyDashboard"));
  assert.equal(supa.MOBILE_ENABLED_CONTRACTS.includes("onboarding"), true);
  const services = supa.createSupabaseServices(fakeDb().client, { config: { url: "https://essai.invalid", anonKey: "x", webUrl: null }, contracts: ["companyDashboard"] });
  assert.equal(typeof services.companyDashboard.getDashboard, "function");
});

// ─── Refus ────────────────────────────────────────────────────────────────────

test("refus : réponse « refused » de la société, après lecture de ses réponses (refuseDemandAction du Web)", async () => {
  const f = fakeDb({ auth: { getSession: session }, responses: { company_members: [member], demand_responses: [noAnswer, saved] } });
  const r = await marketMod.createSupabaseMarketDemandService(f.client).refuse(DEMAND);
  assert.equal(r.ok, true);
  assert.deepEqual(opsOf(f, "demand_responses", 0).slice(2), [["eq", "demand_id", DEMAND], ["eq", "company_id", COMPANY]]);
  assert.deepEqual(opsOf(f, "demand_responses", 1).slice(1), [
    ["insert", { demand_id: DEMAND, company_id: COMPANY, production_id: null, status: "refused" }], ["select", "id"], ["single"],
  ]);
});

test("refus : message de la garde montré, technique masqué, réseau gardé ; identifiant mal formé sans requête", async () => {
  const guard = { data: null, error: { code: "P0001", message: "Cette proposition a déjà été convertie en commande et ne peut plus être modifiée." } };
  const tech = { data: null, error: { code: "23503", message: "insert or update on table violates foreign key constraint" } };
  const f = fakeDb({ auth: { getSession: session }, responses: {
    company_members: [member, member, member, member], demand_responses: [noAnswer, guard, noAnswer, tech, noAnswer, networkError],
  } });
  const svc = marketMod.createSupabaseMarketDemandService(f.client);
  assert.deepEqual((await svc.refuse(DEMAND)).error, { code: "VALIDATION", message: guard.error.message });
  assert.deepEqual((await svc.refuse(DEMAND)).error, { code: "VALIDATION", message: marketMod.REFUSE_FAILED_MESSAGE });
  assert.equal((await svc.refuse(DEMAND)).error.code, "NETWORK");
  assert.equal((await svc.refuse("pas-un-uuid")).error.code, "NOT_FOUND");
  assert.equal(callsOf(f, "demand_responses").length, 6, "une lecture puis une écriture par refus, aucune pour l'identifiant mal formé");
});

// ─── Proposition ──────────────────────────────────────────────────────────────

const input = (over = {}) => ({ demandId: DEMAND, productionId: PRODUCTION, proposedQuantity: 12.5, unitPrice: 40, currency: "USD", message: "  Livraison possible  ", ...over });
const ownProduction = { data: { id: PRODUCTION, product_id: "p-1", unit: "tonne", company_id: COMPANY }, error: null };
const visibleDemand = { data: { id: DEMAND, product_id: "p-1" }, error: null };
/** Écriture d'une réponse : réponses de la société relues d'abord, puis ligne enregistrée. */
const noAnswer = { data: [], error: null };
const saved = { data: { id: "resp-essai" }, error: null };

test("proposition : contrôles du Web, production de la société, même produit, unité de la production, puis notification", async () => {
  const f = fakeDb({ auth: { getSession: session }, responses: {
    company_members: [member], productions: [ownProduction], demands: [visibleDemand],
    demand_responses: [noAnswer, saved], "rpc:notify_reseller_of_demand_response": [{ data: null, error: null }],
  } });
  const r = await marketMod.createSupabaseMarketDemandService(f.client).propose(input());
  assert.deepEqual(r, { ok: true, data: { message: marketMod.PROPOSAL_SENT_MESSAGE } });
  assert.deepEqual(opsOf(f, "productions").slice(2), [["eq", "id", PRODUCTION], ["eq", "company_id", COMPANY], ["maybeSingle"]]);
  const [op, values] = opsOf(f, "demand_responses", 1)[1];
  assert.equal(op, "insert");
  assert.deepEqual(values, {
    demand_id: DEMAND, company_id: COMPANY, production_id: PRODUCTION, proposed_quantity: 12.5, unit: "tonne", unit_price: 40, currency: "USD",
    message: "Livraison possible", estimated_delivery_date: null, status: "proposed",
  });
  // MP-1 (D-12) branché le 2026-12-19 : sans date saisie, la colonne est écrite à null (comme le Web).
  assert.deepEqual(opsOf(f, "rpc:notify_reseller_of_demand_response")[0], ["rpc", "notify_reseller_of_demand_response", { p_response_id: "resp-essai" }]);
});

test("proposition : refus avant tout envoi avec les messages du Web", async () => {
  const f = fakeDb({ auth: { getSession: session }, responses: { company_members: Array(8).fill(member) } });
  const svc = marketMod.createSupabaseMarketDemandService(f.client);
  const cases = [
    [{ productionId: "" }, "Veuillez sélectionner une production réelle de votre exploitation."],
    [{ proposedQuantity: 0 }, "La quantité proposée doit être un nombre fini et strictement supérieur à zéro."],
    [{ proposedQuantity: Number.NaN }, "La quantité proposée doit être un nombre fini et strictement supérieur à zéro."],
    [{ proposedQuantity: 1e9 }, "La quantité proposée dépasse la limite maximale autorisée."],
    [{ unitPrice: -1 }, "Le prix unitaire doit être un nombre fini et strictement supérieur à zéro."],
    [{ unitPrice: 1e9 }, "Le prix unitaire dépasse la limite maximale autorisée."],
    [{ currency: "EUR" }, "Devise invalide. Seules les devises CDF et USD sont acceptées."],
    [{ productionId: "pas-un-uuid" }, marketMod.PROPOSAL_PRODUCTION_NOT_OWNED_MESSAGE],
  ];
  for (const [over, message] of cases) assert.deepEqual((await svc.propose(input(over))).error, { code: "VALIDATION", message }, message);
  assert.equal(f.calls.filter((c) => c.key !== "company_members").length, 0, "rien n'est lu ni écrit");
});

test("proposition : production d'une autre société, demande invisible, produit différent ; aucune écriture", async () => {
  const f = fakeDb({ auth: { getSession: session }, responses: {
    company_members: [member, member, member, member], productions: [nobody, ownProduction, ownProduction, networkError],
    demands: [nobody, { data: { id: DEMAND, product_id: "p-2" }, error: null }],
  } });
  const svc = marketMod.createSupabaseMarketDemandService(f.client);
  assert.deepEqual((await svc.propose(input())).error, { code: "VALIDATION", message: marketMod.PROPOSAL_PRODUCTION_NOT_OWNED_MESSAGE });
  assert.deepEqual((await svc.propose(input())).error, { code: "NOT_FOUND", message: "Demande introuvable." });
  assert.deepEqual((await svc.propose(input())).error, { code: "VALIDATION", message: marketMod.PROPOSAL_PRODUCT_MISMATCH_MESSAGE });
  assert.equal((await svc.propose(input())).error.code, "NETWORK");
  assert.equal(callsOf(f, "demand_responses").length, 0);
});

test("proposition : refus de la garde 030 montré tel quel ; notification en échec n'annule pas la proposition", async () => {
  const closed = { data: null, error: { code: "P0001", message: "Cette demande n'est plus ouverte aux propositions." } };
  const f = fakeDb({ auth: { getSession: session }, responses: {
    company_members: [member, member], productions: [ownProduction, ownProduction], demands: [visibleDemand, visibleDemand],
    demand_responses: [noAnswer, closed, noAnswer, saved],
    "rpc:notify_reseller_of_demand_response": [new Error("Network request failed")],
  } });
  const svc = marketMod.createSupabaseMarketDemandService(f.client);
  assert.deepEqual((await svc.propose(input())).error, { code: "VALIDATION", message: closed.error.message });
  assert.equal((await svc.propose(input())).ok, true);
});

test("proposition et refus sans session ni société : aucune requête d'écriture", async () => {
  const anon = fakeDb({ auth: { getSession: noSession } });
  const svc = marketMod.createSupabaseMarketDemandService(anon.client);
  assert.equal((await svc.propose(input())).error.code, "UNAUTHENTICATED");
  assert.equal((await svc.refuse(DEMAND)).error.code, "UNAUTHENTICATED");
  assert.equal(anon.calls.length, 0);
  const none = fakeDb({ auth: { getSession: session }, responses: { company_members: [nobody, nobody], companies: [nobody, nobody] } });
  const svc2 = marketMod.createSupabaseMarketDemandService(none.client);
  assert.equal((await svc2.propose(input())).error.code, "FORBIDDEN");
  assert.equal((await svc2.refuse(DEMAND)).error.code, "FORBIDDEN");
  assert.equal(callsOf(none, "demand_responses").length, 0);
});
