// Demandes d'approvisionnement et propositions du revendeur (lot M5) : libellés repris du Web,
// règles d'affichage (modifier, retirer, commander), recherche, filtres et compteurs.
// Exécution : npm test. Le serveur refait tous les contrôles ; ces tests ne le remplacent pas.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

import {
  DEMAND_STATUS_FILTER_LABELS,
  DEMAND_TEXTS,
  DEMAND_TYPE_FILTER_LABELS,
  NO_DEMAND_FILTERS,
  PRODUCTION_DEMAND_STATUS_LABELS,
  activeDemandFiltersCount,
  canCancelDemand,
  canEditDemand,
  canOrderProposal,
  countDemands,
  demandMatchesFilters,
  demandMatchesSearch,
  demandProductOptions,
  demandReference,
  demandTypeChip,
  demandTypeDetail,
  periodSentence,
  proposalBadge,
  proposalSummaryBadge,
  proposalTotal,
  proposalsCountLabel,
} from "../src/domain/demands.ts";

const repo = fileURLToPath(new URL("../../", import.meta.url));
/** Texte des composants Web, entités HTML et espaces JSX ramenés au texte affiché. */
const norm = (s) =>
  s
    .replace(/&apos;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/\{"\s*"\}/g, " ")
    .replace(/\s+/g, " ");
const webDir = join(repo, "src", "components", "demands");
const web = norm(
  readdirSync(webDir)
    .filter((name) => name.endsWith(".tsx"))
    .map((name) => readFileSync(join(webDir, name), "utf8"))
    .join("\n")
);

const proposal = (over = {}) => ({
  id: "p1",
  status: "proposed",
  companyName: "Société",
  productionTitle: null,
  proposedQuantity: 10,
  unit: "tonne",
  unitPrice: 450,
  currency: "USD",
  message: null,
  createdAt: "2026-11-20T10:00:00Z",
  ...over,
});

const demand = (over = {}) => ({
  id: "d1a2b3c4-0000-4000-8000-000000000001",
  type: "general",
  status: "active",
  productId: "mais",
  productName: "Maïs blanc",
  productCategory: "Céréales",
  productImageUrl: null,
  quantity: 20,
  unit: "tonne",
  countryId: "cod",
  countryName: "République Démocratique du Congo",
  countryCode: "COD",
  provinceId: "kin",
  provinceName: "Kinshasa",
  city: "Limete",
  periodStart: null,
  periodEnd: null,
  notes: null,
  createdAt: "2026-11-20T09:00:00Z",
  targetCompany: null,
  production: null,
  proposals: [],
  ...over,
});

test("libellés des écrans repris du Web, mot pour mot", () => {
  // Propres au mobile : lecture du catalogue ou des listes impossible (le Web échoue au rendu de la page).
  const mobileOnly = new Set(["catalogUnavailableTitle", "catalogUnavailable", "formListsUnavailableTitle", "formListsUnavailable"]);
  for (const [key, value] of Object.entries(DEMAND_TEXTS)) {
    if (mobileOnly.has(key)) continue;
    for (const text of Array.isArray(value) ? value : [value]) assert.ok(web.includes(norm(text)), `${key} : ${text}`);
  }
  for (const label of [
    ...Object.values(DEMAND_TYPE_FILTER_LABELS),
    ...Object.values(DEMAND_STATUS_FILTER_LABELS),
    ...Object.values(PRODUCTION_DEMAND_STATUS_LABELS),
    demandTypeChip("general"),
    demandTypeChip("production"),
    demandTypeDetail("general"),
    demandTypeDetail("production"),
  ]) {
    assert.ok(web.includes(label), label);
  }
});

test("une demande ne réserve rien : le texte d'information le dit (BR-DEM-03)", () => {
  assert.match(DEMAND_TEXTS.formInfo, /ne réserve aucun stock et ne constitue pas une commande/);
  assert.match(DEMAND_TEXTS.pageDescription, /Une demande ne réserve aucun stock/);
});

test("modifier : demande générale active seulement ; retirer : demande active", () => {
  assert.equal(canEditDemand(demand()), true);
  assert.equal(canEditDemand(demand({ type: "production" })), false, "demande sur production");
  for (const status of ["converted", "cancelled", "expired"]) {
    assert.equal(canEditDemand(demand({ status })), false, status);
    assert.equal(canCancelDemand(demand({ status })), false, status);
  }
  assert.equal(canCancelDemand(demand()), true);
  assert.equal(canCancelDemand(demand({ type: "production" })), true, "une demande sur production active se retire");
});

test("propositions : badges du Web, commande possible seulement si « proposée »", () => {
  assert.deepEqual(proposalBadge(proposal()), { label: "En attente de votre décision", tone: "warning" });
  assert.deepEqual(proposalBadge(proposal({ status: "ordered" })), { label: "Commandée", tone: "success" });
  // Demande déclinée sans offre, ou proposition retirée (ses conditions restent, 054) : deux libellés.
  assert.deepEqual(proposalBadge(proposal({ status: "refused", unitPrice: 0 })), { label: "Demande refusée", tone: "danger" });
  assert.deepEqual(proposalBadge(proposal({ status: "refused" })), { label: "Retirée par la société", tone: "danger" });
  assert.equal(proposalBadge(proposal({ status: "accepted" })), null);
  assert.equal(proposalBadge(proposal({ status: "cancelled" })), null);
  assert.equal(proposalSummaryBadge(proposal()), "Disponible");
  assert.equal(proposalSummaryBadge(proposal({ status: "ordered" })), "Commandée");
  assert.equal(proposalSummaryBadge(proposal({ status: "cancelled" })), null);
  for (const label of ["En attente de votre décision", "Commandée", "Demande refusée", "Retirée par la société", "Disponible"]) {
    assert.ok(web.includes(label), label);
  }
  assert.equal(canOrderProposal(proposal()), true);
  for (const status of ["refused", "accepted", "ordered", "cancelled"]) {
    assert.equal(canOrderProposal(proposal({ status })), false, status);
  }
});

