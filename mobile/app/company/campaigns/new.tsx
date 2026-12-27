import { useLocalSearchParams } from "expo-router";

import { CampaignWizard } from "@/components/company/CampaignWizard";
import { DetailState } from "@/components/reseller";
import { Screen } from "@/components/ui";
import { useCampaignFormContext } from "@/hooks/company";
import { PreviewBanner } from "@/preview/PreviewBanner";

/**
 * Création d'une campagne (page /dashboard/company/campaigns/new du Web) : productions récoltées
 * de la société, provinces et demande observée. `production` : production choisie d'avance depuis
 * sa fiche (« Créer une campagne commerciale »).
 */
export default function NewCampaignScreen() {
  const { production } = useLocalSearchParams<{ production?: string }>();
  const { state, reload } = useCampaignFormContext();

  if (state.status === "success") {
    return <CampaignWizard context={state.data} defaultProductionId={typeof production === "string" ? production : null} />;
  }
  return (
    <Screen edges={["bottom"]} scroll>
      <PreviewBanner />
      <DetailState
        state={state}
        onRetry={reload}
        unavailableTitle="Formulaire de campagne indisponible"
        notFoundTitle="Formulaire de campagne indisponible"
      >
        {() => null}
      </DetailState>
    </Screen>
  );
}
