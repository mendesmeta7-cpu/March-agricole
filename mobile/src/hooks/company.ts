import { useServices } from "@/services/useServices";
import { useResource } from "./useResource";

/**
 * Lectures de l'espace Société (lots M4, M6.1, M6.2 et M6.3). Chaque hook passe par `useServices()` ; les
 * écrans n'appellent jamais une implémentation directement. En développement, l'aperçu de
 * démonstration de l'espace Société fournit ces lectures (ADR-077, étendu par l'ADR-081).
 */

export function useCompanyDashboard() {
  const services = useServices();
  return useResource(() => services.companyDashboard.getDashboard(), [services]);
}

/** Tendance, régions et dernières commandes : lues à part, après l'essentiel (ADR-110). */
export function useCompanyInsights() {
  const services = useServices();
  return useResource(() => services.companyDashboard.getInsights(), [services]);
}

export function useReceivedOrders() {
  const services = useServices();
  return useResource(() => services.companyOrders.listReceived(), [services]);
}

export function useReceivedOrder(orderId: string) {
  const services = useServices();
  return useResource(() => services.companyOrders.getReceived(orderId), [services, orderId]);
}

// Lot M6.1 : demandes du marché, profil de la Société (les notifications passent par useMyNotifications).

export function useMarketDemands() {
  const services = useServices();
  return useResource(() => services.marketDemands.getOverview(), [services]);
}

export function useMarketDemand(demandId: string) {
  const services = useServices();
  return useResource(() => services.marketDemands.getDemand(demandId), [services, demandId]);
}

/** Profil de la société connectée (différent de useCompanyProfile de hooks/reseller.ts : fiche publique). */
export function useMyCompanyProfile() {
  const services = useServices();
  return useResource(() => services.profile.getCompanyProfile(), [services]);
}

// Lot M6.2 : catalogue produits et productions de la Société.

export function useCompanyProducts() {
  const services = useServices();
  return useResource(() => services.companyProducts.listMine(), [services]);
}

export function useProductCatalog() {
  const services = useServices();
  return useResource(() => services.companyProducts.getCatalog(), [services]);
}

export function useCompanyProductions() {
  const services = useServices();
  return useResource(() => services.companyProductions.listMine(), [services]);
}

export function useCompanyProduction(productionId: string) {
  const services = useServices();
  return useResource(() => services.companyProductions.getMine(productionId), [services, productionId]);
}

export function useProductionProductOptions() {
  const services = useServices();
  return useResource(() => services.companyProductions.listProductOptions(), [services]);
}

// Lot M6.3 : campagnes de la Société.

export function useCompanyCampaigns() {
  const services = useServices();
  return useResource(() => services.companyCampaigns.listMine(), [services]);
}

export function useCompanyCampaign(campaignId: string) {
  const services = useServices();
  return useResource(() => services.companyCampaigns.getMine(campaignId), [services, campaignId]);
}

export function useCampaignFormContext() {
  const services = useServices();
  return useResource(() => services.companyCampaigns.getFormContext(), [services]);
}

export function useCampaignEditContext(campaignId: string) {
  const services = useServices();
  return useResource(() => services.companyCampaigns.getEditContext(campaignId), [services, campaignId]);
}
