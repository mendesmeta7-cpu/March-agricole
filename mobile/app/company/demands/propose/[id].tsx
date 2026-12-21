import { useState } from "react";
import { Alert, ScrollView, StyleSheet, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useLocalSearchParams, usePreventRemove, useRouter } from "expo-router";
import { Info, MapPin, Package, Send, Sprout } from "lucide-react-native";

import { Chip, DetailState } from "@/components/reseller";
import { AppText, Button, SelectField, StatusNotice, TextField } from "@/components/ui";
import { haptics } from "@/haptics";
import {
  DEFAULT_PROPOSAL_CURRENCY,
  DEMAND_DETAIL_TEXTS,
  PROPOSAL_CURRENCIES,
  PROPOSAL_TEXTS,
  eligibleProductions,
  productionStageLabel,
  responseDisplay,
  type MarketDemandDetail,
  type ProposalProduction,
} from "@/domain/marketDemands";
import {
  parseProposalNumber,
  proposalPreviewTotal,
  validateProposal,
  type ProposalErrors,
} from "@/domain/validation/proposal";
import { formatEstimatedDeliveryDate } from "@/domain/estimatedDeliveryDate";
import { useMarketDemand } from "@/hooks/company";
import { formatMoney, formatQuantityWithUnit } from "@/lib/format";
import { UNEXPECTED_ERROR } from "@/lib/resource";
import { companyRoutes } from "@/navigation/companyRoutes";
import { PreviewBanner } from "@/preview/PreviewBanner";
import type { ServiceError } from "@/services";
import { useServices } from "@/services/useServices";
import { amber, colors, earth, emerald, gray, radius, spacing } from "@/theme";

/**
 * Formuler une proposition commerciale (CompanyDemandProposalModal du Web), en plein écran :
 * production réelle du produit demandé, quantité, prix unitaire, devise, message. Le serveur
 * vérifie la production, la demande et l'absence de proposition convertie, enregistre la réponse,
 * prévient le revendeur et répond par un message affiché en tête de la fiche de la demande.
 *
 * Date de livraison estimée (MP-1, D-12, 2026-12-19) : facultative, à partir de la date du jour de la
 * société dans le fuseau de sa province (company_local_today) ; fuseau inconnu → champ indisponible,
 * la proposition reste possible sans date (EstimatedDeliveryDateField du Web).
 */
export default function ProposeScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { state, reload } = useMarketDemand(String(id ?? ""));

  if (state.status === "success" && canPropose(state.data)) {
    return (
      <SafeAreaView edges={["bottom"]} style={styles.fill}>
        <ProposalForm detail={state.data} productions={eligibleProductions(state.data.productions ?? [], state.data.demand.productId)} />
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
          unavailableTitle="Demande indisponible"
          notFoundTitle="Demande introuvable"
          notFoundDescription="Cette demande n'existe pas ou n'est pas visible pour votre société."
        >
          {(detail) => <Blocked detail={detail} onRetry={reload} />}
        </DetailState>
      </ScrollView>
    </SafeAreaView>
  );
}

/** Formulaire ouvert : réponse existante vérifiée, productions lues, au moins une compatible. */
function canPropose(detail: MarketDemandDetail): boolean {
  return (
    !detail.proposalUnavailable &&
    detail.productions !== null &&
    eligibleProductions(detail.productions, detail.demand.productId).length > 0
  );
}

/** Raison du blocage, avec les messages du Web. */
function Blocked({ detail, onRetry }: { detail: MarketDemandDetail; onRetry: () => void }) {
  const router = useRouter();
  if (detail.proposalUnavailable) {
    return (
      <StatusNotice
        appear={false}
        variant="unavailable"
        title={DEMAND_DETAIL_TEXTS.proposalUnverifiedTitle}
        description={DEMAND_DETAIL_TEXTS.proposalUnverified}
        onRetry={onRetry}
      />
    );
  }
  if (detail.productions === null) {
    return (
      <StatusNotice
        appear={false}
        variant="unavailable"
        title={DEMAND_DETAIL_TEXTS.productionsUnavailableTitle}
        description={DEMAND_DETAIL_TEXTS.productionsUnavailable}
        onRetry={onRetry}
      />
    );
  }
  return (
    <View style={styles.warning}>
      <View style={styles.row}>
        <Info size={16} color={amber[700]} />
        <AppText variant="small" weight="bold" style={[styles.flex, { color: amber[900] }]}>
          {DEMAND_DETAIL_TEXTS.noProductionTitle}
        </AppText>
      </View>
      <AppText variant="caption" style={{ color: amber[800] }}>
        {PROPOSAL_TEXTS.noEligible(detail.demand.productName)}
      </AppText>
      <Button
        label={DEMAND_DETAIL_TEXTS.manageProductions}
        variant="outline"
        leftIcon={<Sprout size={16} color={earth[700]} />}
        onPress={() => router.navigate(companyRoutes.productions)}
      />
    </View>
  );
}

