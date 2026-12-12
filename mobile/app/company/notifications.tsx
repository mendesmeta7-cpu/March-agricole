import { useCallback, useMemo, useRef, useState } from "react";
import { StyleSheet, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useFocusEffect, useRouter } from "expo-router";
import {
  ArrowRight,
  Bell,
  Calendar,
  CheckCheck,
  CheckCircle2,
  Clock,
  Inbox,
  Megaphone,
  ShoppingBag,
  Target,
  TrendingUp,
  XCircle,
} from "lucide-react-native";

import { ChipTabs } from "@/components/company";
import { AppText, Button, DataList, SearchField, StatusNotice, type EmptyStateProps } from "@/components/ui";
import { haptics } from "@/haptics";
import {
  COMPANY_NOTIFICATION_GROUP_LABELS,
  COMPANY_NOTIFICATION_TABS,
  COMPANY_NOTIFICATION_TEXTS,
  companyNotificationActionLabel,
  companyNotificationMatchesFilter,
  companyNotificationMatchesSearch,
  companyNotificationTag,
  companyNotificationTone,
  countCompanyNotifications,
  type CompanyNotificationFilter,
  type CompanyNotificationTone,
} from "@/domain/companyNotifications";
import { groupNotifications, isUnread, type ResellerNotification } from "@/domain/notifications";
import { useMyNotifications } from "@/hooks/demands";
import { formatDateTime } from "@/lib/format";
import type { ResourceState } from "@/lib/resource";
import { companyNotificationHref, companyRoutes } from "@/navigation/companyRoutes";
import { PreviewBanner } from "@/preview/PreviewBanner";
import type { ServiceError } from "@/services";
import { useServices } from "@/services/useServices";
import { amber, blue, colors, emerald, forest, gray, indigo, radius, rose, spacing } from "@/theme";

/** Couleurs et icône de chaque type (getTypeMeta de CompanyNotificationsView du Web). */
const TONES: Record<CompanyNotificationTone, { bg: string; border: string; color: string; Icon: typeof Bell }> = {
  order: { bg: blue[50], border: blue[200], color: blue[700], Icon: ShoppingBag },
  targeted: { bg: amber[50], border: amber[200], color: amber[700], Icon: Target },
  market: { bg: forest[50], border: forest[200], color: forest[700], Icon: TrendingUp },
  accepted: { bg: emerald[50], border: emerald[200], color: emerald[700], Icon: CheckCircle2 },
  refused: { bg: rose[50], border: rose[200], color: rose[700], Icon: XCircle },
  logistics: { bg: indigo[50], border: indigo[200], color: indigo[800], Icon: Calendar },
  campaign: { bg: amber[50], border: amber[200], color: amber[700], Icon: Megaphone },
  default: { bg: gray[50], border: gray[200], color: gray[700], Icon: Bell },
};

const NETWORK_ERROR: ServiceError = {
  code: "UNKNOWN",
  message: "La requête n'a pas pu aboutir. Vérifiez votre connexion puis réessayez.",
};

type Row =
  | { kind: "group"; id: string; label: string; count: number }
  | { kind: "item"; id: string; notification: ResellerNotification };

/**
 * Notifications de la Société (CompanyNotificationsView du Web) : « Tout marquer comme lu »,
 * onglets avec compteurs (NAV-06 : légendes des demandes et des commandes dans les pastilles),
 * recherche, groupes par date, cartes avec leur action. Mêmes notifications et mêmes règles que
 * pour le revendeur : une notification n'est marquée lue qu'après la réponse favorable du serveur ;
 * les compteurs n'apparaissent qu'après une lecture réussie.
 */
