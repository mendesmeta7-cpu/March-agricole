import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import {
  Animated,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  useWindowDimensions,
  View,
  type LayoutChangeEvent,
  type ViewInstance,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { X } from "lucide-react-native";

import { useKeyboardOverlap } from "@/hooks/useKeyboardOverlap";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import { colors, motion, radius, shadow, spacing, touchTarget } from "@/theme";
import { AppText } from "./AppText";
import { PressableScale } from "./PressableScale";

export interface BottomSheetProps {
  visible: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  children: ReactNode;
  /**
   * Résultat de l'action, un échec surtout : fixé juste au-dessus des boutons. Dans le contenu, il pouvait
   * rester hors de vue sur un petit écran, et l'appui semblait sans effet.
   */
  notice?: ReactNode;
  /** Actions fixées en bas de la feuille (toujours visibles, même si le contenu défile). */
  footer?: ReactNode;
}

/** Hauteur maximale : 92 % de l'écran (`max-h-[92vh]` du tiroir bas du Web). */
const MAX_HEIGHT_RATIO = 0.92;

/**
 * Feuille basse (tiroir `side="bottom"` du Web) : filtres, choix, détail rapide.
 *
 * Animation, toute sur le pilote natif :
 * - ouverture : fond assombri en 300 ms, feuille qui monte en 360 ms (courbe du Web) ;
 * - fermeture : plus courte (220 ms), pour rendre la main vite ;
 * - moins d'animations demandé : simple fondu, sans glissement.
 *
 * Fermeture : bouton « Fermer le panneau », appui sur le fond, ou bouton Retour d'Android.
 * La montée part de la hauteur réelle de la feuille, mesurée avant le premier mouvement : la
 * feuille ne saute pas, quelle que soit la longueur de son contenu.
 *
 * Clavier ouvert (saisie dans la feuille) : la feuille remonte au-dessus de lui et se réduit à la
 * place restante ; son contenu défile, ses actions restent visibles.
 */
export function BottomSheet({ visible, onClose, title, description, children, notice, footer }: BottomSheetProps) {
  const reduced = useReducedMotion();
  const insets = useSafeAreaInsets();
  const { height: windowHeight } = useWindowDimensions();

  const [mounted, setMounted] = useState(visible);
  const backdrop = useRef(new Animated.Value(0)).current;
  const progress = useRef(new Animated.Value(0)).current;
  const sheetHeight = useRef(new Animated.Value(windowHeight)).current;
  const measured = useRef(false);
  const visibleRef = useRef(visible);
  visibleRef.current = visible;
  const running = useRef<Animated.CompositeAnimation | null>(null);
  const root = useRef<ViewInstance>(null);
  const keyboard = useKeyboardOverlap(root, mounted);

  const play = useCallback(
    (open: boolean) => {
      running.current?.stop();
      const duration = (normal: number) => (reduced ? motion.press : normal);
      const animation = Animated.parallel([
        Animated.timing(backdrop, {
          toValue: open ? 1 : 0,
          duration: duration(open ? motion.backdrop : motion.exit),
          easing: open ? motion.easingOut : motion.easingIn,
          useNativeDriver: true,
        }),
        Animated.timing(progress, {
          toValue: open ? 1 : 0,
          duration: duration(open ? motion.drawer : motion.exit),
          easing: open ? motion.easing : motion.easingIn,
          useNativeDriver: true,
        }),
      ]);
      running.current = animation;
      animation.start(({ finished }) => {
        if (finished && !open) {
          measured.current = false;
          setMounted(false);
        }
      });
    },
    [backdrop, progress, reduced]
  );

  useEffect(() => {
    if (visible) {
      setMounted(true);
      // Réouverture pendant la fermeture : la feuille est déjà mesurée, elle repart d'où elle est.
      if (measured.current) play(true);
    } else if (mounted) {
      play(false);
    }
    // `mounted` lu volontairement sans être suivi : seule l'ouverture ou la fermeture déclenche.
  }, [visible]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => () => running.current?.stop(), []);

  const onSheetLayout = (event: LayoutChangeEvent) => {
    sheetHeight.setValue(event.nativeEvent.layout.height);
    if (!measured.current) {
      measured.current = true;
      if (visibleRef.current) play(true);
    }
  };

  const sheetMotion = useMemo(
    () =>
      reduced
        ? { opacity: progress }
        : { transform: [{ translateY: Animated.multiply(Animated.subtract(1, progress), sheetHeight) }] },
    [reduced, progress, sheetHeight]
  );

  return (
    <Modal
      visible={mounted}
      transparent
      animationType="none"
      statusBarTranslucent
      navigationBarTranslucent
      onRequestClose={onClose}
    >
      <View ref={root} style={[styles.root, { paddingBottom: keyboard.overlap }]}>
        <Animated.View style={[StyleSheet.absoluteFill, styles.backdrop, { opacity: backdrop }]}>
          <Pressable
            style={StyleSheet.absoluteFill}
            onPress={onClose}
            accessible={false}
            importantForAccessibility="no"
          />
        </Animated.View>

        <Animated.View
          accessibilityViewIsModal
          onLayout={onSheetLayout}
          style={[
            styles.sheet,
            {
              maxHeight: keyboard.visible
                ? windowHeight - keyboard.overlap - insets.top - spacing.sm
                : windowHeight * MAX_HEIGHT_RATIO,
              paddingBottom: keyboard.visible ? spacing.md : Math.max(insets.bottom, spacing.lg),
            },
            sheetMotion,
          ]}
        >
          <View style={styles.header}>
            <View style={styles.headerTexts}>
              <AppText variant="lead" accessibilityRole="header">
                {title}
              </AppText>
              {description ? (
                <AppText variant="small" tone="muted">
                  {description}
                </AppText>
              ) : null}
            </View>
            <PressableScale
              feedback="opacity"
              accessibilityRole="button"
              accessibilityLabel="Fermer le panneau"
              onPress={onClose}
              hitSlop={4}
              style={styles.close}
            >
              <X size={22} color={colors.textSecondary} />
            </PressableScale>
          </View>

          <ScrollView
            style={styles.body}
            contentContainerStyle={styles.bodyContent}
            keyboardShouldPersistTaps="handled"
          >
            {children}
          </ScrollView>

          {notice ? <View style={styles.notice}>{notice}</View> : null}
          {footer ? <View style={styles.footer}>{footer}</View> : null}
        </Animated.View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, justifyContent: "flex-end" },
  backdrop: { backgroundColor: colors.backdrop },
  sheet: {
    backgroundColor: colors.surface,
    borderTopLeftRadius: radius.xl,
    borderTopRightRadius: radius.xl,
    paddingTop: spacing.sm,
    ...shadow.sheet,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    paddingLeft: spacing.lg,
    paddingRight: spacing.xs,
    paddingBottom: spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  headerTexts: { flex: 1, gap: 2, paddingVertical: spacing.sm },
  close: { width: touchTarget, height: touchTarget, alignItems: "center", justifyContent: "center" },
  body: { flexGrow: 0, flexShrink: 1 },
  bodyContent: { padding: spacing.lg, gap: spacing.lg },
  notice: { paddingHorizontal: spacing.lg, paddingBottom: spacing.md },
  footer: {
    flexDirection: "row",
    gap: spacing.sm,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
});
