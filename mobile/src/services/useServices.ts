import type { MobileSpace } from "@/domain/auth";
import { usePreviewSpace } from "@/preview/store";
import type { Services } from "./contracts";
import { services } from "./index";

const previewServices: Partial<Record<MobileSpace, Services>> = {};

/**
 * Services à employer par les écrans : les services de l'application, ou ceux de l'aperçu de
 * démonstration de l'espace ouvert pendant un aperçu (développement seulement, ADR-077 et ADR-081).
 * Le module de démonstration n'est chargé qu'en développement : la branche `__DEV__` est retirée
 * d'une version publiée.
 */
export function useServices(): Services {
  const preview = usePreviewSpace();
  if (__DEV__ && preview) {
    let cached = previewServices[preview];
    if (!cached) {
      // eslint-disable-next-line @typescript-eslint/no-require-imports
      const demo = require("../preview/demoServices") as typeof import("../preview/demoServices");
      cached = demo.createPreviewServices(preview);
      previewServices[preview] = cached;
    }
    return cached;
  }
  return services;
}
