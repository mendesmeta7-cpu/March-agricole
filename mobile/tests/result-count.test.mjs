/** Nombre de résultats et barre de filtres visible (ADR-110). */
import "./helpers/aliases.mjs";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

const { resultCount } = await import("../src/lib/resultCount.ts");
const read = (path) => readFileSync(new URL(path, import.meta.url), "utf8");
const order = { one: "commande", many: "commandes", none: "Aucune" };

test("accords et total : pluriel dès 2, « sur » seulement si la liste est réduite", () => {
  assert.equal(resultCount(12, 12, order), "12 commandes");
  assert.equal(resultCount(1, 1, order), "1 commande");
  assert.equal(resultCount(3, 12, order), "3 commandes sur 12");
  assert.equal(resultCount(1, 12, order), "1 commande sur 12");
  assert.equal(resultCount(0, 12, order), "Aucune commande sur 12");
  assert.equal(resultCount(0, 0, { one: "produit", many: "produits", none: "Aucun" }), "Aucun produit");
});

const LISTS = [
  "../app/company/(tabs)/orders.tsx",
  "../app/company/(tabs)/productions.tsx",
  "../app/company/(tabs)/campaigns.tsx",
  "../app/company/products.tsx",
  "../app/company/demands.tsx",
  "../app/company/notifications.tsx",
  "../app/reseller/(tabs)/orders.tsx",
  "../app/reseller/(tabs)/campaigns.tsx",
  "../app/reseller/(tabs)/demands.tsx",
  "../app/reseller/notifications.tsx",
];

test("chaque liste affiche sa barre de filtres et son nombre de résultats", () => {
  for (const path of LISTS) {
    const code = read(path);
    assert.match(code, /<FilterBar/, `${path} : barre de filtres`);
    assert.match(code, /resultCount\(|demandsCountLabel\(|resultLabel|count=\{/, `${path} : nombre de résultats`);
  }
});

test("barre de filtres : bouton « Filtres » avec le nombre actif, retrait un par un, « Réinitialiser »", () => {
  const bar = read("../src/components/ui/FilterBar.tsx");
  assert.match(bar, /Filtres/);
  assert.match(bar, /Réinitialiser/);
  assert.match(bar, /onRemove/);
  assert.match(bar, /horizontal/, "pastilles défilables");
});

test("filtres gardés au retour sur une liste, oubliés à la déconnexion", () => {
  // Les onglets restent montés : leurs filtres et leur position ne bougent pas. Aucun ne se démonte.
  for (const layout of ["../app/company/(tabs)/_layout.tsx", "../app/reseller/(tabs)/_layout.tsx"]) {
    assert.doesNotMatch(read(layout), /unmountOnBlur|popToTopOnBlur/, layout);
  }
  // Listes empilées, fermées quand on les quitte : filtres et recherche gardés en mémoire.
  for (const path of ["../app/company/products.tsx", "../app/company/demands.tsx"]) {
    assert.match(read(path), /useListMemory(<\w+>)?\("societe-/, path);
  }
  assert.match(read("../src/session/SessionProvider.tsx"), /next\.session === null\) clearListMemory\(\);/);
});
