import { forwardRef, useState, type ReactNode } from "react";
import { Animated, StyleSheet, TextInput, View, type TextInputInstance, type TextInputProps } from "react-native";
import { Eye, EyeOff } from "lucide-react-native";

import { useAnimatedToggle } from "@/hooks/useAnimatedToggle";
import { colors, fontSize, gray, radius, spacing, touchTarget } from "@/theme";
import { AppText } from "./AppText";
import { FieldFrame } from "./FieldFrame";
import { PressableScale } from "./PressableScale";

export interface TextFieldProps extends TextInputProps {
  label: string;
  required?: boolean;
  /** Affiche « (optionnel) » après le libellé, comme FormField du Web. */
  optional?: boolean;
  error?: string | null;
  helper?: string;
  /** Lecture de la valeur saisie, sous le champ (voir NumberField). */
  preview?: string | null;
  /** Unité ou devise rappelée à droite du champ (« kg », « CDF »). */
  suffix?: string;
  /** Icône placée à gauche du champ (18 dp). */
  leftIcon?: ReactNode;
  /** Affiche un bouton pour montrer ou masquer le mot de passe (AUT-01 du Web). */
  revealable?: boolean;
}

/**
 * Champ de saisie : libellé visible, erreur sous le champ et annoncée, saisie conservée.
 * Focus : bordure forest-600 et anneau de 2 dp qui apparaît en fondu (150 ms), dessiné autour du
 * champ sans changer sa taille : le texte ne bouge pas quand le champ prend le focus.
 */
export const TextField = forwardRef<TextInputInstance, TextFieldProps>(function TextField(
  {
    label,
    required,
    optional,
    error,
    helper,
    preview,
    suffix,
    leftIcon,
    revealable,
    secureTextEntry,
    multiline,
    editable = true,
    style,
    onFocus,
    onBlur,
    ...rest
  },
  ref
) {
  const [focused, setFocused] = useState(false);
  const [revealed, setRevealed] = useState(false);
  const hidden = revealable ? !revealed : secureTextEntry;
  const borderColor = error ? colors.danger : focused ? colors.focus : colors.borderStrong;
  const ring = useAnimatedToggle(focused);

  return (
    <FieldFrame label={label} required={required} optional={optional} error={error} helper={helper} preview={preview}>
      <View style={[styles.inputRow, { borderColor }, editable ? null : styles.readOnly]}>
        <Animated.View
          pointerEvents="none"
          style={[styles.ring, { borderColor: error ? colors.dangerRing : colors.focusRing, opacity: ring }]}
        />
        {leftIcon ? (
          <View importantForAccessibility="no-hide-descendants" style={styles.leftIcon}>
            {leftIcon}
          </View>
        ) : null}
        <TextInput
          ref={ref}
          accessibilityLabel={suffix ? `${label}, en ${suffix}` : label}
          accessibilityHint={error ?? helper}
          placeholderTextColor={colors.placeholder}
          secureTextEntry={hidden}
          multiline={multiline}
          editable={editable}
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
        {suffix ? (
          <AppText variant="small" weight="semibold" tone="muted" numberOfLines={1} style={styles.suffix}>
            {suffix}
          </AppText>
        ) : null}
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
    </FieldFrame>
  );
});

const styles = StyleSheet.create({
  inputRow: {
    flexDirection: "row",
    alignItems: "center",
    minHeight: touchTarget,
    borderWidth: 1,
    borderRadius: radius.md,
    backgroundColor: colors.surface,
  },
  /** Champ verrouillé ou envoi en cours : fond gris, comme `disabled:bg-gray-50` du Web. */
  readOnly: { backgroundColor: gray[50] },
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
  leftIcon: { paddingLeft: spacing.md },
  input: {
    flex: 1,
    minWidth: 0,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    fontSize: fontSize.body,
    color: colors.text,
  },
  multiline: { minHeight: 96, paddingTop: spacing.md },
  suffix: { maxWidth: "40%", paddingRight: spacing.md },
  reveal: {
    width: touchTarget,
    height: touchTarget,
    alignItems: "center",
    justifyContent: "center",
  },
});
