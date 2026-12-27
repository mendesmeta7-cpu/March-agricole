import type { ResellerNotification } from "@/domain/notifications";
import type { Result } from "./result";

/**
 * Notifications de l'utilisateur connecté (lot M5). Modèles côté Web : src/lib/queries/notifications.ts
 * (getUserNotifications) et src/lib/actions/notifications.ts. Voie A (guide §4) : table notifications
 * sous RLS, l'utilisateur ne lit et ne marque que les siennes. Les notifications sont écrites par le
 * serveur ; l'application ne les crée jamais.
 */
export interface NotificationService {
  /** Notifications, des plus récentes aux plus anciennes. */
  listMine(): Promise<Result<ResellerNotification[]>>;
  /** Nombre de notifications non lues (cloche des tableaux de bord). Illisible : erreur, jamais 0. */
  countUnread(): Promise<Result<number>>;
  /** Marque une notification comme lue (`read_at`). */
  markRead(notificationId: string): Promise<Result<void>>;
  /** Marque comme lues toutes les notifications non lues. */
  markAllRead(): Promise<Result<void>>;
}
