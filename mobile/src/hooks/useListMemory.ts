import { useCallback, useState, type SetStateAction } from "react";

/**
 * Filtres et recherche d'une liste, gardés pendant la session (ADR-110) : on retrouve la liste comme
 * on l'a laissée, même si l'écran a été fermé entre-temps (« Catalogue produits », « Demandes du
 * marché »). En mémoire seulement : rien n'est écrit sur le téléphone, et la déconnexion vide tout.
 */
const memory = new Map<string, unknown>();

export function clearListMemory() {
  memory.clear();
}

/** Comme useState, avec une valeur retrouvée d'une visite à l'autre sous la clé `key`. */
export function useListMemory<T>(key: string, initial: T): [T, (value: SetStateAction<T>) => void] {
  const [value, setValue] = useState<T>(() => (memory.has(key) ? (memory.get(key) as T) : initial));
  const set = useCallback(
    (next: SetStateAction<T>) =>
      setValue((current) => {
        const resolved = typeof next === "function" ? (next as (previous: T) => T)(current) : next;
        memory.set(key, resolved);
        return resolved;
      }),
    [key]
  );
  return [value, set];
}
