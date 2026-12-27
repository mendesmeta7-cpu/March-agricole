import { useState } from "react";
import { StyleSheet, View } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import {
  Building2,
  Calendar,
  Clock,
  Edit3,
  FileText,
  Globe,
  MapPin,
  MessageSquare,
  Package,
  Scale,
  Sprout,
  XCircle,
} from "lucide-react-native";

import { StatusBadge } from "@/components/business";
import { Chip, DetailPage, DetailSection, MediaImage, ProposalCard } from "@/components/reseller";
import {
  AppText,
  BottomSheet,
  Button,
  DangerZone,
  DetailScreen,
  StatusNotice,
  showToast,
  type DetailRefresh,
} from "@/components/ui";
import { haptics } from "@/haptics";
import {
  DEMAND_TEXTS,
  canCancelDemand,
  canEditDemand,
  canOrderProposal,
  demandReference,
  demandTypeDetail,
  periodSentence,
  proposalsCountLabel,
  type ResellerDemand,
} from "@/domain/demands";
import { useMyDemand } from "@/hooks/demands";
import { useReloadOnFocus } from "@/hooks/useReloadOnFocus";
import { formatDate, formatQuantity, formatQuantityWithUnit, unitLabel } from "@/lib/format";
import { UNEXPECTED_ERROR } from "@/lib/resource";
import { resellerRoutes } from "@/navigation/resellerRoutes";
import { PreviewBanner } from "@/preview/PreviewBanner";
import type { ServiceError } from "@/services";
import { useServices } from "@/services/useServices";
import { colors, earth, emerald, forest, gray, radius, rose, spacing } from "@/theme";

/**
 * Détail d'une demande (ResellerDemandDetailDrawer du Web), en écran empilé. Les propositions reçues
 * sont l'action principale, fixée en bas ; retirer la demande est à part, à la fin.
 */
export default function ResellerDemandScreen() {
  const { id, avis } = useLocalSearchParams<{ id: string; avis?: string }>();
  const { state, reload } = useMyDemand(String(id ?? ""));

  // Relecture au retour sur l'écran (après une modification ou une commande depuis une proposition).
  useReloadOnFocus(reload);

  return (
    <DetailPage
      state={state}
      onRetry={reload}
      unavailableTitle="Demande indisponible"
      notFoundTitle="Demande introuvable"
      notFoundDescription="Cette demande n'existe pas ou n'appartient pas à votre compte."
    >
      {(demand, refresh) => (
        <DemandContent demand={demand} notice={typeof avis === "string" && avis ? avis : null} refresh={refresh} />
      )}
    </DetailPage>
  );
}

