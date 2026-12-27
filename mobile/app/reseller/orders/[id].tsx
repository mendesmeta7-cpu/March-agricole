import { useState } from "react";
import { StyleSheet, View } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import {
  Building2,
  Calendar,
  CheckCircle2,
  FileText,
  MapPin,
  QrCode,
  ShieldCheck,
  Truck,
  XCircle,
} from "lucide-react-native";

import { StatusBadge } from "@/components/business";
import { CompanyLine, DetailPage, DetailSection, OrderTracker } from "@/components/reseller";
import {
  AppText,
  BottomSheet,
  Button,
  DangerZone,
  DetailScreen,
  InfoRow,
  StatusNotice,
  TextField,
  showToast,
  type DetailRefresh,
} from "@/components/ui";
import { haptics } from "@/haptics";
import type { ResellerOrderDetail } from "@/domain/reseller";
import { useMyOrder } from "@/hooks/reseller";
import { useReloadOnFocus } from "@/hooks/useReloadOnFocus";
import { formatDate, formatDateTime, formatMoney, formatQuantityWithUnit, unitLabel } from "@/lib/format";
import { UNEXPECTED_ERROR } from "@/lib/resource";
import { resellerRoutes } from "@/navigation/resellerRoutes";
import { useOrderChanges, useOrderViewed } from "@/orders/OrderChangesProvider";
import { PreviewBanner } from "@/preview/PreviewBanner";
import type { ServiceError } from "@/services";
import { useServices } from "@/services/useServices";
import { colors, emerald, forest, gray, radius, rose, spacing } from "@/theme";

/**
 * Détail et suivi d'une commande (ResellerOrderDetailView du Web). Le QR code de retrait reste à
 * portée du pouce ; l'annulation, possible tant que la société n'a pas confirmé, est à part, à la fin.
 */
export default function ResellerOrderScreen() {
  const { id, commande } = useLocalSearchParams<{ id: string; commande?: string }>();
  const { state, reload } = useMyOrder(String(id ?? ""));
  const { revision } = useOrderChanges();
  // Le statut a pu avancer pendant que l'écran du QR code, ou celui-ci, était ouvert.
  useReloadOnFocus(reload, revision);
  useOrderViewed(state.status === "success" ? state.data : null);

  return (
    <DetailPage
      state={state}
      onRetry={reload}
      unavailableTitle="Commande indisponible"
      notFoundTitle="Commande introuvable"
      notFoundDescription="Cette commande n'existe pas ou n'appartient pas à votre compte."
    >
      {(order, refresh) => <OrderContent order={order} justCreated={commande === "enregistree"} refresh={refresh} />}
    </DetailPage>
  );
}

