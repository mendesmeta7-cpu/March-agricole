import { useEffect, useState } from "react";
import { AccessibilityInfo } from "react-native";

/**
 * Préférence « réduire les animations » du système (équivalent de prefers-reduced-motion du Web).
 *
 * Lue une seule fois au démarrage de l'application puis partagée : un composant monté ensuite
 * connaît la préférence dès son premier rendu, et aucune animation ne démarre pour être aussitôt
 * annulée. Les changements faits pendant l'utilisation sont suivis.
 */
let current = false;
const listeners = new Set<(value: boolean) => void>();

function publish(value: boolean) {
  if (value === current) return;
  current = value;
  listeners.forEach((listener) => listener(value));
}

AccessibilityInfo.isReduceMotionEnabled()
  .then(publish)
  .catch(() => {
    // Lecture impossible : on garde les animations, comme sans préférence déclarée.
  });
AccessibilityInfo.addEventListener("reduceMotionChanged", publish);

/** `true` si le système demande de réduire les animations. */
export function useReducedMotion(): boolean {
  const [reduced, setReduced] = useState(current);

  useEffect(() => {
    listeners.add(setReduced);
    setReduced(current);
    return () => {
      listeners.delete(setReduced);
    };
  }, []);

  return reduced;
}