function DemandContent({
  demand,
  notice,
  refresh,
}: {
  demand: ResellerDemand;
  /** Message d'arrivée après l'enregistrement de la demande. */
  notice: string | null;
  refresh: DetailRefresh;
}) {
  const router = useRouter();
  const [cancelOpen, setCancelOpen] = useState(false);
  const count = demand.proposals.length;
  const waiting = demand.proposals.filter(canOrderProposal).length;
  const editable = canEditDemand(demand);
  const production = demand.production;
  const period = periodSentence(
    demand.periodStart ? formatDate(demand.periodStart, "long") : null,
    demand.periodEnd ? formatDate(demand.periodEnd, "long") : null
  );

  return (
    <DetailScreen
      refresh={refresh}
      primary={
        count > 0 ? (
          <Button
            // À côté de « Modifier », le libellé entier passait sur deux lignes : l'action reste annoncée en entier.
            label={editable ? `Propositions (${count})` : `Consulter les propositions (${count})`}
            accessibilityLabel={`Consulter les propositions (${count})`}
            size={editable ? "md" : "lg"}
            fullWidth
            leftIcon={<MessageSquare size={18} color={colors.onPrimary} />}
            onPress={() => router.push(resellerRoutes.demandProposals(demand.id))}
          />
        ) : undefined
      }
      secondary={
        editable ? (
          <Button
            label="Modifier"
            variant="outline"
            fullWidth
            leftIcon={<Edit3 size={16} color={colors.textSecondary} />}
            onPress={() => router.push(resellerRoutes.demandEdit(demand.id))}
          />
        ) : undefined
      }
    >
      <PreviewBanner />
      {notice ? <StatusNotice variant="success" title="Demande enregistrée" description={notice} /> : null}

      <View style={styles.head}>
        <View style={styles.thumb}>
          {demand.productImageUrl ? (
            <MediaImage uri={demand.productImageUrl} label={demand.productName} compact style={styles.thumbImage} />
          ) : (
            <Package size={30} color={earth[700]} />
          )}
        </View>
        <View style={styles.headText}>
          <View style={styles.chips}>
            {demand.productCategory ? <Chip label={demand.productCategory} tone="earth" /> : null}
            <Chip
              label={demandTypeDetail(demand.type)}
              tone={demand.type === "production" ? "forest" : "neutral"}
              icon={(c) => (demand.type === "production" ? <Sprout size={11} color={c} /> : <Globe size={11} color={c} />)}
            />
          </View>
          <AppText variant="title" accessibilityRole="header">
            {demand.productName}
          </AppText>
          <StatusBadge entity="demand" status={demand.status} />
        </View>
      </View>
      <AppText variant="small" tone="muted">
        Exprimée le {formatDate(demand.createdAt, "long")} • Réf. {demandReference(demand.id)}
      </AppText>

      <View style={styles.figures}>
        <View style={styles.figure} accessible accessibilityLabel={`Volume recherché : ${formatQuantityWithUnit(demand.quantity, demand.unit)}`}>
          <View style={styles.figureHead}>
            <Scale size={16} color={earth[700]} />
            <AppText variant="caption" weight="semibold" style={{ color: earth[700] }}>
              Volume recherché
            </AppText>
          </View>
          <AppText variant="lead" weight="bold">
            {formatQuantity(demand.quantity)}{" "}
            <AppText variant="small" tone="secondary">
              {unitLabel(demand.unit, demand.quantity) || demand.unit}
            </AppText>
          </AppText>
          <AppText variant="caption" tone="muted">
            Unité de référence : {unitLabel(demand.unit)}
          </AppText>
        </View>
        <View style={styles.figure} accessible accessibilityLabel={`Propositions reçues : ${proposalsCountLabel(count)}`}>
          <View style={styles.figureHead}>
            <MessageSquare size={16} color={emerald[700]} />
            <AppText variant="caption" weight="semibold" style={{ color: emerald[700] }}>
              Propositions reçues
            </AppText>
          </View>
          <AppText variant="lead" weight="bold">
            {count}{" "}
            <AppText variant="small" tone="secondary">
              proposition{count > 1 ? "s" : ""}
            </AppText>
          </AppText>
          <AppText variant="caption" tone="muted">
            {count === 0
              ? "En attente des exploitants de la zone"
              : `${waiting === 0 ? "Aucune" : waiting} en attente de votre décision`}
          </AppText>
        </View>
      </View>

      <DetailSection title="Territoire & Bassin de Consommation" icon={<MapPin size={18} color={earth[700]} />}>
        <AppText variant="small" weight="semibold">
          Province de {demand.provinceName}
          {demand.city ? (
            <AppText variant="small" tone="secondary">
              , Ville : {demand.city}
            </AppText>
          ) : null}{" "}
          <AppText variant="caption" tone="muted">
            ({demand.countryName})
          </AppText>
        </AppText>
        <AppText variant="caption" tone="muted">
          {DEMAND_TEXTS.territoryHint}
        </AppText>
      </DetailSection>

      {period ? (
        <DetailSection title="Calendrier Souhaité" icon={<Calendar size={18} color={earth[700]} />}>
          <AppText variant="small" weight="semibold">
            {period}
          </AppText>
        </DetailSection>
      ) : null}

      {production ? (
        <DetailSection title="Production Agricole Associée" icon={<Sprout size={18} color={emerald[700]} />}>
          <View style={styles.production}>
            {production.imageUrl ? (
              <MediaImage uri={production.imageUrl} label={production.title} compact style={styles.productionImage} />
            ) : null}
            <View style={styles.flex}>
              <AppText variant="small" weight="bold">
                {production.title}
              </AppText>
              <AppText variant="caption" tone="secondary">
                Volume total attendu :{" "}
                <AppText variant="caption" weight="bold">
                  {formatQuantityWithUnit(production.expectedQuantity, production.unit)}
                </AppText>
              </AppText>
              {production.locationName ? (
                <AppText variant="caption" tone="muted">
                  {production.locationName}
                </AppText>
              ) : null}
            </View>
          </View>
          <Button
            label="Voir la production"
            variant="ghost"
            onPress={() => router.push(resellerRoutes.production(production.id))}
          />
        </DetailSection>
      ) : null}

      {demand.targetCompany ? (
        <DetailSection title="Société ciblée" icon={<Building2 size={18} color={forest[700]} />}>
          <AppText variant="small" weight="bold">
            {demand.targetCompany.name}
          </AppText>
        </DetailSection>
      ) : null}

      {demand.notes ? (
        <DetailSection title="Notes & Spécifications Fournies" icon={<FileText size={18} color={gray[600]} />}>
          <AppText variant="small" tone="secondary" style={styles.italic}>
            « {demand.notes} »
          </AppText>
        </DetailSection>
      ) : null}

      <DetailSection
        title={`Propositions des sociétés (${count})`}
        icon={<MessageSquare size={18} color={emerald[700]} />}
      >
        {count === 0 ? (
          <View style={styles.noProposal}>
            <Clock size={26} color={gray[400]} />
            <AppText variant="small" weight="semibold" align="center">
              {DEMAND_TEXTS.noProposalTitle}
            </AppText>
            <AppText variant="caption" tone="muted" align="center">
              {DEMAND_TEXTS.noProposalDetail}
            </AppText>
          </View>
        ) : (
          demand.proposals.map((proposal) => (
            <ProposalCard key={proposal.id} proposal={proposal} demandUnit={demand.unit} variant="summary" />
          ))
        )}
      </DetailSection>

      {canCancelDemand(demand) ? (
        <DangerZone description="Les sociétés ne pourront plus répondre à cette demande.">
          <Button
            label="Annuler la demande"
            variant="dangerOutline"
            fullWidth
            leftIcon={<XCircle size={16} color={rose[700]} />}
            onPress={() => setCancelOpen(true)}
          />
        </DangerZone>
      ) : null}

      <CancelDemandSheet
        demand={demand}
        visible={cancelOpen}
        onClose={() => setCancelOpen(false)}
        onCancelled={(message) => {
          setCancelOpen(false);
          showToast({ title: "Demande annulée", description: message });
          refresh.reload();
        }}
      />
    </DetailScreen>
  );
}

