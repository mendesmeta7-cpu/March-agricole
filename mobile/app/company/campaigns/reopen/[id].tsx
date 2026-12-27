import { useState } from "react";
import { StyleSheet } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { CalendarClock, RotateCcw } from "lucide-react-native";

import { DetailState } from "@/components/reseller";
import {
  AppText,
  Button,
  Collapsible,
  DateField,
  FormScreen,
  FormSection,
  FormTitle,
  Screen,
  StatusNotice,
  showToast,
} from "@/components/ui";
import { latestDate, nextDay } from "@/domain/calendar";
import {
  REOPEN_TEXTS,
  WIZARD_ERRORS,
  campaignActions,
  destinationState,
  isEndDateExtensionRequired,
  todayUtc,
  validateReopen,
  type CompanyCampaignItem,
} from "@/domain/companyCampaigns";
import { parseDateInput } from "@/domain/validation/demand";
import { haptics } from "@/haptics";
import { useCompanyCampaign } from "@/hooks/company";
import { useDirtyForm } from "@/hooks/useLeaveGuard";
import { formatDate } from "@/lib/format";
import { UNEXPECTED_ERROR } from "@/lib/resource";
import { PreviewBanner } from "@/preview/PreviewBanner";
import type { Result, ServerMessage, ServiceError } from "@/services";
import { useServices } from "@/services/useServices";
import { amber, colors, forest, iconSize, radius, spacing } from "@/theme";

/**
 * Réouverture d'une campagne clôturée ou arrivée à échéance (ReopenCampaignDialog du Web), en plein
 * écran : nouvelle date de fin générale (obligatoire seulement si l'ancienne est dépassée) et
 * report des dates limites des destinations. Seules les dates modifiées sont envoyées ; le serveur
 * revérifie la production (récoltée, volume suffisant) et prévient les revendeurs.
 */
export default function ReopenCampaignScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { state, reload } = useCompanyCampaign(String(id ?? ""));

  if (state.status === "success") return <ReopenForm campaign={state.data} />;
  return (
    <Screen edges={["bottom"]} scroll>
      <PreviewBanner />
      <DetailState
        state={state}
        onRetry={reload}
        unavailableTitle="Campagne indisponible"
        notFoundTitle="Campagne introuvable"
        notFoundDescription="Cette campagne n'existe pas ou n'appartient pas à votre société."
      >
        {() => null}
      </DetailState>
    </Screen>
  );
}

