import { useCallback, useMemo, useRef, useState } from "react";
import { Alert, StyleSheet, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useFocusEffect, useRouter } from "expo-router";
import { Package, Plus, Search } from "lucide-react-native";

import { ChipTabs, CompanyProductCard, failureNotice, type ActionNotice } from "@/components/company";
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
import { formatQuantity } from "@/lib/format";
import { UNEXPECTED_ERROR, type ResourceState } from "@/lib/resource";
import { companyRoutes } from "@/navigation/companyRoutes";
import { PreviewBanner } from "@/preview/PreviewBanner";
import type { Result, ServerMessage } from "@/services";
import { useServices } from "@/services/useServices";
import { colors, forest, gray, radius, spacing } from "@/theme";

/**
 * Catalogue produits de la Société (CompanyProductsView du Web, S-02 du guide) : indicateurs
 * (productions liées, volume déclaré par unité), segments Tous / Actifs / Archivés, recherche,
 * filtre de catégorie, cartes avec « Modifier », « Archiver » ou « Réactiver » et « Supprimer »
 * (confirmé). Le serveur décide : un produit rattaché à des productions n'est jamais supprimé.
 */
export default function CompanyProductsScreen() {
  const router = useRouter();
  const services = useServices();
  const { state, reload } = useCompanyProducts();
  const [filters, setFilters] = useState<ProductFilters>(NO_PRODUCT_FILTERS);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [notice, setNotice] = useState<ActionNotice | null>(null);
  const busy = useRef(false);

  // Relecture au retour sur l'écran (après un ajout ou une modification).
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

  const items = state.status === "success" ? state.data : null;
  const stats = useMemo(() => (items ? productStats(items) : null), [items]);
  const categories = useMemo(() => productCategories(items ?? []), [items]);
  const filtered = useMemo(() => (items ?? []).filter((i) => productMatches(i, filters)), [items, filters]);
  const listState: ResourceState<CompanyProductItem[]> = state.status === "success" ? { ...state, data: filtered } : state;

  const set = <K extends keyof ProductFilters>(key: K, value: ProductFilters[K]) => setFilters((f) => ({ ...f, [key]: value }));
  const reset = () => setFilters(NO_PRODUCT_FILTERS);
  const categoryOptions = [{ value: "all", label: CATALOG_TEXTS.allCategories }, ...categories.map((c) => ({ value: c, label: c }))];
  const active: ActiveFilter[] =
    filters.category !== "all"
      ? [{ key: "category", label: CATALOG_TEXTS.filterCategory, value: filters.category, onRemove: () => set("category", "all") }]
      : [];

  const send = async (item: CompanyProductItem, action: "toggle" | "delete") => {
    if (busy.current) return;
    busy.current = true;
    setBusyId(item.id);
    setNotice(null);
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
      setNotice({
        variant: "info",
        title: action === "toggle" ? CATALOG_TEXTS.toggledTitle(name, !item.isActive) : CATALOG_TEXTS.deletedTitle(name),
        description: result.data.message || (action === "toggle" ? toggleSuccessMessage(!item.isActive) : ""),
      });
      reload();
      return;
    }
    // Envoi refusé ou échoué, « non connecté » compris (ADR-075).
    haptics.error();
    setNotice(failureNotice(result.error, action === "toggle" ? CATALOG_TEXTS.statusFailed : CATALOG_TEXTS.deleteFailed));
  };

  const confirmDelete = (item: CompanyProductItem) => {
    Alert.alert(CATALOG_TEXTS.deleteTitle, CATALOG_TEXTS.deleteDescription(productDisplayName(item), item.productionsCount), [
      { text: "Annuler", style: "cancel" },
      { text: CATALOG_TEXTS.deleteConfirm, style: "destructive", onPress: () => void send(item, "delete") },
    ]);
  };

  const volumeText = stats
    ? stats.volumeByUnit.length === 0
      ? "0"
      : stats.volumeByUnit.map((u) => `${formatQuantity(u.total)} ${u.unitLabel}`).join(" · ")
    : null;

  const header = (
    <View style={styles.header}>
      <PreviewBanner />
      <AppText variant="small" tone="muted">
        {CATALOG_TEXTS.description(CATALOG_TEXTS.companyFallback)}
      </AppText>
      {items && items.length > 0 ? (
        <Button
          label={CATALOG_TEXTS.addAction}
          fullWidth
          leftIcon={<Plus size={18} color={colors.onPrimary} />}
          onPress={() => router.push(companyRoutes.productAdd)}
        />
      ) : null}
      {notice ? <StatusNotice variant={notice.variant} title={notice.title} description={notice.description} appear /> : null}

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

      {stats && items && items.length > 0 ? (
        <>
          <ChipTabs<ProductStatusFilter>
            label="Statut des produits"
            tabs={[
              { value: "all", label: CATALOG_TEXTS.segmentAll, count: stats.total },
              { value: "active", label: CATALOG_TEXTS.segmentActive, count: stats.active, hint: CATALOG_TEXTS.activeHint },
              ...(stats.inactive > 0 ? [{ value: "inactive" as const, label: CATALOG_TEXTS.segmentInactive, count: stats.inactive }] : []),
            ]}
            selected={filters.status}
            onSelect={(value) => set("status", value)}
          />
          <View style={styles.searchRow}>
            <View style={styles.flex}>
              <SearchField
                value={filters.search}
                onChangeText={(value) => set("search", value)}
                placeholder={CATALOG_TEXTS.searchPlaceholder}
                accessibilityLabel={CATALOG_TEXTS.searchPlaceholder}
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
    items && items.length === 0
      ? {
          icon: <Package size={28} color={forest[700]} />,
          title: CATALOG_TEXTS.emptyTitle,
          description: CATALOG_TEXTS.emptyDescription,
          actionLabel: CATALOG_TEXTS.emptyAction,
          onAction: () => router.push(companyRoutes.productAdd),
        }
      : {
          icon: <Search size={28} color={gray[400]} />,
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
            onEdit={() => router.push(companyRoutes.productEdit(item.id))}
            onToggle={() => void send(item, "toggle")}
            onDelete={() => confirmDelete(item)}
          />
        )}
        header={header}
        unavailableTitle="Catalogue produits indisponible"
        empty={empty}
      />

      <FilterSheet
        visible={filtersOpen}
        onClose={() => setFiltersOpen(false)}
        title="Filtres du catalogue"
        activeCount={active.length}
        onReset={() => set("category", "all")}
      >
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
  flex: { flex: 1 },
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
  searchRow: { flexDirection: "row", alignItems: "center", gap: spacing.sm },
});
