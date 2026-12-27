/**
 * `OrderService` sur Supabase (espace Revendeur) : mêmes lectures et écritures que le Web
 * (src/lib/queries/orders.ts : getResellerOrders, getResellerOrderById ; src/lib/actions/orders.ts :
 * createOrderAction, cancelOrderAction, createOrderFromDemandResponseAction), mêmes messages.
 *
 * - Lectures : commandes du revendeur connecté (`reseller_id = auth.uid()`, RLS orders_select en
 *   plus). Le jeton du QR n'est PAS lu par la liste ni par la fiche : seul `getPickupPass` le lit,
 *   pour la commande demandée et pour son acheteur (BR-ORD-06, BR-ORD-07 ; OBS-4 : le jeton
 *   identifie, il ne prouve rien et n'ouvre rien à une autre société).
 * - Écritures : aucune écriture directe dans `orders` (droits retirés par la 030) ; seulement les
 *   fonctions SQL du Web, qui refont tous les contrôles en transaction (stock, territoire, échéance,
 *   minimum, rôle). Le mobile ne garantit aucune règle métier à lui seul (guide §5.1).
 */
import type { ProposalOrder } from "@/domain/demands";
import { ORDER_NOTIFICATION_TYPES } from "@/domain/notifications";
import type { OrderNews } from "@/domain/orderChanges";
import type {
  CompanySummary,
  CreatedOrder,
  Depot,
  OrderLine,
  OrderSummary,
  PickupPass,
  ResellerOrderDetail,
} from "@/domain/reseller";
import { normalizeStatus } from "@/domain/status";
import { fail, ok, type OrderService, type Result } from "../contracts";
import { isMalformedId } from "./campaigns";
import type { DbClient } from "./client";
import { UNAUTHENTICATED_MESSAGE, UNMASKED_CODES, failFrom, fromThrown, toServiceError } from "./errors";
import { num, one, text, toCompanySummary, type Row } from "./resellerShared";

export const ORDERS_LOAD_FAILED_MESSAGE = "Impossible de charger vos commandes.";
export const ORDER_LOAD_FAILED_MESSAGE = "Impossible de charger cette commande.";
export const ORDER_NOT_FOUND_MESSAGE = "Commande introuvable.";
export const PICKUP_PASS_UNAVAILABLE_MESSAGE = "Le QR code de retrait de cette commande n'est pas disponible.";
export const CREATE_ORDER_FAILED_MESSAGE = "La commande n'a pas pu être enregistrée. Veuillez réessayer.";
export const CANCEL_ORDER_FAILED_MESSAGE = "L'annulation de la commande a échoué. Veuillez réessayer.";
export const RESELLER_ONLY_MESSAGE = "Seuls les revendeurs enregistrés peuvent passer des commandes fermes.";
export const NO_PROVINCE_MESSAGE =
  "Votre profil revendeur n'est rattaché à aucune province. Veuillez configurer votre territoire dans votre profil.";
export const QUANTITY_INVALID_MESSAGE = "La quantité commandée doit être un nombre fini strictement supérieur à zéro.";
export const QUANTITY_TOO_LARGE_MESSAGE = "La quantité commandée dépasse la limite maximale autorisée.";
const MAX_QUANTITY = 999999999;
/** Commandes et notifications les plus récentes suivies par la pastille de l'onglet. */
export const ORDER_NEWS_LIMIT = 200;

/**
 * Messages des fonctions SQL montrés tels quels (liste USER_FACING_RPC_ERRORS du Web). Tout autre
 * message technique est remplacé par le texte de repli (SEC-24 : aucun nom de table ni de contrainte).
 */
const USER_FACING_RPC_ERRORS = [
  "Transition non autorisée",
  "Cette commande est clôturée",
  "Accès refusé",
  "Impossible d'annuler une commande au statut actuel",
  "Impossible de livrer une commande annulée",
  "Cette commande a déjà été livrée",
  "La livraison doit être confirmée",
  "L'annulation doit passer",
  "Stock disponible insuffisant",
  "Cette proposition n'est plus disponible",
  "Cette proposition ne comporte pas de prix unitaire valide",
  "Cette proposition ne correspond pas",
  "La quantité demandée",
  "La production proposée",
  "Seuls les revendeurs",
  "Commande introuvable",
  "Authentification requise",
  "Seule une commande prête peut être livrée",
  "Un revendeur ne peut annuler qu'une commande en attente",
];

