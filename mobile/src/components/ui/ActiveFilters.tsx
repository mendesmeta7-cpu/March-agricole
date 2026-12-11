import { StyleSheet, View } from "react-native";
import { X } from "lucide-react-native";

import { forest, radius, spacing, touchTarget } from "@/theme";
import { AppText } from "./AppText";
import { FadeIn } from "./FadeIn";
import { PressableScale } from "./PressableScale";

export interface ActiveFilter {
  /** Identifiant stable du critère. */
  key: string;
  /** Nom du critère, ex. « Statut ». */
  label: string;
  /** Valeur choisie telle qu'affichée dans le filtre, ex. « Récoltée ». */
  value: string;
  /** Remet ce seul critère à sa valeur par défaut. */
  onRemove: () => void;
}

/**
 * Rappel des critères actifs sous la barre de filtres (FiltresActifs du Web, NAV-06) : chaque
 * critère reste visible, nommé et retirable d'un geste. Rien n'est affiché sans critère actif.
 */
export function ActiveFilters({ filters }: { filters: readonly ActiveFilter[] }) {
  if (filters.length === 0) return null;
  return (
    <View accessibilityLabel="Filtres actifs" style={styles.row}>
      {filters.map((filter) => (
        <FadeIn key={filter.key} offset={0}>
          <PressableScale
            accessibilityRole="button"
            accessibilityLabel={`Retirer le filtre ${filter.label} : ${filter.value}`}
            onPress={filter.onRemove}
            style={({ pressed }) => [styles.chip, pressed ? styles.chipPressed : null]}
          >
            <AppText variant="caption" weight="semibold" style={styles.text}>
              {filter.label} : {filter.value}
            </AppText>
            <X size={14} color={forest[900]} />
          </PressableScale>
        </FadeIn>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", flexWrap: "wrap", gap: spacing.xs + 2 },
  chip: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.xs + 2,
    minHeight: touchTarget - 4,
    paddingHorizontal: spacing.md,
    borderWidth: 1,
    borderColor: forest[200],
    borderRadius: radius.md,
    backgroundColor: forest[50],
  },
  chipPressed: { backgroundColor: forest[100] },
  text: { color: forest[900] },
});
