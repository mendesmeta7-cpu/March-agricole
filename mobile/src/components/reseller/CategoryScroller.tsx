import { useState, type ReactNode } from "react";
import { ScrollView, StyleSheet, View } from "react-native";
import { Image } from "expo-image";
import {
  Apple,
  Bean,
  Carrot,
  Coffee,
  Droplets,
  LayoutGrid,
  Package,
  Sprout,
  Wheat,
  type LucideIcon,
} from "lucide-react-native";

import { AppText, PressableScale, Skeleton } from "@/components/ui";
import { ALL_CATEGORIES, categoryIconKey, type CategoryIconKey } from "@/domain/dashboard";
import type { FeedFilterOptions } from "@/domain/reseller";
import { haptics } from "@/haptics";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import { optimizedImageUrl } from "@/lib/imageUrl";
import type { ResourceState } from "@/lib/resource";
import { amber, colors, emerald, forest, gray, motion, orange, radius, spacing, yellow } from "@/theme";

/** Icônes et couleurs de repli du Web (getCategoryFallbackIcon de CategoryScroller.tsx). */
const FALLBACK_ICONS: Record<CategoryIconKey, { Icon: LucideIcon; color: string }> = {
  fruit: { Icon: Apple, color: emerald[600] },
  vegetable: { Icon: Carrot, color: orange[500] },
  cereal: { Icon: Wheat, color: amber[500] },
  tuber: { Icon: Sprout, color: amber[700] },
  legume: { Icon: Bean, color: emerald[700] },
  oilseed: { Icon: Droplets, color: yellow[600] },
  cashCrop: { Icon: Coffee, color: amber[900] },
  other: { Icon: Package, color: forest[600] },
};

const TILE = 56;

export interface CategoryScrollerProps {
  /** Catégories actives lues en base (mêmes choix que la feuille de filtres). */
  options: ResourceState<FeedFilterOptions>;
  /** Catégorie choisie (nom), ou `ALL_CATEGORIES`. */
  selected: string;
  onSelect: (value: string) => void;
  onRetry: () => void;
}

/**
 * Catégories du flux (CategoryScroller du Web) : « Toutes » puis chaque catégorie active, image de
 * l'administration ou icône de repli. Choisir une catégorie filtre les productions (même filtre que
 * la feuille « Filtres »). Défilement horizontal, cibles de 56 dp et plus, choix annoncé.
 */
export function CategoryScroller({ options, selected, onSelect, onRetry }: CategoryScrollerProps) {
  const choose = (value: string) => {
    if (value !== selected) haptics.light();
    onSelect(value);
  };

  if (options.status === "success" && options.data.categories.length === 0) return null;

  return (
    <View style={styles.section}>
      <View style={styles.head}>
        <AppText variant="caption" weight="bold" tone="muted" accessibilityRole="header" style={styles.caps}>
          Catégories
        </AppText>
        {selected !== ALL_CATEGORIES ? (
          <PressableScale
            feedback="opacity"
            onPress={() => choose(ALL_CATEGORIES)}
            accessibilityRole="button"
            accessibilityLabel="Tout voir : afficher toutes les catégories"
            hitSlop={{ top: 12, bottom: 12, left: 8, right: 8 }}
          >
            <AppText variant="caption" weight="bold" tone="primary">
              tout voir
            </AppText>
          </PressableScale>
        ) : null}
      </View>

      {options.status === "loading" ? (
        <View style={styles.row} accessible accessibilityLabel="Chargement des catégories">
          {[0, 1, 2, 3, 4].map((key) => (
            <View key={key} style={styles.tile}>
              <Skeleton width={TILE} height={TILE} rounded={16} />
              <Skeleton width={48} height={10} />
            </View>
          ))}
        </View>
      ) : options.status === "error" ? (
        <View style={styles.unavailable}>
          <AppText variant="caption" tone="muted" style={styles.unavailableText}>
            {options.error.code === "NOT_CONNECTED"
              ? "Catégories non connectées : elles s'afficheront avec les données réelles."
              : "Les catégories n'ont pas pu être chargées."}
          </AppText>
          {options.error.code === "NOT_CONNECTED" ? null : (
            <PressableScale feedback="opacity" onPress={onRetry} accessibilityRole="button" hitSlop={12}>
              <AppText variant="caption" weight="bold" tone="primary">
                Réessayer
              </AppText>
            </PressableScale>
          )}
        </View>
      ) : (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={styles.scroll}
          contentContainerStyle={styles.row}
          accessibilityLabel="Catégories de produits"
        >
          <Tile label="Toutes" accessibilityLabel="Toutes les catégories" selected={selected === ALL_CATEGORIES} onPress={() => choose(ALL_CATEGORIES)} all>
            <LayoutGrid size={22} color={selected === ALL_CATEGORIES ? colors.onPrimary : forest[700]} strokeWidth={selected === ALL_CATEGORIES ? 2.2 : 1.8} />
          </Tile>
          {options.data.categories.map((category) => (
            <Tile
              key={category.value}
              label={category.label}
              accessibilityLabel={category.label}
              selected={selected === category.value}
              onPress={() => choose(category.value)}
            >
              <CategoryVisual name={category.label} imageUrl={category.imageUrl} />
            </Tile>
          ))}
        </ScrollView>
      )}
    </View>
  );
}

