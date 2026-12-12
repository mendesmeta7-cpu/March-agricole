import { fail } from "@/services/contracts/result";
import { useServices } from "@/services/useServices";
import { useResource } from "./useResource";

/**
 * Lectures du profil Revendeur (lot M3.1), par `useServices()` comme les autres lectures de l'espace
 * Revendeur : services de l'application, ou aperçu de démonstration en développement (ADR-077).
 */
export function useResellerProfile() {
  const services = useServices();
  return useResource(() => services.profile.getResellerProfile(), [services]);
}

const COUNTRY_MISSING =
  "Le pays de rattachement n'est pas renseigné : la liste des provinces ne peut pas être chargée.";

/**
 * Provinces du pays du revendeur (référentiel en base), pour le formulaire de territoire. Sans pays
 * connu, la liste n'est pas présentée comme vide : la lecture est signalée impossible.
 */
export function useProvinces(countryId: string | null) {
  const services = useServices();
  return useResource(
    () => (countryId ? services.geography.listProvinces(countryId) : Promise.resolve(fail("VALIDATION", COUNTRY_MISSING))),
    [services, countryId]
  );
}
