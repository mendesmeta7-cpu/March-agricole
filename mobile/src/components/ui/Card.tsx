import type { ReactNode } from "react";
import { StyleSheet, View, type StyleProp, type ViewStyle } from "react-native";

import { colors, forest, gray, radius, spacing } from "@/theme";
import { PressableScale } from "./PressableScale";

export interface CardProps {
  children: ReactNode;
  /** Marges intérieures : celles du Web sur téléphone (p-3, p-4, p-6). */
  padding?: "none" | "sm" | "md" | "lg";
  /** Carte entière appuyable (ouvre la fiche) : léger enfoncement et bordure forest-300 à l'appui. */
  onPress?: () => void;
  /** `link` si l'appui ouvre un autre écran (par défaut), `button` s'il agit sur place. */
  accessibilityRole?: "link" | "button";
  accessibilityLabel?: string;
  accessibilityHint?: string;
  style?: StyleProp<ViewStyle>;
}

const paddings = { none: 0, sm: spacing.md, md: spacing.lg, lg: spacing.xl } as const;

/**
 * Carte : fond blanc, coins arrondis (rounded-2xl), bordure gray-200 et ombre légère, comme Card
 * du Web. Appuyable, elle remplace le survol du Web (`hover:border-forest-300`) par un retour d'appui.
 */
export function Card({
  children,
  padding = "md",
  onPress,
  accessibilityRole = "link",
  accessibilityLabel,
  accessibilityHint,
  style,
}: CardProps) {
  const base = [styles.card, { padding: paddings[padding] }, style];

  if (!onPress) return <View style={base}>{children}</View>;

  return (
    <PressableScale
      scaleTo={0.99}
      onPress={onPress}
      accessibilityRole={accessibilityRole}
      accessibilityLabel={accessibilityLabel}
      accessibilityHint={accessibilityHint}
      style={({ pressed }) => [base, pressed ? styles.pressed : null]}
    >
      {children}
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: gray[200],
    shadowColor: gray[900],
    shadowOpacity: 0.05,
    shadowRadius: 3,
    shadowOffset: { width: 0, height: 1 },
    elevation: 1,
  },
  pressed: { borderColor: forest[300] },
});
