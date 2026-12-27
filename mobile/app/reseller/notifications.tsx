import { memo, useCallback, useMemo, useState } from "react";
import { StyleSheet, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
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
  TimerOff,
  TrendingUp,
  XCircle,
} from "lucide-react-native";

import { PushCard } from "@/components/account/PushCard";
import {
  AppText,
  Button,
  DataList,
  ExpandableText,
  FilterBar,
  PressableScale,
  type EmptyStateProps,
} from "@/components/ui";
import {
  NOTIFICATION_FILTER_LABELS,
  NOTIFICATION_TEXTS,
  countNotifications,
  groupNotifications,
  isUnread,
  notificationActionLabel,
  notificationMatchesFilter,
  notificationTag,
  notificationTone,
  unreadBadgeLabel,
  type NotificationFilter,
  type NotificationTone,
  type ResellerNotification,
} from "@/domain/notifications";
import { useNotificationInbox } from "@/hooks/useNotificationInbox";
import { formatDateTime } from "@/lib/format";
import type { ResourceState } from "@/lib/resource";
import { resultCount } from "@/lib/resultCount";
import { notificationHref, resellerRoutes } from "@/navigation/resellerRoutes";
import { PreviewBanner } from "@/preview/PreviewBanner";
import { amber, blue, colors, emerald, gray, indigo, radius, rose, spacing } from "@/theme";

/** Couleurs et icône de chaque type (getTypeMeta du Web). */
const TONES: Record<NotificationTone, { bg: string; border: string; color: string; Icon: typeof Bell }> = {
  proposal: { bg: emerald[50], border: emerald[200], color: emerald[700], Icon: TrendingUp },
  accepted: { bg: emerald[50], border: emerald[200], color: emerald[700], Icon: CheckCircle2 },
  refused: { bg: rose[50], border: rose[200], color: rose[700], Icon: XCircle },
  campaign: { bg: amber[50], border: amber[200], color: amber[700], Icon: Megaphone },
  order: { bg: blue[50], border: blue[200], color: blue[700], Icon: ShoppingBag },
  delivered: { bg: emerald[50], border: emerald[200], color: emerald[700], Icon: CheckCircle2 },
  logistics: { bg: indigo[50], border: indigo[200], color: indigo[800], Icon: Calendar },
  closed: { bg: amber[50], border: amber[200], color: amber[700], Icon: TimerOff },
  default: { bg: gray[50], border: gray[200], color: gray[700], Icon: Bell },
};

const NOUN = { one: "notification", many: "notifications", none: "Aucune" } as const;
const ALL_DONE = { title: "Tout est à jour", description: NOTIFICATION_TEXTS.markAllDone };

type Row = { kind: "group"; id: string; label: string } | { kind: "item"; id: string; notification: ResellerNotification };

/**
 * Notifications du revendeur (ResellerNotificationsView du Web) : pastille des non lues, « Tout
 * marquer comme lu », catégories avec leurs compteurs dans la barre collante, groupes par date, cartes
 * avec leur action. Une notification n'est marquée lue qu'après la réponse favorable du serveur ; les
 * compteurs n'apparaissent qu'après une lecture réussie.
 */
