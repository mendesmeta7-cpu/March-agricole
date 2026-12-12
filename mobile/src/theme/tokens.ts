import { Easing } from "react-native";

/** Espacements (base 4). */
export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  xxl: 32,
} as const;

/** Rayons : rounded-lg, rounded-xl et rounded-2xl du Web. */
export const radius = {
  sm: 8,
  md: 12,
  lg: 16,
  full: 999,
} as const;

/** Tailles de texte. 12 au minimum, comme le Web après le Lot 3B (ADR-059). */
export const fontSize = {
  caption: 12,
  small: 14,
  body: 16,
  lead: 18,
  title: 22,
  display: 26,
} as const;

/** Cible tactile minimale : 44 px sur le Web (ADR-063, D9), 48 dp recommandés sur Android. */
export const touchTarget = 48;

/**
 * Animations (ADR-057, lot M2) : mêmes durées et même courbe que le Web.
 * - Appui : réduction à 98 % (`active:scale-[0.98]`, 150 ms, ease-out du Web), retour plus doux.
 * - Entrées : 200 ms et décalage de 8 dp ; fenêtres 320 ms ; tiroirs et feuilles basses 360 ms ;
 *   fond assombri 300 ms ; sorties plus courtes (220 ms) pour rendre la main rapidement.
 * - Uniquement opacité et transformations, animées par le pilote natif (aucun calcul JS par image).
 * - Si le système demande moins d'animations : aucun mouvement, au plus un fondu (voir useReducedMotion).
 */
export const motion = {
  pressIn: 100,
  press: 150,
  pressScale: 0.98,
  enter: 200,
  enterOffset: 8,
  /** Décalage entre deux éléments d'une liste qui apparaissent l'un après l'autre. */
  stagger: 40,
  /** Au-delà de ce rang, les éléments apparaissent sans délai supplémentaire. */
  staggerMax: 6,
  exit: 220,
  backdrop: 300,
  dialog: 320,
  drawer: 360,
  /** Courbe d'entrée du Web : cubic-bezier(0.16, 1, 0.3, 1). */
  easing: Easing.bezier(0.16, 1, 0.3, 1),
  /** ease-out de Tailwind : cubic-bezier(0, 0, 0.2, 1). */
  easingOut: Easing.bezier(0, 0, 0.2, 1),
  /** Sortie : cubic-bezier(0.4, 0, 1, 1). */
  easingIn: Easing.bezier(0.4, 0, 1, 1),
} as const;
