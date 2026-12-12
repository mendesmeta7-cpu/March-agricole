// Calendrier saisonnier (copie de formatSeasonalPeriod du Web). Exécution : npm test.
import { test } from "node:test";
import assert from "node:assert/strict";

import { formatSeasonalPeriod, monthName } from "../src/lib/season.ts";

test("noms des mois en français ; hors plage : rien", () => {
  assert.equal(monthName(1), "Janvier");
  assert.equal(monthName(8), "Août");
  assert.equal(monthName(12), "Décembre");
  assert.equal(monthName(0), null);
  assert.equal(monthName(13), null);
  assert.equal(monthName(null), null);
});

test("périodes : exemples du Web, saison à cheval sur deux années comprise", () => {
  assert.equal(formatSeasonalPeriod(4, 6), "avril–juin");
  assert.equal(formatSeasonalPeriod(10, 2), "octobre–février");
  assert.equal(formatSeasonalPeriod(8, null), "août");
  assert.equal(formatSeasonalPeriod(null, 3), "mars");
  assert.equal(formatSeasonalPeriod(5, 5), "mai");
  assert.equal(formatSeasonalPeriod(null, null), null);
});
