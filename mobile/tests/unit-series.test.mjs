/**
 * Séries et répartitions par unité (graphiques du tableau de bord Société) : mêmes résultats que le module du
 * Web, sur des cas ordinaires et des cas limites (BR-FIN-04 : jamais d'addition entre unités).
 */
import "./helpers/aliases.mjs";
import assert from "node:assert/strict";
import { test } from "node:test";

const mobile = await import("../src/domain/unitSeries.ts");
const web = await import(new URL("../../src/lib/utils/unitSeries.ts", import.meta.url).href);

const MONTHS = ["2026-07", "2026-08", "2026-09", "2026-10", "2026-11", "2026-12"];
const POINTS = [
  { monthKey: "2026-12", quantity: 10, unit: "tonne", weight: 2 },
  { monthKey: "2026-12", quantity: "2.5", unit: " Tonne ", weight: 1 },
  { monthKey: "2026-08", quantity: 0.1, unit: "sac_50kg" },
  { monthKey: "2026-08", quantity: 0.2, unit: "sac_50kg", weight: 0 },
  { monthKey: "2026-06", quantity: 99, unit: "tonne", weight: 4 },
  { monthKey: "illisible", quantity: 5, unit: "tonne" },
  { monthKey: "2026-10", quantity: null, unit: null, weight: 3 },
  { monthKey: "2026-11", quantity: "x", unit: "", weight: -2 },
];
const ROWS = [
  { provinceId: "p1", provinceName: "Kinshasa", quantity: 10, unit: "tonne" },
  { provinceId: "p2", provinceName: "Équateur", quantity: 20, unit: "tonne" },
  { provinceId: "p1", provinceName: "Kinshasa", quantity: "3", unit: "sac_50kg" },
  { provinceId: "p3", provinceName: "Haut-Katanga", quantity: 0, unit: "tonne" },
  { provinceId: "p2", provinceName: "Équateur", quantity: null, unit: null },
  { provinceId: "p4", provinceName: "Kwilu", quantity: 1, unit: "Tonne" },
];

test("séries mensuelles et nombres de demandes : identiques au Web", () => {
  for (const points of [POINTS, [], POINTS.slice(0, 2)]) {
    assert.deepEqual(mobile.buildMonthlySeriesByUnit(points, MONTHS), web.buildMonthlySeriesByUnit(points, MONTHS));
    assert.deepEqual(mobile.countByMonth(points, MONTHS), web.countByMonth(points, MONTHS));
  }
  for (const day of ["2026-12-27", "2026-01-31", "2024-02-29", "pas une date"]) {
    assert.deepEqual(mobile.lastMonthKeysUntil(day, 6), web.lastMonthKeysUntil(day, 6), day);
  }
});

test("répartition par province, classement et pourcentages : identiques au Web", () => {
  for (const list of [ROWS, [], ROWS.slice(3, 4)]) {
    const mine = mobile.buildProvinceBreakdownByUnit(list);
    assert.deepEqual(mine, web.buildProvinceBreakdownByUnit(list));
    for (const { unitKey } of mine.unitTotals) {
      // Même classement ; seul le nom du champ des volumes diffère (`units` ici, `quantitiesByUnit` sur le Web).
      const ranking = (list) => list.map(({ province, share }) => [province.provinceId, share]);
      assert.deepEqual(
        ranking(mobile.rankProvincesByUnit(mine.provinces, unitKey)),
        ranking(web.rankProvincesByUnit(mine.provinces.map((p) => ({ ...p, quantitiesByUnit: p.units })), unitKey))
      );
    }
  }
  for (const values of [[1, 1, 1], [0, 0], [], [5], [33.3, 33.3, 33.4], [NaN, 2], [-1, 4]]) {
    const parts = mobile.percentagesSummingTo100(values);
    assert.deepEqual(parts, web.percentagesSummingTo100(values));
    if (values.some((v) => v > 0)) assert.equal(parts.reduce((a, b) => a + b, 0), 100);
  }
});

test("unité affichée et échelle de l'axe : identiques au Web", () => {
  const units = [{ unitKey: "tonne" }, { unitKey: "kg" }];
  for (const key of ["kg", "absente", null]) assert.deepEqual(mobile.resolveSelectedUnit(units, key), web.resolveSelectedUnit(units, key));
  assert.equal(mobile.resolveSelectedUnit([], "kg"), web.resolveSelectedUnit([], "kg"));
  for (const max of [0, 0.4, 1, 3, 7, 12.5, 99, 100, 1234, 98765, NaN, -4]) {
    for (const options of [undefined, { integerOnly: true }]) {
      assert.deepEqual(mobile.niceAxisScale(max, options), web.niceAxisScale(max, options), `${max}`);
    }
  }
  assert.equal(mobile.UNKNOWN_UNIT_LABEL, web.UNKNOWN_UNIT_LABEL);
});
