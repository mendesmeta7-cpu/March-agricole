/**
 * `CompanyOrderService` sur Supabase (espace Société, lot M4) : mêmes lectures et écritures que le
 * Web (src/lib/queries/orders.ts : getCompanyOrders, getCompanyOrderById ; src/lib/actions/orders.ts :
 * updateOrderStatusAction, cancelOrderAction, lookupOrderForDeliveryAction, confirmOrderDeliveryAction).
 *
 * - Société du compte : rattachement (company_members), sinon société créée par le compte
 *   (getCompanyIdForUser du Web). Aucune société : aucune lecture, réponse neutre.
 * - Jamais de jeton du QR côté Société (BR-ORD-07, feuille de route § 10.3) : ni dans les colonnes
 *   lues, ni dans la réponse de lookup_order_for_delivery (le champ n'est pas recopié).
 * - Chaque transition est décidée par la fonction SQL (update_order_status : vers l'avant
 *   seulement ; cancel_order_and_release_reservation ; confirm_order_delivery : « prête » seulement,
 *   jamais deux fois). OBS-4 (banc du 2026-12-03, 14/14) : une autre société n'obtient rien.
 */
import {
  COMPANY_CANCEL_REASON,
  type CompanyOrderDetail,
  type CompanyOrderLine,
  type CompanyOrderSummary,
  type DeliveryConfirmation,
  type DeliveryOrder,
  type ReservationStatus,
} from "@/domain/companyOrders";
import { normalizeStatus } from "@/domain/status";
import { fail, ok, type CompanyOrderService, type Result } from "../contracts";
import { isMalformedId } from "./campaigns";
import type { DbClient, DbError } from "./client";
import { UNAUTHENTICATED_MESSAGE, failFrom, fromThrown, toServiceError } from "./errors";
import { toUserFacingRpcError } from "./orders";
import { num, one, text, type Row } from "./resellerShared";

export const COMPANY_ORDERS_LOAD_FAILED_MESSAGE = "Impossible de charger les commandes reçues.";
export const COMPANY_ORDER_LOAD_FAILED_MESSAGE = "Impossible de charger cette commande.";
export const COMPANY_ORDER_NOT_FOUND_MESSAGE = "Commande introuvable.";
export const NO_COMPANY_MESSAGE = "Aucune société n'est rattachée à votre compte.";
export const STATUS_UPDATE_FAILED_MESSAGE = "Impossible de mettre à jour le statut de la commande.";
export const COMPANY_CANCEL_FAILED_MESSAGE = "L'annulation de la commande a échoué. Veuillez réessayer.";
export const LOOKUP_EMPTY_MESSAGE = "Veuillez saisir un numéro de commande ou scanner un QR code valide.";
export const LOOKUP_NEUTRAL_MESSAGE = "Ce QR code ou numéro de commande n'est pas valide pour votre société.";
export const CONFIRM_FAILED_MESSAGE = "La confirmation de la livraison a échoué. Veuillez réessayer.";
export const ALREADY_DELIVERED_MESSAGE = "Cette commande a déjà été confirmée comme livrée.";

/** Colonnes de getCompanyOrders / getCompanyOrderById (Web), SANS qr_code_token ni la campagne en détail. */
export const COMPANY_ORDER_COLUMNS = `
      id,
      order_number,
      reseller_id,
      company_id,
      campaign_id,
      total_amount,
      currency,
      delivery_city,
      delivery_address,
      status,
      notes,
      delivered_at,
      delivered_quantity,
      delivery_notes,
      campaign_title_snapshot,
      expected_arrival_date_snapshot,
      destination_city_snapshot,
      depot_name_snapshot,
      destination:campaign_destinations (
        id,
        city_name,
        expected_arrival_date
      ),
      depot:campaign_depots (
        id,
        name,
        commune,
        quartier,
        address,
        complement
      ),
      created_at,
      reseller:resellers!inner (
        id,
        business_name,
        city,
        delivery_address,
        provinces (name)
      ),
      delivery_province:provinces!orders_delivery_province_id_fkey (
        id,
        name
      ),
      campaign:campaigns (
        id,
        title,
        unit,
        unit_price
      ),
      order_items:order_items (
        id,
        quantity,
        unit,
        unit_price,
        subtotal,
        product_name_snapshot,
        product:products (
          id,
          name
        )
      ),
      stock_reservations (
        id,
        quantity,
        status
      )
    `;

const RESERVATION_STATUSES: readonly ReservationStatus[] = ["active", "released", "confirmed"];

const isMultipleRows = (error: DbError | null) =>
  !!error && error.code === "PGRST116" && /rows|lignes|multiple|more than one/i.test(`${error.details ?? ""} ${error.message}`);

