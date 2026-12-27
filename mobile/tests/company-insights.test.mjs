/**
 * Graphiques, activité récente et avantages du tableau de bord Société (ADR-110) : textes du Web, calculs sur
 * les seules données lues, et lecture en échec toujours distincte d'un zéro. Aucun réseau.
 */
import "./helpers/aliases.mjs";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { fakeDb } from "./helpers/fakeSupabase.mjs";

const d = await import("../src/domain/companyInsights.ts");
const { createSupabaseCompanyDashboardService } = await import("../src/services/supabase/companyDashboard.ts");

const web = (path) =>
  readFileSync(new URL(`../../src/components/${path}`, import.meta.url), "utf8").replace(/&apos;/g, "'").replace(/\s+/g, " ");
const chart = web("company/dashboard/CompanyDemandTrendChart.tsx");
const geo = web("company/dashboard/CompanyDemandGeoChart.tsx");
const recent = web("company/dashboard/CompanyRecentActivity.tsx");
const benefits = web("landing/PlatformBenefits.tsx");

const trend = {
  monthKeys: ["2026-07", "2026-08", "2026-09", "2026-10", "2026-11", "2026-12"],
  actives: [
    { monthKey: "2026-12", quantity: 10, count: 2, unit: "tonne", productId: "p1", productName: "Maïs" },
    { monthKey: "2026-11", quantity: 5, count: 1, unit: "tonne", productId: "p2", productName: "Manioc" },
    { monthKey: "2026-12", quantity: 40, count: 1, unit: "sac_50kg", productId: "p1", productName: "Maïs" },
  ],
  historique: [{ monthKey: "2026-08", quantity: 7, count: 3, unit: "tonne", productId: "p3", productName: "Riz" }],
};

test("textes des graphiques et de l'activité récente : ceux du Web", () => {
  for (const text of [d.TREND_TEXTS.title, ...Object.values(d.TREND_TEXTS.descriptions), d.TREND_TEXTS.oneUnit, d.TREND_TEXTS.total]) {
    assert.ok(chart.includes(text), text);
  }
  for (const { title, description } of Object.values(d.TREND_TEXTS.empty)) {
    assert.ok(chart.includes(title), title);
    assert.ok(chart.includes(description), description);
  }
  for (const { label } of [...d.TREND_PERIMETER_OPTIONS, ...d.TREND_MODE_OPTIONS]) assert.ok(chart.includes(label), label);
  for (const text of [d.REGIONS_TEXTS.title, d.REGIONS_TEXTS.multiUnit, d.REGIONS_TEXTS.emptyTitle, d.REGIONS_TEXTS.empty, d.REGIONS_TEXTS.total]) {
    assert.ok(geo.includes(text), text);
  }
  for (const block of [d.RECENT_TEXTS.demands, d.RECENT_TEXTS.orders]) {
    for (const key of ["title", "subtitle", "emptyTitle", "empty", "more"]) assert.ok(recent.includes(block[key]), block[key]);
  }
  assert.ok(recent.includes(d.RECENT_TEXTS.seeAll));
});

test("avantages : textes du Web, sans ajout ; un seul mot retiré, propre à une autre filière", () => {
  assert.equal(d.PLATFORM_BENEFITS.length, 4);
  for (const benefit of d.PLATFORM_BENEFITS) {
    assert.ok(benefits.includes(benefit.title), benefit.title);
    assert.ok(benefits.includes(benefit.subtitle), benefit.subtitle);
    if (benefit.key === "logistics") {
      assert.ok(benefits.replace(" champignonnière", "").includes(benefit.description), benefit.description);
    } else assert.ok(benefits.includes(benefit.description), benefit.description);
  }
  // Affichés sur les deux tableaux de bord.
  for (const path of ["../app/company/(tabs)/index.tsx", "../app/reseller/(tabs)/index.tsx"]) {
    assert.match(readFileSync(new URL(path, import.meta.url), "utf8"), /<AdvantagesCard accountType="(company|reseller)" \/>/, path);
  }
});

test("tendance : une unité à la fois, jamais additionnée à une autre ; nombre de demandes toutes unités", () => {
  const choice = { perimeter: "actives", productId: d.ALL_TREND_PRODUCTS, mode: "volume", unitKey: null };
  const volume = d.buildTrendView(trend, choice);
  assert.equal(volume.selected.unitKey, "tonne", "unité la plus demandée d'abord");
  assert.deepEqual(volume.values, [0, 0, 0, 0, 5, 10]);
  assert.equal(d.trendTotalText(volume), "15 tonnes");
  const bags = d.buildTrendView(trend, { ...choice, unitKey: "sac_50kg" });
  assert.deepEqual(bags.values, [0, 0, 0, 0, 0, 40]);
  const count = d.buildTrendView(trend, { ...choice, mode: "count" });
  assert.equal(count.selected, null);
  assert.deepEqual(count.values, [0, 0, 0, 0, 1, 3]);
  assert.equal(d.trendTotalText(count), "4 demandes");
  assert.deepEqual(d.trendMonthDetail(count, 5), { month: "Décembre", main: "3 demandes", lines: ["10 tonnes", "40 sacs de 50 kg"] });

  const maize = d.buildTrendView(trend, { ...choice, productId: "p1" });
  assert.deepEqual(maize.values, [0, 0, 0, 0, 0, 10]);
  assert.deepEqual(d.trendProducts(trend).map((p) => p.name), ["Maïs", "Manioc", "Riz"]);
  const history = d.buildTrendView(trend, { ...choice, perimeter: "historique", mode: "count" });
  assert.equal(history.totalCount, 3);
});

