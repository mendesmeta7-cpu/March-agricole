import { ScrollView, StyleSheet } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useLocalSearchParams, useRouter } from "expo-router";

import { CampaignWizard } from "@/components/company/CampaignWizard";
import { DetailState } from "@/components/reseller";
import { Button, StatusNotice } from "@/components/ui";
import { CAMPAIGN_TEXTS, campaignActions } from "@/domain/companyCampaigns";
import { useCampaignEditContext } from "@/hooks/company";
import { companyRoutes } from "@/navigation/companyRoutes";
import { PreviewBanner } from "@/preview/PreviewBanner";
import { colors, spacing } from "@/theme";

/**
 * Modification d'une campagne (page /dashboard/company/campaigns/[id]/edit du Web) : production
 * figée, disponibilité calculée sans la campagne elle-même. Une campagne clôturée, arrivée à
 * échéance ou annulée n'est pas modifiable (bouton « Modifier » désactivé du Web) : l'écran le dit
 * et renvoie à la fiche, où se trouve « Rouvrir la campagne ».
 */
export default function EditCampaignScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const campaignId = String(id ?? "");
  const { state, reload } = useCampaignEditContext(campaignId);

  if (state.status === "success") {
    const { campaign, availability, ...context } = state.data;
    if (!campaignActions(campaign).canEdit) {
      return (
        <SafeAreaView edges={["bottom"]} style={styles.fill}>
          <ScrollView contentContainerStyle={styles.content}>
            <PreviewBanner />
            <StatusNotice
              variant="info"
              title={campaign.title}
              description={campaign.status === "cancelled" ? CAMPAIGN_TEXTS.editCancelled : CAMPAIGN_TEXTS.editClosed}
              appear={false}
            />
            <Button
              label="Retour à la campagne"
              variant="secondary"
              fullWidth
              onPress={() => (router.canGoBack() ? router.back() : router.replace(companyRoutes.campaign(campaign.id)))}
            />
          </ScrollView>
        </SafeAreaView>
      );
    }
    return (
      <SafeAreaView edges={["bottom"]} style={styles.fill}>
        <CampaignWizard context={context} editing={{ campaign, availability }} />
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
          unavailableTitle="Campagne indisponible"
          notFoundTitle="Campagne introuvable"
          notFoundDescription="Cette campagne n'existe pas ou n'appartient pas à votre société."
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
