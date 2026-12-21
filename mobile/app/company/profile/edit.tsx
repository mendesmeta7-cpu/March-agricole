import { useState } from "react";
import { Alert, ScrollView, StyleSheet, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { usePreventRemove, useRouter } from "expo-router";
import { CheckCircle2 } from "lucide-react-native";

import { PhotoPickerField } from "@/components/company";
import { DetailState } from "@/components/reseller";
import { AppText, Button, StatusNotice, TextField } from "@/components/ui";
import { COMPANY_PROFILE_EDIT_TEXTS as T, COMPANY_PROFILE_TEXTS, type CompanyProfile } from "@/domain/companyProfile";
import { PHOTO_MESSAGES, type PhotoFile } from "@/domain/photo";
import { validateCompanyProfile } from "@/domain/validation/companyProfile";
import { haptics } from "@/haptics";
import { useMyCompanyProfile } from "@/hooks/company";
import { UNEXPECTED_ERROR } from "@/lib/resource";
import { PreviewBanner } from "@/preview/PreviewBanner";
import type { ServiceError } from "@/services";
import { useServices } from "@/services/useServices";
import { colors, gray, radius, spacing } from "@/theme";

/**
 * Modifier le profil de la société (CompanyEditProfileDrawer du Web), en plein écran : raison
 * sociale (obligatoire), présentation, téléphone, e-mail, ville, adresse, logo (nouveau ou retiré,
 * ADR-107 ; « Supprimer » l'emporte, comme sur le Web). Le serveur vérifie les droits
 * (propriétaire, administrateur ou créateur de la société) et reste seul juge.
 */
export default function EditCompanyProfileScreen() {
  const { state, reload } = useMyCompanyProfile();
  return (
    <SafeAreaView edges={["bottom"]} style={styles.fill}>
      {state.status === "success" ? (
        <EditForm profile={state.data} />
      ) : (
        <ScrollView contentContainerStyle={styles.content}>
          <PreviewBanner />
          <DetailState state={state} onRetry={reload} unavailableTitle="Profil indisponible" notFoundTitle="Profil introuvable">
            {() => null}
          </DetailState>
        </ScrollView>
      )}
    </SafeAreaView>
  );
}

function EditForm({ profile }: { profile: CompanyProfile }) {
  const router = useRouter();
  const services = useServices();
  const [name, setName] = useState(profile.name);
  const [description, setDescription] = useState(profile.description ?? "");
  const [phone, setPhone] = useState(profile.phone ?? "");
  const [email, setEmail] = useState(profile.email ?? "");
  const [city, setCity] = useState(profile.city ?? "");
  const [address, setAddress] = useState(profile.address ?? "");
  const [logo, setLogo] = useState<PhotoFile | null>(null);
  const [removeLogo, setRemoveLogo] = useState(false);
  const [nameError, setNameError] = useState<string | undefined>(undefined);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<ServiceError | null>(null);
  const [dirty, setDirty] = useState(false);

  // Chaque champ marque la saisie comme commencée.
  const field = (set: (value: string) => void) => (value: string) => {
    if (!dirty) setDirty(true);
    set(value);
  };

  // Protection de la saisie : retour (en-tête, geste, bouton Retour d'Android, « Annuler ») avec confirmation.
  const disablePrevention = usePreventRemove(dirty, ({ repeat }) => {
    Alert.alert("Abandonner les modifications ?", "Vos modifications ne sont pas enregistrées et seront perdues.", [
      { text: "Continuer la saisie", style: "cancel" },
      {
        text: "Abandonner",
        style: "destructive",
        onPress: () => {
          setDirty(false);
          repeat();
        },
      },
    ]);
  });

  const submit = async () => {
    if (submitting) return;
    setSubmitError(null);
    const check = validateCompanyProfile({ name, description, phone, email, city, address });
    if (!check.ok) {
      setNameError(check.error);
      haptics.warning();
      return;
    }
    setNameError(undefined);
    setSubmitting(true);
    let result;
    try {
      result = await services.profile.updateCompanyProfile({ ...check.value, logo, removeLogo: !logo && removeLogo });
    } catch {
      result = { ok: false as const, error: UNEXPECTED_ERROR };
    }
    setSubmitting(false);
    if (result.ok) {
      haptics.success();
      setDirty(false);
      disablePrevention();
      router.back();
      return;
    }
    // Envoi refusé ou échoué, « non connecté » compris : retour d'erreur (ADR-075).
    haptics.error();
    setSubmitError(result.error);
  };

  return (
    <>
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <PreviewBanner />
        <View style={styles.titleBlock}>
          <AppText variant="title" accessibilityRole="header">
            {T.title}
          </AppText>
          <AppText variant="small" tone="muted">
            {T.description}
          </AppText>
        </View>

        <PhotoPickerField
          label={T.logo}
          helper={`${T.logoHelper}. ${T.logoFormats}`}
          currentUrl={profile.logoUrl}
          value={logo}
          onChange={(next) => {
            if (!dirty) setDirty(true);
            setLogo(next);
          }}
          sizeMessage={PHOTO_MESSAGES.logoTooLarge}
          kind="logo"
          aspect={[1, 1]}
          removeLabel={T.logoRemove}
          removed={removeLogo}
          onRemovedChange={(next) => {
            if (!dirty) setDirty(true);
            setRemoveLogo(next);
          }}
          disabled={submitting}
        />

        <TextField
          label={T.name}
          required
          helper={T.nameHelper}
          value={name}
          onChangeText={(value) => {
            field(setName)(value);
            if (nameError) setNameError(undefined);
          }}
          error={nameError}
          placeholder={T.namePlaceholder}
          autoComplete="organization"
          textContentType="organizationName"
          editable={!submitting}
        />
        <TextField
          label={T.descriptionLabel}
          optional
          multiline
          helper={T.descriptionHelper}
          value={description}
          onChangeText={field(setDescription)}
          placeholder={T.descriptionPlaceholder}
          editable={!submitting}
        />

        <AppText variant="label" accessibilityRole="header" style={styles.section}>
          {T.contactSection}
        </AppText>
        <TextField
          label={T.phone}
          optional
          value={phone}
          onChangeText={field(setPhone)}
          placeholder={T.phonePlaceholder}
          keyboardType="phone-pad"
          autoComplete="tel"
          textContentType="telephoneNumber"
          editable={!submitting}
        />
        <TextField
          label={T.email}
          optional
          value={email}
          onChangeText={field(setEmail)}
          placeholder={T.emailPlaceholder}
          keyboardType="email-address"
          autoCapitalize="none"
          autoComplete="email"
          textContentType="emailAddress"
          editable={!submitting}
        />

        <AppText variant="label" accessibilityRole="header" style={styles.section}>
          {T.locationSection}
        </AppText>
        <TextField
          label={T.city}
          optional
          value={city}
          onChangeText={field(setCity)}
          placeholder={T.cityPlaceholder}
          autoComplete="postal-address-locality"
          editable={!submitting}
        />
        <TextField
          label={T.address}
          optional
          multiline
          value={address}
          onChangeText={field(setAddress)}
          placeholder={T.addressPlaceholder}
          autoComplete="street-address"
          editable={!submitting}
        />

        <View style={styles.note}>
          <AppText variant="caption" tone="muted" style={styles.flex}>
            {COMPANY_PROFILE_TEXTS.editRights}
          </AppText>
        </View>

        {submitError ? (
          <StatusNotice
            variant={submitError.code === "NOT_CONNECTED" ? "notConnected" : "error"}
            title={submitError.code === "NOT_CONNECTED" ? "Modifications non envoyées" : T.errorTitle}
            description={submitError.message}
          />
        ) : null}
      </ScrollView>

      <View style={styles.footer}>
        <Button
          label={T.save}
          size="lg"
          fullWidth
          loading={submitting}
          loadingLabel={T.saving}
          leftIcon={<CheckCircle2 size={18} color={colors.onPrimary} />}
          onPress={() => void submit()}
        />
        <Button label="Annuler" variant="ghost" fullWidth disabled={submitting} onPress={() => router.back()} />
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1, backgroundColor: colors.background },
  content: { padding: spacing.lg, gap: spacing.lg },
  flex: { flex: 1 },
  titleBlock: { gap: spacing.xs },
  section: { marginTop: spacing.xs, paddingBottom: spacing.xs, borderBottomWidth: 1, borderBottomColor: gray[200] },
  note: {
    flexDirection: "row",
    gap: spacing.sm,
    padding: spacing.md,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: gray[200],
    backgroundColor: gray[50],
  },
  footer: {
    gap: spacing.xs,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
    paddingBottom: spacing.sm,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    backgroundColor: colors.surface,
  },
});
