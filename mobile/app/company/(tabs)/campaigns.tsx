import { useMemo, useState } from "react";
import { StyleSheet, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { Info, PackageOpen, Plus } from "lucide-react-native";

import { CompanyCampaignCard } from "@/components/company";
import { AppText, Button, DataList, ExpandableText, FilterBar, SearchField, StatGrid } from "@/components/ui";
import {
  CAMPAIGN_TEXTS,
  campaignMatches,
  campaignMetrics,
  campaignTabs,
  todayUtc,
  type CampaignTab,
  type CompanyCampaignItem,
} from "@/domain/companyCampaigns";
import { useCompanyCampaigns } from "@/hooks/company";
import { formatQuantityWithUnit } from "@/lib/format";
import { useReloadOnFocus } from "@/hooks/useReloadOnFocus";
import type { ResourceState } from "@/lib/resource";
import { resultCount } from "@/lib/resultCount";
import { companyRoutes } from "@/navigation/companyRoutes";
import { PreviewBanner } from "@/preview/PreviewBanner";
import { amber, colors, emerald, forest, gray, iconSize, radius, spacing } from "@/theme";

const NOUN = { one: "campagne", many: "campagnes", none: "Aucune" } as const;

/**
 * Campagnes de la Société (CompanyCampaignsView du Web, S-05 du guide) : compteurs (total,
 * actives, volume actif par unité, brouillons), recherche, pastilles par statut effectif, cartes
 * ouvrant la fiche, rappel de fonctionnement. Le statut affiché est calculé comme sur le Web
 * (date de fin et dates limites des destinations), le statut enregistré restant celui du serveur.
 */
export default function CompanyCampaignsScreen() {
  const router = useRouter();
  const { state, reload } = useCompanyCampaigns();
  const [tab, setTab] = useState<CampaignTab>("all");
  const [search, setSearch] = useState("");
  const today = todayUtc();

  // Relecture au retour sur l'onglet (après une création, une modification, un changement de statut).
  useReloadOnFocus(reload);

  const campaigns = state.status === "success" ? state.data : null;
  const metrics = useMemo(() => (campaigns ? campaignMetrics(campaigns, today) : null), [campaigns, today]);
  const filtered = useMemo(
    () => (campaigns ?? []).filter((c) => campaignMatches(c, tab, search, today)),
    [campaigns, tab, search, today]
  );
  const listState: ResourceState<CompanyCampaignItem[]> = state.status === "success" ? { ...state, data: filtered } : state;
  const reset = () => {
    setSearch("");
    setTab("all");
  };
  const volume = metrics
    ? metrics.activeVolumeByUnit.length === 0
      ? "0"
      : metrics.activeVolumeByUnit.map((u) => formatQuantityWithUnit(u.total, u.unitLabel)).join(" · ")
    : "";

  const header = (
    <View style={styles.header}>
      <PreviewBanner />
      <AppText variant="title" accessibilityRole="header">
        {CAMPAIGN_TEXTS.title}
      </AppText>
      <ExpandableText>{CAMPAIGN_TEXTS.description}</ExpandableText>
      {campaigns ? (
        <Button
          label={CAMPAIGN_TEXTS.createAction}
          fullWidth
          leftIcon={<Plus size={iconSize.md} color={colors.onPrimary} />}
          onPress={() => router.push(companyRoutes.campaignNew())}
        />
      ) : null}
      {metrics ? (
        <StatGrid
          stats={[
            { label: CAMPAIGN_TEXTS.metricTotal, value: metrics.total },
            { label: CAMPAIGN_TEXTS.metricActive, value: metrics.active, color: emerald[700] },
            { label: CAMPAIGN_TEXTS.metricVolume, value: volume, color: forest[900] },
            { label: CAMPAIGN_TEXTS.metricDraft, value: metrics.draft, color: gray[700] },
          ]}
        />
      ) : null}
      {campaigns && campaigns.length > 0 ? (
        <SearchField
          value={search}
          onChangeText={setSearch}
          placeholder={CAMPAIGN_TEXTS.searchPlaceholder}
          accessibilityLabel="Rechercher par titre, produit, production"
        />
      ) : null}
    </View>
  );

  const tabs = metrics ? campaignTabs(metrics) : [];
  const tabLabel = tabs.find((t) => t.value === tab)?.label;
  const bar =
    campaigns && campaigns.length > 0 ? (
      <FilterBar<CampaignTab>
        label="Statut des campagnes"
        chips={tabs.map((t) => ({ value: t.value, label: t.label, count: t.count }))}
        selected={tab}
        onSelect={setTab}
        active={tab !== "all" && tabLabel ? [{ key: "status", label: "Statut", value: tabLabel, onRemove: () => setTab("all") }] : []}
        onReset={reset}
        searching={search.trim() !== ""}
        result={resultCount(filtered.length, campaigns.length, NOUN)}
      />
    ) : undefined;

  const footer = campaigns ? (
    <View style={styles.reminder}>
      <View style={styles.row}>
        <Info size={16} color={amber[800]} />
        <AppText variant="label" style={{ color: amber[900] }}>
          {CAMPAIGN_TEXTS.reminderTitle}
        </AppText>
      </View>
      <AppText variant="caption" style={{ color: amber[900] }}>
        {CAMPAIGN_TEXTS.reminder}
      </AppText>
    </View>
  ) : null;

  const empty =
    campaigns && campaigns.length === 0
      ? {
          icon: <PackageOpen size={iconSize.hero} color={forest[700]} />,
          title: CAMPAIGN_TEXTS.emptyTitle,
          description: CAMPAIGN_TEXTS.emptyDescription,
          actionLabel: CAMPAIGN_TEXTS.emptyAction,
          onAction: () => router.push(companyRoutes.campaignNew()),
        }
      : {
          icon: <PackageOpen size={iconSize.hero} color={gray[400]} />,
          title: CAMPAIGN_TEXTS.noResultTitle,
          description: CAMPAIGN_TEXTS.noResultDescription,
          actionLabel: CAMPAIGN_TEXTS.resetFilters,
          onAction: reset,
        };

  return (
    <SafeAreaView edges={["top"]} style={styles.fill}>
      <DataList<CompanyCampaignItem>
        state={listState}
        onReload={reload}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => <CompanyCampaignCard campaign={item} today={today} />}
        header={header}
        bar={bar}
        resetKey={`${tab}|${search}`}
        ListFooterComponent={footer ?? undefined}
        unavailableTitle="Campagnes indisponibles"
        empty={empty}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1, backgroundColor: colors.background },
  row: { flexDirection: "row", alignItems: "center", gap: spacing.sm },
  header: { gap: spacing.md },
  reminder: {
    gap: spacing.xs,
    marginTop: spacing.md,
    padding: spacing.md,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: amber[200],
    backgroundColor: amber[50],
  },
});
