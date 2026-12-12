import { useMemo, useState } from "react";
import { StyleSheet, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { Megaphone, PackageOpen } from "lucide-react-native";

import { OrderCard } from "@/components/reseller";
import {
  ActiveFilters,
  AppText,
  Button,
  DataList,
  FilterGroup,
  FilterSheet,
  FilterTrigger,
  SearchField,
  type ActiveFilter,
} from "@/components/ui";
import {
  ORDER_FILTER_LABELS,
  countOrdersByFilter,
  orderMatchesFilter,
  orderMatchesSearch,
  type OrderFilter,
  type OrderSummary,
} from "@/domain/reseller";
import { useMyOrders } from "@/hooks/reseller";
import type { ResourceState } from "@/lib/resource";
import { resellerRoutes } from "@/navigation/resellerRoutes";
import { PreviewBanner } from "@/preview/PreviewBanner";
import { amber, colors, emerald, forest, gray, indigo, radius, spacing } from "@/theme";

const FILTERS: readonly OrderFilter[] = ["all", "pending", "in_progress", "delivered", "cancelled"];

/**
 * Mes commandes (ResellerOrdersView du Web) : compteurs calculés sur les commandes lues, recherche,
 * filtre de statut, cartes. Les compteurs n'apparaissent qu'après une lecture réussie : jamais de
 * zéro à la place d'une donnée non lue.
 */
export default function ResellerOrdersScreen() {
  const router = useRouter();
  const { state, reload } = useMyOrders();
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<OrderFilter>("all");
  const [filtersOpen, setFiltersOpen] = useState(false);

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
  const filterOptions = FILTERS.filter((f) => f !== "cancelled" || counts.cancelled > 0 || filter === "cancelled").map(
    (f) => ({ value: f, label: ORDER_FILTER_LABELS[f], count: orders ? counts[f] : undefined })
  );

  const header = (
    <View style={styles.header}>
      <PreviewBanner />
      <AppText variant="title" accessibilityRole="header">
        Mes commandes
      </AppText>
      <AppText variant="small" tone="muted">
        Suivez vos réservations fermes, l'acheminement vers votre région, et présentez le QR code de votre commande au
        retrait.
      </AppText>
      {orders ? (
        <View style={styles.stats}>
          <Stat label="Total commandes" value={counts.all} color={gray[900]} />
          <Stat label="En attente" value={counts.pending} color={amber[800]} />
          <Stat label="En préparation" value={counts.in_progress} color={indigo[800]} />
          <Stat label="Livrées / Clôturées" value={counts.delivered} color={emerald[800]} />
        </View>
      ) : null}
      <View style={styles.searchRow}>
        <View style={styles.search}>
          <SearchField
            value={search}
            onChangeText={setSearch}
            placeholder="N° commande, produit, société, ville..."
            accessibilityLabel="Rechercher une commande"
          />
        </View>
        <FilterTrigger activeCount={active.length} label="Filtrer" onPress={() => setFiltersOpen(true)} />
      </View>
      <ActiveFilters filters={active} />
    </View>
  );

  return (
    <SafeAreaView edges={["top"]} style={styles.fill}>
      <DataList<OrderSummary>
        state={listState}
        onReload={reload}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => <OrderCard order={item} />}
        header={header}
        unavailableTitle="Commandes indisponibles"
        empty={
          orders && orders.length === 0
            ? {
                icon: <PackageOpen size={28} color={forest[700]} />,
                title: "Aucune commande pour le moment",
                description:
                  "Vous n'avez pas encore passé de commande. Explorez les campagnes ouvertes pour réserver des récoltes.",
                actionLabel: "Découvrir les campagnes",
                onAction: () => router.navigate(resellerRoutes.campaigns),
              }
            : {
                icon: <PackageOpen size={28} color={forest[700]} />,
                title: "Aucun résultat trouvé",
                description: "Aucune commande ne correspond à vos filtres ou à votre terme de recherche.",
                actionLabel: "Réinitialiser les filtres",
                onAction: () => {
                  setSearch("");
                  setFilter("all");
                },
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
          options={filterOptions}
        />
      </FilterSheet>
    </SafeAreaView>
  );
}

function Stat({ label, value, color }: { label: string; value: number; color: string }) {
  return (
    <View accessible accessibilityLabel={`${label} : ${value}`} style={styles.stat}>
      <AppText variant="caption" tone="muted" numberOfLines={1}>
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
  footer: { marginTop: spacing.lg, alignItems: "center" },
});
