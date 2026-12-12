import { useCallback, useMemo, useRef, useState, type ReactNode } from "react";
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
  TrendingUp,
  XCircle,
} from "lucide-react-native";

import { ChipTabs } from "@/components/company";
import { AppText, Button, DataList, StatusNotice, type EmptyStateProps } from "@/components/ui";
import { haptics } from "@/haptics";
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
import { useMyNotifications } from "@/hooks/demands";
import { formatDateTime } from "@/lib/format";
import type { ResourceState } from "@/lib/resource";
import { notificationHref, resellerRoutes } from "@/navigation/resellerRoutes";
import { PreviewBanner } from "@/preview/PreviewBanner";
import type { ServiceError } from "@/services";
import { useServices } from "@/services/useServices";
import { amber, blue, colors, earth, emerald, gray, indigo, radius, rose, spacing } from "@/theme";

const FILTERS: readonly NotificationFilter[] = ["ALL", "UNREAD", "DEMANDS", "CAMPAIGNS", "ORDERS"];

/** Couleurs et icône de chaque type (getTypeMeta du Web). */
const TONES: Record<NotificationTone, { bg: string; border: string; color: string; Icon: typeof Bell }> = {
  proposal: { bg: emerald[50], border: emerald[200], color: emerald[700], Icon: TrendingUp },
  accepted: { bg: emerald[50], border: emerald[200], color: emerald[700], Icon: CheckCircle2 },
  refused: { bg: rose[50], border: rose[200], color: rose[700], Icon: XCircle },
  campaign: { bg: amber[50], border: amber[200], color: amber[700], Icon: Megaphone },
  order: { bg: blue[50], border: blue[200], color: blue[700], Icon: ShoppingBag },
  logistics: { bg: indigo[50], border: indigo[200], color: indigo[800], Icon: Calendar },
  default: { bg: gray[50], border: gray[200], color: gray[700], Icon: Bell },
};

type Row = { kind: "group"; id: string; label: string } | { kind: "item"; id: string; notification: ResellerNotification };

/**
 * Notifications du revendeur (ResellerNotificationsView du Web) : pastille des non lues, « Tout
 * marquer comme lu », compteurs, onglets, groupes par date, cartes avec leur action. Une
 * notification n'est marquée lue qu'après la réponse favorable du serveur ; les compteurs
 * n'apparaissent qu'après une lecture réussie.
 */
export default function ResellerNotificationsScreen() {
  const router = useRouter();
  const services = useServices();
  const { state, reload } = useMyNotifications();
  const [filter, setFilter] = useState<NotificationFilter>("ALL");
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
  const stats = useMemo(() => countNotifications(items), [items]);
  const rows = useMemo<Row[]>(() => {
    const groups = groupNotifications(
      items.filter((n) => notificationMatchesFilter(n, filter)),
      new Date()
    );
    return groups.flatMap((g) => [
      { kind: "group" as const, id: `group-${g.id}`, label: g.label },
      ...g.items.map((n) => ({ kind: "item" as const, id: n.id, notification: n })),
    ]);
  }, [items, filter]);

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
    setActionError(
      result && !result.ok
        ? result.error
        : { code: "UNKNOWN", message: "La requête n'a pas pu aboutir. Vérifiez votre connexion puis réessayez." }
    );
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
    setActionError(
      result && !result.ok
        ? result.error
        : { code: "UNKNOWN", message: "La requête n'a pas pu aboutir. Vérifiez votre connexion puis réessayez." }
    );
  };

  const follow = (n: ResellerNotification) => {
    if (isUnread(n)) void markRead(n.id, true);
    // Comme les liens de bannière : un onglet est rejoint, une fiche est ouverte par-dessus.
    router.navigate(notificationHref(n));
  };

  const header = (
    <View style={styles.header}>
      <PreviewBanner />
      <View style={styles.titleRow}>
        <AppText variant="title" accessibilityRole="header">
          Notifications
        </AppText>
        {read ? <UnreadBadge unread={stats.unread} /> : null}
      </View>
      <AppText variant="small" tone="muted">
        {NOTIFICATION_TEXTS.description}
      </AppText>
      {read && stats.unread > 0 ? (
        <Button
          label={`Tout marquer comme lu (${stats.unread})`}
          variant="outline"
          fullWidth
          loading={markingAll}
          loadingLabel="En cours..."
          leftIcon={<CheckCheck size={18} color={emerald[600]} />}
          onPress={() => void markAll()}
        />
      ) : null}
      {allDone ? (
        <StatusNotice variant="info" title="Tout est à jour" description={NOTIFICATION_TEXTS.markAllDone} />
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
          <View style={styles.stats}>
            <Stat label="Total alertes" value={stats.total} icon={<Bell size={16} color={earth[800]} />} />
            <Stat label="Non lues" value={stats.unread} icon={<Clock size={16} color={emerald[700]} />} />
            <Stat label="Campagnes annoncées" value={stats.campaigns} icon={<Megaphone size={16} color={amber[700]} />} />
            <Stat label="Commandes" value={stats.orders} icon={<ShoppingBag size={16} color={blue[700]} />} />
          </View>
          <ChipTabs<NotificationFilter>
            label="Catégories de notifications"
            selected={filter}
            onSelect={setFilter}
            tabs={FILTERS.map((value) => ({
              value,
              label: NOTIFICATION_FILTER_LABELS[value],
              count:
                value === "ALL"
                  ? stats.total
                  : value === "UNREAD"
                    ? stats.unread
                    : value === "DEMANDS"
                      ? stats.demands
                      : value === "CAMPAIGNS"
                        ? stats.campaigns
                        : stats.orders,
            }))}
          />
        </>
      ) : null}
    </View>
  );

  const empty: EmptyStateProps =
    items.length === 0
      ? {
          icon: <Bell size={28} color={gray[400]} />,
          title: NOTIFICATION_TEXTS.emptyTitle,
          description: NOTIFICATION_TEXTS.emptyDescription,
          actionLabel: NOTIFICATION_TEXTS.emptyAction,
          onAction: () => router.navigate(resellerRoutes.dashboard),
        }
      : {
          icon: <Inbox size={28} color={gray[400]} />,
          title: filter === "UNREAD" ? NOTIFICATION_TEXTS.allReadTitle : NOTIFICATION_TEXTS.emptyCategoryTitle,
          description:
            filter === "UNREAD" ? NOTIFICATION_TEXTS.allReadDescription : NOTIFICATION_TEXTS.emptyCategoryDescription,
          actionLabel: NOTIFICATION_TEXTS.showAll,
          onAction: () => setFilter("ALL"),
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
  onMarkRead: () => void;
  onFollow: () => void;
}

