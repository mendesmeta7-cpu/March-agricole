import { useEffect } from "react";

import { showToast } from "@/components/ui";
import { subscribeConnectivity } from "@/hooks/useConnectivity";

/**
 * Perte et retour du réseau (ADR-110) : un message bref, une seule fois à chaque changement. Les données
 * déjà lues restent affichées ; les lectures en échec repartent seules au retour (useResource).
 */
export function ConnectivityToasts() {
  useEffect(
    () =>
      subscribeConnectivity((online) =>
        showToast(
          online
            ? { tone: "success", title: "Connexion rétablie" }
            : {
                tone: "info",
                title: "Vous êtes hors connexion",
                description: "Les informations affichées peuvent dater. Rien ne sera envoyé avant le retour du réseau.",
              }
        )
      ),
    []
  );
  return null;
}
