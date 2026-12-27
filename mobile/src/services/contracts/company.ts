import type { CompanyDashboard, CompanyInsights } from "@/domain/companyDashboard";
import type {
  CompanyForwardStatus,
  CompanyOrderDetail,
  CompanyOrderSummary,
  DeliveryConfirmation,
  DeliveryOrder,
} from "@/domain/companyOrders";
import type { Result } from "./result";

/**
 * Contrats de l'espace Société, priorité 1 (lot M4). Chaque opération vaut pour la société de
 * l'utilisateur connecté : le serveur applique la RLS, contrôle le rôle et décide de chaque
 * transition (guide §5.1). Le mobile ne garantit aucune règle métier à lui seul.
 *
 * Modèles côté Web (non modifiés) : src/lib/queries/orders.ts (getCompanyOrders,
 * getCompanyOrderById, getCompanyOrdersForFinancials), src/lib/actions/orders.ts et
 * src/app/dashboard/company/page.tsx. Voie A (fonctions SQL existantes) pour les commandes et la
 * livraison ; tableau de bord : mêmes lectures directes que le Web (D-19, recommandation de la feuille
 * de route § 17 ; implémentation services/supabase/companyDashboard.ts), sans route serveur.
 */

/** Commandes reçues par la société connectée. */
export interface CompanyOrderService {
  /** Commandes de toutes les campagnes de la société, plus récentes d'abord. */
  listReceived(): Promise<Result<CompanyOrderSummary[]>>;
  getReceived(orderId: string): Promise<Result<CompanyOrderDetail>>;
  /** Statut suivant (BR-ORD-05-bis), par la fonction update_order_status qui refuse tout retour en arrière. */
  updateStatus(orderId: string, status: CompanyForwardStatus): Promise<Result<void>>;
  /**
   * Annulation par la société (`pending` ou `confirmed`, BR-ORD-05-ter), stock libéré par
   * cancel_order_and_release_reservation, motif COMPANY_CANCEL_REASON.
   */
  cancel(orderId: string): Promise<Result<void>>;
  /**
   * Commande à livrer retrouvée par son numéro ou le jeton de son QR (lookup_order_for_delivery).
   * Réponse neutre si elle n'appartient pas à la société (BR-ORD-08) ; jamais de jeton renvoyé (BR-ORD-07).
   */
  lookupForDelivery(identifier: string): Promise<Result<DeliveryOrder>>;
  /** Confirmation de livraison (confirm_order_delivery) : `ready` seulement, jamais deux fois (BR-ORD-09, 10). */
  confirmDelivery(orderId: string, notes: string | null): Promise<Result<DeliveryConfirmation>>;
}

/** Tableau de bord de la société connectée : agrégats calculés comme le Web, bloc par bloc (chacun disponible ou non). */
export interface CompanyDashboardService {
  getDashboard(): Promise<Result<CompanyDashboard>>;
  /** Tendance des demandes, demandes par région et dernières commandes (ADR-110), lues après l'essentiel. */
  getInsights(): Promise<Result<CompanyInsights>>;
}
