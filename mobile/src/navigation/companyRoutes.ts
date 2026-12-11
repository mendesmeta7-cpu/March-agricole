import type { Href } from "expo-router";

import {
  companyNotificationDefaultPath,
  companyNotificationWebPath,
  companyWebPathToTarget,
  type CompanyTarget,
} from "@/domain/companyNotifications";
import type { ResellerNotification } from "@/domain/notifications";

/**
 * Adresses des écrans de l'espace Société (lot M4), calquées sur celles du Web
 * (/dashboard/company, /dashboard/company/orders/[id]…). Un seul endroit pour les construire : un
 * identifiant est toujours encodé.
 */
const seg = (value: string) => encodeURIComponent(value);

export const companyRoutes = {
  dashboard: "/company" as Href,
  orders: "/company/orders" as Href,
  order: (id: string) => `/company/orders/${seg(id)}` as Href,
  /**
   * Recherche et confirmation de livraison. `reference` : numéro de commande à rechercher dès
   * l'ouverture (bouton « Confirmer livraison » de la fiche).
   */
  delivery: (reference?: string) =>
    `/company/orders/delivery${reference ? `?reference=${seg(reference)}` : ""}` as Href,
  // Rubriques du lot M6 (écrans « en préparation » jusque-là).
  productions: "/company/productions" as Href,
  campaigns: "/company/campaigns" as Href,
  products: "/company/products" as Href,
  demands: "/company/demands" as Href,
  // Lot M6.1 : demandes du marché, notifications, profil.
  /** `notice` : message du serveur après une proposition, affiché en tête de la fiche. */
  demand: (id: string, notice?: string) =>
    `/company/demands/${seg(id)}${notice ? `?avis=${encodeURIComponent(notice)}` : ""}` as Href,
  propose: (demandId: string) => `/company/demands/propose/${seg(demandId)}` as Href,
  notifications: "/company/notifications" as Href,
  profile: "/company/profile" as Href,
  profileEdit: "/company/profile/edit" as Href,
  // Lot M6.2 : catalogue produits et productions. `notice` : message du serveur affiché en tête.
  productAdd: "/company/products/add" as Href,
  productEdit: (id: string) => `/company/products/edit/${seg(id)}` as Href,
  production: (id: string, notice?: string) =>
    `/company/productions/${seg(id)}${notice ? `?avis=${encodeURIComponent(notice)}` : ""}` as Href,
  productionNew: "/company/productions/new" as Href,
  productionEdit: (id: string) => `/company/productions/edit/${seg(id)}` as Href,
  // Lot M6.3 : campagnes. `productionId` : production choisie d'avance (« Lancer une campagne »).
  campaign: (id: string, notice?: string) =>
    `/company/campaigns/${seg(id)}${notice ? `?avis=${encodeURIComponent(notice)}` : ""}` as Href,
  campaignNew: (productionId?: string) =>
    `/company/campaigns/new${productionId ? `?production=${seg(productionId)}` : ""}` as Href,
  campaignEdit: (id: string) => `/company/campaigns/edit/${seg(id)}` as Href,
  campaignReopen: (id: string) => `/company/campaigns/reopen/${seg(id)}` as Href,
  campaignDates: (id: string, destinationId: string) =>
    `/company/campaigns/dates/${seg(id)}?destination=${seg(destinationId)}` as Href,
  /** Onglet Commandes filtré sur une campagne (filtre « Campagne » du lot M4). */
  campaignOrders: (campaignId: string, title: string) =>
    `/company/orders?campagne=${seg(campaignId)}&titre=${encodeURIComponent(title)}` as Href,
};

/** Écran mobile d'une adresse de l'espace Société du Web (domain/companyNotifications.ts). */
export function companyTargetHref(target: CompanyTarget): Href {
  switch (target.screen) {
    case "dashboard":
      return companyRoutes.dashboard;
    case "orders":
      return companyRoutes.orders;
    case "demands":
      return companyRoutes.demands;
    case "campaigns":
      return companyRoutes.campaigns;
    case "productions":
      return companyRoutes.productions;
    case "products":
      return companyRoutes.products;
    case "notifications":
      return companyRoutes.notifications;
    case "profile":
      return companyRoutes.profile;
    case "order":
      return companyRoutes.order(target.id);
    case "demand":
      return companyRoutes.demand(target.id);
  }
}

/**
 * Écran ouvert par une notification de la Société (lot M6.1) : adresse choisie comme sur le Web,
 * convertie en écran mobile ; sans écran équivalent, page de repli du type, puis tableau de bord.
 */
export function companyNotificationHref(n: ResellerNotification): Href {
  const target =
    companyWebPathToTarget(companyNotificationWebPath(n)) ?? companyWebPathToTarget(companyNotificationDefaultPath(n));
  return target ? companyTargetHref(target) : companyRoutes.dashboard;
}
