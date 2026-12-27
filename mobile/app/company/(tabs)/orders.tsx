import { useCallback, useEffect, useMemo, useState } from "react";
import { StyleSheet, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useLocalSearchParams, useRouter } from "expo-router";
import { Megaphone, PackageOpen, ScanLine, Truck } from "lucide-react-native";

import { CompanyOrderCard, useStatusUpdate, type CompanyOrderCardProps } from "@/components/company";
import {
  AppText,
  Button,
  Card,
  DataList,
  ExpandableText,
  FilterBar,
  FilterGroup,
  FilterSheet,
  SearchField,
  type ActiveFilter,
} from "@/components/ui";
import {
  ALL_CAMPAIGNS,
  COMPANY_ORDER_TABS,
  campaignFilterOptions,
  companyOrderMatchesFilters,
  companyOrderMatchesSearch,
  countCompanyOrders,
  inProgressLegend,
  type CompanyOrderSummary,
  type CompanyOrderTab,
} from "@/domain/companyOrders";
import { useReceivedOrders } from "@/hooks/company";
import { useReloadOnFocus } from "@/hooks/useReloadOnFocus";
import type { ResourceState } from "@/lib/resource";
import { resultCount } from "@/lib/resultCount";
import { companyRoutes } from "@/navigation/companyRoutes";
import { PreviewBanner } from "@/preview/PreviewBanner";
import { colors, forest, iconSize, indigo, radius, spacing } from "@/theme";

const NOUN = { one: "commande", many: "commandes", none: "Aucune" } as const;

/**
 * Commandes reçues (CompanyOrdersView du Web) : indicateur « En Cours », accès à la recherche de
 * livraison, recherche, statuts en pastilles avec leur compteur, filtre de campagne, cartes avec action
 * rapide. Les compteurs n'apparaissent qu'après une lecture réussie (jamais un faux zéro).
 */
