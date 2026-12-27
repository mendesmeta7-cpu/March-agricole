/**
 * Notifications du revendeur (lot M5). Source du Web (non modifiée) :
 * src/components/notifications/ResellerNotificationsView.tsx (onglets, compteurs, groupes par date,
 * étiquettes, libellés d'action, adresse de destination) et src/lib/queries/notifications.ts (forme).
 *
 * Les notifications sont écrites par le serveur (fonctions notify_*) ; l'application les lit et
 * les marque comme lues, rien d'autre. Les compteurs ne sont calculés que sur une lecture réussie.
 *
 * Module pur (aucun import) : testé par tests/notifications.test.mjs.
 */

export type NotificationType =
  | "DEMANDE_REPONSE"
  | "DEMANDE_ACCEPTEE"
  | "DEMANDE_REFUSEE"
  | "CAMPAGNE_OUVERTE"
  | "COMMANDE_CREEE"
  | "COMMANDE_LIVREE"
  | "DEMANDE_GENERALE_RECUE"
  | "DEMANDE_PRODUCTION_RECUE"
  | "DATE_ARRIVEE_MODIFIEE"
  | "DESTINATION_FERMEE";

export interface ResellerNotification {
  id: string;
  /** Type reçu du serveur ; un type inconnu garde l'étiquette « Notification ». */
  type: string;
  title: string;
  message: string;
  relatedEntityType: string | null;
  relatedEntityId: string | null;
  actionUrl: string | null;
  readAt: string | null;
  createdAt: string;
}

/** Ce qu'il faut pour ouvrir la page d'une notification, lue dans la liste ou touchée sur le téléphone. */
export type NotificationTarget = Pick<
  ResellerNotification,
  "type" | "relatedEntityType" | "relatedEntityId" | "actionUrl"
>;

// ─── Onglets et compteurs ─────────────────────────────────────────────────────

export type NotificationFilter = "ALL" | "UNREAD" | "DEMANDS" | "CAMPAIGNS" | "ORDERS";

export const NOTIFICATION_FILTER_LABELS: Record<NotificationFilter, string> = {
  ALL: "Toutes",
  UNREAD: "Non lues",
  DEMANDS: "Propositions",
  CAMPAIGNS: "Campagnes",
  ORDERS: "Commandes",
};

const DEMAND_TYPES = ["DEMANDE_REPONSE", "DEMANDE_ACCEPTEE", "DEMANDE_REFUSEE"];
/**
 * Livraison et offre fermée concernent une commande du revendeur : sur mobile, elles sont rangées avec
 * les commandes et nommées (ADR-110). Le Web les laisse sous « Notification », hors des onglets.
 */
export const ORDER_NOTIFICATION_TYPES: readonly string[] = [
  "COMMANDE_CREEE",
  "DATE_ARRIVEE_MODIFIEE",
  "COMMANDE_LIVREE",
  "DESTINATION_FERMEE",
];

export const isUnread = (n: Pick<ResellerNotification, "readAt">): boolean => !n.readAt;

export function notificationMatchesFilter(n: ResellerNotification, filter: NotificationFilter): boolean {
  switch (filter) {
    case "ALL":
      return true;
    case "UNREAD":
      return isUnread(n);
    case "DEMANDS":
      return DEMAND_TYPES.includes(n.type);
    case "CAMPAIGNS":
      return n.type === "CAMPAGNE_OUVERTE";
    case "ORDERS":
      return ORDER_NOTIFICATION_TYPES.includes(n.type);
  }
}

export interface NotificationStats {
  total: number;
  unread: number;
  demands: number;
  campaigns: number;
  orders: number;
}

export function countNotifications(items: readonly ResellerNotification[]): NotificationStats {
  return {
    total: items.length,
    unread: items.filter(isUnread).length,
    demands: items.filter((n) => notificationMatchesFilter(n, "DEMANDS")).length,
    campaigns: items.filter((n) => notificationMatchesFilter(n, "CAMPAIGNS")).length,
    orders: items.filter((n) => notificationMatchesFilter(n, "ORDERS")).length,
  };
}

