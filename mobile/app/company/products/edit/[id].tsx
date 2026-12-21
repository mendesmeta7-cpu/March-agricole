import { useState } from "react";
import { Alert, ScrollView, StyleSheet, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useLocalSearchParams, usePreventRemove, useRouter } from "expo-router";
import { Layers, ShieldCheck } from "lucide-react-native";

import { PhotoPickerField } from "@/components/company";
import { Chip, DetailState } from "@/components/reseller";
import { AppText, Button, SelectField, StatusNotice, TextField } from "@/components/ui";
import {
  CATALOG_TEXTS,
  EDIT_PRODUCT_TEXTS,
  ADD_PRODUCT_TEXTS,
  buildUpdateProductInput,
  productDisplayName,
  productUnitLabel,
  productUnitOptions,
  DEFAULT_PRODUCT_UNIT,
  type CompanyProductItem,
} from "@/domain/companyCatalog";
import { PHOTO_MESSAGES, type PhotoFile } from "@/domain/photo";
import { haptics } from "@/haptics";
import { useCompanyProducts } from "@/hooks/company";
import { formatQuantity } from "@/lib/format";
import { UNEXPECTED_ERROR, type ResourceState } from "@/lib/resource";
import { PreviewBanner } from "@/preview/PreviewBanner";
import type { Result, ServerMessage, ServiceError } from "@/services";
import { useServices } from "@/services/useServices";
import { colors, forest, gray, radius, spacing } from "@/theme";

/**
 * Modification d'un produit de la société (EditProductDrawer du Web), en plein écran :
 * dénomination propre, unité principale, description. La référence du référentiel n'est jamais
 * modifiée. Photo propre : remplacée ou retirée (retour à l'image officielle), comme sur le Web
 * (ADR-107). Notes internes : non disponibles sur le mobile.
 */
export default function EditProductScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const productId = String(id ?? "");
  const { state, reload } = useCompanyProducts();
  // Le produit est lu dans la liste de la société (aucune lecture unitaire côté Web).
  const itemState = pickProduct(state, productId);

  if (itemState.status === "success") {
    return (
      <SafeAreaView edges={["bottom"]} style={styles.fill}>
        <EditForm item={itemState.data} />
      </SafeAreaView>
    );
  }
  return (
    <SafeAreaView edges={["bottom"]} style={styles.fill}>
      <ScrollView contentContainerStyle={styles.content}>
        <PreviewBanner />
        <DetailState
          state={itemState}
          onRetry={reload}
          unavailableTitle="Produit indisponible"
          notFoundTitle="Produit introuvable"
          notFoundDescription="Ce produit n'appartient pas, ou plus, au catalogue de votre société."
        >
          {() => null}
        </DetailState>
      </ScrollView>
    </SafeAreaView>
  );
}

function pickProduct(state: ResourceState<CompanyProductItem[]>, id: string): ResourceState<CompanyProductItem> {
  if (state.status !== "success") return state;
  const item = state.data.find((p) => p.id === id);
  return item ? { ...state, data: item } : { status: "error", error: { code: "NOT_FOUND", message: "Produit introuvable." } };
}

