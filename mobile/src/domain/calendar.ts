/**
 * Calendrier de saisie des dates (ADR-110) : grille d'un mois, déplacement de mois en mois, bornes
 * (« pas avant aujourd'hui », « pas avant la date de début ») et saisie guidée au clavier.
 *
 * Les dates circulent au format AAAA-MM-JJ, jamais en objet Date local : aucun décalage d'un jour
 * selon le fuseau du téléphone. Ce format est celui du serveur ; il ne change pas. Les bornes ne
 * font qu'éviter une saisie vouée au refus : les contrôles de saisie et le serveur restent juges.
 *
 * Module pur, sans dépendance : testé par tests/calendar.test.mjs.
 */

export const CALENDAR_MONTHS = [
  "janvier",
  "février",
  "mars",
  "avril",
  "mai",
  "juin",
  "juillet",
  "août",
  "septembre",
  "octobre",
  "novembre",
  "décembre",
] as const;

export const CALENDAR_MONTHS_SHORT = [
  "janv.",
  "févr.",
  "mars",
  "avr.",
  "mai",
  "juin",
  "juil.",
  "août",
  "sept.",
  "oct.",
  "nov.",
  "déc.",
] as const;

/** Semaine française : elle commence le lundi. */
export const WEEKDAYS = [
  { short: "L", long: "lundi" },
  { short: "M", long: "mardi" },
  { short: "M", long: "mercredi" },
  { short: "J", long: "jeudi" },
  { short: "V", long: "vendredi" },
  { short: "S", long: "samedi" },
  { short: "D", long: "dimanche" },
] as const;

export interface YearMonth {
  year: number;
  /** De 1 à 12. */
  month: number;
}

/** Années proposées quand aucune borne ne les limite. */
const YEAR_MIN = 2000;
const YEAR_MAX = 2099;

const pad = (n: number) => String(n).padStart(2, "0");

export function isoDate(year: number, month: number, day: number): string {
  return `${String(year).padStart(4, "0")}-${pad(month)}-${pad(day)}`;
}

/** Date réelle au format AAAA-MM-JJ, découpée ; toute autre valeur (30 février compris) : null. */
export function parseIsoDate(value: string | null | undefined): (YearMonth & { day: number }) | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value ?? "");
  if (!match) return null;
  const [year, month, day] = [Number(match[1]), Number(match[2]), Number(match[3])];
  if (month < 1 || month > 12 || day < 1 || day > daysInMonth(year, month)) return null;
  return { year, month, day };
}

export function daysInMonth(year: number, month: number): number {
  return new Date(Date.UTC(year, month, 0)).getUTCDate();
}

/** Rang du jour dans la semaine française : 0 pour lundi, 6 pour dimanche. */
export function weekdayIndex(year: number, month: number, day: number): number {
  return (new Date(Date.UTC(year, month - 1, day)).getUTCDay() + 6) % 7;
}

export function addMonths({ year, month }: YearMonth, delta: number): YearMonth {
  const total = year * 12 + (month - 1) + delta;
  return { year: Math.floor(total / 12), month: (((total % 12) + 12) % 12) + 1 };
}

/** Semaines du mois : 7 cases par semaine, `null` hors du mois. */
export function monthWeeks({ year, month }: YearMonth): (string | null)[][] {
  const cells: (string | null)[] = Array.from({ length: weekdayIndex(year, month, 1) }, () => null);
  for (let day = 1; day <= daysInMonth(year, month); day++) cells.push(isoDate(year, month, day));
  while (cells.length % 7 !== 0) cells.push(null);
  const weeks: (string | null)[][] = [];
  for (let i = 0; i < cells.length; i += 7) weeks.push(cells.slice(i, i + 7));
  return weeks;
}

/** Bornes comprises ; une borne absente ne limite rien. Les dates AAAA-MM-JJ se comparent comme du texte. */
export function isDateAllowed(date: string, min?: string | null, max?: string | null): boolean {
  return (!min || date >= min) && (!max || date <= max);
}

/** Le mois contient au moins un jour permis. */
export function isMonthAllowed({ year, month }: YearMonth, min?: string | null, max?: string | null): boolean {
  if (year < YEAR_MIN || year > YEAR_MAX) return false;
  const first = isoDate(year, month, 1);
  const last = isoDate(year, month, daysInMonth(year, month));
  return (!min || last >= min) && (!max || first <= max);
}

