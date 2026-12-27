import { useMemo } from "react";

import type { MobileSpace } from "@/domain/auth";
import type { SeenOrdersMemory } from "@/orders/orderChangesStore";
import { seenOrdersMemory } from "@/orders/seenOrdersMemory";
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

/**
 * Commandes déjà vues par ce compte sur ce téléphone (ADR-111), ou celles de l'aperçu de démonstration, qui
 * ne garde rien.
 */
export function useSeenOrdersMemory(account: string | null): SeenOrdersMemory {
  const preview = usePreviewSpace();
  return useMemo(() => {
    if (__DEV__ && preview) {
      // eslint-disable-next-line @typescript-eslint/no-require-imports
      const demo = require("../preview/demoServices") as typeof import("../preview/demoServices");
      return demo.createPreviewSeenOrders();
    }
    return seenOrdersMemory(account);
  }, [preview, account]);
}
