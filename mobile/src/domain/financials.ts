/**
 * Statistiques financières du tableau de bord Société (lot M4) : copie fidèle de
 * src/lib/utils/realizedSales.ts du Web (getDateBounds, calculateCompanyFinancialMetrics), non modifié.
 *
 * Règles reprises telles quelles (BR-FIN-10 à 12) :
 * - Valeur des commandes : commandes passées pendant la période (`createdAt`), annulées exclues ;
 * - Ventes livrées : commandes au statut `delivered` dont la livraison confirmée (`deliveredAt`) tombe
 *   dans la période ;
 * - CDF et USD toujours calculés et présentés séparément, jamais additionnés ni convertis ;
 * - aucun paiement encaissé : Radiza V1 n'a pas de paiement en ligne.
 *
 * Les montants viennent des commandes réellement lues (une seule lecture légère, comme
 * getCompanyOrdersForFinancials du Web) ; si elle échoue, aucun total n'est affiché.
 *
 * Module pur : tests/financials.test.mjs compare chaque résultat à celui du module du Web.
 */
import type { OrderStatus } from "./status";

export type FinancialPeriod = "today" | "this_week" | "this_month" | "custom" | "all";

/** Périodes proposées, dans l'ordre du Web ; « Personnalisé » ouvre deux dates (ADR-110). */
export const FINANCIAL_PERIOD_OPTIONS: readonly { value: FinancialPeriod; label: string }[] = [
  { value: "today", label: "Aujourd'hui" },
  { value: "this_week", label: "Cette semaine" },
  { value: "this_month", label: "Ce mois" },
  { value: "all", label: "Historique complet" },
  { value: "custom", label: "Personnalisé" },
];

/** Période choisie à l'ouverture, comme le Web. */
export const DEFAULT_FINANCIAL_PERIOD: FinancialPeriod = "this_month";

/** Commande réduite aux champs financiers (getCompanyOrdersForFinancials du Web). */
export interface FinancialOrder {
  status: OrderStatus | string;
  totalAmount: number;
  currency: string | null;
  createdAt: string | null;
  deliveredAt: string | null;
}

export interface CurrencyMetric {
  currency: string;
  amount: number;
  count: number;
}

export interface FinancialPeriodMetrics {
  period: { type: FinancialPeriod; label: string; startDate: string | null; endDate: string | null };
  orderValue: { totalOrdersCount: number; byCurrency: Record<string, CurrencyMetric> };
  deliveredSales: { totalOrdersCount: number; byCurrency: Record<string, CurrencyMetric> };
}

/** Bornes locales et libellé d'une période (getDateBounds du Web). */
export function getDateBounds(
  filter: FinancialPeriod,
  customStart?: string,
  customEnd?: string,
  now: Date = new Date()
): { start: Date | null; end: Date | null; label: string } {
  switch (filter) {
    case "today": {
      const start = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0, 0);
      const end = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59, 999);
      const label = `Aujourd'hui (${new Intl.DateTimeFormat("fr-FR", { day: "numeric", month: "short" }).format(now)})`;
      return { start, end, label };
    }
    case "this_week": {
      const day = now.getDay();
      const diffToMonday = day === 0 ? -6 : 1 - day;
      const monday = new Date(now.getFullYear(), now.getMonth(), now.getDate() + diffToMonday, 0, 0, 0, 0);
      const sunday = new Date(monday.getFullYear(), monday.getMonth(), monday.getDate() + 6, 23, 59, 59, 999);
      const fmt = new Intl.DateTimeFormat("fr-FR", { day: "numeric", month: "short" });
      return { start: monday, end: sunday, label: `Cette semaine (${fmt.format(monday)} – ${fmt.format(sunday)})` };
    }
    case "this_month": {
      const start = new Date(now.getFullYear(), now.getMonth(), 1, 0, 0, 0, 0);
      const end = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59, 999);
      const label = `Ce mois (${new Intl.DateTimeFormat("fr-FR", { month: "long", year: "numeric" }).format(now)})`;
      return { start, end, label };
    }
    case "custom": {
      if (!customStart && !customEnd) return { start: null, end: null, label: "Période personnalisée (complète)" };
      let start: Date | null = null;
      let end: Date | null = null;
      if (customStart) {
        const [y = 0, m = 1, d = 1] = customStart.split("-").map(Number);
        start = new Date(y, m - 1, d, 0, 0, 0, 0);
      }
      if (customEnd) {
        const [y = 0, m = 1, d = 1] = customEnd.split("-").map(Number);
        end = new Date(y, m - 1, d, 23, 59, 59, 999);
      }
      const fmt = new Intl.DateTimeFormat("fr-FR", { day: "numeric", month: "short", year: "numeric" });
      return {
        start,
        end,
        label: `Du ${start ? fmt.format(start) : "Début"} au ${end ? fmt.format(end) : "Aujourd'hui"}`,
      };
    }
    case "all":
    default:
      return { start: null, end: null, label: "Toutes les dates (Historique complet)" };
  }
}

const roundMoney = (value: number) => Math.round(value * 100) / 100;

/** Statistiques d'une période (calculateCompanyFinancialMetrics du Web). */
export function calculateFinancialMetrics(
  orders: readonly FinancialOrder[],
  filter: FinancialPeriod = DEFAULT_FINANCIAL_PERIOD,
  customStart?: string,
  customEnd?: string,
  now: Date = new Date()
): FinancialPeriodMetrics {
  const { start, end, label } = getDateBounds(filter, customStart, customEnd, now);
  const orderValue: Record<string, CurrencyMetric> = {
    CDF: { currency: "CDF", amount: 0, count: 0 },
    USD: { currency: "USD", amount: 0, count: 0 },
  };
  const delivered: Record<string, CurrencyMetric> = {
    CDF: { currency: "CDF", amount: 0, count: 0 },
    USD: { currency: "USD", amount: 0, count: 0 },
  };
  let ordersCount = 0;
  let deliveredCount = 0;

  for (const order of orders) {
    const currency = (order.currency || "USD").toUpperCase();
    const amount = Number(order.totalAmount) || 0;
    const value = (orderValue[currency] ??= { currency, amount: 0, count: 0 });
    const sale = (delivered[currency] ??= { currency, amount: 0, count: 0 });

    if (order.status !== "cancelled" && order.createdAt) {
      const date = new Date(order.createdAt);
      if ((!start || date >= start) && (!end || date <= end)) {
        ordersCount += 1;
        value.count += 1;
        value.amount = roundMoney(value.amount + amount);
      }
    }
    if (order.status === "delivered" && order.deliveredAt) {
      const date = new Date(order.deliveredAt);
      if ((!start || date >= start) && (!end || date <= end)) {
        deliveredCount += 1;
        sale.count += 1;
        sale.amount = roundMoney(sale.amount + amount);
      }
    }
  }

  return {
    period: {
      type: filter,
      label,
      startDate: start ? start.toISOString() : null,
      endDate: end ? end.toISOString() : null,
    },
    orderValue: { totalOrdersCount: ordersCount, byCurrency: orderValue },
    deliveredSales: { totalOrdersCount: deliveredCount, byCurrency: delivered },
  };
}

/** « 3 commandes passées », « 1 commande réceptionnée » (accords du Web). */
export function ordersCountLabel(count: number, kind: "passée" | "réceptionnée"): string {
  const plural = count > 1 ? "s" : "";
  return `commande${plural} ${kind}${plural}`;
}
