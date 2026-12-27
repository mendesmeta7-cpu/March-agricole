import { useState } from "react";
import { StyleSheet, View } from "react-native";
import { CalendarDays } from "lucide-react-native";

import { localToday, longDate } from "@/domain/calendar";
import { parseDateInput, toDateInput } from "@/domain/validation/demand";
import { colors, forest, gray, iconSize, radius, spacing, touchTarget } from "@/theme";
import { AppText } from "./AppText";
import { CalendarSheet } from "./CalendarSheet";
import { FieldFrame } from "./FieldFrame";
import { PressableScale } from "./PressableScale";

export interface DateFieldProps {
  label: string;
  required?: boolean;
  optional?: boolean;
  /** Date du brouillon au format JJ/MM/AAAA (« » : aucune) : les contrôles de saisie n'ont pas changé. */
  value: string;
  onChangeText: (text: string) => void;
  helper?: string;
  error?: string | null;
  /** Première et dernière dates permises, AAAA-MM-JJ : celles des règles du formulaire. */
  min?: string | null;
  max?: string | null;
  /** Aujourd'hui au sens du formulaire (date de la société, date UTC) ; par défaut celle du téléphone. */
  today?: string;
  placeholder?: string;
  disabled?: boolean;
}

/**
 * Champ de date (ADR-110) : la date choisie est écrite en toutes lettres (« 23 novembre 2026 »),
 * jamais coupée ; tout le champ ouvre le calendrier, avec un bouton visible à droite. Il remplace la
 * saisie « JJ/MM/AAAA » au clavier, qui reste possible depuis le calendrier.
 */
export function DateField({
  label,
  required,
  optional,
  value,
  onChangeText,
  helper,
  error,
  min,
  max,
  today = localToday(),
  placeholder = "Choisir une date",
  disabled = false,
}: DateFieldProps) {
  const [open, setOpen] = useState(false);
  const parsed = parseDateInput(value);
  const date = parsed.ok ? parsed.value : null;
  // Texte illisible (ancien brouillon) : affiché tel quel, jamais effacé sans l'utilisateur.
  const shown = date ? longDate(date) : value.trim();

  return (
    <FieldFrame label={label} required={required} optional={optional} error={error} helper={helper}>
      <PressableScale
        feedback="none"
        dimWhenDisabled
        accessibilityRole="button"
        accessibilityLabel={`${label} : ${shown || "aucune date choisie"}`}
        accessibilityHint={error ?? "Ouvre le calendrier"}
        accessibilityState={{ disabled, expanded: open }}
        disabled={disabled}
        onPress={() => setOpen(true)}
        style={({ pressed }) => [styles.field, error ? styles.fieldError : null, pressed ? styles.fieldPressed : null]}
      >
        <AppText variant="body" tone={shown ? "default" : "muted"} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8} style={styles.value}>
          {shown || placeholder}
        </AppText>
        <View style={styles.button}>
          <CalendarDays size={iconSize.lg} color={colors.primary} />
        </View>
      </PressableScale>
      <CalendarSheet
        visible={open}
        onClose={() => setOpen(false)}
        title={label}
        value={date}
        onSelect={(next) => onChangeText(toDateInput(next))}
        min={min}
        max={max}
        today={today}
        clearable={!required}
      />
    </FieldFrame>
  );
}

const styles = StyleSheet.create({
  field: {
    flexDirection: "row",
    alignItems: "stretch",
    minHeight: touchTarget,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    borderRadius: radius.md,
    backgroundColor: colors.surface,
    overflow: "hidden",
  },
  fieldError: { borderColor: colors.danger },
  fieldPressed: { backgroundColor: gray[50] },
  value: { flex: 1, minWidth: 0, alignSelf: "center", paddingHorizontal: spacing.md, fontVariant: ["tabular-nums"] },
  button: {
    width: touchTarget,
    alignItems: "center",
    justifyContent: "center",
    borderLeftWidth: 1,
    borderLeftColor: forest[100],
    backgroundColor: forest[50],
  },
});
