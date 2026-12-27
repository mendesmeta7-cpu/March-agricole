import { useEffect, useRef, useState, type ReactNode } from "react";
import { StyleSheet, View } from "react-native";
import { AlertTriangle, Info } from "lucide-react-native";

import { amber, colors, forest, iconSize, radius, spacing } from "@/theme";
import { AppText } from "./AppText";
import { BottomSheet } from "./BottomSheet";
import { Button } from "./Button";

export interface ConfirmOptions {
  /** Question posée, ex. « Refuser cette proposition ? ». */
  title: string;
  /** Ce qui va se passer. */
  message: string;
  /** Conséquence de l'action, mise en évidence (« La société sera informée… »). */
  consequence?: string;
  /** Nom de l'action réelle sur le bouton (« Refuser la proposition »), jamais « OK » ni « Oui ». */
  confirmLabel: string;
  cancelLabel?: string;
  /** `danger` : action irréversible ou qui retire quelque chose. */
  tone?: "default" | "danger";
  /** Rappel de l'élément concerné (prix, quantité, société). */
  details?: ReactNode;
}

interface PendingConfirm {
  options: ConfirmOptions;
  resolve: (confirmed: boolean) => void;
}

let open: ((pending: PendingConfirm) => void) | null = null;

/**
 * Demande une confirmation dans la feuille basse commune (ADR-110) et rend la réponse. Réservée aux
 * actions importantes ou irréversibles. Fermer la feuille (fond, Retour d'Android) vaut « non ».
 * Une demande déjà ouverte n'est jamais doublée : un double appui ne produit qu'une question.
 */
export function confirmAction(options: ConfirmOptions): Promise<boolean> {
  return new Promise((resolve) => {
    if (open) open({ options, resolve });
    else resolve(false);
  });
}

/** Emplacement unique des confirmations, posé à la racine. */
export function ConfirmHost() {
  const [pending, setPending] = useState<PendingConfirm | null>(null);
  /** Dernière question affichée : le texte reste en place pendant que la feuille se referme. */
  const [shown, setShown] = useState<ConfirmOptions | null>(null);
  const current = useRef<PendingConfirm | null>(null);

  useEffect(() => {
    open = (next) => {
      if (current.current) {
        next.resolve(false);
        return;
      }
      current.current = next;
      setShown(next.options);
      setPending(next);
    };
    return () => {
      open = null;
      current.current?.resolve(false);
      current.current = null;
    };
  }, []);

  const answer = (confirmed: boolean) => {
    const asked = current.current;
    if (!asked) return;
    current.current = null;
    setPending(null);
    asked.resolve(confirmed);
  };

  const danger = shown?.tone === "danger";
  return (
    <BottomSheet
      visible={pending !== null}
      onClose={() => answer(false)}
      title={shown?.title ?? ""}
      footer={
        <View style={styles.actions}>
          <Button
            label={shown?.confirmLabel ?? ""}
            variant={danger ? "danger" : "primary"}
            fullWidth
            onPress={() => answer(true)}
          />
          <Button label={shown?.cancelLabel ?? "Annuler"} variant="outline" fullWidth onPress={() => answer(false)} />
        </View>
      }
    >
      <AppText variant="body" tone="secondary">
        {shown?.message}
      </AppText>
      {shown?.details}
      {shown?.consequence ? (
        <View style={[styles.consequence, danger ? styles.consequenceDanger : null]}>
          {danger ? (
            <AlertTriangle size={iconSize.md} color={colors.warningIcon} />
          ) : (
            <Info size={iconSize.md} color={colors.primary} />
          )}
          <AppText variant="small" style={[styles.flex, { color: danger ? amber[900] : forest[900] }]}>
            {shown.consequence}
          </AppText>
        </View>
      ) : null}
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  actions: { flex: 1, gap: spacing.sm },
  consequence: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: spacing.sm,
    padding: spacing.md,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: forest[100],
    backgroundColor: forest[50],
  },
  consequenceDanger: { borderColor: colors.warningBorder, backgroundColor: colors.warningSoft },
});
