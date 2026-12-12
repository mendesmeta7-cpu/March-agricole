import type { MarketDemandDetail, MarketDemandsOverview, ProposalInput } from "@/domain/marketDemands";
import type { Result } from "./result";

/**
 * Demandes du marché de la Société connectée (lot M6.1). Modèles côté Web (non modifiés) :
 * src/app/dashboard/company/demands/page.tsx et [id]/page.tsx (lectures), src/lib/queries/demands.ts,
 * src/lib/actions/demands.ts (refuseDemandAction, createDemandProposalAction).
 *
 * Branchement (2026-12-06) : lectures sous RLS ; refus et proposition comme le Web, par écriture
 * directe dans demand_responses sous les politiques et la garde de la 030, puis notification du
 * revendeur par notify_reseller_of_demand_response (second appel, comme le Web). Le mobile ne garantit
 * aucune règle métier à lui seul.
 */
export interface MarketDemandService {
  /**
   * Demandes générales actives et demandes ciblant la société, avec la réponse de la société ;
   * analyse territoriale, catalogue, provinces et productions `growing` / `harvested` de la
   * société (chacune `null` si sa lecture échoue).
   */
  getOverview(): Promise<Result<MarketDemandsOverview>>;
  /** Fiche d'une demande : revendeur, productions de la société, réponse existante (vérifiée ou non). */
  getDemand(demandId: string): Promise<Result<MarketDemandDetail>>;
  /** Refus de la demande par la société (réponse `refused`, une seule par société et par demande). */
  refuse(demandId: string): Promise<Result<void>>;
  /** Proposition liée à une production réelle ; `message` : texte du serveur affiché après l'envoi. */
  propose(input: ProposalInput): Promise<Result<{ message: string }>>;
}
