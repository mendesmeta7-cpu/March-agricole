import { ScrollView, StyleSheet, View } from "react-native";
import { Check, RotateCcw, SlidersHorizontal, X } from "lucide-react-native";

import { haptics } from "@/haptics";
import { colors, forest, gray, iconSize, radius, spacing, touchTarget } from "@/theme";
import type { ActiveFilter } from "./ActiveFilters";
import { AppText } from "./AppText";
import { activeFiltersLabel } from "./FilterSheet";
import { PressableScale } from "./PressableScale";

export interface FilterBarChip<V extends string> {
  value: V;
  label: string;
  /** Légende sous le libellé, ex. « exprimées par les revendeurs » (NAV-06). */
  hint?: string;
  /** Nombre d'éléments concernés ; absent tant que la donnée n'est pas lue (jamais un faux zéro). */
  count?: number;
}

/** Filtre fréquent qui s'ajoute aux autres (« Avec propositions »), posé après les pastilles. */
export interface FilterBarToggle {
  key: string;
  label: string;
  active: boolean;
  onToggle: () => void;
}

export interface FilterBarProps<V extends string> {
  /** Nom du groupe de pastilles annoncé par le lecteur d'écran (« Statut des commandes »). */
  label: string;
  chips: readonly FilterBarChip<V>[];
  selected: V;
  onSelect: (value: V) => void;
  toggles?: readonly FilterBarToggle[];
  /** Ouvre le panneau de tous les filtres. */
  onOpenFilters?: () => void;
  /** Critères actifs, chacun retirable d'un geste. */
  active: readonly ActiveFilter[];
  onReset: () => void;
  /** Une recherche est en cours : « Réinitialiser » l'efface aussi. */
  searching?: boolean;
  /** « 3 commandes sur 12 » (lib/resultCount) ; null tant que la liste n'est pas lue. */
  result: string | null;
}

/**
 * Barre de filtres des listes (ADR-110), toujours visible : elle reste en haut quand la liste défile
 * (DataList, `bar`). À gauche, « Filtres » ouvre le panneau complet et porte le nombre de critères
 * actifs ; à droite, les filtres fréquents en pastilles défilantes. Dessous, le nombre de résultats,
 * chaque critère actif avec sa croix, puis « Réinitialiser ».
 */
