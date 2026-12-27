import { useMemo, useState, type ReactNode } from "react";
import { StyleSheet, View } from "react-native";
import { Calendar, CheckCircle2, Clock, Megaphone, Receipt, ShieldCheck, ShoppingBag, Sprout, TrendingUp } from "lucide-react-native";

import { AppText, Card, DateField } from "@/components/ui";
import type { CampaignsStats, DashboardBlock, DemandsStats, OrdersStats, ProductionsStats } from "@/domain/companyDashboard";
import {
  DEFAULT_FINANCIAL_PERIOD,
  FINANCIAL_PERIOD_OPTIONS,
  calculateFinancialMetrics,
  ordersCountLabel,
  type FinancialOrder,
  type FinancialPeriod,
} from "@/domain/financials";
import { parseDateInput } from "@/domain/validation/demand";
import { formatMoney, formatQuantityWithUnit } from "@/lib/format";
import { amber, blue, colors, emerald, forest, gray, radius, spacing } from "@/theme";
import { ChipTabs } from "./ChipTabs";
import { BlockUnavailable } from "./DashboardOverview";

/** « 120 tonnes · 40 caisses » : une valeur par unité, jamais additionnées (formatUnitTotals du Web). */
function formatUnitTotals(totals: Record<string, number>): string | null {
  const entries = Object.entries(totals).filter(([, qty]) => qty !== 0);
  if (entries.length === 0) return null;
  return entries.map(([unit, qty]) => formatQuantityWithUnit(qty, unit)).join(" · ");
}

/** Montants non nuls, CDF puis USD, jamais additionnés (formatCurrencyTotals du Web). */
function formatCurrencyTotals(totals: { CDF: number; USD: number }): string | null {
  const parts = (["CDF", "USD"] as const).filter((c) => totals[c] !== 0).map((c) => formatMoney(totals[c], c));
  return parts.length > 0 ? parts.join(" · ") : null;
}

// ─── Vue d'ensemble ──────────────────────────────────────────────────────────

interface KpiItem {
  label: string;
  value: string;
  highlight?: boolean;
}

function KpiCard({
  title,
  value,
  valueLabel,
  icon,
  accent,
  items,
  footer,
  block,
}: {
  title: string;
  value: number | null;
  valueLabel: string;
  icon: ReactNode;
  accent: string;
  items: KpiItem[];
  footer: string | null;
  block: { ok: boolean };
}) {
  return (
    <Card>
      <View style={styles.kpi}>
        <View style={[styles.kpiAccent, { backgroundColor: accent }]} />
        <View style={styles.kpiHead}>
          <View style={styles.flex}>
            <AppText variant="caption" weight="bold" tone="muted" style={styles.caps}>
              {title}
            </AppText>
            {block.ok && value !== null ? (
              <View style={styles.kpiValue} accessible accessibilityLabel={`${title} : ${value} ${valueLabel}`}>
                <AppText variant="title" weight="bold" style={styles.tabular}>
                  {value}
                </AppText>
                <AppText variant="caption" tone="muted">
                  {valueLabel}
                </AppText>
              </View>
            ) : null}
          </View>
          {icon}
        </View>
        {block.ok ? (
          <>
            {items.map((item) => (
              <View key={item.label} style={styles.kpiRow} accessible accessibilityLabel={`${item.label} : ${item.value}`}>
                <AppText variant="caption" tone="muted" style={styles.flex}>
                  {item.label}
                </AppText>
                <AppText
                  variant="small"
                  weight="semibold"
                  style={[styles.kpiRowValue, item.highlight ? { color: amber[800] } : null]}
                >
                  {item.value}
                </AppText>
              </View>
            ))}
            {footer ? (
              <AppText variant="caption" tone="muted" style={styles.kpiFooter}>
                {footer}
              </AppText>
            ) : null}
          </>
        ) : (
          <BlockUnavailable title="Données indisponibles" />
        )}
      </View>
    </Card>
  );
}

