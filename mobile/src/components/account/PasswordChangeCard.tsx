import { useState } from "react";
import { StyleSheet, View } from "react-native";
import { KeyRound } from "lucide-react-native";

import { AppText, Button, Card, StatusNotice, TextField } from "@/components/ui";
import { PASSWORD_CHANGE_TEXTS as T, validatePasswordChange } from "@/domain/passwordChange";
import { PASSWORD_MIN_LENGTH } from "@/domain/validation/access";
import { services, type ServiceError } from "@/services";
import { colors, gray, spacing } from "@/theme";

type Status = { state: "closed" } | { state: "loading" } | { state: "failed"; error: ServiceError } | { state: "ready"; hasPassword: boolean };
type Feedback = { kind: "error" | "info"; title: string; message: string } | null;

/**
 * « Gestion du mot de passe » (SecurityPasswordDrawer du Web, ADR-107) : le statut du compte est lu à
 * l'ouverture seulement ; compte avec mot de passe → mot de passe actuel ; compte Google → code reçu
 * par e-mail. Le service applique les contrôles et messages du Web, puis ferme les autres sessions.
 * Les mots de passe ne quittent jamais ce formulaire, ne sont ni journalisés ni conservés après l'envoi.
 */
export function PasswordChangeCard() {
  const [status, setStatus] = useState<Status>({ state: "closed" });
  const [current, setCurrent] = useState("");
  const [otp, setOtp] = useState("");
  const [next, setNext] = useState("");
  const [confirm, setConfirm] = useState("");
  const [codeSent, setCodeSent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState<Feedback>(null);

  const reset = () => {
    setCurrent("");
    setOtp("");
    setNext("");
    setConfirm("");
    setCodeSent(false);
  };

  const open = async () => {
    setFeedback(null);
    setStatus({ state: "loading" });
    const result = await services.auth.getPasswordStatus();
    setStatus(result.ok ? { state: "ready", hasPassword: result.data.hasPassword } : { state: "failed", error: result.error });
  };

  const close = () => {
    reset();
    setStatus({ state: "closed" });
  };

  const sendCode = async () => {
    setBusy(true);
    setFeedback(null);
    const result = await services.auth.requestPasswordSetupCode();
    setBusy(false);
    if (result.ok) {
      setCodeSent(true);
      setFeedback({ kind: "info", title: T.codeSentTitle, message: result.data });
    } else setFeedback({ kind: "error", title: T.failed, message: result.error.message });
  };

  const submit = async (hasPassword: boolean) => {
    if (busy) return;
    const invalid = validatePasswordChange({ hasPassword, currentPassword: current, otp, newPassword: next, confirmPassword: confirm });
    if (invalid) {
      setFeedback({ kind: "error", title: T.failed, message: invalid });
      return;
    }
    setBusy(true);
    setFeedback(null);
    const result = await services.auth.changePassword({ currentPassword: hasPassword ? current : "", otp: hasPassword ? "" : otp, newPassword: next, confirmPassword: confirm });
    setBusy(false);
    if (result.ok) {
      reset();
      setStatus({ state: "closed" });
      setFeedback({ kind: "info", title: T.success, message: result.data.message });
    } else setFeedback({ kind: "error", title: T.failed, message: result.error.message });
  };

  const matching = confirm.length > 0 ? (next === confirm ? T.matching : T.notMatching) : null;

  return (
    <Card>
      <View style={styles.card}>
        <View style={styles.heading}>
          <KeyRound size={18} color={gray[700]} />
          <AppText variant="body" weight="bold">
            {T.title}
          </AppText>
        </View>

        {status.state === "closed" ? (
          <>
            <AppText variant="small" tone="muted">
              {T.changeIntro}
            </AppText>
            {feedback ? <StatusNotice variant={feedback.kind === "error" ? "error" : "info"} title={feedback.title} description={feedback.message} /> : null}
            <Button label={T.changeTitle} variant="outline" onPress={() => void open()} />
          </>
        ) : null}

        {status.state === "loading" ? (
          <AppText variant="small" tone="muted" accessibilityLiveRegion="polite">
            {T.checking}
          </AppText>
        ) : null}

        {status.state === "failed" ? (
          <>
            <StatusNotice
              variant={status.error.code === "NOT_CONNECTED" ? "notConnected" : "error"}
              title={T.statusFailedTitle}
              description={status.error.message}
            />
            <Button label={T.cancel} variant="ghost" onPress={close} />
          </>
        ) : null}

        {status.state === "ready" ? (
          <View style={styles.form} accessibilityLiveRegion="polite">
            <AppText variant="body" weight="bold" accessibilityRole="header">
              {status.hasPassword ? T.changeTitle : T.setupTitle}
            </AppText>
            {!status.hasPassword ? (
              <>
                <AppText variant="caption" style={styles.badge}>
                  {T.googleBadge}
                </AppText>
                <AppText variant="small" tone="muted">
                  {T.setupIntro}
                </AppText>
              </>
            ) : null}

            {status.hasPassword ? (
              <TextField
                label={T.current}
                required
                revealable
                value={current}
                onChangeText={setCurrent}
                placeholder={T.currentPlaceholder}
                autoComplete="current-password"
                textContentType="password"
                autoCapitalize="none"
                editable={!busy}
              />
            ) : (
              <>
                <Button
                  label={codeSent ? T.resendCode : T.sendCode}
                  variant="outline"
                  loading={busy && !codeSent}
                  disabled={busy}
                  onPress={() => void sendCode()}
                />
                <TextField
                  label={T.otp}
                  required
                  helper={T.otpHelper}
                  value={otp}
                  onChangeText={setOtp}
                  placeholder={T.otpPlaceholder}
                  keyboardType="number-pad"
                  autoComplete="one-time-code"
                  textContentType="oneTimeCode"
                  editable={!busy && codeSent}
                />
              </>
            )}

            <TextField
              label={T.next}
              required
              revealable
              helper={`${PASSWORD_MIN_LENGTH} caractères minimum.`}
              value={next}
              onChangeText={setNext}
              autoComplete="new-password"
              textContentType="newPassword"
              autoCapitalize="none"
              editable={!busy}
            />
            <TextField
              label={T.confirm}
              required
              revealable
              value={confirm}
              onChangeText={setConfirm}
              placeholder={T.confirmPlaceholder}
              autoComplete="new-password"
              textContentType="newPassword"
              autoCapitalize="none"
              editable={!busy}
            />
            {matching ? (
              <AppText variant="caption" style={{ color: next === confirm ? colors.primary : colors.dangerText }}>
                {matching}
              </AppText>
            ) : null}
            {feedback ? <StatusNotice variant={feedback.kind === "error" ? "error" : "info"} title={feedback.title} description={feedback.message} /> : null}
            <View style={styles.actions}>
              <View style={styles.flex}>
                <Button label={T.cancel} variant="outline" disabled={busy} onPress={close} />
              </View>
              <View style={styles.flex}>
                <Button
                  label={status.hasPassword ? T.submitChange : T.submitSetup}
                  loading={busy}
                  loadingLabel={T.checking}
                  disabled={!status.hasPassword && !codeSent}
                  onPress={() => void submit(status.hasPassword)}
                />
              </View>
            </View>
          </View>
        ) : null}
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  card: { gap: spacing.md },
  heading: { flexDirection: "row", alignItems: "center", gap: spacing.sm },
  form: { gap: spacing.md },
  badge: { color: gray[700], fontWeight: "600" },
  actions: { flexDirection: "row", gap: spacing.sm },
  flex: { flex: 1 },
});
