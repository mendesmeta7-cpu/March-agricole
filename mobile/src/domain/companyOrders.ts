/**
 * Commandes reçues par la Société (lot M4) : types de présentation et règles d'affichage reprises du
 * Web, sans aucune donnée.
 *
 * Le serveur reste seul juge (AGENTS.md §3, guide §5.1) : ces règles ne servent qu'à proposer les
 * bonnes actions à l'écran. Chaque changement de statut, annulation ou livraison est vérifié par les
 * fonctions SQL du Web (update_order_status, cancel_order_and_release_reservation,
 * lookup_order_for_delivery, confirm_order_delivery), qui refusent toute transition non permise.
 *
 * Sources (non modifiées) : src/lib/utils/orderRules.ts (BR-ORD-05-bis et ter),
 * src/components/orders/CompanyOrderStatusOptions.tsx, CompanyOrdersView.tsx, CompanyOrderCard.tsx,
 * CompanyOrderDetailView.tsx, CompanyOrderLookupWidget.tsx, DeliveryConfirmationModal.tsx et
 * src/lib/actions/orders.ts.
 *
 * Module pur : testé par tests/company-orders.test.mjs (parité avec orderRules.ts du Web).
 */
import type { Depot } from "./reseller";
import type { OrderStatus } from "./status";

// ─── Données lues (contrats du lot M4) ───────────────────────────────────────

/** Commande reçue, telle qu'affichée dans la liste (CompanyOrderCard du Web). */
export interface CompanyOrderSummary {
  id: string;
  orderNumber: string;
  status: OrderStatus;
  createdAt: string;
  resellerName: string;
  resellerCity: string | null;
  resellerProvince: string | null;
  /** Produit de la première ligne ; « Produit agricole » à l'écran si absent (Web). */
  productName: string | null;
  /** Produits de toutes les lignes, pour la recherche (CompanyOrdersView du Web). */
  productNames: string[];
  campaignId: string | null;
  campaignTitle: string | null;
  quantity: number;
  unit: string;
  unitPrice: number | null;
  totalAmount: number;
  currency: string;
  destinationCity: string | null;
  expectedArrivalDate: string | null;
  depotName: string | null;
  deliveryProvinceName: string | null;
  deliveryCity: string | null;
}

export interface CompanyOrderLine {
  id: string;
  productName: string;
  quantity: number;
  unit: string;
  unitPrice: number;
  subtotal: number;
}

/** État de la réservation de stock liée à la commande (« Stock réservé » du Web). */
export type ReservationStatus = "active" | "released" | "confirmed";

export const RESERVATION_STATUS_LABELS: Record<ReservationStatus, string> = {
  active: "Active",
  released: "Libérée",
  confirmed: "Confirmée",
};

/** Fiche d'une commande reçue (CompanyOrderDetailView du Web). Jamais de jeton de QR (BR-ORD-07). */
export interface CompanyOrderDetail extends CompanyOrderSummary {
  lines: CompanyOrderLine[];
  resellerAddress: string | null;
  depot: Depot | null;
  deliveryAddress: string | null;
  /** Instructions du revendeur. */
  notes: string | null;
  deliveredAt: string | null;
  deliveredQuantity: number | null;
  deliveryNotes: string | null;
  reservation: { status: ReservationStatus; quantity: number } | null;
}

/** Statuts que la Société peut appliquer par « Changer le statut » (jamais `delivered` ni `cancelled`). */
export type CompanyForwardStatus = "confirmed" | "preparing" | "ready";

// ─── Règles de transition (copie de src/lib/utils/orderRules.ts) ─────────────

const FORWARD_ORDER: readonly OrderStatus[] = ["pending", "confirmed", "preparing", "ready"];

/**
 * Statuts suivants proposés à la Société (BR-ORD-05-bis) : en avant seulement, sauts permis,
 * jamais `pending`. La livraison passe par la confirmation de livraison, l'annulation par sa
 * propre action. Liste vide pour une commande livrée, annulée ou inconnue.
 */
export function nextCompanyStatuses(current: OrderStatus): CompanyForwardStatus[] {
  const index = FORWARD_ORDER.indexOf(current);
  if (index === -1) return [];
  return FORWARD_ORDER.slice(index + 1).filter((s): s is CompanyForwardStatus => s !== "pending");
}

/** Livraison possible seulement depuis `ready` (BR-ORD-05-ter). */
export function canConfirmDelivery(status: OrderStatus): boolean {
  return status === "ready";
}

/** Annulation par la Société : `pending` ou `confirmed` (BR-ORD-05-ter). */
export function canCompanyCancel(status: OrderStatus): boolean {
  return status === "pending" || status === "confirmed";
}

/** Motif transmis par la liste et la fiche du Web quand la Société annule (CompanyOrdersView, CompanyOrderDetailView). */
export const COMPANY_CANCEL_REASON = "Annulation demandée par l'exploitation agricole";

// ─── Libellés ────────────────────────────────────────────────────────────────

