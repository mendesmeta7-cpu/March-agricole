import { memo, type ReactNode } from "react";
import { StyleSheet, View } from "react-native";
import { useRouter } from "expo-router";
import { Building2, Calendar, FileText, Globe, MapPin, MessageSquare, Package, Scale, Sprout } from "lucide-react-native";

import { StatusBadge } from "@/components/business";
import { AppText, Card, PressableScale } from "@/components/ui";
import { demandTypeChip, periodSentence, proposalsCountLabel, type ResellerDemand } from "@/domain/demands";
import { statusLabel } from "@/domain/status";
import { formatDate, formatQuantity, unitLabel } from "@/lib/format";
import { resellerRoutes } from "@/navigation/resellerRoutes";
import { colors, earth, emerald, forest, gray, radius, spacing } from "@/theme";
import { Chip } from "./Chip";
import { MediaImage } from "./MediaImage";

/**
 * Carte d'une demande du revendeur (ResellerDemandCard du Web) : l'appui ouvre la fiche, où se
 * trouvent « Modifier » et « Annuler » ; le bouton des propositions ouvre la liste des propositions.
 */
export const DemandCard = memo(function DemandCard({ demand }: { demand: ResellerDemand }) {
  const router = useRouter();
  const count = demand.proposals.length;
  const period = periodSentence(
    demand.periodStart ? formatDate(demand.periodStart) : null,
    demand.periodEnd ? formatDate(demand.periodEnd) : null
  );
  const place = `${demand.provinceName}${demand.city ? `, ${demand.city}` : ""}`;

  return (
    <Card
      onPress={() => router.push(resellerRoutes.demand(demand.id))}
      accessibilityLabel={`Demande ${demand.productName}, ${statusLabel("demand", demand.status)}, ${proposalsCountLabel(count)}`}
      accessibilityHint="Ouvre le détail de la demande"
    >
      <View style={styles.body}>
        <View style={styles.head}>
          <View style={styles.thumb}>
            {demand.productImageUrl ? (
              <MediaImage uri={demand.productImageUrl} label={demand.productName} compact style={styles.thumbImage} />
            ) : (
              <Package size={22} color={earth[700]} />
            )}
          </View>
          <View style={styles.headText}>
            <View style={styles.chips}>
              {demand.productCategory ? <Chip label={demand.productCategory} tone="earth" /> : null}
              <Chip
                label={demandTypeChip(demand.type)}
                tone={demand.type === "production" ? "forest" : "neutral"}
                icon={(c) => (demand.type === "production" ? <Sprout size={11} color={c} /> : <Globe size={11} color={c} />)}
              />
            </View>
            <AppText variant="body" weight="bold" numberOfLines={2}>
              {demand.productName}
            </AppText>
          </View>
          <StatusBadge entity="demand" status={demand.status} />
        </View>

        <View style={styles.volume}>
          <View style={styles.volumeText}>
            <Scale size={16} color={earth[800]} />
            <View style={styles.flex}>
              <AppText variant="caption" weight="semibold" style={styles.volumeLabel}>
                Volume recherché
              </AppText>
              <AppText variant="lead" weight="bold" style={{ color: earth[900] }}>
                {formatQuantity(demand.quantity)}{" "}
                <AppText variant="caption" weight="semibold" style={{ color: earth[800] }}>
                  {unitLabel(demand.unit, demand.quantity) || demand.unit}
                </AppText>
              </AppText>
            </View>
          </View>
          {count > 0 ? (
            <PressableScale
              accessibilityRole="button"
              accessibilityLabel={count === 1 ? "Voir la proposition" : `Voir les ${proposalsCountLabel(count)}`}
              onPress={() => router.push(resellerRoutes.demandProposals(demand.id))}
              hitSlop={6}
              style={styles.proposals}
            >
              <MessageSquare size={14} color={colors.onPrimary} />
              <AppText variant="caption" weight="bold" style={styles.proposalsText}>
                {proposalsCountLabel(count)}
              </AppText>
            </PressableScale>
          ) : (
            <View style={styles.waiting}>
              <AppText variant="caption" weight="bold" tone="secondary">
                En attente
              </AppText>
            </View>
          )}
        </View>

        <View style={styles.lines}>
          <Line icon={<MapPin size={14} color={earth[700]} />}>
            {place} <AppText variant="caption" tone="muted">({demand.countryCode})</AppText>
          </Line>
          {period ? <Line icon={<Calendar size={14} color={gray[400]} />}>{period}</Line> : null}
          {demand.production ? (
            <Line icon={<Sprout size={14} color={emerald[600]} />} color={emerald[800]}>
              Prod : {demand.production.title}
            </Line>
          ) : null}
          {demand.targetCompany ? (
            <Line icon={<Building2 size={14} color={forest[600]} />} color={forest[700]}>
              Cible : {demand.targetCompany.name}
            </Line>
          ) : null}
          {demand.notes ? (
            <View style={styles.notes}>
              <FileText size={12} color={gray[400]} />
              <AppText variant="caption" tone="secondary" numberOfLines={2} style={styles.notesText}>
                « {demand.notes} »
              </AppText>
            </View>
          ) : null}
        </View>

        <AppText variant="caption" tone="muted">
          Exprimée le {formatDate(demand.createdAt)}
        </AppText>
      </View>
    </Card>
  );
});

function Line({ icon, color, children }: { icon: ReactNode; color?: string; children: ReactNode }) {
  return (
    <View style={styles.line}>
      <View importantForAccessibility="no-hide-descendants">{icon}</View>
      <AppText variant="small" numberOfLines={2} style={[styles.flex, { color: color ?? gray[800] }]}>
        {children}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  body: { gap: spacing.md },
  flex: { flex: 1 },
  head: { flexDirection: "row", alignItems: "flex-start", gap: spacing.md },
  thumb: {
    width: 48,
    height: 48,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: earth[200],
    backgroundColor: earth[50],
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
  },
  thumbImage: { width: 48, height: 48 },
  headText: { flex: 1, gap: spacing.xs },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: spacing.xs },
  volume: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: spacing.sm,
    padding: spacing.md,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: earth[100],
    backgroundColor: earth[50],
  },
  volumeText: { flex: 1, flexDirection: "row", alignItems: "center", gap: spacing.sm },
  volumeLabel: { color: earth[700], textTransform: "uppercase", letterSpacing: 0.5 },
  proposals: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.xs + 2,
    minHeight: 40,
    paddingHorizontal: spacing.md,
    borderRadius: radius.md,
    backgroundColor: emerald[700],
  },
  proposalsText: { color: colors.onPrimary },
  waiting: {
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    borderRadius: radius.sm,
    backgroundColor: gray[100],
  },
  lines: { gap: spacing.xs + 2 },
  line: { flexDirection: "row", alignItems: "center", gap: spacing.sm },
  notes: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: spacing.xs + 2,
    padding: spacing.sm,
    borderRadius: radius.sm,
    borderWidth: 1,
    borderColor: gray[100],
    backgroundColor: gray[50],
  },
  notesText: { flex: 1, fontStyle: "italic" },
});
