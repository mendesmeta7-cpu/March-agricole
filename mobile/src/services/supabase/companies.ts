/**
 * `CompanyService` sur Supabase (espace Revendeur) : fiche publique d'une société et ses productions
 * publiques, mêmes lectures que le Web (src/lib/queries/companies.ts : getPublicCompanyProfile,
 * getCompanyPublicProductions).
 *
 * Aucune coordonnée n'est lue : ni téléphone, ni e-mail, ni adresse (colonnes absentes de la
 * sélection, comme sur le Web). Société inactive, absente ou identifiant mal formé : introuvable.
 * Productions : publiques seulement, statuts planifiée, en culture, récoltée ; lecture séparée, une
 * panne n'efface pas la fiche et n'est jamais montrée comme « aucune production » (Lot 2C).
 */
import type { CompanyProduction, CompanyProfile } from "@/domain/reseller";
import { normalizeStatus } from "@/domain/status";
import { fail, ok, type CompanyService, type Result } from "../contracts";
import { isMalformedId } from "./campaigns";
import type { DbClient } from "./client";
import { failFrom, fromThrown } from "./errors";
import { FEED_VISIBLE_STATUSES } from "./feed";
import { num, one, text, toCompanySummary, type Row } from "./resellerShared";

export const COMPANY_LOAD_FAILED_MESSAGE = "Impossible de charger la fiche de cette société.";
export const COMPANY_NOT_FOUND_MESSAGE = "Cette société n'existe pas ou n'est plus active sur Radiza.";
export const COMPANY_PRODUCTIONS_FAILED_MESSAGE = "Impossible de charger les productions de cette société.";

/** Colonnes de getPublicCompanyProfile (Web), à l'identique : aucune coordonnée privée. */
export const PUBLIC_COMPANY_COLUMNS = `
      id,
      name,
      slug,
      description,
      logo_url,
      city,
      verification_status,
      is_active,
      created_at,
      provinces (name),
      countries (name)
    `;

/** Colonnes de getCompanyPublicProductions (Web), à l'identique. */
export const COMPANY_PRODUCTION_COLUMNS = `
      id,
      company_id,
      product_id,
      title,
      description,
      main_image_url,
      location_name,
      expected_quantity,
      unit,
      planting_start_month,
      planting_end_month,
      harvest_start_month,
      harvest_end_month,
      period_start,
      period_end,
      status,
      created_at,
      product:products!inner (
        id,
        name,
        category,
        default_unit,
        image_url
      )
    `;

function month(value: unknown): number | null {
  const n = Number(value);
  return value !== null && value !== undefined && Number.isInteger(n) && n >= 1 && n <= 12 ? n : null;
}

export function toCompanyProduction(item: Row): CompanyProduction | null {
  const id = text(item?.id), title = text(item?.title);
  const product = one(item?.product);
  if (!id || !title || !product) return null;
  return {
    id,
    title,
    productName: text(product.name) ?? "",
    category: text(product.category),
    imageUrl: text(item.main_image_url),
    expectedQuantity: num(item.expected_quantity),
    unit: text(item.unit) ?? text(product.default_unit) ?? "",
    status: normalizeStatus("production", item.status),
    season: {
      plantingStart: month(item.planting_start_month),
      plantingEnd: month(item.planting_end_month),
      harvestStart: month(item.harvest_start_month),
      harvestEnd: month(item.harvest_end_month),
    },
  };
}

export function createSupabaseCompanyService(db: DbClient): CompanyService {
  return {
    async getProfile(companyId): Promise<Result<CompanyProfile>> {
      try {
        const { data, error } = await db
          .from("companies")
          .select(PUBLIC_COMPANY_COLUMNS)
          .eq("id", companyId)
          .eq("is_active", true)
          .maybeSingle();
        if (error && isMalformedId(error)) return fail("NOT_FOUND", COMPANY_NOT_FOUND_MESSAGE);
        if (error) return failFrom(error, COMPANY_LOAD_FAILED_MESSAGE);
        const row = data as Row | null;
        if (!row) return fail("NOT_FOUND", COMPANY_NOT_FOUND_MESSAGE);
        const summary = toCompanySummary(row);
        if (!summary) return fail("UNKNOWN", COMPANY_LOAD_FAILED_MESSAGE);
        return ok({ ...summary, description: text(row.description), createdAt: text(row.created_at) });
      } catch (thrown) {
        return failFrom(fromThrown(thrown), COMPANY_LOAD_FAILED_MESSAGE);
      }
    },

    async listProductions(companyId): Promise<Result<CompanyProduction[]>> {
      try {
        const { data, error } = await db
          .from("productions")
          .select(COMPANY_PRODUCTION_COLUMNS)
          .eq("company_id", companyId)
          .eq("is_public", true)
          .in("status", [...FEED_VISIBLE_STATUSES])
          .order("created_at", { ascending: false });
        if (error && isMalformedId(error)) return ok([]);
        if (error) return failFrom(error, COMPANY_PRODUCTIONS_FAILED_MESSAGE);
        return ok(
          ((data as Row[] | null) ?? []).map(toCompanyProduction).filter((p): p is CompanyProduction => p !== null)
        );
      } catch (thrown) {
        return failFrom(fromThrown(thrown), COMPANY_PRODUCTIONS_FAILED_MESSAGE);
      }
    },
  };
}
