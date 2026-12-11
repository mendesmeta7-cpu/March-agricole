import { useState } from "react";
import { Alert, ScrollView, StyleSheet, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useLocalSearchParams, usePreventRemove, useRouter } from "expo-router";
import { RotateCcw } from "lucide-react-native";

import { DetailState } from "@/components/reseller";
import { AppText, Button, StatusNotice, TextField } from "@/components/ui";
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
import { formatDate } from "@/lib/format";
import { UNEXPECTED_ERROR } from "@/lib/resource";
import { PreviewBanner } from "@/preview/PreviewBanner";
import type { Result, ServerMessage, ServiceError } from "@/services";
import { useServices } from "@/services/useServices";
import { amber, colors, gray, radius, spacing } from "@/theme";

/**
 * Réouverture d'une campagne clôturée ou arrivée à échéance (ReopenCampaignDialog du Web), en plein
 * écran : nouvelle date de fin générale (obligatoire seulement si l'ancienne est dépassée) et
 * report des dates limites des destinations. Seules les dates modifiées sont envoyées ; le serveur
 * revérifie la production (récoltée, volume suffisant) et prévient les revendeurs.
 */
export default function ReopenCampaignScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { state, reload } = useCompanyCampaign(String(id ?? ""));

  if (state.status === "success") {
    return (
      <SafeAreaView edges={["bottom"]} style={styles.fill}>
        <ReopenForm campaign={state.data} />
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
  const [dirty, setDirty] = useState(false);

  const disablePrevention = usePreventRemove(dirty, ({ repeat }) => {
    Alert.alert("Abandonner la réouverture ?", "La campagne n'est pas rouverte : votre saisie sera perdue.", [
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

  if (!reopenable) {
    return (
      <ScrollView contentContainerStyle={styles.content}>
        <PreviewBanner />
        <StatusNotice variant="info" title={REOPEN_TEXTS.title} description={REOPEN_TEXTS.notReopenable} appear={false} />
      </ScrollView>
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
      haptics.warning();
      return;
    }
    const check = validateReopen(campaign, end.value, deadlines, today);
    if (!check.ok) {
      setErrors({ endDate: check.endDate, deadlines: check.deadlines, destinations: check.destinations });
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
      setDirty(false);
      disablePrevention();
      Alert.alert(REOPEN_TEXTS.success, result.data.message || REOPEN_TEXTS.success);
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

  return (
    <>
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <PreviewBanner />
        <View style={styles.titleBlock}>
          <AppText variant="title" accessibilityRole="header">
            {REOPEN_TEXTS.title}
          </AppText>
          <AppText variant="small" tone="muted">
            {campaign.title}
          </AppText>
        </View>
        <View style={styles.rules}>
          <AppText variant="label" style={{ color: amber[900] }}>
            {REOPEN_TEXTS.rulesTitle}
          </AppText>
          {REOPEN_TEXTS.rules.map((rule) => (
            <AppText key={rule} variant="caption" style={{ color: amber[900] }}>
              • {rule}
            </AppText>
          ))}
        </View>
        <TextField
          label={REOPEN_TEXTS.endDate}
          required={endRequired}
          optional={!endRequired}
          placeholder="JJ/MM/AAAA"
          keyboardType="numbers-and-punctuation"
          helper={endHelper}
          error={errors.endDate}
          value={endText}
          onChangeText={(v) => {
            setEndText(v);
            if (!dirty) setDirty(true);
          }}
          editable={!submitting}
        />
        {campaign.destinations.length > 0 ? (
          <View style={styles.list}>
            <AppText variant="label">{REOPEN_TEXTS.deadlinesTitle}</AppText>
            <AppText variant="caption" tone="muted">
              {allExpired ? REOPEN_TEXTS.deadlinesAllExpired : REOPEN_TEXTS.deadlinesOptional}
            </AppText>
            {campaign.destinations.map((dest) => {
              const expired = destinationState(dest, today) === "expired";
              return (
                <View key={dest.id} style={styles.destination}>
                  <TextField
                    label={REOPEN_TEXTS.destinationLabel(dest.cityName, dest.provinceName)}
                    optional
                    placeholder="JJ/MM/AAAA"
                    keyboardType="numbers-and-punctuation"
                    helper={
                      dest.orderDeadlineDate
                        ? REOPEN_TEXTS.currentDeadline(formatDate(dest.orderDeadlineDate, "long"), expired)
                        : REOPEN_TEXTS.noDeadline
                    }
                    error={errors.deadlines[dest.id] ?? null}
                    value={deadlineTexts[dest.id] ?? ""}
                    onChangeText={(v) => {
                      setDeadlineTexts((t) => ({ ...t, [dest.id]: v }));
                      if (!dirty) setDirty(true);
                    }}
                    editable={!submitting}
                  />
                </View>
              );
            })}
          </View>
        ) : null}
        {errors.destinations ? <StatusNotice variant="error" title={REOPEN_TEXTS.failed} description={errors.destinations} /> : null}
        {submitError ? (
          <StatusNotice
            variant={submitError.code === "NOT_CONNECTED" ? "notConnected" : "error"}
            title={REOPEN_TEXTS.failed}
            description={submitError.message}
          />
        ) : null}
      </ScrollView>
      <View style={styles.footer}>
        <Button
          label={REOPEN_TEXTS.submit}
          size="lg"
          fullWidth
          leftIcon={<RotateCcw size={18} color={colors.onPrimary} />}
          loading={submitting}
          loadingLabel={REOPEN_TEXTS.submitting}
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
  titleBlock: { gap: spacing.xs },
  list: { gap: spacing.sm },
  rules: {
    gap: spacing.xs,
    padding: spacing.md,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: amber[200],
    backgroundColor: amber[50],
  },
  destination: {
    padding: spacing.md,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: gray[200],
    backgroundColor: colors.surface,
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
