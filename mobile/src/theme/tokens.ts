import { Easing } from "react-native";

import { colors, gray } from "./colors";

/** Espacements (base 4). */
export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  xxl: 32,
} as const;

/** Rayons : rounded-md, rounded-lg, rounded-xl, rounded-2xl et rounded-3xl du Web ; full : cercles et pastilles. */
export const radius = {
  xs: 6,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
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
  /** Titre de la page d'accueil. */
  hero: 32,
  /** Numéro de commande présenté au retrait. */
  code: 30,
  /** Mention « ESSAI » de l'application d'essai. */
  mark: 9,
} as const;

/** Graisses de la police système. */
export const fontWeight = {
  regular: "400",
  medium: "500",
  semibold: "600",
  bold: "700",
  extrabold: "800",
} as const;

/** Police : celle du système (choix du Web sur mobile). Chasse fixe : identifiants et adresses seulement. */
export const fontFamily = {
  mono: "monospace",
} as const;

/** Styles de texte de l'application (AppText) : taille, interligne et graisse, inséparables. */
export const typography = {
  display: { fontSize: fontSize.display, lineHeight: 32, fontWeight: fontWeight.bold },
  title: { fontSize: fontSize.title, lineHeight: 28, fontWeight: fontWeight.bold },
  lead: { fontSize: fontSize.lead, lineHeight: 26, fontWeight: fontWeight.semibold },
  body: { fontSize: fontSize.body, lineHeight: 24 },
  small: { fontSize: fontSize.small, lineHeight: 20 },
  caption: { fontSize: fontSize.caption, lineHeight: 16 },
  label: { fontSize: fontSize.small, lineHeight: 20, fontWeight: fontWeight.semibold },
  /** Libellé d'un onglet : serré, comme la barre du bas du Web (tracking-tight, leading-[1.15]). */
  tab: { fontSize: fontSize.caption, lineHeight: 14, letterSpacing: -0.2 },
} as const;

/** Tailles d'icônes : 14 et 16 dans un texte, 18 dans un bouton ou un champ, 20 et 22 seules. */
export const iconSize = {
  xs: 14,
  sm: 16,
  md: 18,
  lg: 20,
  xl: 22,
  hero: 28,
} as const;

/** Photos de profil et logos : ligne d'une liste, en-tête, en-tête Société, fiche de profil. */
export const avatarSize = {
  sm: 40,
  md: 48,
  xl: 60,
  lg: 72,
} as const;

/** Ombres : cartes (`shadow-sm` du Web) et feuilles basses (tiroir du Web). */
export const shadow = {
  card: {
    shadowColor: gray[900],
    shadowOpacity: 0.05,
    shadowRadius: 3,
    shadowOffset: { width: 0, height: 1 },
    elevation: 1,
  },
  sheet: {
    shadowColor: colors.shadow,
    shadowOpacity: 0.12,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: -4 },
    elevation: 16,
  },
  /** Message bref posé au-dessus du contenu (Toast). */
  floating: {
    shadowColor: colors.shadow,
    shadowOpacity: 0.16,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
    elevation: 6,
  },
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
