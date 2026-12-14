/**
 * Correspondance des erreurs Supabase vers le contrat `Result` du mobile (feuille de route § 3.4).
 * Aucun code nouveau : seulement ceux de `contracts/result.ts`. Les messages français des fonctions
 * SQL (`RAISE EXCEPTION`, SQLSTATE P0001) sont affichés tels quels, comme sur le Web ; les messages
 * techniques (contraintes, PostgREST, réseau) ne le sont jamais : le message de repli de l'appelant
 * les remplace.
 */
import { fail, type Result, type ServiceError, type ServiceErrorCode } from "../contracts";
import type { DbError } from "./client";

export const NETWORK_MESSAGE =
  "Connexion au serveur impossible. Vérifiez votre connexion Internet, puis réessayez.";
export const UNAUTHENTICATED_MESSAGE = "Votre session a expiré ou est invalide. Veuillez vous reconnecter.";
export const FORBIDDEN_MESSAGE = "Vous n'avez pas accès à cette information.";
export const NOT_FOUND_MESSAGE = "Élément introuvable.";

/**
 * Écriture refusée sur le téléphone par le verrou de la porte en cours (writeGate.ts) : aucune requête
 * n'est partie. Code propre au mobile, jamais renvoyé par Supabase ; il devient `NOT_CONNECTED`.
 */
export const READ_ONLY_CODE = "RADIZA_READ_ONLY";
export const READ_ONLY_MESSAGE =
  "Action pas encore disponible dans l'application : la première connexion est ouverte en consultation seulement. Utilisez le site Web Radiza.";

/**
 * Codes qu'un traducteur d'écriture rend tels quels, sans les remplacer par son message de refus
 * métier : panne réseau, session perdue, écriture refusée sur le téléphone par le verrou.
 */
export const UNMASKED_CODES: ReadonlySet<ServiceErrorCode> = new Set<ServiceErrorCode>([
  "NETWORK",
  "UNAUTHENTICATED",
  "NOT_CONNECTED",
]);

/** Codes PostgREST et SQLSTATE reconnus (documentation PostgREST ; à confirmer par essai au lot 4.2). */
const UNAUTHENTICATED_CODES = new Set([
  "PGRST301", // jeton expiré ou invalide
  "PGRST302", // authentification exigée
  "session_not_found",
  "session_expired",
  "refresh_token_not_found",
  "refresh_token_already_used",
  "bad_jwt",
  "no_authorization",
]);
const NETWORK_NAMES = new Set(["AuthRetryableFetchError", "FetchError", "AbortError"]);
const NETWORK_MESSAGES = ["network request failed", "failed to fetch", "network error", "load failed", "timeout"];

function classify(error: DbError): ServiceErrorCode {
  const code = error.code ?? "";
  const name = error.name ?? "";
  const message = (error.message ?? "").toLowerCase();

  if (code === READ_ONLY_CODE) return "NOT_CONNECTED";
  if (NETWORK_NAMES.has(name) || error.status === 0) return "NETWORK";
  if (name === "TypeError" && NETWORK_MESSAGES.some((m) => message.includes(m))) return "NETWORK";
  if (!code && NETWORK_MESSAGES.some((m) => message.includes(m))) return "NETWORK";

  if (name === "AuthSessionMissingError" || UNAUTHENTICATED_CODES.has(code) || error.status === 401) {
    return "UNAUTHENTICATED";
  }
  if (code === "42501" || error.status === 403) return "FORBIDDEN";
  if (code === "PGRST116") return "NOT_FOUND";
  if (code === "23505") return "CONFLICT";
  if (code === "P0001") return "VALIDATION";
  // Contraintes et données refusées par la base (classes 22 et 23) : refus de saisie.
  if (/^2[23]/.test(code)) return "VALIDATION";
  return "UNKNOWN";
}

/**
 * Erreur du contrat pour une erreur Supabase. `fallback` est le message français de l'opération,
 * employé chaque fois que le message du serveur n'est pas destiné à l'utilisateur.
 */
export function toServiceError(error: DbError | null | undefined, fallback: string): ServiceError {
  if (!error) return { code: "UNKNOWN", message: fallback };
  const code = classify(error);
  switch (code) {
    case "NOT_CONNECTED":
      return { code, message: READ_ONLY_MESSAGE };
    case "NETWORK":
      return { code, message: NETWORK_MESSAGE };
    case "UNAUTHENTICATED":
      return { code, message: UNAUTHENTICATED_MESSAGE };
    case "FORBIDDEN":
      return { code, message: FORBIDDEN_MESSAGE };
    case "NOT_FOUND":
      return { code, message: NOT_FOUND_MESSAGE };
    case "VALIDATION":
    case "CONFLICT":
      // Seul un refus métier rédigé par une fonction SQL (P0001) est montré tel quel.
      return { code, message: error.code === "P0001" && error.message ? error.message : fallback };
    default:
      return { code: "UNKNOWN", message: fallback };
  }
}

export function failFrom<T = never>(error: DbError | null | undefined, fallback: string): Result<T> {
  const e = toServiceError(error, fallback);
  return fail<T>(e.code, e.message);
}

/** Exception levée par le client (réseau coupé, réponse illisible) → erreur du contrat. */
export function fromThrown(thrown: unknown): DbError {
  if (thrown && typeof thrown === "object") {
    const t = thrown as { message?: unknown; name?: unknown; code?: unknown; status?: unknown };
    return {
      message: typeof t.message === "string" ? t.message : "",
      name: typeof t.name === "string" ? t.name : null,
      code: typeof t.code === "string" ? t.code : null,
      status: typeof t.status === "number" ? t.status : null,
    };
  }
  return { message: String(thrown ?? "") };
}
