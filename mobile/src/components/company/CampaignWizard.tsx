import { useMemo, useRef, useState, type ReactNode } from "react";
import { StyleSheet, View, type ScrollViewInstance } from "react-native";
import { useRouter } from "expo-router";
import { Building, Calendar, FileText, MapPin, Plus, Sprout, Tag, Trash2, TrendingUp, X } from "lucide-react-native";

import {
  AppText,
  Button,
  CheckboxField,
  DateField,
  FormScreen,
  FormSection,
  NumberField,
  SegmentedField,
  SelectField,
  StatusNotice,
  TextField,
  showToast,
} from "@/components/ui";
import { latestDate } from "@/domain/calendar";
import {
  CAMPAIGN_CURRENCIES,
  DEFAULT_MIN_ORDER_QUANTITY,
  WIZARD_STEPS,
  WIZARD_TEXTS,
  addDepot,
  availabilityOf,
  buildCampaignInput,
  draftFromCampaign,
  maxAllowedQuantity,
  newCampaignDraft,
  parseCampaignNumber,
  provinceDemand,
  removeDepot,
  removeDestination,
  selectAllDestinations,
  todayUtc,
  toggleDestination,
  updateDepot,
  updateDestination,
  validateWizardStep,
  withProduction,
  type CampaignAvailability,
  type CampaignDraft,
  type CampaignFormContext,
  type CompanyCampaignItem,
  type WizardContext,
} from "@/domain/companyCampaigns";
import { parseDateInput } from "@/domain/validation/demand";
import { haptics } from "@/haptics";
import { useDirtyForm, useStepBack } from "@/hooks/useLeaveGuard";
import { formatDate, formatMoney, formatQuantityWithUnit, unitLabel } from "@/lib/format";
import { UNEXPECTED_ERROR } from "@/lib/resource";
import { companyRoutes } from "@/navigation/companyRoutes";
import { PreviewBanner } from "@/preview/PreviewBanner";
import type { ServiceError } from "@/services";
import { useServices } from "@/services/useServices";
import { amber, colors, forest, gray, iconSize, radius, rose, spacing } from "@/theme";

export interface CampaignWizardProps {
  context: CampaignFormContext;
  /** Campagne modifiée et disponibilité de sa production (la campagne elle-même exclue). */
  editing?: { campaign: CompanyCampaignItem; availability: CampaignAvailability };
  /** Production choisie d'avance (« Créer une campagne commerciale » depuis une production). */
  defaultProductionId?: string | null;
}

const TOTAL = WIZARD_STEPS.length;
const CURRENCY_OPTIONS = CAMPAIGN_CURRENCIES.map((c) => ({ value: c as string, label: c }));
const STATUS_OPTIONS = [
  { value: "draft", label: WIZARD_TEXTS.statusDraft },
  { value: "active", label: WIZARD_TEXTS.statusActive },
] as const;

/**
 * Assistant de création et de modification d'une campagne (CampaignForm du Web, mode assistant),
 * une étape par écran : production et offre, calendrier et présentation, destinations,
 * configuration par destination (dates, dépôts), vérification et publication. Chaque étape est
 * contrôlée comme sur le Web avant de passer à la suivante ; le serveur refait tous les contrôles
 * (volume disponible, production récoltée, destinations liées à des commandes). Le retour revient à
 * l'étape précédente ; quitter l'assistant après une saisie demande une confirmation.
 */
