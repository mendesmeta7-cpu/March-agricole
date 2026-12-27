import { forwardRef } from "react";
import type { TextInputInstance } from "react-native";

import { cleanNumberInput, numberPreview } from "@/lib/numberInput";
import { TextField, type TextFieldProps } from "./TextField";

export interface NumberFieldProps extends Omit<TextFieldProps, "keyboardType" | "inputMode" | "multiline" | "revealable"> {
  value: string;
  onChangeText: (text: string) => void;
  /** Unité (« kg ») ou devise (« CDF ») : rappelée dans le champ et dans la lecture du nombre. */
  suffix?: string;
  /** Unité employée dans la lecture du nombre seulement, quand le libellé la porte déjà. */
  unit?: string;
  /** Lecture propre à l'écran (total calculé…) ; sinon, le nombre avec ses milliers dès 1 000. */
  preview?: string | null;
}

/**
 * Quantité ou prix : clavier numérique avec virgule, caractères parasites ignorés, deux décimales au
 * plus (pas de 0,01 du Web). À partir de 1 000, le nombre est relu sous le champ avec ses milliers
 * (« 1 250 000 CDF ») : un zéro de trop se voit tout de suite. Le texte gardé reste celui de
 * l'utilisateur ; les contrôles de saisie sont inchangés.
 */
export const NumberField = forwardRef<TextInputInstance, NumberFieldProps>(function NumberField(
  { value, onChangeText, suffix, unit, preview, ...rest },
  ref
) {
  return (
    <TextField
      ref={ref}
      {...rest}
      value={value}
      onChangeText={(text) => onChangeText(cleanNumberInput(text))}
      keyboardType="decimal-pad"
      suffix={suffix}
      preview={preview === undefined ? numberPreview(value, unit ?? suffix) : preview}
    />
  );
});
