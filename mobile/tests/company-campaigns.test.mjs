// Campagnes de la Société (lot M6.3, ADR-082) : statut effectif, réouverture, actions permises,
// textes, assistant en cinq étapes et contrôles, comparés au Web (non modifié) :
// campaignStatus.ts, campaignReopenRules.ts, CompanyCampaignsView, CompanyCampaignCard,
// CompanyCampaignDetailDrawer, ReopenCampaignDialog, CampaignShareActions, CampaignForm,
// useUnsavedChangesGuard et src/lib/actions/campaigns.ts.
// Exécution : npm test.
import "./helpers/aliases.mjs";
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const campaigns = await import("../src/domain/companyCampaigns.ts");
const {
  DEFAULT_MIN_ORDER_QUANTITY,
  MIN_ORDER_QUANTITY_ERRORS,
  parseMinOrderQuantity,
  CAMPAIGN_ACTION_STATUS,
  CAMPAIGN_CONFIRMS,
  CAMPAIGN_TEXTS,
  POSTPONE_TEXTS,
  REOPEN_MESSAGES,
  REOPEN_TEXTS,
  WIZARD_ERRORS,
  WIZARD_STEPS,
  WIZARD_TEXTS,
  addDepot,
  buildCampaignInput,
  campaignActions,
  campaignMatches,
  campaignMetrics,
  campaignTabs,
  canOfferReopen,
  destinationsOpenAfterReopen,
  destinationsSummary,
  draftFromCampaign,
  effectiveCampaignStatus,
  isCampaignEffectivelyOpen,
  maxAllowedQuantity,
  newCampaignDraft,
  openingAction,
  removeDepot,
  selectAllDestinations,
  statusChangedDescription,
  toggleDestination,
  validatePostpone,
  validateReopen,
  validateReopenEndDate,
  validateWizardStep,
} = campaigns;

const webUrl = (path) => new URL(`../../${path}`, import.meta.url);
const readWeb = (path) =>
  readFileSync(fileURLToPath(webUrl(path)), "utf8")
    .replace(/&apos;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/&amp;/g, "&")
    .replace(/&rarr;/g, "→")
    .replace(/\{" "\}/g, " ")
    .replace(/<\/?strong[^>]*>/g, "")
    .replace(/\s+/g, " ");

const web = [
  "src/components/campaigns/CompanyCampaignsView.tsx",
  "src/components/campaigns/CompanyCampaignCard.tsx",
  "src/components/campaigns/CompanyCampaignDetailDrawer.tsx",
  "src/components/campaigns/ReopenCampaignDialog.tsx",
  "src/components/campaigns/CampaignShareActions.tsx",
  "src/components/campaigns/CampaignForm.tsx",
  "src/components/ui/useUnsavedChangesGuard.tsx",
  "src/app/dashboard/company/campaigns/new/page.tsx",
  "src/app/dashboard/company/campaigns/[id]/edit/page.tsx",
  "src/lib/actions/campaigns.ts",
  "src/lib/utils/campaignReopenRules.ts",
]
  .map(readWeb)
  .join("\n");

/**
 * Textes propres au mobile, signalés comme tels : partage refusé, commandes de la campagne (filtre
 * de l'écran Commandes), écrans ouverts sur une destination ou une campagne non éligible, titres des
 * avis de l'assistant et de la partie « Gérer la campagne » de la fiche (ADR-110).
 */
const MOBILE_ONLY = new Set([
  "CAMPAIGN_TEXTS.shareFailed",
  "CAMPAIGN_TEXTS.ordersAction",
  "CAMPAIGN_TEXTS.ordersActionShort",
  "CAMPAIGN_TEXTS.manageTitle",
  "POSTPONE_TEXTS.notFound",
  "REOPEN_TEXTS.notReopenable",
  "WIZARD_TEXTS.failed",
  "WIZARD_TEXTS.toCorrect",
  "WIZARD_ERRORS.invalidDate",
]);
/** Accords au pluriel : vérifiés plus bas avec de vrais nombres. */
const PLURALS = new Set(["WIZARD_TEXTS.destinations", "WIZARD_TEXTS.configCount", "WIZARD_TEXTS.recapDestination"]);