/** Confirmation du retrait (ConfirmDialog du Web) ; le serveur passe la demande au statut « Annulée ». */
function CancelDemandSheet({
  demand,
  visible,
  onClose,
  onCancelled,
}: {
  demand: ResellerDemand;
  visible: boolean;
  onClose: () => void;
  onCancelled: (message: string) => void;
}) {
  const services = useServices();
  const [cancelling, setCancelling] = useState(false);
  const [error, setError] = useState<ServiceError | null>(null);

  const confirm = async () => {
    setCancelling(true);
    setError(null);
    let result;
    try {
      result = await services.demands.cancel(demand.id);
    } catch {
      result = { ok: false as const, error: UNEXPECTED_ERROR };
    }
    setCancelling(false);
    if (result.ok) {
      haptics.success();
      onCancelled(result.data.message || DEMAND_TEXTS.cancelledFallback);
      return;
    }
    // Envoi refusé ou échoué, « non connecté » compris : retour d'erreur (ADR-075).
    haptics.error();
    setError(result.error);
  };

  return (
    <BottomSheet
      visible={visible}
      onClose={() => {
        if (!cancelling) onClose();
      }}
      title={DEMAND_TEXTS.cancelTitle}
      notice={
        error ? (
          <StatusNotice
            variant={error.code === "NOT_CONNECTED" ? "notConnected" : "error"}
            title={error.code === "NOT_CONNECTED" ? "Annulation non envoyée" : "Impossible d'annuler"}
            description={error.message}
          />
        ) : null
      }
      footer={
        <View style={styles.sheetActions}>
          <Button
            label={DEMAND_TEXTS.cancelConfirm}
            variant="danger"
            fullWidth
            loading={cancelling}
            loadingLabel="Annulation en cours..."
            onPress={() => void confirm()}
          />
          <Button label={DEMAND_TEXTS.cancelKeep} variant="outline" fullWidth disabled={cancelling} onPress={onClose} />
        </View>
      }
    >
      <AppText variant="body" tone="secondary">
        {DEMAND_TEXTS.cancelDescription}
      </AppText>
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  head: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: spacing.md,
    padding: spacing.lg,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: earth[100],
    backgroundColor: earth[50],
  },
  thumb: {
    width: 64,
    height: 64,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: earth[200],
    backgroundColor: colors.surface,
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
  },
  thumbImage: { width: 64, height: 64 },
  headText: { flex: 1, gap: spacing.xs + 2, alignItems: "flex-start" },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: spacing.xs },
  figures: { flexDirection: "row", flexWrap: "wrap", gap: spacing.md },
  figure: {
    flexGrow: 1,
    flexBasis: "45%",
    gap: 2,
    padding: spacing.md,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: gray[200],
    backgroundColor: colors.surface,
  },
  figureHead: { flexDirection: "row", alignItems: "center", gap: spacing.xs + 2 },
  production: { flexDirection: "row", alignItems: "flex-start", gap: spacing.md },
  productionImage: { width: 56, height: 56, borderRadius: radius.md },
  italic: { fontStyle: "italic" },
  noProposal: { alignItems: "center", gap: spacing.xs + 2, paddingVertical: spacing.md },
  sheetActions: { gap: spacing.sm },
});
