import { StyleSheet, View } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import {
  Building2,
  Calendar,
  CheckCircle2,
  FileText,
  History,
  Info,
  MapPin,
  Package,
  Scale,
  Send,
  Sprout,
} from "lucide-react-native";

import { CompanyProposalCard } from "@/components/company";
import { Chip, DetailPage, DetailSection, MediaImage } from "@/components/reseller";
import { AppText, Button, DetailScreen, StatusNotice, type DetailRefresh } from "@/components/ui";
import { demandReference } from "@/domain/demands";
import {
  DEMAND_DETAIL_TEXTS,
  PROPOSAL_TEXTS,
  SUCCESSIVE_TEXTS,
  awaitsProposal,
  compatibleLabel,
  demandResellerTypeLabel,
  eligibleProductions,
  isClosedMarketDemand,
  type ClosedMarketDemand,
  type MarketDemandDetail,
} from "@/domain/marketDemands";
import { statusLabel } from "@/domain/status";
import { useMarketDemand } from "@/hooks/company";
import { useReloadOnFocus } from "@/hooks/useReloadOnFocus";
import { formatDate, formatQuantity, formatQuantityWithUnit, unitLabel } from "@/lib/format";
import { companyRoutes } from "@/navigation/companyRoutes";
import { PreviewBanner } from "@/preview/PreviewBanner";
import { amber, colors, earth, emerald, forest, gray, radius, spacing } from "@/theme";

/**
 * Fiche d'une demande pour la Société (CompanyDemandDetailView du Web) : produit, quantité,
 * destination, période, précisions et profil du revendeur ; puis la réponse de la société, l'accès au
 * formulaire de proposition, fixé en bas, et ses réponses précédentes. Après un refus du revendeur, elle
 * peut proposer de nouveau (054, ADR-112). Une réponse existante illisible bloque la proposition, comme
 * sur le Web (aucune proposition en double). Demande générale terminée, que la société ne lit plus : ses
 * propositions restent consultables.
 */
export default function CompanyDemandScreen() {
  const { id, avis } = useLocalSearchParams<{ id: string; avis?: string }>();
  const { state, reload } = useMarketDemand(String(id ?? ""));

  // Relecture au retour sur l'écran (après une proposition).
  useReloadOnFocus(reload);

  return (
    <DetailPage
      state={state}
      onRetry={reload}
      unavailableTitle="Demande indisponible"
      notFoundTitle="Demande introuvable"
      notFoundDescription="Cette demande n'existe pas ou n'est pas visible pour votre société."
    >
      {(read, refresh) =>
        isClosedMarketDemand(read) ? (
          <ClosedDemand closed={read} refresh={refresh} />
        ) : (
          <DemandContent detail={read} sent={typeof avis === "string" && avis ? avis : null} refresh={refresh} />
        )
      }
    </DetailPage>
  );
}

function ClosedDemand({ closed, refresh }: { closed: ClosedMarketDemand; refresh: DetailRefresh }) {
  return (
    <DetailScreen refresh={refresh}>
      <PreviewBanner />
      <View style={styles.titleBlock}>
        <AppText variant="caption" tone="muted">
          Demande {demandReference(closed.closedDemandId)}
        </AppText>
        <AppText variant="title" accessibilityRole="header">
          {SUCCESSIVE_TEXTS.closedTitle}
        </AppText>
        <AppText variant="small" tone="muted">
          {SUCCESSIVE_TEXTS.closedDescription}
        </AppText>
      </View>
      {closed.responses.map((response) => (
        <CompanyProposalCard key={response.id} response={response} hasHistory={closed.responses.length > 1} />
      ))}
    </DetailScreen>
  );
}

function DemandContent({
  detail,
  sent,
  refresh,
}: {
  detail: MarketDemandDetail;
  /** Message d'arrivée après l'envoi de la proposition. */
  sent: string | null;
  refresh: DetailRefresh;
}) {
  const router = useRouter();
  const { demand, reseller, productions, proposalUnavailable } = detail;
  const matching = productions ? eligibleProductions(productions, demand.productId) : null;
  // Une réponse en cours, ou qui n'a pas pu être vérifiée, exclut une nouvelle proposition.
  const canPropose = awaitsProposal(demand) && !proposalUnavailable && matching !== null && matching.length > 0;
  const quantityText = formatQuantityWithUnit(demand.quantity, demand.unit);
  const period = demand.periodStart
    ? `${formatDate(demand.periodStart, "long")} → ${demand.periodEnd ? formatDate(demand.periodEnd, "long") : "Non précisée"}`
    : DEMAND_DETAIL_TEXTS.periodFallback;

  return (
    <DetailScreen
      refresh={refresh}
      primary={
        canPropose ? (
          <Button
            label={demand.myResponse ? SUCCESSIVE_TEXTS.newAction : PROPOSAL_TEXTS.title}
            fullWidth
            leftIcon={<Send size={18} color={colors.onPrimary} />}
            onPress={() => router.push(companyRoutes.propose(demand.id))}
          />
        ) : undefined
      }
    >
      <PreviewBanner />
      {sent ? <StatusNotice variant="success" title={PROPOSAL_TEXTS.successTitle} description={sent} /> : null}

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

      <Answers detail={detail} matching={matching} onRetry={refresh.reload} />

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

    </DetailScreen>
  );
}

interface AnswersProps {
  detail: MarketDemandDetail;
  matching: ReturnType<typeof eligibleProductions> | null;
  onRetry: () => void;
}

/** Colonne de droite du Web : réponse actuelle, ce qu'il faut pour proposer, puis réponses précédentes. */
function Answers({ detail, matching, onRetry }: AnswersProps) {
  const { demand, proposalUnavailable } = detail;
  const { myResponse, earlierResponses } = demand;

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

  const hasHistory = earlierResponses.length > 0;
  return (
    <>
      {myResponse ? <CompanyProposalCard response={myResponse} demandUnit={demand.unit} hasHistory={hasHistory} /> : null}
      {awaitsProposal(demand) ? <ProposeSection detail={detail} matching={matching} onRetry={onRetry} /> : null}
      {!myResponse && demand.status !== "active" ? (
        <StatusNotice appear={false} variant="info" title={SUCCESSIVE_TEXTS.notOpenTitle} description={SUCCESSIVE_TEXTS.notOpen} />
      ) : null}
      {hasHistory ? (
        <DetailSection title={SUCCESSIVE_TEXTS.historyTitle(earlierResponses.length)} icon={<History size={18} color={earth[800]} />}>
          {earlierResponses.map((response) => (
            <CompanyProposalCard key={response.id} response={response} demandUnit={demand.unit} hasHistory />
          ))}
        </DetailSection>
      ) : null}
    </>
  );
}

/** Productions compatibles, ou ce qui empêche de proposer ; le bouton est fixé en bas de l'écran. */
function ProposeSection({ detail: { demand }, matching, onRetry }: AnswersProps) {
  const router = useRouter();
  const again = demand.myResponse !== null;
  return (
    <DetailSection title={again ? SUCCESSIVE_TEXTS.newTitle : DEMAND_DETAIL_TEXTS.formTitle} icon={<Send size={18} color={earth[800]} />}>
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
            {again ? SUCCESSIVE_TEXTS.newDescription : PROPOSAL_TEXTS.description}
          </AppText>
        </>
      )}
    </DetailSection>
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
});
