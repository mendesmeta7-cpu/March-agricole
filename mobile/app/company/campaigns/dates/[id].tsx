import { useState } from "react";
import { StyleSheet, View } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { Bell, CalendarClock } from "lucide-react-native";

import { DetailState } from "@/components/reseller";
import { AppText, Button, DateField, FormScreen, FormTitle, Screen, StatusNotice, showToast } from "@/components/ui";
import {
  POSTPONE_TEXTS,
  WIZARD_ERRORS,
  campaignActions,
  todayUtc,
  validatePostpone,
  type CompanyCampaignDestination,
  type CompanyCampaignItem,
} from "@/domain/companyCampaigns";
import { parseDateInput, toDateInput } from "@/domain/validation/demand";
import { haptics } from "@/haptics";
import { useCompanyCampaign } from "@/hooks/company";
import { useDirtyForm } from "@/hooks/useLeaveGuard";
import { formatDate } from "@/lib/format";
import { UNEXPECTED_ERROR } from "@/lib/resource";
import { PreviewBanner } from "@/preview/PreviewBanner";
import type { Result, ServerMessage, ServiceError } from "@/services";
import { useServices } from "@/services/useServices";
import { amber, radius, spacing } from "@/theme";

/**
 * Report des dates d'une destination (fenêtre « Reporter la date d'arrivée » de
 * CompanyCampaignDetailDrawer), en plein écran : nouvelle date d'arrivée et date limite de
 * commande. Le serveur met à jour la destination et prévient les revendeurs concernés.
 */
export default function PostponeDestinationScreen() {
  const { id, destination } = useLocalSearchParams<{ id: string; destination?: string }>();
  const { state, reload } = useCompanyCampaign(String(id ?? ""));

  if (state.status === "success") {
    const dest = state.data.destinations.find((d) => d.id === destination);
    if (dest && campaignActions(state.data).canPostpone) return <PostponeForm campaign={state.data} destination={dest} />;
    return (
      <Screen edges={["bottom"]} scroll>
        <PreviewBanner />
        <StatusNotice
          variant="info"
          title={POSTPONE_TEXTS.title}
          description={dest ? POSTPONE_TEXTS.failed : POSTPONE_TEXTS.notFound}
          appear={false}
        />
      </Screen>
    );
  }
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

function PostponeForm({ campaign, destination }: { campaign: CompanyCampaignItem; destination: CompanyCampaignDestination }) {
  const router = useRouter();
  const services = useServices();
  const city = destination.cityName;
  const today = todayUtc();
  const [arrivalText, setArrivalText] = useState(toDateInput(destination.expectedArrivalDate));
  const [deadlineText, setDeadlineText] = useState(toDateInput(destination.orderDeadlineDate));
  const [errors, setErrors] = useState<{ arrival?: string; deadline?: string }>({});
  const [submitError, setSubmitError] = useState<ServiceError | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const { touch, release } = useDirtyForm({
    title: "Abandonner le report ?",
    message: "Les dates ne sont pas enregistrées : votre saisie sera perdue.",
    confirmLabel: "Abandonner le report",
  });

  const reject = (next: { arrival?: string; deadline?: string }) => {
    setErrors(next);
    setAttempt((n) => n + 1);
    haptics.warning();
  };

  const submit = async () => {
    if (submitting) return;
    setSubmitError(null);
    const arrival = parseDateInput(arrivalText);
    const deadline = parseDateInput(deadlineText);
    if (!arrival.ok || !deadline.ok) {
      reject({
        arrival: arrival.ok ? undefined : WIZARD_ERRORS.invalidDate,
        deadline: deadline.ok ? undefined : WIZARD_ERRORS.invalidDate,
      });
      return;
    }
    const message = validatePostpone(arrival.value, deadline.value, today);
    if (message) {
      reject(message === POSTPONE_TEXTS.deadlinePast ? { deadline: message } : { arrival: message });
      return;
    }
    if (!arrival.value) return;
    setErrors({});
    setSubmitting(true);
    let result: Result<ServerMessage>;
    try {
      result = await services.companyCampaigns.postponeDestination(destination.id, arrival.value, deadline.value);
    } catch {
      result = { ok: false, error: UNEXPECTED_ERROR };
    }
    setSubmitting(false);
    if (result.ok) {
      haptics.success();
      release();
      showToast({ title: POSTPONE_TEXTS.success, description: result.data.message || POSTPONE_TEXTS.successDescription(city) });
      router.back();
      return;
    }
    // Envoi refusé ou échoué, « non connecté » compris (ADR-075).
    haptics.error();
    setSubmitError(result.error);
  };

  return (
    <FormScreen
      errorKey={attempt}
      notice={
        submitError ? (
          <StatusNotice
            variant={submitError.code === "NOT_CONNECTED" ? "notConnected" : "error"}
            title={POSTPONE_TEXTS.failed}
            description={submitError.message}
          />
        ) : null
      }
      primary={
        <Button
          label={POSTPONE_TEXTS.submit}
          size="lg"
          fullWidth
          loading={submitting}
          loadingLabel={POSTPONE_TEXTS.submitting}
          disabled={!arrivalText.trim()}
          onPress={() => void submit()}
        />
      }
      secondary={
        <Button label="Annuler" variant="ghost" fullWidth disabled={submitting} onPress={() => router.back()} />
      }
    >
      <PreviewBanner />
      <FormTitle title={POSTPONE_TEXTS.title} description={`${campaign.title} · ${city}`} />
      <DateField
        label={POSTPONE_TEXTS.arrival}
        required
        helper={POSTPONE_TEXTS.current(formatDate(destination.expectedArrivalDate, "long"))}
        error={errors.arrival}
        value={arrivalText}
        onChangeText={(v) => {
          setArrivalText(v);
          setErrors((e) => ({ ...e, arrival: undefined }));
          touch();
        }}
        min={today}
        today={today}
        disabled={submitting}
      />
      <DateField
        label={POSTPONE_TEXTS.deadline}
        optional
        helper={POSTPONE_TEXTS.deadlineHelper(city)}
        error={errors.deadline}
        value={deadlineText}
        onChangeText={(v) => {
          setDeadlineText(v);
          setErrors((e) => ({ ...e, deadline: undefined }));
          touch();
        }}
        min={today}
        today={today}
        disabled={submitting}
      />
      <View style={styles.impact}>
        <AppText variant="label" style={{ color: amber[900] }}>
          {POSTPONE_TEXTS.impactTitle}
        </AppText>
        <View style={styles.row}>
          <CalendarClock size={14} color={amber[800]} />
          <AppText variant="caption" style={[styles.flex, { color: amber[900] }]}>
            {POSTPONE_TEXTS.impactDates(city)}
          </AppText>
        </View>
        <View style={styles.row}>
          <Bell size={14} color={amber[800]} />
          <AppText variant="caption" style={[styles.flex, { color: amber[900] }]}>
            {POSTPONE_TEXTS.impactNotify}
          </AppText>
        </View>
      </View>
    </FormScreen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  row: { flexDirection: "row", alignItems: "center", gap: spacing.sm },
  impact: {
    gap: spacing.xs,
    padding: spacing.md,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: amber[200],
    backgroundColor: amber[50],
  },
});