/** Libellés du sélecteur de statut de la Société (CompanyOrderStatusOptions.tsx du Web). */
export const COMPANY_ORDER_STATUS_LABELS: Record<OrderStatus, string> = {
  pending: "En attente de confirmation",
  confirmed: "Confirmée par la société",
  preparing: "En cours de préparation",
  ready: "Prête pour retrait / expédition",
  delivered: "Livrée",
  cancelled: "Annulée",
};

export interface QuickAction {
  label: string;
  next: CompanyForwardStatus;
}

/** Action rapide de la carte (CompanyOrderCard du Web). */
export function cardQuickAction(status: OrderStatus): QuickAction | null {
  switch (status) {
    case "pending":
      return { label: "Confirmer", next: "confirmed" };
    case "confirmed":
      return { label: "Préparer", next: "preparing" };
    case "preparing":
      return { label: "Marquer prête", next: "ready" };
    default:
      return null;
  }
}

/** Action rapide de la fiche (CompanyOrderDetailView du Web). */
export function detailQuickAction(status: OrderStatus): QuickAction | null {
  switch (status) {
    case "pending":
      return { label: "Confirmer", next: "confirmed" };
    case "confirmed":
      return { label: "En préparation", next: "preparing" };
    case "preparing":
      return { label: "Marquer prête", next: "ready" };
    default:
      return null;
  }
}

/** Le statut d'une commande livrée ou annulée ne change plus. */
export function isOrderClosed(status: OrderStatus): boolean {
  return status === "delivered" || status === "cancelled";
}

/** Message affiché après un changement de statut réussi (toast du Web). */
export function statusUpdatedMessage(orderNumber: string, status: OrderStatus): string {
  return `La commande ${orderNumber} est désormais à l'état « ${COMPANY_ORDER_STATUS_LABELS[status]} ».`;
}

export function orderCancelledMessage(orderNumber: string): string {
  return `La commande ${orderNumber} a été annulée et son stock a été libéré.`;
}

export function deliveryConfirmedMessage(orderNumber: string): string {
  return `La commande ${orderNumber} est marquée comme livrée.`;
}

/** Étapes du suivi de la Société (« Progression logistique de la commande » du Web). */
export const COMPANY_ORDER_STEPS: readonly { status: OrderStatus; label: string }[] = [
  { status: "pending", label: "Commande passée" },
  { status: "confirmed", label: "Confirmée" },
  { status: "preparing", label: "En préparation" },
  { status: "ready", label: "Prête pour retrait" },
  { status: "delivered", label: "Livrée" },
];

// ─── Liste : onglets, compteurs, recherche, campagnes ────────────────────────

export type CompanyOrderTab = "all" | OrderStatus;

/** Onglets de CompanyOrdersView, dans l'ordre du Web. */
export const COMPANY_ORDER_TABS: readonly { value: CompanyOrderTab; label: string }[] = [
  { value: "all", label: "Toutes" },
  { value: "pending", label: "En attente" },
  { value: "confirmed", label: "Confirmées" },
  { value: "preparing", label: "En préparation" },
  { value: "ready", label: "Prêtes" },
  { value: "delivered", label: "Livrées" },
  { value: "cancelled", label: "Annulées" },
];

export type CompanyOrderCounts = Record<CompanyOrderTab, number> & { inProgress: number };

/** Compteurs calculés sur les commandes réellement lues (jamais affichés avant une lecture réussie). */
export function countCompanyOrders(orders: readonly { status: OrderStatus }[]): CompanyOrderCounts {
  const counts: CompanyOrderCounts = {
    all: 0,
    pending: 0,
    confirmed: 0,
    preparing: 0,
    ready: 0,
    delivered: 0,
    cancelled: 0,
    inProgress: 0,
  };
  for (const order of orders) {
    counts.all += 1;
    counts[order.status] += 1;
  }
  counts.inProgress = counts.confirmed + counts.preparing + counts.ready;
  return counts;
}

/** Légende de l'indicateur « En Cours » du Web. */
export function inProgressLegend(inProgress: number): string {
  return inProgress === 0 ? "0 lot en préparation" : `${inProgress} confirmée(s) ou en route`;
}

export const ALL_CAMPAIGNS = "all";

/** « Toutes les campagnes » puis chaque campagne présente dans les commandes, sans doublon. */
export function campaignFilterOptions(
  orders: readonly Pick<CompanyOrderSummary, "campaignId" | "campaignTitle">[]
): { value: string; label: string }[] {
  const seen = new Map<string, string>();
  for (const order of orders) {
    if (order.campaignId && !seen.has(order.campaignId)) {
      seen.set(order.campaignId, order.campaignTitle || "Campagne");
    }
  }
  return [
    { value: ALL_CAMPAIGNS, label: "Toutes les campagnes" },
    ...Array.from(seen, ([value, label]) => ({ value, label })),
  ];
}

/** Recherche du Web : numéro, revendeur, campagne, ville de destination, produits des lignes. */
export function companyOrderMatchesSearch(order: CompanyOrderSummary, query: string): boolean {
  const q = query.trim().toLocaleLowerCase("fr-FR");
  if (!q) return true;
  return [order.orderNumber, order.resellerName, order.campaignTitle, order.destinationCity, ...order.productNames].some(
    (value) => (value ?? "").toLocaleLowerCase("fr-FR").includes(q)
  );
}

