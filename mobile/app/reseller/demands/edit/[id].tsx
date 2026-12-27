import { useLocalSearchParams } from "expo-router";

import { DemandForm, DetailState } from "@/components/reseller";
import { Screen, StatusNotice } from "@/components/ui";
import { canEditDemand } from "@/domain/demands";
import { useDemandFormOptions, useMyDemand } from "@/hooks/demands";
import { PreviewBanner } from "@/preview/PreviewBanner";

/**
 * Modifier une demande (DemandFormModal du Web en modification) : seulement une demande générale
 * active, comme le bouton « Modifier » du Web ; le serveur refuse les autres.
 */
export default function EditDemandScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const demand = useMyDemand(String(id ?? ""));
  const options = useDemandFormOptions();

  if (demand.state.status === "success" && options.state.status === "success") {
    const current = demand.state.data;
    if (canEditDemand(current)) {
      return <DemandForm mode="edit" demand={current} options={options.state.data} onRetryOptions={options.reload} />;
    }
  }

  return (
    <Screen edges={["bottom"]} scroll>
      <PreviewBanner />
      <DetailState
        state={demand.state}
        onRetry={demand.reload}
        unavailableTitle="Demande indisponible"
        notFoundTitle="Demande introuvable"
        notFoundDescription="Cette demande n'existe pas ou n'appartient pas à votre compte."
      >
        {(current) =>
          canEditDemand(current) ? (
            <DetailState
              state={options.state}
              onRetry={options.reload}
              unavailableTitle="Formulaire de demande indisponible"
              notFoundTitle="Formulaire de demande indisponible"
            >
              {() => null}
            </DetailState>
          ) : (
            <StatusNotice
              appear={false}
              variant="info"
              title="Modification impossible"
              description={
                current.type === "production"
                  ? "Une demande sur production ne se modifie pas."
                  : "Seules les demandes actives peuvent être modifiées."
              }
            />
          )
        }
      </DetailState>
    </Screen>
  );
}
