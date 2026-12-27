import type { ReactNode } from "react";
import { StyleSheet, View } from "react-native";

import { spacing } from "@/theme";
import { AppText } from "./AppText";
import { Card } from "./Card";

export interface FormSectionProps {
  title: string;
  /** Icône de 18 dp, à gauche du titre. */
  icon?: ReactNode;
  /** Aide commune aux champs de la partie. */
  description?: string;
  children: ReactNode;
}

/**
 * Partie d'un formulaire (ADR-110) : un titre et ses champs dans une carte. Un long formulaire se lit
 * ainsi par blocs courts, sans changer d'écran.
 */
export function FormSection({ title, icon, description, children }: FormSectionProps) {
  return (
    <Card>
      <View style={styles.body}>
        <View style={styles.texts}>
          <View style={styles.head}>
            {icon}
            <AppText variant="label" accessibilityRole="header" style={styles.flex}>
              {title}
            </AppText>
          </View>
          {description ? (
            <AppText variant="caption" tone="muted">
              {description}
            </AppText>
          ) : null}
        </View>
        {children}
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  body: { gap: spacing.lg },
  texts: { gap: spacing.xs },
  head: { flexDirection: "row", alignItems: "center", gap: spacing.sm },
});
