import { memo, useEffect, useState } from "react";
import { StyleSheet, View } from "react-native";
import { CalendarDays, ChevronDown, ChevronLeft, ChevronRight, Keyboard as KeyboardIcon } from "lucide-react-native";

import {
  CALENDAR_MONTHS,
  CALENDAR_MONTHS_SHORT,
  WEEKDAYS,
  addMonths,
  fullDate,
  initialMonth,
  isDateAllowed,
  isMonthAllowed,
  isYearAllowed,
  longDate,
  maskDateInput,
  monthTitle,
  monthWeeks,
  parseIsoDate,
  type YearMonth,
} from "@/domain/calendar";
import { parseDateInput, toDateInput } from "@/domain/validation/demand";
import { haptics } from "@/haptics";
import { colors, forest, gray, iconSize, radius, spacing, touchTarget } from "@/theme";
import { AppText } from "./AppText";
import { BottomSheet } from "./BottomSheet";
import { Button } from "./Button";
import { PressableScale } from "./PressableScale";
import { TextField } from "./TextField";

export interface CalendarSheetProps {
  visible: boolean;
  onClose: () => void;
  /** Nom du champ, repris en titre (« Date limite de commande »). */
  title: string;
  /** Date choisie, AAAA-MM-JJ ; null : aucune. */
  value: string | null;
  onSelect: (value: string | null) => void;
  min?: string | null;
  max?: string | null;
  /** Aujourd'hui, AAAA-MM-JJ : entouré dans la grille. */
  today: string;
  /** Champ facultatif : « Effacer la date » est proposé. */
  clearable?: boolean;
}

type Mode = "days" | "months" | "typing";

/** Hauteur d'une ligne de jours. La grille garde toujours six lignes : la feuille ne saute pas d'un mois à l'autre. */
const ROW_HEIGHT = 44;
const ROWS = 6;

/**
 * Calendrier de Radiza (ADR-110), dans la feuille basse commune : jour, mois et année se choisissent
 * d'un appui ; la date choisie est rappelée en toutes lettres et confirmée par un bouton qui la nomme.
 * Les jours hors des bornes du champ sont grisés. La saisie au clavier reste possible, avec des
 * barres qui se placent seules.
 *
 * Écrit en JavaScript, sans module natif : il fonctionne aussi dans Expo Go.
 */
