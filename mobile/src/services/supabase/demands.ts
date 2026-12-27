/**
 * `DemandService` sur Supabase (espace Revendeur), 2026-12-06. Lectures : même requête que le Web,
 * src/lib/queries/demands.ts (getResellerDemands), filtrée sur le revendeur connecté ; listes du
 * formulaire : mêmes lectures que src/app/dashboard/reseller/demands/page.tsx.
 *
 * - Politique `demands_select` : l'auteur lit toutes ses demandes ; les sociétés lisent les demandes
 *   actives ou qui les visent. Le filtre `reseller_id` garantit qu'aucune demande d'un autre
 *   revendeur n'est jamais montrée ici, même si une politique plus large l'autorisait.
 * - Propositions : celles que la RLS de `demand_responses` laisse lire à l'auteur de la demande.
 *   Sociétés : nom seulement (aucune coordonnée lue).
 * - Écritures : les fonctions de MP-3a seulement (create_general_demand, create_production_demand,
 *   update_demand, cancel_demand ; supabase/migrations/20261206000042_mp3a_demandes_par_rpc.sql,
 *   appliquée en production le 2026-12-14, ADR-099), avec les paramètres du Web
 *   (src/lib/actions/demands.ts). Elles refont tous les contrôles en base et notifient les sociétés
 *   dans la même transaction ; leurs refus (P0001) sont montrés tels quels. Aucune écriture directe
 *   dans `demands` : MP-3b l'a fermée en base le 2026-12-14 (S-04, ADR-100). Base sans MP-3a
 *   (fonction absente) : NOT_CONNECTED, rien n'est écrit. Toutes ces écritures restent refusées sur le
 *   téléphone par le verrou `writeGate.ts` tant que la porte G3 n'est pas franchie.
 * - Refus d'une proposition (054, ADR-110) : fonction refuse_demand_response, seule à pouvoir l'écrire.
 *   Base sans la 054 : lectures sans ses deux colonnes, « Refuser » non proposé (rules/proposalRefusal.ts).
 * - Une société peut avoir plusieurs propositions pour la même demande (ADR-112) : toutes sont lues, celles
 *   qui attendent une décision en premier, avec leur numéro (rules/demandResponses.ts).
 * - Non envoyés, comme sur le Web : société ciblée d'une demande générale et date d'une demande sur
 *   production (guide mobile §7.10).
 */
import { REFUSAL_TEXTS } from "@/domain/demands";
import type {
  DemandFormOptions,
  DemandProposal,
  DemandWriteResult,
  ProposalStatus,
  ResellerDemand,
} from "@/domain/demands";
import { normalizeStatus } from "@/domain/status";
import { fail, ok, type DemandService, type Result } from "../contracts";
import { isMalformedId } from "./campaigns";
import type { DbClient, DbQuery, DbResponse } from "./client";
import { currentUserId } from "./companyShared";
import { failFrom, fromThrown } from "./errors";
import { num, one, text, type Row } from "./resellerShared";
import { isMissingRpcFunction } from "./rules/demandRpc";
import { pendingFirst, proposalNumbers } from "./rules/demandResponses";
import { createRefusalReader, refusalFields } from "./rules/proposalRefusal";

export const DEMANDS_LOAD_FAILED_MESSAGE = "Lecture des demandes impossible.";
export const DEMAND_LOAD_FAILED_MESSAGE = "Impossible de charger cette demande.";
export const DEMAND_NOT_FOUND_MESSAGE = "Demande introuvable.";
export const DEMAND_FORM_LOAD_FAILED_MESSAGE = "Impossible de charger le formulaire de demande.";

/** Messages de succès et de repli des actions du Web (src/lib/actions/demands.ts), mot pour mot. */
export const GENERAL_DEMAND_CREATED_MESSAGE =
  "Votre demande générale d'approvisionnement a été enregistrée et transmise aux producteurs.";
export const PRODUCTION_DEMAND_CREATED_MESSAGE =
  "Votre demande sur cette production a été enregistrée avec succès. L'exploitant a été notifié.";
