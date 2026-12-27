import { useLocalSearchParams } from "expo-router";

import { ProductionFormView } from "@/components/company/ProductionFormView";
import { DetailState } from "@/components/reseller";
import { Screen } from "@/components/ui";
import { useCompanyProduction, useProductionProductOptions } from "@/hooks/company";
import { PreviewBanner } from "@/preview/PreviewBanner";

/**
 * Modification d'une production (ProductionForm du Web, mode édition), en plein écran. Le produit
 * cultivé reste figé ; statut, unité et visibilité sont grisés quand une campagne ou un engagement
 * les verrouille (le serveur reste l'autorité).
 */
export default function EditProductionScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { state, reload } = useCompanyProduction(String(id ?? ""));
  const products = useProductionProductOptions();

  if (state.status === "success") {
    return (
      <ProductionFormView
        production={state.data.production}
        products={products.state.status === "success" ? products.state.data : []}
      />
    );
  }
  return (
    <Screen edges={["bottom"]} scroll>
      <PreviewBanner />
      <DetailState
        state={state}
        onRetry={reload}
        unavailableTitle="Production indisponible"
        notFoundTitle="Production introuvable"
        notFoundDescription="Cette production n'existe pas ou n'appartient pas à votre société."
      >
        {() => null}
      </DetailState>
    </Screen>
  );
}
