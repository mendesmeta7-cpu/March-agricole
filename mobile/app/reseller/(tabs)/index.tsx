import { useState } from "react";
import { StyleSheet, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { ChevronDown, Compass, FilterX, Sparkles, User } from "lucide-react-native";

import {
  BannerCarousel,
  CampaignsShortcut,
  CategoryScroller,
  ProductionCard,
} from "@/components/reseller";
import {
  ActiveFilters,
  AppText,
  Button,
  DataList,
  FilterGroup,
  FilterSheet,
  FilterTrigger,
  PressableScale,
  SearchField,
  StatusNotice,
  type ActiveFilter,
} from "@/components/ui";
import { FEED_CYCLE_OPTIONS, type FeedCycleFilter, type FeedProduction } from "@/domain/reseller";
import { useDebouncedValue, useFeed, useFeedBanners, useFeedFilterOptions, useOpenCampaignsCount } from "@/hooks/reseller";
import { resellerRoutes } from "@/navigation/resellerRoutes";
import { PreviewBanner } from "@/preview/PreviewBanner";
import { usePreviewActive } from "@/preview/store";
import { colors, forest, radius, spacing, touchTarget } from "@/theme";

const ALL = "all";

/**
 * Tableau de bord du Revendeur = flux des productions publiées (FeedView du Web) : recherche,
 * filtres (catégorie, province, cycle de culture), cartes, chargement progressif par 12.
 *
 * Lot M3.1 : bannières « À la une », catégories, accès aux campagnes. Ordre mobile : recherche,
 * bannière, catégories, productions, accès aux campagnes, note de transparence.
 */
export default function ResellerDashboardScreen() {
  const preview = usePreviewActive();
  const router = useRouter();
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState(ALL);
  const [provinceId, setProvinceId] = useState(ALL);
  const [cycle, setCycle] = useState<FeedCycleFilter>("all");
  const [filtersOpen, setFiltersOpen] = useState(false);
  const debouncedSearch = useDebouncedValue(search, 350);

  const feed = useFeed({ search: debouncedSearch, category, cycle, provinceId });
  const options = useFeedFilterOptions();
  const banners = useFeedBanners();
  const campaignsCount = useOpenCampaignsCount();
  const openCampaignsCount = campaignsCount.state.status === "success" ? campaignsCount.state.data : null;
  const optionsData = options.state.status === "success" ? options.state.data : null;

  const categoryLabel = optionsData?.categories.find((c) => c.value === category)?.label ?? category;
  const provinceLabel = optionsData?.provinces.find((p) => p.id === provinceId)?.name ?? "Province choisie";
  const cycleLabel = FEED_CYCLE_OPTIONS.find((o) => o.value === cycle)?.label ?? cycle;

  const active: ActiveFilter[] = [
    ...(category !== ALL
      ? [{ key: "category", label: "Catégorie", value: categoryLabel, onRemove: () => setCategory(ALL) }]
      : []),
    ...(provinceId !== ALL
      ? [{ key: "province", label: "Province", value: provinceLabel, onRemove: () => setProvinceId(ALL) }]
      : []),
    ...(cycle !== "all" ? [{ key: "cycle", label: "Cycle", value: cycleLabel, onRemove: () => setCycle("all") }] : []),
  ];
  const hasActiveFilters = active.length > 0 || search.trim() !== "";
  // Le Web masque la bannière dès qu'un filtre est actif ; ses catégories sont au-dessus d'elle. Ici
  // les catégories sont sous la bannière : le choix d'une catégorie ne la masque pas, pour que la
  // rangée ne se déplace pas sous le doigt. Recherche, province ou cycle la masquent, comme le Web.
  const showBanner = search.trim() === "" && provinceId === ALL && cycle === "all";

  // Tirer pour actualiser : productions, bannières, compteur et, s'ils manquent, les choix des filtres
  // (actualiser du Web : bannières et compteurs du serveur, puis première page du flux).
  const reloadAll = () => {
    feed.reload();
    banners.reload();
    campaignsCount.reload();
    if (options.state.status === "error") options.reload();
  };

  const resetFilters = () => {
    setSearch("");
    setCategory(ALL);
    setProvinceId(ALL);
    setCycle("all");
  };

  const total = feed.total;
  let countText: string;
  if (feed.state.status === "loading") countText = "Chargement…";
  else if (feed.state.status === "error")
    countText = feed.state.error.code === "NOT_CONNECTED" ? "Données non connectées" : "Chargement impossible";
  else if (preview) countText = `${total ?? 0} ${(total ?? 0) > 1 ? "productions de démonstration" : "production de démonstration"}`;
  else countText = `${total ?? 0} ${(total ?? 0) > 1 ? "productions réelles trouvées" : "production réelle trouvée"}`;

  const items = feed.state.status === "success" ? feed.state.data : [];

  const header = (
    <View style={styles.header}>
      <PreviewBanner />
      <View style={styles.titleRow}>
        <AppText variant="title" accessibilityRole="header" style={styles.titleText}>
          Tableau de bord
        </AppText>
        <PressableScale
          feedback="opacity"
          onPress={() => router.push(resellerRoutes.profile)}
          accessibilityRole="button"
          accessibilityLabel="Mon profil"
          style={styles.profileButton}
        >
          <User size={20} color={forest[700]} />
        </PressableScale>
      </View>
      <View style={styles.searchRow}>
        <View style={styles.search}>
          <SearchField
            value={search}
            onChangeText={setSearch}
            placeholder="Rechercher un produit, une société..."
            accessibilityLabel="Rechercher une production"
          />
        </View>
        <FilterTrigger activeCount={active.length} onPress={() => setFiltersOpen(true)} />
      </View>
      <ActiveFilters filters={active} />
      {showBanner ? <BannerCarousel banners={banners.state} openCampaignsCount={openCampaignsCount} /> : null}
      <CategoryScroller options={options.state} selected={category} onSelect={setCategory} onRetry={options.reload} />
      <View style={styles.sectionHead}>
        <AppText variant="lead">{hasActiveFilters ? "Résultats de recherche" : "Productions disponibles"}</AppText>
        <AppText variant="caption" tone="muted" accessibilityLiveRegion="polite">
          {countText}
        </AppText>
      </View>
    </View>
  );

  const footer =
    feed.state.status === "success" && items.length > 0 ? (
      <View style={styles.footer}>
        {feed.hasMore || feed.loadMoreError ? (
          <View style={styles.more}>
            {feed.loadMoreError ? (
              <AppText variant="small" tone="danger" align="center" accessibilityLiveRegion="polite">
                Le chargement des productions suivantes a échoué. Veuillez réessayer.
              </AppText>
            ) : null}
            <Button
              label="Charger plus de productions"
              variant="outline"
              loading={feed.loadingMore}
              loadingLabel="Chargement…"
              leftIcon={<ChevronDown size={16} color={colors.textSecondary} />}
              onPress={feed.loadMore}
            />
            <AppText variant="caption" tone="muted" align="center">
              {items.length} sur {total ?? items.length} affichées
            </AppText>
          </View>
        ) : null}
        <CampaignsShortcut openCampaignsCount={openCampaignsCount} />
        {preview ? null : (
          <View style={styles.note}>
            <Sparkles size={16} color={forest[600]} />
            <View style={styles.noteTexts}>
              <AppText variant="caption" weight="bold" style={styles.noteTitle}>
                Transparence des données réelles :
              </AppText>
              <AppText variant="caption" style={styles.noteText}>
                Toutes les productions affichées proviennent d'enregistrements authentiques effectués par les sociétés
                partenaires. Les réservations fermes s'effectuent lors du passage de commande sur les campagnes ouvertes.
              </AppText>
            </View>
          </View>
        )}
      </View>
    ) : undefined;

  return (
    <SafeAreaView edges={["top"]} style={styles.fill}>
      <DataList<FeedProduction>
        state={feed.state}
        onReload={reloadAll}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => <ProductionCard production={item} />}
        header={header}
        ListFooterComponent={footer}
        unavailableTitle="Productions indisponibles"
        unavailableDescription="Le tableau de bord n'a pas pu être chargé. Vérifiez votre connexion puis réessayez."
        skeletonCount={4}
        empty={
          hasActiveFilters
            ? {
                icon: <FilterX size={28} color={forest[700]} />,
                title: "Aucune production ne correspond à vos filtres",
                description:
                  "Essayez de modifier votre recherche textuelle ou d'élargir la catégorie de produit.",
                actionLabel: "Réinitialiser les filtres",
                onAction: resetFilters,
              }
            : {
                icon: <Compass size={28} color={forest[700]} />,
                title: "Aucune production disponible pour le moment",
                description:
                  "Les sociétés partenaires n'ont pas encore publié de nouvelles productions. Revenez régulièrement pour découvrir les prochaines récoltes.",
              }
        }
      />

      <FilterSheet
        visible={filtersOpen}
        onClose={() => setFiltersOpen(false)}
        title="Filtres des productions"
        activeCount={active.length}
        onReset={() => {
          setCategory(ALL);
          setProvinceId(ALL);
          setCycle("all");
        }}
      >
        {options.state.status === "error" ? (
          <StatusNotice
            variant={options.state.error.code === "NOT_CONNECTED" ? "notConnected" : "unavailable"}
            title="Catégories et provinces indisponibles"
            description={
              options.state.error.code === "NOT_CONNECTED"
                ? options.state.error.message
                : "La liste des choix n'a pas pu être chargée."
            }
            onRetry={options.state.error.code === "NOT_CONNECTED" ? undefined : options.reload}
          />
        ) : null}
        {optionsData ? (
          <>
            <FilterGroup
              label="Catégorie"
              value={category}
              onChange={setCategory}
              options={[{ value: ALL, label: "Toutes les catégories" }, ...optionsData.categories]}
            />
            <FilterGroup
              label="Province"
              value={provinceId}
              onChange={setProvinceId}
              options={[
                { value: ALL, label: "Toutes les provinces" },
                ...optionsData.provinces.map((p) => ({ value: p.id, label: p.name })),
              ]}
            />
          </>
        ) : options.state.status === "loading" ? (
          <AppText variant="small" tone="muted">
            Chargement des catégories et des provinces…
          </AppText>
        ) : null}
        <FilterGroup label="Cycle de culture" value={cycle} onChange={setCycle} options={FEED_CYCLE_OPTIONS} />
      </FilterSheet>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1, backgroundColor: colors.background },
  header: { gap: spacing.lg },
  titleRow: { flexDirection: "row", alignItems: "center", gap: spacing.md },
  titleText: { flex: 1 },
  profileButton: {
    width: touchTarget,
    height: touchTarget,
    borderRadius: radius.full,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  searchRow: { flexDirection: "row", alignItems: "center", gap: spacing.sm },
  search: { flex: 1 },
  sectionHead: { gap: 2, marginTop: spacing.xs },
  footer: { gap: spacing.lg, marginTop: spacing.lg },
  more: { gap: spacing.sm, alignItems: "stretch" },
  note: {
    flexDirection: "row",
    gap: spacing.sm,
    padding: spacing.md,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: forest[100],
    backgroundColor: forest[50],
  },
  noteTexts: { flex: 1, gap: 2 },
  noteTitle: { color: forest[900] },
  noteText: { color: forest[800] },
});
