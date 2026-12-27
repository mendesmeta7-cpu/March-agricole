import { useEffect, useRef, useState } from "react";
import { AccessibilityInfo, Animated, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { AlertCircle, Bell, CheckCircle2, Info, type LucideIcon } from "lucide-react-native";

import { useReducedMotion } from "@/hooks/useReducedMotion";
import { colors, iconSize, motion, radius, shadow, spacing, touchTarget } from "@/theme";
import { AppText } from "./AppText";
import { PressableScale } from "./PressableScale";

export type ToastTone = "success" | "error" | "info" | "notification";

export interface ToastOptions {
  title: string;
  description?: string;
  tone?: ToastTone;
  /** Appui sur le message (ouvrir la fiche d'une notification). Sans action, l'appui le ferme. */
  onPress?: () => void;
}

interface ToastEntry extends ToastOptions {
  id: number;
}

/** Durée d'affichage : le temps de lire ; plus long avec une explication, plus encore pour la raison d'un échec. */
const SHORT_MS = 3500;
const LONG_MS = 5500;
const ERROR_MS = 9000;

let nextId = 1;
let publish: ((entry: ToastEntry | null) => void) | null = null;

/**
 * Message bref en haut de l'écran après une action ordinaire (« Demande enregistrée ») : il
 * n'interrompt pas et disparaît seul. Un seul à la fois : le plus récent remplace le précédent. Une
 * action importante ou irréversible passe par confirmAction (ConfirmHost), une panne de lecture par
 * StatusNotice.
 */
export function showToast(options: ToastOptions) {
  publish?.({ ...options, id: nextId++ });
}

const LOOK: Record<ToastTone, { Icon: LucideIcon; color: string; border: string }> = {
  success: { Icon: CheckCircle2, color: colors.success, border: colors.border },
  error: { Icon: AlertCircle, color: colors.danger, border: colors.dangerBorder },
  info: { Icon: Info, color: colors.primary, border: colors.border },
  notification: { Icon: Bell, color: colors.primary, border: colors.border },
};

/** Emplacement unique des messages brefs, posé à la racine au-dessus de tous les écrans. */
export function ToastHost() {
  const reduced = useReducedMotion();
  const insets = useSafeAreaInsets();
  const [entry, setEntry] = useState<ToastEntry | null>(null);
  const progress = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    publish = setEntry;
    return () => {
      publish = null;
    };
  }, []);

  useEffect(() => {
    if (!entry) return;
    AccessibilityInfo.announceForAccessibility(
      entry.description ? `${entry.title}. ${entry.description}` : entry.title
    );
    const enter = Animated.timing(progress, {
      toValue: 1,
      duration: motion.enter,
      easing: motion.easing,
      useNativeDriver: true,
    });
    const exit = Animated.timing(progress, {
      toValue: 0,
      duration: motion.exit,
      easing: motion.easingIn,
      useNativeDriver: true,
    });
    progress.setValue(0);
    enter.start();
    const duration = entry.tone === "error" ? ERROR_MS : entry.description ? LONG_MS : SHORT_MS;
    const timer = setTimeout(() => {
      exit.start(({ finished }) => {
        if (finished) setEntry((current) => (current?.id === entry.id ? null : current));
      });
    }, duration);
    return () => {
      clearTimeout(timer);
      enter.stop();
      exit.stop();
    };
  }, [entry, progress]);

  if (!entry) return null;
  const look = LOOK[entry.tone ?? "success"];
  const translateY = reduced
    ? 0
    : progress.interpolate({ inputRange: [0, 1], outputRange: [-motion.enterOffset * 2, 0] });

  return (
    <Animated.View
      pointerEvents="box-none"
      style={[styles.host, { top: insets.top + spacing.sm, opacity: progress, transform: [{ translateY }] }]}
    >
      <PressableScale
        scaleTo={0.99}
        accessibilityRole="button"
        accessibilityLabel={entry.description ? `${entry.title}. ${entry.description}` : entry.title}
        accessibilityHint={entry.onPress ? "Ouvre le détail" : "Ferme le message"}
        onPress={() => {
          const action = entry.onPress;
          setEntry(null);
          action?.();
        }}
        style={[styles.toast, { borderColor: look.border }]}
      >
        <look.Icon size={iconSize.lg} color={look.color} />
        <View style={styles.texts}>
          <AppText variant="label" numberOfLines={2}>
            {entry.title}
          </AppText>
          {entry.description ? (
            <AppText variant="small" tone="secondary" numberOfLines={entry.tone === "error" ? 6 : 3}>
              {entry.description}
            </AppText>
          ) : null}
        </View>
      </PressableScale>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  host: { position: "absolute", left: spacing.md, right: spacing.md, alignItems: "center" },
  toast: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    alignSelf: "stretch",
    minHeight: touchTarget + 4,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    borderWidth: 1,
    borderRadius: radius.lg,
    backgroundColor: colors.surface,
    ...shadow.floating,
  },
  texts: { flex: 1, gap: 2 },
});
