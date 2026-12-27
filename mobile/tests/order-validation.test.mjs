// Contrôles de saisie du formulaire de commande (lot M3), messages du Web (OrderFormModal.tsx).
// Exécution : npm test. Le serveur refait tous les contrôles ; ces tests ne le remplacent pas.
import "./helpers/aliases.mjs";
import { test } from "node:test";
import assert from "node:assert/strict";

const {
  ORDER_MESSAGES,
  exceedsStockMessage,
  minimumQuantityMessage,
  parseQuantity,
  previewTotal,
  validateOrderInput,
} = await import("../src/domain/validation/order.ts");

const base = {
  quantityText: "5",
  minQuantity: 2,
  availability: { known: true, quantity: 18 },
  unit: "tonne",
  depotRequired: false,
  depotId: null,
};

test("lecture de la quantité : virgule ou point, au plus 2 décimales", () => {
  assert.equal(parseQuantity("12"), 12);
  assert.equal(parseQuantity("12,5"), 12.5);
  assert.equal(parseQuantity(" 12.25 "), 12.25);
  assert.equal(parseQuantity("1 250"), 1250);
  assert.equal(parseQuantity("12,555"), null);
  assert.equal(parseQuantity("-3"), null);
  assert.equal(parseQuantity("abc"), null);
  assert.equal(parseQuantity(""), null);
});

test("saisie valide : quantité retenue", () => {
  assert.deepEqual(validateOrderInput(base), { ok: true, quantity: 5 });
  assert.deepEqual(validateOrderInput({ ...base, quantityText: "2" }), { ok: true, quantity: 2 }, "minimum inclus");
  assert.deepEqual(validateOrderInput({ ...base, quantityText: "18" }), { ok: true, quantity: 18 }, "disponible inclus");
});

test("quantité absente, nulle ou illisible", () => {
  for (const quantityText of ["", "0", "abc", "0,00"]) {
    const result = validateOrderInput({ ...base, quantityText });
    assert.equal(result.ok, false, quantityText);
    assert.equal(result.errors.quantity, ORDER_MESSAGES.invalidQuantity, quantityText);
  }
});

test("minimum et stock restant : messages du Web, nombres au format français", () => {
  const below = validateOrderInput({ ...base, quantityText: "1,5" });
  assert.equal(below.errors.quantity, "La quantité minimale pour cette campagne est de 2 tonnes.");
  assert.equal(minimumQuantityMessage(2.5, "sac"), "La quantité minimale pour cette campagne est de 2,5 sacs.");

  const above = validateOrderInput({ ...base, quantityText: "19" });
  assert.equal(above.errors.quantity, exceedsStockMessage(19, 18, "tonne"));
  assert.equal(
    exceedsStockMessage(19, 18.5, "tonne"),
    "La quantité demandée (19 tonnes) dépasse le stock restant disponible (18,5 tonnes)."
  );
});

test("disponible illisible : commande refusée sans aucune valeur de repli", () => {
  const result = validateOrderInput({ ...base, availability: { known: false } });
  assert.deepEqual(result, { ok: false, errors: { form: ORDER_MESSAGES.availabilityUnknown } });
});

test("dépôt obligatoire quand la destination en a ; erreurs de champ rendues ensemble", () => {
  const missing = validateOrderInput({ ...base, depotRequired: true, depotId: null });
  assert.equal(missing.errors.depot, ORDER_MESSAGES.depotRequired);
  assert.deepEqual(validateOrderInput({ ...base, depotRequired: true, depotId: "d1" }), { ok: true, quantity: 5 });

  const both = validateOrderInput({ ...base, quantityText: "", depotRequired: true, depotId: null });
  assert.ok(both.errors.quantity && both.errors.depot);
});

test("minimum absent ou nul : 1 par défaut, comme le Web", () => {
  assert.equal(validateOrderInput({ ...base, minQuantity: 0, quantityText: "1" }).ok, true);
  assert.equal(validateOrderInput({ ...base, minQuantity: 0, quantityText: "0,5" }).ok, false);
});

test("montant indicatif : quantité × prix, arrondi au centime ; illisible : rien", () => {
  assert.equal(previewTotal(4, 450), 1800);
  assert.equal(previewTotal(3, 0.1), 0.3, "pas de 0,30000000000000004");
  assert.equal(previewTotal(2.5, 0.5), 1.25);
  assert.equal(previewTotal(null, 450), null);
});
