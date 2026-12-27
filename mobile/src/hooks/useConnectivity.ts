import { useEffect, useRef } from "react";
import * as Network from "expo-network";

/**
 * État du réseau du téléphone (ADR-110), suivi une seule fois pour toute l'application. Il sert à
 * dire « hors connexion » et à relire les données au retour du réseau ; il ne bloque jamais une
 * action : seul l'échec réel d'une requête compte. Tant que le système n'a rien dit, le téléphone est
 * considéré connecté.
 */
type Listener = (online: boolean) => void;

let online = true;
const listeners = new Set<Listener>();

function publish(state: { isConnected?: boolean }) {
  const next = state.isConnected !== false;
  if (next === online) return;
  online = next;
  listeners.forEach((listener) => listener(next));
}

Network.getNetworkStateAsync()
  .then(publish)
  .catch(() => {
    // État illisible : on reste « connecté », comme sans information.
  });
Network.addNetworkStateListener(publish);

export function subscribeConnectivity(listener: Listener): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/** Appelle `onReconnect` quand le réseau revient. */
export function useOnReconnect(onReconnect: () => void) {
  const latest = useRef(onReconnect);
  latest.current = onReconnect;
  useEffect(
    () =>
      subscribeConnectivity((isOnline) => {
        if (isOnline) latest.current();
      }),
    []
  );
}
