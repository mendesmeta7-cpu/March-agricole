// MP-1 / D-12 (option Z1, ADR-106, 2026-12-18) : date de livraison estimée d'une proposition.
// « Aujourd'hui » est la date locale de la société (company_local_today, migration 045) ; le
// module reproduit côté serveur Next.js la règle de la base, qui reste seule juge.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  ESTIMATED_DELIVERY_INVALID_MESSAGE,
  ESTIMATED_DELIVERY_NO_TIMEZONE_MESSAGE,
  ESTIMATED_DELIVERY_PAST_MESSAGE,
  checkEstimatedDeliveryDate,
  formatEstimatedDeliveryDate,
  parseEstimatedDeliveryDate,
} from "../../src/lib/demands/estimatedDeliveryDate.ts";

test("champ facultatif : vide, espaces ou absent → aucune date", () => {
  for (const raw of [null, undefined, "", "   "]) {
    assert.deepEqual(parseEstimatedDeliveryDate(raw), { ok: true, value: null });
  }
});

test("seules les dates réelles au format AAAA-MM-JJ sont admises", () => {
  assert.deepEqual(parseEstimatedDeliveryDate("2027-01-15"), { ok: true, value: "2027-01-15" });
  assert.deepEqual(parseEstimatedDeliveryDate(" 2028-02-29 "), { ok: true, value: "2028-02-29" });
  for (const raw of ["2027-02-29", "2027-13-01", "2027-04-31", "15/01/2027", "2027-1-5", "demain", "2027-01-15T00:00"]) {
    assert.deepEqual(parseEstimatedDeliveryDate(raw), { ok: false, error: ESTIMATED_DELIVERY_INVALID_MESSAGE }, raw);
  }
});

test("règle D-12 : veille refusée, jour même et lendemain acceptés, selon la date de la société", () => {
  assert.equal(checkEstimatedDeliveryDate("2026-12-17", "2026-12-18"), ESTIMATED_DELIVERY_PAST_MESSAGE);
  assert.equal(checkEstimatedDeliveryDate("2026-12-18", "2026-12-18"), null);
  assert.equal(checkEstimatedDeliveryDate("2026-12-19", "2026-12-18"), null);
  assert.equal(checkEstimatedDeliveryDate("2026-01-31", "2026-02-01"), ESTIMATED_DELIVERY_PAST_MESSAGE);
  assert.equal(checkEstimatedDeliveryDate("2027-01-01", "2026-12-31"), null);
});

test("sans date, rien à vérifier ; fuseau de la province inconnu → refus explicite", () => {
  assert.equal(checkEstimatedDeliveryDate(null, null), null);
  assert.equal(checkEstimatedDeliveryDate(null, "2026-12-18"), null);
  assert.equal(checkEstimatedDeliveryDate("2026-12-20", null), ESTIMATED_DELIVERY_NO_TIMEZONE_MESSAGE);
  assert.equal(checkEstimatedDeliveryDate("2026-12-20", ""), ESTIMATED_DELIVERY_NO_TIMEZONE_MESSAGE);
});

test("messages identiques à ceux de la migration 045 (guard_demand_response_write)", () => {
  // Appliquée en production pendant P2 (ADR-108, 2026-12-21), rangée dans supabase/migrations.
  const sql = readFileSync("supabase/migrations/20261218000045_mp1_date_livraison_estimee.sql", "utf8");
  assert.ok(sql.includes(ESTIMATED_DELIVERY_PAST_MESSAGE.replace(/'/g, "''")), "message de date passée");
  assert.ok(sql.includes(ESTIMATED_DELIVERY_NO_TIMEZONE_MESSAGE.replace(/'/g, "''")), "message de fuseau manquant");
});

test("affichage : jamais la veille, quel que soit le fuseau du serveur", () => {
  assert.equal(formatEstimatedDeliveryDate("2027-01-01"), "1 janvier 2027");
  assert.equal(formatEstimatedDeliveryDate("2026-12-31"), "31 décembre 2026");
  assert.equal(formatEstimatedDeliveryDate(null), null);
  assert.equal(formatEstimatedDeliveryDate(undefined), null);
  assert.equal(formatEstimatedDeliveryDate("n'importe quoi"), null);
});

test("aucune date du jour calculée en UTC ou à partir du navigateur dans le module", () => {
  const source = readFileSync("src/lib/demands/estimatedDeliveryDate.ts", "utf8")
    .replace(/\/\*[\s\S]*?\*\//g, "")
    .replace(/\/\/.*$/gm, "");
  assert.doesNotMatch(source, /toISOString\(\)/);
  assert.doesNotMatch(source, /new Date\(\)/);
});