export function toUserFacingRpcError(message: string | null | undefined, fallback: string): string {
  if (!message) return fallback;
  return USER_FACING_RPC_ERRORS.some((prefix) => message.includes(prefix)) ? message : fallback;
}

/** Traduction des refus de create_order_with_reservation (createOrderAction du Web, à l'identique). */
export function createOrderErrorMessage(message: string | null | undefined): string {
  const raw = (message ?? "").normalize("NFD").replace(/\p{Diacritic}/gu, "");
  if (raw.includes("pas disponible dans votre region") || raw.includes("ne dessert pas la province") || raw.includes("ne correspond pas a la destination")) {
    return "Cette campagne n'est pas disponible dans votre région.";
  }
  if (raw.includes("periode de commande pour la destination")) return "La période de commande pour votre destination est terminée.";
  if (raw.includes("Stock disponible insuffisant sur la production")) {
    return "La quantité restante de la production est insuffisante pour cette commande.";
  }
  if (raw.includes("Stock disponible insuffisant")) return "Stock disponible insuffisant pour cette quantité sur cette offre.";
  if (raw.includes("periode de commercialisation") || raw.includes("pas ouverte aux commandes")) {
    return "Cette offre n'est plus ou pas encore ouverte à la vente.";
  }
  if (raw.includes("minimum autorise") || raw.includes("seuil minimum")) {
    return "La quantité demandée est inférieure au seuil minimum d'achat imposé par le producteur.";
  }
  if (raw.includes("Seuls les revendeurs") || raw.includes("Acces refuse")) {
    return "Seuls les revendeurs enregistrés peuvent commander pour leur propre compte.";
  }
  if (raw.includes("Profil revendeur incomplet")) {
    return "Votre profil revendeur est incomplet : renseignez votre province de rattachement.";
  }
  return CREATE_ORDER_FAILED_MESSAGE;
}

/** Traduction des refus de create_order_from_demand_response (createOrderFromDemandResponseAction du Web). */
export function proposalOrderErrorMessage(message: string | null | undefined): string {
  if (message?.includes("Stock disponible insuffisant")) return "Le stock disponible de la production proposée est désormais insuffisant.";
  if (message?.includes("Cette proposition n'est plus disponible")) return "Cette proposition n'est plus disponible ou a déjà été traitée.";
  if (message?.includes("Le prix de cette proposition a été modifié")) {
    return "Le prix de cette proposition a été modifié par la société. Vérifiez la nouvelle proposition avant de commander.";
  }
  return toUserFacingRpcError(message, CREATE_ORDER_FAILED_MESSAGE);
}

/**
 * Colonnes de getResellerOrders / getResellerOrderById (Web), SANS qr_code_token (lu par
 * getPickupPass seulement) et sans la jointure du revendeur (le compte connecté), avec
 * verification_status de la société (badge « vérifiée »).
 */
export const RESELLER_ORDER_COLUMNS = `
      id,
      order_number,
      reseller_id,
      company_id,
      campaign_id,
      production_id,
      origin_type,
      total_amount,
      currency,
      delivery_province_id,
      delivery_city,
      delivery_address,
      status,
      notes,
      delivered_at,
      delivered_quantity,
      delivered_by,
      delivery_notes,
      company_name_snapshot,
      campaign_title_snapshot,
      production_title_snapshot,
      destination_id,
      depot_id,
      expected_arrival_date_snapshot,
      destination_city_snapshot,
      depot_name_snapshot,
      destination:campaign_destinations (
        id,
        city_name,
        expected_arrival_date,
        previous_arrival_date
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
      delivery_province:provinces!orders_delivery_province_id_fkey (
        id,
        name,
        code
      ),
      campaign:campaigns (
        id,
        title,
        unit,
        unit_price,
        currency
      ),
      order_items:order_items (
        id,
        product_id,
        quantity,
        unit,
        unit_price,
        subtotal,
        product_name_snapshot,
        product:products (
          id,
          name,
          category,
          default_unit,
          image_url
        )
      ),
      stock_reservations (
        id,
        campaign_id,
        quantity,
        status
      )
    `;

