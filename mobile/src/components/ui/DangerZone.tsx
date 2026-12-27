import type { ReactNode } from "react";
import { StyleSheet, View } from "react-native";

import { colors, spacing } from "@/theme";
import { AppText } from "./AppText";

export interface DangerZoneProps {
  /** Ce que l'action retire ou ferme, en une phrase courte. */
  description?: string;
  children: ReactNode;
}

/**
 * Actions qui retirent ou ferment définitivement quelque chose (annuler, archiver, supprimer) : à la
 * fin de la fiche, séparées des autres par un filet et un espace, pour ne pas être touchées par
 * mégarde (ADR-110). Chacune demande ensuite une confirmation.
 */
export function DangerZone({ description, children }: DangerZoneProps) {
  return (
    <View style={styles.zone}>
      <View style={styles.texts}>
        <AppText variant="label" tone="danger" accessibilityRole="header">
          Actions sensibles
        </AppText>
        {description ? (
          <AppText variant="caption" tone="muted">
            {description}
          </AppText>
        ) : null}
      </View>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  zone: {
    gap: spacing.md,
    marginTop: spacing.sm,
    paddingTop: spacing.xl,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  texts: { gap: 2 },
});