function NotificationCard({ notification: n, marking, onMarkRead, onFollow }: CardProps) {
  const unread = isUnread(n);
  const tone = TONES[notificationTone(n.type)];
  const Icon = tone.Icon;
  return (
    <View style={[styles.card, unread ? styles.cardUnread : null]}>
      <View style={styles.cardBody}>
        <View style={[styles.icon, { backgroundColor: tone.bg, borderColor: tone.border }]}>
          <Icon size={20} color={tone.color} />
        </View>
        <View style={styles.flex}>
          <View style={styles.cardHead}>
            <View style={styles.tag}>
              <AppText variant="caption" weight="bold" style={styles.tagText}>
                {notificationTag(n.type)}
              </AppText>
            </View>
            {unread ? <View style={styles.dot} accessible accessibilityLabel="Non lue" /> : null}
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
              {formatDateTime(n.createdAt, "short")}
            </AppText>
          </View>
        </View>
      </View>
      <View style={styles.actions}>
        {unread ? (
          <Button
            label={marking ? "En cours..." : NOTIFICATION_TEXTS.markRead}
            variant="ghost"
            disabled={marking}
            onPress={onMarkRead}
          />
        ) : null}
        <Button
          label={notificationActionLabel(n.type)}
          variant="primary"
          leftIcon={<ArrowRight size={16} color={colors.onPrimary} />}
          onPress={onFollow}
        />
      </View>
    </View>
  );
}

function Stat({ label, value, icon }: { label: string; value: number; icon: ReactNode }) {
  return (
    <View accessible accessibilityLabel={`${label} : ${value}`} style={styles.stat}>
      {icon}
      <View style={styles.flex}>
        <AppText variant="caption" tone="muted" numberOfLines={1}>
          {label}
        </AppText>
        <AppText variant="lead" weight="bold" style={{ fontVariant: ["tabular-nums"] }}>
          {value}
        </AppText>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1, backgroundColor: colors.background },
  flex: { flex: 1, gap: 2 },
  header: { gap: spacing.md },
  titleRow: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: spacing.sm },
  badge: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.xs,
    paddingHorizontal: spacing.sm + 2,
    paddingVertical: 4,
    borderRadius: radius.full,
  },
  dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: emerald[600] },
  stats: { flexDirection: "row", flexWrap: "wrap", gap: spacing.sm },
  stat: {
    flexGrow: 1,
    flexBasis: "45%",
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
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
