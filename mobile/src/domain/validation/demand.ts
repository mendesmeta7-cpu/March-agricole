/**
 * Contrôles de saisie des demandes et de la commande depuis une proposition (lot M5), avec les
 * messages des actions du Web (src/lib/actions/demands.ts et orders.ts). Ils évitent un envoi
 * voué à l'échec ; le serveur refait tous les contrôles et reste seul juge (produit actif,
 * production ouverte aux demandes, proposition encore disponible, prix inchangé, stock).
 *
 * Dates : le Web emploie le calendrier du navigateur. Sans dépendance de calendrier installée,
 * le mobile saisit la date au clavier, au format JJ/MM/AAAA, et l'envoie au format AAAA-MM-JJ du Web.
 *
 * Seule dépendance : la liste d'unités partagée (../units). Testé par tests/demand-validation.test.mjs.
 */
import { DEFAULT_UNIT, UNIT_OPTIONS, unitOptionsWithCurrent, type UnitOption } from "../units";

export const DEMAND_MESSAGES = {
  productRequired: "Veuillez sélectionner le produit agricole recherché.",
  quantityGeneral: "La quantité recherchée doit être un nombre strictement positif.",
  quantityProduction: "La quantité souhaitée doit être un nombre strictement positif.",
  zoneCreate: "Veuillez spécifier la zone géographique (Pays et Province) de livraison souhaitée.",
  zoneUpdate: "Veuillez spécifier la zone géographique.",
  periodCreate: "La date de fin de période souhaitée ne peut pas être antérieure à la date de début.",
  periodUpdate: "La date de fin ne peut pas être antérieure à la date de début.",
  productionProvinceRequired: "Veuillez spécifier votre province de livraison.",
  deliveryProvinceRequired: "Veuillez spécifier la province de livraison.",
  /** Propre au mobile : le Web n'a pas de saisie de date au clavier. */
  invalidDate: "Date invalide : saisissez-la au format JJ/MM/AAAA.",
} as const;

/**
 * Unités du formulaire de demande générale (DemandFormModal du Web) : depuis la mission corrective
 * B3 (2026-11-29), la liste unique partagée avec le catalogue et les productions (../units).
 */
export const DEMAND_UNIT_OPTIONS: readonly UnitOption[] = UNIT_OPTIONS;

/** Unité par défaut du Web quand le produit n'en indique pas. */
export const DEFAULT_DEMAND_UNIT = DEFAULT_UNIT;

/**
 * Unités proposées : celles du Web, précédées de l'unité actuelle si elle n'en fait pas partie
 * (ancienne saisie comme « sac 50kg », unité libre), pour qu'elle reste visible et choisie.
 */
export const demandUnitOptions = unitOptionsWithCurrent;

/**
 * Quantité saisie : « 100 », « 12,5 » ou « 12.5 » (le champ du Web accepte toute décimale, à partir
 * de 0,01). Toute autre saisie, ou une valeur inférieure à 0,01 : null.
 */
export function parseDemandQuantity(text: string): number | null {
  const cleaned = text.trim().replace(/\s/g, "").replace(",", ".");
  if (!/^\d+(\.\d+)?$/.test(cleaned)) return null;
  const value = Number(cleaned);
  return Number.isFinite(value) && value >= 0.01 ? value : null;
}

export type DateParse = { ok: true; value: string | null } | { ok: false };

/**
 * Date saisie au clavier : vide (aucune date), JJ/MM/AAAA (séparateurs « / », « - » ou « . »)
 * ou AAAA-MM-JJ. Rend la date au format AAAA-MM-JJ ; une date qui n'existe pas est refusée.
 */
export function parseDateInput(text: string): DateParse {
  const t = text.trim();
  if (!t) return { ok: true, value: null };
  let day: number;
  let month: number;
  let year: number;
  const fr = /^(\d{1,2})[/.-](\d{1,2})[/.-](\d{4})$/.exec(t);
  const iso = /^(\d{4})-(\d{2})-(\d{2})$/.exec(t);
  if (fr) {
    day = Number(fr[1]);
    month = Number(fr[2]);
    year = Number(fr[3]);
  } else if (iso) {
    year = Number(iso[1]);
    month = Number(iso[2]);
    day = Number(iso[3]);
  } else {
    return { ok: false };
  }
  const date = new Date(Date.UTC(year, month - 1, day));
  if (date.getUTCFullYear() !== year || date.getUTCMonth() !== month - 1 || date.getUTCDate() !== day) {
    return { ok: false };
  }
  const pad = (n: number) => String(n).padStart(2, "0");
  return { ok: true, value: `${year}-${pad(month)}-${pad(day)}` };
}

