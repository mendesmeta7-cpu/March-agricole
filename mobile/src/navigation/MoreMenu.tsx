import { Pressable, StyleSheet, View } from "react-native";
import { useRouter, type Href } from "expo-router";
import { ChevronRight, LogOut } from "lucide-react-native";

import { AppVersionLine } from "@/components/app/AppVersionLine";
import { AppText, Button, Screen, StatusNotice } from "@/components/ui";
import { useUnreadNotifications } from "@/hooks/notifications";
import { useSignOut } from "@/session/useSignOut";
import { colors, emerald, radius, spacing, touchTarget } from "@/theme";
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
  // Pastille des non lues, comme le tiroir « Plus » du Web : nombre réel, « ? » s'il n'a pas pu être lu.
  const { count: unread } = useUnreadNotifications();

  return (
    <Screen edges={["top"]} scroll>
      <AppText variant="title" accessibilityRole="header">
        Plus
      </AppText>
      <View style={styles.list}>
        {sections.map(({ href, label, Icon }, index) => {
          const count = href.endsWith("/notifications") ? unread : undefined;
          const shown = count === null ? "?" : count ? (count > 99 ? "99+" : String(count)) : null;
          return (
            <Pressable
              key={href}
              accessibilityRole="link"
              accessibilityLabel={
                count === null ? `${label}, nombre de non lues indisponible` : count ? `${label}, ${count} non lue${count > 1 ? "s" : ""}` : label
              }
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
              {shown ? (
                <View style={[styles.count, count === null ? styles.unknown : null]}>
                  <AppText variant="caption" weight="bold" tone={count === null ? "muted" : "onPrimary"} maxFontSizeMultiplier={1.2}>
                    {shown}
                  </AppText>
                </View>
              ) : null}
              <ChevronRight size={20} color={colors.placeholder} />
            </Pressable>
          );
        })}
      </View>
      {error ? <StatusNotice variant="error" title="Déconnexion impossible" description={error} /> : null}
      <Button
        label="Se déconnecter"
        variant="outline"
        loading={signingOut}
        loadingLabel="Déconnexion en cours..."
        leftIcon={<LogOut size={18} color={colors.textSecondary} />}
        onPress={() => void confirmSignOut()}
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
  count: {
    minWidth: 22,
    alignItems: "center",
    paddingHorizontal: spacing.xs + 2,
    paddingVertical: 2,
    borderRadius: radius.full,
    backgroundColor: emerald[700],
  },
  unknown: { backgroundColor: colors.surfaceMuted },
});
