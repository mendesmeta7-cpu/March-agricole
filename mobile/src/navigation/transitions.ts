import type { TabsScreenOptions } from "expo-router/js-tabs";

import { useReducedMotion } from "@/hooks/useReducedMotion";
import { motion } from "@/theme";

/**
 * Transitions entre écrans, les mêmes partout (lot M2) :
 * - changement d'espace (accès → Société ou Revendeur) : fondu ;
 * - écran ouvert depuis un autre (connexion, inscription, catalogue, profil…) : glissement depuis
 *   la droite, retour par glissement inverse ou geste ;
 * - changement d'onglet : fondu enchaîné de 150 ms, sans glissement (les onglets sont des rubriques
 *   sœurs, pas une progression) ;
 * - feuilles basses et fenêtres : voir BottomSheet.
 *
 * Toutes ces animations tournent sur le fil natif (react-native-screens pour les piles, pilote
 * natif d'Animated pour les onglets) : elles restent fluides même si JavaScript est occupé.
 *
 * Si le système demande moins d'animations, le glissement devient un fondu, comme le fait iOS :
 * le changement d'écran reste perceptible, sans mouvement.
 */
export type StackKind = "root" | "push";

type StackAnimation = "fade" | "slide_from_right";

export function useStackAnimation(kind: StackKind): StackAnimation {
  const reduced = useReducedMotion();
  if (kind === "root" || reduced) return "fade";
  return "slide_from_right";
}

export function useTabTransition(): Pick<TabsScreenOptions, "animation" | "transitionSpec"> {
  const reduced = useReducedMotion();
  return {
    animation: "fade",
    transitionSpec: {
      animation: "timing",
      config: { duration: reduced ? motion.pressIn : motion.press, easing: motion.easingOut },
    },
  };
}
