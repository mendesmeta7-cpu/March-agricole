import type { ReactNode } from "react";
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, View } from "react-native";
import { SafeAreaView, type Edge } from "react-native-safe-area-context";

import { colors, spacing } from "@/theme";

export interface ScreenProps {
  children: ReactNode;
  /** Contenu défilant (formulaires, pages longues). */
  scroll?: boolean;
  /** Bords protégés : les écrans à onglets laissent le bas à la barre d'onglets. */
  edges?: Edge[];
  centered?: boolean;
  /** Fond teinté d'un écran (ex. forest-50 ou earth-50 des pages d'inscription du Web). */
  backgroundColor?: string;
}

/** Conteneur d'écran : zones sûres, fond de l'application, clavier qui ne masque pas les champs. */
export function Screen({
  children,
  scroll = false,
  edges = ["top", "bottom"],
  centered = false,
  backgroundColor,
}: ScreenProps) {
  const background = backgroundColor ? { backgroundColor } : null;
  const content = scroll ? (
    <ScrollView
      style={background}
      contentContainerStyle={[styles.content, centered ? styles.centered : null]}
      keyboardShouldPersistTaps="handled"
    >
      {children}
    </ScrollView>
  ) : (
    <View style={[styles.content, styles.fill, background, centered ? styles.centered : null]}>{children}</View>
  );

  return (
    <SafeAreaView edges={edges} style={[styles.fill, background]}>
      <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : undefined} style={[styles.fill, background]}>
        {content}
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1, backgroundColor: colors.background },
  content: { flexGrow: 1, padding: spacing.lg, gap: spacing.lg },
  centered: { justifyContent: "center" },
});