export default function CompanyNotificationsScreen() {
  const router = useRouter();
  const services = useServices();
  const { state, reload } = useMyNotifications();
  const [filter, setFilter] = useState<CompanyNotificationFilter>("ALL");
  const [query, setQuery] = useState("");
  // Lectures confirmées par le serveur depuis la dernière lecture de la liste (id → date).
  const [readNow, setReadNow] = useState<Record<string, string>>({});
  const [markingId, setMarkingId] = useState<string | null>(null);
  const [markingAll, setMarkingAll] = useState(false);
  const [actionError, setActionError] = useState<ServiceError | null>(null);
  const [allDone, setAllDone] = useState(false);

  // Relecture au retour sur l'écran (après avoir suivi une notification).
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

  const read = state.status === "success" ? state.data : null;
  const items = useMemo(
    () => (read ?? []).map((n) => (n.readAt || !readNow[n.id] ? n : { ...n, readAt: readNow[n.id] ?? null })),
    [read, readNow]
  );
  const counts = useMemo(() => countCompanyNotifications(items), [items]);
  const rows = useMemo<Row[]>(() => {
    const groups = groupNotifications(
      items.filter((n) => companyNotificationMatchesFilter(n, filter) && companyNotificationMatchesSearch(n, query)),
      new Date(),
      COMPANY_NOTIFICATION_GROUP_LABELS
    );
    return groups.flatMap((g) => [
      { kind: "group" as const, id: `group-${g.id}`, label: g.label, count: g.items.length },
      ...g.items.map((n) => ({ kind: "item" as const, id: n.id, notification: n })),
    ]);
  }, [items, filter, query]);

  const markRead = async (id: string, quiet = false) => {
    if (!quiet) {
      setMarkingId(id);
      setActionError(null);
      setAllDone(false);
    }
    let result;
    try {
      result = await services.notifications.markRead(id);
    } catch {
      result = null;
    }
    if (!quiet) setMarkingId(null);
    if (result?.ok) {
      // Aucun retour haptique : la carte change d'aspect ; le retour léger reste réservé aux sélections (ADR-075).
      setReadNow((r) => ({ ...r, [id]: new Date().toISOString() }));
      return;
    }
    // En arrière-plan (notification suivie), un échec laisse simplement la notification non lue.
    if (quiet) return;
    haptics.error();
    setActionError(result && !result.ok ? result.error : NETWORK_ERROR);
  };

  const markAll = async () => {
    if (markingAll) return;
    setMarkingAll(true);
    setActionError(null);
    setAllDone(false);
    let result;
    try {
      result = await services.notifications.markAllRead();
    } catch {
      result = null;
    }
    setMarkingAll(false);
    if (result?.ok) {
      const now = new Date().toISOString();
      setReadNow((r) => {
        const next = { ...r };
        for (const n of items) if (isUnread(n)) next[n.id] = now;
        return next;
      });
      setAllDone(true);
      haptics.success();
      return;
    }
    haptics.error();
    setActionError(result && !result.ok ? result.error : NETWORK_ERROR);
  };

  const follow = (n: ResellerNotification) => {
    if (isUnread(n)) void markRead(n.id, true);
    // Un onglet est rejoint, une fiche est ouverte par-dessus.
    router.navigate(companyNotificationHref(n));
  };

  const resetFilters = () => {
    setFilter("ALL");
    setQuery("");
  };

  const header = (
    <View style={styles.header}>
      <PreviewBanner />
      <AppText variant="title" accessibilityRole="header">
        Notifications
      </AppText>
      <AppText variant="small" tone="muted">
        {COMPANY_NOTIFICATION_TEXTS.description}
      </AppText>
      {read && counts.UNREAD > 0 ? (
        <Button
          label={COMPANY_NOTIFICATION_TEXTS.markAll(counts.UNREAD)}
          variant="outline"
          fullWidth
          loading={markingAll}
          loadingLabel="En cours..."
          leftIcon={<CheckCheck size={18} color={forest[700]} />}
          onPress={() => void markAll()}
        />
      ) : null}
      {allDone ? (
        <StatusNotice
          variant="info"
          title={COMPANY_NOTIFICATION_TEXTS.markAllDoneTitle}
          description={COMPANY_NOTIFICATION_TEXTS.markAllDone}
        />
      ) : null}
      {actionError ? (
        <StatusNotice
          variant={actionError.code === "NOT_CONNECTED" ? "notConnected" : "error"}
          title={actionError.code === "NOT_CONNECTED" ? "Action non envoyée" : "Impossible de marquer comme lue"}
          description={actionError.message}
        />
      ) : null}
      {read ? (
        <>
          <ChipTabs<CompanyNotificationFilter>
            label="Catégories de notifications"
            selected={filter}
            onSelect={setFilter}
            tabs={COMPANY_NOTIFICATION_TABS.map((tab) => ({ ...tab, count: counts[tab.value] }))}
          />
          <SearchField
            value={query}
            onChangeText={setQuery}
            placeholder={COMPANY_NOTIFICATION_TEXTS.searchPlaceholder}
            accessibilityLabel="Rechercher une notification"
            returnKeyType="search"
          />
        </>
      ) : null}
    </View>
  );

  const empty: EmptyStateProps =
    items.length === 0
      ? {
          icon: <Inbox size={28} color={forest[700]} />,
          title: COMPANY_NOTIFICATION_TEXTS.emptyTitle,
          description: COMPANY_NOTIFICATION_TEXTS.emptyDescription,
          actionLabel: COMPANY_NOTIFICATION_TEXTS.emptyAction,
          onAction: () => router.navigate(companyRoutes.demands),
        }
      : {
          icon: <Inbox size={28} color={forest[700]} />,
          title:
            filter === "UNREAD" ? COMPANY_NOTIFICATION_TEXTS.unreadEmptyTitle : COMPANY_NOTIFICATION_TEXTS.noResultTitle,
          description:
            filter === "UNREAD"
              ? COMPANY_NOTIFICATION_TEXTS.unreadEmptyDescription
              : COMPANY_NOTIFICATION_TEXTS.noResultDescription,
          ...(filter !== "ALL" || query
            ? { actionLabel: COMPANY_NOTIFICATION_TEXTS.resetFilters, onAction: resetFilters }
            : { actionLabel: COMPANY_NOTIFICATION_TEXTS.emptyAction, onAction: () => router.navigate(companyRoutes.demands) }),
        };

  const listState: ResourceState<Row[]> = state.status === "success" ? { ...state, data: rows } : state;

  return (
    <SafeAreaView edges={["bottom"]} style={styles.fill}>
      <DataList<Row>
        state={listState}
        onReload={reload}
        keyExtractor={(row) => row.id}
        keyboardShouldPersistTaps="handled"
        renderItem={({ item }) =>
          item.kind === "group" ? (
            <GroupHeader label={item.label} count={item.count} />
          ) : (
            <NotificationCard
              notification={item.notification}
              marking={markingId === item.notification.id}
              onMarkRead={() => void markRead(item.notification.id)}
              onFollow={() => follow(item.notification)}
            />
          )
        }
        header={header}
        unavailableTitle="Notifications indisponibles"
        empty={empty}
      />
    </SafeAreaView>
  );
}

