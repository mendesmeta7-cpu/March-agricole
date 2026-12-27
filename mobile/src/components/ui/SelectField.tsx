import { useMemo, useState } from "react";
import { FlatList, Modal, StyleSheet, TextInput, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Check, ChevronDown, Search, X } from "lucide-react-native";

import { haptics } from "@/haptics";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import { colors, fontSize, forest, gray, iconSize, radius, spacing, touchTarget } from "@/theme";
import { AppText } from "./AppText";
import { BottomSheet } from "./BottomSheet";
import { FieldFrame } from "./FieldFrame";
import { PressableScale } from "./PressableScale";

export interface SelectOption {
  value: string;
  label: string;
}

export interface SelectFieldProps {
  label: string;
  required?: boolean;
  optional?: boolean;
  helper?: string;
  error?: string | null;
  options: readonly SelectOption[];
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  disabled?: boolean;
  /** Recherche dans la liste (le Web l'active au-delà de 5 options). */
  searchable?: boolean;
  searchPlaceholder?: string;
}

/** Au-delà, la liste s'ouvre en plein écran (rendu par lots). 13 : les douze mois et « non défini ». */
const SHEET_MAX_OPTIONS = 13;

/**
 * Liste déroulante : un champ qui ouvre ses options. Liste courte : feuille basse, sous le pouce, le
 * formulaire reste visible derrière. Liste longue ou avec recherche : fenêtre plein écran. Les options
 * viennent toujours des services ou des listes métier ; ce composant n'en contient aucune.
 */
export function SelectField({
  label,
  required,
  optional,
  helper,
  error,
  options,
  value,
  onChange,
  placeholder = "Sélectionner...",
  disabled,
  searchable,
  searchPlaceholder = "Rechercher...",
}: SelectFieldProps) {
  const reduced = useReducedMotion();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const selected = options.find((o) => o.value === value) ?? null;
  const fullScreen = options.length > SHEET_MAX_OPTIONS;

  const filtered = useMemo(() => {
    const q = query.trim().toLocaleLowerCase("fr-FR");
    if (!q) return options;
    return options.filter((o) => o.label.toLocaleLowerCase("fr-FR").includes(q));
  }, [options, query]);

  const close = () => {
    setOpen(false);
    setQuery("");
  };

  const renderOption = (item: SelectOption) => (
    <OptionRow
      key={item.value}
      label={item.label}
      isSelected={item.value === value}
      onPress={() => {
        onChange(item.value);
        close();
      }}
    />
  );

  return (
    <FieldFrame label={label} required={required} optional={optional} error={error} helper={helper}>
      <PressableScale
        feedback="none"
        dimWhenDisabled
        accessibilityRole="button"
        accessibilityLabel={`${label} : ${selected ? selected.label : placeholder}`}
        accessibilityHint={error ?? "Ouvre la liste des choix"}
        accessibilityState={{ disabled: !!disabled, expanded: open }}
        disabled={disabled}
        onPress={() => setOpen(true)}
        style={({ pressed }) => [styles.field, error ? styles.fieldError : null, pressed ? styles.fieldPressed : null]}
      >
        <AppText variant="body" tone={selected ? "default" : "muted"} numberOfLines={3} style={styles.value}>
          {selected ? selected.label : placeholder}
        </AppText>
        <ChevronDown size={iconSize.lg} color={colors.textMuted} />
      </PressableScale>

      {fullScreen ? (
        <Modal visible={open} animationType={reduced ? "fade" : "slide"} onRequestClose={close} statusBarTranslucent>
          <SafeAreaView style={styles.modal} edges={["top", "bottom"]}>
            <View style={styles.header}>
              <AppText variant="lead" accessibilityRole="header" style={styles.flex} numberOfLines={2}>
                {label}
              </AppText>
              <PressableScale
                feedback="opacity"
                accessibilityRole="button"
                accessibilityLabel="Fermer"
                onPress={close}
                hitSlop={4}
                style={styles.close}
              >
                <X size={iconSize.xl} color={colors.text} />
              </PressableScale>
            </View>
            {searchable ? (
              <View style={styles.search}>
                <Search size={iconSize.md} color={colors.placeholder} />
                <TextInput
                  value={query}
                  onChangeText={setQuery}
                  placeholder={searchPlaceholder}
                  placeholderTextColor={colors.placeholder}
                  accessibilityLabel={searchPlaceholder}
                  autoCorrect={false}
                  style={styles.searchInput}
                />
              </View>
            ) : null}
            <FlatList
              data={filtered}
              keyExtractor={(o) => o.value}
              keyboardShouldPersistTaps="handled"
              contentContainerStyle={styles.list}
              ListEmptyComponent={
                <AppText variant="body" tone="muted" align="center" style={styles.empty}>
                  Aucun résultat
                </AppText>
              }
              renderItem={({ item }) => renderOption(item)}
            />
          </SafeAreaView>
        </Modal>
      ) : (
        <BottomSheet visible={open} onClose={close} title={label}>
          <View accessibilityRole="radiogroup" accessibilityLabel={label} style={styles.sheetList}>
            {options.length ? (
              options.map(renderOption)
            ) : (
              <AppText variant="body" tone="muted" align="center">
                Aucun choix disponible
              </AppText>
            )}
          </View>
        </BottomSheet>
      )}
    </FieldFrame>
  );
}

/** Option d'une liste : ligne entière appuyable, choix en cours sur fond vert clair avec une coche. */
function OptionRow({ label, isSelected, onPress }: { label: string; isSelected: boolean; onPress: () => void }) {
  return (
    <PressableScale
      scaleTo={0.99}
      accessibilityRole="radio"
      accessibilityState={{ checked: isSelected }}
      accessibilityLabel={label}
      onPress={() => {
        if (!isSelected) haptics.light();
        onPress();
      }}
      style={({ pressed }) => [
        styles.option,
        isSelected ? styles.optionSelected : pressed ? styles.fieldPressed : null,
      ]}
    >
      <AppText variant="body" weight={isSelected ? "semibold" : "regular"} style={styles.flex}>
        {label}
      </AppText>
      {isSelected ? <Check size={iconSize.lg} color={colors.primary} /> : null}
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  field: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    minHeight: touchTarget,
    paddingHorizontal: spacing.md,
    // Un choix long (« République Démocratique du Congo (COD) ») passe sur deux lignes sans toucher le bord.
    paddingVertical: spacing.sm,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    borderRadius: radius.md,
    backgroundColor: colors.surface,
  },
  fieldError: { borderColor: colors.danger },
  fieldPressed: { backgroundColor: gray[50] },
  value: { flex: 1, minWidth: 0 },
  modal: { flex: 1, backgroundColor: colors.surface },
  header: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    paddingLeft: spacing.lg,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  close: { width: touchTarget, height: touchTarget, alignItems: "center", justifyContent: "center" },
  search: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    margin: spacing.lg,
    marginBottom: 0,
    paddingHorizontal: spacing.md,
    minHeight: touchTarget,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    borderRadius: radius.md,
    backgroundColor: gray[50],
  },
  searchInput: { flex: 1, fontSize: fontSize.body, color: colors.text },
  list: { padding: spacing.lg, gap: spacing.xs },
  sheetList: { gap: spacing.xs },
  option: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    minHeight: touchTarget,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radius.md,
  },
  optionSelected: { backgroundColor: forest[50] },
  empty: { padding: spacing.xl },
});
