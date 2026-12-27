import { useCallback, useEffect, useState } from "react";
import { StyleSheet, View } from "react-native";
import { MonitorSmartphone, UserX } from "lucide-react-native";

import { AppText, Button, Card, StatusNotice, TextField, confirmAction } from "@/components/ui";
import { formatDate } from "@/lib/format";
import { push } from "@/notifications/push";
import { exitPreview } from "@/preview/store";
import { services, type ServiceError } from "@/services";
import type { AccountDeletionStatus } from "@/services/contracts/account";
import { useSession } from "@/session/SessionProvider";
import { colors, gray, spacing } from "@/theme";
import { PasswordChangeCard } from "./PasswordChangeCard";

type Feedback = { kind: "error" | "info"; title: string; message: string } | null;

/**
 * « Sécurité et session » des profils Société et Revendeur (phase Mobile, 2026-12-19), comme l'onglet
 * du même nom sur le Web (SignOutEverywhereCard, AccountDeletionCard) :
 * - « Fermer toutes les sessions » : action distincte de « Se déconnecter », qui ne ferme que cet
 *   appareil (décision du propriétaire du 2026-12-18) ;
 * - « Gestion du mot de passe » (ADR-107) : modification avec le mot de passe actuel, ou première
 *   définition par code reçu par e-mail (compte Google), puis fermeture des autres sessions ;
 * - « Supprimer mon compte » (D-23) : demande traitée par l'administration, annulable tant qu'elle est
 *   en attente.
 */
export function AccountSecuritySection() {
  return (
    <View style={styles.section}>
      <AppText variant="lead" weight="bold" accessibilityRole="header">
        Sécurité et session
      </AppText>
      <PasswordChangeCard />
      <SignOutEverywhereCard />
      <AccountDeletionCard />
    </View>
  );
}

