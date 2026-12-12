/**
 * Outils communs aux services Supabase de l'espace Société (lectures du 2026-12-06).
 *
 * - Société du compte : rattachement (company_members), sinon société créée par le compte
 *   (getCompanyIdForUser du Web), comme `companyOrders.ts`. Aucune société : réponse FORBIDDEN,
 *   aucune lecture.
 * - Toute lecture filtre en plus sur `company_id` : la RLS reste la barrière, le filtre évite de
 *   dépendre d'elle pour le périmètre affiché (une politique plus large ne mélangerait jamais les
 *   données de deux sociétés à l'écran).
 * - Écritures non branchées : réponse NOT_CONNECTED avec la raison (migration ou décision attendue),
 *   jamais d'écriture partielle.
 */
import { fail, ok, type Result } from "../contracts";
import type { DbClient, DbError } from "./client";
import { UNAUTHENTICATED_MESSAGE, failFrom, fromThrown } from "./errors";
import { text, type Row } from "./resellerShared";

export const NO_COMPANY_MESSAGE = "Aucune société n'est rattachée à votre compte.";

export const isMultipleRows = (error: DbError | null) =>
  !!error && error.code === "PGRST116" && /rows|lignes|multiple|more than one/i.test(`${error.details ?? ""} ${error.message}`);

export async function currentUserId(db: DbClient, fallback: string): Promise<Result<string>> {
  try {
    const { data, error } = await db.auth.getSession();
    if (error) return failFrom(error, fallback);
    const userId = data.session?.user.id;
    return userId ? ok(userId) : fail("UNAUTHENTICATED", UNAUTHENTICATED_MESSAGE);
  } catch (thrown) {
    return failFrom(fromThrown(thrown), fallback);
  }
}

/** Société du compte, ou FORBIDDEN (aucune société), ou l'erreur de lecture. */
export async function requireCompanyId(db: DbClient, fallback: string): Promise<Result<string>> {
  const user = await currentUserId(db, fallback);
  if (!user.ok) return user;
  try {
    const member = await db.from("company_members").select("company_id").eq("user_id", user.data).maybeSingle();
    if (member.error && !isMultipleRows(member.error)) return failFrom(member.error, fallback);
    const memberCompany = text((member.data as Row | null)?.company_id);
    if (memberCompany) return ok(memberCompany);
    const created = await db.from("companies").select("id").eq("created_by", user.data).maybeSingle();
    if (created.error && !isMultipleRows(created.error)) return failFrom(created.error, fallback);
    const createdCompany = text((created.data as Row | null)?.id);
    return createdCompany ? ok(createdCompany) : fail("FORBIDDEN", NO_COMPANY_MESSAGE);
  } catch (thrown) {
    return failFrom(fromThrown(thrown), fallback);
  }
}

/** Écriture non branchée sur le mobile : la raison est donnée, rien n'est envoyé. */
export function notYetConnected<T>(reason: string): () => Promise<Result<T>> {
  return async () => fail("NOT_CONNECTED", `Action pas encore disponible dans l'application (${reason}). Utilisez le site Web Radiza.`);
}