export function CalendarSheet({ visible, onClose, title, value, onSelect, min, max, today, clearable }: CalendarSheetProps) {
  const [mode, setMode] = useState<Mode>("days");
  const [month, setMonth] = useState<YearMonth>(() => initialMonth(value, today, min, max));
  const [picked, setPicked] = useState<string | null>(value);
  const [typed, setTyped] = useState("");
  const [typedError, setTypedError] = useState<string | null>(null);

  // Chaque ouverture repart de la date du champ.
  useEffect(() => {
    if (!visible) return;
    setMode("days");
    setMonth(initialMonth(value, today, min, max));
    setPicked(value);
    setTyped(toDateInput(value));
    setTypedError(null);
  }, [visible]); // eslint-disable-line react-hooks/exhaustive-deps

  const previous = addMonths(month, -1);
  const next = addMonths(month, 1);

  const type = (text: string) => {
    const masked = maskDateInput(text, typed);
    setTyped(masked);
    setTypedError(null);
    const parsed = parseDateInput(masked);
    if (masked.length === 10 && parsed.ok && parsed.value && isDateAllowed(parsed.value, min, max)) {
      setPicked(parsed.value);
      const chosen = parseIsoDate(parsed.value);
      if (chosen) setMonth({ year: chosen.year, month: chosen.month });
    } else {
      setPicked(null);
    }
  };

  const confirm = () => {
    if (mode === "typing" && !picked) {
      const parsed = parseDateInput(typed);
      setTypedError(
        parsed.ok && parsed.value
          ? boundsMessage(min, max)
          : "Date incomplète ou inexistante. Exemple : 05/12/2026."
      );
      return;
    }
    if (!picked) return;
    onSelect(picked);
    onClose();
  };

  return (
    <BottomSheet
      visible={visible}
      onClose={onClose}
      title={title}
      footer={
        <View style={styles.footer}>
          <Button
            label={picked ? `Choisir le ${longDate(picked)}` : "Choisir une date"}
            fullWidth
            disabled={!picked && mode !== "typing"}
            onPress={confirm}
          />
          {clearable && value ? (
            <Button
              label="Effacer la date"
              variant="ghost"
              fullWidth
              onPress={() => {
                onSelect(null);
                onClose();
              }}
            />
          ) : null}
        </View>
      }
    >
      <View style={styles.summary}>
        <AppText variant="small" weight="semibold" tone={picked ? "primary" : "muted"} style={styles.flex}>
          {picked ? fullDate(picked) : "Aucune date choisie"}
        </AppText>
        <PressableScale
          feedback="opacity"
          accessibilityRole="button"
          accessibilityLabel={mode === "typing" ? "Revenir au calendrier" : "Saisir la date au clavier"}
          onPress={() => setMode(mode === "typing" ? "days" : "typing")}
          hitSlop={4}
          style={styles.switch}
        >
          {mode === "typing" ? (
            <CalendarDays size={iconSize.md} color={colors.primary} />
          ) : (
            <KeyboardIcon size={iconSize.md} color={colors.primary} />
          )}
          <AppText variant="small" weight="semibold" tone="primary">
            {mode === "typing" ? "Calendrier" : "Saisir"}
          </AppText>
        </PressableScale>
      </View>

      {mode === "typing" ? (
        <TextField
          label="Date"
          placeholder="JJ/MM/AAAA"
          keyboardType="number-pad"
          maxLength={10}
          autoFocus
          value={typed}
          onChangeText={type}
          error={typedError}
          helper="Tapez seulement les chiffres : les barres se placent seules."
          returnKeyType="done"
          onSubmitEditing={confirm}
          style={styles.typed}
        />
      ) : (
        <View style={styles.calendar}>
          <View style={styles.nav}>
            <NavButton
              direction="previous"
              label={mode === "months" ? `Année ${month.year - 1}` : `Mois précédent, ${monthTitle(previous)}`}
              disabled={mode === "months" ? !isYearAllowed(month.year - 1, min, max) : !isMonthAllowed(previous, min, max)}
              onPress={() => setMonth(mode === "months" ? { ...month, year: month.year - 1 } : previous)}
            />
            <PressableScale
              feedback="opacity"
              accessibilityRole="button"
              accessibilityLabel={
                mode === "months" ? `${month.year}, revenir aux jours` : `${monthTitle(month)}, choisir le mois et l'année`
              }
              onPress={() => setMode(mode === "months" ? "days" : "months")}
              style={styles.navTitle}
            >
              <AppText variant="body" weight="bold" style={styles.monthName}>
                {mode === "months" ? String(month.year) : monthTitle(month)}
              </AppText>
              <ChevronDown size={iconSize.md} color={colors.primary} />
            </PressableScale>
            <NavButton
              direction="next"
              label={mode === "months" ? `Année ${month.year + 1}` : `Mois suivant, ${monthTitle(next)}`}
              disabled={mode === "months" ? !isYearAllowed(month.year + 1, min, max) : !isMonthAllowed(next, min, max)}
              onPress={() => setMonth(mode === "months" ? { ...month, year: month.year + 1 } : next)}
            />
          </View>

          {mode === "months" ? (
            <View style={styles.months}>
              {CALENDAR_MONTHS_SHORT.map((label, index) => {
                const candidate = { year: month.year, month: index + 1 };
                const allowed = isMonthAllowed(candidate, min, max);
                const selected = candidate.month === month.month;
                return (
                  <PressableScale
                    key={label}
                    accessibilityRole="button"
                    accessibilityLabel={`${CALENDAR_MONTHS[index]} ${month.year}`}
                    accessibilityState={{ selected, disabled: !allowed }}
                    disabled={!allowed}
                    onPress={() => {
                      setMonth(candidate);
                      setMode("days");
                    }}
                    style={[styles.month, selected ? styles.monthSelected : null]}
                  >
                    <AppText
                      variant="small"
                      weight={selected ? "bold" : "medium"}
                      style={{ color: allowed ? (selected ? forest[900] : colors.text) : gray[300] }}
                    >
                      {label}
                    </AppText>
                  </PressableScale>
                );
              })}
            </View>
          ) : (
            <View>
              <View style={styles.week} importantForAccessibility="no-hide-descendants">
                {WEEKDAYS.map((day) => (
                  <View key={day.long} style={styles.weekday}>
                    <AppText variant="caption" weight="semibold" tone="muted" maxFontSizeMultiplier={1.2}>
                      {day.short}
                    </AppText>
                  </View>
                ))}
              </View>
              <View style={styles.grid}>
                {monthWeeks(month).map((week, row) => (
                  <View key={row} style={styles.week}>
                    {week.map((date, column) =>
                      date ? (
                        <Day
                          key={date}
                          date={date}
                          selected={date === picked}
                          isToday={date === today}
                          disabled={!isDateAllowed(date, min, max)}
                          onPick={setPicked}
                        />
                      ) : (
                        <View key={`${row}-${column}`} style={styles.day} />
                      )
                    )}
                  </View>
                ))}
              </View>
            </View>
          )}
        </View>
      )}
    </BottomSheet>
  );
}

