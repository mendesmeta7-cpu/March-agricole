import { useCallback, useRef } from "react";
import { StyleSheet, View } from "react-native";
import { useFocusEffect, useLocalSearchParams, useRouter } from "expo-router";
import {
  Building2,
  Calendar,
  CheckCircle2,
  FileText,
  Info,
  MapPin,
  Package,
  Scale,
  Send,
  Sprout,
} from "lucide-react-native";

import { Chip, DetailSection, DetailState, MediaImage } from "@/components/reseller";
import { AppText, Button, InfoRow, Screen, StatusNotice } from "@/components/ui";
import { demandReference } from "@/domain/demands";
import {
  DEMAND_DETAIL_TEXTS,
  PROPOSAL_TEXTS,
  compatibleLabel,
  demandResellerTypeLabel,
  eligibleProductions,
  responseDisplay,
  responseHasTerms,
  responseWithoutTermsText,
  type CompanyDemandResponse,
  type MarketDemand,
  type MarketDemandDetail,
} from "@/domain/marketDemands";
import { formatEstimatedDeliveryDate } from "@/domain/estimatedDeliveryDate";
import { statusLabel } from "@/domain/status";
import { useMarketDemand } from "@/hooks/company";
import { formatDate, formatMoney, formatQuantity, formatQuantityWithUnit, unitLabel } from "@/lib/format";
import { companyRoutes } from "@/navigation/companyRoutes";
import { PreviewBanner } from "@/preview/PreviewBanner";
import { amber, colors, earth, emerald, forest, gray, radius, rose, spacing } from "@/theme";

/**
 * Fiche d'une demande pour la Société (CompanyDemandDetailView du Web) : produit, quantité,
 * destination, période, précisions et profil du revendeur ; puis la réponse déjà enregistrée par la
 * société, ou l'accès au formulaire de proposition. Une réponse existante illisible bloque la
 * proposition, comme sur le Web (aucune proposition en double).
 */
export default function CompanyDemandScreen() {
  const { id, avis } = useLocalSearchParams<{ id: string; avis?: string }>();
  const { state, reload } = useMarketDemand(String(id ?? ""));

  // Relecture au retour sur l'écran (après une proposition).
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

  return (
    <Screen edges={["bottom"]} scroll>
      <PreviewBanner />
      {typeof avis === "string" && avis ? (
        <StatusNotice variant="info" title={PROPOSAL_TEXTS.successTitle} description={avis} />
      ) : null}
      <DetailState
        state={state}
        onRetry={reload}
        unavailableTitle="Demande indisponible"
        notFoundTitle="Demande introuvable"
        notFoundDescription="Cette demande n'existe pas ou n'est pas visible pour votre société."
      >
        {(detail) => <DemandContent detail={detail} onRetry={reload} />}
      </DetailState>
    </Screen>
  );
}

