import { useEffect, useRef } from "react";
import { Animated } from "react-native";

import { motion } from "@/theme";
import { useReducedMotion } from "./useReducedMotion";

/**
 * Valeur animée qui suit un état vrai/faux (0 → 1) : anneau de focus, sélection, apparition d'un
 * détail. Fondu de 150 ms par le pilote natif ; immédiat si le système demande moins d'animations.
 * À n'employer que pour l'opacité ou une transformation (seules propriétés du pilote natif).
 */
export function useAnimatedToggle(active: boolean, duration: number = motion.press): Animated.Value {
  const reduced = useReducedMotion();
  const value = useRef(new Animated.Value(active ? 1 : 0)).current;

  useEffect(() => {
    const toValue = active ? 1 : 0;
    if (reduced) {
      value.setValue(toValue);
      return;
    }
    const animation = Animated.timing(value, {
      toValue,
      duration,
      easing: motion.easingOut,
      useNativeDriver: true,
    });
    animation.start();
    return () => animation.stop();
  }, [active, duration, reduced, value]);

  return value;
}
