import { useCallback, useMemo, useRef, useState } from "react";
import { StyleSheet, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useFocusEffect, useRouter } from "expo-router";
import { Info, PackageOpen, Plus } from "lucide-react-native";

import { ChipTabs, CompanyCampaignCard } from "@/components/company";
import { AppText, Button, DataList, SearchField } from "@/components/ui";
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
import { formatQuantity } from "@/lib/format";
import type { ResourceState } from "@/lib/resource";
import { companyRoutes } from "@/navigation/companyRoutes";
import { PreviewBanner } from "@/preview/PreviewBanner";
import { amber, colors, emerald, forest, gray, radius, spacing } from "@/theme";

/**
 * Campagnes de la Société (CompanyCampaignsView du Web, S-05 du guide) : compteurs (total,
 * actives, volume actif par unité, brouillons), recherche, onglets par statut effectif, cartes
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
      : metrics.activeVolumeByUnit.map((u) => `${formatQuantity(u.total)} ${u.unitLabel}`).join(" · ")
    : "";

  const header = (
    <View style={styles.header}>
      <PreviewBanner />
      <View style={styles.titleBlock}>
        <AppText variant="title" accessibilityRole="header">
          {CAMPAIGN_TEXTS.title}
        </AppText>
        <AppText variant="small" tone="muted">
          {CAMPAIGN_TEXTS.description}
        </AppText>
      </View>
      {metrics ? (
        <View style={styles.metrics}>
          <Metric label={CAMPAIGN_TEXTS.metricTotal} value={String(metrics.total)} color={colors.text} />
          <Metric label={CAMPAIGN_TEXTS.metricActive} value={String(metrics.active)} color={emerald[700]} />
          <Metric label={CAMPAIGN_TEXTS.metricVolume} value={volume} color={forest[900]} />
          <Metric label={CAMPAIGN_TEXTS.metricDraft} value={String(metrics.draft)} color={gray[700]} />
        </View>
      ) : null}
      {campaigns ? (
        <>
          <View style={styles.searchRow}>
            <View style={styles.flex}>
              <SearchField
                value={search}
                onChangeText={setSearch}
                placeholder={CAMPAIGN_TEXTS.searchPlaceholder}
                accessibilityLabel="Rechercher par titre, produit, production"
              />
            </View>
          </View>
          <Button
            label={CAMPAIGN_TEXTS.createAction}
            fullWidth
            leftIcon={<Plus size={18} color={colors.onPrimary} />}
            onPress={() => router.push(companyRoutes.campaignNew())}
          />
          {metrics ? (
            <ChipTabs<CampaignTab>
              label="Statut des campagnes"
              tabs={campaignTabs(metrics).map((t) => ({ value: t.value, label: t.label, count: t.count }))}
              selected={tab}
              onSelect={setTab}
            />
          ) : null}
        </>
      ) : null}
    </View>
  );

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
          icon: <PackageOpen size={28} color={forest[700]} />,
          title: CAMPAIGN_TEXTS.emptyTitle,
          description: CAMPAIGN_TEXTS.emptyDescription,
          actionLabel: CAMPAIGN_TEXTS.emptyAction,
          onAction: () => router.push(companyRoutes.campaignNew()),
        }
      : {
          icon: <PackageOpen size={28} color={gray[400]} />,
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
        ListFooterComponent={footer ?? undefined}
        unavailableTitle="Campagnes indisponibles"
        empty={empty}
      />
    </SafeAreaView>
  );
}

function Metric({ label, value, color }: { label: string; value: string; color: string }) {
  return (
    <View accessible accessibilityLabel={`${label} : ${value}`} style={styles.metric}>
      <AppText variant="caption" tone="muted" style={styles.metricLabel}>
        {label}
      </AppText>
      <AppText variant="lead" weight="bold" style={[styles.tabular, { color }]}>
        {value}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1, backgroundColor: colors.background },
  flex: { flex: 1 },
  row: { flexDirection: "row", alignItems: "center", gap: spacing.sm },
  header: { gap: spacing.md },
  titleBlock: { gap: spacing.xs },
  metrics: { flexDirection: "row", flexWrap: "wrap", gap: spacing.sm },
  metric: {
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
  metricLabel: { textTransform: "uppercase" },
  tabular: { fontVariant: ["tabular-nums"] },
  searchRow: { flexDirection: "row", alignItems: "center", gap: spacing.sm },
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
