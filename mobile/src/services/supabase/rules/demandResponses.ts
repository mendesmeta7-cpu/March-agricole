/**
 * Réponses d'une société à une demande : une ligne de demand_responses par proposition (054, ADR-112).
 *
 * Une proposition terminée n'est jamais réécrite : refusée par le revendeur ou annulée (« cancelled »), ou
 * retirée par la société (« refused » avec ses conditions). La suivante est une nouvelle ligne. La base
 * l'impose (index uq_demand_responses_current, guard_demand_response_write) ; ce module choisit seulement
 * la ligne à montrer, celle à mettre à jour, ou l'ajout d'une nouvelle.
 *
 * Base sans la 054 (la ligne lue n'a pas de colonne reseller_refused_at) : une seule ligne par société et
 * par demande, toujours réutilisée, comme avant. Le même code sert donc avant et après la migration.
 *
 * Module pur, sans import, IDENTIQUE dans src/lib/utils (Web) et mobile/src/services/supabase/rules (test
 * de parité : mobile/tests/propositions-successives.test.mjs).
 */

/** Champs de demand_responses lus ici ; les dates sont celles du serveur (ISO). */
export interface DemandResponseRow {
  id?: unknown;
  company_id?: unknown;
  status?: unknown;
  unit_price?: unknown;
  created_at?: unknown;
}

/** Vraie proposition, chiffrée ; une demande déclinée sans offre n'a pas de prix. */
const hasOffer = (row: DemandResponseRow) => Number(row.unit_price ?? 0) > 0;

/** Proposition terminée, gardée telle quelle dans l'historique. */
export function isClosedProposal(row: DemandResponseRow): boolean {
  if (row.status === "cancelled") return true;
  return row.status === "refused" && hasOffer(row) && "reseller_refused_at" in row;
}

/** De la plus récente à la plus ancienne, sans modifier la liste reçue. */
export function newestFirst<T extends DemandResponseRow>(rows: readonly T[]): T[] {
  const sentAt = (row: T) => String(row.created_at ?? "");
  return [...rows].sort((a, b) => (sentAt(a) < sentAt(b) ? 1 : sentAt(a) > sentAt(b) ? -1 : 0));
}

/** Vues par le revendeur : celles qui attendent sa décision d'abord, puis de la plus récente à la plus ancienne. */
export function pendingFirst<T extends DemandResponseRow>(rows: readonly T[]): T[] {
  const sorted = newestFirst(rows);
  return [...sorted.filter((row) => row.status === "proposed"), ...sorted.filter((row) => row.status !== "proposed")];
}

/** Réponse en cours, au plus une : proposition en attente ou commandée, ou demande déclinée. */
export function currentResponse<T extends DemandResponseRow>(rows: readonly T[]): T | null {
  return rows.find((row) => !isClosedProposal(row)) ?? null;
}

/** Réponse à montrer : celle en cours, sinon la dernière proposition terminée. */
export function shownResponse<T extends DemandResponseRow>(rows: readonly T[]): T | null {
  return currentResponse(rows) ?? newestFirst(rows)[0] ?? null;
}

/** Les autres réponses, de la plus récente à la plus ancienne : l'historique. */
export function earlierResponses<T extends DemandResponseRow>(rows: readonly T[]): T[] {
  const shown = shownResponse(rows);
  return newestFirst(rows).filter((row) => row !== shown);
}

/**
 * Numéro de chaque proposition (1 = la première) quand une société en a envoyé plusieurs pour la même
 * demande. Une demande déclinée sans proposition n'en est pas une : elle n'a pas de numéro.
 */
export function proposalNumbers(rows: readonly DemandResponseRow[]): Map<string, number> {
  const sentBy = new Map<string, DemandResponseRow[]>();
  for (const row of newestFirst(rows).reverse()) {
    if (!hasOffer(row)) continue;
    const company = String(row.company_id ?? "");
    sentBy.set(company, [...(sentBy.get(company) ?? []), row]);
  }
  const numbers = new Map<string, number>();
  for (const sent of sentBy.values()) {
    if (sent.length > 1) sent.forEach((row, index) => numbers.set(String(row.id), index + 1));
  }
  return numbers;
}

/** Réponse en cours à mettre à jour, ou nouvelle ligne (première réponse, ou suite d'une proposition terminée). */
export type ResponseWrite = { kind: "update"; id: string } | { kind: "insert" };
/** L'écran ouvert ne correspond plus à la réponse enregistrée : rien n'est écrit. */
export type StaleScreen = { kind: "stale"; message: string };
/** Demande déjà déclinée : rien à écrire. */
export type AlreadyDeclined = { kind: "none" };

/** Montrés avec la saisie gardée ; l'écran relit alors la demande, et l'envoi suivant fait ce qu'ils annoncent. */
export const PROPOSAL_NOT_PENDING_MESSAGE =
  "Rien n'a été envoyé : votre proposition précédente n'est plus en attente, le revendeur l'a refusée ou votre société l'a retirée. Vérifiez vos conditions, puis envoyez-les comme une nouvelle proposition.";
export const RESPONSE_ALREADY_SAVED_MESSAGE =
  "Rien n'a été envoyé : votre société a déjà une proposition en attente pour cette demande. Vérifiez-la avant de la remplacer.";

/**
 * Enregistrement d'une proposition. `editedId` : proposition en attente que le formulaire modifie ; null :
 * nouvelle proposition. Une proposition refusée pendant la saisie n'est donc jamais remplacée sans que la
 * société ait vu le refus, et celle d'un collègue n'est jamais écrasée.
 */
export function planProposal(rows: readonly DemandResponseRow[], editedId: string | null): ResponseWrite | StaleScreen {
  const current = currentResponse(rows);
  if (editedId !== null && (!current || String(current.id) !== editedId)) {
    return { kind: "stale", message: PROPOSAL_NOT_PENDING_MESSAGE };
  }
  if (editedId === null && current?.status === "proposed") return { kind: "stale", message: RESPONSE_ALREADY_SAVED_MESSAGE };
  return current ? { kind: "update", id: String(current.id) } : { kind: "insert" };
}

/** La société décline la demande : une proposition en attente est retirée, un refus passé ne change pas. */
export function planDecline(rows: readonly DemandResponseRow[]): ResponseWrite | AlreadyDeclined {
  const current = currentResponse(rows);
  if (current) return current.status === "refused" ? { kind: "none" } : { kind: "update", id: String(current.id) };
  return newestFirst(rows)[0]?.status === "refused" ? { kind: "none" } : { kind: "insert" };
}

/** Deux envois simultanés : la base n'a gardé que le premier (violation d'unicité, 23505). */
export function isResponseAlreadySaved(error: { code?: string | null } | null | undefined): boolean {
  return error?.code === "23505";
}
