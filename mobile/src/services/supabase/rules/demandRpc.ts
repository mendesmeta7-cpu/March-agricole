/**
 * COPIE de src/lib/utils/demandRpc.ts du Web (isMissingRpcFunction ; test de parité :
 * tests/supabase-regles-parite.test.mjs). Les messages des fonctions de MP-3a (P0001) sont déjà montrés
 * tels quels par ../errors.ts : demandRpcMessage du Web n'est pas copiée.
 */

/** Erreur renvoyée par supabase-js (PostgREST), réduite aux champs lus ici. */
export interface RpcErrorLike {
  code?: string | null;
  message?: string | null;
}

/**
 * Vrai quand la fonction appelée n'existe pas en base : PGRST202 (PostgREST ne la trouve pas dans son
 * cache de schéma) ou 42883 (fonction inconnue de PostgreSQL), c'est-à-dire une base où la migration
 * n'est pas appliquée. Ce n'est plus le cas de la production depuis le 2026-12-14 (MP-3a, MP-4) ; un
 * refus de droit (42501) ou une règle métier (P0001) n'en est pas un.
 */
export function isMissingRpcFunction(error: RpcErrorLike | null | undefined): boolean {
  if (!error) return false;
  return error.code === "PGRST202" || error.code === "42883";
}
