import type { Result, ServiceError } from "@/services/contracts/result";

/**
 * État d'une donnée lue par un service (liste, fiche), commun à tous les écrans.
 *
 * Règle reprise du Web (ADR-049, ADR-054) : une lecture qui échoue n'est jamais présentée comme
 * une liste vide ni comme un zéro.
 * - `loading` : première lecture en cours (squelettes) ;
 * - `error` : la lecture a échoué et aucune donnée n'a encore été lue (avis + « Réessayer ») ;
 *   code `NOT_CONNECTED` tant que le service n'est pas branché ;
 * - `success` : donnée lue, éventuellement vide (état vide). Pendant une nouvelle lecture, la
 *   donnée déjà lue reste affichée (`refreshing`) ; si cette lecture échoue, elle reste affichée et
 *   l'échec est signalé à part (`refreshError`), sans jamais la remplacer par un vide.
 *
 * Module pur (aucune dépendance d'exécution) : testé par tests/resource.test.mjs.
 */
export type ResourceState<T> =
  | { status: "loading" }
  | { status: "error"; error: ServiceError }
  | { status: "success"; data: T; refreshing: boolean; refreshError: ServiceError | null };

export type ResourceAction<T> =
  /** Une lecture commence (première lecture, « Réessayer » ou tirer pour actualiser). */
  | { type: "start" }
  /** La lecture est terminée. */
  | { type: "resolved"; result: Result<T> };

export function initialResourceState<T>(): ResourceState<T> {
  return { status: "loading" };
}

export function resourceReducer<T>(state: ResourceState<T>, action: ResourceAction<T>): ResourceState<T> {
  if (action.type === "start") {
    return state.status === "success" ? { ...state, refreshing: true, refreshError: null } : { status: "loading" };
  }
  const { result } = action;
  if (result.ok) return { status: "success", data: result.data, refreshing: false, refreshError: null };
  if (state.status === "success") return { ...state, refreshing: false, refreshError: result.error };
  return { status: "error", error: result.error };
}

/** Erreur retenue quand un service lève une exception au lieu de renvoyer un `Result`. */
export const UNEXPECTED_ERROR: ServiceError = {
  code: "UNKNOWN",
  message: "Une erreur inattendue est survenue. Veuillez réessayer.",
};
