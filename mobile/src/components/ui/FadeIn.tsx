import { useEffect, useMemo, useRef, type ReactNode } from "react";
import { Animated, type StyleProp, type ViewStyle } from "react-native";

import { useReducedMotion } from "@/hooks/useReducedMotion";
import { motion } from "@/theme";

export interface FadeInProps {
  children: ReactNode;
  /** Rang dans une liste : décalage de 40 ms par rang, plafonné au 6ᵉ (motion.stagger, staggerMax). */
  index?: number;
  /** Délai explicite en millisecondes (ignoré si `index` est fourni). */
  delay?: number;
  /** Décalage vertical de départ, en dp (8 par défaut ; 0 pour un simple fondu). */
  offset?: number;
  style?: StyleProp<ViewStyle>;
  /** Affiche le contenu sans animation (même structure : rien n'est remonté si ce choix change). */
  skip?: boolean;
}

/**
 * Apparition discrète d'un contenu qui arrive après coup (avis, résultat chargé, confirmation) :
 * fondu et montée de 8 dp en 200 ms, courbe du Web (`radiza-enter`). Pilote natif uniquement.
 * Si le système demande moins d'animations, le contenu s'affiche directement.
 *
 * À réserver aux contenus qui apparaissent dans un écran déjà affiché : l'ouverture d'un écran
 * est déjà animée par la navigation, une seconde animation la rendrait lourde.
 */
export function FadeIn({ children, index, delay = 0, offset = motion.enterOffset, style, skip = false }: FadeInProps) {
  const reduced = useReducedMotion();
  const still = reduced || skip;
  const progress = useRef(new Animated.Value(still ? 1 : 0)).current;

  useEffect(() => {
    if (still) {
      progress.setValue(1);
      return;
    }
    const wait = index !== undefined ? Math.min(index, motion.staggerMax) * motion.stagger : delay;
    const animation = Animated.timing(progress, {
      toValue: 1,
      duration: motion.enter,
      delay: wait,
      easing: motion.easing,
      useNativeDriver: true,
    });
    animation.start();
    return () => animation.stop();
    // Animation d'entrée : une seule fois au montage (et arrêt si la préférence change).
  }, [still]); // eslint-disable-line react-hooks/exhaustive-deps

  const animatedStyle = useMemo(
    () => ({
      opacity: progress,
      transform: [{ translateY: progress.interpolate({ inputRange: [0, 1], outputRange: [offset, 0] }) }],
    }),
    [progress, offset]
  );

  return <Animated.View style={[style, animatedStyle]}>{children}</Animated.View>;
}