export default function ResellerNotificationsScreen() {
  const router = useRouter();
  const { state, items, reload, markRead, markAllRead, markFollowed, markingId, markingAll } =
    useNotificationInbox(ALL_DONE);
  const [filter, setFilter] = useState<NotificationFilter>("ALL");

  const stats = useMemo(() => (items ? countNotifications(items) : null), [items]);
  const shown = useMemo(() => (items ?? []).filter((n) => notificationMatchesFilter(n, filter)), [items, filter]);
  const rows = useMemo<Row[]>(
    () =>
      groupNotifications(shown, new Date()).flatMap((g) => [
        { kind: "group" as const, id: `group-${g.id}`, label: g.label },
        ...g.items.map((n) => ({ kind: "item" as const, id: n.id, notification: n })),
      ]),
    [shown]
  );

  const follow = useCallback(
    (n: ResellerNotification) => {
      markFollowed(n);
      // Comme les liens de bannière : un onglet est rejoint, une fiche est ouverte par-dessus.
      router.navigate(notificationHref(n));
    },
    [markFollowed, router]
  );

  const header = (
    <>
      <PreviewBanner />
      <View style={styles.titleRow}>
        <AppText variant="title" accessibilityRole="header">
          Notifications
        </AppText>
        {stats ? <UnreadBadge unread={stats.unread} /> : null}
      </View>
      <ExpandableText>{NOTIFICATION_TEXTS.description}</ExpandableText>
      <PushCard place="inbox" />
      {stats && stats.unread > 0 ? (
        <Button
          label={`Tout marquer comme lu (${stats.unread})`}
          variant="outline"
          fullWidth
          loading={markingAll}
          loadingLabel="En cours..."
          leftIcon={<CheckCheck size={18} color={emerald[600]} />}
          onPress={markAllRead}
        />
      ) : null}
    </>
  );

  const bar =
    stats && stats.total > 0 ? (
      <FilterBar<NotificationFilter>
        label="Catégories de notifications"
        chips={[
          { value: "ALL", label: NOTIFICATION_FILTER_LABELS.ALL, count: stats.total },
          { value: "UNREAD", label: NOTIFICATION_FILTER_LABELS.UNREAD, count: stats.unread },
          { value: "DEMANDS", label: NOTIFICATION_FILTER_LABELS.DEMANDS, count: stats.demands },
          { value: "CAMPAIGNS", label: NOTIFICATION_FILTER_LABELS.CAMPAIGNS, count: stats.campaigns },
          { value: "ORDERS", label: NOTIFICATION_FILTER_LABELS.ORDERS, count: stats.orders },
        ]}
        selected={filter}
        onSelect={setFilter}
        active={
          filter === "ALL"
            ? []
            : [
                {
                  key: "category",
                  label: "Catégorie",
                  value: NOTIFICATION_FILTER_LABELS[filter],
                  onRemove: () => setFilter("ALL"),
                },
              ]
        }
        onReset={() => setFilter("ALL")}
        result={resultCount(shown.length, stats.total, NOUN)}
      />
    ) : undefined;

  const empty: EmptyStateProps =
    stats && stats.total > 0
      ? {
          icon: <Inbox size={28} color={gray[400]} />,
          title: filter === "UNREAD" ? NOTIFICATION_TEXTS.allReadTitle : NOTIFICATION_TEXTS.emptyCategoryTitle,
          description:
            filter === "UNREAD" ? NOTIFICATION_TEXTS.allReadDescription : NOTIFICATION_TEXTS.emptyCategoryDescription,
          actionLabel: NOTIFICATION_TEXTS.showAll,
          onAction: () => setFilter("ALL"),
        }
      : {
          icon: <Bell size={28} color={gray[400]} />,
          title: NOTIFICATION_TEXTS.emptyTitle,
          description: NOTIFICATION_TEXTS.emptyDescription,
          actionLabel: NOTIFICATION_TEXTS.emptyAction,
          onAction: () => router.navigate(resellerRoutes.dashboard),
        };

  const listState: ResourceState<Row[]> = state.status === "success" ? { ...state, data: rows } : state;

  return (
    <SafeAreaView edges={["bottom"]} style={styles.fill}>
      <DataList<Row>
        state={listState}
        onReload={reload}
        keyExtractor={(row) => row.id}
        renderItem={({ item }) =>
          item.kind === "group" ? (
            <GroupHeader label={item.label} />
          ) : (
            <NotificationCard
              notification={item.notification}
              marking={markingId === item.notification.id}
              onMarkRead={markRead}
              onFollow={follow}
            />
          )
        }
        header={header}
        bar={bar}
        resetKey={filter}
        unavailableTitle="Notifications indisponibles"
        empty={empty}
      />
    </SafeAreaView>
  );
}

function UnreadBadge({ unread }: { unread: number }) {
  const active = unread > 0;
  return (
    <View style={[styles.badge, { backgroundColor: active ? emerald[50] : gray[100] }]}>
      {active ? <View style={styles.dot} /> : <CheckCircle2 size={13} color={emerald[600]} />}
      <AppText variant="caption" weight="bold" style={{ color: active ? emerald[800] : gray[600] }}>
        {unreadBadgeLabel(unread)}
      </AppText>
    </View>
  );
}

