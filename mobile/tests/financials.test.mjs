// Statistiques financières du tableau de bord Société (lot M4) : parité avec
// src/lib/utils/realizedSales.ts du Web (importé tel quel, non modifié). Exécution : npm test.
// Les commandes ci-dessous sont des entrées de calcul construites par le test ; aucune n'est affichée.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

import {
  DEFAULT_FINANCIAL_PERIOD,
  FINANCIAL_PERIOD_OPTIONS,
  calculateFinancialMetrics,
  getDateBounds,
  ordersCountLabel,
} from "../src/domain/financials.ts";

// Module du Web chargé par un chemin calculé : `tsc` (allowJs, sans `include`) ne le suit pas, et ne
// vérifie donc pas ce fichier du Web avec les options plus strictes du mobile (noUncheckedIndexedAccess),
// qu'il ne respecte pas. Node charge exactement le même module qu'un import statique.
const web = await import(new URL("../../src/lib/utils/realizedSales.ts", import.meta.url).href);

const now = new Date();
const day = 24 * 60 * 60 * 1000;
const iso = (offsetDays) => new Date(now.getTime() + offsetDays * day).toISOString();

/** Commandes de calcul : statuts, devises, dates variées (passation et livraison). */
const ORDERS = [
  { status: "pending", total_amount: 100, currency: "USD", created_at: iso(0), delivered_at: null },
  { status: "confirmed", total_amount: 250000, currency: "CDF", created_at: iso(-1), delivered_at: null },
  { status: "cancelled", total_amount: 999, currency: "USD", created_at: iso(0), delivered_at: null },
  { status: "delivered", total_amount: 40.5, currency: "usd", created_at: iso(-40), delivered_at: iso(0) },
  { status: "delivered", total_amount: 12000, currency: "CDF", created_at: iso(-3), delivered_at: iso(-2) },
  { status: "delivered", total_amount: 75, currency: null, created_at: iso(-400), delivered_at: iso(-380) },
  { status: "ready", total_amount: 0.1, currency: "USD", created_at: iso(-6), delivered_at: null },
  { status: "ready", total_amount: 0.2, currency: "USD", created_at: iso(-6), delivered_at: null },
  { status: "delivered", total_amount: 5, currency: "EUR", created_at: iso(-10), delivered_at: iso(-9) },
  { status: "delivered", total_amount: 8, currency: "USD", created_at: iso(-10), delivered_at: null },
];

const toMobile = (o) => ({
  status: o.status,
  totalAmount: o.total_amount,
  currency: o.currency,
  createdAt: o.created_at,
  deliveredAt: o.delivered_at,
});

test("chaque période : mêmes résultats que calculateCompanyFinancialMetrics du Web", () => {
  for (const filter of ["today", "this_week", "this_month", "all", "custom"]) {
    const expected = web.calculateCompanyFinancialMetrics(ORDERS, filter);
    const actual = calculateFinancialMetrics(ORDERS.map(toMobile), filter);
    assert.deepEqual(actual, expected, filter);
  }
  const start = iso(-15).slice(0, 10);
  const end = iso(-1).slice(0, 10);
  assert.deepEqual(
    calculateFinancialMetrics(ORDERS.map(toMobile), "custom", start, end),
    web.calculateCompanyFinancialMetrics(ORDERS, "custom", start, end)
  );
});

test("bornes et libellés des périodes identiques au Web", () => {
  for (const filter of ["today", "this_week", "this_month", "all", "custom"]) {
    const a = getDateBounds(filter);
    const b = web.getDateBounds(filter);
    assert.equal(a.label, b.label, filter);
    assert.equal(a.start?.getTime() ?? null, b.start?.getTime() ?? null, filter);
    assert.equal(a.end?.getTime() ?? null, b.end?.getTime() ?? null, filter);
  }
});

test("CDF et USD jamais additionnés, annulées exclues, ventes livrées selon la date de livraison", () => {
  const metrics = calculateFinancialMetrics(ORDERS.map(toMobile), "all");
  assert.ok("CDF" in metrics.orderValue.byCurrency && "USD" in metrics.orderValue.byCurrency);
  assert.equal(metrics.orderValue.byCurrency.CDF.amount, 262000);
  assert.equal(metrics.orderValue.byCurrency.USD.amount, 223.8, "annulée exclue, arrondi au centime");
  assert.equal(metrics.deliveredSales.byCurrency.USD.count, 2, "livrée sans date de livraison non comptée");
  assert.equal(metrics.deliveredSales.byCurrency.CDF.amount, 12000);
  const empty = calculateFinancialMetrics([], "this_month");
  assert.deepEqual(
    [empty.orderValue.byCurrency.CDF.amount, empty.orderValue.byCurrency.USD.amount, empty.deliveredSales.totalOrdersCount],
    [0, 0, 0],
    "période sans commande : zéros exacts, calculés sur une lecture réussie"
  );
});

test("périodes proposées : celles du Web, « Ce mois » à l'ouverture", () => {
  assert.deepEqual(
    FINANCIAL_PERIOD_OPTIONS.map((o) => o.label),
    ["Aujourd'hui", "Cette semaine", "Ce mois", "Historique complet", "Personnalisé"]
  );
  // « Personnalisé » (deux dates) : présent sur le Web depuis l'origine, repris par l'ADR-110.
  const web = readFileSync(new URL("../../src/components/company/dashboard/CompanyFinancialMetrics.tsx", import.meta.url), "utf8");
  for (const { label } of FINANCIAL_PERIOD_OPTIONS) assert.ok(web.includes(`label: "${label}"`), label);
  assert.equal(DEFAULT_FINANCIAL_PERIOD, "this_month");
  assert.equal(ordersCountLabel(1, "passée"), "commande passée");
  assert.equal(ordersCountLabel(0, "réceptionnée"), "commande réceptionnée");
  assert.equal(ordersCountLabel(3, "réceptionnée"), "commandes réceptionnées");
});
