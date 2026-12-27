/**
 * Espace Revendeur (lot M3) : forme des données lues par les services, et leur présentation.
 *
 * Les valeurs métier sont TOUTES calculées par le serveur (guide §5.1) : statut effectif d'une
 * campagne, disponible agrégé (migration 32), éligibilité territoriale et possibilité de commander
 * (campaignEligibility.ts du Web), destination attribuée au revendeur, possibilité d'annuler une
 * commande (BR-ORD-05-ter). Ce module ne les recalcule jamais : il les traduit en libellés, avec les
 * mots des écrans du Web (FeedProductionCard, ResellerCampaignCard, ResellerOrdersView,
 * ResellerOrderDetailView).
 *
 * Règle 3 : production, campagne et commande gardent chacune leur type et leur statut.
 *
 * Module pur (imports de types seulement) : testé par tests/reseller.test.mjs.
 */
import type { CampaignStatus, OrderStatus, ProductionStatus } from "./status";

// ─── Valeurs communes ─────────────────────────────────────────────────────────

/**
 * Disponible d'une campagne. `known: false` : disponibilité illisible ; aucune valeur de repli
 * (jamais le volume commercialisable) et la commande est désactivée, comme sur le Web.
 */
export type Availability = { known: true; quantity: number } | { known: false };

/** Motifs renvoyés par le service d'éligibilité du Web (src/lib/services/campaignEligibility.ts). */
export type EligibilityReason =
  | "ORDER_ALLOWED"
  | "REGION_NOT_ELIGIBLE"
  | "COUNTRY_NOT_ELIGIBLE"
  | "PROVINCE_NOT_SERVED"
  | "CAMPAIGN_NOT_OPEN"
  | "DESTINATION_DEADLINE_EXPIRED"
  | "OUT_OF_STOCK"
  | "UNAUTHENTICATED"
  | "PROFILE_INCOMPLETE";

/** Accès du revendeur connecté à une campagne, tel que calculé par le serveur. */
export interface OrderAccess {
  /** Le territoire du revendeur est desservi par la campagne. */
  isEligible: boolean;
  /** Toutes les conditions de commande sont réunies (territoire, ouverture, échéance, stock). */
  canOrder: boolean;
  reason: EligibilityReason | null;
  /** Explication rédigée par le serveur quand la commande est bloquée. */
  message: string | null;
}

export interface CompanySummary {
  id: string;
  name: string;
  logoUrl: string | null;
  city: string | null;
  provinceName: string | null;
  countryName: string | null;
  /** `verification_status = 'verified'` (BR-ADM-01). */
  verified: boolean;
}

export interface SeasonMonths {
  plantingStart: number | null;
  plantingEnd: number | null;
  harvestStart: number | null;
  harvestEnd: number | null;
}

// ─── Flux des productions (Tableau de bord) ───────────────────────────────────

/** Campagne ouverte rattachée à une production, vue par le revendeur. */
export interface CampaignOffer {
  id: string;
  title: string;
  unitPrice: number;
  currency: string;
  unit: string;
  minOrderQuantity: number;
  availability: Availability;
  access: OrderAccess;
  endDate: string | null;
  /** Date limite de commande de la destination du revendeur (Phase 28) ; null : aucune limite. */
  destinationDeadlineDate: string | null;
  destinationCityName: string | null;
}

export interface FeedProduction {
  id: string;
  title: string;
  productName: string;
  category: string | null;
  imageUrl: string | null;
  expectedQuantity: number;
  unit: string;
  status: ProductionStatus;
  company: CompanySummary;
  campaign: CampaignOffer | null;
}

/** Filtre « cycle de culture » du flux (FeedFilters du Web). */
export type FeedCycleFilter = "all" | "growing" | "harvested" | "planned";

export const FEED_CYCLE_OPTIONS: readonly { value: FeedCycleFilter; label: string }[] = [
  { value: "all", label: "Tous les cycles de culture" },
  { value: "growing", label: "En cours de culture" },
  { value: "harvested", label: "Récoltée" },
  { value: "planned", label: "Planifiée" },
];

/** Taille de page du flux du Web (FUN-06). */
export const FEED_PAGE_SIZE = 12;

export interface FeedQuery {
  search: string;
  /** Catégorie choisie, ou « all ». */
  category: string;
  cycle: FeedCycleFilter;
  /** Province choisie, ou « all ». */
  provinceId: string;
  page: number;
}

export interface FeedPage {
  items: FeedProduction[];
  totalCount: number;
  page: number;
  pageSize: number;
}

/**
 * Choix des filtres du flux, lus en base : catégories actives (`feed_categories`, ordre de
 * l'administration, image facultative) et provinces. La valeur d'une catégorie est son nom, comme le Web.
 */
export interface FeedFilterOptions {
  categories: { value: string; label: string; imageUrl: string | null }[];
  provinces: { id: string; name: string }[];
}

