import { useCallback, useRef, useState } from "react";
import { usePreventRemove } from "expo-router";

import { confirmAction } from "@/components/ui/ConfirmHost";

export interface LeaveGuardTexts {
  title: string;
  message: string;
  /** Bouton qui abandonne la saisie. */
  confirmLabel: string;
  cancelLabel?: string;
}

export const LEAVE_EDIT_TEXTS: LeaveGuardTexts = {
  title: "Abandonner les modifications ?",
  message: "Vos modifications ne sont pas enregistrées et seront perdues.",
  confirmLabel: "Abandonner les modifications",
  cancelLabel: "Continuer la saisie",
};

/**
 * Garde de sortie d'un formulaire modifié : retour, geste ou lien demandent une confirmation avant de
 * perdre la saisie. Renvoie la fonction à appeler juste avant de quitter après un envoi réussi.
 *
 * @param dirty le formulaire a été modifié.
 * @param onLeave remet le formulaire à l'état « non modifié » avant de sortir.
 */
export function useLeaveGuard(dirty: boolean, onLeave: () => void, texts: LeaveGuardTexts): () => void {
  const asking = useRef(false);
  const disable = usePreventRemove(dirty, ({ repeat }) => {
    if (asking.current) return;
    asking.current = true;
    void confirmAction({
      title: texts.title,
      message: texts.message,
      confirmLabel: texts.confirmLabel,
      cancelLabel: texts.cancelLabel ?? "Continuer la saisie",
      tone: "danger",
    }).then((leave) => {
      asking.current = false;
      if (!leave) return;
      onLeave();
      repeat();
    });
  });
  return useCallback(() => {
    onLeave();
    disable();
  }, [disable, onLeave]);
}

/**
 * État « modifié » d'un formulaire et sa garde de sortie : `touch()` à chaque changement de champ,
 * `release()` juste avant de quitter après un envoi réussi. La saisie n'est jamais perdue sans question.
 *
 * @param enabled faux quand un retour ne quitte pas l'écran (étape précédente d'un assistant).
 */
export function useDirtyForm(texts: LeaveGuardTexts, enabled = true): { dirty: boolean; touch: () => void; release: () => void } {
  const [dirty, setDirty] = useState(false);
  const clean = useCallback(() => setDirty(false), []);
  const touch = useCallback(() => setDirty(true), []);
  const release = useLeaveGuard(dirty && enabled, clean, texts);
  return { dirty, touch, release };
}

/**
 * Formulaire à étapes : le retour (en-tête, geste, bouton d'Android) revient à l'étape précédente au lieu
 * de quitter l'écran. Renvoie la fonction à appeler avant de quitter après un envoi réussi.
 */
export function useStepBack(active: boolean, onBack: () => void): () => void {
  return usePreventRemove(active, () => onBack());
}
