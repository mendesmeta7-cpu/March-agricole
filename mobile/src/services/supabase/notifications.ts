/**
 * `NotificationService` sur Supabase : mêmes requêtes que le Web (src/lib/queries/notifications.ts,
 * getUserNotifications ; src/lib/actions/notifications.ts, markNotificationAsReadAction et
 * markAllNotificationsAsReadAction), pour la Société comme pour le Revendeur.
 *
 * Droits vérifiés au relevé de production du 2026-12-03 (02 et 01), identiques au dépôt (migration 030) :
 * `authenticated` lit la table et ne peut modifier que `read_at` (GRANT UPDATE (read_at)) ; lecture et
 * mise à jour limitées par `auth.uid() = user_id`. L'application ne crée jamais de notification.
 *
 * Colonnes explicites ; `user_id` sert de filtre, comme sur le Web, et n'est jamais lu.
 */
import type { ResellerNotification } from "@/domain/notifications";
import { fail, ok, type NotificationService, type Result } from "../contracts";
import type { DbClient, DbQuery } from "./client";
import { UNAUTHENTICATED_MESSAGE, failFrom, fromThrown } from "./errors";

const COLUMNS = "id, type, title, message, related_entity_type, related_entity_id, action_url, read_at, created_at";

export const NOTIFICATIONS_LOAD_FAILED_MESSAGE = "Impossible de charger vos notifications.";
/** Messages du Web (src/lib/actions/notifications.ts). */
export const NOTIFICATION_UPDATE_FAILED_MESSAGE = "La mise à jour de la notification a échoué. Veuillez réessayer.";
export const NOTIFICATIONS_UPDATE_FAILED_MESSAGE = "La mise à jour des notifications a échoué. Veuillez réessayer.";

type Row = Record<string, unknown>;

function str(row: Row, key: string): string | null {
  const v = row[key];
  return typeof v === "string" && v ? v : null;
}

/** Ligne complète seulement (colonnes NOT NULL de la table) : une ligne incomplète n'est pas affichée. */
function toNotification(row: Row): ResellerNotification | null {
  const id = str(row, "id"), type = str(row, "type"), title = str(row, "title"), createdAt = str(row, "created_at");
  const message = typeof row.message === "string" ? row.message : null;
  if (!id || !type || !title || message === null || !createdAt) return null;
  return {
    id,
    type,
    title,
    message,
    relatedEntityType: str(row, "related_entity_type"),
    relatedEntityId: str(row, "related_entity_id"),
    actionUrl: str(row, "action_url"),
    readAt: str(row, "read_at"),
    createdAt,
  };
}

export interface SupabaseNotificationOptions {
  /** Horloge (tests) ; par défaut l'heure de l'appareil, comme l'heure du serveur Web. */
  now?: () => Date;
}

export function createSupabaseNotificationService(
  db: DbClient,
  options: SupabaseNotificationOptions = {}
): NotificationService {
  const now = options.now ?? (() => new Date());

  /** Identifiant de l'utilisateur de la session locale (sans réseau) ; la RLS reste la garantie. */
  async function currentUserId(fallback: string): Promise<Result<string>> {
    try {
      const { data, error } = await db.auth.getSession();
      if (error) return failFrom(error, fallback);
      const id = data.session?.user.id;
      return id ? ok(id) : fail("UNAUTHENTICATED", UNAUTHENTICATED_MESSAGE);
    } catch (thrown) {
      return failFrom(fromThrown(thrown), fallback);
    }
  }

  async function run(query: () => DbQuery, fallback: string): Promise<Result<void>> {
    try {
      const { error } = await query();
      return error ? failFrom(error, fallback) : ok(undefined);
    } catch (thrown) {
      return failFrom(fromThrown(thrown), fallback);
    }
  }

  return {
    async listMine() {
      const user = await currentUserId(NOTIFICATIONS_LOAD_FAILED_MESSAGE);
      if (!user.ok) return user;
      try {
        const { data, error } = await db
          .from("notifications")
          .select(COLUMNS)
          .eq("user_id", user.data)
          .order("created_at", { ascending: false });
        if (error) return failFrom(error, NOTIFICATIONS_LOAD_FAILED_MESSAGE);
        const rows = Array.isArray(data) ? (data as Row[]) : [];
        return ok(rows.map(toNotification).filter((n): n is ResellerNotification => n !== null));
      } catch (thrown) {
        return failFrom(fromThrown(thrown), NOTIFICATIONS_LOAD_FAILED_MESSAGE);
      }
    },

    /** Décompte seul (aucune ligne lue), comme unreadCount du Web (src/lib/queries/notifications.ts). */
    async countUnread() {
      const user = await currentUserId(NOTIFICATIONS_LOAD_FAILED_MESSAGE);
      if (!user.ok) return user;
      try {
        const { error, count } = await db
          .from("notifications")
          .select("id", { count: "exact", head: true })
          .eq("user_id", user.data)
          .is("read_at", null);
        if (error) return failFrom(error, NOTIFICATIONS_LOAD_FAILED_MESSAGE);
        return typeof count === "number" ? ok(count) : fail("UNKNOWN", NOTIFICATIONS_LOAD_FAILED_MESSAGE);
      } catch (thrown) {
        return failFrom(fromThrown(thrown), NOTIFICATIONS_LOAD_FAILED_MESSAGE);
      }
    },

    async markRead(notificationId) {
      if (!notificationId) return fail("VALIDATION", NOTIFICATION_UPDATE_FAILED_MESSAGE);
      const user = await currentUserId(NOTIFICATION_UPDATE_FAILED_MESSAGE);
      if (!user.ok) return user;
      return run(
        () =>
          db
            .from("notifications")
            .update({ read_at: now().toISOString() })
            .eq("id", notificationId)
            .eq("user_id", user.data),
        NOTIFICATION_UPDATE_FAILED_MESSAGE
      );
    },

    async markAllRead() {
      const user = await currentUserId(NOTIFICATIONS_UPDATE_FAILED_MESSAGE);
      if (!user.ok) return user;
      return run(
        () =>
          db
            .from("notifications")
            .update({ read_at: now().toISOString() })
            .eq("user_id", user.data)
            .is("read_at", null),
        NOTIFICATIONS_UPDATE_FAILED_MESSAGE
      );
    },
  };
}
