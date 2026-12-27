/**
 * Blocs du tableau de bord Société repris du Web au chantier de modernisation (ADR-110) : tendance des
 * demandes (CompanyDemandTrendChart), demandes par région (CompanyDemandGeoChart), activité récente
 * (CompanyRecentActivity) et avantages. Données réelles seulement ; une lecture en échec donne
 * « indisponible », jamais zéro ni « aucune demande ».
 *
 * Module pur : tests/company-insights.test.mjs compare textes et calculs à ceux du Web.
 */
import { formatQuantityWithUnit } from "@/lib/format";
import {
  buildMonthlySeriesByUnit,
  countByMonth,
  niceAxisScale,
  resolveSelectedUnit,
  type AxisScale,
  type MonthlyUnitSeries,
  type ProvinceUnitShare,
  type UnitTotal,
} from "./unitSeries";

// ─── Tendance des demandes ───────────────────────────────────────────────────

/** Une ligne de company_demand_trend (migration 050) : aucune demande individuelle. */
export interface DemandTrendPoint {
  /** « AAAA-MM », mois local de la société. */
  monthKey: string;
  quantity: number;
  /** Nombre de demandes agrégées dans ce point. */
  count: number;
  unit: string;
  productId: string;
  productName: string;
}

export type TrendPerimeter = "actives" | "historique";
export type TrendMode = "volume" | "count";

export interface DemandTrend {
  /** Les 6 mois de l'axe, dans le fuseau de la société. */
  monthKeys: string[];
  actives: DemandTrendPoint[];
  historique: DemandTrendPoint[];
}

export const TREND_MONTHS = 6;

export const TREND_TEXTS = {
  title: "Évolution de la demande exprimée",
  badge: "Marché et votre société",
  descriptions: {
    actives:
      "Demandes encore ouvertes, dont la période souhaitée n'est pas dépassée, exprimées sur les 6 derniers mois : marché général, demandes adressées à votre société et demandes sur vos productions.",
    historique:
      "Toutes les demandes exprimées sur les 6 derniers mois, quel que soit leur statut (ouvertes, converties en commande, annulées…), dans le même périmètre.",
  },
  empty: {
    actives: {
      title: "Aucune demande ouverte sur la période",
      description:
        "Aucune demande encore ouverte n'a été exprimée sur les 6 derniers mois. L'onglet « Historique » montre aussi les demandes clôturées.",
    },
    historique: {
      title: "Aucune demande exprimée sur la période",
      description:
        "Les demandes des revendeurs du marché et celles adressées à votre société s'afficheront ici, mois par mois.",
    },
  },
  oneUnit: "Une unité à la fois : les quantités ne sont ni converties ni additionnées entre unités.",
  total: "Total cumulé sur 6 mois",
  hint: "Touchez un mois pour voir le détail",
} as const;

/** Bloc graphique dont la lecture a échoué (Web : DataUnavailableNotice). */
export const CHART_UNAVAILABLE = {
  title: "Graphique temporairement indisponible",
  description: "Les demandes n'ont pas pu être chargées. Cela ne signifie pas qu'il n'y en a aucune.",
} as const;

export const TREND_PERIMETER_OPTIONS: readonly { value: TrendPerimeter; label: string }[] = [
  { value: "actives", label: "Demandes actives" },
  { value: "historique", label: "Historique" },
];

export const TREND_MODE_OPTIONS: readonly { value: TrendMode; label: string }[] = [
  { value: "volume", label: "Volume" },
  { value: "count", label: "Nb demandes" },
];

export const ALL_TREND_PRODUCTS = "all";
export const ALL_TREND_PRODUCTS_LABEL = "Tous les produits";

/** Produits présents dans la fenêtre, pour le filtre (Web : productsMap). */
export function trendProducts(trend: DemandTrend): { id: string; name: string }[] {
  const products = new Map<string, string>();
  for (const point of [...trend.actives, ...trend.historique]) {
    if (point.productId && !products.has(point.productId)) products.set(point.productId, point.productName);
  }
  return Array.from(products, ([id, name]) => ({ id, name }));
}

