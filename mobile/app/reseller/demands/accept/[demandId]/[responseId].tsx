import { useState } from "react";
import { Alert, ScrollView, StyleSheet, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useLocalSearchParams, usePreventRemove, useRouter } from "expo-router";
import { CheckCircle2, ShoppingBag } from "lucide-react-native";

import { DetailState } from "@/components/reseller";
import { AppText, Button, SelectField, StatusNotice, TextField } from "@/components/ui";
import { haptics } from "@/haptics";
import {
  DEMAND_TEXTS,
  canOrderProposal,
  proposalBadge,
  proposalTotal,
  type DemandFormOptions,
  type DemandProposal,
  type ProposalOrder,
  type ResellerDemand,
} from "@/domain/demands";
import { DEMAND_PROVINCE_HINT, PROVINCE_PLACEHOLDER } from "@/domain/territorySelection";
import { validateProposalOrder } from "@/domain/validation/demand";
import { useDemandFormOptions, useMyDemand } from "@/hooks/demands";
import { formatMoney, formatQuantityWithUnit } from "@/lib/format";
import { UNEXPECTED_ERROR, type ResourceState } from "@/lib/resource";
import { resellerRoutes } from "@/navigation/resellerRoutes";
import { PreviewBanner } from "@/preview/PreviewBanner";
import type { ServiceError } from "@/services";
import { useServices } from "@/services/useServices";
import { colors, earth, emerald, gray, radius, spacing } from "@/theme";

/**
 * Commander depuis une proposition (formulaire « Accepter et Commander » du DemandResponsesModal du
 * Web) : récapitulatif de l'offre, livraison, notes. Le prix affiché est renvoyé au serveur
 * (create_order_from_demand_response), qui refuse la commande s'il a changé, crée la commande et
 * réserve le stock ; son message de refus est affiché tel quel.
 */
