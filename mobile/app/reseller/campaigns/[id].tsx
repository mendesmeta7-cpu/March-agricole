import { ScrollView, StyleSheet, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useLocalSearchParams, useRouter } from "expo-router";
import {
  AlertCircle,
  Calendar,
  CheckCircle2,
  Clock,
  Layers,
  MapPin,
  ShoppingBag,
  Sparkles,
  Store,
  Tag,
  TrendingUp,
  Truck,
} from "lucide-react-native";

import { StatusBadge } from "@/components/business";
import { Chip, CompanyLine, DetailSection, DetailState, MediaImage } from "@/components/reseller";
import { AppText, Button } from "@/components/ui";
import {
  AVAILABILITY_UNKNOWN_LABEL,
  canPlaceOrder,
  orderActionLabel,
  type CampaignDestination,
  type ResellerCampaign,
} from "@/domain/reseller";
import { useResellerCampaign } from "@/hooks/reseller";
import { formatAmount, formatDate, formatQuantity, formatQuantityWithUnit } from "@/lib/format";
import { resellerRoutes } from "@/navigation/resellerRoutes";
import { PreviewBanner } from "@/preview/PreviewBanner";
import { amber, colors, emerald, forest, gray, radius, spacing } from "@/theme";

/** Détail d'une campagne (ResellerCampaignDetailDrawer du Web), action de commande fixée en bas. */
export default function ResellerCampaignScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { state, reload } = useResellerCampaign(String(id ?? ""));
  const campaign = state.status === "success" ? state.data : null;

  return (
    <SafeAreaView edges={["bottom"]} style={styles.fill}>
      <ScrollView contentContainerStyle={styles.content}>
        <PreviewBanner />
        <DetailState
          state={state}
          onRetry={reload}
          unavailableTitle="Campagne indisponible"
          notFoundTitle="Campagne introuvable"
          notFoundDescription="Cette campagne n'existe pas, n'est plus ouverte ou n'est pas accessible depuis votre compte."
        >
          {(c) => <CampaignContent campaign={c} />}
        </DetailState>
      </ScrollView>
      {campaign ? <CampaignFooter campaign={campaign} /> : null}
    </SafeAreaView>
  );
}

function CampaignContent({ campaign }: { campaign: ResellerCampaign }) {
  const { availability } = campaign;
  return (
    <>
      <MediaImage uri={campaign.imageUrl} label={campaign.title} placeholder="Aucun visuel disponible" style={styles.photo} />
      <View style={styles.titleBlock}>
        <View style={styles.badges}>
          {campaign.access.isEligible ? (
            <Chip label="Province desservie" tone="forest" icon={(c) => <Sparkles size={11} color={c} />} />
          ) : (
            <Chip label="Non desservie" />
          )}
          <StatusBadge entity="campaign" status={campaign.status} />
          {campaign.category ? <Chip label={campaign.category} /> : null}
        </View>
        <AppText variant="title" accessibilityRole="header">
          {campaign.title}
        </AppText>
        <AppText variant="small" tone="muted">
          Produit de référence : {campaign.productName}
        </AppText>
      </View>

      <DetailSection title="Société productrice">
        <CompanyLine company={campaign.company} variant="full" />
      </DetailSection>

      <View style={styles.figures}>
        <View style={styles.figure} accessible accessibilityLabel={`Prix unitaire ferme : ${formatAmount(campaign.unitPrice)} ${campaign.currency} par ${campaign.unit}`}>
          <AppText variant="caption" tone="muted">
            Prix unitaire ferme
          </AppText>
          <View style={styles.figureValue}>
            <Tag size={16} color={forest[700]} />
            <AppText variant="lead" style={styles.price}>
              {formatAmount(campaign.unitPrice)}
            </AppText>
          </View>
          <AppText variant="caption" tone="secondary">
            {campaign.currency} / {campaign.unit}
          </AppText>
        </View>
        <View style={styles.figure}>
          <AppText variant="caption" tone="muted">
            Stock restant réel
          </AppText>
          {availability.known ? (
            <View style={styles.figureValue}>
              <Layers size={16} color={forest[700]} />
              <AppText variant="lead">{formatQuantity(availability.quantity)}</AppText>
            </View>
          ) : (
            <AppText variant="small" weight="semibold" style={styles.unknown}>
              {AVAILABILITY_UNKNOWN_LABEL}
            </AppText>
          )}
          {availability.known ? (
            <AppText variant="caption" tone="secondary">
              {campaign.unit}
            </AppText>
          ) : null}
        </View>
      </View>
      {campaign.minOrderQuantity > 1 ? (
        <AppText variant="small" tone="secondary">
          Minimum par commande : {formatQuantityWithUnit(campaign.minOrderQuantity, campaign.unit)}
        </AppText>
      ) : null}

      {campaign.description ? (
        <DetailSection title="Conditions et détails de la campagne">
          <AppText variant="small" tone="secondary">
            {campaign.description}
          </AppText>
        </DetailSection>
      ) : null}

      <DetailSection title="Période de disponibilité commerciale" icon={<Calendar size={18} color={forest[700]} />}>
        <View style={styles.line}>
          <Clock size={14} color={gray[500]} />
          <AppText variant="small" tone="secondary" style={styles.lineText}>
            Du <AppText variant="small" weight="bold">{formatDate(campaign.startDate, "long")}</AppText> au{" "}
            <AppText variant="small" weight="bold">
              {campaign.endDate ? formatDate(campaign.endDate, "long") : "épuisement des stocks"}
            </AppText>
          </AppText>
        </View>
      </DetailSection>

      {campaign.destinations.length > 0 ? (
        <DetailSection title="Villes d'arrivée & dépôts de retrait" icon={<Truck size={18} color={forest[700]} />}>
          {campaign.destinations.map((destination) => (
            <DestinationBlock key={destination.id} destination={destination} />
          ))}
        </DetailSection>
      ) : null}

      {campaign.servedProvinces.length > 0 ? (
        <DetailSection title="Provinces desservies par la société" icon={<MapPin size={18} color={forest[700]} />}>
          <View style={styles.badges}>
            {campaign.servedProvinces.map((province) => (
              <Chip key={province} label={province} />
            ))}
          </View>
        </DetailSection>
      ) : null}
    </>
  );
}

