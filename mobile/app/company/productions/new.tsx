import { ScrollView, StyleSheet } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { ProductionFormView } from "@/components/company/ProductionFormView";
import { DetailState } from "@/components/reseller";
import { useProductionProductOptions } from "@/hooks/company";
import { PreviewBanner } from "@/preview/PreviewBanner";
import { colors, spacing } from "@/theme";

/**
 * Déclaration d'une production (ProductionForm du Web, mode création), en plein écran. Les produits
 * proposés sont les produits actifs du catalogue de la société (règle d'or 1 : jamais à l'inscription).
 */
export default function NewProductionScreen() {
  const { state, reload } = useProductionProductOptions();

  if (state.status === "success") {
    return (
      <SafeAreaView edges={["bottom"]} style={styles.fill}>
        <ProductionFormView products={state.data} />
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
          unavailableTitle="Catalogue de la société indisponible"
          notFoundTitle="Catalogue de la société introuvable"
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
