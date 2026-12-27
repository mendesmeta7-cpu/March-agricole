import { useRef, useState } from "react";
import { StyleSheet, View } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import {
  AlertCircle,
  Archive,
  BarChart3,
  Calendar,
  Clock,
  Eye,
  EyeOff,
  Layers,
  Lock,
  MapPin,
  Megaphone,
  Pencil,
  Scale,
  Sparkles,
  Tag,
  Trash2,
} from "lucide-react-native";

import { StatusBadge } from "@/components/business";
import { announce, failureNotice } from "@/components/company";
import { Chip, DetailPage, DetailSection, MediaImage } from "@/components/reseller";
import {
  AppText,
  Button,
  CheckboxField,
  Collapsible,
  DangerZone,
  DetailScreen,
  StatusNotice,
  confirmAction,
  type DetailRefresh,
} from "@/components/ui";
import {
  PRODUCTION_DETAIL_TEXTS,
  PRODUCTION_FORM_TEXTS,
  PRODUCTION_LIFECYCLE,
  PRODUCTION_LOCK_MESSAGES,
  PRODUCTION_TEXTS,
  canLaunchCampaign,
  productionLocks,
  productionSeason,
  regionShare,
  type CompanyProductionDetail,
  type CompanyProductionItem,
  type ProductionDemandAnalysis,
} from "@/domain/companyProductions";
import { statusLabel, type ProductionStatus } from "@/domain/status";
import { haptics } from "@/haptics";
import { useCompanyProduction } from "@/hooks/company";
import { useReloadOnFocus } from "@/hooks/useReloadOnFocus";
import { formatQuantity, formatQuantityWithUnit, unitLabel } from "@/lib/format";
import { UNEXPECTED_ERROR } from "@/lib/resource";
import { companyRoutes } from "@/navigation/companyRoutes";
import { PreviewBanner } from "@/preview/PreviewBanner";
import type { Result, ServerMessage } from "@/services";
import { useServices } from "@/services/useServices";
import { amber, colors, earth, forest, gray, radius, spacing } from "@/theme";

/**
 * Fiche d'une production (ProductionDetailView du Web, S-03 du guide) : statut, visibilité
 * publique (bascule), volume prévisionnel, calendrier saisonnier, conditions culturales, cycle de
 * vie (boutons de statut, figés quand une campagne engage la production), lancement d'une campagne
 * (production récoltée seulement), analyse territoriale des demandes. Modifier et lancer une campagne
 * sont fixés en bas ; Archiver et Supprimer, confirmés, sont à part, à la fin. Le serveur reste
 * l'autorité de chaque changement.
 */
export default function CompanyProductionScreen() {
  const { id, avis } = useLocalSearchParams<{ id: string; avis?: string }>();
  const { state, reload } = useCompanyProduction(String(id ?? ""));
  // Relecture au retour sur la fiche (après une modification, une campagne créée).
  useReloadOnFocus(reload);

  return (
    <DetailPage
      state={state}
      onRetry={reload}
      unavailableTitle="Production indisponible"
      notFoundTitle="Production introuvable"
      notFoundDescription="Cette production n'existe pas ou n'appartient pas à votre société."
    >
      {(detail, refresh) => (
        <ProductionContent
          detail={detail}
          created={typeof avis === "string" && avis ? avis : null}
          refresh={refresh}
        />
      )}
    </DetailPage>
  );
}

type Pending = "visibility" | "status" | "archive" | "delete";

