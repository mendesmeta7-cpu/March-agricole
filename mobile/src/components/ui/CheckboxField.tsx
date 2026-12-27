import type { ReactNode } from "react";
import { StyleSheet, View } from "react-native";
import { Check } from "lucide-react-native";

import { colors, forest, radius, spacing, touchTarget } from "@/theme";
import { AppText } from "./AppText";
import { PressableScale } from "./PressableScale";

export interface CheckboxFieldProps {
  /** Texte affiché à côté de la case (peut contenir un passage en gras). */
  label: ReactNode;
  /** Texte lu par le lecteur d'écran (le libellé sans mise en forme). */
  accessibilityLabel: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
  disabled?: boolean;
  error?: string | null;
}

/** Case à cocher (Checkbox du Web) : ligne entière appuyable, cible de 48 dp, erreur sous la case. */
export function CheckboxField({ label, accessibilityLabel, checked, onChange, disabled = false, error }: CheckboxFieldProps) {
  return (
    <View style={styles.wrap}>
      <PressableScale
        feedback="opacity"
        accessibilityRole="checkbox"
        accessibilityLabel={accessibilityLabel}
        accessibilityState={{ checked, disabled }}
        disabled={disabled}
        onPress={() => onChange(!checked)}
        style={styles.row}
      >
        <View style={[styles.box, checked ? styles.boxChecked : null, error ? styles.boxError : null]}>
          {checked ? <Check size={14} color={colors.onPrimary} strokeWidth={3} /> : null}
        </View>
        <AppText variant="small" style={styles.label}>
          {label}
        </AppText>
      </PressableScale>
      {error ? (
        <AppText variant="caption" tone="danger" accessibilityLiveRegion="polite">
          {error}
        </AppText>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: spacing.xs },
  row: { flexDirection: "row", alignItems: "center", gap: spacing.md, minHeight: touchTarget },
  box: {
    width: 22,
    height: 22,
    borderRadius: radius.xs,
    borderWidth: 2,
    borderColor: colors.borderStrong,
    backgroundColor: colors.surface,
    alignItems: "center",
    justifyContent: "center",
  },
  boxChecked: { backgroundColor: forest[700], borderColor: forest[700] },
  boxError: { borderColor: colors.danger },
  label: { flex: 1 },
});
