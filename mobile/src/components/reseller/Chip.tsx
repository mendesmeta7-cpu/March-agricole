import type { ReactNode } from "react";
import { StyleSheet, View } from "react-native";

import { AppText } from "@/components/ui";
import { amber, colors, earth, emerald, forest, gray, radius, rose, spacing } from "@/theme";

/** Tons des pastilles d'information du Web (éligibilité, catégorie, campagne, blocage). */
const TONES = {
  neutral: { bg: gray[100], border: gray[200], text: gray[700] },
  forest: { bg: forest[50], border: forest[200], text: forest[800] },
  /** Typologie du revendeur (Badge « earth » du profil Web, lot M3.1). */
  earth: { bg: earth[50], border: earth[200], text: earth[800] },
  campaign: { bg: emerald[700], border: emerald[700], text: colors.onPrimary },
  warning: { bg: amber[50], border: amber[200], text: amber[900] },
  danger: { bg: rose[50], border: rose[200], text: rose[800] },
} as const;

export type ChipTone = keyof typeof TONES;

export interface ChipProps {
  label: string;
  tone?: ChipTone;
  icon?: (color: string) => ReactNode;
}

/** Petite pastille d'information (non appuyable). Le sens est porté par le texte, pas la couleur seule. */
export function Chip({ label, tone = "neutral", icon }: ChipProps) {
  const t = TONES[tone];
  return (
    <View style={[styles.chip, { backgroundColor: t.bg, borderColor: t.border }]}>
      {icon ? icon(t.text) : null}
      <AppText variant="caption" weight="semibold" numberOfLines={1} style={{ color: t.text, flexShrink: 1 }}>
        {label}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  chip: {
    flexDirection: "row",
    alignItems: "center",
    alignSelf: "flex-start",
    gap: 4,
    maxWidth: "100%",
    paddingHorizontal: spacing.sm,
    paddingVertical: 2,
    borderWidth: 1,
    borderRadius: radius.full,
  },
});
