import { useCallback, useMemo, useRef, useState } from "react";
import { StyleSheet, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useFocusEffect, useRouter } from "expo-router";
import { Info, Plus, Search, TrendingUp } from "lucide-react-native";

import { DemandCard } from "@/components/reseller";
import {
  ActiveFilters,
  AppText,
  Button,
  CheckboxField,
  DataList,
  FilterGroup,
  FilterSheet,
  FilterTrigger,
  SearchField,
  type ActiveFilter,
} from "@/components/ui";
import {
  DEMAND_STATUS_FILTER_LABELS,
  DEMAND_TEXTS,
  DEMAND_TYPE_FILTER_LABELS,
  NO_DEMAND_FILTERS,
  activeDemandFiltersCount,
  countDemands,
  demandMatchesFilters,
  demandMatchesSearch,
  demandProductOptions,
  type DemandFilters,
  type DemandStatusFilter,
  type DemandTypeFilter,
  type ResellerDemand,
} from "@/domain/demands";
import { useMyDemands } from "@/hooks/demands";
import type { ResourceState } from "@/lib/resource";
import { resellerRoutes } from "@/navigation/resellerRoutes";
import { PreviewBanner } from "@/preview/PreviewBanner";
import { blue, colors, earth, emerald, forest, gray, radius, spacing } from "@/theme";

const TYPES: readonly DemandTypeFilter[] = ["all", "general", "production"];
const STATUSES: readonly DemandStatusFilter[] = ["all", "active", "converted", "cancelled", "expired"];

/**
 * Mes demandes (ResellerDemandsView du Web) : compteurs calculés sur les demandes lues, recherche,
 * filtres de type, de statut, de produit et « avec propositions », cartes. Les compteurs
 * n'apparaissent qu'après une lecture réussie : jamais de zéro à la place d'une donnée non lue.
 */
