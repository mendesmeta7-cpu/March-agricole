import { useMemo, useState } from "react";
import { StyleSheet, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { CheckCircle2, Megaphone, PackageOpen } from "lucide-react-native";

import { CampaignCard, Chip } from "@/components/reseller";
import {
  ActiveFilters,
  AppText,
  DataList,
  FilterGroup,
  FilterSheet,
  FilterTrigger,
  SearchField,
  type ActiveFilter,
} from "@/components/ui";
import { campaignMatchesSearch, type ResellerCampaign } from "@/domain/reseller";
import { useResellerCampaigns } from "@/hooks/reseller";
import type { ResourceState } from "@/lib/resource";
import { PreviewBanner } from "@/preview/PreviewBanner";
import { colors, forest, spacing } from "@/theme";

const ALL = "all";
type EligibilityFilter = "all" | "eligible";

/**
 * Campagnes ouvertes (ResellerCampaignsView du Web) : recherche, catégorie, filtre « desservant ma
 * province ». Éligibilité, statut effectif et stock restant viennent du serveur.
 */
export default function ResellerCampaignsScreen() {
  const { state, reload } = useResellerCampaigns();
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState(ALL);
  const [eligibility, setEligibility] = useState<EligibilityFilter>("all");
  const [filtersOpen, setFiltersOpen] = useState(false);

  const data = state.status === "success" ? state.data : null;
  const campaigns = data?.campaigns ?? [];
  const provinceName = data?.resellerProvinceName ?? null;

  // Catégories issues des campagnes réellement lues, comme sur le Web.
  const categories = useMemo(
    () => Array.from(new Set(campaigns.map((c) => c.category).filter((c): c is string => Boolean(c)))),
    [campaigns]
  );
  const eligibleCount = useMemo(() => campaigns.filter((c) => c.access.isEligible).length, [campaigns]);

  const filtered = useMemo(
    () =>
      campaigns.filter(
        (c) =>
          (category === ALL || c.category === category) &&
          (eligibility === "all" || c.access.isEligible) &&
          campaignMatchesSearch(c, search)
      ),
    [campaigns, category, eligibility, search]
  );

  const active: ActiveFilter[] = [
    ...(category !== ALL ? [{ key: "category", label: "Catégorie", value: category, onRemove: () => setCategory(ALL) }] : []),
    ...(eligibility === "eligible"
      ? [{ key: "region", label: "Éligibilité", value: "Desservant ma région", onRemove: () => setEligibility("all") }]
      : []),
  ];
  const hasActiveFilters = active.length > 0 || search.trim() !== "";

  const resetFilters = () => {
    setSearch("");
    setCategory(ALL);
    setEligibility("all");
  };

  const listState: ResourceState<ResellerCampaign[]> =
    state.status === "success" ? { ...state, data: filtered } : state;

  const header = (
    <View style={styles.header}>
      <PreviewBanner />
      <AppText variant="title" accessibilityRole="header">
        Campagnes
      </AppText>
      {data ? (
        <View style={styles.badges}>
          <Chip
            label={`${campaigns.length} ${campaigns.length > 1 ? "campagnes ouvertes" : "campagne ouverte"}`}
            tone="forest"
            icon={(c) => <Megaphone size={12} color={c} />}
          />
          {provinceName ? (
            <Chip
              label={`${eligibleCount} dans ma région`}
              icon={(c) => <CheckCircle2 size={12} color={c} />}
            />
          ) : null}
        </View>
      ) : null}
      <AppText variant="small" tone="muted">
        Productions mises en vente par les sociétés partenaires, avec prix, volumes disponibles et contrôle
        d'éligibilité territoriale.
      </AppText>
      <View style={styles.searchRow}>
        <View style={styles.search}>
          <SearchField
            value={search}
            onChangeText={setSearch}
            placeholder="Produit, variété, société..."
            accessibilityLabel="Rechercher par produit, variété, société"
          />
        </View>
        <FilterTrigger activeCount={active.length} onPress={() => setFiltersOpen(true)} />
      </View>
      <ActiveFilters filters={active} />
    </View>
  );

  return (
    <SafeAreaView edges={["top"]} style={styles.fill}>
      <DataList<ResellerCampaign>
        state={listState}
        onReload={reload}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => <CampaignCard campaign={item} />}
        header={header}
        unavailableTitle="Campagnes indisponibles"
        empty={
          hasActiveFilters
            ? {
                icon: <PackageOpen size={28} color={forest[700]} />,
                title: "Aucune campagne ne correspond à vos filtres",
                description:
                  "Essayez de modifier votre recherche textuelle, d'élargir la catégorie ou de désactiver le filtre régional.",
                actionLabel: "Réinitialiser les filtres",
                onAction: resetFilters,
              }
            : {
                icon: <PackageOpen size={28} color={forest[700]} />,
                title: "Aucune campagne ouverte pour le moment",
                description: "Les sociétés partenaires n'ont pas de campagne active actuellement.",
              }
        }
      />

      <FilterSheet
        visible={filtersOpen}
        onClose={() => setFiltersOpen(false)}
        title="Filtres des campagnes"
        activeCount={active.length}
        onReset={() => {
          setCategory(ALL);
          setEligibility("all");
        }}
      >
        <FilterGroup
          label="Catégorie de produit"
          value={category}
          onChange={setCategory}
          options={[
            { value: ALL, label: "Toutes les catégories" },
            ...categories.map((c) => ({ value: c, label: c, count: campaigns.filter((x) => x.category === c).length })),
          ]}
        />
        <FilterGroup<EligibilityFilter>
          label="Éligibilité régionale"
          value={eligibility}
          onChange={setEligibility}
          options={[
            { value: "all", label: "Toutes les campagnes", count: data ? campaigns.length : undefined },
            {
              value: "eligible",
              label: `Desservant ma province (${provinceName ?? "Ma région"})`,
              count: data ? eligibleCount : undefined,
            },
          ]}
        />
      </FilterSheet>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1, backgroundColor: colors.background },
  header: { gap: spacing.md },
  badges: { flexDirection: "row", flexWrap: "wrap", gap: spacing.xs + 2 },
  searchRow: { flexDirection: "row", alignItems: "center", gap: spacing.sm },
  search: { flex: 1 },
});
