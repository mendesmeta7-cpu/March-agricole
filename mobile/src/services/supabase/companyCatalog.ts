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
 * - Écritures (phase Mobile, 2026-12-19) : mêmes chemins, contrôles et messages que le Web
 *   (src/lib/actions/products.ts et productions.ts), photos comprises (expo-image-picker installé le
 *   2026-12-19 ; envoi dans public-assets par photoUpload.ts, mêmes contrôles et dossiers que le Web) :
 *   écritures directes sous les politiques company_products_manage et productions_manage (membres de
 *   la société) et les déclencheurs guard_production_commitments et guard_production_quantity (032),
 *   seuls juges ; pré-contrôles A4, D1, D3 et C-4 du Web ; produit personnalisé par la fonction
 *   create_custom_product_and_associate. Les notes internes (table privée de la 035) ne sont jamais
 *   lues ni écrites par le mobile : une modification ne les efface pas.
 *   Sur le téléphone, ces écritures restent fermées par le verrou tant que leur porte n'est pas ouverte.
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
import { PHOTO_MESSAGES } from "@/domain/photo";
import { normalizeStatus, statusLabel, type ProductionStatus } from "@/domain/status";
import { fail, ok, type CompanyProductionService, type CompanyProductService, type Result, type ServerMessage } from "../contracts";
import { isMalformedId } from "./campaigns";
import type { DbClient, DbError } from "./client";
import { requireCompanyId } from "./companyShared";
import { failFrom, fromThrown } from "./errors";
import { uploadCompanyPhoto } from "./photoUpload";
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

// ─── Écritures (src/lib/actions/products.ts et productions.ts du Web) ───────────────────────────
export const PRODUCT_NOT_FOUND_MESSAGE = "Produit d'exploitation introuvable ou accès refusé.";
export const PRODUCTION_NOT_FOUND_FOR_CHANGE_MESSAGE =
  "Production introuvable ou vous n'avez pas l'autorisation de la modifier.";
export const ENGAGEMENT_CHECK_FAILED_MESSAGE =
  "Impossible de vérifier les campagnes rattachées à cette production. Aucune modification n'a été enregistrée. Veuillez réessayer.";
export const PRODUCTION_PHOTO_REQUIRED_MESSAGE =
  "Veuillez fournir une photographie principale pour votre cycle de production (culture en champ ou parcelle).";
const ALLOWED_PRODUCTION_STATUSES: ProductionStatus[] = ["draft", "planned", "growing", "harvested", "cancelled"];

/** ProductionStructuralFields du Web (src/lib/utils/productionRules.ts). */
export interface ProductionStructuralFields {
  status?: string | null;
  product_id?: string | null;
  company_product_id?: string | null;
  unit?: string | null;
  is_public?: boolean | null;
}

export const PRODUCTION_LOCK_MESSAGES = {
  status:
    "Impossible de modifier le statut d'une production récoltée tant qu'une campagne active ou suspendue y est rattachée. Terminez ou annulez d'abord la campagne.",
  product:
    "Impossible de changer le produit d'une production tant qu'une campagne active ou suspendue y est rattachée.",
  unit: "Impossible de changer l'unité de mesure d'une production tant qu'une campagne non annulée, une réservation en cours ou une proposition ouverte y est rattachée.",
  visibility:
    "Impossible de rendre non publique une production tant qu'une campagne active ou suspendue y est rattachée.",
} as const;

export type ProductionLockReason = keyof typeof PRODUCTION_LOCK_MESSAGES;

/**
 * COPIE de getProductionChangeBlocker (src/lib/utils/productionRules.ts du Web), comparée par
 * tests/supabase-regles-parite.test.mjs. Miroir de public.guard_production_commitments (032), seule autorité.
 */
