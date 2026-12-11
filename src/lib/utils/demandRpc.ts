// Écritures des demandes par les fonctions de MP-3a (feuille de route § 8.3, § 8.8 ; S-04), préparées
// le 2026-12-06 et NON APPLIQUÉES en production : supabase/pending/20261206000042_mp3a_demandes_par_rpc.sql.
// Module pur (aucune dépendance) : employé par src/lib/actions/demands.ts et copié à l'identique dans
// mobile/src/services/supabase/rules/demandRpc.ts (test de parité du mobile).

/** Erreur renvoyée par supabase-js (PostgREST), réduite aux champs lus ici. */
export interface RpcErrorLike {
  code?: string | null;
  message?: string | null;
}

/**
 * Vrai quand la fonction appelée n'existe pas encore en base : PGRST202 (PostgREST ne la trouve pas
 * dans son cache de schéma) ou 42883 (fonction inconnue de PostgreSQL). C'est l'état de la production
 * tant que MP-3a n'est pas appliquée ; un refus de droit (42501) ou une règle métier (P0001) n'en est pas un.
 */
export function isMissingRpcFunction(error: RpcErrorLike | null | undefined): boolean {
  if (!error) return false;
  return error.code === "PGRST202" || error.code === "42883";
}

/**
 * Message affiché pour l'échec d'une fonction de MP-3a : un refus métier rédigé par la fonction SQL
 * (RAISE EXCEPTION, SQLSTATE P0001, mêmes textes que les actions du Web) est montré tel quel ; tout autre
 * message (contrainte, PostgREST, réseau) est remplacé par le message de repli de l'action.
 */
export function demandRpcMessage(error: RpcErrorLike | null | undefined, fallback: string): string {
  if (error?.code === "P0001" && typeof error.message === "string" && error.message.trim()) {
    return error.message;
  }
  return fallback;
}
