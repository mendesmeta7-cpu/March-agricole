import type { ReactNode } from "react";
import { RefreshControl, ScrollView, StyleSheet, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import type { ServiceError } from "@/services/contracts/result";
import { colors, spacing } from "@/theme";
import { FadeIn } from "./FadeIn";
import { RefreshNotice } from "./RefreshNotice";

/** Actualisation d'une fiche déjà lue : la fiche reste affichée pendant la nouvelle lecture. */
export interface DetailRefresh {
  /** Relit la fiche (tirer pour actualiser, ou après une action). */
  reload: () => void;
  refreshing: boolean;
  /** Dernière actualisation en échec : signalée au-dessus de la fiche, qui reste affichée. */
  error: ServiceError | null;
}

export interface DetailScreenProps {
  children: ReactNode;
  /** Action principale permise par le rôle et le statut réels ; absente s'il n'y en a pas. */
  primary?: ReactNode;
  /** Action voisine, moins marquée (à gauche de la principale). */
  secondary?: ReactNode;
  /** Une ligne au-dessus des actions : pourquoi elles sont possibles, ou pas (éligibilité, blocage). */
  note?: ReactNode;
  refresh?: DetailRefresh;
}

/**
 * Fiche (production, campagne, commande, demande) : contenu défilant, puis l'action principale fixée
 * en bas, à portée du pouce, quelle que soit la longueur de la fiche (ADR-110). Les actions
 * secondaires restent dans la fiche ; celles qui retirent ou ferment, à part, à la fin (DangerZone).
 */
export function DetailScreen({ children, primary, secondary, note, refresh }: DetailScreenProps) {
  return (
    <SafeAreaView edges={["bottom"]} style={styles.fill}>
      <ScrollView
        style={styles.fill}
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        refreshControl={
          refresh ? (
            <RefreshControl
              refreshing={refresh.refreshing}
              onRefresh={refresh.reload}
              colors={[colors.primary]}
              tintColor={colors.primary}
              progressBackgroundColor={colors.surface}
            />
          ) : undefined
        }
      >
        <FadeIn offset={0} style={styles.body}>
          {refresh ? (
            <RefreshNotice
              error={refresh.error}
              description="La fiche affichée est celle du dernier chargement réussi."
              onRetry={refresh.reload}
            />
          ) : null}
          {children}
        </FadeIn>
      </ScrollView>
      {primary || secondary ? (
        <View style={styles.footer}>
          {note}
          <View style={styles.actions}>
            {secondary ? <View style={styles.action}>{secondary}</View> : null}
            {primary ? <View style={secondary ? styles.primary : styles.action}>{primary}</View> : null}
          </View>
        </View>
      ) : null}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1, backgroundColor: colors.background },
  content: { padding: spacing.lg },
  body: { gap: spacing.lg },
  footer: {
    gap: spacing.sm,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
    paddingBottom: spacing.sm,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    backgroundColor: colors.surface,
  },
  actions: { flexDirection: "row", gap: spacing.sm },
  action: { flex: 1 },
  primary: { flex: 1.6 },
});