function items(row: Row): Row[] {
  return Array.isArray(row?.order_items) ? (row.order_items as Row[]) : [];
}

function itemName(raw: Row | null): string | null {
  return text(one(raw?.product)?.name) ?? text(raw?.product_name_snapshot);
}

export function toCompanyOrderSummary(row: Row): CompanyOrderSummary | null {
  const id = text(row?.id), orderNumber = text(row?.order_number);
  if (!id || !orderNumber) return null;
  const reseller = one(row.reseller), campaign = one(row.campaign), destination = one(row.destination), depot = one(row.depot);
  const lines = items(row);
  const main = lines[0] ?? null;
  const unitPrice = main?.unit_price ?? campaign?.unit_price;
  return {
    id,
    orderNumber,
    status: normalizeStatus("order", row.status),
    createdAt: text(row.created_at) ?? "",
    resellerName: text(reseller?.business_name) ?? "Revendeur",
    resellerCity: text(reseller?.city),
    resellerProvince: text(one(reseller?.provinces)?.name),
    productName: itemName(main),
    productNames: lines.map(itemName).filter((n): n is string => n !== null),
    campaignId: text(row.campaign_id),
    campaignTitle: text(campaign?.title) ?? text(row.campaign_title_snapshot),
    quantity: main ? num(main.quantity) : 0,
    unit: text(main?.unit) ?? text(campaign?.unit) ?? "",
    unitPrice: unitPrice === null || unitPrice === undefined ? null : num(unitPrice),
    totalAmount: num(row.total_amount),
    currency: text(row.currency) ?? "USD",
    destinationCity: text(row.destination_city_snapshot) ?? text(destination?.city_name) ?? text(row.delivery_city),
    expectedArrivalDate: text(row.expected_arrival_date_snapshot) ?? text(destination?.expected_arrival_date),
    depotName: text(row.depot_name_snapshot) ?? (depot && text(depot.name) ? `${depot.name} (${text(depot.commune) ?? ""})` : null),
    deliveryProvinceName: text(one(row.delivery_province)?.name),
    deliveryCity: text(row.destination_city_snapshot) ?? text(row.delivery_city),
  };
}

export function toCompanyOrderDetail(row: Row): CompanyOrderDetail | null {
  const summary = toCompanyOrderSummary(row);
  if (!summary) return null;
  const reseller = one(row.reseller), depot = one(row.depot), reservation = one(row.stock_reservations);
  const status = RESERVATION_STATUSES.find((s) => s === reservation?.status);
  return {
    ...summary,
    lines: items(row)
      .map((raw): CompanyOrderLine | null =>
        text(raw?.id)
          ? {
              id: String(raw.id),
              productName: itemName(raw) ?? "Produit agricole",
              quantity: num(raw.quantity),
              unit: text(raw.unit) ?? summary.unit,
              unitPrice: num(raw.unit_price),
              subtotal: num(raw.subtotal),
            }
          : null
      )
      .filter((l): l is CompanyOrderLine => l !== null),
    resellerAddress: text(reseller?.delivery_address),
    depot:
      depot && text(depot.id) && text(depot.name)
        ? {
            id: String(depot.id),
            name: String(depot.name),
            commune: text(depot.commune) ?? "",
            quartier: text(depot.quartier),
            address: text(depot.address) ?? "",
            complement: text(depot.complement),
          }
        : null,
    deliveryAddress: text(row.delivery_address),
    notes: text(row.notes),
    deliveredAt: text(row.delivered_at),
    deliveredQuantity: row.delivered_quantity === null || row.delivered_quantity === undefined ? null : num(row.delivered_quantity),
    deliveryNotes: text(row.delivery_notes),
    reservation: reservation && status ? { status, quantity: num(reservation.quantity) } : null,
  };
}

/** Réponse de lookup_order_for_delivery, sans le jeton (le champ n'est jamais recopié). */
export function toDeliveryOrder(raw: Row): DeliveryOrder | null {
  const orderId = text(raw?.order_id), orderNumber = text(raw?.order_number);
  if (!orderId || !orderNumber) return null;
  const list = Array.isArray(raw.items) ? (raw.items as Row[]) : [];
  return {
    orderId,
    orderNumber,
    status: normalizeStatus("order", raw.status),
    totalAmount: num(raw.total_amount),
    currency: text(raw.currency) ?? "USD",
    createdAt: text(raw.created_at) ?? "",
    deliveredAt: text(raw.delivered_at),
    deliveredQuantity: raw.delivered_quantity === null || raw.delivered_quantity === undefined ? null : num(raw.delivered_quantity),
    deliveryNotes: text(raw.delivery_notes),
    deliveryProvinceName: text(raw.delivery_province_name),
    deliveryCity: text(raw.delivery_city),
    deliveryAddress: text(raw.delivery_address),
    resellerName: text(raw.reseller_business_name),
    campaignTitle: text(raw.campaign_title),
    productionTitle: text(raw.production_title),
    totalOrderedQuantity: num(raw.total_ordered_quantity),
    unit: text(raw.unit) ?? "tonne",
    items: list.map((it) => ({
      productName: text(it.product_name) ?? "Produit agricole",
      quantity: num(it.quantity),
      unit: text(it.unit) ?? "tonne",
      unitPrice: num(it.unit_price),
      subtotal: num(it.subtotal),
    })),
  };
}