/** Passe de retrait : numéro, jeton, et de quoi l'identifier à l'écran (ResellerOrdersView du Web). */
export const PICKUP_PASS_COLUMNS = `
      order_number,
      qr_code_token,
      status,
      company_name_snapshot,
      campaign_title_snapshot,
      company:companies (name),
      campaign:campaigns (title, unit),
      order_items:order_items (quantity, unit, product_name_snapshot, product:products (name))
    `;

function items(row: Row): Row[] {
  return Array.isArray(row?.order_items) ? (row.order_items as Row[]) : [];
}

function toDepot(raw: unknown): Depot | null {
  const d = one(raw);
  const id = text(d?.id), name = text(d?.name);
  if (!d || !id || !name) return null;
  return {
    id,
    name,
    commune: text(d.commune) ?? "",
    quartier: text(d.quartier),
    address: text(d.address) ?? "",
    complement: text(d.complement),
  };
}

/** Résumé d'une commande, avec les replis du Web (formatOrderRecord, ResellerOrderCard). */
export function toOrderSummary(row: Row): OrderSummary | null {
  const id = text(row?.id), orderNumber = text(row?.order_number);
  if (!id || !orderNumber) return null;
  const company = one(row.company), campaign = one(row.campaign), destination = one(row.destination);
  const depot = toDepot(row.depot);
  const main = items(row)[0] ?? null;
  const campaignTitle = text(campaign?.title) ?? text(row.campaign_title_snapshot) ?? "Offre commerciale";
  return {
    id,
    orderNumber,
    status: normalizeStatus("order", row.status),
    createdAt: text(row.created_at) ?? "",
    companyName: text(company?.name) ?? text(row.company_name_snapshot) ?? "Entreprise agricole",
    campaignTitle,
    productName: text(one(main?.product)?.name) ?? text(main?.product_name_snapshot) ?? campaignTitle,
    quantity: main ? num(main.quantity) : 0,
    unit: text(main?.unit) ?? text(campaign?.unit) ?? "",
    totalAmount: num(row.total_amount),
    currency: text(row.currency) ?? "USD",
    destinationCity: text(row.destination_city_snapshot) ?? text(destination?.city_name) ?? text(row.delivery_city),
    depotName: text(row.depot_name_snapshot) ?? (depot ? `${depot.name} (${depot.commune})` : null),
    expectedArrivalDate: text(row.expected_arrival_date_snapshot) ?? text(destination?.expected_arrival_date),
  };
}

function toOrderLine(raw: Row): OrderLine | null {
  const id = text(raw?.id);
  if (!id) return null;
  const product = one(raw.product);
  return {
    id,
    productName: text(product?.name) ?? text(raw.product_name_snapshot) ?? "Produit agricole",
    category: text(product?.category),
    imageUrl: text(product?.image_url),
    quantity: num(raw.quantity),
    unit: text(raw.unit) ?? text(product?.default_unit) ?? "",
    unitPrice: num(raw.unit_price),
    subtotal: num(raw.subtotal),
  };
}

/** Lignes complètes seulement : une ligne incomplète n'annonce aucun changement. */
export function toOrderNews(orders: Row[], notices: Row[]): OrderNews {
  return {
    orders: orders.flatMap((row) => {
      const id = text(row.id);
      return id ? [{ id, status: normalizeStatus("order", text(row.status)), createdAt: text(row.created_at) ?? "" }] : [];
    }),
    notices: notices.flatMap((row) => {
      const id = text(row.id), type = text(row.type), orderId = text(row.related_entity_id);
      return id && type && orderId ? [{ id, type, orderId, read: text(row.read_at) !== null }] : [];
    }),
  };
}

