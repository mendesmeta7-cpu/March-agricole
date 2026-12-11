import { useMemo } from "react";
import { RefreshControl, ScrollView, StyleSheet, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import {
  DashboardHeader,
  FinancialMetrics,
  FirstSteps,
  OverviewMetrics,
  PendingActions,
} from "@/components/company";
import { Card, Skeleton, SkeletonLines, StatusNotice } from "@/components/ui";
import { buildDashboardAlerts, buildFirstSteps, type CompanyDashboard } from "@/domain/companyDashboard";
import { useCompanyDashboard } from "@/hooks/company";
import { PreviewBanner } from "@/preview/PreviewBanner";
import { colors, spacing } from "@/theme";

/**
 * Tableau de bord Société (page /dashboard/company du Web), dans l'ordre de l'ADR-063 (D2) :
 * bandeau compact et alertes, premiers pas, actions à traiter, vue d'ensemble, statistiques
 * financières. Chaque bloc gère sa propre panne : jamais de zéro ni de « tout est à jour » à la place
 * d'une donnée non lue. Graphiques et activité récente : lot suivant (guide §7.9).
 */
export default function CompanyDashboardScreen() {
  const { state, reload } = useCompanyDashboard();

  return (
    <SafeAreaView edges={["top"]} style={styles.fill}>
      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={
          <RefreshControl
            refreshing={state.status === "success" && state.refreshing}
            onRefresh={reload}
            colors={[colors.primary]}
            tintColor={colors.primary}
            progressBackgroundColor={colors.surface}
          />
        }
      >
        <PreviewBanner />
        {state.status === "loading" ? (
          <View accessible accessibilityLabel="Chargement du tableau de bord" accessibilityState={{ busy: true }} style={styles.loading}>
            <Skeleton height={190} rounded={16} />
            <Card>
              <SkeletonLines lines={4} />
            </Card>
            <Card>
              <SkeletonLines lines={5} />
            </Card>
          </View>
        ) : state.status === "error" ? (
          state.error.code === "NOT_CONNECTED" ? (
            <StatusNotice variant="notConnected" title="Tableau de bord indisponible" description={state.error.message} />
          ) : (
            <StatusNotice
              variant="unavailable"
              title="Tableau de bord indisponible"
              description="Le chargement a échoué. Vérifiez votre connexion puis réessayez."
              onRetry={reload}
            />
          )
        ) : (
          <DashboardContent dashboard={state.data} />
        )}
        {state.status === "success" && state.refreshError ? (
          <StatusNotice
            variant="unavailable"
            title="Actualisation impossible"
            description="Les données affichées sont celles de la dernière lecture réussie."
            onRetry={reload}
          />
        ) : null}
      </ScrollView>
    </SafeAreaView>
  );
}

function DashboardContent({ dashboard }: { dashboard: CompanyDashboard }) {
  const alerts = useMemo(() => buildDashboardAlerts(dashboard), [dashboard]);
  const steps = useMemo(() => buildFirstSteps(dashboard), [dashboard]);
  return (
    <>
      <DashboardHeader company={dashboard.company} alerts={alerts} />
      <FirstSteps steps={steps} />
      <PendingActions demands={dashboard.pendingDemands} orders={dashboard.ordersToProcess} />
      <OverviewMetrics
        productions={dashboard.productions}
        demands={dashboard.demands}
        campaigns={dashboard.campaigns}
        orders={dashboard.orders}
      />
      <FinancialMetrics orders={dashboard.financialOrders} />
    </>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1, backgroundColor: colors.background },
  content: { gap: spacing.lg, padding: spacing.lg, paddingBottom: spacing.xxl },
  loading: { gap: spacing.lg },
});
