/**
 * Pays et province : aucune attribution sans information confirmée (mission A5, 2026-11-29,
 * ADR-083 ; business-rules.md BR-GEO-04 et BR-DEM-05).
 *
 * - Une demande sur une production prend le pays réellement enregistré pour la société
 *   productrice ; s'il manque, la demande n'est pas créée (aucun pays inventé ni déduit).
 * - Un formulaire part d'un état neutre (« Sélectionner un pays », « Sélectionner une province ») ;
 *   seule une valeur déjà enregistrée (profil, demande) peut être proposée, avec sa provenance
 *   affichée, et l'utilisateur la confirme en envoyant le formulaire.
 *
 * Module pur, sans dépendance (importable par les tests node:test, Web et mobile).
 */

export const COUNTRY_PLACEHOLDER = "Sélectionner un pays";
export const PROVINCE_PLACEHOLDER = "Sélectionner une province";

/** Provenance d'une valeur reprise du profil du revendeur. */
export const PROFILE_TERRITORY_HINT =
  "Prérempli avec le territoire enregistré dans votre profil : modifiez-le si besoin.";

/** Provenance d'une province reprise de la demande du revendeur. */
export const DEMAND_PROVINCE_HINT =
  "Prérempli avec la province de votre demande : modifiez-la si besoin.";

export const PRODUCTION_DEMAND_COUNTRY_MISSING =
  "Le pays de la société productrice n'est pas renseigné : la demande ne peut pas être créée. La société doit d'abord compléter son profil (pays et province).";

/**
 * Valeur enregistrée proposée seulement si elle figure parmi les options ; sinon aucune
 * sélection (jamais la première option à la place).
 */
export function savedSelection(
  savedId: string | null | undefined,
  optionIds: readonly string[]
): string {
  const id = (savedId ?? "").trim();
  return id !== "" && optionIds.includes(id) ? id : "";
}

/**
 * Pays d'une demande sur une production : celui enregistré pour la société productrice
 * (`companies.country_id`, lu avec la production), sinon refus avec un message explicite.
 *
 * Depuis le lot E (2026-12-14), `createProductionDemandAction` n'appelle plus cette règle : la
 * fonction `create_production_demand` (MP-3a, appliquée le 2026-12-14, ADR-099) lit elle-même le
 * pays de la société et refuse avec le même message. La règle et le message restent ici comme
 * référence écrite, comparée à la fonction par les tests (missionA5PaysTypeRevendeur, w2DemandesRpc).
 */
export function productionDemandCountry(
  company: unknown
): { ok: true; countryId: string } | { ok: false; error: string } {
  const row: unknown = Array.isArray(company) ? company[0] : company;
  const raw =
    typeof row === "object" && row !== null ? (row as { country_id?: unknown }).country_id : undefined;
  const countryId = typeof raw === "string" ? raw.trim() : "";
  return countryId !== ""
    ? { ok: true, countryId }
    : { ok: false, error: PRODUCTION_DEMAND_COUNTRY_MISSING };
}
