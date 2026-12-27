// Demandes du marché vues par la Société (lot M6.1) : textes, filtres, indicateurs par unité,
// productions compatibles, affichage des réponses et contrôles de la proposition, comparés au Web
// (MarketDemandsAnalysisView, CompanyDemandDetailView, CompanyDemandProposalModal, unitSeries.ts et
// createDemandProposalAction ; fichiers non modifiés).
// Exécution : npm test.
import "./helpers/aliases.mjs";
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

import {
  ALL,
  DEFAULT_PROPOSAL_CURRENCY,
  DEMAND_DETAIL_TEXTS,
  DEMAND_RESELLER_TYPE_LABELS,
  MARKET_TEXTS,
  NO_MARKET_FILTERS,
  PROPOSAL_CURRENCIES,
  PROPOSAL_TEXTS,
  RESPONSE_DISPLAY,
  UNKNOWN_UNIT_LABEL,
  activeMarketFiltersCount,
  aggregateMatches,
  cardPeriodLabel,
  compatibleLabel,
  demandResellerTypeLabel,
  demandsCountLabel,
  visibleMarketDemands,
  eligibleProductions,
  groupQuantitiesByUnit,
  marketDemandMatches,
  marketStats,
  productionStageLabel,
  responseDisplay,
  responseHasTerms,
  responseWithoutTermsText,
} from "../src/domain/marketDemands.ts";
// Import dynamique, après le crochet d'alias : depuis le 2026-12-19 (MP-1, D-12), la validation
// importe la règle de date (../estimatedDeliveryDate) et ./demand, sans extension.
const { PROPOSAL_MAX_VALUE, PROPOSAL_MESSAGES, parseProposalNumber, proposalPreviewTotal, validateProposal } =
  await import("../src/domain/validation/proposal.ts");

// Module du Web chargé par une adresse calculée : TypeScript (npx tsc, réglages plus stricts du
// mobile, noUncheckedIndexedAccess) ne le suit pas et ne vérifie que le code mobile.
const unitSeries = await import(new URL("../../src/lib/utils/unitSeries.ts", import.meta.url).href);

const readWeb = (path) =>
  readFileSync(fileURLToPath(new URL(`../../${path}`, import.meta.url)), "utf8")
    .replace(/&apos;/g, "'")
    .replace(/<\/?strong>/g, "")
    .replace(/\{" "\}/g, " ")
    .replace(/\s+/g, " ");

const web = [
  "src/components/demands/MarketDemandsAnalysisView.tsx",
  "src/components/demands/CompanyDemandDetailView.tsx",
  "src/components/demands/CompanyDemandProposalModal.tsx",
  "src/components/demands/CompanyResponseCard.tsx",
  "src/app/dashboard/company/demands/page.tsx",
  "src/app/dashboard/company/demands/[id]/page.tsx",
]
  .map(readWeb)
  .join("\n");
const action = readWeb("src/lib/actions/demands.ts");

const demand = (over = {}) => ({
  id: "d1",
  type: "general",
  status: "active",
  productId: "p-mais",
  productName: "Maïs grain",
  productCategory: "Céréales",
  productImageUrl: null,
  quantity: 10,
  unit: "tonne",
  countryName: "RD Congo",
  provinceId: "pr-kin",
  provinceName: "Kinshasa",
  city: "Limete",
  periodStart: null,
  periodEnd: null,
  notes: "Livraison au dépôt",
  createdAt: "2026-11-20T08:00:00Z",
  targetCompanyName: null,
  myResponse: null,
  earlierResponses: [],
  ...over,
});

const aggregate = (over = {}) => ({
  productId: "p-mais",
  productName: "Maïs grain",
  productCategory: "Céréales",
  provinceId: "pr-kin",
  provinceName: "Kinshasa",
  unit: "tonne",
  demandsCount: 2,
  totalQuantity: 15,
  ...over,
});

/**
 * Titre du message quand le refus d'une demande échoue : le Web affiche la seule raison (ADR-110). Réponse
 * après son propre refus : le Web ne la propose pas (la demande quitte la liste), le téléphone si.
 */
const MOBILE_ONLY = new Set([
  "MARKET_TEXTS.refuseFailed",
  ...["withdrawnTitle", "withdrawn", "declinedTitle", "declined"].map((key) => `PROPOSAL_TEXTS.${key}`),
]);

