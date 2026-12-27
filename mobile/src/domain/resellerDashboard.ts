/**
 * Accueil du Revendeur (ADR-110) : photo, salutation et lieu, comme l'en-tête du Web (ResellerHeader).
 *
 * Module pur : testé par tests/reseller-dashboard.test.mjs.
 */
export interface ResellerSummary {
  fullName: string | null;
  businessName: string | null;
  avatarUrl: string | null;
  /** « Province, Pays », sinon `null` (dénomination affichée à la place, comme le Web). */
  location: string | null;
}

/** « Bonjour, Paul » ou « Bonjour » (getGreeting de ResellerHeader). */
export function resellerGreeting(fullName: string | null | undefined): string {
  const first = fullName?.trim().split(/\s+/)[0];
  return first ? `Bonjour, ${first}` : "Bonjour";
}
