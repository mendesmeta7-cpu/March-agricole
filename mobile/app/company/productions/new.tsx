import { ProductionFormView } from "@/components/company/ProductionFormView";
import { DetailState } from "@/components/reseller";
import { Screen } from "@/components/ui";
import { useProductionProductOptions } from "@/hooks/company";
import { PreviewBanner } from "@/preview/PreviewBanner";

/**
 * Déclaration d'une production (ProductionForm du Web, mode création), en plein écran. Les produits
 * proposés sont les produits actifs du catalogue de la société (règle d'or 1 : jamais à l'inscription).
 */
export default function NewProductionScreen() {
  const { state, reload } = useProductionProductOptions();

  if (state.status === "success") {
    return <ProductionFormView products={state.data} />;
  }
  return (
    <Screen edges={["bottom"]} scroll>
      <PreviewBanner />
      <DetailState
        state={state}
        onRetry={reload}
        unavailableTitle="Catalogue de la société indisponible"
        notFoundTitle="Catalogue de la société introuvable"
      >
        {() => null}
      </DetailState>
    </Screen>
  );
}
