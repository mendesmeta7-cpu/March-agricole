import { StyleSheet, View } from "react-native";
import { useRouter } from "expo-router";

import { NotificationBell } from "@/components/app/NotificationBell";
import { AppText, Avatar, PressableScale, Skeleton } from "@/components/ui";
import { resellerGreeting, type ResellerSummary } from "@/domain/resellerDashboard";
import type { ResourceState } from "@/lib/resource";
import { resellerRoutes } from "@/navigation/resellerRoutes";
import { avatarSize, colors, radius, spacing } from "@/theme";

/**
 * En-tête de l'accueil Revendeur (ResellerHeader du Web) : photo de profil, « Bonjour, Paul »,
 * localisation (ou dénomination), cloche. Si le profil n'a pas pu être lu, la page garde son titre
 * et l'accès au profil : jamais de nom inventé. La cloche ouvre la page des notifications, sans nombre
 * (ADR-111) : celui des non lues est dans « Plus » et sur la page.
 */
export function HomeHeader({ summary }: { summary: ResourceState<ResellerSummary> }) {
  const router = useRouter();
  const loading = summary.status === "loading";
  const data = summary.status === "success" ? summary.data : null;
  const name = data?.fullName ?? data?.businessName ?? "Revendeur";
  const place = data?.location ?? data?.businessName ?? "Espace Revendeur";

  return (
    <View style={styles.row}>
      <PressableScale
        feedback="opacity"
        onPress={() => router.push(resellerRoutes.profile)}
        accessibilityRole="button"
        accessibilityLabel="Mon profil"
        style={styles.identity}
      >
        {loading ? (
          <Skeleton width={avatarSize.md} height={avatarSize.md} rounded={radius.full} />
        ) : (
          <Avatar name={name} uri={data?.avatarUrl ?? null} tone="earth" />
        )}
        <View style={styles.texts}>
          {loading ? (
            <>
              <Skeleton width="65%" height={20} />
              <Skeleton width="45%" height={12} />
            </>
          ) : (
            <>
              <AppText variant="title" accessibilityRole="header" numberOfLines={2}>
                {data ? resellerGreeting(data.fullName) : "Tableau de bord"}
              </AppText>
              <AppText variant="small" tone="muted" numberOfLines={2}>
                {place}
              </AppText>
            </>
          )}
        </View>
      </PressableScale>
      <NotificationBell onPress={() => router.push(resellerRoutes.notifications)} />
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center", gap: spacing.md },
  identity: { flex: 1, flexDirection: "row", alignItems: "center", gap: spacing.md, backgroundColor: colors.background },
  texts: { flex: 1, gap: 2 },
});
