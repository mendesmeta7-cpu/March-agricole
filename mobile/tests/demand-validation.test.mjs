// Contrôles de saisie des demandes et de la commande depuis une proposition (lot M5), avec les
// messages des actions du Web (src/lib/actions/demands.ts et orders.ts, non modifiés).
// Exécution : npm test. Le serveur refait tous les contrôles ; ces tests ne le remplacent pas.
// Le module importe la liste d'unités partagée (../units, mission corrective B3) : crochet de
// résolution des imports du code mobile, puis import dynamique.
import "./helpers/aliases.mjs";
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const {
  DEFAULT_DEMAND_UNIT,
  DEMAND_MESSAGES,
  DEMAND_UNIT_OPTIONS,
  demandUnitOptions,
  parseDateInput,
  parseDemandQuantity,
  toDateInput,
  validateGeneralDemand,
  validateProductionDemand,
  validateProposalOrder,
} = await import("../src/domain/validation/demand.ts");

const web = (path) => readFileSync(fileURLToPath(new URL(`../../${path}`, import.meta.url)), "utf8");

const base = {
  mode: "create",
  productId: "mais",
  quantityText: "100",
  countryId: "cod",
  provinceId: "kin",
  periodStartText: "",
  periodEndText: "",
};

test("messages des actions du Web, mot pour mot", () => {
  const actions = web("src/lib/actions/demands.ts") + web("src/lib/actions/orders.ts");
  for (const [key, message] of Object.entries(DEMAND_MESSAGES)) {
    if (key === "invalidDate") continue; // propre au mobile : saisie de la date au clavier
    assert.ok(actions.includes(`"${message}"`), `${key} : ${message}`);
  }
});

test("unités du formulaire du Web (liste partagée units.ts) ; l'unité actuelle reste proposée", async () => {
  const form = web("src/components/demands/DemandFormModal.tsx");
  // Mission corrective B3 : liste unique partagée avec le catalogue et les productions.
  const units = await import(new URL("../../src/lib/utils/units.ts", import.meta.url).href);
  assert.deepEqual([...DEMAND_UNIT_OPTIONS], [...units.UNIT_OPTIONS]);
  assert.ok(form.includes('from "@/lib/utils/units"'));
  assert.ok(form.includes("unitOptionsWithCurrent(unit)"));
  assert.equal(DEFAULT_DEMAND_UNIT, "tonne");
  assert.equal(demandUnitOptions("tonne").length, DEMAND_UNIT_OPTIONS.length);
  const withRegime = demandUnitOptions("régime");
  assert.equal(withRegime.length, DEMAND_UNIT_OPTIONS.length + 1);
  // Valeur hors liste en tête, comme sur le Web (unitOptionsWithCurrent).
  assert.deepEqual(withRegime[0], { value: "régime", label: "régime" });
  for (const current of ["sac 50kg", "régime", "kg", ""]) {
    assert.deepEqual(demandUnitOptions(current), units.unitOptionsWithCurrent(current));
  }
});

test("quantité : décimale à la virgule ou au point, au moins 0,01", () => {
  assert.equal(parseDemandQuantity("100"), 100);
  assert.equal(parseDemandQuantity("12,5"), 12.5);
  assert.equal(parseDemandQuantity(" 12.5 "), 12.5);
  assert.equal(parseDemandQuantity("1 250"), 1250);
  assert.equal(parseDemandQuantity("0,01"), 0.01);
  for (const text of ["", "0", "0,001", "-3", "abc", "1,2,3", "1e3"]) assert.equal(parseDemandQuantity(text), null, text);
});

