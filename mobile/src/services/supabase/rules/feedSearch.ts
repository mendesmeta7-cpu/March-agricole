/**
 * COPIE de sanitizeFeedSearchTerm (src/lib/queries/feed.ts du Web). Ne pas modifier ici : corriger le
 * Web, puis recopier ; tests/supabase-regles-parite.test.mjs compare le code des deux fonctions.
 */

/**
 * Nettoie un terme de recherche avant de l'insérer dans un filtre PostgREST
 * (`or=(...)`) : les caractères de syntaxe (virgule, parenthèses, guillemets,
 * jokers, antislash) sont neutralisés pour éviter toute injection de filtre.
 */
export function sanitizeFeedSearchTerm(raw?: string | null): string {
  if (!raw) return "";
  return raw
    .normalize("NFC")
    .replace(/[^\p{L}\p{N}\s'\-.]/gu, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 80);
}
