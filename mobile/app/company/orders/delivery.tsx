import { useEffect, useRef, useState } from "react";
import { StyleSheet, View } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { Calendar, CheckCircle2, Layers, MapPin, PackageCheck, QrCode, Search, Store } from "lucide-react-native";

import { StatusBadge } from "@/components/business";
import { failureNotice, QrScannerModal, type ActionNotice } from "@/components/company";
import { DetailSection } from "@/components/reseller";
import {
  AppText,
  BottomSheet,
  Button,
  Card,
  FadeIn,
  FormScreen,
  InfoRow,
  Screen,
  StatusNotice,
  TextField,
} from "@/components/ui";
import {
  DELIVERY_ALREADY_DONE,
  DELIVERY_EMPTY_IDENTIFIER,
  DELIVERY_NOT_FOUND,
  canConfirmDelivery,
  deliveryBlockMessage,
  deliveryConfirmedMessage,
  deliveryDestination,
  deliveryOrigin,
  normalizeDeliveryIdentifier,
  type DeliveryConfirmation,
  type DeliveryOrder,
} from "@/domain/companyOrders";
import { haptics } from "@/haptics";
import { useStepBack } from "@/hooks/useLeaveGuard";
import { formatDate, formatDateTime, formatMoney, formatQuantityWithUnit } from "@/lib/format";
import { UNEXPECTED_ERROR } from "@/lib/resource";
import { companyRoutes } from "@/navigation/companyRoutes";
import type { Result, ServiceError } from "@/services";
import { PreviewBanner } from "@/preview/PreviewBanner";
import { useServices } from "@/services/useServices";
import { colors, emerald, forest, gray, radius, spacing } from "@/theme";

type Lookup =
  | { status: "idle" }
  | { status: "searching" }
  | { status: "error"; notice: ActionNotice }
  | { status: "found"; order: DeliveryOrder };

/** Refus de la recherche : réponse neutre du serveur (BR-ORD-08) si la commande n'est pas trouvée. */
function lookupNotice(error: ServiceError): ActionNotice {
  if (error.code === "NOT_FOUND" || error.code === "FORBIDDEN") {
    return { variant: "error", title: "Commande introuvable", description: DELIVERY_NOT_FOUND };
  }
  return failureNotice(error, "Recherche impossible");
}

/**
 * Recherche et confirmation de livraison (CompanyOrderLookupWidget et DeliveryConfirmationModal du
 * Web) : numéro saisi → commande vérifiée par le serveur pour la société connectée → confirmation,
 * seulement pour une commande « Prête » (BR-ORD-05-ter, BR-ORD-09, BR-ORD-10). La Société ne voit
 * jamais le QR (BR-ORD-07).
 *
 * Scan du QR par la caméra (expo-camera, autorisé le 2026-12-19, ADR-107) : le code lu part à la
 * même recherche que le numéro saisi, nettoyée comme sur le Web. La saisie du numéro reste possible.
 *
 * La commande trouvée prend tout l'écran, sa confirmation fixée en bas (ADR-110) ; le retour revient à
 * la recherche, ou à la fiche de commande si l'on en vient.
 */
