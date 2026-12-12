import type { ReactNode } from "react";
import { StyleSheet, View } from "react-native";

import { VALEUR_ABSENTE } from "@/lib/format";
import { spacing } from "@/theme";
import { AppText } from "./AppText";

export interface InfoRowProps {
  label: string;
  /** Valeur déjà mise en forme (lib/format). Absente : « — », jamais 0 ni une valeur inventée. */
  value: string | null | undefined;
  /** Icône décorative de 16 dp, ignorée par le lecteur d'écran. */
  icon?: ReactNode;
  /** Valeur mise en avant (montant total, quantité commandée). */
  emphasis?: boolean;
  /** `inline` : libellé à gauche, valeur à droite ; `stacked` : valeur sous le libellé (textes longs). */
  layout?: "inline" | "stacked";
}

/** Ligne « libellé : valeur » des cartes et des fiches, lue d'un seul tenant par le lecteur d'écran. */
export function InfoRow({ label, value, icon, emphasis = false, layout = "inline" }: InfoRowProps) {
  const shown = value && value.trim() ? value : VALEUR_ABSENTE;
  const stacked = layout === "stacked";

  return (
    <View accessible accessibilityLabel={`${label} : ${shown}`} style={stacked ? styles.stacked : styles.inline}>
      <View style={styles.labelBox}>
        {icon ? <View importantForAccessibility="no-hide-descendants">{icon}</View> : null}
        <AppText variant="small" tone="muted" style={stacked ? null : styles.label}>
          {label}
        </AppText>
      </View>
      <AppText
        variant={emphasis ? "label" : "small"}
        weight={emphasis ? "bold" : "medium"}
        align={stacked ? "left" : "right"}
        style={stacked ? null : styles.value}
      >
        {shown}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  inline: { flexDirection: "row", alignItems: "flex-start", justifyContent: "space-between", gap: spacing.md },
  stacked: { gap: 2 },
  labelBox: { flexDirection: "row", alignItems: "center", gap: spacing.xs + 2, flexShrink: 1 },
  label: { flexShrink: 1 },
  value: { flexShrink: 1, maxWidth: "60%" },
});