export const DEMAND_UPDATED_MESSAGE = "Demande mise à jour avec succès.";
export const DEMAND_CANCELLED_MESSAGE = "Demande annulée. Elle ne sera plus comptabilisée dans l'analyse de marché.";
export const GENERAL_DEMAND_FAILED_MESSAGE =
  "La publication de votre demande a échoué. Veuillez vérifier vos informations et réessayer.";
export const PRODUCTION_DEMAND_FAILED_MESSAGE = "L'enregistrement de votre demande a échoué. Veuillez réessayer.";
export const DEMAND_UPDATE_FAILED_MESSAGE = "La modification de la demande a échoué. Veuillez réessayer.";
export const DEMAND_CANCEL_FAILED_MESSAGE = "L'annulation de la demande a échoué. Veuillez réessayer.";
/** Fonctions de MP-3a absentes de la base (base où la migration n'est pas appliquée) : rien n'est écrit. */
export const DEMAND_WRITES_NOT_AVAILABLE_MESSAGE =
  "Action pas encore disponible dans l'application (demandes : migration MP-3a non appliquée). Utilisez le site Web Radiza.";

/** Refus d'une proposition (054) : message de la fonction en cas de succès, montré tel quel. */
export const PROPOSAL_NOT_FOUND_MESSAGE = "Proposition introuvable.";
export const PROPOSAL_REFUSAL_FAILED_MESSAGE = "L'envoi de votre refus a échoué. Veuillez réessayer.";
export const PROPOSAL_REFUSAL_NOT_AVAILABLE_MESSAGE =
  "Le refus d'une proposition n'est pas encore disponible sur ce serveur. Rien n'a été envoyé.";

/** getResellerDemands du Web ; sociétés : identifiant et nom seulement. */
export const RESELLER_DEMAND_COLUMNS = `
      id,
      reseller_id,
      demand_type,
      product_id,
      production_id,
      target_company_id,
      quantity,
      unit,
      country_id,
      province_id,
      city,
      target_period_start,
      target_period_end,
      notes,
      status,
      created_at,
      product:products (
        id,
        name,
        category,
        default_unit,
        image_url
      ),
      province:provinces (
        id,
        name,
        code
      ),
      country:countries (
        id,
        name,
        code
      ),
      target_company:companies (
        id,
        name
      ),
      production:productions (
        id,
        title,
        main_image_url,
        status,
        expected_quantity,
        unit,
        location_name
      ),
      responses:demand_responses (
        id,
        company_id,
        status,
        proposed_quantity,
        unit,
        unit_price,
        currency,
        message,
        estimated_delivery_date,
        reseller_refused_at,
        reseller_refusal_reason,
        created_at,
        updated_at,
        company:companies (
          id,
          name
        ),
        production:productions (
          id,
          title
        )
      )
    `;

const PROPOSAL_STATUSES: readonly ProposalStatus[] = ["proposed", "refused", "accepted", "ordered", "cancelled"];
const rows = (value: unknown): Row[] => (Array.isArray(value) ? (value as Row[]) : []);
const dateOnly = (value: unknown) => {
  const t = text(value);
  return t ? t.slice(0, 10) : null;
};

function toProposal(r: Row, numbers: ReadonlyMap<string, number>): DemandProposal | null {
  const id = text(r.id);
  const status = PROPOSAL_STATUSES.find((s) => s === r.status);
  if (!id || !status) return null;
  return {
    id,
    status,
    proposalNumber: numbers.get(id) ?? null,
    companyName: text(one(r.company)?.name),
    productionTitle: text(one(r.production)?.title),
    proposedQuantity: num(r.proposed_quantity),
    unit: text(r.unit),
    unitPrice: num(r.unit_price),
    currency: text(r.currency) ?? "",
    message: text(r.message),
    createdAt: text(r.created_at) ?? "",
    updatedAt: text(r.updated_at),
    estimatedDeliveryDate: dateOnly(r.estimated_delivery_date),
    ...refusalFields(r),
  };
}

