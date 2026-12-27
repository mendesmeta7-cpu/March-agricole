import { useState } from "react";
import { StyleSheet, View } from "react-native";
import { useRouter } from "expo-router";
import { CheckCircle2, Mail } from "lucide-react-native";

import { DetailState } from "@/components/reseller";
import { AppText, Button, FormScreen, FormTitle, Screen, SelectField, StatusNotice, TextField } from "@/components/ui";
import type { ResellerType } from "@/domain/access";
import { RESELLER_TYPE_EDIT_OPTIONS, type ResellerProfile } from "@/domain/profile";
import { isResellerType, RESELLER_TYPE_PLACEHOLDER } from "@/domain/validation/access";
import { validateGeneralProfile } from "@/domain/validation/profile";
import { haptics } from "@/haptics";
import { useResellerProfile } from "@/hooks/profile";
import { LEAVE_EDIT_TEXTS, useDirtyForm } from "@/hooks/useLeaveGuard";
import { UNEXPECTED_ERROR } from "@/lib/resource";
import { PreviewBanner } from "@/preview/PreviewBanner";
import type { ServiceError } from "@/services";
import { useServices } from "@/services/useServices";
import { colors, gray, radius, spacing } from "@/theme";

/**
 * Modifier mon profil (ResellerEditProfileDrawer du Web), en plein écran : nom complet du titulaire
 * (obligatoire), dénomination commerciale, typologie, téléphone. L'e-mail de connexion est affiché
 * sans pouvoir être modifié. Le serveur (updateResellerGeneralProfileAction) reste seul juge.
 */
export default function EditResellerProfileScreen() {
  const { state, reload } = useResellerProfile();
  if (state.status === "success") return <EditForm profile={state.data} />;
  return (
    <Screen edges={["bottom"]} scroll>
      <PreviewBanner />
      <DetailState state={state} onRetry={reload} unavailableTitle="Profil indisponible" notFoundTitle="Profil introuvable">
        {() => null}
      </DetailState>
    </Screen>
  );
}

function EditForm({ profile }: { profile: ResellerProfile }) {
  const router = useRouter();
  const services = useServices();
  const [fullName, setFullName] = useState(profile.fullName ?? "");
  const [businessName, setBusinessName] = useState(profile.businessName ?? "");
  // Mission A5 (BR-RES-04) : le type enregistré est repris tel quel ; à défaut, état neutre et choix exigé.
  const [resellerType, setResellerType] = useState<ResellerType | "">(
    isResellerType(profile.resellerType) ? profile.resellerType : ""
  );
  const [phone, setPhone] = useState(profile.phone ?? "");
  const [errors, setErrors] = useState<{ fullName?: string; resellerType?: string }>({});
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<ServiceError | null>(null);
  const [attempt, setAttempt] = useState(0);
  const { touch, release } = useDirtyForm(LEAVE_EDIT_TEXTS);

  const submit = async () => {
    if (submitting) return;
    setSubmitError(null);
    const check = validateGeneralProfile({ fullName, businessName, resellerType, phone });
    if (!check.ok) {
      setErrors(check.errors);
      setAttempt((n) => n + 1);
      haptics.warning();
      return;
    }
    setErrors({});
    setSubmitting(true);
    let result;
    try {
      result = await services.profile.updateResellerGeneral(check.value);
    } catch {
      result = { ok: false as const, error: UNEXPECTED_ERROR };
    }
    setSubmitting(false);
    if (result.ok) {
      haptics.success();
      release();
      router.back();
      return;
    }
    // Envoi refusé ou échoué, « non connecté » compris : retour d'erreur (ADR-075).
    haptics.error();
    setSubmitError(result.error);
  };

  return (
    <FormScreen
      errorKey={attempt}
      notice={
        submitError ? (
          <StatusNotice
            variant={submitError.code === "NOT_CONNECTED" ? "notConnected" : "error"}
            title={submitError.code === "NOT_CONNECTED" ? "Modifications non envoyées" : "Le profil n'a pas été mis à jour"}
            description={submitError.message}
          />
        ) : null
      }
      primary={
        <Button
          label="Enregistrer les modifications"
          size="lg"
          fullWidth
          loading={submitting}
          loadingLabel="Enregistrement en cours..."
          leftIcon={<CheckCircle2 size={18} color={colors.onPrimary} />}
          onPress={() => void submit()}
        />
      }
      secondary={
        <Button label="Annuler" variant="ghost" fullWidth disabled={submitting} onPress={() => router.back()} />
      }
    >
      <PreviewBanner />
      <FormTitle
        title="Modifier mon profil"
        description="Mettez à jour vos coordonnées personnelles et votre raison sociale."
      />

      <TextField
        label="Nom complet du titulaire"
        required
        helper="Votre nom et prénom tels qu'ils apparaîtront sur les bons de commande."
        value={fullName}
        onChangeText={(v) => {
          touch();
          setFullName(v);
        }}
        error={errors.fullName}
        placeholder="Ex : Joseph Kabongo"
        autoComplete="name"
        textContentType="name"
        editable={!submitting}
      />
      <TextField
        label="Dénomination commerciale / Établissement"
        optional
        helper="Nom de votre boutique, entrepôt ou société de distribution."
        value={businessName}
        onChangeText={(v) => {
          touch();
          setBusinessName(v);
        }}
        placeholder="Ex : Établissements Kabongo & Fils"
        autoComplete="organization"
        textContentType="organizationName"
        editable={!submitting}
      />
      <SelectField
        label="Typologie de revendeur"
        required
        helper="Définit votre mode d'approvisionnement auprès des sociétés."
        options={RESELLER_TYPE_EDIT_OPTIONS}
        value={resellerType}
        error={errors.resellerType}
        onChange={(v) => {
          touch();
          setResellerType(isResellerType(v) ? v : "");
        }}
        placeholder={RESELLER_TYPE_PLACEHOLDER}
        disabled={submitting}
      />
      <TextField
        label="Numéro de téléphone"
        optional
        helper="Utilisé par les exploitants et transporteurs pour coordonner les arrivages."
        value={phone}
        onChangeText={(v) => {
          touch();
          setPhone(v);
        }}
        placeholder="Ex : +243 81 234 5678"
        keyboardType="phone-pad"
        autoComplete="tel"
        textContentType="telephoneNumber"
        editable={!submitting}
      />

      <View style={styles.readonly}>
        <View style={styles.readonlyHead}>
          <AppText variant="caption" weight="bold" tone="muted" style={styles.caps}>
            Adresse e-mail de connexion
          </AppText>
          <View style={styles.lockBadge}>
            <AppText variant="caption" tone="secondary">
              Non modifiable
            </AppText>
          </View>
        </View>
        <View style={styles.email}>
          <Mail size={14} color={gray[500]} />
          <AppText variant="small" weight="medium" style={styles.flex}>
            {profile.email ?? "Non renseignée"}
          </AppText>
        </View>
        <AppText variant="caption" tone="muted">
          Cette adresse e-mail sert d'identifiant de connexion sécurisé pour votre compte.
        </AppText>
      </View>
    </FormScreen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  caps: { textTransform: "uppercase", letterSpacing: 0.6, flex: 1 },
  readonly: {
    gap: spacing.xs,
    padding: spacing.md,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: gray[200],
    backgroundColor: gray[50],
  },
  readonlyHead: { flexDirection: "row", alignItems: "center", gap: spacing.sm },
  lockBadge: { paddingHorizontal: spacing.sm, paddingVertical: 2, borderRadius: radius.sm, backgroundColor: gray[200] },
  email: { flexDirection: "row", alignItems: "center", gap: 6 },
});
