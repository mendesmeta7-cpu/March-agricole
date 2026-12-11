import { useCallback, useRef, useState } from "react";
import { Alert, StyleSheet, View } from "react-native";
import { useFocusEffect, useLocalSearchParams, useRouter } from "expo-router";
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
import { failureNotice, type ActionNotice } from "@/components/company";
import { Chip, DetailSection, DetailState, MediaImage } from "@/components/reseller";
import { AppText, Button, CheckboxField, Screen, StatusNotice } from "@/components/ui";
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
import { formatQuantity, formatQuantityWithUnit } from "@/lib/format";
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
 * (production récoltée seulement), analyse territoriale des demandes, puis Modifier, Archiver et
 * Supprimer (confirmés). Le serveur reste l'autorité de chaque changement.
 */
export default function CompanyProductionScreen() {
  const { id, avis } = useLocalSearchParams<{ id: string; avis?: string }>();
  const { state, reload } = useCompanyProduction(String(id ?? ""));
  // Relecture au retour sur la fiche (après une modification, une réouverture, un report de dates).
  const firstFocus = useRef(true);
  useFocusEffect(
    useCallback(() => {
      if (firstFocus.current) {
        firstFocus.current = false;
        return;
      }
      reload();
    }, [reload])
  );

  return (
    <Screen edges={["bottom"]} scroll>
      <PreviewBanner />
      {typeof avis === "string" && avis ? (
        <StatusNotice variant="info" title={PRODUCTION_FORM_TEXTS.created} description={avis} />
      ) : null}
      <DetailState
        state={state}
        onRetry={reload}
        unavailableTitle="Production indisponible"
        notFoundTitle="Production introuvable"
        notFoundDescription="Cette production n'existe pas ou n'appartient pas à votre société."
      >
        {(detail) => <ProductionContent detail={detail} onChanged={reload} />}
      </DetailState>
    </Screen>
  );
}

type Pending = "visibility" | "status" | "archive" | "delete";

