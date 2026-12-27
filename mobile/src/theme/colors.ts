/**
 * Couleurs de Radiza.
 * - forest et earth : charte du Web (tailwind.config.ts, inchangée).
 * - gray, rose, amber, emerald : palette Tailwind par défaut employée par le Web.
 * Les écrans utilisent les couleurs sémantiques de `colors`, jamais une valeur en dur.
 */
export const forest = {
  50: "#f2f8f4",
  100: "#e1efe6",
  200: "#c4decb",
  300: "#9ec5aa",
  400: "#74a784",
  500: "#4f8961",
  600: "#3b6d4b",
  700: "#2f563d",
  800: "#284532",
  900: "#22392b",
  950: "#0f1f16",
} as const;

export const earth = {
  50: "#faf6f0",
  100: "#f3ebde",
  200: "#e6d5bd",
  300: "#d6bc95",
  400: "#c59f6d",
  500: "#b5874f",
  600: "#9e6f40",
  700: "#7e5435",
  800: "#674530",
  900: "#553a2b",
  950: "#2f1e16",
} as const;

export const gray = {
  50: "#f9fafb",
  100: "#f3f4f6",
  200: "#e5e7eb",
  300: "#d1d5db",
  400: "#9ca3af",
  500: "#6b7280",
  600: "#4b5563",
  700: "#374151",
  800: "#1f2937",
  900: "#111827",
  950: "#030712",
} as const;

export const rose = { 50: "#fff1f2", 200: "#fecdd3", 600: "#e11d48", 700: "#be123c", 800: "#9f1239", 900: "#881337" } as const;
export const amber = { 50: "#fffbeb", 200: "#fde68a", 500: "#f59e0b", 700: "#b45309", 800: "#92400e", 900: "#78350f" } as const;
export const emerald = { 50: "#ecfdf5", 200: "#a7f3d0", 300: "#6ee7b7", 600: "#059669", 700: "#047857", 800: "#065f46" } as const;
/** Teintes Tailwind des icônes de repli des catégories du flux (CategoryScroller du Web). */
export const orange = { 500: "#f97316" } as const;
export const yellow = { 600: "#ca8a04" } as const;
export const blue = { 50: "#eff6ff", 200: "#bfdbfe", 700: "#1d4ed8", 800: "#1e40af" } as const;
export const indigo = { 50: "#eef2ff", 200: "#c7d2fe", 800: "#3730a3" } as const;

export const colors = {
  background: gray[50],
  surface: "#ffffff",
  surfaceMuted: gray[100],
  border: gray[200],
  borderStrong: gray[300],

  text: gray[900],
  textSecondary: gray[700],
  textMuted: gray[600],
  placeholder: gray[400],

  primary: forest[700],
  primaryPressed: forest[800],
  primarySoft: forest[50],
  onPrimary: "#ffffff",
  accent: earth[700],

  danger: rose[600],
  dangerPressed: rose[700],
  dangerSoft: rose[50],
  dangerBorder: rose[200],
  dangerText: rose[900],

  warningSoft: amber[50],
  warningBorder: amber[200],
  warningText: amber[900],
  warningIcon: amber[700],

  success: emerald[600],

  /** Fond assombri des fenêtres et feuilles basses : gray-950 à 45 % (Dialog et Drawer du Web). */
  backdrop: "rgba(3, 7, 18, 0.45)",

  focus: forest[600],
  /** Anneau de focus des champs : `focus:ring-2 focus:ring-forest-600/20` du Web. */
  focusRing: "rgba(59, 109, 75, 0.2)",
  /** Anneau de focus d'un champ en erreur : `focus:ring-rose-500/20` du Web. */
  dangerRing: "rgba(244, 63, 94, 0.2)",
  skeleton: gray[200],
  tabInactive: gray[500],

  /**
   * Valeurs déjà employées par les écrans, réunies ici par l'ADR-110 sans changer le rendu.
   * Texte et icônes posés sur un fond plein foncé (en-têtes, bannières, scanner).
   */
  onDark: "#ffffff",
  onDarkMuted: forest[100],
  /** Voiles posés sur une photo ou une bannière. */
  imageOverlay: "rgba(0, 0, 0, 0.3)",
  onImageBadge: "rgba(255, 255, 255, 0.18)",
  /** Pastille claire sur l'en-tête foncé du tableau de bord Société (`bg-white/10` du Web). */
  onDarkSoft: "rgba(255, 255, 255, 0.1)",
  onDarkBorder: "rgba(255, 255, 255, 0.2)",
  /** Salutation et badges de l'en-tête Société (CompanyDashboardHeader du Web : emerald et amber). */
  onDarkGreeting: emerald[300],
  onDarkSuccess: emerald[200],
  onDarkSuccessSoft: "rgba(16, 185, 129, 0.2)",
  onDarkWarning: amber[200],
  onDarkWarningSoft: "rgba(245, 158, 11, 0.2)",
  /** Halos décoratifs de la bannière de repli (BannerCarousel du Web). */
  glowForest: "rgba(59, 109, 75, 0.3)",
  glowEmerald: "rgba(52, 211, 153, 0.12)",
  /** Lecteur de QR code. */
  camera: "#000000",
  cameraOverlay: "rgba(0, 0, 0, 0.55)",
  /** Modules du QR code de retrait : couleur du Web (QRCodeModal). */
  qrCode: "#143a22",
  /** Ombre des feuilles basses ; celle des cartes est gray-900 (voir shadow). */
  shadow: "#000",
} as const;

/**
 * Teintes propres à chaque type de compte, comme sur le Web : Société en `forest`,
 * Revendeur en `earth` (src/app/register/*, src/components/onboarding/OnboardingForm.tsx).
 */
export const spaceColors = {
  company: {
    solid: forest[700],
    solidPressed: forest[800],
    soft: forest[50],
    border: forest[100],
    borderStrong: forest[600],
    iconBg: forest[100],
    icon: forest[700],
    badgeText: forest[800],
    title: forest[950],
    text: forest[900],
    bullet: forest[600],
  },
  reseller: {
    solid: earth[700],
    solidPressed: earth[800],
    soft: earth[50],
    border: earth[100],
    borderStrong: earth[700],
    iconBg: earth[100],
    icon: earth[700],
    badgeText: earth[800],
    title: earth[950],
    text: earth[900],
    bullet: earth[700],
  },
} as const;