test("textes fixes repris du Web, mot pour mot", () => {
  for (const [name, texts] of [
    ["MARKET_TEXTS", MARKET_TEXTS],
    ["DEMAND_DETAIL_TEXTS", DEMAND_DETAIL_TEXTS],
    ["PROPOSAL_TEXTS", PROPOSAL_TEXTS],
  ]) {
    for (const [key, value] of Object.entries(texts)) {
      if (MOBILE_ONLY.has(`${name}.${key}`)) continue;
      if (typeof value === "string") assert.ok(web.includes(value), `${name}.${key} : ${value}`);
    }
  }
  for (const display of Object.values(RESPONSE_DISPLAY)) {
    assert.ok(web.includes(display.title), display.title);
    assert.ok(web.includes(display.badge), display.badge);
  }
  for (const [type, label] of Object.entries(DEMAND_RESELLER_TYPE_LABELS)) {
    assert.ok(web.includes(`${type}: "${label}"`), `${type} : ${label}`);
  }
  // Textes composés : leur partie fixe est celle du Web.
  assert.ok(web.includes("Ciblé :"));
  assert.ok(web.includes("Proposition Commerciale Transmise"));
  assert.ok(web.includes("Montant total de votre proposition :"));
});

test("messages de la proposition : ceux de createDemandProposalAction, mêmes plafonds et devises", () => {
  for (const [key, message] of Object.entries(PROPOSAL_MESSAGES)) assert.ok(action.includes(message), `${key} : ${message}`);
  assert.ok(action.includes(`> ${PROPOSAL_MAX_VALUE})`), "plafond 999999999");
  assert.deepEqual([...PROPOSAL_CURRENCIES], ["CDF", "USD"]);
  assert.equal(DEFAULT_PROPOSAL_CURRENCY, "USD");
  assert.ok(web.includes('useState("USD")'), "USD présélectionnée sur le Web");
});

test("recherche et filtres de la liste des demandes", () => {
  const d = demand();
  assert.ok(marketDemandMatches(d, "", NO_MARKET_FILTERS));
  for (const q of ["maïs", "KINSHASA", "limete", "dépôt"]) assert.ok(marketDemandMatches(d, q, NO_MARKET_FILTERS), q);
  assert.ok(!marketDemandMatches(d, "haricot", NO_MARKET_FILTERS));
  // La catégorie n'est pas cherchée sur une demande (Web), seulement sur l'analyse territoriale.
  assert.ok(!marketDemandMatches(d, "céréales", NO_MARKET_FILTERS));
  assert.ok(aggregateMatches(aggregate(), "céréales", NO_MARKET_FILTERS));
  assert.ok(marketDemandMatches(d, "", { productId: "p-mais", provinceId: ALL }));
  assert.ok(!marketDemandMatches(d, "", { productId: "p-haricot", provinceId: ALL }));
  assert.ok(!marketDemandMatches(d, "", { productId: ALL, provinceId: "pr-kongo" }));
  assert.ok(!aggregateMatches(aggregate(), "", { productId: ALL, provinceId: "pr-kongo" }));
  assert.equal(activeMarketFiltersCount(NO_MARKET_FILTERS, " "), 0);
  assert.equal(activeMarketFiltersCount({ productId: "p", provinceId: "q" }, "maïs"), 3);
  assert.equal(demandsCountLabel(1, 1), "1 demande en attente de réponse");
  assert.equal(demandsCountLabel(3, 3), "3 demandes en attente de réponse");
  assert.equal(demandsCountLabel(1, 3), "1 résultat sur 3");
  assert.equal(demandsCountLabel(0, 3), "0 résultat sur 3");
});

test("totaux par unité : identiques à groupQuantitiesByUnit du Web (BR-FIN-04)", () => {
  const items = [
    { q: 10, u: "tonne" },
    { q: 5.0004, u: " Tonne " },
    { q: 120, u: "sac 50kg" },
    { q: 3, u: null },
    { q: null, u: "tonne" },
    { q: Number.NaN, u: "tonne" },
    { q: 2, u: "" },
    { q: 40, u: "caisse" },
    { q: 1, u: "caisse" },
  ];
  const mine = groupQuantitiesByUnit(items, (i) => i.q, (i) => i.u);
  const theirs = unitSeries.groupQuantitiesByUnit(items, (i) => i.q, (i) => i.u);
  assert.deepEqual(mine, theirs);
  assert.equal(UNKNOWN_UNIT_LABEL, unitSeries.UNKNOWN_UNIT_LABEL);
  assert.equal(mine.find((t) => t.unitKey === "tonne").total, 15);
  assert.equal(mine.find((t) => t.unitKey === "").count, 2);
});

