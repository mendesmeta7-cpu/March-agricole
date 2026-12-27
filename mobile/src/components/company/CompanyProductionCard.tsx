import { memo } from "react";
import { StyleSheet, View } from "react-native";
import { useRouter } from "expo-router";
import { Calendar, Eye, EyeOff, Megaphone, MapPin, Pencil, Scale, Sprout, Wheat } from "lucide-react-native";

import { StatusBadge } from "@/components/business";
import { Chip, MediaImage } from "@/components/reseller";
import { AppText, Button, Card } from "@/components/ui";
import {
  PRODUCTION_TEXTS,
  canLaunchCampaign,
  productionSeason,
  readyForSale,
  type CompanyProductionItem,
} from "@/domain/companyProductions";
import { statusLabel } from "@/domain/status";
import { formatQuantityWithUnit } from "@/lib/format";
import { companyRoutes } from "@/navigation/companyRoutes";
import { amber, colors, forest, gray, radius, spacing } from "@/theme";

/**
 * Carte d'une production (ProductionCard du Web) : photo, statut, visibilité, produit et
 * dénomination, titre, volume prévisionnel, site, calendrier saisonnier, campagnes et demandes
 * rattachées, puis « Modifier », « Campagne » (production récoltée seulement) et « Détail ».
 * L'appui sur la carte ouvre la fiche.
 */
export const CompanyProductionCard = memo(function CompanyProductionCard({ production }: { production: CompanyProductionItem }) {
  const router = useRouter();
  const season = productionSeason(production);
  const status = statusLabel("production", production.status);

  return (
    <Card
      onPress={() => router.push(companyRoutes.production(production.id))}
      accessibilityLabel={`${production.title}, ${status}, ${production.productName}, ${formatQuantityWithUnit(production.expectedQuantity, production.unit)}`}
      accessibilityHint="Ouvre la fiche de la production"
    >
      <View style={styles.body}>
        <View style={styles.head}>
          <MediaImage uri={production.imageUrl} label={production.title} placeholder="Cycle cultural" compact style={styles.image} />
          <View style={styles.flex}>
            <AppText variant="caption" tone="muted" numberOfLines={2}>
              {production.productName}
              {production.companyProductName ? ` · ${production.companyProductName}` : ""}
            </AppText>
            <AppText variant="label" numberOfLines={2}>
              {production.title}
            </AppText>
            <View style={styles.chips}>
              <StatusBadge entity="production" status={production.status} compact />
              <Chip
                label={production.isPublic ? PRODUCTION_TEXTS.publicLabel : PRODUCTION_TEXTS.privateLabel}
                tone={production.isPublic ? "forest" : "neutral"}
                icon={(c) => (production.isPublic ? <Eye size={12} color={c} /> : <EyeOff size={12} color={c} />)}
              />
            </View>
          </View>
        </View>

        <View style={styles.facts}>
          <View style={styles.fact}>
            <Scale size={14} color={forest[700]} />
            <AppText variant="small" weight="semibold">
              {formatQuantityWithUnit(production.expectedQuantity, production.unit)}
            </AppText>
          </View>
          <View style={styles.fact}>
            <MapPin size={14} color={gray[500]} />
            <AppText variant="small" tone="secondary" numberOfLines={2} style={styles.flex}>
              {production.locationName}
            </AppText>
          </View>
          {season.planting || season.harvest ? (
            <>
              {season.planting ? (
                <View style={styles.fact}>
                  <Sprout size={14} color={forest[600]} />
                  <AppText variant="caption" tone="secondary">
                    {PRODUCTION_TEXTS.planting} : {season.planting}
                  </AppText>
                </View>
              ) : null}
              {season.harvest ? (
                <View style={styles.fact}>
                  <Calendar size={14} color={amber[700]} />
                  <AppText variant="caption" tone="secondary">
                    {PRODUCTION_TEXTS.harvest} : {season.harvest}
                  </AppText>
                </View>
              ) : null}
            </>
          ) : (
            <AppText variant="caption" tone="muted" style={styles.italic}>
              {PRODUCTION_TEXTS.noSeason}
            </AppText>
          )}
        </View>

        {production.description ? (
          <AppText variant="caption" tone="secondary" numberOfLines={2}>
            {production.description}
          </AppText>
        ) : null}

        {production.campaignsCount > 0 || production.demandsCount > 0 || readyForSale(production) ? (
          <View style={styles.chips}>
            {production.campaignsCount > 0 ? (
              <Chip label={PRODUCTION_TEXTS.campaigns(production.campaignsCount)} tone="campaign" />
            ) : null}
            {production.demandsCount > 0 ? <Chip label={PRODUCTION_TEXTS.demands(production.demandsCount)} tone="earth" /> : null}
            {readyForSale(production) ? (
              <Chip label={PRODUCTION_TEXTS.readyForSale} tone="warning" icon={(c) => <Wheat size={12} color={c} />} />
            ) : null}
          </View>
        ) : null}

        <View style={styles.actions}>
          <View style={styles.flex}>
            <Button
              label={PRODUCTION_TEXTS.edit}
              variant="secondary"
              fullWidth
              leftIcon={<Pencil size={16} color={forest[700]} />}
              accessibilityHint="Modifier les caractéristiques du cycle"
              onPress={() => router.push(companyRoutes.productionEdit(production.id))}
            />
          </View>
          {canLaunchCampaign(production) ? (
            <View style={styles.flex}>
              <Button
                label={PRODUCTION_TEXTS.launchCampaign}
                variant="accent"
                fullWidth
                leftIcon={<Megaphone size={16} color={colors.onPrimary} />}
                accessibilityHint="Lancer une campagne sur cette récolte"
                onPress={() => router.push(companyRoutes.campaignNew(production.id))}
              />
            </View>
          ) : null}
        </View>
      </View>
    </Card>
  );
});

const styles = StyleSheet.create({
  flex: { flex: 1 },
  body: { gap: spacing.md },
  head: { flexDirection: "row", gap: spacing.md },
  image: { width: 72, height: 72, borderRadius: radius.md },
  chips: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: spacing.xs, marginTop: spacing.xs },
  facts: { gap: spacing.xs, paddingTop: spacing.sm, borderTopWidth: 1, borderTopColor: gray[100] },
  fact: { flexDirection: "row", alignItems: "center", gap: spacing.xs + 2 },
  italic: { fontStyle: "italic" },
  actions: { flexDirection: "row", gap: spacing.sm },
});
