import type { TabsScreenOptions } from "expo-router/js-tabs";

import { amber, colors, emerald, fontSize, fontWeight, radius } from "@/theme";

/**
 * Pastille posée sur l'icône d'un onglet (ADR-111), comme dans la barre du bas du Web : nombre réel, « ? »
 * s'il n'a pas pu être lu, rien à zéro. Le liseré la détache de l'icône.
 */
const badge = {
  top: -4,
  end: 0,
  minWidth: 20,
  height: 20,
  lineHeight: 16,
  paddingHorizontal: 3,
  borderWidth: 2,
  borderColor: colors.surface,
  borderRadius: radius.full,
  fontSize: fontSize.caption,
  fontWeight: fontWeight.bold,
  color: colors.onDark,
  backgroundColor: emerald[700],
} as const;

export function tabBadge(
  count: number | null | undefined
): Pick<TabsScreenOptions, "tabBarBadge" | "tabBarBadgeStyle"> {
  if (count === null) return { tabBarBadge: "?", tabBarBadgeStyle: { ...badge, color: amber[900], backgroundColor: amber[200] } };
  return { tabBarBadge: count ? (count > 99 ? "99+" : count) : undefined, tabBarBadgeStyle: badge };
}