export function toResellerOrderDetail(row: Row): ResellerOrderDetail | null {
  const summary = toOrderSummary(row);
  if (!summary) return null;
  const destination = one(row.destination);
  const reservation = one(row.stock_reservations);
  const company: CompanySummary = toCompanySummary(row.company) ?? {
    id: text(row.company_id) ?? "",
    name: summary.companyName,
    logoUrl: null,
    city: null,
    provinceName: null,
    countryName: null,
    verified: false,
  };
  return {
    ...summary,
    company,
    lines: items(row).map(toOrderLine).filter((l): l is OrderLine => l !== null),
    deliveredAt: text(row.delivered_at),
    deliveredQuantity: row.delivered_quantity === null || row.delivered_quantity === undefined ? null : num(row.delivered_quantity),
    deliveredBy: text(row.delivered_by),
    deliveryNotes: text(row.delivery_notes),
    previousArrivalDate: text(destination?.previous_arrival_date),
    depot: toDepot(row.depot),
    deliveryProvinceName: text(one(row.delivery_province)?.name),
    deliveryCity: text(row.destination_city_snapshot) ?? text(row.delivery_city),
    deliveryAddress: text(row.delivery_address),
    notes: text(row.notes),
    reservedQuantity: reservation ? num(reservation.quantity) : null,
    // BR-ORD-05-ter : le revendeur n'annule qu'une commande en attente ; la fonction SQL refait le contrôle.
    canCancel: summary.status === "pending",
  };
}

