import { useRef, useState } from "react";
import { Share, StyleSheet, View } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import {
  AlertCircle,
  Building,
  Calendar,
  CheckCircle,
  CheckCircle2,
  ChevronRight,
  Clock,
  ListOrdered,
  MapPin,
  Pause,
  Pencil,
  Play,
  RotateCcw,
  Share2,
  Tag,
  Tractor,
  XCircle,
} from "lucide-react-native";

import { StatusBadge } from "@/components/business";
import { announce, failureNotice } from "@/components/company";
import { Chip, DetailPage, DetailSection } from "@/components/reseller";
import {
  AppText,
  Button,
  Card,
  DangerZone,
  DetailScreen,
  StatusNotice,
  confirmAction,
  type DetailRefresh,
} from "@/components/ui";
import {
  CAMPAIGN_ACTION_STATUS,
  CAMPAIGN_CONFIRMS,
  CAMPAIGN_TEXTS,
  WIZARD_TEXTS,
  campaignActions,
  destinationState,
  destinationsSummary,
  openingAction,
  reservationRate,
  statusChangedDescription,
  todayUtc,
  type CampaignStatusAction,
  type CompanyCampaignItem,
} from "@/domain/companyCampaigns";
import { haptics } from "@/haptics";
import { useCompanyCampaign } from "@/hooks/company";
import { useReloadOnFocus } from "@/hooks/useReloadOnFocus";
import { formatAmount, formatDate, formatQuantity, formatQuantityWithUnit, unitLabel } from "@/lib/format";
import { UNEXPECTED_ERROR } from "@/lib/resource";
import { companyRoutes } from "@/navigation/companyRoutes";
import { PreviewBanner } from "@/preview/PreviewBanner";
import type { Result, ServerMessage } from "@/services";
import { useServices } from "@/services/useServices";
import { amber, blue, colors, emerald, forest, gray, radius, rose, spacing } from "@/theme";

/**
 * Fiche d'une campagne (CompanyCampaignDetailDrawer du Web, S-05 du guide), en plein écran :
 * statut effectif, campagne clôturée ou arrivée à échéance (réouverture), partage du lien public
 * (campagne ouverte seulement), stock et réservations, tarification, validité, production adossée,
 * destinations et dépôts (report des dates), description. L'action attendue par le statut (ouvrir,
 * rouvrir, ou voir les commandes) est fixée en bas avec « Modifier » ; suspendre et clôturer sont
 * réunis, annuler est à part, à la fin. Chaque changement est confirmé ; le serveur reste l'autorité.
 */
export default function CompanyCampaignScreen() {
  const { id, avis } = useLocalSearchParams<{ id: string; avis?: string }>();
  const { state, reload } = useCompanyCampaign(String(id ?? ""));
  // Relecture au retour sur la fiche (après une modification, une réouverture, un report de dates).
  useReloadOnFocus(reload);

  return (
    <DetailPage
      state={state}
      onRetry={reload}
      unavailableTitle="Campagne indisponible"
      notFoundTitle="Campagne introuvable"
      notFoundDescription="Cette campagne n'existe pas ou n'appartient pas à votre société."
    >
      {(campaign, refresh) => (
        <CampaignContent
          campaign={campaign}
          created={typeof avis === "string" && avis ? avis : null}
          refresh={refresh}
        />
      )}
    </DetailPage>
  );
}

