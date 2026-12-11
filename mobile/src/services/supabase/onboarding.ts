/**
 * `OnboardingService` sur Supabase (lot 4.3 ; modèle : `completeOnboardingAction` et
 * src/app/onboarding/page.tsx du Web). L'écriture passe par la RPC `complete_user_onboarding`, qui
 * crée le profil d'entreprise ou de revendeur — jamais une production (Règle 1) — et verrouille le
 * type de compte (BR-AUTH-01 à 04).
 *
 * Activation : l'écriture attend MP-2 (repli `'wholesaler'` retiré de la base, S-05, BR-RES-04).
 * Ce service transmet toujours le type choisi tel quel, jamais une valeur par défaut.
 */
import type { AccountType, OnboardingContext, OnboardingSubmission } from "@/domain/access";
import { RESELLER_TYPE_REQUIRED } from "@/domain/validation/access";
import { fail, ok, type OnboardingService } from "../contracts";
import type { DbClient } from "./client";
import { failFrom, fromThrown } from "./errors";

export const ONBOARDING_FAILED_MESSAGE = "Une erreur est survenue lors de l'enregistrement de votre profil.";
export const ROLE_MISMATCH_MESSAGE =
  "Votre type de compte ne correspond pas à votre inscription initiale. Si vous pensez qu'il s'agit d'une erreur, veuillez contacter le support Radiza.";
export const CONTEXT_FAILED_MESSAGE = "Impossible de charger les informations de votre compte.";

function accountType(value: unknown): AccountType | null {
  return value === "company" || value === "reseller" ? value : null;
}

function text(value: unknown): string | null {
  return typeof value === "string" && value.trim() ? value.trim() : null;
}

export function createSupabaseOnboardingService(db: DbClient): OnboardingService {
  async function currentUser() {
    const { data, error } = await db.auth.getUser();
    if (error) return { error } as const;
    if (!data.user) return { error: { message: "", name: "AuthSessionMissingError" } } as const;
    return { user: data.user } as const;
  }

  async function readProfile(userId: string) {
    return db.from("profiles").select("full_name, phone, intended_role").eq("id", userId).maybeSingle();
  }

  return {
    async getContext() {
      try {
        const u = await currentUser();
        if ("error" in u) return failFrom(u.error, CONTEXT_FAILED_MESSAGE);
        const { data, error } = await readProfile(u.user.id);
        if (error) return failFrom(error, CONTEXT_FAILED_MESSAGE);
        const row = (data ?? {}) as { full_name?: unknown; phone?: unknown; intended_role?: unknown };
        const meta = u.user.user_metadata ?? {};
        const context: OnboardingContext = {
          email: u.user.email ?? null,
          fullName: text(row.full_name) ?? text(meta.full_name),
          phone: text(row.phone) ?? text(meta.phone),
          // Priorité 1 : profiles.intended_role (base) ; priorité 2 : preferred_role de l'inscription.
          lockedRole: accountType(row.intended_role) ?? accountType(meta.preferred_role),
        };
        return ok(context);
      } catch (thrown) {
        return failFrom(fromThrown(thrown), CONTEXT_FAILED_MESSAGE);
      }
    },

    async complete(submission: OnboardingSubmission) {
      if (submission.role === "company" && !submission.company?.name.trim()) {
        return fail("VALIDATION", "La dénomination ou le nom commercial de votre entreprise est obligatoire.");
      }
      if (submission.role === "reseller" && !submission.reseller?.type) {
        return fail("VALIDATION", RESELLER_TYPE_REQUIRED);
      }
      if (!submission.countryId || !submission.provinceId) {
        return fail("VALIDATION", "Veuillez sélectionner votre pays et votre province d'opération.");
      }
      try {
        const u = await currentUser();
        if ("error" in u) return failFrom(u.error, ONBOARDING_FAILED_MESSAGE);
        const userId = u.user.id;

        // Téléphone commun : enregistré seulement si le profil n'en a pas encore (comme le Web, non bloquant).
        const phone = submission.phone?.trim() || null;
        if (phone) await db.from("profiles").update({ phone }).eq("id", userId).is("phone", null);

        // Verrouillage du type de compte (AUTH-4.38), contrôlé aussi par la base (migration 027).
        const { data: profile } = await readProfile(userId);
        const row = (profile ?? {}) as { intended_role?: unknown };
        const locked = accountType(row.intended_role) ?? accountType(u.user.user_metadata?.preferred_role);
        if (locked && locked !== submission.role) return fail("VALIDATION", ROLE_MISMATCH_MESSAGE);

        const company = submission.role === "company" ? submission.company : null;
        const reseller = submission.role === "reseller" ? submission.reseller : null;
        const { error } = await db.rpc("complete_user_onboarding", {
          p_role: submission.role,
          p_country_id: submission.countryId,
          p_province_id: submission.provinceId,
          p_city: submission.city?.trim() || null,
          p_company_name: company?.name.trim() || null,
          p_company_description: company?.description?.trim() || null,
          p_company_address: company?.address?.trim() || null,
          p_company_phone: company?.phone?.trim() || null,
          p_business_name: reseller?.businessName?.trim() || null,
          p_reseller_type: reseller?.type ?? null,
          p_delivery_address: reseller?.deliveryAddress?.trim() || null,
        });
        if (error) {
          // Onboarding déjà finalisé : le Web oriente vers l'espace, ce n'est pas un échec.
          if (error.message?.includes("déjà été finalisé") || error.message?.includes("already finalized")) {
            return ok(undefined);
          }
          return failFrom(error, ONBOARDING_FAILED_MESSAGE);
        }
        return ok(undefined);
      } catch (thrown) {
        return failFrom(fromThrown(thrown), ONBOARDING_FAILED_MESSAGE);
      }
    },
  };
}