export function toResellerDemand(row: Row): ResellerDemand | null {
  const id = text(row.id);
  if (!id) return null;
  const product = one(row.product);
  const province = one(row.province);
  const country = one(row.country);
  const target = one(row.target_company);
  const production = one(row.production);
  const responses = rows(row.responses);
  const numbers = proposalNumbers(responses);
  return {
    id,
    type: row.demand_type === "production" ? "production" : "general",
    status: normalizeStatus("demand", text(row.status)),
    productId: text(row.product_id) ?? "",
    productName: text(product?.name) ?? "",
    productCategory: text(product?.category),
    productImageUrl: text(product?.image_url),
    quantity: num(row.quantity),
    unit: text(row.unit) ?? "",
    countryId: text(row.country_id) ?? "",
    countryName: text(country?.name) ?? "",
    countryCode: text(country?.code) ?? "",
    provinceId: text(row.province_id) ?? "",
    provinceName: text(province?.name) ?? "",
    city: text(row.city),
    periodStart: dateOnly(row.target_period_start),
    periodEnd: dateOnly(row.target_period_end),
    notes: text(row.notes),
    createdAt: text(row.created_at) ?? "",
    targetCompany: target && text(target.id) ? { id: text(target.id) ?? "", name: text(target.name) ?? "" } : null,
    production:
      production && text(production.id)
        ? {
            id: text(production.id) ?? "",
            title: text(production.title) ?? "",
            imageUrl: text(production.main_image_url),
            expectedQuantity: num(production.expected_quantity),
            unit: text(production.unit) ?? "",
            locationName: text(production.location_name),
          }
        : null,
    proposals: pendingFirst(responses)
      .map((r) => toProposal(r, numbers))
      .filter((p): p is DemandProposal => p !== null),
  };
}

