/**
 * `ProfileService` sur Supabase : mêmes lectures et modifications que le Web.
 * - Revendeur : src/app/dashboard/reseller/profile/page.tsx (lectures), src/lib/actions/resellerProfile.ts
 *   (updateResellerGeneralProfileAction) et src/lib/actions/resellers.ts (updateResellerLocationAction).
 * - Société : src/app/dashboard/company/profile/page.tsx, src/lib/auth/currentCompany.ts
 *   (getCurrentCompanyId) et src/lib/actions/company.ts (updateCompanyProfileAction, logo compris
 *   depuis le 2026-12-19 : envoi dans public-assets/logos/{société}/ par photoUpload.ts ; « retirer le
 *   logo » l'emporte sur un nouveau logo, comme sur le Web, et dans ce cas rien n'est envoyé).
 *
 * Droits vérifiés au relevé de production du 2026-12-03 : `profiles` modifiable sur full_name, phone,
 * avatar et updated_at seulement ; `resellers` sous RLS (sa propre fiche) ; `companies` modifiable sur
 * name, description, phone, email, city, address, logo_url et updated_at, sous RLS. Aucune clé
 * d'administration : le Web emploie lui aussi le client de l'utilisateur.
 *
 * `companies.email` est l'adresse PUBLIQUE de contact, distincte de l'adresse de connexion
 * (décision du propriétaire du 2026-12-03) : ce service ne l'alimente jamais avec l'adresse du compte.
 */
import type { CompanyProfile } from "@/domain/companyProfile";
import type { ResellerProfile } from "@/domain/profile";
import { fail, ok, type ProfileService, type Result } from "../contracts";
import type { DbClient, DbError } from "./client";
import { UNAUTHENTICATED_MESSAGE, failFrom, fromThrown } from "./errors";
import { uploadCompanyPhoto } from "./photoUpload";
import { PHOTO_MESSAGES } from "@/domain/photo";
import { one, text, type Row } from "./resellerShared";

// Messages du Web.
export const SESSION_EXPIRED_MESSAGE = "Session expirée. Veuillez vous reconnecter.";
export const RESELLER_ONLY_MESSAGE = "Action réservée aux acheteurs professionnels.";
export const FULL_NAME_REQUIRED_MESSAGE = "Le nom du titulaire est obligatoire (au moins 2 caractères).";
export const RESELLER_TYPE_INVALID_MESSAGE = "Typologie commerciale invalide.";
export const PROFILE_UPDATE_FAILED_MESSAGE = "La mise à jour de votre profil a échoué. Veuillez réessayer.";
export const RESELLER_UPDATE_FAILED_MESSAGE = "La mise à jour de votre profil revendeur a échoué. Veuillez réessayer.";
export const PROVINCE_REQUIRED_MESSAGE = "Veuillez sélectionner une province valide.";
export const PROVINCE_NOT_FOUND_MESSAGE = "Province introuvable.";
export const LOCATION_UPDATE_FAILED_MESSAGE = "La mise à jour de votre localisation a échoué. Veuillez réessayer.";
export const NO_COMPANY_MESSAGE =
  "Aucune exploitation n'est rattachée à votre compte. Si vous êtes collaborateur, demandez au responsable de l'exploitation de vérifier votre rattachement.";
export const COMPANY_FORBIDDEN_MESSAGE = "Vous n'avez pas les droits nécessaires pour modifier cette exploitation.";
export const COMPANY_UPDATE_FAILED_MESSAGE = "La mise à jour du profil de l'exploitation a échoué. Veuillez réessayer.";
// Messages propres au mobile (le Web rend une page d'erreur).
export const RESELLER_PROFILE_LOAD_FAILED_MESSAGE = "Impossible de charger votre profil.";
export const RESELLER_PROFILE_MISSING_MESSAGE = "Votre fiche revendeur est introuvable.";
export const COMPANY_PROFILE_LOAD_FAILED_MESSAGE = "Impossible de charger le profil de la société.";

const RESELLER_TYPES = ["wholesaler", "semi_wholesaler", "retailer", "processor"] as const;