function ProductionContent({
  detail,
  created,
  refresh,
}: {
  detail: CompanyProductionDetail;
  /** Message d'arrivée après la création de la production. */
  created: string | null;
  refresh: DetailRefresh;
}) {
  const router = useRouter();
  const services = useServices();
  const { production, demandAnalysis } = detail;
  const [pending, setPending] = useState<Pending | null>(null);
  const busy = useRef(false);

  const locks = productionLocks(production);
  const engaged = production.hasEngagingCampaign;
  const harvested = canLaunchCampaign(production);
  const season = productionSeason(production);
  const archived = production.status === "cancelled" && !production.isPublic;

  const send = async (
    kind: Pending,
    run: () => Promise<Result<ServerMessage>>,
    success: { title: string; description: string },
    failureTitle: string
  ) => {
    if (busy.current) return;
    busy.current = true;
    setPending(kind);
    let result: Result<ServerMessage>;
    try {
      result = await run();
    } catch {
      result = { ok: false, error: UNEXPECTED_ERROR };
    }
    busy.current = false;
    setPending(null);
    if (result.ok) {
      haptics.success();
      announce({ variant: "info", title: success.title, description: result.data.message || success.description });
      if (kind === "delete") {
        if (router.canGoBack()) router.back();
        else router.replace(companyRoutes.productions);
        return;
      }
      refresh.reload();
      return;
    }
    // Envoi refusé ou échoué, « non connecté » compris (ADR-075).
    haptics.error();
    announce(failureNotice(result.error, failureTitle));
  };

  const toggleVisibility = () => {
    const next = !production.isPublic;
    void send(
      "visibility",
      () => services.companyProductions.setVisibility(production.id, next),
      {
        title: next ? PRODUCTION_DETAIL_TEXTS.visibilityOn : PRODUCTION_DETAIL_TEXTS.visibilityOff,
        description: next ? PRODUCTION_DETAIL_TEXTS.visibilityOnDescription : PRODUCTION_DETAIL_TEXTS.visibilityOffDescription,
      },
      PRODUCTION_DETAIL_TEXTS.visibilityFailed
    );
  };

  const changeStatus = (status: ProductionStatus) => {
    if (status === production.status) return;
    void send(
      "status",
      () => services.companyProductions.setStatus(production.id, status),
      {
        title: PRODUCTION_DETAIL_TEXTS.statusUpdated,
        description: PRODUCTION_DETAIL_TEXTS.statusUpdatedDescription(statusLabel("production", status)),
      },
      PRODUCTION_DETAIL_TEXTS.statusFailed
    );
  };

  const confirmArchive = async () => {
    const confirmed = await confirmAction({
      title: PRODUCTION_TEXTS.archiveTitle,
      message: PRODUCTION_TEXTS.archiveDescription(production.title),
      confirmLabel: PRODUCTION_TEXTS.archiveConfirm,
      tone: "danger",
    });
    if (!confirmed) return;
    await send(
      "archive",
      () => services.companyProductions.archive(production.id),
      { title: PRODUCTION_TEXTS.archivedTitle, description: PRODUCTION_TEXTS.archivedDescription },
      PRODUCTION_TEXTS.archiveFailed
    );
  };

  const confirmDelete = async () => {
    const confirmed = await confirmAction({
      title: PRODUCTION_DETAIL_TEXTS.deleteTitle,
      message: PRODUCTION_DETAIL_TEXTS.deleteDescription(production.title),
      confirmLabel: PRODUCTION_DETAIL_TEXTS.deleteConfirm,
      cancelLabel: PRODUCTION_DETAIL_TEXTS.deleteCancel,
      tone: "danger",
    });
    if (!confirmed) return;
    await send(
      "delete",
      () => services.companyProductions.remove(production.id),
      { title: PRODUCTION_DETAIL_TEXTS.deletedTitle, description: PRODUCTION_DETAIL_TEXTS.deletedDescription },
      PRODUCTION_DETAIL_TEXTS.deleteRefused
    );
  };

  return (
    <DetailScreen
      refresh={refresh}
      primary={
        harvested ? (
          <Button
            label={PRODUCTION_DETAIL_TEXTS.createCampaignShort}
            accessibilityLabel={PRODUCTION_DETAIL_TEXTS.createCampaign}
            fullWidth
            disabled={pending !== null}
            leftIcon={<Megaphone size={18} color={colors.onPrimary} />}
            onPress={() => router.push(companyRoutes.campaignNew(production.id))}
          />
        ) : undefined
      }
      secondary={
        <Button
          label={PRODUCTION_DETAIL_TEXTS.edit}
          variant="outline"
          fullWidth
          leftIcon={<Pencil size={16} color={colors.textSecondary} />}
          disabled={pending !== null}
          onPress={() => router.push(companyRoutes.productionEdit(production.id))}
        />
      }
    >
      <PreviewBanner />
      {created ? <StatusNotice variant="success" title={PRODUCTION_FORM_TEXTS.created} description={created} /> : null}

      <View style={styles.hero}>
        <MediaImage uri={production.imageUrl} label={production.title} placeholder={PRODUCTION_DETAIL_TEXTS.visual} style={styles.image} shortWhenEmpty />
        <View style={styles.heroBody}>
          <View style={styles.chips}>
            <StatusBadge entity="production" status={production.status} />
            {production.hasActiveCampaign ? (
              <Chip label="Campagne active" tone="campaign" icon={(c) => <Megaphone size={12} color={c} />} />
            ) : null}
          </View>
          <View style={styles.row}>
            <Tag size={14} color={forest[700]} />
            <AppText variant="caption" weight="semibold" style={[styles.flex, { color: forest[800] }]}>
              {production.productName}
              {production.companyProductName ? ` · ${production.companyProductName}` : ""}
            </AppText>
          </View>
          <AppText variant="title" accessibilityRole="header">
            {production.title}
          </AppText>
          <View style={styles.row}>
            <MapPin size={14} color={gray[500]} />
            <AppText variant="small" tone="secondary" style={styles.flex}>
              {production.locationName}
            </AppText>
          </View>
        </View>
      </View>

      <View style={styles.volume} accessible accessibilityLabel={`${PRODUCTION_DETAIL_TEXTS.volume} : ${formatQuantityWithUnit(production.expectedQuantity, production.unit)}`}>
        <View style={styles.row}>
          <Scale size={16} color={forest[700]} />
          <AppText variant="caption" weight="semibold" style={{ color: forest[700] }}>
            {PRODUCTION_DETAIL_TEXTS.volume}
          </AppText>
        </View>
        <AppText variant="title" style={[styles.tabular, { color: forest[900] }]}>
          {formatQuantity(production.expectedQuantity)}
        </AppText>
        <AppText variant="caption" style={{ color: forest[800] }}>
          {PRODUCTION_DETAIL_TEXTS.unit(unitLabel(production.unit))}
        </AppText>
      </View>

      <DetailSection title={PRODUCTION_DETAIL_TEXTS.season} icon={<Calendar size={18} color={gray[500]} />}>
        {season.planting || season.harvest ? (
          <View style={styles.list}>
            {season.planting ? (
              <View style={styles.row}>
                <AppText variant="caption" tone="muted" style={styles.seasonLabel}>
                  {PRODUCTION_DETAIL_TEXTS.plantingLabel}
                </AppText>
                <AppText variant="small" weight="bold" style={[styles.flex, { color: forest[800] }]}>
                  {season.planting}
                </AppText>
              </View>
            ) : null}
            {season.harvest ? (
              <View style={styles.row}>
                <AppText variant="caption" tone="muted" style={styles.seasonLabel}>
                  {PRODUCTION_DETAIL_TEXTS.harvestLabel}
                </AppText>
                <AppText variant="small" weight="bold" style={[styles.flex, { color: amber[700] }]}>
                  {season.harvest}
                </AppText>
              </View>
            ) : null}
            <AppText variant="caption" tone="muted">
              {PRODUCTION_DETAIL_TEXTS.recurring}
            </AppText>
          </View>
        ) : (
          <AppText variant="small" tone="muted">
            {PRODUCTION_DETAIL_TEXTS.noSeason}
          </AppText>
        )}
      </DetailSection>

      <DetailSection title={PRODUCTION_DETAIL_TEXTS.lifecycleTitle}>
        <View style={styles.list}>
          <AppText variant="caption" tone="muted">
            {PRODUCTION_DETAIL_TEXTS.lifecycleHint}
          </AppText>
          <View style={styles.lifecycle} accessibilityRole="radiogroup" accessibilityLabel={PRODUCTION_DETAIL_TEXTS.lifecycleTitle}>
            {PRODUCTION_LIFECYCLE.map((step) => {
              const current = production.status === step.value;
              return (
                <View key={step.value} style={styles.lifecycleItem}>
                  <Button
                    label={step.label}
                    size="md"
                    variant={current ? "primary" : "outline"}
                    accessibilityRole="radio"
                    accessibilityState={{ selected: current, disabled: current || engaged || pending !== null }}
                    disabled={current || engaged || pending !== null}
                    onPress={() => changeStatus(step.value)}
                  />
                </View>
              );
            })}
          </View>
          {engaged ? (
            <View style={styles.lock}>
              <View style={styles.rowTop}>
                <AlertCircle size={14} color={amber[700]} />
                <AppText variant="caption" style={[styles.flex, { color: amber[900] }]}>
                  {PRODUCTION_LOCK_MESSAGES.status}
                </AppText>
              </View>
              <AppText variant="caption" style={[styles.lockIndent, { color: amber[900] }]}>
                {PRODUCTION_LOCK_MESSAGES.unit}
              </AppText>
              {locks.visibility ? (
                <AppText variant="caption" style={[styles.lockIndent, { color: amber[900] }]}>
                  {PRODUCTION_LOCK_MESSAGES.visibility}
                </AppText>
              ) : null}
            </View>
          ) : null}
          {harvested ? null : (
            <View style={[styles.lock, styles.rowTop]}>
              <Clock size={14} color={amber[800]} />
              <AppText variant="caption" style={[styles.flex, { color: amber[800] }]}>
                {PRODUCTION_DETAIL_TEXTS.saleRule}
              </AppText>
            </View>
          )}
        </View>
      </DetailSection>

      <VisibilityToggle production={production} locked={locks.visibility} busy={pending !== null} onToggle={toggleVisibility} />

      <DetailSection title={PRODUCTION_DETAIL_TEXTS.conditions} icon={<Layers size={18} color={forest[700]} />}>
        <AppText variant="small" tone={production.description ? "default" : "muted"}>
          {production.description || PRODUCTION_DETAIL_TEXTS.noConditions}
        </AppText>
      </DetailSection>

      <DemandAnalysisSection analysis={demandAnalysis} productName={production.productName} />

      <Collapsible title={PRODUCTION_DETAIL_TEXTS.infoSummary} color={amber[900]} style={styles.info}>
        <AppText variant="small" style={{ color: amber[900] }}>
          {PRODUCTION_DETAIL_TEXTS.info}
        </AppText>
      </Collapsible>

      <DangerZone>
        {!archived ? (
          <>
            <Button
              label={PRODUCTION_TEXTS.archive}
              variant="outline"
              fullWidth
              leftIcon={<Archive size={16} color={colors.textSecondary} />}
              disabled={engaged || pending !== null}
              loading={pending === "archive"}
              accessibilityHint={engaged ? PRODUCTION_LOCK_MESSAGES.status : undefined}
              onPress={() => void confirmArchive()}
            />
            {engaged ? (
              <View style={styles.rowTop}>
                <Lock size={12} color={amber[800]} />
                <AppText variant="caption" style={[styles.flex, { color: amber[800] }]}>
                  {PRODUCTION_LOCK_MESSAGES.status}
                </AppText>
              </View>
            ) : null}
          </>
        ) : null}
        <Button
          label={PRODUCTION_DETAIL_TEXTS.delete}
          variant="dangerOutline"
          fullWidth
          leftIcon={<Trash2 size={16} color={colors.danger} />}
          disabled={pending !== null}
          loading={pending === "delete"}
          onPress={() => void confirmDelete()}
        />
      </DangerZone>
    </DetailScreen>
  );
}