function EditForm({ item }: { item: CompanyProductItem }) {
  const router = useRouter();
  const services = useServices();
  const [customName, setCustomName] = useState(item.customName ?? "");
  const [unit, setUnit] = useState(item.unit || item.product.defaultUnit || DEFAULT_PRODUCT_UNIT);
  const [description, setDescription] = useState(item.description ?? "");
  const [photo, setPhoto] = useState<PhotoFile | null>(null);
  const [removePhoto, setRemovePhoto] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitError, setSubmitError] = useState<ServiceError | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [dirty, setDirty] = useState(false);
  const touch = () => {
    if (!dirty) setDirty(true);
  };

  const disablePrevention = usePreventRemove(dirty, ({ repeat }) => {
    Alert.alert("Abandonner les modifications ?", "Les modifications ne sont pas enregistrées et seront perdues.", [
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

  const volume = item.declaredVolumeByUnit.map((u) => `${formatQuantity(u.total)} ${u.unitLabel}`).join(" · ");

  const submit = async () => {
    if (submitting) return;
    setSubmitError(null);
    const check = buildUpdateProductInput({ companyProductId: item.id, customName, description, unit });
    if (!check.ok) {
      setError(check.error);
      haptics.warning();
      return;
    }
    setError(null);
    setSubmitting(true);
    let result: Result<ServerMessage>;
    try {
      result = await services.companyProducts.update({ ...check.value, photo, removePhoto: !photo && removePhoto });
    } catch {
      result = { ok: false, error: UNEXPECTED_ERROR };
    }
    setSubmitting(false);
    if (result.ok) {
      haptics.success();
      setDirty(false);
      disablePrevention();
      Alert.alert(CATALOG_TEXTS.title, result.data.message || EDIT_PRODUCT_TEXTS.success);
      router.back();
      return;
    }
    // Envoi refusé ou échoué, « non connecté » compris (ADR-075).
    haptics.error();
    setSubmitError(result.error);
  };

  return (
    <>
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <PreviewBanner />
        <View style={styles.titleBlock}>
          <AppText variant="title" accessibilityRole="header">
            {EDIT_PRODUCT_TEXTS.title}
          </AppText>
          <AppText variant="small" tone="muted">
            {productDisplayName(item)}
          </AppText>
        </View>

        <View style={styles.reference}>
          <View style={styles.row}>
            <ShieldCheck size={16} color={forest[700]} />
            <AppText variant="caption" weight="semibold" style={{ color: forest[800] }}>
              {EDIT_PRODUCT_TEXTS.reference}
            </AppText>
          </View>
          <AppText variant="label">{item.product.name}</AppText>
          <View style={styles.row}>
            <Chip label={item.product.category} tone="earth" />
            <AppText variant="caption" tone="muted">
              {EDIT_PRODUCT_TEXTS.catalogUnit(productUnitLabel(item.product.defaultUnit) || "—")}
            </AppText>
          </View>
        </View>

        <View style={styles.linked}>
          <Layers size={16} color={item.productionsCount > 0 ? forest[700] : gray[500]} />
          <View style={styles.flex}>
            {item.productionsCount > 0 ? (
              <>
                <AppText variant="small" weight="semibold">
                  {EDIT_PRODUCT_TEXTS.linked(item.productionsCount)}
                </AppText>
                {volume ? (
                  <AppText variant="caption" tone="secondary">
                    {EDIT_PRODUCT_TEXTS.linkedVolume(volume)}
                  </AppText>
                ) : null}
              </>
            ) : (
              <AppText variant="caption" tone="secondary">
                {EDIT_PRODUCT_TEXTS.noProduction}
              </AppText>
            )}
          </View>
        </View>

        <TextField
          label={ADD_PRODUCT_TEXTS.customName}
          optional
          helper={EDIT_PRODUCT_TEXTS.customNameHelper}
          placeholder={ADD_PRODUCT_TEXTS.customNamePlaceholder(item.product.name)}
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
          helper={EDIT_PRODUCT_TEXTS.unitHelper}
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
          helper={EDIT_PRODUCT_TEXTS.descriptionHelper}
          placeholder={EDIT_PRODUCT_TEXTS.descriptionPlaceholder}
          value={description}
          onChangeText={(v) => {
            setDescription(v);
            touch();
          }}
          editable={!submitting}
        />
        <PhotoPickerField
          label={CATALOG_TEXTS.photoCustom}
          helper={item.imageUrl ? ADD_PRODUCT_TEXTS.photoHelper : CATALOG_TEXTS.photoDefault}
          currentUrl={item.imageUrl ?? item.product.imageUrl}
          fallbackUrl={item.product.imageUrl}
          removedText="L'image officielle du catalogue sera rétablie à l'enregistrement"
          value={photo}
          onChange={(next) => {
            setPhoto(next);
            touch();
          }}
          sizeMessage={PHOTO_MESSAGES.customPhotoTooLarge}
          removeLabel={item.imageUrl ? CATALOG_TEXTS.photoRemove : undefined}
          removed={removePhoto}
          onRemovedChange={(next) => {
            setRemovePhoto(next);
            touch();
          }}
          disabled={submitting}
        />
        <StatusNotice variant="info" title={CATALOG_TEXTS.unavailableTitle} description={CATALOG_TEXTS.unavailableDescription} appear={false} />
        {error ? <StatusNotice variant="error" title={ADD_PRODUCT_TEXTS.failedTitle} description={error} /> : null}
        {submitError ? (
          <StatusNotice
            variant={submitError.code === "NOT_CONNECTED" ? "notConnected" : "error"}
            title={submitError.code === "NOT_CONNECTED" ? "Modifications non enregistrées" : ADD_PRODUCT_TEXTS.failedTitle}
            description={submitError.message}
          />
        ) : null}
      </ScrollView>
      <View style={styles.footer}>
        <Button
          label={EDIT_PRODUCT_TEXTS.submit}
          size="lg"
          fullWidth
          loading={submitting}
          loadingLabel={EDIT_PRODUCT_TEXTS.submitting}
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
  row: { flexDirection: "row", alignItems: "center", flexWrap: "wrap", gap: spacing.sm },
  titleBlock: { gap: spacing.xs },
  reference: {
    gap: spacing.sm,
    padding: spacing.md,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: forest[100],
    backgroundColor: forest[50],
  },
  linked: {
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
