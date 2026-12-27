import { useState } from "react";
import { StyleSheet } from "react-native";

import { colors } from "@/theme";
import { AppText, type AppTextProps } from "./AppText";
import { PressableScale } from "./PressableScale";

export interface ExpandableTextProps extends Pick<AppTextProps, "variant" | "tone"> {
  children: string;
  /** Lignes visibles avant « Voir plus ». */
  lines?: number;
}

/** Caractères qui tiennent sur une ligne d'un petit téléphone (320 dp, texte de 14). */
const CHARS_PER_LINE = 44;

/**
 * Texte explicatif raccourci : deux lignes, puis « Voir plus » (ADR-110). Le texte complet reste là,
 * d'un appui, et le lecteur d'écran le lit en entier. Un texte court s'affiche simplement.
 */
export function ExpandableText({ children, lines = 2, variant = "small", tone = "muted" }: ExpandableTextProps) {
  const [open, setOpen] = useState(false);
  const long = children.length > lines * CHARS_PER_LINE;

  if (!long) {
    return (
      <AppText variant={variant} tone={tone}>
        {children}
      </AppText>
    );
  }
  return (
    <PressableScale
      feedback="none"
      accessibilityRole="button"
      accessibilityLabel={children}
      accessibilityHint={open ? "Réduit le texte" : "Affiche tout le texte"}
      accessibilityState={{ expanded: open }}
      onPress={() => setOpen((v) => !v)}
      hitSlop={{ top: 6, bottom: 10 }}
    >
      <AppText variant={variant} tone={tone} numberOfLines={open ? undefined : lines}>
        {children}
      </AppText>
      <AppText variant={variant} weight="semibold" style={styles.link}>
        {open ? "Voir moins" : "Voir plus"}
      </AppText>
    </PressableScale>
  );
}

const styles = StyleSheet.create({ link: { color: colors.primary } });
