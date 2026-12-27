import { StyleSheet, View } from "react-native";
import Constants from "expo-constants";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { AppText } from "@/components/ui/AppText";
import { readAppIdentity } from "@/config/appIdentity";
import { amber, colors, fontSize, radius } from "@/theme";

const app = readAppIdentity(Constants.expoConfig, __DEV__);
/** Rien dans l'application de production ; en cas d'identité refusée, la mention reste visible. */
const isProduction = app.status === "ready" && app.identity.variant === "production";

/**
 * Mention permanente de Radiza Essai (P6.2), au-dessus de tous les écrans : filet et pastille « ESSAI »
 * dans la marge haute des écrans. Ne reçoit aucun appui et ne déplace aucun contenu.
 */
export function EnvironmentMark() {
  const insets = useSafeAreaInsets();
  if (isProduction) return null;

  return (
    <View pointerEvents="none" style={[styles.mark, { top: insets.top }]} accessible accessibilityLabel="Application d'essai">
      <View style={styles.line} />
      <View style={styles.pill}>
        <AppText variant="caption" weight="bold" style={styles.label} maxFontSizeMultiplier={1}>
          ESSAI
        </AppText>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  mark: { position: "absolute", left: 0, right: 0, alignItems: "center" },
  line: { alignSelf: "stretch", height: 2, backgroundColor: amber[700] },
  pill: {
    height: 14,
    paddingHorizontal: 8,
    justifyContent: "center",
    borderBottomLeftRadius: radius.xs,
    borderBottomRightRadius: radius.xs,
    backgroundColor: amber[700],
  },
  label: { color: colors.onDark, fontSize: fontSize.mark, lineHeight: 12, letterSpacing: 1 },
});