const CURRENCY_OPTIONS = PROPOSAL_CURRENCIES.map((c) => ({ value: c, label: c }));

function ProposalForm({ detail, productions }: { detail: MarketDemandDetail; productions: ProposalProduction[] }) {
  const router = useRouter();
  const services = useServices();
  const { demand } = detail;

  const [productionId, setProductionId] = useState(productions[0]?.id ?? "");
  const [quantityText, setQuantityText] = useState(String(demand.quantity));
  const [unitPriceText, setUnitPriceText] = useState("");
  const [currency, setCurrency] = useState<string>(DEFAULT_PROPOSAL_CURRENCY);
  const [message, setMessage] = useState("");
  const [deliveryText, setDeliveryText] = useState("");
  const [errors, setErrors] = useState<ProposalErrors>({});
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<ServiceError | null>(null);
  const [dirty, setDirty] = useState(false);

  const touch = () => {
    if (!dirty) setDirty(true);
  };

  // Protection de la saisie : retour (en-tête, geste, bouton Retour d'Android, « Annuler ») avec confirmation.
  const disablePrevention = usePreventRemove(dirty, ({ repeat }) => {
    Alert.alert("Abandonner la saisie ?", "Votre proposition n'est pas envoyée et sera perdue.", [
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

  const companyToday = detail.companyToday ?? null;
  const selected = productions.find((p) => p.id === productionId);
  const unit = selected?.unit || demand.unit;
  const total = proposalPreviewTotal(quantityText, unitPriceText);
  const productionOptions = productions.map((p) => ({
    value: p.id,
    label: PROPOSAL_TEXTS.productionOption(
      p.title,
      productionStageLabel(p.status),
      formatQuantityWithUnit(p.expectedQuantity, p.unit)
    ),
  }));

  const submit = async () => {
    if (submitting) return;
    setSubmitError(null);
    const check = validateProposal({
      demandId: demand.id,
      productionId,
      quantityText,
      unitPriceText,
      currency,
      message,
      deliveryText: companyToday ? deliveryText : "",
      companyToday,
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
      result = await services.marketDemands.propose(check.value);
    } catch {
      result = { ok: false as const, error: UNEXPECTED_ERROR };
    }
    setSubmitting(false);
    if (result.ok) {
      haptics.success();
      setDirty(false);
      disablePrevention();
      router.replace(companyRoutes.demand(demand.id, result.data.message || PROPOSAL_TEXTS.success));
      return;
    }
    // Envoi refusé ou échoué, « non connecté » compris : retour d'erreur (ADR-075).
    haptics.error();
    setSubmitError(result.error);
  };

  return (
    <>
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <PreviewBanner />
        <View style={styles.titleBlock}>
          <AppText variant="title" accessibilityRole="header">
            {PROPOSAL_TEXTS.title}
          </AppText>
          <AppText variant="small" tone="muted">
            {PROPOSAL_TEXTS.description}
          </AppText>
        </View>

        <View style={styles.recap}>
          <View style={styles.row}>
            <Package size={18} color={earth[700]} />
            <AppText variant="label" style={styles.flex} numberOfLines={2}>
              {demand.productName || PROPOSAL_TEXTS.productFallback}
            </AppText>
          </View>
          <View style={styles.row}>
            <Chip label={PROPOSAL_TEXTS.demandLabel(formatQuantityWithUnit(demand.quantity, demand.unit))} tone="earth" />
          </View>
          <View style={styles.row}>
            <MapPin size={14} color={gray[500]} />
            <AppText variant="caption" tone="muted" style={styles.flex}>
              {PROPOSAL_TEXTS.destination(demand.provinceName, demand.city)}
            </AppText>
          </View>
          {demand.notes ? (
            <AppText variant="caption" tone="secondary" style={styles.notes}>
              « {demand.notes} »
            </AppText>
          ) : null}
        </View>

        {demand.myResponse ? (
          <StatusNotice
            appear={false}
            variant="info"
            title="Réponse déjà enregistrée"
            description={PROPOSAL_TEXTS.existing(responseDisplay(demand.myResponse.status).badge)}
          />
        ) : null}

        <SelectField
          label={PROPOSAL_TEXTS.production}
          required
          value={productionId}
          onChange={(value) => {
            touch();
            setProductionId(value);
            if (errors.production) setErrors((e) => ({ ...e, production: undefined }));
          }}
          options={productionOptions}
          disabled={submitting}
          error={errors.production}
        />
        <TextField
          label={PROPOSAL_TEXTS.quantity(unit)}
          required
          value={quantityText}
          onChangeText={(value) => {
            touch();
            setQuantityText(value);
            if (errors.quantity) setErrors((e) => ({ ...e, quantity: undefined }));
          }}
          keyboardType="decimal-pad"
          placeholder={PROPOSAL_TEXTS.quantityPlaceholder}
          editable={!submitting}
          error={errors.quantity}
        />
        <TextField
          label={PROPOSAL_TEXTS.unitPrice(currency, unit)}
          required
          value={unitPriceText}
          onChangeText={(value) => {
            touch();
            setUnitPriceText(value);
            if (errors.unitPrice) setErrors((e) => ({ ...e, unitPrice: undefined }));
          }}
          keyboardType="decimal-pad"
          placeholder={PROPOSAL_TEXTS.unitPricePlaceholder}
          editable={!submitting}
          error={errors.unitPrice}
        />
        <SelectField
          label={PROPOSAL_TEXTS.currency}
          required
          value={currency}
          onChange={(value) => {
            touch();
            setCurrency(value);
            if (errors.currency) setErrors((e) => ({ ...e, currency: undefined }));
          }}
          options={CURRENCY_OPTIONS}
          disabled={submitting}
          error={errors.currency}
        />

        <View style={[styles.total, total === null ? styles.totalEmpty : null]} accessibilityLiveRegion="polite">
          {total !== null ? (
            <>
              <AppText variant="caption" weight="semibold" style={{ color: emerald[800] }}>
                {PROPOSAL_TEXTS.totalLabel}
              </AppText>
              <AppText variant="title" style={{ color: emerald[800] }}>
                {formatMoney(total, currency)}
              </AppText>
              <AppText variant="caption" weight="medium" style={{ color: emerald[700] }}>
                {PROPOSAL_TEXTS.totalDetail(
                  formatQuantityWithUnit(parseProposalNumber(quantityText), unit),
                  formatMoney(parseProposalNumber(unitPriceText), currency),
                  unit
                )}
              </AppText>
            </>
          ) : (
            <AppText variant="caption" tone="muted">
              {PROPOSAL_TEXTS.totalHint}
            </AppText>
          )}
        </View>

        <TextField
          label="Date de livraison estimée"
          optional
          value={companyToday ? deliveryText : ""}
          onChangeText={(value) => {
            touch();
            setDeliveryText(value);
          }}
          placeholder="JJ/MM/AAAA"
          keyboardType="numbers-and-punctuation"
          error={errors.delivery}
          helper={
            companyToday
              ? `À partir d'aujourd'hui (${formatEstimatedDeliveryDate(companyToday)}), selon la date locale de votre société.`
              : "Indisponible : le fuseau horaire de la province de votre société n'est pas renseigné ou n'a pas pu être lu. Vous pouvez envoyer la proposition sans date."
          }
          editable={!submitting && Boolean(companyToday)}
        />

        <TextField
          label={PROPOSAL_TEXTS.message}
          optional
          multiline
          value={message}
          onChangeText={(value) => {
            touch();
            setMessage(value);
          }}
          placeholder={PROPOSAL_TEXTS.messagePlaceholder}
          editable={!submitting}
        />

        {submitError ? (
          <StatusNotice
            variant={submitError.code === "NOT_CONNECTED" ? "notConnected" : "error"}
            title={submitError.code === "NOT_CONNECTED" ? "Proposition non envoyée" : "La proposition n'a pas été transmise"}
            description={submitError.message}
          />
        ) : null}
      </ScrollView>

      <View style={styles.footer}>
        <Button
          label={PROPOSAL_TEXTS.submit}
          size="lg"
          fullWidth
          disabled={!productionId || !quantityText.trim() || !unitPriceText.trim()}
          loading={submitting}
          loadingLabel={PROPOSAL_TEXTS.submitting}
          leftIcon={<Send size={18} color={colors.onPrimary} />}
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
  row: { flexDirection: "row", alignItems: "center", gap: spacing.sm },
  titleBlock: { gap: spacing.xs },
  recap: {
    gap: spacing.sm,
    padding: spacing.md,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: earth[200],
    backgroundColor: earth[50],
  },
  notes: {
    fontStyle: "italic",
    padding: spacing.sm,
    borderRadius: radius.sm,
    borderWidth: 1,
    borderColor: gray[200],
    backgroundColor: colors.surface,
  },
  warning: {
    gap: spacing.sm,
    padding: spacing.md,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: amber[200],
    backgroundColor: amber[50],
  },
  total: {
    gap: 2,
    padding: spacing.md,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: emerald[200],
    backgroundColor: emerald[50],
  },
  totalEmpty: { borderColor: gray[200], backgroundColor: gray[50] },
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