/** `maybeSingle()` sur plusieurs lignes : pas une panne (isMultipleRowsError du Web). */
const isMultipleRows = (error: DbError | null) =>
  !!error && error.code === "PGRST116" && /rows|lignes|multiple|more than one/i.test(`${error.details ?? ""} ${error.message}`);

const trimOrNull = (value: string | null | undefined) => value?.trim() || null;

export function createSupabaseProfileService(db: DbClient, options: { now?: () => Date } = {}): ProfileService {
  const now = options.now ?? (() => new Date());

  async function currentUser(): Promise<Result<{ id: string; email: string | null }>> {
    try {
      const { data, error } = await db.auth.getSession();
      if (error) return failFrom(error, UNAUTHENTICATED_MESSAGE);
      const user = data.session?.user;
      return user ? ok({ id: user.id, email: user.email ?? null }) : fail("UNAUTHENTICATED", SESSION_EXPIRED_MESSAGE);
    } catch (thrown) {
      return failFrom(fromThrown(thrown), UNAUTHENTICATED_MESSAGE);
    }
  }

  /** Contrôle de rôle des actions du Web (le serveur et la RLS restent la garantie). */
  async function requireReseller(userId: string, fallback: string): Promise<Result<void>> {
    const { data, error } = await db.from("profiles").select("role").eq("id", userId).maybeSingle();
    if (error) return failFrom(error, fallback);
    return (data as Row | null)?.role === "reseller" ? ok(undefined) : fail("FORBIDDEN", RESELLER_ONLY_MESSAGE);
  }

  /** getCurrentCompanyId du Web : rattachement (company_members), sinon société créée par le compte. */
  async function currentCompanyId(userId: string): Promise<Result<string | null>> {
    const member = await db.from("company_members").select("company_id").eq("user_id", userId).maybeSingle();
    if (member.error && !isMultipleRows(member.error)) return failFrom(member.error, COMPANY_PROFILE_LOAD_FAILED_MESSAGE);
    const memberCompany = text((member.data as Row | null)?.company_id);
    if (memberCompany) return ok(memberCompany);
    const created = await db.from("companies").select("id").eq("created_by", userId).maybeSingle();
    if (created.error && !isMultipleRows(created.error)) return failFrom(created.error, COMPANY_PROFILE_LOAD_FAILED_MESSAGE);
    return ok(text((created.data as Row | null)?.id));
  }

  const count = (r: { error: DbError | null; count?: number | null }) => (r.error ? null : (r.count ?? 0));

  return {
    async getResellerProfile() {
      const user = await currentUser();
      if (!user.ok) return user;
      const id = user.data.id;
      try {
        const [profile, reseller, orders, demands] = await Promise.all([
          db.from("profiles").select("full_name, phone, role, avatar_url, created_at").eq("id", id).maybeSingle(),
          db
            .from("resellers")
            .select(
              "id, business_name, country_id, province_id, reseller_type, city, delivery_address, created_at, provinces(id, name, code), countries(name, code)"
            )
            .eq("id", id)
            .maybeSingle(),
          db.from("orders").select("id", { count: "exact", head: true }).eq("reseller_id", id),
          db.from("demands").select("id", { count: "exact", head: true }).eq("reseller_id", id),
        ]);
        if (profile.error) return failFrom(profile.error, RESELLER_PROFILE_LOAD_FAILED_MESSAGE);
        if (reseller.error) return failFrom(reseller.error, RESELLER_PROFILE_LOAD_FAILED_MESSAGE);
        const p = profile.data as Row | null;
        const r = reseller.data as Row | null;
        if (!r) return fail("NOT_FOUND", RESELLER_PROFILE_MISSING_MESSAGE);
        const province = one(r.provinces), country = one(r.countries);
        const type = (RESELLER_TYPES as readonly string[]).includes(r.reseller_type) ? (r.reseller_type as ResellerProfile["resellerType"]) : null;
        const result: ResellerProfile = {
          userId: id,
          email: user.data.email,
          fullName: text(p?.full_name),
          phone: text(p?.phone),
          avatarUrl: text(p?.avatar_url),
          createdAt: text(p?.created_at) ?? text(r.created_at),
          businessName: text(r.business_name),
          resellerType: type,
          countryId: text(r.country_id),
          countryName: text(country?.name),
          countryCode: text(country?.code),
          provinceId: text(r.province_id),
          provinceName: text(province?.name),
          provinceCode: text(province?.code),
          city: text(r.city),
          deliveryAddress: text(r.delivery_address),
          ordersCount: count(orders),
          demandsCount: count(demands),
        };
        return ok(result);
      } catch (thrown) {
        return failFrom(fromThrown(thrown), RESELLER_PROFILE_LOAD_FAILED_MESSAGE);
      }
    },

    async updateResellerGeneral(input) {
      const user = await currentUser();
      if (!user.ok) return user;
      try {
        const role = await requireReseller(user.data.id, PROFILE_UPDATE_FAILED_MESSAGE);
        if (!role.ok) return role;
        const fullName = input.fullName?.trim();
        if (!fullName || fullName.length < 2) return fail("VALIDATION", FULL_NAME_REQUIRED_MESSAGE);
        if (!(RESELLER_TYPES as readonly string[]).includes(input.resellerType)) return fail("VALIDATION", RESELLER_TYPE_INVALID_MESSAGE);
        const stamp = now().toISOString();
        const p = await db
          .from("profiles")
          .update({ full_name: fullName, phone: trimOrNull(input.phone), updated_at: stamp })
          .eq("id", user.data.id);
        if (p.error) return failFrom(p.error, PROFILE_UPDATE_FAILED_MESSAGE);
        const r = await db
          .from("resellers")
          .update({ business_name: trimOrNull(input.businessName), reseller_type: input.resellerType, updated_at: stamp })
          .eq("id", user.data.id);
        if (r.error) return failFrom(r.error, RESELLER_UPDATE_FAILED_MESSAGE);
        return ok(undefined);
      } catch (thrown) {
        return failFrom(fromThrown(thrown), PROFILE_UPDATE_FAILED_MESSAGE);
      }
    },

    async updateResellerLocation(input) {
      const user = await currentUser();
      if (!user.ok) return user;
      try {
        const role = await requireReseller(user.data.id, LOCATION_UPDATE_FAILED_MESSAGE);
        if (!role.ok) return role;
        if (!input.provinceId) return fail("VALIDATION", PROVINCE_REQUIRED_MESSAGE);
        const province = await db.from("provinces").select("id, name").eq("id", input.provinceId).maybeSingle();
        if (province.error && province.error.code !== "22P02") return failFrom(province.error, LOCATION_UPDATE_FAILED_MESSAGE);
        if (!province.data) return fail("VALIDATION", PROVINCE_NOT_FOUND_MESSAGE);
        const r = await db
          .from("resellers")
          .update({
            province_id: input.provinceId,
            city: trimOrNull(input.city),
            delivery_address: trimOrNull(input.deliveryAddress),
            updated_at: now().toISOString(),
          })
          .eq("id", user.data.id);
        if (r.error) return failFrom(r.error, LOCATION_UPDATE_FAILED_MESSAGE);
        return ok(undefined);
      } catch (thrown) {
        return failFrom(fromThrown(thrown), LOCATION_UPDATE_FAILED_MESSAGE);
      }
    },

    async getCompanyProfile() {
      const user = await currentUser();
      if (!user.ok) return user;
      const userId = user.data.id;
      try {
        const [profile, companyIdRead] = await Promise.all([
          db.from("profiles").select("full_name, phone, role, avatar_url, created_at").eq("id", userId).maybeSingle(),
          currentCompanyId(userId),
        ]);
        if (!companyIdRead.ok) return companyIdRead;
        if (!companyIdRead.data) return fail("NOT_FOUND", NO_COMPANY_MESSAGE);
        const companyId = companyIdRead.data;
        const company = await db
          .from("companies")
          .select(
            "id, name, slug, description, address, city, phone, email, verification_status, logo_url, created_at, provinces(id, name, code), countries(id, name, code)"
          )
          .eq("id", companyId)
          .maybeSingle();
        if (company.error) return failFrom(company.error, COMPANY_PROFILE_LOAD_FAILED_MESSAGE);
        const c = company.data as Row | null;
        if (!c) return fail("NOT_FOUND", NO_COMPANY_MESSAGE);
        const [productions, campaigns, orders] = await Promise.all([
          db.from("productions").select("id", { count: "exact", head: true }).eq("company_id", companyId),
          db.from("campaigns").select("id", { count: "exact", head: true }).eq("company_id", companyId),
          db.from("orders").select("id", { count: "exact", head: true }).eq("company_id", companyId),
        ]);
        const p = profile.error ? null : (profile.data as Row | null);
        const province = one(c.provinces), country = one(c.countries);
        const result: CompanyProfile = {
          companyId,
          userId,
          accountEmail: user.data.email,
          fullName: text(p?.full_name),
          personalPhone: text(p?.phone),
          name: text(c.name) ?? "",
          slug: text(c.slug),
          description: text(c.description),
          phone: text(c.phone),
          email: text(c.email),
          city: text(c.city),
          address: text(c.address),
          logoUrl: text(c.logo_url),
          verificationStatus: text(c.verification_status) ?? "pending",
          createdAt: text(c.created_at),
          countryName: text(country?.name),
          countryCode: text(country?.code),
          provinceName: text(province?.name),
          productionsCount: count(productions),
          campaignsCount: count(campaigns),
          ordersCount: count(orders),
        };
        return ok(result);
      } catch (thrown) {
        return failFrom(fromThrown(thrown), COMPANY_PROFILE_LOAD_FAILED_MESSAGE);
      }
    },

    async updateCompanyProfile(input) {
      const user = await currentUser();
      if (!user.ok) return user;
      const userId = user.data.id;
      try {
        const companyIdRead = await currentCompanyId(userId);
        if (!companyIdRead.ok) return companyIdRead;
        if (!companyIdRead.data) return fail("NOT_FOUND", NO_COMPANY_MESSAGE);
        const companyId = companyIdRead.data;
        // Droits du Web (SEC-15) : propriétaire ou administrateur de la société, sinon créateur.
        const member = await db
          .from("company_members")
          .select("company_id, role")
          .eq("company_id", companyId)
          .eq("user_id", userId)
          .maybeSingle();
        if (member.error) return failFrom(member.error, COMPANY_UPDATE_FAILED_MESSAGE);
        const role = (member.data as Row | null)?.role;
        let allowed = role === "owner" || role === "admin";
        if (!allowed) {
          const creator = await db.from("companies").select("id").eq("id", companyId).eq("created_by", userId).maybeSingle();
          if (creator.error) return failFrom(creator.error, COMPANY_UPDATE_FAILED_MESSAGE);
          allowed = !!creator.data;
        }
        if (!allowed) return fail("FORBIDDEN", COMPANY_FORBIDDEN_MESSAGE);
        const payload: Record<string, unknown> = {
          description: trimOrNull(input.description),
          address: trimOrNull(input.address),
          phone: trimOrNull(input.phone),
          // Adresse publique saisie par la Société ; jamais l'adresse de connexion.
          email: trimOrNull(input.email),
          city: trimOrNull(input.city),
          updated_at: now().toISOString(),
        };
        const name = input.name?.trim();
        if (name && name.length >= 2) payload.name = name;
        if (input.removeLogo) {
          payload.logo_url = null;
        } else if (input.logo) {
          const uploaded = await uploadCompanyPhoto(db, {
            folder: "logos",
            companyId,
            photo: input.logo,
            sizeMessage: PHOTO_MESSAGES.logoTooLarge,
            failMessage: PHOTO_MESSAGES.logoUploadFailed,
            kind: "logo",
          });
          if (!uploaded.ok) return uploaded;
          payload.logo_url = uploaded.data;
        }
        const { data, error } = await db.from("companies").update(payload).eq("id", companyId).select("id");
        if (error || !Array.isArray(data) || data.length === 0) {
          return error ? failFrom(error, COMPANY_UPDATE_FAILED_MESSAGE) : fail("UNKNOWN", COMPANY_UPDATE_FAILED_MESSAGE);
        }
        return ok(undefined);
      } catch (thrown) {
        return failFrom(fromThrown(thrown), COMPANY_UPDATE_FAILED_MESSAGE);
      }
    },
  };
}
