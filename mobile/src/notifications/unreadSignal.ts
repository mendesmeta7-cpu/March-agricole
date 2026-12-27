/**
 * Signaux entre les notifications et l'écran (ADR-110). Aucun compteur n'est tenu sur le téléphone : la
 * cloche des tableaux de bord et la page des notifications relisent le serveur, seule source de vérité.
 * - `unreadMayHaveChanged` : une notification vient d'être lue ;
 * - `notificationReceived` : une notification est arrivée pendant que l'application est ouverte.
 */
type Listener = () => void;

function createSignal() {
  const listeners = new Set<Listener>();
  return {
    subscribe: (listener: Listener): (() => void) => {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    emit: () => {
      for (const listener of [...listeners]) listener();
    },
  };
}

const unread = createSignal();
const received = createSignal();

/** Le nombre de notifications non lues a peut-être changé : lecture, ou nouvelle notification. */
export const subscribeUnreadChanged = unread.subscribe;
export const unreadMayHaveChanged = unread.emit;

/** Une notification est arrivée : la page des notifications relit sa liste. */
export const subscribeNotificationReceived = received.subscribe;

export function notificationReceived() {
  received.emit();
  unread.emit();
}
