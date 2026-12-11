import { useState } from "react";
import { Alert, ScrollView, StyleSheet, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useLocalSearchParams, usePreventRemove, useRouter } from "expo-router";
import { Building2, Info, Sprout, TrendingUp } from "lucide-react-native";

import { Chip, DetailState, MediaImage } from "@/components/reseller";
import { AppText, Button, SelectField, StatusNotice, TextField } from "@/components/ui";
import { haptics } from "@/haptics";
import { DEMAND_TEXTS, PRODUCTION_DEMAND_STATUS_LABELS, type DemandFormOptions } from "@/domain/demands";
import type { ProductionDetail } from "@/domain/reseller";
import { PRODUCTION_STATUS_LABELS } from "@/domain/status";
import { PROFILE_TERRITORY_HINT, PROVINCE_PLACEHOLDER, savedSelection } from "@/domain/territorySelection";
import { validateProductionDemand } from "@/domain/validation/demand";
import { useDemandFormOptions } from "@/hooks/demands";
import { useProduction } from "@/hooks/reseller";
import { formatQuantityWithUnit } from "@/lib/format";
import { UNEXPECTED_ERROR } from "@/lib/resource";
import { resellerRoutes } from "@/navigation/resellerRoutes";
import { PreviewBanner } from "@/preview/PreviewBanner";
import type { ServiceError } from "@/services";
import { useServices } from "@/services/useServices";
import { amber, colors, emerald, gray, radius, spacing } from "@/theme";

/**
 * Faire une demande sur une production (ProductionDemandModal du Web), en plein écran : volume,
 * province de destination, ville, période, notes. Le serveur vérifie que la production accepte des
 * demandes, crée la demande (type « production », ciblant la société) et répond par un message
 * affiché tel quel en tête de la fiche de la demande.
 */
