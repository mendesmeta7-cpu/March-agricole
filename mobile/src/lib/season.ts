/**
 * Calendrier saisonnier d'une production : copie fidèle de `src/lib/utils/seasonalMonths.ts` du Web
 * (formatSeasonalPeriod). Une saison est faite de mois récurrents (1 à 12), sans année ; elle peut
 * traverser l'année civile (octobre–février).
 *
 * Module pur, sans dépendance : testé par tests/season.test.mjs.
 */
const MONTHS_FR = [
  "Janvier",
  "Février",
  "Mars",
  "Avril",
  "Mai",
  "Juin",
  "Juillet",
  "Août",
  "Septembre",
  "Octobre",
  "Novembre",
  "Décembre",
] as const;

/** Nom français d'un mois (1 à 12), ou null. */
export function monthName(month: number | null | undefined): string | null {
  if (!month || !Number.isInteger(month) || month < 1 || month > 12) return null;
  return MONTHS_FR[month - 1] ?? null;
}

/** « avril–juin », « octobre–février », « août » ; null si aucun mois. */
export function formatSeasonalPeriod(
  startMonth: number | null | undefined,
  endMonth: number | null | undefined
): string | null {
  const start = monthName(startMonth);
  const end = monthName(endMonth);
  if (!start && !end) return null;
  if (start && !end) return start.toLowerCase();
  if (!start && end) return end.toLowerCase();
  if (start === end) return (start as string).toLowerCase();
  return `${(start as string).toLowerCase()}–${(end as string).toLowerCase()}`;
}
