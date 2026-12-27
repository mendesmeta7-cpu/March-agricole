import { useMemo, useState } from "react";
import { StyleSheet, View } from "react-native";
import { useRouter } from "expo-router";
import { CalendarDays, FileText, Info, MapPin, Package } from "lucide-react-native";

import {
  AppText,
  Button,
  DateField,
  FormScreen,
  FormSection,
  FormTitle,
  NumberField,
  SelectField,
  StatusNotice,
  TextField,
} from "@/components/ui";
import { haptics } from "@/haptics";
import { DEMAND_TEXTS, type DemandFormOptions, type ResellerDemand } from "@/domain/demands";
import {
  COUNTRY_PLACEHOLDER,
  PROFILE_TERRITORY_HINT,
  PROVINCE_PLACEHOLDER,
  savedSelection,
} from "@/domain/territorySelection";
import {
  DEFAULT_DEMAND_UNIT,
  demandUnitOptions,
  parseDateInput,
  toDateInput,
  validateGeneralDemand,
  type DemandFieldErrors,
} from "@/domain/validation/demand";
import { useDirtyForm } from "@/hooks/useLeaveGuard";
import { formatQuantity, unitLabel } from "@/lib/format";
import { UNEXPECTED_ERROR } from "@/lib/resource";
import { resellerRoutes } from "@/navigation/resellerRoutes";
import { PreviewBanner } from "@/preview/PreviewBanner";
import type { ServiceError } from "@/services";
import { useServices } from "@/services/useServices";
import { amber, earth, iconSize, radius, spacing } from "@/theme";

export interface DemandFormProps {
  mode: "create" | "edit";
  options: DemandFormOptions;
  /** Demande modifiée (mode `edit`) : produit figé, comme sur le Web. */
  demand?: ResellerDemand;
  onRetryOptions: () => void;
}

/**
 * Exprimer ou modifier une demande générale (DemandFormModal du Web), en plein écran : produit,
 * quantité et unité, territoire souhaité, période, société ciblée, spécifications, par parties titrées
 * (ADR-110). Les dates se choisissent dans le calendrier. Les contrôles de
 * saisie reprennent les messages du serveur ; le serveur refait tous les contrôles et répond par un
 * message affiché tel quel.
 */