function CategoryVisual({ name, imageUrl }: { name: string; imageUrl: string | null }) {
  const reduced = useReducedMotion();
  const [failed, setFailed] = useState(false);
  if (imageUrl && !failed) {
    return (
      <Image
        source={{ uri: optimizedImageUrl(imageUrl, { width: 120, height: 120, crop: "fill" }) }}
        contentFit="cover"
        transition={reduced ? 0 : motion.enter}
        onError={() => setFailed(true)}
        style={StyleSheet.absoluteFill}
        accessible={false}
      />
    );
  }
  const { Icon, color } = FALLBACK_ICONS[categoryIconKey(name)];
  return <Icon size={22} color={color} />;
}

function Tile({
  label,
  accessibilityLabel,
  selected,
  onPress,
  all = false,
  children,
}: {
  label: string;
  accessibilityLabel: string;
  selected: boolean;
  onPress: () => void;
  all?: boolean;
  children: ReactNode;
}) {
  return (
    <PressableScale
      onPress={onPress}
      scaleTo={0.95}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ selected }}
      style={styles.tile}
    >
      <View
        style={[
          styles.box,
          selected ? (all ? styles.boxAllSelected : styles.boxSelected) : null,
        ]}
      >
        {children}
      </View>
      <AppText
        variant="caption"
        weight={selected ? "bold" : "medium"}
        numberOfLines={2}
        align="center"
        style={[styles.label, selected ? styles.labelSelected : null]}
      >
        {label}
      </AppText>
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  section: { gap: spacing.sm },
  head: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", minHeight: 24 },
  caps: { textTransform: "uppercase", letterSpacing: 0.8 },
  scroll: { marginHorizontal: -spacing.lg },
  row: { flexDirection: "row", gap: spacing.md, paddingHorizontal: spacing.lg, paddingVertical: 4 },
  tile: { width: 76, alignItems: "center", gap: 6 },
  box: {
    width: TILE,
    height: TILE,
    borderRadius: radius.lg,
    overflow: "hidden",
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: gray[200],
    backgroundColor: colors.surface,
  },
  boxSelected: { borderWidth: 2, borderColor: forest[600], backgroundColor: forest[50] },
  boxAllSelected: { borderWidth: 2, borderColor: forest[700], backgroundColor: forest[700] },
  label: { color: gray[600], maxWidth: 76 },
  labelSelected: { color: forest[900] },
  unavailable: { flexDirection: "row", alignItems: "center", gap: spacing.md },
  unavailableText: { flex: 1 },
});
