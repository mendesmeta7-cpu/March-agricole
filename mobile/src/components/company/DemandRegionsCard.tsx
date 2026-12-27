import { useState } from "react";
import { StyleSheet, View } from "react-native";
import { useRouter } from "expo-router";
import { ChevronRight, MapPin } from "lucide-react-native";

import { AppText, BottomSheet, Button, EmptyState, PressableScale, StatusNotice } from "@/components/ui";
import type { DashboardBlock } from "@/domain/companyDashboard";
import {
  CHART_UNAVAILABLE,
  REGIONS_COLLAPSED,
  REGIONS_TEXTS as T,
  regionBarWidth,
  regionRankLabel,
  type DemandRegions,
  type RegionDemands,
} from "@/domain/companyInsights";
import { rankProvincesByUnit, resolveSelectedUnit } from "@/domain/unitSeries";
import { formatDate, formatQuantityWithUnit, unitLabel } from "@/lib/format";
import { companyRoutes } from "@/navigation/companyRoutes";
import { colors, forest, gray, iconSize, radius, spacing } from "@/theme";
import { ChipTabs } from "./ChipTabs";
import { DashboardCard } from "./DashboardCard";

/** Une seule teinte, plus claire à chaque rang (RANK_BARS du Web) : la longueur porte la valeur. */
const RANK_BARS = [forest[900], forest[800], forest[700], forest[600], forest[500]] as const;

/**
 * « Demandes par région » (CompanyDemandGeoChart du Web) : provinces classées dans une unité à la fois,
 * part calculée à l'intérieur de cette unité (BR-FIN-04). Une région ouvre ses demandes, avec
 * « Répondre » pour aller à la fiche.
 */
