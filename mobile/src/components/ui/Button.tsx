import type { ReactNode } from "react";
import { ActivityIndicator, StyleSheet, View } from "react-native";

import { colors, forest, gray, radius, spaceColors, spacing, touchTarget } from "@/theme";
import { AppText } from "./AppText";
import { PressableScale, type PressableScaleProps } from "./PressableScale";

/**
 * `accent` : bouton plein du Revendeur (earth-700 sur le Web), `primary` celui de la Société (forest-700).
 * `brandOutline` : bouton blanc bordé de forest-600 (« Créer un compte » de la page d'accueil du Web).
 * `dangerOutline` : action sensible proposée dans une fiche (DangerZone) ; `danger`, plein, est réservé à
 * la confirmation.
 */
type Variant = "primary" | "accent" | "secondary" | "outline" | "brandOutline" | "ghost" | "danger" | "dangerOutline";

export interface ButtonProps extends Omit<PressableScaleProps, "children" | "style" | "feedback" | "dimWhenDisabled"> {
  label: string;
  variant?: Variant;
  size?: "md" | "lg";
  loading?: boolean;
  /** Texte annoncé et affiché pendant le chargement (ex. « Connexion en cours... »). */
  loadingLabel?: string;
  leftIcon?: ReactNode;
  fullWidth?: boolean;
}

const palette: Record<
  Variant,
  { bg: string; pressed: string; text: "onPrimary" | "default" | "secondary" | "danger"; border?: string; borderWidth?: number }
> = {
  primary: { bg: colors.primary, pressed: colors.primaryPressed, text: "onPrimary" },
  accent: { bg: spaceColors.reseller.solid, pressed: spaceColors.reseller.solidPressed, text: "onPrimary" },
  secondary: { bg: gray[100], pressed: gray[200], text: "default", border: gray[200] },
  outline: { bg: colors.surface, pressed: gray[50], text: "secondary", border: gray[300] },
  brandOutline: { bg: colors.surface, pressed: forest[50], text: "default", border: forest[600], borderWidth: 2 },
  ghost: { bg: "transparent", pressed: gray[100], text: "secondary" },
  danger: { bg: colors.danger, pressed: colors.dangerPressed, text: "onPrimary" },
  dangerOutline: { bg: colors.surface, pressed: colors.dangerSoft, text: "danger", border: colors.dangerBorder },
};

/**
 * Bouton : variantes du Web (Button.tsx), cible tactile de 48 dp, état occupé annoncé.
 * Retour d'appui : couleur « appuyée » et léger enfoncement (PressableScale) ; désactivé ou occupé,
 * il s'atténue à 50 % en fondu, comme `disabled:opacity-50` du Web.
 */
export function Button({
  label,
  variant = "primary",
  size = "md",
  loading = false,
  loadingLabel,
  leftIcon,
  fullWidth = false,
  disabled,
  ...rest
}: ButtonProps) {
  const p = palette[variant];
  const isDisabled = disabled || loading;
  const shownLabel = loading && loadingLabel ? loadingLabel : label;

  return (
    <PressableScale
      accessibilityRole="button"
      accessibilityLabel={shownLabel}
      accessibilityState={{ disabled: !!isDisabled, busy: loading }}
      disabled={isDisabled}
      dimWhenDisabled
      android_ripple={variant === "ghost" ? { color: gray[200] } : undefined}
      style={({ pressed }) => [
        styles.base,
        size === "lg" ? styles.lg : styles.md,
        { backgroundColor: pressed ? p.pressed : p.bg },
        p.border ? { borderWidth: p.borderWidth ?? 1, borderColor: p.border } : null,
        fullWidth ? styles.fullWidth : null,
      ]}
      {...rest}
    >
      <View style={styles.content}>
        {loading ? (
          <ActivityIndicator size="small" color={p.text === "onPrimary" ? colors.onPrimary : p.text === "danger" ? colors.danger : colors.primary} />
        ) : (
          leftIcon
        )}
        <AppText variant={size === "lg" ? "lead" : "label"} tone={p.text} numberOfLines={2} align="center">
          {shownLabel}
        </AppText>
      </View>
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  base: {
    minHeight: touchTarget,
    borderRadius: radius.md,
    justifyContent: "center",
    alignItems: "center",
  },
  md: { paddingHorizontal: spacing.lg, paddingVertical: spacing.sm + 2 },
  lg: { paddingHorizontal: spacing.lg, paddingVertical: spacing.md, borderRadius: radius.lg },
  fullWidth: { alignSelf: "stretch" },
  content: { flexDirection: "row", alignItems: "center", gap: spacing.sm },
});
