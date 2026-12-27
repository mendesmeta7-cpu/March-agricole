// Tests des formats fr-FR (lot M2) : mêmes cas que tests/unit/numberFormat.test.ts du Web,
// plus les dates. Exécution : npm test (Node 24, qui retire les types du module .ts importé).
import { test } from "node:test";
import assert from "node:assert/strict";

import {
  VALEUR_ABSENTE,
  formatAmount,
  formatDate,
  formatDateTime,
  formatMoney,
  formatQuantity,
  formatQuantityWithUnit,
  isDateOnly,
  unitLabel,
} from "../src/lib/format.ts";

// Selon la version d'ICU, le séparateur de milliers est une espace insécable ou une espace fine :
// on compare le texte une fois les espaces ramenées à une espace simple, comme le test du Web.
const norm = (s) => s.replace(/[  ]/g, " ");

test("montants : toujours 2 décimales et séparateur français", () => {
  assert.equal(norm(formatAmount(2400000)), "2 400 000,00");
  assert.equal(norm(formatAmount(450000)), "450 000,00");
  assert.equal(norm(formatAmount(12.5)), "12,50");
  assert.equal(norm(formatAmount("1234.567")), "1 234,57");
});

test("montant et devise : code ISO après le montant, jamais de symbole $", () => {
  assert.equal(norm(formatMoney(2400000, "USD")), "2 400 000,00 USD");
  assert.equal(norm(formatMoney(8400000, "CDF")), "8 400 000,00 CDF");
  assert.ok(!formatMoney(10, "USD").includes("$"));
  assert.equal(formatMoney(10, null), "10,00");
  // Le montant et la devise ne sont jamais séparés à la ligne.
  assert.ok(formatMoney(10, "USD").endsWith(" USD"));
});

test("quantités : au plus 2 décimales, sans zéros inutiles", () => {
  assert.equal(norm(formatQuantity(1250.5)), "1 250,5");
  assert.equal(formatQuantity(0.25), "0,25");
  assert.equal(formatQuantity(0.1 + 0.2), "0,3");
  assert.equal(formatQuantity(5), "5");
});

test("valeur absente ou illisible : « — », jamais 0", () => {
  for (const value of [null, undefined, "", "abc", Number.NaN, Number.POSITIVE_INFINITY]) {
    assert.equal(formatAmount(value), VALEUR_ABSENTE);
    assert.equal(formatQuantity(value), VALEUR_ABSENTE);
    assert.equal(formatMoney(value, "USD"), VALEUR_ABSENTE);
  }
  assert.equal(formatQuantityWithUnit(null, "tonne"), VALEUR_ABSENTE);
});

test("unités : pluriel français à partir de 2, abréviations invariables", () => {
  assert.equal(unitLabel("tonne", 5), "tonnes");
  assert.equal(unitLabel("tonne", 2), "tonnes");
  assert.equal(unitLabel("tonne", 1.5), "tonne");
  assert.equal(unitLabel("tonne", 1), "tonne");
  assert.equal(unitLabel("tonne", 0), "tonne");
  assert.equal(unitLabel("Sac", 3), "Sacs");
  assert.equal(unitLabel("kg", 40), "kg");
  assert.equal(unitLabel("caisses", 40), "caisses");
  assert.equal(unitLabel("bottillon", 40), "bottillon");
  assert.equal(unitLabel(null, 4), "");
  // Clés du référentiel national : lisibles à l'écran ; une saisie libre reste telle quelle.
  assert.equal(unitLabel("sac_50kg"), "sac de 50 kg");
  assert.equal(formatQuantityWithUnit(40, "sac_50kg"), "40 sacs de 50 kg");
  assert.equal(formatQuantityWithUnit(1, "sac_100kg"), "1 sac de 100 kg");
  assert.equal(formatQuantityWithUnit(40, "sac 50kg"), "40 sac 50kg");
});

test("quantité et unité", () => {
  assert.equal(formatQuantityWithUnit(12, "tonne"), "12 tonnes");
  assert.equal(formatQuantityWithUnit(1.5, "tonne"), "1,5 tonne");
  assert.equal(norm(formatQuantityWithUnit(15486, "kg")), "15 486 kg");
  assert.equal(formatQuantityWithUnit(3, null), "3");
});

test("dates : formats des écrans du Web", () => {
  assert.equal(formatDate("2026-11-23", "long"), "23 novembre 2026");
  assert.equal(formatDate("2026-11-23", "short"), "23 nov. 2026");
  assert.equal(formatDate("2026-11-23"), "23 nov. 2026");
  assert.equal(formatDate("2026-11-23", "dayMonth"), "23 nov.");
  assert.equal(formatDate("2026-11-23", "monthYear"), "novembre 2026");
  assert.equal(formatDate("2026-11-23", "monthYearShort"), "nov. 2026");
});

test("date seule : lue en UTC, aucun décalage d'un jour selon le fuseau", () => {
  const previous = process.env.TZ;
  try {
    for (const tz of ["America/Los_Angeles", "Africa/Kinshasa", "Africa/Lubumbashi", "Pacific/Kiritimati"]) {
      process.env.TZ = tz;
      assert.equal(formatDate("2026-01-01", "long"), "1 janvier 2026", tz);
      assert.equal(formatDateTime("2026-01-01"), "1 janvier 2026", `${tz} : pas d'heure inventée`);
    }
  } finally {
    if (previous === undefined) delete process.env.TZ;
    else process.env.TZ = previous;
  }
});

test("date et heure : dans le fuseau du téléphone", () => {
  const previous = process.env.TZ;
  try {
    process.env.TZ = "Africa/Kinshasa"; // UTC+1
    assert.equal(norm(formatDateTime("2026-11-23T13:05:00Z")), "23 novembre 2026 à 14:05");
    assert.equal(norm(formatDateTime("2026-11-23T13:05:00Z", "short")), "23 nov. 2026, 14:05");
    assert.equal(formatDate("2026-11-23T23:30:00Z", "long"), "24 novembre 2026");
  } finally {
    if (previous === undefined) delete process.env.TZ;
    else process.env.TZ = previous;
  }
});

test("dates absentes ou illisibles : « — »", () => {
  for (const value of [null, undefined, "", "pas une date", new Date(Number.NaN)]) {
    assert.equal(formatDate(value), VALEUR_ABSENTE);
    assert.equal(formatDateTime(value), VALEUR_ABSENTE);
  }
  assert.equal(isDateOnly("2026-11-23"), true);
  assert.equal(isDateOnly("2026-11-23T10:00:00Z"), false);
});
