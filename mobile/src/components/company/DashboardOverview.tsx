import { useState, type ReactNode } from "react";
import { StyleSheet, View } from "react-native";
import type { Href } from "expo-router";
import { useRouter } from "expo-router";
import {
  AlertCircle,
  Bell,
  CheckCircle2,
  ChevronRight,
  Circle,
  Clock,
  Megaphone,
  MapPin,
  Plus,
  ShoppingBag,
  Sprout,
  TrendingUp,
} from "lucide-react-native";

import { AppText, Button, Card, PressableScale } from "@/components/ui";
import {
  VISIBLE_ALERTS,
  demandActionSubtitle,
  demandActionTitle,
  firstStepsComplete,
  firstStepsProgress,
  greeting,
  moreAlertsLabel,
  orderActionBadge,
  requiredActionsLabel,
  verificationLabel,
  type DashboardAlert,
  type DashboardBlock,
  type DashboardCompany,
  type FirstStep,
  type FirstStepKey,
  type OrderToProcessAction,
  type PendingDemandAction,
} from "@/domain/companyDashboard";
import { formatDate, formatMoney } from "@/lib/format";
import { companyRoutes } from "@/navigation/companyRoutes";
import { amber, blue, colors, emerald, forest, gray, radius, spacing } from "@/theme";

// ─── En-tête et alertes ──────────────────────────────────────────────────────

/**
 * Bandeau d'accueil compact (CompanyDashboardHeader du Web, moins de 640 px) : salutation, nom,
 * état de vérification, localisation, alertes (3 visibles), accès Productions et Campagnes.
 */
export function DashboardHeader({ company, alerts }: { company: DashboardCompany; alerts: DashboardAlert[] }) {
  const router = useRouter();
  const verified = company.verificationStatus === "verified";
  return (
    <View style={styles.header}>
      <AppText variant="caption" weight="bold" style={styles.space}>
        Espace Société
      </AppText>
      <AppText variant="small" style={styles.onDarkMuted}>
        {greeting(new Date().getHours())}
      </AppText>
      <AppText variant="title" accessibilityRole="header" style={styles.onDark} numberOfLines={2}>
        {company.name || "Ma société"}
      </AppText>
      <View style={styles.badges}>
        <View style={[styles.pill, verified ? styles.pillVerified : null]}>
          {verified ? <CheckCircle2 size={12} color={emerald[200]} /> : <Clock size={12} color={forest[100]} />}
          <AppText variant="caption" weight="semibold" style={styles.onDark}>
            {verificationLabel(company.verificationStatus)}
          </AppText>
        </View>
        {company.location ? (
          <View style={styles.pill}>
            <MapPin size={12} color={forest[100]} />
            <AppText variant="caption" weight="semibold" style={styles.onDark} numberOfLines={1}>
              {company.location}
            </AppText>
          </View>
        ) : null}
      </View>

      <AlertList alerts={alerts} />

      <View style={styles.headerActions}>
        <View style={styles.flex}>
          <Button
            label="Productions"
            variant="outline"
            fullWidth
            leftIcon={<Plus size={16} color={colors.textSecondary} />}
            onPress={() => router.navigate(companyRoutes.productions)}
          />
        </View>
        <View style={styles.flex}>
          <Button
            label="Campagnes"
            variant="secondary"
            fullWidth
            leftIcon={<Megaphone size={16} color={colors.text} />}
            onPress={() => router.navigate(companyRoutes.campaigns)}
          />
        </View>
      </View>
    </View>
  );
}

const ALERT_HREF: Record<"orders" | "campaigns", Href> = {
  orders: companyRoutes.orders,
  campaigns: companyRoutes.campaigns,
};

function AlertList({ alerts }: { alerts: DashboardAlert[] }) {
  const router = useRouter();
  const [showAll, setShowAll] = useState(false);
  const hidden = Math.max(0, alerts.length - VISIBLE_ALERTS);
  const shown = showAll ? alerts : alerts.slice(0, VISIBLE_ALERTS);
  return (
    <View style={styles.alerts} accessibilityLabel="Alertes">
      {shown.map((alert) => {
        const content = (
          <View style={styles.alert}>
            <Bell size={14} color={amber[200]} />
            <AppText variant="small" weight="medium" style={[styles.onDark, styles.flex]}>
              {alert.message}
            </AppText>
            {alert.target ? <ChevronRight size={16} color={forest[100]} /> : null}
          </View>
        );
        const target = alert.target;
        return target ? (
          <PressableScale
            key={alert.id}
            feedback="opacity"
            onPress={() => router.navigate(ALERT_HREF[target])}
            accessibilityRole="link"
            accessibilityLabel={alert.message}
          >
            {content}
          </PressableScale>
        ) : (
          <View key={alert.id}>{content}</View>
        );
      })}
      {hidden > 0 ? (
        <PressableScale
          feedback="opacity"
          onPress={() => setShowAll((v) => !v)}
          accessibilityRole="button"
          accessibilityState={{ expanded: showAll }}
          hitSlop={8}
        >
          <AppText variant="caption" weight="bold" style={styles.onDarkMuted}>
            {showAll ? "Afficher moins d'alertes" : moreAlertsLabel(hidden)}
          </AppText>
        </PressableScale>
      ) : null}
    </View>
  );
}