/** « Vue d'ensemble » (CompanyOverviewMetrics du Web) : quatre compteurs, chacun avec sa propre panne. */
export function OverviewMetrics({
  productions,
  demands,
  campaigns,
  orders,
}: {
  productions: DashboardBlock<ProductionsStats>;
  demands: DashboardBlock<DemandsStats>;
  campaigns: DashboardBlock<CampaignsStats>;
  orders: DashboardBlock<OrdersStats>;
}) {
  const demanded = demands.ok ? formatUnitTotals(demands.data.demandedByUnit) : null;
  const reserved = campaigns.ok ? formatUnitTotals(campaigns.data.reservedByUnit) : null;
  const available = campaigns.ok ? formatUnitTotals(campaigns.data.availableByUnit) : null;
  const revenue = orders.ok ? formatCurrencyTotals(orders.data.revenueByCurrency) : null;

  return (
    <View style={styles.group}>
      <View style={styles.groupHead}>
        <AppText variant="lead" weight="bold" accessibilityRole="header">
          Vue d'ensemble
        </AppText>
        <AppText variant="caption" tone="muted">
          Mis à jour en temps réel
        </AppText>
      </View>
      <KpiCard
        title="Productions"
        value={productions.ok ? productions.data.total : null}
        valueLabel="cycle(s)"
        icon={<Sprout size={20} color={forest[700]} />}
        accent={forest[600]}
        block={productions}
        items={
          productions.ok
            ? [
                { label: "En culture", value: String(productions.data.growing) },
                { label: "Récoltées", value: String(productions.data.harvested) },
              ]
            : []
        }
        footer="Volume déclaré — hors réservations"
      />
      <KpiCard
        title="Demandes reçues"
        value={demands.ok ? demands.data.totalActive : null}
        valueLabel="active(s)"
        icon={<TrendingUp size={20} color={amber[700]} />}
        accent={amber[500]}
        block={demands}
        items={
          demands.ok
            ? [
                {
                  label: "Sans proposition",
                  value: String(demands.data.needingResponse),
                  highlight: demands.data.needingResponse > 0,
                },
                { label: "Volume exprimé", value: demanded ?? "Aucun volume" },
              ]
            : []
        }
        footer="Intentions d'achat des revendeurs"
      />
      <KpiCard
        title="Campagnes actives"
        value={campaigns.ok ? campaigns.data.activeCount : null}
        valueLabel="en cours"
        icon={<Megaphone size={20} color={forest[700]} />}
        accent={forest[700]}
        block={campaigns}
        items={
          campaigns.ok
            ? [
                { label: "Réservé par les revendeurs", value: reserved ?? "Aucune réservation", highlight: reserved !== null },
                {
                  label: "Encore disponible",
                  value: available ?? (campaigns.data.activeCount > 0 ? "Complet" : "Aucune campagne active"),
                },
              ]
            : []
        }
        footer={campaigns.ok ? `${campaigns.data.totalCount} campagne(s) au total` : null}
      />
      <KpiCard
        title="Commandes reçues"
        value={orders.ok ? orders.data.total : null}
        valueLabel="au total"
        icon={<ShoppingBag size={20} color={blue[700]} />}
        accent={blue[700]}
        block={orders}
        items={
          orders.ok
            ? [
                { label: "À traiter", value: String(orders.data.toProcess), highlight: orders.data.toProcess > 0 },
                { label: "Livrées", value: String(orders.data.delivered) },
              ]
            : []
        }
        footer={`Engagement total : ${revenue ?? "aucun engagement en cours"}`}
      />
    </View>
  );
}

// ─── Statistiques financières ────────────────────────────────────────────────

/**
 * « Statistiques Financières & Commandes » (CompanyFinancialMetrics du Web) : période choisie,
 * valeur des commandes (date de passation) et ventes livrées (date de livraison confirmée), CDF et
 * USD toujours séparés (BR-FIN-10 à 12). Si la lecture a échoué, aucun total n'est affiché.
 */
