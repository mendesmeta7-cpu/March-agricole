import { useState } from "react";
import { Alert, ScrollView, StyleSheet, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useLocalSearchParams, usePreventRemove, useRouter } from "expo-router";
import { AlertCircle, Calendar, CheckCircle2, Layers, MapPin, ShieldCheck } from "lucide-react-native";

import { DetailState } from "@/components/reseller";
import { AppText, Button, Card, InfoRow, SelectField, StatusNotice, TextField } from "@/components/ui";
import { haptics } from "@/haptics";
import {
  AVAILABILITY_UNKNOWN_LABEL,
  canPlaceOrder,
  type CampaignDestination,
  type OrderFormContext,
} from "@/domain/reseller";
import {
  ORDER_MESSAGES,
  parseQuantity,
  previewTotal,
  validateOrderInput,
  type OrderInputErrors,
} from "@/domain/validation/order";
import { useOrderFormContext } from "@/hooks/reseller";
import { formatDate, formatMoney, formatQuantity, formatQuantityWithUnit } from "@/lib/format";
import { UNEXPECTED_ERROR } from "@/lib/resource";
import { resellerRoutes } from "@/navigation/resellerRoutes";
import { PreviewBanner } from "@/preview/PreviewBanner";
import type { ServiceError } from "@/services";
import { useServices } from "@/services/useServices";
import { amber, colors, forest, gray, radius, spacing } from "@/theme";

/**
 * Passer une commande (OrderFormModal du Web), en plein écran : quantité, destination attribuée au
 * territoire, dépôt de retrait, notes ; montant et validation toujours visibles en bas.
 * Les contrôles de saisie évitent un envoi inutile ; le serveur (create_order_with_reservation)
 * reste seul juge et réserve le stock dans une transaction.
 */
export default function OrderFormScreen() {
  const { campaignId } = useLocalSearchParams<{ campaignId: string }>();
  const { state, reload } = useOrderFormContext(String(campaignId ?? ""));

  return (
    <SafeAreaView edges={["bottom"]} style={styles.fill}>
      {state.status === "success" ? (
        <OrderForm context={state.data} />
      ) : (
        <ScrollView contentContainerStyle={styles.content}>
          <PreviewBanner />
          <DetailState
            state={state}
            onRetry={reload}
            unavailableTitle="Formulaire de commande indisponible"
            notFoundTitle="Campagne introuvable"
            notFoundDescription="Cette campagne n'existe pas, n'est plus ouverte ou n'est pas accessible depuis votre compte."
          >
            {() => null}
          </DetailState>
        </ScrollView>
      )}
    </SafeAreaView>
  );
}

function depotAddress(destination: CampaignDestination | null, depotId: string | null): string | null {
  const depot = destination?.depots.find((d) => d.id === depotId);
  return depot ? `${depot.name} (${depot.commune}, ${depot.address})` : null;
}

