import { useState } from "react";
import { Alert, ScrollView, StyleSheet, View } from "react-native";
import { usePreventRemove, useRouter } from "expo-router";
import { Calendar, Info, Lock, Package, Sprout } from "lucide-react-native";

import { AppText, Button, CheckboxField, SelectField, StatusNotice, TextField } from "@/components/ui";
import {
  MONTH_OPTIONS,
  PRODUCTION_FORM_TEXTS,
  PRODUCTION_LOCK_MESSAGES,
  PRODUCTION_STATUS_OPTIONS,
  defaultProductionValues,
  productOptionLabel,
  productionLocks,
  productionToForm,
  productionUnitOptions,
  validateProduction,
  type CompanyProductionItem,
  type ProductionErrors,
  type ProductionForm,
  type ProductionProductOption,
} from "@/domain/companyProductions";
import { PHOTO_MESSAGES, type PhotoFile } from "@/domain/photo";
import type { ProductionStatus } from "@/domain/status";
import { haptics } from "@/haptics";
import { formatSeasonalPeriod } from "@/lib/season";
import { UNEXPECTED_ERROR } from "@/lib/resource";
import { companyRoutes } from "@/navigation/companyRoutes";
import { PreviewBanner } from "@/preview/PreviewBanner";
import type { ServiceError } from "@/services";
import { useServices } from "@/services/useServices";
import { amber, colors, forest, radius, spacing } from "@/theme";
import { PhotoPickerField } from "./PhotoPickerField";

export interface ProductionFormViewProps {
  /** Produits actifs de la société. */
  products: ProductionProductOption[];
  /** Production modifiée ; absente à la création. */
  production?: CompanyProductionItem;
}

/**
 * Formulaire d'une production (ProductionForm du Web), en plein écran : produit cultivé (figé
 * après la création), intitulé, site, volume prévisionnel, unité, calendrier saisonnier, statut,
 * visibilité publique, conditions culturales. Les verrous du Web (campagne engagée, unité engagée)
 * grisent les champs et l'expliquent ; le serveur reste l'autorité (guard_production_commitments).
 */