function VisibilityToggle({
  production,
  locked,
  busy,
  onToggle,
}: {
  production: CompanyProductionItem;
  locked: boolean;
  busy: boolean;
  onToggle: () => void;
}) {
  const visible = production.isPublic;
  return (
    <View style={styles.visibility}>
      <CheckboxField
        label={
          <>
            <AppText variant="small" weight="semibold">
              {PRODUCTION_DETAIL_TEXTS.visibilityTitle}
            </AppText>
            {"\n"}
            <AppText variant="caption" tone="muted">
              {PRODUCTION_DETAIL_TEXTS.visibilityHint}
            </AppText>
          </>
        }
        accessibilityLabel={PRODUCTION_DETAIL_TEXTS.visibilityTitle}
        checked={visible}
        onChange={onToggle}
        disabled={locked || busy}
      />
      <View style={styles.row}>
        {visible ? <Eye size={14} color={forest[700]} /> : <EyeOff size={14} color={gray[500]} />}
        <AppText variant="caption" weight="semibold" style={[styles.flex, { color: visible ? forest[800] : gray[600] }]}>
          {visible ? PRODUCTION_DETAIL_TEXTS.visibilityPublic : PRODUCTION_DETAIL_TEXTS.visibilityPrivate}
        </AppText>
      </View>
      {locked ? (
        <View style={styles.rowTop}>
          <Lock size={12} color={amber[800]} />
          <AppText variant="caption" style={[styles.flex, { color: amber[800] }]}>
            {PRODUCTION_LOCK_MESSAGES.visibility}
          </AppText>
        </View>
      ) : null}
    </View>
  );
}

