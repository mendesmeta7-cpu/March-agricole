import { memo, type ReactNode } from "react";
import { StyleSheet, View, useWindowDimensions } from "react-native";
import { AlertTriangle, Calendar, CheckCircle2, ChevronRight, Clock, MapPin, Package, Scale, Send, Target, XCircle } from "lucide-react-native";

import { Chip, MediaImage } from "@/components/reseller";
import { AppText, Button, Card, PressableScale } from "@/components/ui";
import {
  MARKET_TEXTS,
  canAnswerDemand,
  cardPeriodLabel,
  compatibleLabel,
  responseDisplay,
  type MarketDemand,
} from "@/domain/marketDemands";
import { formatDate, formatQuantity, unitLabel } from "@/lib/format";
import { amber, blue, colors, earth, emerald, gray, radius, rose, spacing, touchTarget } from "@/theme";

export interface MarketDemandCardProps {
  demand: MarketDemand;
  /** Productions compatibles ; `null` : productions illisibles (réponse bloquée, comme le Web). */
  compatibleCount: number | null;
  refusing: boolean;
  onExamine: (demand: MarketDemand) => void;
  onRespond: (demand: MarketDemand) => void;
  onRefuse: (demand: MarketDemand) => void;
}

/**
 * Carte d'une demande du marché (MarketDemandsAnalysisView du Web) : produit, volume, destination,
 * période, société ciblée, notes, compatibilité avec les productions, actions. La réponse déjà
 * enregistrée par la société est rappelée par une pastille (lue du serveur, propre au mobile).
 */
export const MarketDemandCard = memo(function MarketDemandCard({ demand, compatibleCount, refusing, onExamine, onRespond, onRefuse }: MarketDemandCardProps) {
  const period = cardPeriodLabel(
    demand.periodStart ? formatDate(demand.periodStart, "monthYearShort") : null,
    demand.periodEnd ? formatDate(demand.periodEnd, "monthYearShort") : null
  );
  const response = demand.myResponse ? responseDisplay(demand.myResponse) : null;
  // Proposition commandée : plus rien à répondre. Refusée par le revendeur : une nouvelle est possible (ADR-112).
  const canAnswer = canAnswerDemand(demand);
  // Trois actions sur une ligne : sur les plus petits écrans, « Répondre » garde son libellé sans l'icône.
  const narrow = useWindowDimensions().width < 350;

  return (
    <Card>
      <View style={styles.body}>
        <View style={styles.head}>
          <View style={styles.thumb}>
            {demand.productImageUrl ? (
              <MediaImage uri={demand.productImageUrl} label={demand.productName} compact style={styles.thumbImage} />
            ) : (
              <Package size={22} color={earth[600]} />
            )}
          </View>
          <View style={styles.headText}>
            <View style={styles.chips}>
              {demand.productCategory ? <Chip label={demand.productCategory} tone="earth" /> : null}
              <View style={styles.expressed}>
                <AppText variant="caption" weight="semibold" style={{ color: blue[800] }}>
                  {MARKET_TEXTS.demandBadge}
                </AppText>
              </View>
            </View>
            <AppText variant="lead" weight="bold" numberOfLines={2}>
              {demand.productName}
            </AppText>
          </View>
        </View>

        <View style={styles.volume}>
          <View style={styles.flex}>
            <AppText variant="caption" weight="semibold" style={styles.volumeLabel}>
              {MARKET_TEXTS.volumeLabel}
            </AppText>
            <AppText variant="title" weight="bold" style={{ color: earth[900] }}>
              {formatQuantity(demand.quantity)}{" "}
              <AppText variant="small" weight="semibold" style={{ color: earth[700] }}>
                {unitLabel(demand.unit, demand.quantity) || demand.unit}
              </AppText>
            </AppText>
          </View>
          <Scale size={24} color={earth[400]} />
        </View>

        <View style={styles.facts}>
          <Fact icon={<MapPin size={14} color={gray[400]} />}>
            <AppText variant="small" weight="medium" numberOfLines={2} style={styles.flex}>
              {demand.provinceName}
              {demand.city ? ` — ${demand.city}` : ""}
            </AppText>
          </Fact>
          {period ? (
            <Fact icon={<Calendar size={14} color={gray[400]} />}>
              <AppText variant="small" tone="secondary" style={styles.flex}>
                {period}
              </AppText>
            </Fact>
          ) : null}
          {demand.targetCompanyName ? (
            <Fact icon={<Target size={14} color={amber[500]} />}>
              <AppText variant="small" weight="medium" style={[styles.flex, { color: amber[700] }]}>
                {MARKET_TEXTS.targeted(demand.targetCompanyName)}
              </AppText>
            </Fact>
          ) : null}
          {demand.notes ? (
            <AppText variant="caption" tone="muted" numberOfLines={2} style={styles.notes}>
              « {demand.notes} »
            </AppText>
          ) : null}
        </View>

        {compatibleCount === null ? (
          <View style={[styles.compat, styles.compatWarning]}>
            <AlertTriangle size={14} color={amber[800]} />
            <AppText variant="caption" style={[styles.flex, { color: amber[900] }]}>
              {MARKET_TEXTS.productionsUnverified}
            </AppText>
          </View>
        ) : compatibleCount > 0 ? (
          <View style={[styles.compat, styles.compatOk]}>
            <CheckCircle2 size={14} color={emerald[700]} />
            <AppText variant="caption" weight="semibold" style={[styles.flex, { color: emerald[700] }]}>
              {compatibleLabel(compatibleCount)}
            </AppText>
          </View>
        ) : (
          <View style={[styles.compat, styles.compatNone]}>
            <Clock size={14} color={gray[500]} />
            <AppText variant="caption" tone="muted" style={styles.flex}>
              {MARKET_TEXTS.noCompatible}
            </AppText>
          </View>
        )}

        {response ? (
          <View style={styles.response}>
            <Chip
              label={response.badge}
              tone={response.tone === "danger" ? "danger" : response.tone === "neutral" ? "neutral" : "forest"}
            />
          </View>
        ) : null}

        <View style={styles.actions}>
          <PressableScale
            feedback="opacity"
            onPress={() => onExamine(demand)}
            accessibilityRole="link"
            accessibilityLabel={`${MARKET_TEXTS.examine} la demande de ${demand.productName}`}
            style={[styles.examine, canAnswer ? null : styles.flex]}
          >
            <AppText variant="small" weight="semibold" tone="secondary">
              {MARKET_TEXTS.examine}
            </AppText>
            <ChevronRight size={14} color={gray[500]} />
          </PressableScale>
          {canAnswer ? (
            <>
              <View style={styles.flex}>
                <Button
                  label={MARKET_TEXTS.respond}
                  fullWidth
                  disabled={compatibleCount === null || refusing}
                  leftIcon={narrow ? undefined : <Send size={16} color={colors.onPrimary} />}
                  onPress={() => onRespond(demand)}
                />
              </View>
              <PressableScale
                feedback="opacity"
                onPress={() => onRefuse(demand)}
                disabled={refusing}
                accessibilityRole="button"
                accessibilityLabel={MARKET_TEXTS.refuseAction}
                accessibilityState={{ disabled: refusing, busy: refusing }}
                style={[styles.refuse, refusing ? styles.refusing : null]}
              >
                <XCircle size={18} color={refusing ? gray[300] : rose[600]} />
              </PressableScale>
            </>
          ) : null}
        </View>
      </View>
    </Card>
  );
});

