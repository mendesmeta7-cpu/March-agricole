// Productions et récoltes de la Société (lot M6.2, ADR-082) : textes, unités, statuts, verrous,
// contrôles de saisie et analyse des demandes, comparés au Web (non modifié) :
// CompanyProductionsView, ProductionCard, ProductionForm, ProductionDetailView,
// src/lib/actions/productions.ts, src/lib/utils/productionRules.ts et seasonalMonths.ts.
// Exécution : npm test.
import "./helpers/aliases.mjs";
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const {
  MONTH_OPTIONS,
  PRODUCTION_DETAIL_TEXTS,
  PRODUCTION_ERRORS,
  PRODUCTION_FORM_TEXTS,
  PRODUCTION_LIFECYCLE,
  PRODUCTION_LOCK_MESSAGES,
  PRODUCTION_STATUS_FILTERS,
  PRODUCTION_STATUS_OPTIONS,
  PRODUCTION_TEXTS,
  PRODUCTION_UNIT_OPTIONS,
  buildDemandAnalysis,
  canLaunchCampaign,
  defaultProductionValues,
  parseMonth,
  productionLocks,
  productionMatches,
  productionSeason,
  productionStats,
  productionToForm,
  productionUnitOptions,
  readyForSale,
  regionShare,
  validateProduction,
  NO_PRODUCTION_FILTERS,
} = await import("../src/domain/companyProductions.ts");

const webUrl = (path) => new URL(`../../${path}`, import.meta.url);
const readWeb = (path) =>
  readFileSync(fileURLToPath(webUrl(path)), "utf8")
    .replace(/&apos;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/\{" "\}/g, " ")
    .replace(/<\/?strong[^>]*>/g, "")
    .replace(/\s+/g, " ");

const web = [
  "src/components/productions/CompanyProductionsView.tsx",
  "src/components/productions/ProductionCard.tsx",
  "src/components/productions/ProductionForm.tsx",
  "src/components/productions/ProductionDetailView.tsx",
  "src/app/dashboard/company/productions/page.tsx",
  "src/lib/actions/productions.ts",
  // Province absente : repli de getProductionDemandsAnalysis (buildDemandAnalysisByUnit depuis la
  // mission corrective B1 du 2026-11-29).
  "src/lib/queries/demands.ts",
  "src/lib/utils/unitSeries.ts",
  // Sortie sans enregistrer : garde commune des formulaires du Web.
  "src/components/ui/useUnsavedChangesGuard.tsx",
]
  .map(readWeb)
  .join("\n");

/** Textes propres au mobile (aucun équivalent sur le Web), signalés comme tels dans le module. */
const MOBILE_ONLY = {
  PRODUCTION_TEXTS: new Set([]),
  PRODUCTION_DETAIL_TEXTS: new Set([]),
  PRODUCTION_FORM_TEXTS: new Set(["photoHelperCreate", "photoHelperEdit"]),
  PRODUCTION_ERRORS: new Set([]),
};

/** Fragments fixes d'un texte : une fonction est appelée avec « § » pour chaque argument. */
function fragments(value) {
  const text = typeof value === "function" ? value(...Array(value.length).fill("§")) : value;
  return String(text)
    .split("§")
    .filter((part) => part.trim().length >= 3);
}

test("textes de la liste, de la carte, de la fiche et du formulaire repris du Web, mot pour mot", () => {
  for (const [name, texts] of Object.entries({ PRODUCTION_TEXTS, PRODUCTION_DETAIL_TEXTS, PRODUCTION_FORM_TEXTS, PRODUCTION_ERRORS })) {
    for (const [key, value] of Object.entries(texts)) {
      if (MOBILE_ONLY[name].has(key)) continue;
      for (const part of fragments(value)) assert.ok(web.includes(part), `${name}.${key} : « ${part} »`);
    }
  }
});

