/**
 * Quantité minimale de commande d'une campagne (mission corrective B5, 2026-11-29).
 *
 * Arbitrage du porteur du projet (business-rules.md §12, « Seuil minimum de commande ») :
 * optionnelle, 1 par défaut, strictement positive et jamais supérieure à la quantité mise en
 * vente (sinon aucune commande ne serait possible). Le serveur reste l'autorité : la base refuse
 * une valeur nulle ou négative (CHECK) et le RPC de réservation refuse une commande inférieure.
 *
 * Utilisée par le formulaire de campagne (CampaignForm) et par les actions createCampaignAction et
 * updateCampaignAction. Module pur, sans dépendance (importable par les tests node:test).
 */

/** Valeur enregistrée quand le champ est laissé vide. */
export const DEFAULT_MIN_ORDER_QUANTITY = 1;

export const MIN_ORDER_QUANTITY_ERRORS = {
  notPositive: "La quantité minimale de commande doit être strictement positive.",
  aboveMarketable:
    "La quantité minimale de commande ne peut pas dépasser la quantité mise en vente.",
} as const;

export type MinOrderQuantityResult =
  | { ok: true; value: number }
  | { ok: false; error: string };

/**
 * Contrôle de la quantité minimale saisie (texte du formulaire ou nombre).
 * Vide ou absente : 1. Non numérique, nulle ou négative : refusée (plus de remplacement silencieux
 * par 1). Supérieure à la quantité mise en vente, quand celle-ci est connue et positive : refusée.
 */
export function parseMinOrderQuantity(
  raw: string | number | null | undefined,
  marketableQuantity?: number | null
): MinOrderQuantityResult {
  const text = typeof raw === "number" ? String(raw) : (raw ?? "").trim();
  if (text === "") return { ok: true, value: DEFAULT_MIN_ORDER_QUANTITY };

  const value = Number(text.replace(",", "."));
  if (!Number.isFinite(value) || value <= 0) {
    return { ok: false, error: MIN_ORDER_QUANTITY_ERRORS.notPositive };
  }
  if (
    typeof marketableQuantity === "number" &&
    Number.isFinite(marketableQuantity) &&
    marketableQuantity > 0 &&
    value > marketableQuantity
  ) {
    return { ok: false, error: MIN_ORDER_QUANTITY_ERRORS.aboveMarketable };
  }
  return { ok: true, value };
}
