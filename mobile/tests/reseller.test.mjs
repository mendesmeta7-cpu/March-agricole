// Espace Revendeur (lot M3) : présentation des valeurs calculées par le serveur.
// Exécution : npm test. Les valeurs d'entrée sont des cas de test, pas des données affichées.
import { test } from "node:test";
import assert from "node:assert/strict";

import {
  ORDER_FILTER_LABELS,
  ORDER_STEPS,
  campaignMatchesSearch,
  canPlaceOrder,
  countOrdersByFilter,
  joinLocation,
  orderActionLabel,
  orderMatchesFilter,
  orderMatchesSearch,
  orderStepIndex,
} from "../src/domain/reseller.ts";

const access = (over = {}) => ({ isEligible: true, canOrder: true, reason: "ORDER_ALLOWED", message: null, ...over });
const known = (quantity) => ({ known: true, quantity });
const unknown = { known: false };

test("commande proposée seulement si le serveur l'autorise et si le disponible est lisible", () => {
  assert.equal(canPlaceOrder(access(), known(10)), true);
  assert.equal(canPlaceOrder(access(), unknown), false, "disponible illisible : aucun repli");
  assert.equal(canPlaceOrder(access({ canOrder: false }), known(10)), false);
});

test("libellés du bouton de commande : mots du Web, sans recalcul de l'éligibilité", () => {
  assert.equal(orderActionLabel(access(), known(5)), "Commander");
  assert.equal(orderActionLabel(access({ isEligible: false, canOrder: false }), known(5)), "Non disponible dans votre région");
  assert.equal(orderActionLabel(access(), unknown), "Commande indisponible");
  assert.equal(orderActionLabel(access({ canOrder: false, reason: "OUT_OF_STOCK" }), known(0)), "Stock épuisé");
  assert.equal(orderActionLabel(access({ canOrder: false, reason: "DESTINATION_DEADLINE_EXPIRED" }), known(5)), "Délai dépassé");
  assert.equal(orderActionLabel(access({ canOrder: false, reason: "CAMPAIGN_NOT_OPEN" }), known(5)), "Campagne fermée");
  assert.equal(orderActionLabel(access({ canOrder: false, reason: null }), known(5)), "Commande fermée");
});

test("regroupements de statuts de « Mes commandes » (ResellerOrdersView du Web)", () => {
  assert.equal(orderMatchesFilter("pending", "pending"), true);
  for (const s of ["confirmed", "preparing", "ready"]) assert.equal(orderMatchesFilter(s, "in_progress"), true, s);
  assert.equal(orderMatchesFilter("pending", "in_progress"), false);
  assert.equal(orderMatchesFilter("delivered", "delivered"), true);
  assert.equal(orderMatchesFilter("cancelled", "all"), true);
  assert.deepEqual(Object.keys(ORDER_FILTER_LABELS), ["all", "pending", "in_progress", "delivered", "cancelled"]);
});

test("compteurs : comptés sur les commandes lues, chaque commande dans un seul groupe", () => {
  const statuses = ["pending", "confirmed", "preparing", "ready", "delivered", "cancelled", "pending"];
  const counts = countOrdersByFilter(statuses.map((status) => ({ status })));
  assert.deepEqual(counts, { all: 7, pending: 2, in_progress: 3, delivered: 1, cancelled: 1 });
  assert.deepEqual(countOrdersByFilter([]), { all: 0, pending: 0, in_progress: 0, delivered: 0, cancelled: 0 });
});

test("recherche d'une commande : numéro, société, campagne, produit, ville, dépôt ; casse ignorée", () => {
  const order = {
    orderNumber: "CMD-2026-00042",
    companyName: "Société Test",
    campaignTitle: "Campagne Test",
    productName: "Maïs",
    destinationCity: "Matadi",
    depotName: null,
  };
  assert.equal(orderMatchesSearch(order, "00042"), true);
  assert.equal(orderMatchesSearch(order, "MAÏS"), true);
  assert.equal(orderMatchesSearch(order, "matadi"), true);
  assert.equal(orderMatchesSearch(order, "  "), true);
  assert.equal(orderMatchesSearch(order, "kikwit"), false);
});

test("recherche d'une campagne : titre, produit, société", () => {
  const campaign = { title: "Récolte d'hiver", productName: "Haricot", company: { name: "Société Test" } };
  assert.equal(campaignMatchesSearch(campaign, "haricot"), true);
  assert.equal(campaignMatchesSearch(campaign, "société"), true);
  assert.equal(campaignMatchesSearch(campaign, "riz"), false);
});

test("suivi : cinq étapes du Web, une commande annulée n'a pas d'étape", () => {
  assert.deepEqual(
    ORDER_STEPS.map((s) => s.label),
    ["Commande passée", "Confirmée", "En préparation", "Prête pour retrait", "Livrée & Réceptionnée"]
  );
  assert.equal(orderStepIndex("pending"), 0);
  assert.equal(orderStepIndex("delivered"), 4);
  assert.equal(orderStepIndex("cancelled"), -1);
});

test("lieu : morceaux vides ignorés, rien d'inventé", () => {
  assert.equal(joinLocation("Kikwit", null, "  ", "RD Congo"), "Kikwit, RD Congo");
  assert.equal(joinLocation(null, undefined), "");
});