function CampaignContent({
  campaign,
  created,
  refresh,
}: {
  campaign: CompanyCampaignItem;
  /** Message d'arrivée après la création de la campagne. */
  created: string | null;
  refresh: DetailRefresh;
}) {
  const router = useRouter();
  const services = useServices();
  const today = todayUtc();
  const actions = campaignActions(campaign, today);
  const summary = destinationsSummary(campaign.destinations, today);
  const rate = reservationRate(campaign);
  const [pending, setPending] = useState<CampaignStatusAction | "share" | null>(null);
  const busy = useRef(false);

  const changeStatus = async (action: CampaignStatusAction) => {
    if (busy.current) return;
    busy.current = true;
    setPending(action);
    const status = CAMPAIGN_ACTION_STATUS[action];
    let result: Result<ServerMessage>;
    try {
      result = await services.companyCampaigns.setStatus(campaign.id, status);
    } catch {
      result = { ok: false, error: UNEXPECTED_ERROR };
    }
    busy.current = false;
    setPending(null);
    if (result.ok) {
      haptics.success();
      announce({ variant: "info", title: CAMPAIGN_TEXTS.statusUpdated, description: statusChangedDescription(status) });
      refresh.reload();
      return;
    }
    // Envoi refusé ou échoué, « non connecté » compris (ADR-075).
    haptics.error();
    announce(failureNotice(result.error, CAMPAIGN_TEXTS.statusFailed));
  };

  const confirm = async (action: CampaignStatusAction) => {
    const c = CAMPAIGN_CONFIRMS[action];
    const confirmed = await confirmAction({
      title: c.title,
      message: c.description,
      confirmLabel: c.confirm,
      // « Annuler » prêterait à confusion avec l'annulation de la campagne.
      cancelLabel: "Retour",
      tone: action === "cancel" || action === "complete" ? "danger" : "default",
    });
    if (confirmed) await changeStatus(action);
  };

  const share = async () => {
    if (busy.current) return;
    busy.current = true;
    setPending("share");
    let link: Result<string>;
    try {
      link = await services.companyCampaigns.publicLink(campaign.id);
    } catch {
      link = { ok: false, error: UNEXPECTED_ERROR };
    }
    busy.current = false;
    setPending(null);
    if (!link.ok) {
      haptics.error();
      announce(failureNotice(link.error, CAMPAIGN_TEXTS.shareFailed));
      return;
    }
    // Partage natif de l'appareil ; l'annulation par l'utilisateur n'est pas une erreur.
    try {
      await Share.share({ title: campaign.title, message: `${CAMPAIGN_TEXTS.shareMessage(campaign.title)}\n${link.data}`, url: link.data });
    } catch {
      announce({ variant: "error", title: CAMPAIGN_TEXTS.shareFailed, description: link.data });
    }
  };

  const disabled = pending !== null;
  const opening = openingAction(campaign.status);
  const openOrders = () => router.push(companyRoutes.campaignOrders(campaign.id, campaign.title));

  const openLabel = campaign.status === "draft" ? CAMPAIGN_TEXTS.open : CAMPAIGN_TEXTS.reactivate;

  const primary = actions.reopenable ? (
    <Button
      label={CAMPAIGN_TEXTS.reopen}
      size="lg"
      fullWidth
      leftIcon={<RotateCcw size={18} color={colors.onPrimary} />}
      disabled={disabled}
      onPress={() => router.push(companyRoutes.campaignReopen(campaign.id))}
    />
  ) : actions.canOpen ? (
    <Button
      label={openLabel}
      size="lg"
      fullWidth
      leftIcon={<Play size={18} color={colors.onPrimary} />}
      loading={pending === opening}
      disabled={disabled}
      onPress={() => void confirm(opening)}
    />
  ) : (
    <Button
      label={CAMPAIGN_TEXTS.ordersActionShort}
      accessibilityLabel={CAMPAIGN_TEXTS.ordersAction}
      fullWidth
      leftIcon={<ListOrdered size={18} color={colors.onPrimary} />}
      onPress={openOrders}
    />
  );

  return (
    <DetailScreen
      refresh={refresh}
      primary={primary}
      secondary={
        actions.canEdit ? (
          <Button
            label={CAMPAIGN_TEXTS.edit}
            variant="outline"
            fullWidth
            leftIcon={<Pencil size={16} color={colors.textSecondary} />}
            disabled={disabled}
            onPress={() => router.push(companyRoutes.campaignEdit(campaign.id))}
          />
        ) : undefined
      }
    >
      <PreviewBanner />
      {created ? <StatusNotice variant="success" title={WIZARD_TEXTS.created} description={created} /> : null}

      <View style={styles.head}>
        <View style={styles.chips}>
          <Chip label={campaign.category} tone="forest" />
          <AppText variant="caption" tone="muted">
            {campaign.productName}
          </AppText>
        </View>
        <AppText variant="title" accessibilityRole="header">
          {campaign.title}
        </AppText>
        <View style={styles.chips}>
          <StatusBadge entity="campaign" status={actions.effective} />
          {actions.effective !== campaign.status ? (
            <AppText variant="caption" tone="muted" style={styles.italic}>
              {CAMPAIGN_TEXTS.computedStatus}
            </AppText>
          ) : null}
        </View>
      </View>

      {actions.reopenable ? (
        <View style={styles.closed}>
          <CheckCircle2 size={18} color={blue[700]} />
          <View style={styles.flex}>
            <AppText variant="label" style={{ color: blue[800] }}>
              {actions.effectivelyCompleted ? CAMPAIGN_TEXTS.closedEffective : CAMPAIGN_TEXTS.closedStored}
            </AppText>
            <AppText variant="caption" style={{ color: blue[700] }}>
              {actions.effectivelyCompleted ? CAMPAIGN_TEXTS.closedEffectiveText : CAMPAIGN_TEXTS.closedStoredText}
              {CAMPAIGN_TEXTS.closedHelp}
            </AppText>
          </View>
        </View>
      ) : null}

      <DetailSection title={CAMPAIGN_TEXTS.stockTitle}>
        <View style={styles.stock}>
          <StockFigure label={CAMPAIGN_TEXTS.total} value={campaign.marketableQuantity} unit={campaign.unit} color={colors.text} />
          <StockFigure label={CAMPAIGN_TEXTS.reserved} value={campaign.reservedQuantity} unit={campaign.unit} color={amber[700]} />
          <StockFigure label={CAMPAIGN_TEXTS.available} value={campaign.availableQuantity} unit={campaign.unit} color={emerald[700]} />
        </View>
        <View style={styles.rateRow}>
          <AppText variant="caption" tone="muted" style={styles.flex}>
            {CAMPAIGN_TEXTS.reservationRate}
          </AppText>
          <AppText variant="caption" weight="semibold">
            {rate}%
          </AppText>
        </View>
        <View style={styles.bar} accessibilityLabel={`${CAMPAIGN_TEXTS.reservationRate} : ${rate} %`}>
          <View style={[styles.barFill, { width: `${Math.min(rate, 100)}%` }]} />
        </View>
      </DetailSection>

      <View style={styles.pricing}>
        <View style={styles.row}>
          <Tag size={14} color={forest[800]} />
          <AppText variant="caption" weight="bold" style={[styles.upper, { color: forest[800] }]}>
            {CAMPAIGN_TEXTS.pricing}
          </AppText>
        </View>
        <AppText variant="title" style={{ color: forest[900] }}>
          {formatAmount(campaign.unitPrice)} {campaign.currency}
          <AppText variant="caption" tone="muted">
            {" "}/ {unitLabel(campaign.unit)}
          </AppText>
        </AppText>
        {campaign.minOrderQuantity > 1 ? (
          <AppText variant="caption" tone="muted">
            {CAMPAIGN_TEXTS.minQuantity(formatQuantityWithUnit(campaign.minOrderQuantity, campaign.unit))}
          </AppText>
        ) : null}
      </View>

      <View style={styles.rowTop}>
        <Calendar size={16} color={gray[400]} />
        <AppText variant="small" tone="secondary" style={styles.flex}>
          {CAMPAIGN_TEXTS.validity(formatDate(campaign.startDate, "long"), campaign.endDate ? formatDate(campaign.endDate, "long") : null)}
        </AppText>
      </View>

      {actions.canShare ? (
        <View style={styles.share}>
          <AppText variant="label">{CAMPAIGN_TEXTS.shareTitle}</AppText>
          <AppText variant="caption" tone="secondary">
            {CAMPAIGN_TEXTS.shareText}
          </AppText>
          <Button
            label={CAMPAIGN_TEXTS.shareAction}
            leftIcon={<Share2 size={16} color={colors.onPrimary} />}
            loading={pending === "share"}
            disabled={disabled}
            onPress={() => void share()}
          />
        </View>
      ) : null}

      <Card
        onPress={() => router.push(companyRoutes.production(campaign.productionId))}
        accessibilityLabel={`${CAMPAIGN_TEXTS.production} : ${campaign.productionTitle}`}
        accessibilityHint="Ouvre la fiche de la production"
      >
        <View style={styles.rowTop}>
          <Tractor size={16} color={forest[700]} />
          <View style={styles.flex}>
            <AppText variant="caption" tone="muted" style={styles.upper}>
              {CAMPAIGN_TEXTS.production}
            </AppText>
            <AppText variant="label" numberOfLines={2}>
              {campaign.productionTitle}
            </AppText>
            <AppText variant="caption" tone="muted">
              {CAMPAIGN_TEXTS.declaredVolume(formatQuantityWithUnit(campaign.productionExpectedQuantity, campaign.productionUnit))}
            </AppText>
          </View>
          <ChevronRight size={18} color={gray[400]} />
        </View>
      </Card>

      <DetailSection
        title={CAMPAIGN_TEXTS.destinations(summary.total)}
        icon={<MapPin size={18} color={gray[400]} />}
        aside={
          summary.total > 0 ? (
            <View style={styles.chips}>
              {summary.active > 0 ? <Chip label={CAMPAIGN_TEXTS.destinationsActive(summary.active)} tone="forest" /> : null}
              {summary.expired > 0 ? <Chip label={CAMPAIGN_TEXTS.destinationsExpired(summary.expired)} tone="danger" /> : null}
            </View>
          ) : undefined
        }
      >
        {campaign.destinations.length > 0 ? (
          <View style={styles.list}>
            {campaign.destinations.map((dest) => {
              const expired = destinationState(dest, today) === "expired";
              return (
                <View key={dest.id} style={[styles.destination, expired ? styles.destinationExpired : null]}>
                  <View style={styles.row}>
                    <View style={[styles.dot, { backgroundColor: expired ? rose[600] : emerald[600] }]} />
                    <AppText variant="label" style={styles.flex}>
                      {dest.cityName}
                      {dest.provinceName ? (
                        <AppText variant="caption" tone="muted">
                          {" "}({dest.provinceName})
                        </AppText>
                      ) : null}
                    </AppText>
                    <Chip label={expired ? CAMPAIGN_TEXTS.stateExpired : CAMPAIGN_TEXTS.stateActive} tone={expired ? "danger" : "forest"} />
                  </View>
                  <View style={styles.row}>
                    <Calendar size={12} color={gray[400]} />
                    <AppText variant="caption" tone="secondary">
                      {CAMPAIGN_TEXTS.arrival} {formatDate(dest.expectedArrivalDate, "long")}
                    </AppText>
                  </View>
                  <View style={styles.row}>
                    {dest.orderDeadlineDate ? <AlertCircle size={12} color={amber[700]} /> : <Clock size={12} color={gray[400]} />}
                    <AppText variant="caption" tone="secondary">
                      {dest.orderDeadlineDate
                        ? `${CAMPAIGN_TEXTS.deadline} ${formatDate(dest.orderDeadlineDate, "long")}`
                        : CAMPAIGN_TEXTS.noDeadline}
                    </AppText>
                  </View>
                  {dest.depots.map((depot) => (
                    <View key={depot.id} style={styles.rowTop}>
                      <Building size={12} color={gray[400]} />
                      <AppText variant="caption" tone="secondary" style={styles.flex}>
                        <AppText variant="caption" weight="bold">
                          {depot.name}
                        </AppText>
                        {` — ${depot.commune}${depot.quartier ? `, ${depot.quartier}` : ""}`}
                      </AppText>
                    </View>
                  ))}
                  {actions.canPostpone ? (
                    <Button
                      label={CAMPAIGN_TEXTS.postpone}
                      variant="ghost"
                      disabled={disabled}
                      onPress={() => router.push(companyRoutes.campaignDates(campaign.id, dest.id))}
                    />
                  ) : null}
                </View>
              );
            })}
          </View>
        ) : campaign.zones.length > 0 ? (
          <View style={styles.chips}>
            {campaign.zones.map((zone) => (
              <Chip key={zone.provinceId} label={zone.provinceName || "Province"} tone="neutral" />
            ))}
          </View>
        ) : (
          <AppText variant="caption" tone="muted" style={styles.italic}>
            {CAMPAIGN_TEXTS.noZone}
          </AppText>
        )}
      </DetailSection>

      {campaign.description ? (
        <AppText variant="caption" tone="muted" style={styles.italic}>
          “{campaign.description}”
        </AppText>
      ) : null}

      {actions.canOpen || actions.reopenable ? (
        <Button
          label={CAMPAIGN_TEXTS.ordersAction}
          variant="outline"
          fullWidth
          leftIcon={<ListOrdered size={16} color={colors.textSecondary} />}
          onPress={openOrders}
        />
      ) : null}

      {actions.canPause || actions.canComplete || (actions.canOpen && actions.reopenable) ? (
        <DetailSection title={CAMPAIGN_TEXTS.manageTitle}>
          {/* Suspendue et arrivée à échéance : « Rouvrir » est en bas, la réactivation reste possible. */}
          {actions.canOpen && actions.reopenable ? (
            <Button
              label={openLabel}
              variant="outline"
              fullWidth
              leftIcon={<Play size={16} color={forest[700]} />}
              loading={pending === opening}
              disabled={disabled}
              onPress={() => void confirm(opening)}
            />
          ) : null}
          {actions.canPause ? (
            <Button
              label={CAMPAIGN_TEXTS.pause}
              variant="outline"
              fullWidth
              leftIcon={<Pause size={16} color={amber[700]} />}
              loading={pending === "pause"}
              disabled={disabled}
              onPress={() => void confirm("pause")}
            />
          ) : null}
          {actions.canComplete ? (
            <Button
              label={CAMPAIGN_TEXTS.complete}
              variant="outline"
              fullWidth
              leftIcon={<CheckCircle size={16} color={blue[700]} />}
              loading={pending === "complete"}
              disabled={disabled}
              onPress={() => void confirm("complete")}
            />
          ) : null}
        </DetailSection>
      ) : null}

      {actions.canCancel ? (
        <DangerZone>
          <Button
            label={CAMPAIGN_TEXTS.cancel}
            variant="dangerOutline"
            fullWidth
            leftIcon={<XCircle size={16} color={colors.danger} />}
            loading={pending === "cancel"}
            disabled={disabled}
            onPress={() => void confirm("cancel")}
          />
        </DangerZone>
      ) : null}
    </DetailScreen>
  );
}

