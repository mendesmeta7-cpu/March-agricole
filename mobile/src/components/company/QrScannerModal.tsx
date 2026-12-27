import { useEffect, useRef, useState } from "react";
import { Linking, Modal, Pressable, StyleSheet, View } from "react-native";
import { CameraView, useCameraPermissions, type BarcodeScanningResult } from "expo-camera";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Camera, X } from "lucide-react-native";

import { AppText, Button } from "@/components/ui";
import { colors, radius, spacing } from "@/theme";

/**
 * Scanner du QR présenté par le revendeur (QRScannerModal du Web, `html5-qrcode`), par la caméra du
 * téléphone (expo-camera ~58.0.15, installé sur autorisation du propriétaire le 2026-12-19, ADR-107).
 *
 * - Autorisation de la caméra demandée seulement à l'ouverture, jamais au lancement de l'application.
 * - Refus définitif : lien vers les réglages du téléphone ; la saisie du numéro reste possible.
 * - QR seulement ; le premier code lu ferme le scanner et part tel quel à la recherche, qui le
 *   nettoie comme le Web (`normalizeDeliveryIdentifier`). Le serveur reste seul juge (BR-ORD-08).
 * - Aucune image n'est enregistrée ni envoyée : la caméra ne sert qu'à lire le code.
 */
export function QrScannerModal({
  visible,
  onClose,
  onScanned,
}: {
  visible: boolean;
  onClose: () => void;
  onScanned: (value: string) => void;
}) {
  const insets = useSafeAreaInsets();
  const [permission, requestPermission] = useCameraPermissions();
  const [asked, setAsked] = useState(false);
  const handled = useRef(false);

  useEffect(() => {
    if (!visible) return;
    handled.current = false;
    if (permission && !permission.granted && permission.canAskAgain && !asked) {
      setAsked(true);
      void requestPermission();
    }
  }, [visible, permission, asked, requestPermission]);

  const onBarcode = ({ data }: BarcodeScanningResult) => {
    if (handled.current || !data) return;
    handled.current = true;
    onScanned(data);
  };

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose} statusBarTranslucent>
      <View style={styles.root}>
        {permission?.granted ? (
          <CameraView
            style={StyleSheet.absoluteFill}
            facing="back"
            barcodeScannerSettings={{ barcodeTypes: ["qr"] }}
            onBarcodeScanned={visible ? onBarcode : undefined}
            accessibilityLabel="Caméra : visez le QR code présenté par le revendeur"
          />
        ) : (
          <View style={[styles.center, { paddingTop: insets.top + spacing.xl }]}>
            <Camera size={40} color={colors.onDark} />
            <AppText variant="label" align="center" style={styles.light}>
              {permission === null ? "Préparation de la caméra…" : "Accès à la caméra nécessaire"}
            </AppText>
            {permission && !permission.granted ? (
              <>
                <AppText variant="small" align="center" style={styles.light}>
                  Radiza utilise la caméra uniquement pour lire le QR code de la commande. Aucune image n'est enregistrée.
                </AppText>
                {permission.canAskAgain ? (
                  <Button label="Autoriser la caméra" onPress={() => void requestPermission()} />
                ) : (
                  <Button label="Ouvrir les réglages" variant="outline" onPress={() => void Linking.openSettings()} />
                )}
                <AppText variant="caption" align="center" style={styles.light}>
                  Vous pouvez aussi fermer et saisir le numéro inscrit sous le QR code.
                </AppText>
              </>
            ) : null}
          </View>
        )}

        {permission?.granted ? (
          <View pointerEvents="none" style={styles.frameWrap}>
            <View style={styles.frame} />
            <AppText variant="small" align="center" style={[styles.light, styles.hint]}>
              Placez le QR code du revendeur dans le cadre
            </AppText>
          </View>
        ) : null}

        <Pressable
          onPress={onClose}
          accessibilityRole="button"
          accessibilityLabel="Fermer le scanner"
          hitSlop={12}
          style={[styles.close, { top: insets.top + spacing.md }]}
        >
          <X size={22} color={colors.onDark} />
        </Pressable>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.camera },
  center: { flex: 1, alignItems: "center", justifyContent: "center", gap: spacing.md, paddingHorizontal: spacing.xl },
  light: { color: colors.onDark },
  frameWrap: { ...StyleSheet.absoluteFill, alignItems: "center", justifyContent: "center", gap: spacing.lg },
  frame: { width: 240, height: 240, borderRadius: radius.lg, borderWidth: 3, borderColor: colors.onDark },
  hint: { paddingHorizontal: spacing.xl },
  close: {
    position: "absolute",
    right: spacing.md,
    width: 44,
    height: 44,
    borderRadius: radius.full,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.cameraOverlay,
  },
});
