import { StyleSheet, View } from "react-native";
import { Building2, Calendar, CheckCircle, Clock, ShoppingBag, XCircle } from "lucide-react-native";

import { AppText, Button, Card } from "@/components/ui";
import { formatEstimatedDeliveryDate } from "@/domain/estimatedDeliveryDate";
import {
  canOrderProposal,
  proposalBadge,
  proposalSummaryBadge,
  proposalTotal,
  type DemandProposal,
} from "@/domain/demands";
import { formatDate, formatMoney, formatQuantity } from "@/lib/format";
import { amber, colors, earth, emerald, gray, radius, rose, spacing } from "@/theme";

const BADGE_LOOK = {
  success: { bg: emerald[50], text: emerald[800], Icon: CheckCircle },
  danger: { bg: rose[50], text: rose[800], Icon: XCircle },
  warning: { bg: amber[50], text: amber[800], Icon: Clock },
} as const;

/**
 * Proposition d'une société (DemandResponsesModal du Web) : société, production adossée, quantité,
 * prix unitaire et montant, date, message ; « Accepter et Commander » tant qu'elle est proposée.
 * `summary` : ligne du résumé de la fiche (ResellerDemandDetailDrawer du Web), sans action.
 */
export function ProposalCard({
  proposal,
  demandUnit,
  variant = "full",
  onOrder,
}: {
  proposal: DemandProposal;
  /** Unité de la demande, employée si la proposition n'en porte pas (comme le Web). */
  demandUnit: string;
  variant?: "full" | "summary";
  onOrder?: () => void;
}) {
  const unit = proposal.unit || demandUnit;
  const company = proposal.companyName || "Société";
  const production = proposal.productionTitle || "non précisée";
  const total = formatMoney(proposalTotal(proposal), proposal.currency);
  const price = formatMoney(proposal.unitPrice, proposal.currency);

  if (variant === "summary") {
    const badge = proposalSummaryBadge(proposal.status);
    return (
      <View style={styles.summary} accessible accessibilityLabel={`${company}, ${badge ?? ""}, total ${total}`}>
        <View style={styles.row}>
          <View style={styles.flex}>
            <AppText variant="small" weight="bold" numberOfLines={1}>
              {company}
            </AppText>
            <AppText variant="caption" tone="muted" numberOfLines={1}>
              Production : {production}
            </AppText>
          </View>
          {badge ? (
            <View style={[styles.badge, { backgroundColor: emerald[50] }]}>
              <AppText variant="caption" weight="bold" style={{ color: emerald[800] }}>
                {badge}
              </AppText>
            </View>
          ) : null}
        </View>
        <Figures
          items={[
            ["Volume proposé", `${formatQuantity(proposal.proposedQuantity)} ${unit}`],
            ["Prix unitaire", price],
            ["Total", total],
          ]}
        />
      </View>
    );
  }

  const badge = proposalBadge(proposal.status);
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
            <AppText variant="caption" tone="muted">
              Proposition adossée à :{" "}
              <AppText variant="caption" weight="semibold" tone="secondary">
                {production}
              </AppText>
            </AppText>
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

        <Figures
          items={[
            ["Quantité", `${formatQuantity(proposal.proposedQuantity)} ${unit}`],
            ["Prix unitaire", `${price}/${unit}`],
            ["Montant total", total],
          ]}
          emphasizeLast
        />

        <View style={styles.date}>
          <Calendar size={14} color={gray[400]} />
          <AppText variant="caption" tone="muted">
            Proposé le :{" "}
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

        {canOrderProposal(proposal) && onOrder ? (
          <Button
            label="Accepter et Commander"
            fullWidth
            leftIcon={<ShoppingBag size={16} color={colors.onPrimary} />}
            onPress={onOrder}
          />
        ) : null}
      </View>
    </Card>
  );
}

function Figures({ items, emphasizeLast = false }: { items: [string, string][]; emphasizeLast?: boolean }) {
  return (
    <View style={styles.figures}>
      {items.map(([label, value], index) => (
        <View key={label} style={styles.figure} accessible accessibilityLabel={`${label} : ${value}`}>
          <AppText variant="caption" tone="muted">
            {label}
          </AppText>
          <AppText
            variant="small"
            weight="bold"
            style={emphasizeLast && index === items.length - 1 ? { color: earth[800] } : null}
          >
            {value}
          </AppText>
        </View>
      ))}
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
  figures: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: spacing.md,
    padding: spacing.sm + 2,
    borderRadius: radius.md,
    backgroundColor: gray[50],
  },
  figure: { flexGrow: 1, flexBasis: "28%", gap: 2 },
  date: { flexDirection: "row", alignItems: "center", gap: spacing.xs + 2 },
  message: {
    padding: spacing.sm,
    borderRadius: radius.sm,
    borderWidth: 1,
    borderColor: gray[100],
    backgroundColor: gray[50],
  },
  italic: { fontStyle: "italic" },
  summary: {
    gap: spacing.sm,
    padding: spacing.md,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: gray[200],
    backgroundColor: colors.surface,
  },
});
