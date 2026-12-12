/**
 * Type d'activité du revendeur (mission A5, 2026-11-29, ADR-083 ; business-rules.md BR-RES-04) :
 * choisi explicitement à l'inscription, jamais attribué en silence. Une valeur absente ou hors des
 * quatre valeurs métier est refusée avec un message, au lieu de devenir « wholesaler ».
 *
 * Module pur, sans dépendance (importable par les tests node:test, Web et mobile).
 */

export const RESELLER_TYPES = ["wholesaler", "semi_wholesaler", "retailer", "processor"] as const;

export type ResellerTypeValue = (typeof RESELLER_TYPES)[number];

export const RESELLER_TYPE_PLACEHOLDER = "Sélectionner un type d'activité";

export const RESELLER_TYPE_REQUIRED =
  "Veuillez sélectionner votre type d'activité de distribution (Grossiste, Demi-grossiste, Détaillant ou Transformateur agroalimentaire).";

export function isResellerType(value: unknown): value is ResellerTypeValue {
  return typeof value === "string" && (RESELLER_TYPES as readonly string[]).includes(value);
}

/** Type reçu d'un formulaire : une des quatre valeurs métier, sinon refus (aucune valeur par défaut). */
export function parseResellerType(
  raw: string | null | undefined
): { ok: true; value: ResellerTypeValue } | { ok: false; error: string } {
  const value = (raw ?? "").trim();
  return isResellerType(value) ? { ok: true, value } : { ok: false, error: RESELLER_TYPE_REQUIRED };
}
