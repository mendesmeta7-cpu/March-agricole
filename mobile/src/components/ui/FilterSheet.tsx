import type { ReactNode } from "react";
import { Animated, StyleSheet, View } from "react-native";
import { Check, RotateCcw, SlidersHorizontal } from "lucide-react-native";

import { haptics } from "@/haptics";
import { useAnimatedToggle } from "@/hooks/useAnimatedToggle";
import { colors, forest, gray, radius, spacing, touchTarget } from "@/theme";
import { AppText } from "./AppText";
import { BottomSheet } from "./BottomSheet";
import { Button } from "./Button";
import { PressableScale } from "./PressableScale";

/** « 1 filtre actif », « 2 filtres actifs ». */
export function activeFiltersLabel(count: number): string {
  return count > 1 ? `${count} filtres actifs` : `${count} filtre actif`;
}

// ─── Bouton d'ouverture ───────────────────────────────────────────────────────

export interface FilterTriggerProps {
  onPress: () => void;
  /** Nombre de critères choisis (0 : aucun repère affiché). */
  activeCount: number;
  label?: string;
}

/** Bouton « Filtres » des listes, avec le nombre de critères actifs. */
export function FilterTrigger({ onPress, activeCount, label = "Filtres" }: FilterTriggerProps) {
  return (
    <PressableScale
      accessibilityRole="button"
      accessibilityLabel={activeCount > 0 ? `${label}, ${activeFiltersLabel(activeCount)}` : label}
      accessibilityHint="Ouvre le panneau des filtres"
      onPress={onPress}
      style={({ pressed }) => [styles.trigger, pressed ? styles.triggerPressed : null]}
    >
      <SlidersHorizontal size={18} color={colors.textSecondary} />
      <AppText variant="label" tone="secondary">
        {label}
      </AppText>
      {activeCount > 0 ? (
        <View style={styles.count}>
          <AppText variant="caption" weight="bold" style={styles.countText}>
            {activeCount}
          </AppText>
        </View>
      ) : null}
    </PressableScale>
  );
}

// ─── Groupe de choix ──────────────────────────────────────────────────────────

export interface FilterOption<V extends string> {
  value: V;
  label: string;
  /** Nombre d'éléments concernés, calculé par l'écran à partir des données lues. Absent : non affiché. */
  count?: number;
}

export interface FilterGroupProps<V extends string> {
  label: string;
  options: readonly FilterOption<V>[];
  value: V;
  onChange: (value: V) => void;
}

/**
 * Groupe de filtres à choix unique (tiroir de filtres du Web : titre en petites capitales, options
 * en lignes bordées, option choisie sur fond forest-50). Le choix s'applique immédiatement.
 */
export function FilterGroup<V extends string>({ label, options, value, onChange }: FilterGroupProps<V>) {
  return (
    <View style={styles.group}>
      <AppText variant="caption" weight="bold" tone="muted" style={styles.groupLabel}>
        {label}
      </AppText>
      <View accessibilityRole="radiogroup" accessibilityLabel={label} style={styles.options}>
        {options.map((option) => (
          <FilterOptionRow
            key={option.value}
            option={option}
            selected={option.value === value}
            onPress={() => {
              if (option.value !== value) haptics.light();
              onChange(option.value);
            }}
          />
        ))}
      </View>
    </View>
  );
}

function FilterOptionRow<V extends string>({
  option,
  selected,
  onPress,
}: {
  option: FilterOption<V>;
  selected: boolean;
  onPress: () => void;
}) {
  const check = useAnimatedToggle(selected);
  const countText = option.count !== undefined ? `, ${option.count}` : "";
  return (
    <PressableScale
      scaleTo={0.99}
      accessibilityRole="radio"
      accessibilityState={{ checked: selected }}
      accessibilityLabel={`${option.label}${countText}`}
      onPress={onPress}
      style={({ pressed }) => [
        styles.option,
        selected ? styles.optionSelected : pressed ? styles.optionPressed : null,
      ]}
    >
      <AppText
        variant="small"
        weight={selected ? "bold" : "semibold"}
        style={[styles.optionLabel, { color: selected ? forest[950] : gray[700] }]}
      >
        {option.label}
      </AppText>
      {option.count !== undefined ? (
        <AppText variant="caption" style={styles.optionCount}>
          {option.count}
        </AppText>
      ) : null}
      <Animated.View style={{ opacity: check, transform: [{ scale: check.interpolate({ inputRange: [0, 1], outputRange: [0.6, 1] }) }] }}>
        <Check size={18} color={forest[700]} />
      </Animated.View>
    </PressableScale>
  );
}

// ─── Feuille de filtres ───────────────────────────────────────────────────────

export interface FilterSheetProps {
  visible: boolean;
  onClose: () => void;
  title?: string;
  /** Nombre de critères choisis : « Réinitialiser les filtres » n'est actif que s'il y en a. */
  activeCount: number;
  onReset: () => void;
  /** Groupes de filtres (FilterGroup) ou autres commandes de filtre. */
  children: ReactNode;
}

/**
 * Feuille basse des filtres d'une liste. Comme sur le Web, chaque choix s'applique tout de suite :
 * la liste derrière la feuille est déjà à jour quand on la ferme.
 */
export function FilterSheet({ visible, onClose, title = "Filtres", activeCount, onReset, children }: FilterSheetProps) {
  return (
    <BottomSheet
      visible={visible}
      onClose={onClose}
      title={title}
      description={activeCount > 0 ? activeFiltersLabel(activeCount) : undefined}
      footer={
        <View style={styles.footerActions}>
          <Button label="Voir les résultats" fullWidth onPress={onClose} />
          <Button
            label="Réinitialiser les filtres"
            variant="outline"
            fullWidth
            disabled={activeCount === 0}
            leftIcon={<RotateCcw size={16} color={colors.textSecondary} />}
            onPress={onReset}
          />
        </View>
      }
    >
      {children}
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  trigger: {
    flexDirection: "row",
    alignItems: "center",
    alignSelf: "flex-start",
    gap: spacing.sm,
    minHeight: touchTarget,
    paddingHorizontal: spacing.lg,
    borderWidth: 1,
    borderColor: gray[300],
    borderRadius: radius.md,
    backgroundColor: colors.surface,
  },
  triggerPressed: { backgroundColor: gray[50] },
  count: {
    minWidth: 22,
    paddingHorizontal: 6,
    paddingVertical: 1,
    borderRadius: radius.full,
    backgroundColor: forest[100],
    alignItems: "center",
  },
  countText: { color: forest[900] },
  group: { gap: spacing.sm },
  groupLabel: { textTransform: "uppercase", letterSpacing: 0.8 },
  options: { gap: spacing.sm },
  option: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    minHeight: touchTarget,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderWidth: 1,
    borderColor: gray[200],
    borderRadius: radius.md,
    backgroundColor: colors.surface,
  },
  optionSelected: { backgroundColor: forest[50], borderColor: forest[500] },
  optionPressed: { backgroundColor: gray[50] },
  optionLabel: { flex: 1 },
  optionCount: { color: gray[400], fontVariant: ["tabular-nums"] },
  footerActions: { flex: 1, gap: spacing.sm },
});
