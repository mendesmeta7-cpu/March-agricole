import { useEffect, useState, type RefObject } from "react";
import { Keyboard, Platform, type KeyboardEvent } from "react-native";

/** Conteneur mesurable dans la fenêtre (View). */
interface Measurable {
  measureInWindow: (callback: (x: number, y: number, width: number, height: number) => void) => void;
}

export interface KeyboardOverlap {
  /** Hauteur du conteneur recouverte par le clavier, à laisser libre en bas. 0 si rien n'est recouvert. */
  overlap: number;
  visible: boolean;
}

const HIDDEN: KeyboardOverlap = { overlap: 0, visible: false };

/**
 * Place prise par le clavier sur un conteneur (ADR-110). Depuis l'affichage bord à bord d'Android,
 * le clavier se pose sur l'application sans la réduire : sans cette mesure, il cachait le champ en
 * cours de saisie et les boutons du bas.
 *
 * La hauteur recouverte est mesurée (bas du conteneur moins haut du clavier), pas supposée : si le
 * système a déjà réduit la fenêtre, elle vaut 0 et rien n'est compensé deux fois.
 */
export function useKeyboardOverlap(container: RefObject<Measurable | null>, enabled = true): KeyboardOverlap {
  const [state, setState] = useState(HIDDEN);

  useEffect(() => {
    if (!enabled) {
      setState(HIDDEN);
      return;
    }
    const onShow = (event: KeyboardEvent) => {
      const top = event.endCoordinates.screenY;
      const view = container.current;
      if (!view) return;
      view.measureInWindow((_x, y, _width, height) => {
        const overlap = Number.isFinite(y + height) ? Math.max(0, Math.round(y + height - top)) : 0;
        setState((s) => (s.visible && s.overlap === overlap ? s : { overlap, visible: true }));
      });
    };
    const onHide = () => setState(HIDDEN);
    const ios = Platform.OS === "ios";
    const show = Keyboard.addListener(ios ? "keyboardWillShow" : "keyboardDidShow", onShow);
    const hide = Keyboard.addListener(ios ? "keyboardWillHide" : "keyboardDidHide", onHide);
    return () => {
      show.remove();
      hide.remove();
    };
  }, [container, enabled]);

  return state;
}
