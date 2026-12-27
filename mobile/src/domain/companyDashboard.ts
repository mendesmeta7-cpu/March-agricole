/**
 * Tableau de bord Société (lot M4) : données attendues du serveur et règles d'affichage reprises de
 * src/app/dashboard/company/page.tsx et de components/company/dashboard/* (non modifiés).
 *
 * Les compteurs et volumes sont calculés par le service, à partir des mêmes lectures réelles que le Web
 * (D-19 : lectures directes sous RLS, services/supabase/companyDashboard.ts).
 * Chaque bloc porte sa propre disponibilité : une lecture en échec donne « indisponible », jamais un
 * zéro ni « à faire » (Lot 6B du Web, ADR-066).
 *
 * Module pur : testé par tests/company-dashboard.test.mjs.
 */
import { formatQuantityWithUnit } from "@/lib/format";
import type { DemandRegions, DemandTrend } from "./companyInsights";
import type { FinancialOrder } from "./financials";
import type { OrderStatus } from "./status";

/** Bloc lu par le serveur : données, ou indisponibilité (jamais de valeur de remplacement). */
export type DashboardBlock<T> = { ok: true; data: T } | { ok: false };

export type VerificationStatus = "verified" | "pending_verification" | "unverified";

export interface DashboardCompany {
  name: string;
  /** Logo enregistré (`companies.logo_url`), ou `null` : initiale de la société à la place. */
  logoUrl: string | null;
  /** Nom du compte connecté, à côté de la salutation (Web) ; `null` s'il manque ou n'a pas pu être lu. */
  userName: string | null;
  verificationStatus: VerificationStatus;
  /** « Province, Pays », composée comme le Web ; `null` si inconnue. */
  location: string | null;
}

/** Campagne effectivement active (statut effectif du Web) et ses dates limites par destination. */
export interface ActiveCampaignFact {
  id: string;
  title: string | null;
  /** Date de fin (AAAA-MM-JJ). */
  endDate: string | null;
  destinations: { id: string; cityName: string | null; orderDeadlineDate: string | null }[];
}

export interface PendingDemandAction {
  id: string;
  productName: string | null;
  quantity: number;
  unit: string;
  provinceName: string | null;
  createdAt: string;
}

export interface OrderToProcessAction {
  id: string;
  orderNumber: string;
  resellerName: string | null;
  totalAmount: number;
  currency: string | null;
  status: OrderStatus;
  createdAt: string;
}

export interface ProductionsStats {
  total: number;
  growing: number;
  harvested: number;
}

export interface DemandsStats {
  totalActive: number;
  needingResponse: number;
  /** Volumes demandés par unité (clé : unité), jamais additionnés entre unités (BR-FIN-14). */
  demandedByUnit: Record<string, number>;
}

export interface CampaignsStats {
  activeCount: number;
  totalCount: number;
  reservedByUnit: Record<string, number>;
  availableByUnit: Record<string, number>;
}

export interface OrdersStats {
  total: number;
  toProcess: number;
  delivered: number;
  /** Engagement hors commandes annulées, par devise (CDF et USD jamais additionnés). */
  revenueByCurrency: { CDF: number; USD: number };
}

export interface CompanyDashboard {
  company: DashboardCompany;
  /** Nombre de produits du catalogue, pour les « Premiers pas ». */
  productsCount: DashboardBlock<number>;
  /** Productions déclarées (premiers pas et compteurs). */
  productions: DashboardBlock<ProductionsStats>;
  /** Campagnes : compteurs, et campagnes actives pour les alertes de dates. */
  campaigns: DashboardBlock<CampaignsStats & { active: ActiveCampaignFact[] }>;
  demands: DashboardBlock<DemandsStats>;
  orders: DashboardBlock<OrdersStats & { pendingCount: number }>;
  /** Jusqu'à trois demandes sans réponse et trois commandes à traiter (le serveur limite). */
  pendingDemands: DashboardBlock<PendingDemandAction[]>;
  /** « Dernières demandes du marché » (CompanyRecentActivity du Web) : les quatre plus récentes. */
  recentDemands: DashboardBlock<PendingDemandAction[]>;
  ordersToProcess: DashboardBlock<OrderToProcessAction[]>;
  /** Commandes réduites aux champs financiers, pour les périodes (calcul de domain/financials.ts). */
  financialOrders: DashboardBlock<FinancialOrder[]>;
}