export function FinancialMetrics({ orders }: { orders: DashboardBlock<FinancialOrder[]> }) {
  const [period, setPeriod] = useState<FinancialPeriod>(DEFAULT_FINANCIAL_PERIOD);
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const list = orders.ok ? orders.data : null;
  const start = isoOrUndefined(from);
  const end = isoOrUndefined(to);
  const metrics = useMemo(() => (list ? calculateFinancialMetrics(list, period, start, end) : null), [list, period, start, end]);

  return (
    <View style={styles.group}>
      <View style={styles.groupHead}>
        <View style={styles.titleRow}>
          <AppText variant="lead" weight="bold" accessibilityRole="header">
            Statistiques Financières & Commandes
          </AppText>
          <View style={styles.realData}>
            <ShieldCheck size={12} color={forest[700]} />
            <AppText variant="caption" weight="bold" style={{ color: forest[800] }}>
              Données Réelles
            </AppText>
          </View>
        </View>
        {metrics ? (
          <View style={styles.periodLine}>
            <Calendar size={14} color={gray[400]} />
            <AppText variant="caption" tone="muted">
              Période : {metrics.period.label}
            </AppText>
          </View>
        ) : null}
      </View>

      <ChipTabs<FinancialPeriod>
        label="Période des statistiques"
        tabs={FINANCIAL_PERIOD_OPTIONS}
        selected={period}
        onSelect={setPeriod}
      />
      {period === "custom" ? (
        <View style={styles.customPeriod}>
          <DateField label="Du" value={from} onChangeText={setFrom} max={end} />
          <DateField label="Au" value={to} onChangeText={setTo} min={start} />
        </View>
      ) : null}

      {!metrics ? (
        <View style={styles.financialError} accessibilityRole="summary">
          <AppText variant="small" weight="bold" style={{ color: amber[900] }}>
            Statistiques financières temporairement indisponibles
          </AppText>
          <AppText variant="caption" style={{ color: amber[800] }}>
            Une anomalie s'est produite lors de la synchronisation de l'historique complet des commandes. Afin de garantir la
            rigueur de vos comptes, aucun total approximatif n'est affiché.
          </AppText>
        </View>
      ) : (
        <>
          <MoneyCard
            kicker="Engagements Enregistrés"
            title="Valeur des Commandes"
            icon={<Receipt size={20} color={forest[700]} />}
            accent={forest[700]}
            count={metrics.orderValue.totalOrdersCount}
            countLabel={ordersCountLabel(metrics.orderValue.totalOrdersCount, "passée")}
            cdf={metrics.orderValue.byCurrency.CDF?.amount ?? 0}
            usd={metrics.orderValue.byCurrency.USD?.amount ?? 0}
            cdfLabel="Total Franc Congolais"
            usdLabel="Total Dollar US"
            footer="Comptabilisé selon la date de passation de chaque commande sur la période (exclut les commandes annulées)."
            footerIcon={<Clock size={14} color={gray[400]} />}
          />
          <MoneyCard
            kicker="Confirmations Officielles"
            title="Ventes Livrées"
            icon={<CheckCircle2 size={20} color={emerald[600]} />}
            accent={emerald[600]}
            count={metrics.deliveredSales.totalOrdersCount}
            countLabel={ordersCountLabel(metrics.deliveredSales.totalOrdersCount, "réceptionnée")}
            cdf={metrics.deliveredSales.byCurrency.CDF?.amount ?? 0}
            usd={metrics.deliveredSales.byCurrency.USD?.amount ?? 0}
            cdfLabel="Livrées Franc Congolais"
            usdLabel="Livrées Dollar US"
            footer="Comptabilisé selon la date de livraison confirmée. Exclut commandes en attente, confirmées, prêtes ou annulées. Aucun encaissement en ligne."
            footerIcon={<ShieldCheck size={14} color={gray[400]} />}
          />
        </>
      )}
    </View>
  );
}

/** Date choisie au format AAAA-MM-JJ ; aucune borne si le champ est vide. */
function isoOrUndefined(text: string): string | undefined {
  const parsed = parseDateInput(text);
  return parsed.ok ? (parsed.value ?? undefined) : undefined;
}

