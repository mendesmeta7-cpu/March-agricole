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

/** `byProposal` : la demande est désignée par une de ses propositions (notification suivie, ADR-110). */
export function useMyDemand(id: string, byProposal = false) {
  const services = useServices();
  return useResource(
    () => (byProposal ? services.demands.getMineByProposal(id) : services.demands.getMine(id)),
    [services, id, byProposal]
  );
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
