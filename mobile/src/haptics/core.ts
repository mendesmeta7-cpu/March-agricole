/**
 * Retours haptiques de Radiza Mobile — noyau sans dépendance native (testé par tests/haptics.test.mjs).
 *
 * Quatre retours sémantiques, et seulement eux :
 * - `light`   : interaction ordinaire pertinente (changement de sélection dans une liste de choix) ;
 * - `success` : action importante réussie ;
 * - `warning` : saisie à corriger ou situation qui demande l'attention ;
 * - `error`   : opération échouée ou refusée.
 * Aucun retour à la navigation, à l'ouverture d'un écran ni à chaque appui : les écrans appellent
 * ces fonctions seulement au moment où une interaction a un résultat à signaler.
 *
 * Sur Android, tous les retours passent par le retour haptique du système
 * (`performAndroidHapticsAsync`, View.performHapticFeedback) : il respecte le réglage « retour
 * haptique / vibrations au toucher » du téléphone et ne demande aucune permission. Les fonctions
 * `notificationAsync`, `impactAsync` et `selectionAsync` font vibrer directement le moteur de
 * vibration (Vibrator) sur Android, sans tenir compte de ce réglage : elles ne servent que sur iOS,
 * où elles suivent le réglage « Retours haptiques du système ».
 *
 * Jamais bloquant : un retour est lancé sans être attendu ; une erreur ou une indisponibilité est
 * absorbée ; après plusieurs échecs de suite, les retours sont coupés pour la session.
 */

export type HapticKind = "light" | "success" | "warning" | "error";

/** Sous-ensemble d'`expo-haptics` utilisé (valeurs des énumérations Expo, en clair). */
export interface HapticsModule {
  selectionAsync(): Promise<void>;
  notificationAsync(type: "success" | "warning" | "error"): Promise<void>;
  performAndroidHapticsAsync(type: AndroidHapticType): Promise<void>;
}

/** Valeurs d'`AndroidHaptics` employées (expo-haptics, Haptics.types). */
export type AndroidHapticType = "clock-tick" | "confirm" | "reject" | "long-press" | "virtual-key";

export interface HapticsPlatform {
  os: string;
  /** Niveau d'API Android (Platform.Version) ; ignoré ailleurs. */
  version: number | string;
}

export type HapticCall =
  | { method: "selectionAsync" }
  | { method: "notificationAsync"; type: "success" | "warning" | "error" }
  | { method: "performAndroidHapticsAsync"; type: AndroidHapticType };

/** Android 11 (API 30) : premier niveau qui connaît CONFIRM et REJECT (HapticFeedbackConstants). */
export const ANDROID_CONFIRM_REJECT_API = 30;

/**
 * Appel Expo de chaque retour.
 * - iOS : retours natifs UIKit (sélection, notifications succès / avertissement / erreur).
 * - Android 11 et plus : tic d'horloge (le plus discret), confirmation, refus ; l'avertissement
 *   n'a pas d'équivalent Android : retour d'appui long, une seule impulsion, plus discret que le refus.
 * - Android 10 et moins : CONFIRM et REJECT n'existent pas (l'appel échouerait) ; on prend les
 *   retours disponibles depuis toujours (touche virtuelle, appui long).
 */
export function hapticCall(kind: HapticKind, platform: HapticsPlatform): HapticCall | null {
  if (platform.os === "ios") {
    return kind === "light" ? { method: "selectionAsync" } : { method: "notificationAsync", type: kind };
  }
  if (platform.os === "android") {
    const api = typeof platform.version === "number" ? platform.version : Number.parseInt(platform.version, 10);
    const modern = Number.isFinite(api) && api >= ANDROID_CONFIRM_REJECT_API;
    const type: AndroidHapticType =
      kind === "light"
        ? "clock-tick"
        : kind === "success"
          ? modern
            ? "confirm"
            : "virtual-key"
          : kind === "error" && modern
            ? "reject"
            : "long-press";
    return { method: "performAndroidHapticsAsync", type };
  }
  // Web ou autre plateforme : aucun retour.
  return null;
}

/** Retours trop rapprochés ignorés : jamais de rafale de vibrations. */
export const THROTTLE = {
  /** Un retour léger est ignoré si un retour, quel qu'il soit, a eu lieu juste avant. */
  lightMs: 100,
  /** Deux notifications (succès, avertissement, erreur) sont séparées d'au moins ce délai. */
  notificationMs: 300,
  /** La même notification n'est pas répétée avant ce délai (ex. deux envois ratés de suite). */
  sameNotificationMs: 1000,
} as const;

/** Échecs consécutifs après lesquels les retours sont coupés pour la session. */
export const MAX_FAILURES = 3;

export interface Haptics {
  light(): void;
  success(): void;
  warning(): void;
  error(): void;
  /** Coupe ou rétablit les retours (préférence de l'application, à venir). */
  setEnabled(enabled: boolean): void;
  /** `false` si coupés par l'application ou après des échecs répétés. */
  isActive(): boolean;
}

export interface HapticsOptions {
  /** Module Expo ; `null` s'il est absent (les retours sont alors muets). */
  module: HapticsModule | null;
  platform: HapticsPlatform;
  now?: () => number;
}

export function createHaptics({ module, platform, now = Date.now }: HapticsOptions): Haptics {
  let enabled = true;
  let failures = 0;
  let lastAny = Number.NEGATIVE_INFINITY;
  let lastNotification = Number.NEGATIVE_INFINITY;
  const lastByKind: Partial<Record<HapticKind, number>> = {};

  const broken = () => failures >= MAX_FAILURES;

  const onFailure = () => {
    failures += 1;
  };

  const allowed = (kind: HapticKind, t: number) => {
    if (kind === "light") return t - lastAny >= THROTTLE.lightMs;
    if (t - lastNotification < THROTTLE.notificationMs) return false;
    return t - (lastByKind[kind] ?? Number.NEGATIVE_INFINITY) >= THROTTLE.sameNotificationMs;
  };

  const play = (kind: HapticKind) => {
    if (!enabled || !module || broken()) return;
    const call = hapticCall(kind, platform);
    if (!call) return;
    const t = now();
    if (!allowed(kind, t)) return;
    lastAny = t;
    lastByKind[kind] = t;
    if (kind !== "light") lastNotification = t;

    try {
      const pending =
        call.method === "selectionAsync"
          ? module.selectionAsync()
          : call.method === "notificationAsync"
            ? module.notificationAsync(call.type)
            : module.performAndroidHapticsAsync(call.type);
      // Lancé sans être attendu : l'action de l'utilisateur ne dépend jamais du retour.
      Promise.resolve(pending).then(
        () => {
          failures = 0;
        },
        onFailure
      );
    } catch {
      onFailure();
    }
  };

  return {
    light: () => play("light"),
    success: () => play("success"),
    warning: () => play("warning"),
    error: () => play("error"),
    setEnabled: (value) => {
      enabled = value;
    },
    isActive: () => enabled && !!module && !broken() && hapticCall("light", platform) !== null,
  };
}