export type ProductionCampaignState =
  | { state: "open"; offer: CampaignOffer }
  | { state: "none" }
  /** Lecture de la campagne en échec : jamais présentée comme une absence de campagne (Lot 2C). */
  | { state: "unavailable" };

export interface ProductionDetail {
  id: string;
  title: string;
  description: string | null;
  imageUrl: string | null;
  productName: string;
  category: string | null;
  expectedQuantity: number;
  unit: string;
  status: ProductionStatus;
  locationName: string | null;
  season: SeasonMonths;
  company: CompanySummary;
  campaign: ProductionCampaignState;
  /** Une demande d'approvisionnement est possible sur cette production (décidé par le serveur). */
  demandAllowed: boolean;
}

// ─── Fiche société ────────────────────────────────────────────────────────────

export interface CompanyProfile extends CompanySummary {
  description: string | null;
  /** Date d'inscription (« Membre depuis »). */
  createdAt: string | null;
}

export interface CompanyProduction {
  id: string;
  title: string;
  productName: string;
  category: string | null;
  imageUrl: string | null;
  expectedQuantity: number;
  unit: string;
  status: ProductionStatus;
  season: SeasonMonths;
}

// ─── Campagnes ────────────────────────────────────────────────────────────────

export interface Depot {
  id: string;
  name: string;
  commune: string;
  quartier: string | null;
  address: string;
  complement: string | null;
}

export interface CampaignDestination {
  id: string;
  cityName: string;
  provinceName: string | null;
  expectedArrivalDate: string | null;
  previousArrivalDate: string | null;
  orderDeadlineDate: string | null;
  depots: Depot[];
}

export interface ResellerCampaign {
  id: string;
  title: string;
  description: string | null;
  productName: string;
  category: string | null;
  imageUrl: string | null;
  /** Statut effectif (campaignStatus.ts du Web : une campagne expirée est « completed »). */
  status: CampaignStatus;
  company: CompanySummary;
  unitPrice: number;
  currency: string;
  unit: string;
  minOrderQuantity: number;
  availability: Availability;
  startDate: string | null;
  endDate: string | null;
  destinations: CampaignDestination[];
  /** Noms des provinces desservies (zones de livraison). */
  servedProvinces: string[];
  access: OrderAccess;
  /** Destination attribuée au territoire du revendeur par le serveur ; null : aucune. */
  assignedDestinationId: string | null;
  destinationDeadlineDate: string | null;
  destinationCityName: string | null;
}

export interface ResellerCampaignList {
  campaigns: ResellerCampaign[];
  /** Province de rattachement du revendeur (profil). */
  resellerProvinceName: string | null;
}

/** Données du formulaire de commande : campagne et territoire du revendeur. */
export interface OrderFormContext {
  campaign: ResellerCampaign;
  resellerProvinceName: string | null;
  defaultCity: string | null;
  defaultAddress: string | null;
}

/**
 * Commande transmise au serveur (RPC create_order_with_reservation). La province de livraison est
 * celle du profil du revendeur : le serveur la fixe lui-même et refait tous les contrôles.
 */
export interface CreateOrderInput {
  campaignId: string;
  quantity: number;
  destinationId: string | null;
  depotId: string | null;
  deliveryCity: string;
  deliveryAddress: string;
  notes: string;
}

export interface CreatedOrder {
  orderId: string;
  orderNumber: string;
}

// ─── Commandes ────────────────────────────────────────────────────────────────

export interface OrderSummary {
  id: string;
  orderNumber: string;
  status: OrderStatus;
  createdAt: string;
  companyName: string;
  campaignTitle: string;
  productName: string;
  quantity: number;
  unit: string;
  totalAmount: number;
  currency: string;
  destinationCity: string | null;
  depotName: string | null;
  expectedArrivalDate: string | null;
}

export interface OrderLine {
  id: string;
  productName: string;
  category: string | null;
  imageUrl: string | null;
  quantity: number;
  unit: string;
  unitPrice: number;
  subtotal: number;
}

export interface ResellerOrderDetail extends OrderSummary {
  company: CompanySummary;
  lines: OrderLine[];
  deliveredAt: string | null;
  deliveredQuantity: number | null;
  deliveredBy: string | null;
  deliveryNotes: string | null;
  previousArrivalDate: string | null;
  depot: Depot | null;
  deliveryProvinceName: string | null;
  deliveryCity: string | null;
  deliveryAddress: string | null;
  notes: string | null;
  reservedQuantity: number | null;
  /** Annulation permise au revendeur (BR-ORD-05-ter : commande `pending` seulement), décidée par le serveur. */
  canCancel: boolean;
}

/** Ce que le revendeur présente au retrait (BR-ORD-07) : numéro lisible et jeton opaque du QR (BR-ORD-06). */
export interface PickupPass {
  orderNumber: string;
  qrToken: string;
  companyName: string;
  productName: string;
  quantity: number;
  unit: string;
}

// ─── Présentation : commande possible et libellés ─────────────────────────────