export default function ProposalOrderScreen() {
  const { demandId, responseId } = useLocalSearchParams<{ demandId: string; responseId: string }>();
  const { state, reload } = useMyDemand(String(demandId ?? ""));
  const options = useDemandFormOptions();
  const proposalId = String(responseId ?? "");

  const proposal = state.status === "success" ? state.data.proposals.find((p) => p.id === proposalId) : undefined;
  if (state.status === "success" && proposal && canOrderProposal(proposal)) {
    return (
      <SafeAreaView edges={["bottom"]} style={styles.fill}>
        <OrderForm demand={state.data} proposal={proposal} options={options.state} onRetryOptions={options.reload} />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView edges={["bottom"]} style={styles.fill}>
      <ScrollView contentContainerStyle={styles.content}>
        <PreviewBanner />
        <DetailState
          state={state}
          onRetry={reload}
          unavailableTitle="Proposition indisponible"
          notFoundTitle="Demande introuvable"
          notFoundDescription="Cette demande n'existe pas ou n'appartient pas à votre compte."
        >
          {(demand) => <NotOrderable demand={demand} proposal={proposal} />}
        </DetailState>
      </ScrollView>
    </SafeAreaView>
  );
}

/** Proposition absente ou déjà traitée : rien à commander, retour aux propositions. */
function NotOrderable({ demand, proposal }: { demand: ResellerDemand; proposal: DemandProposal | undefined }) {
  const router = useRouter();
  const badge = proposal ? proposalBadge(proposal.status) : null;
  return (
    <>
      <StatusNotice
        appear={false}
        variant="info"
        title={proposal ? "Cette proposition n'est plus à commander" : "Proposition introuvable"}
        description={
          proposal
            ? `Statut actuel : ${badge?.label ?? "traitée"}. Seule une proposition en attente de votre décision peut être commandée.`
            : "Cette proposition n'existe pas ou n'est plus rattachée à cette demande."
        }
      />
      <Button
        label="Voir les propositions"
        variant="outline"
        fullWidth
        onPress={() => router.replace(resellerRoutes.demandProposals(demand.id))}
      />
    </>
  );
}

interface OrderFormProps {
  demand: ResellerDemand;
  proposal: DemandProposal;
  options: ResourceState<DemandFormOptions>;
  onRetryOptions: () => void;
}

function OrderForm({ demand, proposal, options, onRetryOptions }: OrderFormProps) {
  const router = useRouter();
  const services = useServices();
  const unit = proposal.unit ?? demand.unit;
  const total = proposalTotal(proposal);
  const totalText = formatMoney(total, proposal.currency);

  // Provinces de livraison : toutes celles du référentiel, comme sur le Web. Tant qu'elles ne sont
  // pas lues (ou si leur lecture échoue), seule la province de la demande est proposée.
  const provinces = options.status === "success" ? options.data.provinces : null;
  const provinceOptions = provinces
    ? provinces.map((p) => ({ value: p.id, label: p.name }))
    : [{ value: demand.provinceId, label: demand.provinceName }];
  const provincesFailed = options.status === "error" || (options.status === "success" && options.data.provinces === null);

  // Province enregistrée sur la demande d'origine, provenance affichée (mission A5, BR-GEO-04).
  const [provinceId, setProvinceId] = useState(demand.provinceId);
  const [provinceFromDemand, setProvinceFromDemand] = useState(demand.provinceId !== "");
  const [city, setCity] = useState(demand.city ?? "");
  const [address, setAddress] = useState("");
  const [notes, setNotes] = useState("");
  const [provinceError, setProvinceError] = useState<string | undefined>();
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<ServiceError | null>(null);
  const [order, setOrder] = useState<ProposalOrder | null>(null);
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

  const submit = async () => {
    if (submitting) return;
    setSubmitError(null);
    const check = validateProposalOrder({ provinceId });
    if (!check.ok) {
      setProvinceError(check.error);
      haptics.warning();
      return;
    }
    setProvinceError(undefined);
    setSubmitting(true);
    let result;
    try {
      result = await services.orders.createFromProposal({
        proposalId: proposal.id,
        deliveryProvinceId: provinceId,
        deliveryCity: city.trim(),
        deliveryAddress: address.trim(),
        notes: notes.trim(),
        // Prix affiché au revendeur : le serveur refuse la commande s'il a changé.
        expectedUnitPrice: proposal.unitPrice,
      });
    } catch {
      result = { ok: false as const, error: UNEXPECTED_ERROR };
    }
    setSubmitting(false);
    if (result.ok) {
      haptics.success();
      setDirty(false);
      disablePrevention();
      setOrder(result.data);
      return;
    }
    // Envoi refusé ou échoué, « non connecté » compris : retour d'erreur (ADR-075).
    haptics.error();
    setSubmitError(result.error);
  };

  if (order) return <OrderSuccess order={order} fallbackCurrency={proposal.currency} />;

  return (
    <>
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <PreviewBanner />
        <View style={styles.titleBlock}>
          <AppText variant="title" accessibilityRole="header">
            Confirmation de commande chez {proposal.companyName ?? "Société"}
          </AppText>
          <AppText variant="small" tone="muted">
            Demande : {demand.productName} • {formatQuantityWithUnit(demand.quantity, demand.unit)}
          </AppText>
        </View>

        <View style={styles.recap}>
          <RecapRow label="Production :" value={proposal.productionTitle ?? demand.productName} />
          <RecapRow label="Quantité :" value={formatQuantityWithUnit(proposal.proposedQuantity, unit)} />
          <RecapRow label="Prix unitaire :" value={`${formatMoney(proposal.unitPrice, proposal.currency)}/${unit}`} />
          <View
            style={styles.recapTotal}
            accessible
            accessibilityLabel={`Total à régler : ${totalText}`}
          >
            <AppText variant="small" weight="bold" style={{ color: earth[900] }}>
              Total à régler :
            </AppText>
            <AppText variant="lead" weight="bold" style={{ color: earth[800], fontVariant: ["tabular-nums"] }}>
              {totalText}
            </AppText>
          </View>
        </View>

        {provincesFailed ? (
          <StatusNotice
            variant="unavailable"
            title="Liste des provinces indisponible"
            description="Seule la province de votre demande est proposée pour le moment."
            onRetry={onRetryOptions}
          />
        ) : null}

        <SelectField
          label="Province de livraison"
          required
          value={provinceId}
          onChange={(value) => {
            touch();
            setProvinceId(value);
            setProvinceFromDemand(false);
            setProvinceError(undefined);
          }}
          options={provinceOptions}
          searchable={provinceOptions.length > 5}
          searchPlaceholder="Rechercher..."
          placeholder={PROVINCE_PLACEHOLDER}
          helper={provinceFromDemand ? DEMAND_PROVINCE_HINT : undefined}
          disabled={submitting}
          error={provinceError}
        />
        <TextField
          label="Ville / Commune"
          value={city}
          onChangeText={(value) => {
            touch();
            setCity(value);
          }}
          placeholder="Ex: Lubumbashi"
          autoComplete="postal-address-locality"
          editable={!submitting}
        />
        <TextField
          label="Adresse / Point de livraison"
          value={address}
          onChangeText={(value) => {
            touch();
            setAddress(value);
          }}
          placeholder="Ex: Dépôt Avenue des Usines N°12"
          autoComplete="street-address"
          editable={!submitting}
        />
        <TextField
          label="Notes pour la société"
          optional
          multiline
          value={notes}
          onChangeText={(value) => {
            touch();
            setNotes(value);
          }}
          placeholder="Instructions de déchargement ou contact sur place..."
          editable={!submitting}
        />

        {submitError ? (
          <StatusNotice
            variant={submitError.code === "NOT_CONNECTED" ? "notConnected" : "error"}
            title={submitError.code === "NOT_CONNECTED" ? "Commande non envoyée" : "La commande n'a pas été enregistrée"}
            description={submitError.message}
          />
        ) : null}
      </ScrollView>

      <View style={styles.footer}>
        <Button
          label={`Confirmer et Commander (${totalText})`}
          size="lg"
          fullWidth
          loading={submitting}
          loadingLabel="Création de la commande..."
          leftIcon={<ShoppingBag size={18} color={colors.onPrimary} />}
          onPress={() => void submit()}
        />
        <Button label="Annuler" variant="ghost" fullWidth disabled={submitting} onPress={() => router.back()} />
      </View>
    </>
  );
}

function RecapRow({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.recapRow}>
      <AppText variant="small" tone="secondary">
        {label}
      </AppText>
      <AppText variant="small" weight="bold" align="right" style={styles.flex}>
        {value}
      </AppText>
    </View>
  );
}

