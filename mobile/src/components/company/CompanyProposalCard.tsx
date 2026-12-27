import { StyleSheet, View } from "react-native";
import { CheckCircle2, XCircle } from "lucide-react-native";

import { Chip } from "@/components/reseller";
import { AppText, InfoRow } from "@/components/ui";
import { formatEstimatedDeliveryDate } from "@/domain/estimatedDeliveryDate";
import {
  DEMAND_DETAIL_TEXTS,
  RESELLER_REFUSAL_TEXTS,
  SUCCESSIVE_TEXTS,
  responseDisplay,
  responseHasTerms,
  responseWithoutTermsText,
  type CompanyDemandResponse,
} from "@/domain/marketDemands";
import { formatDate, formatMoney, formatQuantityWithUnit, unitLabel } from "@/lib/format";
import { colors, emerald, gray, radius, rose, spacing } from "@/theme";

export interface CompanyProposalCardProps {
  response: CompanyDemandResponse;
  /** Unité de la demande, employée si la réponse n'en porte pas ; inconnue pour une demande terminée. */
  demandUnit?: string;
  /** La société a répondu plusieurs fois à cette demande. */
  hasHistory: boolean;
}

/**
 * Réponse de la société à une demande (colonne de droite de la fiche du Web) : statut, numéro et date
 * d'envoi, refus du revendeur avec sa date et son motif, conditions. Sert à la réponse actuelle et à
 * chacune des précédentes (054, ADR-112).
 */
export function CompanyProposalCard({ response, demandUnit = "", hasHistory }: CompanyProposalCardProps) {
  const display = responseDisplay(response);
  const hasTerms = responseHasTerms(response);
  const withdrawn = response.status === "refused" && hasTerms;
  const unit = response.unit || demandUnit;
  const delivery = formatEstimatedDeliveryDate(response.estimatedDeliveryDate);
  const tone =
    display.tone === "danger"
      ? { border: rose[200], bg: rose[50] }
      : display.tone === "neutral"
        ? { border: gray[200], bg: gray[50] }
        : { border: emerald[200], bg: emerald[50] };

  return (
    <View style={[styles.card, { borderColor: tone.border, backgroundColor: tone.bg }]}>
      <View style={styles.head}>
        <View style={styles.row}>
          {display.tone === "danger" ? (
            <XCircle size={18} color={rose[700]} />
          ) : (
            <CheckCircle2 size={18} color={display.tone === "neutral" ? gray[500] : emerald[700]} />
          )}
          <AppText variant="label" style={styles.flex} accessibilityRole="header">
            {display.title}
          </AppText>
        </View>
        {hasTerms ? (
          <AppText variant="caption" tone="muted">
            {[
              response.proposalNumber ? SUCCESSIVE_TEXTS.number(response.proposalNumber) : null,
              SUCCESSIVE_TEXTS.sentOn(formatDate(response.createdAt, "long")),
            ]
              .filter(Boolean)
              .join(" · ")}
          </AppText>
        ) : null}
      </View>

      {response.refusedAt ? <ResellerRefusal response={response} /> : null}
      {withdrawn ? (
        <AppText variant="small" tone="secondary">
          {SUCCESSIVE_TEXTS.withdrawnOn(response.updatedAt ? formatDate(response.updatedAt, "long") : null)}
        </AppText>
      ) : null}

      {hasTerms ? (
        <>
          <InfoRow label={DEMAND_DETAIL_TEXTS.termsQuantity} value={formatQuantityWithUnit(response.proposedQuantity, unit)} emphasis />
          <InfoRow label={DEMAND_DETAIL_TEXTS.termsPrice} value={`${formatMoney(response.unitPrice, response.currency)}/${unitLabel(unit)}`} emphasis />
          <InfoRow
            label={DEMAND_DETAIL_TEXTS.termsTotal}
            value={formatMoney(response.proposedQuantity * response.unitPrice, response.currency)}
            emphasis
          />
          {response.productionTitle ? (
            <InfoRow label={DEMAND_DETAIL_TEXTS.termsProduction} value={response.productionTitle} layout="stacked" />
          ) : null}
          {delivery ? <InfoRow label="Livraison estimée" value={delivery} /> : null}
        </>
      ) : (
        <AppText variant="small" tone="secondary">
          {response.status === "refused" && hasHistory
            ? SUCCESSIVE_TEXTS.declinedOn(formatDate(response.createdAt, "long"))
            : responseWithoutTermsText(response.status)}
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

/** Refus par le revendeur (054) : quand et pourquoi. */
function ResellerRefusal({ response }: { response: CompanyDemandResponse }) {
  return (
    <View style={styles.refusal}>
      <AppText variant="small" style={{ color: rose[900] }}>
        {RESELLER_REFUSAL_TEXTS.sentence(response.refusedAt ? formatDate(response.refusedAt, "long") : null)}
      </AppText>
      {response.refusalReason ? (
        <>
          <AppText variant="caption" weight="bold" style={{ color: rose[800] }}>
            {RESELLER_REFUSAL_TEXTS.reasonTitle}
          </AppText>
          <AppText variant="small" tone="secondary" style={styles.italic}>
            « {response.refusalReason} »
          </AppText>
        </>
      ) : (
        <AppText variant="caption" tone="secondary">
          {RESELLER_REFUSAL_TEXTS.noReason}
        </AppText>
      )}
      <AppText variant="caption" tone="muted">
        {RESELLER_REFUSAL_TEXTS.kept}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  row: { flexDirection: "row", alignItems: "center", gap: spacing.sm },
  italic: { fontStyle: "italic" },
  card: { gap: spacing.md, padding: spacing.lg, borderRadius: radius.lg, borderWidth: 1 },
  head: { gap: 2 },
  refusal: {
    gap: spacing.xs,
    padding: spacing.md,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: rose[200],
    backgroundColor: colors.surface,
  },
  message: {
    fontStyle: "italic",
    padding: spacing.sm,
    borderRadius: radius.sm,
    borderWidth: 1,
    borderColor: gray[200],
    backgroundColor: colors.surface,
  },
  badgeRow: { flexDirection: "row", justifyContent: "center" },
});
