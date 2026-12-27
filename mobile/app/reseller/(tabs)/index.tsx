import { useState } from "react";
import { StyleSheet, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { ChevronDown, Compass, FilterX, Sparkles } from "lucide-react-native";

import { PushCard } from "@/components/account/PushCard";
import { AdvantagesCard } from "@/components/app/AdvantagesCard";
import {
  BannerCarousel,
  CampaignsShortcut,
  CategoryScroller,
  HomeHeader,
  ProductionCard,
} from "@/components/reseller";
import {
  AppText,
  Button,
  DataList,
  FilterBar,
  FilterGroup,
  FilterSheet,
  SearchField,
  StatusNotice,
  type ActiveFilter,
} from "@/components/ui";
import { FEED_CYCLE_OPTIONS, type FeedCycleFilter, type FeedProduction } from "@/domain/reseller";
import {
  useDebouncedValue,
  useFeed,
  useFeedBanners,
  useFeedFilterOptions,
  useOpenCampaignsCount,
  useResellerSummary,
} from "@/hooks/reseller";
import { useReloadOnFocus } from "@/hooks/useReloadOnFocus";
import { useOrderChanges } from "@/orders/OrderChangesProvider";
import { PreviewBanner } from "@/preview/PreviewBanner";
import { usePreviewActive } from "@/preview/store";
import { colors, forest, iconSize, radius, spacing } from "@/theme";

const ALL = "all";
/** Pastilles de la barre de filtres : libellés courts des mêmes choix (le panneau garde les libellés du Web). */
const CYCLE_CHIPS = FEED_CYCLE_OPTIONS.map((o) => (o.value === "all" ? { ...o, label: "Tous les cycles" } : o));

/**
 * Accueil du Revendeur : en-tête (photo, salutation, cloche), puis flux des productions publiées (FeedView
 * du Web) avec recherche, bannières « À la une », catégories et filtres, chargement progressif par 12.
 * Ni raccourcis, ni bloc « À suivre », ni pastille : les changements des commandes sont signalés sur
 * l'onglet « Commandes » (ADR-111).
 *
 * Pendant une recherche, seuls la recherche, les catégories et les résultats restent affichés.
 */
export default function ResellerDashboardScreen() {
  const preview = usePreviewActive();
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState(ALL);
  const [provinceId, setProvinceId] = useState(ALL);
  const [cycle, setCycle] = useState<FeedCycleFilter>("all");
  const [filtersOpen, setFiltersOpen] = useState(false);
  const debouncedSearch = useDebouncedValue(search, 350);

  const summary = useResellerSummary();
  const { refresh: refreshOrders } = useOrderChanges();
  const feed = useFeed({ search: debouncedSearch, category, cycle, provinceId });
  const options = useFeedFilterOptions();
  const banners = useFeedBanners();
  const campaignsCount = useOpenCampaignsCount();
  // Retour sur l'accueil après une modification du profil : photo, nom et lieu sont relus.
  useReloadOnFocus(summary.reload);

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
  const searching = search.trim() !== "";
  const hasActiveFilters = active.length > 0 || searching;
  // Le Web masque la bannière dès qu'un filtre est actif ; ses catégories sont au-dessus d'elle. Ici
  // les catégories sont sous la bannière : le choix d'une catégorie ne la masque pas, pour que la
  // rangée ne se déplace pas sous le doigt. Recherche, province ou cycle la masquent, comme le Web.
  const showBanner = !searching && provinceId === ALL && cycle === "all";

  // Tirer pour actualiser : en-tête, pastille des commandes, productions, bannières, compteur et, s'ils
  // manquent, les choix des filtres.
  const reloadAll = () => {
    summary.reload();
    void refreshOrders();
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
  let countText: string | null;
  if (feed.state.status === "loading") countText = "Chargement…";
  else if (feed.state.status === "error")
    countText = feed.state.error.code === "NOT_CONNECTED" ? "Données non connectées" : null;
  else if (preview) countText = `${total ?? 0} ${(total ?? 0) > 1 ? "productions de démonstration" : "production de démonstration"}`;
  else countText = `${total ?? 0} ${(total ?? 0) > 1 ? "productions réelles trouvées" : "production réelle trouvée"}`;

  const items = feed.state.status === "success" ? feed.state.data : [];

  const header = (
    <View style={styles.header}>
      <PreviewBanner />
      <HomeHeader summary={summary.state} />
      <SearchField
        value={search}
        onChangeText={setSearch}
        placeholder="Rechercher un produit, une société..."
        accessibilityLabel="Rechercher une production"
      />
      {searching ? null : <PushCard place="dashboard" />}
      {showBanner ? <BannerCarousel banners={banners.state} openCampaignsCount={openCampaignsCount} /> : null}
      <CategoryScroller options={options.state} selected={category} onSelect={setCategory} onRetry={options.reload} />
      <AppText variant="lead" accessibilityRole="header">
        {hasActiveFilters ? "Résultats de recherche" : "Productions disponibles"}
      </AppText>
    </View>
  );

  const bar = (
    <FilterBar<FeedCycleFilter>
      label="Cycle de culture"
      chips={CYCLE_CHIPS}
      selected={cycle}
      onSelect={setCycle}
      onOpenFilters={() => setFiltersOpen(true)}
      active={active}
      onReset={resetFilters}
      searching={searching}
      result={countText}
    />
  );

  const footer =
    feed.state.status === "success" ? (
      <View style={styles.footer}>
        {items.length > 0 && (feed.hasMore || feed.loadMoreError) ? (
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
              leftIcon={<ChevronDown size={iconSize.sm} color={colors.textSecondary} />}
              onPress={feed.loadMore}
            />
            <AppText variant="caption" tone="muted" align="center">
              {items.length} sur {total ?? items.length} affichées
            </AppText>
          </View>
        ) : null}
        {items.length > 0 ? <CampaignsShortcut openCampaignsCount={openCampaignsCount} /> : null}
        {preview || items.length === 0 ? null : (
          <View style={styles.note}>
            <Sparkles size={iconSize.sm} color={forest[600]} />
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
        {hasActiveFilters ? null : <AdvantagesCard accountType="reseller" />}
      </View>
    ) : undefined;

  return (
    <SafeAreaView edges={["top"]} style={styles.fill}>
      <DataList<FeedProduction>
        state={feed.state}
        onReload={reloadAll}
        keyExtractor={(item) => item.id}
        renderItem={renderProduction}
        header={header}
        bar={bar}
        resetKey={`${category}|${provinceId}|${cycle}|${debouncedSearch}`}
        ListFooterComponent={footer}
        unavailableTitle="Productions indisponibles"
        unavailableDescription="Le tableau de bord n'a pas pu être chargé. Vérifiez votre connexion puis réessayez."
        skeletonCount={4}
        empty={
          hasActiveFilters
            ? {
                icon: <FilterX size={iconSize.hero} color={forest[700]} />,
                title: "Aucune production ne correspond à vos filtres",
                description:
                  "Essayez de modifier votre recherche textuelle ou d'élargir la catégorie de produit.",
                actionLabel: "Réinitialiser les filtres",
                onAction: resetFilters,
              }
            : {
                icon: <Compass size={iconSize.hero} color={forest[700]} />,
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

const renderProduction = ({ item }: { item: FeedProduction }) => <ProductionCard production={item} />;

const styles = StyleSheet.create({
  fill: { flex: 1, backgroundColor: colors.background },
  header: { gap: spacing.lg },
  footer: { gap: spacing.lg, marginTop: spacing.lg },
  more: { gap: spacing.sm, alignItems: "stretch" },
  note: {
    flexDirection: "row",
    gap: spacing.sm,
    padding: spacing.md,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: forest[100],
    backgroundColor: forest[50],
  },
  noteTexts: { flex: 1, gap: 2 },
  noteTitle: { color: forest[900] },
  noteText: { color: forest[800] },
});