function fragments(value) {
  const text = typeof value === "function" ? value(...Array(value.length).fill("§")) : value;
  return String(text)
    .split("§")
    .filter((part) => part.trim().length >= 3);
}
function walk(label, value, failures) {
  if (MOBILE_ONLY.has(label) || PLURALS.has(label)) return;
  if (value && typeof value === "object") {
    for (const [key, item] of Object.entries(value)) walk(`${label}.${key}`, item, failures);
    return;
  }
  for (const part of fragments(value)) if (!web.includes(part)) failures.push(`${label} : « ${part} »`);
}

test("textes de la liste, de la fiche, du report, de la réouverture et de l'assistant repris du Web", () => {
  const failures = [];
  for (const name of [
    "CAMPAIGN_TEXTS",
    "CAMPAIGN_CONFIRMS",
    "POSTPONE_TEXTS",
    "REOPEN_TEXTS",
    "REOPEN_MESSAGES",
    "WIZARD_TEXTS",
    "WIZARD_ERRORS",
    "WIZARD_STEPS",
  ]) {
    walk(name, campaigns[name], failures);
  }
  assert.deepEqual(failures, []);
  for (const status of ["active", "paused", "completed", "cancelled"]) {
    assert.ok(web.includes(statusChangedDescription(status).replace(/ (ouverte|suspendue|clôturée|annulée)\.$/, "")));
  }
});

test("accords au pluriel identiques au Web", () => {
  assert.equal(WIZARD_TEXTS.destinations(1), "Destinations Desservies (1 sélectionnée)");
  assert.equal(WIZARD_TEXTS.destinations(3), "Destinations Desservies (3 sélectionnées)");
  assert.equal(WIZARD_TEXTS.configCount(1), "1 destination active");
  assert.equal(WIZARD_TEXTS.configCount(2), "2 destinations actives");
  assert.equal(WIZARD_TEXTS.recapDestination("Kinshasa", 1), "Kinshasa (1 dépôt)");
  assert.equal(WIZARD_TEXTS.recapDestination("Kinshasa", 2), "Kinshasa (2 dépôts)");
  const form = readWeb("src/components/campaigns/CampaignForm.tsx");
  assert.ok(form.includes(`sélectionnée{destinations.length > 1 ? "s" : ""}`));
  assert.ok(form.includes(`dépôt\${d.depots.length > 1 ? "s" : ""}`));
});

