import type { ReactNode } from "react";
import { StyleSheet, View } from "react-native";
import type { Href } from "expo-router";
import { useRouter } from "expo-router";
import { ArrowRight, ChevronRight, Package, ShoppingBag, TrendingUp, type LucideIcon } from "lucide-react-native";

import { StatusBadge } from "@/components/business";
import { AppText, EmptyState, PressableScale, StatusNotice } from "@/components/ui";
import type { DashboardBlock, OrderToProcessAction, PendingDemandAction } from "@/domain/companyDashboard";
import { RECENT_TEXTS as T } from "@/domain/companyInsights";
import { formatDate, formatMoney, formatQuantityWithUnit } from "@/lib/format";
import { companyRoutes } from "@/navigation/companyRoutes";
import { blue, forest, gray, iconSize, radius, spacing, touchTarget } from "@/theme";
import { DashboardCard } from "./DashboardCard";

/** « Dernières demandes du marché » (CompanyRecentActivity du Web). */
export function RecentDemands({
  demands,
  activeCount,
}: {
  demands: DashboardBlock<PendingDemandAction[]>;
  /** Demandes actives au total ; `null` si illisible. */
  activeCount: number | null;
}) {
  return (
    <DashboardCard title={T.demands.title} subtitle={T.demands.subtitle} Icon={TrendingUp} tint={{ icon: blue[800], background: blue[50] }}>
      {!demands.ok ? (
        <StatusNotice variant="unavailable" title={T.demands.unavailable} description={T.unavailable} />
      ) : demands.data.length === 0 ? (
        <EmptyState icon={<TrendingUp size={iconSize.hero} color={gray[400]} />} title={T.demands.emptyTitle} description={T.demands.empty} />
      ) : (
        demands.data.map((demand) => (
          <Row
            key={demand.id}
            Icon={Package}
            href={companyRoutes.demand(demand.id)}
            title={demand.productName || "Produit agricole"}
            subtitle={[demand.provinceName, formatDate(demand.createdAt, "dayMonth")].filter(Boolean).join(" · ")}
            value={formatQuantityWithUnit(demand.quantity, demand.unit)}
          />
        ))
      )}
      <Footer
        text={demands.ok && activeCount !== null ? `${activeCount} demande(s) active(s)` : "Indisponible pour le moment"}
        link={T.demands.more}
        href={companyRoutes.demands}
      />
    </DashboardCard>
  );
}

/** « Dernières commandes reçues » (CompanyRecentActivity du Web), avec leur statut réel. */
export function RecentOrders({
  orders,
  totalCount,
}: {
  orders: DashboardBlock<OrderToProcessAction[]>;
  /** Commandes reçues au total ; `null` si illisible. */
  totalCount: number | null;
}) {
  return (
    <DashboardCard title={T.orders.title} subtitle={T.orders.subtitle} Icon={ShoppingBag}>
      {!orders.ok ? (
        <StatusNotice variant="unavailable" title={T.orders.unavailable} description={T.unavailable} />
      ) : orders.data.length === 0 ? (
        <EmptyState icon={<ShoppingBag size={iconSize.hero} color={gray[400]} />} title={T.orders.emptyTitle} description={T.orders.empty} />
      ) : (
        orders.data.map((order) => (
          <Row
            key={order.id}
            Icon={ShoppingBag}
            href={companyRoutes.order(order.id)}
            title={order.resellerName || "Revendeur"}
            subtitle={`${order.orderNumber} · ${formatDate(order.createdAt, "dayMonth")}`}
            value={formatMoney(order.totalAmount, order.currency || "USD")}
            badge={<StatusBadge entity="order" status={order.status} compact />}
          />
        ))
      )}
      <Footer
        text={orders.ok && totalCount !== null ? `${totalCount} commande(s) répertoriée(s)` : "Indisponible pour le moment"}
        link={T.orders.more}
        href={companyRoutes.orders}
      />
    </DashboardCard>
  );
}

function Row({
  Icon,
  href,
  title,
  subtitle,
  value,
  badge,
}: {
  Icon: LucideIcon;
  href: Href;
  title: string;
  subtitle: string;
  value: string;
  badge?: ReactNode;
}) {
  const router = useRouter();
  return (
    <PressableScale
      onPress={() => router.push(href)}
      scaleTo={0.99}
      accessibilityRole="link"
      accessibilityLabel={`${title}, ${value}, ${subtitle}`}
      style={({ pressed }) => [styles.row, pressed ? styles.rowPressed : null]}
    >
      <View style={styles.icon}>
        <Icon size={iconSize.sm} color={forest[800]} />
      </View>
      <View style={styles.flex}>
        <AppText variant="small" weight="bold" numberOfLines={2}>
          {title}
        </AppText>
        <View style={styles.valueLine}>
          <AppText variant="small" weight="semibold" style={styles.value}>
            {value}
          </AppText>
          {badge}
        </View>
        <AppText variant="caption" tone="muted" numberOfLines={2}>
          {subtitle}
        </AppText>
      </View>
      <ChevronRight size={iconSize.sm} color={gray[400]} />
    </PressableScale>
  );
}

function Footer({ text, link, href }: { text: string; link: string; href: Href }) {
  const router = useRouter();
  return (
    <View style={styles.footer}>
      <AppText variant="caption" tone="muted" style={styles.flex}>
        {text}
      </AppText>
      <PressableScale
        feedback="opacity"
        accessibilityRole="link"
        accessibilityLabel={link}
        onPress={() => router.navigate(href)}
        style={styles.link}
      >
        <AppText variant="small" weight="bold" style={styles.linkText}>
          {link}
        </AppText>
        <ArrowRight size={iconSize.xs} color={forest[700]} />
      </PressableScale>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    minHeight: touchTarget,
    padding: spacing.md,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: gray[200],
    backgroundColor: gray[50],
  },
  rowPressed: { backgroundColor: gray[100] },
  valueLine: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", columnGap: spacing.sm, rowGap: 2 },
  icon: { width: 32, height: 32, borderRadius: radius.sm, alignItems: "center", justifyContent: "center", backgroundColor: forest[100] },
  value: { color: forest[900], fontVariant: ["tabular-nums"] },
  footer: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    borderTopWidth: 1,
    borderTopColor: gray[100],
  },
  link: { flexDirection: "row", alignItems: "center", gap: 4, minHeight: touchTarget },
  linkText: { color: forest[700] },
});
