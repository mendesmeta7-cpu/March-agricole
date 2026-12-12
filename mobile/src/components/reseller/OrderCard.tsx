import { StyleSheet, View } from "react-native";
import { useRouter } from "expo-router";
import { MapPin } from "lucide-react-native";

import { StatusBadge } from "@/components/business";
import { AppText, Card } from "@/components/ui";
import type { OrderSummary } from "@/domain/reseller";
import { statusLabel } from "@/domain/status";
import { formatDate, formatMoney, formatQuantityWithUnit } from "@/lib/format";
import { resellerRoutes } from "@/navigation/resellerRoutes";
import { gray, spacing } from "@/theme";

/** Carte d'une commande du revendeur (ResellerOrderCard du Web) ; l'appui ouvre le détail et le suivi. */
export function OrderCard({ order }: { order: OrderSummary }) {
  const router = useRouter();
  const place = [order.destinationCity, order.depotName].filter(Boolean).join(" — ");

  return (
    <Card
      onPress={() => router.push(resellerRoutes.order(order.id))}
      accessibilityLabel={`Commande ${order.orderNumber}, ${statusLabel("order", order.status)}, ${order.productName}, ${order.companyName}`}
      accessibilityHint="Ouvre le détail et le suivi de la commande"
    >
      <View style={styles.body}>
        <View style={styles.head}>
          <AppText variant="label" style={styles.number} numberOfLines={1}>
            {order.orderNumber}
          </AppText>
          <StatusBadge entity="order" status={order.status} compact />
        </View>
        <View>
          <AppText variant="body" weight="semibold" numberOfLines={1}>
            {order.productName}
          </AppText>
          <AppText variant="caption" tone="muted" numberOfLines={1}>
            {order.companyName} • {order.campaignTitle}
          </AppText>
        </View>
        <View style={styles.figures}>
          <AppText variant="small" tone="secondary">
            {formatQuantityWithUnit(order.quantity, order.unit)}
          </AppText>
          <AppText variant="label">{formatMoney(order.totalAmount, order.currency)}</AppText>
        </View>
        <View style={styles.foot}>
          <AppText variant="caption" tone="muted">
            Passée le {formatDate(order.createdAt)}
          </AppText>
          {place ? (
            <View style={styles.place}>
              <MapPin size={12} color={gray[500]} />
              <AppText variant="caption" tone="muted" numberOfLines={1} style={styles.placeText}>
                {place}
              </AppText>
            </View>
          ) : null}
        </View>
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  body: { gap: spacing.sm },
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
  foot: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: spacing.md },
  place: { flexDirection: "row", alignItems: "center", gap: 3, flexShrink: 1 },
  placeText: { flexShrink: 1 },
});
