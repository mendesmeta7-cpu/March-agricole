// Commandes reçues par la Société (lot M4) : règles d'affichage, parité avec le Web, livraison.
// Les règles sont celles de src/lib/utils/orderRules.ts du Web (importé tel quel, non modifié) ; le
// serveur reste seul juge de chaque transition. Exécution : npm test.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

import * as web from "../../src/lib/utils/orderRules.ts";
import {
  ALL_CAMPAIGNS,
  COMPANY_CANCEL_REASON,
  COMPANY_ORDER_STATUS_LABELS,
  COMPANY_ORDER_STEPS,
  COMPANY_ORDER_TABS,
  DELIVERY_ALREADY_DONE,
  DELIVERY_EMPTY_IDENTIFIER,
  DELIVERY_NOT_FOUND,
  LOCATION_NOT_PROVIDED,
  campaignFilterOptions,
  canCompanyCancel,
  canConfirmDelivery,
  cardQuickAction,
  companyOrderMatchesFilters,
  companyOrderMatchesSearch,
  countCompanyOrders,
  deliveryBlockMessage,
  deliveryDestination,
  deliveryOrigin,
  detailQuickAction,
  inProgressLegend,
  isOrderClosed,
  nextCompanyStatuses,
  normalizeDeliveryIdentifier,
  resellerLocationLabel,
  statusUpdatedMessage,
} from "../src/domain/companyOrders.ts";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const webRoot = join(root, "..");
const readWeb = (path) => readFileSync(join(webRoot, path), "utf8");

const STATUSES = ["pending", "confirmed", "preparing", "ready", "delivered", "cancelled"];

/** Commande de test minimale (structure seulement, aucune donnée métier réelle ni simulée à l'écran). */
function order(overrides = {}) {
  return {
    id: "o1",
    orderNumber: "CMD-TEST-1",
    status: "pending",
    createdAt: "2026-11-20T10:00:00Z",
    resellerName: "Revendeur A",
    resellerCity: null,
    resellerProvince: null,
    productName: "Maïs",
    productNames: ["Maïs"],
    campaignId: "c1",
    campaignTitle: "Campagne 1",
    quantity: 10,
    unit: "tonne",
    unitPrice: 100,
    totalAmount: 1000,
    currency: "USD",
    destinationCity: "Kinshasa",
    expectedArrivalDate: null,
    depotName: null,
    deliveryProvinceName: null,
    deliveryCity: null,
    ...overrides,
  };
}

// ─── Parité avec orderRules.ts du Web ────────────────────────────────────────

test("statuts suivants, livraison et annulation : identiques au Web pour chaque statut", () => {
  for (const status of STATUSES) {
    assert.deepEqual(nextCompanyStatuses(status), web.getNextCompanyStatuses(status), status);
    assert.equal(canConfirmDelivery(status), web.canConfirmDelivery(status), status);
    assert.equal(canCompanyCancel(status), web.canCompanyCancel(status), status);
  }
  assert.deepEqual(nextCompanyStatuses("pending"), ["confirmed", "preparing", "ready"], "sauts vers l'avant permis");
  assert.deepEqual(nextCompanyStatuses("ready"), [], "la livraison passe par sa confirmation");
  assert.deepEqual(nextCompanyStatuses("inconnu"), []);
});

test("jamais de retour en arrière, jamais « livrée » ni « annulée » par le changement de statut", () => {
  const order = ["pending", "confirmed", "preparing", "ready"];
  for (const status of STATUSES) {
    for (const next of nextCompanyStatuses(status)) {
      assert.ok(order.indexOf(next) > order.indexOf(status), `${status} → ${next}`);
      assert.ok(!["pending", "delivered", "cancelled"].includes(next));
    }
  }
});

test("actions rapides : carte et fiche, toujours vers le statut suivant permis", () => {
  assert.deepEqual(cardQuickAction("pending"), { label: "Confirmer", next: "confirmed" });
  assert.deepEqual(cardQuickAction("confirmed"), { label: "Préparer", next: "preparing" });
  assert.deepEqual(cardQuickAction("preparing"), { label: "Marquer prête", next: "ready" });
  assert.deepEqual(detailQuickAction("confirmed"), { label: "En préparation", next: "preparing" });
  for (const status of ["ready", "delivered", "cancelled"]) {
    assert.equal(cardQuickAction(status), null, status);
    assert.equal(detailQuickAction(status), null, status);
  }
  for (const status of STATUSES) {
    const action = cardQuickAction(status);
    if (action) assert.ok(nextCompanyStatuses(status).includes(action.next), status);
  }
  assert.ok(isOrderClosed("delivered") && isOrderClosed("cancelled") && !isOrderClosed("ready"));
});

test("libellés de statut repris de CompanyOrderStatusOptions.tsx du Web", () => {
  const source = readWeb("src/components/orders/CompanyOrderStatusOptions.tsx");
  for (const status of STATUSES) {
    const match = new RegExp(`\\b${status}: "([^"]+)"`).exec(source);
    assert.ok(match, status);
    assert.equal(COMPANY_ORDER_STATUS_LABELS[status], match[1], status);
  }
  assert.equal(
    statusUpdatedMessage("CMD-1", "ready"),
    "La commande CMD-1 est désormais à l'état « Prête pour retrait / expédition »."
  );
});

