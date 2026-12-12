/**
 * Notifications de la Société (lot M6.1). Source du Web (non modifiée) :
 * src/components/notifications/CompanyNotificationsView.tsx (onglets, compteurs, recherche, groupes
 * par date, étiquettes, libellés d'action, adresse de destination).
 *
 * Mêmes notifications que pour le revendeur (table notifications, lues et marquées par leur
 * destinataire, écrites par le serveur seulement) : seuls les onglets, les libellés et les adresses
 * changent. Les compteurs ne sont calculés que sur une lecture réussie.
 *
 * Module pur (imports de types seulement) : testé par tests/company-notifications.test.mjs.
 */
import type { NotificationGroupId, ResellerNotification } from "./notifications";

// ─── Onglets, compteurs, recherche ───────────────────────────────────────────

export type CompanyNotificationFilter = "ALL" | "UNREAD" | "DEMANDS" | "ORDERS" | "CAMPAIGNS";

/** Onglets dans l'ordre du Web ; `hint` : légende des puces « Demandes » et « Commandes » (NAV-06). */
export const COMPANY_NOTIFICATION_TABS: readonly { value: CompanyNotificationFilter; label: string; hint?: string }[] = [
  { value: "ALL", label: "Toutes" },
  { value: "UNREAD", label: "Non lues" },
  { value: "DEMANDS", label: "Demandes du marché", hint: "exprimées par les revendeurs" },
  { value: "ORDERS", label: "Commandes reçues", hint: "passées par les revendeurs" },
  { value: "CAMPAIGNS", label: "Campagnes" },
];

const DEMAND_TYPES = [
  "DEMANDE_GENERALE_RECUE",
  "DEMANDE_PRODUCTION_RECUE",
  "DEMANDE_REPONSE",
  "DEMANDE_ACCEPTEE",
  "DEMANDE_REFUSEE",
];
const ORDER_TYPES = ["COMMANDE_CREEE"];
const CAMPAIGN_TYPES = ["CAMPAGNE_OUVERTE", "DATE_ARRIVEE_MODIFIEE"];

export function companyNotificationMatchesFilter(n: ResellerNotification, filter: CompanyNotificationFilter): boolean {
  switch (filter) {
    case "ALL":
      return true;
    case "UNREAD":
      return !n.readAt;
    case "DEMANDS":
      return DEMAND_TYPES.includes(n.type);
    case "ORDERS":
      return ORDER_TYPES.includes(n.type);
    case "CAMPAIGNS":
      return CAMPAIGN_TYPES.includes(n.type);
  }
}

/** Recherche du Web : titre et message. */
export function companyNotificationMatchesSearch(n: ResellerNotification, query: string): boolean {
  const q = query.trim().toLowerCase();
  if (!q) return true;
  return n.title.toLowerCase().includes(q) || n.message.toLowerCase().includes(q);
}

export type CompanyNotificationCounts = Record<CompanyNotificationFilter, number>;

export function countCompanyNotifications(items: readonly ResellerNotification[]): CompanyNotificationCounts {
  return {
    ALL: items.length,
    UNREAD: items.filter((n) => !n.readAt).length,
    DEMANDS: items.filter((n) => DEMAND_TYPES.includes(n.type)).length,
    ORDERS: items.filter((n) => ORDER_TYPES.includes(n.type)).length,
    CAMPAIGNS: items.filter((n) => CAMPAIGN_TYPES.includes(n.type)).length,
  };
}

/** Libellés des groupes de l'espace Société (« Plus anciennes », au lieu de « Plus ancien » côté Revendeur). */
export const COMPANY_NOTIFICATION_GROUP_LABELS: Record<NotificationGroupId, string> = {
  TODAY: "Aujourd'hui",
  YESTERDAY: "Hier",
  THIS_WEEK: "Cette semaine",
  OLDER: "Plus anciennes",
};

// ─── Présentation d'une notification (getTypeMeta, getActionLabel du Web) ─────

export type CompanyNotificationTone = "order" | "targeted" | "market" | "accepted" | "refused" | "logistics" | "campaign" | "default";

export function companyNotificationTone(type: string): CompanyNotificationTone {
  switch (type) {
    case "COMMANDE_CREEE":
      return "order";
    case "DEMANDE_PRODUCTION_RECUE":
      return "targeted";
    case "DEMANDE_GENERALE_RECUE":
      return "market";
    case "DEMANDE_REPONSE":
    case "DEMANDE_ACCEPTEE":
      return "accepted";
    case "DEMANDE_REFUSEE":
      return "refused";
    case "DATE_ARRIVEE_MODIFIEE":
      return "logistics";
    case "CAMPAGNE_OUVERTE":
      return "campaign";
    default:
      return "default";
  }
}

export function companyNotificationTag(type: string): string {
  switch (type) {
    case "COMMANDE_CREEE":
      return "Commande Reçue";
    case "DEMANDE_PRODUCTION_RECUE":
      return "Demande Ciblée";
    case "DEMANDE_GENERALE_RECUE":
      return "Demande du marché";
    case "DEMANDE_REPONSE":
    case "DEMANDE_ACCEPTEE":
      return "Proposition Acceptée";
    case "DEMANDE_REFUSEE":
      return "Proposition Rejetée";
    case "DATE_ARRIVEE_MODIFIEE":
      return "Logistique Dépôt";
    case "CAMPAGNE_OUVERTE":
      return "Campagne Active";
    default:
      return "Notification";
  }
}

