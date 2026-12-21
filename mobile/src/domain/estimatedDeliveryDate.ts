/**
 * COPIE de src/lib/demands/estimatedDeliveryDate.ts du Web (MP-1 / D-12, option Z1, ADR-106 ; reprise
 * par le mobile le 2026-12-19). Ne pas modifier ici : corriger le Web, puis recopier ;
 * tests/supabase-regles-parite.test.mjs compare le code des fonctions et les résultats.
 *
 * « Aujourd'hui » est la date locale du fuseau de la province de la société qui propose (fonction
 * company_local_today, migration 045), jamais la date UTC ni celle du téléphone. La base reste seule
 * juge (guard_demand_response_write) ; ces fonctions servent au contrôle avant envoi et à l'affichage.
 */

export const ESTIMATED_DELIVERY_PAST_MESSAGE =
  "La date de livraison estimée ne peut pas être antérieure à aujourd'hui.";

export const ESTIMATED_DELIVERY_NO_TIMEZONE_MESSAGE =
  "La date de livraison estimée ne peut pas être vérifiée : le fuseau horaire de la province de votre société n'est pas renseigné. Envoyez la proposition sans date ou contactez l'administration.";

export const ESTIMATED_DELIVERY_INVALID_MESSAGE = "La date de livraison estimée est invalide.";

const ISO_DATE = /^(\d{4})-(\d{2})-(\d{2})$/;

export type ParsedDeliveryDate = { ok: true; value: string | null } | { ok: false; error: string };

/** Valeur facultative du formulaire : vide → null ; sinon date réelle au format AAAA-MM-JJ. */
export function parseEstimatedDeliveryDate(raw: unknown): ParsedDeliveryDate {
  if (raw === null || raw === undefined) return { ok: true, value: null };
  const text = String(raw).trim();
  if (text === "") return { ok: true, value: null };
  const match = ISO_DATE.exec(text);
  if (!match) return { ok: false, error: ESTIMATED_DELIVERY_INVALID_MESSAGE };
  const [year, month, day] = [Number(match[1]), Number(match[2]), Number(match[3])];
  const date = new Date(Date.UTC(year, month - 1, day));
  if (date.getUTCFullYear() !== year || date.getUTCMonth() !== month - 1 || date.getUTCDate() !== day) {
    return { ok: false, error: ESTIMATED_DELIVERY_INVALID_MESSAGE };
  }
  return { ok: true, value: text };
}

/**
 * Même règle que la base : date nulle acceptée ; fuseau inconnu (aujourd'hui = null) → refus ;
 * date strictement antérieure à la date du jour de la société → refus ; le jour même est accepté.
 * Les dates AAAA-MM-JJ se comparent comme des chaînes.
 */
export function checkEstimatedDeliveryDate(value: string | null, companyToday: string | null): string | null {
  if (value === null) return null;
  if (!companyToday) return ESTIMATED_DELIVERY_NO_TIMEZONE_MESSAGE;
  return value < companyToday ? ESTIMATED_DELIVERY_PAST_MESSAGE : null;
}

/**
 * Affichage d'une date sans fuseau (colonne DATE) : jamais `new Date("AAAA-MM-JJ")` suivi d'un
 * formatage local, qui peut afficher la veille (feuille de route § 8.9, règle 10).
 */
export function formatEstimatedDeliveryDate(value: string | null | undefined): string | null {
  const match = value ? ISO_DATE.exec(value) : null;
  if (!match) return null;
  const date = new Date(Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3])));
  return new Intl.DateTimeFormat("fr-FR", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(date);
}