function GroupHeader({ label, count }: { label: string; count: number }) {
  return (
    <View style={styles.group} accessible accessibilityRole="header" accessibilityLabel={`${label}, ${count}`}>
      <AppText variant="caption" weight="bold" tone="muted" style={styles.groupLabel}>
        {label}
      </AppText>
      <AppText variant="caption" weight="semibold" tone="muted">
        ({count})
      </AppText>
      <View style={styles.groupRule} />
    </View>
  );
}

interface CardProps {
  notification: ResellerNotification;
  marking: boolean;
  onMarkRead: () => void;
  onFollow: () => void;
}

function NotificationCard({ notification: n, marking, onMarkRead, onFollow }: CardProps) {
  const unread = isUnread(n);
  const tone = TONES[companyNotificationTone(n.type)];
  const Icon = tone.Icon;
  return (
    <View style={[styles.card, unread ? [styles.cardUnread, { borderLeftColor: tone.color }] : null]}>
      <View style={styles.cardBody}>
        <View style={[styles.icon, { backgroundColor: tone.bg, borderColor: tone.border }]}>
          <Icon size={20} color={tone.color} />
        </View>
        <View style={styles.flex}>
          <View style={styles.cardHead}>
            <View style={[styles.tag, { backgroundColor: tone.bg }]}>
              <AppText variant="caption" weight="bold" style={[styles.tagText, { color: tone.color }]}>
                {companyNotificationTag(n.type)}
              </AppText>
            </View>
            {unread ? (
              <View style={styles.unread}>
                <View style={styles.dot} />
                <AppText variant="caption" weight="bold" style={{ color: emerald[800] }}>
                  {COMPANY_NOTIFICATION_TEXTS.unread}
                </AppText>
              </View>
            ) : null}
          </View>
          <AppText variant="small" weight={unread ? "bold" : "semibold"} numberOfLines={2}>
            {n.title}
          </AppText>
          <AppText variant="caption" tone="secondary" numberOfLines={3}>
            {n.message}
          </AppText>
          <View style={styles.date}>
            <Clock size={12} color={gray[400]} />
            <AppText variant="caption" tone="muted">
              {formatDateTime(n.createdAt, "short")}
            </AppText>
          </View>
        </View>
      </View>
      <View style={styles.actions}>
        {unread ? (
          <Button
            label={marking ? "En cours..." : COMPANY_NOTIFICATION_TEXTS.markRead}
            variant="ghost"
            disabled={marking}
            onPress={onMarkRead}
          />
        ) : null}
        <Button
          label={companyNotificationActionLabel(n.type)}
          variant="primary"
          leftIcon={<ArrowRight size={16} color={colors.onPrimary} />}
          onPress={onFollow}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1, backgroundColor: colors.background },
  flex: { flex: 1, gap: 2 },
  header: { gap: spacing.md },
  group: { flexDirection: "row", alignItems: "center", gap: spacing.sm, paddingTop: spacing.xs },
  groupLabel: { textTransform: "uppercase", letterSpacing: 0.8 },
  groupRule: { flex: 1, height: 1, backgroundColor: gray[200] },
  card: {
    gap: spacing.md,
    padding: spacing.md,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: gray[200],
    backgroundColor: gray[50],
  },
  cardUnread: { borderColor: forest[200], borderLeftWidth: 4, backgroundColor: colors.surface },
  cardBody: { flexDirection: "row", alignItems: "flex-start", gap: spacing.md },
  icon: {
    width: 44,
    height: 44,
    borderRadius: radius.lg,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  cardHead: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: spacing.sm },
  tag: { paddingHorizontal: spacing.sm, paddingVertical: 2, borderRadius: radius.full },
  tagText: { textTransform: "uppercase", letterSpacing: 0.5 },
  unread: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: spacing.sm,
    paddingVertical: 2,
    borderRadius: radius.full,
    backgroundColor: emerald[50],
  },
  dot: { width: 6, height: 6, borderRadius: 3, backgroundColor: emerald[600] },
  date: { flexDirection: "row", alignItems: "center", gap: spacing.xs, paddingTop: 2 },
  actions: { flexDirection: "row", flexWrap: "wrap", justifyContent: "flex-end", gap: spacing.sm },
});
