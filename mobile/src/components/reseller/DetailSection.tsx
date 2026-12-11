import type { ReactNode } from "react";
import { StyleSheet, View } from "react-native";

import { AppText, Card } from "@/components/ui";
import { spacing } from "@/theme";

export interface DetailSectionProps {
  title: string;
  /** Icône décorative de 18 dp. */
  icon?: ReactNode;
  children: ReactNode;
  /** Élément aligné à droite du titre (compteur, badge). */
  aside?: ReactNode;
}

/** Bloc titré d'une fiche (Card du Web avec titre et icône). */
export function DetailSection({ title, icon, children, aside }: DetailSectionProps) {
  return (
    <Card>
      <View style={styles.body}>
        <View style={styles.header}>
          {icon ? <View importantForAccessibility="no-hide-descendants">{icon}</View> : null}
          <AppText variant="label" accessibilityRole="header" style={styles.title}>
            {title}
          </AppText>
          {aside}
        </View>
        {children}
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  body: { gap: spacing.md },
  header: { flexDirection: "row", alignItems: "center", gap: spacing.sm },
  title: { flex: 1 },
});
