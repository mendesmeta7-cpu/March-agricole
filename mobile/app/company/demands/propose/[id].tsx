import { useState } from "react";
import { StyleSheet, View } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { Info, MapPin, Package, Send, Sprout, Truck } from "lucide-react-native";

import { Chip, DetailState } from "@/components/reseller";
import {
  AppText,
  Button,
  DateField,
  FormScreen,
  FormSection,
  FormTitle,
  NumberField,
  Screen,
  SegmentedField,
  SelectField,
  StatusNotice,
  TextField,
} from "@/components/ui";
import { haptics } from "@/haptics";
import {
  DEFAULT_PROPOSAL_CURRENCY,
  DEMAND_DETAIL_TEXTS,
  PROPOSAL_CURRENCIES,
  PROPOSAL_TEXTS,
  SUCCESSIVE_TEXTS,
  canAnswerDemand,
  editedProposalId,
  eligibleProductions,
  isClosedMarketDemand,
  productionStageLabel,
  responseHasTerms,
  type ClosedMarketDemand,
  type CompanyDemandResponse,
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
import { useDirtyForm } from "@/hooks/useLeaveGuard";
import { formatDate, formatMoney, formatQuantityWithUnit, unitLabel } from "@/lib/format";
import { UNEXPECTED_ERROR } from "@/lib/resource";
import { companyRoutes } from "@/navigation/companyRoutes";
import { PreviewBanner } from "@/preview/PreviewBanner";
import type { ServiceError } from "@/services";
import { useServices } from "@/services/useServices";
import { amber, colors, earth, emerald, gray, iconSize, radius, spacing } from "@/theme";

/**
 * Formuler une proposition commerciale (CompanyDemandProposalModal du Web), en plein écran :
 * production réelle du produit demandé, quantité, prix unitaire, devise, message. Le serveur
 * vérifie la production, la demande et l'absence de proposition convertie, enregistre la réponse,
 * prévient le revendeur et répond par un message affiché en tête de la fiche de la demande.
 *
 * Propositions successives (054, ADR-112) : l'envoi modifie la proposition en attente ; après un refus du
 * revendeur, il en crée une nouvelle. Le formulaire dit lequel des deux, avec les conditions précédentes.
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
      <ProposalForm
        detail={state.data}
        productions={eligibleProductions(state.data.productions ?? [], state.data.demand.productId)}
        onOutdated={reload}
      />
    );
  }

  return (
    <Screen edges={["bottom"]} scroll>
      <PreviewBanner />
      <DetailState
        state={state}
        onRetry={reload}
        unavailableTitle="Demande indisponible"
        notFoundTitle="Demande introuvable"
        notFoundDescription="Cette demande n'existe pas ou n'est pas visible pour votre société."
      >
        {(read) => <Blocked read={read} onRetry={reload} />}
      </DetailState>
    </Screen>
  );
}

/** Formulaire ouvert : réponse existante vérifiée, productions lues, au moins une compatible. */
function canPropose(read: MarketDemandDetail | ClosedMarketDemand): read is MarketDemandDetail {
  return (
    !isClosedMarketDemand(read) &&
    !read.proposalUnavailable &&
    canAnswerDemand(read.demand) &&
    read.productions !== null &&
    eligibleProductions(read.productions, read.demand.productId).length > 0
  );
}

/** Raison du blocage, avec les messages du Web. */
function Blocked({ read, onRetry }: { read: MarketDemandDetail | ClosedMarketDemand; onRetry: () => void }) {
  const router = useRouter();
  if (isClosedMarketDemand(read) || !canAnswerDemand(read.demand)) {
    const ordered = !isClosedMarketDemand(read) && read.demand.myResponse?.status === "ordered";
    return (
      <StatusNotice
        appear={false}
        variant="info"
        title={SUCCESSIVE_TEXTS.notOpenTitle}
        description={ordered ? SUCCESSIVE_TEXTS.notOpenOrdered : SUCCESSIVE_TEXTS.notOpen}
      />
    );
  }
  if (read.proposalUnavailable) {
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
  if (read.productions === null) {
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
        {PROPOSAL_TEXTS.noEligible(read.demand.productName)}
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

/** Ce que l'envoi change quand la société a déjà répondu : proposition modifiée, ou nouvelle proposition. */
function PreviousAnswer({ answer, demandUnit }: { answer: CompanyDemandResponse; demandUnit: string }) {
  const unit = answer.unit || demandUnit;
  const terms = `${formatQuantityWithUnit(answer.proposedQuantity, unit)} à ${formatMoney(answer.unitPrice, answer.currency)}/${unitLabel(unit)}`;
  let text: [string, string];
  if (answer.status === "proposed") text = [PROPOSAL_TEXTS.pendingTitle, PROPOSAL_TEXTS.pending(terms)];
  else if (answer.refusedAt) {
    text = [PROPOSAL_TEXTS.refusedTitle, PROPOSAL_TEXTS.refused(terms, formatDate(answer.refusedAt, "long"), answer.refusalReason ?? null)];
  } else if (answer.status === "refused") {
    text = responseHasTerms(answer)
      ? [PROPOSAL_TEXTS.withdrawnTitle, PROPOSAL_TEXTS.withdrawn]
      : [PROPOSAL_TEXTS.declinedTitle, PROPOSAL_TEXTS.declined];
  } else return null;
  return <StatusNotice appear={false} variant="info" title={text[0]} description={text[1]} />;
}

const CURRENCY_OPTIONS = PROPOSAL_CURRENCIES.map((c) => ({ value: c, label: c }));

interface ProposalFormProps {
  detail: MarketDemandDetail;
  productions: ProposalProduction[];
  /** Relit la demande quand le serveur refuse l'envoi : l'état affiché n'était plus le bon. */
  onOutdated: () => void;
}

function ProposalForm({ detail, productions, onOutdated }: ProposalFormProps) {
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
  const [attempt, setAttempt] = useState(0);
  const { touch, release } = useDirtyForm({
    title: "Abandonner la saisie ?",
    message: "Votre proposition n'est pas envoyée et sera perdue.",
    confirmLabel: "Abandonner la saisie",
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
      setAttempt((n) => n + 1);
      haptics.warning();
      return;
    }
    setErrors({});
    setSubmitting(true);
    let result;
    try {
      result = await services.marketDemands.propose({ ...check.value, editedProposalId: editedProposalId(demand) });
    } catch {
      result = { ok: false as const, error: UNEXPECTED_ERROR };
    }
    setSubmitting(false);
    if (result.ok) {
      haptics.success();
      release();
      router.replace(companyRoutes.demand(demand.id, result.data.message || PROPOSAL_TEXTS.success));
      return;
    }
    // Envoi refusé ou échoué, « non connecté » compris : retour d'erreur (ADR-075). La saisie est gardée.
    haptics.error();
    setSubmitError(result.error);
    if (result.error.code === "VALIDATION") onOutdated();
  };

  return (
    <FormScreen
      errorKey={attempt}
      notice={
        submitError ? (
          <StatusNotice
            variant={submitError.code === "NOT_CONNECTED" ? "notConnected" : "error"}
            title={submitError.code === "NOT_CONNECTED" ? "Proposition non envoyée" : "La proposition n'a pas été transmise"}
            description={submitError.message}
          />
        ) : null
      }
      primary={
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
      }
      secondary={
        <Button label="Annuler" variant="ghost" fullWidth disabled={submitting} onPress={() => router.back()} />
      }
    >
      <PreviewBanner />
      <FormTitle title={PROPOSAL_TEXTS.title} description={PROPOSAL_TEXTS.description} />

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

      {demand.myResponse ? <PreviousAnswer answer={demand.myResponse} demandUnit={demand.unit} /> : null}

      <FormSection title="Votre offre" icon={<Sprout size={iconSize.md} color={earth[700]} />}>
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
        <NumberField
          label={PROPOSAL_TEXTS.quantity(unitLabel(unit))}
          required
          value={quantityText}
          onChangeText={(value) => {
            touch();
            setQuantityText(value);
            if (errors.quantity) setErrors((e) => ({ ...e, quantity: undefined }));
          }}
          unit={unitLabel(unit)}
          placeholder={PROPOSAL_TEXTS.quantityPlaceholder}
          editable={!submitting}
          error={errors.quantity}
        />
        <NumberField
          label={PROPOSAL_TEXTS.unitPrice(currency, unitLabel(unit))}
          required
          value={unitPriceText}
          onChangeText={(value) => {
            touch();
            setUnitPriceText(value);
            if (errors.unitPrice) setErrors((e) => ({ ...e, unitPrice: undefined }));
          }}
          unit={currency}
          placeholder={PROPOSAL_TEXTS.unitPricePlaceholder}
          editable={!submitting}
          error={errors.unitPrice}
        />
        <SegmentedField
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
                  unitLabel(unit)
                )}
              </AppText>
            </>
          ) : (
            <AppText variant="caption" tone="muted">
              {PROPOSAL_TEXTS.totalHint}
            </AppText>
          )}
        </View>
      </FormSection>

      <FormSection title="Livraison et message" icon={<Truck size={iconSize.md} color={earth[700]} />}>
        <DateField
          label="Date de livraison estimée"
          optional
          value={companyToday ? deliveryText : ""}
          onChangeText={(value) => {
            touch();
            setDeliveryText(value);
            if (errors.delivery) setErrors((e) => ({ ...e, delivery: undefined }));
          }}
          min={companyToday}
          today={companyToday ?? undefined}
          error={errors.delivery}
          helper={
            companyToday
              ? `À partir d'aujourd'hui (${formatEstimatedDeliveryDate(companyToday)}), selon la date locale de votre société.`
              : "Indisponible : le fuseau horaire de la province de votre société n'est pas renseigné ou n'a pas pu être lu. Vous pouvez envoyer la proposition sans date."
          }
          disabled={submitting || !companyToday}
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
      </FormSection>
    </FormScreen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  row: { flexDirection: "row", alignItems: "center", gap: spacing.sm },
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
});
