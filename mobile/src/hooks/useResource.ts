import { useCallback, useEffect, useReducer, useRef, type DependencyList } from "react";

import { initialResourceState, resourceReducer, UNEXPECTED_ERROR, type ResourceState } from "@/lib/resource";
import type { Result } from "@/services";
import { useOnReconnect } from "./useConnectivity";

export interface UseResource<T> {
  state: ResourceState<T>;
  /** Relance la lecture (« Réessayer », tirer pour actualiser). La donnée déjà lue reste affichée. */
  reload: () => void;
}

/**
 * Lit une donnée par un service et suit son état (voir `lib/resource.ts`).
 * Seule la réponse de la lecture la plus récente est retenue, et aucune réponse n'est appliquée
 * après la fermeture de l'écran. Une lecture qui a échoué faute de réseau est relancée au retour de
 * la connexion (ADR-110), sans action de l'utilisateur.
 *
 * @param load fonction de lecture (un appel de service qui renvoie un `Result`).
 * @param deps valeurs qui, en changeant, relancent la lecture (ex. filtre côté serveur).
 */
export function useResource<T>(load: () => Promise<Result<T>>, deps: DependencyList): UseResource<T> {
  const [state, dispatch] = useReducer(resourceReducer<T>, undefined, initialResourceState<T>);
  const loadRef = useRef(load);
  loadRef.current = load;
  const latest = useRef(0);
  const mounted = useRef(true);

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  const reload = useCallback(() => {
    const request = ++latest.current;
    dispatch({ type: "start" });
    const settle = (result: Result<T>) => {
      if (mounted.current && request === latest.current) dispatch({ type: "resolved", result });
    };
    loadRef
      .current()
      .then(settle)
      .catch(() => settle({ ok: false, error: UNEXPECTED_ERROR }));
  }, []);

  useEffect(reload, deps); // eslint-disable-line react-hooks/exhaustive-deps

  useOnReconnect(() => {
    const error = state.status === "error" ? state.error : state.status === "success" ? state.refreshError : null;
    if (error?.code === "NETWORK") reload();
  });

  return { state, reload };
}