function DemandContent({ detail, onRetry }: { detail: MarketDemandDetail; onRetry: () => void }) {
  const { demand, reseller } = detail;
  const quantityText = formatQuantityWithUnit(demand.quantity, demand.unit);
  const period = demand.periodStart
    ? `${formatDate(demand.periodStart, "long")} → ${demand.periodEnd ? formatDate(demand.periodEnd, "long") : "Non précisée"}`
    : DEMAND_DETAIL_TEXTS.periodFallback;

  return (
    <>
      <View style={styles.titleBlock}>
        <AppText variant="caption" tone="muted">
          Examen de la demande {demandReference(demand.id)}
        </AppText>
        <AppText variant="title" accessibilityRole="header">
          {DEMAND_DETAIL_TEXTS.title(demand.productName)}
        </AppText>
        <AppText variant="small" tone="muted">
          {DEMAND_DETAIL_TEXTS.description(quantityText, demand.provinceName)}
        </AppText>
        <View style={styles.row}>
          <Chip
            label={
              demand.status === "active"
                ? DEMAND_DETAIL_TEXTS.statusActive
                : DEMAND_DETAIL_TEXTS.statusOther(statusLabel("demand", demand.status))
            }
            tone={demand.status === "active" ? "forest" : "neutral"}
          />
        </View>
      </View>

      <DetailSection title="Fiche de la demande" icon={<FileText size={18} color={forest[700]} />}>
        <View style={styles.product}>
          <View style={styles.thumb}>
            {demand.productImageUrl ? (
              <MediaImage uri={demand.productImageUrl} label={demand.productName} compact style={styles.thumbImage} />
            ) : (
              <Package size={28} color={earth[700]} />
            )}
          </View>
          <View style={styles.flex}>
            {demand.productCategory ? (
              <View style={styles.row}>
                <Chip label={demand.productCategory} tone="earth" />
              </View>
            ) : null}
            <AppText variant="lead" weight="bold">
              {demand.productName}
            </AppText>
            <AppText variant="caption" tone="muted">
              {DEMAND_DETAIL_TEXTS.published(formatDate(demand.createdAt, "long"))}
            </AppText>
          </View>
        </View>

        <View style={[styles.block, styles.quantityBlock]}>
          <Scale size={20} color={forest[700]} />
          <View style={styles.flex}>
            <AppText variant="caption" weight="semibold" style={styles.blockLabel}>
              {DEMAND_DETAIL_TEXTS.quantity}
            </AppText>
            <AppText variant="lead" weight="bold" style={{ color: forest[950] }}>
              {formatQuantity(demand.quantity)}{" "}
              <AppText variant="small" style={{ color: forest[700] }}>
                {unitLabel(demand.unit, demand.quantity) || demand.unit}
              </AppText>
            </AppText>
          </View>
        </View>

        <View style={[styles.block, styles.destinationBlock]}>
          <MapPin size={20} color={earth[700]} />
          <View style={styles.flex}>
            <AppText variant="caption" weight="semibold" style={[styles.blockLabel, { color: earth[700] }]}>
              {DEMAND_DETAIL_TEXTS.destination}
            </AppText>
            <AppText variant="body" weight="bold" style={{ color: earth[950] }}>
              {demand.provinceName}
              {demand.city ? ` (${demand.city})` : ""}
            </AppText>
            {demand.countryName ? (
              <AppText variant="caption" style={{ color: earth[700] }}>
                {demand.countryName}
              </AppText>
            ) : null}
          </View>
        </View>

        <View style={styles.period}>
          <Calendar size={16} color={gray[500]} />
          <AppText variant="small" style={styles.flex}>
            <AppText variant="small" weight="bold">
              {DEMAND_DETAIL_TEXTS.periodLabel}
            </AppText>{" "}
            {period}
          </AppText>
        </View>

        {demand.notes ? (
          <View style={styles.notes}>
            <View style={styles.row}>
              <FileText size={14} color={amber[700]} />
              <AppText variant="caption" weight="bold" style={{ color: amber[900] }}>
                {DEMAND_DETAIL_TEXTS.notesTitle}
              </AppText>
            </View>
            <AppText variant="small" style={styles.notesText}>
              « {demand.notes} »
            </AppText>
          </View>
        ) : null}
      </DetailSection>

      <DetailSection title={DEMAND_DETAIL_TEXTS.resellerTitle} icon={<Building2 size={18} color={forest[700]} />}>
        <View style={styles.reseller}>
          <View style={styles.flex}>
            <AppText variant="body" weight="bold">
              {reseller?.businessName || DEMAND_DETAIL_TEXTS.resellerFallback}
            </AppText>
            <AppText variant="caption" tone="muted">
              {DEMAND_DETAIL_TEXTS.locality(reseller?.city || demand.city || demand.provinceName)}
            </AppText>
          </View>
          <Chip label={demandResellerTypeLabel(reseller?.resellerType ?? null)} tone="earth" />
        </View>
      </DetailSection>

      <ProposalBlock detail={detail} onRetry={onRetry} />
    </>
  );
}

/** Colonne de droite du Web : réponse enregistrée, blocage, ou formulaire de proposition. */
function ProposalBlock({ detail, onRetry }: { detail: MarketDemandDetail; onRetry: () => void }) {
  const router = useRouter();
  const { demand, productions, proposalUnavailable } = detail;

  if (demand.myResponse) return <ResponseCard response={demand.myResponse} demand={demand} />;

  if (proposalUnavailable) {
    return (
      <StatusNotice
        variant="unavailable"
        title={DEMAND_DETAIL_TEXTS.proposalUnverifiedTitle}
        description={DEMAND_DETAIL_TEXTS.proposalUnverified}
        onRetry={onRetry}
      />
    );
  }

  const matching = productions ? eligibleProductions(productions, demand.productId) : null;

  return (
    <DetailSection title={DEMAND_DETAIL_TEXTS.formTitle} icon={<Send size={18} color={earth[800]} />}>
      {matching === null ? (
        <StatusNotice
          variant="unavailable"
          title={DEMAND_DETAIL_TEXTS.productionsUnavailableTitle}
          description={DEMAND_DETAIL_TEXTS.productionsUnavailable}
          onRetry={onRetry}
        />
      ) : matching.length === 0 ? (
        <View style={styles.noProduction}>
          <View style={styles.row}>
            <Info size={16} color={amber[700]} />
            <AppText variant="small" weight="bold" style={[styles.flex, { color: amber[900] }]}>
              {DEMAND_DETAIL_TEXTS.noProductionTitle}
            </AppText>
          </View>
          <AppText variant="caption" style={{ color: amber[800] }}>
            {DEMAND_DETAIL_TEXTS.noProduction(demand.productName)}
          </AppText>
          <Button
            label={DEMAND_DETAIL_TEXTS.manageProductions}
            variant="outline"
            leftIcon={<Sprout size={16} color={earth[700]} />}
            onPress={() => router.navigate(companyRoutes.productions)}
          />
        </View>
      ) : (
        <>
          <View style={styles.row}>
            <CheckCircle2 size={16} color={emerald[700]} />
            <AppText variant="small" weight="semibold" style={[styles.flex, { color: emerald[700] }]}>
              {compatibleLabel(matching.length)}
            </AppText>
          </View>
          <AppText variant="caption" tone="muted">
            {PROPOSAL_TEXTS.description}
          </AppText>
          <Button
            label={PROPOSAL_TEXTS.title}
            fullWidth
            leftIcon={<Send size={18} color={colors.onPrimary} />}
            onPress={() => router.push(companyRoutes.propose(demand.id))}
          />
        </>
      )}
    </DetailSection>
  );
}

