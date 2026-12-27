import { useCallback, useEffect, useMemo, useRef, type ReactNode, type RefObject } from "react";
import {
  ScrollView,
  StyleSheet,
  TextInput,
  View,
  type ScrollViewInstance,
  type ViewInstance,
  type ScrollViewProps,
} from "react-native";

import { useKeyboardOverlap } from "@/hooks/useKeyboardOverlap";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import { spacing } from "@/theme";
import { FormContext, type FormContextValue, type RegisteredField } from "./FormContext";

export interface KeyboardAwareScrollProps extends ScrollViewProps {
  children: ReactNode;
  scrollRef?: RefObject<ScrollViewInstance | null>;
  /** Zone fixée sous le contenu ; reçoit `true` clavier ouvert, pour se réduire à l'essentiel. */
  footer?: (keyboardOpen: boolean) => ReactNode;
  /** Augmenté à chaque envoi refusé : le premier champ en erreur est amené à l'écran. */
  errorKey?: number;
}

/** Place laissée autour d'un champ amené à l'écran : son libellé au-dessus, son aide au-dessous. */
const MARGIN_TOP = spacing.xl;
const MARGIN_BOTTOM = spacing.xxl + spacing.lg;

interface Measurable {
  measureInWindow: (callback: (x: number, y: number, width: number, height: number) => void) => void;
}

/**
 * Contenu défilant qui garde visible le champ en cours de saisie (ADR-110) : la zone se réduit à la
 * place laissée par le clavier, le champ actif est remonté avec son aide ou son erreur, et les
 * boutons du bas restent au-dessus du clavier. Après un envoi refusé, le premier champ à corriger est
 * ramené à l'écran : la saisie reste intacte, l'erreur n'est jamais hors de vue.
 */
export function KeyboardAwareScroll({
  children,
  scrollRef,
  footer,
  errorKey = 0,
  onScroll,
  ...rest
}: KeyboardAwareScrollProps) {
  const reduced = useReducedMotion();
  const container = useRef<ViewInstance>(null);
  const viewport = useRef<ViewInstance>(null);
  const ownScroll = useRef<ScrollViewInstance>(null);
  const scroll = scrollRef ?? ownScroll;
  const offset = useRef(0);
  const fields = useRef(new Set<RegisteredField>());
  const { overlap, visible } = useKeyboardOverlap(container);

  const form = useMemo<FormContextValue>(
    () => ({
      register: (field) => {
        fields.current.add(field);
        return () => {
          fields.current.delete(field);
        };
      },
    }),
    []
  );

  const reveal = useCallback(
    (view: Measurable) => {
      viewport.current?.measureInWindow((_vx, top, _vw, height) => {
        view.measureInWindow((_x, y, _width, viewHeight) => {
          const from = top + MARGIN_TOP;
          const to = top + height - MARGIN_BOTTOM;
          const below = y + viewHeight - to;
          // Un champ plus haut que la place libre (texte long) est aligné par le haut.
          const delta = y < from ? y - from : below > 0 ? Math.min(below, y - from) : 0;
          if (Math.abs(delta) < 1) return;
          scroll.current?.scrollTo({ y: Math.max(0, offset.current + delta), animated: !reduced });
        });
      });
    },
    [reduced, scroll]
  );

  // Clavier ouvert (ou dont la hauteur change) : le champ actif reste entier au-dessus de lui.
  useEffect(() => {
    if (!visible) return;
    const frame = requestAnimationFrame(() => {
      const input = TextInput.State.currentlyFocusedInput() as Measurable | null;
      if (input) reveal(input);
    });
    return () => cancelAnimationFrame(frame);
  }, [visible, overlap, reveal]);

  // Envoi refusé : premier champ en erreur, de haut en bas.
  useEffect(() => {
    if (errorKey === 0) return;
    const frame = requestAnimationFrame(() => {
      const failed = [...fields.current].filter((f) => f.hasError && f.view.current);
      let remaining = failed.length;
      let first: { y: number; view: ViewInstance } | null = null;
      for (const field of failed) {
        const view = field.view.current;
        if (!view) continue;
        view.measureInWindow((_x, y) => {
          if (!first || y < first.y) first = { y, view };
          remaining -= 1;
          if (remaining === 0 && first) reveal(first.view);
        });
      }
    });
    return () => cancelAnimationFrame(frame);
  }, [errorKey, reveal]);

  return (
    <FormContext.Provider value={form}>
      <View ref={container} collapsable={false} style={[styles.fill, { paddingBottom: overlap }]}>
        <View ref={viewport} collapsable={false} style={styles.fill}>
          <ScrollView
            ref={scroll}
            keyboardShouldPersistTaps="handled"
            scrollEventThrottle={32}
            onScroll={(event) => {
              offset.current = event.nativeEvent.contentOffset.y;
              onScroll?.(event);
            }}
            {...rest}
          >
            {children}
          </ScrollView>
        </View>
        {footer?.(visible)}
      </View>
    </FormContext.Provider>
  );
}

const styles = StyleSheet.create({ fill: { flex: 1 } });
