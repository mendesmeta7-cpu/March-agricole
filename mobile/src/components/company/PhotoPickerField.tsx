import { useState } from "react";
import { Linking, StyleSheet, View } from "react-native";
import * as ImagePicker from "expo-image-picker";
import { Camera, ImagePlus, Trash2, Undo2 } from "lucide-react-native";

import { MediaImage } from "@/components/reseller";
import { AppText, Button, confirmAction } from "@/components/ui";
import { base64ToBytes, checkPhoto, PHOTO_MESSAGES, type PhotoFile } from "@/domain/photo";
import { colors, gray, radius, spacing } from "@/theme";

export interface PhotoPickerFieldProps {
  label: string;
  /** Explication sous le libellé (textes du Web). */
  helper?: string;
  /** Image actuellement enregistrée (adresse publique), affichée tant qu'aucune n'est choisie. */
  currentUrl: string | null;
  /** Photo choisie sur le téléphone, pas encore envoyée. */
  value: PhotoFile | null;
  onChange: (photo: PhotoFile | null) => void;
  /** Message de taille du formulaire (identique au Web). */
  sizeMessage: string;
  kind?: "image" | "logo";
  /** Cadrage proposé à l'édition (logo : carré). */
  aspect?: [number, number];
  /** Libellé de l'action qui retire l'image enregistrée ; absent : pas de retrait possible. */
  removeLabel?: string;
  removed?: boolean;
  onRemovedChange?: (removed: boolean) => void;
  /** Image affichée après le retrait (ex. image officielle du catalogue) et texte d'état associé. */
  fallbackUrl?: string | null;
  removedText?: string;
  disabled?: boolean;
}

const PICK_OPTIONS: ImagePicker.ImagePickerOptions = {
  mediaTypes: ["images"],
  allowsEditing: true,
  quality: 0.7,
  base64: true,
  exif: false,
};

/**
 * Choix d'une photo (lot photos du 2026-12-19, ADR-107) : galerie ou appareil photo, par
 * expo-image-picker ~58.0.10 (installé sur autorisation du propriétaire). Équivalent mobile des champs
 * « Sélectionner une image » du Web.
 *
 * - Autorisation de l'appareil photo demandée seulement au moment de prendre une photo ; refus
 *   définitif : lien vers les réglages. La galerie passe par le sélecteur du système.
 * - Recadrage proposé et compression à 70 % (le Web compresse aussi la photo des productions).
 * - Contrôle immédiat (format reconnu par sa signature, 5 Mo) avec les messages du Web ; le service
 *   refait le contrôle avant l'envoi, et le stockage reste seul juge (règles de la 052).
 * - Rien n'est envoyé ici : la photo part à l'enregistrement du formulaire.
 */