export function FilterBar<V extends string>({
  label,
  chips,
  selected,
  onSelect,
  toggles = [],
  onOpenFilters,
  active,
  onReset,
  searching = false,
  result,
}: FilterBarProps<V>) {
  const canReset = active.length > 0 || searching;

  return (
    <View style={styles.bar}>
      <View style={styles.row}>
        {onOpenFilters ? (
          <PressableScale
            accessibilityRole="button"
            accessibilityLabel={active.length > 0 ? `Filtres, ${activeFiltersLabel(active.length)}` : "Filtres"}
            accessibilityHint="Ouvre le panneau de tous les filtres"
            onPress={onOpenFilters}
            style={({ pressed }) => [
              styles.trigger,
              active.length > 0 ? styles.triggerActive : null,
              pressed ? styles.pressed : null,
            ]}
          >
            <SlidersHorizontal size={iconSize.md} color={active.length > 0 ? forest[800] : colors.textSecondary} />
            <AppText variant="small" weight="semibold" style={{ color: active.length > 0 ? forest[900] : gray[700] }}>
              Filtres
            </AppText>
            {active.length > 0 ? (
              <View style={styles.triggerCount}>
                <AppText variant="caption" weight="bold" style={styles.triggerCountText}>
                  {active.length}
                </AppText>
              </View>
            ) : null}
          </PressableScale>
        ) : null}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          style={styles.scroll}
          contentContainerStyle={styles.chips}
          accessibilityRole="tablist"
          accessibilityLabel={label}
        >
          {chips.map((chip) => {
            const isSelected = chip.value === selected;
            const color = isSelected ? colors.onPrimary : gray[700];
            const name = chip.hint ? `${chip.label} ${chip.hint}` : chip.label;
            return (
              <PressableScale
                key={chip.value}
                scaleTo={0.96}
                accessibilityRole="tab"
                accessibilityLabel={chip.count !== undefined ? `${name}, ${chip.count}` : name}
                accessibilityState={{ selected: isSelected }}
                hitSlop={{ top: 4, bottom: 4 }}
                onPress={() => {
                  if (!isSelected) haptics.light();
                  onSelect(chip.value);
                }}
                style={[styles.chip, isSelected ? styles.chipSelected : null]}
              >
                <View>
                  <AppText variant="small" weight={isSelected ? "bold" : "medium"} style={{ color }}>
                    {chip.label}
                  </AppText>
                  {chip.hint ? (
                    <AppText variant="caption" style={{ color }}>
                      {chip.hint}
                    </AppText>
                  ) : null}
                </View>
                {chip.count !== undefined ? (
                  <View style={[styles.count, isSelected ? styles.countSelected : null]}>
                    <AppText
                      variant="caption"
                      weight="bold"
                      style={[styles.tabular, { color: isSelected ? forest[900] : gray[600] }]}
                    >
                      {chip.count}
                    </AppText>
                  </View>
                ) : null}
              </PressableScale>
            );
          })}
          {toggles.map((toggle) => (
            <PressableScale
              key={toggle.key}
              scaleTo={0.96}
              accessibilityRole="switch"
              accessibilityLabel={toggle.label}
              accessibilityState={{ checked: toggle.active }}
              hitSlop={{ top: 4, bottom: 4 }}
              onPress={toggle.onToggle}
              style={[styles.chip, toggle.active ? styles.toggleActive : null]}
            >
              {toggle.active ? <Check size={iconSize.sm} color={forest[800]} /> : null}
              <AppText
                variant="small"
                weight={toggle.active ? "bold" : "medium"}
                style={{ color: toggle.active ? forest[900] : gray[700] }}
              >
                {toggle.label}
              </AppText>
            </PressableScale>
          ))}
        </ScrollView>
      </View>

      {result !== null || canReset ? (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          style={styles.scroll}
          contentContainerStyle={styles.summary}
        >
          {result !== null ? (
            <AppText variant="small" weight="semibold" tone="secondary" accessibilityLiveRegion="polite" style={styles.tabular}>
              {result}
            </AppText>
          ) : null}
          {active.map((filter) => (
            <PressableScale
              key={filter.key}
              scaleTo={0.96}
              accessibilityRole="button"
              accessibilityLabel={`Retirer le filtre ${filter.label} : ${filter.value}`}
              hitSlop={{ top: 7, bottom: 7 }}
              onPress={filter.onRemove}
              style={({ pressed }) => [styles.active, pressed ? styles.activePressed : null]}
            >
              <AppText variant="caption" weight="semibold" numberOfLines={1} style={styles.activeText}>
                {filter.value}
              </AppText>
              <X size={iconSize.xs} color={forest[900]} />
            </PressableScale>
          ))}
          {canReset ? (
            <PressableScale
              feedback="opacity"
              accessibilityRole="button"
              accessibilityLabel="Réinitialiser les filtres"
              hitSlop={{ top: 7, bottom: 7 }}
              onPress={onReset}
              style={styles.reset}
            >
              <RotateCcw size={iconSize.xs} color={colors.textSecondary} />
              <AppText variant="caption" weight="semibold" tone="secondary">
                Réinitialiser
              </AppText>
            </PressableScale>
          ) : null}
        </ScrollView>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  /** Fond plein : la liste passe dessous quand la barre reste en haut. */
  bar: {
    gap: spacing.sm,
    marginHorizontal: -spacing.lg,
    paddingVertical: spacing.sm,
    backgroundColor: colors.background,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
  },
  row: { flexDirection: "row", alignItems: "center", paddingLeft: spacing.lg, gap: spacing.sm },
  scroll: { flexGrow: 0, flexShrink: 1 },
  chips: { flexDirection: "row", alignItems: "center", gap: spacing.sm, paddingRight: spacing.lg },
  trigger: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.xs + 2,
    minHeight: touchTarget - 8,
    paddingHorizontal: spacing.md,
    borderWidth: 1,
    borderColor: gray[300],
    borderRadius: radius.md,
    backgroundColor: colors.surface,
  },
  triggerActive: { borderColor: forest[500], backgroundColor: forest[50] },
  triggerCount: {
    minWidth: 20,
    paddingHorizontal: 5,
    borderRadius: radius.full,
    alignItems: "center",
    backgroundColor: forest[700],
  },
  triggerCountText: { color: colors.onPrimary, fontVariant: ["tabular-nums"] },
  pressed: { backgroundColor: gray[50] },
  chip: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.xs + 2,
    minHeight: touchTarget - 8,
    paddingHorizontal: spacing.md,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: gray[200],
    backgroundColor: colors.surface,
  },
  chipSelected: { backgroundColor: forest[700], borderColor: forest[700] },
  toggleActive: { backgroundColor: forest[50], borderColor: forest[500] },
  count: {
    minWidth: 22,
    paddingHorizontal: 6,
    paddingVertical: 1,
    borderRadius: radius.full,
    alignItems: "center",
    backgroundColor: gray[100],
  },
  countSelected: { backgroundColor: forest[50] },
  tabular: { fontVariant: ["tabular-nums"] },
  summary: { flexDirection: "row", alignItems: "center", gap: spacing.sm, paddingHorizontal: spacing.lg, minHeight: 24 },
  active: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.xs + 2,
    minHeight: 34,
    maxWidth: 220,
    paddingHorizontal: spacing.md,
    borderWidth: 1,
    borderColor: forest[200],
    borderRadius: radius.full,
    backgroundColor: forest[50],
  },
  activePressed: { backgroundColor: forest[100] },
  activeText: { color: forest[900], flexShrink: 1 },
  reset: { flexDirection: "row", alignItems: "center", gap: spacing.xs, minHeight: 34, paddingHorizontal: spacing.xs },
});
