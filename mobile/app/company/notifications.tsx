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
  Target,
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
  SearchField,
  type EmptyStateProps,
} from "@/components/ui";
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
import { useNotificationInbox } from "@/hooks/useNotificationInbox";
import { formatDateTime } from "@/lib/format";
import type { ResourceState } from "@/lib/resource";
import { resultCount } from "@/lib/resultCount";
import { companyNotificationHref, companyRoutes } from "@/navigation/companyRoutes";
import { PreviewBanner } from "@/preview/PreviewBanner";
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

const NOUN = { one: "notification", many: "notifications", none: "Aucune" } as const;
const ALL_DONE = {
  title: COMPANY_NOTIFICATION_TEXTS.markAllDoneTitle,
  description: COMPANY_NOTIFICATION_TEXTS.markAllDone,
};

type Row =
  | { kind: "group"; id: string; label: string; count: number }
  | { kind: "item"; id: string; notification: ResellerNotification };

/**
 * Notifications de la Société (CompanyNotificationsView du Web) : « Tout marquer comme lu », recherche,
 * catégories avec leurs compteurs dans la barre collante (NAV-06 : légendes des demandes et des
 * commandes dans les pastilles), groupes par date, cartes avec leur action. Mêmes notifications et
 * mêmes règles que pour le revendeur : une notification n'est marquée lue qu'après la réponse
 * favorable du serveur ; les compteurs n'apparaissent qu'après une lecture réussie.
 */
export default function CompanyNotificationsScreen() {
  const router = useRouter();
  const { state, items, reload, markRead, markAllRead, markFollowed, markingId, markingAll } =
    useNotificationInbox(ALL_DONE);
  const [filter, setFilter] = useState<CompanyNotificationFilter>("ALL");
  const [query, setQuery] = useState("");

  const counts = useMemo(() => (items ? countCompanyNotifications(items) : null), [items]);
  const shown = useMemo(
    () =>
      (items ?? []).filter(
        (n) => companyNotificationMatchesFilter(n, filter) && companyNotificationMatchesSearch(n, query)
      ),
    [items, filter, query]
  );
  const rows = useMemo<Row[]>(
    () =>
      groupNotifications(shown, new Date(), COMPANY_NOTIFICATION_GROUP_LABELS).flatMap((g) => [
        { kind: "group" as const, id: `group-${g.id}`, label: g.label, count: g.items.length },
        ...g.items.map((n) => ({ kind: "item" as const, id: n.id, notification: n })),
      ]),
    [shown]
  );

  const follow = useCallback(
    (n: ResellerNotification) => {
      markFollowed(n);
      // Un onglet est rejoint, une fiche est ouverte par-dessus.
      router.navigate(companyNotificationHref(n));
    },
    [markFollowed, router]
  );

  const resetFilters = () => {
    setFilter("ALL");
    setQuery("");
  };

  const filled = counts !== null && counts.ALL > 0;
  const searching = query.trim() !== "";
  const selectedTab = COMPANY_NOTIFICATION_TABS.find((tab) => tab.value === filter);

  const header = (
    <>
      <PreviewBanner />
      <AppText variant="title" accessibilityRole="header">
        Notifications
      </AppText>
      <ExpandableText>{COMPANY_NOTIFICATION_TEXTS.description}</ExpandableText>
      <PushCard place="inbox" />
      {counts && counts.UNREAD > 0 ? (
        <Button
          label={COMPANY_NOTIFICATION_TEXTS.markAll(counts.UNREAD)}
          variant="outline"
          fullWidth
          loading={markingAll}
          loadingLabel="En cours..."
          leftIcon={<CheckCheck size={18} color={forest[700]} />}
          onPress={markAllRead}
        />
      ) : null}
      {filled ? (
        <SearchField
          value={query}
          onChangeText={setQuery}
          placeholder={COMPANY_NOTIFICATION_TEXTS.searchPlaceholder}
          accessibilityLabel="Rechercher une notification"
          returnKeyType="search"
        />
      ) : null}
    </>
  );

  const bar = filled ? (
    <FilterBar<CompanyNotificationFilter>
      label="Catégories de notifications"
      chips={COMPANY_NOTIFICATION_TABS.map((tab) => ({ ...tab, count: counts[tab.value] }))}
      selected={filter}
      onSelect={setFilter}
      active={
        filter === "ALL" || !selectedTab
          ? []
          : [{ key: "category", label: "Catégorie", value: selectedTab.label, onRemove: () => setFilter("ALL") }]
      }
      onReset={resetFilters}
      searching={searching}
      result={resultCount(shown.length, counts.ALL, NOUN)}
    />
  ) : undefined;

  const empty: EmptyStateProps = !filled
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
        actionLabel: COMPANY_NOTIFICATION_TEXTS.resetFilters,
        onAction: resetFilters,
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
            <GroupHeader label={item.label} count={item.count} />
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
        resetKey={`${filter}|${query.trim()}`}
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
  onMarkRead: (notification: ResellerNotification) => void;
  onFollow: (notification: ResellerNotification) => void;
}

/** Toute la carte ouvre la page concernée ; le bouton le dit en toutes lettres. */
const NotificationCard = memo(function NotificationCard({ notification: n, marking, onMarkRead, onFollow }: CardProps) {
  const unread = isUnread(n);
  const tone = TONES[companyNotificationTone(n.type)];
  const Icon = tone.Icon;
  const tag = companyNotificationTag(n.type);
  const action = companyNotificationActionLabel(n.type);
  const date = formatDateTime(n.createdAt, "short");
  return (
    <View style={[styles.card, unread ? [styles.cardUnread, { borderLeftColor: tone.color }] : null]}>
      <PressableScale
        feedback="opacity"
        accessibilityRole="button"
        accessibilityLabel={`${unread ? `${COMPANY_NOTIFICATION_TEXTS.unread}. ` : ""}${tag}. ${n.title}. ${n.message} ${date}`}
        accessibilityHint={action}
        onPress={() => onFollow(n)}
        style={styles.cardBody}
      >
        <View style={[styles.icon, { backgroundColor: tone.bg, borderColor: tone.border }]}>
          <Icon size={20} color={tone.color} />
        </View>
        <View style={styles.flex}>
          <View style={styles.cardHead}>
            <View style={[styles.tag, { backgroundColor: tone.bg }]}>
              <AppText variant="caption" weight="bold" style={[styles.tagText, { color: tone.color }]}>
                {tag}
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
            label={marking ? "En cours..." : COMPANY_NOTIFICATION_TEXTS.markRead}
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
  dot: { width: 6, height: 6, borderRadius: radius.full, backgroundColor: emerald[600] },
  date: { flexDirection: "row", alignItems: "center", gap: spacing.xs, paddingTop: 2 },
  actions: { flexDirection: "row", flexWrap: "wrap", justifyContent: "flex-end", gap: spacing.sm },
});
