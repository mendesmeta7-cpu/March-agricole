import { useSyncExternalStore } from "react";

import type { MobileSpace } from "@/domain/auth";

/**
 * Aperçu de démonstration (lot M3, ADR-077 ; étendu à l'espace Société au lot M6.1, ADR-081).
 *
 * But unique : vérifier les écrans dans Expo Go tant que les données réelles ne sont pas branchées.
 * - Disponible seulement en mode développement (`__DEV__`) : absent d'une version publiée.
 * - Aucune session n'est créée : `useSession()` reste sans utilisateur. L'aperçu ouvre un seul
 *   espace à la fois, celui qui a été choisi (SpaceGuard), à côté de la session.
 * - Données de démonstration signalées partout (bandeau, noms, numéros « DEMO ») ; aucune écriture,
 *   aucun accès réseau, aucune logique métier simulée (voir demoServices.ts).
 * - Jamais avec une session réelle (D-21) : fermé dès qu'une session existe, impossible à rouvrir
 *   tant qu'elle dure.
 */
export const PREVIEW_AVAILABLE: boolean = __DEV__;

/** Espace ouvert par l'aperçu ; `null` hors aperçu. */
let active: MobileSpace | null = null;
const listeners = new Set<() => void>();

/**
 * Session réelle ouverte ou en cours de lecture (décision D-21 de la feuille de route d'intégration,
 * lot 4.2) : l'aperçu est alors fermé et ne peut plus s'ouvrir, pour qu'aucun écran ne mélange
 * démonstration et données réelles. Tenu à jour par SessionProvider à chaque état de la session.
 */
let realSession = false;

function emit() {
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function enterPreview(space: MobileSpace) {
  if (!PREVIEW_AVAILABLE || active) return;
  if (realSession) return; // D-21
  active = space;
  emit();
}

export function exitPreview() {
  if (!active) return;
  active = null;
  emit();
}

/** D-21 : appelé par SessionProvider ; une session réelle (ou en cours de lecture) ferme l'aperçu. */
export function setRealSessionPresent(present: boolean) {
  realSession = present;
  if (present) exitPreview();
}

/** Espace de l'aperçu, hors React (contrôles et tests) ; toujours `null` hors développement. */
export function getPreviewSpace(): MobileSpace | null {
  return PREVIEW_AVAILABLE ? active : null;
}

/** `true` pendant l'aperçu de démonstration (toujours `false` hors développement). */
export function usePreviewActive(): boolean {
  const value = useSyncExternalStore(subscribe, () => active !== null);
  return PREVIEW_AVAILABLE && value;
}

/** Espace ouvert par l'aperçu (toujours `null` hors développement). */
export function usePreviewSpace(): MobileSpace | null {
  const value = useSyncExternalStore(subscribe, () => active);
  return PREVIEW_AVAILABLE ? value : null;
}