test("libellés : mois en français, rangs, barres toujours visibles sans dépasser", () => {
  assert.equal(d.monthLabel("2026-12", "long"), "Décembre");
  assert.equal(d.monthLabel("2026-08", "short"), "Août");
  assert.deepEqual([0, 1, 9].map(d.regionRankLabel), ["1er", "2e", "10e"]);
  assert.deepEqual([0, 1, 50, 130].map(d.regionBarWidth), ["4%", "4%", "50%", "100%"]);
});

// ─── Lecture ─────────────────────────────────────────────────────────────────

const USER = "00000000-0000-4000-8000-0000000000a1";
const COMPANY = "00000000-0000-4000-9000-0000000000a1";
const session = { data: { session: { user: { id: USER, email: "compte@essai.invalid" } } }, error: null };
const member = { data: { company_id: COMPANY }, error: null };
const network = { data: null, error: { message: "TypeError: Network request failed" } };
const insights = (responses) => {
  const f = fakeDb({ auth: { getSession: session }, responses: { company_members: [member], ...responses } });
  return { f, run: () => createSupabaseCompanyDashboardService(f.client).getInsights() };
};
const region = (id, province, quantity, unit) => ({
  id, province_id: province, quantity, unit, created_at: "2026-12-20T08:00:00Z",
  products: { name: "Maïs", category: "Céréales" }, provinces: { id: province, name: `Province ${province}` },
});

test("lecture : agrégats de la société, régions et dernières commandes ; mois du fuseau de la société", async () => {
  const { f, run } = insights({
    "rpc:company_demand_trend": [{ data: [
      { mois: "2026-12", perimetre: "actives", total_quantity: "12.5", demand_count: "2", unit: "tonne", product_id: "p1", product_name: "Maïs" },
      { mois: "2026-11", perimetre: "historique", total_quantity: "3", demand_count: 1, unit: "tonne", product_id: "p1", product_name: "Maïs" },
    ], error: null }],
    "rpc:company_local_today": [{ data: "2026-12-27", error: null }],
    demands: [{ data: [region("d1", "A", "10", "tonne"), region("d2", "A", "2", "tonne"), region("d3", "B", "4", "tonne")], error: null }],
    orders: [{ data: [{ id: "o1", order_number: "CMD-1", total_amount: "100", currency: "USD", status: "delivered", created_at: "2026-12-20T00:00:00Z", reseller: { business_name: "Revendeur d'essai" } }], error: null }],
  });
  const r = await run();
  assert.equal(r.ok, true);
  assert.deepEqual(r.data.trend.data.monthKeys, ["2026-07", "2026-08", "2026-09", "2026-10", "2026-11", "2026-12"]);
  assert.deepEqual(r.data.trend.data.actives, [{ monthKey: "2026-12", quantity: 12.5, count: 2, unit: "tonne", productId: "p1", productName: "Maïs" }]);
  assert.equal(r.data.trend.data.historique.length, 1);
  assert.deepEqual(r.data.regions.data.provinces.map((p) => [p.provinceName, p.demandsCount, p.units[0].percentage]), [["Province A", 2, 75], ["Province B", 1, 25]]);
  assert.equal(r.data.recentOrders.data[0].orderNumber, "CMD-1");
  assert.deepEqual(f.calls.find((c) => c.key === "rpc:company_demand_trend").ops[0], ["rpc", "company_demand_trend", { p_company_id: COMPANY }]);
  const columns = f.calls.map((c) => c.ops.find((o) => o[0] === "select")?.[1] ?? "").join(" ");
  assert.doesNotMatch(columns, /phone|email|address|qr_code_token|notes/, "ni coordonnée, ni jeton, ni note");
});

test("lecture en échec : « indisponible » bloc par bloc, jamais zéro", async () => {
  const { run } = insights({
    "rpc:company_demand_trend": [network],
    "rpc:company_local_today": [network],
    demands: [network],
    orders: [{ data: [], error: null }],
  });
  const r = await run();
  assert.deepEqual(r.data, { trend: { ok: false }, regions: { ok: false }, recentOrders: { ok: true, data: [] } });
});
