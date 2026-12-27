import { memo } from "react";
import { StyleSheet, View } from "react-native";
import { useRouter } from "expo-router";
import { AlertCircle, Calendar, MapPin, ShoppingBag, Sparkles, Truck } from "lucide-react-native";

import { StatusBadge } from "@/components/business";
import { AppText, Button, Card } from "@/components/ui";
import {
  AVAILABILITY_UNKNOWN_LABEL,
  canPlaceOrder,
  orderActionLabel,
  type ResellerCampaign,
} from "@/domain/reseller";
import { formatDate, formatMoney, formatQuantityWithUnit, unitLabel } from "@/lib/format";
import { resellerRoutes } from "@/navigation/resellerRoutes";
import { amber, colors, forest, gray, radius, spacing } from "@/theme";
import { Chip } from "./Chip";
import { CompanyLine } from "./CompanyLine";
import { MediaImage } from "./MediaImage";

const MAX_PROVINCES = 4;

/**
 * Carte d'une campagne ouverte (ResellerCampaignCard du Web) : éligibilité du territoire, statut,
 * prix, stock restant réel, période, arrivages et provinces desservies. L'appui ouvre le détail ;
 * « Commander » n'est actif que si le serveur autorise la commande.
 */
export const CampaignCard = memo(function CampaignCard({ campaign }: { campaign: ResellerCampaign }) {
  const router = useRouter();
  const orderable = canPlaceOrder(campaign.access, campaign.availability);
  const blockedMessage = !orderable ? campaign.access.message : null;
  const period = `${formatDate(campaign.startDate)} ${campaign.endDate ? `→ ${formatDate(campaign.endDate)}` : "(en continu)"}`;
  const extraProvinces = campaign.servedProvinces.length - MAX_PROVINCES;

  return (
    <Card
      onPress={() => router.push(resellerRoutes.campaign(campaign.id))}
      accessibilityLabel={`${campaign.title}, ${campaign.company.name}`}
      accessibilityHint="Ouvre le détail de la campagne"
      style={campaign.access.isEligible ? styles.eligible : null}
    >
      <View style={styles.body}>
        <View style={styles.badges}>
          {campaign.access.isEligible ? (
            <Chip
              label="Votre province est desservie"
              tone="forest"
              icon={(c) => <Sparkles size={11} color={c} />}
            />
          ) : (
            <Chip label="Non desservie" />
          )}
          <StatusBadge entity="campaign" status={campaign.status} />
        </View>

        <View style={styles.head}>
          <MediaImage uri={campaign.imageUrl} label={campaign.title} compact style={styles.thumb} />
          <View style={styles.headTexts}>
            <AppText variant="label" numberOfLines={2}>
              {campaign.title}
            </AppText>
            <AppText variant="caption" tone="muted" numberOfLines={2}>
              Produit : {campaign.productName}
              {campaign.category ? ` • ${campaign.category}` : ""}
            </AppText>
            <CompanyLine company={campaign.company} />
          </View>
        </View>

        <View style={styles.figures}>
          <View style={styles.figure}>
            <AppText variant="caption" tone="muted">
              Prix unitaire
            </AppText>
            <AppText variant="label" style={styles.price}>
              {formatMoney(campaign.unitPrice, campaign.currency)}
              <AppText variant="caption" tone="muted">
                {" "}/{unitLabel(campaign.unit)}
              </AppText>
            </AppText>
          </View>
          <View style={styles.figure}>
            <AppText variant="caption" tone="muted">
              Stock restant réel
            </AppText>
            {campaign.availability.known ? (
              <AppText variant="label">{formatQuantityWithUnit(campaign.availability.quantity, campaign.unit)}</AppText>
            ) : (
              <AppText variant="caption" weight="semibold" style={styles.unknown}>
                {AVAILABILITY_UNKNOWN_LABEL}
              </AppText>
            )}
          </View>
        </View>

        <View style={styles.meta}>
          <Calendar size={14} color={gray[500]} />
          <AppText variant="caption" tone="secondary" style={styles.metaText}>
            Période : {period}
          </AppText>
        </View>
        {campaign.destinations.length > 0 ? (
          <View style={styles.meta}>
            <Truck size={14} color={gray[500]} />
            <AppText variant="caption" tone="secondary" style={styles.metaText}>
              Arrivages prévus :{" "}
              {campaign.destinations
                .map((d) => (d.expectedArrivalDate ? `${d.cityName} (${formatDate(d.expectedArrivalDate)})` : d.cityName))
                .join(", ")}
            </AppText>
          </View>
        ) : null}
        {campaign.servedProvinces.length > 0 ? (
          <View style={styles.meta}>
            <MapPin size={14} color={gray[500]} />
            <AppText variant="caption" tone="secondary" style={styles.metaText}>
              Provinces desservies : {campaign.servedProvinces.slice(0, MAX_PROVINCES).join(", ")}
              {extraProvinces > 0 ? ` +${extraProvinces}` : ""}
            </AppText>
          </View>
        ) : null}

        <View style={styles.footer}>
          {campaign.access.isEligible ? (
            <>
              {blockedMessage ? (
                <View style={styles.meta}>
                  <AlertCircle size={14} color={amber[700]} />
                  <AppText variant="caption" style={[styles.metaText, styles.unknown]}>
                    {blockedMessage}
                  </AppText>
                </View>
              ) : null}
              <Button
                label={orderActionLabel(campaign.access, campaign.availability)}
                disabled={!orderable}
                fullWidth
                leftIcon={<ShoppingBag size={16} color={orderable ? colors.onPrimary : gray[500]} />}
                onPress={() => router.push(resellerRoutes.orderForm(campaign.id))}
              />
            </>
          ) : (
            <View style={styles.notServed}>
              <AlertCircle size={16} color={amber[700]} />
              <View style={styles.metaText}>
                <AppText variant="small" weight="semibold" style={styles.notServedTitle}>
                  Non disponible dans votre région
                </AppText>
                <AppText variant="caption" tone="secondary">
                  Province non desservie.
                </AppText>
              </View>
            </View>
          )}
        </View>
      </View>
    </Card>
  );
});

const styles = StyleSheet.create({
  eligible: { borderColor: forest[200] },
  body: { gap: spacing.sm + 2 },
  badges: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: spacing.xs + 2 },
  head: { flexDirection: "row", gap: spacing.md },
  thumb: { width: 64, height: 64, borderRadius: radius.md },
  headTexts: { flex: 1, gap: 3 },
  figures: {
    flexDirection: "row",
    gap: spacing.md,
    padding: spacing.md,
    borderRadius: radius.md,
    backgroundColor: gray[50],
    borderWidth: 1,
    borderColor: gray[100],
  },
  figure: { flex: 1, gap: 2 },
  price: { color: forest[900] },
  unknown: { color: amber[800] },
  meta: { flexDirection: "row", alignItems: "flex-start", gap: spacing.xs + 2 },
  metaText: { flex: 1 },
  footer: { gap: spacing.sm, marginTop: spacing.xs },
  notServed: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: spacing.sm,
    padding: spacing.md,
    borderRadius: radius.md,
    backgroundColor: amber[50],
    borderWidth: 1,
    borderColor: amber[200],
  },
  notServedTitle: { color: amber[900] },
});
