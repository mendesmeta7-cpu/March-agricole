import { createContext, useContext, useEffect, type RefObject } from "react";
import type { ViewInstance } from "react-native";

/** Champ d'un formulaire, connu de son écran pour pouvoir être amené à la vue. */
export interface RegisteredField {
  view: RefObject<ViewInstance | null>;
  hasError: boolean;
}

export interface FormContextValue {
  register: (field: RegisteredField) => () => void;
}

/** Fourni par FormScreen ; hors d'un formulaire (filtres, feuille basse), les champs fonctionnent sans lui. */
export const FormContext = createContext<FormContextValue | null>(null);

/** Déclare un champ et son état d'erreur au formulaire qui le contient. */
export function useFieldError(view: RefObject<ViewInstance | null>, hasError: boolean) {
  const form = useContext(FormContext);
  useEffect(() => form?.register({ view, hasError }), [form, view, hasError]);
}