function SignOutEverywhereCard() {
  const { setSession } = useSession();
  const [closing, setClosing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const closeAll = async () => {
    setClosing(true);
    setError(null);
    // Plus aucun téléphone de ce compte ne doit être prévenu (ADR-110).
    await push.beforeSignOut(true);
    const result = await services.auth.signOutEverywhere();
    setClosing(false);
    if (result.ok) {
      exitPreview();
      setSession(null);
    } else setError(result.error.message);
  };

  const confirm = async () => {
    const confirmed = await confirmAction({
      title: "Fermer toutes les sessions",
      message:
        "Toutes les sessions de ce compte seront fermées, sur cet appareil comme sur les autres (navigateurs et application mobile).",
      consequence: "Il faudra vous reconnecter partout.",
      confirmLabel: "Tout fermer",
      tone: "danger",
    });
    if (confirmed) await closeAll();
  };

  return (
    <Card>
      <View style={styles.card}>
        <View style={styles.heading}>
          <MonitorSmartphone size={18} color={gray[700]} />
          <AppText variant="body" weight="bold">
            Fermer toutes les sessions
          </AppText>
        </View>
        <AppText variant="small" tone="muted">
          Déconnecte ce compte de tous les appareils : navigateurs et application mobile.
        </AppText>
        {error ? <StatusNotice variant="error" title="Fermeture impossible" description={error} /> : null}
        <Button
          label="Fermer toutes les sessions"
          variant="outline"
          loading={closing}
          loadingLabel="Fermeture en cours..."
          onPress={() => void confirm()}
        />
      </View>
    </Card>
  );
}

function AccountDeletionCard() {
  const [status, setStatus] = useState<AccountDeletionStatus | null>(null);
  const [statusError, setStatusError] = useState<ServiceError | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState<Feedback>(null);

  const load = useCallback(async () => {
    const result = await services.accountDeletion.getStatus();
    if (result.ok) {
      setStatus(result.data);
      setStatusError(null);
    } else {
      setStatus(null);
      setStatusError(result.error);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const send = async () => {
    setBusy(true);
    setFeedback(null);
    const result = await services.accountDeletion.request(reason);
    setBusy(false);
    if (!result.ok) {
      setFeedback({ kind: "error", title: "Demande non envoyée", message: result.error.message });
      return;
    }
    setFormOpen(false);
    setReason("");
    setFeedback({ kind: "info", title: "Demande transmise.", message: result.data });
    await load();
  };

  const cancelRequest = async () => {
    setBusy(true);
    setFeedback(null);
    const result = await services.accountDeletion.cancel();
    setBusy(false);
    if (!result.ok) {
      setFeedback({ kind: "error", title: "Annulation impossible", message: result.error.message });
      return;
    }
    setFeedback({ kind: "info", title: "Demande annulée.", message: result.data });
    await load();
  };

  const loading = status === null && statusError === null;

  return (
    <Card>
      <View style={styles.card}>
        <View style={styles.heading}>
          <UserX size={18} color={colors.danger} />
          <AppText variant="body" weight="bold">
            Supprimer mon compte
          </AppText>
        </View>
        <AppText variant="small" tone="muted">
          La demande est traitée par l&apos;administration. Vos données personnelles seront anonymisées et la connexion
          bloquée ; l&apos;historique commercial (commandes, livraisons) est conservé.
        </AppText>

        {loading ? (
          <AppText variant="small" tone="muted">
            Vérification de l&apos;état de votre compte…
          </AppText>
        ) : null}
        {statusError ? (
          <StatusNotice
            variant={statusError.code === "NOT_CONNECTED" ? "notConnected" : "unavailable"}
            title="État de la demande non vérifié"
            description={
              statusError.code === "NOT_CONNECTED"
                ? statusError.message
                : "L'état de votre demande n'a pas pu être vérifié. Réessayez plus tard ou contactez l'administration."
            }
          />
        ) : null}
        {status?.state === "pending" ? (
          <AppText variant="small" style={styles.pending}>
            Demande envoyée le {formatDate(status.requestedAt, "long")}, en attente de traitement par l&apos;administration.
          </AppText>
        ) : null}
        {feedback ? (
          <StatusNotice variant={feedback.kind === "error" ? "error" : "info"} title={feedback.title} description={feedback.message} />
        ) : null}

        {status?.state === "pending" ? (
          <Button
            label="Annuler ma demande"
            variant="outline"
            loading={busy}
            loadingLabel="Annulation…"
            onPress={() => void cancelRequest()}
          />
        ) : null}

        {status?.state === "none" && !formOpen ? (
          <Button
            label="Demander la suppression"
            variant="danger"
            onPress={() => {
              setFeedback(null);
              setFormOpen(true);
            }}
          />
        ) : null}

        {status?.state === "none" && formOpen ? (
          <View style={styles.form} accessibilityLiveRegion="polite">
            <AppText variant="body" weight="bold" accessibilityRole="header">
              Demander la suppression de votre compte ?
            </AppText>
            <AppText variant="small" tone="muted">
              L&apos;administration vérifiera qu&apos;aucune commande n&apos;est en cours, puis anonymisera vos données
              personnelles et bloquera la connexion. Vos commandes et livraisons passées restent conservées pour
              l&apos;historique de vos partenaires. Vous pourrez annuler la demande tant qu&apos;elle n&apos;est pas traitée.
            </AppText>
            <TextField
              label="Motif"
              optional
              value={reason}
              onChangeText={setReason}
              multiline
              maxLength={1000}
              editable={!busy}
            />
            <View style={styles.actions}>
              <View style={styles.flex}>
                <Button label="Annuler" variant="outline" disabled={busy} onPress={() => setFormOpen(false)} />
              </View>
              <View style={styles.flex}>
                <Button
                  label="Envoyer la demande"
                  variant="danger"
                  loading={busy}
                  loadingLabel="Envoi…"
                  onPress={() => void send()}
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
  section: { gap: spacing.md },
  card: { gap: spacing.md },
  heading: { flexDirection: "row", alignItems: "center", gap: spacing.sm },
  pending: { color: gray[700] },
  form: { gap: spacing.md },
  actions: { flexDirection: "row", gap: spacing.sm },
  flex: { flex: 1 },
});