export function companyOrderMatchesFilters(
  order: CompanyOrderSummary,
  tab: CompanyOrderTab,
  campaignId: string
): boolean {
  if (tab !== "all" && order.status !== tab) return false;
  if (campaignId !== ALL_CAMPAIGNS && order.campaignId !== campaignId) return false;
  return true;
}

/** Libellé d'une localisation inconnue (LOCATION_NOT_PROVIDED de src/lib/utils/accountDisplay.ts du Web). */
export const LOCATION_NOT_PROVIDED = "Localisation non renseignée";

/**
 * « Ville, Province » du revendeur (province de livraison à défaut), comme formatLocation du Web.
 * Mission corrective A5 (2026-11-29) : aucun pays ni province supposés quand rien n'est connu.
 */
export function resellerLocationLabel(
  order: Pick<CompanyOrderSummary, "resellerCity" | "resellerProvince" | "deliveryProvinceName">
): string {
  const province = order.resellerProvince || order.deliveryProvinceName;
  const parts = [order.resellerCity, province].map((p) => (p ?? "").trim()).filter(Boolean);
  return parts.length > 0 ? parts.join(", ") : LOCATION_NOT_PROVIDED;
}

// ─── Livraison : recherche et confirmation ───────────────────────────────────

export const DELIVERY_EMPTY_IDENTIFIER =
  "Veuillez saisir un numéro de commande ou scanner un QR code valide.";

/** Réponse neutre du serveur (BR-ORD-08) : rien n'indique si la commande existe chez une autre société. */
export const DELIVERY_NOT_FOUND = "Ce QR code ou numéro de commande n'est pas valide pour votre société.";

export const DELIVERY_ALREADY_DONE = "Cette commande a déjà été confirmée comme livrée.";

/**
 * Identifiant à envoyer au serveur (CompanyOrderLookupWidget du Web) : espaces retirés et, si une
 * adresse a été saisie ou lue, dernier segment de son chemin. Aucune vérification ici : le serveur
 * reconnaît le numéro ou le jeton, pour la société connectée seulement.
 */
export function normalizeDeliveryIdentifier(input: string): string {
  const clean = input.trim();
  if (!clean || !(clean.includes("/") || clean.includes("?"))) return clean;
  const withScheme = /^[a-z][a-z0-9+.-]*:\/\/[^/?#]*/i.exec(clean);
  if (withScheme) {
    // Comme `new URL(...).pathname` : sans l'hôte, sans la requête ni le fragment.
    const path = clean.slice(withScheme[0].length).split(/[?#]/)[0] ?? "";
    const segments = path.split("/").filter(Boolean);
    return segments[segments.length - 1] ?? clean;
  }
  const parts = (clean.split("?")[0] ?? "").split("/").filter(Boolean);
  return parts[parts.length - 1] ?? clean;
}

export interface DeliveryOrderItem {
  productName: string;
  quantity: number;
  unit: string;
  unitPrice: number;
  subtotal: number;
}

/** Commande retrouvée pour la livraison (lookup_order_for_delivery). Jamais de jeton de QR (BR-ORD-07). */
export interface DeliveryOrder {
  orderId: string;
  orderNumber: string;
  status: OrderStatus;
  totalAmount: number;
  currency: string;
  createdAt: string;
  deliveredAt: string | null;
  deliveredQuantity: number | null;
  deliveryNotes: string | null;
  deliveryProvinceName: string | null;
  deliveryCity: string | null;
  deliveryAddress: string | null;
  resellerName: string | null;
  campaignTitle: string | null;
  productionTitle: string | null;
  totalOrderedQuantity: number;
  unit: string;
  items: DeliveryOrderItem[];
}

/** Réponse de confirm_order_delivery. */
export interface DeliveryConfirmation {
  orderId: string;
  orderNumber: string;
  deliveredAt: string | null;
  deliveredQuantity: number | null;
}

/**
 * Pourquoi la livraison ne peut pas être confirmée (DeliveryConfirmationModal du Web) ; `null` si
 * elle le peut. Une commande déjà livrée a son propre affichage.
 */
export function deliveryBlockMessage(status: OrderStatus): string | null {
  if (status === "ready" || status === "delivered") return null;
  if (status === "cancelled") return "Cette commande est annulée : elle ne peut pas être livrée.";
  return "Seule une commande « Prête » peut être livrée. Faites d'abord évoluer son statut depuis la liste des commandes.";
}

/** Origine affichée : campagne, sinon production (DeliveryConfirmationModal du Web). */
export function deliveryOrigin(order: Pick<DeliveryOrder, "campaignTitle" | "productionTitle">): string | null {
  return order.campaignTitle || order.productionTitle || null;
}

/** « Province (Ville) » ; « Non spécifiée » si la province manque, comme le Web. */
export function deliveryDestination(order: Pick<DeliveryOrder, "deliveryProvinceName" | "deliveryCity">): string {
  const province = order.deliveryProvinceName || "Non spécifiée";
  return order.deliveryCity ? `${province} (${order.deliveryCity})` : province;
}
