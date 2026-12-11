import { ScrollView, StyleSheet } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useLocalSearchParams } from "expo-router";

import { ProductionFormView } from "@/components/company/ProductionFormView";
import { DetailState } from "@/components/reseller";
import { useCompanyProduction, useProductionProductOptions } from "@/hooks/company";
import { PreviewBanner } from "@/preview/PreviewBanner";
import { colors, spacing } from "@/theme";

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
      <SafeAreaView edges={["bottom"]} style={styles.fill}>
        <ProductionFormView
          production={state.data.production}
          products={products.state.status === "success" ? products.state.data : []}
        />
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
          unavailableTitle="Production indisponible"
          notFoundTitle="Production introuvable"
          notFoundDescription="Cette production n'existe pas ou n'appartient pas à votre société."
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
