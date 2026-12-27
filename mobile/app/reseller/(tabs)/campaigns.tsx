import { useMemo, useState } from "react";
import { StyleSheet, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { PackageOpen } from "lucide-react-native";

import { CampaignCard } from "@/components/reseller";
import {
  AppText,
  DataList,
  ExpandableText,
  FilterBar,
  FilterGroup,
  FilterSheet,
  SearchField,
  type ActiveFilter,
} from "@/components/ui";
import { campaignMatchesSearch, type ResellerCampaign } from "@/domain/reseller";
import { useResellerCampaigns } from "@/hooks/reseller";
import { useReloadOnFocus } from "@/hooks/useReloadOnFocus";
import type { ResourceState } from "@/lib/resource";
import { resultCount } from "@/lib/resultCount";
import { PreviewBanner } from "@/preview/PreviewBanner";
import { colors, forest, iconSize, spacing } from "@/theme";

const ALL = "all";
type EligibilityFilter = "all" | "eligible";
const NOUN = { one: "campagne ouverte", many: "campagnes ouvertes", none: "Aucune" } as const;

/**
 * Campagnes ouvertes (ResellerCampaignsView du Web) : recherche, puis « Dans ma région » et les
 * catégories toujours visibles dans la barre de filtres. Éligibilité, statut effectif et stock restant
 * viennent du serveur.
 */
export default function ResellerCampaignsScreen() {
  const { state, reload } = useResellerCampaigns();
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState(ALL);
  const [eligibility, setEligibility] = useState<EligibilityFilter>("all");
  const [filtersOpen, setFiltersOpen] = useState(false);

  // Relecture au retour sur l'onglet : le stock restant a pu changer (commande passée entre-temps).
  useReloadOnFocus(reload);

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
      <ExpandableText>
        Productions mises en vente par les sociétés partenaires, avec prix, volumes disponibles et contrôle d'éligibilité territoriale.
      </ExpandableText>
      {campaigns.length > 0 ? (
        <SearchField
          value={search}
          onChangeText={setSearch}
          placeholder="Produit, variété, société..."
          accessibilityLabel="Rechercher par produit, variété, société"
        />
      ) : null}
    </View>
  );

  const bar =
    campaigns.length > 0 ? (
      <FilterBar<EligibilityFilter>
        label="Éligibilité régionale"
        chips={[
          { value: "all", label: "Toutes", count: campaigns.length },
          { value: "eligible", label: "Dans ma région", count: eligibleCount },
        ]}
        selected={eligibility}
        onSelect={setEligibility}
        toggles={categories.map((c) => ({
          key: c,
          label: c,
          active: category === c,
          onToggle: () => setCategory(category === c ? ALL : c),
        }))}
        onOpenFilters={() => setFiltersOpen(true)}
        active={active}
        onReset={resetFilters}
        searching={search.trim() !== ""}
        result={resultCount(filtered.length, campaigns.length, NOUN)}
      />
    ) : undefined;

  return (
    <SafeAreaView edges={["top"]} style={styles.fill}>
      <DataList<ResellerCampaign>
        state={listState}
        onReload={reload}
        keyExtractor={(item) => item.id}
        renderItem={renderCampaign}
        header={header}
        bar={bar}
        resetKey={`${eligibility}|${category}|${search}`}
        unavailableTitle="Campagnes indisponibles"
        empty={
          hasActiveFilters
            ? {
                icon: <PackageOpen size={iconSize.hero} color={forest[700]} />,
                title: "Aucune campagne ne correspond à vos filtres",
                description:
                  "Essayez de modifier votre recherche textuelle, d'élargir la catégorie ou de désactiver le filtre régional.",
                actionLabel: "Réinitialiser les filtres",
                onAction: resetFilters,
              }
            : {
                icon: <PackageOpen size={iconSize.hero} color={forest[700]} />,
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

const renderCampaign = ({ item }: { item: ResellerCampaign }) => <CampaignCard campaign={item} />;

const styles = StyleSheet.create({
  fill: { flex: 1, backgroundColor: colors.background },
  header: { gap: spacing.md },
});