test("messages de livraison et motif d'annulation repris du Web", () => {
  const actions = readWeb("src/lib/actions/orders.ts");
  for (const text of [DELIVERY_NOT_FOUND, DELIVERY_EMPTY_IDENTIFIER, DELIVERY_ALREADY_DONE]) {
    assert.ok(actions.includes(text), text);
  }
  // Motif envoyé par la liste et par la fiche du Web quand la Société annule.
  assert.ok(readWeb("src/components/orders/CompanyOrdersView.tsx").includes(`"${COMPANY_CANCEL_REASON}"`));
  assert.ok(readWeb("src/components/orders/CompanyOrderDetailView.tsx").includes(`"${COMPANY_CANCEL_REASON}"`));
});

// ─── Liste ───────────────────────────────────────────────────────────────────

test("onglets du Web et compteurs calculés sur les commandes lues", () => {
  assert.deepEqual(
    COMPANY_ORDER_TABS.map((t) => t.label),
    ["Toutes", "En attente", "Confirmées", "En préparation", "Prêtes", "Livrées", "Annulées"]
  );
  const counts = countCompanyOrders(
    ["pending", "pending", "confirmed", "preparing", "ready", "delivered", "cancelled"].map((status) => ({ status }))
  );
  assert.equal(counts.all, 7);
  assert.equal(counts.pending, 2);
  assert.equal(counts.inProgress, 3, "confirmées + en préparation + prêtes");
  assert.equal(counts.cancelled, 1);
  assert.equal(countCompanyOrders([]).all, 0);
  assert.equal(inProgressLegend(0), "0 lot en préparation");
  assert.equal(inProgressLegend(3), "3 confirmée(s) ou en route");
});

test("recherche : numéro, revendeur, campagne, ville, produits de toutes les lignes", () => {
  const o = order({ productNames: ["Maïs", "Haricot rouge"] });
  for (const q of ["cmd-test", "REVENDEUR", "campagne 1", "kinsh", "haricot", "  maïs "]) {
    assert.ok(companyOrderMatchesSearch(o, q), q);
  }
  assert.ok(companyOrderMatchesSearch(o, ""));
  assert.ok(!companyOrderMatchesSearch(o, "manioc"));
  assert.ok(!companyOrderMatchesSearch(order({ campaignTitle: null, destinationCity: null }), "kinshasa"));
});

test("filtres : statut et campagne", () => {
  const o = order({ status: "ready", campaignId: "c2" });
  assert.ok(companyOrderMatchesFilters(o, "all", ALL_CAMPAIGNS));
  assert.ok(companyOrderMatchesFilters(o, "ready", "c2"));
  assert.ok(!companyOrderMatchesFilters(o, "pending", ALL_CAMPAIGNS));
  assert.ok(!companyOrderMatchesFilters(o, "all", "c1"));
  const options = campaignFilterOptions([
    order({ campaignId: "c1", campaignTitle: "A" }),
    order({ campaignId: "c1", campaignTitle: "A" }),
    order({ campaignId: "c2", campaignTitle: null }),
    order({ campaignId: null }),
  ]);
  assert.deepEqual(options, [
    { value: ALL_CAMPAIGNS, label: "Toutes les campagnes" },
    { value: "c1", label: "A" },
    { value: "c2", label: "Campagne" },
  ]);
});

test("territoire du revendeur : ville, province, jamais « RDC » supposé (mission corrective A5)", async () => {
  assert.equal(resellerLocationLabel({ resellerCity: "Goma", resellerProvince: "Nord-Kivu", deliveryProvinceName: null }), "Goma, Nord-Kivu");
  assert.equal(resellerLocationLabel({ resellerCity: null, resellerProvince: null, deliveryProvinceName: "Kongo-Central" }), "Kongo-Central");
  assert.equal(resellerLocationLabel({ resellerCity: "Matadi", resellerProvince: null, deliveryProvinceName: null }), "Matadi");
  assert.equal(resellerLocationLabel({ resellerCity: null, resellerProvince: null, deliveryProvinceName: null }), LOCATION_NOT_PROVIDED);
  assert.equal(resellerLocationLabel({ resellerCity: " ", resellerProvince: "", deliveryProvinceName: null }), LOCATION_NOT_PROVIDED);
  // Même libellé et même composition que formatLocation du Web (chemin calculé : hors du tsc mobile).
  const webDisplay = await import(new URL("../../src/lib/utils/accountDisplay.ts", import.meta.url).href);
  assert.equal(LOCATION_NOT_PROVIDED, webDisplay.LOCATION_NOT_PROVIDED);
  for (const [city, province] of [["Goma", "Nord-Kivu"], [null, "Kwilu"], ["Matadi", null], [null, null], [" ", ""]]) {
    assert.equal(
      resellerLocationLabel({ resellerCity: city, resellerProvince: province, deliveryProvinceName: null }),
      webDisplay.formatLocation(city, province)
    );
  }
});

