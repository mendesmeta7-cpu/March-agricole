import { useServices } from "@/services/useServices";
import { useResource } from "./useResource";

/**
 * Lectures des demandes et des notifications du revendeur (lot M5), par `useServices()` comme les
 * autres lectures de l'espace Revendeur : services de l'application, ou aperçu de démonstration en
 * développement (ADR-077). Les écrans n'appellent jamais une implémentation directement.
 */

export function useMyDemands() {
  const services = useServices();
  return useResource(() => services.demands.listMine(), [services]);
}

export function useMyDemand(demandId: string) {
  const services = useServices();
  return useResource(() => services.demands.getMine(demandId), [services, demandId]);
}

/** Catalogue, pays, provinces, sociétés et territoire du revendeur pour les formulaires. */
export function useDemandFormOptions() {
  const services = useServices();
  return useResource(() => services.demands.getFormOptions(), [services]);
}

export function useMyNotifications() {
  const services = useServices();
  return useResource(() => services.notifications.listMine(), [services]);
}
