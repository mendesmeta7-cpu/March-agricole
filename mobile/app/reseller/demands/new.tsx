import { ScrollView, StyleSheet } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { DemandForm, DetailState } from "@/components/reseller";
import { useDemandFormOptions } from "@/hooks/demands";
import { PreviewBanner } from "@/preview/PreviewBanner";
import { colors, spacing } from "@/theme";

/** Exprimer une demande générale (DemandFormModal du Web), en plein écran. */
export default function NewDemandScreen() {
  const { state, reload } = useDemandFormOptions();

  return (
    <SafeAreaView edges={["bottom"]} style={styles.fill}>
      {state.status === "success" ? (
        <DemandForm mode="create" options={state.data} onRetryOptions={reload} />
      ) : (
        <ScrollView contentContainerStyle={styles.content}>
          <PreviewBanner />
          <DetailState
            state={state}
            onRetry={reload}
            unavailableTitle="Formulaire de demande indisponible"
            notFoundTitle="Formulaire de demande indisponible"
          >
            {() => null}
          </DetailState>
        </ScrollView>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1, backgroundColor: colors.background },
  content: { padding: spacing.lg, gap: spacing.lg },
});
