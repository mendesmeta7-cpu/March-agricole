import type {
  CampaignEditContext,
  CampaignFormContext,
  CampaignInput,
  CompanyCampaignItem,
  ReopenInput,
} from "@/domain/companyCampaigns";
import type { CampaignStatus } from "@/domain/status";
import type { ServerMessage } from "./companyProductions";
import type { Result } from "./result";

/**
 * Campagnes de la Société (lot M6.3, S-05 du guide). Modèles côté Web (non modifiés) :
 * src/lib/queries/campaigns.ts (getCompanyCampaigns, getCompanyCampaignById,
 * getCompanyEligibleProductions) et src/lib/actions/campaigns.ts.
 *
 * Voies de branchement (guide §2.3 S-05, §4) : lectures sous RLS et disponibilité par la RPC
 * get_productions_campaign_availability ; création par la RPC create_campaign_with_destinations
 * (MP-4, une transaction ; écrite le 2026-12-07, en remplacement de la voie C non atomique) ;
 * modification en voie A (RPC update_campaign_with_destinations, branchée après MP-5) ;
 * statut en voie C (notification à l'ouverture) ; réouverture en voie A (RPC reopen_campaign) puis
 * notification ; report des dates en voie A (RPC update_destination_arrival_date). Le serveur
 * reste l'autorité : production récoltée, volume disponible, destinations liées à des commandes.
 */
export interface CompanyCampaignService {
  /** Campagnes de la société (statut enregistré ; le statut affiché est calculé par le mobile). */
  listMine(): Promise<Result<CompanyCampaignItem[]>>;
  getMine(campaignId: string): Promise<Result<CompanyCampaignItem>>;
  /** Productions récoltées et leur disponibilité, provinces, demandes observées. */
  getFormContext(): Promise<Result<CampaignFormContext>>;
  /** Campagne à modifier, disponibilité de sa production (campagne exclue), provinces, demandes. */
  getEditContext(campaignId: string): Promise<Result<CampaignEditContext>>;
  create(input: CampaignInput): Promise<Result<ServerMessage & { id: string }>>;
  update(campaignId: string, input: CampaignInput): Promise<Result<ServerMessage>>;
  /** Ouvrir ou réactiver (active), suspendre (paused), clôturer (completed), annuler (cancelled). */
  setStatus(campaignId: string, status: CampaignStatus): Promise<Result<ServerMessage>>;
  reopen(campaignId: string, input: ReopenInput): Promise<Result<ServerMessage>>;
  /** Report de la date d'arrivée (et de la date limite) d'une destination ; revendeurs notifiés. */
  postponeDestination(
    destinationId: string,
    expectedArrivalDate: string,
    orderDeadlineDate: string | null
  ): Promise<Result<ServerMessage>>;
  /** Adresse publique de la campagne (/campaigns/[id] du site), à partager. */
  publicLink(campaignId: string): Promise<Result<string>>;
}
