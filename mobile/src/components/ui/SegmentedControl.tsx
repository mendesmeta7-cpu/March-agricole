import { StyleSheet, View } from "react-native";

import { colors, forest, radius, shadow, spacing } from "@/theme";
import { AppText } from "./AppText";
import { PressableScale } from "./PressableScale";

export interface SegmentedControlProps<T extends string> {
  /** Ce que l'on choisit, pour le lecteur d'écran. */
  label: string;
  options: readonly { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
  disabled?: boolean;
}

/** Choix entre deux ou trois vues d'un même bloc (bascules « Volume / Nb demandes » du Web). */
export function SegmentedControl<T extends string>({ label, options, value, onChange, disabled = false }: SegmentedControlProps<T>) {
  return (
    <View accessibilityRole="radiogroup" accessibilityLabel={label} style={styles.track}>
      {options.map((option) => {
        const selected = option.value === value;
        return (
          <PressableScale
            key={option.value}
            feedback="opacity"
            accessibilityRole="radio"
            accessibilityState={{ selected, disabled }}
            disabled={disabled}
            onPress={() => onChange(option.value)}
            hitSlop={4}
            style={[styles.segment, selected ? styles.selected : null]}
          >
            <AppText
              variant="small"
              weight="semibold"
              align="center"
              numberOfLines={1}
              style={{ color: selected ? forest[900] : colors.textMuted }}
            >
              {option.label}
            </AppText>
          </PressableScale>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  track: {
    flexDirection: "row",
    gap: 4,
    padding: 4,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surfaceMuted,
  },
  segment: {
    flex: 1,
    minHeight: 40,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: spacing.sm,
    borderRadius: radius.sm,
  },
  selected: { backgroundColor: colors.surface, ...shadow.card },
});
