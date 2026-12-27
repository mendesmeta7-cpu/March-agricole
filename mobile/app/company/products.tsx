import { useCallback, useMemo, useRef, useState } from "react";
import { StyleSheet, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { Package, Plus, Search } from "lucide-react-native";

import { CompanyProductCard, announce, failureNotice } from "@/components/company";
import {
  AppText,
  Button,
  DataList,
  ExpandableText,
  FilterBar,
  FilterGroup,
  FilterSheet,
  SearchField,
  confirmAction,
  type ActiveFilter,
} from "@/components/ui";
import {
  CATALOG_TEXTS,
  NO_PRODUCT_FILTERS,
  productCategories,
  productDisplayName,
  productMatches,
  productStats,
  toggleSuccessMessage,
  type CompanyProductItem,
  type ProductFilters,
  type ProductStatusFilter,
} from "@/domain/companyCatalog";
import { haptics } from "@/haptics";
import { useCompanyProducts } from "@/hooks/company";
import { useListMemory } from "@/hooks/useListMemory";
import { useReloadOnFocus } from "@/hooks/useReloadOnFocus";
import { formatQuantityWithUnit } from "@/lib/format";
import { UNEXPECTED_ERROR, type ResourceState } from "@/lib/resource";
import { resultCount } from "@/lib/resultCount";
import { companyRoutes } from "@/navigation/companyRoutes";
import { PreviewBanner } from "@/preview/PreviewBanner";
import type { Result, ServerMessage } from "@/services";
import { useServices } from "@/services/useServices";
import { colors, forest, gray, iconSize, radius, spacing } from "@/theme";

const NOUN = { one: "produit", many: "produits", none: "Aucun" } as const;

/**
 * Catalogue produits de la Société (CompanyProductsView du Web, S-02 du guide) : indicateurs
 * (productions liées, volume déclaré par unité), recherche, pastilles Tous / Actifs / Archivés,
 * filtre de catégorie (retrouvés au retour sur l'écran), cartes avec « Modifier », « Archiver » ou « Réactiver » et « Supprimer »
 * (confirmé). Le serveur décide : un produit rattaché à des productions n'est jamais supprimé.
 */
export default function CompanyProductsScreen() {
  const router = useRouter();
  const services = useServices();
  const { state, reload } = useCompanyProducts();
  const [filters, setFilters] = useListMemory<ProductFilters>("societe-catalogue", NO_PRODUCT_FILTERS);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const busy = useRef(false);

  // Relecture au retour sur l'écran (après un ajout ou une modification).
  useReloadOnFocus(reload);

  const items = state.status === "success" ? state.data : null;
  const stats = useMemo(() => (items ? productStats(items) : null), [items]);
  const categories = useMemo(() => productCategories(items ?? []), [items]);
  const filtered = useMemo(() => (items ?? []).filter((i) => productMatches(i, filters)), [items, filters]);
  const listState: ResourceState<CompanyProductItem[]> = state.status === "success" ? { ...state, data: filtered } : state;

  const set = <K extends keyof ProductFilters>(key: K, value: ProductFilters[K]) => setFilters((f) => ({ ...f, [key]: value }));
  const reset = () => setFilters(NO_PRODUCT_FILTERS);
  const categoryOptions = [{ value: "all", label: CATALOG_TEXTS.allCategories }, ...categories.map((c) => ({ value: c, label: c }))];
  const statusLabels = {
    all: CATALOG_TEXTS.segmentAll,
    active: CATALOG_TEXTS.segmentActive,
    inactive: CATALOG_TEXTS.segmentInactive,
  } as const;
  const active: ActiveFilter[] = [
    ...(filters.status !== "all"
      ? [{ key: "status", label: "Statut", value: statusLabels[filters.status], onRemove: () => set("status", "all") }]
      : []),
    ...(filters.category !== "all"
      ? [{ key: "category", label: CATALOG_TEXTS.filterCategory, value: filters.category, onRemove: () => set("category", "all") }]
      : []),
  ];

  const send = useCallback(
    async (item: CompanyProductItem, action: "toggle" | "delete") => {
      if (busy.current) return;
      busy.current = true;
      setBusyId(item.id);
      let result: Result<ServerMessage>;
      try {
        result =
          action === "toggle"
            ? await services.companyProducts.setActive(item.id, !item.isActive)
            : await services.companyProducts.remove(item.id);
      } catch {
        result = { ok: false, error: UNEXPECTED_ERROR };
      }
      busy.current = false;
      setBusyId(null);
      if (result.ok) {
        haptics.success();
        const name = productDisplayName(item);
        announce({
          variant: "info",
          title: action === "toggle" ? CATALOG_TEXTS.toggledTitle(name, !item.isActive) : CATALOG_TEXTS.deletedTitle(name),
          description: result.data.message || (action === "toggle" ? toggleSuccessMessage(!item.isActive) : ""),
        });
        reload();
        return;
      }
      // Envoi refusé ou échoué, « non connecté » compris (ADR-075).
      haptics.error();
      announce(failureNotice(result.error, action === "toggle" ? CATALOG_TEXTS.statusFailed : CATALOG_TEXTS.deleteFailed));
    },
    [services, reload]
  );
  const openEdit = useCallback((item: CompanyProductItem) => router.push(companyRoutes.productEdit(item.id)), [router]);
  const toggle = useCallback((item: CompanyProductItem) => void send(item, "toggle"), [send]);
  const remove = useCallback(
    async (item: CompanyProductItem) => {
      const confirmed = await confirmAction({
        title: CATALOG_TEXTS.deleteTitle,
        message: CATALOG_TEXTS.deleteDescription(productDisplayName(item), item.productionsCount),
        confirmLabel: CATALOG_TEXTS.deleteConfirm,
        tone: "danger",
      });
      if (confirmed) void send(item, "delete");
    },
    [send]
  );

  const volumeText = stats
    ? stats.volumeByUnit.length === 0
      ? "0"
      : stats.volumeByUnit.map((u) => formatQuantityWithUnit(u.total, u.unitLabel)).join(" · ")
    : null;

  const header = (
    <View style={styles.header}>
      <PreviewBanner />
      <ExpandableText>{CATALOG_TEXTS.description(CATALOG_TEXTS.companyFallback)}</ExpandableText>
      {items && items.length > 0 ? (
        <Button
          label={CATALOG_TEXTS.addAction}
          fullWidth
          leftIcon={<Plus size={18} color={colors.onPrimary} />}
          onPress={() => router.push(companyRoutes.productAdd)}
        />
      ) : null}

      {stats && items && items.length > 0 ? (
        <View style={styles.stats}>
          <View accessible accessibilityLabel={`${CATALOG_TEXTS.statLinked} : ${stats.productionsCount}`} style={styles.stat}>
            <AppText variant="caption" tone="muted">
              {CATALOG_TEXTS.statLinked}
            </AppText>
            <AppText variant="lead" weight="bold" style={styles.tabular}>
              {stats.productionsCount}
            </AppText>
            <AppText variant="caption" tone="muted">
              {CATALOG_TEXTS.statLinkedHint}
            </AppText>
          </View>
          <View accessible accessibilityLabel={`${CATALOG_TEXTS.statVolume} : ${volumeText}`} style={[styles.stat, styles.statForest]}>
            <AppText variant="caption" style={{ color: forest[900] }}>
              {CATALOG_TEXTS.statVolume}
            </AppText>
            <AppText variant="lead" weight="bold" style={{ color: forest[900] }}>
              {volumeText}
            </AppText>
            <AppText variant="caption" style={{ color: forest[700] }}>
              {stats.volumeByUnit.length > 1 ? CATALOG_TEXTS.statVolumeHintMany : CATALOG_TEXTS.statVolumeHintOne}
            </AppText>
          </View>
        </View>
      ) : null}

      {items && items.length > 0 ? (
        <SearchField
          value={filters.search}
          onChangeText={(value) => set("search", value)}
          placeholder={CATALOG_TEXTS.searchPlaceholder}
          accessibilityLabel={CATALOG_TEXTS.searchPlaceholder}
        />
      ) : null}
    </View>
  );

  const bar =
    stats && items && items.length > 0 ? (
      <FilterBar<ProductStatusFilter>
        label="Statut des produits"
        chips={[
          { value: "all", label: statusLabels.all, count: stats.total },
          { value: "active", label: statusLabels.active, count: stats.active },
          ...(stats.inactive > 0 ? [{ value: "inactive" as const, label: statusLabels.inactive, count: stats.inactive }] : []),
        ]}
        selected={filters.status}
        onSelect={(value) => set("status", value)}
        toggles={
          categories.length > 1
            ? categories.map((c) => ({
                key: c,
                label: c,
                active: filters.category === c,
                onToggle: () => set("category", filters.category === c ? "all" : c),
              }))
            : []
        }
        onOpenFilters={() => setFiltersOpen(true)}
        active={active}
        onReset={reset}
        searching={filters.search.trim() !== ""}
        result={resultCount(filtered.length, items.length, NOUN)}
      />
    ) : undefined;

  const empty =
    items && items.length === 0
      ? {
          icon: <Package size={iconSize.hero} color={forest[700]} />,
          title: CATALOG_TEXTS.emptyTitle,
          description: CATALOG_TEXTS.emptyDescription,
          actionLabel: CATALOG_TEXTS.emptyAction,
          onAction: () => router.push(companyRoutes.productAdd),
        }
      : {
          icon: <Search size={iconSize.hero} color={gray[400]} />,
          title: CATALOG_TEXTS.noResultTitle,
          description: CATALOG_TEXTS.noResultDescription,
          actionLabel: CATALOG_TEXTS.resetFilters,
          onAction: reset,
        };

  return (
    <SafeAreaView edges={["bottom"]} style={styles.fill}>
      <DataList<CompanyProductItem>
        state={listState}
        onReload={reload}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
          <CompanyProductCard
            item={item}
            busy={busyId === item.id}
            disabled={busyId !== null}
            onEdit={openEdit}
            onToggle={toggle}
            onDelete={remove}
          />
        )}
        header={header}
        bar={bar}
        resetKey={`${filters.status}|${filters.category}|${filters.search}`}
        unavailableTitle="Catalogue produits indisponible"
        empty={empty}
      />

      <FilterSheet
        visible={filtersOpen}
        onClose={() => setFiltersOpen(false)}
        title="Filtres du catalogue"
        activeCount={active.length}
        onReset={() => setFilters((f) => ({ ...NO_PRODUCT_FILTERS, search: f.search }))}
      >
        <FilterGroup<ProductStatusFilter>
          label="Statut"
          value={filters.status}
          onChange={(value) => set("status", value)}
          options={[
            { value: "all", label: statusLabels.all, count: stats?.total },
            { value: "active", label: `${statusLabels.active} (${CATALOG_TEXTS.activeHint})`, count: stats?.active },
            ...(stats && stats.inactive > 0
              ? [{ value: "inactive" as const, label: statusLabels.inactive, count: stats.inactive }]
              : []),
          ]}
        />
        <FilterGroup<string>
          label={CATALOG_TEXTS.filterCategory}
          value={filters.category}
          onChange={(value) => set("category", value)}
          options={categoryOptions}
        />
      </FilterSheet>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1, backgroundColor: colors.background },
  header: { gap: spacing.md },
  stats: { flexDirection: "row", gap: spacing.sm },
  stat: {
    flex: 1,
    gap: 2,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  statForest: { borderColor: forest[100], backgroundColor: forest[50] },
  tabular: { fontVariant: ["tabular-nums"] },
});
