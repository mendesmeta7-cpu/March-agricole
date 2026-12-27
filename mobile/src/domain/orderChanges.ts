/**
 * Changements des commandes du revendeur (ADR-111) : pastille de l'onglet « Commandes » et repère
 * « Nouveau » dans la liste. Aucun événement n'est inventé : une commande a changé quand
 * - son statut enregistré par le serveur (`orders.status`) est plus avancé que le dernier vu ici ;
 * - ou une notification de commande écrite par le serveur n'est pas lue (date d'arrivée, offre fermée,
 *   livraison), celles de l'onglet « Commandes » de la page des notifications.
 * Une commande compte une fois, quel que soit le nombre de ses changements.
 *
 * Radiza n'écrit aucune notification pour la confirmation, la préparation, la mise à disposition et
 * l'annulation : seul le statut les enregistre. D'où la mémoire des statuts vus, propre au compte et au
 * téléphone. Rien n'est écrit sur le serveur, et les notifications gardent leur état « non lue ».
 *
 * Module pur : testé par tests/order-changes.test.mjs.
 */
import { notificationTag } from "./notifications";
import { statusLabel, type OrderStatus } from "./status";

/** Commande du revendeur, réduite à ce qui permet de voir un changement. */
export interface OrderState {
  id: string;
  status: OrderStatus;
  createdAt: string;
}

/** Notification de commande, lue ou non. */
export interface OrderNotice {
  id: string;
  type: string;
  orderId: string;
  read: boolean;
}

/** Ce que le serveur a enregistré, relu à chaque actualisation. */
export interface OrderNews {
  orders: readonly OrderState[];
  notices: readonly OrderNotice[];
}

/** Ce qui a déjà été vu sur ce téléphone. */
export interface SeenOrders {
  /** Date de la commande la plus récente déjà connue. */
  until: string;
  /** Dernier statut vu des commandes en cours, ou terminées sans que la fin ait été vue. */
  status: Readonly<Record<string, OrderStatus>>;
  /** Notifications vues sur leur commande, encore « non lues » sur la page des notifications. */
  notices: readonly string[];
}

export interface OrderChange {
  orderId: string;
  /** Nouveau statut, ou `null` si seule une notification est nouvelle. */
  status: OrderStatus | null;
  /** Types des notifications nouvelles. */
  notices: readonly string[];
}

/** Une commande n'avance que dans ce sens (update_order_status, confirm_order_delivery, annulation). */
const RANK: Record<OrderStatus, number> = { pending: 0, confirmed: 1, preparing: 2, ready: 3, delivered: 4, cancelled: 4 };
const isAhead = (status: OrderStatus, than: OrderStatus) => RANK[status] > RANK[than];
const isClosed = (status: OrderStatus) => status === "delivered" || status === "cancelled";

/**
 * Statut de référence : le dernier vu. Sans trace, une commande plus récente que la dernière connue part de
 * « en attente », où toute commande commence ; une plus ancienne était terminée et déjà vue.
 */
function lastSeen(order: OrderState, seen: SeenOrders): OrderStatus {
  return seen.status[order.id] ?? (order.createdAt > seen.until ? "pending" : order.status);
}

const latest = (news: OrderNews, floor: string) =>
  news.orders.reduce((max, order) => (order.createdAt > max ? order.createdAt : max), floor);

/** Commandes qui ont changé, dans l'ordre de lecture. */
export function orderChanges(news: OrderNews, seen: SeenOrders): OrderChange[] {
  return news.orders.flatMap((order) => {
    const own = news.notices.filter((notice) => notice.orderId === order.id);
    const notices = own.filter((notice) => !notice.read && !seen.notices.includes(notice.id)).map((notice) => notice.type);
    // Livraison déjà lue sur la page des notifications, ici ou sur le Web : elle n'est plus nouvelle.
    const deliveryRead = order.status === "delivered" && own.some((n) => n.type === "COMMANDE_LIVREE" && n.read);
    const status = !deliveryRead && isAhead(order.status, lastSeen(order, seen)) ? order.status : null;
    return status || notices.length > 0 ? [{ orderId: order.id, status, notices }] : [];
  });
}