export default function ProductionDemandScreen() {
  const { productionId } = useLocalSearchParams<{ productionId: string }>();
  const production = useProduction(String(productionId ?? ""));
  const options = useDemandFormOptions();

  if (
    production.state.status === "success" &&
    production.state.data.demandAllowed &&
    options.state.status === "success"
  ) {
    return (
      <SafeAreaView edges={["bottom"]} style={styles.fill}>
        <ProductionDemandForm
          production={production.state.data}
          options={options.state.data}
          onRetryOptions={options.reload}
        />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView edges={["bottom"]} style={styles.fill}>
      <ScrollView contentContainerStyle={styles.content}>
        <PreviewBanner />
        <DetailState
          state={production.state}
          onRetry={production.reload}
          unavailableTitle="Production indisponible"
          notFoundTitle="Production introuvable"
        >
          {(current) =>
            current.demandAllowed ? (
              <DetailState
                state={options.state}
                onRetry={options.reload}
                unavailableTitle="Formulaire de demande indisponible"
                notFoundTitle="Formulaire de demande indisponible"
              >
                {() => null}
              </DetailState>
            ) : (
              <StatusNotice
                appear={false}
                variant="info"
                title="Demande impossible"
                description="Cette production n'accepte pas de demandes actuellement."
              />
            )
          }
        </DetailState>
      </ScrollView>
    </SafeAreaView>
  );
}

function productionStatusLabel(production: ProductionDetail): string {
  return PRODUCTION_DEMAND_STATUS_LABELS[production.status] ?? PRODUCTION_STATUS_LABELS[production.status].label;
}

interface FormProps {
  production: ProductionDetail;
  options: DemandFormOptions;
  onRetryOptions: () => void;
}

function ProductionDemandForm({ production, options, onRetryOptions }: FormProps) {
  const router = useRouter();
  const services = useServices();
  const provinces = options.provinces;
  // Toutes les provinces du référentiel, comme sur le Web. Mission A5 (BR-GEO-04) : seule la province
  // enregistrée dans le profil peut être proposée (provenance affichée) ; sinon état neutre, plus de
  // première province de la liste. Le pays de la demande est celui de la société (BR-DEM-05, serveur).
  const provinceOptions = (provinces ?? []).map((p) => ({ value: p.id, label: p.name }));
  const initialProvince = savedSelection(options.resellerProvinceId, provinceOptions.map((o) => o.value));

  const [quantityText, setQuantityText] = useState("");
  const [provinceId, setProvinceId] = useState(initialProvince);
  const [provinceFromProfile, setProvinceFromProfile] = useState(initialProvince !== "");
  const [city, setCity] = useState("");
  const [startText, setStartText] = useState("");
  const [notes, setNotes] = useState("");
  const [errors, setErrors] = useState<{ quantity?: string; province?: string; periodStart?: string }>({});
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<ServiceError | null>(null);
  const [dirty, setDirty] = useState(false);

  const touch = () => {
    if (!dirty) setDirty(true);
  };

  // Protection de la saisie : retour (en-tête, geste, bouton Retour d'Android, « Annuler ») avec confirmation.
  const disablePrevention = usePreventRemove(dirty, ({ repeat }) => {
    Alert.alert("Abandonner la saisie ?", "Votre demande n'est pas envoyée et sera perdue.", [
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

  const blocked = provinces === null;

  const submit = async () => {
    if (submitting || blocked) return;
    setSubmitError(null);
    const check = validateProductionDemand({ quantityText, provinceId, periodStartText: startText });
    if (!check.ok) {
      setErrors(check.errors);
      haptics.warning();
      return;
    }
    setErrors({});
    setSubmitting(true);
    let result;
    try {
      result = await services.demands.createOnProduction({
        productionId: production.id,
        quantity: check.quantity,
        provinceId,
        city: city.trim(),
        periodStart: check.periodStart,
        notes: notes.trim(),
      });
    } catch {
      result = { ok: false as const, error: UNEXPECTED_ERROR };
    }
    setSubmitting(false);
    if (result.ok) {
      haptics.success();
      setDirty(false);
      disablePrevention();
      router.replace(resellerRoutes.demand(result.data.demandId, result.data.message));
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
            Faire une demande sur cette production
          </AppText>
          <AppText variant="small" tone="muted">
            {DEMAND_TEXTS.productionFormDescription}
          </AppText>
        </View>

        <View style={styles.production}>
          {production.imageUrl ? (
            <MediaImage uri={production.imageUrl} label={production.title} style={styles.thumb} compact />
          ) : (
            <View style={[styles.thumb, styles.thumbFallback]}>
              <Sprout size={22} color={emerald[700]} />
            </View>
          )}
          <View style={styles.flex}>
            <AppText variant="label" numberOfLines={2}>
              {production.title}
            </AppText>
            <View style={styles.productionMeta}>
              <Chip label={productionStatusLabel(production)} tone="forest" />
            </View>
            <View style={styles.line}>
              <Building2 size={12} color={gray[400]} />
              <AppText variant="caption" tone="muted" style={styles.flex} numberOfLines={1}>
                {production.company.name}
              </AppText>
            </View>
            <AppText variant="caption" tone="muted">
              Volume total : {formatQuantityWithUnit(production.expectedQuantity, production.unit)}
            </AppText>
          </View>
        </View>

        <View style={styles.info}>
          <Info size={16} color={amber[700]} />
          <AppText variant="caption" style={[styles.flex, { color: amber[900] }]}>
            {DEMAND_TEXTS.productionFormInfo}
          </AppText>
        </View>

        {provinces === null ? (
          <StatusNotice
            variant="unavailable"
            title={DEMAND_TEXTS.formListsUnavailableTitle}
            description={DEMAND_TEXTS.formListsUnavailable}
            onRetry={onRetryOptions}
          />
        ) : null}

        <TextField
          label={`Volume / Quantité souhaitée (${production.unit})`}
          required
          value={quantityText}
          onChangeText={(value) => {
            touch();
            setQuantityText(value);
            if (errors.quantity) setErrors((e) => ({ ...e, quantity: undefined }));
          }}
          keyboardType="decimal-pad"
          placeholder="Ex: 5"
          editable={!submitting}
          error={errors.quantity}
        />
        <SelectField
          label="Province de destination"
          required
          value={provinceId}
          onChange={(value) => {
            touch();
            setProvinceId(value);
            setProvinceFromProfile(false);
            if (errors.province) setErrors((e) => ({ ...e, province: undefined }));
          }}
          options={provinceOptions}
          searchable={provinceOptions.length > 5}
          searchPlaceholder="Rechercher une province..."
          placeholder={PROVINCE_PLACEHOLDER}
          helper={provinceFromProfile ? PROFILE_TERRITORY_HINT : undefined}
          disabled={submitting || blocked}
          error={errors.province}
        />
        <TextField
          label="Ville / Localité exacte"
          optional
          value={city}
          onChangeText={(value) => {
            touch();
            setCity(value);
          }}
          placeholder="Ex: Lubumbashi Centre"
          autoComplete="postal-address-locality"
          editable={!submitting}
        />
        <TextField
          label="Période de livraison souhaitée"
          optional
          value={startText}
          onChangeText={(value) => {
            touch();
            setStartText(value);
            if (errors.periodStart) setErrors((e) => ({ ...e, periodStart: undefined }));
          }}
          keyboardType="numbers-and-punctuation"
          placeholder="JJ/MM/AAAA"
          helper="Format JJ/MM/AAAA"
          maxLength={10}
          editable={!submitting}
          error={errors.periodStart}
        />
        <TextField
          label="Notes ou spécifications pour la société"
          optional
          multiline
          value={notes}
          onChangeText={(value) => {
            touch();
            setNotes(value);
          }}
          placeholder={DEMAND_TEXTS.productionNotesPlaceholder}
          editable={!submitting}
        />

        {submitError ? (
          <StatusNotice
            variant={submitError.code === "NOT_CONNECTED" ? "notConnected" : "error"}
            title={submitError.code === "NOT_CONNECTED" ? "Demande non envoyée" : "La demande n'a pas été transmise"}
            description={submitError.message}
          />
        ) : null}
      </ScrollView>

      <View style={styles.footer}>
        <Button
          label="Envoyer ma demande"
          size="lg"
          fullWidth
          disabled={blocked || !quantityText.trim()}
          loading={submitting}
          loadingLabel="Transmission..."
          leftIcon={<TrendingUp size={18} color={colors.onPrimary} />}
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
  production: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    padding: spacing.md,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: gray[200],
    backgroundColor: gray[50],
  },
  thumb: { width: 56, height: 56, borderRadius: radius.md },
  thumbFallback: { alignItems: "center", justifyContent: "center", backgroundColor: emerald[50] },
  productionMeta: { flexDirection: "row", flexWrap: "wrap", gap: spacing.xs, marginVertical: 2 },
  line: { flexDirection: "row", alignItems: "center", gap: spacing.xs },
  info: {
    flexDirection: "row",
    gap: spacing.sm,
    padding: spacing.md,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: amber[200],
    backgroundColor: amber[50],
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