export function getProductionChangeBlocker(
  isEngaged: boolean,
  before: ProductionStructuralFields,
  after: ProductionStructuralFields,
  /** C-4 : engagements exprimés dans l'unité de la production (voir hasUnitCommitments). */
  unitCommitted: boolean = isEngaged
): ProductionLockReason | null {
  // C-4 — l'unité est protégée par ses propres engagements, même hors campagne ouverte
  if (unitCommitted && after.unit !== undefined && after.unit !== before.unit) return "unit";
  if (!isEngaged) return null;
  if (after.status !== undefined && after.status !== before.status) return "status";
  if (
    (after.product_id !== undefined && after.product_id !== before.product_id) ||
    (after.company_product_id !== undefined && after.company_product_id !== before.company_product_id)
  ) {
    return "product";
  }
  if (before.is_public === true && after.is_public !== undefined && after.is_public !== true) return "visibility";
  return null;
}

/** toUserFacingDbError de src/lib/actions/productions.ts du Web. */
export function productionWriteFail<T = never>(error: DbError, fallback: string): Result<T> {
  switch (error.code) {
    case "23503":
      return fail("CONFLICT", "Cette production est liée à d'autres enregistrements (campagnes, commandes ou propositions) : l'opération est impossible.");
    case "23502":
      return fail("VALIDATION", "Un champ obligatoire est manquant.");
    case "23514":
      return fail("VALIDATION", "Une valeur saisie ne respecte pas les contraintes de la plateforme (statut, quantité ou unité).");
    case "42501":
      return fail("FORBIDDEN", "Action non autorisée sur cette production.");
    default:
      return failFrom(error, fallback);
  }
}

/** Lecture préalable de loadProductionForChange (Web) : valeurs structurantes, engagement, unité figée. */
const PRODUCTION_CHANGE_COLUMNS = `
      id,
      main_image_url,
      status,
      product_id,
      company_product_id,
      unit,
      is_public,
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
      orders:orders (
        status
      ),
      demand_responses:demand_responses (
        status
      )
    `;

type ProductionForChange = { before: ProductionStructuralFields; mainImageUrl: string | null; engaged: boolean; unitCommitted: boolean };

async function loadProductionForChange(db: DbClient, productionId: string, companyId: string): Promise<Result<ProductionForChange>> {
  const { data, error } = await db.from("productions").select(PRODUCTION_CHANGE_COLUMNS).eq("id", productionId).eq("company_id", companyId).maybeSingle();
  if (error) {
    if (isMalformedId(error)) return fail("NOT_FOUND", PRODUCTION_NOT_FOUND_FOR_CHANGE_MESSAGE);
    return failFrom(error, ENGAGEMENT_CHECK_FAILED_MESSAGE);
  }
  const row = data as Row | null;
  if (!row) return fail("NOT_FOUND", PRODUCTION_NOT_FOUND_FOR_CHANGE_MESSAGE);
  const campaigns = rows(row.campaigns);
  return ok({
    before: {
      status: text(row.status),
      product_id: text(row.product_id),
      company_product_id: text(row.company_product_id),
      unit: text(row.unit),
      is_public: row.is_public === true,
    },
    mainImageUrl: text(row.main_image_url),
    engaged: campaigns.some(
      (c) =>
        (c.status === "active" || c.status === "paused") &&
        isCampaignEffectivelyOpen({
          status: String(c.status),
          endDate: text(c.end_date),
          destinations: rows(c.campaign_destinations).map((d) => ({ orderDeadlineDate: text(d.order_deadline_date) })),
        })
    ),
    unitCommitted: hasUnitCommitments({
      campaigns: campaigns.map((c) => ({ status: text(c.status) })),
      orders: [...rows(row.orders), ...campaigns.flatMap((c) => rows(c.orders))].map((o) => ({ status: text(o.status) })),
      demandResponses: rows(row.demand_responses).map((r) => ({ status: text(r.status) })),
    }),
  });
}

/** Message de verrouillage (productionLockMessage du Web), sinon null. */
function productionLockMessage(loaded: ProductionForChange, after: ProductionStructuralFields): string | null {
  const blocker = getProductionChangeBlocker(loaded.engaged, loaded.before, after, loaded.unitCommitted);
  return blocker ? PRODUCTION_LOCK_MESSAGES[blocker] : null;
}

