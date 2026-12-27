import { useRef, useState } from "react";
import { StyleSheet, View, type TextInputInstance } from "react-native";
import { Link, useRouter } from "expo-router";

import { AppText, BrandLogo, Button, Screen, StatusNotice, TextField } from "@/components/ui";
import { validateSignIn } from "@/domain/validation/access";
import { haptics } from "@/haptics";
import { services, type ServiceError } from "@/services";
import { useSession } from "@/session/SessionProvider";
import { colors, fontSize, spacing, touchTarget } from "@/theme";

/** Connexion par e-mail : textes repris de src/app/login/page.tsx et src/lib/actions/auth.ts. */
export default function LoginScreen() {
  const router = useRouter();
  const { setSession } = useSession();
  const passwordRef = useRef<TextInputInstance>(null);

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [serviceError, setServiceError] = useState<ServiceError | null>(null);

  const submit = async () => {
    setFormError(null);
    setServiceError(null);
    const invalid = validateSignIn({ email, password });
    if (invalid) {
      haptics.warning();
      setFormError(invalid);
      return;
    }
    setSubmitting(true);
    const result = await services.auth.signInWithPassword({ email: email.trim(), password });
    setSubmitting(false);
    if (!result.ok) {
      haptics.error();
      setServiceError(result.error);
      return;
    }
    haptics.success();
    setSession(result.data);
    router.replace("/");
  };

  return (
    <Screen scroll>
      <View style={styles.header}>
        <BrandLogo variant="horizontal" height={42} />
        <AppText variant="display" align="center" accessibilityRole="header">
          Connexion à votre espace
        </AppText>
        <AppText variant="small" tone="muted" align="center">
          Ou{" "}
          <Link href="/register" style={styles.link}>
            créer un nouveau compte
          </Link>
        </AppText>
      </View>

      {serviceError ? (
        <StatusNotice
          variant={serviceError.code === "NOT_CONNECTED" ? "notConnected" : "error"}
          title={serviceError.code === "NOT_CONNECTED" ? "Connexion indisponible" : "Connexion impossible"}
          description={serviceError.message}
        />
      ) : null}

      <View style={styles.form}>
        <TextField
          label="Adresse email"
          value={email}
          onChangeText={setEmail}
          placeholder="nom@domaine.com"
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
          value={password}
          onChangeText={setPassword}
          placeholder="••••••••"
          revealable
          autoCapitalize="none"
          autoCorrect={false}
          autoComplete="current-password"
          textContentType="password"
          returnKeyType="go"
          onSubmitEditing={() => void submit()}
          editable={!submitting}
          error={formError}
        />
        <View style={styles.links}>
          <Link href="/resend-confirmation" style={[styles.link, styles.small]}>
            Renvoyer l'e-mail de confirmation
          </Link>
          <Link href="/forgot-password" style={[styles.link, styles.small]}>
            Mot de passe oublié ?
          </Link>
        </View>
        <Button
          label="Se connecter"
          loading={submitting}
          loadingLabel="Connexion en cours..."
          size="lg"
          fullWidth
          onPress={() => void submit()}
        />
      </View>

      <AppText variant="caption" tone="muted" align="center">
        Plateforme B2B de mise en relation agricole — Vos données et vos transactions sont protégées.
      </AppText>
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: { alignItems: "center", gap: spacing.md, paddingTop: spacing.xl },
  form: { gap: spacing.lg },
  link: { color: colors.primary, fontWeight: "600" },
  links: { flexDirection: "row", flexWrap: "wrap", justifyContent: "space-between", columnGap: spacing.sm, marginVertical: -spacing.sm },
  // Ligne de 20 dp et marges : chaque lien offre une zone tactile entière.
  small: { paddingVertical: (touchTarget - 20) / 2, fontSize: fontSize.small, lineHeight: 20 },
});
