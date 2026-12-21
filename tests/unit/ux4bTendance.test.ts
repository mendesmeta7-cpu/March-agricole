// Lot UX 4B (ADR-106, 2026-12-18) : le graphique de tendance lit l'agrégat mensuel de
// company_demand_trend (migration 050) ; deux représentations, mois du fuseau de la société.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { buildMonthlySeriesByUnit, countByMonth, lastMonthKeysUntil } from "../../src/lib/utils/unitSeries.ts";

const MOIS = ["2026-07", "2026-08", "2026-09", "2026-10", "2026-11", "2026-12"];

test("fenêtre de 6 mois calculée sans fuseau à partir de la date locale de la société", () => {
  assert.deepEqual(lastMonthKeysUntil("2026-12-18", 6), MOIS);
  assert.deepEqual(lastMonthKeysUntil("2027-02-01", 6), ["2026-09", "2026-10", "2026-11", "2026-12", "2027-01", "2027-02"]);
  assert.deepEqual(lastMonthKeysUntil("2026-01-31", 3), ["2025-11", "2025-12", "2026-01"]);
  assert.deepEqual(lastMonthKeysUntil("18/12/2026", 6), []);
});

test("un point agrégé compte pour son nombre de demandes, sans addition entre unités", () => {
  const points = [
    { monthKey: "2026-12", quantity: 13, unit: "tonne", weight: 3 },
    { monthKey: "2026-12", quantity: 600, unit: "tonne", weight: 600 },
    { monthKey: "2026-11", quantity: 40, unit: "sac", weight: 2 },
    { monthKey: "2025-01", quantity: 99, unit: "tonne", weight: 9 }, // hors fenêtre
  ];
  const series = buildMonthlySeriesByUnit(points, MOIS);
  const tonne = series.find((s) => s.unitKey === "tonne");
  const sac = series.find((s) => s.unitKey === "sac");
  assert.ok(tonne && sac);
  assert.equal(tonne.values[5], 613);
  assert.equal(tonne.counts[5], 603);
  assert.equal(tonne.count, 603);
  assert.equal(sac.values[4], 40);
  assert.equal(sac.count, 2);
  assert.deepEqual(countByMonth(points, MOIS), [0, 0, 0, 0, 2, 603]);
});

test("mois précalculé prioritaire sur la date ; mois mal formé ignoré ; poids invalide = 1", () => {
  const points = [
    { monthKey: "2026-10", date: "2026-12-05T10:00:00Z", quantity: 1, unit: "tonne" },
    { monthKey: "octobre", quantity: 5, unit: "tonne", weight: 4 },
    { monthKey: "2026-09", quantity: 2, unit: "tonne", weight: -3 },
  ];
  assert.deepEqual(countByMonth(points, MOIS), [0, 0, 1, 1, 0, 0]);
});

test("les points datés (anciens appels) gardent le même comportement", () => {
  const points = [{ date: new Date(2026, 11, 3), quantity: 2, unit: "tonne" }];
  assert.deepEqual(countByMonth(points, MOIS), [0, 0, 0, 0, 0, 1]);
});

test("tableau de bord : agrégat de la base, plus de lecture limitée à 500 demandes", () => {
  const page = readFileSync("src/app/dashboard/company/page.tsx", "utf8");
  assert.match(page, /rpc\("company_demand_trend", \{ p_company_id: companyId \}\)/);
  assert.match(page, /getCompanyLocalToday\(supabase, companyId\)/);
  assert.doesNotMatch(page, /sixMonthsAgo/);
  const chart = readFileSync("src/components/company/dashboard/CompanyDemandTrendChart.tsx", "utf8");
  assert.match(chart, /Demandes actives/);
  assert.match(chart, /Historique/);
  assert.doesNotMatch(chart, />\s*Données réelles\s*</);
});