export default function ResellerDemandsScreen() {
  const router = useRouter();
  const { state, reload } = useMyDemands();
  const [search, setSearch] = useState("");
  const [filters, setFilters] = useState<DemandFilters>(NO_DEMAND_FILTERS);
  const [filtersOpen, setFiltersOpen] = useState(false);

  // Relecture au retour sur l'onglet (après une création, une modification ou un retrait).
  const firstFocus = useRef(true);
  useFocusEffect(
    useCallback(() => {
      if (firstFocus.current) {
        firstFocus.current = false;
        return;
      }
      reload();
    }, [reload])
  );

  const demands = state.status === "success" ? state.data : null;
  const stats = useMemo(() => countDemands(demands ?? []), [demands]);
  const products = useMemo(() => demandProductOptions(demands ?? []), [demands]);
  const filtered = useMemo(
    () => (demands ?? []).filter((d) => demandMatchesFilters(d, filters) && demandMatchesSearch(d, search)),
    [demands, filters, search]
  );
  const set = <K extends keyof DemandFilters>(key: K, value: DemandFilters[K]) =>
    setFilters((f) => ({ ...f, [key]: value }));

  const active: ActiveFilter[] = [
    ...(filters.type !== "all"
      ? [{ key: "type", label: "Type", value: DEMAND_TYPE_FILTER_LABELS[filters.type], onRemove: () => set("type", "all") }]
      : []),
    ...(filters.status !== "all"
      ? [{ key: "status", label: "Statut", value: DEMAND_STATUS_FILTER_LABELS[filters.status], onRemove: () => set("status", "all") }]
      : []),
    ...(filters.productId !== "all"
      ? [
          {
            key: "product",
            label: "Produit",
            value: products.find((p) => p.value === filters.productId)?.label ?? "Produit",
            onRemove: () => set("productId", "all"),
          },
        ]
      : []),
    ...(filters.onlyWithProposals
      ? [{ key: "proposals", label: "Propositions", value: "Avec propositions", onRemove: () => set("onlyWithProposals", false) }]
      : []),
  ];

  const listState: ResourceState<ResellerDemand[]> = state.status === "success" ? { ...state, data: filtered } : state;
  const reset = () => {
    setSearch("");
    setFilters(NO_DEMAND_FILTERS);
  };

  const header = (
    <View style={styles.header}>
      <PreviewBanner />
      <AppText variant="title" accessibilityRole="header">
        Mes demandes
      </AppText>
      <AppText variant="small" tone="muted">
        {DEMAND_TEXTS.pageDescription}
      </AppText>
      <Button
        label={DEMAND_TEXTS.createAction}
        fullWidth
        leftIcon={<Plus size={18} color={colors.onPrimary} />}
        onPress={() => router.push(resellerRoutes.demandNew)}
      />
      {demands ? (
        <View style={styles.stats}>
          <Stat label="Total exprimé" value={stats.total} color={earth[800]} />
          <Stat label="Demandes actives" value={stats.active} color={emerald[700]} />
          <Stat label="Propositions reçues" value={stats.proposals} color={blue[700]} />
          <Stat label="Converties en commande" value={stats.converted} color={forest[800]} />
        </View>
      ) : null}
      {demands && demands.length > 0 ? (
        <>
          <View style={styles.searchRow}>
            <View style={styles.search}>
              <SearchField
                value={search}
                onChangeText={setSearch}
                placeholder="Rechercher par produit, province, ville, notes..."
                accessibilityLabel="Rechercher par produit, province, ville, notes"
              />
            </View>
            <FilterTrigger activeCount={activeDemandFiltersCount(filters)} onPress={() => setFiltersOpen(true)} />
          </View>
          <ActiveFilters filters={active} />
        </>
      ) : null}
    </View>
  );

  return (
    <SafeAreaView edges={["top"]} style={styles.fill}>
      <DataList<ResellerDemand>
        state={listState}
        onReload={reload}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => <DemandCard demand={item} />}
        header={header}
        unavailableTitle="Demandes indisponibles"
        empty={
          demands && demands.length === 0
            ? {
                icon: <TrendingUp size={28} color={earth[800]} />,
                title: DEMAND_TEXTS.emptyTitle,
                description: DEMAND_TEXTS.emptyDescription,
                actionLabel: DEMAND_TEXTS.createAction,
                onAction: () => router.push(resellerRoutes.demandNew),
              }
            : {
                icon: <Search size={28} color={gray[400]} />,
                title: DEMAND_TEXTS.noResultTitle,
                description: DEMAND_TEXTS.noResultDescription,
                actionLabel: "Réinitialiser les filtres",
                onAction: reset,
              }
        }
        ListFooterComponent={demands ? <Lifecycle /> : undefined}
      />

      <FilterSheet
        visible={filtersOpen}
        onClose={() => setFiltersOpen(false)}
        title="Filtres de recherche"
        activeCount={activeDemandFiltersCount(filters)}
        onReset={() => setFilters(NO_DEMAND_FILTERS)}
      >
        <FilterGroup<DemandTypeFilter>
          label="Type de demande"
          value={filters.type}
          onChange={(value) => set("type", value)}
          options={TYPES.map((value) => ({ value, label: DEMAND_TYPE_FILTER_LABELS[value] }))}
        />
        <FilterGroup<DemandStatusFilter>
          label="Statut du cycle de vie"
          value={filters.status}
          onChange={(value) => set("status", value)}
          options={STATUSES.map((value) => ({ value, label: DEMAND_STATUS_FILTER_LABELS[value] }))}
        />
        {products.length > 1 ? (
          <FilterGroup<string>
            label="Produit"
            value={filters.productId}
            onChange={(value) => set("productId", value)}
            options={[{ value: "all", label: "Tous les produits" }, ...products]}
          />
        ) : null}
        <CheckboxField
          label={DEMAND_TEXTS.onlyWithProposals}
          accessibilityLabel={DEMAND_TEXTS.onlyWithProposals}
          checked={filters.onlyWithProposals}
          onChange={(checked) => set("onlyWithProposals", checked)}
        />
      </FilterSheet>
    </SafeAreaView>
  );
}

/** Cartouche d'aide « Cycle de vie transparent », placé après la liste comme sur le Web. */
function Lifecycle() {
  return (
    <View style={styles.lifecycle}>
      <View style={styles.lifecycleHead}>
        <Info size={16} color={earth[800]} />
        <AppText variant="label" style={{ color: earth[900] }}>
          {DEMAND_TEXTS.lifecycleTitle}
        </AppText>
      </View>
      {DEMAND_TEXTS.lifecycle.map((step) => (
        <AppText key={step} variant="caption" tone="secondary">
          {step}
        </AppText>
      ))}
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
  searchRow: { flexDirection: "row", alignItems: "center", gap: spacing.sm },
  search: { flex: 1 },
  lifecycle: {
    marginTop: spacing.lg,
    gap: spacing.xs + 2,
    padding: spacing.md,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: earth[200],
    backgroundColor: earth[50],
  },
  lifecycleHead: { flexDirection: "row", alignItems: "center", gap: spacing.sm },
});