test("indicateurs du marché : jamais d'addition entre unités", () => {
  const stats = marketStats([
    aggregate(),
    aggregate({ provinceId: "pr-kongo", provinceName: "Kongo-Central", totalQuantity: 8, demandsCount: 1 }),
    aggregate({ productId: "p-manioc", productName: "Manioc", unit: "sac 50kg", totalQuantity: 120, demandsCount: 1 }),
  ]);
  assert.equal(stats.totalDemands, 4);
  assert.equal(stats.distinctProvinces, 2);
  assert.equal(stats.distinctProducts, 2);
  assert.deepEqual(
    stats.volumeByUnit.map((t) => [t.unitLabel, t.total]),
    [
      ["tonne", 23],
      ["sac 50kg", 120],
    ]
  );
  assert.deepEqual(marketStats([]), { volumeByUnit: [], totalDemands: 0, distinctProvinces: 0, distinctProducts: 0 });
});

test("productions compatibles : filtrage strict sur le produit demandé", () => {
  const productions = [
    { id: "a", title: "Maïs 1", expectedQuantity: 40, unit: "tonne", status: "harvested", productId: "p-mais" },
    { id: "b", title: "Haricot", expectedQuantity: 12, unit: "tonne", status: "growing", productId: "p-haricot" },
    { id: "c", title: "Maïs 2", expectedQuantity: 25, unit: "tonne", status: "growing", productId: "p-mais" },
  ];
  assert.deepEqual(eligibleProductions(productions, "p-mais").map((p) => p.id), ["a", "c"]);
  assert.deepEqual(eligibleProductions(productions, "p-manioc"), []);
  assert.equal(compatibleLabel(1), "1 production compatible dans votre société");
  assert.equal(compatibleLabel(2), "2 productions compatibles dans votre société");
  assert.equal(productionStageLabel("harvested"), "Récoltée");
  assert.equal(productionStageLabel("growing"), "En culture");
  assert.equal(productionStageLabel("planned"), "planned");
});

test("période de la carte, typologie du revendeur", () => {
  assert.equal(cardPeriodLabel("nov. 2026", "janv. 2027"), "nov. 2026 → janv. 2027");
  assert.equal(cardPeriodLabel("nov. 2026", null), "Dès nov. 2026");
  assert.equal(cardPeriodLabel(null, "janv. 2027"), "Avant janv. 2027");
  assert.equal(cardPeriodLabel(null, null), null);
  assert.equal(demandResellerTypeLabel("retailer"), "Détaillant");
  // Typologie absente ou inconnue : repli neutre, jamais « Grossiste » supposé (écart assumé avec le Web).
  assert.equal(demandResellerTypeLabel(null), "Revendeur");
  assert.equal(demandResellerTypeLabel("inconnu"), "Revendeur");
});

test("réponse de la société : affichage selon le statut, conditions seulement si renseignées", () => {
  const terms = { proposedQuantity: 5, unitPrice: 430 };
  assert.equal(responseDisplay({ status: "proposed", ...terms }).title, "Proposition Commerciale Transmise");
  assert.equal(responseDisplay({ status: "statut-inconnu", ...terms }), RESPONSE_DISPLAY.proposed);
  assert.ok(responseHasTerms({ status: "proposed", ...terms }));
  assert.ok(responseHasTerms({ status: "ordered", ...terms }));
  assert.ok(!responseHasTerms({ status: "proposed", proposedQuantity: 0, unitPrice: 430 }));
  assert.ok(!responseHasTerms({ status: "refused", proposedQuantity: 0, unitPrice: 0 }), "demande déclinée sans offre");
  assert.ok(responseHasTerms({ status: "refused", ...terms }), "proposition retirée : ses conditions restent lisibles (054)");
  assert.ok(!responseHasTerms({ status: "cancelled", ...terms }), "annulée sans refus daté : comme le Web");
  assert.match(responseWithoutTermsText("refused"), /Aucune proposition/);
  assert.match(responseWithoutTermsText("cancelled"), /plus active/);
});

