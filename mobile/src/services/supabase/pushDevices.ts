/**
 * `PushDeviceService` sur Supabase (ADR-110) : deux fonctions de la migration 055, seul accès à la table
 * `push_devices`. Le serveur prend le compte et la session dans la connexion ; le téléphone ne transmet
 * que son jeton d'envoi et son canal Android.
 *
 * Base sans la 055 : réponse NOT_CONNECTED, comme pour la suppression de compte (051). Hors de l'essai,
 * le verrou des écritures (writeGate.ts) refuse les deux appels avant tout envoi.
 */
import { fail, ok, type PushDeviceService, type Result } from "../contracts";
import type { DbClient, DbError } from "./client";
import { failFrom, fromThrown } from "./errors";

export const PUSH_NOT_AVAILABLE_MESSAGE = "Les notifications du téléphone ne sont pas encore disponibles sur ce serveur.";
export const PUSH_REGISTER_FAILED_MESSAGE = "L'enregistrement de ce téléphone n'a pas abouti. Veuillez réessayer.";
export const PUSH_UNREGISTER_FAILED_MESSAGE = "Ce téléphone n'a pas pu être retiré. Veuillez réessayer.";

/** Fonction inconnue de la base (PostgREST, puis PostgreSQL). */
const MISSING_FUNCTION = ["PGRST202", "42883"];

async function answer(
  request: () => PromiseLike<{ error: DbError | null }>,
  fallback: string
): Promise<Result<void>> {
  try {
    const { error } = await request();
    if (!error) return ok(undefined);
    if (MISSING_FUNCTION.includes(error.code ?? "")) return fail("NOT_CONNECTED", PUSH_NOT_AVAILABLE_MESSAGE);
    return failFrom(error, fallback);
  } catch (thrown) {
    return failFrom(fromThrown(thrown), fallback);
  }
}

export function createSupabasePushDeviceService(db: DbClient): PushDeviceService {
  return {
    register: (token, channelId) =>
      answer(
        () =>
          db.rpc("register_push_device", { p_expo_token: token, p_channel_id: channelId, p_platform: "android" }),
        PUSH_REGISTER_FAILED_MESSAGE
      ),
    unregister: (token) =>
      answer(() => db.rpc("unregister_push_device", { p_expo_token: token }), PUSH_UNREGISTER_FAILED_MESSAGE),
  };
}
