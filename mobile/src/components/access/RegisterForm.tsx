import { useRef, useState } from "react";
import { StyleSheet, View, type TextInputInstance } from "react-native";
import { Link, useRouter } from "expo-router";

import { AppText, BackLink, Button, Screen, StatusNotice, TextField } from "@/components/ui";
import type { AccountType } from "@/domain/access";
import { PASSWORD_MIN_LENGTH, validateSignUp } from "@/domain/validation/access";
import { haptics } from "@/haptics";
import { services, type ServiceError } from "@/services";
import { useSession } from "@/session/SessionProvider";
import { colors, gray, radius, spacing } from "@/theme";
import { ACCOUNT_TYPE_CONTENT } from "./accountTypeContent";
import { EmailSentCard } from "./EmailSentCard";
import { NoticeBox } from "./NoticeBox";

type Feedback = { kind: "validation"; message: string } | { kind: "service"; error: ServiceError } | null;

/**
 * Inscription Société ou Revendeur, étape 1 sur 2 (src/app/register/company|reseller/page.tsx).
 * Crée uniquement l'accès : le profil d'entreprise ou de revendeur est complété à l'onboarding et
 * aucune production n'est créée ici (BR-COMP-01 à 03). Le type de compte est transmis au serveur
 * comme `preferred_role` (BR-AUTH-01). L'inscription avec Google n'est pas proposée sur mobile.
 */
export function RegisterForm({ type }: { type: AccountType }) {
  const router = useRouter();
  const { setSession } = useSession();
  const content = ACCOUNT_TYPE_CONTENT[type];
  const { tint, Icon, register: texts } = content;

  const phoneRef = useRef<TextInputInstance>(null);
  const emailRef = useRef<TextInputInstance>(null);
  const passwordRef = useRef<TextInputInstance>(null);

  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<Feedback>(null);
  const [emailSent, setEmailSent] = useState(false);

  const submit = async () => {
    setFeedback(null);
    const invalid = validateSignUp(type, { fullName, email, password });
    if (invalid) {
      haptics.warning();
      setFeedback({ kind: "validation", message: invalid });
      return;
    }
    setSubmitting(true);
    const result = await services.auth.signUp({
      accountType: type,
      fullName: fullName.trim(),
      email: email.trim(),
      phone: phone.trim() || null,
      password,
    });
    setSubmitting(false);
    if (!result.ok) {
      haptics.error();
      setFeedback({ kind: "service", error: result.error });
      return;
    }
    haptics.success();
    setPassword("");
    if (result.data.kind === "emailConfirmationRequired") {
      setEmailSent(true);
      return;
    }
    setSession(result.data.session);
    router.replace("/");
  };

  if (emailSent) {
    return (
      <Screen scroll centered backgroundColor={tint.soft}>
        <EmailSentCard space={type} />
      </Screen>
    );
  }

  return (
    <Screen scroll backgroundColor={tint.soft}>
      <BackLink label="Retour au choix du profil" fallbackHref="/register" color={tint.badgeText} />

      <View style={styles.card}>
        <View style={styles.cardHeader}>
          <View style={[styles.iconBox, { backgroundColor: tint.iconBg }]}>
            <Icon size={24} color={tint.icon} />
          </View>
          <View style={styles.headerTexts}>
            <AppText variant="title" accessibilityRole="header">
              {texts.title}
            </AppText>
            <AppText variant="small" tone="muted">
              {texts.subtitle}
            </AppText>
          </View>
        </View>

        <NoticeBox space={type} Icon={texts.StepIcon} lead="Étape 1 sur 2 :">
          {texts.stepText}
        </NoticeBox>

        <View style={styles.form}>
          <TextField
            label={texts.fullNameLabel}
            required
            value={fullName}
            onChangeText={setFullName}
            placeholder={texts.fullNamePlaceholder}
            autoComplete="name"
            textContentType="name"
            autoCapitalize="words"
            returnKeyType="next"
            submitBehavior="submit"
            onSubmitEditing={() => phoneRef.current?.focus()}
            editable={!submitting}
          />
          <TextField
            ref={phoneRef}
            label={texts.phoneLabel}
            value={phone}
            onChangeText={setPhone}
            placeholder={texts.phonePlaceholder}
            keyboardType="phone-pad"
            autoComplete="tel"
            textContentType="telephoneNumber"
            returnKeyType="next"
            submitBehavior="submit"
            onSubmitEditing={() => emailRef.current?.focus()}
            editable={!submitting}
          />
          <TextField
            ref={emailRef}
            label={texts.emailLabel}
            required
            value={email}
            onChangeText={setEmail}
            placeholder={texts.emailPlaceholder}
            keyboardType="email-address"
            autoCapitalize="none"
            autoCorrect={false}
            autoComplete="email"
            textContentType="emailAddress"
            returnKeyType="next"
            submitBehavior="submit"
            onSubmitEditing={() => passwordRef.current?.focus()}
            editable={!submitting}
          />
          <TextField
            ref={passwordRef}
            label="Mot de passe"
            required
            value={password}
            onChangeText={setPassword}
            placeholder={`Au moins ${PASSWORD_MIN_LENGTH} caractères`}
            revealable
            autoCapitalize="none"
            autoCorrect={false}
            autoComplete="new-password"
            textContentType="newPassword"
            returnKeyType="go"
            onSubmitEditing={() => void submit()}
            editable={!submitting}
          />

          {feedback?.kind === "validation" ? (
            <StatusNotice variant="error" title={feedback.message} />
          ) : feedback?.kind === "service" ? (
            feedback.error.code === "NOT_CONNECTED" ? (
              <StatusNotice
                variant="notConnected"
                title="Inscription indisponible"
                description={feedback.error.message}
              />
            ) : (
              <StatusNotice variant="error" title={feedback.error.message} />
            )
          ) : null}

          <Button
            label={texts.submitLabel}
            variant={content.buttonVariant}
            size="lg"
            fullWidth
            loading={submitting}
            loadingLabel="Création du compte en cours..."
            onPress={() => void submit()}
          />
        </View>

        <View style={styles.footer}>
          <AppText variant="small" tone="muted" align="center">
            Vous possédez déjà un compte ?{" "}
            <Link href="/login" style={[styles.link, { color: tint.solid }]}>
              Connectez-vous ici
            </Link>
          </AppText>
        </View>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  card: {
    gap: spacing.xl,
    padding: spacing.xl,
    borderWidth: 1,
    borderColor: gray[200],
    borderRadius: radius.lg,
    backgroundColor: colors.surface,
  },
  cardHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    paddingBottom: spacing.xl,
    borderBottomWidth: 1,
    borderBottomColor: gray[100],
  },
  iconBox: { width: 48, height: 48, borderRadius: radius.md, alignItems: "center", justifyContent: "center" },
  headerTexts: { flex: 1, gap: 2 },
  form: { gap: spacing.lg + 4 },
  footer: { paddingTop: spacing.xl, borderTopWidth: 1, borderTopColor: gray[100] },
  link: { fontWeight: "600", textDecorationLine: "underline" },
});