export function companyNotificationActionLabel(type: string): string {
  switch (type) {
    case "COMMANDE_CREEE":
      return "Gérer la commande";
    case "DEMANDE_PRODUCTION_RECUE":
    case "DEMANDE_GENERALE_RECUE":
      return "Consulter la demande";
    case "DEMANDE_REPONSE":
    case "DEMANDE_ACCEPTEE":
    case "DEMANDE_REFUSEE":
      return "Voir mes propositions";
    case "DATE_ARRIVEE_MODIFIEE":
    case "CAMPAGNE_OUVERTE":
      return "Consulter la campagne";
    default:
      return "Consulter";
  }
}

// ─── Destination (getCompanyTargetUrl du Web) ────────────────────────────────

/** Page de repli selon le type réel de l'entité (fin de getCompanyTargetUrl). */
export function companyNotificationDefaultPath(n: Pick<ResellerNotification, "type" | "relatedEntityId">): string {
  switch (n.type) {
    case "DEMANDE_GENERALE_RECUE":
    case "DEMANDE_PRODUCTION_RECUE":
    case "DEMANDE_REPONSE":
    case "DEMANDE_ACCEPTEE":
    case "DEMANDE_REFUSEE":
      return n.relatedEntityId ? `/dashboard/company/demands/${n.relatedEntityId}` : "/dashboard/company/demands";
    case "COMMANDE_CREEE":
      return n.relatedEntityId ? `/dashboard/company/orders/${n.relatedEntityId}` : "/dashboard/company/orders";
    case "DATE_ARRIVEE_MODIFIEE":
    case "CAMPAGNE_OUVERTE":
      // FUN-17 du Web : aucune fiche de campagne côté Société.
      return "/dashboard/company/campaigns";
    default:
      return "/dashboard/company";
  }
}

/**
 * Adresse de destination : une adresse de l'espace Revendeur est ramenée à l'espace Société, et
 * seule une adresse de l'espace Société est suivie (aucune fuite entre espaces) ; sinon, page de
 * repli selon le type.
 */
export function companyNotificationWebPath(n: Pick<ResellerNotification, "type" | "relatedEntityId" | "actionUrl">): string {
  let url = n.actionUrl || "";
  if (url.startsWith("/dashboard/reseller/orders")) {
    url = url.replace("/dashboard/reseller/orders", "/dashboard/company/orders");
  } else if (url.startsWith("/dashboard/reseller/demands")) {
    url = "/dashboard/company/demands";
  } else if (url.startsWith("/dashboard/reseller")) {
    url = "/dashboard/company";
  }
  if (url && url.startsWith("/dashboard/company")) return url;
  return companyNotificationDefaultPath(n);
}

/** Écran mobile de l'espace Société correspondant à une adresse du Web. */
export type CompanyTarget =
  | { screen: "dashboard" | "orders" | "demands" | "campaigns" | "productions" | "products" | "notifications" | "profile" }
  | { screen: "order" | "demand"; id: string };

const STATIC_PATHS: Record<string, CompanyTarget> = {
  "/dashboard/company": { screen: "dashboard" },
  "/dashboard/company/orders": { screen: "orders" },
  "/dashboard/company/demands": { screen: "demands" },
  "/dashboard/company/campaigns": { screen: "campaigns" },
  "/dashboard/company/productions": { screen: "productions" },
  "/dashboard/company/products": { screen: "products" },
  "/dashboard/company/notifications": { screen: "notifications" },
  "/dashboard/company/profile": { screen: "profile" },
};

const DYNAMIC_PATHS: [RegExp, (id: string) => CompanyTarget][] = [
  [/^\/dashboard\/company\/orders\/([^/]+)$/, (id) => ({ screen: "order", id })],
  [/^\/dashboard\/company\/demands\/([^/]+)$/, (id) => ({ screen: "demand", id })],
];

/** Adresse de l'espace Société du Web → écran mobile ; `null` sans écran équivalent. */
export function companyWebPathToTarget(path: string): CompanyTarget | null {
  const clean = (path.split(/[?#]/)[0] ?? "").replace(/\/+$/, "");
  if (!clean.startsWith("/")) return null;
  const fixed = STATIC_PATHS[clean];
  if (fixed) return fixed;
  for (const [pattern, build] of DYNAMIC_PATHS) {
    const match = pattern.exec(clean);
    if (!match?.[1]) continue;
    try {
      return build(decodeURIComponent(match[1]));
    } catch {
      return null;
    }
  }
  return null;
}

// ─── Textes du Web ────────────────────────────────────────────────────────────

export const COMPANY_NOTIFICATION_TEXTS = {
  description:
    "Suivez en temps réel les commandes reçues, les demandes exprimées par les revendeurs et les alertes logistiques de vos campagnes.",
  searchPlaceholder: "Rechercher une notification...",
  emptyTitle: "Vous êtes à jour",
  emptyDescription:
    "Aucune nouvelle notification pour le moment. Dès qu'un revendeur passera commande ou formulera une demande sur vos productions, vous serez alerté ici en temps réel.",
  emptyAction: "Observer la demande du marché",
  unreadEmptyTitle: "Aucune notification non lue",
  unreadEmptyDescription: "Toutes les alertes et événements de votre société ont déjà été consultés.",
  noResultTitle: "Aucune notification trouvée",
  noResultDescription: "Aucune notification ne correspond aux filtres et termes de recherche sélectionnés.",
  resetFilters: "Réinitialiser les filtres",
  unread: "Non lue",
  markRead: "Marquer comme lue",
  markAll: (n: number) => `Tout marquer comme lu (${n})`,
  markAllDoneTitle: "Notifications à jour",
  markAllDone: "Toutes les notifications de votre société ont été marquées comme lues.",
} as const;
