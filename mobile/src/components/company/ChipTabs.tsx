import { ScrollView, StyleSheet, View } from "react-native";

import { AppText, PressableScale } from "@/components/ui";
import { haptics } from "@/haptics";
import { colors, forest, gray, radius, spacing } from "@/theme";

export interface ChipTab<V extends string> {
  value: V;
  label: string;
  /** Compteur affiché après le libellé ; absent tant que la donnée n'est pas lue (jamais un faux zéro). */
  count?: number;
  /** Légende sous le libellé (puces « Demandes du marché » et « Commandes reçues » du Web, NAV-06). */
  hint?: string;
}

export interface ChipTabsProps<V extends string> {
  /** Nom du groupe annoncé par le lecteur d'écran. */
  label: string;
  tabs: readonly ChipTab<V>[];
  selected: V;
  onSelect: (value: V) => void;
}

/**
 * Onglets en pastilles qui défilent horizontalement (onglets de statut et périodes du Web) : choix
 * unique, annoncé, cibles de 40 dp et plus avec une marge d'appui. Retour léger seulement quand le
 * choix change (ADR-075).
 */
export function ChipTabs<V extends string>({ label, tabs, selected, onSelect }: ChipTabsProps<V>) {
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      style={styles.scroll}
      contentContainerStyle={styles.row}
      accessibilityRole="tablist"
      accessibilityLabel={label}
    >
      {tabs.map((tab) => {
        const isSelected = tab.value === selected;
        const counted = tab.count !== undefined ? `, ${tab.count}` : "";
        const hinted = tab.hint ? ` ${tab.hint}` : "";
        const textColor = isSelected ? colors.onPrimary : gray[700];
        return (
          <PressableScale
            key={tab.value}
            onPress={() => {
              if (!isSelected) haptics.light();
              onSelect(tab.value);
            }}
            scaleTo={0.96}
            accessibilityRole="tab"
            accessibilityLabel={`${tab.label}${hinted}${counted}`}
            accessibilityState={{ selected: isSelected }}
            hitSlop={{ top: 4, bottom: 4 }}
          >
            <View style={[styles.chip, isSelected ? styles.chipSelected : null]}>
              {tab.hint ? (
                <View>
                  <AppText variant="small" weight={isSelected ? "bold" : "medium"} style={{ color: textColor }}>
                    {tab.label}
                  </AppText>
                  <AppText variant="caption" style={{ color: textColor }}>
                    {tab.hint}
                  </AppText>
                </View>
              ) : (
                <AppText variant="small" weight={isSelected ? "bold" : "medium"} style={{ color: textColor }}>
                  {tab.label}
                </AppText>
              )}
              {tab.count !== undefined ? (
                <View style={[styles.count, isSelected ? styles.countSelected : null]}>
                  <AppText
                    variant="caption"
                    weight="bold"
                    style={{ color: isSelected ? forest[900] : gray[600], fontVariant: ["tabular-nums"] }}
                  >
                    {tab.count}
                  </AppText>
                </View>
              ) : null}
            </View>
          </PressableScale>
        );
      })}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scroll: { marginHorizontal: -spacing.lg },
  row: { flexDirection: "row", gap: spacing.sm, paddingHorizontal: spacing.lg, paddingVertical: 2 },
  chip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    minHeight: 40,
    paddingHorizontal: spacing.md,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: gray[200],
    backgroundColor: colors.surface,
  },
  chipSelected: { backgroundColor: forest[700], borderColor: forest[700] },
  count: {
    minWidth: 22,
    paddingHorizontal: 6,
    paddingVertical: 1,
    borderRadius: radius.full,
    alignItems: "center",
    backgroundColor: gray[100],
  },
  countSelected: { backgroundColor: forest[50] },
});
