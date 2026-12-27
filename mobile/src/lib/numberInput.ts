/**
 * Saisie des nombres (quantités et prix), ADR-110. Les contrôles de saisie (domain/validation) lisent
 * « 12,5 » comme « 12.5 » et ignorent les espaces : ces fonctions ne changent donc aucune règle,
 * elles évitent seulement les caractères parasites et relisent le nombre à l'utilisateur.
 *
 * Module pur : testé par tests/number-input.test.mjs.
 */
import { formatQuantity } from "./format";

/** Décimales gardées : le Web saisit au pas de 0,01. */
const DECIMALS = 2;

/**
 * Texte d'un champ numérique : chiffres, espaces et une seule virgule ou un seul point ; au plus deux
 * décimales. Un collage comme « 1 250 000 CDF » garde son nombre.
 */
export function cleanNumberInput(text: string): string {
  const kept = text.replace(/[\u00A0\u202F]/g, " ").replace(/[^\d.,\s]/g, "");
  const separator = kept.search(/[.,]/);
  if (separator === -1) return kept.trimStart();
  const whole = kept.slice(0, separator);
  const decimals = kept.slice(separator + 1).replace(/\D/g, "").slice(0, DECIMALS);
  return `${whole}${kept[separator]}${decimals}`.trimStart();
}

/** Nombre relu avec ses milliers (« 1 250 000 CDF »), dès 1 000 ; saisie courte ou illisible : null. */
export function numberPreview(text: string, suffix?: string): string | null {
  const value = Number(text.replace(/\s/g, "").replace(",", "."));
  if (!Number.isFinite(value) || value < 1000) return null;
  const formatted = formatQuantity(value);
  return suffix ? `${formatted} ${suffix}` : formatted;
}