// ─── Premiers pas ────────────────────────────────────────────────────────────

const STEP_HREF: Record<FirstStepKey, Href> = {
  product: companyRoutes.products,
  production: companyRoutes.productions,
  campaign: companyRoutes.campaigns,
};

/** « Premiers pas sur Radiza » (CompanyFirstSteps du Web) ; masqué quand les trois étapes sont faites. */
export function FirstSteps({ steps }: { steps: FirstStep[] }) {
  const router = useRouter();
  if (firstStepsComplete(steps)) return null;
  const next = steps.find((step) => step.done === false);
  return (
    <Card>
      <View style={styles.section}>
        <View>
          <AppText variant="label" accessibilityRole="header">
            Premiers pas sur Radiza
          </AppText>
          <AppText variant="caption" tone="muted">
            {firstStepsProgress(steps)}
          </AppText>
        </View>
        {steps.map((step) => (
          <View
            key={step.key}
            style={styles.step}
            accessible
            accessibilityLabel={`${step.label} : ${step.done === true ? "fait" : step.done === null ? "état indisponible" : "à faire"}`}
          >
            {step.done === true ? (
              <CheckCircle2 size={18} color={emerald[600]} />
            ) : step.done === null ? (
              <AlertCircle size={18} color={amber[700]} />
            ) : (
              <Circle size={18} color={gray[400]} />
            )}
            <AppText variant="small" style={styles.flex}>
              {step.label}
            </AppText>
            <AppText
              variant="caption"
              weight="semibold"
              style={{ color: step.done === true ? emerald[700] : step.done === null ? amber[800] : gray[600] }}
            >
              {step.done === true ? "Fait" : step.done === null ? "État indisponible" : "À faire"}
            </AppText>
          </View>
        ))}
        {next ? (
          <Button
            label={next.actionLabel}
            fullWidth
            leftIcon={<Sprout size={16} color={colors.onPrimary} />}
            onPress={() => router.navigate(STEP_HREF[next.key])}
          />
        ) : null}
      </View>
    </Card>
  );
}

// ─── Actions à traiter ───────────────────────────────────────────────────────

/** Bloc indisponible : jamais de chiffre approximatif ni de liste vide à la place. */
export function BlockUnavailable({ title }: { title: string }) {
  return (
    <View style={styles.unavailable} accessibilityRole="summary">
      <AlertCircle size={16} color={amber[700]} />
      <View style={styles.flex}>
        <AppText variant="small" weight="semibold" style={{ color: amber[900] }}>
          {title}
        </AppText>
        <AppText variant="caption" style={{ color: amber[800] }}>
          Données temporairement indisponibles. Aucun chiffre approximatif n'est affiché.
        </AppText>
      </View>
    </View>
  );
}

/**
 * « Actions Requérant une Attention » (CompanyPendingActions du Web) : jusqu'à trois demandes sans
 * réponse et trois commandes à traiter. « Toutes opérations à jour » seulement si les deux lectures
 * ont réussi.
 */
export function PendingActions({
  demands,
  orders,
}: {
  demands: DashboardBlock<PendingDemandAction[]>;
  orders: DashboardBlock<OrderToProcessAction[]>;
}) {
  const router = useRouter();
  const readable = demands.ok && orders.ok;
  const count = (demands.ok ? demands.data.length : 0) + (orders.ok ? orders.data.length : 0);
  const hasActions = count > 0;

  return (
    <Card>
      <View style={styles.section}>
        <View style={styles.sectionHead}>
          <View style={[styles.sectionIcon, { backgroundColor: hasActions || !readable ? amber[50] : emerald[50] }]}>
            {hasActions || !readable ? (
              <AlertCircle size={18} color={amber[800]} />
            ) : (
              <CheckCircle2 size={18} color={emerald[700]} />
            )}
          </View>
          <View style={styles.flex}>
            <AppText variant="label" accessibilityRole="header">
              Actions Requérant une Attention
            </AppText>
            <AppText variant="caption" tone="muted">
              {hasActions
                ? "Demandes de revendeurs en attente de réponse et commandes à traiter."
                : "Suivi opérationnel en direct de votre société."}
            </AppText>
          </View>
        </View>
        {hasActions ? (
          <AppText variant="caption" weight="bold" style={{ color: amber[800] }}>
            {requiredActionsLabel(count)}
          </AppText>
        ) : null}

        {demands.ok
          ? demands.data.map((demand) => (
              <ActionRow
                key={`demand-${demand.id}`}
                icon={<TrendingUp size={16} color={amber[900]} />}
                iconBg={amber[50]}
                title={demandActionTitle(demand)}
                subtitle={demandActionSubtitle(demand)}
                badge="À traiter"
                badgeColor={amber[800]}
                date={formatDate(demand.createdAt, "dayMonth")}
                onPress={() => router.navigate(companyRoutes.demands)}
              />
            ))
          : <BlockUnavailable title="Demandes en attente indisponibles" />}
        {orders.ok
          ? orders.data.map((order) => (
              <ActionRow
                key={`order-${order.id}`}
                icon={<ShoppingBag size={16} color={blue[800]} />}
                iconBg={blue[50]}
                title={`Commande ${order.orderNumber}`}
                subtitle={`${order.resellerName || "Revendeur"} — ${formatMoney(order.totalAmount, order.currency || "USD")}`}
                badge={orderActionBadge(order.status)}
                badgeColor={order.status === "pending" ? amber[800] : forest[800]}
                date={formatDate(order.createdAt, "dayMonth")}
                onPress={() => router.push(companyRoutes.order(order.id))}
              />
            ))
          : <BlockUnavailable title="Commandes à traiter indisponibles" />}

        {readable && !hasActions ? (
          <View style={styles.allClear}>
            <AppText variant="small" weight="semibold" style={{ color: emerald[800] }}>
              Aucune action urgente en attente
            </AppText>
            <AppText variant="caption" tone="muted">
              Toutes les demandes ont reçu une réponse, aucune commande n'est en attente de confirmation et vos campagnes
              sont à jour.
            </AppText>
            <Button
              label="Explorer le marché"
              variant="ghost"
              onPress={() => router.navigate(companyRoutes.demands)}
            />
          </View>
        ) : null}
      </View>
    </Card>
  );
}