export default function DeliveryScreen() {
  const { reference } = useLocalSearchParams<{ reference?: string }>();
  const services = useServices();
  const [identifier, setIdentifier] = useState(typeof reference === "string" ? reference : "");
  const [inputError, setInputError] = useState<string | null>(null);
  const [lookup, setLookup] = useState<Lookup>({ status: "idle" });
  const [confirmed, setConfirmed] = useState<DeliveryConfirmation | null>(null);
  const [scannerOpen, setScannerOpen] = useState(false);
  const latest = useRef(0);
  /** Numéro transmis par la fiche d'une commande : le retour y ramène directement. */
  const fromOrder = typeof reference === "string" && reference !== "" && identifier === reference;

  const search = async (raw: string, byUser: boolean) => {
    const clean = normalizeDeliveryIdentifier(raw);
    if (!clean) {
      if (byUser) haptics.warning();
      setInputError(DELIVERY_EMPTY_IDENTIFIER);
      return;
    }
    const request = ++latest.current;
    setInputError(null);
    setConfirmed(null);
    setLookup({ status: "searching" });
    let result: Result<DeliveryOrder>;
    try {
      result = await services.companyOrders.lookupForDelivery(clean);
    } catch {
      result = { ok: false, error: UNEXPECTED_ERROR };
    }
    if (request !== latest.current) return;
    if (result.ok) {
      setLookup({ status: "found", order: result.data });
      return;
    }
    if (byUser) haptics.error();
    setLookup({ status: "error", notice: lookupNotice(result.error) });
  };

  // Arrivée depuis « Confirmer livraison » de la fiche : recherche du numéro transmis, sans retour haptique.
  useEffect(() => {
    if (typeof reference === "string" && reference) void search(reference, false);
    // Une seule fois, à l'ouverture.
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const reset = () => {
    latest.current += 1;
    setIdentifier("");
    setInputError(null);
    setConfirmed(null);
    setLookup({ status: "idle" });
  };

  useStepBack(lookup.status === "found" && !confirmed && !fromOrder, reset);

  if (confirmed) {
    return (
      <Screen edges={["bottom"]} scroll>
        <PreviewBanner />
        <Success confirmation={confirmed} unit={lookup.status === "found" ? lookup.order.unit : ""} onReset={reset} />
      </Screen>
    );
  }

  if (lookup.status === "found") {
    return <DeliveryCheck order={lookup.order} onConfirmed={setConfirmed} onOther={reset} />;
  }

  return (
    <Screen edges={["bottom"]} scroll>
      <PreviewBanner />
      <Card>
        <View style={styles.form}>
          <View style={styles.formHead}>
            <View style={styles.icon}>
              <Search size={18} color={forest[700]} />
            </View>
            <View style={styles.flex}>
              <AppText variant="caption" weight="bold" tone="muted" style={styles.caps}>
                Récupération Rapide & Retrait
              </AppText>
              <AppText variant="label" accessibilityRole="header">
                Retrouver une commande reçue
              </AppText>
            </View>
          </View>
          <AppText variant="small" tone="secondary">
            Scannez le QR code présenté par le revendeur ou saisissez le numéro de commande pour vérifier et confirmer la
            livraison.
          </AppText>
          <TextField
            label="Numéro de commande"
            value={identifier}
            onChangeText={(text) => {
              setIdentifier(text);
              if (inputError) setInputError(null);
            }}
            placeholder="N° de commande (ex: CMD-...)"
            autoCapitalize="characters"
            autoCorrect={false}
            returnKeyType="search"
            onSubmitEditing={() => void search(identifier, true)}
            error={inputError}
            editable={lookup.status !== "searching"}
          />
          <Button
            label="Rechercher la commande"
            fullWidth
            loading={lookup.status === "searching"}
            loadingLabel="Recherche..."
            leftIcon={<Search size={16} color={colors.onPrimary} />}
            onPress={() => void search(identifier, true)}
          />
          <View style={styles.scan}>
            <Button
              label="Scanner un QR"
              variant="outline"
              fullWidth
              disabled={lookup.status === "searching"}
              leftIcon={<QrCode size={16} color={forest[700]} />}
              accessibilityHint="Ouvre la caméra pour lire le QR code présenté par le revendeur"
              onPress={() => setScannerOpen(true)}
            />
          </View>
        </View>
      </Card>

      <QrScannerModal
        visible={scannerOpen}
        onClose={() => setScannerOpen(false)}
        onScanned={(value) => {
          setScannerOpen(false);
          haptics.light();
          setIdentifier(normalizeDeliveryIdentifier(value));
          void search(value, true);
        }}
      />

      {lookup.status === "error" ? (
        <StatusNotice variant={lookup.notice.variant} title={lookup.notice.title} description={lookup.notice.description} />
      ) : null}
    </Screen>
  );
}

/** Commande trouvée : tout ce qui se vérifie avant la remise, puis la confirmation, fixée en bas. */
function DeliveryCheck({
  order,
  onConfirmed,
  onOther,
}: {
  order: DeliveryOrder;
  onConfirmed: (confirmation: DeliveryConfirmation) => void;
  onOther: () => void;
}) {
  const [notes, setNotes] = useState("");
  const [confirmOpen, setConfirmOpen] = useState(false);
  const block = deliveryBlockMessage(order.status);
  const origin = deliveryOrigin(order);
  const deliverable = canConfirmDelivery(order.status);

  return (
    <FormScreen
      primary={
        deliverable ? (
          <Button
            label="CONFIRMER LA LIVRAISON"
            size="lg"
            fullWidth
            leftIcon={<PackageCheck size={18} color={colors.onPrimary} />}
            onPress={() => setConfirmOpen(true)}
          />
        ) : undefined
      }
      secondary={<Button label="Rechercher une autre commande" variant={deliverable ? "ghost" : "outline"} fullWidth onPress={onOther} />}
    >
      <PreviewBanner />
      <FadeIn style={styles.head}>
        <AppText variant="title" accessibilityRole="header" selectable style={styles.number}>
          {order.orderNumber}
        </AppText>
        <AppText variant="small" tone="muted">
          Vérification de la commande & confirmation de livraison
        </AppText>
      </FadeIn>

      {block ? <StatusNotice variant="info" title="Livraison impossible" description={block} /> : null}

      {order.status === "delivered" ? (
        <View style={styles.delivered}>
          <CheckCircle2 size={22} color={emerald[700]} />
          <View style={styles.flex}>
            <AppText variant="label" style={{ color: emerald[800] }}>
              Cette commande a déjà été livrée.
            </AppText>
            <InfoRow label="Date de livraison" value={order.deliveredAt ? formatDateTime(order.deliveredAt) : null} />
            <InfoRow
              label="Volume remis"
              value={order.deliveredQuantity !== null ? formatQuantityWithUnit(order.deliveredQuantity, order.unit) : null}
            />
            {order.deliveryNotes ? <InfoRow label="Notes" value={order.deliveryNotes} layout="stacked" /> : null}
          </View>
        </View>
      ) : (
        <View style={styles.current}>
          <AppText variant="small" tone="muted">
            Statut actuel
          </AppText>
          <StatusBadge entity="order" status={order.status} />
        </View>
      )}

      <DetailSection title="Revendeur" icon={<Store size={18} color={forest[700]} />}>
        <AppText variant="body" weight="semibold">
          {order.resellerName || "Revendeur"}
        </AppText>
      </DetailSection>

      <DetailSection title="Produit(s) commandé(s)" icon={<PackageCheck size={18} color={forest[700]} />}>
        {order.items.length > 0 ? (
          order.items.map((item, index) => (
            <InfoRow key={`${item.productName}-${index}`} label={item.productName} value={formatQuantityWithUnit(item.quantity, item.unit)} />
          ))
        ) : (
          <AppText variant="small" weight="semibold">
            {formatQuantityWithUnit(order.totalOrderedQuantity, order.unit)}
          </AppText>
        )}
        {origin ? <InfoRow label="Origine :" value={origin} icon={<Layers size={16} color={gray[500]} />} /> : null}
        <InfoRow label="Destination :" value={deliveryDestination(order)} icon={<MapPin size={16} color={gray[500]} />} />
        <InfoRow
          label="Date de commande :"
          value={formatDate(order.createdAt, "long")}
          icon={<Calendar size={16} color={gray[500]} />}
        />
        <InfoRow label="Montant total" value={formatMoney(order.totalAmount, order.currency)} emphasis />
      </DetailSection>

      {deliverable ? (
        <>
          <TextField
            label="Observations / Notes de remise"
            optional
            multiline
            value={notes}
            onChangeText={setNotes}
            placeholder="Ex: Marchandise contrôlée et remise au transporteur..."
          />
          <ConfirmDeliverySheet
            order={order}
            notes={notes}
            visible={confirmOpen}
            onClose={() => setConfirmOpen(false)}
            onConfirmed={(confirmation) => {
              setConfirmOpen(false);
              onConfirmed(confirmation);
            }}
          />
        </>
      ) : null}
    </FormScreen>
  );
}

/** Seconde étape de la confirmation (DeliveryConfirmationModal du Web) : le serveur décide. */
function ConfirmDeliverySheet({
  order,
  notes,
  visible,
  onClose,
  onConfirmed,
}: {
  order: DeliveryOrder;
  notes: string;
  visible: boolean;
  onClose: () => void;
  onConfirmed: (confirmation: DeliveryConfirmation) => void;
}) {
  const services = useServices();
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<ActionNotice | null>(null);

  useEffect(() => {
    if (visible) setError(null);
  }, [visible]);

  const confirm = async () => {
    setSending(true);
    setError(null);
    let result: Result<DeliveryConfirmation>;
    try {
      result = await services.companyOrders.confirmDelivery(order.orderId, notes.trim() || null);
    } catch {
      result = { ok: false, error: UNEXPECTED_ERROR };
    }
    setSending(false);
    if (result.ok) {
      haptics.success();
      onConfirmed(result.data);
      return;
    }
    haptics.error();
    setError(
      result.error.code === "CONFLICT"
        ? { variant: "error", title: "Livraison déjà confirmée", description: DELIVERY_ALREADY_DONE }
        : failureNotice(result.error, "Confirmation impossible")
    );
  };

  return (
    <BottomSheet
      visible={visible}
      onClose={() => {
        if (!sending) onClose();
      }}
      title="Confirmer que cette commande a bien été remise et livrée ?"
      notice={error ? <StatusNotice variant={error.variant} title={error.title} description={error.description} /> : null}
      footer={
        <View style={styles.sheetActions}>
          <Button
            label="Oui, confirmer la livraison"
            fullWidth
            loading={sending}
            loadingLabel="Validation..."
            onPress={() => void confirm()}
          />
          <Button label="Annuler" variant="outline" fullWidth disabled={sending} onPress={onClose} />
        </View>
      }
    >
      <AppText variant="body" tone="secondary">
        Cette action basculera définitivement la commande au statut « Livrée » et confirmera la réservation de{" "}
        {formatQuantityWithUnit(order.totalOrderedQuantity, order.unit)}.
      </AppText>
    </BottomSheet>
  );
}

function Success({
  confirmation,
  unit,
  onReset,
}: {
  confirmation: DeliveryConfirmation;
  unit: string;
  onReset: () => void;
}) {
  const router = useRouter();
  return (
    <View style={styles.success} accessibilityRole="summary">
      <CheckCircle2 size={32} color={emerald[700]} />
      <AppText variant="lead" weight="bold" align="center" style={{ color: emerald[800] }}>
        Livraison confirmée avec succès !
      </AppText>
      <AppText variant="small" tone="secondary" align="center">
        {deliveryConfirmedMessage(confirmation.orderNumber)}
      </AppText>
      <View style={styles.successRows}>
        <InfoRow label="Commande :" value={confirmation.orderNumber} />
        <InfoRow
          label="Quantité livrée :"
          value={confirmation.deliveredQuantity !== null ? formatQuantityWithUnit(confirmation.deliveredQuantity, unit) : null}
        />
      </View>
      <AppText variant="caption" tone="muted" align="center">
        Le statut de la commande est désormais passé à « Livrée ». Le revendeur et vos indicateurs ont été mis à jour
        instantanément.
      </AppText>
      <View style={styles.successActions}>
        <Button label="Voir la commande" fullWidth onPress={() => router.replace(companyRoutes.order(confirmation.orderId))} />
        <Button label="Rechercher une autre commande" variant="outline" fullWidth onPress={onReset} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  caps: { textTransform: "uppercase", letterSpacing: 0.6 },
  form: { gap: spacing.md },
  formHead: { flexDirection: "row", alignItems: "center", gap: spacing.md },
  icon: {
    width: 36,
    height: 36,
    borderRadius: radius.md,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: forest[50],
  },
  scan: { gap: spacing.xs },
  head: { gap: spacing.xs },
  number: { fontVariant: ["tabular-nums"], letterSpacing: 0.5 },
  current: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: spacing.md },
  delivered: {
    flexDirection: "row",
    gap: spacing.md,
    padding: spacing.lg,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: emerald[200],
    backgroundColor: emerald[50],
  },
  sheetActions: { flex: 1, gap: spacing.sm },
  success: {
    alignItems: "center",
    gap: spacing.md,
    padding: spacing.xl,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: emerald[200],
    backgroundColor: emerald[50],
  },
  successRows: { alignSelf: "stretch", gap: spacing.xs },
  successActions: { alignSelf: "stretch", gap: spacing.sm },
});
