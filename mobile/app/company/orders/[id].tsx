import { useState } from "react";
import { StyleSheet, View } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import {
  ArrowRight,
  CheckCircle2,
  FileText,
  MapPin,
  PackageCheck,
  Settings2,
  ShieldCheck,
  Store,
  Truck,
  XCircle,
} from "lucide-react-native";

import { StatusBadge } from "@/components/business";
import {
  CancelOrderSheet,
  StatusChangeSheet,
  announce,
  useStatusUpdate,
  type ActionNotice,
} from "@/components/company";
import { DetailPage, DetailSection, OrderTracker } from "@/components/reseller";
import { AppText, Button, DangerZone, DetailScreen, InfoRow, type DetailRefresh } from "@/components/ui";
import {
  COMPANY_ORDER_STEPS,
  RESERVATION_STATUS_LABELS,
  canCompanyCancel,
  canConfirmDelivery,
  detailQuickAction,
  isOrderClosed,
  resellerLocationLabel,
  type CompanyOrderDetail,
} from "@/domain/companyOrders";
import { useReceivedOrder } from "@/hooks/company";
import { useReloadOnFocus } from "@/hooks/useReloadOnFocus";
import { formatDate, formatDateTime, formatMoney, formatQuantityWithUnit, unitLabel } from "@/lib/format";
import { companyRoutes } from "@/navigation/companyRoutes";
import { PreviewBanner } from "@/preview/PreviewBanner";
import { colors, emerald, forest, gray, radius, rose, spacing } from "@/theme";

/**
 * Fiche d'une commande reçue (CompanyOrderDetailView du Web). L'étape suivante, ou la livraison d'une
 * commande prête, est fixée en bas ; « Changer le statut » suit la progression ; l'annulation est à
 * part, à la fin.
 */
export default function CompanyOrderScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { state, reload } = useReceivedOrder(String(id ?? ""));
  // Relecture au retour (après la confirmation de la livraison).
  useReloadOnFocus(reload);

  return (
    <DetailPage
      state={state}
      onRetry={reload}
      unavailableTitle="Commande indisponible"
      notFoundTitle="Commande introuvable"
      notFoundDescription="Cette commande n'existe pas ou n'a pas été passée sur une campagne de votre société."
    >
      {(order, refresh) => <OrderContent order={order} refresh={refresh} />}
    </DetailPage>
  );
}

