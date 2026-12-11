import { ScrollView, StyleSheet } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useLocalSearchParams } from "expo-router";

import { CampaignWizard } from "@/components/company/CampaignWizard";
import { DetailState } from "@/components/reseller";
import { useCampaignFormContext } from "@/hooks/company";
import { PreviewBanner } from "@/preview/PreviewBanner";
import { colors, spacing } from "@/theme";

/**
 * Création d'une campagne (page /dashboard/company/campaigns/new du Web) : productions récoltées
 * de la société, provinces et demande observée. `production` : production choisie d'avance depuis
 * sa fiche (« Créer une campagne commerciale »).
 */
export default function NewCampaignScreen() {
  const { production } = useLocalSearchParams<{ production?: string }>();
  const { state, reload } = useCampaignFormContext();

  if (state.status === "success") {
    return (
      <SafeAreaView edges={["bottom"]} style={styles.fill}>
        <CampaignWizard context={state.data} defaultProductionId={typeof production === "string" ? production : null} />
      </SafeAreaView>
    );
  }
  return (
    <SafeAreaView edges={["bottom"]} style={styles.fill}>
      <ScrollView contentContainerStyle={styles.content}>
        <PreviewBanner />
        <DetailState
          state={state}
          onRetry={reload}
          unavailableTitle="Formulaire de campagne indisponible"
          notFoundTitle="Formulaire de campagne indisponible"
        >
          {() => null}
        </DetailState>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1, backgroundColor: colors.background },
  content: { padding: spacing.lg, gap: spacing.lg },
});