export function CampaignWizard({ context, editing, defaultProductionId = null }: CampaignWizardProps) {
  const router = useRouter();
  const services = useServices();
  const scroll = useRef<ScrollViewInstance>(null);
  const today = todayUtc();
  const [draft, setDraft] = useState<CampaignDraft>(() =>
    editing ? draftFromCampaign(editing.campaign, today) : newCampaignDraft(context.productions, defaultProductionId, today)
  );
  const [step, setStep] = useState(1);
  const [error, setError] = useState<string | null>(null);
  const [submitError, setSubmitError] = useState<ServiceError | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const production = context.productions.find((p) => p.id === draft.productionId);
  const availability = editing ? editing.availability : availabilityOf(production);
  const ctx: WizardContext = {
    editing: Boolean(editing),
    availability,
    originalQuantity: editing ? editing.campaign.marketableQuantity : 0,
    today,
  };
  const max = maxAllowedQuantity(availability, ctx.originalQuantity);
  const unit = availability.unit;
  const maxText = max === null ? null : formatQuantityWithUnit(max, unit);
  const noProduction = !editing && context.productions.length === 0;
  const productId = production?.productId;

  const { touch, release } = useDirtyForm(
    {
      title: WIZARD_TEXTS.leaveTitle,
      message: WIZARD_TEXTS.leaveText,
      confirmLabel: WIZARD_TEXTS.leaveConfirm,
      cancelLabel: WIZARD_TEXTS.leaveCancel,
    },
    step === 1
  );
  const change = (next: CampaignDraft) => {
    setDraft(next);
    if (error) setError(null);
    touch();
  };
  const set = <K extends keyof CampaignDraft>(key: K, value: CampaignDraft[K]) => change({ ...draft, [key]: value });

  const goTo = (next: number) => {
    setStep(next);
    setError(null);
    scroll.current?.scrollTo({ y: 0, animated: false });
  };
  const releaseStep = useStepBack(step > 1, () => {
    if (!submitting) goTo(step - 1);
  });
  const leave = () => {
    releaseStep();
    release();
  };

  const nextStep = () => {
    const message = validateWizardStep(step, draft, ctx);
    if (message) {
      setError(message);
      haptics.warning();
      return;
    }
    goTo(step + 1);
  };

  const submit = async () => {
    if (submitting) return;
    setSubmitError(null);
    const check = buildCampaignInput(draft, ctx);
    if (!check.ok) {
      goTo(check.step);
      setError(check.error);
      haptics.warning();
      return;
    }
    setSubmitting(true);
    try {
      if (editing) {
        const result = await services.companyCampaigns.update(editing.campaign.id, check.value);
        setSubmitting(false);
        if (result.ok) {
          haptics.success();
          leave();
          showToast({ title: WIZARD_TEXTS.saved, description: result.data.message });
          router.back();
          return;
        }
        haptics.error();
        setSubmitError(result.error);
        return;
      }
      const result = await services.companyCampaigns.create(check.value);
      setSubmitting(false);
      if (result.ok) {
        haptics.success();
        leave();
        router.replace(companyRoutes.campaign(result.data.id, result.data.message || WIZARD_TEXTS.created));
        return;
      }
      // Envoi refusé ou échoué, « non connecté » compris (ADR-075).
      haptics.error();
      setSubmitError(result.error);
    } catch {
      setSubmitting(false);
      haptics.error();
      setSubmitError(UNEXPECTED_ERROR);
    }
  };

  const productionOptions = useMemo(
    () =>
      editing
        ? [
            {
              value: editing.campaign.productionId,
              label: `${editing.campaign.productionTitle} — ${editing.campaign.productName}`,
            },
          ]
        : context.productions.map((p) => ({
            value: p.id,
            label: WIZARD_TEXTS.productionOption(
              p.title,
              p.productName,
              p.availableQuantity === null ? null : formatQuantityWithUnit(p.availableQuantity, p.unit)
            ),
          })),
    [context.productions, editing]
  );

  const dateFr = (text: string) => {
    const parsed = parseDateInput(text);
    return parsed.ok && parsed.value ? formatDate(parsed.value, "long") : "—";
  };

  // Première date de clôture permise : aujourd'hui, et pas avant l'ouverture (validateWizardStep).
  const start = parseDateInput(draft.startText);
  const endMin = latestDate(today, start.ok ? start.value : null);

  return (
    <FormScreen
      scrollRef={scroll}
      actionsLayout="row"
      notice={
        submitError ? (
          <StatusNotice
            variant={submitError.code === "NOT_CONNECTED" ? "notConnected" : "error"}
            title={WIZARD_TEXTS.failed}
            description={submitError.message}
          />
        ) : error ? (
          <StatusNotice variant="error" title={WIZARD_TEXTS.toCorrect} description={error} />
        ) : null
      }
      secondary={
        <Button
          label={step > 1 ? WIZARD_TEXTS.previous : WIZARD_TEXTS.cancel}
          variant="ghost"
          fullWidth
          disabled={submitting}
          onPress={() => (step > 1 ? goTo(step - 1) : router.back())}
        />
      }
      primary={
        step < TOTAL ? (
          <Button label={WIZARD_TEXTS.next} fullWidth disabled={submitting || noProduction} onPress={nextStep} />
        ) : (
          <Button
            label={editing ? WIZARD_TEXTS.submitEdit : WIZARD_TEXTS.submitCreate}
            fullWidth
            loading={submitting}
            loadingLabel={WIZARD_TEXTS.submitting}
            disabled={noProduction || max === null}
            onPress={() => void submit()}
          />
        )
      }
    >
      <PreviewBanner />
      <View style={styles.titleBlock}>
        <AppText variant="title" accessibilityRole="header">
          {editing ? WIZARD_TEXTS.editTitle : WIZARD_TEXTS.createTitle}
        </AppText>
        <View style={styles.progress} importantForAccessibility="no-hide-descendants">
          {WIZARD_STEPS.map((label, i) => (
            <View key={label} style={[styles.segment, i < step ? styles.segmentDone : null]} />
          ))}
        </View>
        <AppText variant="small" weight="semibold" accessibilityLiveRegion="polite" style={{ color: forest[800] }}>
          {WIZARD_TEXTS.stepOf(step, TOTAL)} · {WIZARD_STEPS[step - 1]}
        </AppText>
      </View>

      {step === 1 ? (
        noProduction ? (
          <>
            <StatusNotice variant="info" title={WIZARD_STEPS[0]} description={WIZARD_TEXTS.noProduction} appear={false} />
            <Button
              label="Productions & récoltes"
              variant="secondary"
              fullWidth
              leftIcon={<Sprout size={18} color={forest[700]} />}
              onPress={() => router.replace(companyRoutes.productions)}
            />
          </>
        ) : (
          <>
            <FormSection title="Production" icon={<Sprout size={iconSize.md} color={forest[700]} />}>
              <SelectField
                label={WIZARD_TEXTS.production}
                required
                searchable={!editing}
                placeholder={WIZARD_TEXTS.productionPlaceholder}
                options={productionOptions}
                value={draft.productionId}
                onChange={(id) => change(withProduction(draft, context.productions.find((p) => p.id === id)))}
                disabled={Boolean(editing) || submitting}
              />
              {draft.productionId ? (
                <View style={styles.availability}>
                  {max === null ? (
                    <AppText variant="caption" style={{ color: rose[700] }}>
                      {availability.error || WIZARD_TEXTS.availabilityUnreadable}
                    </AppText>
                  ) : (
                    <>
                      <AppText variant="caption" style={{ color: forest[900] }}>
                        {WIZARD_TEXTS.availableFor}{" "}
                        <AppText variant="caption" weight="bold" style={{ color: forest[900] }}>
                          {maxText}
                        </AppText>
                      </AppText>
                      {availability.committed !== null && availability.expected !== null ? (
                        <AppText variant="caption" tone="muted">
                          {WIZARD_TEXTS.committed(
                            formatQuantityWithUnit(availability.committed, unit),
                            formatQuantityWithUnit(availability.expected, unit)
                          )}
                        </AppText>
                      ) : null}
                    </>
                  )}
                </View>
              ) : null}
            </FormSection>
            <FormSection title="Offre" icon={<Tag size={iconSize.md} color={forest[700]} />}>
              <TextField
                label={WIZARD_TEXTS.titleLabel}
                required
                placeholder={WIZARD_TEXTS.titlePlaceholder}
                value={draft.title}
                onChangeText={(v) => set("title", v)}
                editable={!submitting}
              />
              <NumberField
                label={WIZARD_TEXTS.quantity(unitLabel(unit))}
                required
                unit={unitLabel(unit)}
                placeholder={WIZARD_TEXTS.quantityPlaceholder(maxText)}
                helper={WIZARD_TEXTS.quantityHint(maxText)}
                value={draft.quantityText}
                onChangeText={(v) => set("quantityText", v)}
                editable={!submitting}
              />
              <NumberField
                label={WIZARD_TEXTS.unitPrice}
                required
                suffix={draft.currency}
                placeholder={WIZARD_TEXTS.unitPricePlaceholder}
                helper={WIZARD_TEXTS.pricePer(unitLabel(unit))}
                value={draft.unitPriceText}
                onChangeText={(v) => set("unitPriceText", v)}
                editable={!submitting}
              />
              <SegmentedField
                label={WIZARD_TEXTS.currency}
                required
                options={CURRENCY_OPTIONS}
                value={draft.currency}
                onChange={(v) => set("currency", v)}
                disabled={submitting}
              />
              {/* Mission corrective B5 : quantité minimale par commande, optionnelle (1 par défaut). */}
              <NumberField
                label={WIZARD_TEXTS.minOrder(unitLabel(unit))}
                unit={unitLabel(unit)}
                placeholder={WIZARD_TEXTS.minOrderPlaceholder(DEFAULT_MIN_ORDER_QUANTITY)}
                helper={WIZARD_TEXTS.minOrderHint(DEFAULT_MIN_ORDER_QUANTITY)}
                value={draft.minOrderQuantityText}
                onChangeText={(v) => set("minOrderQuantityText", v)}
                editable={!submitting}
              />
            </FormSection>
          </>
        )
      ) : null}

      {step === 2 ? (
        <>
          <FormSection title="Période de vente" icon={<Calendar size={iconSize.md} color={forest[700]} />}>
            <DateField
              label={WIZARD_TEXTS.startDate}
              required
              value={draft.startText}
              onChangeText={(v) => set("startText", v)}
              min={editing ? null : today}
              today={today}
              disabled={submitting}
            />
            <DateField
              label={WIZARD_TEXTS.endDate}
              optional
              helper={WIZARD_TEXTS.endDateHint}
              value={draft.endText}
              onChangeText={(v) => set("endText", v)}
              min={endMin}
              today={today}
              disabled={submitting}
            />
          </FormSection>
          <FormSection title="Présentation" icon={<FileText size={iconSize.md} color={forest[700]} />}>
            <TextField
              label={WIZARD_TEXTS.availabilityPeriod}
              optional
              placeholder={WIZARD_TEXTS.availabilityPeriodPlaceholder}
              value={draft.availabilityPeriod}
              onChangeText={(v) => set("availabilityPeriod", v)}
              editable={!submitting}
            />
            <TextField
              label={WIZARD_TEXTS.description}
              optional
              multiline
              placeholder={WIZARD_TEXTS.descriptionPlaceholder}
              value={draft.description}
              onChangeText={(v) => set("description", v)}
              editable={!submitting}
            />
          </FormSection>
        </>
      ) : null}

      {step === 3 ? (
        <>
          <View style={styles.titleBlock}>
            <View style={styles.row}>
              <MapPin size={iconSize.sm} color={forest[700]} />
              <AppText variant="label" style={styles.flex}>
                {WIZARD_TEXTS.destinations(draft.destinations.length)} *
              </AppText>
            </View>
            <AppText variant="caption" tone="muted">
              {WIZARD_TEXTS.destinationsHint}
            </AppText>
          </View>
          {context.demands === null ? (
            <StatusNotice
              variant="unavailable"
              title={WIZARD_TEXTS.demandsUnavailableTitle}
              description={WIZARD_TEXTS.demandsUnavailable}
              appear={false}
            />
          ) : null}
          <View style={styles.row}>
            <Button
              label={WIZARD_TEXTS.selectAll}
              variant="outline"
              disabled={submitting}
              onPress={() => change(selectAllDestinations(draft, context.provinces, today))}
            />
            <Button
              label={WIZARD_TEXTS.clearAll}
              variant="ghost"
              disabled={submitting || draft.destinations.length === 0}
              onPress={() => change({ ...draft, destinations: [] })}
            />
          </View>
          <View style={styles.provinces}>
            {context.provinces.map((province) => {
              const demand = provinceDemand(context.demands, productId, province.id);
              const selected = draft.destinations.some((d) => d.provinceId === province.id);
              return (
                <View key={province.id} style={[styles.province, selected ? styles.provinceSelected : null]}>
                  <CheckboxField
                    label={province.name}
                    accessibilityLabel={
                      demand
                        ? `${province.name}, demande : ${formatQuantityWithUnit(demand.totalQuantity, demand.unit)}`
                        : province.name
                    }
                    checked={selected}
                    onChange={() => change(toggleDestination(draft, province, today))}
                    disabled={submitting}
                  />
                  {demand ? (
                    <View style={styles.demand}>
                      <TrendingUp size={12} color={amber[700]} />
                      <AppText variant="caption" weight="semibold" style={{ color: amber[700] }}>
                        {formatQuantityWithUnit(demand.totalQuantity, demand.unit)}
                      </AppText>
                    </View>
                  ) : null}
                </View>
              );
            })}
          </View>
        </>
      ) : null}

      {step === 4 ? (
        draft.destinations.length === 0 ? (
          <View style={styles.emptyBox}>
            <AppText variant="caption" weight="semibold" tone="secondary" align="center">
              {WIZARD_TEXTS.noDestination}
            </AppText>
            <AppText variant="caption" tone="muted" align="center">
              {WIZARD_TEXTS.noDestinationHint}
            </AppText>
          </View>
        ) : (
          <>
            <View style={styles.row}>
              <AppText variant="label" style={styles.flex}>
                {WIZARD_TEXTS.configTitle}
              </AppText>
              <AppText variant="caption" tone="muted">
                {WIZARD_TEXTS.configCount(draft.destinations.length)}
              </AppText>
            </View>
            {draft.destinations.map((dest, index) => (
              <View key={dest.provinceId} style={styles.destination}>
                <View style={styles.row}>
                  <MapPin size={iconSize.sm} color={forest[700]} />
                  <View style={styles.flex}>
                    <AppText variant="caption" tone="muted">
                      {WIZARD_TEXTS.territory}
                    </AppText>
                    <AppText variant="label">{dest.provinceName || dest.cityName}</AppText>
                  </View>
                  <Button
                    label={WIZARD_TEXTS.removeDestination}
                    variant="ghost"
                    leftIcon={<X size={iconSize.xs} color={gray[600]} />}
                    disabled={submitting}
                    onPress={() => change(removeDestination(draft, index))}
                  />
                </View>
                <DateField
                  label={WIZARD_TEXTS.arrival(dest.cityName)}
                  required
                  value={dest.arrivalText}
                  onChangeText={(v) => change(updateDestination(draft, index, { arrivalText: v }))}
                  min={today}
                  today={today}
                  disabled={submitting}
                />
                <DateField
                  label={WIZARD_TEXTS.deadline}
                  optional
                  helper={WIZARD_TEXTS.deadlineHint(dest.cityName)}
                  value={dest.deadlineText}
                  onChangeText={(v) => change(updateDestination(draft, index, { deadlineText: v }))}
                  min={today}
                  today={today}
                  disabled={submitting}
                />
                <View style={styles.row}>
                  <Building size={iconSize.xs} color={gray[500]} />
                  <AppText variant="caption" weight="bold" tone="secondary">
                    {WIZARD_TEXTS.depots(dest.depots.length)}
                  </AppText>
                </View>
                {dest.depots.map((depot, depotIndex) => (
                  <View key={depotIndex} style={styles.depot}>
                    <View style={styles.row}>
                      <AppText variant="caption" weight="bold" style={styles.flex}>
                        {WIZARD_TEXTS.depotTitle(depotIndex + 1, dest.cityName)}
                      </AppText>
                      {dest.depots.length > 1 ? (
                        <Button
                          label={WIZARD_TEXTS.removeDepot}
                          variant="ghost"
                          leftIcon={<Trash2 size={iconSize.xs} color={rose[600]} />}
                          disabled={submitting}
                          onPress={() => change(removeDepot(draft, index, depotIndex))}
                        />
                      ) : null}
                    </View>
                    <TextField
                      label={WIZARD_TEXTS.depotName}
                      required
                      placeholder={WIZARD_TEXTS.depotNamePlaceholder}
                      value={depot.name}
                      onChangeText={(v) => change(updateDepot(draft, index, depotIndex, { name: v }))}
                      editable={!submitting}
                    />
                    <TextField
                      label={WIZARD_TEXTS.depotCommune}
                      required
                      placeholder={WIZARD_TEXTS.depotCommunePlaceholder}
                      value={depot.commune}
                      onChangeText={(v) => change(updateDepot(draft, index, depotIndex, { commune: v }))}
                      editable={!submitting}
                    />
                    <TextField
                      label={WIZARD_TEXTS.depotQuartier}
                      optional
                      placeholder={WIZARD_TEXTS.depotQuartierPlaceholder}
                      value={depot.quartier}
                      onChangeText={(v) => change(updateDepot(draft, index, depotIndex, { quartier: v }))}
                      editable={!submitting}
                    />
                    <TextField
                      label={WIZARD_TEXTS.depotAddress}
                      required
                      placeholder={WIZARD_TEXTS.depotAddressPlaceholder}
                      value={depot.address}
                      onChangeText={(v) => change(updateDepot(draft, index, depotIndex, { address: v }))}
                      editable={!submitting}
                    />
                    <TextField
                      label={WIZARD_TEXTS.depotComplement}
                      optional
                      placeholder={WIZARD_TEXTS.depotComplementPlaceholder}
                      value={depot.complement}
                      onChangeText={(v) => change(updateDepot(draft, index, depotIndex, { complement: v }))}
                      editable={!submitting}
                    />
                  </View>
                ))}
                <Button
                  label={WIZARD_TEXTS.addDepot(dest.cityName)}
                  variant="outline"
                  leftIcon={<Plus size={iconSize.xs} color={gray[700]} />}
                  disabled={submitting}
                  onPress={() => change(addDepot(draft, index))}
                />
              </View>
            ))}
          </>
        )
      ) : null}

      {step === 5 ? (
        <>
          <RecapGroup title={WIZARD_STEPS[0]} onEdit={() => goTo(1)} disabled={submitting}>
            <RecapRow label={WIZARD_TEXTS.recapProduction} value={productionOptions.find((o) => o.value === draft.productionId)?.label ?? "—"} />
            <RecapRow label={WIZARD_TEXTS.recapTitle} value={draft.title || "—"} />
            <RecapRow
              label={WIZARD_TEXTS.recapQuantity}
              value={numberOrDash(draft.quantityText, (n) => formatQuantityWithUnit(n, unit))}
            />
            <RecapRow
              label={WIZARD_TEXTS.recapPrice}
              value={numberOrDash(draft.unitPriceText, (n) => `${formatMoney(n, draft.currency)}/${unitLabel(unit)}`)}
            />
            <RecapRow
              label={WIZARD_TEXTS.recapMinOrder}
              value={numberOrDash(draft.minOrderQuantityText.trim() || String(DEFAULT_MIN_ORDER_QUANTITY), (n) =>
                formatQuantityWithUnit(n, unit)
              )}
            />
          </RecapGroup>
          <RecapGroup title={WIZARD_STEPS[1]} onEdit={() => goTo(2)} disabled={submitting}>
            <RecapRow
              label={WIZARD_TEXTS.recapPeriod}
              value={`${dateFr(draft.startText)}${parseDateInput(draft.endText).ok && draft.endText ? ` → ${dateFr(draft.endText)}` : ""}`}
            />
          </RecapGroup>
          <RecapGroup title={WIZARD_STEPS[2]} onEdit={() => goTo(draft.destinations.length ? 4 : 3)} disabled={submitting}>
            {draft.destinations.length ? (
              draft.destinations.map((d) => (
                <RecapRow
                  key={d.provinceId}
                  label={WIZARD_TEXTS.recapDestination(d.cityName, d.depots.length)}
                  value={dateFr(d.arrivalText)}
                />
              ))
            ) : (
              <RecapRow label={WIZARD_TEXTS.recapDestinations} value="—" />
            )}
          </RecapGroup>
          {!editing ? (
            <SegmentedField
              label={WIZARD_TEXTS.initialStatus}
              options={STATUS_OPTIONS}
              value={draft.status === "active" ? "active" : "draft"}
              onChange={(v) => set("status", v)}
              helper={draft.status === "active" ? WIZARD_TEXTS.statusActiveHint : WIZARD_TEXTS.statusDraftHint}
              disabled={submitting}
            />
          ) : null}
        </>
      ) : null}
    </FormScreen>
  );
}

