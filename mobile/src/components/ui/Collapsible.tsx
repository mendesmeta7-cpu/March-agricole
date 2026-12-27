import { useState, type ReactNode } from "react";
import { Animated, StyleSheet, View, type StyleProp, type ViewStyle } from "react-native";
import { ChevronDown } from "lucide-react-native";

import { useAnimatedToggle } from "@/hooks/useAnimatedToggle";
import { colors, iconSize, spacing, touchTarget } from "@/theme";
import { AppText } from "./AppText";
import { FadeIn } from "./FadeIn";
import { PressableScale } from "./PressableScale";

export interface CollapsibleProps {
  title: string;
  icon?: ReactNode;
  children: ReactNode;
  defaultOpen?: boolean;
  /** Couleur du titre, pour un encadré teinté. */
  color?: string;
  style?: StyleProp<ViewStyle>;
}

/**
 * Détails repliables (ADR-110) : règles, explications et aides longues derrière leur titre. Rien n'est
 * supprimé : un appui les ouvre. À ne pas employer pour un prix, un statut ou un avertissement, qui
 * restent toujours visibles.
 */
export function Collapsible({ title, icon, children, defaultOpen = false, color, style }: CollapsibleProps) {
  const [open, setOpen] = useState(defaultOpen);
  const turn = useAnimatedToggle(open);

  return (
    <View style={style}>
      <PressableScale
        feedback="opacity"
        accessibilityRole="button"
        accessibilityLabel={title}
        accessibilityState={{ expanded: open }}
        onPress={() => setOpen((v) => !v)}
        style={styles.head}
      >
        {icon ? <View importantForAccessibility="no-hide-descendants">{icon}</View> : null}
        <AppText variant="label" style={[styles.title, color ? { color } : null]}>
          {title}
        </AppText>
        <Animated.View
          style={{ transform: [{ rotate: turn.interpolate({ inputRange: [0, 1], outputRange: ["0deg", "180deg"] }) }] }}
        >
          <ChevronDown size={iconSize.lg} color={color ?? colors.textMuted} />
        </Animated.View>
      </PressableScale>
      {open ? (
        <FadeIn offset={0} style={styles.body}>
          {children}
        </FadeIn>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  head: { flexDirection: "row", alignItems: "center", gap: spacing.sm, minHeight: touchTarget },
  title: { flex: 1 },
  body: { gap: spacing.sm, paddingBottom: spacing.sm },
});