export interface TrendView {
  monthKeys: string[];
  /** Une série par unité présente dans la sélection. */
  series: MonthlyUnitSeries[];
  /** Série affichée en mode « Volume » ; `null` en mode « Nb demandes ». */
  selected: MonthlyUnitSeries | null;
  counts: number[];
  /** Valeurs tracées (volume de l'unité choisie, ou nombre de demandes). */
  values: number[];
  scale: AxisScale;
  totalCount: number;
}

export function buildTrendView(
  trend: DemandTrend,
  choice: { perimeter: TrendPerimeter; productId: string; mode: TrendMode; unitKey: string | null }
): TrendView {
  const all = choice.perimeter === "actives" ? trend.actives : trend.historique;
  const points = (choice.productId === ALL_TREND_PRODUCTS ? all : all.filter((p) => p.productId === choice.productId)).map(
    (p) => ({ monthKey: p.monthKey, weight: p.count, quantity: p.quantity, unit: p.unit })
  );
  const series = buildMonthlySeriesByUnit(points, trend.monthKeys);
  const counts = countByMonth(points, trend.monthKeys);
  const selected = choice.mode === "volume" ? resolveSelectedUnit(series, choice.unitKey) : null;
  const values = selected ? selected.values : counts;
  return {
    monthKeys: trend.monthKeys,
    series,
    selected,
    counts,
    values,
    scale: niceAxisScale(Math.max(0, ...values), { integerOnly: selected === null }),
    totalCount: counts.reduce((acc, c) => acc + c, 0),
  };
}

const monthShort = new Intl.DateTimeFormat("fr-FR", { month: "short", timeZone: "UTC" });
const monthLong = new Intl.DateTimeFormat("fr-FR", { month: "long", timeZone: "UTC" });

/** « Déc » ou « Décembre » pour « 2026-12 » (monthLabel du Web). */
export function monthLabel(monthKey: string, format: "short" | "long" = "short"): string {
  const [year = 0, month = 1] = monthKey.split("-").map(Number);
  const label = (format === "short" ? monthShort : monthLong).format(new Date(Date.UTC(year, month - 1, 1)));
  return label.charAt(0).toUpperCase() + label.slice(1).replace(".", "");
}

const plural = (count: number, word: string) => `${count} ${word}${count > 1 ? "s" : ""}`;

/** Détail d'un mois, sous le graphique et pour le lecteur d'écran. */
export function trendMonthDetail(view: TrendView, index: number): { month: string; main: string; lines: string[] } {
  const month = monthLabel(view.monthKeys[index] ?? "", "long");
  const { selected } = view;
  if (selected) {
    return {
      month,
      main: formatQuantityWithUnit(selected.values[index] ?? 0, selected.unitLabel),
      lines: [plural(selected.counts[index] ?? 0, "demande")],
    };
  }
  return {
    month,
    main: plural(view.counts[index] ?? 0, "demande"),
    lines: view.series
      .filter((s) => (s.counts[index] ?? 0) > 0)
      .map((s) => formatQuantityWithUnit(s.values[index] ?? 0, s.unitLabel)),
  };
}

/** Total de la fenêtre : « 120 tonne » pour l'unité choisie, ou « 14 demandes ». */
export function trendTotalText(view: TrendView): string {
  if (!view.selected) return plural(view.totalCount, "demande");
  return view.selected.total === 0 ? "0" : formatQuantityWithUnit(view.selected.total, view.selected.unitLabel);
}

// ─── Demandes par région ─────────────────────────────────────────────────────

export interface RegionDemand {
  id: string;
  productName: string;
  productCategory: string | null;
  quantity: number;
  unit: string;
  createdAt: string;
}

