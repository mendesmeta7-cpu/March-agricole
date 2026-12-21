import { StyleSheet, View } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { ShieldCheck } from "lucide-react-native";
import QRCode from "react-native-qrcode-svg";

import { DetailState } from "@/components/reseller";
import { AppText, Button, Screen } from "@/components/ui";
import type { PickupPass } from "@/domain/reseller";
import { usePickupPass } from "@/hooks/reseller";
import { formatQuantityWithUnit } from "@/lib/format";
import { PreviewBanner } from "@/preview/PreviewBanner";
import { forest, gray, radius, spacing } from "@/theme";

/**
 * Présentation au retrait (QRCodeModal du Web, BR-ORD-07), en plein écran sur fond blanc : QR du
 * jeton opaque (BR-ORD-06) et numéro de commande lisible en grand, pour la société ou le dépôt.
 *
 * QR dessiné par react-native-qrcode-svg (autorisé le 2026-12-19, ADR-107), avec les réglages du
 * Web (QRCodeModal) : valeur = jeton opaque seul, correction d'erreur « H », vert forêt sur blanc.
 * Le numéro lisible reste affiché pour une recherche manuelle côté société.
 */
export default function PickupPassScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { state, reload } = usePickupPass(String(id ?? ""));

  return (
    <Screen edges={["bottom"]} scroll backgroundColor="#ffffff">
      <PreviewBanner />
      <DetailState
        state={state}
        onRetry={reload}
        unavailableTitle="QR code indisponible"
        notFoundTitle="Commande introuvable"
        notFoundDescription="Cette commande n'existe pas ou n'appartient pas à votre compte."
      >
        {(pass) => <PassContent pass={pass} />}
      </DetailState>
    </Screen>
  );
}

function PassContent({ pass }: { pass: PickupPass }) {
  const router = useRouter();
  return (
    <View style={styles.body}>
      <AppText variant="body" tone="secondary" align="center">
        Présentez ce QR code à la société{" "}
        <AppText variant="body" weight="bold">
          « {pass.companyName} »
        </AppText>{" "}
        pour retrouver rapidement votre commande lors de la remise.
      </AppText>

      <View style={styles.qr} accessible accessibilityRole="image" accessibilityLabel="QR code de retrait de la commande">
        {pass.qrToken ? (
          <QRCode value={pass.qrToken} size={232} ecl="H" color={QR_DARK} backgroundColor="#ffffff" quietZone={8} />
        ) : (
          <AppText variant="small" tone="secondary" align="center">
            QR code indisponible pour cette commande. Présentez le numéro ci-dessous.
          </AppText>
        )}
      </View>

      <View style={styles.numberBox}>
        <AppText variant="caption" weight="bold" tone="muted" align="center" style={styles.caps}>
          Numéro de commande lisible
        </AppText>
        <AppText
          selectable
          align="center"
          accessibilityLabel={`Numéro de commande : ${pass.orderNumber.split("").join(" ")}`}
          accessibilityHint="Appui long pour copier le numéro"
          style={styles.number}
        >
          {pass.orderNumber}
        </AppText>
        <AppText variant="caption" tone="muted" align="center">
          Appui long sur le numéro pour le copier.
        </AppText>
      </View>

      <View style={styles.summary}>
        <AppText variant="label" align="center">
          {pass.productName}
        </AppText>
        <AppText variant="small" tone="secondary" align="center">
          Volume : <AppText variant="small" weight="bold">{formatQuantityWithUnit(pass.quantity, pass.unit)}</AppText>
        </AppText>
      </View>

      <View style={styles.secure}>
        <ShieldCheck size={16} color={forest[700]} />
        <AppText variant="caption" style={{ color: forest[800] }}>
          Jeton sécurisé vérifié exclusivement par la société vendeuse
        </AppText>
      </View>

      <Button label="Fermer" variant="outline" fullWidth onPress={() => router.back()} />
    </View>
  );
}

/** Couleur des modules du QR, celle du Web (forest-900). */
const QR_DARK = "#143a22";

const styles = StyleSheet.create({
  body: { gap: spacing.xl, paddingTop: spacing.sm },
  qr: {
    alignSelf: "center",
    width: 260,
    minHeight: 260,
    alignItems: "center",
    justifyContent: "center",
    padding: spacing.sm,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: gray[200],
    backgroundColor: "#ffffff",
  },
  numberBox: {
    gap: spacing.xs,
    paddingVertical: spacing.lg,
    paddingHorizontal: spacing.md,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: forest[200],
    backgroundColor: forest[50],
  },
  caps: { textTransform: "uppercase", letterSpacing: 0.8 },
  number: {
    fontSize: 30,
    lineHeight: 38,
    fontWeight: "800",
    letterSpacing: 2,
    color: forest[950],
    fontVariant: ["tabular-nums"],
  },
  summary: { gap: 2 },
  secure: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: spacing.xs + 2 },
});
