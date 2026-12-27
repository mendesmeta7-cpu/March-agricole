import { StyleSheet, View } from "react-native";
import type { LucideIcon } from "lucide-react-native";

import { AppText, PressableScale } from "@/components/ui";
import { colors, emerald, iconSize, radius, spacing, touchTarget } from "@/theme";

export interface Shortcut {
  key: string;
  label: string;
  Icon: LucideIcon;
  onPress: () => void;
  /** Nombre d'éléments qui attendent une action ; rien n'est affiché à 0 ou si la lecture a échoué. */
  badge?: number | null;
  /** Lu à la place du libellé quand il y a une pastille (« Propositions, 2 en attente »). */
  badgeLabel?: string;
}

/** Raccourcis d'un tableau de bord : quatre rubriques absentes de la barre basse, à portée du pouce. */
export function Shortcuts({ items, color, background }: { items: readonly Shortcut[]; color: string; background: string }) {
  return (
    <View style={styles.row}>
      {items.map(({ key, label, Icon, onPress, badge, badgeLabel }) => (
        <PressableScale
          key={key}
          onPress={onPress}
          accessibilityRole="link"
          accessibilityLabel={badge && badgeLabel ? badgeLabel : label}
          style={styles.item}
        >
          <View style={[styles.icon, { backgroundColor: background }]}>
            <Icon size={iconSize.xl} color={color} />
            {badge ? (
              <View style={styles.badge}>
                <AppText variant="caption" weight="bold" maxFontSizeMultiplier={1} style={styles.badgeText}>
                  {badge > 99 ? "99+" : badge}
                </AppText>
              </View>
            ) : null}
          </View>
          <AppText variant="caption" weight="semibold" tone="secondary" align="center" numberOfLines={2} maxFontSizeMultiplier={1.2}>
            {label}
          </AppText>
        </PressableScale>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", gap: spacing.xs },
  item: { flex: 1, alignItems: "center", gap: 6, minHeight: touchTarget + spacing.xl, paddingVertical: spacing.xs },
  icon: { width: touchTarget, height: touchTarget, borderRadius: radius.lg, alignItems: "center", justifyContent: "center" },
  badge: {
    position: "absolute",
    top: -4,
    right: -4,
    minWidth: 20,
    height: 20,
    paddingHorizontal: 5,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: radius.full,
    borderWidth: 1,
    borderColor: colors.surface,
    backgroundColor: emerald[700],
  },
  badgeText: { color: colors.onDark },
});
