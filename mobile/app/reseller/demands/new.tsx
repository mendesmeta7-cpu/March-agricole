import { DemandForm, DetailState } from "@/components/reseller";
import { Screen } from "@/components/ui";
import { useDemandFormOptions } from "@/hooks/demands";
import { PreviewBanner } from "@/preview/PreviewBanner";

/** Exprimer une demande générale (DemandFormModal du Web), en plein écran. */
export default function NewDemandScreen() {
  const { state, reload } = useDemandFormOptions();

  if (state.status === "success") return <DemandForm mode="create" options={state.data} onRetryOptions={reload} />;
  return (
    <Screen edges={["bottom"]} scroll>
      <PreviewBanner />
      <DetailState
        state={state}
        onRetry={reload}
        unavailableTitle="Formulaire de demande indisponible"
        notFoundTitle="Formulaire de demande indisponible"
      >
        {() => null}
      </DetailState>
    </Screen>
  );
}
