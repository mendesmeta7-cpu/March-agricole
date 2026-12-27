/**
 * Demandes du marché vues par une société agricole (mission corrective A2, 2026-11-29).
 *
 * Le refus d'une demande est enregistré par le serveur dans `demand_responses` (statut
 * « refused », refuseDemandAction) ; la confirmation du refus annonce que la demande « sera
 * retirée de votre tableau de bord ». La liste des demandes du marché de la société l'exclut
 * donc à chaque lecture : le retrait ne dépend plus de l'état local de la page et tient après
 * rechargement. Une nouvelle proposition de la société ramène la demande dans la liste. Un refus par le
 * revendeur (statut « cancelled », 054) ne la retire pas : la société peut proposer de nouveau (ADR-112).
 *
 * Module pur, sans dépendance (importable par les tests node:test, Web et mobile).
 */

export interface DemandWithCompanyResponse {
  my_response?: { status?: string | null } | null;
}

/** Vrai si la société a refusé cette demande (réponse enregistrée au statut « refused »). */
export function isDemandRefusedByCompany(demand: DemandWithCompanyResponse): boolean {
  return demand.my_response?.status === "refused";
}

/** Demandes du marché de la société, sans celles qu'elle a refusées (ordre conservé). */
export function excludeDemandsRefusedByCompany<T extends DemandWithCompanyResponse>(
  demands: readonly T[]
): T[] {
  return demands.filter((demand) => !isDemandRefusedByCompany(demand));
}
