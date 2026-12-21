/**
 * `AccountDeletionService` sur Supabase (D-23 ; phase Mobile, 2026-12-19). Modèle : les actions du Web
 * (src/lib/actions/accountDeletion.ts), mêmes appels et mêmes messages.
 * - Écritures : uniquement les fonctions de la migration 051 (`request_account_deletion`,
 *   `cancel_account_deletion_request`) ; la table n'accepte aucune écriture directe.
 * - Base sans la 051 (production à ce jour) : réponse NOT_CONNECTED avec le message du Web.
 * - Verrou des écritures (writeGate.ts) : les deux fonctions sont des écritures ; tant qu'aucune
 *   politique ne les ouvre, le téléphone répond par le message du verrou, sans rien envoyer.
 */
import { fail, ok, type Result } from "../contracts";
import type { AccountDeletionService, AccountDeletionStatus } from "../contracts/account";
import type { DbClient, DbError } from "./client";
import { currentUserId } from "./companyShared";
import { failFrom, fromThrown } from "./errors";
import { text, type Row } from "./resellerShared";

export const DELETION_NOT_AVAILABLE_MESSAGE =
  "La suppression de compte n'est pas encore disponible sur ce serveur. Contactez l'administration.";
export const DELETION_REQUESTED_MESSAGE =
  "Votre demande de suppression a été transmise à l'administration. Vous pouvez l'annuler tant qu'elle n'est pas traitée.";
export const DELETION_CANCELLED_MESSAGE = "Votre demande de suppression a été annulée.";
export const NO_PENDING_DELETION_MESSAGE = "Aucune demande de suppression en cours.";
export const REASON_TOO_LONG_MESSAGE = "Le motif ne peut pas dépasser 1 000 caractères.";
const STATUS_FALLBACK = "L'état de votre demande n'a pas pu être vérifié. Réessayez plus tard ou contactez l'administration.";
const REQUEST_FALLBACK = "La demande de suppression n'a pas pu être enregistrée. Veuillez réessayer.";
const CANCEL_FALLBACK = "L'annulation n'a pas pu être enregistrée. Veuillez réessayer.";

/** Fonction ou table de la 051 absente du serveur. */
function isMissingDeletionObject(error: DbError): boolean {
  return ["PGRST202", "42883", "PGRST205", "42P01"].includes(error.code ?? "");
}

function deletionFailure<T>(error: DbError, fallback: string): Result<T> {
  if (isMissingDeletionObject(error)) return fail("NOT_CONNECTED", DELETION_NOT_AVAILABLE_MESSAGE);
  // Refus rédigés par les fonctions 051 (P0001 : déjà en cours, compte administrateur, motif trop
  // long) : montrés tels quels ; verrou, réseau, session : messages communs du mobile.
  return failFrom(error, fallback);
}

export function createSupabaseAccountDeletionService(db: DbClient): AccountDeletionService {
  return {
    async getStatus(): Promise<Result<AccountDeletionStatus>> {
      const user = await currentUserId(db, STATUS_FALLBACK);
      if (!user.ok) return user;
      try {
        const { data, error } = await db
          .from("account_deletion_requests")
          .select("requested_at")
          .eq("user_id", user.data)
          .eq("status", "pending")
          .maybeSingle();
        if (error) return deletionFailure(error, STATUS_FALLBACK);
        const requestedAt = text((data as Row | null)?.requested_at);
        return ok(requestedAt ? { state: "pending", requestedAt } : { state: "none" });
      } catch (thrown) {
        return failFrom(fromThrown(thrown), STATUS_FALLBACK);
      }
    },

    async request(reason: string): Promise<Result<string>> {
      const trimmed = (reason ?? "").trim();
      if (trimmed.length > 1000) return fail("VALIDATION", REASON_TOO_LONG_MESSAGE);
      try {
        const { error } = await db.rpc("request_account_deletion", { p_reason: trimmed || null });
        if (error) return deletionFailure(error, REQUEST_FALLBACK);
        return ok(DELETION_REQUESTED_MESSAGE);
      } catch (thrown) {
        return failFrom(fromThrown(thrown), REQUEST_FALLBACK);
      }
    },

    async cancel(): Promise<Result<string>> {
      try {
        const { data, error } = await db.rpc("cancel_account_deletion_request");
        if (error) return deletionFailure(error, CANCEL_FALLBACK);
        if (data !== true) return fail("VALIDATION", NO_PENDING_DELETION_MESSAGE);
        return ok(DELETION_CANCELLED_MESSAGE);
      } catch (thrown) {
        return failFrom(fromThrown(thrown), CANCEL_FALLBACK);
      }
    },
  };
}
