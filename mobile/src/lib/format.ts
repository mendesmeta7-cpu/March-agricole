/**
 * Formats français partagés (fr-FR) : montants, quantités, unités et dates.
 *
 * Montants, quantités et unités : copie fidèle de `src/lib/utils/numberFormat.ts` du Web (ADR-060),
 * pour que l'application affiche exactement les mêmes nombres que le site :
 * - montant : toujours 2 décimales, séparateur de milliers français (« 2 400 000,00 ») ;
 * - quantité : jusqu'à 2 décimales, sans zéros inutiles (« 1 250,5 ») ;
 * - devise : code ISO (USD, CDF) après le montant, jamais de symbole « $ » ;
 * - valeur absente ou illisible : « — », jamais 0.
 *
 * Dates : mêmes options `Intl.DateTimeFormat` que les écrans du Web. Une date seule (AAAA-MM-JJ,
 * colonne DATE) est lue en UTC, comme PublicCampaignView et adminFormat du Web : aucun décalage
 * d'un jour selon le fuseau du téléphone.
 *
 * Module pur, sans dépendance : testé par tests/format.test.mjs.
 */

/** Espace insécable entre le montant et le code devise : ils ne sont jamais séparés à la ligne. */
const NBSP = " ";

const amountFormatter = new Intl.NumberFormat("fr-FR", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

const quantityFormatter = new Intl.NumberFormat("fr-FR", {
  maximumFractionDigits: 2,
});

/** Valeur affichée quand une donnée est absente ou illisible. */
export const VALEUR_ABSENTE = "—";

export type NumberInput = number | string | null | undefined;

function toNumber(value: NumberInput): number | null {
  if (value === null || value === undefined || value === "") return null;
  const n = typeof value === "number" ? value : Number(value);
  return Number.isFinite(n) ? n : null;
}

/** Montant avec 2 décimales (« 2 400 000,00 »), sans devise. */
export function formatAmount(value: NumberInput): string {
  const n = toNumber(value);
  return n === null ? VALEUR_ABSENTE : amountFormatter.format(n);
}

/** Montant suivi du code devise (« 2 400 000,00 USD »). Sans devise connue : montant seul. */
export function formatMoney(value: NumberInput, currency: string | null | undefined): string {
  const amount = formatAmount(value);
  const code = (currency ?? "").trim();
  return code && amount !== VALEUR_ABSENTE ? `${amount}${NBSP}${code}` : amount;
}

/** Quantité avec au plus 2 décimales (« 1 250,5 », « 12 »). */
export function formatQuantity(value: NumberInput): string {
  const n = toNumber(value);
  return n === null ? VALEUR_ABSENTE : quantityFormatter.format(n);
}

/** Pluriel des unités de vente usuelles. Les abréviations (kg, g, L, t) restent invariables. */
const PLURIELS: Record<string, string> = {
  tonne: "tonnes",
  sac: "sacs",
  caisse: "caisses",
  cageot: "cageots",
  carton: "cartons",
  panier: "paniers",
  litre: "litres",
  pièce: "pièces",
  régime: "régimes",
  botte: "bottes",
  bidon: "bidons",
  unité: "unités",
  kilogramme: "kilogrammes",
  gramme: "grammes",
};

/** Sacs du référentiel national (`sac_50kg`) : seule clé qui ne se lit pas telle quelle. */
const CLE_SAC = /^sac_(\d+)kg$/;

/**
 * Libellé d'unité accordé à la quantité (règle française : pluriel à partir de 2).
 * Une unité inconnue ou abrégée est rendue telle quelle. Affichage seulement : la valeur
 * enregistrée et envoyée au serveur reste la clé d'origine.
 */
export function unitLabel(unit: string | null | undefined, quantity?: NumberInput): string {
  const label = (unit ?? "").trim();
  if (!label) return "";
  const n = toNumber(quantity);
  const many = n !== null && Math.abs(n) >= 2;
  const bag = CLE_SAC.exec(label);
  if (bag) return `${many ? "sacs" : "sac"} de ${bag[1]} kg`;
  if (!many) return label;
  const plural = PLURIELS[label.toLowerCase()];
  if (!plural) return label;
  const first = label.charAt(0);
  return first !== first.toLowerCase() ? plural.charAt(0).toUpperCase() + plural.slice(1) : plural;
}

/** Quantité et unité accordée (« 12 tonnes », « 1,5 tonne », « 15 486 kg »). */
export function formatQuantityWithUnit(value: NumberInput, unit: string | null | undefined): string {
  const quantity = formatQuantity(value);
  const label = unitLabel(unit, value);
  return label && quantity !== VALEUR_ABSENTE ? `${quantity} ${label}` : quantity;
}

// ─── Dates ────────────────────────────────────────────────────────────────────

/**
 * Formats de date des écrans du Web :
 * - `long` : « 23 novembre 2026 » (campagnes, dates limites) ;
 * - `short` : « 23 nov. 2026 » (cartes de commande) ;
 * - `dayMonth` : « 23 nov. » (listes récentes) ;
 * - `monthYear` : « novembre 2026 » ;
 * - `monthYearShort` : « nov. 2026 ».
 */
export type DateStyle = "long" | "short" | "dayMonth" | "monthYear" | "monthYearShort";

const DATE_OPTIONS: Record<DateStyle, Intl.DateTimeFormatOptions> = {
  long: { day: "numeric", month: "long", year: "numeric" },
  short: { day: "numeric", month: "short", year: "numeric" },
  dayMonth: { day: "numeric", month: "short" },
  monthYear: { month: "long", year: "numeric" },
  monthYearShort: { month: "short", year: "numeric" },
};

/** Date et heure : « 23 novembre 2026 à 14:05 » (`long`) ou « 23 nov. 2026, 14:05 » (`short`). */
export type DateTimeStyle = "long" | "short";

const DATE_TIME_OPTIONS: Record<DateTimeStyle, Intl.DateTimeFormatOptions> = {
  long: { day: "numeric", month: "long", year: "numeric", hour: "2-digit", minute: "2-digit" },
  short: { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" },
};

/**
 * Un formateur par style et par décalage horaire, gardé en mémoire : en créer un par date affichée
 * ralentissait les longues listes. Le décalage fait partie de la clé : après un changement de fuseau
 * (Kinshasa, Lubumbashi), les heures suivent celui du téléphone.
 */
const dateFormatters = new Map<string, Intl.DateTimeFormat>();
function dateFormatter(name: string, options: Intl.DateTimeFormatOptions): Intl.DateTimeFormat {
  const key = `${name}|${options.timeZone ?? new Date().getTimezoneOffset()}`;
  let formatter = dateFormatters.get(key);
  if (!formatter) {
    formatter = new Intl.DateTimeFormat("fr-FR", options);
    dateFormatters.set(key, formatter);
  }
  return formatter;
}

const DATE_ONLY = /^\d{4}-\d{2}-\d{2}$/;

/** `true` pour une date seule (AAAA-MM-JJ), sans heure. */
export function isDateOnly(value: string): boolean {
  return DATE_ONLY.test(value);
}

type DateInput = string | Date | null | undefined;

function toDate(value: DateInput): { date: Date; dateOnly: boolean } | null {
  if (value === null || value === undefined || value === "") return null;
  if (value instanceof Date) return Number.isNaN(value.getTime()) ? null : { date: value, dateOnly: false };
  const trimmed = value.trim();
  const dateOnly = isDateOnly(trimmed);
  const date = new Date(dateOnly ? `${trimmed}T00:00:00Z` : trimmed);
  return Number.isNaN(date.getTime()) ? null : { date, dateOnly };
}

/** Date au format français ; une date seule est lue en UTC. Absente ou illisible : « — ». */
export function formatDate(value: DateInput, style: DateStyle = "short"): string {
  const parsed = toDate(value);
  if (!parsed) return VALEUR_ABSENTE;
  const options = parsed.dateOnly ? { ...DATE_OPTIONS[style], timeZone: "UTC" } : DATE_OPTIONS[style];
  return dateFormatter(`date-${style}`, options).format(parsed.date);
}

/**
 * Date et heure au format français, dans le fuseau du téléphone. Une date seule n'a pas d'heure :
 * elle est rendue comme `formatDate` (jamais « 01:00 » inventé par le fuseau).
 */
export function formatDateTime(value: DateInput, style: DateTimeStyle = "long"): string {
  const parsed = toDate(value);
  if (!parsed) return VALEUR_ABSENTE;
  if (parsed.dateOnly) return formatDate(value, style === "long" ? "long" : "short");
  return dateFormatter(`heure-${style}`, DATE_TIME_OPTIONS[style]).format(parsed.date);
}
