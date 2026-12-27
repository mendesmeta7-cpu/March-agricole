import { StyleSheet, View } from "react-native";
import { Building2, Calendar, CheckCircle, Clock, ShoppingBag, XCircle } from "lucide-react-native";

import { AppText, Button, Card } from "@/components/ui";
import { formatEstimatedDeliveryDate } from "@/domain/estimatedDeliveryDate";
import {
  DECLINED_WITHOUT_OFFER,
  REFUSAL_TEXTS,
  canOrderProposal,
  hasTerms,
  proposalBadge,
  proposalNumberLabel,
  proposalSummaryBadge,
  proposalTotal,
  type DemandProposal,
} from "@/domain/demands";
import { formatDate, formatMoney, formatQuantityWithUnit, unitLabel } from "@/lib/format";
import { amber, colors, earth, emerald, gray, radius, rose, spacing } from "@/theme";

const BADGE_LOOK = {
  success: { bg: emerald[50], text: emerald[800], Icon: CheckCircle },
  danger: { bg: rose[50], text: rose[800], Icon: XCircle },
  warning: { bg: amber[50], text: amber[800], Icon: Clock },
} as const;

/**
 * Proposition d'une société (DemandResponsesModal du Web) : société, production adossée, quantité,
 * prix unitaire et montant, date, message ; « Accepter et Commander » tant qu'elle est proposée, et
 * « Refuser » quand la base le permet (054, ADR-110). Une proposition refusée garde ses conditions, avec
 * la date et le motif du refus. Son numéro s'affiche quand la société en a envoyé plusieurs (ADR-112).
 * `summary` : ligne du résumé de la fiche (ResellerDemandDetailDrawer du Web), sans action.
 */
export function ProposalCard({
  proposal,
  demandUnit,
  variant = "full",
  onOrder,
  onRefuse,
}: {
  proposal: DemandProposal;
  /** Unité de la demande, employée si la proposition n'en porte pas (comme le Web). */
  demandUnit: string;
  variant?: "full" | "summary";
  onOrder?: () => void;
  /** Absent : refus impossible (proposition traitée, base sans la 054). */
  onRefuse?: () => void;
}) {
  const unit = proposal.unit || demandUnit;
  const company = proposal.companyName || "Société";
  const production = proposal.productionTitle || "non précisée";
  const total = formatMoney(proposalTotal(proposal), proposal.currency);
  const price = formatMoney(proposal.unitPrice, proposal.currency);
  /** Sans prix : la société a répondu à la demande sans faire de proposition. */
  const offer = hasTerms(proposal);
  const number = proposal.proposalNumber ? proposalNumberLabel(proposal.proposalNumber) : null;

  if (variant === "summary") {
    const badge = proposalSummaryBadge(proposal);
    const tone = BADGE_LOOK[proposalBadge(proposal)?.tone === "danger" ? "danger" : "success"];
    return (
      <View
        style={styles.summary}
        accessible
        accessibilityLabel={[company, number, badge, offer ? `total ${total}` : DECLINED_WITHOUT_OFFER].filter(Boolean).join(", ")}
      >
        <View style={styles.summaryHead}>
          <View style={styles.summaryName}>
            <AppText variant="small" weight="bold" numberOfLines={2}>
              {company}
            </AppText>
            {number ? (
              <AppText variant="caption" weight="semibold" tone="secondary">
                {number}
              </AppText>
            ) : null}
            <AppText variant="caption" tone="muted" numberOfLines={2}>
              {offer ? `Production : ${production}` : DECLINED_WITHOUT_OFFER}
            </AppText>
          </View>
          {badge ? (
            <View style={[styles.badge, { backgroundColor: tone.bg }]}>
              <AppText variant="caption" weight="bold" style={{ color: tone.text }}>
                {badge}
              </AppText>
            </View>
          ) : null}
        </View>
        {offer ? (
          <Figures
            items={[
              ["Volume proposé", formatQuantityWithUnit(proposal.proposedQuantity, unit)],
              ["Prix unitaire", price],
              ["Total", total],
            ]}
          />
        ) : null}
      </View>
    );
  }

  const badge = proposalBadge(proposal);
  const look = badge ? BADGE_LOOK[badge.tone] : null;

  return (
    <Card>
      <View style={styles.body}>
        <View style={styles.row}>
          <View style={styles.icon}>
            <Building2 size={16} color={earth[800]} />
          </View>
          <View style={styles.flex}>
            <AppText variant="small" weight="bold">
              {company}
            </AppText>
            {number ? (
              <AppText variant="caption" weight="semibold" tone="secondary">
                {number}
              </AppText>
            ) : null}
            {offer ? (
              <AppText variant="caption" tone="muted">
                Proposition adossée à :{" "}
                <AppText variant="caption" weight="semibold" tone="secondary">
                  {production}
                </AppText>
              </AppText>
            ) : null}
          </View>
        </View>
        {badge && look ? (
          <View style={[styles.badge, styles.badgeStart, { backgroundColor: look.bg }]}>
            <look.Icon size={12} color={look.text} />
            <AppText variant="caption" weight="bold" style={{ color: look.text }}>
              {badge.label}
            </AppText>
          </View>
        ) : null}

        {offer ? (
          <Figures
            items={[
              ["Quantité", formatQuantityWithUnit(proposal.proposedQuantity, unit)],
              ["Prix unitaire", `${price}/${unitLabel(unit)}`],
              ["Montant total", total],
            ]}
            emphasizeLast
          />
        ) : (
          <AppText variant="small" tone="secondary">
            {DECLINED_WITHOUT_OFFER}
          </AppText>
        )}

        <View style={styles.date}>
          <Calendar size={14} color={gray[400]} />
          <AppText variant="caption" tone="muted">
            {offer ? "Proposé le" : "Réponse du"} :{" "}
            <AppText variant="caption" weight="bold" tone="secondary">
              {formatDate(proposal.createdAt)}
            </AppText>
          </AppText>
        </View>

        {formatEstimatedDeliveryDate(proposal.estimatedDeliveryDate) ? (
          <AppText variant="caption" tone="secondary">
            Livraison estimée : <AppText variant="caption" weight="bold">{formatEstimatedDeliveryDate(proposal.estimatedDeliveryDate)}</AppText>
          </AppText>
        ) : null}

        {proposal.message ? (
          <View style={styles.message}>
            <AppText variant="caption" tone="secondary" style={styles.italic}>
              “{proposal.message}”
            </AppText>
          </View>
        ) : null}

        {proposal.refusedAt ? (
          <View style={styles.refusal}>
            <AppText variant="caption" weight="semibold" style={{ color: rose[800] }}>
              {REFUSAL_TEXTS.refusedOn(formatDate(proposal.refusedAt))}
            </AppText>
            {proposal.refusalReason ? (
              <AppText variant="caption" tone="secondary">
                {REFUSAL_TEXTS.reason(proposal.refusalReason)}
              </AppText>
            ) : null}
          </View>
        ) : null}

        {canOrderProposal(proposal) && (onOrder || onRefuse) ? (
          <View style={styles.actions}>
            {onOrder ? (
              <Button
                label="Accepter et Commander"
                fullWidth
                leftIcon={<ShoppingBag size={16} color={colors.onPrimary} />}
                onPress={onOrder}
              />
            ) : null}
            {onRefuse ? (
              <Button
                label={REFUSAL_TEXTS.action}
                accessibilityLabel={`${REFUSAL_TEXTS.action} la proposition de ${company}`}
                variant="outline"
                fullWidth
                leftIcon={<XCircle size={16} color={rose[700]} />}
                onPress={onRefuse}
              />
            ) : null}
          </View>
        ) : null}
      </View>
    </Card>
  );
}

