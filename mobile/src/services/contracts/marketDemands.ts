import type { ClosedMarketDemand, MarketDemandDetail, MarketDemandsOverview, ProposalInput } from "@/domain/marketDemands";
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
 *
 * Propositions successives (054, ADR-112) : une ligne par proposition ; une proposition terminée n'est
 * jamais réécrite.
 */
export interface MarketDemandService {
  /**
   * Demandes générales actives et demandes ciblant la société, avec la réponse de la société ;
   * analyse territoriale, catalogue, provinces et productions `growing` / `harvested` de la
   * société (chacune `null` si sa lecture échoue).
   */
  getOverview(): Promise<Result<MarketDemandsOverview>>;
  /**
   * Fiche d'une demande : revendeur, productions de la société, réponse actuelle et réponses précédentes
   * (vérifiées ou non). Demande générale terminée, que la société ne lit plus : ses propositions seulement.
   */
  getDemand(demandId: string): Promise<Result<MarketDemandDetail | ClosedMarketDemand>>;
  /** Refus de la demande par la société (réponse `refused`) : retire sa proposition en attente. */
  refuse(demandId: string): Promise<Result<void>>;
  /**
   * Proposition liée à une production réelle : modifie `editedProposalId`, sinon en envoie une nouvelle.
   * Rien n'est écrit si l'écran n'est plus à jour. `message` : texte affiché après l'envoi.
   */
  propose(input: ProposalInput): Promise<Result<{ message: string }>>;
}
