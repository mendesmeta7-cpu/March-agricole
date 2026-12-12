/**
 * Contrôles de saisie du formulaire de commande, avec les messages du Web (OrderFormModal.tsx).
 * Ils évitent un envoi voué à l'échec ; le serveur reste seul juge : la fonction
 * create_order_with_reservation refait tous les contrôles dans une transaction (stock, territoire,
 * échéance, minimum).
 *
 * Module sans dépendance d'exécution (imports de types seulement) : testé par
 * tests/order-validation.test.mjs.
 */
import type { Availability } from "../reseller";

const quantityFormatter = new Intl.NumberFormat("fr-FR", { maximumFractionDigits: 2 });

export const ORDER_MESSAGES = {
  invalidQuantity: "Veuillez saisir une quantité valide strictement supérieure à zéro.",
  availabilityUnknown:
    "Disponibilité momentanément indisponible. La commande est temporairement désactivée, veuillez réessayer plus tard.",
  depotRequired: "Veuillez sélectionner un point de dépôt d'arrivée.",
} as const;

export function minimumQuantityMessage(minimum: number, unit: string): string {
  return `La quantité minimale pour cette campagne est de ${quantityFormatter.format(minimum)} ${unit}.`;
}

export function exceedsStockMessage(quantity: number, available: number, unit: string): string {
  return `La quantité demandée (${quantityFormatter.format(quantity)} ${unit}) dépasse le stock restant disponible (${quantityFormatter.format(available)} ${unit}).`;
}

/**
 * Quantité saisie au clavier : « 12 », « 12,5 » ou « 12.5 » (au plus 2 décimales, comme le
 * champ du Web au pas de 0,01). Toute autre saisie est illisible : null.
 */
export function parseQuantity(text: string): number | null {
  const cleaned = text.trim().replace(/\s/g, "").replace(",", ".");
  if (!/^\d+(\.\d{1,2})?$/.test(cleaned)) return null;
  const value = Number(cleaned);
  return Number.isFinite(value) ? value : null;
}

export interface OrderInputCheck {
  quantityText: string;
  minQuantity: number;
  availability: Availability;
  unit: string;
  /** La destination attribuée a des dépôts : le choix d'un dépôt est obligatoire. */
  depotRequired: boolean;
  depotId: string | null;
}

export interface OrderInputErrors {
  quantity?: string;
  depot?: string;
  /** Erreur qui ne dépend d'aucun champ (disponible illisible). */
  form?: string;
}

export type OrderInputResult = { ok: true; quantity: number } | { ok: false; errors: OrderInputErrors };

/** Contrôles dans l'ordre du Web ; toutes les erreurs de champ sont rendues ensemble. */
export function validateOrderInput(input: OrderInputCheck): OrderInputResult {
  if (!input.availability.known) {
    return { ok: false, errors: { form: ORDER_MESSAGES.availabilityUnknown } };
  }
  const errors: OrderInputErrors = {};
  const quantity = parseQuantity(input.quantityText);
  const minimum = input.minQuantity > 0 ? input.minQuantity : 1;

  if (quantity === null || quantity <= 0) {
    errors.quantity = ORDER_MESSAGES.invalidQuantity;
  } else if (quantity < minimum) {
    errors.quantity = minimumQuantityMessage(minimum, input.unit);
  } else if (quantity > input.availability.quantity) {
    errors.quantity = exceedsStockMessage(quantity, input.availability.quantity, input.unit);
  }
  if (input.depotRequired && !input.depotId) errors.depot = ORDER_MESSAGES.depotRequired;

  if (errors.quantity || errors.depot || quantity === null) return { ok: false, errors };
  return { ok: true, quantity };
}

/** Montant indicatif affiché pendant la saisie (quantité × prix) ; le serveur fixe le montant réel. */
export function previewTotal(quantity: number | null, unitPrice: number): number | null {
  if (quantity === null || !Number.isFinite(unitPrice)) return null;
  return Math.round(quantity * unitPrice * 100) / 100;
}