function Fact({ icon, children }: { icon: ReactNode; children: ReactNode }) {
  return (
    <View style={styles.fact}>
      {icon}
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  body: { gap: spacing.md },
  head: { flexDirection: "row", alignItems: "flex-start", gap: spacing.md },
  thumb: {
    width: 48,
    height: 48,
    borderRadius: radius.md,
    backgroundColor: earth[50],
    borderWidth: 1,
    borderColor: earth[200],
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
  },
  thumbImage: { width: 48, height: 48 },
  headText: { flex: 1, gap: 4 },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: spacing.xs },
  expressed: {
    paddingHorizontal: spacing.sm,
    paddingVertical: 2,
    borderRadius: radius.full,
    borderWidth: 1,
    borderColor: blue[200],
    backgroundColor: blue[50],
  },
  volume: {
    flexDirection: "row",
    alignItems: "center",
    padding: spacing.md,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: earth[200],
    backgroundColor: earth[50],
  },
  volumeLabel: { color: earth[700], textTransform: "uppercase", letterSpacing: 0.6 },
  facts: { gap: spacing.xs + 2 },
  fact: { flexDirection: "row", alignItems: "center", gap: spacing.sm },
  notes: {
    fontStyle: "italic",
    padding: spacing.sm,
    borderRadius: radius.sm,
    borderWidth: 1,
    borderColor: gray[100],
    backgroundColor: gray[50],
  },
  compat: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radius.md,
    borderWidth: 1,
  },
  compatWarning: { backgroundColor: amber[50], borderColor: amber[200] },
  compatOk: { backgroundColor: emerald[50], borderColor: emerald[200] },
  compatNone: { backgroundColor: gray[50], borderColor: gray[200] },
  response: { flexDirection: "row" },
  actions: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    paddingTop: spacing.sm,
    borderTopWidth: 1,
    borderTopColor: gray[100],
  },
  examine: {
    flexDirection: "row",
    alignItems: "center",
    gap: 2,
    justifyContent: "center",
    minHeight: touchTarget,
    paddingHorizontal: spacing.md,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: gray[200],
  },
  refuse: {
    width: touchTarget,
    height: touchTarget,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: gray[200],
  },
  refusing: { opacity: 0.6 },
  flex: { flex: 1 },
});