/** Commande créée par le serveur : numéro et montant qu'il a renvoyés, jamais recalculés. */
function OrderSuccess({ order, fallbackCurrency }: { order: ProposalOrder; fallbackCurrency: string }) {
  const router = useRouter();
  return (
    <ScrollView contentContainerStyle={styles.content}>
      <PreviewBanner />
      <View style={styles.success} accessibilityLiveRegion="polite">
        <View style={styles.successIcon}>
          <CheckCircle2 size={32} color={emerald[600]} />
        </View>
        <AppText variant="lead" weight="bold" align="center" accessibilityRole="header">
          {DEMAND_TEXTS.orderSuccessTitle}
        </AppText>
        <AppText variant="small" tone="secondary" align="center">
          N° de commande :{" "}
          <AppText variant="small" weight="bold" style={{ color: emerald[800] }}>
            {order.orderNumber}
          </AppText>
        </AppText>
        <AppText variant="small" weight="semibold" align="center">
          Montant total : {formatMoney(order.totalAmount, order.currency || fallbackCurrency)}
        </AppText>
        <AppText variant="caption" tone="muted" align="center" style={styles.successNote}>
          {DEMAND_TEXTS.orderSuccessNote}
        </AppText>
      </View>
      <Button
        label="Voir la commande"
        size="lg"
        fullWidth
        leftIcon={<ShoppingBag size={18} color={colors.onPrimary} />}
        onPress={() => router.replace(resellerRoutes.order(order.orderId))}
      />
      <Button label="Voir mes commandes" variant="outline" fullWidth onPress={() => router.navigate(resellerRoutes.orders)} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1, backgroundColor: colors.background },
  content: { padding: spacing.lg, gap: spacing.lg },
  flex: { flex: 1 },
  titleBlock: { gap: spacing.xs },
  recap: {
    gap: spacing.sm,
    padding: spacing.md,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: earth[200],
    backgroundColor: earth[50],
  },
  recapRow: { flexDirection: "row", alignItems: "flex-start", gap: spacing.md },
  recapTotal: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: spacing.md,
    paddingTop: spacing.sm,
    borderTopWidth: 1,
    borderTopColor: earth[200],
  },
  success: { alignItems: "center", gap: spacing.sm, paddingVertical: spacing.lg },
  successIcon: {
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: emerald[50],
  },
  successNote: {
    marginTop: spacing.sm,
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
