import { useCallback, useMemo, useRef, useState } from "react";
import { StyleSheet, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { BarChart3, Building2, Globe2, Inbox, Info, MapPin, Search, Sparkles, TrendingUp, Users } from "lucide-react-native";

import { ChipTabs, MarketDemandCard, announce, failureNotice } from "@/components/company";
import {
  AppText,
  Button,
  DataList,
  ExpandableText,
  FilterBar,
  FilterGroup,
  FilterSheet,
  SearchField,
  StatusNotice,
  confirmAction,
  type ActiveFilter,
} from "@/components/ui";
import { haptics } from "@/haptics";
import {
  ALL,
  MARKET_TEXTS,
  NO_MARKET_FILTERS,
  activeMarketFiltersCount,
  aggregateMatches,
  demandsCountLabel,
  eligibleProductions,
  marketDemandMatches,
  marketStats,
  visibleMarketDemands,
  type MarketAggregate,
  type MarketDemand,
  type MarketFilters,
} from "@/domain/marketDemands";
import { useMarketDemands } from "@/hooks/company";
import { useListMemory } from "@/hooks/useListMemory";
import { useReloadOnFocus } from "@/hooks/useReloadOnFocus";
import { formatQuantityWithUnit } from "@/lib/format";
import { UNEXPECTED_ERROR, type ResourceState } from "@/lib/resource";
import { resultCount } from "@/lib/resultCount";
import { companyRoutes } from "@/navigation/companyRoutes";
import { PreviewBanner } from "@/preview/PreviewBanner";
import type { Result } from "@/services";
import { useServices } from "@/services/useServices";
import { blue, colors, earth, forest, gray, iconSize, radius, spacing } from "@/theme";

const LINE = { one: "ligne", many: "lignes", none: "Aucune" } as const;

type Tab = "general" | "territorial";

type Row = { kind: "demand"; demand: MarketDemand } | { kind: "aggregate"; item: MarketAggregate; index: number };

/**
 * Demandes du marché (MarketDemandsAnalysisView du Web, S-04 du guide) : indicateurs de l'analyse
 * territoriale, onglets « Demandes générales » et « Analyse territoriale », recherche, produits
 * demandés en pastilles et filtres (produit, province de livraison) retrouvés au retour sur l'écran,
 * cartes avec « Examiner », « Répondre » et refus confirmé.
 * L'analyse territoriale, présentée en tableau sur le Web, devient une liste de lignes agrégées.
 * Compteurs et indicateurs n'apparaissent qu'après une lecture réussie (jamais un faux zéro).
 */
export default function CompanyDemandsScreen() {
  const router = useRouter();
  const services = useServices();
  const { state, reload } = useMarketDemands();
  const [tab, setTab] = useListMemory<Tab>("societe-demandes-rubrique", "general");
  const [search, setSearch] = useListMemory("societe-demandes-recherche", "");
  const [filters, setFilters] = useListMemory<MarketFilters>("societe-demandes-filtres", NO_MARKET_FILTERS);
  const [filtersOpen, setFiltersOpen] = useState(false);
  // Demandes refusées pendant cette visite : retirées de la liste, comme sur le Web.
  const [hidden, setHidden] = useState<ReadonlySet<string>>(new Set());
  const [refusingId, setRefusingId] = useState<string | null>(null);
  const busy = useRef(false);

  // Relecture au retour sur l'écran (après une proposition).
  useReloadOnFocus(reload);

  const overview = state.status === "success" ? state.data : null;
  const demands = useMemo(() => visibleMarketDemands(overview?.demands ?? [], hidden), [overview, hidden]);
  const aggregates = overview?.aggregates ?? null;
  const stats = useMemo(() => (aggregates ? marketStats(aggregates) : null), [aggregates]);
  const filteredDemands = useMemo(
    () => demands.filter((d) => marketDemandMatches(d, search, filters)),
    [demands, search, filters]
  );
  const filteredAggregates = useMemo(
    () => (aggregates ?? []).filter((a) => aggregateMatches(a, search, filters)),
    [aggregates, search, filters]
  );

  const productOptions = useMemo(
    () => [{ value: ALL, label: MARKET_TEXTS.allProducts }, ...(overview?.catalog ?? []).map((p) => ({ value: p.id, label: p.name }))],
    [overview]
  );
  const provinceOptions = useMemo(
    () => [{ value: ALL, label: MARKET_TEXTS.allProvinces }, ...(overview?.provinces ?? []).map((p) => ({ value: p.id, label: p.name }))],
    [overview]
  );
  const activeCount = activeMarketFiltersCount(filters, search);
  const set = <K extends keyof MarketFilters>(key: K, value: MarketFilters[K]) => setFilters((f) => ({ ...f, [key]: value }));
  const active: ActiveFilter[] = [
    ...(filters.productId !== ALL
      ? [
          {
            key: "product",
            label: MARKET_TEXTS.filterProduct,
            value: productOptions.find((o) => o.value === filters.productId)?.label ?? MARKET_TEXTS.filterProduct,
            onRemove: () => set("productId", ALL),
          },
        ]
      : []),
    ...(filters.provinceId !== ALL
      ? [
          {
            key: "province",
            label: MARKET_TEXTS.filterProvince,
            value: provinceOptions.find((o) => o.value === filters.provinceId)?.label ?? "Province",
            onRemove: () => set("provinceId", ALL),
          },
        ]
      : []),
  ];
  const reset = () => {
    setSearch("");
    setFilters(NO_MARKET_FILTERS);
  };

  const refuse = useCallback(
    async (demand: MarketDemand) => {
      if (busy.current) return;
      const confirmed = await confirmAction({
        title: MARKET_TEXTS.refuseTitle,
        message: [
          MARKET_TEXTS.refuseDescription(
            demand.productName,
            formatQuantityWithUnit(demand.quantity, demand.unit),
            demand.provinceName
          ),
          demand.myResponse?.status === "proposed" ? MARKET_TEXTS.refuseWithdraws : null,
        ]
          .filter(Boolean)
          .join(" "),
        confirmLabel: MARKET_TEXTS.refuseConfirm,
        tone: "danger",
      });
      if (!confirmed || busy.current) return;
      busy.current = true;
      setRefusingId(demand.id);
      let result: Result<void>;
      try {
        result = await services.marketDemands.refuse(demand.id);
      } catch {
        result = { ok: false, error: UNEXPECTED_ERROR };
      }
      busy.current = false;
      setRefusingId(null);
      if (result.ok) {
        haptics.success();
        setHidden((prev) => new Set(prev).add(demand.id));
        announce({ variant: "info", title: MARKET_TEXTS.refusedTitle, description: MARKET_TEXTS.refusedDescription });
        return;
      }
      // Envoi refusé ou échoué, « non connecté » compris (ADR-075).
      haptics.error();
      announce(failureNotice(result.error, MARKET_TEXTS.refuseFailed));
    },
    [services]
  );
  const examine = useCallback((demand: MarketDemand) => router.push(companyRoutes.demand(demand.id)), [router]);
  const respond = useCallback((demand: MarketDemand) => router.push(companyRoutes.propose(demand.id)), [router]);

  // Pastilles : les produits réellement présents dans la rubrique, les plus demandés d'abord. Le panneau
  // des filtres garde tout le catalogue.
  const productChips = useMemo(() => {
    const source = tab === "general" ? demands : (aggregates ?? []);
    const byProduct = new Map<string, { value: string; label: string; count: number }>();
    for (const { productId, productName } of source) {
      const chip = byProduct.get(productId);
      if (chip) chip.count++;
      else byProduct.set(productId, { value: productId, label: productName, count: 1 });
    }
    const products = Array.from(byProduct.values()).sort((a, b) => b.count - a.count || a.label.localeCompare(b.label, "fr"));
    return [{ value: ALL as string, label: "Tous", count: source.length }, ...products];
  }, [tab, demands, aggregates]);

  const rows: Row[] =
    tab === "general"
      ? filteredDemands.map((demand) => ({ kind: "demand", demand }))
      : filteredAggregates.map((item, index) => ({ kind: "aggregate", item, index }));
  const listState: ResourceState<Row[]> = state.status === "success" ? { ...state, data: rows } : state;

  const productions = overview?.productions ?? null;
  const hasAnyData = demands.length > 0 || (aggregates?.length ?? 0) > 0;
  const volumeText = stats
    ? stats.volumeByUnit.length === 0
      ? "0"
      : stats.volumeByUnit.map((u) => formatQuantityWithUnit(u.total, u.unitLabel)).join(" · ")
    : null;

  const header = (
    <View style={styles.header}>
      <PreviewBanner />
      {overview ? (
        <ExpandableText>{MARKET_TEXTS.description(overview.companyName || MARKET_TEXTS.companyFallback)}</ExpandableText>
      ) : null}
      {overview && (overview.aggregates === null || overview.catalog === null) ? (
        <StatusNotice
          variant="unavailable"
          title={MARKET_TEXTS.aggregatesUnavailableTitle}
          description={MARKET_TEXTS.aggregatesUnavailable}
          onRetry={reload}
        />
      ) : null}
      {overview && overview.productions === null ? (
        <StatusNotice
          variant="unavailable"
          title={MARKET_TEXTS.productionsUnavailableTitle}
          description={MARKET_TEXTS.productionsUnavailable}
          onRetry={reload}
        />
      ) : null}
      {overview && overview.provinces === null ? (
        <StatusNotice
          variant="unavailable"
          title={MARKET_TEXTS.provincesUnavailableTitle}
          description={MARKET_TEXTS.provincesUnavailable}
          onRetry={reload}
        />
      ) : null}

      {stats && volumeText !== null ? (
        <View style={styles.stats}>
          <View accessible accessibilityLabel={`${MARKET_TEXTS.statVolume} : ${volumeText}`} style={[styles.stat, styles.statWide]}>
            <AppText variant="caption" tone="muted">
              {MARKET_TEXTS.statVolume}
            </AppText>
            <AppText variant="lead" weight="bold" style={{ color: forest[900] }}>
              {volumeText}
            </AppText>
          </View>
          <Stat label={MARKET_TEXTS.statProvinces} value={stats.distinctProvinces} color={blue[800]} />
          <Stat label={MARKET_TEXTS.statProducts} value={stats.distinctProducts} color={earth[800]} />
        </View>
      ) : null}

      {overview ? (
        <ChipTabs<Tab>
          label="Rubriques des demandes du marché"
          tabs={[
            { value: "general", label: MARKET_TEXTS.tabGeneral, count: demands.length },
            {
              value: "territorial",
              label: MARKET_TEXTS.tabTerritorial,
              ...(aggregates ? { count: aggregates.length } : {}),
            },
          ]}
          selected={tab}
          onSelect={setTab}
        />
      ) : null}

      {overview && hasAnyData ? (
        <SearchField
          value={search}
          onChangeText={setSearch}
          placeholder={MARKET_TEXTS.searchPlaceholder}
          accessibilityLabel="Filtrer par produit, province, localité, notes"
        />
      ) : null}

      {overview && tab === "territorial" && aggregates ? (
        <View style={styles.territorialHead}>
          <AppText variant="small" tone="secondary">
            {MARKET_TEXTS.territorialIntro}
          </AppText>
          {filteredAggregates.length > 0 ? (
            <View style={styles.tableHead}>
              <BarChart3 size={18} color={forest[700]} />
              <View style={styles.flex}>
                <AppText variant="label">{MARKET_TEXTS.tableTitle}</AppText>
                <AppText variant="caption" tone="muted">
                  {MARKET_TEXTS.tableRows(filteredAggregates.length)}
                </AppText>
              </View>
              <View style={styles.anonymous}>
                <AppText variant="caption" weight="semibold" style={{ color: forest[800] }}>
                  {MARKET_TEXTS.anonymousBadge}
                </AppText>
              </View>
            </View>
          ) : null}
        </View>
      ) : null}
    </View>
  );

  const total = tab === "general" ? demands.length : (aggregates?.length ?? 0);
  const bar =
    overview && total > 0 ? (
      <FilterBar<string>
        label={MARKET_TEXTS.filterProduct}
        chips={productChips}
        selected={filters.productId}
        onSelect={(value) => set("productId", value)}
        onOpenFilters={() => setFiltersOpen(true)}
        active={active}
        onReset={reset}
        searching={search.trim() !== ""}
        result={
          tab === "general"
            ? demandsCountLabel(filteredDemands.length, demands.length)
            : resultCount(filteredAggregates.length, total, LINE)
        }
      />
    ) : undefined;

  const empty =
    tab === "general"
      ? demands.length === 0
        ? {
            icon: <Inbox size={iconSize.hero} color={earth[600]} />,
            title: MARKET_TEXTS.generalEmptyTitle,
            description: MARKET_TEXTS.generalEmptyDescription,
          }
        : {
            icon: <Search size={iconSize.hero} color={gray[400]} />,
            title: MARKET_TEXTS.noResultTitle,
            description: MARKET_TEXTS.noResultDescription,
            actionLabel: MARKET_TEXTS.resetFilters,
            onAction: reset,
          }
      : aggregates === null
        ? {
            icon: <BarChart3 size={iconSize.hero} color={gray[400]} />,
            title: MARKET_TEXTS.aggregatesUnavailableTitle,
            description: MARKET_TEXTS.aggregatesUnavailable,
            actionLabel: "Réessayer",
            onAction: reload,
          }
        : aggregates.length === 0
          ? {
              icon: <Globe2 size={iconSize.hero} color={forest[700]} />,
              title: MARKET_TEXTS.territorialEmptyTitle,
              description: MARKET_TEXTS.territorialEmptyDescription,
            }
          : {
              icon: <BarChart3 size={iconSize.hero} color={gray[400]} />,
              title: MARKET_TEXTS.aggregateNoResultTitle,
              description: MARKET_TEXTS.aggregateNoResultDescription,
              actionLabel: MARKET_TEXTS.resetFilters,
              onAction: reset,
            };

  const footer = overview ? (
    <View style={styles.footer}>
      {tab === "territorial" && stats && filteredAggregates.length > 0 ? (
        <View style={styles.totals}>
          <AppText variant="caption" tone="muted">
            {MARKET_TEXTS.tableFooter}
          </AppText>
          <AppText variant="caption" weight="semibold">
            {MARKET_TEXTS.tableTotal(stats.totalDemands)}
          </AppText>
          {stats.volumeByUnit.length > 0 && volumeText ? (
            <AppText variant="caption" weight="semibold" style={{ color: forest[700] }}>
              {MARKET_TEXTS.tableVolume(volumeText)}
            </AppText>
          ) : null}
        </View>
      ) : null}
      {tab === "territorial" && aggregates && aggregates.length > 0 ? (
        <View style={styles.cta}>
          <TrendingUp size={20} color={forest[700]} />
          <View style={styles.flex}>
            <AppText variant="label" style={{ color: forest[900] }}>
              {MARKET_TEXTS.campaignTitle}
            </AppText>
            <AppText variant="caption" style={{ color: forest[700] }}>
              {MARKET_TEXTS.campaignDescription}
            </AppText>
          </View>
          <Button
            label={MARKET_TEXTS.campaignAction}
            variant="secondary"
            leftIcon={<Building2 size={16} color={forest[700]} />}
            onPress={() => router.navigate(companyRoutes.productions)}
          />
        </View>
      ) : null}
      <View style={styles.how}>
        <View style={styles.howHead}>
          <Info size={16} color={earth[800]} />
          <AppText variant="label" style={{ color: earth[900] }}>
            {MARKET_TEXTS.howTitle}
          </AppText>
        </View>
        <AppText variant="caption" tone="secondary">
          {MARKET_TEXTS.howText}
        </AppText>
        <AppText variant="caption" weight="semibold" tone="secondary">
          {MARKET_TEXTS.howRule}
        </AppText>
      </View>
    </View>
  ) : undefined;

  return (
    <SafeAreaView edges={["bottom"]} style={styles.fill}>
      <DataList<Row>
        state={listState}
        onReload={reload}
        keyExtractor={(row) => (row.kind === "demand" ? row.demand.id : `${row.item.provinceId}-${row.item.productId}-${row.index}`)}
        renderItem={({ item: row }) =>
          row.kind === "demand" ? (
            <MarketDemandCard
              demand={row.demand}
              compatibleCount={productions ? eligibleProductions(productions, row.demand.productId).length : null}
              refusing={refusingId === row.demand.id}
              onExamine={examine}
              onRespond={respond}
              onRefuse={refuse}
            />
          ) : (
            <AggregateRow item={row.item} />
          )
        }
        header={header}
        bar={bar}
        resetKey={`${tab}|${filters.productId}|${filters.provinceId}|${search}`}
        unavailableTitle="Demandes du marché indisponibles"
        empty={empty}
        ListFooterComponent={footer}
      />

      <FilterSheet
        visible={filtersOpen}
        onClose={() => setFiltersOpen(false)}
        title="Filtres de recherche"
        activeCount={activeCount - (search.trim() ? 1 : 0)}
        onReset={() => setFilters(NO_MARKET_FILTERS)}
      >
        <FilterGroup<string>
          label={MARKET_TEXTS.filterProduct}
          value={filters.productId}
          onChange={(value) => set("productId", value)}
          options={productOptions}
        />
        <FilterGroup<string>
          label={MARKET_TEXTS.filterProvince}
          value={filters.provinceId}
          onChange={(value) => set("provinceId", value)}
          options={provinceOptions}
        />
      </FilterSheet>
    </SafeAreaView>
  );
}

/** Ligne de l'analyse territoriale (une ligne du tableau du Web). */
function AggregateRow({ item }: { item: MarketAggregate }) {
  const quantity = formatQuantityWithUnit(item.totalQuantity, item.unit);
  return (
    <View
      accessible
      accessibilityLabel={`${item.provinceName}, ${item.productName}, ${item.demandsCount} demande(s), ${quantity}`}
      style={styles.aggregate}
    >
      <View style={styles.aggregateHead}>
        <MapPin size={14} color={forest[600]} />
        <AppText variant="body" weight="semibold" style={styles.flex}>
          {item.provinceName}
        </AppText>
        <AppText variant="body" weight="bold" style={{ color: forest[900] }}>
          {quantity}
        </AppText>
      </View>
      <View style={styles.aggregateFacts}>
        <AppText variant="small" weight="medium">
          {item.productName}
        </AppText>
        <View style={styles.category}>
          <AppText variant="caption" tone="secondary">
            {item.productCategory}
          </AppText>
        </View>
        <View style={styles.countChip}>
          <Users size={12} color={blue[800]} />
          <AppText variant="caption" weight="semibold" style={{ color: blue[800] }}>
            {item.demandsCount}
          </AppText>
        </View>
        <View style={styles.activeChip}>
          <Sparkles size={12} color={forest[700]} />
          <AppText variant="caption" weight="semibold" style={{ color: forest[700] }}>
            {MARKET_TEXTS.activeBadge}
          </AppText>
        </View>
      </View>
    </View>
  );
}

function Stat({ label, value, color }: { label: string; value: number; color: string }) {
  return (
    <View accessible accessibilityLabel={`${label} : ${value}`} style={styles.stat}>
      <AppText variant="caption" tone="muted" numberOfLines={2}>
        {label}
      </AppText>
      <AppText variant="lead" weight="bold" style={{ color, fontVariant: ["tabular-nums"] }}>
        {value}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1, backgroundColor: colors.background },
  flex: { flex: 1 },
  header: { gap: spacing.md },
  stats: { flexDirection: "row", flexWrap: "wrap", gap: spacing.sm },
  stat: {
    flexGrow: 1,
    flexBasis: "45%",
    gap: 2,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  statWide: { flexBasis: "100%" },
  territorialHead: { gap: spacing.md },
  tableHead: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    padding: spacing.md,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: gray[100],
    backgroundColor: gray[50],
  },
  anonymous: {
    paddingHorizontal: spacing.sm,
    paddingVertical: 2,
    borderRadius: radius.full,
    backgroundColor: forest[50],
    borderWidth: 1,
    borderColor: forest[200],
  },
  aggregate: {
    gap: spacing.xs + 2,
    padding: spacing.md,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  aggregateHead: { flexDirection: "row", alignItems: "center", gap: spacing.sm },
  aggregateFacts: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: spacing.sm },
  category: { paddingHorizontal: spacing.sm, paddingVertical: 2, borderRadius: radius.sm, backgroundColor: gray[100] },
  countChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: spacing.sm,
    paddingVertical: 2,
    borderRadius: radius.full,
    backgroundColor: blue[50],
  },
  activeChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: spacing.sm,
    paddingVertical: 2,
    borderRadius: radius.sm,
    backgroundColor: forest[100],
  },
  footer: { marginTop: spacing.lg, gap: spacing.md },
  totals: { gap: 2, padding: spacing.md, borderRadius: radius.md, backgroundColor: gray[50], borderWidth: 1, borderColor: gray[100] },
  cta: {
    gap: spacing.md,
    padding: spacing.md,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: forest[200],
    backgroundColor: forest[50],
  },
  how: {
    gap: spacing.xs + 2,
    padding: spacing.md,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: earth[200],
    backgroundColor: earth[50],
  },
  howHead: { flexDirection: "row", alignItems: "center", gap: spacing.sm },
});
