import { useState } from "react";
import { Alert, ScrollView, StyleSheet, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useLocalSearchParams, usePreventRemove, useRouter } from "expo-router";
import { Bell, CalendarClock } from "lucide-react-native";

import { DetailState } from "@/components/reseller";
import { AppText, Button, StatusNotice, TextField } from "@/components/ui";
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
import { formatDate } from "@/lib/format";
import { UNEXPECTED_ERROR } from "@/lib/resource";
import { PreviewBanner } from "@/preview/PreviewBanner";
import type { Result, ServerMessage, ServiceError } from "@/services";
import { useServices } from "@/services/useServices";
import { amber, colors, radius, spacing } from "@/theme";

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
    return (
      <SafeAreaView edges={["bottom"]} style={styles.fill}>
        {dest && campaignActions(state.data).canPostpone ? (
          <PostponeForm campaign={state.data} destination={dest} />
        ) : (
          <ScrollView contentContainerStyle={styles.content}>
            <PreviewBanner />
            <StatusNotice
              variant="info"
              title={POSTPONE_TEXTS.title}
              description={dest ? POSTPONE_TEXTS.failed : POSTPONE_TEXTS.notFound}
              appear={false}
            />
          </ScrollView>
        )}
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
          unavailableTitle="Campagne indisponible"
          notFoundTitle="Campagne introuvable"
          notFoundDescription="Cette campagne n'existe pas ou n'appartient pas à votre société."
        >
          {() => null}
        </DetailState>
      </ScrollView>
    </SafeAreaView>
  );
}

function PostponeForm({ campaign, destination }: { campaign: CompanyCampaignItem; destination: CompanyCampaignDestination }) {
  const router = useRouter();
  const services = useServices();
  const city = destination.cityName;
  const [arrivalText, setArrivalText] = useState(toDateInput(destination.expectedArrivalDate));
  const [deadlineText, setDeadlineText] = useState(toDateInput(destination.orderDeadlineDate));
  const [error, setError] = useState<string | null>(null);
  const [submitError, setSubmitError] = useState<ServiceError | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [dirty, setDirty] = useState(false);

  const disablePrevention = usePreventRemove(dirty, ({ repeat }) => {
    Alert.alert("Abandonner le report ?", "Les dates ne sont pas enregistrées : votre saisie sera perdue.", [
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
    const arrival = parseDateInput(arrivalText);
    const deadline = parseDateInput(deadlineText);
    if (!arrival.ok || !deadline.ok) {
      setError(WIZARD_ERRORS.invalidDate);
      haptics.warning();
      return;
    }
    const message = validatePostpone(arrival.value, deadline.value, todayUtc());
    if (message) {
      setError(message);
      haptics.warning();
      return;
    }
    if (!arrival.value) return;
    setError(null);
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
      setDirty(false);
      disablePrevention();
      Alert.alert(POSTPONE_TEXTS.success, result.data.message || POSTPONE_TEXTS.successDescription(city));
      router.back();
      return;
    }
    // Envoi refusé ou échoué, « non connecté » compris (ADR-075).
    haptics.error();
    setSubmitError(result.error);
  };

  return (
    <>
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <PreviewBanner />
        <View style={styles.titleBlock}>
          <AppText variant="title" accessibilityRole="header">
            {POSTPONE_TEXTS.title}
          </AppText>
          <AppText variant="small" tone="muted">
            {campaign.title} · {city}
          </AppText>
          <AppText variant="caption" tone="secondary">
            {POSTPONE_TEXTS.current(formatDate(destination.expectedArrivalDate, "long"))}
          </AppText>
        </View>
        <TextField
          label={POSTPONE_TEXTS.arrival}
          required
          placeholder="JJ/MM/AAAA"
          keyboardType="numbers-and-punctuation"
          value={arrivalText}
          onChangeText={(v) => {
            setArrivalText(v);
            if (!dirty) setDirty(true);
          }}
          editable={!submitting}
        />
        <TextField
          label={POSTPONE_TEXTS.deadline}
          optional
          placeholder="JJ/MM/AAAA"
          keyboardType="numbers-and-punctuation"
          helper={POSTPONE_TEXTS.deadlineHelper(city)}
          value={deadlineText}
          onChangeText={(v) => {
            setDeadlineText(v);
            if (!dirty) setDirty(true);
          }}
          editable={!submitting}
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
        {error ? <StatusNotice variant="error" title={POSTPONE_TEXTS.failed} description={error} /> : null}
        {submitError ? (
          <StatusNotice
            variant={submitError.code === "NOT_CONNECTED" ? "notConnected" : "error"}
            title={POSTPONE_TEXTS.failed}
            description={submitError.message}
          />
        ) : null}
      </ScrollView>
      <View style={styles.footer}>
        <Button
          label={POSTPONE_TEXTS.submit}
          size="lg"
          fullWidth
          loading={submitting}
          loadingLabel={POSTPONE_TEXTS.submitting}
          disabled={!arrivalText.trim()}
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
  impact: {
    gap: spacing.xs,
    padding: spacing.md,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: amber[200],
    backgroundColor: amber[50],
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
