import { useMemo, useState } from "react";
import { FlatList, Modal, Pressable, StyleSheet, TextInput, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Check, ChevronDown, Search, X } from "lucide-react-native";

import { haptics } from "@/haptics";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import { colors, fontSize, gray, radius, spacing, touchTarget } from "@/theme";
import { AppText } from "./AppText";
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

/**
 * Liste déroulante : un champ qui ouvre une fenêtre plein écran avec les options (et une recherche
 * si la liste est longue). Les options viennent toujours des services ; ce composant n'en contient aucune.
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

  const filtered = useMemo(() => {
    const q = query.trim().toLocaleLowerCase("fr-FR");
    if (!q) return options;
    return options.filter((o) => o.label.toLocaleLowerCase("fr-FR").includes(q));
  }, [options, query]);

  const close = () => {
    setOpen(false);
    setQuery("");
  };

  return (
    <View style={styles.wrapper}>
      <AppText variant="label" tone="secondary">
        {label}
        {required ? <AppText variant="label" tone="danger"> *</AppText> : null}
        {optional ? (
          <AppText variant="caption" tone="muted" weight="regular">
            {"  "}(optionnel)
          </AppText>
        ) : null}
      </AppText>
      <PressableScale
        feedback="none"
        dimWhenDisabled
        accessibilityRole="button"
        accessibilityLabel={`${label} : ${selected ? selected.label : placeholder}`}
        accessibilityHint="Ouvre la liste des choix"
        accessibilityState={{ disabled: !!disabled, expanded: open }}
        disabled={disabled}
        onPress={() => setOpen(true)}
        style={({ pressed }) => [styles.field, error ? styles.fieldError : null, pressed ? styles.fieldPressed : null]}
      >
        <AppText variant="body" tone={selected ? "default" : "muted"} numberOfLines={1} style={styles.value}>
          {selected ? selected.label : placeholder}
        </AppText>
        <ChevronDown size={20} color={colors.textMuted} />
      </PressableScale>
      {error ? (
        <AppText variant="small" tone="danger" accessibilityLiveRegion="polite">
          {error}
        </AppText>
      ) : helper ? (
        <AppText variant="small" tone="muted">
          {helper}
        </AppText>
      ) : null}

      <Modal visible={open} animationType={reduced ? "fade" : "slide"} onRequestClose={close} statusBarTranslucent>
        <SafeAreaView style={styles.modal} edges={["top", "bottom"]}>
          <View style={styles.header}>
            <AppText variant="lead" accessibilityRole="header" style={styles.headerTitle} numberOfLines={2}>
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
              <X size={22} color={colors.text} />
            </PressableScale>
          </View>
          {searchable ? (
            <View style={styles.search}>
              <Search size={18} color={colors.placeholder} />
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
            ListEmptyComponent={
              <AppText variant="body" tone="muted" align="center" style={styles.empty}>
                Aucun résultat
              </AppText>
            }
            renderItem={({ item }) => {
              const isSelected = item.value === value;
              return (
                <Pressable
                  accessibilityRole="button"
                  accessibilityState={{ selected: isSelected }}
                  accessibilityLabel={item.label}
                  onPress={() => {
                    if (!isSelected) haptics.light();
                    onChange(item.value);
                    close();
                  }}
                  android_ripple={{ color: colors.border }}
                  style={styles.option}
                >
                  <AppText variant="body" weight={isSelected ? "semibold" : "regular"} style={styles.value}>
                    {item.label}
                  </AppText>
                  {isSelected ? <Check size={20} color={colors.primary} /> : null}
                </Pressable>
              );
            }}
          />
        </SafeAreaView>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: { gap: spacing.xs + 2 },
  field: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    minHeight: touchTarget,
    paddingHorizontal: spacing.md,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    borderRadius: radius.md,
    backgroundColor: colors.surface,
  },
  fieldError: { borderColor: colors.danger },
  fieldPressed: { backgroundColor: gray[50] },
  value: { flex: 1 },
  modal: { flex: 1, backgroundColor: colors.surface },
  header: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    paddingLeft: spacing.lg,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  headerTitle: { flex: 1 },
  close: { width: touchTarget, height: touchTarget, alignItems: "center", justifyContent: "center" },
  search: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    margin: spacing.lg,
    paddingHorizontal: spacing.md,
    minHeight: touchTarget,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    borderRadius: radius.md,
    backgroundColor: gray[50],
  },
  searchInput: { flex: 1, fontSize: fontSize.body, color: colors.text },
  option: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    minHeight: touchTarget + 4,
    paddingHorizontal: spacing.lg,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  empty: { padding: spacing.xl },
});
