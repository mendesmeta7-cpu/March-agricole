import { useRef, type ReactNode } from "react";
import { StyleSheet, View, type ViewInstance } from "react-native";

import { spacing } from "@/theme";
import { AppText } from "./AppText";
import { useFieldError } from "./FormContext";

export interface FieldFrameProps {
  label: string;
  required?: boolean;
  /** Affiche « (optionnel) » après le libellé, comme FormField du Web. */
  optional?: boolean;
  error?: string | null;
  helper?: string;
  /** Lecture de la valeur saisie (« 1 250 000 CDF »), sous le champ. */
  preview?: string | null;
  children: ReactNode;
}

/**
 * Cadre commun à tous les champs (texte, nombre, date, liste) : libellé toujours visible au-dessus,
 * astérisque ou « (optionnel) », puis l'erreur à la place de l'aide. Dans un formulaire
 * (FormScreen), un champ en erreur est amené à l'écran après un envoi refusé.
 */
export function FieldFrame({ label, required, optional, error, helper, preview, children }: FieldFrameProps) {
  const frame = useRef<ViewInstance>(null);
  useFieldError(frame, Boolean(error));

  return (
    <View ref={frame} collapsable={false} style={styles.wrapper}>
      <AppText variant="label" tone="secondary">
        {label}
        {required ? <AppText variant="label" tone="danger"> *</AppText> : null}
        {optional ? (
          <AppText variant="caption" tone="muted" weight="regular">
            {"  "}(optionnel)
          </AppText>
        ) : null}
      </AppText>
      {children}
      {error ? (
        <AppText variant="small" tone="danger" accessibilityLiveRegion="polite">
          {error}
        </AppText>
      ) : helper ? (
        <AppText variant="small" tone="muted">
          {helper}
        </AppText>
      ) : null}
      {preview && !error ? (
        <AppText variant="small" weight="semibold" tone="primary" style={styles.preview}>
          {preview}
        </AppText>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: { gap: spacing.xs + 2 },
  preview: { fontVariant: ["tabular-nums"] },
});
