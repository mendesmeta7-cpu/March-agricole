import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import {
  Animated,
  Pressable,
  type GestureResponderEvent,
  type PressableProps,
  type StyleProp,
  type ViewStyle,
} from "react-native";

import { useReducedMotion } from "@/hooks/useReducedMotion";
import { motion } from "@/theme";

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

/** Opacité d'un élément désactivé : `disabled:opacity-50` du Web. */
export const DISABLED_OPACITY = 0.5;
/** Opacité atteinte à l'appui avec le retour `opacity`. */
const PRESSED_OPACITY = 0.6;

export interface PressableScaleProps extends Omit<PressableProps, "style" | "children"> {
  children?: ReactNode;
  /** Style fixe, ou calculé selon l'état appuyé (couleur de fond, bordure). */
  style?: StyleProp<ViewStyle> | ((state: { pressed: boolean }) => StyleProp<ViewStyle>);
  /**
   * Retour visuel de l'appui :
   * - `scale` : léger enfoncement (boutons, cartes), comme `active:scale-[0.98]` du Web ;
   * - `opacity` : atténuation (liens, petites commandes) ;
   * - `none` : seulement le style « appuyé ».
   */
  feedback?: "scale" | "opacity" | "none";
  /** Échelle atteinte à l'appui (0,98 par défaut ; 0,99 pour les éléments larges). */
  scaleTo?: number;
  /** Atténue l'élément quand il est désactivé, avec un fondu de 150 ms. */
  dimWhenDisabled?: boolean;
}

/**
 * Élément appuyable avec un retour immédiat et doux : enfoncement en 100 ms, retour en 150 ms
 * avec la courbe du Web. Animé par le pilote natif (aucun travail JavaScript par image, fluide sur
 * un téléphone modeste). Si le système demande moins d'animations, l'enfoncement est supprimé ;
 * seuls la couleur ou l'opacité changent.
 */
export function PressableScale({
  children,
  style,
  feedback = "scale",
  scaleTo = motion.pressScale,
  dimWhenDisabled = false,
  disabled,
  onPressIn,
  onPressOut,
  ...rest
}: PressableScaleProps) {
  const reduced = useReducedMotion();
  const progress = useRef(new Animated.Value(0)).current;
  const dimTarget = dimWhenDisabled && disabled ? DISABLED_OPACITY : 1;
  const dim = useRef(new Animated.Value(dimTarget)).current;
  const [pressed, setPressed] = useState(false);

  useEffect(() => {
    if (reduced) {
      dim.setValue(dimTarget);
      return;
    }
    const animation = Animated.timing(dim, {
      toValue: dimTarget,
      duration: motion.press,
      easing: motion.easing,
      useNativeDriver: true,
    });
    animation.start();
    return () => animation.stop();
  }, [dim, dimTarget, reduced]);

  const animatedStyle = useMemo(() => {
    const pressOpacity =
      feedback === "opacity"
        ? progress.interpolate({ inputRange: [0, 1], outputRange: [1, PRESSED_OPACITY] })
        : null;
    return {
      opacity: pressOpacity ? Animated.multiply(dim, pressOpacity) : dim,
      transform:
        feedback === "scale" && !reduced
          ? [{ scale: progress.interpolate({ inputRange: [0, 1], outputRange: [1, scaleTo] }) }]
          : [],
    };
  }, [feedback, reduced, progress, dim, scaleTo]);

  const animate = (toValue: number, duration: number, easing: (value: number) => number) => {
    Animated.timing(progress, { toValue, duration, easing, useNativeDriver: true }).start();
  };

  const handlePressIn = (event: GestureResponderEvent) => {
    setPressed(true);
    animate(1, motion.pressIn, motion.easingOut);
    onPressIn?.(event);
  };

  const handlePressOut = (event: GestureResponderEvent) => {
    setPressed(false);
    animate(0, motion.press, motion.easing);
    onPressOut?.(event);
  };

  const resolvedStyle = typeof style === "function" ? style({ pressed }) : style;

  return (
    <AnimatedPressable
      disabled={disabled}
      onPressIn={handlePressIn}
      onPressOut={handlePressOut}
      style={[resolvedStyle, animatedStyle]}
      {...rest}
    >
      {children}
    </AnimatedPressable>
  );
}
