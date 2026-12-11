/**
 * `FeedService` sur Supabase (espace Revendeur) : mêmes requêtes que le Web
 * (src/lib/queries/feed.ts : getPublicFeedProductions, getPublicProductionDetail ;
 * feedCategories.ts, feedBanners.ts ; provinces de src/app/dashboard/reseller/page.tsx).
 *
 * - Recherche : terme nettoyé (copie de sanitizeFeedSearchTerm) avant tout filtre `or` ;
 * - pagination et comptage exact par le serveur (FUN-06, 12 par page) ;
 * - campagne active, éligibilité et disponible : copies des modules purs du Web et RPC ;
 * - une panne n'est jamais présentée comme un flux vide ni comme « aucune campagne » (Lot 2C).
 *
 * Écart assumé avec le Web : la liste lit aussi `verification_status` de la société (déjà lue par la
 * fiche du Web), pour que la carte n'affiche jamais une société vérifiée comme non vérifiée.
 */
import type { FeedBanner } from "@/domain/dashboard";
import {
  FEED_PAGE_SIZE,
  type FeedFilterOptions,
  type FeedProduction,
  type ProductionCampaignState,
  type ProductionDetail,
} from "@/domain/reseller";
import type { ProductionStatus } from "@/domain/status";
import { fail, ok, type FeedService, type Result } from "../contracts";
import { readActiveResellerCampaign, toCampaignOffer, isMalformedId } from "./campaigns";
import type { DbClient } from "./client";
import { failFrom, fromThrown } from "./errors";
import {
  fetchCampaignsAvailability,
  num,
  one,
  readResellerContext,
  text,
  toAccess,
  toAvailability,
  toCompanySummary,
  type Row,
} from "./resellerShared";
import { resolveCampaignAvailability } from "./rules/campaignAvailability";
import { isResellerEligibleForCampaign, type ResellerLocationContext } from "./rules/campaignEligibility";
import { isCampaignActive } from "./rules/campaignStatus";
import { sanitizeFeedSearchTerm } from "./rules/feedSearch";

export const FEED_LOAD_FAILED_MESSAGE = "Impossible de charger le flux des productions.";
export const FEED_FILTERS_FAILED_MESSAGE = "Impossible de charger les filtres du flux.";
export const PRODUCTION_LOAD_FAILED_MESSAGE = "Impossible de charger cette production.";
export const PRODUCTION_NOT_FOUND_MESSAGE = "Cette production n'est pas ou plus publiée.";
export const BANNERS_LOAD_FAILED_MESSAGE = "Impossible de charger les bannières.";

/** Statuts de production visibles dans le flux (FEED_VISIBLE_STATUSES du Web). */
export const FEED_VISIBLE_STATUSES = ["planned", "growing", "harvested"] as const;

const PRODUCTION_COLUMNS = (withVerification: boolean) => `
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
      ),
      company:companies!inner (
        id,
        name,
        slug,
        logo_url,
        city,
        country_id,
        province_id,${withVerification ? "\n        verification_status," : ""}
        provinces (name),
        countries (name)
      ),
      campaigns (
        id,
        title,
        marketable_quantity,
        unit_price,
        currency,
        min_order_quantity,
        start_date,
        end_date,
        status,
        campaign_destinations (id, province_id, city_name, order_deadline_date),
        campaign_delivery_zones (id, country_id, province_id)
      )
    `;

/** Liste du flux : colonnes du Web, plus `verification_status` (voir l'en-tête). */
export const FEED_LIST_COLUMNS = PRODUCTION_COLUMNS(true);
/** Fiche : colonnes de getPublicProductionDetail du Web, à l'identique. */
export const PRODUCTION_DETAIL_COLUMNS = PRODUCTION_COLUMNS(true);

function findActiveCampaign(raw: unknown): Row | null {
  const list = Array.isArray(raw) ? raw : raw ? [raw] : [];
  return (list as Row[]).find((c) => isCampaignActive(c as { status: string })) ?? null;
}

const asProductionStatus = (value: unknown): ProductionStatus =>
  (["draft", "planned", "growing", "harvested", "cancelled"] as const).includes(value as ProductionStatus)
    ? (value as ProductionStatus)
    : "planned";