function StockFigure({ label, value, unit, color }: { label: string; value: number; unit: string; color: string }) {
  return (
    <View style={styles.figure} accessible accessibilityLabel={`${label} : ${formatQuantityWithUnit(value, unit)}`}>
      <AppText variant="caption" style={[styles.upper, { color }]}>
        {label}
      </AppText>
      <AppText variant="lead" weight="bold" style={[styles.tabular, { color }]}>
        {formatQuantity(value)}
      </AppText>
      <AppText variant="caption" tone="muted">
        {unitLabel(unit, value) || unit}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  italic: { fontStyle: "italic" },
  upper: { textTransform: "uppercase" },
  tabular: { fontVariant: ["tabular-nums"] },
  row: { flexDirection: "row", alignItems: "center", gap: spacing.sm },
  rowTop: { flexDirection: "row", alignItems: "flex-start", gap: spacing.sm },
  chips: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: spacing.sm },
  list: { gap: spacing.sm },
  head: { gap: spacing.sm },
  closed: {
    flexDirection: "row",
    gap: spacing.sm,
    padding: spacing.md,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: blue[200],
    backgroundColor: blue[50],
  },
  share: {
    gap: spacing.sm,
    padding: spacing.md,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: forest[100],
    backgroundColor: forest[50],
  },
  stock: { flexDirection: "row", gap: spacing.sm },
  figure: {
    flex: 1,
    alignItems: "center",
    gap: 2,
    paddingVertical: spacing.sm,
    borderRadius: radius.md,
    backgroundColor: gray[50],
  },
  rateRow: { flexDirection: "row", alignItems: "center", marginTop: spacing.sm },
  bar: { height: 6, marginTop: spacing.xs, borderRadius: radius.full, backgroundColor: gray[100], overflow: "hidden" },
  barFill: { height: 6, borderRadius: radius.full, backgroundColor: amber[500] },
  pricing: {
    gap: spacing.xs,
    padding: spacing.md,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: forest[100],
    backgroundColor: forest[50],
  },
  destination: {
    gap: spacing.xs,
    padding: spacing.md,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: gray[200],
    backgroundColor: colors.surface,
  },
  destinationExpired: { borderColor: rose[200], backgroundColor: rose[50] },
  dot: { width: 8, height: 8, borderRadius: radius.full },
});