/** Pastille de l'en-tête : « 3 non lues », ou « Tout est à jour ». */
export function unreadBadgeLabel(unread: number): string {
  return unread > 0 ? `${unread} non lue${unread > 1 ? "s" : ""}` : "Tout est à jour";
}

// ─── Présentation d'une notification ──────────────────────────────────────────

/** Couleur et icône d'un type (getTypeMeta du Web). */
export type NotificationTone =
  | "proposal"
  | "accepted"
  | "refused"
  | "campaign"
  | "order"
  | "delivered"
  | "logistics"
  | "closed"
  | "default";

export function notificationTone(type: string): NotificationTone {
  switch (type) {
    case "DEMANDE_REPONSE":
      return "proposal";
    case "DEMANDE_ACCEPTEE":
      return "accepted";
    case "DEMANDE_REFUSEE":
      return "refused";
    case "CAMPAGNE_OUVERTE":
      return "campaign";
    case "COMMANDE_CREEE":
      return "order";
    case "DATE_ARRIVEE_MODIFIEE":
      return "logistics";
    case "COMMANDE_LIVREE":
      return "delivered";
    case "DESTINATION_FERMEE":
      return "closed";
    default:
      return "default";
  }
}

/** Étiquette d'un type (getTypeMeta du Web). */
export function notificationTag(type: string): string {
  switch (type) {
    case "DEMANDE_REPONSE":
      return "Proposition";
    case "DEMANDE_ACCEPTEE":
      return "Demande acceptée";
    case "DEMANDE_REFUSEE":
      return "Offre refusée";
    case "CAMPAGNE_OUVERTE":
      return "Nouvelle campagne";
    case "COMMANDE_CREEE":
      return "Commande confirmée";
    case "DATE_ARRIVEE_MODIFIEE":
      return "Logistique / Arrivage";
    case "COMMANDE_LIVREE":
      return "Commande livrée";
    case "DESTINATION_FERMEE":
      return "Offre fermée";
    default:
      return "Notification";
  }
}

/** Libellé du bouton d'action (getActionLabel du Web). */
export function notificationActionLabel(type: string): string {
  switch (type) {
    case "DEMANDE_REPONSE":
      return "Consulter la proposition";
    case "CAMPAGNE_OUVERTE":
      return "Découvrir la campagne";
    case "COMMANDE_CREEE":
    case "COMMANDE_LIVREE":
    case "DESTINATION_FERMEE":
      return "Détails de la commande";
    case "DATE_ARRIVEE_MODIFIEE":
      return "Voir la livraison";
    case "DEMANDE_ACCEPTEE":
    case "DEMANDE_REFUSEE":
      return "Voir mes demandes";
    default:
      return "Consulter";
  }
}

/** Page de repli selon le type (fin de getTargetUrl du Web). */
export function notificationDefaultPath(n: Pick<ResellerNotification, "type" | "relatedEntityId">): string {
  switch (n.type) {
    case "DEMANDE_REPONSE":
    case "DEMANDE_ACCEPTEE":
    case "DEMANDE_REFUSEE":
      return "/dashboard/reseller/demands";
    case "CAMPAGNE_OUVERTE":
      return "/dashboard/reseller/campaigns";
    case "COMMANDE_CREEE":
    case "DATE_ARRIVEE_MODIFIEE":
    case "COMMANDE_LIVREE":
    case "DESTINATION_FERMEE":
      return n.relatedEntityId ? `/dashboard/reseller/orders/${n.relatedEntityId}` : "/dashboard/reseller/orders";
    default:
      return "/dashboard/reseller";
  }
}