function ActionRow({
  icon,
  iconBg,
  title,
  subtitle,
  badge,
  badgeColor,
  date,
  onPress,
}: {
  icon: ReactNode;
  iconBg: string;
  title: string;
  subtitle: string;
  badge: string;
  badgeColor: string;
  date: string;
  onPress: () => void;
}) {
  return (
    <PressableScale
      onPress={onPress}
      scaleTo={0.99}
      accessibilityRole="link"
      accessibilityLabel={`${title}, ${subtitle}, ${badge}, ${date}`}
      style={({ pressed }) => [styles.actionRow, pressed ? styles.actionRowPressed : null]}
    >
      <View style={[styles.actionIcon, { backgroundColor: iconBg }]}>{icon}</View>
      <View style={styles.flex}>
        <AppText variant="small" weight="semibold" numberOfLines={1}>
          {title}
        </AppText>
        <AppText variant="caption" tone="muted" numberOfLines={1}>
          {subtitle}
        </AppText>
        <View style={styles.actionMeta}>
          <AppText variant="caption" weight="bold" style={{ color: badgeColor }}>
            {badge}
          </AppText>
          <AppText variant="caption" tone="muted">
            {date}
          </AppText>
        </View>
      </View>
      <ChevronRight size={16} color={gray[400]} />
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  header: {
    gap: spacing.sm,
    padding: spacing.lg,
    borderRadius: radius.lg,
    backgroundColor: forest[900],
  },
  space: { color: forest[100], textTransform: "uppercase", letterSpacing: 0.8 },
  onDark: { color: "#ffffff" },
  onDarkMuted: { color: forest[100] },
  badges: { flexDirection: "row", flexWrap: "wrap", gap: spacing.sm },
  pill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    maxWidth: "100%",
    paddingHorizontal: spacing.sm,
    paddingVertical: 4,
    borderRadius: radius.full,
    backgroundColor: forest[800],
  },
  pillVerified: { backgroundColor: emerald[800] },
  alerts: {
    gap: spacing.sm,
    marginTop: spacing.xs,
    padding: spacing.md,
    borderRadius: radius.md,
    backgroundColor: forest[800],
  },
  alert: { flexDirection: "row", alignItems: "center", gap: spacing.sm, minHeight: 32 },
  headerActions: { flexDirection: "row", gap: spacing.sm, marginTop: spacing.xs },
  section: { gap: spacing.md },
  sectionHead: { flexDirection: "row", alignItems: "center", gap: spacing.md },
  sectionIcon: { width: 36, height: 36, borderRadius: radius.md, alignItems: "center", justifyContent: "center" },
  step: { flexDirection: "row", alignItems: "center", gap: spacing.sm, minHeight: 32 },
  unavailable: {
    flexDirection: "row",
    gap: spacing.sm,
    padding: spacing.md,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: amber[200],
    backgroundColor: amber[50],
  },
  actionRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    padding: spacing.md,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: gray[200],
    backgroundColor: colors.surface,
  },
  actionRowPressed: { backgroundColor: gray[50] },
  actionIcon: { width: 32, height: 32, borderRadius: radius.sm, alignItems: "center", justifyContent: "center" },
  actionMeta: { flexDirection: "row", gap: spacing.sm, marginTop: 2 },
  allClear: { gap: spacing.xs, alignItems: "flex-start" },
});
