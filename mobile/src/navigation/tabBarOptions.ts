import { createElement } from "react";
import { useWindowDimensions } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import type { TabsScreenOptions } from "expo-router/js-tabs";

import { colors, gray, typography } from "@/theme";
import { TAB_ICON_HEIGHT, TAB_ICON_WIDTH } from "./TabIcon";
import { TAB_LABEL_LINES, TAB_LABEL_MAX_SCALE, TabLabel } from "./TabLabel";

/** Marge intérieure d'un onglet, en haut et en bas, fixée par React Navigation. */
const TAB_PADDING = 5;

const base: TabsScreenOptions = {
  headerShown: false,
  tabBarActiveTintColor: colors.primary,
  tabBarInactiveTintColor: gray[500],
  tabBarIconStyle: { width: TAB_ICON_WIDTH, height: TAB_ICON_HEIGHT },
  tabBarLabel: ({ focused, color, children }) => createElement(TabLabel, { focused, color, children }),
  sceneStyle: { backgroundColor: colors.background },
};

/**
 * Apparence commune des barres d'onglets Société et Revendeur. La hauteur suit l'icône et deux lignes
 * de libellé : les 49 dp par défaut couperaient le bas des mots sous la pastille de l'onglet actif.
 */
export function useTabBarOptions(): TabsScreenOptions {
  const { bottom } = useSafeAreaInsets();
  const { fontScale } = useWindowDimensions();
  const scale = Math.min(Math.max(fontScale, 1), TAB_LABEL_MAX_SCALE);
  const label = Math.ceil(typography.tab.lineHeight * TAB_LABEL_LINES * scale);
  return {
    ...base,
    tabBarStyle: {
      height: TAB_PADDING * 2 + TAB_ICON_HEIGHT + label + bottom,
      backgroundColor: colors.surface,
      borderTopColor: colors.border,
    },
  };
}
