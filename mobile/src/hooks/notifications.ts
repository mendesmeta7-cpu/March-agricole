import { useEffect } from "react";
import { AppState } from "react-native";

import { subscribeUnreadChanged } from "@/notifications/unreadSignal";
import { useServices } from "@/services/useServices";
import { useReloadOnFocus } from "./useReloadOnFocus";
import { useResource } from "./useResource";

/**
 * Nombre de notifications non lues, pour la cloche (ADR-110). `undefined` : lecture en cours ;
 * `null` : illisible (« Indisponible », jamais 0). Relu quand l'écran ou l'application redevient
 * visible, au retour du réseau (useResource) et quand une notification est lue ou reçue.
 */
export function useUnreadNotifications(): { count: number | null | undefined; reload: () => void } {
  const services = useServices();
  const { state, reload } = useResource(() => services.notifications.countUnread(), [services]);
  useReloadOnFocus(reload);
  useEffect(() => subscribeUnreadChanged(reload), [reload]);
  useEffect(() => {
    const subscription = AppState.addEventListener("change", (next) => {
      if (next === "active") reload();
    });
    return () => subscription.remove();
  }, [reload]);
  return { count: state.status === "success" ? state.data : state.status === "error" ? null : undefined, reload };
}