function GroupHeader({ label }: { label: string }) {
  return (
    <View style={styles.group} accessibilityRole="header">
      <AppText variant="caption" weight="bold" tone="muted" style={styles.groupLabel}>
        {label}
      </AppText>
      <View style={styles.groupRule} />
    </View>
  );
}

interface CardProps {
  notification: ResellerNotification;
  marking: boolean;
  onMarkRead: (notification: ResellerNotification) => void;
  onFollow: (notification: ResellerNotification) => void;
}

/** Toute la carte ouvre la page concernée ; le bouton le dit en toutes lettres. */
const NotificationCard = memo(function NotificationCard({ notification: n, marking, onMarkRead, onFollow }: CardProps) {
  const unread = isUnread(n);
  const tone = TONES[notificationTone(n.type)];
  const Icon = tone.Icon;
  const tag = notificationTag(n.type);
  const action = notificationActionLabel(n.type);
  const date = formatDateTime(n.createdAt, "short");
  return (
    <View style={[styles.card, unread ? styles.cardUnread : null]}>
      <PressableScale
        feedback="opacity"
        accessibilityRole="button"
        accessibilityLabel={`${unread ? "Non lue. " : ""}${tag}. ${n.title}. ${n.message} ${date}`}
        accessibilityHint={action}
        onPress={() => onFollow(n)}
        style={styles.cardBody}
      >
        <View style={[styles.icon, { backgroundColor: tone.bg, borderColor: tone.border }]}>
          <Icon size={20} color={tone.color} />
        </View>
        <View style={styles.flex}>
          <View style={styles.cardHead}>
            <View style={styles.tag}>
              <AppText variant="caption" weight="bold" style={styles.tagText}>
                {tag}
              </AppText>
            </View>
            {unread ? <View style={styles.dot} /> : null}
          </View>
          <AppText variant="small" weight={unread ? "bold" : "semibold"}>
            {n.title}
          </AppText>
          <AppText variant="caption" tone="secondary">
            {n.message}
          </AppText>
          <View style={styles.date}>
            <Clock size={12} color={gray[400]} />
            <AppText variant="caption" tone="muted">
              {date}
            </AppText>
          </View>
        </View>
      </PressableScale>
      <View style={styles.actions}>
        {unread ? (
          <Button
            label={marking ? "En cours..." : NOTIFICATION_TEXTS.markRead}
            variant="ghost"
            disabled={marking}
            onPress={() => onMarkRead(n)}
          />
        ) : null}
        <Button
          label={action}
          variant="primary"
          leftIcon={<ArrowRight size={16} color={colors.onPrimary} />}
          onPress={() => onFollow(n)}
        />
      </View>
    </View>
  );
});

const styles = StyleSheet.create({
  fill: { flex: 1, backgroundColor: colors.background },
  flex: { flex: 1, gap: 2 },
  titleRow: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: spacing.sm },
  badge: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.xs,
    paddingHorizontal: spacing.sm + 2,
    paddingVertical: 4,
    borderRadius: radius.full,
  },
  dot: { width: 8, height: 8, borderRadius: radius.full, backgroundColor: emerald[600] },
  group: { flexDirection: "row", alignItems: "center", gap: spacing.sm, paddingTop: spacing.xs },
  groupLabel: { textTransform: "uppercase", letterSpacing: 0.8 },
  groupRule: { flex: 1, height: 1, backgroundColor: gray[200] },
  card: {
    gap: spacing.md,
    padding: spacing.md,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: gray[200],
    backgroundColor: colors.surface,
  },
  cardUnread: { borderColor: emerald[200], borderLeftWidth: 4, borderLeftColor: emerald[600], backgroundColor: emerald[50] },
  cardBody: { flexDirection: "row", alignItems: "flex-start", gap: spacing.md },
  icon: {
    width: 44,
    height: 44,
    borderRadius: radius.lg,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  cardHead: { flexDirection: "row", alignItems: "center", gap: spacing.sm },
  tag: { paddingHorizontal: spacing.sm, paddingVertical: 2, borderRadius: radius.sm, backgroundColor: gray[100] },
  tagText: { color: gray[600], textTransform: "uppercase", letterSpacing: 0.5 },
  date: { flexDirection: "row", alignItems: "center", gap: spacing.xs, paddingTop: 2 },
  actions: { flexDirection: "row", flexWrap: "wrap", justifyContent: "flex-end", gap: spacing.sm },
});
