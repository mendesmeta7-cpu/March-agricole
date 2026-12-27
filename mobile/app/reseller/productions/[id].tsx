import { StyleSheet, View } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { Building2, Calendar, Megaphone, ShoppingCart, Sparkles, Sprout, Tractor, TrendingUp } from "lucide-react-native";

import { StatusBadge } from "@/components/business";
import { Chip, CompanyLine, DetailPage, DetailSection, MediaImage } from "@/components/reseller";
import { AppText, Button, DetailScreen, InfoRow, StatusNotice, type DetailRefresh } from "@/components/ui";
import {
  AVAILABILITY_UNKNOWN_LABEL,
  canPlaceOrder,
  joinLocation,
  type CampaignOffer,
  type ProductionDetail,
} from "@/domain/reseller";
import { useProduction } from "@/hooks/reseller";
import { formatDate, formatMoney, formatQuantityWithUnit, unitLabel } from "@/lib/format";
import { formatSeasonalPeriod } from "@/lib/season";
import { resellerRoutes } from "@/navigation/resellerRoutes";
import { PreviewBanner } from "@/preview/PreviewBanner";
import { colors, emerald, forest, gray, radius, spacing } from "@/theme";

/**
 * Fiche d'une production (page /dashboard/reseller/productions/[id] du Web). Commander, ou à défaut
 * faire une demande, reste fixé en bas ; le bloc campagne explique ce qui est possible, ou pourquoi non.
 */
export default function ResellerProductionScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { state, reload } = useProduction(String(id ?? ""));

  return (
    <DetailPage
      state={state}
      onRetry={reload}
      unavailableTitle="Production indisponible"
      notFoundTitle="Production introuvable"
    >
      {(production, refresh) => <ProductionContent production={production} refresh={refresh} />}
    </DetailPage>
  );
}

function ProductionContent({ production, refresh }: { production: ProductionDetail; refresh: DetailRefresh }) {
  const planting = formatSeasonalPeriod(production.season.plantingStart, production.season.plantingEnd);
  const harvest = formatSeasonalPeriod(production.season.harvestStart, production.season.harvestEnd);
  const location = joinLocation(production.locationName, production.company.provinceName, production.company.countryName);

  return (
    <DetailScreen refresh={refresh} primary={productionAction(production)}>
      <PreviewBanner />
      <MediaImage
        uri={production.imageUrl}
        label={production.title}
        placeholder="Aucune photo enregistrée"
        style={styles.photo}
        shortWhenEmpty
      />
      <View style={styles.titleBlock}>
        <View style={styles.badges}>
          <StatusBadge entity="production" status={production.status} />
          {production.category ? <Chip label={production.category} /> : null}
        </View>
        <AppText variant="title" accessibilityRole="header">
          {production.title}
        </AppText>
        <AppText variant="small" tone="muted">
          Production agricole déclarée par {production.company.name}
        </AppText>
      </View>

      <CampaignPanel production={production} onRetry={refresh.reload} />

      <DetailSection title="Présentation de la production" icon={<Sprout size={18} color={forest[700]} />}>
        <AppText variant="small" tone="secondary">
          {production.description ||
            "Aucune note spécifique ou description complémentaire n'a été fournie par la société pour ce cycle cultural."}
        </AppText>
      </DetailSection>

      <DetailSection title="Société" icon={<Building2 size={18} color={forest[700]} />}>
        <CompanyLine company={production.company} variant="full" />
        {production.company.verified ? (
          <Chip label="Société vérifiée" tone="forest" icon={(c) => <Sparkles size={11} color={c} />} />
        ) : (
          <Chip label="Société inscrite sur la plateforme" />
        )}
      </DetailSection>

      <DetailSection title="Données prévisionnelles" icon={<Tractor size={18} color={forest[700]} />}>
        <InfoRow label="Produit" value={production.productName} />
        <InfoRow
          label="Quantité planifiée"
          value={formatQuantityWithUnit(production.expectedQuantity, production.unit)}
          emphasis
        />
        <View style={styles.season}>
          <AppText variant="small" tone="muted">
            Calendrier saisonnier
          </AppText>
          {planting ? <SeasonLine label="Plantation" period={planting} /> : null}
          {harvest ? <SeasonLine label="Récolte" period={harvest} /> : null}
          {!planting && !harvest ? (
            <AppText variant="small" tone="muted">
              Calendrier non renseigné
            </AppText>
          ) : null}
          <AppText variant="caption" tone="muted">
            Cycle récurrent — valable chaque année
          </AppText>
        </View>
        <InfoRow label="Implantation géographique" value={location} layout="stacked" />
      </DetailSection>

      <StatusNotice
        appear={false}
        variant="info"
        title="Engagement commercial & disponibilité physique"
        description="Cette fiche constitue une déclaration de production. Aucune commande ni réservation directe de stock n'est possible sans campagne active."
      />
    </DetailScreen>
  );
}

