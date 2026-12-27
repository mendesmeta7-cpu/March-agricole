import { StyleSheet, Text, type TextProps } from "react-native";

import { colors, fontWeight, typography } from "@/theme";

type Variant = "display" | "title" | "lead" | "body" | "small" | "caption" | "label" | "tab";
type Tone = "default" | "secondary" | "muted" | "primary" | "danger" | "onPrimary";

export interface AppTextProps extends TextProps {
  variant?: Variant;
  tone?: Tone;
  weight?: "regular" | "medium" | "semibold" | "bold";
  align?: "left" | "center" | "right";
}

const toneColor: Record<Tone, string> = {
  default: colors.text,
  secondary: colors.textSecondary,
  muted: colors.textMuted,
  primary: colors.primary,
  danger: colors.dangerText,
  onPrimary: colors.onPrimary,
};

/** Texte de l'application : police système (décision du 2026-11-15), agrandissement par l'utilisateur permis. */
export function AppText({
  variant = "body",
  tone = "default",
  weight,
  align,
  style,
  maxFontSizeMultiplier = 1.6,
  ...rest
}: AppTextProps) {
  return (
    <Text
      maxFontSizeMultiplier={maxFontSizeMultiplier}
      style={[
        styles[variant],
        { color: toneColor[tone] },
        weight ? { fontWeight: fontWeight[weight] } : null,
        align ? { textAlign: align } : null,
        style,
      ]}
      {...rest}
    />
  );
}

const styles = StyleSheet.create(typography);
