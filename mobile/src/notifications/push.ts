import { useSyncExternalStore } from "react";

import { services } from "@/services";
import { createPushController, type PushState } from "./pushController";
import { pushDevice } from "./pushDevice";

/**
 * Notifications sur ce téléphone : un seul suivi pour toute l'application (ADR-110). Toujours les services
 * réels, jamais ceux de l'aperçu de démonstration : sans session, rien n'est demandé ni enregistré.
 */
export const push = createPushController(pushDevice, () => services.pushDevices);

export function usePushState(): PushState {
  return useSyncExternalStore(push.subscribe, push.getState);
}
