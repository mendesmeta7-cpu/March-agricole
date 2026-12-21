import { useMemo, useState } from "react";
import { Alert, Pressable, ScrollView, StyleSheet, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { usePreventRemove, useRouter } from "expo-router";
import { ArrowLeft, ChevronRight, Lock, Package, Plus } from "lucide-react-native";

import { ChipTabs, PhotoPickerField } from "@/components/company";
import { Chip, DetailState } from "@/components/reseller";
import { AppText, Button, SearchField, SelectField, StatusNotice, TextField } from "@/components/ui";
import {
  ADD_PRODUCT_TEXTS,
  CATALOG_TEXTS,
  DEFAULT_PRODUCT_UNIT,
  FALLBACK_CATEGORY,
  buildAssociateInput,
  buildCustomProductInput,
  catalogMatches,
  productCategories,
  productUnitLabel,
  productUnitOptions,
  type CatalogReference,
} from "@/domain/companyCatalog";
import { PHOTO_MESSAGES, type PhotoFile } from "@/domain/photo";
import { haptics } from "@/haptics";
import { useProductCatalog } from "@/hooks/company";
import { UNEXPECTED_ERROR } from "@/lib/resource";
import { companyRoutes } from "@/navigation/companyRoutes";
import { PreviewBanner } from "@/preview/PreviewBanner";
import type { Result, ServerMessage, ServiceError } from "@/services";
import { useServices } from "@/services/useServices";
import { colors, earth, forest, gray, radius, spacing } from "@/theme";

type Step = "search" | "configure" | "custom";

/**
 * Ajout d'un produit à la société (AddProductDrawer du Web), en plein écran et en deux étapes :
 * recherche dans le référentiel national, puis configuration (dénomination, unité, description) ;
 * ou création d'un produit personnalisé strictement privé. Le serveur décide : un produit déjà
 * actif est refusé, un produit archivé est réactivé. Photo propre facultative (galerie ou appareil
 * photo, envoyée à l'enregistrement, ADR-107) ; notes internes : non disponibles sur le mobile.
 */
export default function AddProductScreen() {
  const { state, reload } = useProductCatalog();
  return (
    <SafeAreaView edges={["bottom"]} style={styles.fill}>
      {state.status === "success" ? (
        <AddProductFlow catalog={state.data} />
      ) : (
        <ScrollView contentContainerStyle={styles.content}>
          <PreviewBanner />
          <DetailState
            state={state}
            onRetry={reload}
            unavailableTitle={ADD_PRODUCT_TEXTS.catalogUnavailable}
            notFoundTitle={ADD_PRODUCT_TEXTS.catalogUnavailable}
          >
            {() => null}
          </DetailState>
        </ScrollView>
      )}
    </SafeAreaView>
  );
}

function AddProductFlow({ catalog }: { catalog: CatalogReference[] }) {
  const router = useRouter();
  const services = useServices();
  const [step, setStep] = useState<Step>("search");
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("all");
  const [selected, setSelected] = useState<CatalogReference | null>(null);
  // Configuration d'un produit du référentiel
  const [customName, setCustomName] = useState("");
  const [unit, setUnit] = useState(DEFAULT_PRODUCT_UNIT);
  const [description, setDescription] = useState("");
  // Produit personnalisé privé
  const categories = useMemo(() => productCategories(catalog.map((c) => ({ product: c }))), [catalog]);
  const [name, setName] = useState("");
  const [customCategory, setCustomCategory] = useState(categories[0] ?? FALLBACK_CATEGORY);
  const [defaultUnit, setDefaultUnit] = useState(DEFAULT_PRODUCT_UNIT);
  const [companyName, setCompanyName] = useState("");
  const [productDescription, setProductDescription] = useState("");
  // Photo choisie (une seule à la fois : elle est oubliée au retour à la recherche).
  const [photo, setPhoto] = useState<PhotoFile | null>(null);

  const [error, setError] = useState<string | null>(null);
  const [submitError, setSubmitError] = useState<ServiceError | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [dirty, setDirty] = useState(false);
  const touch = () => {
    if (!dirty) setDirty(true);
  };

  const disablePrevention = usePreventRemove(dirty, ({ repeat }) => {
    Alert.alert("Abandonner la saisie ?", "Le produit n'est pas enregistré : votre saisie sera perdue.", [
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

  const filtered = useMemo(() => catalog.filter((c) => catalogMatches(c, search, category)), [catalog, search, category]);
  const categoryTabs = [
    { value: "all", label: ADD_PRODUCT_TEXTS.allCategories(catalog.length) },
    ...categories.map((c) => ({ value: c, label: c, count: catalog.filter((p) => p.category === c).length })),
  ];
  const categoryOptions = (categories.length > 0 ? categories : [FALLBACK_CATEGORY]).map((c) => ({ value: c, label: c }));

  const choose = (reference: CatalogReference) => {
    setSelected(reference);
    setCustomName("");
    setDescription("");
    setUnit(reference.defaultUnit || DEFAULT_PRODUCT_UNIT);
    setError(null);
    setSubmitError(null);
    setStep("configure");
  };
  const backToSearch = () => {
    setError(null);
    setSubmitError(null);
    setPhoto(null);
    setStep("search");
  };

  const finish = (result: Result<ServerMessage>, fallback: string) => {
    if (result.ok) {
      haptics.success();
      setDirty(false);
      disablePrevention();
      Alert.alert(CATALOG_TEXTS.title, result.data.message || fallback);
      router.back();
      return;
    }
    // Envoi refusé ou échoué, « non connecté » compris (ADR-075).
    haptics.error();
    setSubmitError(result.error);
  };

  const submitAssociate = async () => {
    if (submitting || !selected) return;
    setSubmitError(null);
    const check = buildAssociateInput({ productId: selected.id, customName, description, unit });
    if (!check.ok) {
      setError(check.error);
      haptics.warning();
      return;
    }
    setError(null);
    setSubmitting(true);
    let result: Result<ServerMessage>;
    try {
      result = await services.companyProducts.associate({ ...check.value, photo });
    } catch {
      result = { ok: false, error: UNEXPECTED_ERROR };
    }
    setSubmitting(false);
    finish(result, ADD_PRODUCT_TEXTS.successAssociate);
  };

  const submitCustom = async () => {
    if (submitting) return;
    setSubmitError(null);
    const check = buildCustomProductInput({
      name,
      category: customCategory,
      defaultUnit,
      productDescription,
      customName: companyName,
      companyDescription: "",
    });
    if (!check.ok) {
      setError(check.error);
      haptics.warning();
      return;
    }
    setError(null);
    setSubmitting(true);
    let result: Result<ServerMessage>;
    try {
      result = await services.companyProducts.createCustom({ ...check.value, photo });
    } catch {
      result = { ok: false, error: UNEXPECTED_ERROR };
    }
    setSubmitting(false);
    finish(result, ADD_PRODUCT_TEXTS.successCustom);
  };

  const feedback = (
    <>
      {error ? <StatusNotice variant="error" title={ADD_PRODUCT_TEXTS.failedTitle} description={error} /> : null}
      {submitError ? (
        <StatusNotice
          variant={submitError.code === "NOT_CONNECTED" ? "notConnected" : "error"}
          title={submitError.code === "NOT_CONNECTED" ? "Produit non enregistré" : ADD_PRODUCT_TEXTS.failedTitle}
          description={submitError.message}
        />
      ) : null}
    </>
  );

  const unavailable = (
    <StatusNotice variant="info" title={CATALOG_TEXTS.unavailableTitle} description={CATALOG_TEXTS.unavailableDescription} appear={false} />
  );

  if (step === "search") {
    return (
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <PreviewBanner />
        <View style={styles.titleBlock}>
          <AppText variant="title" accessibilityRole="header">
            {ADD_PRODUCT_TEXTS.title}
          </AppText>
          <AppText variant="small" tone="muted">
            {ADD_PRODUCT_TEXTS.stepSearch}
          </AppText>
        </View>
        <SearchField
          value={search}
          onChangeText={setSearch}
          placeholder={ADD_PRODUCT_TEXTS.searchPlaceholder}
          accessibilityLabel="Rechercher par nom"
        />
        {categories.length > 0 ? (
          <ChipTabs<string> label="Catégories du référentiel" tabs={categoryTabs} selected={category} onSelect={setCategory} />
        ) : null}
        <View style={styles.list}>
          {filtered.length === 0 ? (
            <View style={styles.noReference}>
              <AppText variant="small" weight="bold" align="center">
                {ADD_PRODUCT_TEXTS.noReference}
              </AppText>
              <AppText variant="caption" tone="muted" align="center">
                {ADD_PRODUCT_TEXTS.noReferenceHint}
              </AppText>
            </View>
          ) : (
            filtered.map((reference) => (
              <Pressable
                key={reference.id}
                onPress={() => choose(reference)}
                accessibilityRole="button"
                accessibilityLabel={`${reference.name}, ${reference.category}`}
                accessibilityHint="Configurer ce produit pour votre société"
                style={({ pressed }) => [styles.reference, pressed && styles.pressed]}
              >
                <View style={styles.referenceIcon}>
                  <Package size={18} color={forest[700]} />
                </View>
                <View style={styles.flex}>
                  <AppText variant="label" numberOfLines={1}>
                    {reference.name}
                  </AppText>
                  <AppText variant="caption" tone="muted" numberOfLines={2}>
                    {reference.category} · {ADD_PRODUCT_TEXTS.defaultUnit} {productUnitLabel(reference.defaultUnit) || "—"}
                    {reference.description ? ` — ${reference.description}` : ""}
                  </AppText>
                </View>
                <ChevronRight size={18} color={gray[400]} />
              </Pressable>
            ))
          )}
        </View>
        <AppText variant="caption" tone="muted">
          {ADD_PRODUCT_TEXTS.referencesCount(catalog.length)}
        </AppText>
        <Button
          label={ADD_PRODUCT_TEXTS.customActionLong}
          variant="outline"
          fullWidth
          leftIcon={<Plus size={16} color={colors.text} />}
          onPress={() => {
            setError(null);
            setSubmitError(null);
            setPhoto(null);
            setStep("custom");
          }}
        />
      </ScrollView>
    );
  }

  if (step === "configure" && selected) {
    return (
      <>
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          <PreviewBanner />
          <View style={styles.titleBlock}>
            <AppText variant="title" accessibilityRole="header">
              {ADD_PRODUCT_TEXTS.configureTitle(selected.name)}
            </AppText>
            <AppText variant="small" tone="muted">
              {ADD_PRODUCT_TEXTS.stepConfigure}
            </AppText>
          </View>
          <View style={styles.recap}>
            <AppText variant="label">{selected.name}</AppText>
            <View style={styles.row}>
              <Chip label={selected.category} tone="earth" />
              <AppText variant="caption" tone="muted">
                {ADD_PRODUCT_TEXTS.defaultUnit} {productUnitLabel(selected.defaultUnit) || "—"}
              </AppText>
            </View>
          </View>
          <TextField
            label={ADD_PRODUCT_TEXTS.customName}
            optional
            helper={ADD_PRODUCT_TEXTS.customNameHelper}
            placeholder={ADD_PRODUCT_TEXTS.customNamePlaceholder(selected.name)}
            value={customName}
            onChangeText={(v) => {
              setCustomName(v);
              touch();
            }}
            editable={!submitting}
          />
          <SelectField
            label={ADD_PRODUCT_TEXTS.unit}
            required
            helper={ADD_PRODUCT_TEXTS.unitHelper}
            options={productUnitOptions(unit)}
            value={unit}
            onChange={(v) => {
              setUnit(v);
              touch();
            }}
            disabled={submitting}
          />
          <TextField
            label={ADD_PRODUCT_TEXTS.description}
            optional
            multiline
            helper={ADD_PRODUCT_TEXTS.descriptionHelper}
            placeholder={ADD_PRODUCT_TEXTS.descriptionPlaceholder}
            value={description}
            onChangeText={(v) => {
              setDescription(v);
              touch();
            }}
            editable={!submitting}
          />
          <PhotoPickerField
            label={ADD_PRODUCT_TEXTS.photo}
            helper={ADD_PRODUCT_TEXTS.photoHelper}
            currentUrl={selected.imageUrl}
            value={photo}
            onChange={(next) => {
              setPhoto(next);
              touch();
            }}
            sizeMessage={PHOTO_MESSAGES.customPhotoTooLarge}
            disabled={submitting}
          />
          {unavailable}
          {feedback}
        </ScrollView>
        <View style={styles.footer}>
          <Button
            label={ADD_PRODUCT_TEXTS.submitAssociate}
            size="lg"
            fullWidth
            loading={submitting}
            loadingLabel={ADD_PRODUCT_TEXTS.submitting}
            onPress={() => void submitAssociate()}
          />
          <Button
            label={ADD_PRODUCT_TEXTS.backToCatalog}
            variant="ghost"
            fullWidth
            disabled={submitting}
            leftIcon={<ArrowLeft size={16} color={colors.text} />}
            onPress={backToSearch}
          />
        </View>
      </>
    );
  }

  return (
    <>
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <PreviewBanner />
        <View style={styles.titleBlock}>
          <AppText variant="title" accessibilityRole="header">
            {ADD_PRODUCT_TEXTS.customTitle}
          </AppText>
          <AppText variant="small" tone="muted">
            {ADD_PRODUCT_TEXTS.customHint}
          </AppText>
        </View>
        <View style={styles.private}>
          <View style={styles.row}>
            <Lock size={16} color={earth[800]} />
            <AppText variant="label" style={{ color: earth[900] }}>
              {ADD_PRODUCT_TEXTS.privateTitle}
            </AppText>
          </View>
          <AppText variant="caption" tone="secondary">
            {ADD_PRODUCT_TEXTS.privateText}
          </AppText>
        </View>
        <TextField
          label={ADD_PRODUCT_TEXTS.name}
          required
          helper={ADD_PRODUCT_TEXTS.nameHelper}
          placeholder={ADD_PRODUCT_TEXTS.namePlaceholder}
          value={name}
          onChangeText={(v) => {
            setName(v);
            touch();
          }}
          editable={!submitting}
        />
        <SelectField
          label={ADD_PRODUCT_TEXTS.category}
          required
          options={categoryOptions}
          value={customCategory}
          onChange={(v) => {
            setCustomCategory(v);
            touch();
          }}
          disabled={submitting}
        />
        <SelectField
          label={ADD_PRODUCT_TEXTS.defaultUnitField}
          required
          options={productUnitOptions(defaultUnit)}
          value={defaultUnit}
          onChange={(v) => {
            setDefaultUnit(v);
            touch();
          }}
          disabled={submitting}
        />
        <TextField
          label={ADD_PRODUCT_TEXTS.companyName}
          helper={ADD_PRODUCT_TEXTS.companyNameHelper}
          placeholder={ADD_PRODUCT_TEXTS.companyNamePlaceholder}
          value={companyName}
          onChangeText={(v) => {
            setCompanyName(v);
            touch();
          }}
          editable={!submitting}
        />
        <TextField
          label={ADD_PRODUCT_TEXTS.generalDescription}
          multiline
          helper={ADD_PRODUCT_TEXTS.generalDescriptionHelper}
          placeholder={ADD_PRODUCT_TEXTS.generalDescriptionPlaceholder}
          value={productDescription}
          onChangeText={(v) => {
            setProductDescription(v);
            touch();
          }}
          editable={!submitting}
        />
        <PhotoPickerField
          label={ADD_PRODUCT_TEXTS.photo}
          helper={ADD_PRODUCT_TEXTS.photoHelper}
          currentUrl={null}
          value={photo}
          onChange={(next) => {
            setPhoto(next);
            touch();
          }}
          sizeMessage={PHOTO_MESSAGES.productImageTooLarge}
          disabled={submitting}
        />
        {unavailable}
        {feedback}
      </ScrollView>
      <View style={styles.footer}>
        <Button
          label={ADD_PRODUCT_TEXTS.submitCustom}
          size="lg"
          fullWidth
          loading={submitting}
          loadingLabel={ADD_PRODUCT_TEXTS.submittingCustom}
          onPress={() => void submitCustom()}
        />
        <Button
          label={ADD_PRODUCT_TEXTS.backToSearch}
          variant="ghost"
          fullWidth
          disabled={submitting}
          leftIcon={<ArrowLeft size={16} color={colors.text} />}
          onPress={backToSearch}
        />
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1, backgroundColor: colors.background },
  content: { padding: spacing.lg, gap: spacing.lg },
  flex: { flex: 1 },
  row: { flexDirection: "row", alignItems: "center", flexWrap: "wrap", gap: spacing.sm },
  titleBlock: { gap: spacing.xs },
  list: { gap: spacing.sm },
  noReference: {
    gap: spacing.xs,
    paddingVertical: spacing.xl,
    paddingHorizontal: spacing.lg,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderStyle: "dashed",
    borderColor: gray[200],
    backgroundColor: gray[50],
  },
  reference: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    padding: spacing.md,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  pressed: { backgroundColor: colors.surfaceMuted },
  referenceIcon: {
    width: 36,
    height: 36,
    borderRadius: radius.sm,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: forest[50],
  },
  recap: {
    gap: spacing.sm,
    padding: spacing.md,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: forest[100],
    backgroundColor: forest[50],
  },
  private: {
    gap: spacing.xs,
    padding: spacing.md,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: earth[200],
    backgroundColor: earth[50],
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