/**
 * Seconde lecture du tableau de bord : tendance, régions et dernières commandes. Séparée de la première
 * pour que l'en-tête et les actions à traiter s'affichent sans l'attendre (connexion lente, ADR-110).
 */
export interface CompanyInsights {
  trend: DashboardBlock<DemandTrend>;
  regions: DashboardBlock<DemandRegions>;
  /** « Dernières commandes reçues », tous statuts : les quatre plus récentes. */
  recentOrders: DashboardBlock<OrderToProcessAction[]>;
}

// ─── En-tête ──────────────────────────────────────────────────────────────────

/** Salutation du Web selon l'heure locale. */
export function greeting(hour: number): string {
  if (hour < 12) return "Bonjour";
  if (hour < 18) return "Bon après-midi";
  return "Bonsoir";
}

export function verificationLabel(status: VerificationStatus): string {
  return status === "verified" ? "Société vérifiée" : "Société inscrite sur la plateforme";
}

// ─── Premiers pas ────────────────────────────────────────────────────────────

export type FirstStepKey = "product" | "production" | "campaign";

export interface FirstStep {
  key: FirstStepKey;
  label: string;
  actionLabel: string;
  /** `null` : lecture en échec, « État indisponible » (jamais « à faire » ni « fait »). */
  done: boolean | null;
}

export function buildFirstSteps(dashboard: Pick<CompanyDashboard, "productsCount" | "productions" | "campaigns">): FirstStep[] {
  return [
    {
      key: "product",
      label: "Ajouter un produit à votre catalogue",
      actionLabel: "Ajouter un produit",
      done: dashboard.productsCount.ok ? dashboard.productsCount.data > 0 : null,
    },
    {
      key: "production",
      label: "Déclarer une production",
      actionLabel: "Déclarer une production",
      done: dashboard.productions.ok ? dashboard.productions.data.total > 0 : null,
    },
    {
      key: "campaign",
      label: "Créer une campagne",
      actionLabel: "Créer une campagne",
      done: dashboard.campaigns.ok ? dashboard.campaigns.data.totalCount > 0 : null,
    },
  ];
}

export function firstStepsComplete(steps: readonly FirstStep[]): boolean {
  return steps.every((step) => step.done === true);
}

/** « 1 étape sur 3 terminée », « 2 étapes sur 3 terminées » (CompanyFirstSteps du Web). */
export function firstStepsProgress(steps: readonly FirstStep[]): string {
  const done = steps.filter((step) => step.done === true).length;
  const plural = done > 1 ? "s" : "";
  return `${done} étape${plural} sur ${steps.length} terminée${plural}`;
}

// ─── Alertes (ordre et textes du Web) ────────────────────────────────────────

export type DashboardAlertType =
  | "pending_orders"
  | "campaign_ending"
  | "destination_deadline"
  | "active_campaigns"
  | "welcome";

export interface DashboardAlert {
  id: string;
  type: DashboardAlertType;
  message: string;
  /** Rubrique ouverte par l'alerte ; `null` pour un message sans lien. */
  target: "orders" | "campaigns" | null;
}

/** Jours entre aujourd'hui et une date AAAA-MM-JJ, en jours entiers UTC (daysUntil du Web). */
export function daysUntil(dateStr: string, now: Date = new Date()): number {
  const todayMs = new Date(now.toISOString().split("T")[0] + "T00:00:00Z").getTime();
  const targetMs = new Date(dateStr + "T00:00:00Z").getTime();
  return Math.round((targetMs - todayMs) / (1000 * 60 * 60 * 24));
}

export function dayLabel(days: number): string {
  if (days === 0) return "aujourd'hui";
  if (days === 1) return "demain";
  return `dans ${days} jour${days > 1 ? "s" : ""}`;
}

/**
 * Alertes du bandeau, dans l'ordre du Web : commandes en attente ; campagne qui se termine sous
 * 7 jours, sinon date limite de commande d'une destination sous 5 jours ; sinon campagnes actives ;
 * à défaut, un message neutre qui ne dit « tout est à jour » que si tout a été lu et que les premiers
 * pas sont faits.
 */
