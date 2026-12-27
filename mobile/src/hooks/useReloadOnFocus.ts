import { useCallback, useRef } from "react";
import { useFocusEffect } from "expo-router";

/**
 * Relit la donnée quand l'écran redevient visible (après une création, une modification, un
 * changement de statut). La première ouverture est déjà lue par useResource : elle n'est pas doublée.
 * La liste garde sa position et ses filtres : seule la donnée est actualisée.
 *
 * @param revision valeur qui, en changeant, relit aussi l'écran déjà ouvert (`useOrderChanges`).
 */
export function useReloadOnFocus(reload: () => void, revision?: number) {
  const opened = useRef(false);
  useFocusEffect(
    useCallback(() => {
      if (!opened.current) {
        opened.current = true;
        return;
      }
      reload();
    }, [reload, revision]) // eslint-disable-line react-hooks/exhaustive-deps
  );
}
