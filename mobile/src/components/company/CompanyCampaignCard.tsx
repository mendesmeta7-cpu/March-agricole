import { memo } from "react";
import { StyleSheet, View } from "react-native";
import { useRouter } from "expo-router";
import { MapPin, Tractor } from "lucide-react-native";

import { StatusBadge } from "@/components/business";
import { AppText, Card } from "@/components/ui";
import {
  CAMPAIGN_TEXTS,
  destinationState,
  destinationsSummary,
  effectiveCampaignStatus,
  reservationRate,
  type CompanyCampaignItem,
} from "@/domain/companyCampaigns";
import { statusLabel } from "@/domain/status";
import { formatMoney, formatQuantityWithUnit, unitLabel } from "@/lib/format";
import { companyRoutes } from "@/navigation/companyRoutes";
import { amber, blue, emerald, forest, gray, radius, rose, spacing } from "@/theme";

const BAND = {
  active: emerald[600],
  completed: blue[700],
  paused: amber[500],
  cancelled: rose[600],
  draft: gray[300],
} as const;

/**
 * Carte d'une campagne (CompanyCampaignCard du Web) : bande et badge du statut effectif, produit,
 * titre, prix, volume, réservé et disponible, production adossée, destinations (trois au plus,
 * terminées signalées). L'appui ouvre la fiche, où se trouvent les actions.
 */
export const CompanyCampaignCard = memo(function CompanyCampaignCard({ campaign, today }: { campaign: CompanyCampaignItem; today: string }) {
  const router = useRouter();
  const effective = effectiveCampaignStatus(campaign, today);
  const summary = destinationsSummary(campaign.destinations, today);
  const rate = reservationRate(campaign);
  const places =
    campaign.destinations.length > 0
      ? campaign.destinations.map((d) => ({ key: d.id, name: d.cityName, expired: destinationState(d, today) === "expired" }))
      : campaign.zones.map((z) => ({ key: z.provinceId, name: z.provinceName, expired: false }));

  return (
    <Card
      onPress={() => router.push(companyRoutes.campaign(campaign.id))}
      accessibilityLabel={`${campaign.title}, ${statusLabel("campaign", effective)}, ${campaign.productName}, ${formatMoney(campaign.unitPrice, campaign.currency)} par ${unitLabel(campaign.unit)}`}
      accessibilityHint="Ouvre la fiche de la campagne"
    >
      <View style={[styles.band, { backgroundColor: BAND[effective] }]} />
      <View style={styles.body}>
        <View style={styles.head}>
          <AppText variant="caption" tone="muted" numberOfLines={2} style={styles.flex}>
            {campaign.category} · {campaign.productName}
          </AppText>
          <StatusBadge entity="campaign" status={effective} compact />
        </View>
        <AppText variant="label" numberOfLines={2}>
          {campaign.title}
        </AppText>

        <View style={styles.figures}>
          <View style={styles.figure}>
            <AppText variant="caption" tone="muted">
              {CAMPAIGN_TEXTS.unitPrice}
            </AppText>
            <AppText variant="small" weight="bold">
              {formatMoney(campaign.unitPrice, campaign.currency)}
            </AppText>
          </View>
          <View style={styles.figure}>
            <AppText variant="caption" tone="muted">
              {CAMPAIGN_TEXTS.totalVolume}
            </AppText>
            <AppText variant="small" weight="bold">
              {formatQuantityWithUnit(campaign.marketableQuantity, campaign.unit)}
            </AppText>
          </View>
        </View>

        <View style={styles.stock}>
          <View style={styles.stockRow}>
            <AppText variant="caption" style={{ color: amber[800] }}>
              {CAMPAIGN_TEXTS.reserved} : {formatQuantityWithUnit(campaign.reservedQuantity, campaign.unit)}
            </AppText>
            <AppText variant="caption" style={{ color: emerald[700] }}>
              {CAMPAIGN_TEXTS.available} : {formatQuantityWithUnit(campaign.availableQuantity, campaign.unit)}
            </AppText>
          </View>
          <View
            style={styles.track}
            accessible
            accessibilityRole="progressbar"
            accessibilityLabel={`${CAMPAIGN_TEXTS.reservationRate} : ${rate} %`}
          >
            <View style={[styles.fill, { width: `${Math.min(rate, 100)}%` }]} />
          </View>
        </View>

        <View style={styles.row}>
          <Tractor size={14} color={forest[700]} />
          <AppText variant="caption" tone="secondary" numberOfLines={2} style={styles.flex}>
            {campaign.productionTitle}
          </AppText>
        </View>

        {places.length > 0 ? (
          <View style={styles.row}>
            <MapPin size={14} color={gray[500]} />
            <AppText variant="caption" tone="secondary" numberOfLines={2} style={styles.flex}>
              {places
                .slice(0, 3)
                .map((p) => (p.expired ? `${p.name} (${CAMPAIGN_TEXTS.stateExpired.toLowerCase()})` : p.name))
                .join(" · ")}
              {places.length > 3 ? ` · +${places.length - 3}` : ""}
            </AppText>
          </View>
        ) : null}
        {summary.total > 0 && summary.expired > 0 ? (
          <AppText variant="caption" tone="muted">
            {CAMPAIGN_TEXTS.destinationsActive(summary.active)} · {CAMPAIGN_TEXTS.destinationsExpired(summary.expired)}
          </AppText>
        ) : null}
      </View>
    </Card>
  );
});

const styles = StyleSheet.create({
  flex: { flex: 1 },
  // Dans la carte, comme les cartouches du tableau de bord : collée au bord, elle dépassait des coins arrondis.
  band: { height: 3, borderRadius: radius.full, marginBottom: spacing.md },
  body: { gap: spacing.sm },
  head: { flexDirection: "row", alignItems: "center", gap: spacing.sm },
  figures: { flexDirection: "row", gap: spacing.sm },
  figure: {
    flex: 1,
    gap: 2,
    padding: spacing.sm,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: gray[100],
    backgroundColor: gray[50],
  },
  stock: { gap: spacing.xs },
  stockRow: { flexDirection: "row", flexWrap: "wrap", justifyContent: "space-between", gap: spacing.xs },
  track: { height: 6, borderRadius: radius.full, backgroundColor: gray[100], overflow: "hidden" },
  fill: { height: 6, borderRadius: radius.full, backgroundColor: amber[500] },
  row: { flexDirection: "row", alignItems: "center", gap: spacing.xs + 2 },
});