export default function CompanyOrdersScreen() {
  const router = useRouter();
  const { state, reload } = useReceivedOrders();
  const { advance, pendingId } = useStatusUpdate(reload);
  const [search, setSearch] = useState("");
  const [tab, setTab] = useState<CompanyOrderTab>("all");
  const [campaign, setCampaign] = useState<string>(ALL_CAMPAIGNS);
  const [filtersOpen, setFiltersOpen] = useState(false);

  // Relecture au retour sur l'onglet : commande reçue, préparée ou livrée entre-temps.
  useReloadOnFocus(reload);

  // Lot M6.3 : « Voir les commandes de cette campagne » (fiche d'une campagne) présélectionne le filtre.
  const { campagne, titre } = useLocalSearchParams<{ campagne?: string; titre?: string }>();
  const requested = typeof campagne === "string" ? campagne : "";
  useEffect(() => {
    if (!requested) return;
    setCampaign(requested);
    setTab("all");
  }, [requested]);

  const orders = state.status === "success" ? state.data : null;
  const counts = useMemo(() => countCompanyOrders(orders ?? []), [orders]);
  const campaigns = useMemo(() => {
    const options = campaignFilterOptions(orders ?? []);
    // Campagne demandée sans commande reçue : gardée dans le filtre (liste vide, jamais un autre filtre).
    if (requested && !options.some((o) => o.value === requested)) {
      return [...options, { value: requested, label: typeof titre === "string" && titre ? titre : "Campagne" }];
    }
    return options;
  }, [orders, requested, titre]);
  const filtered = useMemo(
    () =>
      (orders ?? []).filter((o) => companyOrderMatchesFilters(o, tab, campaign) && companyOrderMatchesSearch(o, search)),
    [orders, tab, campaign, search]
  );

  const campaignLabel = campaigns.find((c) => c.value === campaign)?.label;
  const tabLabel = COMPANY_ORDER_TABS.find((t) => t.value === tab)?.label;
  const active: ActiveFilter[] = [
    ...(tab !== "all" && tabLabel ? [{ key: "status", label: "Statut", value: tabLabel, onRemove: () => setTab("all") }] : []),
    ...(campaign !== ALL_CAMPAIGNS && campaignLabel
      ? [{ key: "campaign", label: "Campagne", value: campaignLabel, onRemove: () => setCampaign(ALL_CAMPAIGNS) }]
      : []),
  ];

  const listState: ResourceState<CompanyOrderSummary[]> =
    state.status === "success" ? { ...state, data: filtered } : state;

  const resetFilters = () => {
    setSearch("");
    setTab("all");
    setCampaign(ALL_CAMPAIGNS);
  };
  const quickAction = useCallback<CompanyOrderCardProps["onQuickAction"]>(
    (order, action) => void advance(order, action.next),
    [advance]
  );

  const header = (
    <View style={styles.header}>
      <PreviewBanner />
      <AppText variant="title" accessibilityRole="header">
        Commandes reçues
      </AppText>
      <ExpandableText>
        Suivez les engagements fermes de vos revendeurs, gérez la préparation de vos lots récoltés et validez les remises de stock physiques au dépôt.
      </ExpandableText>

      {orders ? (
        <View
          style={styles.inProgress}
          accessible
          accessibilityLabel={`En cours : ${counts.inProgress}. ${inProgressLegend(counts.inProgress)}`}
        >
          <View style={styles.flex}>
            <AppText variant="caption" weight="bold" style={styles.caps}>
              En Cours
            </AppText>
            <AppText variant="caption" tone="muted">
              {inProgressLegend(counts.inProgress)}
            </AppText>
          </View>
          <AppText variant="title" weight="bold" style={{ color: indigo[800], fontVariant: ["tabular-nums"] }}>
            {counts.inProgress}
          </AppText>
        </View>
      ) : null}

      <Card>
        <View style={styles.lookup}>
          <View style={styles.lookupHead}>
            <View style={styles.lookupIcon}>
              <Truck size={18} color={forest[700]} />
            </View>
            <View style={styles.flex}>
              <AppText variant="caption" weight="bold" tone="muted" style={styles.caps}>
                Récupération Rapide & Retrait
              </AppText>
              <AppText variant="label">Retrouver une commande reçue</AppText>
            </View>
          </View>
          <AppText variant="small" tone="secondary">
            Scannez le QR code présenté par le revendeur ou saisissez le numéro de commande pour vérifier et confirmer la
            livraison.
          </AppText>
          <Button
            label="Rechercher la commande"
            fullWidth
            leftIcon={<ScanLine size={16} color={colors.onPrimary} />}
            onPress={() => router.push(companyRoutes.delivery())}
          />
        </View>
      </Card>

      {orders && orders.length > 0 ? (
        <SearchField
          value={search}
          onChangeText={setSearch}
          placeholder="N° commande, revendeur, produit, ville..."
          accessibilityLabel="Rechercher une commande reçue"
        />
      ) : null}
    </View>
  );

  const bar =
    orders && orders.length > 0 ? (
      <FilterBar<CompanyOrderTab>
        label="Statut des commandes"
        chips={COMPANY_ORDER_TABS.map((t) => ({ ...t, count: counts[t.value] }))}
        selected={tab}
        onSelect={setTab}
        onOpenFilters={() => setFiltersOpen(true)}
        active={active}
        onReset={resetFilters}
        searching={search.trim() !== ""}
        result={resultCount(filtered.length, orders.length, NOUN)}
      />
    ) : undefined;

  return (
    <SafeAreaView edges={["top"]} style={styles.fill}>
      <DataList<CompanyOrderSummary>
        state={listState}
        onReload={reload}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
          <CompanyOrderCard
            order={item}
            busy={pendingId === item.id}
            disabled={pendingId !== null}
            onQuickAction={quickAction}
          />
        )}
        header={header}
        bar={bar}
        resetKey={`${tab}|${campaign}|${search}`}
        unavailableTitle="Commandes indisponibles"
        empty={
          orders && orders.length === 0
            ? {
                icon: <PackageOpen size={iconSize.hero} color={forest[700]} />,
                title: "Aucune commande reçue",
                description:
                  "Vos campagnes n'ont pas encore reçu d'engagements fermes de la part des revendeurs. Vérifiez que vos campagnes sont publiées et actives sur le marché.",
                actionLabel: "Consulter mes campagnes",
                onAction: () => router.navigate(companyRoutes.campaigns),
              }
            : {
                icon: <PackageOpen size={iconSize.hero} color={forest[700]} />,
                title: "Aucun résultat trouvé",
                description: "Aucune commande ne correspond aux filtres et termes de recherche sélectionnés.",
                actionLabel: "Réinitialiser les filtres",
                onAction: resetFilters,
              }
        }
        ListFooterComponent={
          orders && orders.length > 0 ? (
            <View style={styles.footer}>
              <Button
                label="Consulter mes campagnes"
                variant="ghost"
                leftIcon={<Megaphone size={16} color={colors.textSecondary} />}
                onPress={() => router.navigate(companyRoutes.campaigns)}
              />
            </View>
          ) : undefined
        }
      />

      <FilterSheet
        visible={filtersOpen}
        onClose={() => setFiltersOpen(false)}
        title="Filtres des commandes"
        activeCount={active.length}
        onReset={() => {
          setTab("all");
          setCampaign(ALL_CAMPAIGNS);
        }}
      >
        <FilterGroup<CompanyOrderTab>
          label="Statut de la commande"
          value={tab}
          onChange={setTab}
          options={COMPANY_ORDER_TABS.map((t) => ({ ...t, count: orders ? counts[t.value] : undefined }))}
        />
        <FilterGroup<string> label="Campagne" value={campaign} onChange={setCampaign} options={campaigns} />
      </FilterSheet>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1, backgroundColor: colors.background },
  flex: { flex: 1 },
  header: { gap: spacing.md },
  caps: { textTransform: "uppercase", letterSpacing: 0.6 },
  inProgress: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: indigo[200],
    backgroundColor: indigo[50],
  },
  lookup: { gap: spacing.md },
  lookupHead: { flexDirection: "row", alignItems: "center", gap: spacing.md },
  lookupIcon: {
    width: 36,
    height: 36,
    borderRadius: radius.md,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: forest[50],
  },
  footer: { marginTop: spacing.lg, alignItems: "center" },
});
