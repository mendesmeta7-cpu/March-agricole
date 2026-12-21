import { StyleSheet, View } from "react-native";
import { useRouter } from "expo-router";
import { MailCheck } from "lucide-react-native";

import { AppText, Button, FadeIn } from "@/components/ui";
import type { AccountType } from "@/domain/access";
import { colors, gray, radius, spaceColors, spacing } from "@/theme";

/**
 * « Vérifiez votre boîte mail » après une inscription (état `emailSent` des pages Web d'inscription).
 * Affiché uniquement après une réponse positive du service : tant que l'authentification n'est pas
 * connectée, aucun écran ne l'affiche.
 */
export function EmailSentCard({ space }: { space: AccountType }) {
  const router = useRouter();
  const tint = spaceColors[space];
  return (
    <FadeIn>
      <View style={[styles.card, { borderColor: tint.border }]} accessibilityLiveRegion="polite">
        <View style={[styles.iconBox, { backgroundColor: tint.iconBg }]}>
          <MailCheck size={32} color={tint.icon} />
        </View>
        <AppText variant="title" align="center" accessibilityRole="header">
          Vérifiez votre boîte mail
        </AppText>
        <AppText variant="body" tone="muted" align="center">
          Nous vous avons envoyé un email contenant un lien pour confirmer la création de votre compte professionnel.
        </AppText>
        <View style={styles.publisher}>
          <AppText variant="caption" tone="muted" weight="medium" align="center">
            Plateforme éditée par
          </AppText>
          <AppText variant="small" weight="bold" align="center" style={styles.publisherName}>
            Synapta SARL
          </AppText>
        </View>
        <Button
          label="Aller à la page de connexion"
          variant={space === "reseller" ? "accent" : "primary"}
          size="lg"
          fullWidth
          onPress={() => router.replace("/login")}
        />
        <Button
          label="Je n'ai rien reçu : renvoyer l'e-mail"
          variant="ghost"
          fullWidth
          onPress={() => router.push("/resend-confirmation")}
        />
      </View>
    </FadeIn>
  );
}

const styles = StyleSheet.create({
  card: {
    alignItems: "center",
    gap: spacing.lg,
    padding: spacing.xl,
    borderWidth: 1,
    borderRadius: radius.lg,
    backgroundColor: colors.surface,
  },
  iconBox: { width: 64, height: 64, borderRadius: radius.lg, alignItems: "center", justifyContent: "center" },
  publisher: { alignSelf: "stretch", gap: 2, padding: spacing.lg, borderRadius: radius.md, backgroundColor: gray[50] },
  publisherName: { letterSpacing: 0.8, color: gray[800] },
});