function boundsMessage(min?: string | null, max?: string | null): string {
  if (min && max) return `Choisissez une date entre le ${longDate(min)} et le ${longDate(max)}.`;
  if (min) return `Choisissez une date à partir du ${longDate(min)}.`;
  return `Choisissez une date jusqu'au ${longDate(max)}.`;
}

function NavButton({
  direction,
  label,
  disabled,
  onPress,
}: {
  direction: "previous" | "next";
  label: string;
  disabled: boolean;
  onPress: () => void;
}) {
  const Icon = direction === "previous" ? ChevronLeft : ChevronRight;
  return (
    <PressableScale
      feedback="opacity"
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled }}
      disabled={disabled}
      dimWhenDisabled
      onPress={onPress}
      style={styles.navButton}
    >
      <Icon size={iconSize.xl} color={colors.text} />
    </PressableScale>
  );
}

const Day = memo(function Day({
  date,
  selected,
  isToday,
  disabled,
  onPick,
}: {
  date: string;
  selected: boolean;
  isToday: boolean;
  disabled: boolean;
  onPick: (date: string) => void;
}) {
  return (
    <PressableScale
      feedback="opacity"
      accessibilityRole="button"
      accessibilityLabel={`${fullDate(date)}${isToday ? ", aujourd'hui" : ""}`}
      accessibilityState={{ selected, disabled }}
      disabled={disabled}
      onPress={() => {
        if (!selected) haptics.light();
        onPick(date);
      }}
      style={styles.day}
    >
      <View style={[styles.dayDisc, isToday ? styles.dayToday : null, selected ? styles.daySelected : null]}>
        <AppText
          variant="small"
          weight={selected || isToday ? "bold" : "medium"}
          maxFontSizeMultiplier={1.2}
          style={[
            styles.dayText,
            { color: disabled ? gray[300] : selected ? colors.onPrimary : isToday ? forest[800] : colors.text },
          ]}
        >
          {Number(date.slice(8))}
        </AppText>
      </View>
    </PressableScale>
  );
});

const DISC = 36;

const styles = StyleSheet.create({
  flex: { flex: 1 },
  footer: { flex: 1, gap: spacing.xs },
  summary: { flexDirection: "row", alignItems: "center", gap: spacing.sm, marginTop: -spacing.sm, minHeight: 40 },
  switch: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.xs + 2,
    minHeight: 40,
    paddingHorizontal: spacing.md,
    borderRadius: radius.md,
    backgroundColor: colors.primarySoft,
  },
  typed: { fontVariant: ["tabular-nums"], letterSpacing: 1 },
  calendar: { gap: spacing.xs, marginTop: -spacing.sm },
  nav: { flexDirection: "row", alignItems: "center" },
  navButton: { width: touchTarget, height: touchTarget, alignItems: "center", justifyContent: "center" },
  navTitle: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: spacing.xs,
    minHeight: touchTarget,
  },
  monthName: { textTransform: "capitalize" },
  months: { flexDirection: "row", flexWrap: "wrap", gap: spacing.sm, minHeight: ROW_HEIGHT * ROWS },
  month: {
    flexGrow: 1,
    flexBasis: "30%",
    minHeight: touchTarget,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
  },
  monthSelected: { borderColor: forest[500], backgroundColor: forest[50] },
  grid: { minHeight: ROW_HEIGHT * ROWS },
  week: { flexDirection: "row" },
  weekday: { flex: 1, height: 24, alignItems: "center", justifyContent: "center" },
  day: { flex: 1, height: ROW_HEIGHT, alignItems: "center", justifyContent: "center" },
  dayDisc: { width: DISC, height: DISC, borderRadius: radius.full, alignItems: "center", justifyContent: "center" },
  dayToday: { borderWidth: 1.5, borderColor: forest[500] },
  daySelected: { backgroundColor: colors.primary, borderColor: colors.primary },
  dayText: { fontVariant: ["tabular-nums"] },
});