function ProductionContent({ detail, onChanged }: { detail: CompanyProductionDetail; onChanged: () => void }) {
  const router = useRouter();
  const services = useServices();
  const { production, demandAnalysis } = detail;
  const [pending, setPending] = useState<Pending | null>(null);
  const [notice, setNotice] = useState<ActionNotice | null>(null);
  const busy = useRef(false);

  const locks = productionLocks(production);
  const engaged = production.hasEngagingCampaign;
  const harvested = canLaunchCampaign(production);
  const season = productionSeason(production);
  const archived = production.status === "cancelled" && !production.isPublic;

  const send = async (kind: Pending, run: () => Promise<Result<ServerMessage>>, success: ActionNotice, failureTitle: string) => {
    if (busy.current) return;
    busy.current = true;
    setPending(kind);
    setNotice(null);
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
      if (kind === "delete") {
        if (router.canGoBack()) router.back();
        else router.replace(companyRoutes.productions);
        return;
      }
      setNotice({ ...success, description: result.data.message || success.description });
      onChanged();
      return;
    }
    // Envoi refusé ou échoué, « non connecté » compris (ADR-075).
    haptics.error();
    setNotice(failureNotice(result.error, failureTitle));
  };

  const toggleVisibility = () => {
    const next = !production.isPublic;
    void send(
      "visibility",
      () => services.companyProductions.setVisibility(production.id, next),
      {
        variant: "info",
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
        variant: "info",
        title: PRODUCTION_DETAIL_TEXTS.statusUpdated,
        description: PRODUCTION_DETAIL_TEXTS.statusUpdatedDescription(statusLabel("production", status)),
      },
      PRODUCTION_DETAIL_TEXTS.statusFailed
    );
  };

  const confirmArchive = () => {
    Alert.alert(PRODUCTION_TEXTS.archiveTitle, PRODUCTION_TEXTS.archiveDescription(production.title), [
      { text: "Annuler", style: "cancel" },
      {
        text: PRODUCTION_TEXTS.archiveConfirm,
        style: "destructive",
        onPress: () =>
          void send(
            "archive",
            () => services.companyProductions.archive(production.id),
            { variant: "info", title: PRODUCTION_TEXTS.archivedTitle, description: PRODUCTION_TEXTS.archivedDescription },
            PRODUCTION_TEXTS.archiveFailed
          ),
      },
    ]);
  };

  const confirmDelete = () => {
    Alert.alert(PRODUCTION_DETAIL_TEXTS.deleteTitle, PRODUCTION_DETAIL_TEXTS.deleteDescription(production.title), [
      { text: PRODUCTION_DETAIL_TEXTS.deleteCancel, style: "cancel" },
      {
        text: PRODUCTION_DETAIL_TEXTS.deleteConfirm,
        style: "destructive",
        onPress: () =>
          void send(
            "delete",
            () => services.companyProductions.remove(production.id),
            { variant: "info", title: PRODUCTION_DETAIL_TEXTS.deletedTitle, description: PRODUCTION_DETAIL_TEXTS.deletedDescription },
            PRODUCTION_DETAIL_TEXTS.deleteRefused
          ),
      },
    ]);
  };

  return (
    <>
      {notice ? <StatusNotice variant={notice.variant} title={notice.title} description={notice.description} appear /> : null}

      <View style={styles.hero}>
        <MediaImage uri={production.imageUrl} label={production.title} placeholder={PRODUCTION_DETAIL_TEXTS.visual} style={styles.image} />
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

      <VisibilityToggle production={production} locked={locks.visibility} busy={pending !== null} onToggle={toggleVisibility} />

      <View style={styles.info}>
        <AppText variant="caption" weight="semibold" style={{ color: amber[900] }}>
          {PRODUCTION_DETAIL_TEXTS.infoSummary}
        </AppText>
        <AppText variant="caption" style={{ color: amber[900] }}>
          {PRODUCTION_DETAIL_TEXTS.info}
        </AppText>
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
          {PRODUCTION_DETAIL_TEXTS.unit(production.unit)}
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

      <DetailSection title={PRODUCTION_DETAIL_TEXTS.conditions} icon={<Layers size={18} color={forest[700]} />}>
        <AppText variant="small" tone={production.description ? "default" : "muted"}>
          {production.description || PRODUCTION_DETAIL_TEXTS.noConditions}
        </AppText>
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
          {harvested ? (
            <Button
              label={PRODUCTION_DETAIL_TEXTS.createCampaign}
              fullWidth
              leftIcon={<Megaphone size={18} color={colors.onPrimary} />}
              onPress={() => router.push(companyRoutes.campaignNew(production.id))}
            />
          ) : (
            <View style={[styles.lock, styles.rowTop]}>
              <Clock size={14} color={amber[800]} />
              <AppText variant="caption" style={[styles.flex, { color: amber[800] }]}>
                {PRODUCTION_DETAIL_TEXTS.saleRule}
              </AppText>
            </View>
          )}
        </View>
      </DetailSection>

      <DemandAnalysisSection analysis={demandAnalysis} productName={production.productName} />

      <View style={styles.actions}>
        <Button
          label={PRODUCTION_DETAIL_TEXTS.edit}
          variant="outline"
          fullWidth
          leftIcon={<Pencil size={16} color={gray[700]} />}
          disabled={pending !== null}
          onPress={() => router.push(companyRoutes.productionEdit(production.id))}
        />
        {!archived ? (
          <>
            <Button
              label={PRODUCTION_TEXTS.archive}
              variant="outline"
              fullWidth
              leftIcon={<Archive size={16} color={gray[700]} />}
              disabled={engaged || pending !== null}
              loading={pending === "archive"}
              accessibilityHint={engaged ? PRODUCTION_LOCK_MESSAGES.status : undefined}
              onPress={confirmArchive}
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
          variant="danger"
          fullWidth
          leftIcon={<Trash2 size={16} color={colors.onPrimary} />}
          disabled={pending !== null}
          loading={pending === "delete"}
          onPress={confirmDelete}
        />
      </View>
    </>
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
                {analysis.quantities.map((q) => `${formatQuantity(q.total)} ${q.unitLabel}`).join(" · ")}
              </AppText>
            </View>
            {analysis.regions.map((region) => {
              const share = regionShare(region, analysis);
              const quantity = region.quantities.map((q) => `${formatQuantity(q.total)} ${q.unitLabel}`).join(" · ");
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
    gap: spacing.xs,
    padding: spacing.md,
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
  actions: { gap: spacing.sm },
});