/** Action fixée en bas : commander si la campagne le permet, sinon la demande, si elle est ouverte. */
function productionAction(production: ProductionDetail) {
  const { campaign } = production;
  if (campaign.state === "open" && canPlaceOrder(campaign.offer.access, campaign.offer.availability)) {
    return <OrderButton campaignId={campaign.offer.id} />;
  }
  // Campagne illisible : le bloc le dit et propose de réessayer ; la demande reste possible (Web).
  if (!production.demandAllowed) return undefined;
  return (
    <DemandButton
      productionId={production.id}
      label={campaign.state === "open" ? "Formuler une demande sur ce produit" : "Faire une demande sur cette production"}
    />
  );
}

function OrderButton({ campaignId }: { campaignId: string }) {
  const router = useRouter();
  return (
    <Button
      label="Commander sur cette production"
      size="lg"
      fullWidth
      leftIcon={<ShoppingCart size={18} color={colors.onPrimary} />}
      onPress={() => router.push(resellerRoutes.orderForm(campaignId))}
    />
  );
}

function DemandButton({ productionId, label }: { productionId: string; label: string }) {
  const router = useRouter();
  return (
    <Button
      label={label}
      size="lg"
      fullWidth
      leftIcon={<TrendingUp size={18} color={colors.onPrimary} />}
      onPress={() => router.push(resellerRoutes.productionDemand(productionId))}
    />
  );
}

function SeasonLine({ label, period }: { label: string; period: string }) {
  return (
    <View style={styles.seasonLine} accessible accessibilityLabel={`${label} : ${period}`}>
      <Calendar size={14} color={forest[600]} />
      <AppText variant="small" tone="secondary">
        {label} : <AppText variant="small" weight="bold">{period}</AppText>
      </AppText>
    </View>
  );
}

/** Ce que la production permet : commander sur la campagne ouverte, faire une demande, ou pourquoi non. */
function CampaignPanel({ production, onRetry }: { production: ProductionDetail; onRetry: () => void }) {
  const { campaign } = production;

  if (campaign.state === "unavailable") {
    return (
      <StatusNotice
        variant="unavailable"
        title="Campagne non vérifiée"
        description={`Nous n'avons pas pu vérifier si une campagne est ouverte sur cette production. Réessayez pour voir la campagne et, le cas échéant, commander.${
          production.demandAllowed ? " Vous pouvez tout de même formuler une demande." : ""
        }`}
        onRetry={onRetry}
      />
    );
  }

  if (campaign.state === "none") {
    return <DirectDemand production={production} />;
  }

  return <OpenCampaign offer={campaign.offer} production={production} />;
}

/**
 * Sans campagne ouverte : demande directe sur la production (lot M5), si le serveur l'autorise
 * (statut « en culture » ou « récoltée » sur le Web). Le bouton est fixé en bas de la fiche.
 */
function DirectDemand({ production }: { production: ProductionDetail }) {
  return (
    <View style={[styles.panel, styles.panelQuiet]}>
      <View style={styles.panelHead}>
        <TrendingUp size={18} color={emerald[700]} />
        <AppText variant="label">Demande directe</AppText>
      </View>
      <AppText variant="small" tone="secondary">
        {production.demandAllowed
          ? "Vous souhaitez réserver ou acheter une partie de cette récolte ? Transmettez vos volumes cibles et votre province à la société."
          : "Cette production n'est pas encore ouverte aux demandes."}
      </AppText>
    </View>
  );
}

