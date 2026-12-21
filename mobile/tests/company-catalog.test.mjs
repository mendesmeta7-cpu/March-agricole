// Catalogue produits de la Société (lot M6.2, ADR-082) : textes, unités, contrôles de saisie,
// filtres et indicateurs, comparés au Web (non modifié) : CompanyProductsView, CompanyProductCard,
// AddProductDrawer, EditProductDrawer, la page du catalogue et src/lib/actions/products.ts.
// Exécution : npm test.
import "./helpers/aliases.mjs";
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const {
  ADD_PRODUCT_TEXTS,
  CATALOG_ERRORS,
  CATALOG_TEXTS,
  DEFAULT_PRODUCT_UNIT,
  EDIT_PRODUCT_TEXTS,
  NO_PRODUCT_FILTERS,
  PRODUCT_UNIT_OPTIONS,
  buildAssociateInput,
  buildCustomProductInput,
  buildUpdateProductInput,
  catalogMatches,
  productCategories,
  productDisplayName,
  productMatches,
  productStats,
  productUnitOptions,
  toggleSuccessMessage,
} = await import("../src/domain/companyCatalog.ts");

const webUrl = (path) => new URL(`../../${path}`, import.meta.url);
const readWeb = (path) =>
  readFileSync(fileURLToPath(webUrl(path)), "utf8")
    .replace(/&apos;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/&rarr;/g, "→")
    .replace(/\{" "\}/g, " ")
    .replace(/<\/?strong[^>]*>/g, "")
    .replace(/\s+/g, " ");

const web = [
  "src/components/products/CompanyProductsView.tsx",
  "src/components/products/CompanyProductCard.tsx",
  "src/components/products/AddProductDrawer.tsx",
  "src/components/products/EditProductDrawer.tsx",
  "src/app/dashboard/company/products/page.tsx",
  "src/lib/actions/products.ts",
]
  .map(readWeb)
  .join("\n");

/**
 * Textes propres au mobile, signalés comme tels dans le module : recherche sans les notes internes
 * (migration 035 non appliquée), étape 2 sans la photo, avis « photo et notes internes ».
 */
const MOBILE_ONLY = {
  CATALOG_TEXTS: new Set(["searchPlaceholder", "unavailableTitle", "unavailableDescription"]),
  // Photo (ADR-107) : tous les textes viennent du Web ; « stepConfigure » est de nouveau celui du Web.
  ADD_PRODUCT_TEXTS: new Set([]),
  EDIT_PRODUCT_TEXTS: new Set([]),
  CATALOG_ERRORS: new Set([]),
};

/** Fragments fixes d'un texte : une fonction est appelée avec « § » pour chaque argument. */
function fragments(value, ...args) {
  const text = typeof value === "function" ? value(...(args.length ? args : Array(value.length).fill("§"))) : value;
  return String(text)
    .split("§")
    .filter((part) => part.trim().length >= 3);
}

test("textes du catalogue, de l'ajout et de la modification repris du Web, mot pour mot", () => {
  for (const [name, texts] of Object.entries({ CATALOG_TEXTS, ADD_PRODUCT_TEXTS, EDIT_PRODUCT_TEXTS, CATALOG_ERRORS })) {
    for (const [key, value] of Object.entries(texts)) {
      if (MOBILE_ONLY[name].has(key)) continue;
      for (const part of fragments(value)) assert.ok(web.includes(part), `${name}.${key} : « ${part} »`);
    }
  }
  // Variantes non couvertes par l'appel générique (nombre de productions, produit réactivé).
  for (const part of fragments(CATALOG_TEXTS.deleteDescription("§", 2).replace(" 2 cycle", " § cycle"))) assert.ok(web.includes(part), part);
  for (const part of fragments(CATALOG_TEXTS.toggledTitle, "§", true)) assert.ok(web.includes(part), part);
  for (const active of [true, false]) assert.ok(web.includes(toggleSuccessMessage(active)), String(active));
});

test("textes propres au mobile : notes internes jamais présentées comme disponibles ; photo proposée comme sur le Web (ADR-107)", () => {
  assert.ok(!/notes/.test(CATALOG_TEXTS.searchPlaceholder));
  assert.match(ADD_PRODUCT_TEXTS.stepConfigure, /votre photo/);
  assert.equal(CATALOG_TEXTS.unavailableTitle, "Notes internes");
  assert.match(CATALOG_TEXTS.unavailableDescription, /Radiza Web/);
  assert.match(CATALOG_TEXTS.unavailableDescription, /ne les lit ni ne les modifie/);
  assert.ok(!/photo/i.test(CATALOG_TEXTS.unavailableDescription), "la photo n'est plus annoncée comme indisponible");
});

test("unités du catalogue : liste partagée du Web (units.ts), utilisée par AddProductDrawer et EditProductDrawer", async () => {
  const units = await import(webUrl("src/lib/utils/units.ts").href);
  assert.deepEqual([...PRODUCT_UNIT_OPTIONS], [...units.UNIT_OPTIONS]);
  assert.equal(DEFAULT_PRODUCT_UNIT, units.DEFAULT_UNIT);
  for (const path of ["src/components/products/AddProductDrawer.tsx", "src/components/products/EditProductDrawer.tsx"]) {
    assert.match(readWeb(path), /from "@\/lib\/utils\/units"/, path);
  }
  assert.equal(DEFAULT_PRODUCT_UNIT, "tonne");
  // Mission corrective B3 : « cageot » fait désormais partie de la liste unique.
  assert.ok(PRODUCT_UNIT_OPTIONS.some((o) => o.value === "cageot"));
  // Une unité enregistrée hors liste reste proposée telle quelle, en tête, comme sur le Web.
  for (const current of ["sac 50kg", "kg", null, "régime"]) {
    assert.deepEqual(productUnitOptions(current), units.unitOptionsWithCurrent(current));
  }
  assert.deepEqual(productUnitOptions("sac 50kg")[0], { value: "sac 50kg", label: "sac 50kg" });
  assert.equal(productUnitOptions("kg").length, PRODUCT_UNIT_OPTIONS.length);
});

