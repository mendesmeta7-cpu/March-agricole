import { useState } from "react";
import { StyleSheet, View } from "react-native";
import { useRouter } from "expo-router";
import { ArrowLeft, CheckCircle2, Mail } from "lucide-react-native";

import { AppText, BrandLogo, Button, FadeIn, PressableScale, Screen, StatusNotice, TextField } from "@/components/ui";
import { validatePasswordResetEmail } from "@/domain/validation/access";
import { haptics } from "@/haptics";
import { services, type ServiceError } from "@/services";
import { colors, forest, gray, radius, spacing, touchTarget } from "@/theme";

type Feedback = { kind: "validation"; message: string } | { kind: "service"; error: ServiceError } | null;

/**
 * Renvoi de l'e-mail de confirmation (src/app/resend-confirmation/page.tsx ; phase Mobile, 2026-12-19).
 * Comme sur le Web, la réponse est la même que l'adresse corresponde ou non à un compte en attente de
 * confirmation : rien n'est révélé. Le lien reçu ouvre la page Web de confirmation (/auth/confirm).
 */
export default function ResendConfirmationScreen() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<Feedback>(null);
  const [sent, setSent] = useState(false);

  const submit = async () => {
    setFeedback(null);
    const invalid = validatePasswordResetEmail(email);
    if (invalid) {
      haptics.warning();
      setFeedback({ kind: "validation", message: invalid });
      return;
    }
    setSubmitting(true);
    const result = await services.auth.resendConfirmation(email.trim());
    setSubmitting(false);
    if (!result.ok) {
      haptics.error();
      setFeedback({ kind: "service", error: result.error });
      return;
    }
    haptics.success();
    setSent(true);
  };

  const backToLogin = () => (router.canGoBack() ? router.back() : router.replace("/login"));

  return (
    <Screen scroll centered>
      <View style={styles.header}>
        <BrandLogo variant="horizontal" height={36} />
        <AppText variant="display" align="center" accessibilityRole="header">
          Confirmation du compte
        </AppText>
        <AppText variant="small" tone="muted" align="center">
          Recevez un nouvel e-mail de confirmation
        </AppText>
      </View>

      <View style={styles.card}>
        {sent ? (
          <FadeIn>
            <View style={styles.sent} accessibilityLiveRegion="polite">
              <View style={styles.sentIcon}>
                <CheckCircle2 size={28} color={forest[700]} />
              </View>
              <AppText variant="lead" weight="bold" align="center" accessibilityRole="header">
                Vérifiez votre boîte mail
              </AppText>
              <AppText variant="small" tone="muted" align="center">
                Si un compte en attente de confirmation correspond à cette adresse, un nouvel e-mail de confirmation
                vient de lui être envoyé. Vérifiez également votre dossier
                <AppText variant="small" weight="medium" tone="muted">
                  {" "}
                  Spam / Indésirables
                </AppText>
                . Si rien n'arrive, renouvelez la demande un peu plus tard : le nombre d'envois d'e-mails est limité.
                Si votre compte est déjà confirmé, connectez-vous simplement.
              </AppText>
              <BackToLogin onPress={backToLogin} emphasis />
            </View>
          </FadeIn>
        ) : (
          <>
            {feedback?.kind === "validation" ? (
              <StatusNotice variant="error" title={feedback.message} />
            ) : feedback?.kind === "service" ? (
              feedback.error.code === "NOT_CONNECTED" ? (
                <StatusNotice
                  variant="notConnected"
                  title="Envoi indisponible"
                  description={feedback.error.message}
                />
              ) : (
                <StatusNotice variant="error" title={feedback.error.message} />
              )
            ) : null}

            <AppText variant="small" tone="muted">
              Saisissez l'adresse e-mail utilisée lors de votre inscription. Vous recevrez un nouveau lien pour
              confirmer votre compte.
            </AppText>
            <TextField
              label="Adresse e-mail"
              value={email}
              onChangeText={setEmail}
              placeholder="votre@email.com"
              keyboardType="email-address"
              autoCapitalize="none"
              autoCorrect={false}
              autoComplete="email"
              textContentType="emailAddress"
              returnKeyType="send"
              onSubmitEditing={() => void submit()}
              editable={!submitting}
            />
            <Button
              label="Renvoyer l'e-mail de confirmation"
              leftIcon={<Mail size={18} color={colors.onPrimary} />}
              size="lg"
              fullWidth
              loading={submitting}
              loadingLabel="Envoi en cours..."
              onPress={() => void submit()}
            />
            <BackToLogin onPress={backToLogin} />
          </>
        )}
      </View>
    </Screen>
  );
}

function BackToLogin({ onPress, emphasis = false }: { onPress: () => void; emphasis?: boolean }) {
  const color = emphasis ? forest[700] : gray[500];
  return (
    <PressableScale
      feedback="opacity"
      accessibilityRole="link"
      accessibilityLabel="Retour à la connexion"
      onPress={onPress}
      hitSlop={4}
      style={styles.back}
    >
      <ArrowLeft size={16} color={color} />
      <AppText variant={emphasis ? "label" : "small"} style={{ color }}>
        Retour à la connexion
      </AppText>
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  header: { alignItems: "center", gap: spacing.sm },
  card: {
    gap: spacing.lg,
    padding: spacing.xl,
    borderWidth: 1,
    borderColor: gray[200],
    borderRadius: radius.lg,
    backgroundColor: colors.surface,
  },
  sent: { alignItems: "center", gap: spacing.md },
  sentIcon: {
    width: 56,
    height: 56,
    borderRadius: radius.full,
    borderWidth: 1,
    borderColor: forest[200],
    backgroundColor: forest[50],
    alignItems: "center",
    justifyContent: "center",
  },
  back: {
    flexDirection: "row",
    alignItems: "center",
    alignSelf: "center",
    gap: spacing.xs + 2,
    minHeight: touchTarget,
    paddingHorizontal: spacing.sm,
  },
});