export function ProductionFormView({ products, production }: ProductionFormViewProps) {
  const router = useRouter();
  const services = useServices();
  const editing = Boolean(production);
  const first = products[0];
  const [form, setForm] = useState<ProductionForm>(() =>
    production
      ? productionToForm(production)
      : {
          companyProductId: first?.id ?? "",
          title: defaultProductionValues(first).title,
          description: "",
          quantityText: "",
          unit: defaultProductionValues(first).unit,
          plantingStartMonth: "",
          plantingEndMonth: "",
          harvestStartMonth: "",
          harvestEndMonth: "",
          locationName: "",
          status: "planned",
          isPublic: true,
        }
  );
  const [errors, setErrors] = useState<ProductionErrors>({});
  const [photo, setPhoto] = useState<PhotoFile | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<ServiceError | null>(null);
  const [dirty, setDirty] = useState(false);

  const locks = production ? productionLocks(production) : { status: false, unit: false, visibility: false };
  const engaged = production?.hasEngagingCampaign ?? false;

  const set = <K extends keyof ProductionForm>(key: K, value: ProductionForm[K]) => {
    setForm((f) => ({ ...f, [key]: value }));
    if (!dirty) setDirty(true);
  };

  const disablePrevention = usePreventRemove(dirty, ({ repeat }) => {
    Alert.alert(PRODUCTION_FORM_TEXTS.leaveTitle, PRODUCTION_FORM_TEXTS.leaveText, [
      { text: PRODUCTION_FORM_TEXTS.leaveCancel, style: "cancel" },
      {
        text: PRODUCTION_FORM_TEXTS.leaveConfirm,
        style: "destructive",
        onPress: () => {
          setDirty(false);
          repeat();
        },
      },
    ]);
  });

  const changeProduct = (id: string) => {
    const product = products.find((p) => p.id === id);
    setForm((f) => ({ ...f, companyProductId: id, unit: product ? defaultProductionValues(product).unit : f.unit }));
    if (!dirty) setDirty(true);
  };

  const planting = formatSeasonalPeriod(Number(form.plantingStartMonth) || null, Number(form.plantingEndMonth) || null);
  const harvest = formatSeasonalPeriod(Number(form.harvestStartMonth) || null, Number(form.harvestEndMonth) || null);
  const productOptions = products.map((p) => ({ value: p.id, label: productOptionLabel(p) }));
  // Produit d'une production existante absent des produits actifs (archivé depuis) : affiché tel quel.
  if (production && production.companyProductId && !productOptions.some((o) => o.value === production.companyProductId)) {
    productOptions.unshift({
      value: production.companyProductId,
      label: production.companyProductName ? `${production.companyProductName} (${production.productName})` : production.productName,
    });
  }

  const submit = async () => {
    if (submitting) return;
    setSubmitError(null);
    const check = validateProduction(form, editing);
    if (!check.ok) {
      setErrors(check.errors);
      haptics.warning();
      return;
    }
    setErrors({});
    setSubmitting(true);
    try {
      if (production) {
        const result = await services.companyProductions.update(production.id, { ...check.value, photo });
        setSubmitting(false);
        if (result.ok) {
          haptics.success();
          setDirty(false);
          disablePrevention();
          router.back();
          return;
        }
        haptics.error();
        setSubmitError(result.error);
        return;
      }
      const result = await services.companyProductions.create({ ...check.value, photo });
      setSubmitting(false);
      if (result.ok) {
        haptics.success();
        setDirty(false);
        disablePrevention();
        router.replace(companyRoutes.production(result.data.id, result.data.message || PRODUCTION_FORM_TEXTS.createdDescription));
        return;
      }
      // Envoi refusé ou échoué, « non connecté » compris (ADR-075).
      haptics.error();
      setSubmitError(result.error);
    } catch {
      setSubmitting(false);
      haptics.error();
      setSubmitError(UNEXPECTED_ERROR);
    }
  };

  if (!editing && products.length === 0) {
    return (
      <ScrollView contentContainerStyle={styles.content}>
        <PreviewBanner />
        <StatusNotice variant="unavailable" title={PRODUCTION_FORM_TEXTS.noProductTitle} description={PRODUCTION_FORM_TEXTS.noProduct} />
        <Button
          label="Catalogue produits"
          variant="secondary"
          fullWidth
          leftIcon={<Package size={18} color={forest[700]} />}
          onPress={() => router.replace(companyRoutes.products)}
        />
      </ScrollView>
    );
  }

  return (
    <>
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <PreviewBanner />
        <View style={styles.titleBlock}>
          <AppText variant="title" accessibilityRole="header">
            {editing ? PRODUCTION_FORM_TEXTS.editTitle : PRODUCTION_FORM_TEXTS.createTitle}
          </AppText>
          <AppText variant="small" tone="muted">
            {PRODUCTION_FORM_TEXTS.intro}
          </AppText>
        </View>
        <View style={styles.estimate}>
          <View style={styles.row}>
            <Info size={16} color={amber[800]} />
            <AppText variant="label" style={{ color: amber[900] }}>
              {PRODUCTION_FORM_TEXTS.estimateTitle}
            </AppText>
          </View>
          <AppText variant="caption" style={{ color: amber[900] }}>
            {PRODUCTION_FORM_TEXTS.estimate}
          </AppText>
        </View>

        <SelectField
          label={PRODUCTION_FORM_TEXTS.product}
          required
          searchable
          helper={
            editing
              ? `${PRODUCTION_FORM_TEXTS.productLocked}${engaged ? ` ${PRODUCTION_LOCK_MESSAGES.product}` : ""}`
              : PRODUCTION_FORM_TEXTS.productHelper
          }
          error={errors.companyProductId}
          options={productOptions}
          value={form.companyProductId}
          onChange={changeProduct}
          disabled={editing || submitting}
        />
        <TextField
          label={PRODUCTION_FORM_TEXTS.title}
          required
          helper={PRODUCTION_FORM_TEXTS.titleHelper}
          placeholder={PRODUCTION_FORM_TEXTS.titlePlaceholder}
          error={errors.title}
          value={form.title}
          onChangeText={(v) => set("title", v)}
          editable={!submitting}
        />
        <TextField
          label={PRODUCTION_FORM_TEXTS.location}
          required
          helper={PRODUCTION_FORM_TEXTS.locationHelper}
          placeholder={PRODUCTION_FORM_TEXTS.locationPlaceholder}
          error={errors.locationName}
          value={form.locationName}
          onChangeText={(v) => set("locationName", v)}
          editable={!submitting}
        />
        <TextField
          label={PRODUCTION_FORM_TEXTS.quantity}
          required
          keyboardType="decimal-pad"
          helper={PRODUCTION_FORM_TEXTS.quantityHelper}
          placeholder={PRODUCTION_FORM_TEXTS.quantityPlaceholder}
          error={errors.quantity}
          value={form.quantityText}
          onChangeText={(v) => set("quantityText", v)}
          editable={!submitting}
        />
        <SelectField
          label={PRODUCTION_FORM_TEXTS.unit}
          required
          helper={locks.unit ? PRODUCTION_LOCK_MESSAGES.unit : PRODUCTION_FORM_TEXTS.unitHelper}
          options={productionUnitOptions(form.unit)}
          value={form.unit}
          onChange={(v) => set("unit", v)}
          disabled={locks.unit || submitting}
        />

        <View style={styles.season}>
          <View style={styles.row}>
            <Calendar size={16} color={forest[700]} />
            <AppText variant="label" style={styles.flex}>
              {PRODUCTION_FORM_TEXTS.seasonTitle}{" "}
              <AppText variant="caption" tone="muted">
                {PRODUCTION_FORM_TEXTS.seasonHint}
              </AppText>
            </AppText>
          </View>
          <AppText variant="caption" tone="secondary">
            {PRODUCTION_FORM_TEXTS.seasonText}
          </AppText>
          <View style={[styles.period, styles.periodForest]}>
            <View style={styles.row}>
              <Sprout size={14} color={forest[700]} />
              <AppText variant="caption" weight="bold" style={{ color: forest[900] }}>
                {PRODUCTION_FORM_TEXTS.plantingTitle}
              </AppText>
            </View>
            <View style={styles.months}>
              <View style={styles.flex}>
                <SelectField
                  label={PRODUCTION_FORM_TEXTS.startMonth}
                  options={MONTH_OPTIONS}
                  value={form.plantingStartMonth}
                  onChange={(v) => set("plantingStartMonth", v)}
                  disabled={submitting}
                />
              </View>
              <View style={styles.flex}>
                <SelectField
                  label={PRODUCTION_FORM_TEXTS.endMonth}
                  options={MONTH_OPTIONS}
                  value={form.plantingEndMonth}
                  onChange={(v) => set("plantingEndMonth", v)}
                  disabled={submitting}
                />
              </View>
            </View>
            {planting ? (
              <AppText variant="caption" style={{ color: forest[800] }}>
                {PRODUCTION_FORM_TEXTS.plantingPreview(planting)}
              </AppText>
            ) : null}
          </View>
          <View style={[styles.period, styles.periodAmber]}>
            <View style={styles.row}>
              <Calendar size={14} color={amber[800]} />
              <AppText variant="caption" weight="bold" style={{ color: amber[900] }}>
                {PRODUCTION_FORM_TEXTS.harvestTitle}
              </AppText>
            </View>
            <View style={styles.months}>
              <View style={styles.flex}>
                <SelectField
                  label={PRODUCTION_FORM_TEXTS.startMonth}
                  options={MONTH_OPTIONS}
                  value={form.harvestStartMonth}
                  onChange={(v) => set("harvestStartMonth", v)}
                  disabled={submitting}
                />
              </View>
              <View style={styles.flex}>
                <SelectField
                  label={PRODUCTION_FORM_TEXTS.endMonth}
                  options={MONTH_OPTIONS}
                  value={form.harvestEndMonth}
                  onChange={(v) => set("harvestEndMonth", v)}
                  disabled={submitting}
                />
              </View>
            </View>
            {harvest ? (
              <AppText variant="caption" style={{ color: amber[900] }}>
                {PRODUCTION_FORM_TEXTS.harvestPreview(harvest)}
              </AppText>
            ) : null}
          </View>
        </View>

        <SelectField
          label={PRODUCTION_FORM_TEXTS.status}
          required
          helper={locks.status ? PRODUCTION_LOCK_MESSAGES.status : PRODUCTION_FORM_TEXTS.statusHelper}
          options={PRODUCTION_STATUS_OPTIONS.map((o) => ({ value: o.value, label: o.label }))}
          value={form.status}
          onChange={(v) => set("status", v as ProductionStatus)}
          disabled={locks.status || submitting}
        />
        <View style={styles.visibility}>
          <CheckboxField
            label={
              <>
                <AppText variant="small" weight="semibold">
                  {PRODUCTION_FORM_TEXTS.visibility}
                </AppText>
                {"\n"}
                <AppText variant="caption" tone="muted">
                  {PRODUCTION_FORM_TEXTS.visibilityHelper}
                </AppText>
              </>
            }
            accessibilityLabel={PRODUCTION_FORM_TEXTS.visibility}
            checked={form.isPublic}
            onChange={(v) => set("isPublic", v)}
            disabled={locks.visibility || submitting}
          />
          {locks.visibility ? (
            <View style={styles.row}>
              <Lock size={12} color={amber[800]} />
              <AppText variant="caption" style={[styles.flex, { color: amber[800] }]}>
                {PRODUCTION_LOCK_MESSAGES.visibility}
              </AppText>
            </View>
          ) : null}
        </View>
        <TextField
          label={PRODUCTION_FORM_TEXTS.conditions}
          optional
          multiline
          helper={PRODUCTION_FORM_TEXTS.conditionsHelper}
          placeholder={PRODUCTION_FORM_TEXTS.conditionsPlaceholder}
          value={form.description}
          onChangeText={(v) => set("description", v)}
          editable={!submitting}
        />
        <PhotoPickerField
          label={PRODUCTION_FORM_TEXTS.photoTitle}
          helper={editing ? PRODUCTION_FORM_TEXTS.photoHelperEdit : PRODUCTION_FORM_TEXTS.photoHelperCreate}
          currentUrl={production ? production.imageUrl : (products.find((p) => p.id === form.companyProductId)?.imageUrl ?? null)}
          value={photo}
          onChange={(next) => {
            setPhoto(next);
            if (!dirty) setDirty(true);
          }}
          sizeMessage={editing ? PHOTO_MESSAGES.productionPhotoEditTooLarge : PHOTO_MESSAGES.productionPhotoTooLarge}
          disabled={submitting}
        />

        {submitError ? (
          <StatusNotice
            variant={submitError.code === "NOT_CONNECTED" ? "notConnected" : "error"}
            title={submitError.code === "NOT_CONNECTED" ? "Production non enregistrée" : PRODUCTION_FORM_TEXTS.failed}
            description={submitError.message}
          />
        ) : null}
      </ScrollView>
      <View style={styles.footer}>
        <Button
          label={editing ? PRODUCTION_FORM_TEXTS.submitEdit : PRODUCTION_FORM_TEXTS.submitCreate}
          size="lg"
          fullWidth
          loading={submitting}
          loadingLabel={PRODUCTION_FORM_TEXTS.submitting}
          onPress={() => void submit()}
        />
        <Button label="Annuler" variant="ghost" fullWidth disabled={submitting} onPress={() => router.back()} />
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  content: { padding: spacing.lg, gap: spacing.lg },
  flex: { flex: 1 },
  row: { flexDirection: "row", alignItems: "center", gap: spacing.sm },
  titleBlock: { gap: spacing.xs },
  estimate: {
    gap: spacing.xs,
    padding: spacing.md,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: amber[200],
    backgroundColor: amber[50],
  },
  season: {
    gap: spacing.md,
    padding: spacing.md,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  period: { gap: spacing.sm, padding: spacing.md, borderRadius: radius.md, borderWidth: 1 },
  periodForest: { borderColor: forest[100], backgroundColor: forest[50] },
  periodAmber: { borderColor: amber[200], backgroundColor: amber[50] },
  months: { flexDirection: "row", gap: spacing.sm },
  visibility: { gap: spacing.xs },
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
