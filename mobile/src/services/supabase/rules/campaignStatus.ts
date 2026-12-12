/**
 * COPIE de src/lib/utils/campaignStatus.ts du Web (feuille de route § 10 : « modules purs copiés du
 * Web avec tests de parité ; le serveur reste seul juge à l'écriture »). Ne pas modifier ici : corriger
 * le Web, puis recopier ; tests/supabase-regles-parite.test.mjs compare le code des deux fichiers.
 *
 * Statut effectif d'une campagne : une campagne « active » dont la date de fin, ou l'échéance de
 * toutes les destinations, est dépassée est « completed » (date du jour en UTC, comme le Web).
 */
import type { CampaignStatus } from "@/domain/status";

export function getEffectiveCampaignStatus(campaign: {
  status: CampaignStatus | string;
  start_date?: string | null;
  end_date?: string | null;
  destinations?: Array<{ order_deadline_date?: string | null; [key: string]: any }> | null;
  campaign_destinations?: Array<{ order_deadline_date?: string | null; [key: string]: any }> | null;
}): CampaignStatus {
  const { status, end_date } = campaign;
  const destinations = campaign.destinations || campaign.campaign_destinations || null;

  // Si non actif en DB, le statut fait foi
  if (status !== "active") {
    return (status as CampaignStatus) || "draft";
  }

  const todayStr = new Date().toISOString().split("T")[0]!;

  // 1. Vérification de la date globale de fin
  if (end_date && end_date < todayStr) {
    return "completed";
  }

  // 2. Vérification des destinations si configurées
  if (destinations && destinations.length > 0) {
    const hasActiveDestination = destinations.some((d) => {
      // Sans date limite propre, la destination reste active tant que la campagne ne l'est pas
      if (!d.order_deadline_date) {
        return true;
      }
      return d.order_deadline_date >= todayStr;
    });

    // Si toutes les destinations sont expirées → campagne terminée
    if (!hasActiveDestination) {
      return "completed";
    }
  }

  return "active";
}

export function isCampaignActive(campaign: {
  status: CampaignStatus | string;
  start_date?: string | null;
  end_date?: string | null;
  destinations?: Array<{ order_deadline_date?: string | null; [key: string]: any }> | null;
  campaign_destinations?: Array<{ order_deadline_date?: string | null; [key: string]: any }> | null;
}): boolean {
  return getEffectiveCampaignStatus(campaign) === "active";
}
