/**
 * `CompanyProductService` et `CompanyProductionService` sur Supabase (espace Société), LECTURES
 * seulement (2026-12-06). Mêmes requêtes que le Web : src/lib/queries/products.ts
 * (getCatalogProducts, getCompanyProducts), src/lib/queries/productions.ts (getCompanyProductions,
 * getProductionById) et src/lib/queries/demands.ts (getProductionDemandsAnalysis).
 *
 * - Notes internes des produits : jamais lues (ni la colonne héritée, ni la table privée de la 035,
 *   appliquée le 2026-12-10 ; D-05 : aucun accès de l'administration).
 * - Productions : toutes celles de la société, brouillons et privées comprises (politique
 *   `productions_select` : membre de la société) ; filtre `company_id` en plus.
 * - Analyse des demandes : lecture séparée ; une panne vaut `null` (« indisponible »), jamais
 *   « 0 demande » (Lot 2C).
 * - Écritures non branchées : création et modification (photo, voie C, MP-7), produits personnalisés
 *   et notes (035, W1), statut et visibilité (voie B, à vérifier avec la garde 032 au branchement).
 */
import type { CatalogReference, CompanyProductItem } from "@/domain/companyCatalog";
import { isCampaignEffectivelyOpen } from "@/domain/companyCampaigns";
import {
  buildDemandAnalysis,
  type CompanyProductionDetail,
  type CompanyProductionItem,
  type CompanyProductionList,
  type ProductionProductOption,
} from "@/domain/companyProductions";
import { groupQuantitiesByUnit } from "@/domain/marketDemands";
import { normalizeStatus } from "@/domain/status";
import { fail, ok, type CompanyProductionService, type CompanyProductService, type Result } from "../contracts";
import { isMalformedId } from "./campaigns";
import type { DbClient } from "./client";
import { notYetConnected, requireCompanyId } from "./companyShared";
import { failFrom, fromThrown } from "./errors";
import { num, one, text, type Row } from "./resellerShared";

export const CATALOG_LOAD_FAILED_MESSAGE = "Lecture du catalogue impossible.";
export const COMPANY_PRODUCTS_LOAD_FAILED_MESSAGE = "Lecture des produits de la société impossible.";
export const PRODUCTIONS_LOAD_FAILED_MESSAGE = "Lecture des productions de la société impossible.";
export const PRODUCTION_LOAD_FAILED_MESSAGE = "Impossible de charger cette production.";
export const PRODUCTION_NOT_FOUND_MESSAGE = "Production introuvable.";

/** getCatalogProducts du Web. */
export const CATALOG_COLUMNS = "id, name, category, description, default_unit, image_url, is_active, is_global, created_by_company_id";

/** getCompanyProducts du Web, sans aucune note interne. */
export const COMPANY_PRODUCT_COLUMNS = `
      id,
      company_id,
      product_id,
      custom_name,
      description,
      image_url,
      unit,
      is_active,
      created_at,
      product:products (
        id,
        name,
        category,
        description,
        default_unit,
        image_url,
        is_active,
        is_global,
        created_by_company_id
      ),
      productions:productions (
        id,
        expected_quantity,
        unit,
        status
      )
    `;

/** getCompanyProductions / getProductionById du Web. */
export const COMPANY_PRODUCTION_COLUMNS = `
      id,
      company_id,
      product_id,
      company_product_id,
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
      is_public,
      created_at,
      updated_at,
      product:products (
        id,
        name,
        category,
        default_unit,
        image_url
      ),
      company_product:company_products (
        id,
        custom_name,
        is_active
      ),
      campaigns:campaigns (
        id,
        status,
        title,
        end_date,
        orders:orders (
          status
        ),
        campaign_destinations (
          order_deadline_date
        )
      ),
      demands:demands (
        id
      ),
      orders:orders (
        status
      ),
      demand_responses:demand_responses (
        status
      )
    `;

/** getProductionDemandsAnalysis du Web : demandes actives de la production. */
export const PRODUCTION_DEMAND_COLUMNS = "id, quantity, unit, province_id, status, province:provinces (id, name)";

const ACTIVE_ORDER_STATUSES = ["pending", "confirmed", "preparing", "ready"];

/** hasUnitCommitments (src/lib/utils/productionRules.ts du Web) : C-4, unité figée. */
export function hasUnitCommitments(input: {
  campaigns?: readonly { status?: string | null }[] | null;
  orders?: readonly { status?: string | null }[] | null;
  demandResponses?: readonly { status?: string | null }[] | null;
}): boolean {
  return (
    (input.campaigns ?? []).some((c) => c.status !== "cancelled") ||
    (input.orders ?? []).some((o) => ACTIVE_ORDER_STATUSES.includes(o.status ?? "")) ||
    (input.demandResponses ?? []).some((r) => r.status === "proposed" || r.status === "accepted")
  );
}

