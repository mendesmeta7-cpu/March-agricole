import { useMemo, useState } from "react";
import { StyleSheet, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { Info, Plus, Search, TrendingUp } from "lucide-react-native";

import { DemandCard } from "@/components/reseller";
import {
  AppText,
  Button,
  CheckboxField,
  DataList,
  ExpandableText,
  FilterBar,
  FilterGroup,
  FilterSheet,
  SearchField,
  StatGrid,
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
import { useReloadOnFocus } from "@/hooks/useReloadOnFocus";
import type { ResourceState } from "@/lib/resource";
import { resultCount } from "@/lib/resultCount";
import { resellerRoutes } from "@/navigation/resellerRoutes";
import { PreviewBanner } from "@/preview/PreviewBanner";
import { blue, colors, earth, emerald, forest, gray, iconSize, radius, spacing } from "@/theme";

const TYPES: readonly DemandTypeFilter[] = ["all", "general", "production"];
const STATUSES: readonly DemandStatusFilter[] = ["all", "active", "converted", "cancelled", "expired"];
const NOUN = { one: "demande", many: "demandes", none: "Aucune" } as const;

/**
 * Mes demandes (ResellerDemandsView du Web) : compteurs calculés sur les demandes lues, recherche,
 * filtres de statut (pastilles), de type, de produit et « avec propositions », cartes. Les compteurs
 * n'apparaissent qu'après une lecture réussie : jamais de zéro à la place d'une donnée non lue.
 */
export default function ResellerDemandsScreen() {
  const router = useRouter();
  const { state, reload } = useMyDemands();
  const [search, setSearch] = useState("");
  const [filters, setFilters] = useState<DemandFilters>(NO_DEMAND_FILTERS);
  const [filtersOpen, setFiltersOpen] = useState(false);

  // Relecture au retour sur l'onglet (après une création, une modification ou un retrait).
  useReloadOnFocus(reload);

  const demands = state.status === "success" ? state.data : null;
  const stats = useMemo(() => countDemands(demands ?? []), [demands]);
  const products = useMemo(() => demandProductOptions(demands ?? []), [demands]);
  const filtered = useMemo(
    () => (demands ?? []).filter((d) => demandMatchesFilters(d, filters) && demandMatchesSearch(d, search)),
    [demands, filters, search]
  );
  const statusChips = useMemo(
    () =>
      STATUSES.map((value) => ({
        value,
        label: value === "all" ? "Toutes" : DEMAND_STATUS_FILTER_LABELS[value],
        count: (demands ?? []).filter((d) => value === "all" || d.status === value).length,
      })),
    [demands]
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
  const createDemand = () => router.push(resellerRoutes.demandNew);

  const header = (
    <View style={styles.header}>
      <PreviewBanner />
      <AppText variant="title" accessibilityRole="header">
        Mes demandes
      </AppText>
      <ExpandableText>{DEMAND_TEXTS.pageDescription}</ExpandableText>
      <Button
        label={DEMAND_TEXTS.createAction}
        fullWidth
        leftIcon={<Plus size={iconSize.md} color={colors.onPrimary} />}
        onPress={createDemand}
      />
      {demands ? (
        <StatGrid
          stats={[
            { label: "Total exprimé", value: stats.total, color: earth[800] },
            { label: "Demandes actives", value: stats.active, color: emerald[700] },
            { label: "Propositions reçues", value: stats.proposals, color: blue[700] },
            { label: "Converties en commande", value: stats.converted, color: forest[800] },
          ]}
        />
      ) : null}
      {demands && demands.length > 0 ? (
        <SearchField
          value={search}
          onChangeText={setSearch}
          placeholder="Rechercher par produit, province, ville, notes..."
          accessibilityLabel="Rechercher par produit, province, ville, notes"
        />
      ) : null}
    </View>
  );

  const bar =
    demands && demands.length > 0 ? (
      <FilterBar<DemandStatusFilter>
        label="Statut du cycle de vie"
        chips={statusChips}
        selected={filters.status}
        onSelect={(value) => set("status", value)}
        toggles={[
          {
            key: "proposals",
            label: "Avec propositions",
            active: filters.onlyWithProposals,
            onToggle: () => set("onlyWithProposals", !filters.onlyWithProposals),
          },
        ]}
        onOpenFilters={() => setFiltersOpen(true)}
        active={active}
        onReset={reset}
        searching={search.trim() !== ""}
        result={resultCount(filtered.length, demands.length, NOUN)}
      />
    ) : undefined;

  return (
    <SafeAreaView edges={["top"]} style={styles.fill}>
      <DataList<ResellerDemand>
        state={listState}
        onReload={reload}
        keyExtractor={(item) => item.id}
        renderItem={renderDemand}
        header={header}
        bar={bar}
        resetKey={`${filters.type}|${filters.status}|${filters.productId}|${filters.onlyWithProposals}|${search}`}
        unavailableTitle="Demandes indisponibles"
        empty={
          demands && demands.length === 0
            ? {
                icon: <TrendingUp size={iconSize.hero} color={earth[800]} />,
                title: DEMAND_TEXTS.emptyTitle,
                description: DEMAND_TEXTS.emptyDescription,
                actionLabel: DEMAND_TEXTS.createAction,
                onAction: createDemand,
              }
            : {
                icon: <Search size={iconSize.hero} color={gray[400]} />,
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

const renderDemand = ({ item }: { item: ResellerDemand }) => <DemandCard demand={item} />;

/** Cartouche d'aide « Cycle de vie transparent », placé après la liste comme sur le Web. */
function Lifecycle() {
  return (
    <View style={styles.lifecycle}>
      <View style={styles.lifecycleHead}>
        <Info size={iconSize.sm} color={earth[800]} />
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

const styles = StyleSheet.create({
  fill: { flex: 1, backgroundColor: colors.background },
  header: { gap: spacing.md },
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
