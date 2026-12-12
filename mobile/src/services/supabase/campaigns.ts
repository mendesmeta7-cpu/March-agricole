/**
 * `CampaignService` sur Supabase (espace Revendeur) : mêmes lectures que le Web
 * (src/lib/queries/campaigns.ts : getResellerCampaigns, readActiveResellerCampaign ; compteur de
 * src/app/dashboard/reseller/page.tsx). Statut effectif, éligibilité et disponible : copies des
 * modules purs du Web (./rules) et RPC get_campaigns_available_quantity. Le serveur reste seul juge à
 * la commande (create_order_with_reservation).
 *
 * Dépôts (`campaign_depots`) : lisibles par un compte connecté ; la migration 034 les retire aux
 * visiteurs sans compte, sans effet pour le mobile (toujours connecté dans l'espace Revendeur).
 */
import type { CampaignDestination, CampaignOffer, Depot, ResellerCampaign } from "@/domain/reseller";
import { fail, ok, type CampaignService, type Result } from "../contracts";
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
import type { CampaignAvailabilityLookup } from "./rules/campaignAvailability";
import { resolveCampaignAvailability } from "./rules/campaignAvailability";
import { isResellerEligibleForCampaign, type ResellerLocationContext } from "./rules/campaignEligibility";
import { getEffectiveCampaignStatus, isCampaignActive } from "./rules/campaignStatus";

export const CAMPAIGNS_LOAD_FAILED_MESSAGE = "Impossible de charger les campagnes.";
export const CAMPAIGN_LOAD_FAILED_MESSAGE = "Impossible de charger cette campagne.";
export const CAMPAIGN_NOT_FOUND_MESSAGE = "Cette campagne n'est pas ou plus ouverte.";

/** Colonnes de getResellerCampaigns et readActiveResellerCampaign (Web), à l'identique. */
export const RESELLER_CAMPAIGN_COLUMNS = `
      id,
      company_id,
      production_id,
      product_id,
      title,
      description,
      marketable_quantity,
      unit,
      unit_price,
      currency,
      min_order_quantity,
      start_date,
      end_date,
      availability_period,
      status,
      created_at,
      updated_at,
      company:companies!inner (
        id,
        name,
        slug,
        logo_url,
        city,
        verification_status,
        provinces (name),
        countries (name)
      ),
      product:products!inner (
        id,
        name,
        category,
        default_unit,
        image_url
      ),
      production:productions!inner (
        id,
        title,
        main_image_url,
        expected_quantity,
        unit,
        period_start,
        period_end,
        status
      ),
      delivery_zones:campaign_delivery_zones (
        id,
        campaign_id,
        country_id,
        province_id,
        provinces (
          id,
          name,
          code
        )
      ),
      destinations:campaign_destinations (
        id,
        campaign_id,
        province_id,
        city_name,
        expected_arrival_date,
        order_deadline_date,
        previous_arrival_date,
        created_at,
        provinces (
          id,
          name,
          code
        ),
        depots:campaign_depots (
          id,
          campaign_destination_id,
          campaign_id,
          name,
          commune,
          quartier,
          address,
          complement,
          created_at
        )
      )
    `;

function toDepot(raw: Row): Depot | null {
  const id = text(raw?.id), name = text(raw?.name);
  if (!id || !name) return null;
  return {
    id,
    name,
    commune: text(raw.commune) ?? "",
    quartier: text(raw.quartier),
    address: text(raw.address) ?? "",
    complement: text(raw.complement),
  };
}

function toDestination(raw: Row): CampaignDestination | null {
  const id = text(raw?.id);
  if (!id) return null;
  return {
    id,
    cityName: text(raw.city_name) ?? "",
    provinceName: text(one(raw.provinces)?.name),
    expectedArrivalDate: text(raw.expected_arrival_date),
    previousArrivalDate: text(raw.previous_arrival_date),
    orderDeadlineDate: text(raw.order_deadline_date),
    depots: (Array.isArray(raw.depots) ? raw.depots : []).map(toDepot).filter((d: Depot | null): d is Depot => d !== null),
  };
}

/** Campagne vue par le revendeur (même calcul que la fin de getResellerCampaigns du Web). */
export function toResellerCampaign(
  item: Row,
  context: ResellerLocationContext | null,
  lookup: CampaignAvailabilityLookup
): ResellerCampaign | null {
  const id = text(item?.id), title = text(item?.title);
  const company = toCompanySummary(item?.company);
  const product = one(item?.product), production = one(item?.production);
  if (!id || !title || !company || !product) return null;

  const deliveryZones = (Array.isArray(item.delivery_zones) ? item.delivery_zones : []).map((zone: Row) => ({
    ...zone,
    provinces: one(zone.provinces),
  }));
  const destinations = (Array.isArray(item.destinations) ? item.destinations : []).map((dest: Row) => ({
    ...dest,
    provinces: one(dest.provinces),
    depots: dest.depots || [],
  }));
  const availability = resolveCampaignAvailability(lookup, id);
  const base = isResellerEligibleForCampaign({
    reseller: context,
    campaign: {
      ...item,
      available_quantity: availability.available_quantity ?? 0,
      delivery_zones: deliveryZones,
      destinations,
    },
  });
  const served = deliveryZones.map((z: Row) => text(z.provinces?.name)).filter((n: string | null): n is string => n !== null);

  return {
    id,
    title,
    description: text(item.description),
    productName: text(product.name) ?? "",
    category: text(product.category),
    imageUrl: text(production?.main_image_url) ?? text(product.image_url),
    status: getEffectiveCampaignStatus(item as { status: string }),
    company,
    unitPrice: num(item.unit_price),
    currency: text(item.currency) ?? "USD",
    unit: text(item.unit) ?? text(production?.unit) ?? "",
    minOrderQuantity: num(item.min_order_quantity || 1, 1),
    availability: toAvailability(lookup, id),
    startDate: text(item.start_date),
    endDate: text(item.end_date),
    destinations: destinations.map(toDestination).filter((d: CampaignDestination | null): d is CampaignDestination => d !== null),
    servedProvinces: Array.from(new Set(served)),
    access: toAccess(base, availability.availability_unavailable),
    assignedDestinationId: text(base.matchingDestination?.id),
    destinationDeadlineDate: text(base.matchingDestination?.order_deadline_date),
    destinationCityName: text(base.matchingDestination?.city_name),
  };
}

