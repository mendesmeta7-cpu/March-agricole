import { useMemo } from "react";
import { RefreshControl, ScrollView, StyleSheet, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { Building2, Package, ScanLine, TrendingUp } from "lucide-react-native";

import { PushCard } from "@/components/account/PushCard";
import { AdvantagesCard } from "@/components/app/AdvantagesCard";
import { Shortcuts, type Shortcut } from "@/components/app/Shortcuts";
import {
  DashboardHeader,
  DemandRegionsCard,
  DemandTrendCard,
  FinancialMetrics,
  FirstSteps,
  OverviewMetrics,
  PendingActions,
  RecentDemands,
  RecentOrders,
} from "@/components/company";
import { Card, FadeIn, Skeleton, SkeletonLines, StatusNotice } from "@/components/ui";
import { buildDashboardAlerts, buildFirstSteps, type CompanyDashboard, type CompanyInsights } from "@/domain/companyDashboard";
import { useCompanyDashboard, useCompanyInsights } from "@/hooks/company";
import { useUnreadNotifications } from "@/hooks/notifications";
import { useReloadOnFocus } from "@/hooks/useReloadOnFocus";
import type { ResourceState } from "@/lib/resource";
import { companyRoutes } from "@/navigation/companyRoutes";
import { PreviewBanner } from "@/preview/PreviewBanner";
import { colors, forest, radius, spacing } from "@/theme";

/** Bloc secondaire illisible en entier : chaque carte dit « indisponible », jamais « aucune ». */
const NO_INSIGHTS: CompanyInsights = { trend: { ok: false }, regions: { ok: false }, recentOrders: { ok: false } };

/**
 * Tableau de bord Société (page /dashboard/company du Web), dans l'ordre de l'ADR-063 (D2) : bandeau et
 * alertes, premiers pas, actions à traiter, vue d'ensemble, statistiques financières, tendance et
 * régions, activité récente ; avantages du compte à la fin (ADR-110).
 *
 * Chaque bloc gère sa propre panne : jamais de zéro ni de « tout est à jour » à la place d'une donnée
 * non lue. Les graphiques et dernières commandes sont lus à part : l'essentiel n'attend pas.
 */
export default function CompanyDashboardScreen() {
  const { state, reload } = useCompanyDashboard();
  const insights = useCompanyInsights();
  const unread = useUnreadNotifications();

  // Retour d'une fiche (commande confirmée, proposition envoyée…) : chiffres relus, position gardée.
  useReloadOnFocus(reload);

  const reloadAll = () => {
    reload();
    insights.reload();
    unread.reload();
  };

  return (
    <SafeAreaView edges={["top"]} style={styles.fill}>
      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={
          <RefreshControl
            refreshing={state.status === "success" && state.refreshing}
            onRefresh={reloadAll}
            colors={[colors.primary]}
            tintColor={colors.primary}
            progressBackgroundColor={colors.surface}
          />
        }
      >
        <PreviewBanner />
        {state.status === "loading" ? (
          <DashboardSkeleton />
        ) : state.status === "error" ? (
          <StatusNotice
            variant={state.error.code === "NOT_CONNECTED" ? "notConnected" : state.error.code === "NETWORK" ? "offline" : "unavailable"}
            title="Tableau de bord indisponible"
            description={
              state.error.code === "NOT_CONNECTED"
                ? state.error.message
                : "Le chargement a échoué. Vérifiez votre connexion puis réessayez."
            }
            onRetry={state.error.code === "NOT_CONNECTED" ? undefined : reloadAll}
          />
        ) : (
          <DashboardContent dashboard={state.data} insights={insights.state} unreadCount={unread.count} />
        )}
        {state.status === "success" && state.refreshError ? (
          <StatusNotice
            variant={state.refreshError.code === "NETWORK" ? "offline" : "unavailable"}
            title="Actualisation impossible"
            description="Les données affichées sont celles de la dernière lecture réussie."
            onRetry={reloadAll}
          />
        ) : null}
      </ScrollView>
    </SafeAreaView>
  );
}

function DashboardContent({
  dashboard,
  insights,
  unreadCount,
}: {
  dashboard: CompanyDashboard;
  insights: ResourceState<CompanyInsights>;
  unreadCount: number | null | undefined;
}) {
  const router = useRouter();
  const alerts = useMemo(() => buildDashboardAlerts(dashboard), [dashboard]);
  const steps = useMemo(() => buildFirstSteps(dashboard), [dashboard]);
  const details = insights.status === "success" ? insights.data : insights.status === "error" ? NO_INSIGHTS : null;
  const waiting = dashboard.demands.ok ? dashboard.demands.data.needingResponse : null;

  const shortcuts: Shortcut[] = [
    {
      key: "demands",
      label: "Demandes",
      Icon: TrendingUp,
      onPress: () => router.navigate(companyRoutes.demands),
      badge: waiting,
      badgeLabel: `Demandes, ${waiting ?? 0} sans proposition de votre part`,
    },
    { key: "products", label: "Catalogue", Icon: Package, onPress: () => router.navigate(companyRoutes.products) },
    { key: "delivery", label: "Livraison", Icon: ScanLine, onPress: () => router.push(companyRoutes.delivery()) },
    { key: "profile", label: "Profil", Icon: Building2, onPress: () => router.push(companyRoutes.profile) },
  ];

  return (
    <>
      <DashboardHeader company={dashboard.company} alerts={alerts} unreadCount={unreadCount} />
      <Shortcuts items={shortcuts} color={forest[700]} background={forest[100]} />
      <FirstSteps steps={steps} />
      <PendingActions demands={dashboard.pendingDemands} orders={dashboard.ordersToProcess} />
      <PushCard place="dashboard" />
      <OverviewMetrics
        productions={dashboard.productions}
        demands={dashboard.demands}
        campaigns={dashboard.campaigns}
        orders={dashboard.orders}
      />
      <FinancialMetrics orders={dashboard.financialOrders} />
      {details ? (
        <FadeIn offset={0} style={styles.details}>
          <DemandTrendCard trend={details.trend} />
          <DemandRegionsCard regions={details.regions} />
        </FadeIn>
      ) : (
        <Card>
          <View style={styles.chartLoading} accessible accessibilityLabel="Chargement des graphiques" accessibilityState={{ busy: true }}>
            <Skeleton width="60%" height={18} />
            <Skeleton height={180} rounded={radius.md} />
          </View>
        </Card>
      )}
      <RecentDemands
        demands={dashboard.recentDemands}
        activeCount={dashboard.demands.ok ? dashboard.demands.data.totalActive : null}
      />
      {details ? (
        <RecentOrders orders={details.recentOrders} totalCount={dashboard.orders.ok ? dashboard.orders.data.total : null} />
      ) : null}
      <AdvantagesCard accountType="company" />
    </>
  );
}

/** Même forme que le tableau de bord : bandeau, raccourcis, cartes. Aucun saut à l'arrivée des données. */
function DashboardSkeleton() {
  return (
    <View accessible accessibilityLabel="Chargement du tableau de bord" accessibilityState={{ busy: true }} style={styles.details}>
      <Skeleton height={270} rounded={radius.xl} />
      <View style={styles.shortcutsLoading}>
        {[0, 1, 2, 3].map((i) => (
          <Skeleton key={i} width={48} height={48} rounded={radius.lg} />
        ))}
      </View>
      <Card>
        <SkeletonLines lines={4} />
      </Card>
      <Card>
        <SkeletonLines lines={5} />
      </Card>
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1, backgroundColor: colors.background },
  content: { gap: spacing.lg, padding: spacing.lg, paddingBottom: spacing.xxl },
  details: { gap: spacing.lg },
  chartLoading: { gap: spacing.md },
  shortcutsLoading: { flexDirection: "row", justifyContent: "space-around" },
});