export function DemandRegionsCard({ regions }: { regions: DashboardBlock<DemandRegions> }) {
  const router = useRouter();
  const [unitKey, setUnitKey] = useState<string | null>(null);
  const [showAll, setShowAll] = useState(false);
  const [opened, setOpened] = useState<RegionDemands | null>(null);
  const [sheetVisible, setSheetVisible] = useState(false);

  if (!regions.ok) {
    return (
      <DashboardCard title={T.title} Icon={MapPin}>
        <StatusNotice variant="unavailable" title={CHART_UNAVAILABLE.title} description={CHART_UNAVAILABLE.description} />
      </DashboardCard>
    );
  }
  const { provinces, unitTotals } = regions.data;
  // Sans aucune demande lue, le bloc n'est pas affiché (Lot 6B du Web, D2).
  if (provinces.length === 0) return null;

  const multiUnit = unitTotals.length > 1;
  const unit = resolveSelectedUnit(unitTotals, unitKey);
  const ranking = unit ? rankProvincesByUnit(provinces, unit.unitKey) : [];
  const visible = showAll ? ranking : ranking.slice(0, REGIONS_COLLAPSED);

  return (
    <DashboardCard
      title={T.title}
      subtitle={multiUnit ? `${T.description} — ${T.multiUnit}` : T.description}
      Icon={MapPin}
      aside={
        ranking.length > 0 ? (
          <View style={styles.count}>
            <AppText variant="caption" weight="semibold" tone="muted">
              {ranking.length} région{ranking.length > 1 ? "s" : ""}
            </AppText>
          </View>
        ) : undefined
      }
    >
      {multiUnit && unit ? (
        <ChipTabs
          label="Unité affichée"
          tabs={unitTotals.map((u) => ({ value: u.unitKey, label: unitLabel(u.unitLabel) }))}
          selected={unit.unitKey}
          onSelect={setUnitKey}
        />
      ) : null}
      {!unit || ranking.length === 0 ? (
        <EmptyState icon={<MapPin size={iconSize.hero} color={forest[600]} />} title={T.emptyTitle} description={T.empty} />
      ) : (
        <>
          {visible.map(({ province, share }, index) => (
            <PressableScale
              key={province.provinceId || province.provinceName}
              onPress={() => {
                setOpened(province);
                setSheetVisible(true);
              }}
              scaleTo={0.99}
              accessibilityRole="button"
              accessibilityLabel={`${regionRankLabel(index)}, ${province.provinceName} : ${share.demandsCount} demande${share.demandsCount > 1 ? "s" : ""}, ${formatQuantityWithUnit(share.quantity, share.unitLabel)}, ${share.percentage} % du total`}
              accessibilityHint="Affiche les demandes de cette région"
              style={({ pressed }) => [styles.region, pressed ? styles.regionPressed : null]}
            >
              <View style={styles.regionHead}>
                <View style={styles.rank}>
                  <AppText variant="caption" weight="bold" maxFontSizeMultiplier={1.2} style={styles.rankText}>
                    {regionRankLabel(index)}
                  </AppText>
                </View>
                <AppText variant="small" weight="bold" numberOfLines={2} style={styles.flex}>
                  {province.provinceName}
                </AppText>
                <AppText variant="caption" tone="muted">
                  {share.demandsCount} demande{share.demandsCount > 1 ? "s" : ""}
                </AppText>
                <ChevronRight size={iconSize.sm} color={gray[400]} />
              </View>
              <View style={styles.track}>
                <View
                  style={[
                    styles.bar,
                    { width: regionBarWidth(share.percentage), backgroundColor: RANK_BARS[Math.min(index, RANK_BARS.length - 1)] },
                  ]}
                />
              </View>
              <View style={styles.regionFoot}>
                <AppText variant="caption" tone="muted" style={styles.flex}>
                  {formatQuantityWithUnit(share.quantity, share.unitLabel)}
                </AppText>
                <AppText variant="caption" weight="semibold" tone="muted">
                  {share.percentage} % du total
                </AppText>
              </View>
            </PressableScale>
          ))}
          {ranking.length > REGIONS_COLLAPSED ? (
            <Button
              label={showAll ? "Réduire" : `Voir tout (${ranking.length})`}
              variant="outline"
              fullWidth
              onPress={() => setShowAll((v) => !v)}
            />
          ) : null}
          <View style={styles.total}>
            <AppText variant="small" tone="muted" style={styles.flex}>
              {T.total}
            </AppText>
            <AppText variant="small" weight="bold">
              {formatQuantityWithUnit(unit.total, unit.unitLabel)}
            </AppText>
          </View>
        </>
      )}

      <BottomSheet
        visible={sheetVisible}
        onClose={() => setSheetVisible(false)}
        title={`Demandes — ${opened?.provinceName ?? ""}`}
        description={`${opened?.demandsCount ?? 0} demande(s) enregistrée(s) dans cette région.`}
      >
        {opened && opened.demands.length > 0 ? (
          opened.demands.map((demand) => (
            <View key={demand.id} style={styles.demand}>
              <View style={styles.flex}>
                <AppText variant="small" weight="bold">
                  {demand.productName}
                </AppText>
                <AppText variant="caption" tone="muted">
                  {[demand.productCategory, formatDate(demand.createdAt)].filter(Boolean).join(" · ")}
                </AppText>
                <AppText variant="small" weight="semibold" style={{ color: forest[900] }}>
                  {formatQuantityWithUnit(demand.quantity, demand.unit)}
                </AppText>
              </View>
              <Button
                label="Répondre"
                variant="outline"
                onPress={() => {
                  setSheetVisible(false);
                  router.push(companyRoutes.demand(demand.id));
                }}
              />
            </View>
          ))
        ) : (
          <AppText variant="small" tone="muted" align="center">
            {T.sheetEmpty}
          </AppText>
        )}
      </BottomSheet>
    </DashboardCard>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  count: { paddingHorizontal: spacing.sm, paddingVertical: 4, borderRadius: radius.sm, backgroundColor: gray[100] },
  region: {
    gap: spacing.sm,
    padding: spacing.md,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: gray[100],
    backgroundColor: gray[50],
  },
  regionPressed: { backgroundColor: gray[100] },
  regionHead: { flexDirection: "row", alignItems: "center", gap: spacing.sm },
  rank: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: radius.xs,
    borderWidth: 1,
    borderColor: forest[200],
    backgroundColor: forest[50],
  },
  rankText: { color: forest[900] },
  track: { height: 8, borderRadius: radius.full, overflow: "hidden", backgroundColor: gray[200] },
  bar: { height: "100%", borderRadius: radius.full },
  regionFoot: { flexDirection: "row", alignItems: "center", gap: spacing.sm },
  total: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    paddingTop: spacing.sm,
    borderTopWidth: 1,
    borderTopColor: gray[100],
  },
  demand: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    padding: spacing.md,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
});