/**
 * Adresse de destination (getTargetUrl du Web) : une adresse de l'espace Société est ramenée à
 * l'espace Revendeur, et seule une adresse de l'espace Revendeur est suivie (aucune fuite entre
 * espaces) ; sinon, page de repli selon le type.
 */
export function notificationWebPath(n: Pick<ResellerNotification, "type" | "relatedEntityId" | "actionUrl">): string {
  let url = n.actionUrl || "";
  if (url.startsWith("/dashboard/company/orders")) {
    url = url.replace("/dashboard/company/orders", "/dashboard/reseller/orders");
  } else if (url.startsWith("/dashboard/company/demands")) {
    url = "/dashboard/reseller/demands";
  } else if (url.startsWith("/dashboard/company")) {
    url = "/dashboard/reseller";
  }
  if (url && url.startsWith("/dashboard/reseller")) return url;
  return notificationDefaultPath(n);
}

// ─── Groupes par date ─────────────────────────────────────────────────────────

export type NotificationGroupId = "TODAY" | "YESTERDAY" | "THIS_WEEK" | "OLDER";

export const NOTIFICATION_GROUP_LABELS: Record<NotificationGroupId, string> = {
  TODAY: "Aujourd'hui",
  YESTERDAY: "Hier",
  THIS_WEEK: "Cette semaine",
  OLDER: "Plus ancien",
};

export interface NotificationGroup {
  id: NotificationGroupId;
  label: string;
  items: ResellerNotification[];
}

/**
 * Groupes du Web, sur l'heure du téléphone : aujourd'hui (depuis minuit), hier, les 7 derniers
 * jours, plus ancien. Les groupes vides ne sont pas rendus ; l'ordre de lecture est conservé.
 * `labels` : libellés des groupes (ceux de l'espace Société diffèrent, lot M6.1).
 */
export function groupNotifications(
  items: readonly ResellerNotification[],
  now: Date,
  labels: Record<NotificationGroupId, string> = NOTIFICATION_GROUP_LABELS
): NotificationGroup[] {
  const today = new Date(now);
  today.setHours(0, 0, 0, 0);
  const yesterday = new Date(today);
  yesterday.setDate(yesterday.getDate() - 1);
  const weekAgo = new Date(today);
  weekAgo.setDate(weekAgo.getDate() - 7);

  const groups: Record<NotificationGroupId, ResellerNotification[]> = { TODAY: [], YESTERDAY: [], THIS_WEEK: [], OLDER: [] };
  for (const n of items) {
    const date = new Date(n.createdAt);
    if (date >= today) groups.TODAY.push(n);
    else if (date >= yesterday) groups.YESTERDAY.push(n);
    else if (date >= weekAgo) groups.THIS_WEEK.push(n);
    else groups.OLDER.push(n);
  }
  return (["TODAY", "YESTERDAY", "THIS_WEEK", "OLDER"] as const)
    .filter((id) => groups[id].length > 0)
    .map((id) => ({ id, label: labels[id], items: groups[id] }));
}

export const NOTIFICATION_TEXTS = {
  description:
    "Suivez en temps réel les propositions adressées par les sociétés, l'ouverture des campagnes commerciales et le suivi logistique de vos commandes.",
  emptyTitle: "Aucune notification pour le moment",
  emptyDescription:
    "Vous recevrez ici des alertes instantanées dès qu'un exploitant agricole répond à vos demandes d'approvisionnement, lance une campagne dans votre région ou confirme une commande.",
  emptyAction: "Explorer le tableau de bord",
  allReadTitle: "Toutes vos notifications sont lues",
  allReadDescription: "Vous êtes parfaitement à jour avec vos événements récents.",
  emptyCategoryTitle: "Aucune notification dans cette catégorie",
  emptyCategoryDescription: "Essayez de sélectionner un autre onglet pour afficher vos alertes.",
  showAll: "Afficher toutes les notifications",
  markRead: "Marquer lu",
  markAllDone: "Toutes vos notifications ont été marquées comme lues.",
} as const;
