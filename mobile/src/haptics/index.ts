/**
 * Point d'accès unique aux retours haptiques (ADR-075). Seul ce fichier importe `expo-haptics` :
 * les écrans et composants appellent `haptics.light()`, `success()`, `warning()` ou `error()`.
 * Voir core.ts pour la correspondance avec les appels Expo et les règles (discrétion, réglages du
 * téléphone, jamais bloquant).
 */
import * as ExpoHaptics from "expo-haptics";
import { Platform } from "react-native";

import { createHaptics, type HapticsModule } from "./core";

/**
 * Les énumérations d'expo-haptics sont des chaînes (« success », « confirm »…) : le noyau emploie
 * ces mêmes valeurs en clair, vérifiées contre le paquet installé par tests/haptics.test.mjs.
 */
const expoModule = ExpoHaptics as unknown as HapticsModule;

export const haptics = createHaptics({
  module: expoModule,
  platform: { os: Platform.OS, version: Platform.Version },
});

export type { Haptics, HapticKind } from "./core";
