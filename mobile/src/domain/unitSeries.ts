/**
 * Séries et répartitions de quantités, une par unité : copie des fonctions de
 * src/lib/utils/unitSeries.ts du Web (non modifié) employées par les graphiques du tableau de bord.
 *
 * BR-FIN-04 : des quantités d'unités différentes ne sont JAMAIS additionnées ni converties, et chaque
 * pourcentage se calcule à l'intérieur d'une unité. Une unité absente forme son propre groupe.
 *
 * Module pur : tests/unit-series.test.mjs compare chaque résultat à celui du module du Web.
 */

export const UNKNOWN_UNIT_LABEL = "unité non précisée";

type QuantityInput = number | string | null | undefined;
type UnitInput = string | null | undefined;

export function normalizeUnit(unit: UnitInput): string {
  return (unit ?? "").trim().toLowerCase();
}

export function unitDisplayLabel(unit: UnitInput): string {
  return (unit ?? "").trim() || UNKNOWN_UNIT_LABEL;
}

const roundQuantity = (value: number) => Math.round(value * 1000) / 1000;

function toFiniteQuantity(value: QuantityInput): number | null {
  if (value === null || value === undefined || value === "") return null;
  const n = Number(value);
  return Number.isFinite(n) ? n : null;
}

const compareLabels = (a: string, b: string) => a.localeCompare(b, "fr", { sensitivity: "base" });

export interface UnitTotal {
  unitKey: string;
  unitLabel: string;
  total: number;
  count: number;
}

function sortUnitTotals<T extends { unitLabel: string; count: number }>(list: T[]): T[] {
  return list.sort((a, b) => b.count - a.count || compareLabels(a.unitLabel, b.unitLabel));
}

// ─── Pourcentages ────────────────────────────────────────────────────────────

/** Pourcentages entiers dont la somme vaut 100 (plus fort reste) si le total est positif ; sinon 0. */
export function percentagesSummingTo100(values: readonly number[]): number[] {
  const safe = values.map((v) => (Number.isFinite(v) && v > 0 ? v : 0));
  const total = safe.reduce((acc, v) => acc + v, 0);
  if (total <= 0) return safe.map(() => 0);
  const raw = safe.map((v) => (v / total) * 100);
  const floored = raw.map((r) => Math.floor(r));
  let remaining = 100 - floored.reduce((acc, v) => acc + v, 0);
  const order = raw
    .map((r, index) => ({ index, fraction: r - Math.floor(r) }))
    .sort((a, b) => b.fraction - a.fraction || a.index - b.index);
  for (const { index } of order) {
    if (remaining <= 0) break;
    floored[index] = (floored[index] ?? 0) + 1;
    remaining -= 1;
  }
  return floored;
}

// ─── Séries mensuelles ───────────────────────────────────────────────────────

/** Agrégat mensuel rendu par la base (company_demand_trend) : `weight` demandes dans ce point. */
export interface UnitTrendPoint {
  /** Mois « AAAA-MM », déjà calculé dans le fuseau de la société. */
  monthKey: string;
  weight?: number;
  quantity: QuantityInput;
  unit: UnitInput;
}

export interface MonthlyUnitSeries {
  unitKey: string;
  unitLabel: string;
  values: number[];
  counts: number[];
  total: number;
  count: number;
}

const MONTH_KEY = /^\d{4}-\d{2}$/;

function pointWeight(weight: number | undefined): number {
  return typeof weight === "number" && Number.isFinite(weight) && weight > 0 ? Math.round(weight) : 1;
}

/** Les `count` derniers mois jusqu'au mois de `isoDate` (AAAA-MM-JJ) inclus, sans calcul de fuseau. */
export function lastMonthKeysUntil(isoDate: string, count: number): string[] {
  const match = /^(\d{4})-(\d{2})-\d{2}$/.exec(isoDate);
  if (!match) return [];
  const base = Number(match[1]) * 12 + Number(match[2]) - 1;
  const keys: string[] = [];
  for (let i = count - 1; i >= 0; i--) {
    const total = base - i;
    keys.push(`${Math.floor(total / 12)}-${String((total % 12) + 1).padStart(2, "0")}`);
  }
  return keys;
}

