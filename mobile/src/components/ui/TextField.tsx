import { forwardRef, useState } from "react";
import { Animated, StyleSheet, TextInput, View, type TextInputInstance, type TextInputProps } from "react-native";
import { Eye, EyeOff } from "lucide-react-native";

import { useAnimatedToggle } from "@/hooks/useAnimatedToggle";
import { colors, fontSize, radius, spacing, touchTarget } from "@/theme";
import { AppText } from "./AppText";
import { PressableScale } from "./PressableScale";

export interface TextFieldProps extends TextInputProps {
  label: string;
  required?: boolean;
  /** Affiche « (optionnel) » après le libellé, comme FormField du Web. */
  optional?: boolean;
  error?: string | null;
  helper?: string;
  /** Affiche un bouton pour montrer ou masquer le mot de passe (AUT-01 du Web). */
  revealable?: boolean;
}

/**
 * Champ de saisie : libellé visible, erreur sous le champ et annoncée, saisie conservée.
 * Focus : bordure forest-600 et anneau de 2 dp qui apparaît en fondu (150 ms), dessiné autour du
 * champ sans changer sa taille : le texte ne bouge pas quand le champ prend le focus.
 */
export const TextField = forwardRef<TextInputInstance, TextFieldProps>(function TextField(
  { label, required, optional, error, helper, revealable, secureTextEntry, multiline, style, onFocus, onBlur, ...rest },
  ref
) {
  const [focused, setFocused] = useState(false);
  const [revealed, setRevealed] = useState(false);
  const hidden = revealable ? !revealed : secureTextEntry;
  const borderColor = error ? colors.danger : focused ? colors.focus : colors.borderStrong;
  const ring = useAnimatedToggle(focused);

  return (
    <View style={styles.wrapper}>
      <AppText variant="label" tone="secondary">
        {label}
        {required ? <AppText variant="label" tone="danger"> *</AppText> : null}
        {optional ? (
          <AppText variant="caption" tone="muted" weight="regular">
            {"  "}(optionnel)
          </AppText>
        ) : null}
      </AppText>
      <View style={[styles.inputRow, { borderColor }]}>
        <Animated.View
          pointerEvents="none"
          style={[styles.ring, { borderColor: error ? colors.dangerRing : colors.focusRing, opacity: ring }]}
        />
        <TextInput
          ref={ref}
          accessibilityLabel={label}
          accessibilityHint={helper}
          placeholderTextColor={colors.placeholder}
          secureTextEntry={hidden}
          multiline={multiline}
          textAlignVertical={multiline ? "top" : undefined}
          style={[styles.input, multiline ? styles.multiline : null, style]}
          onFocus={(e) => {
            setFocused(true);
            onFocus?.(e);
          }}
          onBlur={(e) => {
            setFocused(false);
            onBlur?.(e);
          }}
          {...rest}
        />
        {revealable ? (
          <PressableScale
            feedback="opacity"
            accessibilityRole="button"
            accessibilityLabel={revealed ? "Masquer le mot de passe" : "Afficher le mot de passe"}
            onPress={() => setRevealed((v) => !v)}
            style={styles.reveal}
            hitSlop={4}
          >
            {revealed ? <EyeOff size={20} color={colors.textMuted} /> : <Eye size={20} color={colors.textMuted} />}
          </PressableScale>
        ) : null}
      </View>
      {error ? (
        <AppText variant="small" tone="danger" accessibilityLiveRegion="polite">
          {error}
        </AppText>
      ) : helper ? (
        <AppText variant="small" tone="muted">
          {helper}
        </AppText>
      ) : null}
    </View>
  );
});

const styles = StyleSheet.create({
  wrapper: { gap: spacing.xs + 2 },
  inputRow: {
    flexDirection: "row",
    alignItems: "center",
    minHeight: touchTarget,
    borderWidth: 1,
    borderRadius: radius.md,
    backgroundColor: colors.surface,
  },
  /** Placé depuis le bord intérieur de la bordure (1 dp) : -3 dessine 2 dp juste à l'extérieur. */
  ring: {
    position: "absolute",
    top: -3,
    right: -3,
    bottom: -3,
    left: -3,
    borderWidth: 2,
    borderRadius: radius.md + 2,
  },
  input: {
    flex: 1,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    fontSize: fontSize.body,
    color: colors.text,
  },
  multiline: { minHeight: 96, paddingTop: spacing.md },
  reveal: {
    width: touchTarget,
    height: touchTarget,
    alignItems: "center",
    justifyContent: "center",
  },
});