export function createSupabaseDemandService(db: DbClient): DemandService {
  const readWithRefusal = createRefusalReader();

  const readMine = async (demandId: string): Promise<Result<ResellerDemand>> => {
    const user = await currentUserId(db, DEMAND_LOAD_FAILED_MESSAGE);
    if (!user.ok) return user;
    try {
      const { data, error } = await readWithRefusal(RESELLER_DEMAND_COLUMNS, (columns) =>
        db.from("demands").select(columns).eq("id", demandId).eq("reseller_id", user.data).maybeSingle()
      );
      if (error) {
        if (isMalformedId(error)) return fail("NOT_FOUND", DEMAND_NOT_FOUND_MESSAGE);
        return failFrom(error, DEMAND_LOAD_FAILED_MESSAGE);
      }
      const demand = data ? toResellerDemand(data as Row) : null;
      return demand ? ok(demand) : fail("NOT_FOUND", DEMAND_NOT_FOUND_MESSAGE);
    } catch (thrown) {
      return failFrom(fromThrown(thrown), DEMAND_LOAD_FAILED_MESSAGE);
    }
  };

  return {
    async listMine(): Promise<Result<ResellerDemand[]>> {
      const user = await currentUserId(db, DEMANDS_LOAD_FAILED_MESSAGE);
      if (!user.ok) return user;
      try {
        const { data, error } = await readWithRefusal(RESELLER_DEMAND_COLUMNS, (columns) =>
          db.from("demands").select(columns).eq("reseller_id", user.data).order("created_at", { ascending: false })
        );
        if (error) return failFrom(error, DEMANDS_LOAD_FAILED_MESSAGE);
        return ok(rows(data).map(toResellerDemand).filter((d): d is ResellerDemand => d !== null));
      } catch (thrown) {
        return failFrom(fromThrown(thrown), DEMANDS_LOAD_FAILED_MESSAGE);
      }
    },

    getMine: readMine,

    async getMineByProposal(proposalId: string): Promise<Result<ResellerDemand>> {
      try {
        // Politique de lecture des propositions : seul l'auteur de la demande (ou la société) la voit.
        const { data, error } = await db.from("demand_responses").select("demand_id").eq("id", proposalId).maybeSingle();
        if (error) {
          if (isMalformedId(error)) return fail("NOT_FOUND", DEMAND_NOT_FOUND_MESSAGE);
          return failFrom(error, DEMAND_LOAD_FAILED_MESSAGE);
        }
        const demandId = data ? text((data as Row).demand_id) : null;
        return demandId ? readMine(demandId) : fail("NOT_FOUND", DEMAND_NOT_FOUND_MESSAGE);
      } catch (thrown) {
        return failFrom(fromThrown(thrown), DEMAND_LOAD_FAILED_MESSAGE);
      }
    },

    async getFormOptions(): Promise<Result<DemandFormOptions>> {
      const user = await currentUserId(db, DEMAND_FORM_LOAD_FAILED_MESSAGE);
      if (!user.ok) return user;
      const [reseller, products, countries, provinces, companies] = await Promise.all([
        readRow(db.from("resellers").select("id, province_id, country_id").eq("id", user.data).maybeSingle()),
        readList(
          db
            .from("products")
            .select("id, name, category, default_unit")
            .eq("is_global", true)
            .eq("is_active", true)
            .order("name", { ascending: true }),
          (r) => {
            const id = text(r.id), name = text(r.name);
            return id && name ? { id, name, category: text(r.category), defaultUnit: text(r.default_unit) } : null;
          }
        ),
        readList(db.from("countries").select("id, code, name").eq("is_active", true).order("name"), (r) => {
          const id = text(r.id), name = text(r.name);
          return id && name ? { id, code: text(r.code) ?? "", name } : null;
        }),
        readList(db.from("provinces").select("id, country_id, name").order("name"), (r) => {
          const id = text(r.id), name = text(r.name), countryId = text(r.country_id);
          return id && name && countryId ? { id, countryId, name } : null;
        }),
        readList(db.from("companies").select("id, name").eq("is_active", true).order("name"), (r) => {
          const id = text(r.id), name = text(r.name);
          return id && name ? { id, name } : null;
        }),
      ]);
      return ok({
        products,
        countries,
        provinces,
        companies,
        resellerCountryId: text(reseller?.country_id),
        resellerProvinceId: text(reseller?.province_id),
      });
    },

    async createGeneral(input): Promise<Result<DemandWriteResult>> {
      const r = await callDemandRpc(db, "create_general_demand", {
        p_product_id: blank(input.productId),
        p_quantity: input.quantity,
        p_unit: blank(input.unit),
        p_country_id: blank(input.countryId),
        p_province_id: blank(input.provinceId),
        p_city: blank(input.city),
        p_target_period_start: blank(input.periodStart),
        p_target_period_end: blank(input.periodEnd),
        p_notes: blank(input.notes),
      }, GENERAL_DEMAND_FAILED_MESSAGE);
      if (!r.ok) return r;
      return typeof r.data === "string" && r.data
        ? ok({ demandId: r.data, message: GENERAL_DEMAND_CREATED_MESSAGE })
        : fail("UNKNOWN", GENERAL_DEMAND_FAILED_MESSAGE);
    },

    async update(demandId, input): Promise<Result<DemandWriteResult>> {
      const r = await callDemandRpc(db, "update_demand", {
        p_demand_id: blank(demandId),
        p_quantity: input.quantity,
        p_unit: blank(input.unit),
        p_country_id: blank(input.countryId),
        p_province_id: blank(input.provinceId),
        p_city: blank(input.city),
        p_target_period_start: blank(input.periodStart),
        p_target_period_end: blank(input.periodEnd),
        p_notes: blank(input.notes),
      }, DEMAND_UPDATE_FAILED_MESSAGE, { malformedId: DEMAND_NOT_FOUND_MESSAGE });
      return r.ok ? ok({ demandId, message: DEMAND_UPDATED_MESSAGE }) : r;
    },

    async createOnProduction(input): Promise<Result<DemandWriteResult>> {
      const r = await callDemandRpc(db, "create_production_demand", {
        p_production_id: blank(input.productionId),
        p_quantity: input.quantity,
        p_province_id: blank(input.provinceId),
        p_city: blank(input.city),
        p_notes: blank(input.notes),
      }, PRODUCTION_DEMAND_FAILED_MESSAGE);
      if (!r.ok) return r;
      return typeof r.data === "string" && r.data
        ? ok({ demandId: r.data, message: PRODUCTION_DEMAND_CREATED_MESSAGE })
        : fail("UNKNOWN", PRODUCTION_DEMAND_FAILED_MESSAGE);
    },

    async cancel(demandId): Promise<Result<DemandWriteResult>> {
      const r = await callDemandRpc(db, "cancel_demand", { p_demand_id: blank(demandId) }, DEMAND_CANCEL_FAILED_MESSAGE, {
        malformedId: DEMAND_NOT_FOUND_MESSAGE,
      });
      return r.ok ? ok({ demandId, message: DEMAND_CANCELLED_MESSAGE }) : r;
    },

    async refuseProposal(proposalId, reason, seenVersion): Promise<Result<{ message: string }>> {
      const r = await callDemandRpc(db, "refuse_demand_response", {
        p_demand_response_id: blank(proposalId),
        p_reason: blank(reason),
        p_expected_updated_at: blank(seenVersion),
      }, PROPOSAL_REFUSAL_FAILED_MESSAGE, {
        malformedId: PROPOSAL_NOT_FOUND_MESSAGE,
        notAvailable: PROPOSAL_REFUSAL_NOT_AVAILABLE_MESSAGE,
      });
      if (!r.ok) return r;
      return ok({ message: typeof r.data === "string" && r.data ? r.data : REFUSAL_TEXTS.doneFallback });
    },
  };
}

