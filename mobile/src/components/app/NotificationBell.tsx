import { StyleSheet, View } from "react-native";
import { Bell } from "lucide-react-native";

import { AppText, PressableScale } from "@/components/ui";
import { amber, colors, emerald, iconSize, radius, touchTarget } from "@/theme";

export interface NotificationBellProps {
  /** Non lues ; `null` : nombre illisible ; absent : lecture en cours, ou cloche sans pastille. */
  count?: number | null;
  onPress: () => void;
  /** Posée sur l'en-tête foncé de la Société. */
  onDark?: boolean;
}

function bellLabel(count: number | null | undefined): string {
  if (count === null) return "Voir les notifications, nombre de non lues indisponible";
  if (!count) return "Voir les notifications";
  return `Voir les notifications, ${count} non lue${count > 1 ? "s" : ""}`;
}

/** Cloche des en-têtes du Web : pastille avec le nombre réel, « ? » s'il n'a pas pu être lu. */
export function NotificationBell({ count, onPress, onDark = false }: NotificationBellProps) {
  const unknown = count === null;
  return (
    <PressableScale
      feedback="opacity"
      accessibilityRole="button"
      accessibilityLabel={bellLabel(count)}
      onPress={onPress}
      style={[styles.button, onDark ? styles.onDark : styles.onLight]}
    >
      <Bell size={iconSize.xl} color={onDark ? colors.onDark : colors.textSecondary} />
      {unknown || (count ?? 0) > 0 ? (
        <View style={[styles.badge, unknown ? styles.unknown : null]}>
          <AppText variant="caption" weight="bold" maxFontSizeMultiplier={1} style={unknown ? styles.unknownText : styles.badgeText}>
            {unknown ? "?" : (count ?? 0) > 99 ? "99+" : count}
          </AppText>
        </View>
      ) : null}
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  button: {
    width: touchTarget,
    height: touchTarget,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: radius.full,
    borderWidth: 1,
  },
  onLight: { borderColor: colors.border, backgroundColor: colors.surface },
  onDark: { borderColor: colors.onDarkBorder, backgroundColor: colors.onDarkSoft },
  badge: {
    position: "absolute",
    top: 2,
    right: 2,
    minWidth: 18,
    height: 18,
    paddingHorizontal: 4,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: radius.full,
    backgroundColor: emerald[700],
  },
  badgeText: { color: colors.onDark },
  unknown: { backgroundColor: amber[200] },
  unknownText: { color: amber[900] },
});
