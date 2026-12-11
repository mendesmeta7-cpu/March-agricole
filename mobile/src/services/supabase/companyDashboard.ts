/**
 * `CompanyDashboardService` sur Supabase (espace Société, lot 6.1). Décision D-19 appliquée selon sa
 * recommandation (feuille de route § 17) : **mêmes lectures directes que le Web**, sous la RLS et la
 * session de l'utilisateur, sans route serveur ni fonction SQL nouvelle ; une RPC d'agrégats ne serait
 * ajoutée que si une lenteur était constatée.
 *
 * Modèle côté Web (non modifié) : src/app/dashboard/company/page.tsx, avec
 * src/lib/queries/demands.ts (getCompanyGeneralDemands), src/lib/queries/orders.ts (getCompanyOrders,
 * getCompanyOrdersForFinancials) et les règles src/lib/utils/campaignStatus.ts, stockRules.ts,
 * currencyTotals.ts (copiées dans ./rules et ./companyCampaigns, tests de parité).
 *
 * - Société du compte : rattachement, sinon société créée (FORBIDDEN sans société, aucune lecture).
 * - En-tête : lecture principale ; son échec rend le tableau de bord indisponible (le Web lève une
 *   erreur de page).
 * - Chaque autre bloc porte sa disponibilité : une lecture en échec donne `{ ok: false }`, jamais un
 *   zéro (Lot 6B, ADR-066). Les blocs sont lus en parallèle, comme le Web.
 * - Aucune coordonnée lue (ni téléphone, ni e-mail, ni adresse), aucun jeton de QR, aucune note.
 * - Les graphiques du Web (tendance, provinces) ne sont pas repris par l'écran mobile (lot M4).
 */
import type {
  ActiveCampaignFact,
  CompanyDashboard,
  DashboardBlock,
  OrderToProcessAction,
  PendingDemandAction,
  VerificationStatus,
} from "@/domain/companyDashboard";
import type { FinancialOrder } from "@/domain/financials";
import { normalizeStatus } from "@/domain/status";
import { fail, ok, type CompanyDashboardService, type Result } from "../contracts";
import type { DbClient } from "./client";
import { requireCompanyId } from "./companyShared";
import { isConsumingReservation } from "./companyCampaigns";
import { failFrom, fromThrown } from "./errors";
import { readCompanyMarketDemands } from "./marketDemands";
import { num, one, text, type Row } from "./resellerShared";
import { getEffectiveCampaignStatus } from "./rules/campaignStatus";
import { sumByCurrency, sumByUnit } from "./rules/currencyTotals";

export const DASHBOARD_LOAD_FAILED_MESSAGE = "Lecture de la société impossible.";

/** En-tête : colonnes nécessaires seulement (le Web lit aussi les coordonnées, que le mobile n'affiche pas). */
export const DASHBOARD_COMPANY_COLUMNS = "id, name, verification_status, provinces(name), countries(name)";

/** Campagnes de la société (requête du Web) : destinations pour les alertes, réservations pour les volumes. */
export const DASHBOARD_CAMPAIGN_COLUMNS = `
        id,
        title,
        status,
        marketable_quantity,
        unit,
        start_date,
        end_date,
        campaign_destinations (
          id,
          city_name,
          order_deadline_date
        ),
        stock_reservations (
          quantity,
          status
        )
      `;

/** Commandes à traiter (getCompanyOrders du Web, réduite aux champs affichés ; revendeur en jointure interne). */
export const DASHBOARD_ORDER_COLUMNS = "id, order_number, total_amount, currency, status, created_at, reseller:resellers!inner (business_name)";

/** getCompanyOrdersForFinancials du Web. */
export const DASHBOARD_FINANCIAL_COLUMNS = "status, total_amount, currency, created_at, delivered_at";
export const FINANCIAL_PAGE_SIZE = 1000;
export const FINANCIAL_MAX_PAGES = 50;

/** Statuts « en cours » du Web (commandes à traiter). */
export const IN_PROGRESS_STATUSES = ["pending", "confirmed", "preparing", "ready"] as const;