const rows = (value: unknown): Row[] => (Array.isArray(value) ? (value as Row[]) : []);

function month(value: unknown): number | null {
  const n = Number(value);
  return Number.isInteger(n) && n >= 1 && n <= 12 ? n : null;
}

export function toCatalogReference(row: Row): CatalogReference | null {
  const id = text(row.id);
  if (!id) return null;
  return {
    id,
    name: text(row.name) ?? "",
    category: text(row.category) ?? "",
    description: text(row.description),
    defaultUnit: text(row.default_unit) ?? "",
    imageUrl: text(row.image_url),
  };
}

export function toCompanyProductItem(row: Row): CompanyProductItem | null {
  const id = text(row.id);
  const product = one(row.product);
  if (!id || !product) return null;
  const productions = rows(row.productions);
  return {
    id,
    productId: text(row.product_id) ?? text(product.id) ?? "",
    customName: text(row.custom_name),
    description: text(row.description),
    imageUrl: text(row.image_url),
    unit: text(row.unit),
    isActive: row.is_active !== false,
    product: {
      id: text(product.id) ?? "",
      name: text(product.name) ?? "",
      category: text(product.category) ?? "",
      defaultUnit: text(product.default_unit) ?? "",
      imageUrl: text(product.image_url),
      isGlobal: product.is_global ?? true,
    },
    productionsCount: productions.length,
    declaredVolumeByUnit: groupQuantitiesByUnit(productions, (p) => p.expected_quantity, (p) => p.unit),
  };
}

export function toCompanyProductionItem(row: Row): CompanyProductionItem | null {
  const id = text(row.id);
  if (!id) return null;
  const product = one(row.product);
  const companyProduct = one(row.company_product);
  const campaigns = rows(row.campaigns);
  const campaignOrders = campaigns.flatMap((c) => rows(c.orders));
  return {
    id,
    title: text(row.title) ?? "",
    description: text(row.description),
    imageUrl: text(row.main_image_url),
    locationName: text(row.location_name) ?? "",
    expectedQuantity: num(row.expected_quantity),
    unit: text(row.unit) ?? "",
    plantingStartMonth: month(row.planting_start_month),
    plantingEndMonth: month(row.planting_end_month),
    harvestStartMonth: month(row.harvest_start_month),
    harvestEndMonth: month(row.harvest_end_month),
    status: normalizeStatus("production", text(row.status)),
    isPublic: row.is_public === true,
    createdAt: text(row.created_at) ?? "",
    productId: text(row.product_id) ?? text(product?.id) ?? "",
    productName: text(product?.name) ?? "",
    category: text(product?.category) ?? "",
    companyProductId: text(row.company_product_id),
    companyProductName: text(companyProduct?.custom_name),
    hasActiveCampaign: campaigns.some((c) => c.status === "active"),
    hasEngagingCampaign: campaigns.some(
      (c) =>
        (c.status === "active" || c.status === "paused") &&
        isCampaignEffectivelyOpen({
          status: String(c.status),
          endDate: text(c.end_date),
          destinations: rows(c.campaign_destinations).map((d) => ({ orderDeadlineDate: text(d.order_deadline_date) })),
        })
    ),
    hasUnitCommitments: hasUnitCommitments({
      campaigns,
      orders: [...rows(row.orders), ...campaignOrders],
      demandResponses: rows(row.demand_responses),
    }),
    campaignsCount: campaigns.length,
    demandsCount: rows(row.demands).length,
  };
}

function toProductOption(item: CompanyProductItem): ProductionProductOption {
  return {
    id: item.id,
    productId: item.productId,
    name: item.product.name,
    customName: item.customName,
    category: item.product.category,
    unit: item.unit,
    defaultUnit: item.product.defaultUnit,
  };
}

