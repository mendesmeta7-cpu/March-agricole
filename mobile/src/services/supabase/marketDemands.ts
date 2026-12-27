/**
 * `MarketDemandService` sur Supabase (espace Société), LECTURES seulement (2026-12-06). Mêmes
 * lectures que le Web : src/app/dashboard/company/demands/page.tsx et [id]/page.tsx,
 * src/lib/queries/demands.ts (getCompanyGeneralDemands, getDemandById, getAggregatedMarketDemands)
 * et src/lib/queries/products.ts (getCatalogProducts).
 *
 * - Demandes : générales actives, ou actives qui ciblent la société (filtre du Web ; la politique
 *   `demands_select` ne donne rien d'autre à une société). Celles qu'elle a refusées sont retirées
 *   (mission corrective A2). Lecture principale : son échec rend la page indisponible.
 * - Réponses de la société : seulement les siennes (`company_id`), lues à part sur la fiche ; illisibles
 *   → `proposalUnavailable` (le formulaire de proposition reste bloqué, Lot 2C). Une société peut avoir
 *   plusieurs propositions pour la même demande (054, ADR-112) : la réponse actuelle et les précédentes
 *   sont choisies par rules/demandResponses.ts.
 * - Demande générale terminée : la politique `demands_select` ne la rend plus à la société. Ses propres
 *   propositions restent lisibles : la fiche les montre au lieu de « Demande introuvable ».
 * - Revendeur auteur : dénomination, typologie et ville seulement ; aucune coordonnée.
 * - Analyse territoriale : vue anonymisée v_market_demands_aggregated (aucun revendeur identifiable).
 * - Écritures (2026-12-06) : refus et proposition comme refuseDemandAction et createDemandProposalAction
 *   du Web (src/lib/actions/demands.ts) : écriture directe dans demand_responses, sous les politiques et
 *   la garde de la 030 (guard_demand_response_write : statuts « proposed » ou « refused » seulement,
 *   production de la société et du produit demandé, demande encore ouverte, proposition convertie
 *   intouchable). La réponse en cours est mise à jour ; sans réponse en cours, une nouvelle ligne est
 *   ajoutée (jamais d'« upsert » : la 054 garde les propositions terminées). Notification du revendeur par
 *   notify_reseller_of_demand_response, second appel comme sur le Web (son échec n'annule pas la
 *   proposition). Date de livraison estimée (MP-1, D-12, reprise le 2026-12-19) : facultative, contrôlée
 *   avant l'envoi avec la date du jour de la société (company_local_today, 045), la garde de la base
 *   restant seule juge. Les lectures et l'écriture de la colonne exigent la 045 (ordre de déploiement).
 */
import type { DemandType } from "@/domain/demands";
import type {
  ClosedMarketDemand,
  CompanyDemandResponse,
  MarketAggregate,
  MarketDemand,
  MarketDemandDetail,
  MarketDemandsOverview,
  ProposalInput,
  ProposalProduction,
} from "@/domain/marketDemands";
import {
  checkEstimatedDeliveryDate,
  ESTIMATED_DELIVERY_NO_TIMEZONE_MESSAGE,
  ESTIMATED_DELIVERY_PAST_MESSAGE,
  parseEstimatedDeliveryDate,
} from "@/domain/estimatedDeliveryDate";
import { normalizeStatus } from "@/domain/status";
import { PROPOSAL_MAX_VALUE, PROPOSAL_MESSAGES } from "@/domain/validation/proposal";
import { fail, ok, type MarketDemandService, type Result } from "../contracts";
import { isMalformedId } from "./campaigns";
import type { DbClient, DbError, DbResponse } from "./client";
import { requireCompanyId } from "./companyShared";
import { UNMASKED_CODES, failFrom, fromThrown, toServiceError } from "./errors";
import {
  earlierResponses,
  isResponseAlreadySaved,
  planDecline,
  planProposal,
  proposalNumbers,
  RESPONSE_ALREADY_SAVED_MESSAGE,
  shownResponse,
  type ResponseWrite,
} from "./rules/demandResponses";
import { createRefusalReader, refusalFields, type RefusalReader } from "./rules/proposalRefusal";
import { num, one, text, type Row } from "./resellerShared";