export function buildDashboardAlerts(
  dashboard: Pick<CompanyDashboard, "productsCount" | "productions" | "campaigns" | "orders">,
  now: Date = new Date()
): DashboardAlert[] {
  const alerts: DashboardAlert[] = [];
  const pendingCount = dashboard.orders.ok ? dashboard.orders.data.pendingCount : 0;
  if (pendingCount > 0) {
    alerts.push({
      id: "pending-orders",
      type: "pending_orders",
      message:
        pendingCount === 1
          ? "1 commande attend votre confirmation"
          : `${pendingCount} commandes attendent votre confirmation`,
      target: "orders",
    });
  }

  const active = dashboard.campaigns.ok ? dashboard.campaigns.data.active : [];
  const ending = active
    .filter((c): c is ActiveCampaignFact & { endDate: string } => {
      if (!c.endDate) return false;
      const d = daysUntil(c.endDate, now);
      return d >= 0 && d <= 7;
    })
    .sort((a, b) => daysUntil(a.endDate, now) - daysUntil(b.endDate, now));
  const first = ending[0];
  if (first) {
    alerts.push({
      id: `campaign-ending-${first.id}`,
      type: "campaign_ending",
      message: `Campagne "${first.title || "Sans titre"}" se termine ${dayLabel(daysUntil(first.endDate, now))}`,
      target: "campaigns",
    });
  } else {
    let deadline: DashboardAlert | null = null;
    let minDays = Infinity;
    for (const campaign of active) {
      for (const dest of campaign.destinations) {
        if (!dest.orderDeadlineDate) continue;
        const d = daysUntil(dest.orderDeadlineDate, now);
        if (d >= 0 && d <= 5 && d < minDays) {
          minDays = d;
          deadline = {
            id: `dest-deadline-${campaign.id}-${dest.id}`,
            type: "destination_deadline",
            message: `Clôture des commandes pour "${dest.cityName || "une destination"}" ${dayLabel(d)}`,
            target: "campaigns",
          };
        }
      }
    }
    if (deadline) alerts.push(deadline);
  }

  const hasDateAlert = alerts.some((a) => a.type === "campaign_ending" || a.type === "destination_deadline");
  if (!hasDateAlert && active.length > 0) {
    alerts.push({
      id: "active-campaigns",
      type: "active_campaigns",
      message:
        active.length === 1
          ? "1 campagne commerciale active sur le marché"
          : `${active.length} campagnes commerciales actives sur le marché`,
      target: "campaigns",
    });
  }

  if (alerts.length === 0) {
    const partial =
      !dashboard.campaigns.ok || !dashboard.orders.ok || !dashboard.productions.ok || !dashboard.productsCount.ok;
    alerts.push(
      partial
        ? { id: "partial-data", type: "welcome", message: "Certaines données sont temporairement indisponibles.", target: null }
        : !firstStepsComplete(buildFirstSteps(dashboard))
          ? { id: "no-alert", type: "welcome", message: "Aucune alerte pour le moment.", target: null }
          : {
              id: "welcome",
              type: "welcome",
              message: "Tout est à jour. Votre société est opérationnelle sur Radiza.",
              target: null,
            }
    );
  }
  return alerts;
}

/** Nombre d'alertes visibles avant « Afficher… » (DashboardAlertCard du Web). */
export const VISIBLE_ALERTS = 3;

export function moreAlertsLabel(hidden: number): string {
  return hidden === 1 ? "Afficher l'autre alerte" : `Afficher les ${hidden} autres alertes`;
}

// ─── Actions à traiter ───────────────────────────────────────────────────────

export function demandActionTitle(action: PendingDemandAction): string {
  return `${action.productName || "Produit"} recherché`;
}

export function demandActionSubtitle(action: PendingDemandAction): string {
  return `${formatQuantityWithUnit(action.quantity, action.unit)} — ${action.provinceName || "Province non précisée"}`;
}

/** Pastille d'une commande à traiter (« En attente », « Confirmée », « En préparation »). */
export function orderActionBadge(status: OrderStatus): string {
  if (status === "pending") return "En attente";
  if (status === "confirmed") return "Confirmée";
  return "En préparation";
}

/** « 2 actions requises » (CompanyPendingActions du Web). */
export function requiredActionsLabel(count: number): string {
  const plural = count > 1 ? "s" : "";
  return `${count} action${plural} requise${plural}`;
}