export interface RegionDemands {
  provinceId: string;
  provinceName: string;
  demandsCount: number;
  /** Volumes de la province, un par unité ; chaque part se calcule dans son unité. */
  units: ProvinceUnitShare[];
  demands: RegionDemand[];
}

export interface DemandRegions {
  provinces: RegionDemands[];
  unitTotals: UnitTotal[];
}

export const REGIONS_COLLAPSED = 5;

export const REGIONS_TEXTS = {
  title: "Demandes par région",
  description: "Volume d'achat exprimé selon les bassins de consommation",
  multiUnit: "classement et part dans l'unité choisie, sans conversion",
  emptyTitle: "Aucune demande localisée",
  empty: "Les demandes déclarées par les revendeurs apparaîtront ici ventilées par région.",
  total: "Total marché exprimé",
  sheetEmpty: "Aucun détail disponible pour cette région.",
  provinceMissing: "Province non identifiée",
} as const;

export function regionRankLabel(index: number): string {
  return index === 0 ? "1er" : `${index + 1}e`;
}

/** Largeur d'une barre : la part de la province, au moins 4 % pour rester visible. */
export function regionBarWidth(percentage: number): `${number}%` {
  return `${Math.max(4, Math.min(100, percentage))}%`;
}

// ─── Activité récente ────────────────────────────────────────────────────────

/** Lignes affichées dans « Dernières demandes » et « Dernières commandes ». */
export const RECENT_LIMIT = 4;

export const RECENT_TEXTS = {
  demands: {
    title: "Dernières demandes du marché",
    subtitle: "Demandes exprimées par les revendeurs.",
    emptyTitle: "Aucune demande récente",
    empty: "Les demandes formulées par les revendeurs apparaîtront ici dès leur publication.",
    unavailable: "Demandes récentes indisponibles",
    more: "Analyse territoriale",
  },
  orders: {
    title: "Dernières commandes reçues",
    subtitle: "Engagements fermes passés sur vos campagnes.",
    emptyTitle: "Aucune commande enregistrée",
    empty: "Les commandes réservées par les revendeurs lors de vos campagnes apparaîtront ici.",
    unavailable: "Commandes récentes indisponibles",
    more: "Suivi des commandes",
  },
  unavailable: "Elles n'ont pas pu être chargées. Cela ne signifie pas qu'il n'y en a aucune.",
  seeAll: "Tout voir",
} as const;

// ─── Avantages ───────────────────────────────────────────────────────────────

/**
 * Avantages affichés sur les tableaux de bord : textes existants du Web seulement, aucun ajout.
 * « Pourquoi choisir cette plateforme ? » (components/landing/PlatformBenefits.tsx) ; les avantages
 * propres au type de compte viennent de components/access/accountTypeContent.ts.
 */
export const PLATFORM_BENEFITS = [
  {
    key: "quality",
    title: "Des produits de qualité",
    subtitle: "Fraîcheur & authenticité",
    description: "Productions locales rigoureusement déclarées avec origine, variété et caractéristiques vérifiables.",
  },
  {
    key: "security",
    title: "Des échanges sécurisés",
    subtitle: "Règles claires & fiabilité",
    description:
      "Réservation de stock transactionnelle et validation formelle pour éliminer les litiges et intermédiaires occultes.",
  },
  {
    key: "logistics",
    title: "Une logistique optimisée",
    subtitle: "Circuits fluides",
    // Le Web écrit « du départ champignonnière jusqu'au point de vente » : reprise sans ce mot, qui ne
    // vaut que pour une seule filière.
    description: "Planification des enlèvements et suivi direct du départ jusqu'au point de vente ou dépôt.",
  },
  {
    key: "growth",
    title: "Une croissance partagée",
    subtitle: "Valeur pérenne",
    description:
      "Un écosystème équitable qui rémunère le producteur à sa juste valeur tout en sécurisant la marge des commerçants.",
  },
] as const;

export type PlatformBenefitKey = (typeof PLATFORM_BENEFITS)[number]["key"];