export const MARKET_DEMANDS_LOAD_FAILED_MESSAGE = "Lecture des demandes générales impossible.";
export const MARKET_DEMAND_LOAD_FAILED_MESSAGE = "Lecture du détail de la demande impossible.";
export const MARKET_DEMAND_NOT_FOUND_MESSAGE = "Demande introuvable.";
export const REFUSE_FAILED_MESSAGE = "L'enregistrement du refus a échoué. Veuillez réessayer.";
export const PROPOSAL_FAILED_MESSAGE = "L'envoi de votre proposition a échoué. Veuillez réessayer.";
export const PROPOSAL_SENT_MESSAGE = "Votre proposition a été transmise au revendeur avec succès.";
export const PROPOSAL_PRODUCTION_NOT_OWNED_MESSAGE = "La production sélectionnée n'appartient pas à votre exploitation.";
export const PROPOSAL_PRODUCT_MISMATCH_MESSAGE = "La production sélectionnée ne correspond pas au produit demandé.";

/**
 * Messages de la garde des propositions (030) montrés tels quels (proposalErrorMessage du Web) ; tout
 * autre message technique est remplacé par le message de repli.
 */
export const PROPOSAL_USER_FACING_MESSAGES = [
  "La production proposée doit appartenir à votre exploitation.",
  "Cette demande n'est plus ouverte aux propositions.",
  "Cette proposition a déjà été convertie en commande et ne peut plus être modifiée.",
  "Quantité et prix unitaire doivent être strictement positifs.",
  // 045 (MP-1, D-12) : refus de la garde sur la date de livraison estimée, montrés comme sur le Web.
  ESTIMATED_DELIVERY_PAST_MESSAGE,
  ESTIMATED_DELIVERY_NO_TIMEZONE_MESSAGE,
] as const;

/** Messages ajoutés à la garde par la 054 (propositions terminées, ADR-110 et ADR-112), montrés de même. */
export const REFUSAL_GUARD_MESSAGES = [
  "Cette proposition a été refusée par le revendeur et ne peut plus être modifiée.",
  "Cette proposition a été annulée et ne peut plus être modifiée.",
  "Votre société a retiré cette proposition : elle ne peut plus être modifiée.",
] as const;

export function proposalErrorMessage(message: string | undefined | null, fallback: string): string {
  return [...PROPOSAL_USER_FACING_MESSAGES, ...REFUSAL_GUARD_MESSAGES].find((m) => message?.includes(m)) ?? fallback;
}