function MoneyCard({
  kicker,
  title,
  icon,
  accent,
  count,
  countLabel,
  cdf,
  usd,
  cdfLabel,
  usdLabel,
  footer,
  footerIcon,
}: {
  kicker: string;
  title: string;
  icon: ReactNode;
  accent: string;
  count: number;
  countLabel: string;
  cdf: number;
  usd: number;
  cdfLabel: string;
  usdLabel: string;
  footer: string;
  footerIcon: ReactNode;
}) {
  return (
    <Card>
      <View style={styles.kpi}>
        <View style={[styles.kpiAccent, { backgroundColor: accent }]} />
        <View style={styles.kpiHead}>
          <View style={styles.flex}>
            <AppText variant="caption" weight="bold" tone="muted" style={styles.caps}>
              {kicker}
            </AppText>
            <AppText variant="label">{title}</AppText>
          </View>
          {icon}
        </View>
        <View style={styles.kpiValue} accessible accessibilityLabel={`${count} ${countLabel}`}>
          <AppText variant="title" weight="bold" style={styles.tabular}>
            {count.toLocaleString("fr-FR")}
          </AppText>
          <AppText variant="caption" tone="muted">
            {countLabel}
          </AppText>
        </View>
        <CurrencyRow code="CDF" label={cdfLabel} amount={formatMoney(cdf, "CDF")} strong />
        <CurrencyRow code="USD" label={usdLabel} amount={formatMoney(usd, "USD")} />
        <View style={styles.moneyFooter}>
          {footerIcon}
          <AppText variant="caption" tone="muted" style={styles.flex}>
            {footer}
          </AppText>
        </View>
      </View>
    </Card>
  );
}

function CurrencyRow({ code, label, amount, strong = false }: { code: string; label: string; amount: string; strong?: boolean }) {
  return (
    <View style={[styles.currency, strong ? styles.currencyStrong : null]} accessible accessibilityLabel={`${label} : ${amount}`}>
      <View style={[styles.code, { backgroundColor: strong ? forest[900] : gray[800] }]}>
        <AppText variant="caption" weight="bold" style={{ color: colors.onDark }}>
          {code}
        </AppText>
      </View>
      <AppText variant="caption" weight="semibold" tone="secondary" style={styles.flex} numberOfLines={2}>
        {label}
      </AppText>
      <AppText variant="small" weight="bold" style={[styles.tabular, { color: strong ? forest[950] : gray[900] }]}>
        {amount}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  caps: { textTransform: "uppercase", letterSpacing: 0.6 },
  tabular: { fontVariant: ["tabular-nums"] },
  group: { gap: spacing.md },
  groupHead: { gap: spacing.xs },
  titleRow: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", columnGap: spacing.sm, rowGap: spacing.xs },
  realData: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: spacing.sm,
    paddingVertical: 2,
    borderRadius: radius.full,
    borderWidth: 1,
    borderColor: forest[200],
    backgroundColor: forest[50],
  },
  customPeriod: { gap: spacing.md },
  periodLine: { flexDirection: "row", alignItems: "center", gap: 6 },
  kpi: { gap: spacing.sm },
  kpiAccent: { height: 3, borderRadius: radius.full, marginBottom: spacing.xs },
  kpiHead: { flexDirection: "row", alignItems: "flex-start", gap: spacing.md },
  kpiValue: { flexDirection: "row", alignItems: "baseline", gap: spacing.sm },
  kpiRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    paddingVertical: 6,
    borderTopWidth: 1,
    borderTopColor: gray[100],
  },
  kpiRowValue: { flexShrink: 1, textAlign: "right", color: colors.text },
  kpiFooter: { paddingTop: spacing.xs },
  financialError: {
    gap: spacing.xs,
    padding: spacing.lg,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: amber[200],
    backgroundColor: amber[50],
  },
  currency: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    padding: spacing.md,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: gray[100],
    backgroundColor: gray[50],
  },
  currencyStrong: { borderColor: forest[100], backgroundColor: forest[50] },
  code: { paddingHorizontal: 6, paddingVertical: 1, borderRadius: radius.xs },
  moneyFooter: {
    flexDirection: "row",
    gap: 6,
    paddingTop: spacing.sm,
    borderTopWidth: 1,
    borderTopColor: gray[100],
  },
});