test("suivi de la Société : 5 étapes, libellés du Web", () => {
  assert.deepEqual(
    COMPANY_ORDER_STEPS.map((s) => s.label),
    ["Commande passée", "Confirmée", "En préparation", "Prête pour retrait", "Livrée"]
  );
  const detail = readWeb("src/components/orders/CompanyOrderDetailView.tsx");
  assert.ok(detail.includes("Progression logistique de la commande"));
});

// ─── Livraison ───────────────────────────────────────────────────────────────

test("identifiant de livraison : espaces retirés, dernier segment d'une adresse (CompanyOrderLookupWidget)", () => {
  assert.equal(normalizeDeliveryIdentifier("  CMD-2026-0001  "), "CMD-2026-0001");
  assert.equal(normalizeDeliveryIdentifier(""), "");
  assert.equal(normalizeDeliveryIdentifier("   "), "");
  assert.equal(normalizeDeliveryIdentifier("https://radiza.example/orders/CMD-1"), "CMD-1");
  assert.equal(normalizeDeliveryIdentifier("https://radiza.example/orders/CMD-1/?source=qr#x"), "CMD-1");
  assert.equal(normalizeDeliveryIdentifier("https://radiza.example"), "https://radiza.example", "chemin vide : saisie conservée");
  assert.equal(normalizeDeliveryIdentifier("orders/CMD-9"), "CMD-9");
  assert.equal(normalizeDeliveryIdentifier("CMD-9?x=1"), "CMD-9");
  // Comparaison avec l'algorithme du Web (URL puis découpage), recopié ici pour le test.
  const webNormalize = (identifier) => {
    let clean = identifier.trim();
    if (clean.includes("/") || clean.includes("?")) {
      try {
        const segments = new URL(clean).pathname.split("/").filter(Boolean);
        if (segments.length > 0) clean = segments[segments.length - 1];
      } catch {
        const parts = clean.split("?")[0].split("/").filter(Boolean);
        if (parts.length > 0) clean = parts[parts.length - 1];
      }
    }
    return clean;
  };
  for (const input of [
    "CMD-1",
    " https://a.b/c/d ",
    "https://a.b/c/d?e=f",
    "http://a.b/x/",
    "a/b/c",
    "a/b?c=d",
    "?only=query",
    "/",
    "https://a.b",
  ]) {
    assert.equal(normalizeDeliveryIdentifier(input), webNormalize(input), JSON.stringify(input));
  }
  const widget = readWeb("src/components/orders/CompanyOrderLookupWidget.tsx");
  assert.match(widget, /clean\.includes\("\/"\) \|\| clean\.includes\("\?"\)/, "règle du Web inchangée");
});

test("livraison possible seulement pour une commande prête ; messages du Web sinon", () => {
  assert.equal(deliveryBlockMessage("ready"), null);
  assert.equal(deliveryBlockMessage("delivered"), null, "affichage « déjà livrée » à part");
  assert.equal(deliveryBlockMessage("cancelled"), "Cette commande est annulée : elle ne peut pas être livrée.");
  for (const status of ["pending", "confirmed", "preparing"]) {
    assert.match(deliveryBlockMessage(status), /^Seule une commande « Prête » peut être livrée\./, status);
  }
  const modal = readWeb("src/components/orders/DeliveryConfirmationModal.tsx");
  assert.ok(modal.includes("Cette commande est annulée : elle ne peut pas être livrée."));
  assert.ok(modal.includes("Seule une commande « Prête » peut être livrée."));
});

test("origine et destination de la livraison, comme DeliveryConfirmationModal", () => {
  assert.equal(deliveryOrigin({ campaignTitle: "Campagne", productionTitle: "Prod" }), "Campagne");
  assert.equal(deliveryOrigin({ campaignTitle: null, productionTitle: "Prod" }), "Prod");
  assert.equal(deliveryOrigin({ campaignTitle: null, productionTitle: null }), null);
  assert.equal(deliveryDestination({ deliveryProvinceName: "Kinshasa", deliveryCity: "Gombe" }), "Kinshasa (Gombe)");
  assert.equal(deliveryDestination({ deliveryProvinceName: null, deliveryCity: null }), "Non spécifiée");
  assert.equal(deliveryDestination({ deliveryProvinceName: null, deliveryCity: "Gombe" }), "Non spécifiée (Gombe)");
});

test("la Société ne reçoit jamais le jeton du QR (BR-ORD-07)", () => {
  const domain = readFileSync(join(root, "src/domain/companyOrders.ts"), "utf8");
  const contract = readFileSync(join(root, "src/services/contracts/company.ts"), "utf8");
  for (const text of [domain, contract]) {
    assert.ok(!/qrToken|qr_code_token|qrCodeToken/.test(text), "aucun champ de jeton");
  }
  const delivery = readFileSync(join(root, "app/company/orders/delivery.tsx"), "utf8");
  assert.ok(!/react-native-qrcode|QRCode\b/.test(delivery), "aucun QR affiché côté Société");
});
