import { checkEstimatedDeliveryDate, ESTIMATED_DELIVERY_INVALID_MESSAGE } from "../estimatedDeliveryDate";
import type { ProposalInput } from "../marketDemands";
import { parseDateInput } from "./demand";

/**
 * Contrôles de saisie d'une proposition de la Société (lot M6.1), avec les messages de
 * createDemandProposalAction du Web (src/lib/actions/demands.ts). Ils évitent un envoi voué à
 * l'échec ; le serveur refait tous les contrôles (production de la société, même produit que la
 * demande, demande encore ouverte, proposition non convertie) et reste seul juge.
 *
 * Dépend de la règle de date (../estimatedDeliveryDate, copie du Web) et de ./demand ; testé par
 * tests/market-demands.test.mjs et tests/proposition-date-livraison.test.mjs (crochet d'alias).
 */
export const PROPOSAL_MESSAGES = {
  productionRequired: "Veuillez sélectionner une production réelle de votre exploitation.",
  quantityInvalid: "La quantité proposée doit être un nombre fini et strictement supérieur à zéro.",
  quantityTooLarge: "La quantité proposée dépasse la limite maximale autorisée.",
  priceInvalid: "Le prix unitaire doit être un nombre fini et strictement supérieur à zéro.",
  priceTooLarge: "Le prix unitaire dépasse la limite maximale autorisée.",
  currencyInvalid: "Devise invalide. Seules les devises CDF et USD sont acceptées.",
} as const;

/** Plafond des quantités et des prix de l'action du Web. */
export const PROPOSAL_MAX_VALUE = 999999999;

/**
 * Nombre saisi : « 20 », « 12,5 » ou « 12.5 », espaces ignorés. Toute autre saisie : null. Le
 * contrôle « strictement positif » est fait ensuite, avec le message du Web.
 */
export function parseProposalNumber(text: string): number | null {
  const cleaned = text.trim().replace(/\s/g, "").replace(",", ".");
  if (!/^\d+(\.\d+)?$/.test(cleaned)) return null;
  const value = Number(cleaned);
  return Number.isFinite(value) ? value : null;
}

export interface ProposalDraft {
  demandId: string;
  productionId: string;
  quantityText: string;
  unitPriceText: string;
  currency: string;
  message: string;
  /** MP-1 (D-12) : date saisie (JJ/MM/AAAA), facultative. */
  deliveryText?: string;
  /** Date du jour de la société (company_local_today) ; null : fuseau inconnu. */
  companyToday?: string | null;
}

export type ProposalErrors = { production?: string; quantity?: string; unitPrice?: string; currency?: string; delivery?: string };

export type ProposalCheck = { ok: true; value: ProposalInput } | { ok: false; errors: ProposalErrors };

export function validateProposal(draft: ProposalDraft): ProposalCheck {
  const errors: ProposalErrors = {};
  if (!draft.demandId.trim() || !draft.productionId.trim()) errors.production = PROPOSAL_MESSAGES.productionRequired;

  const quantity = parseProposalNumber(draft.quantityText);
  if (quantity === null || quantity <= 0) errors.quantity = PROPOSAL_MESSAGES.quantityInvalid;
  else if (quantity > PROPOSAL_MAX_VALUE) errors.quantity = PROPOSAL_MESSAGES.quantityTooLarge;

  const unitPrice = parseProposalNumber(draft.unitPriceText);
  if (unitPrice === null || unitPrice <= 0) errors.unitPrice = PROPOSAL_MESSAGES.priceInvalid;
  else if (unitPrice > PROPOSAL_MAX_VALUE) errors.unitPrice = PROPOSAL_MESSAGES.priceTooLarge;

  const currency = draft.currency.trim().toUpperCase();
  if (currency !== "CDF" && currency !== "USD") errors.currency = PROPOSAL_MESSAGES.currencyInvalid;

  // MP-1 / D-12 : même règle que la base (jour même accepté, veille refusée, fuseau inconnu refusé).
  const delivery = parseDateInput(draft.deliveryText ?? "");
  const estimatedDeliveryDate = delivery.ok ? delivery.value : null;
  if (!delivery.ok) errors.delivery = ESTIMATED_DELIVERY_INVALID_MESSAGE;
  else {
    const deliveryError = checkEstimatedDeliveryDate(estimatedDeliveryDate, draft.companyToday ?? null);
    if (deliveryError) errors.delivery = deliveryError;
  }

  if (errors.production || errors.quantity || errors.unitPrice || errors.currency || errors.delivery || quantity === null || unitPrice === null) {
    return { ok: false, errors };
  }
  return {
    ok: true,
    value: {
      demandId: draft.demandId.trim(),
      productionId: draft.productionId.trim(),
      proposedQuantity: quantity,
      unitPrice,
      currency: currency as "CDF" | "USD",
      message: draft.message.trim() || null,
      estimatedDeliveryDate,
    },
  };
}

/** Montant affiché pendant la saisie (arrondi au centime, comme le Web) ; `null` tant que la saisie est incomplète. */
export function proposalPreviewTotal(quantityText: string, unitPriceText: string): number | null {
  const quantity = parseProposalNumber(quantityText);
  const unitPrice = parseProposalNumber(unitPriceText);
  if (quantity === null || unitPrice === null || quantity <= 0 || unitPrice <= 0) return null;
  return Math.round(quantity * unitPrice * 100) / 100;
}