export function PhotoPickerField({
  label,
  helper,
  currentUrl,
  value,
  onChange,
  sizeMessage,
  kind = "image",
  aspect = [4, 3],
  removeLabel,
  removed = false,
  onRemovedChange,
  fallbackUrl = null,
  removedText = "L'image actuelle sera retirée à l'enregistrement",
  disabled = false,
}: PhotoPickerFieldProps) {
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const accept = (result: ImagePicker.ImagePickerResult) => {
    const asset = result.canceled ? undefined : result.assets?.[0];
    if (!asset) return;
    const bytes = asset.base64 ? base64ToBytes(asset.base64) : null;
    if (!bytes) {
      setError(kind === "logo" ? PHOTO_MESSAGES.logoUnsupported : PHOTO_MESSAGES.invalid);
      return;
    }
    const photo: PhotoFile = { uri: asset.uri, bytes, mimeType: asset.mimeType ?? null };
    const check = checkPhoto(photo, sizeMessage, kind);
    if (!check.ok) {
      setError(check.error);
      return;
    }
    setError(null);
    onRemovedChange?.(false);
    onChange(photo);
  };

  const run = async (task: () => Promise<void>) => {
    if (busy || disabled) return;
    setBusy(true);
    try {
      await task();
    } catch {
      setError(PHOTO_MESSAGES.pickFailed);
    } finally {
      setBusy(false);
    }
  };

  const fromLibrary = () => run(async () => accept(await ImagePicker.launchImageLibraryAsync({ ...PICK_OPTIONS, aspect })));

  const fromCamera = () =>
    run(async () => {
      const permission = await ImagePicker.requestCameraPermissionsAsync();
      if (!permission.granted) {
        const text =
          "Radiza n'a pas accès à l'appareil photo. Vous pouvez choisir une image dans la galerie, ou autoriser l'appareil photo dans les réglages du téléphone.";
        if (permission.canAskAgain) {
          setError(text);
          return;
        }
        const openSettings = await confirmAction({
          title: "Appareil photo non autorisé",
          message: text,
          confirmLabel: "Ouvrir les réglages",
          cancelLabel: "Plus tard",
        });
        if (openSettings) void Linking.openSettings();
        return;
      }
      accept(await ImagePicker.launchCameraAsync({ ...PICK_OPTIONS, aspect }));
    });

  const shownUri = value?.uri ?? (removed ? fallbackUrl : currentUrl);
  const status = value
    ? "Nouvelle image prête à être enregistrée"
    : removed
      ? removedText
      : currentUrl
        ? "Image actuelle"
        : "Aucune image";

  return (
    <View style={styles.wrapper}>
      <AppText variant="label" tone="secondary">
        {label}
        <AppText variant="caption" tone="muted" weight="regular">
          {"  "}(optionnel)
        </AppText>
      </AppText>
      {helper ? (
        <AppText variant="caption" tone="muted">
          {helper}
        </AppText>
      ) : null}

      <View style={styles.row}>
        <MediaImage
          uri={shownUri}
          label={label}
          placeholder="Aucune image"
          style={[styles.preview, kind === "logo" ? styles.square : null]}
          compact={kind === "logo"}
        />
        <AppText variant="caption" tone="muted" style={styles.flex} accessibilityLiveRegion="polite">
          {status}
        </AppText>
      </View>

      <View style={styles.actions}>
        <Button
          label={value || currentUrl ? "Changer l'image" : "Sélectionner une image"}
          variant="outline"
          leftIcon={<ImagePlus size={18} color={gray[700]} />}
          onPress={fromLibrary}
          disabled={disabled || busy}
        />
        <Button
          label="Prendre une photo"
          variant="outline"
          leftIcon={<Camera size={18} color={gray[700]} />}
          onPress={fromCamera}
          disabled={disabled || busy}
        />
        {value ? (
          <Button
            label="Annuler ce choix"
            variant="ghost"
            leftIcon={<Undo2 size={18} color={gray[600]} />}
            onPress={() => {
              setError(null);
              onChange(null);
            }}
            disabled={disabled || busy}
          />
        ) : null}
        {!value && currentUrl && removeLabel && onRemovedChange ? (
          <Button
            label={removed ? "Garder l'image actuelle" : removeLabel}
            variant="ghost"
            leftIcon={removed ? <Undo2 size={18} color={gray[600]} /> : <Trash2 size={18} color={colors.danger} />}
            onPress={() => onRemovedChange(!removed)}
            disabled={disabled || busy}
          />
        ) : null}
      </View>

      {error ? (
        <AppText variant="caption" tone="danger" accessibilityRole="alert">
          {error}
        </AppText>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: { gap: spacing.sm },
  row: { flexDirection: "row", alignItems: "center", gap: spacing.md },
  preview: { width: 112, height: 84, borderRadius: radius.md, borderWidth: 1, borderColor: gray[200] },
  square: { width: 84, height: 84 },
  actions: { flexDirection: "row", flexWrap: "wrap", gap: spacing.sm },
  flex: { flex: 1 },
});