export function createSupabaseCompanyOrderService(db: DbClient): CompanyOrderService {
  async function currentUserId(fallback: string): Promise<Result<string>> {
    try {
      const { data, error } = await db.auth.getSession();
      if (error) return failFrom(error, fallback);
      const userId = data.session?.user.id;
      return userId ? ok(userId) : fail("UNAUTHENTICATED", UNAUTHENTICATED_MESSAGE);
    } catch (thrown) {
      return failFrom(fromThrown(thrown), fallback);
    }
  }

  /** getCompanyIdForUser du Web : rattachement, sinon société créée par le compte. */
  async function currentCompanyId(fallback: string): Promise<Result<string | null>> {
    const user = await currentUserId(fallback);
    if (!user.ok) return user;
    try {
      const member = await db.from("company_members").select("company_id").eq("user_id", user.data).maybeSingle();
      if (member.error && !isMultipleRows(member.error)) return failFrom(member.error, fallback);
      const memberCompany = text((member.data as Row | null)?.company_id);
      if (memberCompany) return ok(memberCompany);
      const created = await db.from("companies").select("id").eq("created_by", user.data).maybeSingle();
      if (created.error && !isMultipleRows(created.error)) return failFrom(created.error, fallback);
      return ok(text((created.data as Row | null)?.id));
    } catch (thrown) {
      return failFrom(fromThrown(thrown), fallback);
    }
  }

  /** Refus d'une fonction SQL : réseau et session gardés, refus métier montré, technique masqué. */
  function rpcFailure<T>(error: DbError, fallback: string, message: string): Result<T> {
    const mapped = toServiceError(error, fallback);
    if (mapped.code === "NETWORK" || mapped.code === "UNAUTHENTICATED") return fail(mapped.code, mapped.message);
    return fail("VALIDATION", message);
  }

  return {
    async listReceived(): Promise<Result<CompanyOrderSummary[]>> {
      const company = await currentCompanyId(COMPANY_ORDERS_LOAD_FAILED_MESSAGE);
      if (!company.ok) return company;
      if (!company.data) return fail("FORBIDDEN", NO_COMPANY_MESSAGE);
      try {
        const { data, error } = await db
          .from("orders")
          .select(COMPANY_ORDER_COLUMNS)
          .eq("company_id", company.data)
          .order("created_at", { ascending: false });
        if (error) return failFrom(error, COMPANY_ORDERS_LOAD_FAILED_MESSAGE);
        return ok(((data as Row[] | null) ?? []).map(toCompanyOrderSummary).filter((o): o is CompanyOrderSummary => o !== null));
      } catch (thrown) {
        return failFrom(fromThrown(thrown), COMPANY_ORDERS_LOAD_FAILED_MESSAGE);
      }
    },

    async getReceived(orderId): Promise<Result<CompanyOrderDetail>> {
      const company = await currentCompanyId(COMPANY_ORDER_LOAD_FAILED_MESSAGE);
      if (!company.ok) return company;
      if (!company.data) return fail("NOT_FOUND", COMPANY_ORDER_NOT_FOUND_MESSAGE);
      try {
        const { data, error } = await db
          .from("orders")
          .select(COMPANY_ORDER_COLUMNS)
          .eq("id", orderId)
          .eq("company_id", company.data)
          .maybeSingle();
        if (error && isMalformedId(error)) return fail("NOT_FOUND", COMPANY_ORDER_NOT_FOUND_MESSAGE);
        if (error) return failFrom(error, COMPANY_ORDER_LOAD_FAILED_MESSAGE);
        if (!data) return fail("NOT_FOUND", COMPANY_ORDER_NOT_FOUND_MESSAGE);
        const detail = toCompanyOrderDetail(data as Row);
        return detail ? ok(detail) : fail("UNKNOWN", COMPANY_ORDER_LOAD_FAILED_MESSAGE);
      } catch (thrown) {
        return failFrom(fromThrown(thrown), COMPANY_ORDER_LOAD_FAILED_MESSAGE);
      }
    },

    async updateStatus(orderId, status): Promise<Result<void>> {
      const user = await currentUserId(STATUS_UPDATE_FAILED_MESSAGE);
      if (!user.ok) return user;
      if (!orderId || !status) return fail("VALIDATION", "Paramètres manquants pour la mise à jour.");
      try {
        const { error } = await db.rpc("update_order_status", { p_order_id: orderId, p_new_status: status });
        if (error) return rpcFailure(error, STATUS_UPDATE_FAILED_MESSAGE, toUserFacingRpcError(error.message, STATUS_UPDATE_FAILED_MESSAGE));
        return ok(undefined);
      } catch (thrown) {
        return failFrom(fromThrown(thrown), STATUS_UPDATE_FAILED_MESSAGE);
      }
    },

    async cancel(orderId): Promise<Result<void>> {
      const user = await currentUserId(COMPANY_CANCEL_FAILED_MESSAGE);
      if (!user.ok) return user;
      if (!orderId) return fail("VALIDATION", "Identifiant de commande manquant.");
      try {
        const { error } = await db.rpc("cancel_order_and_release_reservation", { p_order_id: orderId, p_reason: COMPANY_CANCEL_REASON });
        if (error) return rpcFailure(error, COMPANY_CANCEL_FAILED_MESSAGE, toUserFacingRpcError(error.message, COMPANY_CANCEL_FAILED_MESSAGE));
        return ok(undefined);
      } catch (thrown) {
        return failFrom(fromThrown(thrown), COMPANY_CANCEL_FAILED_MESSAGE);
      }
    },

    async lookupForDelivery(identifier): Promise<Result<DeliveryOrder>> {
      const clean = identifier?.trim();
      if (!clean) return fail("VALIDATION", LOOKUP_EMPTY_MESSAGE);
      const company = await currentCompanyId(LOOKUP_NEUTRAL_MESSAGE);
      if (!company.ok && (company.error.code === "NETWORK" || company.error.code === "UNAUTHENTICATED")) return company;
      // Toute autre issue : réponse neutre, identique qu'elle soit introuvable ou à une autre société (BR-ORD-08).
      if (!company.ok || !company.data) return fail("NOT_FOUND", LOOKUP_NEUTRAL_MESSAGE);
      try {
        const { data, error } = await db.rpc("lookup_order_for_delivery", { p_identifier: clean });
        if (error) {
          const mapped = toServiceError(error, LOOKUP_NEUTRAL_MESSAGE);
          if (mapped.code === "NETWORK" || mapped.code === "UNAUTHENTICATED") return fail(mapped.code, mapped.message);
          return fail("NOT_FOUND", LOOKUP_NEUTRAL_MESSAGE);
        }
        const raw = one(data);
        if (!raw || text(raw.company_id) !== company.data) return fail("NOT_FOUND", LOOKUP_NEUTRAL_MESSAGE);
        const order = toDeliveryOrder(raw);
        return order ? ok(order) : fail("NOT_FOUND", LOOKUP_NEUTRAL_MESSAGE);
      } catch (thrown) {
        return failFrom(fromThrown(thrown), LOOKUP_NEUTRAL_MESSAGE);
      }
    },

    async confirmDelivery(orderId, notes): Promise<Result<DeliveryConfirmation>> {
      const user = await currentUserId(CONFIRM_FAILED_MESSAGE);
      if (!user.ok) return user;
      if (!orderId) return fail("VALIDATION", "Identifiant de commande manquant.");
      try {
        const { data, error } = await db.rpc("confirm_order_delivery", { p_order_id: orderId, p_notes: notes?.trim() || null });
        if (error) {
          const already = error.message?.includes("déjà") || error.message?.includes("already");
          return rpcFailure(error, CONFIRM_FAILED_MESSAGE, already ? ALREADY_DELIVERED_MESSAGE : toUserFacingRpcError(error.message, CONFIRM_FAILED_MESSAGE));
        }
        const row = one(data);
        const id = text(row?.order_id), number = text(row?.order_number);
        if (!id || !number) return fail("UNKNOWN", "Impossible de valider la livraison.");
        return ok({
          orderId: id,
          orderNumber: number,
          deliveredAt: text(row?.delivered_at),
          deliveredQuantity: row?.delivered_quantity === null || row?.delivered_quantity === undefined ? null : num(row.delivered_quantity),
        });
      } catch (thrown) {
        return failFrom(fromThrown(thrown), CONFIRM_FAILED_MESSAGE);
      }
    },
  };
}
