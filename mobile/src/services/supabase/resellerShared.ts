/**
 * Lectures et traductions communes aux services de l'espace Revendeur (flux, campagnes, fiches).
 * Mêmes requêtes que le Web (src/app/dashboard/reseller/page.tsx, productions/[id]/page.tsx,
 * src/lib/queries/feed.ts, campaigns.ts) ; valeurs calculées par les copies des modules purs du Web
 * (./rules), le serveur restant seul juge à l'écriture (create_order_with_reservation refait tout).
 */
import type { Availability, CompanySummary, EligibilityReason, OrderAccess } from "@/domain/reseller";
import { fail, ok, type Result } from "../contracts";
import type { DbClient } from "./client";
import { UNAUTHENTICATED_MESSAGE, failFrom, fromThrown } from "./errors";
import {
  applyAvailabilityToEligibility,
  chunkIds,
  resolveCampaignAvailability,
  toCampaignAvailabilityLookup,
  type CampaignAvailabilityLookup,
} from "./rules/campaignAvailability";
import type { CampaignEligibilityResult, ResellerLocationContext } from "./rules/campaignEligibility";

// Lignes PostgREST avec jointures : forme souple, lue champ par champ.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type Row = Record<string, any>;

/** Jointure rendue en objet ou en tableau d'un élément selon la relation : premier élément. */
export function one<T = Row>(value: unknown): T | null {
  if (Array.isArray(value)) return (value[0] as T | undefined) ?? null;
  return (value as T | null | undefined) ?? null;
}

export function text(value: unknown): string | null {
  return typeof value === "string" && value !== "" ? value : null;
}

export function num(value: unknown, fallback = 0): number {
  const n = Number(value);
  return Number.isFinite(n) ? n : fallback;
}

/** Territoire du revendeur, lu comme le Web (colonnes de src/app/dashboard/reseller/page.tsx). */
export const RESELLER_CONTEXT_COLUMNS =
  "id, country_id, province_id, city, delivery_address, provinces (id, name, code), countries (id, name, code)";

/**
 * Territoire du revendeur connecté. Sans session : UNAUTHENTICATED. Ligne absente : `null` (le
 * module d'éligibilité rend alors le message du Web). Panne : erreur, jamais un territoire vide.
 */
export async function readResellerContext(
  db: DbClient,
  fallback: string
): Promise<Result<ResellerLocationContext | null>> {
  try {
    const { data: auth, error: authError } = await db.auth.getSession();
    if (authError) return failFrom(authError, fallback);
    const userId = auth.session?.user.id;
    if (!userId) return fail("UNAUTHENTICATED", UNAUTHENTICATED_MESSAGE);
    const { data, error } = await db.from("resellers").select(RESELLER_CONTEXT_COLUMNS).eq("id", userId).maybeSingle();
    if (error) return failFrom(error, fallback);
    return ok((data as ResellerLocationContext | null) ?? null);
  } catch (thrown) {
    return failFrom(fromThrown(thrown), fallback);
  }
}

/** Disponible agrégé (RPC get_campaigns_available_quantity), par lots ; erreur = disponibilité inconnue. */
export async function fetchCampaignsAvailability(db: DbClient, campaignIds: string[]): Promise<CampaignAvailabilityLookup> {
  const chunks = chunkIds(campaignIds);
  if (chunks.length === 0) return toCampaignAvailabilityLookup([], false);
  const rows: Array<{ campaign_id: string; available_quantity: number | string | null }> = [];
  try {
    for (const ids of chunks) {
      const { data, error } = await db.rpc("get_campaigns_available_quantity", { p_campaign_ids: ids });
      if (error) return toCampaignAvailabilityLookup(null, true);
      rows.push(...((data as typeof rows | null) ?? []));
    }
  } catch {
    return toCampaignAvailabilityLookup(null, true);
  }
  return toCampaignAvailabilityLookup(rows, false);
}

export function toAvailability(lookup: CampaignAvailabilityLookup, campaignId: string): Availability {
  const resolved = resolveCampaignAvailability(lookup, campaignId);
  return resolved.available_quantity === null ? { known: false } : { known: true, quantity: resolved.available_quantity };
}

const KNOWN_REASONS: readonly EligibilityReason[] = [
  "ORDER_ALLOWED",
  "REGION_NOT_ELIGIBLE",
  "COUNTRY_NOT_ELIGIBLE",
  "PROVINCE_NOT_SERVED",
  "CAMPAIGN_NOT_OPEN",
  "DESTINATION_DEADLINE_EXPIRED",
  "OUT_OF_STOCK",
  "UNAUTHENTICATED",
  "PROFILE_INCOMPLETE",
];

/** Accès du revendeur : éligibilité du module du Web, puis disponibilité illisible appliquée (Web). */
export function toAccess(base: CampaignEligibilityResult, availabilityUnavailable: boolean): OrderAccess {
  const applied = applyAvailabilityToEligibility(base, availabilityUnavailable);
  const reason = (KNOWN_REASONS as readonly string[]).includes(applied.reason) ? (applied.reason as EligibilityReason) : null;
  return { isEligible: base.eligible, canOrder: applied.canOrder, reason, message: applied.canOrder ? null : applied.message };
}

/** Société jointe (companies) : nom, logo, ville, province et pays ; vérifiée si `verification_status = 'verified'`. */
export function toCompanySummary(raw: unknown): CompanySummary | null {
  const c = one(raw);
  const id = text(c?.id), name = text(c?.name);
  if (!c || !id || !name) return null;
  return {
    id,
    name,
    logoUrl: text(c.logo_url),
    city: text(c.city),
    provinceName: text(one(c.provinces)?.name),
    countryName: text(one(c.countries)?.name),
    verified: c.verification_status === "verified",
  };
}