export function createSupabaseOrderService(db: DbClient): OrderService {
  /** Compte connecté ; sans session : UNAUTHENTICATED (jamais une liste vide). */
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

  /** Rôle revendeur exigé avant une commande (createOrderAction du Web) ; le serveur le refait. */
  async function requireReseller(userId: string, fallback: string): Promise<Result<void>> {
    const { data, error } = await db.from("profiles").select("role").eq("id", userId).maybeSingle();
    if (error) return failFrom(error, fallback);
    return (data as Row | null)?.role === "reseller" ? ok(undefined) : fail("FORBIDDEN", RESELLER_ONLY_MESSAGE);
  }

  function checkQuantity(quantity: number): Result<number> {
    const q = Number(quantity);
    if (!Number.isFinite(q) || q <= 0) return fail("VALIDATION", QUANTITY_INVALID_MESSAGE);
    if (q > MAX_QUANTITY) return fail("VALIDATION", QUANTITY_TOO_LARGE_MESSAGE);
    return ok(q);
  }

  return {
    async listMine(): Promise<Result<OrderSummary[]>> {
      const user = await currentUserId(ORDERS_LOAD_FAILED_MESSAGE);
      if (!user.ok) return user;
      try {
        const { data, error } = await db
          .from("orders")
          .select(RESELLER_ORDER_COLUMNS)
          .eq("reseller_id", user.data)
          .order("created_at", { ascending: false });
        if (error) return failFrom(error, ORDERS_LOAD_FAILED_MESSAGE);
        return ok(((data as Row[] | null) ?? []).map(toOrderSummary).filter((o): o is OrderSummary => o !== null));
      } catch (thrown) {
        return failFrom(fromThrown(thrown), ORDERS_LOAD_FAILED_MESSAGE);
      }
    },

    /** Lecture légère, répétée pendant que l'application est ouverte : ni montant, ni nom, ni jeton. */
    async readNews(): Promise<Result<OrderNews>> {
      const user = await currentUserId(ORDERS_LOAD_FAILED_MESSAGE);
      if (!user.ok) return user;
      try {
        const [orders, notices] = await Promise.all([
          db
            .from("orders")
            .select("id, status, created_at")
            .eq("reseller_id", user.data)
            .order("created_at", { ascending: false })
            .limit(ORDER_NEWS_LIMIT),
          db
            .from("notifications")
            .select("id, type, related_entity_id, read_at")
            .eq("user_id", user.data)
            .in("type", ORDER_NOTIFICATION_TYPES)
            .order("created_at", { ascending: false })
            .limit(ORDER_NEWS_LIMIT),
        ]);
        const error = orders.error ?? notices.error;
        if (error) return failFrom(error, ORDERS_LOAD_FAILED_MESSAGE);
        return ok(toOrderNews((orders.data as Row[] | null) ?? [], (notices.data as Row[] | null) ?? []));
      } catch (thrown) {
        return failFrom(fromThrown(thrown), ORDERS_LOAD_FAILED_MESSAGE);
      }
    },

    async getMine(orderId): Promise<Result<ResellerOrderDetail>> {
      const user = await currentUserId(ORDER_LOAD_FAILED_MESSAGE);
      if (!user.ok) return user;
      try {
        const { data, error } = await db
          .from("orders")
          .select(RESELLER_ORDER_COLUMNS)
          .eq("id", orderId)
          .eq("reseller_id", user.data)
          .maybeSingle();
        if (error && isMalformedId(error)) return fail("NOT_FOUND", ORDER_NOT_FOUND_MESSAGE);
        if (error) return failFrom(error, ORDER_LOAD_FAILED_MESSAGE);
        if (!data) return fail("NOT_FOUND", ORDER_NOT_FOUND_MESSAGE);
        const detail = toResellerOrderDetail(data as Row);
        return detail ? ok(detail) : fail("UNKNOWN", ORDER_LOAD_FAILED_MESSAGE);
      } catch (thrown) {
        return failFrom(fromThrown(thrown), ORDER_LOAD_FAILED_MESSAGE);
      }
    },

    async getPickupPass(orderId): Promise<Result<PickupPass>> {
      const user = await currentUserId(PICKUP_PASS_UNAVAILABLE_MESSAGE);
      if (!user.ok) return user;
      try {
        const { data, error } = await db
          .from("orders")
          .select(PICKUP_PASS_COLUMNS)
          .eq("id", orderId)
          .eq("reseller_id", user.data)
          .maybeSingle();
        if (error && isMalformedId(error)) return fail("NOT_FOUND", ORDER_NOT_FOUND_MESSAGE);
        if (error) return failFrom(error, PICKUP_PASS_UNAVAILABLE_MESSAGE);
        const row = data as Row | null;
        if (!row) return fail("NOT_FOUND", ORDER_NOT_FOUND_MESSAGE);
        const token = text(row.qr_code_token), orderNumber = text(row.order_number);
        // Commande annulée : plus rien à retirer (le Web n'affiche pas le QR) ; jeton absent : indisponible.
        if (!token || !orderNumber || row.status === "cancelled") return fail("NOT_FOUND", PICKUP_PASS_UNAVAILABLE_MESSAGE);
        const campaign = one(row.campaign);
        const main = items(row)[0] ?? null;
        return ok({
          orderNumber,
          qrToken: token,
          companyName: text(one(row.company)?.name) ?? text(row.company_name_snapshot) ?? "Entreprise agricole",
          productName:
            text(one(main?.product)?.name) ?? text(main?.product_name_snapshot) ?? text(campaign?.title) ??
            text(row.campaign_title_snapshot) ?? "Offre commerciale",
          quantity: main ? num(main.quantity) : 0,
          unit: text(main?.unit) ?? text(campaign?.unit) ?? "",
        });
      } catch (thrown) {
        return failFrom(fromThrown(thrown), PICKUP_PASS_UNAVAILABLE_MESSAGE);
      }
    },

    async create(input): Promise<Result<CreatedOrder>> {
      const user = await currentUserId(CREATE_ORDER_FAILED_MESSAGE);
      if (!user.ok) return user;
      if (!input.campaignId) return fail("VALIDATION", "Identifiant de campagne manquant.");
      const quantity = checkQuantity(input.quantity);
      if (!quantity.ok) return quantity;
      try {
        const role = await requireReseller(user.data, CREATE_ORDER_FAILED_MESSAGE);
        if (!role.ok) return role;
        // Province de livraison : celle du profil (le serveur la contrôle aussi).
        const { data: reseller, error: resellerError } = await db
          .from("resellers")
          .select("id, province_id, city, delivery_address")
          .eq("id", user.data)
          .maybeSingle();
        if (resellerError) return failFrom(resellerError, CREATE_ORDER_FAILED_MESSAGE);
        const r = reseller as Row | null;
        if (!r || !text(r.province_id)) return fail("VALIDATION", NO_PROVINCE_MESSAGE);
        const { data, error } = await db.rpc("create_order_with_reservation", {
          p_reseller_id: user.data,
          p_campaign_id: input.campaignId,
          p_quantity: quantity.data,
          p_delivery_province_id: r.province_id,
          p_delivery_city: input.deliveryCity.trim() || text(r.city),
          p_delivery_address: input.deliveryAddress.trim() || text(r.delivery_address),
          p_notes: input.notes.trim() || null,
          p_destination_id: input.destinationId || null,
          p_depot_id: input.depotId || null,
        });
        if (error) {
          const mapped = toServiceError(error, CREATE_ORDER_FAILED_MESSAGE);
          if (UNMASKED_CODES.has(mapped.code)) return fail(mapped.code, mapped.message);
          return fail("VALIDATION", createOrderErrorMessage(error.message));
        }
        const created = one(data);
        const orderId = text(created?.order_id), orderNumber = text(created?.order_number);
        if (!orderId || !orderNumber) return fail("UNKNOWN", "Échec de l'enregistrement de la commande. Veuillez réessayer.");
        return ok({ orderId, orderNumber });
      } catch (thrown) {
        return failFrom(fromThrown(thrown), CREATE_ORDER_FAILED_MESSAGE);
      }
    },

    async cancel(orderId, reason): Promise<Result<void>> {
      const user = await currentUserId(CANCEL_ORDER_FAILED_MESSAGE);
      if (!user.ok) return user;
      if (!orderId) return fail("VALIDATION", "Identifiant de commande manquant.");
      try {
        const { error } = await db.rpc("cancel_order_and_release_reservation", {
          p_order_id: orderId,
          p_reason: reason.trim() || "Annulation demandée par le revendeur",
        });
        if (error) {
          const mapped = toServiceError(error, CANCEL_ORDER_FAILED_MESSAGE);
          if (UNMASKED_CODES.has(mapped.code)) return fail(mapped.code, mapped.message);
          return fail("VALIDATION", toUserFacingRpcError(error.message, CANCEL_ORDER_FAILED_MESSAGE));
        }
        return ok(undefined);
      } catch (thrown) {
        return failFrom(fromThrown(thrown), CANCEL_ORDER_FAILED_MESSAGE);
      }
    },

    async createFromProposal(input): Promise<Result<ProposalOrder>> {
      const user = await currentUserId(CREATE_ORDER_FAILED_MESSAGE);
      if (!user.ok) return user;
      if (!input.proposalId) return fail("VALIDATION", "Identifiant de la proposition manquant.");
      if (!input.deliveryProvinceId) return fail("VALIDATION", "Veuillez spécifier la province de livraison.");
      try {
        const role = await requireReseller(user.data, CREATE_ORDER_FAILED_MESSAGE);
        if (!role.ok) return role;
        // Quantité de la proposition (BR-CMP-03-bis) et devise, lues comme le Web.
        const { data: proposal, error: proposalError } = await db
          .from("demand_responses")
          .select("proposed_quantity, currency")
          .eq("id", input.proposalId)
          .maybeSingle();
        if (proposalError && !isMalformedId(proposalError)) return failFrom(proposalError, CREATE_ORDER_FAILED_MESSAGE);
        const p = proposal as Row | null;
        const quantity = checkQuantity(num(p?.proposed_quantity, 1) || 1);
        if (!quantity.ok) return quantity;
        const { data, error } = await db.rpc("create_order_from_demand_response", {
          p_reseller_id: user.data,
          p_demand_response_id: input.proposalId,
          p_quantity: quantity.data,
          p_delivery_province_id: input.deliveryProvinceId,
          p_delivery_city: input.deliveryCity.trim() || null,
          p_delivery_address: input.deliveryAddress.trim() || null,
          p_notes: input.notes.trim() || null,
          p_expected_unit_price: Number.isFinite(input.expectedUnitPrice) ? input.expectedUnitPrice : null,
        });
        if (error) {
          const mapped = toServiceError(error, CREATE_ORDER_FAILED_MESSAGE);
          if (UNMASKED_CODES.has(mapped.code)) return fail(mapped.code, mapped.message);
          return fail("VALIDATION", proposalOrderErrorMessage(error.message));
        }
        const created = one(data);
        const orderId = text(created?.order_id), orderNumber = text(created?.order_number);
        if (!orderId || !orderNumber) return fail("UNKNOWN", "Échec de l'enregistrement de la commande.");
        return ok({ orderId, orderNumber, totalAmount: num(created?.total_amount), currency: text(p?.currency) ?? "CDF" });
      } catch (thrown) {
        return failFrom(fromThrown(thrown), CREATE_ORDER_FAILED_MESSAGE);
      }
    },
  };
}
