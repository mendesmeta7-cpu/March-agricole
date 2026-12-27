import type { ColorValue } from "react-native";
import { StyleSheet, View } from "react-native";
import type { LucideIcon } from "lucide-react-native";

import { forest, iconSize, radius } from "@/theme";

/** Largeur de la pastille de l'onglet actif : dépasse l'icône, reste dans l'onglet d'un écran de 320 dp. */
export const TAB_ICON_WIDTH = 52;
export const TAB_ICON_HEIGHT = 28;

/**
 * Icône d'un onglet (ADR-110) : l'onglet actif se reconnaît à sa pastille vert clair et à son trait
 * plus épais, pas seulement à sa couleur.
 */
export function TabIcon({ Icon, focused, color }: { Icon: LucideIcon; focused: boolean; color: ColorValue }) {
  return (
    <View style={[styles.pill, focused ? styles.active : null]}>
      <Icon size={iconSize.xl} color={color as string} strokeWidth={focused ? 2.5 : 2} />
    </View>
  );
}

const styles = StyleSheet.create({
  pill: {
    width: TAB_ICON_WIDTH,
    height: TAB_ICON_HEIGHT,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: radius.full,
  },
  active: { backgroundColor: forest[100] },
});