export function isYearAllowed(year: number, min?: string | null, max?: string | null): boolean {
  if (year < YEAR_MIN || year > YEAR_MAX) return false;
  return (!min || isoDate(year, 12, 31) >= min) && (!max || isoDate(year, 1, 1) <= max);
}

/** Mois affiché à l'ouverture : celui de la date choisie, sinon celui d'aujourd'hui, ramené dans les bornes. */
export function initialMonth(selected: string | null, today: string, min?: string | null, max?: string | null): YearMonth {
  const chosen = parseIsoDate(selected) ?? parseIsoDate(today);
  const month = chosen ? { year: chosen.year, month: chosen.month } : { year: YEAR_MIN, month: 1 };
  if (isMonthAllowed(month, min, max)) return month;
  const bound = parseIsoDate(min && isoDate(month.year, month.month, 1) < min ? min : (max ?? min));
  return bound ? { year: bound.year, month: bound.month } : month;
}

/** Date du téléphone (et non la date UTC, qui peut être celle de la veille ou du lendemain). */
export function localToday(now: Date = new Date()): string {
  return isoDate(now.getFullYear(), now.getMonth() + 1, now.getDate());
}

/** Lendemain d'une date AAAA-MM-JJ (borne « strictement après »). */
export function nextDay(date: string): string {
  const parsed = parseIsoDate(date);
  if (!parsed) return date;
  if (parsed.day < daysInMonth(parsed.year, parsed.month)) return isoDate(parsed.year, parsed.month, parsed.day + 1);
  const next = addMonths(parsed, 1);
  return isoDate(next.year, next.month, 1);
}

/** La plus tardive des bornes connues. */
export function latestDate(...dates: (string | null | undefined)[]): string | null {
  return dates.reduce<string | null>((latest, date) => (date && (!latest || date > latest) ? date : latest), null);
}

const dayNumber = (day: number) => (day === 1 ? "1er" : String(day));

/** « 23 novembre 2026 », « 1er décembre 2026 » : date choisie, affichée dans le champ. */
export function longDate(date: string | null | undefined): string {
  const parsed = parseIsoDate(date);
  return parsed ? `${dayNumber(parsed.day)} ${CALENDAR_MONTHS[parsed.month - 1]} ${parsed.year}` : "";
}

/** « lundi 23 novembre 2026 » : jour annoncé par le lecteur d'écran et rappelé dans le calendrier. */
export function fullDate(date: string | null | undefined): string {
  const parsed = parseIsoDate(date);
  if (!parsed) return "";
  return `${WEEKDAYS[weekdayIndex(parsed.year, parsed.month, parsed.day)]?.long} ${longDate(date)}`;
}

/** « novembre 2026 ». */
export function monthTitle({ year, month }: YearMonth): string {
  return `${CALENDAR_MONTHS[month - 1]} ${year}`;
}

/**
 * Saisie guidée : l'utilisateur ne tape que des chiffres, les barres se placent seules (« 23112026 »
 * donne « 23/11/2026 »). « 5/ » devient « 05/ ». Effacer une barre efface aussi le chiffre qui la
 * précède : la date reste toujours bien formée. Une date collée au format AAAA-MM-JJ est convertie.
 */
export function maskDateInput(next: string, previous = ""): string {
  const pasted = /^\s*(\d{4})-(\d{2})-(\d{2})\s*$/.exec(next);
  if (pasted) return `${pasted[3]}/${pasted[2]}/${pasted[1]}`;

  const deleting = next.length < previous.length;
  const completed = next.replace(/^(\d)[/.\-\s]/, "0$1/").replace(/^(\d{2})\/(\d)[/.\-\s]/, "$1/0$2/");
  let digits = completed.replace(/\D/g, "").slice(0, 8);
  if (deleting && previous.endsWith("/") && next === previous.slice(0, -1)) digits = digits.slice(0, -1);

  let text = digits.slice(0, 2);
  if (digits.length > 2 || (digits.length === 2 && !deleting)) text += `/${digits.slice(2, 4)}`;
  if (digits.length > 4 || (digits.length === 4 && !deleting)) text += `/${digits.slice(4)}`;
  return text;
}