/** Texte saisi ou identifiant : sans espaces autour, ou `null` s'il est vide (NULLIF des fonctions). */
const blank = (value: string | null | undefined) => (value ?? "").trim() || null;

interface DemandRpcMessages {
  /** Identifiant mal formé (22P02) : message « … introuvable. », comme en lecture. */
  malformedId?: string;
  /** Fonction absente de la base (migration non appliquée). */
  notAvailable?: string;
}

/**
 * Appel d'une fonction de MP-3a ou de la 054 pour le compte connecté. Fonction absente (migration non
 * appliquée) : NOT_CONNECTED, rien n'est écrit.
 */
async function callDemandRpc(
  db: DbClient,
  fn: string,
  args: Record<string, unknown>,
  fallback: string,
  messages: DemandRpcMessages = {}
): Promise<Result<unknown>> {
  const user = await currentUserId(db, fallback);
  if (!user.ok) return user;
  try {
    const { data, error } = await db.rpc(fn, args);
    if (error) {
      if (isMissingRpcFunction(error)) {
        return fail("NOT_CONNECTED", messages.notAvailable ?? DEMAND_WRITES_NOT_AVAILABLE_MESSAGE);
      }
      if (messages.malformedId && isMalformedId(error)) return fail("NOT_FOUND", messages.malformedId);
      return failFrom(error, fallback);
    }
    return ok(data);
  } catch (thrown) {
    return failFrom(fromThrown(thrown), fallback);
  }
}

/** Ligne lue, ou `null` si la lecture échoue (le territoire du profil n'est alors pas proposé, comme sur le Web). */
async function readRow(query: PromiseLike<DbResponse<unknown>>): Promise<Row | null> {
  try {
    const { data, error } = await query;
    return error || !data || typeof data !== "object" ? null : (data as Row);
  } catch {
    return null;
  }
}

/** Liste lue, ou `null` si la lecture échoue : jamais présentée comme vide (Lot 2C du Web). */
async function readList<T>(query: DbQuery, map: (row: Row) => T | null): Promise<T[] | null> {
  try {
    const { data, error } = await query;
    if (error) return null;
    return rows(data).map(map).filter((x): x is T => x !== null);
  } catch {
    return null;
  }
}