/** Refus d'une écriture : réseau et session gardés, message de la garde montré, technique masqué. */
function writeFailure<T>(error: DbError, fallback: string): Result<T> {
  const mapped = toServiceError(error, fallback);
  if (UNMASKED_CODES.has(mapped.code)) return fail(mapped.code, mapped.message);
  // Un collègue vient de répondre : la base n'accepte qu'une réponse en cours par société et par demande.
  if (isResponseAlreadySaved(error)) return fail("VALIDATION", RESPONSE_ALREADY_SAVED_MESSAGE);
  return fail("VALIDATION", proposalErrorMessage(error.message, fallback));
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const PROPOSAL_STATUSES = ["proposed", "refused", "accepted", "ordered", "cancelled"] as const;
const rows = (value: unknown): Row[] => (Array.isArray(value) ? (value as Row[]) : []);
const dateOnly = (value: unknown) => {
  const t = text(value);
  return t ? t.slice(0, 10) : null;
};

const RESPONSE_COLUMNS = `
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
        production:productions (
          id,
          title
        )`;

/** Réponses de la société relues juste avant une écriture (rules/demandResponses.ts). */
export const RESPONSE_STATE_COLUMNS = `
        id,
        status,
        unit_price,
        reseller_refused_at,
        created_at`;

/** getCompanyGeneralDemands du Web. */
export const MARKET_DEMAND_COLUMNS = `
      id,
      reseller_id,
      demand_type,
      product_id,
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
      product:products (id, name, category, image_url),
      province:provinces (id, name),
      country:countries (id, name),
      responses:demand_responses (${RESPONSE_COLUMNS}
      )
    `;

/** getDemandById du Web (fiche) ; société ciblée : nom seulement. */
export const MARKET_DEMAND_DETAIL_COLUMNS = `
      id,
      reseller_id,
      demand_type,
      product_id,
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
      product:products (id, name, category, image_url),
      province:provinces (id, name),
      country:countries (id, name),
      target_company:companies (id, name)
    `;

/** Vue anonymisée v_market_demands_aggregated : colonnes nommées (jamais « * »). */
export const MARKET_AGGREGATE_COLUMNS =
  "product_id, product_name, product_category, province_id, province_name, unit, total_demands_count, total_demanded_quantity";

/** Productions pouvant porter une proposition (page du Web). */
export const PROPOSAL_PRODUCTION_COLUMNS = "id, title, expected_quantity, unit, status, product_id";

function toResponse(r: Row, numbers: ReadonlyMap<string, number>): CompanyDemandResponse | null {
  const id = text(r.id);
  const status = PROPOSAL_STATUSES.find((s) => s === r.status);
  if (!id || !status) return null;
  return {
    id,
    status,
    proposedQuantity: num(r.proposed_quantity),
    unit: text(r.unit),
    unitPrice: num(r.unit_price),
    currency: text(r.currency) ?? "",
    message: text(r.message),
    productionTitle: text(one(r.production)?.title),
    createdAt: text(r.created_at) ?? "",
    updatedAt: text(r.updated_at),
    proposalNumber: numbers.get(id) ?? null,
    estimatedDeliveryDate: dateOnly(r.estimated_delivery_date),
    ...refusalFields(r),
  };
}

/** Réponses de la société à une demande : l'actuelle, puis les précédentes (rules/demandResponses.ts). */
type CompanyResponses = Pick<MarketDemand, "myResponse" | "earlierResponses">;
function toCompanyResponses(mine: readonly Row[]): CompanyResponses {
  const numbers = proposalNumbers(mine);
  const shown = shownResponse(mine);
  return {
    myResponse: shown ? toResponse(shown, numbers) : null,
    earlierResponses: earlierResponses(mine).map((r) => toResponse(r, numbers)).filter((r): r is CompanyDemandResponse => r !== null),
  };
}

export function toMarketDemand(row: Row, responses: CompanyResponses, targetCompanyName: string | null): MarketDemand | null {
  const id = text(row.id);
  if (!id) return null;
  const product = one(row.product);
  return {
    id,
    type: (row.demand_type === "production" ? "production" : "general") as DemandType,
    status: normalizeStatus("demand", text(row.status)),
    productId: text(row.product_id) ?? "",
    productName: text(product?.name) ?? "",
    productCategory: text(product?.category),
    productImageUrl: text(product?.image_url),
    quantity: num(row.quantity),
    unit: text(row.unit) ?? "",
    countryName: text(one(row.country)?.name),
    provinceId: text(row.province_id) ?? "",
    provinceName: text(one(row.province)?.name) ?? "",
    city: text(row.city),
    periodStart: dateOnly(row.target_period_start),
    periodEnd: dateOnly(row.target_period_end),
    notes: text(row.notes),
    createdAt: text(row.created_at) ?? "",
    targetCompanyName,
    ...responses,
  };
}

function toProposalProduction(p: Row): ProposalProduction | null {
  const id = text(p.id);
  if (!id) return null;
  return {
    id,
    title: text(p.title) ?? "",
    expectedQuantity: num(p.expected_quantity),
    unit: text(p.unit) ?? "",
    status: text(p.status) ?? "",
    productId: text(p.product_id) ?? "",
  };
}

function toAggregate(a: Row): MarketAggregate | null {
  const productId = text(a.product_id);
  const provinceId = text(a.province_id);
  if (!productId || !provinceId) return null;
  return {
    productId,
    productName: text(a.product_name) ?? "",
    productCategory: text(a.product_category) ?? "",
    provinceId,
    provinceName: text(a.province_name) ?? "",
    unit: text(a.unit) ?? "",
    demandsCount: num(a.total_demands_count),
    totalQuantity: num(a.total_demanded_quantity),
  };
}

/**
 * Demandes du marché de la société (getCompanyGeneralDemands du Web) : générales actives ou actives
 * qui la ciblent, avec sa propre réponse ; celles qu'elle a refusées sont retirées (A2). Employée par
 * la page des demandes et par le tableau de bord. Erreur de lecture : renvoyée telle quelle (jamais
 * une liste vide).
 */
export async function readCompanyMarketDemands(
  db: DbClient,
  companyId: string,
  targetCompanyName: string | null,
  readWithRefusal: RefusalReader = createRefusalReader()
): Promise<{ data: MarketDemand[] } | { error: DbError }> {
  const { data, error } = await readWithRefusal(MARKET_DEMAND_COLUMNS, (columns) =>
    db
      .from("demands")
      .select(columns)
      .or(`demand_type.eq.general,target_company_id.eq.${companyId}`)
      .eq("status", "active")
      .order("created_at", { ascending: false })
  );
  if (error) return { error };
  return {
    data: rows(data)
      .map((row) => {
        const mine = toCompanyResponses(rows(row.responses).filter((r) => r.company_id === companyId));
        return toMarketDemand(row, mine, row.target_company_id === companyId ? targetCompanyName : null);
      })
      .filter((d): d is MarketDemand => d !== null && d.myResponse?.status !== "refused"),
  };
}

export const isUuid = (value: string) => UUID.test(value);

export function createSupabaseMarketDemandService(db: DbClient): MarketDemandService {
  const readWithRefusal = createRefusalReader();

  /** Lecture secondaire : `null` si elle échoue, jamais une liste vide (Lot 2C). */
  async function secondary<T>(run: () => PromiseLike<{ data: unknown; error: unknown }>, map: (r: Row) => T | null): Promise<T[] | null> {
    try {
      const { data, error } = await run();
      if (error) return null;
      return rows(data).map(map).filter((x): x is T => x !== null);
    } catch {
      return null;
    }
  }

  async function companyName(companyId: string): Promise<string | null> {
    try {
      const { data } = await db.from("companies").select("id, name").eq("id", companyId).maybeSingle();
      return text((data as Row | null)?.name);
    } catch {
      return null;
    }
  }

  const productionsOf = (companyId: string) =>
    secondary(
      () =>
        db
          .from("productions")
          .select(PROPOSAL_PRODUCTION_COLUMNS)
          .eq("company_id", companyId)
          .in("status", ["growing", "harvested"])
          .order("created_at", { ascending: false }),
      toProposalProduction
    );

  /** Toutes les réponses de la société à une demande, sous RLS (politique demand_responses_select_policy). */
  const ownResponses = (columns: string, demandId: string, companyId: string) =>
    readWithRefusal(columns, (selection) =>
      db.from("demand_responses").select(selection).eq("demand_id", demandId).eq("company_id", companyId)
    );

  /** Met à jour la réponse en cours, ou en ajoute une : jamais une proposition terminée. */
  const saveResponse = (
    write: ResponseWrite,
    demandId: string,
    companyId: string,
    values: Record<string, unknown>
  ): PromiseLike<DbResponse<unknown>> => {
    const table = db.from("demand_responses");
    const query = write.kind === "update"
      ? table.update(values).eq("id", write.id)
      : table.insert({ demand_id: demandId, company_id: companyId, ...values });
    return query.select("id").single();
  };

  return {
    async getOverview(): Promise<Result<MarketDemandsOverview>> {
      const company = await requireCompanyId(db, MARKET_DEMANDS_LOAD_FAILED_MESSAGE);
      if (!company.ok) return company;
      const companyId = company.data;
      if (!UUID.test(companyId)) return fail("UNKNOWN", MARKET_DEMANDS_LOAD_FAILED_MESSAGE);
      try {
        const name = await companyName(companyId);
        const read = await readCompanyMarketDemands(db, companyId, name, readWithRefusal);
        if ("error" in read) return failFrom(read.error, MARKET_DEMANDS_LOAD_FAILED_MESSAGE);
        const demands = read.data;
        const [aggregates, catalog, provinces, productions] = await Promise.all([
          secondary(() => db.from("v_market_demands_aggregated").select(MARKET_AGGREGATE_COLUMNS).order("total_demanded_quantity", { ascending: false }), toAggregate),
          secondary(
            () => db.from("products").select("id, name").eq("is_global", true).eq("is_active", true).order("name", { ascending: true }),
            (p) => (text(p.id) ? { id: text(p.id) ?? "", name: text(p.name) ?? "" } : null)
          ),
          secondary(
            () => db.from("provinces").select("id, name").order("name"),
            (p) => (text(p.id) ? { id: text(p.id) ?? "", name: text(p.name) ?? "" } : null)
          ),
          productionsOf(companyId),
        ]);
        return ok({ companyName: name, demands, aggregates, catalog, provinces, productions });
      } catch (thrown) {
        return failFrom(fromThrown(thrown), MARKET_DEMANDS_LOAD_FAILED_MESSAGE);
      }
    },

    async getDemand(demandId: string): Promise<Result<MarketDemandDetail | ClosedMarketDemand>> {
      const company = await requireCompanyId(db, MARKET_DEMAND_LOAD_FAILED_MESSAGE);
      if (!company.ok) return company;
      const companyId = company.data;
      try {
        const { data, error } = await db.from("demands").select(MARKET_DEMAND_DETAIL_COLUMNS).eq("id", demandId).maybeSingle();
        if (error) {
          if (isMalformedId(error)) return fail("NOT_FOUND", MARKET_DEMAND_NOT_FOUND_MESSAGE);
          return failFrom(error, MARKET_DEMAND_LOAD_FAILED_MESSAGE);
        }
        if (!data) {
          // Demande générale terminée (illisible) : il reste les propositions que la société lui a envoyées.
          const mine = await ownResponses(RESPONSE_COLUMNS, demandId, companyId);
          if (mine.error) return failFrom(mine.error, MARKET_DEMAND_LOAD_FAILED_MESSAGE);
          const { myResponse, earlierResponses: earlier } = toCompanyResponses(rows(mine.data));
          return myResponse
            ? ok({ closedDemandId: demandId, responses: [myResponse, ...earlier] })
            : fail("NOT_FOUND", MARKET_DEMAND_NOT_FOUND_MESSAGE);
        }
        const row = data as Row;

        const [name, productions, proposal, reseller, companyToday] = await Promise.all([
          companyName(companyId),
          productionsOf(companyId),
          (async () => {
            try {
              const r = await ownResponses(RESPONSE_COLUMNS, demandId, companyId);
              return r.error ? { failed: true as const } : { failed: false as const, rows: rows(r.data) };
            } catch {
              return { failed: true as const };
            }
          })(),
          (async () => {
            try {
              const r = await db.from("resellers").select("business_name, reseller_type, city").eq("id", text(row.reseller_id) ?? "").maybeSingle();
              const x = (r.data as Row | null) ?? null;
              return x ? { businessName: text(x.business_name), resellerType: text(x.reseller_type), city: text(x.city) } : null;
            } catch {
              return null;
            }
          })(),
          // MP-1 / D-12 : date minimale du champ ; illisible → null (champ indisponible, comme le Web).
          (async () => {
            try {
              const r = await db.rpc("company_local_today", { p_company_id: companyId });
              return r.error ? null : dateOnly(r.data);
            } catch {
              return null;
            }
          })(),
        ]);

        const responses = toCompanyResponses(proposal.failed ? [] : proposal.rows);
        const demand = toMarketDemand(row, responses, text(one(row.target_company)?.name));
        if (!demand) return fail("NOT_FOUND", MARKET_DEMAND_NOT_FOUND_MESSAGE);
        return ok({ companyName: name, demand, reseller, productions, proposalUnavailable: proposal.failed, companyToday });
      } catch (thrown) {
        return failFrom(fromThrown(thrown), MARKET_DEMAND_LOAD_FAILED_MESSAGE);
      }
    },

    /** refuseDemandAction du Web : réponse « refused » de la société ; une proposition en attente est retirée. */
    async refuse(demandId: string): Promise<Result<void>> {
      const company = await requireCompanyId(db, REFUSE_FAILED_MESSAGE);
      if (!company.ok) return company;
      if (!isUuid(demandId ?? "")) return fail("NOT_FOUND", MARKET_DEMAND_NOT_FOUND_MESSAGE);
      try {
        const mine = await ownResponses(RESPONSE_STATE_COLUMNS, demandId, company.data);
        if (mine.error) return writeFailure(mine.error, REFUSE_FAILED_MESSAGE);
        const write = planDecline(rows(mine.data));
        if (write.kind === "none") return ok(undefined);
        // Base avec la 054 : les conditions d'une proposition retirée restent dans l'historique (garde).
        const { error } = await saveResponse(write, demandId, company.data, { production_id: null, status: "refused" });
        if (error) return writeFailure(error, REFUSE_FAILED_MESSAGE);
        return ok(undefined);
      } catch (thrown) {
        return failFrom(fromThrown(thrown), REFUSE_FAILED_MESSAGE);
      }
    },

    /**
     * createDemandProposalAction du Web : mêmes contrôles et mêmes messages, puis écriture de la
     * proposition (unité de la production) et notification du revendeur. La garde de la 030 refait
     * les contrôles en base et reste seule juge.
     */
    async propose(input: ProposalInput): Promise<Result<{ message: string }>> {
      const company = await requireCompanyId(db, PROPOSAL_FAILED_MESSAGE);
      if (!company.ok) return company;
      const companyId = company.data;
      const demandId = input?.demandId?.trim() ?? "";
      const productionId = input?.productionId?.trim() ?? "";
      if (!demandId || !productionId) return fail("VALIDATION", PROPOSAL_MESSAGES.productionRequired);
      const quantity = Number(input.proposedQuantity);
      if (!Number.isFinite(quantity) || quantity <= 0) return fail("VALIDATION", PROPOSAL_MESSAGES.quantityInvalid);
      if (quantity > PROPOSAL_MAX_VALUE) return fail("VALIDATION", PROPOSAL_MESSAGES.quantityTooLarge);
      const unitPrice = Number(input.unitPrice);
      if (!Number.isFinite(unitPrice) || unitPrice <= 0) return fail("VALIDATION", PROPOSAL_MESSAGES.priceInvalid);
      if (unitPrice > PROPOSAL_MAX_VALUE) return fail("VALIDATION", PROPOSAL_MESSAGES.priceTooLarge);
      const currency = String(input.currency ?? "").toUpperCase().trim();
      if (currency !== "CDF" && currency !== "USD") return fail("VALIDATION", PROPOSAL_MESSAGES.currencyInvalid);
      if (!isUuid(productionId)) return fail("VALIDATION", PROPOSAL_PRODUCTION_NOT_OWNED_MESSAGE);
      if (!isUuid(demandId)) return fail("NOT_FOUND", MARKET_DEMAND_NOT_FOUND_MESSAGE);
      // MP-1 / D-12 (Z1) : date facultative, jamais antérieure à la date du jour de la société. La garde
      // de la base (045) reste seule juge ; ce contrôle donne seulement un message immédiat (Web).
      const parsedDelivery = parseEstimatedDeliveryDate(input.estimatedDeliveryDate ?? null);
      if (!parsedDelivery.ok) return fail("VALIDATION", parsedDelivery.error);
      const estimatedDeliveryDate = parsedDelivery.value;
      try {
        if (estimatedDeliveryDate) {
          const today = await db.rpc("company_local_today", { p_company_id: companyId });
          if (!today.error) {
            const deliveryError = checkEstimatedDeliveryDate(estimatedDeliveryDate, dateOnly(today.data));
            if (deliveryError) return fail("VALIDATION", deliveryError);
          }
        }
        // 1. Production de la société.
        const production = await db
          .from("productions")
          .select("id, product_id, unit, company_id")
          .eq("id", productionId)
          .eq("company_id", companyId)
          .maybeSingle();
        if (production.error) {
          const mapped = toServiceError(production.error, PROPOSAL_FAILED_MESSAGE);
          if (mapped.code === "NETWORK" || mapped.code === "UNAUTHENTICATED") return fail(mapped.code, mapped.message);
        }
        const prod = (production.data as Row | null) ?? null;
        if (production.error || !prod) return fail("VALIDATION", PROPOSAL_PRODUCTION_NOT_OWNED_MESSAGE);

        // 2. Demande visible par la société.
        const demand = await db.from("demands").select("id, product_id").eq("id", demandId).maybeSingle();
        if (demand.error) {
          const mapped = toServiceError(demand.error, PROPOSAL_FAILED_MESSAGE);
          if (mapped.code === "NETWORK" || mapped.code === "UNAUTHENTICATED") return fail(mapped.code, mapped.message);
        }
        const dem = (demand.data as Row | null) ?? null;
        if (demand.error || !dem) return fail("NOT_FOUND", MARKET_DEMAND_NOT_FOUND_MESSAGE);

        // 3. Même produit (règle métier § 5, contrôlée aussi par la garde).
        if (text(prod.product_id) !== text(dem.product_id)) return fail("VALIDATION", PROPOSAL_PRODUCT_MISMATCH_MESSAGE);

        // 4. Proposition en attente modifiée, ou nouvelle proposition (unité de la production).
        const mine = await ownResponses(RESPONSE_STATE_COLUMNS, demandId, companyId);
        if (mine.error) return writeFailure(mine.error, PROPOSAL_FAILED_MESSAGE);
        const write = planProposal(rows(mine.data), input.editedProposalId ?? null);
        if (write.kind === "stale") return fail("VALIDATION", write.message);
        const saved = await saveResponse(write, demandId, companyId, {
          production_id: text(prod.id),
          proposed_quantity: quantity,
          unit: prod.unit ?? null,
          unit_price: unitPrice,
          currency,
          message: input.message?.trim() || null,
          estimated_delivery_date: estimatedDeliveryDate,
          status: "proposed",
        });
        if (saved.error) return writeFailure(saved.error, PROPOSAL_FAILED_MESSAGE);
        const responseId = text((saved.data as Row | null)?.id);

        // 5. Notification du revendeur, texte construit en base (SEC-06) ; son échec n'annule rien (Web).
        if (responseId) {
          try {
            await db.rpc("notify_reseller_of_demand_response", { p_response_id: responseId });
          } catch {
            // Comme le Web : la proposition est enregistrée, la notification manquée n'est pas bloquante.
          }
        }
        return ok({ message: PROPOSAL_SENT_MESSAGE });
      } catch (thrown) {
        return failFrom(fromThrown(thrown), PROPOSAL_FAILED_MESSAGE);
      }
    },
  };
}
