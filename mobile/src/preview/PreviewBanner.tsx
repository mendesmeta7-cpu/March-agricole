import { StyleSheet, View } from "react-native";
import { useRouter } from "expo-router";
import { FlaskConical } from "lucide-react-native";

import { AppText } from "@/components/ui/AppText";
import { PressableScale } from "@/components/ui/PressableScale";
import { amber, radius, spacing, touchTarget } from "@/theme";
import { exitPreview, usePreviewActive } from "./store";

/**
 * Bandeau permanent de l'aperçu de démonstration (ADR-077) : rappelle que rien n'est réel et
 * permet d'en sortir. Rien n'est affiché hors aperçu.
 */
export function PreviewBanner() {
  const active = usePreviewActive();
  const router = useRouter();
  if (!active) return null;

  return (
    <View accessibilityRole="summary" style={styles.banner}>
      <FlaskConical size={18} color={amber[800]} />
      <View style={styles.texts}>
        <AppText variant="label" style={styles.title}>
          Aperçu de démonstration
        </AppText>
        <AppText variant="caption" style={styles.text}>
          Données fictives de développement : aucune donnée réelle, aucune connexion, aucun envoi.
        </AppText>
      </View>
      <PressableScale
        feedback="opacity"
        accessibilityRole="button"
        accessibilityLabel="Quitter l'aperçu de démonstration"
        onPress={() => {
          exitPreview();
          router.replace("/");
        }}
        style={styles.exit}
      >
        <AppText variant="label" style={styles.title}>
          Quitter
        </AppText>
      </PressableScale>
    </View>
  );
}

const styles = StyleSheet.create({
  banner: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    paddingLeft: spacing.md,
    borderWidth: 1,
    borderStyle: "dashed",
    borderColor: amber[700],
    borderRadius: radius.md,
    backgroundColor: amber[50],
  },
  texts: { flex: 1, paddingVertical: spacing.sm, gap: 2 },
  title: { color: amber[900] },
  text: { color: amber[800] },
  exit: { minHeight: touchTarget, paddingHorizontal: spacing.md, justifyContent: "center" },
});
