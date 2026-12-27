/**
 * Refus d'une proposition par le revendeur (migration 054, ADR-110) : lectures compatibles avec une base où
 * la 054 n'est pas appliquée. Les deux colonnes du refus y sont inconnues : la lecture est refaite sans elles,
 * puis elles ne sont plus demandées jusqu'au prochain lancement. « Refuser » n'est alors pas proposé
 * (`refusedAt` absent). Dans tous les autres cas, l'erreur est rendue telle quelle.
 */
import type { DbError, DbResponse } from "../client";

export const REFUSAL_COLUMNS = ["reseller_refused_at", "reseller_refusal_reason"] as const;

/** Colonne inconnue de PostgreSQL (42703), et seulement l'une des deux colonnes de la 054. */
export function isMissingRefusalColumn(error: DbError | null | undefined): boolean {
  return error?.code === "42703" && REFUSAL_COLUMNS.some((column) => (error.message ?? "").includes(column));
}

/** Même sélection sans les colonnes de la 054 (une par ligne, suivies d'une virgule). */
export function withoutRefusalColumns(columns: string): string {
  return columns
    .split("\n")
    .filter((line) => !REFUSAL_COLUMNS.some((column) => line.trim() === `${column},`))
    .join("\n");
}

export type RefusalReader = <T>(
  columns: string,
  run: (columns: string) => PromiseLike<DbResponse<T>>
) => Promise<DbResponse<T>>;

/** Un lecteur par service : il retient, jusqu'au prochain lancement, que la base ne connaît pas le refus. */
export function createRefusalReader(): RefusalReader {
  let known = true;
  return async (columns, run) => {
    if (known) {
      const response = await run(columns);
      if (!isMissingRefusalColumn(response.error)) return response;
      known = false;
    }
    return run(withoutRefusalColumns(columns));
  };
}

/** Champs du refus d'une ligne lue ; aucun si la base ne les a pas renvoyés. */
export function refusalFields(row: Record<string, unknown>): { refusedAt?: string | null; refusalReason?: string | null } {
  if (!("reseller_refused_at" in row)) return {};
  const value = (v: unknown) => (typeof v === "string" && v.trim() ? v : null);
  return { refusedAt: value(row.reseller_refused_at), refusalReason: value(row.reseller_refusal_reason) };
}
