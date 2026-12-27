import { StyleSheet, View } from "react-native";
import { useRouter } from "expo-router";
import { FlaskConical, LogIn, UserPlus } from "lucide-react-native";

import { AppVersionLine } from "@/components/app/AppVersionLine";
import { AppText, BrandLogo, Button, Screen } from "@/components/ui";
import { enterPreview, PREVIEW_AVAILABLE } from "@/preview/store";
import { useSession } from "@/session/SessionProvider";
import { colors, fontSize, fontWeight, forest, gray, spacing } from "@/theme";

/**
 * Accueil (écran d'ouverture sans session) : textes et actions du haut de la page d'accueil du Web
 * (src/app/page.tsx, section HERO). Les graphiques de la page Web ne sont pas repris.
 */
export default function WelcomeScreen() {
  const router = useRouter();
  const { state } = useSession();
  // Session réelle ouverte ou pas encore écartée : l'aperçu reste caché (D-21), comme dans preview/store.ts.
  const realSession = state.status !== "ready" || state.session !== null;
  return (
    <Screen scroll centered backgroundColor={forest[50]}>
      <View style={styles.hero}>
        <BrandLogo variant="horizontal" height={48} />
        <AppText variant="display" align="center" accessibilityRole="header" style={styles.title}>
          Bienvenue
        </AppText>
        <AppText variant="lead" weight="bold" align="center" style={{ color: forest[900] }}>
          La plateforme qui rapproche la production agricole des marchés.
        </AppText>
        <AppText variant="body" align="center" style={styles.description}>
          Connectez les sociétés de production agricole, grossistes, détaillants et revendeurs autour d’une même
          plateforme.
        </AppText>
      </View>

      <View style={styles.actions}>
        <Button
          label="Se connecter"
          size="lg"
          fullWidth
          leftIcon={<LogIn size={20} color={colors.onPrimary} />}
          onPress={() => router.push("/login")}
        />
        <Button
          label="Créer un compte"
          variant="brandOutline"
          size="lg"
          fullWidth
          leftIcon={<UserPlus size={20} color={forest[700]} />}
          onPress={() => router.push("/register")}
        />
        <AppText variant="caption" align="center" style={{ color: forest[700] }}>
          Accès dédié et sécurisé pour les professionnels de l'agriculture et du commerce
        </AppText>
      </View>

      <AppText variant="caption" align="center" tone="muted" style={styles.footer}>
        Développé par Synapta • © 2026 Radiza
      </AppText>
      <AppVersionLine />

      {/* D-21 : jamais d'aperçu de démonstration quand une session réelle est ouverte. */}
      {PREVIEW_AVAILABLE && !realSession ? (
        <View style={styles.preview}>
          <Button
            label="Aperçu de l'espace Revendeur (démonstration)"
            variant="ghost"
            leftIcon={<FlaskConical size={18} color={colors.textSecondary} />}
            onPress={() => {
              enterPreview("reseller");
              router.replace("/reseller");
            }}
          />
          {/* Lot M6.1 (ADR-081) : même aperçu pour l'espace Société, un espace à la fois. */}
          <Button
            label="Aperçu de l'espace Société (démonstration)"
            variant="ghost"
            leftIcon={<FlaskConical size={18} color={colors.textSecondary} />}
            onPress={() => {
              enterPreview("company");
              router.replace("/company");
            }}
          />
          <AppText variant="caption" align="center" tone="muted">
            Mode développement uniquement : données fictives, aucune connexion ni session.
          </AppText>
        </View>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  hero: { alignItems: "center", gap: spacing.lg, paddingTop: spacing.xl },
  title: { color: forest[950], fontSize: fontSize.hero, lineHeight: 40, fontWeight: fontWeight.extrabold },
  description: { color: forest[900], opacity: 0.8 },
  actions: { gap: spacing.md, marginTop: spacing.lg },
  footer: { marginTop: spacing.xl },
  preview: {
    gap: spacing.xs,
    paddingTop: spacing.md,
    borderTopWidth: 1,
    borderStyle: "dashed",
    borderTopColor: gray[300],
  },
});