/** Date AAAA-MM-JJ enregistrée → JJ/MM/AAAA à afficher dans le champ ; autre valeur : vide. */
export function toDateInput(value: string | null | undefined): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(value ?? "");
  return m ? `${m[3]}/${m[2]}/${m[1]}` : "";
}

export interface DemandFieldErrors {
  product?: string;
  quantity?: string;
  zone?: string;
  periodStart?: string;
  periodEnd?: string;
}

export interface GeneralDemandCheck {
  mode: "create" | "edit";
  productId: string;
  quantityText: string;
  countryId: string;
  provinceId: string;
  periodStartText: string;
  periodEndText: string;
}

export type GeneralDemandResult =
  | { ok: true; quantity: number; periodStart: string | null; periodEnd: string | null }
  | { ok: false; errors: DemandFieldErrors };

/** Contrôles de createGeneralDemandAction (création) et updateDemandAction (modification) du Web. */
export function validateGeneralDemand(input: GeneralDemandCheck): GeneralDemandResult {
  const errors: DemandFieldErrors = {};
  if (input.mode === "create" && !input.productId) errors.product = DEMAND_MESSAGES.productRequired;
  const quantity = parseDemandQuantity(input.quantityText);
  if (quantity === null) errors.quantity = DEMAND_MESSAGES.quantityGeneral;
  if (!input.countryId || !input.provinceId) {
    errors.zone = input.mode === "create" ? DEMAND_MESSAGES.zoneCreate : DEMAND_MESSAGES.zoneUpdate;
  }
  const start = parseDateInput(input.periodStartText);
  const end = parseDateInput(input.periodEndText);
  if (!start.ok) errors.periodStart = DEMAND_MESSAGES.invalidDate;
  if (!end.ok) errors.periodEnd = DEMAND_MESSAGES.invalidDate;
  if (start.ok && end.ok && start.value && end.value && end.value < start.value) {
    errors.periodEnd = input.mode === "create" ? DEMAND_MESSAGES.periodCreate : DEMAND_MESSAGES.periodUpdate;
  }
  if (Object.keys(errors).length > 0 || quantity === null || !start.ok || !end.ok) return { ok: false, errors };
  return { ok: true, quantity, periodStart: start.value, periodEnd: end.value };
}

export interface ProductionDemandCheck {
  quantityText: string;
  provinceId: string;
  periodStartText: string;
}

export type ProductionDemandResult =
  | { ok: true; quantity: number; periodStart: string | null }
  | { ok: false; errors: { quantity?: string; province?: string; periodStart?: string } };

/** Contrôles de createProductionDemandAction du Web. */
export function validateProductionDemand(input: ProductionDemandCheck): ProductionDemandResult {
  const errors: { quantity?: string; province?: string; periodStart?: string } = {};
  const quantity = parseDemandQuantity(input.quantityText);
  if (quantity === null) errors.quantity = DEMAND_MESSAGES.quantityProduction;
  if (!input.provinceId) errors.province = DEMAND_MESSAGES.productionProvinceRequired;
  const start = parseDateInput(input.periodStartText);
  if (!start.ok) errors.periodStart = DEMAND_MESSAGES.invalidDate;
  if (Object.keys(errors).length > 0 || quantity === null || !start.ok) return { ok: false, errors };
  return { ok: true, quantity, periodStart: start.value };
}

/** Contrôle de createOrderFromDemandResponseAction du Web : la province de livraison est obligatoire. */
export function validateProposalOrder(input: { provinceId: string }): { ok: true } | { ok: false; error: string } {
  return input.provinceId ? { ok: true } : { ok: false, error: DEMAND_MESSAGES.deliveryProvinceRequired };
}
