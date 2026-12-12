import { useState } from "react";
import { Alert, ScrollView, StyleSheet, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { usePreventRemove, useRouter } from "expo-router";
import { AlertTriangle, MapPin } from "lucide-react-native";

import { DetailState } from "@/components/reseller";
import { AppText, Button, CheckboxField, SelectField, StatusNotice, TextField } from "@/components/ui";
import { TERRITORY_CHANGE_WARNING, type ResellerProfile } from "@/domain/profile";
import { validateLocation } from "@/domain/validation/profile";
import { haptics } from "@/haptics";
import { useProvinces, useResellerProfile } from "@/hooks/profile";
import { UNEXPECTED_ERROR } from "@/lib/resource";
import { PreviewBanner } from "@/preview/PreviewBanner";
import type { ServiceError } from "@/services";
import { useServices } from "@/services/useServices";
import { amber, colors, radius, spacing } from "@/theme";

/**
 * Modifier le territoire principal (ResellerEditLocationDrawer du Web) : province de rattachement
 * (obligatoire, elle détermine l'éligibilité aux campagnes, BR-RES-02), ville, adresse ou dépôt
 * habituel, et confirmation obligatoire de l'effet sur l'éligibilité. Les commandes déjà passées
 * gardent leur destination. Le serveur (updateResellerLocationAction) reste seul juge.
 */
export default function EditResellerTerritoryScreen() {
  const { state, reload } = useResellerProfile();
  return (
    <SafeAreaView edges={["bottom"]} style={styles.fill}>
      {state.status === "success" ? (
        <TerritoryForm profile={state.data} />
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

function TerritoryForm({ profile }: { profile: ResellerProfile }) {
  const router = useRouter();
  const services = useServices();
  const provinces = useProvinces(profile.countryId);
  const [provinceId, setProvinceId] = useState<string | null>(profile.provinceId);
  const [city, setCity] = useState(profile.city ?? "");
  const [address, setAddress] = useState(profile.deliveryAddress ?? "");
  const [confirmed, setConfirmed] = useState(false);
  const [errors, setErrors] = useState<{ province?: string; confirmation?: string }>({});
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<ServiceError | null>(null);
  const [dirty, setDirty] = useState(false);

  const touch = () => {
    if (!dirty) setDirty(true);
  };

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

  const provinceList = provinces.state.status === "success" ? provinces.state.data : [];
  const options = provinceList.map((p) => ({ value: p.id, label: `${p.name} (${p.code})` }));
  const selectedName =
    provinceList.find((p) => p.id === provinceId)?.name ??
    (provinceId === profile.provinceId ? profile.provinceName : null);
  const canSubmit = provinces.state.status === "success";

  const submit = async () => {
    if (submitting || !canSubmit) return;
    setSubmitError(null);
    const check = validateLocation({ provinceId, city, deliveryAddress: address, confirmed });
    if (!check.ok) {
      setErrors(check.errors);
      haptics.warning();
      return;
    }
    setErrors({});
    setSubmitting(true);
    let result;
    try {
      result = await services.profile.updateResellerLocation(check.value);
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
            Modifier le territoire principal
          </AppText>
          <AppText variant="small" tone="muted">
            Définissez votre région de livraison principale et vos points de chute habituels.
          </AppText>
        </View>

        {provinces.state.status === "error" ? (
          <StatusNotice
            variant={provinces.state.error.code === "NOT_CONNECTED" ? "notConnected" : "unavailable"}
            title="Provinces indisponibles"
            description={
              provinces.state.error.code === "NOT_CONNECTED"
                ? provinces.state.error.message
                : `${provinces.state.error.message} La liste des provinces n'a pas pu être chargée.`
            }
            onRetry={provinces.state.error.code === "NOT_CONNECTED" ? undefined : provinces.reload}
          />
        ) : null}

        <SelectField
          label="Province de rattachement principale"
          required
          helper="Conditionne l'accès direct aux campagnes des sociétés desservant cette région."
          options={options}
          value={provinceId ?? ""}
          placeholder={provinces.state.status === "loading" ? "Chargement des provinces…" : "Sélectionnez votre province"}
          searchable
          searchPlaceholder="Rechercher une province"
          error={errors.province}
          disabled={!canSubmit || submitting}
          onChange={(v) => {
            touch();
            if (v !== provinceId) setConfirmed(false); // Nouvelle province : nouvelle confirmation (Web).
            setProvinceId(v);
          }}
        />
        <TextField
          label="Ville / Commune ou marché"
          optional
          helper="Ville où vous effectuez principalement vos réceptions ou votre négoce."
          value={city}
          onChangeText={(v) => {
            touch();
            setCity(v);
          }}
          placeholder="Ex : Matadi, Kinshasa, Lubumbashi..."
          autoComplete="postal-address-locality"
          editable={!submitting}
        />
        <TextField
          label="Adresse ou dépôt habituel de retrait"
          optional
          multiline
          helper="Précision utile pour les exploitants lors de la préparation des dépôts de retrait."
          value={address}
          onChangeText={(v) => {
            touch();
            setAddress(v);
          }}
          placeholder="Ex : Entrepôt B3, Marché Central, Avenue Kasa-Vubu..."
          editable={!submitting}
        />

        <View style={styles.warning}>
          <View style={styles.warningHead}>
            <AlertTriangle size={16} color={amber[700]} />
            <AppText variant="small" weight="bold" style={styles.warningTitle}>
              Règle d'intégrité historique et d'éligibilité
            </AppText>
          </View>
          <AppText variant="caption" style={styles.warningText}>
            {TERRITORY_CHANGE_WARNING}
          </AppText>
          <CheckboxField
            checked={confirmed}
            onChange={(value) => {
              touch();
              setConfirmed(value);
            }}
            disabled={!provinceId || submitting}
            error={errors.confirmation}
            accessibilityLabel={`Je confirme vouloir rattacher mon compte à ${selectedName ?? "cette province"}.`}
            label={
              <>
                Je confirme vouloir rattacher mon compte à{" "}
                <AppText variant="small" weight="bold">
                  {selectedName ?? "cette province"}
                </AppText>
                .
              </>
            }
          />
        </View>

        {submitError ? (
          <StatusNotice
            variant={submitError.code === "NOT_CONNECTED" ? "notConnected" : "error"}
            title={submitError.code === "NOT_CONNECTED" ? "Modifications non envoyées" : "Le territoire n'a pas été mis à jour"}
            description={submitError.message}
          />
        ) : null}
      </ScrollView>

      <View style={styles.footer}>
        <Button
          label="Enregistrer le territoire"
          variant="accent"
          size="lg"
          fullWidth
          disabled={!canSubmit}
          loading={submitting}
          loadingLabel="Enregistrement en cours..."
          leftIcon={<MapPin size={18} color={colors.onPrimary} />}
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
  titleBlock: { gap: spacing.xs },
  warning: {
    gap: spacing.sm,
    padding: spacing.md,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: amber[200],
    backgroundColor: amber[50],
  },
  warningHead: { flexDirection: "row", alignItems: "center", gap: spacing.sm },
  warningTitle: { flex: 1, color: amber[900] },
  warningText: { color: amber[900] },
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
