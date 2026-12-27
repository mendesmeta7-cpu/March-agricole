import { memo } from "react";
import { StyleSheet, View } from "react-native";
import { useRouter } from "expo-router";
import { AlertCircle, ChevronRight, Megaphone, ShoppingCart } from "lucide-react-native";

import { StatusBadge } from "@/components/business";
import { AppText, Button, Card } from "@/components/ui";
import {
  AVAILABILITY_UNKNOWN_LABEL,
  canPlaceOrder,
  orderActionLabel,
  type FeedProduction,
} from "@/domain/reseller";
import { formatAmount, formatQuantityWithUnit, unitLabel } from "@/lib/format";
import { resellerRoutes } from "@/navigation/resellerRoutes";
import { amber, colors, forest, gray, radius, spacing } from "@/theme";
import { Chip } from "./Chip";
import { CompanyLine } from "./CompanyLine";
import { MediaImage } from "./MediaImage";

/**
 * Carte d'une production du flux (FeedProductionCard du Web), en ligne pour la lecture sur
 * téléphone : vignette, société, produit, prix et disponible de la campagne ouverte, action.
 * L'appui sur la carte ouvre la fiche ; « Commander » ouvre directement le formulaire.
 */
export const ProductionCard = memo(function ProductionCard({ production }: { production: FeedProduction }) {
  const router = useRouter();
  const campaign = production.campaign;
  const orderable = campaign ? canPlaceOrder(campaign.access, campaign.availability) : false;
  const showTitle = production.title !== production.productName;

  return (
    <Card
      padding="sm"
      onPress={() => router.push(resellerRoutes.production(production.id))}
      accessibilityLabel={`${production.productName}, ${production.company.name}`}
      accessibilityHint="Ouvre la fiche de la production"
    >
      <View style={styles.top}>
        <MediaImage uri={production.imageUrl} label={production.title} compact style={styles.thumb} />
        <View style={styles.main}>
          <CompanyLine company={production.company} />
          <AppText variant="label" numberOfLines={2}>
            {production.productName}
          </AppText>
          {showTitle ? (
            <AppText variant="caption" tone="muted" numberOfLines={2}>
              {production.title}
            </AppText>
          ) : null}
          <View style={styles.chips}>
            {campaign ? (
              <Chip label="Campagne" tone="campaign" icon={(c) => <Megaphone size={11} color={c} />} />
            ) : (
              <StatusBadge entity="production" status={production.status} />
            )}
            {production.category ? <Chip label={production.category} /> : null}
          </View>
        </View>
      </View>

      <View style={styles.bottom}>
        {campaign ? (
          <View style={styles.figures}>
            <AppText variant="label" style={styles.price} numberOfLines={1}>
              {formatAmount(campaign.unitPrice)}{" "}
              <AppText variant="caption" weight="bold" style={styles.priceUnit}>
                {campaign.currency}/{unitLabel(campaign.unit)}
              </AppText>
            </AppText>
            {campaign.availability.known ? (
              <AppText variant="caption" tone="secondary" weight="semibold">
                {formatQuantityWithUnit(campaign.availability.quantity, campaign.unit)} disponibles
              </AppText>
            ) : (
              <AppText variant="caption" weight="semibold" style={styles.unknown}>
                {AVAILABILITY_UNKNOWN_LABEL}
              </AppText>
            )}
          </View>
        ) : (
          <View style={styles.figures}>
            <AppText variant="caption" tone="muted">
              Quantité planifiée
            </AppText>
            <AppText variant="label" style={styles.price}>
              {formatQuantityWithUnit(production.expectedQuantity, production.unit)}
            </AppText>
          </View>
        )}

        {campaign && orderable ? (
          <Button
            label="Commander"
            leftIcon={<ShoppingCart size={16} color={colors.onPrimary} />}
            onPress={() => router.push(resellerRoutes.orderForm(campaign.id))}
          />
        ) : campaign ? (
          <View style={styles.blocked}>
            <AlertCircle size={14} color={campaign.access.isEligible ? gray[500] : amber[700]} />
            <AppText variant="caption" weight="semibold" tone="secondary" numberOfLines={2} style={styles.blockedText}>
              {campaign.access.isEligible ? orderActionLabel(campaign.access, campaign.availability) : "Hors zone"}
            </AppText>
          </View>
        ) : (
          <View style={styles.blocked}>
            <AppText variant="caption" weight="semibold" tone="secondary">
              Voir le détail
            </AppText>
            <ChevronRight size={14} color={gray[400]} />
          </View>
        )}
      </View>
    </Card>
  );
});

const styles = StyleSheet.create({
  top: { flexDirection: "row", gap: spacing.md },
  thumb: { width: 84, height: 84, borderRadius: radius.md },
  main: { flex: 1, gap: 3 },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: spacing.xs, marginTop: 2 },
  bottom: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: spacing.md,
    marginTop: spacing.md,
    paddingTop: spacing.sm,
    borderTopWidth: 1,
    borderTopColor: gray[100],
  },
  figures: { flex: 1, gap: 1 },
  price: { color: forest[900] },
  priceUnit: { color: forest[600] },
  unknown: { color: amber[700] },
  blocked: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    maxWidth: "50%",
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs + 2,
    borderRadius: radius.sm,
    backgroundColor: gray[50],
    borderWidth: 1,
    borderColor: gray[200],
  },
  blockedText: { flexShrink: 1 },
});
