import type { ReactNode, RefObject } from "react";
import { StyleSheet, View, type ScrollViewInstance } from "react-native";
import { SafeAreaView, type Edge } from "react-native-safe-area-context";

import { colors, spacing } from "@/theme";
import { KeyboardAwareScroll } from "./KeyboardAwareScroll";

export interface FormScreenProps {
  children: ReactNode;
  /** Action principale, toujours visible en bas, y compris clavier ouvert. */
  primary?: ReactNode;
  /** Action secondaire (« Annuler ») : masquée clavier ouvert, pour laisser la place au champ. */
  secondary?: ReactNode;
  /**
   * Refus ou échec de l'envoi : au-dessus des boutons, donc toujours à l'écran. Masqué clavier ouvert, pour
   * laisser la place au champ que l'on corrige.
   */
  notice?: ReactNode;
  /** `row` : secondaire à gauche, principale à droite (assistant à étapes) ; `column` : l'une sous l'autre. */
  actionsLayout?: "column" | "row";
  /** Augmenté à chaque envoi refusé : le premier champ en erreur est amené à l'écran. */
  errorKey?: number;
  scrollRef?: RefObject<ScrollViewInstance | null>;
  edges?: Edge[];
}

/**
 * Écran de formulaire (ADR-110) : contenu défilant, champ actif toujours visible, actions fixées en
 * bas à portée du pouce. Les formulaires de l'application passent tous par lui.
 */
export function FormScreen({
  children,
  primary,
  secondary,
  notice,
  actionsLayout = "column",
  errorKey,
  scrollRef,
  edges = ["bottom"],
}: FormScreenProps) {
  return (
    <SafeAreaView edges={edges} style={styles.fill}>
      <KeyboardAwareScroll
        scrollRef={scrollRef}
        errorKey={errorKey}
        contentContainerStyle={styles.content}
        footer={(keyboardOpen) =>
          primary || (secondary && !keyboardOpen) ? (
            <View style={styles.footer}>
              {keyboardOpen || !notice ? null : <View style={styles.notice}>{notice}</View>}
              {actionsLayout === "row" ? (
                <View style={styles.row}>
                  {secondary ? <View style={styles.secondary}>{secondary}</View> : null}
                  {primary ? <View style={styles.primary}>{primary}</View> : null}
                </View>
              ) : (
                <>
                  {primary}
                  {keyboardOpen ? null : secondary}
                </>
              )}
            </View>
          ) : null
        }
      >
        {children}
      </KeyboardAwareScroll>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1, backgroundColor: colors.background },
  content: { padding: spacing.lg, gap: spacing.lg },
  footer: {
    gap: spacing.xs,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
    paddingBottom: spacing.sm,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    backgroundColor: colors.surface,
  },
  notice: { paddingBottom: spacing.sm },
  row: { flexDirection: "row", gap: spacing.sm },
  secondary: { flex: 1 },
  primary: { flex: 2 },
});