test("dates : JJ/MM/AAAA ou AAAA-MM-JJ, date réelle, vide permis", () => {
  assert.deepEqual(parseDateInput(""), { ok: true, value: null });
  assert.deepEqual(parseDateInput("   "), { ok: true, value: null });
  assert.deepEqual(parseDateInput("15/12/2026"), { ok: true, value: "2026-12-15" });
  assert.deepEqual(parseDateInput("5/1/2027"), { ok: true, value: "2027-01-05" });
  assert.deepEqual(parseDateInput("05.01.2027"), { ok: true, value: "2027-01-05" });
  assert.deepEqual(parseDateInput("05-01-2027"), { ok: true, value: "2027-01-05" });
  assert.deepEqual(parseDateInput("2027-01-05"), { ok: true, value: "2027-01-05" });
  assert.deepEqual(parseDateInput("29/02/2028"), { ok: true, value: "2028-02-29" }, "année bissextile");
  for (const text of ["31/02/2027", "29/02/2027", "00/01/2027", "12/13/2026", "15/12/26", "demain", "2027/01/05"]) {
    assert.deepEqual(parseDateInput(text), { ok: false }, text);
  }
  assert.equal(toDateInput("2026-12-15"), "15/12/2026");
  assert.equal(toDateInput("2026-12-15T00:00:00Z"), "15/12/2026");
  assert.equal(toDateInput(null), "");
  assert.equal(toDateInput(undefined), "");
});

test("demande générale valide : quantité et dates au format du Web", () => {
  assert.deepEqual(validateGeneralDemand(base), { ok: true, quantity: 100, periodStart: null, periodEnd: null });
  assert.deepEqual(
    validateGeneralDemand({ ...base, quantityText: "12,5", periodStartText: "01/12/2026", periodEndText: "01/12/2026" }),
    { ok: true, quantity: 12.5, periodStart: "2026-12-01", periodEnd: "2026-12-01" },
    "même jour permis"
  );
});

test("demande générale : produit, quantité, zone, période (création)", () => {
  const result = validateGeneralDemand({
    ...base,
    productId: "",
    quantityText: "0",
    provinceId: "",
    periodStartText: "10/12/2026",
    periodEndText: "01/12/2026",
  });
  assert.equal(result.ok, false);
  assert.deepEqual(result.errors, {
    product: DEMAND_MESSAGES.productRequired,
    quantity: DEMAND_MESSAGES.quantityGeneral,
    zone: DEMAND_MESSAGES.zoneCreate,
    periodEnd: DEMAND_MESSAGES.periodCreate,
  });
  assert.equal(validateGeneralDemand({ ...base, countryId: "" }).errors.zone, DEMAND_MESSAGES.zoneCreate);
});

test("demande générale en modification : produit figé, messages de la modification du Web", () => {
  const result = validateGeneralDemand({
    ...base,
    mode: "edit",
    productId: "",
    provinceId: "",
    periodStartText: "10/12/2026",
    periodEndText: "01/12/2026",
  });
  assert.equal(result.ok, false);
  assert.equal(result.errors.product, undefined, "le produit ne se modifie pas");
  assert.equal(result.errors.zone, DEMAND_MESSAGES.zoneUpdate);
  assert.equal(result.errors.periodEnd, DEMAND_MESSAGES.periodUpdate);
});

test("date illisible : signalée sur son champ, jamais envoyée", () => {
  const result = validateGeneralDemand({ ...base, periodStartText: "31/02/2027", periodEndText: "bientôt" });
  assert.equal(result.ok, false);
  assert.equal(result.errors.periodStart, DEMAND_MESSAGES.invalidDate);
  assert.equal(result.errors.periodEnd, DEMAND_MESSAGES.invalidDate);
});

test("demande sur production : quantité, province, date", () => {
  assert.deepEqual(validateProductionDemand({ quantityText: "5", provinceId: "kin", periodStartText: "" }), {
    ok: true,
    quantity: 5,
    periodStart: null,
  });
  assert.deepEqual(validateProductionDemand({ quantityText: "2,5", provinceId: "kin", periodStartText: "15/12/2026" }), {
    ok: true,
    quantity: 2.5,
    periodStart: "2026-12-15",
  });
  const result = validateProductionDemand({ quantityText: "", provinceId: "", periodStartText: "32/12/2026" });
  assert.equal(result.ok, false);
  assert.deepEqual(result.errors, {
    quantity: DEMAND_MESSAGES.quantityProduction,
    province: DEMAND_MESSAGES.productionProvinceRequired,
    periodStart: DEMAND_MESSAGES.invalidDate,
  });
});

test("commande depuis une proposition : province de livraison obligatoire", () => {
  assert.deepEqual(validateProposalOrder({ provinceId: "kin" }), { ok: true });
  assert.deepEqual(validateProposalOrder({ provinceId: "" }), { ok: false, error: DEMAND_MESSAGES.deliveryProvinceRequired });
});