export function toCampaignOffer(c: ResellerCampaign): CampaignOffer {
  return {
    id: c.id,
    title: c.title,
    unitPrice: c.unitPrice,
    currency: c.currency,
    unit: c.unit,
    minOrderQuantity: c.minOrderQuantity,
    availability: c.availability,
    access: c.access,
    endDate: c.endDate,
    destinationDeadlineDate: c.destinationDeadlineDate,
    destinationCityName: c.destinationCityName,
  };
}

/** Identifiant mal formé (SQLSTATE 22P02) : absence réelle, pas une panne (Lot 2C du Web). */
export const isMalformedId = (error: { code?: string | null } | null | undefined) => error?.code === "22P02";

/**
 * Campagne active d'une production, ou campagne par identifiant (readActiveResellerCampaign du Web) :
 * `null` si aucune campagne effectivement ouverte ; erreur si la lecture échoue (jamais « aucune »).
 */
export async function readActiveResellerCampaign(
  db: DbClient,
  column: "production_id" | "id",
  value: string,
  context: ResellerLocationContext | null
): Promise<Result<ResellerCampaign | null>> {
  try {
    const { data, error } = await db
      .from("campaigns")
      .select(RESELLER_CAMPAIGN_COLUMNS)
      .eq(column, value)
      .eq("status", "active")
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();
    if (error && column === "id" && isMalformedId(error)) return ok(null);
    if (error) return failFrom(error, CAMPAIGN_LOAD_FAILED_MESSAGE);
    const item = data as Row | null;
    if (!item || !isCampaignActive(item as { status: string })) return ok(null);
    const lookup = await fetchCampaignsAvailability(db, [String(item.id)]);
    const campaign = toResellerCampaign(item, context, lookup);
    return campaign ? ok(campaign) : fail("UNKNOWN", CAMPAIGN_LOAD_FAILED_MESSAGE);
  } catch (thrown) {
    return failFrom(fromThrown(thrown), CAMPAIGN_LOAD_FAILED_MESSAGE);
  }
}

const provinceName = (context: ResellerLocationContext | null) => text(one(context?.provinces)?.name);

export function createSupabaseCampaignService(db: DbClient): CampaignService {
  async function getForReseller(campaignId: string): Promise<Result<ResellerCampaign>> {
    const context = await readResellerContext(db, CAMPAIGN_LOAD_FAILED_MESSAGE);
    if (!context.ok) return context;
    const read = await readActiveResellerCampaign(db, "id", campaignId, context.data);
    if (!read.ok) return read;
    return read.data ? ok(read.data) : fail("NOT_FOUND", CAMPAIGN_NOT_FOUND_MESSAGE);
  }

  return {
    async listForReseller() {
      const context = await readResellerContext(db, CAMPAIGNS_LOAD_FAILED_MESSAGE);
      if (!context.ok) return context;
      try {
        const { data, error } = await db
          .from("campaigns")
          .select(RESELLER_CAMPAIGN_COLUMNS)
          .eq("status", "active")
          .order("created_at", { ascending: false });
        if (error) return failFrom(error, CAMPAIGNS_LOAD_FAILED_MESSAGE);
        const active = ((data as Row[] | null) ?? []).filter((item) => isCampaignActive(item as { status: string }));
        const lookup = await fetchCampaignsAvailability(db, active.map((item) => String(item.id)));
        const campaigns = active
          .map((item) => toResellerCampaign(item, context.data, lookup))
          .filter((c): c is ResellerCampaign => c !== null);
        return ok({ campaigns, resellerProvinceName: provinceName(context.data) });
      } catch (thrown) {
        return failFrom(fromThrown(thrown), CAMPAIGNS_LOAD_FAILED_MESSAGE);
      }
    },

    getForReseller,

    async getOrderContext(campaignId) {
      const context = await readResellerContext(db, CAMPAIGN_LOAD_FAILED_MESSAGE);
      if (!context.ok) return context;
      const read = await readActiveResellerCampaign(db, "id", campaignId, context.data);
      if (!read.ok) return read;
      if (!read.data) return fail("NOT_FOUND", CAMPAIGN_NOT_FOUND_MESSAGE);
      return ok({
        campaign: read.data,
        resellerProvinceName: provinceName(context.data),
        defaultCity: text(context.data?.city),
        defaultAddress: text(context.data?.delivery_address),
      });
    },

    async countOpen() {
      try {
        const { data, error } = await db
          .from("campaigns")
          .select("id, status, start_date, end_date, campaign_destinations (order_deadline_date)")
          .eq("status", "active");
        // Une panne n'est jamais un zéro (ADR-066).
        if (error) return failFrom(error, CAMPAIGNS_LOAD_FAILED_MESSAGE);
        return ok(((data as Row[] | null) ?? []).filter((c) => isCampaignActive(c as { status: string })).length);
      } catch (thrown) {
        return failFrom(fromThrown(thrown), CAMPAIGNS_LOAD_FAILED_MESSAGE);
      }
    },
  };
}