/** Mise à jour d'une production de la société ; aucune ligne modifiée = introuvable (comme le Web). */
async function updateProductionRow(
  db: DbClient,
  productionId: string,
  companyId: string,
  values: Record<string, unknown>,
  fallback: string,
  message: string
): Promise<Result<ServerMessage>> {
  const { data, error } = await db
    .from("productions")
    .update({ ...values, updated_at: new Date().toISOString() })
    .eq("id", productionId)
    .eq("company_id", companyId)
    .select("id");
  if (error) return productionWriteFail(error, fallback);
  if (rows(data).length === 0) return fail("NOT_FOUND", PRODUCTION_NOT_FOUND_FOR_CHANGE_MESSAGE);
  return ok({ message });
}

/** Nombre de lignes rattachées (select head + count), ou l'erreur de lecture. */
async function countLinked(db: DbClient, table: string, column: string, id: string): Promise<{ ok: true; count: number } | { ok: false; error: DbError }> {
  const { count, error } = await db.from(table).select("id", { count: "exact", head: true }).eq(column, id);
  if (error) return { ok: false, error };
  return { ok: true, count: typeof count === "number" ? count : 0 };
}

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
    imageUrl: item.imageUrl ?? item.product.imageUrl,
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

    /** associateCatalogProductAction du Web (photo propre facultative) ; réactive un produit archivé. */
    async associate(input) {
      if (!input.productId) return fail("VALIDATION", "Veuillez sélectionner un produit dans le catalogue.");
      const company = await requireCompanyId(db, "L'ajout de ce produit à votre exploitation a échoué. Veuillez réessayer.");
      if (!company.ok) return company;
      const values = { custom_name: input.customName, description: input.description, unit: input.unit.trim() || "tonne" };
      try {
        const existing = await db
          .from("company_products")
          .select("id, is_active, image_url")
          .eq("company_id", company.data)
          .eq("product_id", input.productId)
          .maybeSingle();
        if (existing.error) return failFrom(existing.error, "L'ajout de ce produit à votre exploitation a échoué. Veuillez réessayer.");
        const found = existing.data as Row | null;
        if (found?.is_active === true) return fail("CONFLICT", "Ce produit est déjà actif dans votre exploitation.");
        // Photo envoyée après le contrôle du doublon (le Web l'envoie avant : aucun fichier orphelin ici).
        let customImageUrl: string | null = null;
        if (input.photo) {
          const uploaded = await uploadCompanyPhoto(db, {
            folder: "company-products",
            companyId: company.data,
            photo: input.photo,
            sizeMessage: PHOTO_MESSAGES.customPhotoTooLarge,
            failMessage: PHOTO_MESSAGES.uploadFailed,
          });
          if (!uploaded.ok) return uploaded;
          customImageUrl = uploaded.data;
        }
        if (found) {
          // Réactivation : nouvelle photo propre, sinon celle d'avant (comme le Web).
          const { error } = await db
            .from("company_products")
            .update({ is_active: true, ...values, image_url: customImageUrl ?? text(found.image_url), updated_at: new Date().toISOString() })
            .eq("id", text(found.id) ?? "");
          if (error) return failFrom(error, "La réactivation du produit a échoué. Veuillez réessayer.");
          return ok({ message: "Produit réactivé avec succès dans votre exploitation." });
        }
        const { error } = await db
          .from("company_products")
          .insert({ company_id: company.data, product_id: input.productId, ...values, image_url: customImageUrl, is_active: true })
          .select("id")
          .single();
        if (error) return failFrom(error, "L'ajout de ce produit à votre exploitation a échoué. Veuillez réessayer.");
        return ok({ message: "Produit configuré et associé avec succès à votre exploitation." });
      } catch (thrown) {
        return failFrom(fromThrown(thrown), "L'ajout de ce produit à votre exploitation a échoué. Veuillez réessayer.");
      }
    },

    /** createAndAssociateProductAction du Web : fonction atomique, produit strictement privé, image facultative. */
    async createCustom(input) {
      const name = input.name.trim();
      if (!name || name.length < 2) return fail("VALIDATION", "Le nom du produit doit comporter au moins 2 caractères.");
      if (!input.category.trim()) return fail("VALIDATION", "Veuillez spécifier la catégorie agronomique du produit.");
      const fallback = "L'enregistrement du produit personnalisé a échoué. Veuillez réessayer.";
      const company = await requireCompanyId(db, fallback);
      if (!company.ok) return company;
      try {
        let imageUrl: string | null = null;
        if (input.photo) {
          const uploaded = await uploadCompanyPhoto(db, {
            folder: "company-products",
            companyId: company.data,
            photo: input.photo,
            sizeMessage: PHOTO_MESSAGES.productImageTooLarge,
            failMessage: PHOTO_MESSAGES.customProductUploadFailed,
          });
          if (!uploaded.ok) return uploaded;
          imageUrl = uploaded.data;
        }
        const { error } = await db.rpc("create_custom_product_and_associate", {
          p_company_id: company.data,
          p_name: name,
          p_category: input.category.trim(),
          p_default_unit: input.defaultUnit.trim() || "tonne",
          p_product_description: input.productDescription,
          p_image_url: imageUrl,
          p_custom_name: input.customName,
          p_company_description: input.companyDescription,
        });
        if (error) return failFrom(error, fallback);
        return ok({ message: `Produit personnalisé "${name}" enregistré pour votre exploitation (non partagé dans le catalogue global).` });
      } catch (thrown) {
        return failFrom(fromThrown(thrown), fallback);
      }
    },

    /** updateCompanyProductAction du Web : dénomination, description, unité, photo propre ; notes privées inchangées. */
    async update(input) {
      if (!input.companyProductId) return fail("VALIDATION", "Identifiant du produit manquant.");
      const fallback = "La mise à jour du produit a échoué. Veuillez réessayer.";
      const company = await requireCompanyId(db, fallback);
      if (!company.ok) return company;
      try {
        const payload: Record<string, unknown> = {
          custom_name: input.customName,
          description: input.description,
          unit: input.unit.trim() || "tonne",
          updated_at: new Date().toISOString(),
        };
        if (input.photo) {
          const uploaded = await uploadCompanyPhoto(db, {
            folder: "company-products",
            companyId: company.data,
            photo: input.photo,
            sizeMessage: PHOTO_MESSAGES.customPhotoTooLarge,
            failMessage: PHOTO_MESSAGES.uploadFailed,
          });
          if (!uploaded.ok) return uploaded;
          payload.image_url = uploaded.data;
        } else if (input.removePhoto) {
          payload.image_url = null;
        }
        const { data, error } = await db
          .from("company_products")
          .update(payload)
          .eq("id", input.companyProductId)
          .eq("company_id", company.data)
          .select("id");
        if (error) return failFrom(error, fallback);
        if (rows(data).length === 0) return fail("NOT_FOUND", PRODUCT_NOT_FOUND_MESSAGE);
        return ok({ message: "Configuration du produit mise à jour avec succès." });
      } catch (thrown) {
        return failFrom(fromThrown(thrown), fallback);
      }
    },

    /** toggleCompanyProductStatusAction du Web (archivage doux). */
    async setActive(companyProductId, active) {
      const fallback = "La modification du statut du produit a échoué. Veuillez réessayer.";
      const company = await requireCompanyId(db, fallback);
      if (!company.ok) return company;
      try {
        const { data, error } = await db
          .from("company_products")
          .update({ is_active: active, updated_at: new Date().toISOString() })
          .eq("id", companyProductId)
          .eq("company_id", company.data)
          .select("id");
        if (error) return failFrom(error, fallback);
        if (rows(data).length === 0) return fail("NOT_FOUND", PRODUCT_NOT_FOUND_MESSAGE);
        return ok({ message: active ? "Produit réactivé dans votre exploitation." : "Produit archivé (désactivé)." });
      } catch (thrown) {
        return failFrom(fromThrown(thrown), fallback);
      }
    },

    /** deleteCompanyProductAction du Web : refusé si une production y est rattachée ; référentiel intact. */
    async remove(companyProductId) {
      const fallback = "La suppression du produit a échoué. Veuillez réessayer.";
      const company = await requireCompanyId(db, fallback);
      if (!company.ok) return company;
      try {
        const item = await db
          .from("company_products")
          .select("id, custom_name, product_id")
          .eq("id", companyProductId)
          .eq("company_id", company.data)
          .maybeSingle();
        if (item.error) {
          if (isMalformedId(item.error)) return fail("NOT_FOUND", PRODUCT_NOT_FOUND_MESSAGE);
          return failFrom(item.error, fallback);
        }
        if (!item.data) return fail("NOT_FOUND", PRODUCT_NOT_FOUND_MESSAGE);
        const linked = await countLinked(db, "productions", "company_product_id", companyProductId);
        if (!linked.ok) return failFrom(linked.error, fallback);
        if (linked.count > 0) {
          return fail(
            "CONFLICT",
            `Impossible de supprimer ce produit : ${linked.count} production(s) historique(s) y sont rattachées dans votre exploitation. Pour préserver votre historique agronomique, vous pouvez désactiver ce produit au lieu de le supprimer.`
          );
        }
        const { error } = await db.from("company_products").delete().eq("id", companyProductId).eq("company_id", company.data);
        if (error) return failFrom(error, fallback);
        return ok({ message: "Produit retiré de votre exploitation avec succès." });
      } catch (thrown) {
        return failFrom(fromThrown(thrown), fallback);
      }
    },
  };
}