export function DemandForm({ mode, options, demand, onRetryOptions }: DemandFormProps) {
  const router = useRouter();
  const services = useServices();
  const editing = mode === "edit" && demand !== undefined;
  const products = options.products;
  const countries = options.countries ?? [];
  const provinces = options.provinces ?? [];
  const companies = options.companies;

  // Mission A5 (BR-GEO-04) : territoire de la demande modifiée, sinon celui enregistré dans le profil
  // (s'il figure dans les listes, provenance affichée), sinon état neutre : plus de « COD », de premier
  // pays ni de première province attribués d'office.
  const initialCountry = demand?.countryId ?? savedSelection(options.resellerCountryId, countries.map((c) => c.id));
  const initialProvince =
    demand?.provinceId ??
    (initialCountry
      ? savedSelection(
          options.resellerProvinceId,
          provinces.filter((p) => p.countryId === initialCountry).map((p) => p.id)
        )
      : "");

  const [productId, setProductId] = useState(demand?.productId ?? "");
  const [quantityText, setQuantityText] = useState(demand ? formatQuantity(demand.quantity).replace(/\s/g, "") : "");
  const [unit, setUnit] = useState(demand?.unit ?? DEFAULT_DEMAND_UNIT);
  const [countryId, setCountryId] = useState(initialCountry);
  const [provinceId, setProvinceId] = useState(initialProvince);
  const [territoryFromProfile, setTerritoryFromProfile] = useState(!demand && initialCountry !== "");
  const [city, setCity] = useState(demand?.city ?? "");
  const [startText, setStartText] = useState(toDateInput(demand?.periodStart));
  const [endText, setEndText] = useState(toDateInput(demand?.periodEnd));
  const [targetCompanyId, setTargetCompanyId] = useState(demand?.targetCompany?.id ?? "");
  const [notes, setNotes] = useState(demand?.notes ?? "");
  const [errors, setErrors] = useState<DemandFieldErrors>({});
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<ServiceError | null>(null);
  const [attempt, setAttempt] = useState(0);
  const { touch, release } = useDirtyForm({
    title: "Abandonner la saisie ?",
    message: "Votre demande n'est pas enregistrée et sera perdue.",
    confirmLabel: "Abandonner la saisie",
  });

  const productOptions = useMemo(() => {
    const list = (products ?? []).map((p) => ({
      value: p.id,
      label: p.category ? `${p.name} — ${p.category}` : p.name,
    }));
    // En modification, le produit de la demande reste affiché même s'il n'est plus au catalogue.
    if (demand && !list.some((o) => o.value === demand.productId)) {
      list.unshift({ value: demand.productId, label: demand.productName });
    }
    return list;
  }, [products, demand]);

  const countryOptions = countries.map((c) => ({ value: c.id, label: `${c.name} (${c.code})` }));
  // Provinces du pays choisi, comme DemandFormModal du Web (aucune tant qu'aucun pays n'est choisi).
  const provinceOptions = provinces.filter((p) => p.countryId === countryId).map((p) => ({ value: p.id, label: p.name }));
  const companyOptions = [
    { value: "", label: DEMAND_TEXTS.allCompanies },
    ...(companies ?? []).map((c) => ({ value: c.id, label: c.name })),
  ];
  const catalogEmpty = !editing && products !== null && products.length === 0;
  const listsFailed = options.countries === null || options.provinces === null || options.companies === null;
  const blocked = (!editing && products === null) || catalogEmpty;

  const clear = (key: keyof DemandFieldErrors) => {
    if (errors[key]) setErrors((e) => ({ ...e, [key]: undefined }));
  };

  const submit = async () => {
    if (submitting || blocked) return;
    setSubmitError(null);
    const check = validateGeneralDemand({
      mode: editing ? "edit" : "create",
      productId,
      quantityText,
      countryId,
      provinceId,
      periodStartText: startText,
      periodEndText: endText,
    });
    if (!check.ok) {
      setErrors(check.errors);
      setAttempt((n) => n + 1);
      haptics.warning();
      return;
    }
    setErrors({});
    setSubmitting(true);
    const common = {
      quantity: check.quantity,
      unit,
      countryId,
      provinceId,
      city: city.trim(),
      periodStart: check.periodStart,
      periodEnd: check.periodEnd,
      targetCompanyId: targetCompanyId || null,
      notes: notes.trim(),
    };
    let result;
    try {
      result =
        editing && demand
          ? await services.demands.update(demand.id, common)
          : await services.demands.createGeneral({ productId, ...common });
    } catch {
      result = { ok: false as const, error: UNEXPECTED_ERROR };
    }
    setSubmitting(false);
    if (result.ok) {
      haptics.success();
      release();
      router.replace(resellerRoutes.demand(result.data.demandId, result.data.message));
      return;
    }
    // Envoi refusé ou échoué, « non connecté » compris : retour d'erreur (ADR-075).
    haptics.error();
    setSubmitError(result.error);
  };

  const start = parseDateInput(startText);

  return (
    <FormScreen
      errorKey={attempt}
      notice={
        submitError ? (
          <StatusNotice
            variant={submitError.code === "NOT_CONNECTED" ? "notConnected" : "error"}
            title={submitError.code === "NOT_CONNECTED" ? "Demande non envoyée" : "La demande n'a pas été enregistrée"}
            description={submitError.message}
          />
        ) : null
      }
      primary={
        <Button
          label={editing ? "Enregistrer les modifications" : "Publier ma demande"}
          size="lg"
          fullWidth
          disabled={blocked}
          loading={submitting}
          loadingLabel="Enregistrement..."
          onPress={() => void submit()}
        />
      }
      secondary={
        <Button label="Annuler" variant="ghost" fullWidth disabled={submitting} onPress={() => router.back()} />
      }
    >
      <PreviewBanner />
      <FormTitle
        title={editing ? "Modifier ma demande" : "Exprimer une demande d'approvisionnement"}
        description={DEMAND_TEXTS.formDescription}
      />

      <View style={styles.info}>
        <Info size={16} color={amber[700]} />
        <AppText variant="caption" style={[styles.flex, { color: amber[900] }]}>
          <AppText variant="caption" weight="bold" style={{ color: amber[900] }}>
            Information :
          </AppText>{" "}
          {DEMAND_TEXTS.formInfo}
        </AppText>
      </View>

      {!editing && products === null ? (
        <StatusNotice
          variant="unavailable"
          title={DEMAND_TEXTS.catalogUnavailableTitle}
          description={DEMAND_TEXTS.catalogUnavailable}
          onRetry={onRetryOptions}
        />
      ) : null}
      {listsFailed ? (
        <StatusNotice
          variant="unavailable"
          title={DEMAND_TEXTS.formListsUnavailableTitle}
          description={DEMAND_TEXTS.formListsUnavailable}
          onRetry={onRetryOptions}
        />
      ) : null}

      <FormSection title="Produit et quantité" icon={<Package size={iconSize.md} color={earth[700]} />}>
        {catalogEmpty ? (
          <StatusNotice appear={false} variant="info" title={DEMAND_TEXTS.noCatalogProduct} />
        ) : (
          <SelectField
            label="Produit recherché"
            required
            value={productId}
            onChange={(value) => {
              touch();
              setProductId(value);
              const product = products?.find((p) => p.id === value);
              if (product && !editing) setUnit(product.defaultUnit || DEFAULT_DEMAND_UNIT);
              clear("product");
            }}
            options={productOptions}
            searchable
            searchPlaceholder="Rechercher un produit (ail, maïs, ananas...)"
            placeholder="Sélectionner un produit..."
            disabled={editing || submitting || products === null}
            error={errors.product}
            helper={editing ? "Le produit d'une demande ne se modifie pas." : undefined}
          />
        )}
        <NumberField
          label="Quantité estimée"
          required
          value={quantityText}
          onChangeText={(value) => {
            touch();
            setQuantityText(value);
            clear("quantity");
          }}
          suffix={unitLabel(unit)}
          placeholder="Ex. 100"
          editable={!submitting}
          error={errors.quantity}
        />
        <SelectField
          label="Unité de mesure"
          required
          value={unit}
          onChange={(value) => {
            touch();
            setUnit(value);
          }}
          options={demandUnitOptions(unit)}
          disabled={submitting}
        />
      </FormSection>

      <FormSection
        title="Territoire de livraison souhaité"
        icon={<MapPin size={iconSize.md} color={earth[700]} />}
        description={territoryFromProfile ? PROFILE_TERRITORY_HINT : undefined}
      >
        <SelectField
          label="Pays"
          required
          value={countryId}
          onChange={(value) => {
            touch();
            setCountryId(value);
            setTerritoryFromProfile(false);
            if (!provinces.some((p) => p.id === provinceId && p.countryId === value)) {
              setProvinceId("");
            }
            clear("zone");
          }}
          options={countryOptions}
          placeholder={COUNTRY_PLACEHOLDER}
          disabled={submitting || options.countries === null}
        />
        <SelectField
          label="Province / Région"
          required
          value={provinceId}
          onChange={(value) => {
            touch();
            setProvinceId(value);
            setTerritoryFromProfile(false);
            clear("zone");
          }}
          options={provinceOptions}
          searchable={provinceOptions.length > 5}
          searchPlaceholder="Rechercher..."
          placeholder={PROVINCE_PLACEHOLDER}
          disabled={submitting || options.provinces === null || !countryId}
          error={errors.zone}
        />
        <TextField
          label="Ville / Territoire"
          value={city}
          onChangeText={(value) => {
            touch();
            setCity(value);
          }}
          placeholder="Ex. Lubumbashi"
          autoComplete="postal-address-locality"
          editable={!submitting}
        />
      </FormSection>

      <FormSection title="Période souhaitée" icon={<CalendarDays size={iconSize.md} color={earth[700]} />}>
        <DateField
          label="Période souhaitée à partir du"
          optional
          value={startText}
          onChangeText={(value) => {
            touch();
            setStartText(value);
            clear("periodStart");
          }}
          disabled={submitting}
          error={errors.periodStart}
        />
        <DateField
          label="Date limite souhaitée"
          optional
          value={endText}
          onChangeText={(value) => {
            touch();
            setEndText(value);
            clear("periodEnd");
          }}
          min={start.ok ? start.value : null}
          disabled={submitting}
          error={errors.periodEnd}
        />
      </FormSection>

      <FormSection title="Précisions" icon={<FileText size={iconSize.md} color={earth[700]} />}>
        {companies && companies.length > 0 ? (
          <SelectField
            label="Société ciblée"
            optional
            value={targetCompanyId}
            onChange={(value) => {
              touch();
              setTargetCompanyId(value);
            }}
            options={companyOptions}
            searchable={companies.length > 5}
            searchPlaceholder="Rechercher une société..."
            disabled={submitting}
            helper={DEMAND_TEXTS.targetCompanyHint}
          />
        ) : null}
        <TextField
          label="Spécifications techniques & Tolérances"
          optional
          multiline
          value={notes}
          onChangeText={(value) => {
            touch();
            setNotes(value);
          }}
          placeholder={DEMAND_TEXTS.notesPlaceholder}
          editable={!submitting}
        />
      </FormSection>
    </FormScreen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  info: {
    flexDirection: "row",
    gap: spacing.sm,
    padding: spacing.md,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: amber[200],
    backgroundColor: amber[50],
  },
});
