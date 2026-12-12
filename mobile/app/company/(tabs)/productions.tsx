import { useCallback, useMemo, useRef, useState } from "react";
import { StyleSheet, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useFocusEffect, useRouter } from "expo-router";
import { Package, Plus, Search, Sprout } from "lucide-react-native";

import { ChipTabs, CompanyProductionCard } from "@/components/company";
import {
  ActiveFilters,
  AppText,
  Button,
  DataList,
  FilterGroup,
  FilterSheet,
  FilterTrigger,
  SearchField,
  StatusNotice,
  type ActiveFilter,
} from "@/components/ui";
import {
  NO_PRODUCTION_FILTERS,
  PRODUCTION_STATUS_FILTERS,
  PRODUCTION_TEXTS,
  productionMatches,
  productionStats,
  type CompanyProductionItem,
  type ProductionFilters,
  type ProductionQuickFilter,
} from "@/domain/companyProductions";
import { useCompanyProductions } from "@/hooks/company";
import type { ResourceState } from "@/lib/resource";
import { companyRoutes } from "@/navigation/companyRoutes";
import { PreviewBanner } from "@/preview/PreviewBanner";
import { colors, forest, gray, radius, spacing } from "@/theme";

/**
 * Productions et récoltes (CompanyProductionsView du Web, S-03 du guide) : accès rapide (toutes,
 * en champ, récoltées, avec campagne), recherche, filtres de statut et de produit, cartes ouvrant la
 * fiche. Sans produit actif au catalogue, l'écran invite à le configurer d'abord (règle d'or 1).
 */
