import { StyleSheet, View } from "react-native";

import { colors, radius, spacing } from "@/theme";
import { AppText } from "./AppText";

export interface Stat {
  label: string;
  /** Valeur lue, déjà mise en forme si besoin. Jamais 0 à la place d'une donnée non lue. */
  value: string | number;
  color?: string;
}

/** Compteurs d'une liste, deux par ligne (cartouches du Web). À n'afficher qu'après une lecture réussie. */
export function StatGrid({ stats }: { stats: readonly Stat[] }) {
  return (
    <View style={styles.grid}>
      {stats.map((stat) => (
        <View key={stat.label} accessible accessibilityLabel={`${stat.label} : ${stat.value}`} style={styles.stat}>
          <AppText variant="caption" tone="muted" numberOfLines={2}>
            {stat.label}
          </AppText>
          <AppText variant="lead" weight="bold" style={[styles.value, { color: stat.color ?? colors.text }]}>
            {stat.value}
          </AppText>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  grid: { flexDirection: "row", flexWrap: "wrap", gap: spacing.sm },
  stat: {
    flexGrow: 1,
    flexBasis: "45%",
    gap: 2,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  value: { fontVariant: ["tabular-nums"] },
});