/** Nombre d'actions de chaque sorte affichées (slice(0, 3) du Web). */
export const PENDING_ACTIONS_LIMIT = 3;

const VERIFICATION_STATUSES: readonly VerificationStatus[] = ["verified", "pending_verification", "unverified"];
const rows = (value: unknown): Row[] => (Array.isArray(value) ? (value as Row[]) : []);
const unavailable = { ok: false } as const;
const block = <T>(data: T): DashboardBlock<T> => ({ ok: true, data });
const isInProgress = (status: unknown) => (IN_PROGRESS_STATUSES as readonly unknown[]).includes(status);

/** Lecture d'un bloc : toute erreur ou exception → indisponible. */
async function settle<T>(run: () => Promise<DashboardBlock<T>>): Promise<DashboardBlock<T>> {
  try {
    return await run();
  } catch {
    return unavailable;
  }
}

export function createSupabaseCompanyDashboardService(db: DbClient): CompanyDashboardService {
  /** Commandes réduites aux champs financiers, par pages de 1 000 (aucune troncature silencieuse). */
  async function financialOrders(companyId: string): Promise<DashboardBlock<FinancialOrder[]>> {
    const all: FinancialOrder[] = [];
    for (let page = 0; page < FINANCIAL_MAX_PAGES; page++) {
      const from = page * FINANCIAL_PAGE_SIZE;
      const { data, error } = await db
        .from("orders")
        .select(DASHBOARD_FINANCIAL_COLUMNS)
        .eq("company_id", companyId)
        .order("created_at", { ascending: false })
        .order("id", { ascending: false })
        .range(from, from + FINANCIAL_PAGE_SIZE - 1);
      if (error) return unavailable;
      const list = rows(data);
      for (const row of list) {
        all.push({
          status: text(row.status) ?? "pending",
          totalAmount: num(row.total_amount),
          currency: text(row.currency),
          createdAt: text(row.created_at) ?? "",
          deliveredAt: text(row.delivered_at),
        });
      }
      if (list.length < FINANCIAL_PAGE_SIZE) break;
    }
    return block(all);
  }

  return {
    async getDashboard(): Promise<Result<CompanyDashboard>> {
      const company = await requireCompanyId(db, DASHBOARD_LOAD_FAILED_MESSAGE);
      if (!company.ok) return company;
      const companyId = company.data;
      try {
        const head = await db.from("companies").select(DASHBOARD_COMPANY_COLUMNS).eq("id", companyId).maybeSingle();
        if (head.error) return failFrom(head.error, DASHBOARD_LOAD_FAILED_MESSAGE);
        const c = (head.data as Row | null) ?? null;
        if (!c || !text(c.id)) return fail("FORBIDDEN", "Aucune société n'est rattachée à votre compte.");
        const verification = VERIFICATION_STATUSES.find((s) => s === c.verification_status) ?? "unverified";
        // Localisation composée comme le Web : province, pays.
        const location = [text(one(c.provinces)?.name), text(one(c.countries)?.name)].filter(Boolean).join(", ") || null;

        const [productsCount, productions, campaigns, demandsRead, toProcess, financial] = await Promise.all([
          settle<number>(async () => {
            const r = await db.from("company_products").select("id", { count: "exact", head: true }).eq("company_id", companyId);
            return r.error ? unavailable : block(r.count ?? 0);
          }),
          settle(async () => {
            const r = await db.from("productions").select("id, status").eq("company_id", companyId);
            if (r.error) return unavailable;
            const list = rows(r.data);
            return block({
              total: list.length,
              growing: list.filter((p) => p.status === "growing").length,
              harvested: list.filter((p) => p.status === "harvested").length,
            });
          }),
          settle(async () => {
            const r = await db.from("campaigns").select(DASHBOARD_CAMPAIGN_COLUMNS).eq("company_id", companyId);
            if (r.error) return unavailable;
            const list = rows(r.data).map((raw) => {
              const reservedQty = rows(raw.stock_reservations)
                .filter((sr) => isConsumingReservation(sr.status))
                .reduce((acc, sr) => acc + (Number(sr.quantity) || 0), 0);
              const marketableQty = Number(raw.marketable_quantity) || 0;
              return {
                raw,
                reservedQty,
                availableQty: Math.max(0, marketableQty - reservedQty),
                effectiveStatus: getEffectiveCampaignStatus({
                  status: raw.status,
                  start_date: raw.start_date,
                  end_date: raw.end_date,
                  campaign_destinations: rows(raw.campaign_destinations),
                }),
              };
            });
            const active = list.filter((x) => x.effectiveStatus === "active");
            return block({
              activeCount: active.length,
              totalCount: list.length,
              reservedByUnit: sumByUnit(active, (x) => x.reservedQty, (x) => x.raw.unit),
              availableByUnit: sumByUnit(active, (x) => x.availableQty, (x) => x.raw.unit),
              active: active.map(
                (x): ActiveCampaignFact => ({
                  id: String(x.raw.id),
                  title: text(x.raw.title),
                  endDate: text(x.raw.end_date),
                  destinations: rows(x.raw.campaign_destinations).map((d) => ({
                    id: String(d.id),
                    cityName: text(d.city_name),
                    orderDeadlineDate: text(d.order_deadline_date),
                  })),
                })
              ),
            });
          }),
          settle(async () => {
            const read = await readCompanyMarketDemands(db, companyId, null);
            return "error" in read ? unavailable : block(read.data);
          }),
          settle<OrderToProcessAction[]>(async () => {
            const r = await db
              .from("orders")
              .select(DASHBOARD_ORDER_COLUMNS)
              .eq("company_id", companyId)
              .in("status", IN_PROGRESS_STATUSES)
              .order("created_at", { ascending: false })
              .limit(PENDING_ACTIONS_LIMIT);
            if (r.error) return unavailable;
            return block(
              rows(r.data)
                .filter((o) => text(o.id) && text(o.order_number))
                .map((o) => ({
                  id: String(o.id),
                  orderNumber: String(o.order_number),
                  resellerName: text(one(o.reseller)?.business_name),
                  totalAmount: num(o.total_amount),
                  currency: text(o.currency),
                  status: normalizeStatus("order", o.status),
                  createdAt: text(o.created_at) ?? "",
                }))
            );
          }),
          settle(() => financialOrders(companyId)),
        ]);

        const demands = demandsRead.ok
          ? block({
              totalActive: demandsRead.data.length,
              needingResponse: demandsRead.data.filter((d) => !d.myResponse).length,
              demandedByUnit: sumByUnit(demandsRead.data, (d) => d.quantity, (d) => d.unit),
            })
          : unavailable;
        const pendingDemands = demandsRead.ok
          ? block(
              demandsRead.data
                .filter((d) => !d.myResponse)
                .slice(0, PENDING_ACTIONS_LIMIT)
                .map(
                  (d): PendingDemandAction => ({
                    id: d.id,
                    productName: d.productName || null,
                    quantity: d.quantity,
                    unit: d.unit,
                    provinceName: d.provinceName || null,
                    createdAt: d.createdAt,
                  })
                )
            )
          : unavailable;
        // Compteurs de commandes : sur la lecture financière exhaustive, comme le Web (FUN-04).
        const orders = financial.ok
          ? block({
              total: financial.data.length,
              toProcess: financial.data.filter((o) => isInProgress(o.status)).length,
              delivered: financial.data.filter((o) => o.status === "delivered").length,
              revenueByCurrency: sumByCurrency(
                financial.data.filter((o) => o.status !== "cancelled"),
                (o) => o.totalAmount,
                (o) => o.currency
              ),
              pendingCount: financial.data.filter((o) => o.status === "pending").length,
            })
          : unavailable;

        return ok({
          company: { name: text(c.name) ?? "Ma société", verificationStatus: verification, location },
          productsCount,
          productions,
          campaigns,
          demands,
          orders,
          pendingDemands,
          ordersToProcess: toProcess,
          financialOrders: financial,
        });
      } catch (thrown) {
        return failFrom(fromThrown(thrown), DASHBOARD_LOAD_FAILED_MESSAGE);
      }
    },
  };
}
