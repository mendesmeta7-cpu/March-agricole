import { memo } from "react";
import { StyleSheet, View } from "react-native";
import { useRouter } from "expo-router";
import { MapPin } from "lucide-react-native";

import { StatusBadge } from "@/components/business";
import { AppText, Card } from "@/components/ui";
import type { OrderSummary } from "@/domain/reseller";
import { statusLabel } from "@/domain/status";
import { formatDate, formatMoney, formatQuantityWithUnit } from "@/lib/format";
import { resellerRoutes } from "@/navigation/resellerRoutes";
import { useOrderChangeText } from "@/orders/OrderChangesProvider";
import { emerald, gray, iconSize, radius, spacing } from "@/theme";

/**
 * Carte d'une commande du revendeur (ResellerOrderCard du Web) ; l'appui ouvre le détail et le suivi. Un
 * changement pas encore vu est nommé en tête (ADR-111), jusqu'à l'ouverture de la commande.
 */
export const OrderCard = memo(function OrderCard({ order }: { order: OrderSummary }) {
  const router = useRouter();
  const place = [order.destinationCity, order.depotName].filter(Boolean).join(" — ");
  const change = useOrderChangeText(order.id);

  return (
    <Card
      onPress={() => router.push(resellerRoutes.order(order.id))}
      accessibilityLabel={`${change ? `Nouveau : ${change}. ` : ""}Commande ${order.orderNumber}, ${statusLabel("order", order.status)}, ${order.productName}, ${order.companyName}`}
      accessibilityHint="Ouvre le détail et le suivi de la commande"
    >
      <View style={styles.body}>
        {change ? (
          <View style={styles.change}>
            <View style={styles.dot} />
            <AppText variant="caption" weight="bold" style={styles.changeText}>
              Nouveau : {change}
            </AppText>
          </View>
        ) : null}
        <View style={styles.head}>
          <AppText variant="label" style={styles.number} numberOfLines={1}>
            {order.orderNumber}
          </AppText>
          <StatusBadge entity="order" status={order.status} compact />
        </View>
        <View>
          <AppText variant="body" weight="semibold" numberOfLines={2}>
            {order.productName}
          </AppText>
          <AppText variant="caption" tone="muted" numberOfLines={2}>
            {order.companyName} • {order.campaignTitle}
          </AppText>
        </View>
        <View style={styles.figures}>
          <AppText variant="small" tone="secondary">
            {formatQuantityWithUnit(order.quantity, order.unit)}
          </AppText>
          <AppText variant="label">{formatMoney(order.totalAmount, order.currency)}</AppText>
        </View>
        {/* Le lieu de retrait sur sa ligne : à côté de la date, il était coupé sur un petit écran. */}
        {place ? (
          <View style={styles.place}>
            <MapPin size={iconSize.xs} color={gray[500]} />
            <AppText variant="caption" tone="muted" numberOfLines={2} style={styles.placeText}>
              {place}
            </AppText>
          </View>
        ) : null}
        <AppText variant="caption" tone="muted">
          Passée le {formatDate(order.createdAt)}
        </AppText>
      </View>
    </Card>
  );
});

const styles = StyleSheet.create({
  body: { gap: spacing.sm },
  change: { flexDirection: "row", alignItems: "center", gap: spacing.sm },
  dot: { width: 8, height: 8, borderRadius: radius.full, backgroundColor: emerald[600] },
  changeText: { flex: 1, color: emerald[800] },
  head: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: spacing.sm },
  number: { flexShrink: 1, fontVariant: ["tabular-nums"], letterSpacing: 0.3 },
  figures: {
    flexDirection: "row",
    alignItems: "baseline",
    justifyContent: "space-between",
    gap: spacing.md,
    paddingTop: spacing.sm,
    borderTopWidth: 1,
    borderTopColor: gray[100],
  },
  place: { flexDirection: "row", alignItems: "center", gap: spacing.xs },
  placeText: { flexShrink: 1 },
});
