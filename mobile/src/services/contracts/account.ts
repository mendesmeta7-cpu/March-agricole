import type { Result } from "./result";

/**
 * Demande de suppression de compte (D-23, BR-ACC-01 ; Web : AccountDeletionCard et
 * src/lib/actions/accountDeletion.ts). La demande est traitée par l'administration, sur le Web :
 * le téléphone ne fait que la déposer, la suivre et l'annuler tant qu'elle est en attente.
 */
export type AccountDeletionStatus = { state: "none" } | { state: "pending"; requestedAt: string };

export interface AccountDeletionService {
  /** Demande en attente du compte connecté (lecture soumise à la RLS : sa propre demande). */
  getStatus(): Promise<Result<AccountDeletionStatus>>;
  /** Dépose la demande ; motif facultatif (1 000 caractères au plus). Renvoie le message de réussite du Web. */
  request(reason: string): Promise<Result<string>>;
  /** Annule la demande en attente. Renvoie le message de réussite du Web. */
  cancel(): Promise<Result<string>>;
}