/** Une série mensuelle par unité ; les points hors fenêtre sont ignorés. */
export function buildMonthlySeriesByUnit(
  points: readonly UnitTrendPoint[],
  monthKeys: readonly string[]
): MonthlyUnitSeries[] {
  const map = new Map<string, MonthlyUnitSeries>();
  for (const point of points) {
    if (!MONTH_KEY.test(point.monthKey)) continue;
    const month = monthKeys.indexOf(point.monthKey);
    if (month < 0) continue;
    const weight = pointWeight(point.weight);
    const unitKey = normalizeUnit(point.unit);
    const series = map.get(unitKey) ?? {
      unitKey,
      unitLabel: unitDisplayLabel(point.unit),
      values: monthKeys.map(() => 0),
      counts: monthKeys.map(() => 0),
      total: 0,
      count: 0,
    };
    const quantity = toFiniteQuantity(point.quantity) ?? 0;
    series.values[month] = roundQuantity((series.values[month] ?? 0) + quantity);
    series.counts[month] = (series.counts[month] ?? 0) + weight;
    series.total = roundQuantity(series.total + quantity);
    series.count += weight;
    map.set(unitKey, series);
  }
  return sortUnitTotals(Array.from(map.values()));
}

/** Nombre de demandes par mois, toutes unités confondues (un décompte, pas un volume). */
export function countByMonth(
  points: readonly Pick<UnitTrendPoint, "monthKey" | "weight">[],
  monthKeys: readonly string[]
): number[] {
  const counts = monthKeys.map(() => 0);
  for (const point of points) {
    if (!MONTH_KEY.test(point.monthKey)) continue;
    const month = monthKeys.indexOf(point.monthKey);
    if (month >= 0) counts[month] = (counts[month] ?? 0) + pointWeight(point.weight);
  }
  return counts;
}

// ─── Répartition par province et par unité ───────────────────────────────────

export interface ProvinceUnitRow {
  provinceId: string;
  provinceName: string;
  quantity: QuantityInput;
  unit: UnitInput;
}

export interface ProvinceUnitShare {
  unitKey: string;
  unitLabel: string;
  quantity: number;
  demandsCount: number;
  /** Part de la province dans le total de CETTE unité (somme = 100 par unité). */
  percentage: number;
}

export interface ProvinceUnitBreakdown {
  provinceId: string;
  provinceName: string;
  demandsCount: number;
  units: ProvinceUnitShare[];
}

export interface ProvinceBreakdownResult {
  provinces: ProvinceUnitBreakdown[];
  unitTotals: UnitTotal[];
}