/**
 * La commande est proposée seulement si le serveur l'autorise ET si le disponible est lisible
 * (aucun repli quand il ne l'est pas, comme sur le Web).
 */
export function canPlaceOrder(access: OrderAccess, availability: Availability): boolean {
  return access.canOrder && availability.known;
}

/** Libellé du bouton de commande (ResellerCampaignCard et FeedProductionCard du Web). */
export function orderActionLabel(access: OrderAccess, availability: Availability): string {
  if (!access.isEligible) return "Non disponible dans votre région";
  if (canPlaceOrder(access, availability)) return "Commander";
  if (!availability.known) return "Commande indisponible";
  if (access.reason === "OUT_OF_STOCK" || availability.quantity <= 0) return "Stock épuisé";
  if (access.reason === "DESTINATION_DEADLINE_EXPIRED") return "Délai dépassé";
  if (access.reason === "CAMPAIGN_NOT_OPEN") return "Campagne fermée";
  return "Commande fermée";
}

/** Texte affiché quand le disponible ne peut pas être lu. */
export const AVAILABILITY_UNKNOWN_LABEL = "Disponibilité momentanément indisponible";

// ─── Présentation : commandes ─────────────────────────────────────────────────

/** Regroupements de statuts des filtres de « Mes commandes » (ResellerOrdersView du Web). */
export type OrderFilter = "all" | "pending" | "in_progress" | "delivered" | "cancelled";

export const ORDER_FILTER_LABELS: Record<OrderFilter, string> = {
  all: "Toutes les commandes",
  pending: "En attente de confirmation",
  in_progress: "En préparation & acheminement",
  delivered: "Livrées / Réceptionnées",
  cancelled: "Commandes annulées",
};

/** Libellés courts des pastilles de la barre de filtres ; le panneau garde les libellés complets. */
export const ORDER_FILTER_CHIPS: Record<OrderFilter, string> = {
  all: "Toutes",
  pending: "En attente",
  in_progress: "En préparation",
  delivered: "Livrées",
  cancelled: "Annulées",
};

const IN_PROGRESS: readonly OrderStatus[] = ["confirmed", "preparing", "ready"];

export function orderMatchesFilter(status: OrderStatus, filter: OrderFilter): boolean {
  switch (filter) {
    case "all":
      return true;
    case "in_progress":
      return IN_PROGRESS.includes(status);
    default:
      return status === filter;
  }
}

/** Nombre de commandes par regroupement, compté sur les commandes réellement lues. */
export function countOrdersByFilter(orders: readonly { status: OrderStatus }[]): Record<OrderFilter, number> {
  const counts: Record<OrderFilter, number> = { all: 0, pending: 0, in_progress: 0, delivered: 0, cancelled: 0 };
  for (const order of orders) {
    counts.all += 1;
    if (order.status === "pending") counts.pending += 1;
    else if (IN_PROGRESS.includes(order.status)) counts.in_progress += 1;
    else if (order.status === "delivered") counts.delivered += 1;
    else if (order.status === "cancelled") counts.cancelled += 1;
  }
  return counts;
}

/** Recherche de « Mes commandes » : numéro, société, campagne, produit, ville, dépôt. */
export function orderMatchesSearch(order: OrderSummary, query: string): boolean {
  const q = query.trim().toLocaleLowerCase("fr-FR");
  if (!q) return true;
  return [
    order.orderNumber,
    order.companyName,
    order.campaignTitle,
    order.productName,
    order.destinationCity ?? "",
    order.depotName ?? "",
  ].some((value) => value.toLocaleLowerCase("fr-FR").includes(q));
}

/** Étapes du suivi (ResellerOrderDetailView du Web). */
export const ORDER_STEPS: readonly { status: OrderStatus; label: string }[] = [
  { status: "pending", label: "Commande passée" },
  { status: "confirmed", label: "Confirmée" },
  { status: "preparing", label: "En préparation" },
  { status: "ready", label: "Prête pour retrait" },
  { status: "delivered", label: "Livrée & Réceptionnée" },
];

/** Rang de l'étape atteinte ; -1 pour une commande annulée (pas de suivi). */
export function orderStepIndex(status: OrderStatus): number {
  return ORDER_STEPS.findIndex((step) => step.status === status);
}

/** Recherche des campagnes : titre, produit, société (ResellerCampaignsView du Web). */
export function campaignMatchesSearch(campaign: ResellerCampaign, query: string): boolean {
  const q = query.trim().toLocaleLowerCase("fr-FR");
  if (!q) return true;
  return [campaign.title, campaign.productName, campaign.company.name].some((value) =>
    value.toLocaleLowerCase("fr-FR").includes(q)
  );
}

/** « Ville, Province, Pays » sans morceau vide ni valeur inventée. */
export function joinLocation(...parts: (string | null | undefined)[]): string {
  return parts
    .map((part) => (part ?? "").trim())
    .filter(Boolean)
    .join(", ");
}