test("textes propres au mobile : aucun partage ni enregistrement présenté comme réussi", () => {
  assert.match(CAMPAIGN_TEXTS.shareFailed, /impossible/);
  assert.match(WIZARD_TEXTS.failed, /n'a pas été enregistrée/);
  // Dates : calendrier, ou saisie guidée au même format qu'avant (JJ/MM/AAAA), dans le même champ (ADR-110).
  const source = (path) => readFileSync(new URL(path, import.meta.url), "utf8");
  assert.match(source("../src/components/ui/CalendarSheet.tsx"), /placeholder="JJ\/MM\/AAAA"/);
  assert.match(source("../src/components/company/CampaignWizard.tsx"), /<DateField/);
});

const TODAY = new Date().toISOString().split("T")[0];
const shift = (days) => new Date(Date.now() + days * 86400000).toISOString().split("T")[0];

/** Campagne au format du Web (snake_case) et du mobile (camelCase), mêmes valeurs. */
function both(status, endDate, deadlines) {
  return {
    web: { status, end_date: endDate, destinations: deadlines.map((d, i) => ({ id: `d${i}`, order_deadline_date: d })) },
    mobile: { status, endDate, destinations: deadlines.map((d, i) => ({ id: `d${i}`, orderDeadlineDate: d })) },
  };
}

const CASES = [];
for (const status of ["draft", "active", "paused", "completed", "cancelled"]) {
  for (const endDate of [null, shift(-3), TODAY, shift(5)]) {
    for (const deadlines of [[], [null], [shift(-2)], [shift(-2), shift(-1)], [shift(-2), TODAY], [shift(4)]]) {
      CASES.push(both(status, endDate, deadlines));
    }
  }
}

test("statut effectif identique à getEffectiveCampaignStatus (campaignStatus.ts)", async () => {
  const { getEffectiveCampaignStatus, getCampaignDestinationsSummary } = await import(webUrl("src/lib/utils/campaignStatus.ts").href);
  for (const c of CASES) {
    assert.equal(effectiveCampaignStatus(c.mobile, TODAY), getEffectiveCampaignStatus(c.web), JSON.stringify(c.web));
    const s = getCampaignDestinationsSummary(c.web.destinations);
    const m = destinationsSummary(c.mobile.destinations, TODAY);
    assert.deepEqual({ total: m.total, active: m.active, expired: m.expired }, { total: s.total, active: s.active, expired: s.expired });
  }
});

test("ouverture effective et réouverture identiques à campaignReopenRules.ts", async () => {
  const rules = await import(webUrl("src/lib/utils/campaignReopenRules.ts").href);
  for (const c of CASES) {
    assert.equal(isCampaignEffectivelyOpen(c.mobile, TODAY), rules.isCampaignEffectivelyOpen(c.web, TODAY), JSON.stringify(c.web));
    assert.equal(canOfferReopen(c.mobile, TODAY), rules.canOfferReopen(c.web, TODAY), JSON.stringify(c.web));
    const reports = { d0: shift(3) };
    assert.equal(
      destinationsOpenAfterReopen(c.mobile.destinations, reports, TODAY),
      rules.destinationsOpenAfterReopen(c.web.destinations, reports, TODAY)
    );
  }
  for (const oldEnd of [null, shift(-3), TODAY, shift(5)]) {
    for (const newEnd of [null, shift(-1), TODAY, shift(4), shift(6)]) {
      assert.equal(validateReopenEndDate(oldEnd, newEnd, TODAY), rules.validateReopenEndDate(oldEnd, newEnd, TODAY), `${oldEnd} → ${newEnd}`);
    }
  }
});

test("actions permises par le statut (barre d'actions de CompanyCampaignDetailDrawer)", () => {
  const draft = campaignActions({ status: "draft", endDate: shift(5), destinations: [] }, TODAY);
  assert.deepEqual(
    { open: draft.canOpen, pause: draft.canPause, complete: draft.canComplete, cancel: draft.canCancel, edit: draft.canEdit, share: draft.canShare, reopen: draft.reopenable },
    { open: true, pause: false, complete: false, cancel: true, edit: true, share: false, reopen: false }
  );
  const active = campaignActions({ status: "active", endDate: shift(5), destinations: [{ orderDeadlineDate: shift(2) }] }, TODAY);
  assert.deepEqual(
    { open: active.canOpen, pause: active.canPause, complete: active.canComplete, cancel: active.canCancel, edit: active.canEdit, share: active.canShare },
    { open: false, pause: true, complete: true, cancel: true, edit: true, share: true }
  );
  // Active en base mais expirée : « arrivée à échéance », réouverture proposée, modification fermée.
  const expired = campaignActions({ status: "active", endDate: shift(-1), destinations: [] }, TODAY);
  assert.equal(expired.effective, "completed");
  assert.equal(expired.reopenable, true);
  assert.equal(expired.effectivelyCompleted, true);
  assert.equal(expired.canEdit, false);
  assert.equal(expired.canShare, false);
  const completed = campaignActions({ status: "completed", endDate: shift(-1), destinations: [] }, TODAY);
  assert.equal(completed.reopenable, true);
  assert.equal(completed.effectivelyCompleted, false);
  assert.equal(completed.canCancel, false);
  assert.equal(completed.canPostpone, false);
  const cancelled = campaignActions({ status: "cancelled", endDate: null, destinations: [] }, TODAY);
  assert.equal(cancelled.reopenable, false);
  assert.equal(cancelled.canEdit, false);
  assert.equal(cancelled.canCancel, false);
  // Confirmations : textes du Web. Mission corrective B4 : « Ouvrir » un brouillon a sa propre
  // confirmation ; « Réactiver » reste celle d'une campagne suspendue. Même statut visé : active.
  assert.equal(CAMPAIGN_CONFIRMS.activate.title, "Réactiver la campagne ?");
  assert.equal(CAMPAIGN_CONFIRMS.open.title, "Ouvrir la campagne ?");
  assert.equal(CAMPAIGN_CONFIRMS.open.confirm, "Ouvrir la campagne");
  assert.equal(openingAction("draft"), "open");
  assert.equal(openingAction("paused"), "activate");
  assert.equal(CAMPAIGN_ACTION_STATUS.open, "active");
  assert.equal(CAMPAIGN_ACTION_STATUS.activate, "active");
  const drawer = readFileSync(
    fileURLToPath(new URL("../../src/components/campaigns/CompanyCampaignDetailDrawer.tsx", import.meta.url)),
    "utf8"
  );
  for (const action of ["open", "activate"]) {
    const { title, description, confirm } = CAMPAIGN_CONFIRMS[action];
    assert.ok(drawer.includes(`title: "${title}"`), title);
    assert.ok(drawer.includes(`description: "${description}"`), description);
    assert.ok(drawer.includes(`confirmText: "${confirm}"`), confirm);
  }
});

const item = (over = {}) => ({
  id: "c1",
  title: "Maïs blanc",
  description: null,
  productionId: "p1",
  productionTitle: "Récolte de maïs",
  productionStatus: "harvested",
  productionExpectedQuantity: 40,
  productionUnit: "tonne",
  productName: "Maïs",
  category: "Céréales",
  imageUrl: null,
  marketableQuantity: 30,
  reservedQuantity: 10,
  availableQuantity: 20,
  unit: "tonne",
  unitPrice: 450,
  currency: "USD",
  minOrderQuantity: 1,
  startDate: shift(-10),
  endDate: shift(10),
  availabilityPeriod: null,
  status: "active",
  destinations: [],
  zones: [],
  ...over,
});

test("compteurs, onglets et recherche de la liste (CompanyCampaignsView)", () => {
  const items = [
    item(),
    item({ id: "c2", unit: "sac 50kg", marketableQuantity: 100 }),
    item({ id: "c3", status: "active", endDate: shift(-1) }),
    item({ id: "c4", status: "draft", title: "Haricot rouge", productName: "Haricot" }),
  ];
  const m = campaignMetrics(items, TODAY);
  assert.equal(m.total, 4);
  assert.equal(m.active, 2);
  assert.equal(m.draft, 1);
  assert.equal(m.completed, 1, "campagne active expirée comptée comme clôturée");
  assert.equal(m.activeVolumeByUnit.length, 2, "volume actif par unité, jamais additionné");
  const tabs = campaignTabs(m);
  assert.deepEqual(tabs.map((t) => t.label), ["Toutes", "Actives", "Brouillons", "Suspendues", "Clôturées", "Annulées"]);
  assert.equal(tabs.find((t) => t.value === "paused").count, undefined, "aucun compteur pour Suspendues (comme le Web)");
  assert.deepEqual(items.filter((c) => campaignMatches(c, "completed", "", TODAY)).map((c) => c.id), ["c3"]);
  assert.deepEqual(items.filter((c) => campaignMatches(c, "all", "haricot", TODAY)).map((c) => c.id), ["c4"]);
  assert.deepEqual(items.filter((c) => campaignMatches(c, "all", "récolte", TODAY)).map((c) => c.id), ["c1", "c2", "c3", "c4"]);
});

const production = { id: "p1", title: "Récolte de maïs", productId: "maize", productName: "Maïs", expectedQuantity: 40, unit: "tonne", committedQuantity: 10, availableQuantity: 30 };
const province = (id, name) => ({ id, name });

function filledDraft() {
  let draft = newCampaignDraft([production], "p1", TODAY);
  draft = { ...draft, unitPriceText: "450" };
  draft = toggleDestination(draft, province("kin", "Kinshasa"), TODAY);
  draft = {
    ...draft,
    destinations: draft.destinations.map((d) => ({ ...d, depots: d.depots.map((dep) => ({ ...dep, commune: "Lemba", address: "1ère Rue" })) })),
  };
  return draft;
}
const ctx = (over = {}) => ({
  editing: false,
  availability: { available: 30, committed: 10, expected: 40, unit: "tonne", error: null },
  originalQuantity: 0,
  today: TODAY,
  ...over,
});

test("assistant : valeurs initiales du Web (titre, quantité disponible, aujourd'hui, brouillon)", () => {
  const draft = newCampaignDraft([production], "p1", TODAY);
  assert.equal(draft.title, "Campagne Récolte de maïs");
  assert.equal(draft.quantityText, "30");
  assert.equal(draft.currency, "USD");
  assert.equal(draft.minOrderQuantityText, "1", "1 par défaut, comme le Web");
  assert.equal(draft.status, "draft");
  assert.equal(draft.startText.length, 10);
  assert.deepEqual(WIZARD_STEPS, [
    "Production et offre",
    "Calendrier et présentation",
    "Destinations",
    "Configuration par destination",
    "Vérification et publication",
  ]);
  // Une destination par province : ville = province, dépôt principal proposé.
  const withKin = toggleDestination(draft, province("kin", "Kinshasa"), TODAY);
  assert.equal(withKin.destinations[0].cityName, "Kinshasa");
  assert.equal(withKin.destinations[0].depots[0].name, "Dépôt principal Kinshasa");
  assert.equal(toggleDestination(withKin, province("kin", "Kinshasa"), TODAY).destinations.length, 0);
  const all = selectAllDestinations(withKin, [province("kin", "Kinshasa"), province("kc", "Kongo-Central")], TODAY);
  assert.equal(all.destinations.length, 2);
  assert.equal(all.destinations[0], withKin.destinations[0], "destination déjà configurée conservée");
  const twoDepots = addDepot(withKin, 0);
  assert.equal(twoDepots.destinations[0].depots.length, 2);
  assert.equal(removeDepot(removeDepot(twoDepots, 0, 1), 0, 0).destinations[0].depots.length, 1, "au moins un dépôt");
});

test("assistant : contrôles des étapes dans l'ordre du Web", () => {
  const draft = filledDraft();
  for (const step of [1, 2, 3, 4]) assert.equal(validateWizardStep(step, draft, ctx()), null, `étape ${step}`);
  assert.equal(validateWizardStep(1, { ...draft, productionId: "" }, ctx()), WIZARD_ERRORS.productionRequired);
  assert.equal(
    validateWizardStep(1, draft, ctx({ availability: { available: null, committed: null, expected: null, unit: "tonne", error: null } })),
    WIZARD_ERRORS.availabilityUnreadable
  );
  assert.equal(validateWizardStep(1, { ...draft, title: "ab" }, ctx()), WIZARD_ERRORS.titleTooShort);
  assert.equal(validateWizardStep(1, { ...draft, quantityText: "0" }, ctx()), WIZARD_ERRORS.quantityInvalid);
  assert.match(validateWizardStep(1, { ...draft, quantityText: "31" }, ctx()), /dépasse le volume disponible/);
  // En modification, la quantité actuelle de la campagne reste permise.
  assert.equal(validateWizardStep(1, { ...draft, quantityText: "35" }, ctx({ editing: true, originalQuantity: 35 })), null);
  assert.equal(maxAllowedQuantity({ available: 30 }, 35), 35);
  assert.equal(validateWizardStep(1, { ...draft, unitPriceText: "0" }, ctx()), WIZARD_ERRORS.priceInvalid);
  assert.equal(validateWizardStep(2, { ...draft, startText: "" }, ctx()), WIZARD_ERRORS.startRequired);
  assert.equal(validateWizardStep(2, { ...draft, startText: "31/02/2026" }, ctx()), WIZARD_ERRORS.invalidDate);
  const yesterday = shift(-1).split("-").reverse().join("/");
  assert.equal(validateWizardStep(2, { ...draft, startText: yesterday }, ctx()), WIZARD_ERRORS.startPast);
  assert.equal(validateWizardStep(2, { ...draft, startText: yesterday }, ctx({ editing: true })), null, "date passée permise en modification");
  assert.equal(validateWizardStep(2, { ...draft, endText: yesterday }, ctx()), WIZARD_ERRORS.endPast);
  assert.equal(validateWizardStep(3, { ...draft, destinations: [] }, ctx()), WIZARD_ERRORS.noDestination);
  const dest = draft.destinations[0];
  const withDest = (patch) => ({ ...draft, destinations: [{ ...dest, ...patch }] });
  assert.equal(validateWizardStep(4, withDest({ arrivalText: "" }), ctx()), WIZARD_ERRORS.arrivalRequired("Kinshasa"));
  assert.equal(validateWizardStep(4, withDest({ arrivalText: yesterday }), ctx()), WIZARD_ERRORS.arrivalPast("Kinshasa"));
  assert.equal(validateWizardStep(4, withDest({ deadlineText: yesterday }), ctx()), WIZARD_ERRORS.deadlinePast("Kinshasa"));
  assert.equal(validateWizardStep(4, withDest({ depots: [] }), ctx()), WIZARD_ERRORS.noDepot("Kinshasa"));
  assert.equal(
    validateWizardStep(4, withDest({ depots: [{ ...dest.depots[0], commune: " " }] }), ctx()),
    WIZARD_ERRORS.depotCommune(1, "Kinshasa")
  );
});

test("assistant : charge envoyée au serveur (dates AAAA-MM-JJ, champs facultatifs à null)", () => {
  const result = buildCampaignInput({ ...filledDraft(), quantityText: "12,5", status: "active" }, ctx());
  assert.equal(result.ok, true);
  assert.equal(result.value.marketableQuantity, 12.5);
  assert.equal(result.value.unitPrice, 450);
  assert.equal(result.value.startDate, TODAY);
  assert.equal(result.value.endDate, null);
  assert.equal(result.value.description, null);
  assert.equal(result.value.status, "active");
  assert.equal(result.value.minOrderQuantity, 1);
  assert.equal(result.value.destinations[0].expectedArrivalDate, TODAY);
  assert.equal(result.value.destinations[0].depots[0].quartier, null);
  const refused = buildCampaignInput({ ...filledDraft(), destinations: [] }, ctx());
  assert.deepEqual(refused, { ok: false, step: 3, error: WIZARD_ERRORS.noDestination });
});

test("modification : valeurs reprises ; anciennes campagnes sans destination reconstruites depuis leurs provinces", () => {
  const draft = draftFromCampaign(item({ minOrderQuantity: 3, zones: [{ provinceId: "kin", provinceName: "Kinshasa" }] }), TODAY);
  assert.equal(draft.quantityText, "30");
  assert.equal(draft.unitPriceText, "450");
  assert.equal(draft.minOrderQuantityText, "3", "quantité minimale reprise de la campagne (champ du Web, mission corrective B5)");
  assert.equal(draftFromCampaign(item({ minOrderQuantity: 2.5 }), TODAY).minOrderQuantityText, "2,5");
  assert.equal(draftFromCampaign(item({ minOrderQuantity: 0 }), TODAY).minOrderQuantityText, "1", "comme le Web : valeur absente → 1");
  assert.equal(draft.destinations.length, 1);
  assert.equal(draft.destinations[0].depots[0].name, "Dépôt principal Kinshasa");
});

test("report des dates d'une destination et réouverture : contrôles du Web", () => {
  assert.equal(validatePostpone(null, null, TODAY), null);
  assert.equal(validatePostpone(shift(-1), null, TODAY), POSTPONE_TEXTS.arrivalPast);
  assert.equal(validatePostpone(shift(2), shift(-1), TODAY), POSTPONE_TEXTS.deadlinePast);
  assert.equal(validatePostpone(shift(2), shift(1), TODAY), null);
  const closed = { endDate: shift(-2), destinations: [{ id: "d1", orderDeadlineDate: shift(-3) }, { id: "d2", orderDeadlineDate: shift(-1) }] };
  const missing = validateReopen(closed, null, {}, TODAY);
  assert.equal(missing.ok, false);
  assert.equal(missing.endDate, REOPEN_MESSAGES.endDateRequired);
  assert.equal(missing.destinations, REOPEN_MESSAGES.allExpired);
  const past = validateReopen(closed, shift(3), { d1: shift(-1) }, TODAY);
  assert.equal(past.deadlines.d1, REOPEN_MESSAGES.deadlinePast);
  const ok = validateReopen(closed, shift(3), { d1: shift(4), d2: null }, TODAY);
  assert.deepEqual(ok, { ok: true, value: { newEndDate: shift(3), deadlines: [{ destinationId: "d1", orderDeadlineDate: shift(4) }] } });
  assert.equal(REOPEN_TEXTS.rules.length, 4);
});

test("mission corrective B5 : quantité minimale par commande, mêmes règles que le Web", async () => {
  const web = await import(webUrl("src/lib/utils/campaignMinOrder.ts").href);
  assert.equal(DEFAULT_MIN_ORDER_QUANTITY, web.DEFAULT_MIN_ORDER_QUANTITY);
  assert.deepEqual({ ...MIN_ORDER_QUANTITY_ERRORS }, { ...web.MIN_ORDER_QUANTITY_ERRORS });
  const cases = [
    ["", 30], ["  ", 30], [null, 30], [undefined, null], ["1", 30], ["2,5", 30], ["30", 30], ["31", 30],
    ["31", null], ["0", 30], ["-1", 30], ["abc", 30], [0, 30], [5, 4], [Number.NaN, 30], ["3", 0],
  ];
  for (const [raw, marketable] of cases) {
    assert.deepEqual(parseMinOrderQuantity(raw, marketable), web.parseMinOrderQuantity(raw, marketable), `${raw} / ${marketable}`);
  }

  // Étape 1 : contrôlée après le prix, comme l'étape 1 du Web.
  const draft = filledDraft();
  assert.equal(validateWizardStep(1, { ...draft, minOrderQuantityText: "" }, ctx()), null, "optionnelle");
  assert.equal(validateWizardStep(1, { ...draft, minOrderQuantityText: "0" }, ctx()), MIN_ORDER_QUANTITY_ERRORS.notPositive);
  assert.equal(
    validateWizardStep(1, { ...draft, quantityText: "20", minOrderQuantityText: "25" }, ctx()),
    MIN_ORDER_QUANTITY_ERRORS.aboveMarketable
  );
  assert.equal(
    validateWizardStep(1, { ...draft, unitPriceText: "", minOrderQuantityText: "0" }, ctx()),
    WIZARD_ERRORS.priceInvalid,
    "prix contrôlé avant la quantité minimale"
  );
  // Charge transmise : valeur saisie, 1 si vide ; jamais 0 remplacé en silence.
  const typed = buildCampaignInput({ ...draft, minOrderQuantityText: "2,5" }, ctx());
  assert.equal(typed.ok && typed.value.minOrderQuantity, 2.5);
  const empty = buildCampaignInput({ ...draft, minOrderQuantityText: "" }, ctx());
  assert.equal(empty.ok && empty.value.minOrderQuantity, 1);
  assert.deepEqual(buildCampaignInput({ ...draft, minOrderQuantityText: "0" }, ctx()), {
    ok: false,
    step: 1,
    error: MIN_ORDER_QUANTITY_ERRORS.notPositive,
  });

  // Libellé, indication et récapitulatif repris du formulaire du Web.
  const form = readWeb("src/components/campaigns/CampaignForm.tsx");
  assert.ok(form.includes("Quantité minimale par commande ({currentUnit})"));
  assert.ok(form.includes("Par défaut : ${DEFAULT_MIN_ORDER_QUANTITY}"));
  assert.ok(form.includes("<dt className=\"font-semibold text-gray-600\">Quantité minimale par commande</dt>"));
});
