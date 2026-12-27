/**
 * Nombre de résultats d'une liste filtrée (ADR-110) : « 12 commandes », « 3 commandes sur 12 »,
 * « Aucune commande sur 12 ». Module pur : testé par tests/result-count.test.mjs.
 */
export interface CountedNoun {
  /** « commande » */
  one: string;
  /** « commandes » */
  many: string;
  /** « Aucune » ou « Aucun » selon le genre du nom. */
  none: "Aucune" | "Aucun";
}

/** Accord français : pluriel à partir de 2. */
export function resultCount(shown: number, total: number, noun: CountedNoun): string {
  const label = shown === 0 ? `${noun.none} ${noun.one}` : `${shown} ${shown > 1 ? noun.many : noun.one}`;
  return shown === total ? label : `${label} sur ${total}`;
}