function toFeedProduction(
  item: Row,
  context: ResellerLocationContext | null,
  lookup: Awaited<ReturnType<typeof fetchCampaignsAvailability>>
): FeedProduction | null {
  const id = text(item?.id), title = text(item?.title);
  const product = one(item?.product);
  const company = toCompanySummary(item?.company);
  if (!id || !title || !product || !company) return null;
  const unit = text(item.unit) ?? text(product.default_unit) ?? "";
  const active = findActiveCampaign(item.campaigns);
  let campaign: FeedProduction["campaign"] = null;
  if (active && text(active.id)) {
    const campaignId = String(active.id);
    const availability = resolveCampaignAvailability(lookup, campaignId);
    const base = isResellerEligibleForCampaign({
      reseller: context,
      campaign: { ...active, available_quantity: availability.available_quantity ?? 0 },
    });
    campaign = {
      id: campaignId,
      title: text(active.title) ?? "",
      unitPrice: num(active.unit_price),
      currency: text(active.currency) ?? "USD",
      unit,
      minOrderQuantity: num(active.min_order_quantity || 1, 1),
      availability: toAvailability(lookup, campaignId),
      access: toAccess(base, availability.availability_unavailable),
      endDate: text(active.end_date),
      destinationDeadlineDate: text(base.matchingDestination?.order_deadline_date),
      destinationCityName: text(base.matchingDestination?.city_name),
    };
  }
  return {
    id,
    title,
    productName: text(product.name) ?? "",
    category: text(product.category),
    imageUrl: text(item.main_image_url),
    expectedQuantity: num(item.expected_quantity),
    unit,
    status: asProductionStatus(item.status),
    company,
    campaign,
  };
}