function ResponseCard({ response, demand }: { response: CompanyDemandResponse; demand: MarketDemand }) {
  const display = responseDisplay(response.status);
  const hasTerms = responseHasTerms(response);
  const unit = response.unit || demand.unit;
  const tone =
    display.tone === "danger"
      ? { border: rose[200], bg: rose[50] }
      : display.tone === "neutral"
        ? { border: gray[200], bg: gray[50] }
        : { border: emerald[200], bg: emerald[50] };

  return (
    <View style={[styles.response, { borderColor: tone.border, backgroundColor: tone.bg }]}>
      <View style={styles.row}>
        <CheckCircle2 size={18} color={emerald[700]} />
        <AppText variant="label" style={styles.flex} accessibilityRole="header">
          {display.title}
        </AppText>
      </View>
      {hasTerms ? (
        <>
          <InfoRow label={DEMAND_DETAIL_TEXTS.termsQuantity} value={formatQuantityWithUnit(response.proposedQuantity, unit)} emphasis />
          <InfoRow label={DEMAND_DETAIL_TEXTS.termsPrice} value={`${formatMoney(response.unitPrice, response.currency)}/${unit}`} emphasis />
          <InfoRow
            label={DEMAND_DETAIL_TEXTS.termsTotal}
            value={formatMoney(response.proposedQuantity * response.unitPrice, response.currency)}
            emphasis
          />
          {response.productionTitle ? (
            <InfoRow label={DEMAND_DETAIL_TEXTS.termsProduction} value={response.productionTitle} layout="stacked" />
          ) : null}
          {formatEstimatedDeliveryDate(response.estimatedDeliveryDate) ? (
            <InfoRow label="Livraison estimée" value={formatEstimatedDeliveryDate(response.estimatedDeliveryDate) ?? ""} />
          ) : null}
        </>
      ) : (
        <AppText variant="small" tone="secondary">
          {responseWithoutTermsText(response.status)}
        </AppText>
      )}
      {response.message ? (
        <AppText variant="caption" tone="secondary" style={styles.message}>
          « {response.message} »
        </AppText>
      ) : null}
      <View style={styles.badgeRow}>
        <Chip label={display.badge} tone={display.tone === "danger" ? "danger" : display.tone === "neutral" ? "neutral" : "forest"} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  row: { flexDirection: "row", alignItems: "center", gap: spacing.sm },
  titleBlock: { gap: spacing.xs },
  product: { flexDirection: "row", alignItems: "flex-start", gap: spacing.md },
  thumb: {
    width: 64,
    height: 64,
    borderRadius: radius.lg,
    backgroundColor: earth[50],
    borderWidth: 1,
    borderColor: earth[200],
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
  },
  thumbImage: { width: 64, height: 64 },
  block: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    padding: spacing.md,
    borderRadius: radius.md,
    borderWidth: 1,
  },
  quantityBlock: { backgroundColor: forest[50], borderColor: forest[200] },
  destinationBlock: { backgroundColor: earth[50], borderColor: earth[200] },
  blockLabel: { color: forest[700], textTransform: "uppercase", letterSpacing: 0.6 },
  period: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    padding: spacing.md,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: gray[100],
    backgroundColor: gray[50],
  },
  notes: {
    gap: spacing.xs,
    padding: spacing.md,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: amber[200],
    backgroundColor: amber[50],
  },
  notesText: { color: amber[800], fontStyle: "italic" },
  reseller: { flexDirection: "row", alignItems: "center", gap: spacing.md },
  noProduction: {
    gap: spacing.sm,
    padding: spacing.md,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: amber[200],
    backgroundColor: amber[50],
  },
  response: { gap: spacing.md, padding: spacing.lg, borderRadius: radius.lg, borderWidth: 1 },
  message: {
    fontStyle: "italic",
    padding: spacing.sm,
    borderRadius: radius.sm,
    borderWidth: 1,
    borderColor: emerald[200],
    backgroundColor: colors.surface,
  },
  badgeRow: { flexDirection: "row", justifyContent: "center" },
});