test("montant d'une proposition : quantité × prix, arrondi au centime", () => {
  assert.equal(proposalTotal(proposal()), 4500);
  assert.equal(proposalTotal(proposal({ proposedQuantity: 2.5, unitPrice: 0.1 })), 0.25);
  assert.equal(proposalTotal(proposal({ proposedQuantity: 3, unitPrice: 0.333 })), 1);
  assert.equal(proposalTotal(proposal({ proposedQuantity: 0 })), 0);
});

test("compteurs : calculés sur les demandes lues, propositions additionnées", () => {
  assert.deepEqual(countDemands([]), { total: 0, active: 0, converted: 0, proposals: 0 });
  const list = [
    demand({ id: "a", proposals: [proposal(), proposal({ id: "p2", status: "refused" })] }),
    demand({ id: "b", status: "converted", proposals: [proposal({ id: "p3", status: "ordered" })] }),
    demand({ id: "c", status: "cancelled" }),
    demand({ id: "d", status: "expired" }),
  ];
  // Comme le Web : toutes les réponses comptent dans « Propositions reçues », refusées comprises.
  assert.deepEqual(countDemands(list), { total: 4, active: 1, converted: 1, proposals: 3 });
});

test("recherche : produit, province, ville, notes, société ciblée, production ; casse ignorée", () => {
  const d = demand({
    notes: "Grain sec",
    targetCompany: { id: "s", name: "Ferme Lukaya" },
    production: { id: "x", title: "Récolte de saison", imageUrl: null, expectedQuantity: 1, unit: "tonne", locationName: null },
  });
  for (const q of ["", "  ", "maïs", "KINSHASA", "limete", "grain", "lukaya", "récolte"]) {
    assert.equal(demandMatchesSearch(d, q), true, q);
  }
  assert.equal(demandMatchesSearch(d, "manioc"), false);
  assert.equal(demandMatchesSearch(demand({ city: null }), "limete"), false);
});

test("filtres : type, statut, produit, avec propositions ; nombre de critères choisis", () => {
  const withProposal = demand({ id: "a", proposals: [proposal()] });
  const production = demand({ id: "b", type: "production", productId: "haricot", productName: "Haricot rouge" });
  assert.equal(demandMatchesFilters(withProposal, NO_DEMAND_FILTERS), true);
  assert.equal(demandMatchesFilters(production, { ...NO_DEMAND_FILTERS, type: "general" }), false);
  assert.equal(demandMatchesFilters(production, { ...NO_DEMAND_FILTERS, type: "production" }), true);
  assert.equal(demandMatchesFilters(withProposal, { ...NO_DEMAND_FILTERS, status: "converted" }), false);
  assert.equal(demandMatchesFilters(production, { ...NO_DEMAND_FILTERS, productId: "haricot" }), true);
  assert.equal(demandMatchesFilters(withProposal, { ...NO_DEMAND_FILTERS, productId: "haricot" }), false);
  assert.equal(demandMatchesFilters(production, { ...NO_DEMAND_FILTERS, onlyWithProposals: true }), false);
  assert.equal(demandMatchesFilters(withProposal, { ...NO_DEMAND_FILTERS, onlyWithProposals: true }), true);

  assert.equal(activeDemandFiltersCount(NO_DEMAND_FILTERS), 0);
  assert.equal(
    activeDemandFiltersCount({ type: "general", status: "active", productId: "mais", onlyWithProposals: true }),
    4
  );
});

test("filtre « Produit » : produits des demandes lues, sans doublon, par ordre alphabétique", () => {
  const options = demandProductOptions([
    demand({ id: "a", productId: "mais", productName: "Maïs blanc" }),
    demand({ id: "b", productId: "arachide", productName: "Arachide décortiquée" }),
    demand({ id: "c", productId: "mais", productName: "Maïs blanc" }),
  ]);
  assert.deepEqual(options, [
    { value: "arachide", label: "Arachide décortiquée" },
    { value: "mais", label: "Maïs blanc" },
  ]);
  assert.deepEqual(demandProductOptions([]), []);
});

test("textes composés : nombre de propositions, référence, période", () => {
  assert.equal(proposalsCountLabel(1), "1 proposition");
  assert.equal(proposalsCountLabel(3), "3 propositions");
  assert.equal(demandReference("d1a2b3c4-0000-4000-8000-000000000001"), "#d1a2b3c4");
  assert.equal(periodSentence("1 déc. 2026", "31 janv. 2027"), "Du 1 déc. 2026 au 31 janv. 2027");
  assert.equal(periodSentence("1 déc. 2026", null), "À partir du 1 déc. 2026");
  assert.equal(periodSentence(null, "31 janv. 2027"), "Au plus tard le 31 janv. 2027");
  assert.equal(periodSentence(null, null), null);
});