/**
 * Mémoire à jour après une lecture. Première utilisation sur ce téléphone (`null`) : l'état présent sert de
 * départ, sans annoncer comme nouveaux des changements anciens.
 */
export function rememberOrders(seen: SeenOrders | null, news: OrderNews): SeenOrders {
  const before = seen ?? { until: latest(news, ""), status: {}, notices: [] };
  const status: Record<string, OrderStatus> = { ...before.status };
  for (const order of news.orders) {
    const reference = lastSeen(order, before);
    if (isClosed(order.status) && !isAhead(order.status, reference)) delete status[order.id];
    else status[order.id] = reference;
  }
  const unread = new Set(news.notices.filter((notice) => !notice.read).map((notice) => notice.id));
  return { until: latest(news, before.until), status, notices: before.notices.filter((id) => unread.has(id)) };
}

/** Commande affichée avec ce statut : ses changements sont vus. Une lecture en retard ne fait rien reculer. */
export function seeOrder(seen: SeenOrders, news: OrderNews, orderId: string, status: OrderStatus): SeenOrders {
  const order = news.orders.find((o) => o.id === orderId);
  const reference = order ? lastSeen(order, seen) : (seen.status[orderId] ?? "pending");
  const own = news.notices.filter((notice) => notice.orderId === orderId && !notice.read).map((notice) => notice.id);
  return {
    ...seen,
    status: { ...seen.status, [orderId]: isAhead(status, reference) ? status : reference },
    notices: [...new Set([...seen.notices, ...own])],
  };
}

/** « Tout marquer comme vu ». */
export function seeAllOrders(seen: SeenOrders, news: OrderNews): SeenOrders {
  return news.orders.reduce((all, order) => seeOrder(all, news, order.id, order.status), seen);
}

/** Deux lectures disent-elles la même chose ? Sinon, les écrans ouverts sont relus. */
export function sameNews(a: OrderNews, b: OrderNews): boolean {
  const facts = (news: OrderNews) =>
    JSON.stringify([news.orders.map((o) => [o.id, o.status]), news.notices.map((n) => n.id)]);
  return facts(a) === facts(b);
}

/** Mémoire relue sur le téléphone ; `null` si elle est absente ou illisible. */
export function parseSeenOrders(raw: string | null): SeenOrders | null {
  if (!raw) return null;
  try {
    const value: unknown = JSON.parse(raw);
    if (value === null || typeof value !== "object") return null;
    const { until, status, notices } = value as Partial<Record<keyof SeenOrders, unknown>>;
    if (typeof until !== "string" || status === null || typeof status !== "object" || !Array.isArray(notices)) return null;
    const known = Object.entries(status as Record<string, unknown>).filter(
      (entry): entry is [string, OrderStatus] => Object.prototype.hasOwnProperty.call(RANK, String(entry[1]))
    );
    return { until, status: Object.fromEntries(known), notices: notices.filter((id): id is string => typeof id === "string") };
  } catch {
    return null;
  }
}

// ─── Textes ───────────────────────────────────────────────────────────────────

const NOTICE_TEXTS: Record<string, string> = {
  COMMANDE_LIVREE: statusLabel("order", "delivered"),
  DATE_ARRIVEE_MODIFIEE: "Date d'arrivée modifiée",
  DESTINATION_FERMEE: "Offre fermée aux nouvelles commandes",
};

/** « Confirmée par la société • Date d'arrivée modifiée » : libellés des statuts du Web. */
export function orderChangeText(change: OrderChange): string {
  const status = change.status ? [statusLabel("order", change.status)] : [];
  const notices = change.notices.map((type) => NOTICE_TEXTS[type] ?? notificationTag(type));
  return [...new Set([...status, ...notices])].join(" • ");
}

/** « 2 commandes ont changé ». */
export function orderChangesTitle(count: number): string {
  return count > 1 ? `${count} commandes ont changé` : `${count} commande a changé`;
}

/** Onglet lu à voix haute, avec sa pastille. */
export function ordersTabLabel(count: number | null | undefined): string {
  if (count === null) return "Commandes, changements indisponibles";
  return count ? `Commandes, ${orderChangesTitle(count)}` : "Commandes";
}