function OrderContent({ order, refresh }: { order: CompanyOrderDetail; refresh: DetailRefresh }) {
  const router = useRouter();
  const { advance, pendingId } = useStatusUpdate(refresh.reload);
  const [statusOpen, setStatusOpen] = useState(false);
  const [cancelOpen, setCancelOpen] = useState(false);
  const quick = detailQuickAction(order.status);
  const closed = isOrderClosed(order.status);
  const busy = pendingId !== null;

  const settle = (close: () => void) => (next: ActionNotice) => {
    close();
    announce(next);
    refresh.reload();
  };

  return (
    <DetailScreen
      refresh={refresh}
      primary={
        canConfirmDelivery(order.status) ? (
          <Button
            label="Confirmer livraison"
            size="lg"
            fullWidth
            disabled={busy}
            leftIcon={<PackageCheck size={18} color={colors.onPrimary} />}
            onPress={() => router.push(companyRoutes.delivery(order.orderNumber))}
          />
        ) : quick ? (
          <Button
            label={quick.label}
            size="lg"
            fullWidth
            loading={busy}
            loadingLabel="Mise à jour..."
            leftIcon={<ArrowRight size={18} color={colors.onPrimary} />}
            onPress={() => void advance(order, quick.next)}
          />
        ) : undefined
      }
    >
      <PreviewBanner />
      <View style={styles.head}>
        <View style={styles.headTop}>
          <StatusBadge entity="order" status={order.status} />
        </View>
        <AppText variant="title" accessibilityRole="header">
          {order.resellerName}
        </AppText>
        <AppText variant="small" tone="muted">
          Reçue le {formatDate(order.createdAt, "long")} • Réf. {order.orderNumber}
        </AppText>
      </View>

      {order.status === "cancelled" ? (
        <View style={styles.cancelledBox}>
          <XCircle size={20} color={rose[700]} />
          <View style={styles.flex}>
            <AppText variant="label" style={{ color: rose[800] }}>
              Commande annulée
            </AppText>
            <AppText variant="small" tone="secondary">
              Cette commande a été annulée. La réservation de stock associée a été immédiatement libérée et restituée à la
              campagne correspondante.
            </AppText>
          </View>
        </View>
      ) : (
        <DetailSection title="Progression logistique de la commande">
          <OrderTracker status={order.status} steps={COMPANY_ORDER_STEPS} />
          {quick ? (
            <Button
              label="Changer le statut"
              variant="outline"
              fullWidth
              disabled={busy}
              leftIcon={<Settings2 size={16} color={colors.textSecondary} />}
              onPress={() => setStatusOpen(true)}
            />
          ) : null}
        </DetailSection>
      )}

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
                : "Confirmation de retrait enregistrée."}
              {order.deliveredQuantity !== null
                ? ` • Quantité remise : ${formatQuantityWithUnit(order.deliveredQuantity, order.unit)}`
                : ""}
            </AppText>
            {order.deliveryNotes ? (
              <AppText variant="caption" tone="muted">
                Note : “{order.deliveryNotes}”
              </AppText>
            ) : null}
          </View>
        </View>
      ) : null}

      <DetailSection title="Lignes de commande" icon={<FileText size={18} color={forest[700]} />}>
        {order.lines.map((line) => (
          <View key={line.id} style={styles.orderLine}>
            <AppText variant="label">{line.productName}</AppText>
            <InfoRow label="Prix Unitaire" value={`${formatMoney(line.unitPrice, order.currency)}/${unitLabel(line.unit)}`} />
            <InfoRow label="Volume" value={formatQuantityWithUnit(line.quantity, line.unit)} />
            <InfoRow label="Total Ligne" value={formatMoney(line.subtotal, order.currency)} />
          </View>
        ))}
        <View style={styles.totalRow}>
          <View style={styles.flex}>
            <AppText variant="label">Montant Total de la Commande</AppText>
            <AppText variant="caption" tone="muted">
              Engagement commercial ferme enregistré
            </AppText>
          </View>
          <AppText variant="lead" weight="bold" style={{ color: forest[900] }}>
            {formatMoney(order.totalAmount, order.currency)}
          </AppText>
        </View>
      </DetailSection>

      {order.reservation ? (
        <View style={styles.reservation}>
          <ShieldCheck size={18} color={forest[700]} />
          <View style={styles.flex}>
            <AppText variant="label" style={{ color: forest[900] }}>
              Stock réservé
            </AppText>
            <AppText variant="small" tone="secondary">
              Cette commande a réservé {formatQuantityWithUnit(order.reservation.quantity, order.unit)} sur la campagne{" "}
              {order.campaignTitle || "Campagne"}. Ce volume est déduit du stock disponible à la vente et réservé pour cette
              commande.
            </AppText>
            <InfoRow label="Statut" value={RESERVATION_STATUS_LABELS[order.reservation.status]} />
            <InfoRow label="Quantité réservée" value={formatQuantityWithUnit(order.reservation.quantity, order.unit)} />
          </View>
        </View>
      ) : null}

      <DetailSection title="Revendeur" icon={<Store size={18} color={forest[700]} />}>
        <InfoRow label="Raison Sociale" value={order.resellerName} />
        <InfoRow label="Territoire d'activité" value={resellerLocationLabel(order)} />
        <InfoRow label="Adresse de contact" value={order.resellerAddress} layout="stacked" />
      </DetailSection>

      {order.destinationCity || order.depot || order.depotName ? (
        <DetailSection title="Arrivée & Dépôt Prévu" icon={<Truck size={18} color={forest[700]} />}>
          <InfoRow label="Ville d'arrivée prévue" value={order.destinationCity} />
          {order.expectedArrivalDate ? (
            <InfoRow label="Date prévue d'arrivée" value={formatDate(order.expectedArrivalDate, "long")} />
          ) : null}
          {order.depot || order.depotName ? (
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

      <DetailSection title="Lieu de Livraison Spécifié" icon={<MapPin size={18} color={forest[700]} />}>
        <InfoRow label="Province" value={order.deliveryProvinceName ?? "Non spécifié"} />
        <InfoRow label="Ville" value={order.deliveryCity ?? "Non spécifié"} />
        <InfoRow
          label="Adresse détaillée"
          value={order.deliveryAddress ?? "Adresse principale du revendeur"}
          layout="stacked"
        />
      </DetailSection>

      {order.notes ? (
        <DetailSection title="Instructions du revendeur" icon={<FileText size={18} color={forest[700]} />}>
          <AppText variant="small" tone="secondary">
            « {order.notes} »
          </AppText>
        </DetailSection>
      ) : null}

      {!closed && canCompanyCancel(order.status) ? (
        <DangerZone description="Le volume réservé sera remis en stock disponible sur votre campagne.">
          <Button
            label="Annuler la commande"
            variant="dangerOutline"
            fullWidth
            disabled={busy}
            leftIcon={<XCircle size={16} color={rose[700]} />}
            onPress={() => setCancelOpen(true)}
          />
        </DangerZone>
      ) : null}

      <StatusChangeSheet
        order={order}
        visible={statusOpen}
        onClose={() => setStatusOpen(false)}
        onUpdated={settle(() => setStatusOpen(false))}
      />
      <CancelOrderSheet
        order={order}
        visible={cancelOpen}
        onClose={() => setCancelOpen(false)}
        onCancelled={settle(() => setCancelOpen(false))}
      />
    </DetailScreen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  head: { gap: spacing.xs + 2 },
  headTop: { flexDirection: "row", alignItems: "center", gap: spacing.sm },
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
});