/** Une ligne par chiffre : sur trois colonnes, un montant était coupé au milieu (« 6 450,00 US / D »). */
function Figures({ items, emphasizeLast = false }: { items: [string, string][]; emphasizeLast?: boolean }) {
  return (
    <View style={styles.figures}>
      {items.map(([label, value], index) => {
        const strong = emphasizeLast && index === items.length - 1;
        return (
          <View
            key={label}
            style={[styles.figure, strong ? styles.figureStrong : null]}
            accessible
            accessibilityLabel={`${label} : ${value}`}
          >
            <AppText variant="small" tone="muted">
              {label}
            </AppText>
            <AppText
              variant={strong ? "body" : "small"}
              weight="bold"
              align="right"
              style={[styles.figureValue, strong ? { color: earth[800] } : null]}
            >
              {value}
            </AppText>
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  body: { gap: spacing.md },
  flex: { flex: 1 },
  row: { flexDirection: "row", alignItems: "flex-start", gap: spacing.sm },
  icon: {
    width: 36,
    height: 36,
    borderRadius: radius.md,
    backgroundColor: earth[100],
    alignItems: "center",
    justifyContent: "center",
  },
  badge: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.xs,
    paddingHorizontal: spacing.sm,
    paddingVertical: 2,
    borderRadius: radius.full,
  },
  badgeStart: { alignSelf: "flex-start" },
  figures: { gap: spacing.xs + 2, padding: spacing.md, borderRadius: radius.md, backgroundColor: gray[50] },
  figure: { flexDirection: "row", alignItems: "baseline", justifyContent: "space-between", gap: spacing.md },
  figureStrong: { paddingTop: spacing.xs + 2, borderTopWidth: 1, borderTopColor: gray[200] },
  figureValue: { flexShrink: 1, fontVariant: ["tabular-nums"] },
  date: { flexDirection: "row", alignItems: "center", gap: spacing.xs + 2 },
  message: {
    padding: spacing.sm,
    borderRadius: radius.sm,
    borderWidth: 1,
    borderColor: gray[100],
    backgroundColor: gray[50],
  },
  italic: { fontStyle: "italic" },
  refusal: {
    gap: 2,
    padding: spacing.sm + 2,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: rose[200],
    backgroundColor: rose[50],
  },
  actions: { gap: spacing.sm },
  // Petit écran : une étiquette longue (« Retirée par la société ») passe sous le nom, qui reste entier.
  summaryHead: { flexDirection: "row", flexWrap: "wrap", alignItems: "flex-start", gap: spacing.sm },
  summaryName: { flexGrow: 1, flexShrink: 1, flexBasis: 160 },
  summary: {
    gap: spacing.sm,
    padding: spacing.md,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: gray[200],
    backgroundColor: colors.surface,
  },
});
