import { StyleSheet, View } from "react-native";
import { Link, useRouter } from "expo-router";

import { AccountTypeCard } from "@/components/access";
import { AppText, BackLink, BrandLogo, Screen } from "@/components/ui";
import { forest, spacing } from "@/theme";

/** Choix du type de compte : textes et cartes de src/app/register/page.tsx. */
export default function RegisterChoiceScreen() {
  const router = useRouter();
  return (
    <Screen scroll backgroundColor={forest[50]}>
      <BackLink label="Retour à l'accueil" fallbackHref="/welcome" color={forest[800]} />

      <View style={styles.header}>
        <BrandLogo variant="horizontal" height={44} />
        <AppText variant="display" align="center" accessibilityRole="header" style={{ color: forest[950] }}>
          Créer un compte
        </AppText>
        <AppText variant="small" align="center" style={styles.intro}>
          Sélectionnez le type d'acteur correspondant à votre activité pour accéder au formulaire d'inscription dédié.
        </AppText>
      </View>

      <View style={styles.cards}>
        <AccountTypeCard type="company" context="choice" onPress={() => router.push("/register/company")} />
        <AccountTypeCard type="reseller" context="choice" onPress={() => router.push("/register/reseller")} />
      </View>

      <AppText variant="small" align="center" style={styles.intro}>
        Vous disposez déjà d'un compte actif ?{" "}
        <Link href="/login" style={styles.link}>
          Se connecter ici
        </Link>
      </AppText>

      <AppText variant="caption" align="center" style={{ color: forest[700] }}>
        Plateforme Numérique B2B Agricole — Inscription sur Radiza
      </AppText>
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: { alignItems: "center", gap: spacing.md },
  intro: { color: forest[900], opacity: 0.8 },
  cards: { gap: spacing.xl },
  link: { color: forest[700], fontWeight: "700", textDecorationLine: "underline" },
});