/** parseMonth du Web : mois cyclique 1 à 12, sinon aucun (jamais de refus). */
const seasonMonth = (m: number | null): number | null => (m !== null && Number.isInteger(m) && m >= 1 && m <= 12 ? m : null);

/** Contrôles du serveur du Web pour une production saisie ; message ou null. */
export function validateProductionInput(input: Parameters<CompanyProductionService["create"]>[0], creating: boolean): string | null {
  if (creating && !input.companyProductId) return "Veuillez sélectionner un produit cultivé par votre exploitation.";
  if (!input.title || input.title.trim().length < 3) return "Le titre de la production doit comporter au moins 3 caractères.";
  if (Number.isNaN(input.expectedQuantity) || input.expectedQuantity <= 0) return "La quantité planifiée doit être un nombre strictement positif.";
  if (!input.locationName || input.locationName.trim().length < 2) {
    return creating ? "Veuillez renseigner la localisation ou le site de l'exploitation." : "Veuillez renseigner la localisation.";
  }
  return null;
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

    /** createProductionAction du Web : photo envoyée, sinon image du produit de la société, sinon du référentiel. */
    async create(input) {
      const invalid = validateProductionInput(input, true);
      if (invalid) return fail("VALIDATION", invalid);
      const fallback = "L'enregistrement de la production a échoué. Veuillez vérifier les informations saisies et réessayer.";
      const company = await requireCompanyId(db, fallback);
      if (!company.ok) return company;
      try {
        const product = await db
          .from("company_products")
          .select("id, product_id, is_active, image_url, products:product_id (id, name, image_url)")
          .eq("id", input.companyProductId)
          .eq("company_id", company.data)
          .maybeSingle();
        if (product.error && !isMalformedId(product.error)) return failFrom(product.error, fallback);
        const found = product.error ? null : (product.data as Row | null);
        if (!found) return fail("VALIDATION", "Le produit sélectionné n'est pas associé à votre exploitation.");
        if (found.is_active !== true) return fail("VALIDATION", "Ce produit est actuellement désactivé dans votre catalogue d'exploitation.");
        let imageUrl = text(found.image_url) ?? text(one(found.products)?.image_url);
        if (input.photo) {
          const uploaded = await uploadCompanyPhoto(db, {
            folder: "productions",
            companyId: company.data,
            photo: input.photo,
            sizeMessage: PHOTO_MESSAGES.productionPhotoTooLarge,
            failMessage: PHOTO_MESSAGES.productionUploadFailed,
          });
          if (!uploaded.ok) return uploaded;
          imageUrl = uploaded.data;
        }
        // La base exige main_image_url NOT NULL.
        if (!imageUrl) return fail("VALIDATION", PRODUCTION_PHOTO_REQUIRED_MESSAGE);
        const status = ALLOWED_PRODUCTION_STATUSES.includes(input.status) ? input.status : "planned";
        const { data, error } = await db
          .from("productions")
          .insert({
            company_id: company.data,
            product_id: text(found.product_id),
            company_product_id: text(found.id),
            title: input.title.trim(),
            description: input.description,
            main_image_url: imageUrl,
            location_name: input.locationName.trim(),
            expected_quantity: input.expectedQuantity,
            unit: input.unit.trim() || "tonne",
            planting_start_month: seasonMonth(input.plantingStartMonth),
            planting_end_month: seasonMonth(input.plantingEndMonth),
            harvest_start_month: seasonMonth(input.harvestStartMonth),
            harvest_end_month: seasonMonth(input.harvestEndMonth),
            // period_start requis NOT NULL en base : date d'ancrage du jour, comme le Web.
            period_start: new Date().toISOString().split("T")[0],
            status,
            is_public: input.isPublic,
          })
          .select("id")
          .single();
        if (error) return productionWriteFail(error, fallback);
        const id = text((data as Row | null)?.id);
        if (!id) return fail("UNKNOWN", fallback);
        return ok({ id, message: "Production planifiée enregistrée avec succès." });
      } catch (thrown) {
        return failFrom(fromThrown(thrown), fallback);
      }
    },

    /** updateProductionAction du Web : produit jamais changé, photo remplacée ou conservée, pré-contrôle A4/D1/D3/C-4. */
    async update(productionId, input) {
      if (!productionId) return fail("VALIDATION", "Identifiant de production manquant.");
      const invalid = validateProductionInput(input, false);
      if (invalid) return fail("VALIDATION", invalid);
      const fallback = "La mise à jour de la production a échoué. Veuillez réessayer.";
      const company = await requireCompanyId(db, fallback);
      if (!company.ok) return company;
      try {
        const loaded = await loadProductionForChange(db, productionId, company.data);
        if (!loaded.ok) return loaded;
        const unit = input.unit.trim() || "tonne";
        const status = ALLOWED_PRODUCTION_STATUSES.includes(input.status) ? input.status : undefined;
        const lock = productionLockMessage(loaded.data, { status, unit, is_public: input.isPublic });
        if (lock) return fail("CONFLICT", lock);
        let mainImageUrl = loaded.data.mainImageUrl;
        if (input.photo) {
          const uploaded = await uploadCompanyPhoto(db, {
            folder: "productions",
            companyId: company.data,
            photo: input.photo,
            sizeMessage: PHOTO_MESSAGES.productionPhotoEditTooLarge,
            failMessage: PHOTO_MESSAGES.productionUploadFailed,
          });
          if (!uploaded.ok) return uploaded;
          mainImageUrl = uploaded.data;
        }
        return await updateProductionRow(
          db,
          productionId,
          company.data,
          {
            title: input.title.trim(),
            description: input.description,
            main_image_url: mainImageUrl,
            location_name: input.locationName.trim(),
            expected_quantity: input.expectedQuantity,
            unit,
            planting_start_month: seasonMonth(input.plantingStartMonth),
            planting_end_month: seasonMonth(input.plantingEndMonth),
            harvest_start_month: seasonMonth(input.harvestStartMonth),
            harvest_end_month: seasonMonth(input.harvestEndMonth),
            is_public: input.isPublic,
            ...(status ? { status } : {}),
          },
          fallback,
          "Production mise à jour avec succès."
        );
      } catch (thrown) {
        return failFrom(fromThrown(thrown), fallback);
      }
    },

    /** updateProductionStatusAction du Web ; message avec le libellé du statut (le Web montre le code). */
    async setStatus(productionId, status) {
      if (!ALLOWED_PRODUCTION_STATUSES.includes(status)) return fail("VALIDATION", "Statut de production invalide.");
      const fallback = "La modification du statut a échoué. Veuillez réessayer.";
      const company = await requireCompanyId(db, fallback);
      if (!company.ok) return company;
      try {
        const loaded = await loadProductionForChange(db, productionId, company.data);
        if (!loaded.ok) return loaded;
        const lock = productionLockMessage(loaded.data, { status });
        if (lock) return fail("CONFLICT", lock);
        return await updateProductionRow(db, productionId, company.data, { status }, fallback, `Statut passé à « ${statusLabel("production", status)} » avec succès.`);
      } catch (thrown) {
        return failFrom(fromThrown(thrown), fallback);
      }
    },

    /** toggleProductionVisibilityAction du Web (D3 : public → privé refusé si engagée). */
    async setVisibility(productionId, isPublic) {
      const fallback = "La modification de la visibilité a échoué. Veuillez réessayer.";
      const company = await requireCompanyId(db, fallback);
      if (!company.ok) return company;
      try {
        const loaded = await loadProductionForChange(db, productionId, company.data);
        if (!loaded.ok) return loaded;
        const lock = productionLockMessage(loaded.data, { is_public: isPublic });
        if (lock) return fail("CONFLICT", lock);
        return await updateProductionRow(
          db,
          productionId,
          company.data,
          { is_public: isPublic },
          fallback,
          isPublic ? "Production rendue visible publiquement (feed revendeurs)." : "Production passée en mode privé (invisible publiquement)."
        );
      } catch (thrown) {
        return failFrom(fromThrown(thrown), fallback);
      }
    },

    /** archiveProductionAction du Web : statut « annulée » et retrait du flux public. */
    async archive(productionId) {
      const fallback = "L'archivage de la production a échoué. Veuillez réessayer.";
      const company = await requireCompanyId(db, fallback);
      if (!company.ok) return company;
      try {
        const loaded = await loadProductionForChange(db, productionId, company.data);
        if (!loaded.ok) return loaded;
        const lock = productionLockMessage(loaded.data, { status: "cancelled", is_public: false });
        if (lock) return fail("CONFLICT", lock);
        return await updateProductionRow(
          db,
          productionId,
          company.data,
          { is_public: false, status: "cancelled" },
          fallback,
          "Production archivée et retirée du flux public avec succès. L'historique des commandes reste intact."
        );
      } catch (thrown) {
        return failFrom(fromThrown(thrown), fallback);
      }
    },

    /** deleteProductionAction du Web : refusée dès qu'une campagne, commande, demande, proposition ou réservation y est rattachée. */
    async remove(productionId) {
      const fallback = "La suppression a échoué. Veuillez réessayer ou contacter le support.";
      const company = await requireCompanyId(db, fallback);
      if (!company.ok) return company;
      try {
        const prod = await db.from("productions").select("id, title").eq("id", productionId).eq("company_id", company.data).maybeSingle();
        if (prod.error && !isMalformedId(prod.error)) return failFrom(prod.error, fallback);
        if (prod.error || !prod.data) return fail("NOT_FOUND", "Production introuvable ou accès refusé.");
        const checks: [string, (n: number) => string][] = [
          ["campaigns", (n) => `Impossible de supprimer cette production : ${n} offre(s) commerciale(s) y sont rattachées. Pour préserver l'historique commercial, veuillez la désactiver (rendre privée) ou passer son statut à « annulée ».`],
          ["orders", (n) => `Impossible de supprimer cette production : ${n} commande(s) ferme(s) y sont associées. Pour préserver l'historique, désactivez la production.`],
          ["demands", (n) => `Impossible de supprimer cette production : ${n} demande(s) de revendeurs y sont rattachées. Veuillez désactiver sa visibilité ou passer son statut à « annulée ».`],
          ["demand_responses", () => "Impossible de supprimer cette production : des propositions commerciales y sont associées."],
          ["stock_reservations", () => "Impossible de supprimer cette production : des réservations de stock y sont actives."],
        ];
        for (const [table, message] of checks) {
          const linked = await countLinked(db, table, "production_id", productionId);
          // Une vérification illisible n'autorise jamais la suppression.
          if (!linked.ok) return failFrom(linked.error, fallback);
          if (linked.count > 0) return fail("CONFLICT", message(linked.count));
        }
        const { error } = await db.from("productions").delete().eq("id", productionId).eq("company_id", company.data);
        if (error) return productionWriteFail(error, fallback);
        return ok({ message: "Production supprimée avec succès." });
      } catch (thrown) {
        return failFrom(fromThrown(thrown), fallback);
      }
    },
  };
}
