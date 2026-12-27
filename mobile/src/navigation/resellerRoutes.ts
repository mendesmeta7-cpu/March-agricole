import type { Href } from "expo-router";

import { webPathToTarget, type ResellerTarget } from "@/domain/dashboard";
import { notificationDefaultPath, notificationWebPath, type NotificationTarget } from "@/domain/notifications";

/**
 * Adresses des écrans de l'espace Revendeur (lot M3), calquées sur celles du Web
 * (/dashboard/reseller/productions/[id], companies/[id], orders/[id]…). Un seul endroit pour les
 * construire : un identifiant est toujours encodé.
 */
const seg = (value: string) => encodeURIComponent(value);

export const resellerRoutes = {
  dashboard: "/reseller" as Href,
  campaigns: "/reseller/campaigns" as Href,
  orders: "/reseller/orders" as Href,
  production: (id: string) => `/reseller/productions/${seg(id)}` as Href,
  company: (id: string) => `/reseller/companies/${seg(id)}` as Href,
  campaign: (id: string) => `/reseller/campaigns/${seg(id)}` as Href,
  orderForm: (campaignId: string) => `/reseller/orders/new/${seg(campaignId)}` as Href,
  /** `justCreated` : arrivée depuis le formulaire (« Commande enregistrée », comme `?commande=enregistree` du Web). */
  order: (id: string, justCreated = false) =>
    `/reseller/orders/${seg(id)}${justCreated ? "?commande=enregistree" : ""}` as Href,
  pickup: (id: string) => `/reseller/orders/pickup/${seg(id)}` as Href,
  // Lot M3.1
  demands: "/reseller/demands" as Href,
  notifications: "/reseller/notifications" as Href,
  profile: "/reseller/profile" as Href,
  profileEdit: "/reseller/profile/edit" as Href,
  profileTerritory: "/reseller/profile/territory" as Href,
  // Lot M5 : demandes, propositions et commande depuis une proposition.
  demandNew: "/reseller/demands/new" as Href,
  /** `notice` : message du serveur après un enregistrement, affiché en tête de la fiche. */
  demand: (id: string, notice?: string) =>
    `/reseller/demands/${seg(id)}${notice ? `?avis=${encodeURIComponent(notice)}` : ""}` as Href,
  demandEdit: (id: string) => `/reseller/demands/edit/${seg(id)}` as Href,
  demandProposals: (id: string) => `/reseller/demands/proposals/${seg(id)}` as Href,
  /** Les propositions de la demande à laquelle répond cette proposition (notification reçue, ADR-110). */
  proposalReceived: (proposalId: string) => `/reseller/demands/proposals/${seg(proposalId)}?par=proposition` as Href,
  proposalOrder: (demandId: string, proposalId: string) =>
    `/reseller/demands/accept/${seg(demandId)}/${seg(proposalId)}` as Href,
  productionDemand: (productionId: string) => `/reseller/demands/production/${seg(productionId)}` as Href,
};

/** Écran ouvert par un lien de bannière (lot M3.1, voir domain/dashboard.ts). */
export function resellerTargetHref(target: ResellerTarget): Href {
  switch (target.screen) {
    case "dashboard":
      return resellerRoutes.dashboard;
    case "campaigns":
      return resellerRoutes.campaigns;
    case "demands":
      return resellerRoutes.demands;
    case "orders":
      return resellerRoutes.orders;
    case "notifications":
      return resellerRoutes.notifications;
    case "profile":
      return resellerRoutes.profile;
    case "campaign":
      return resellerRoutes.campaign(target.id);
    case "production":
      return resellerRoutes.production(target.id);
    case "company":
      return resellerRoutes.company(target.id);
    case "order":
      return resellerRoutes.order(target.id);
  }
}

/**
 * Écran ouvert par une notification (lot M5) : la page de l'élément concerné quand la notification le
 * désigne (ADR-110 : le Web n'ouvre que la liste des demandes ou des campagnes) ; sinon l'adresse
 * choisie comme sur le Web (domain/notifications.ts), convertie en écran mobile ; sans écran
 * équivalent, page de repli du type, puis tableau de bord.
 */
export function notificationHref(n: NotificationTarget): Href {
  if (n.relatedEntityId && n.type === "DEMANDE_REPONSE" && n.relatedEntityType === "demand_response") {
    return resellerRoutes.proposalReceived(n.relatedEntityId);
  }
  if (n.relatedEntityId && n.type === "CAMPAGNE_OUVERTE" && n.relatedEntityType === "campaign") {
    return resellerRoutes.campaign(n.relatedEntityId);
  }
  const target = webPathToTarget(notificationWebPath(n)) ?? webPathToTarget(notificationDefaultPath(n));
  return target ? resellerTargetHref(target) : resellerRoutes.dashboard;
}
