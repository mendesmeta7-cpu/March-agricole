import { StyleSheet, View } from "react-native";

import { haptics } from "@/haptics";
import { colors, gray, radius, spacing, touchTarget } from "@/theme";
import { AppText } from "./AppText";
import { PressableScale } from "./PressableScale";

export interface ChoiceOption<V extends string> {
  value: V;
  label: string;
  description?: string;
}

export interface ChoiceListProps<V extends string> {
  label: string;
  required?: boolean;
  helper?: string;
  options: readonly ChoiceOption<V>[];
  value: V;
  onChange: (value: V) => void;
  disabled?: boolean;
  /** Couleur de l'option choisie (forest pour la Société, earth pour le Revendeur). */
  accentColor?: string;
}

/** Choix unique parmi quelques options visibles d'un coup (boutons radio), annoncé comme tel. */
export function ChoiceList<V extends string>({
  label,
  required,
  helper,
  options,
  value,
  onChange,
  disabled,
  accentColor = colors.primary,
}: ChoiceListProps<V>) {
  return (
    <View style={styles.wrapper}>
      <AppText variant="label" tone="secondary">
        {label}
        {required ? <AppText variant="label" tone="danger"> *</AppText> : null}
      </AppText>
      {helper ? (
        <AppText variant="small" tone="muted">
          {helper}
        </AppText>
      ) : null}
      <View accessibilityRole="radiogroup" accessibilityLabel={label} style={styles.group}>
        {options.map((option) => {
          const selected = option.value === value;
          return (
            <PressableScale
              key={option.value}
              scaleTo={0.99}
              dimWhenDisabled
              accessibilityRole="radio"
              accessibilityState={{ checked: selected, disabled: !!disabled }}
              accessibilityLabel={option.description ? `${option.label}, ${option.description}` : option.label}
              disabled={disabled}
              onPress={() => {
                if (!selected) haptics.light();
                onChange(option.value);
              }}
              style={({ pressed }) => [
                styles.option,
                selected ? { borderColor: accentColor, backgroundColor: colors.surface } : null,
                pressed ? styles.pressed : null,
              ]}
            >
              <View style={[styles.radio, selected ? { borderColor: accentColor } : null]}>
                {selected ? <View style={[styles.dot, { backgroundColor: accentColor }]} /> : null}
              </View>
              <View style={styles.texts}>
                <AppText variant="body" weight={selected ? "semibold" : "medium"}>
                  {option.label}
                </AppText>
                {option.description ? (
                  <AppText variant="small" tone="muted">
                    {option.description}
                  </AppText>
                ) : null}
              </View>
            </PressableScale>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: { gap: spacing.xs + 2 },
  group: { gap: spacing.sm },
  option: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    minHeight: touchTarget + 8,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderWidth: 1.5,
    borderColor: gray[200],
    borderRadius: radius.md,
    backgroundColor: colors.surface,
  },
  pressed: { backgroundColor: colors.surfaceMuted },
  radio: {
    width: 22,
    height: 22,
    borderRadius: radius.full,
    borderWidth: 2,
    borderColor: gray[400],
    alignItems: "center",
    justifyContent: "center",
  },
  dot: { width: 10, height: 10, borderRadius: radius.full },
  texts: { flex: 1, gap: 2 },
});