/** Partie de la vérification finale, avec le retour direct à son étape. */
function RecapGroup({ title, onEdit, disabled, children }: { title: string; onEdit: () => void; disabled: boolean; children: ReactNode }) {
  return (
    <View style={styles.recap}>
      <View style={styles.recapHead}>
        <AppText variant="label" style={styles.flex}>
          {title}
        </AppText>
        <Button
          label={WIZARD_TEXTS.edit}
          variant="ghost"
          disabled={disabled}
          accessibilityLabel={`${WIZARD_TEXTS.edit} : ${title}`}
          onPress={onEdit}
        />
      </View>
      {children}
    </View>
  );
}

/** Nombre saisi mis en forme, ou « — » s'il est vide ou illisible. */
function numberOrDash(text: string, format: (n: number) => string): string {
  const n = parseCampaignNumber(text);
  return Number.isNaN(n) ? "—" : format(n);
}

function RecapRow({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.recapRow}>
      <AppText variant="caption" weight="semibold" tone="secondary">
        {label}
      </AppText>
      <AppText variant="small">{value}</AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  row: { flexDirection: "row", alignItems: "center", flexWrap: "wrap", gap: spacing.sm },
  titleBlock: { gap: spacing.xs },
  progress: { flexDirection: "row", gap: spacing.xs, marginTop: spacing.xs },
  segment: { flex: 1, height: 4, borderRadius: radius.full, backgroundColor: gray[200] },
  segmentDone: { backgroundColor: forest[600] },
  availability: {
    gap: spacing.xs,
    padding: spacing.md,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: forest[100],
    backgroundColor: forest[50],
  },
  provinces: {
    gap: spacing.xs,
    padding: spacing.sm,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: gray[200],
    backgroundColor: gray[50],
  },
  province: {
    paddingHorizontal: spacing.sm,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: gray[200],
    backgroundColor: colors.surface,
  },
  provinceSelected: { borderColor: forest[400], backgroundColor: forest[50] },
  demand: { flexDirection: "row", alignItems: "center", gap: 4, paddingLeft: 36, paddingBottom: spacing.sm },
  emptyBox: {
    gap: spacing.xs,
    padding: spacing.lg,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderStyle: "dashed",
    borderColor: gray[300],
    backgroundColor: gray[50],
  },
  destination: {
    gap: spacing.md,
    padding: spacing.md,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  depot: {
    gap: spacing.sm,
    padding: spacing.md,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: gray[200],
    backgroundColor: gray[50],
  },
  recap: {
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.md,
    gap: spacing.md,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  recapHead: { flexDirection: "row", alignItems: "center", gap: spacing.sm, borderBottomWidth: 1, borderBottomColor: colors.border },
  recapRow: { gap: 2 },
});
