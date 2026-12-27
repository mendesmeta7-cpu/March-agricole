import { useMemo, useState } from "react";
import { StyleSheet, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { CheckCheck, Megaphone, PackageOpen } from "lucide-react-native";

import { OrderCard } from "@/components/reseller";
import {
  AppText,
  Button,
  DataList,
  ExpandableText,
  FilterBar,
  FilterGroup,
  FilterSheet,
  SearchField,
  type ActiveFilter,
} from "@/components/ui";
import {
  ORDER_FILTER_CHIPS,
  ORDER_FILTER_LABELS,
  countOrdersByFilter,
  orderMatchesFilter,
  orderMatchesSearch,
  type OrderFilter,
  type OrderSummary,
} from "@/domain/reseller";
import { orderChangesTitle } from "@/domain/orderChanges";
import { useMyOrders } from "@/hooks/reseller";
import { useReloadOnFocus } from "@/hooks/useReloadOnFocus";
import type { ResourceState } from "@/lib/resource";
import { resultCount } from "@/lib/resultCount";
import { resellerRoutes } from "@/navigation/resellerRoutes";
import { useOrderChanges } from "@/orders/OrderChangesProvider";
import { PreviewBanner } from "@/preview/PreviewBanner";
import { colors, emerald, forest, iconSize, spacing } from "@/theme";

const FILTERS: readonly OrderFilter[] = ["all", "pending", "in_progress", "delivered", "cancelled"];
const NOUN = { one: "commande", many: "commandes", none: "Aucune" } as const;

/**
 * Mes commandes (ResellerOrdersView du Web) : recherche, statuts en pastilles avec leur compteur,
 * cartes. Les compteurs sont calculés sur les commandes lues et n'apparaissent qu'après une lecture
 * réussie : jamais de zéro à la place d'une donnée non lue. Les commandes qui ont changé portent le
 * repère « Nouveau » jusqu'à leur ouverture, ou jusqu'à « Tout marquer comme vu » (ADR-111).
 */
export default function ResellerOrdersScreen() {
  const router = useRouter();
  const { state, reload } = useMyOrders();
  const changes = useOrderChanges();
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<OrderFilter>("all");
  const [filtersOpen, setFiltersOpen] = useState(false);

  // Relecture au retour sur l'onglet : nouvelle commande, statut avancé par la société.
  useReloadOnFocus(reload, changes.revision);

  const orders = state.status === "success" ? state.data : null;
  const counts = useMemo(() => countOrdersByFilter(orders ?? []), [orders]);
  const filtered = useMemo(
    () => (orders ?? []).filter((o) => orderMatchesFilter(o.status, filter) && orderMatchesSearch(o, search)),
    [orders, filter, search]
  );

  const active: ActiveFilter[] =
    filter !== "all"
      ? [{ key: "status", label: "Statut", value: ORDER_FILTER_LABELS[filter], onRemove: () => setFilter("all") }]
      : [];

  const listState: ResourceState<OrderSummary[]> =
    state.status === "success" ? { ...state, data: filtered } : state;

  // Le filtre « annulées » n'est proposé que s'il y en a, comme sur le Web.
  const filters = FILTERS.filter((f) => f !== "cancelled" || counts.cancelled > 0 || filter === "cancelled");
  const reset = () => {
    setSearch("");
    setFilter("all");
  };
  const reloadAll = () => {
    reload();
    void changes.refresh();
  };

  const header = (
    <View style={styles.header}>
      <PreviewBanner />
      <AppText variant="title" accessibilityRole="header">
        Mes commandes
      </AppText>
      <ExpandableText>
        Suivez vos réservations fermes, l'acheminement vers votre région, et présentez le QR code de votre commande au retrait.
      </ExpandableText>
      {orders && changes.count ? (
        <View style={styles.changes}>
          <AppText variant="small" weight="semibold" accessibilityLiveRegion="polite" style={styles.changesText}>
            {orderChangesTitle(changes.count)}
          </AppText>
          <View style={styles.changesAction}>
            <Button
              label="Tout marquer comme vu"
              variant="ghost"
              leftIcon={<CheckCheck size={iconSize.md} color={emerald[600]} />}
              onPress={changes.viewedAll}
            />
          </View>
        </View>
      ) : null}
      {orders && orders.length > 0 ? (
        <SearchField
          value={search}
          onChangeText={setSearch}
          placeholder="N° commande, produit, société, ville..."
          accessibilityLabel="Rechercher une commande"
        />
      ) : null}
    </View>
  );

  const bar =
    orders && orders.length > 0 ? (
      <FilterBar<OrderFilter>
        label="Statut des commandes"
        chips={filters.map((f) => ({ value: f, label: ORDER_FILTER_CHIPS[f], count: counts[f] }))}
        selected={filter}
        onSelect={setFilter}
        onOpenFilters={() => setFiltersOpen(true)}
        active={active}
        onReset={reset}
        searching={search.trim() !== ""}
        result={resultCount(filtered.length, orders.length, NOUN)}
      />
    ) : undefined;

  return (
    <SafeAreaView edges={["top"]} style={styles.fill}>
      <DataList<OrderSummary>
        state={listState}
        onReload={reloadAll}
        keyExtractor={(item) => item.id}
        renderItem={renderOrder}
        header={header}
        bar={bar}
        resetKey={`${filter}|${search}`}
        unavailableTitle="Commandes indisponibles"
        empty={
          orders && orders.length === 0
            ? {
                icon: <PackageOpen size={iconSize.hero} color={forest[700]} />,
                title: "Aucune commande pour le moment",
                description:
                  "Vous n'avez pas encore passé de commande. Explorez les campagnes ouvertes pour réserver des récoltes.",
                actionLabel: "Découvrir les campagnes",
                onAction: () => router.navigate(resellerRoutes.campaigns),
              }
            : {
                icon: <PackageOpen size={iconSize.hero} color={forest[700]} />,
                title: "Aucun résultat trouvé",
                description: "Aucune commande ne correspond à vos filtres ou à votre terme de recherche.",
                actionLabel: "Réinitialiser les filtres",
                onAction: reset,
              }
        }
        ListFooterComponent={
          orders && orders.length > 0 ? (
            <View style={styles.footer}>
              <Button
                label="Explorer les campagnes"
                variant="ghost"
                leftIcon={<Megaphone size={16} color={colors.textSecondary} />}
                onPress={() => router.navigate(resellerRoutes.campaigns)}
              />
            </View>
          ) : undefined
        }
      />

      <FilterSheet
        visible={filtersOpen}
        onClose={() => setFiltersOpen(false)}
        title="Filtrer mes commandes"
        activeCount={active.length}
        onReset={() => setFilter("all")}
      >
        <FilterGroup<OrderFilter>
          label="Statut de la commande"
          value={filter}
          onChange={setFilter}
          options={filters.map((f) => ({ value: f, label: ORDER_FILTER_LABELS[f], count: orders ? counts[f] : undefined }))}
        />
      </FilterSheet>
    </SafeAreaView>
  );
}

const renderOrder = ({ item }: { item: OrderSummary }) => <OrderCard order={item} />;

const styles = StyleSheet.create({
  fill: { flex: 1, backgroundColor: colors.background },
  header: { gap: spacing.md },
  changes: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", columnGap: spacing.sm },
  changesText: { color: emerald[800] },
  // Sur sa propre ligne (petit écran), l'icône s'aligne sur le texte du dessus.
  changesAction: { marginStart: -spacing.lg },
  footer: { marginTop: spacing.lg, alignItems: "center" },
});
