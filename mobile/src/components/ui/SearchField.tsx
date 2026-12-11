import { useState } from "react";
import { Animated, StyleSheet, TextInput, View, type TextInputProps } from "react-native";
import { Search, X } from "lucide-react-native";

import { useAnimatedToggle } from "@/hooks/useAnimatedToggle";
import { colors, fontSize, radius, spacing, touchTarget } from "@/theme";
import { PressableScale } from "./PressableScale";

export interface SearchFieldProps
  extends Omit<TextInputProps, "value" | "onChangeText" | "style" | "accessibilityLabel"> {
  value: string;
  onChangeText: (value: string) => void;
  /** Nom annoncé du champ (ex. « Rechercher une commande »). */
  accessibilityLabel: string;
}

/**
 * Champ de recherche des listes : loupe, effacement d'un geste (« Effacer la recherche » du Web),
 * même anneau de focus que les champs de formulaire. Le filtrage est fait par l'écran.
 */
export function SearchField({ value, onChangeText, accessibilityLabel, onFocus, onBlur, ...rest }: SearchFieldProps) {
  const [focused, setFocused] = useState(false);
  const ring = useAnimatedToggle(focused);
  const hasValue = value.length > 0;
  const clear = useAnimatedToggle(hasValue);

  return (
    <View style={[styles.row, { borderColor: focused ? colors.focus : colors.borderStrong }]}>
      <Animated.View pointerEvents="none" style={[styles.ring, { opacity: ring }]} />
      <View style={styles.icon} importantForAccessibility="no-hide-descendants">
        <Search size={18} color={colors.placeholder} />
      </View>
      <TextInput
        value={value}
        onChangeText={onChangeText}
        accessibilityLabel={accessibilityLabel}
        placeholderTextColor={colors.placeholder}
        returnKeyType="search"
        autoCorrect={false}
        style={styles.input}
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
      {hasValue ? (
        <Animated.View style={{ opacity: clear }}>
          <PressableScale
            feedback="opacity"
            accessibilityRole="button"
            accessibilityLabel="Effacer la recherche"
            onPress={() => onChangeText("")}
            style={styles.clear}
          >
            <X size={18} color={colors.textMuted} />
          </PressableScale>
        </Animated.View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "center",
    minHeight: touchTarget,
    borderWidth: 1,
    borderRadius: radius.md,
    backgroundColor: colors.surface,
  },
  /** Même anneau que TextField : 2 dp juste à l'extérieur de la bordure. */
  ring: {
    position: "absolute",
    top: -3,
    right: -3,
    bottom: -3,
    left: -3,
    borderWidth: 2,
    borderRadius: radius.md + 2,
    borderColor: colors.focusRing,
  },
  icon: { paddingLeft: spacing.md },
  input: {
    flex: 1,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.sm,
    fontSize: fontSize.body,
    color: colors.text,
  },
  clear: { width: touchTarget, height: touchTarget, alignItems: "center", justifyContent: "center" },
});