function OrderContent({
  order,
  justCreated,
  refresh,
}: {
  order: ResellerOrderDetail;
  justCreated: boolean;
  refresh: DetailRefresh;
}) {
  const router = useRouter();
  const [cancelOpen, setCancelOpen] = useState(false);
  const arrival = order.expectedArrivalDate;
  const closed = order.status === "delivered" || order.status === "cancelled";

  return (
    <DetailScreen
      refresh={refresh}
      primary={
        <Button
          label="Afficher le QR code"
          size="lg"
          fullWidth
          variant={closed ? "outline" : "primary"}
          leftIcon={<QrCode size={18} color={closed ? colors.textSecondary : colors.onPrimary} />}
          onPress={() => router.push(resellerRoutes.pickup(order.id))}
        />
      }
    >
      <PreviewBanner />
      {justCreated && order.status === "pending" ? (
        <StatusNotice
          variant="info"
          title="Commande enregistrée"
          description="Le stock correspondant est réservé. La société doit maintenant confirmer votre commande ; vous suivrez son avancement sur cette page."
        />
      ) : null}

      <View style={styles.head}>
        <View style={styles.headTop}>
          <StatusBadge entity="order" status={order.status} />
        </View>
        <AppText
          variant="title"
          selectable
          accessibilityRole="header"
          accessibilityHint="Appui long pour copier le numéro"
          style={styles.number}
        >
          {order.orderNumber}
        </AppText>
        <View style={styles.line}>
          <Calendar size={14} color={gray[500]} />
          <AppText variant="small" tone="muted">
            Engagée le {formatDateTime(order.createdAt)}
          </AppText>
        </View>
        <AppText variant="caption" tone="muted">
          Appui long sur le numéro pour le copier.
        </AppText>
      </View>

      {order.status === "delivered" ? (
        <View style={styles.delivered}>
          <CheckCircle2 size={22} color={emerald[700]} />
          <View style={styles.flex}>
            <AppText variant="label" style={{ color: emerald[800] }}>
              Commande réceptionnée & livrée
            </AppText>
            <AppText variant="small" tone="secondary">
              {order.deliveredAt
                ? `Livraison confirmée le ${formatDateTime(order.deliveredAt)}`
                : "Livraison validée par la société."}
              {order.deliveredQuantity !== null
                ? ` • Quantité livrée : ${formatQuantityWithUnit(order.deliveredQuantity, order.unit)}`
                : ""}
            </AppText>
            {order.deliveredBy ? (
              <AppText variant="caption" tone="secondary">
                Validé par : {order.deliveredBy}
              </AppText>
            ) : null}
            {order.deliveryNotes ? (
              <AppText variant="caption" tone="muted">
                « {order.deliveryNotes} »
              </AppText>
            ) : null}
          </View>
        </View>
      ) : null}

      {order.status !== "cancelled" ? (
        <DetailSection title="Suivi du cycle de vie">
          <OrderTracker status={order.status} />
        </DetailSection>
      ) : (
        <View style={styles.cancelledBox}>
          <XCircle size={20} color={rose[700]} />
          <View style={styles.flex}>
            <AppText variant="label" style={{ color: rose[800] }}>
              Commande annulée
            </AppText>
            <AppText variant="small" tone="secondary">
              La commande est annulée et la quantité réservée a été remise à disposition des autres revendeurs.
            </AppText>
          </View>
        </View>
      )}

      <DetailSection title="Détail des lignes de commande" icon={<FileText size={18} color={forest[700]} />}>
        {order.lines.map((line) => (
          <View key={line.id} style={styles.orderLine}>
            <AppText variant="label">{line.productName}</AppText>
            <AppText variant="caption" tone="muted">
              {line.category ? `${line.category} • ` : ""}Campagne : {order.campaignTitle}
            </AppText>
            <InfoRow label="Prix au moment de la commande" value={`${formatMoney(line.unitPrice, order.currency)}/${unitLabel(line.unit)}`} />
            <InfoRow label="Quantité" value={formatQuantityWithUnit(line.quantity, line.unit)} />
            <InfoRow label="Sous-total" value={formatMoney(line.subtotal, order.currency)} />
          </View>
        ))}
        <View style={styles.totalRow}>
          <View style={styles.flex}>
            <AppText variant="label">Montant total contractuel</AppText>
            <AppText variant="caption" tone="muted">
              Prix ferme enregistré lors de la validation
            </AppText>
          </View>
          <AppText variant="lead" weight="bold" style={{ color: forest[900] }}>
            {formatMoney(order.totalAmount, order.currency)}
          </AppText>
        </View>
      </DetailSection>

      {order.reservedQuantity !== null && order.status !== "cancelled" ? (
        <View style={styles.reservation}>
          <ShieldCheck size={18} color={forest[700]} />
          <View style={styles.flex}>
            <AppText variant="label" style={{ color: forest[900] }}>
              Réservation du stock
            </AppText>
            <AppText variant="small" tone="secondary">
              Le volume de {formatQuantityWithUnit(order.reservedQuantity, order.unit)} est réservé auprès de la société et
              vous est exclusivement attribué.
            </AppText>
          </View>
        </View>
      ) : null}

      <DetailSection title="Société vendeuse" icon={<Building2 size={18} color={forest[700]} />}>
        <CompanyLine company={order.company} variant="full" />
      </DetailSection>

      {order.destinationCity || order.depotName ? (
        <DetailSection title="Arrivée & dépôt de retrait" icon={<Truck size={18} color={forest[700]} />}>
          <InfoRow label="Ville d'arrivée prévue" value={order.destinationCity ?? order.deliveryCity} />
          {arrival ? <InfoRow label="Date prévue d'arrivée" value={formatDate(arrival, "long")} /> : null}
          {arrival && order.previousArrivalDate ? (
            <AppText variant="caption" tone="muted">
              Date initiale : {formatDate(order.previousArrivalDate, "long")}
            </AppText>
          ) : null}
          {order.depotName ? (
            <View style={styles.depot}>
              <AppText variant="caption" tone="muted">
                Point de dépôt / retrait
              </AppText>
              <AppText variant="small" weight="semibold">
                {order.depot?.name ?? order.depotName}
              </AppText>
              {order.depot ? (
                <AppText variant="caption" tone="secondary">
                  Commune {order.depot.commune}
                  {order.depot.quartier ? `, Quartier ${order.depot.quartier}` : ""}
                  {"\n"}
                  {order.depot.address}
                  {order.depot.complement ? ` (${order.depot.complement})` : ""}
                </AppText>
              ) : null}
            </View>
          ) : null}
        </DetailSection>
      ) : null}

      <DetailSection title="Territoire du revendeur" icon={<MapPin size={18} color={forest[700]} />}>
        <InfoRow label="Province" value={order.deliveryProvinceName ?? "Non spécifié"} />
        <InfoRow label="Ville / Territoire" value={order.deliveryCity ?? "Non spécifié"} />
        <InfoRow
          label="Adresse / Entrepôt"
          value={order.deliveryAddress ?? "Adresse par défaut du revendeur"}
          layout="stacked"
        />
      </DetailSection>

      {order.notes ? (
        <DetailSection title="Instructions particulières" icon={<FileText size={18} color={forest[700]} />}>
          <AppText variant="small" tone="secondary">
            « {order.notes} »
          </AppText>
        </DetailSection>
      ) : null}

      {order.canCancel ? (
        <DangerZone description="Le volume réservé sera remis à disposition des autres revendeurs.">
          <Button
            label="Annuler la commande"
            variant="dangerOutline"
            fullWidth
            leftIcon={<XCircle size={16} color={rose[700]} />}
            onPress={() => setCancelOpen(true)}
          />
        </DangerZone>
      ) : null}

      <CancelSheet
        order={order}
        visible={cancelOpen}
        onClose={() => setCancelOpen(false)}
        onCancelled={() => {
          setCancelOpen(false);
          showToast({
            title: "Commande annulée",
            description: `La commande ${order.orderNumber} a été annulée et le stock libéré.`,
          });
          refresh.reload();
        }}
      />
    </DetailScreen>
  );
}