function DemandAnalysisSection({ analysis, productName }: { analysis: ProductionDemandAnalysis | null; productName: string }) {
  return (
    <DetailSection
      title={PRODUCTION_DETAIL_TEXTS.analysisTitle}
      icon={<BarChart3 size={18} color={earth[700]} />}
      aside={analysis ? <Chip label={PRODUCTION_DETAIL_TEXTS.analysisCount(analysis.totalDemands)} tone="earth" /> : undefined}
    >
      <View style={styles.list}>
        <AppText variant="caption" tone="muted">
          {PRODUCTION_DETAIL_TEXTS.analysisHint}
        </AppText>
        {analysis === null ? (
          <StatusNotice variant="unavailable" title={PRODUCTION_DETAIL_TEXTS.analysisUnavailableTitle} description={PRODUCTION_DETAIL_TEXTS.analysisUnavailable} appear={false} />
        ) : analysis.regions.length === 0 ? (
          <View style={styles.emptyAnalysis}>
            <AppText variant="caption" weight="semibold" tone="secondary" style={styles.center}>
              {PRODUCTION_DETAIL_TEXTS.analysisEmpty}
            </AppText>
            <AppText variant="caption" tone="muted" style={styles.center}>
              {PRODUCTION_DETAIL_TEXTS.analysisEmptyHint(productName)}
            </AppText>
          </View>
        ) : (
          <>
            <View style={styles.total}>
              <AppText variant="caption" style={[styles.flex, { color: earth[900] }]}>
                {PRODUCTION_DETAIL_TEXTS.analysisTotal}
              </AppText>
              <AppText variant="small" weight="bold" style={{ color: earth[900] }}>
                {analysis.quantities.map((q) => formatQuantityWithUnit(q.total, q.unitLabel)).join(" · ")}
              </AppText>
            </View>
            {analysis.regions.map((region) => {
              const share = regionShare(region, analysis);
              const quantity = region.quantities.map((q) => formatQuantityWithUnit(q.total, q.unitLabel)).join(" · ");
              return (
                <View
                  key={region.provinceId || region.provinceName}
                  style={styles.region}
                  accessible
                  accessibilityLabel={`${region.provinceName} : ${PRODUCTION_TEXTS.demands(region.demandsCount)}, ${quantity}${share !== null ? `, ${share} %` : ""}`}
                >
                  <View style={styles.row}>
                    <MapPin size={14} color={earth[700]} />
                    <AppText variant="caption" weight="bold" style={styles.flex}>
                      {region.provinceName}
                    </AppText>
                    {share !== null ? <Chip label={`${share}%`} tone="earth" /> : null}
                  </View>
                  {share !== null ? (
                    <View style={styles.bar}>
                      <View style={[styles.barFill, { width: `${Math.min(share, 100)}%` }]} />
                    </View>
                  ) : null}
                  <View style={styles.row}>
                    <AppText variant="caption" tone="muted" style={styles.flex}>
                      {PRODUCTION_TEXTS.demands(region.demandsCount)}
                    </AppText>
                    <AppText variant="caption" weight="bold">
                      {quantity}
                    </AppText>
                  </View>
                </View>
              );
            })}
            <View style={styles.rowTop}>
              <Sparkles size={14} color={earth[700]} />
              <AppText variant="caption" tone="muted" style={styles.flex}>
                {PRODUCTION_DETAIL_TEXTS.analysisAdvice}
              </AppText>
            </View>
          </>
        )}
      </View>
    </DetailSection>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  center: { textAlign: "center" },
  tabular: { fontVariant: ["tabular-nums"] },
  row: { flexDirection: "row", alignItems: "center", gap: spacing.sm },
  rowTop: { flexDirection: "row", alignItems: "flex-start", gap: spacing.sm },
  chips: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: spacing.sm },
  list: { gap: spacing.sm },
  hero: {
    overflow: "hidden",
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  image: { height: 180, borderRadius: 0 },
  heroBody: { gap: spacing.sm, padding: spacing.lg },
  visibility: {
    gap: spacing.sm,
    padding: spacing.md,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  info: {
    paddingHorizontal: spacing.md,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: amber[200],
    backgroundColor: amber[50],
  },
  volume: {
    gap: 2,
    padding: spacing.md,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: forest[100],
    backgroundColor: forest[50],
  },
  seasonLabel: { width: 88, textTransform: "uppercase" },
  lifecycle: { flexDirection: "row", flexWrap: "wrap", gap: spacing.sm },
  lifecycleItem: { flexGrow: 1 },
  lock: {
    gap: spacing.xs,
    padding: spacing.sm + 2,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: amber[200],
    backgroundColor: amber[50],
  },
  lockIndent: { paddingLeft: spacing.xl },
  emptyAnalysis: {
    gap: spacing.xs,
    padding: spacing.lg,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: gray[200],
    backgroundColor: gray[50],
  },
  total: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    padding: spacing.md,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: earth[100],
    backgroundColor: earth[50],
  },
  region: {
    gap: spacing.xs,
    padding: spacing.md,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: gray[200],
    backgroundColor: colors.surface,
  },
  bar: { height: 6, borderRadius: radius.full, backgroundColor: gray[100], overflow: "hidden" },
  barFill: { height: 6, borderRadius: radius.full, backgroundColor: earth[600] },
});
