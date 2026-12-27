import type {
  DemandFormOptions,
  DemandUpdateInput,
  DemandWriteResult,
  GeneralDemandInput,
  ProductionDemandInput,
  ResellerDemand,
} from "@/domain/demands";
import type { Result } from "./result";

/**
 * Demandes d'approvisionnement du revendeur connecté (lot M5). Modèles côté Web :
 * src/lib/queries/demands.ts (getResellerDemands), src/app/dashboard/reseller/demands/page.tsx
 * (listes du formulaire) et src/lib/actions/demands.ts (écritures).
 *
 * Voie retenue le 2026-12-06 (feuille de route § 8.3, § 8.8 ; S-04) : les quatre écritures passent par
 * les fonctions de MP-3a (create_general_demand, create_production_demand, update_demand,
 * cancel_demand), qui refont les contrôles en base et notifient les sociétés dans la même transaction,
 * comme le Web. Les refus du serveur sont affichés tels quels. MP-3a et MP-3b sont appliquées en
 * production depuis le 2026-12-14 (ADR-099, ADR-100) ; base sans MP-3a : NOT_CONNECTED.
 */
export interface DemandService {
  /** Demandes du revendeur, des plus récentes aux plus anciennes, avec leurs propositions. */
  listMine(): Promise<Result<ResellerDemand[]>>;
  /** Une demande du revendeur (NOT_FOUND si elle n'existe pas ou appartient à un autre compte). */
  getMine(demandId: string): Promise<Result<ResellerDemand>>;
  /** La demande à laquelle répond une proposition reçue : une notification ne désigne que la proposition. */
  getMineByProposal(proposalId: string): Promise<Result<ResellerDemand>>;
  /** Catalogue, pays, provinces, sociétés et territoire du revendeur ; chaque liste illisible vaut `null`. */
  getFormOptions(): Promise<Result<DemandFormOptions>>;
  /** Demande générale (BR-DEM-01, BR-DEM-02) ; le serveur vérifie le rôle et le produit actif. */
  createGeneral(input: GeneralDemandInput): Promise<Result<DemandWriteResult>>;
  /** Modification d'une demande active du revendeur (refusée par le serveur sinon). */
  update(demandId: string, input: DemandUpdateInput): Promise<Result<DemandWriteResult>>;
  /** Demande sur une production publique en culture ou récoltée ; unité, produit et société fixés par le serveur. */
  createOnProduction(input: ProductionDemandInput): Promise<Result<DemandWriteResult>>;
  /** Retrait d'une demande (statut `cancelled`) : elle n'est plus visible des sociétés. */
  cancel(demandId: string): Promise<Result<DemandWriteResult>>;
  /**
   * Refus d'une proposition reçue (054, ADR-110), avec un motif facultatif : enregistré par le serveur, la
   * société est prévenue et peut proposer de nouveau (ADR-112). `seenVersion` : `updatedAt` de la
   * proposition affichée ; si la société l'a modifiée depuis, rien n'est écrit. Rejoué : même réponse,
   * aucun effet. NOT_CONNECTED si la base ne connaît pas encore cette action.
   */
  refuseProposal(proposalId: string, reason: string, seenVersion: string | null): Promise<Result<{ message: string }>>;
}