function ReopenForm({ campaign }: { campaign: CompanyCampaignItem }) {
  const router = useRouter();
  const services = useServices();
  const today = todayUtc();
  const reopenable = campaignActions(campaign, today).reopenable;
  const endRequired = isEndDateExtensionRequired(campaign.endDate, today);
  const allExpired =
    campaign.destinations.length > 0 && campaign.destinations.every((d) => destinationState(d, today) === "expired");
  const [endText, setEndText] = useState("");
  const [deadlineTexts, setDeadlineTexts] = useState<Record<string, string>>({});
  const [errors, setErrors] = useState<{ endDate: string | null; deadlines: Record<string, string>; destinations: string | null }>({
    endDate: null,
    deadlines: {},
    destinations: null,
  });
  const [submitError, setSubmitError] = useState<ServiceError | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const { touch, release } = useDirtyForm({
    title: "Abandonner la réouverture ?",
    message: "La campagne n'est pas rouverte : votre saisie sera perdue.",
    confirmLabel: "Abandonner la réouverture",
  });

  if (!reopenable) {
    return (
      <Screen edges={["bottom"]} scroll>
        <PreviewBanner />
        <StatusNotice variant="info" title={REOPEN_TEXTS.title} description={REOPEN_TEXTS.notReopenable} appear={false} />
      </Screen>
    );
  }

  const submit = async () => {
    if (submitting) return;
    setSubmitError(null);
    // Dates saisies au format JJ/MM/AAAA, transmises au format AAAA-MM-JJ.
    const end = parseDateInput(endText);
    const formatErrors: Record<string, string> = {};
    const deadlines: Record<string, string | null> = {};
    for (const [destinationId, text] of Object.entries(deadlineTexts)) {
      const parsed = parseDateInput(text);
      if (parsed.ok) deadlines[destinationId] = parsed.value;
      else formatErrors[destinationId] = WIZARD_ERRORS.invalidDate;
    }
    if (!end.ok || Object.keys(formatErrors).length > 0) {
      setErrors({ endDate: end.ok ? null : WIZARD_ERRORS.invalidDate, deadlines: formatErrors, destinations: null });
      setAttempt((n) => n + 1);
      haptics.warning();
      return;
    }
    const check = validateReopen(campaign, end.value, deadlines, today);
    if (!check.ok) {
      setErrors({ endDate: check.endDate, deadlines: check.deadlines, destinations: check.destinations });
      setAttempt((n) => n + 1);
      haptics.warning();
      return;
    }
    setErrors({ endDate: null, deadlines: {}, destinations: null });
    setSubmitting(true);
    let result: Result<ServerMessage>;
    try {
      result = await services.companyCampaigns.reopen(campaign.id, check.value);
    } catch {
      result = { ok: false, error: UNEXPECTED_ERROR };
    }
    setSubmitting(false);
    if (result.ok) {
      haptics.success();
      release();
      showToast({ title: REOPEN_TEXTS.success, description: result.data.message });
      router.back();
      return;
    }
    // Envoi refusé ou échoué, « non connecté » compris (ADR-075).
    haptics.error();
    setSubmitError(result.error);
  };

  const endHelper = !campaign.endDate
    ? REOPEN_TEXTS.endDateNone
    : endRequired
      ? REOPEN_TEXTS.endDateRequired(formatDate(campaign.endDate, "long"))
      : REOPEN_TEXTS.endDateValid(formatDate(campaign.endDate, "long"));

  // Première date proposée : aujourd'hui, et après l'ancienne date de fin (validateReopenEndDate).
  const endMin = latestDate(today, campaign.endDate ? nextDay(campaign.endDate) : null);

  return (
    <FormScreen
      errorKey={attempt}
      notice={
        submitError ? (
          <StatusNotice
            variant={submitError.code === "NOT_CONNECTED" ? "notConnected" : "error"}
            title={REOPEN_TEXTS.failed}
            description={submitError.message}
          />
        ) : errors.destinations ? (
          <StatusNotice variant="error" title={REOPEN_TEXTS.failed} description={errors.destinations} />
        ) : null
      }
      primary={
        <Button
          label={REOPEN_TEXTS.submit}
          size="lg"
          fullWidth
          leftIcon={<RotateCcw size={18} color={colors.onPrimary} />}
          loading={submitting}
          loadingLabel={REOPEN_TEXTS.submitting}
          onPress={() => void submit()}
        />
      }
      secondary={
        <Button label="Annuler" variant="ghost" fullWidth disabled={submitting} onPress={() => router.back()} />
      }
    >
      <PreviewBanner />
      <FormTitle title={REOPEN_TEXTS.title} description={campaign.title} />
      <Collapsible title={REOPEN_TEXTS.rulesTitle} color={amber[900]} style={styles.rules}>
        {REOPEN_TEXTS.rules.map((rule) => (
          <AppText key={rule} variant="caption" style={{ color: amber[900] }}>
            • {rule}
          </AppText>
        ))}
      </Collapsible>
      <DateField
        label={REOPEN_TEXTS.endDate}
        required={endRequired}
        optional={!endRequired}
        helper={endHelper}
        error={errors.endDate}
        value={endText}
        onChangeText={(v) => {
          setEndText(v);
          setErrors((e) => ({ ...e, endDate: null }));
          touch();
        }}
        min={endMin}
        today={today}
        disabled={submitting}
      />
      {campaign.destinations.length > 0 ? (
        <FormSection
          title={REOPEN_TEXTS.deadlinesTitle}
          icon={<CalendarClock size={iconSize.md} color={forest[700]} />}
          description={allExpired ? REOPEN_TEXTS.deadlinesAllExpired : REOPEN_TEXTS.deadlinesOptional}
        >
          {campaign.destinations.map((dest) => {
            const expired = destinationState(dest, today) === "expired";
            return (
              <DateField
                key={dest.id}
                label={REOPEN_TEXTS.destinationLabel(dest.cityName, dest.provinceName)}
                optional
                helper={
                  dest.orderDeadlineDate
                    ? REOPEN_TEXTS.currentDeadline(formatDate(dest.orderDeadlineDate, "long"), expired)
                    : REOPEN_TEXTS.noDeadline
                }
                error={errors.deadlines[dest.id] ?? null}
                value={deadlineTexts[dest.id] ?? ""}
                onChangeText={(v) => {
                  setDeadlineTexts((t) => ({ ...t, [dest.id]: v }));
                  setErrors((e) => {
                    const { [dest.id]: _corrected, ...deadlines } = e.deadlines;
                    return { ...e, deadlines, destinations: null };
                  });
                  touch();
                }}
                min={today}
                today={today}
                disabled={submitting}
              />
            );
          })}
        </FormSection>
      ) : null}
    </FormScreen>
  );
}

const styles = StyleSheet.create({
  rules: {
    paddingHorizontal: spacing.md,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: amber[200],
    backgroundColor: amber[50],
  },
});
