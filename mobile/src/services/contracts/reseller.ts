import type { FeedBanner } from "@/domain/dashboard";
import type { ProposalOrder, ProposalOrderInput } from "@/domain/demands";
import type { OrderNews } from "@/domain/orderChanges";
import type {
  CompanyProduction,
  CompanyProfile,
  CreatedOrder,
  CreateOrderInput,
  FeedFilterOptions,
  FeedPage,
  FeedQuery,
  OrderFormContext,
  OrderSummary,
  PickupPass,
  ProductionDetail,
  ResellerCampaign,
  ResellerCampaignList,
  ResellerOrderDetail,
} from "@/domain/reseller";
import type { ResellerSummary } from "@/domain/resellerDashboard";
import type { Result } from "./result";

/**
 * Contrats de l'espace Revendeur (lot M3). Chaque lecture est faite pour le revendeur connecté :
 * le serveur applique la RLS et calcule les valeurs métier (guide §5.1). Modèles côté Web :
 * src/lib/queries/feed.ts, companies.ts, campaigns.ts, orders.ts et src/lib/actions/orders.ts.
 */

/** Accueil du revendeur connecté (ADR-110) : identité affichée en tête. */
export interface ResellerDashboardService {
  getSummary(): Promise<Result<ResellerSummary>>;
}

/** Flux des productions publiées (Tableau de bord du Revendeur) et fiche d'une production. */
export interface FeedService {
  /** Page du flux, filtrée et paginée par le serveur (FUN-06, 12 par page). */
  listProductions(query: FeedQuery): Promise<Result<FeedPage>>;
  /** Catégories actives et provinces proposées dans les filtres. */
  getFilterOptions(): Promise<Result<FeedFilterOptions>>;
  /** Fiche d'une production, avec sa campagne ouverte et l'accès du revendeur. */
  getProduction(productionId: string): Promise<Result<ProductionDetail>>;
  /** Bannières « À la une » actives (table feed_banners administrée), dans l'ordre de l'administration (lot M3.1). */
  listBanners(): Promise<Result<FeedBanner[]>>;
}

/** Fiches publiques des sociétés. */
export interface CompanyService {
  getProfile(companyId: string): Promise<Result<CompanyProfile>>;
  /** Productions publiques de la société ; lecture séparée (une panne n'efface pas la fiche). */
  listProductions(companyId: string): Promise<Result<CompanyProduction[]>>;
}

/** Campagnes ouvertes vues par le revendeur (éligibilité et disponible calculés par le serveur). */
export interface CampaignService {
  listForReseller(): Promise<Result<ResellerCampaignList>>;
  getForReseller(campaignId: string): Promise<Result<ResellerCampaign>>;
  /** Campagne et territoire du revendeur pour le formulaire de commande. */
  getOrderContext(campaignId: string): Promise<Result<OrderFormContext>>;
  /** Nombre de campagnes effectivement ouvertes, statut effectif calculé par le serveur (compteur du flux du Web, lot M3.1). */
  countOpen(): Promise<Result<number>>;
}

/** Commandes du revendeur connecté. */
export interface OrderService {
  listMine(): Promise<Result<OrderSummary[]>>;
  /** Statuts des commandes et notifications de commande, pour la pastille de l'onglet (ADR-111). */
  readNews(): Promise<Result<OrderNews>>;
  getMine(orderId: string): Promise<Result<ResellerOrderDetail>>;
  /** Numéro lisible et jeton opaque du QR de retrait (BR-ORD-06, BR-ORD-07). */
  getPickupPass(orderId: string): Promise<Result<PickupPass>>;
  /** Commande ferme : réservation transactionnelle par la fonction create_order_with_reservation. */
  create(input: CreateOrderInput): Promise<Result<CreatedOrder>>;
  /** Annulation par le revendeur (BR-ORD-05-ter), stock libéré par le serveur. */
  cancel(orderId: string, reason: string): Promise<Result<void>>;
  /**
   * Commande ferme depuis une proposition reçue (lot M5) : fonction create_order_from_demand_response,
   * quantité de la proposition, prix attendu contrôlé, stock de la production réservé (BR-CMP-03-bis).
   */
  createFromProposal(input: ProposalOrderInput): Promise<Result<ProposalOrder>>;
}