function OpenCampaign({ offer, production }: { offer: CampaignOffer; production: ProductionDetail }) {
  const router = useRouter();
  const orderable = canPlaceOrder(offer.access, offer.availability);
  const { access, availability } = offer;
  const deadline = offer.destinationDeadlineDate
    ? `Commandes${offer.destinationCityName ? ` à ${offer.destinationCityName}` : ""} jusqu'au ${formatDate(offer.destinationDeadlineDate, "long")}`
    : offer.endDate
      ? `Fin de campagne le ${formatDate(offer.endDate, "long")}`
      : null;
  const outOfStock = availability.known && (availability.quantity <= 0 || access.reason === "OUT_OF_STOCK");

  return (
    <View style={styles.panel}>
      <View style={styles.panelHead}>
        <Megaphone size={18} color={emerald[700]} />
        <AppText variant="label">Campagne ouverte</AppText>
      </View>
      <AppText variant="small" tone="secondary">
        Une campagne est actuellement ouverte sur cette production. Vous pouvez passer commande et réserver vos volumes
        immédiatement.
      </AppText>
      <View style={styles.figures}>
        <InfoRow label="Prix unitaire" value={`${formatMoney(offer.unitPrice, offer.currency)} / ${unitLabel(offer.unit)}`} emphasis />
        <InfoRow
          label="Stock disponible"
          value={availability.known ? formatQuantityWithUnit(availability.quantity, offer.unit) : AVAILABILITY_UNKNOWN_LABEL}
        />
        {offer.minOrderQuantity > 1 ? (
          <InfoRow label="Commande minimum" value={formatQuantityWithUnit(offer.minOrderQuantity, offer.unit)} />
        ) : null}
        {orderable && deadline ? (
          <AppText variant="caption" weight="semibold" style={styles.deadline}>
            {deadline}
          </AppText>
        ) : null}
      </View>

      {orderable ? null : access.isEligible && !availability.known && access.reason !== "DESTINATION_DEADLINE_EXPIRED" && access.reason !== "CAMPAIGN_NOT_OPEN" ? (
        <StatusNotice
          appear={false}
          variant="unavailable"
          title={AVAILABILITY_UNKNOWN_LABEL}
          description="Le stock disponible de cette campagne ne peut pas être vérifié pour le moment. La commande est temporairement désactivée ; veuillez réessayer plus tard."
        />
      ) : access.reason === "DESTINATION_DEADLINE_EXPIRED" ? (
        <StatusNotice
          appear={false}
          variant="info"
          title={`Période de commande terminée${offer.destinationCityName ? ` à ${offer.destinationCityName}` : ""}`}
          description={
            access.message ??
            "La date limite de commande pour votre destination est dépassée. Vos commandes existantes restent valides."
          }
        />
      ) : access.isEligible && outOfStock ? (
        <StatusNotice
          appear={false}
          variant="info"
          title="Stock disponible épuisé sur cette campagne"
          description="Le volume commercialisable de cette campagne a été entièrement réservé."
        />
      ) : !access.isEligible ? (
        <StatusNotice
          appear={false}
          variant="info"
          title="Non disponible dans votre région"
          description="Cette campagne dessert d'autres destinations."
        />
      ) : (
        <StatusNotice
          appear={false}
          variant="info"
          title="Commande fermée"
          description={access.message ?? "Cette campagne n'est pas ouverte à la commande actuellement."}
        />
      )}

      {/* Commande impossible : la demande devient l'action principale, fixée en bas de la fiche. */}
      {production.demandAllowed && orderable ? (
        <Button
          label="Ou formuler une demande spécifique"
          variant="ghost"
          fullWidth
          leftIcon={<TrendingUp size={16} color={forest[700]} />}
          onPress={() => router.push(resellerRoutes.productionDemand(production.id))}
        />
      ) : null}

      <Button
        label="Voir le détail de la campagne"
        variant="outline"
        fullWidth
        onPress={() => router.push(resellerRoutes.campaign(offer.id))}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  photo: { width: "100%", aspectRatio: 4 / 3, borderRadius: radius.lg },
  titleBlock: { gap: spacing.sm },
  badges: { flexDirection: "row", flexWrap: "wrap", gap: spacing.xs + 2, alignItems: "center" },
  panel: {
    gap: spacing.md,
    padding: spacing.lg,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: emerald[200],
    backgroundColor: emerald[50],
  },
  panelQuiet: { backgroundColor: colors.surface },
  panelHead: { flexDirection: "row", alignItems: "center", gap: spacing.sm },
  figures: {
    gap: spacing.sm,
    padding: spacing.md,
    borderRadius: radius.md,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: gray[200],
  },
  deadline: { color: emerald[800] },
  season: { gap: spacing.xs + 2 },
  seasonLine: { flexDirection: "row", alignItems: "center", gap: spacing.sm },
});