function OrderForm({ context }: { context: OrderFormContext }) {
  const router = useRouter();
  const services = useServices();
  const { campaign } = context;
  const orderable = canPlaceOrder(campaign.access, campaign.availability);
  const destination = campaign.destinations.find((d) => d.id === campaign.assignedDestinationId) ?? null;
  const depotRequired = Boolean(destination && destination.depots.length > 0);
  const provinceName = context.resellerProvinceName ?? destination?.provinceName ?? "Votre province";
  const minimum = campaign.minOrderQuantity > 0 ? campaign.minOrderQuantity : 1;

  const [quantityText, setQuantityText] = useState(formatQuantity(minimum).replace(/\s/g, ""));
  const [depotId, setDepotId] = useState<string | null>(destination?.depots[0]?.id ?? null);
  const [city, setCity] = useState(destination?.cityName ?? context.defaultCity ?? "");
  const [address, setAddress] = useState(
    depotAddress(destination, destination?.depots[0]?.id ?? null) ?? context.defaultAddress ?? ""
  );
  const [notes, setNotes] = useState("");
  const [errors, setErrors] = useState<OrderInputErrors>({});
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<ServiceError | null>(null);
  const [dirty, setDirty] = useState(false);

  const touch = () => {
    if (!dirty) setDirty(true);
  };

  // Protection de la saisie : retour (en-tête, geste, bouton Retour d'Android, « Annuler ») avec confirmation.
  const disablePrevention = usePreventRemove(dirty, ({ repeat }) => {
    Alert.alert("Abandonner la commande ?", "Votre saisie n'est pas enregistrée et sera perdue.", [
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

  const quantity = parseQuantity(quantityText);
  const total = previewTotal(quantity, campaign.unitPrice);
  const totalText = formatMoney(total ?? 0, campaign.currency);

  const submit = async () => {
    if (!orderable || submitting) return;
    setSubmitError(null);
    const check = validateOrderInput({
      quantityText,
      minQuantity: minimum,
      availability: campaign.availability,
      unit: campaign.unit,
      depotRequired,
      depotId,
    });
    if (!check.ok) {
      setErrors(check.errors);
      haptics.warning();
      return;
    }
    setErrors({});
    setSubmitting(true);
    let result;
    try {
      result = await services.orders.create({
        campaignId: campaign.id,
        quantity: check.quantity,
        destinationId: destination?.id ?? null,
        depotId,
        deliveryCity: city.trim() || destination?.cityName || "",
        deliveryAddress: address.trim(),
        notes: notes.trim(),
      });
    } catch {
      result = { ok: false as const, error: UNEXPECTED_ERROR };
    }
    setSubmitting(false);
    if (result.ok) {
      haptics.success();
      // Commande enregistrée : plus rien à protéger, le formulaire laisse place au détail.
      setDirty(false);
      disablePrevention();
      router.replace(resellerRoutes.order(result.data.orderId, true));
      return;
    }
    // Envoi refusé ou échoué, « non connecté » compris : retour d'erreur (ADR-075).
    haptics.error();
    setSubmitError(result.error);
  };

  const selectedDepot = destination?.depots.find((d) => d.id === depotId) ?? null;
  const availabilityText = campaign.availability.known
    ? formatQuantityWithUnit(campaign.availability.quantity, campaign.unit)
    : AVAILABILITY_UNKNOWN_LABEL;

  return (
    <>
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <PreviewBanner />
        <View style={styles.titleBlock}>
          <AppText variant="title" accessibilityRole="header">
            Passer une commande
          </AppText>
          <AppText variant="small" tone="muted">
            {campaign.company.name} • {campaign.productName}
          </AppText>
        </View>

        {!campaign.access.isEligible ? (
          <StatusNotice
            appear={false}
            variant="unavailable"
            title={`Cette campagne n'est pas disponible dans votre région (${provinceName})`}
            description="La société ne dessert pas actuellement votre région de rattachement pour cette campagne."
          />
        ) : !orderable ? (
          <StatusNotice
            appear={false}
            variant="unavailable"
            title="Commande indisponible"
            description={
              !campaign.availability.known
                ? ORDER_MESSAGES.availabilityUnknown
                : campaign.access.message ?? "Cette campagne n'est pas ouverte à la commande actuellement."
            }
          />
        ) : null}

        <Card>
          <View style={styles.recap}>
            <View style={styles.recapHead}>
              <AppText variant="label" style={styles.flex}>
                {campaign.title}
              </AppText>
              <AppText variant="label" style={styles.price}>
                {formatMoney(campaign.unitPrice, campaign.currency)} / {campaign.unit}
              </AppText>
            </View>
            <View style={styles.line}>
              <Layers size={14} color={gray[500]} />
              <AppText
                variant="caption"
                tone="secondary"
                style={[styles.flex, campaign.availability.known ? null : { color: amber[800] }]}
              >
                {campaign.availability.known ? `Stock restant réel : ${availabilityText}` : availabilityText}
              </AppText>
            </View>
            <View style={styles.line}>
              <MapPin size={14} color={gray[500]} />
              <AppText variant="caption" tone="secondary" style={styles.flex}>
                Votre région : {provinceName}
              </AppText>
            </View>
          </View>
        </Card>

        <TextField
          label={`Quantité à commander (${campaign.unit})`}
          required
          value={quantityText}
          onChangeText={(value) => {
            touch();
            setQuantityText(value);
            if (errors.quantity) setErrors((e) => ({ ...e, quantity: undefined }));
          }}
          keyboardType="decimal-pad"
          placeholder={`Minimum : ${formatQuantity(minimum)} ${campaign.unit}`}
          editable={orderable && !submitting}
          error={errors.quantity}
          helper={`Minimum requis : ${formatQuantityWithUnit(minimum, campaign.unit)} • Max disponible : ${
            campaign.availability.known ? availabilityText : "momentanément indisponible"
          }`}
        />

        <View style={styles.total} accessible accessibilityLabel={`Montant total de la commande : ${totalText}`}>
          <View style={styles.flex}>
            <AppText variant="caption" weight="bold" style={styles.totalLabel}>
              Montant total de la commande
            </AppText>
            <AppText variant="caption" tone="secondary">
              {quantity !== null ? formatQuantityWithUnit(quantity, campaign.unit) : "—"} ×{" "}
              {formatMoney(campaign.unitPrice, campaign.currency)}/{campaign.unit}
            </AppText>
          </View>
          <AppText variant="lead" weight="bold" style={styles.price}>
            {totalText}
          </AppText>
        </View>

        <View style={styles.section}>
          <View style={styles.line}>
            <MapPin size={16} color={forest[700]} />
            <AppText variant="label" accessibilityRole="header" style={styles.flex}>
              Destination & dépôt de retrait pour votre région
            </AppText>
          </View>

          {destination ? (
            <>
              <Card padding="sm">
                <View style={styles.recap}>
                  <InfoRow
                    label="Destination assignée à votre territoire"
                    value={`${destination.cityName} (${provinceName})`}
                    layout="stacked"
                  />
                  <InfoRow
                    label="Date d'arrivée prévue"
                    icon={<Calendar size={14} color={gray[500]} />}
                    value={destination.expectedArrivalDate ? formatDate(destination.expectedArrivalDate, "long") : "Date à confirmer"}
                  />
                </View>
              </Card>
              {destination.depots.length > 0 ? (
                <SelectField
                  label={`Point / Dépôt de retrait (${destination.cityName})`}
                  required
                  value={depotId ?? ""}
                  onChange={(value) => {
                    touch();
                    setDepotId(value);
                    setAddress(depotAddress(destination, value) ?? "");
                    if (errors.depot) setErrors((e) => ({ ...e, depot: undefined }));
                  }}
                  options={destination.depots.map((d) => ({ value: d.id, label: `${d.name} — ${d.commune}` }))}
                  disabled={!orderable || submitting}
                  error={errors.depot}
                />
              ) : (
                <AppText variant="small" tone="muted">
                  Aucun dépôt spécifique répertorié. L'enlèvement s'effectuera au dépôt central de la destination.
                </AppText>
              )}
              {selectedDepot ? (
                <View style={styles.depot}>
                  <AppText variant="small" weight="semibold">
                    {selectedDepot.name}
                  </AppText>
                  <AppText variant="caption" tone="secondary">
                    Commune : {selectedDepot.commune}
                    {selectedDepot.quartier ? ` • Quartier : ${selectedDepot.quartier}` : ""}
                  </AppText>
                  <AppText variant="caption" tone="secondary">
                    Adresse / Rue : {selectedDepot.address}
                  </AppText>
                  {selectedDepot.complement ? (
                    <AppText variant="caption" tone="muted">
                      Repère : {selectedDepot.complement}
                    </AppText>
                  ) : null}
                </View>
              ) : null}
            </>
          ) : (
            <>
              <TextField
                label="Ville / Siège de livraison"
                value={city}
                onChangeText={(v) => {
                  touch();
                  setCity(v);
                }}
                placeholder="Ex : Kinshasa, Matadi..."
                autoComplete="postal-address-locality"
                editable={orderable && !submitting}
              />
              <TextField label="Province de rattachement" value={provinceName} editable={false} />
              <TextField
                label="Adresse ou entrepôt de livraison"
                value={address}
                onChangeText={(v) => {
                  touch();
                  setAddress(v);
                }}
                placeholder="Ex : Hangar N°4, Marché Central..."
                autoComplete="street-address"
                editable={orderable && !submitting}
              />
            </>
          )}

          <TextField
            label="Instructions particulières / Notes pour la société"
            optional
            multiline
            value={notes}
            onChangeText={(v) => {
              touch();
              setNotes(v);
            }}
            placeholder="Précisions de conditionnement, créneau horaire souhaité..."
            editable={orderable && !submitting}
          />
        </View>

        <View style={styles.guarantee}>
          <ShieldCheck size={16} color={forest[700]} />
          <AppText variant="caption" style={[styles.flex, { color: forest[900] }]}>
            <AppText variant="caption" weight="bold" style={{ color: forest[900] }}>
              Stock réservé
            </AppText>{" "}
            : la validation de cette commande réserve les{" "}
            {quantity !== null ? formatQuantityWithUnit(quantity, campaign.unit) : `— ${campaign.unit}`} sur le stock de
            la société, pour votre commande.
          </AppText>
        </View>

        {errors.form ? <StatusNotice variant="error" title="Commande impossible" description={errors.form} /> : null}
        {submitError ? (
          <StatusNotice
            variant={submitError.code === "NOT_CONNECTED" ? "notConnected" : "error"}
            title={submitError.code === "NOT_CONNECTED" ? "Commande non envoyée" : "La commande n'a pas été enregistrée"}
            description={submitError.message}
          />
        ) : null}
      </ScrollView>

      <View style={styles.footer}>
        <View style={styles.footerTotal}>
          <AppText variant="caption" tone="muted">
            Montant total
          </AppText>
          <AppText variant="lead" weight="bold" style={styles.price}>
            {totalText}
          </AppText>
        </View>
        <Button
          label={
            !campaign.access.isEligible
              ? "Non disponible dans votre région"
              : !orderable
                ? "Commande indisponible"
                : "Confirmer la commande"
          }
          size="lg"
          fullWidth
          disabled={!orderable}
          loading={submitting}
          loadingLabel="Réservation en cours..."
          leftIcon={
            orderable ? <CheckCircle2 size={18} color={colors.onPrimary} /> : <AlertCircle size={18} color={gray[500]} />
          }
          onPress={() => void submit()}
        />
        <Button
          label="Annuler"
          variant="ghost"
          fullWidth
          disabled={submitting}
          onPress={() => router.back()}
        />
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1, backgroundColor: colors.background },
  content: { padding: spacing.lg, gap: spacing.lg },
  flex: { flex: 1 },
  titleBlock: { gap: spacing.xs },
  recap: { gap: spacing.sm },
  recapHead: { flexDirection: "row", alignItems: "flex-start", gap: spacing.md },
  price: { color: forest[900] },
  line: { flexDirection: "row", alignItems: "center", gap: spacing.sm },
  total: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    padding: spacing.md,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: forest[200],
    backgroundColor: forest[50],
  },
  totalLabel: { color: forest[900], textTransform: "uppercase", letterSpacing: 0.5 },
  section: { gap: spacing.md },
  depot: {
    gap: 2,
    padding: spacing.md,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: gray[200],
    backgroundColor: colors.surface,
  },
  guarantee: {
    flexDirection: "row",
    gap: spacing.sm,
    padding: spacing.md,
    borderRadius: radius.md,
    backgroundColor: forest[50],
    borderWidth: 1,
    borderColor: forest[100],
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
  footerTotal: { flexDirection: "row", alignItems: "baseline", justifyContent: "space-between" },
});
