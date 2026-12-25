import { Pressable, StyleSheet, View } from "react-native";
import { useRouter, type Href } from "expo-router";
import { ChevronRight, LogOut } from "lucide-react-native";

import { AppVersionLine } from "@/components/app/AppVersionLine";
import { AppText, Button, Screen, StatusNotice } from "@/components/ui";
import { useSignOut } from "@/session/useSignOut";
import { colors, radius, spacing, touchTarget } from "@/theme";
import type { SectionLink } from "./sections";

export interface MoreMenuProps {
  sections: SectionLink[];
  /** Nom de l'espace dans la confirmation de déconnexion (« Société », « Revendeur »). */
  spaceName: string;
}

/** Onglet « Plus » : rubriques secondaires et déconnexion avec confirmation, comme sur le Web. */
export function MoreMenu({ sections, spaceName }: MoreMenuProps) {
  const router = useRouter();
  // Déconnexion avec confirmation, partagée avec le profil Revendeur (lot M3.1).
  const { signingOut, error, confirmSignOut } = useSignOut(spaceName);

  return (
    <Screen edges={["top"]} scroll>
      <AppText variant="title" accessibilityRole="header">
        Plus
      </AppText>
      <View style={styles.list}>
        {sections.map(({ href, label, Icon }, index) => (
          <Pressable
            key={href}
            accessibilityRole="link"
            accessibilityLabel={label}
            onPress={() => router.push(href as Href)}
            android_ripple={{ color: colors.border }}
            style={({ pressed }) => [
              styles.row,
              index > 0 ? styles.separator : null,
              pressed ? styles.pressed : null,
            ]}
          >
            <Icon size={22} color={colors.primary} />
            <AppText variant="body" weight="medium" style={styles.label}>
              {label}
            </AppText>
            <ChevronRight size={20} color={colors.placeholder} />
          </Pressable>
        ))}
      </View>
      {error ? <StatusNotice variant="error" title="Déconnexion impossible" description={error} /> : null}
      <Button
        label="Se déconnecter"
        variant="outline"
        loading={signingOut}
        loadingLabel="Déconnexion en cours..."
        leftIcon={<LogOut size={18} color={colors.textSecondary} />}
        onPress={confirmSignOut}
      />
      <AppVersionLine />
    </Screen>
  );
}

const styles = StyleSheet.create({
  list: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    overflow: "hidden",
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    minHeight: touchTarget + 8,
    paddingHorizontal: spacing.lg,
  },
  separator: { borderTopWidth: 1, borderTopColor: colors.border },
  pressed: { backgroundColor: colors.surfaceMuted },
  label: { flex: 1 },
});