test("saisie des nombres : virgule ou point, espaces ignorés, rien d'autre", () => {
  assert.equal(parseProposalNumber("20"), 20);
  assert.equal(parseProposalNumber(" 12,5 "), 12.5);
  assert.equal(parseProposalNumber("12.5"), 12.5);
  assert.equal(parseProposalNumber("1 000 000"), 1000000);
  for (const bad of ["", "abc", "-3", "1e3", "12,5,3", "0x10", "Infinity"]) assert.equal(parseProposalNumber(bad), null, bad);
});

test("contrôles de la proposition : messages du Web, valeur nettoyée", () => {
  const draft = {
    demandId: " d1 ",
    productionId: "prod-1",
    quantityText: "5",
    unitPriceText: "430,5",
    currency: "usd",
    message: "  Sacs de 50 kg  ",
  };
  assert.deepEqual(validateProposal(draft), {
    ok: true,
    value: {
      demandId: "d1",
      productionId: "prod-1",
      proposedQuantity: 5,
      unitPrice: 430.5,
      currency: "USD",
      message: "Sacs de 50 kg",
      estimatedDeliveryDate: null,
    },
  });
  assert.equal(validateProposal({ ...draft, message: "   " }).value.message, null);

  const errors = (over) => validateProposal({ ...draft, ...over }).errors;
  assert.deepEqual(errors({ productionId: "" }), { production: PROPOSAL_MESSAGES.productionRequired });
  assert.deepEqual(errors({ quantityText: "0" }), { quantity: PROPOSAL_MESSAGES.quantityInvalid });
  assert.deepEqual(errors({ quantityText: "abc" }), { quantity: PROPOSAL_MESSAGES.quantityInvalid });
  assert.deepEqual(errors({ quantityText: "1000000000" }), { quantity: PROPOSAL_MESSAGES.quantityTooLarge });
  assert.deepEqual(errors({ unitPriceText: "" }), { unitPrice: PROPOSAL_MESSAGES.priceInvalid });
  assert.deepEqual(errors({ unitPriceText: "1000000000" }), { unitPrice: PROPOSAL_MESSAGES.priceTooLarge });
  assert.deepEqual(errors({ currency: "EUR" }), { currency: PROPOSAL_MESSAGES.currencyInvalid });
  // Le plafond lui-même est accepté, comme sur le Web (> 999999999 refusé).
  assert.ok(validateProposal({ ...draft, quantityText: "999999999" }).ok);
});

test("montant affiché pendant la saisie : arrondi au centime, absent si la saisie est incomplète", () => {
  assert.equal(proposalPreviewTotal("5", "430"), 2150);
  assert.equal(proposalPreviewTotal("3", "0,335"), 1.01);
  assert.equal(proposalPreviewTotal("", "430"), null);
  assert.equal(proposalPreviewTotal("5", "0"), null);
  assert.equal(proposalPreviewTotal("abc", "430"), null);
});

test("mission corrective A2 : une demande refusée n'est plus affichée après relecture, comme sur le Web", async () => {
  const web = await import(new URL("../../src/lib/utils/marketDemands.ts", import.meta.url).href);
  const response = (status) => ({ id: `r-${status}`, status });
  const demands = [
    { id: "a", myResponse: null },
    { id: "b", myResponse: response("refused") },
    { id: "c", myResponse: response("proposed") },
    { id: "d", myResponse: response("cancelled") },
    { id: "e", myResponse: null },
  ];
  // Refus enregistré par le serveur : exclu à chaque lecture (getCompanyGeneralDemands du Web).
  const mobileIds = visibleMarketDemands(demands).map((d) => d.id);
  const webIds = web
    .excludeDemandsRefusedByCompany(demands.map((d) => ({ id: d.id, my_response: d.myResponse })))
    .map((d) => d.id);
  assert.deepEqual(mobileIds, ["a", "c", "d", "e"]);
  assert.deepEqual(mobileIds, webIds);
  // Refus confirmé par le serveur pendant la visite : retiré avant la relecture.
  assert.deepEqual(visibleMarketDemands(demands, new Set(["e"])).map((d) => d.id), ["a", "c", "d"]);
  // L'écran Demandes du marché applique cette règle.
  const screen = readFileSync(fileURLToPath(new URL("../app/company/demands.tsx", import.meta.url)), "utf8");
  assert.ok(screen.includes("visibleMarketDemands(overview?.demands ?? [], hidden)"));
});
