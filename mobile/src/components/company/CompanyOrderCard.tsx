import { memo } from "react";
import { StyleSheet, View } from "react-native";
import { useRouter } from "expo-router";
import { ArrowRight, CheckCircle2, MapPin, Store } from "lucide-react-native";

import { StatusBadge } from "@/components/business";
import { AppText, Button, Card } from "@/components/ui";
import {
  cardQuickAction,
  resellerLocationLabel,
  type CompanyOrderSummary,
  type QuickAction,
} from "@/domain/companyOrders";
import { statusLabel } from "@/domain/status";
import { formatDate, formatMoney, formatQuantityWithUnit, unitLabel } from "@/lib/format";
import { companyRoutes } from "@/navigation/companyRoutes";
import { colors, emerald, forest, gray, radius, spacing } from "@/theme";

export interface CompanyOrderCardProps {
  order: CompanyOrderSummary;
  /** Action rapide (Confirmer, Préparer, Marquer prête) ; le serveur décide de la transition. */
  onQuickAction: (order: CompanyOrderSummary, action: QuickAction) => void;
  /** Envoi en cours pour cette commande. */
  busy: boolean;
  /** Un autre envoi est en cours : actions désactivées. */
  disabled: boolean;
}

/**
 * Carte d'une commande reçue (CompanyOrderCard du Web) : référence discrète (la Société ne voit
 * jamais le QR, BR-ORD-07), revendeur, produit, campagne, quantité et prix, destination, montant,
 * action rapide vers l'avant (BR-ORD-05-bis). L'appui sur la carte ouvre la fiche.
 */
export const CompanyOrderCard = memo(function CompanyOrderCard({ order, onQuickAction, busy, disabled }: CompanyOrderCardProps) {
  const router = useRouter();
  const action = cardQuickAction(order.status);
  const product = order.productName || "Produit agricole";
  const arrival = order.expectedArrivalDate ? formatDate(order.expectedArrivalDate, "dayMonth") : null;

  return (
    <Card
      onPress={() => router.push(companyRoutes.order(order.id))}
      accessibilityLabel={`Commande de ${order.resellerName}, ${statusLabel("order", order.status)}, ${product}, ${formatMoney(order.totalAmount, order.currency)}`}
      accessibilityHint="Ouvre la fiche de la commande"
    >
      <View style={styles.body}>
        <View style={styles.head}>
          <AppText variant="caption" tone="muted" style={styles.ref} numberOfLines={2}>
            Réf. {order.orderNumber} • {formatDate(order.createdAt)}
          </AppText>
          <StatusBadge entity="order" status={order.status} compact />
        </View>

        <View style={styles.reseller}>
          <View style={styles.resellerIcon}>
            <Store size={16} color={forest[700]} />
          </View>
          <View style={styles.flex}>
            <AppText variant="label" numberOfLines={2}>
              {order.resellerName}
            </AppText>
            <AppText variant="caption" tone="muted" numberOfLines={2}>
              {resellerLocationLabel(order)}
            </AppText>
          </View>
        </View>

        <View>
          <AppText variant="body" weight="semibold" numberOfLines={2}>
            {product}
          </AppText>
          <AppText variant="caption" tone="muted" numberOfLines={2}>
            Campagne : {order.campaignTitle || "Campagne"}
          </AppText>
        </View>

        <View style={styles.figures}>
          <AppText variant="small" tone="secondary">
            {formatQuantityWithUnit(order.quantity, order.unit)}
            {order.unitPrice !== null ? ` • ${formatMoney(order.unitPrice, order.currency)}/${unitLabel(order.unit)}` : ""}
          </AppText>
        </View>

        {order.destinationCity || order.depotName ? (
          <View style={styles.place}>
            <MapPin size={12} color={gray[500]} />
            <AppText variant="caption" tone="muted" numberOfLines={2} style={styles.flex}>
              {[order.destinationCity, arrival ? `Arrivée : ${arrival}` : null, order.depotName ? `Point : ${order.depotName}` : null]
                .filter(Boolean)
                .join(" • ")}
            </AppText>
          </View>
        ) : null}

        {order.status === "delivered" ? (
          <View style={styles.delivered}>
            <CheckCircle2 size={14} color={emerald[700]} />
            <AppText variant="caption" weight="semibold" style={{ color: emerald[800] }}>
              Réception physique confirmée & stock déchargé
            </AppText>
          </View>
        ) : null}

        <View style={styles.total}>
          <AppText variant="caption" tone="muted">
            Montant total
          </AppText>
          <AppText variant="lead" weight="bold" style={{ color: forest[900] }}>
            {formatMoney(order.totalAmount, order.currency)}
          </AppText>
        </View>

        {action ? (
          <Button
            label={action.label}
            fullWidth
            loading={busy}
            loadingLabel="Mise à jour..."
            disabled={disabled && !busy}
            leftIcon={<ArrowRight size={16} color={colors.onPrimary} />}
            accessibilityHint={`Passe la commande ${order.orderNumber} à l'étape suivante`}
            onPress={() => onQuickAction(order, action)}
          />
        ) : null}
      </View>
    </Card>
  );
});

const styles = StyleSheet.create({
  flex: { flex: 1 },
  body: { gap: spacing.sm },
  head: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: spacing.sm },
  ref: { flexShrink: 1, fontVariant: ["tabular-nums"] },
  reseller: { flexDirection: "row", alignItems: "center", gap: spacing.sm },
  resellerIcon: {
    width: 32,
    height: 32,
    borderRadius: radius.sm,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: forest[50],
  },
  figures: { paddingTop: spacing.sm, borderTopWidth: 1, borderTopColor: gray[100] },
  place: { flexDirection: "row", alignItems: "center", gap: 4 },
  delivered: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: spacing.sm,
    paddingVertical: 6,
    borderRadius: radius.sm,
    backgroundColor: emerald[50],
  },
  total: { flexDirection: "row", alignItems: "baseline", justifyContent: "space-between", gap: spacing.md },
});