test("textes propres au mobile : photo facultative, image du produit reprise sinon, refus sans aucune image (ADR-107)", () => {
  for (const text of [PRODUCTION_FORM_TEXTS.photoHelperCreate, PRODUCTION_FORM_TEXTS.photoHelperEdit]) {
    assert.ok(text.startsWith("Format JPG, PNG ou WebP. Max 5 Mo."), "début repris du Web");
    assert.ok(web.includes("Format JPG, PNG ou WebP. Max 5 Mo."));
  }
  assert.match(PRODUCTION_FORM_TEXTS.photoHelperCreate, /l'image du produit est reprise/);
  assert.match(PRODUCTION_FORM_TEXTS.photoHelperCreate, /ne peut pas être enregistrée/);
  assert.match(PRODUCTION_FORM_TEXTS.photoHelperEdit, /photographie actuelle est conservée/);
});

test("messages de verrouillage identiques à productionRules.ts, verrous conformes à getProductionChangeBlocker", async () => {
  const rules = await import(webUrl("src/lib/utils/productionRules.ts").href);
  assert.deepEqual({ ...PRODUCTION_LOCK_MESSAGES }, { ...rules.PRODUCTION_LOCK_MESSAGES });
  for (const engaged of [false, true]) {
    for (const unitCommitted of [false, true]) {
      for (const isPublic of [false, true]) {
        const locks = productionLocks({ hasEngagingCampaign: engaged, hasUnitCommitments: unitCommitted, isPublic });
        const blocker = (before, after) => rules.getProductionChangeBlocker(engaged, before, after, unitCommitted);
        assert.equal(locks.status, blocker({ status: "growing" }, { status: "harvested" }) === "status");
        assert.equal(locks.unit, blocker({ unit: "tonne" }, { unit: "kg" }) === "unit");
        assert.equal(locks.visibility, blocker({ is_public: isPublic }, { is_public: false }) === "visibility");
      }
    }
  }
});

test("unités, statuts, filtres et mois du formulaire identiques au Web", async () => {
  const form = readWeb("src/components/productions/ProductionForm.tsx");
  // Mission corrective B3 : liste unique partagée avec le catalogue et les demandes (units.ts).
  const units = await import(webUrl("src/lib/utils/units.ts").href);
  assert.deepEqual([...PRODUCTION_UNIT_OPTIONS], [...units.UNIT_OPTIONS]);
  assert.match(form, /from "@\/lib\/utils\/units"/);
  assert.match(form, /unitOptionsWithCurrent\(unit\)/);
  for (const { value, label } of PRODUCTION_STATUS_OPTIONS) {
    assert.ok(form.includes(`"${value}"`), value);
    assert.ok(form.includes(label), label);
  }
  const list = readWeb("src/components/productions/CompanyProductionsView.tsx");
  for (const { label } of PRODUCTION_STATUS_FILTERS) assert.ok(list.includes(label), label);
  const detail = readWeb("src/components/productions/ProductionDetailView.tsx");
  assert.ok(detail.includes(`["draft", "planned", "growing", "harvested", "cancelled"]`));
  for (const { label } of PRODUCTION_LIFECYCLE) assert.ok(detail.includes(label), label);
  const { MONTHS_FR } = await import(webUrl("src/lib/utils/seasonalMonths.ts").href);
  assert.deepEqual(
    MONTH_OPTIONS.slice(1),
    MONTHS_FR.map((m) => ({ value: String(m.value), label: m.label }))
  );
  assert.deepEqual(MONTH_OPTIONS[0], { value: "", label: "— Non défini —" });
});

test("unité actuelle hors liste conservée (jamais remplacée en silence)", () => {
  assert.equal(productionUnitOptions("tonne").length, PRODUCTION_UNIT_OPTIONS.length);
  // Mission corrective B3 : l'unité d'un produit du catalogue (sac_25kg) fait partie de la liste…
  assert.equal(productionUnitOptions("sac_25kg").length, PRODUCTION_UNIT_OPTIONS.length);
  // … et une ancienne saisie (« sac 50kg ») reste proposée telle quelle, jamais convertie.
  const options = productionUnitOptions("sac 50kg");
  assert.equal(options.length, PRODUCTION_UNIT_OPTIONS.length + 1);
  assert.deepEqual(options[0], { value: "sac 50kg", label: "sac 50kg" });
});

test("valeurs par défaut d'une nouvelle production (ProductionForm)", () => {
  const product = { id: "cp", productId: "p", name: "Maïs", customName: null, category: "Céréales", unit: null, defaultUnit: "sac_100kg" };
  assert.deepEqual(defaultProductionValues(product), { title: "Production de Maïs", unit: "sac_100kg" });
  assert.deepEqual(defaultProductionValues({ ...product, customName: "Maïs blanc", unit: "kg" }), {
    title: "Production de Maïs blanc",
    unit: "kg",
  });
  assert.deepEqual(defaultProductionValues(undefined), { title: "", unit: "tonne" });
});

const form = (over = {}) => ({
  companyProductId: "cp-1",
  title: "Récolte de maïs",
  description: "",
  quantityText: "12,5",
  unit: "tonne",
  plantingStartMonth: "3",
  plantingEndMonth: "",
  harvestStartMonth: "13",
  harvestEndMonth: "8",
  locationName: "Maluku",
  status: "planned",
  isPublic: true,
  ...over,
});

test("contrôles de saisie de createProductionAction et updateProductionAction", () => {
  const ok = validateProduction(form());
  assert.equal(ok.ok, true);
  assert.deepEqual(ok.value, {
    companyProductId: "cp-1",
    title: "Récolte de maïs",
    description: null,
    expectedQuantity: 12.5,
    unit: "tonne",
    plantingStartMonth: 3,
    plantingEndMonth: null,
    harvestStartMonth: null,
    harvestEndMonth: 8,
    locationName: "Maluku",
    status: "planned",
    isPublic: true,
  });
  const bad = validateProduction(form({ companyProductId: "", title: " ab ", quantityText: "0", locationName: "x" }));
  assert.equal(bad.ok, false);
  assert.deepEqual(bad.errors, {
    companyProductId: PRODUCTION_ERRORS.productRequired,
    title: PRODUCTION_ERRORS.titleTooShort,
    quantity: PRODUCTION_ERRORS.quantityInvalid,
    locationName: PRODUCTION_ERRORS.locationRequired,
  });
  // En modification, le produit n'est plus contrôlé (figé) et le message de localisation change.
  const edit = validateProduction(form({ companyProductId: "", locationName: "" }), true);
  assert.deepEqual(edit.errors, { locationName: PRODUCTION_ERRORS.locationRequiredEdit });
  for (const text of ["abc", "-3", "1.2.3", ""]) assert.equal(validateProduction(form({ quantityText: text })).ok, false, text);
  assert.equal(validateProduction(form({ quantityText: "1 250,75" })).value.expectedQuantity, 1250.75);
  assert.equal(parseMonth("12"), 12);
  assert.equal(parseMonth("0"), null);
});

const production = (over = {}) => ({
  id: "p1",
  title: "Récolte de maïs",
  description: null,
  imageUrl: null,
  locationName: "Maluku",
  expectedQuantity: 40,
  unit: "tonne",
  plantingStartMonth: 3,
  plantingEndMonth: 5,
  harvestStartMonth: 7,
  harvestEndMonth: null,
  status: "harvested",
  isPublic: true,
  createdAt: "2026-11-01T00:00:00Z",
  productId: "maize",
  productName: "Maïs",
  category: "Céréales",
  companyProductId: "cp-1",
  companyProductName: "Maïs blanc",
  hasActiveCampaign: false,
  hasEngagingCampaign: false,
  hasUnitCommitments: false,
  campaignsCount: 0,
  demandsCount: 0,
  ...over,
});

test("formulaire prérempli : chaque champ repris, mois et quantité au format de saisie", () => {
  const values = productionToForm(production({ expectedQuantity: 12.5 }));
  assert.equal(values.quantityText, "12,5");
  assert.equal(values.plantingStartMonth, "3");
  assert.equal(values.harvestEndMonth, "");
  assert.deepEqual(validateProduction(values, true).value.expectedQuantity, 12.5);
});

test("campagne seulement sur une production récoltée ; « prête » sans campagne active", () => {
  assert.equal(canLaunchCampaign(production()), true);
  for (const status of ["draft", "planned", "growing", "cancelled"]) assert.equal(canLaunchCampaign(production({ status })), false);
  assert.equal(readyForSale(production()), true);
  assert.equal(readyForSale(production({ hasActiveCampaign: true })), false);
});

test("filtres, accès rapide et compteurs de la liste (CompanyProductionsView)", () => {
  const items = [
    production(),
    production({ id: "p2", title: "Haricot", productId: "bean", productName: "Haricot", companyProductName: null, status: "growing" }),
    production({ id: "p3", status: "harvested", hasActiveCampaign: true, locationName: "Kikwit" }),
  ];
  assert.deepEqual(productionStats(items), { total: 3, growing: 1, harvested: 2, withCampaign: 1 });
  const ids = (filters) => items.filter((p) => productionMatches(p, { ...NO_PRODUCTION_FILTERS, ...filters })).map((p) => p.id);
  assert.deepEqual(ids({ quick: "with_campaign" }), ["p3"]);
  assert.deepEqual(ids({ quick: "growing" }), ["p2"]);
  assert.deepEqual(ids({ search: "kikwit" }), ["p3"]);
  assert.deepEqual(ids({ search: "maïs blanc" }), ["p1", "p3"]);
  assert.deepEqual(ids({ productId: "bean" }), ["p2"]);
  assert.deepEqual(ids({ status: "harvested", quick: "with_campaign" }), ["p3"]);
});

test("calendrier saisonnier identique à formatSeasonalPeriod du Web", async () => {
  const { formatSeasonalPeriod } = await import(webUrl("src/lib/utils/seasonalMonths.ts").href);
  for (const [start, end] of [[3, 5], [10, 2], [7, null], [null, 4], [null, null], [6, 6]]) {
    const season = productionSeason(production({ plantingStartMonth: start, plantingEndMonth: end, harvestStartMonth: start, harvestEndMonth: end }));
    const expected = formatSeasonalPeriod(start, end);
    assert.equal(season.planting, expected, `${start}-${end}`);
    assert.equal(season.harvest, expected, `${start}-${end}`);
  }
});

test("analyse des demandes : quantités par unité, jamais additionnées entre unités", () => {
  const single = buildDemandAnalysis([
    { provinceId: "kin", provinceName: "Kinshasa", quantity: 10, unit: "tonne" },
    { provinceId: "kc", provinceName: "Kongo-Central", quantity: 30, unit: "tonne" },
    { provinceId: "kin", provinceName: "Kinshasa", quantity: 10, unit: "tonne" },
  ]);
  assert.equal(single.totalDemands, 3);
  assert.equal(single.quantities.length, 1);
  assert.equal(single.quantities[0].total, 50);
  // Une seule unité : tri par quantité décroissante et part calculée comme le Web (arrondi).
  assert.deepEqual(single.regions.map((r) => r.provinceName), ["Kongo-Central", "Kinshasa"]);
  assert.deepEqual(single.regions.map((r) => regionShare(r, single)), [60, 40]);

  const mixed = buildDemandAnalysis([
    { provinceId: "kin", provinceName: "Kinshasa", quantity: 10, unit: "tonne" },
    { provinceId: "kin", provinceName: "Kinshasa", quantity: 200, unit: "sac_50kg" },
    { provinceId: null, provinceName: null, quantity: 5, unit: "tonne" },
  ]);
  assert.equal(mixed.quantities.length, 2, "deux unités, deux totaux");
  assert.ok(!mixed.quantities.some((q) => q.total === 215), "aucune somme entre unités");
  assert.deepEqual(mixed.regions.map((r) => r.provinceName), ["Kinshasa", PRODUCTION_DETAIL_TEXTS.provinceFallback]);
  for (const region of mixed.regions) assert.equal(regionShare(region, mixed), null);

  const empty = buildDemandAnalysis([]);
  assert.deepEqual(empty, { totalDemands: 0, quantities: [], regions: [] });
});

test("mission corrective B1 : même analyse que buildDemandAnalysisByUnit du Web (totaux, tri, parts)", async () => {
  const { buildDemandAnalysisByUnit, DEMAND_ANALYSIS_PROVINCE_FALLBACK } = await import(
    webUrl("src/lib/utils/unitSeries.ts").href
  );
  assert.equal(PRODUCTION_DETAIL_TEXTS.provinceFallback, DEMAND_ANALYSIS_PROVINCE_FALLBACK);
  const cases = [
    [],
    [
      { provinceId: "kin", provinceName: "Kinshasa", quantity: 10, unit: "tonne" },
      { provinceId: "kc", provinceName: "Kongo-Central", quantity: 30, unit: "tonne" },
      { provinceId: "kin", provinceName: "Kinshasa", quantity: 10, unit: "tonne" },
    ],
    [
      { provinceId: "kin", provinceName: "Kinshasa", quantity: 10, unit: "tonne" },
      { provinceId: "kin", provinceName: "Kinshasa", quantity: 200, unit: "sac_50kg" },
      { provinceId: "kw", provinceName: "Kwilu", quantity: 40, unit: "tonne" },
      { provinceId: null, provinceName: null, quantity: 5, unit: "tonne" },
      { provinceId: "eq", provinceName: "équateur", quantity: 3, unit: null },
    ],
    [{ provinceId: "kin", provinceName: "Kinshasa", quantity: 0, unit: "kg" }],
  ];
  for (const rows of cases) {
    const mobile = buildDemandAnalysis(rows);
    const webAnalysis = buildDemandAnalysisByUnit(rows);
    assert.equal(mobile.totalDemands, webAnalysis.totalDemands);
    assert.deepEqual(mobile.quantities, webAnalysis.quantities);
    assert.deepEqual(
      mobile.regions.map((r) => ({ ...r, percentage: regionShare(r, mobile) })),
      webAnalysis.regions
    );
  }
});