/** Confirmation d'annulation (BR-ORD-05-ter), avec motif facultatif ; le serveur libère le stock. */
function CancelSheet({
  order,
  visible,
  onClose,
  onCancelled,
}: {
  order: ResellerOrderDetail;
  visible: boolean;
  onClose: () => void;
  onCancelled: () => void;
}) {
  const services = useServices();
  const [reason, setReason] = useState("");
  const [cancelling, setCancelling] = useState(false);
  const [error, setError] = useState<ServiceError | null>(null);

  const confirm = async () => {
    setCancelling(true);
    setError(null);
    let result;
    try {
      result = await services.orders.cancel(order.id, reason.trim() || "Annulation demandée par le revendeur");
    } catch {
      result = { ok: false as const, error: UNEXPECTED_ERROR };
    }
    setCancelling(false);
    if (result.ok) {
      haptics.success();
      setReason("");
      onCancelled();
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
      title="Annuler la commande"
      notice={
        error ? (
          <StatusNotice
            variant={error.code === "NOT_CONNECTED" ? "notConnected" : "error"}
            title={error.code === "NOT_CONNECTED" ? "Annulation non envoyée" : "Annulation impossible"}
            description={error.message}
          />
        ) : null
      }
      footer={
        <View style={styles.sheetActions}>
          <Button
            label="Confirmer l'annulation"
            variant="danger"
            fullWidth
            loading={cancelling}
            loadingLabel="Annulation en cours..."
            onPress={() => void confirm()}
          />
          <Button label="Retour" variant="outline" fullWidth disabled={cancelling} onPress={onClose} />
        </View>
      }
    >
      <AppText variant="body" tone="secondary">
        Êtes-vous sûr de vouloir annuler la commande{" "}
        <AppText variant="body" weight="bold">
          {order.orderNumber}
        </AppText>{" "}
        ? Le volume réservé sera instantanément réintégré aux stocks disponibles de la campagne.
      </AppText>
      <TextField
        label="Motif de l'annulation"
        optional
        multiline
        value={reason}
        onChangeText={setReason}
        placeholder="Ex : changement de prévisions d'achat..."
        editable={!cancelling}
      />
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  head: { gap: spacing.xs + 2 },
  headTop: { flexDirection: "row", alignItems: "center", gap: spacing.sm },
  number: { fontVariant: ["tabular-nums"], letterSpacing: 0.5 },
  line: { flexDirection: "row", alignItems: "center", gap: spacing.xs + 2 },
  delivered: {
    flexDirection: "row",
    gap: spacing.md,
    padding: spacing.lg,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: emerald[200],
    backgroundColor: emerald[50],
  },
  cancelledBox: {
    flexDirection: "row",
    gap: spacing.md,
    padding: spacing.lg,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: rose[200],
    backgroundColor: rose[50],
  },
  orderLine: {
    gap: spacing.xs + 2,
    paddingBottom: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: gray[100],
  },
  totalRow: { flexDirection: "row", alignItems: "center", gap: spacing.md },
  reservation: {
    flexDirection: "row",
    gap: spacing.md,
    padding: spacing.lg,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: forest[100],
    backgroundColor: forest[50],
  },
  depot: { gap: 2, marginTop: spacing.xs },
  sheetActions: { flex: 1, gap: spacing.sm },
});
