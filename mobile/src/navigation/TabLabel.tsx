import type { ColorValue } from "react-native";
import { StyleSheet, useWindowDimensions } from "react-native";

import { AppText } from "@/components/ui";

/** Cinq onglets dans chaque espace : quatre rubriques et « Plus ». */
const TAB_COUNT = 5;
/** « Tableau de bord » tient sur deux lignes, comme dans la barre du bas du Web. */
export const TAB_LABEL_LINES = 2;
/** Au-delà, une grande police ferait déborder la barre ; les écrans, eux, suivent le réglage du téléphone. */
export const TAB_LABEL_MAX_SCALE = 1.15;

/**
 * Libellé d'un onglet (ADR-110) : toute la largeur de l'onglet, sinon « Commandes » est coupé sur un
 * téléphone de 360 dp. Un mot seul reste sur une ligne et se resserre un peu sur les plus petits écrans.
 */
export function TabLabel({ focused, color, children }: { focused: boolean; color: ColorValue; children: string }) {
  const { width } = useWindowDimensions();
  const oneWord = !children.includes(" ");
  return (
    <AppText
      variant="tab"
      weight={focused ? "bold" : "semibold"}
      align="center"
      numberOfLines={oneWord ? 1 : TAB_LABEL_LINES}
      adjustsFontSizeToFit={oneWord}
      minimumFontScale={0.85}
      maxFontSizeMultiplier={TAB_LABEL_MAX_SCALE}
      style={[styles.label, { width: Math.floor(width / TAB_COUNT) - 2, color }]}
    >
      {children}
    </AppText>
  );
}

const styles = StyleSheet.create({
  // La largeur dépasse la marge intérieure de l'onglet, fixée par React Navigation.
  label: { flexShrink: 0 },
});
