/**
 * `ResellerDashboardService` sur Supabase (ADR-110) : en-tête de l'accueil Revendeur, mêmes données que
 * l'en-tête du Web (profiles, resellers). Lectures seulement, sous la RLS et la session du revendeur.
 *
 * Nom et photo : lecture principale ; son échec rend l'en-tête indisponible. Dénomination et lieu :
 * lecture secondaire, absents si elle échoue.
 */
import type { ResellerSummary } from "@/domain/resellerDashboard";
import { fail, ok, type ResellerDashboardService, type Result } from "../contracts";
import type { DbClient } from "./client";
import { UNAUTHENTICATED_MESSAGE, failFrom, fromThrown } from "./errors";
import { one, text, type Row } from "./resellerShared";

export const RESELLER_SUMMARY_FAILED_MESSAGE = "Impossible de charger votre accueil.";

export function createSupabaseResellerDashboardService(db: DbClient): ResellerDashboardService {
  async function readReseller(id: string): Promise<Row | null> {
    try {
      const { data, error } = await db
        .from("resellers")
        .select("business_name, provinces(name), countries(name)")
        .eq("id", id)
        .maybeSingle();
      return error ? null : ((data as Row | null) ?? null);
    } catch {
      return null;
    }
  }

  return {
    async getSummary(): Promise<Result<ResellerSummary>> {
      let userId: string | undefined;
      try {
        const { data, error } = await db.auth.getSession();
        if (error) return failFrom(error, RESELLER_SUMMARY_FAILED_MESSAGE);
        userId = data.session?.user.id;
      } catch (thrown) {
        return failFrom(fromThrown(thrown), RESELLER_SUMMARY_FAILED_MESSAGE);
      }
      if (!userId) return fail("UNAUTHENTICATED", UNAUTHENTICATED_MESSAGE);
      try {
        const [profile, reseller] = await Promise.all([
          db.from("profiles").select("full_name, avatar_url").eq("id", userId).maybeSingle(),
          readReseller(userId),
        ]);
        if (profile.error) return failFrom(profile.error, RESELLER_SUMMARY_FAILED_MESSAGE);
        const p = (profile.data as Row | null) ?? null;
        const location = [text(one(reseller?.provinces)?.name), text(one(reseller?.countries)?.name)].filter(Boolean).join(", ");
        return ok({
          fullName: text(p?.full_name),
          businessName: text(reseller?.business_name),
          avatarUrl: text(p?.avatar_url),
          location: location || null,
        });
      } catch (thrown) {
        return failFrom(fromThrown(thrown), RESELLER_SUMMARY_FAILED_MESSAGE);
      }
    },
  };
}
