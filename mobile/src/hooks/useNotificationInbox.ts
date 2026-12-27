import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import { showToast } from "@/components/ui/Toast";
import { isUnread, type ResellerNotification } from "@/domain/notifications";
import { haptics } from "@/haptics";
import type { ResourceState } from "@/lib/resource";
import { clearFromTray } from "@/notifications/pushDevice";
import { subscribeNotificationReceived, unreadMayHaveChanged } from "@/notifications/unreadSignal";
import type { ServiceError } from "@/services";
import { useServices } from "@/services/useServices";
import { useMyNotifications } from "./demands";
import { useReloadOnFocus } from "./useReloadOnFocus";

const NETWORK_ERROR: ServiceError = {
  code: "UNKNOWN",
  message: "La requête n'a pas pu aboutir. Vérifiez votre connexion puis réessayez.",
};

export interface NotificationInbox {
  state: ResourceState<ResellerNotification[]>;
  reload: () => void;
  /** Notifications lues, avec les lectures confirmées depuis ; `null` tant que rien n'est lu. */
  items: readonly ResellerNotification[] | null;
  markRead: (notification: ResellerNotification) => void;
  markAllRead: () => void;
  /** Notification suivie : marquée lue sans attendre, la page demandée s'ouvre tout de suite. */
  markFollowed: (notification: ResellerNotification) => void;
  markingId: string | null;
  markingAll: boolean;
}

function announceFailure(error: ServiceError) {
  haptics.error();
  showToast({
    title: error.code === "NOT_CONNECTED" ? "Action non envoyée" : "Impossible de marquer comme lue",
    description: error.message,
    tone: "error",
  });
}

/**
 * Liste des notifications, commune aux deux espaces (ADR-110) : elle reste la source de vérité, relue
 * au retour sur l'écran, au retour du réseau (useResource) et quand une notification arrive pendant que
 * l'application est ouverte. Une notification n'est marquée lue qu'après la réponse favorable du
 * serveur ; la cloche des tableaux de bord et la barre d'Android suivent alors.
 *
 * @param allDone message affiché quand tout a été marqué comme lu.
 */
export function useNotificationInbox(allDone: { title: string; description: string }): NotificationInbox {
  const services = useServices();
  const { state, reload } = useMyNotifications();
  /** Lectures confirmées par le serveur depuis le dernier chargement de la liste (id → date). */
  const [readNow, setReadNow] = useState<Record<string, string>>({});
  const [markingId, setMarkingId] = useState<string | null>(null);
  const [markingAll, setMarkingAll] = useState(false);
  const busyAll = useRef(false);

  useReloadOnFocus(reload);
  useEffect(() => subscribeNotificationReceived(reload), [reload]);

  const read = state.status === "success" ? state.data : null;
  const items = useMemo(
    () => read && read.map((n) => (n.readAt || !readNow[n.id] ? n : { ...n, readAt: readNow[n.id] ?? null })),
    [read, readNow]
  );

  const send = useCallback(
    async (id: string): Promise<ServiceError | null> => {
      try {
        const result = await services.notifications.markRead(id);
        if (!result.ok) return result.error;
      } catch {
        return NETWORK_ERROR;
      }
      // Aucun retour haptique : la carte change d'aspect ; le retour léger reste réservé aux sélections (ADR-075).
      setReadNow((r) => ({ ...r, [id]: new Date().toISOString() }));
      unreadMayHaveChanged();
      void clearFromTray(id);
      return null;
    },
    [services]
  );

  const markRead = useCallback(
    (notification: ResellerNotification) => {
      setMarkingId(notification.id);
      void send(notification.id).then((error) => {
        setMarkingId((current) => (current === notification.id ? null : current));
        if (error) announceFailure(error);
      });
    },
    [send]
  );

  const markFollowed = useCallback(
    (notification: ResellerNotification) => {
      // Un échec laisse simplement la notification non lue : la page suivie s'est ouverte.
      if (isUnread(notification)) void send(notification.id);
    },
    [send]
  );

  const markAllRead = async () => {
    if (busyAll.current) return;
    busyAll.current = true;
    setMarkingAll(true);
    let error: ServiceError | null = null;
    try {
      const result = await services.notifications.markAllRead();
      if (!result.ok) error = result.error;
    } catch {
      error = NETWORK_ERROR;
    }
    busyAll.current = false;
    setMarkingAll(false);
    if (error) {
      announceFailure(error);
      return;
    }
    const now = new Date().toISOString();
    setReadNow((r) => {
      const next = { ...r };
      for (const n of items ?? []) if (isUnread(n)) next[n.id] = now;
      return next;
    });
    haptics.success();
    showToast(allDone);
    unreadMayHaveChanged();
    void clearFromTray(null);
  };

  return {
    state,
    reload,
    items,
    markRead,
    markAllRead: () => void markAllRead(),
    markFollowed,
    markingId,
    markingAll,
  };
}
