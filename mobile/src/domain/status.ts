/**
 * Statuts des entités métier et leurs libellés, repris mot pour mot des badges du Web.
 * Chaque entité garde ses propres statuts (Règle 3 : Production ≠ Campagne ≠ Demande ≠ Commande) :
 * aucun statut n'est partagé ni converti d'une entité à l'autre.
 *
 * Sources (non modifiées) :
 * - Production : src/components/productions/ProductionStatusBadge.tsx ;
 * - Campagne : src/components/campaigns/CampaignStatusBadge.tsx ;
 * - Demande : src/components/demands/DemandStatusBadge.tsx ;
 * - Commande : src/components/orders/OrderStatusBadge.tsx (libellé complet et libellé court).
 *
 * Les statuts des réponses aux demandes (proposée, refusée, acceptée…) ont des libellés propres à
 * chaque écran du Web : ils seront repris avec ces écrans (lots M5 et M6).
 *
 * Module pur : testé par tests/status.test.mjs.
 */

export type ProductionStatus = "draft" | "planned" | "growing" | "harvested" | "cancelled";
export type CampaignStatus = "draft" | "active" | "paused" | "completed" | "cancelled";
export type DemandStatus = "active" | "converted" | "cancelled" | "expired";
export type OrderStatus = "pending" | "confirmed" | "preparing" | "ready" | "delivered" | "cancelled";

export type StatusEntity = "production" | "campaign" | "demand" | "order";

export interface StatusLabel {
  label: string;
  /** Libellé court des listes compactes (commandes seulement sur le Web ; sinon identique). */
  shortLabel: string;
}

const same = (label: string): StatusLabel => ({ label, shortLabel: label });

export const PRODUCTION_STATUS_LABELS: Record<ProductionStatus, StatusLabel> = {
  draft: same("Brouillon"),
  planned: same("Planifiée"),
  growing: same("En culture"),
  harvested: same("Récoltée"),
  cancelled: same("Annulée"),
};

export const CAMPAIGN_STATUS_LABELS: Record<CampaignStatus, StatusLabel> = {
  draft: same("Brouillon"),
  active: same("Ouverte / Active"),
  paused: same("Suspendue"),
  completed: same("Clôturée"),
  cancelled: same("Annulée"),
};

export const DEMAND_STATUS_LABELS: Record<DemandStatus, StatusLabel> = {
  active: same("Active"),
  converted: same("Convertie en commande"),
  cancelled: same("Annulée"),
  expired: same("Expirée"),
};

export const ORDER_STATUS_LABELS: Record<OrderStatus, StatusLabel> = {
  pending: { label: "En attente de confirmation", shortLabel: "En attente" },
  confirmed: { label: "Confirmée par la société", shortLabel: "Confirmée" },
  preparing: { label: "En cours de préparation", shortLabel: "En préparation" },
  ready: { label: "Prête pour retrait / expédition", shortLabel: "Prête" },
  delivered: { label: "Livrée / Réceptionnée", shortLabel: "Livrée" },
  cancelled: { label: "Annulée", shortLabel: "Annulée" },
};

interface StatusByEntity {
  production: ProductionStatus;
  campaign: CampaignStatus;
  demand: DemandStatus;
  order: OrderStatus;
}

export type StatusOf<E extends StatusEntity> = StatusByEntity[E];

/** Statut retenu par le Web quand la valeur reçue n'est pas reconnue. */
export const STATUS_FALLBACK: { readonly [E in StatusEntity]: StatusOf<E> } = {
  production: "planned",
  campaign: "draft",
  demand: "active",
  order: "pending",
};

const LABELS: { [E in StatusEntity]: Record<StatusOf<E>, StatusLabel> } = {
  production: PRODUCTION_STATUS_LABELS,
  campaign: CAMPAIGN_STATUS_LABELS,
  demand: DEMAND_STATUS_LABELS,
  order: ORDER_STATUS_LABELS,
};

/** Statut reconnu, ou statut de repli du Web pour une valeur inconnue. */
export function normalizeStatus<E extends StatusEntity>(entity: E, status: string | null | undefined): StatusOf<E> {
  const labels = LABELS[entity] as Record<string, StatusLabel>;
  if (status && Object.prototype.hasOwnProperty.call(labels, status)) return status as StatusOf<E>;
  return STATUS_FALLBACK[entity];
}

/** Libellé d'un statut (complet, ou court avec `compact`). */
export function statusLabel(entity: StatusEntity, status: string | null | undefined, compact = false): string {
  const labels = LABELS[entity] as Record<string, StatusLabel>;
  const entry = labels[normalizeStatus(entity, status)] as StatusLabel;
  return compact ? entry.shortLabel : entry.label;
}
