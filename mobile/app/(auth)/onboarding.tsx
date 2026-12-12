import { useCallback, useEffect, useState } from "react";
import { ActivityIndicator, StyleSheet, View } from "react-native";
import { Redirect } from "expo-router";

import { OnboardingForm } from "@/components/access";
import { AppText, BrandLogo, Screen, StatusNotice } from "@/components/ui";
import type { OnboardingContext } from "@/domain/access";
import { services, type ServiceError } from "@/services";
import { useSession } from "@/session/SessionProvider";
import { colors, forest, radius, spacing } from "@/theme";

type ContextState = { status: "loading" } | { status: "error"; error: ServiceError } | { status: "ready"; data: OnboardingContext };

/**
 * Finalisation de l'inscription (src/app/onboarding/page.tsx). Comme sur le Web : sans session,
 * retour à la connexion ; onboarding déjà terminé, retour à l'aiguillage. Aucun formulaire n'est
 * affiché sans un contexte lu sur le serveur pour l'utilisateur connecté (aucune session simulée).
 */
export default function OnboardingScreen() {
  const { state, refresh, setSession } = useSession();
  const session = state.status === "ready" ? state.session : null;
  const needsOnboarding = !!session && (session.role === "unassigned" || !session.onboardingCompleted);

  const [context, setContext] = useState<ContextState>({ status: "loading" });

  const loadContext = useCallback(async () => {
    setContext({ status: "loading" });
    const result = await services.onboarding.getContext();
    setContext(result.ok ? { status: "ready", data: result.data } : { status: "error", error: result.error });
  }, []);

  useEffect(() => {
    if (needsOnboarding) void loadContext();
  }, [needsOnboarding, loadContext]);

  if (state.status === "loading") return <Loading label="Chargement de votre session" />;
  // Session illisible : l'aiguillage affiche l'erreur et propose de réessayer.
  if (state.status === "error") return <Redirect href="/" />;
  if (!session) return <Redirect href="/login" />;
  if (!needsOnboarding) return <Redirect href="/" />;

  // Après la déconnexion ou la finalisation, la session relue décide de l'écran suivant
  // (redirections ci-dessus) : aucune navigation explicite en plus.
  const signOut = async () => {
    const result = await services.auth.signOut();
    if (result.ok) setSession(null);
  };

  return (
    <Screen scroll backgroundColor={forest[50]}>
      <View style={styles.header}>
        <BrandLogo variant="horizontal" height={40} />
        <View style={styles.pill}>
          <AppText variant="caption" weight="semibold" style={{ color: forest[800] }}>
            Étape finale d'inscription
          </AppText>
        </View>
        <AppText variant="display" align="center" accessibilityRole="header" style={{ color: forest[950] }}>
          Bienvenue sur Radiza
        </AppText>
        <AppText variant="small" align="center" style={styles.intro}>
          Dernière étape avant d'accéder au marché : configurez votre activité professionnelle pour activer votre
          espace de travail personnalisé.
        </AppText>
      </View>

      {context.status === "loading" ? (
        <View style={styles.loading} accessible accessibilityLabel="Chargement de votre profil">
          <ActivityIndicator size="large" color={colors.primary} />
        </View>
      ) : context.status === "error" ? (
        <StatusNotice
          variant={context.error.code === "NOT_CONNECTED" ? "notConnected" : "error"}
          title="Impossible de charger votre profil"
          description={context.error.message}
          onRetry={() => void loadContext()}
        />
      ) : (
        <OnboardingForm
          context={context.data}
          onSignOut={signOut}
          onCompleted={refresh}
        />
      )}

      <AppText variant="caption" align="center" style={{ color: forest[700] }}>
        Radiza — Plateforme Numérique B2B du Marché Agricole • République Démocratique du Congo
      </AppText>
    </Screen>
  );
}

function Loading({ label }: { label: string }) {
  return (
    <Screen centered>
      <View style={styles.center} accessible accessibilityLabel={label}>
        <BrandLogo variant="horizontal" height={42} />
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: { alignItems: "center", gap: spacing.md, paddingTop: spacing.md },
  pill: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    borderRadius: radius.full,
    borderWidth: 1,
    borderColor: forest[200],
    backgroundColor: colors.surface,
  },
  intro: { color: forest[900], opacity: 0.8 },
  loading: { paddingVertical: spacing.xxl, alignItems: "center" },
  center: { alignItems: "center", gap: spacing.xl },
});