function DestinationBlock({ destination }: { destination: CampaignDestination }) {
  return (
    <View style={styles.destination}>
      <View style={styles.line}>
        <Store size={16} color={forest[700]} />
        <AppText variant="label" style={styles.lineText}>
          {destination.cityName}
          {destination.provinceName ? ` (${destination.provinceName})` : ""}
        </AppText>
      </View>
      {destination.expectedArrivalDate ? (
        <AppText variant="caption" tone="secondary">
          Arrivée : {formatDate(destination.expectedArrivalDate, "long")}
        </AppText>
      ) : null}
      {destination.depots.length > 0 ? (
        <View style={styles.depots}>
          <AppText variant="caption" weight="bold" tone="muted">
            Points de retrait :
          </AppText>
          {destination.depots.map((depot) => (
            <View key={depot.id} style={styles.depot}>
              <AppText variant="small" weight="semibold">
                {depot.name}
              </AppText>
              <AppText variant="caption" tone="secondary">
                {depot.commune}, {depot.address}
                {depot.quartier ? ` (${depot.quartier})` : ""}
              </AppText>
            </View>
          ))}
        </View>
      ) : null}
    </View>
  );
}

function CampaignFooter({ campaign }: { campaign: ResellerCampaign }) {
  const router = useRouter();
  const orderable = canPlaceOrder(campaign.access, campaign.availability);
  const blocked = !orderable ? campaign.access.message : null;

  return (
    <View style={styles.footer}>
      {campaign.access.isEligible && blocked ? (
        <View style={styles.line}>
          <AlertCircle size={14} color={amber[700]} />
          <AppText variant="caption" style={[styles.lineText, { color: amber[800] }]}>
            {blocked}
          </AppText>
        </View>
      ) : campaign.access.isEligible ? (
        <View style={styles.line}>
          <CheckCircle2 size={14} color={emerald[700]} />
          <AppText variant="caption" weight="semibold" style={[styles.lineText, { color: emerald[800] }]}>
            Votre région est éligible à la commande
          </AppText>
        </View>
      ) : (
        <View style={styles.line}>
          <AlertCircle size={14} color={gray[500]} />
          <AppText variant="caption" tone="secondary" style={styles.lineText}>
            Campagne hors de votre zone de livraison
          </AppText>
        </View>
      )}
      {campaign.access.isEligible ? (
        <Button
          label={orderable ? "Commander maintenant" : orderActionLabel(campaign.access, campaign.availability)}
          size="lg"
          fullWidth
          disabled={!orderable}
          leftIcon={<ShoppingBag size={18} color={orderable ? colors.onPrimary : gray[500]} />}
          onPress={() => router.push(resellerRoutes.orderForm(campaign.id))}
        />
      ) : (
        // Hors zone : le Web invite à exprimer une demande (BR-ORD-02), lien vers « Mes demandes ».
        <Button
          label="Exprimer une demande"
          variant="accent"
          size="lg"
          fullWidth
          leftIcon={<TrendingUp size={18} color={colors.onPrimary} />}
          onPress={() => router.navigate(resellerRoutes.demands)}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1, backgroundColor: colors.background },
  content: { padding: spacing.lg, gap: spacing.lg },
  photo: { width: "100%", aspectRatio: 16 / 9, borderRadius: radius.lg },
  titleBlock: { gap: spacing.sm },
  badges: { flexDirection: "row", flexWrap: "wrap", gap: spacing.xs + 2, alignItems: "center" },
  figures: { flexDirection: "row", gap: spacing.md },
  figure: {
    flex: 1,
    gap: 2,
    padding: spacing.md,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: gray[200],
    backgroundColor: colors.surface,
  },
  figureValue: { flexDirection: "row", alignItems: "center", gap: spacing.xs + 2 },
  price: { color: forest[900] },
  unknown: { color: amber[800] },
  line: { flexDirection: "row", alignItems: "flex-start", gap: spacing.sm },
  lineText: { flex: 1 },
  destination: {
    gap: spacing.xs,
    padding: spacing.md,
    borderRadius: radius.md,
    backgroundColor: gray[50],
    borderWidth: 1,
    borderColor: gray[100],
  },
  depots: { gap: spacing.xs + 2, marginTop: spacing.xs },
  depot: { paddingLeft: spacing.sm, borderLeftWidth: 2, borderLeftColor: forest[200] },
  footer: {
    gap: spacing.sm,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
    paddingBottom: spacing.md,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    backgroundColor: colors.surface,
  },
});