/** Ventile des demandes par (province, unité) ; provinces classées par nombre de demandes, puis par nom. */
export function buildProvinceBreakdownByUnit(rows: readonly ProvinceUnitRow[]): ProvinceBreakdownResult {
  type Acc = {
    provinceId: string;
    provinceName: string;
    demandsCount: number;
    units: Map<string, { unitLabel: string; quantity: number; demandsCount: number }>;
  };
  const provinces = new Map<string, Acc>();
  const totals = new Map<string, UnitTotal>();

  for (const row of rows) {
    const quantity = toFiniteQuantity(row.quantity) ?? 0;
    const unitKey = normalizeUnit(row.unit);
    const unitLabel = unitDisplayLabel(row.unit);
    const province: Acc = provinces.get(row.provinceId) ?? {
      provinceId: row.provinceId,
      provinceName: row.provinceName,
      demandsCount: 0,
      units: new Map(),
    };
    province.demandsCount += 1;
    const share = province.units.get(unitKey) ?? { unitLabel, quantity: 0, demandsCount: 0 };
    share.quantity = roundQuantity(share.quantity + quantity);
    share.demandsCount += 1;
    province.units.set(unitKey, share);
    provinces.set(row.provinceId, province);

    const total = totals.get(unitKey) ?? { unitKey, unitLabel, total: 0, count: 0 };
    total.total = roundQuantity(total.total + quantity);
    total.count += 1;
    totals.set(unitKey, total);
  }

  const unitTotals = sortUnitTotals(Array.from(totals.values()));
  const unitOrder = new Map(unitTotals.map((u, i) => [u.unitKey, i]));
  const sorted = Array.from(provinces.values()).sort(
    (a, b) => b.demandsCount - a.demandsCount || compareLabels(a.provinceName, b.provinceName)
  );

  const percentages = new Map<string, number>();
  const key = (provinceId: string, unitKey: string) => `${provinceId}|${unitKey}`;
  for (const unit of unitTotals) {
    const holders = sorted.filter((p) => p.units.has(unit.unitKey));
    const shares = percentagesSummingTo100(holders.map((p) => p.units.get(unit.unitKey)?.quantity ?? 0));
    holders.forEach((p, i) => percentages.set(key(p.provinceId, unit.unitKey), shares[i] ?? 0));
  }

  return {
    unitTotals,
    provinces: sorted.map((p) => ({
      provinceId: p.provinceId,
      provinceName: p.provinceName,
      demandsCount: p.demandsCount,
      units: Array.from(p.units.entries())
        .sort(([a], [b]) => (unitOrder.get(a) ?? 0) - (unitOrder.get(b) ?? 0))
        .map(([unitKey, share]) => ({
          unitKey,
          unitLabel: share.unitLabel,
          quantity: share.quantity,
          demandsCount: share.demandsCount,
          percentage: percentages.get(key(p.provinceId, unitKey)) ?? 0,
        })),
    })),
  };
}

/** Provinces portant `unitKey`, par quantité décroissante DANS cette unité, puis par demandes et par nom. */
export function rankProvincesByUnit<T extends { provinceName: string; units: readonly ProvinceUnitShare[] }>(
  provinces: readonly T[],
  unitKey: string
): { province: T; share: ProvinceUnitShare }[] {
  return provinces
    .flatMap((province) => {
      const share = province.units.find((u) => u.unitKey === unitKey);
      return share ? [{ province, share }] : [];
    })
    .sort(
      (a, b) =>
        b.share.quantity - a.share.quantity ||
        b.share.demandsCount - a.share.demandsCount ||
        compareLabels(a.province.provinceName, b.province.provinceName)
    );
}

// ─── Une unité à la fois ─────────────────────────────────────────────────────

/** Unité affichée : celle choisie si elle existe encore, sinon la première de la liste. */
export function resolveSelectedUnit<T extends { unitKey: string }>(units: readonly T[], selectedKey: string | null): T | null {
  return units.find((u) => u.unitKey === selectedKey) ?? units[0] ?? null;
}

export interface AxisScale {
  ticks: number[];
  max: number;
}

/** Échelle à graduations rondes (1, 2 ou 5 × 10^n) pour une seule série, donc une seule unité. */
export function niceAxisScale(maxValue: number, options: { integerOnly?: boolean } = {}): AxisScale {
  const safeMax = Number.isFinite(maxValue) && maxValue > 0 ? maxValue : 0;
  const minStep = options.integerOnly || safeMax === 0 ? 1 : 0.01;
  const rough = Math.max(safeMax / 4, minStep);
  const magnitude = 10 ** Math.floor(Math.log10(rough));
  const multiplier = [1, 2, 5, 10].find((m) => m * magnitude >= rough) ?? 10;
  const step = multiplier * magnitude;
  const segments = Math.max(3, Math.ceil(safeMax / step - 1e-9));
  const ticks = Array.from({ length: segments + 1 }, (_, i) => Number((i * step).toFixed(2)));
  return { ticks, max: ticks[ticks.length - 1] ?? 1 };
}