export function createSupabaseCompanyProductService(db: DbClient): CompanyProductService {
  async function listForCompany(companyId: string): Promise<Result<CompanyProductItem[]>> {
    try {
      const { data, error } = await db
        .from("company_products")
        .select(COMPANY_PRODUCT_COLUMNS)
        .eq("company_id", companyId)
        .order("created_at", { ascending: false });
      if (error) return failFrom(error, COMPANY_PRODUCTS_LOAD_FAILED_MESSAGE);
      return ok(rows(data).map(toCompanyProductItem).filter((p): p is CompanyProductItem => p !== null));
    } catch (thrown) {
      return failFrom(fromThrown(thrown), COMPANY_PRODUCTS_LOAD_FAILED_MESSAGE);
    }
  }

  return {
    async listMine() {
      const company = await requireCompanyId(db, COMPANY_PRODUCTS_LOAD_FAILED_MESSAGE);
      if (!company.ok) return company;
      return listForCompany(company.data);
    },

    async getCatalog() {
      try {
        const { data, error } = await db
          .from("products")
          .select(CATALOG_COLUMNS)
          .eq("is_global", true)
          .eq("is_active", true)
          .order("name", { ascending: true });
        if (error) return failFrom(error, CATALOG_LOAD_FAILED_MESSAGE);
        return ok(rows(data).map(toCatalogReference).filter((p): p is CatalogReference => p !== null));
      } catch (thrown) {
        return failFrom(fromThrown(thrown), CATALOG_LOAD_FAILED_MESSAGE);
      }
    },

    associate: notYetConnected("photo et contrôles du produit, voie C"),
    createCustom: notYetConnected("produit personnalisé, voie C"),
    update: notYetConnected("photo et notes internes : migration 035 et W1"),
    setActive: notYetConnected("archivage, voie B, à vérifier au branchement"),
    remove: notYetConnected("retrait, voie B, à vérifier au branchement"),
  };
}

export function createSupabaseCompanyProductionService(db: DbClient): CompanyProductionService {
  const products = createSupabaseCompanyProductService(db);

  async function productOptions(): Promise<Result<ProductionProductOption[]>> {
    const list = await products.listMine();
    if (!list.ok) return list;
    return ok(list.data.filter((p) => p.isActive).map(toProductOption));
  }

  async function demandAnalysis(productionId: string): Promise<CompanyProductionDetail["demandAnalysis"]> {
    try {
      const { data, error } = await db
        .from("demands")
        .select(PRODUCTION_DEMAND_COLUMNS)
        .eq("production_id", productionId)
        .eq("status", "active")
        .order("created_at", { ascending: false });
      if (error) return null;
      return buildDemandAnalysis(
        rows(data).map((d) => ({
          provinceId: text(d.province_id),
          provinceName: text(one(d.province)?.name),
          quantity: num(d.quantity),
          unit: text(d.unit),
        }))
      );
    } catch {
      return null;
    }
  }

  return {
    async listMine(): Promise<Result<CompanyProductionList>> {
      const company = await requireCompanyId(db, PRODUCTIONS_LOAD_FAILED_MESSAGE);
      if (!company.ok) return company;
      try {
        const { data, error } = await db
          .from("productions")
          .select(COMPANY_PRODUCTION_COLUMNS)
          .eq("company_id", company.data)
          .order("created_at", { ascending: false });
        if (error) return failFrom(error, PRODUCTIONS_LOAD_FAILED_MESSAGE);
        const productions = rows(data).map(toCompanyProductionItem).filter((p): p is CompanyProductionItem => p !== null);
        // Produits : lecture distincte ; une panne vaut null, la liste des productions reste affichée.
        const options = await productOptions();
        return ok({ productions, products: options.ok ? options.data : null });
      } catch (thrown) {
        return failFrom(fromThrown(thrown), PRODUCTIONS_LOAD_FAILED_MESSAGE);
      }
    },

    async getMine(productionId: string): Promise<Result<CompanyProductionDetail>> {
      const company = await requireCompanyId(db, PRODUCTION_LOAD_FAILED_MESSAGE);
      if (!company.ok) return company;
      try {
        const { data, error } = await db
          .from("productions")
          .select(COMPANY_PRODUCTION_COLUMNS)
          .eq("id", productionId)
          .eq("company_id", company.data)
          .maybeSingle();
        if (error) {
          if (isMalformedId(error)) return fail("NOT_FOUND", PRODUCTION_NOT_FOUND_MESSAGE);
          return failFrom(error, PRODUCTION_LOAD_FAILED_MESSAGE);
        }
        const production = data ? toCompanyProductionItem(data as Row) : null;
        if (!production) return fail("NOT_FOUND", PRODUCTION_NOT_FOUND_MESSAGE);
        return ok({ production, demandAnalysis: await demandAnalysis(production.id) });
      } catch (thrown) {
        return failFrom(fromThrown(thrown), PRODUCTION_LOAD_FAILED_MESSAGE);
      }
    },

    listProductOptions: productOptions,

    create: notYetConnected("photo et contrôles, voie C ; photos : MP-7"),
    update: notYetConnected("photo et contrôles, voie C ; photos : MP-7"),
    setStatus: notYetConnected("statut, voie B, à vérifier avec la garde 032 au branchement"),
    setVisibility: notYetConnected("visibilité, voie B, à vérifier avec la garde 032 au branchement"),
    archive: notYetConnected("archivage, voie B, à vérifier au branchement"),
    remove: notYetConnected("suppression, voie C"),
  };
}
