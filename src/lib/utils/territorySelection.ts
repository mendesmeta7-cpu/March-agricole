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

// productionDemandCountry, appelée par aucun code depuis le lot E (2026-12-14), est retirée au lot
// Web 4 (ADR-106, décision 10 du 2026-12-18) : la fonction create_production_demand (MP-3a) lit
// elle-même le pays de la société et refuse avec PRODUCTION_DEMAND_COUNTRY_MISSING, comparé à la
// fonction SQL par le test missionA5PaysTypeRevendeur.