test("contrôles des actions du Web : associer, créer un produit privé, modifier", () => {
  assert.deepEqual(buildAssociateInput({ productId: "", customName: "", description: "", unit: "" }), {
    ok: false,
    error: CATALOG_ERRORS.productRequired,
  });
  assert.deepEqual(buildAssociateInput({ productId: "p", customName: "  Maïs doux ", description: " ", unit: "" }), {
    ok: true,
    value: { productId: "p", customName: "Maïs doux", description: null, unit: "tonne" },
  });
  const base = { name: "Arachide", category: "Légumineuses", defaultUnit: "sac_50kg", productDescription: "", customName: "", companyDescription: "" };
  assert.deepEqual(buildCustomProductInput({ ...base, name: " A " }), { ok: false, error: CATALOG_ERRORS.nameTooShort });
  assert.deepEqual(buildCustomProductInput({ ...base, category: " " }), { ok: false, error: CATALOG_ERRORS.categoryRequired });
  assert.deepEqual(buildCustomProductInput(base), {
    ok: true,
    value: { name: "Arachide", category: "Légumineuses", defaultUnit: "sac_50kg", productDescription: null, customName: null, companyDescription: null },
  });
  assert.deepEqual(buildUpdateProductInput({ companyProductId: "", customName: "", description: "", unit: "kg" }), {
    ok: false,
    error: CATALOG_ERRORS.idMissing,
  });
  assert.equal(buildUpdateProductInput({ companyProductId: "cp", customName: "", description: "", unit: " " }).value.unit, "tonne");
  const actions = readWeb("src/lib/actions/products.ts");
  for (const message of Object.values(CATALOG_ERRORS)) assert.ok(actions.includes(message), message);
});

const item = (over = {}) => ({
  id: "cp-1",
  productId: "maize",
  customName: null,
  description: null,
  unit: "tonne",
  isActive: true,
  imageUrl: null,
  createdAt: "2026-11-01T00:00:00Z",
  product: { id: "maize", name: "Maïs", category: "Céréales", defaultUnit: "tonne", imageUrl: null, isGlobal: true },
  productionsCount: 0,
  declaredVolumeByUnit: [],
  ...over,
});

test("indicateurs : volume déclaré par unité, jamais additionné entre unités", () => {
  const items = [
    item({ productionsCount: 2, declaredVolumeByUnit: [{ unitKey: "tonne", unitLabel: "tonne", total: 40, count: 2 }] }),
    item({ id: "cp-2", productionsCount: 1, declaredVolumeByUnit: [{ unitKey: "tonne", unitLabel: "tonne", total: 12, count: 1 }] }),
    item({ id: "cp-3", isActive: false, productionsCount: 1, declaredVolumeByUnit: [{ unitKey: "sac 50kg", unitLabel: "sac 50kg", total: 30, count: 1 }] }),
  ];
  const stats = productStats(items);
  assert.equal(stats.total, 3);
  assert.equal(stats.active, 2);
  assert.equal(stats.inactive, 1);
  assert.equal(stats.productionsCount, 4);
  assert.equal(stats.volumeByUnit.length, 2);
  assert.deepEqual(stats.volumeByUnit.map((u) => u.total).sort((a, b) => a - b), [30, 52]);
});

test("filtres de la liste (CompanyProductsView) et recherche dans le référentiel (AddProductDrawer)", () => {
  const items = [
    item(),
    item({ id: "cp-2", customName: "Haricot rouge", product: { ...item().product, id: "bean", name: "Haricot", category: "Légumineuses" } }),
    item({ id: "cp-3", isActive: false, unit: "sac_50kg", product: { ...item().product, id: "peanut", name: "Arachide", category: "Légumineuses" } }),
  ];
  const ids = (filters) => items.filter((i) => productMatches(i, { ...NO_PRODUCT_FILTERS, ...filters })).map((i) => i.id);
  assert.deepEqual(ids({ status: "active" }), ["cp-1", "cp-2"]);
  assert.deepEqual(ids({ status: "inactive" }), ["cp-3"]);
  assert.deepEqual(ids({ category: "Légumineuses" }), ["cp-2", "cp-3"]);
  assert.deepEqual(ids({ search: "rouge" }), ["cp-2"]);
  assert.deepEqual(productCategories(items), ["Céréales", "Légumineuses"]);
  assert.equal(productDisplayName(items[1]), "Haricot rouge");
  assert.equal(productDisplayName(items[0]), "Maïs");
  const reference = { id: "maize", name: "Maïs", category: "Céréales", defaultUnit: "tonne", imageUrl: null, description: null };
  assert.equal(catalogMatches(reference, "maï", "all"), true);
  assert.equal(catalogMatches(reference, "", "Légumineuses"), false);
});