export function createSupabaseFeedService(db: DbClient): FeedService {
  return {
    async listProductions(query) {
      const context = await readResellerContext(db, FEED_LOAD_FAILED_MESSAGE);
      if (!context.ok) return context;
      const page = Math.max(1, Math.floor(query.page || 1));
      const pageSize = FEED_PAGE_SIZE;
      const from = (page - 1) * pageSize;
      const to = from + pageSize - 1;
      try {
        // Recherche : produits et sociétés dont le nom correspond, puis OU avec titre et localisation (Web).
        const term = sanitizeFeedSearchTerm(query.search);
        let searchOr: string | null = null;
        if (term !== "") {
          const like = `%${term}%`;
          const [products, companies] = await Promise.all([
            db.from("products").select("id").ilike("name", like).limit(200),
            db.from("companies").select("id").ilike("name", like).limit(200),
          ]);
          // Le Web journalise ces échecs et continue sans eux ; le mobile fait de même.
          const productIds = ((products.data as Row[] | null) ?? []).map((p) => String(p.id));
          const companyIds = ((companies.data as Row[] | null) ?? []).map((c) => String(c.id));
          const clauses = [`title.ilike.${like}`, `location_name.ilike.${like}`];
          if (productIds.length > 0) clauses.push(`product_id.in.(${productIds.join(",")})`);
          if (companyIds.length > 0) clauses.push(`company_id.in.(${companyIds.join(",")})`);
          searchOr = clauses.join(",");
        }

        let q = db
          .from("productions")
          .select(FEED_LIST_COLUMNS, { count: "exact" })
          .eq("is_public", true)
          .in("status", [...FEED_VISIBLE_STATUSES])
          .order("created_at", { ascending: false })
          .order("id", { ascending: false });
        if (query.cycle !== "all" && (FEED_VISIBLE_STATUSES as readonly string[]).includes(query.cycle)) {
          q = q.eq("status", query.cycle);
        }
        if (query.category && query.category !== "all") q = q.eq("product.category", query.category);
        if (query.provinceId && query.provinceId !== "all") q = q.eq("company.province_id", query.provinceId);
        if (searchOr) q = q.or(searchOr);
        const { data, count, error } = await q.range(from, to);
        if (error) return failFrom(error, FEED_LOAD_FAILED_MESSAGE);

        const rows = (data as Row[] | null) ?? [];
        const actives = rows.map((r) => findActiveCampaign(r.campaigns)).filter((c): c is Row => c !== null);
        const lookup = await fetchCampaignsAvailability(db, actives.map((c) => String(c.id)));
        const items = rows
          .map((r) => toFeedProduction(r, context.data, lookup))
          .filter((p): p is FeedProduction => p !== null);
        return ok({ items, totalCount: count ?? 0, page, pageSize });
      } catch (thrown) {
        return failFrom(fromThrown(thrown), FEED_LOAD_FAILED_MESSAGE);
      }
    },

    async getFilterOptions() {
      try {
        const [categories, provinces] = await Promise.all([
          db
            .from("feed_categories")
            .select("id, name, image_url")
            .eq("is_active", true)
            .order("sort_order", { ascending: true })
            .order("name", { ascending: true }),
          db.from("provinces").select("id, name").order("name", { ascending: true }),
        ]);
        if (categories.error) return failFrom(categories.error, FEED_FILTERS_FAILED_MESSAGE);
        if (provinces.error) return failFrom(provinces.error, FEED_FILTERS_FAILED_MESSAGE);
        const options: FeedFilterOptions = {
          categories: ((categories.data as Row[] | null) ?? [])
            .filter((c) => text(c.name))
            .map((c) => ({ value: String(c.name), label: String(c.name), imageUrl: text(c.image_url) })),
          provinces: ((provinces.data as Row[] | null) ?? [])
            .filter((p) => text(p.id) && text(p.name))
            .map((p) => ({ id: String(p.id), name: String(p.name) })),
        };
        return ok(options);
      } catch (thrown) {
        return failFrom(fromThrown(thrown), FEED_FILTERS_FAILED_MESSAGE);
      }
    },

    async getProduction(productionId): Promise<Result<ProductionDetail>> {
      const context = await readResellerContext(db, PRODUCTION_LOAD_FAILED_MESSAGE);
      if (!context.ok) return context;
      try {
        const [detail, campaignRead] = await Promise.all([
          db
            .from("productions")
            .select(PRODUCTION_DETAIL_COLUMNS)
            .eq("id", productionId)
            .eq("is_public", true)
            .in("status", [...FEED_VISIBLE_STATUSES])
            .maybeSingle(),
          readActiveResellerCampaign(db, "production_id", productionId, context.data),
        ]);
        if (detail.error && isMalformedId(detail.error)) return fail("NOT_FOUND", PRODUCTION_NOT_FOUND_MESSAGE);
        if (detail.error) return failFrom(detail.error, PRODUCTION_LOAD_FAILED_MESSAGE);
        const item = detail.data as Row | null;
        if (!item) return fail("NOT_FOUND", PRODUCTION_NOT_FOUND_MESSAGE);
        const product = one(item.product);
        const company = toCompanySummary(item.company);
        if (!text(item.id) || !product || !company) return fail("UNKNOWN", PRODUCTION_LOAD_FAILED_MESSAGE);
        const status = asProductionStatus(item.status);
        // Lecture isolée de la campagne (Lot 2C) : une panne n'est jamais « aucune campagne ».
        const campaign: ProductionCampaignState = !campaignRead.ok
          ? { state: "unavailable" }
          : campaignRead.data
            ? { state: "open", offer: toCampaignOffer(campaignRead.data) }
            : { state: "none" };
        return ok({
          id: String(item.id),
          title: text(item.title) ?? "",
          description: text(item.description),
          imageUrl: text(item.main_image_url),
          productName: text(product.name) ?? "",
          category: text(product.category),
          expectedQuantity: num(item.expected_quantity),
          unit: text(item.unit) ?? text(product.default_unit) ?? "",
          status,
          locationName: text(item.location_name),
          season: {
            plantingStart: item.planting_start_month ?? null,
            plantingEnd: item.planting_end_month ?? null,
            harvestStart: item.harvest_start_month ?? null,
            harvestEnd: item.harvest_end_month ?? null,
          },
          company,
          campaign,
          // Règle d'affichage du Web (ResellerProductionDetailActions : canRequest) ; le serveur juge à l'envoi.
          demandAllowed: status === "growing" || status === "harvested",
        });
      } catch (thrown) {
        return failFrom(fromThrown(thrown), PRODUCTION_LOAD_FAILED_MESSAGE);
      }
    },

    async listBanners(): Promise<Result<FeedBanner[]>> {
      try {
        const { data, error } = await db
          .from("feed_banners")
          .select("id, title, subtitle, button_label, button_url, image_url")
          .eq("is_active", true)
          .order("sort_order", { ascending: true })
          .order("created_at", { ascending: false });
        if (error) return failFrom(error, BANNERS_LOAD_FAILED_MESSAGE);
        return ok(
          ((data as Row[] | null) ?? [])
            .filter((b) => text(b.id) && text(b.title))
            .map((b) => ({
              id: String(b.id),
              title: String(b.title),
              subtitle: text(b.subtitle),
              buttonLabel: text(b.button_label),
              buttonUrl: text(b.button_url),
              image: text(b.image_url),
            }))
        );
      } catch (thrown) {
        return failFrom(fromThrown(thrown), BANNERS_LOAD_FAILED_MESSAGE);
      }
    },
  };
}