export default function CompanyProductionsScreen() {
  const router = useRouter();
  const { state, reload } = useCompanyProductions();
  const [filters, setFilters] = useState<ProductionFilters>(NO_PRODUCTION_FILTERS);
  const [filtersOpen, setFiltersOpen] = useState(false);

  // Relecture au retour sur l'onglet (après une création, une modification, un changement de statut).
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

  const list = state.status === "success" ? state.data : null;
  const productions = list?.productions ?? null;
  const products = list?.products ?? null;
  const stats = useMemo(() => (productions ? productionStats(productions) : null), [productions]);
  const filtered = useMemo(() => (productions ?? []).filter((p) => productionMatches(p, filters)), [productions, filters]);
  // Comme la page du Web : produits illisibles et aucune production, l'invitation à configurer le
  // catalogue serait un faux vide ; la liste est alors indisponible.
  const unreadable = productions !== null && productions.length === 0 && products === null;
  const listState: ResourceState<CompanyProductionItem[]> =
    state.status !== "success"
      ? state
      : unreadable
        ? { status: "error", error: { code: "UNKNOWN", message: PRODUCTION_TEXTS.pageUnavailable } }
        : { ...state, data: filtered };

  const set = <K extends keyof ProductionFilters>(key: K, value: ProductionFilters[K]) => setFilters((f) => ({ ...f, [key]: value }));
  const reset = () => setFilters(NO_PRODUCTION_FILTERS);
  const productOptions = [
    { value: "all", label: PRODUCTION_TEXTS.allProducts },
    ...(products ?? []).map((p) => ({ value: p.productId, label: p.customName || p.name })),
  ];
  const statusOptions = PRODUCTION_STATUS_FILTERS.map((o) => ({ value: o.value as string, label: o.label }));
  const active: ActiveFilter[] = [
    ...(filters.status !== "all"
      ? [
          {
            key: "status",
            label: PRODUCTION_TEXTS.filterStatus,
            value: statusOptions.find((o) => o.value === filters.status)?.label ?? filters.status,
            onRemove: () => set("status", "all"),
          },
        ]
      : []),
    ...(filters.productId !== "all"
      ? [
          {
            key: "product",
            label: PRODUCTION_TEXTS.filterProduct,
            value: productOptions.find((o) => o.value === filters.productId)?.label ?? PRODUCTION_TEXTS.filterProduct,
            onRemove: () => set("productId", "all"),
          },
        ]
      : []),
  ];
  const hasProducts = products !== null && products.length > 0;

  const header = (
    <View style={styles.header}>
      <PreviewBanner />
      <View style={styles.titleRow}>
        <AppText variant="title" accessibilityRole="header" style={styles.flex}>
          {PRODUCTION_TEXTS.title}
        </AppText>
        {productions ? (
          <View style={styles.badge}>
            <AppText variant="caption" weight="bold" style={{ color: forest[800] }}>
              {PRODUCTION_TEXTS.count(productions.length)}
            </AppText>
          </View>
        ) : null}
      </View>
      {list ? (
        <View style={styles.actions}>
          {hasProducts ? (
            <View style={styles.flex}>
              <Button
                label={PRODUCTION_TEXTS.createAction}
                fullWidth
                leftIcon={<Plus size={18} color={colors.onPrimary} />}
                onPress={() => router.push(companyRoutes.productionNew)}
              />
            </View>
          ) : null}
          <View style={styles.flex}>
            <Button
              label={PRODUCTION_TEXTS.catalogAction}
              variant="secondary"
              fullWidth
              leftIcon={<Package size={18} color={forest[700]} />}
              onPress={() => router.push(companyRoutes.products)}
            />
          </View>
        </View>
      ) : null}
      {list && products === null && !unreadable ? (
        <StatusNotice
          variant="unavailable"
          title={PRODUCTION_TEXTS.productsUnavailableTitle}
          description={PRODUCTION_TEXTS.productsUnavailable}
          onRetry={reload}
        />
      ) : null}

      {stats && productions && productions.length > 0 ? (
        <>
          <ChipTabs<ProductionQuickFilter>
            label="Accès rapide aux productions"
            tabs={[
              { value: "all", label: PRODUCTION_TEXTS.quickAll, count: stats.total },
              { value: "growing", label: PRODUCTION_TEXTS.quickGrowing, count: stats.growing },
              { value: "harvested", label: PRODUCTION_TEXTS.quickHarvested, count: stats.harvested },
              { value: "with_campaign", label: PRODUCTION_TEXTS.quickWithCampaign, count: stats.withCampaign },
            ]}
            selected={filters.quick}
            onSelect={(value) => set("quick", value)}
          />
          <View style={styles.searchRow}>
            <View style={styles.flex}>
              <SearchField
                value={filters.search}
                onChangeText={(value) => set("search", value)}
                placeholder={PRODUCTION_TEXTS.searchPlaceholder}
                accessibilityLabel="Rechercher par titre, produit, variété, localisation"
              />
            </View>
            <FilterTrigger activeCount={active.length} onPress={() => setFiltersOpen(true)} />
          </View>
          <ActiveFilters filters={active} />
        </>
      ) : null}
    </View>
  );

  const empty =
    productions && productions.length === 0
      ? products !== null && products.length === 0
        ? {
            icon: <Package size={28} color={forest[700]} />,
            title: PRODUCTION_TEXTS.noCatalogTitle,
            description: PRODUCTION_TEXTS.noCatalogDescription,
            actionLabel: PRODUCTION_TEXTS.noCatalogAction,
            onAction: () => router.push(companyRoutes.products),
          }
        : {
            icon: <Sprout size={28} color={forest[700]} />,
            title: PRODUCTION_TEXTS.emptyTitle,
            description: PRODUCTION_TEXTS.emptyDescription,
            ...(hasProducts
              ? { actionLabel: PRODUCTION_TEXTS.createAction, onAction: () => router.push(companyRoutes.productionNew) }
              : {}),
          }
      : {
          icon: <Search size={28} color={gray[400]} />,
          title: PRODUCTION_TEXTS.noResultTitle,
          actionLabel: PRODUCTION_TEXTS.resetFilters,
          onAction: reset,
        };

  return (
    <SafeAreaView edges={["top"]} style={styles.fill}>
      <DataList<CompanyProductionItem>
        state={listState}
        onReload={reload}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => <CompanyProductionCard production={item} />}
        header={header}
        unavailableTitle="Productions indisponibles"
        empty={empty}
      />

      <FilterSheet
        visible={filtersOpen}
        onClose={() => setFiltersOpen(false)}
        title="Filtres des productions"
        activeCount={active.length}
        onReset={() => setFilters((f) => ({ ...f, status: "all", productId: "all" }))}
      >
        <FilterGroup<string>
          label={PRODUCTION_TEXTS.filterStatus}
          value={filters.status}
          onChange={(value) => set("status", value as ProductionFilters["status"])}
          options={statusOptions}
        />
        <FilterGroup<string>
          label={PRODUCTION_TEXTS.filterProduct}
          value={filters.productId}
          onChange={(value) => set("productId", value)}
          options={productOptions}
        />
      </FilterSheet>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1, backgroundColor: colors.background },
  flex: { flex: 1 },
  header: { gap: spacing.md },
  titleRow: { flexDirection: "row", alignItems: "center", gap: spacing.sm },
  badge: {
    paddingHorizontal: spacing.sm + 2,
    paddingVertical: 2,
    borderRadius: radius.full,
    borderWidth: 1,
    borderColor: forest[100],
    backgroundColor: forest[50],
  },
  actions: { flexDirection: "row", gap: spacing.sm },
  searchRow: { flexDirection: "row", alignItems: "center", gap: spacing.sm },
});
