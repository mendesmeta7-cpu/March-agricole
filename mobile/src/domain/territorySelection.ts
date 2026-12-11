/**
 * Pays et province : aucune attribution sans information confirmée (mission A5, 2026-11-29, ADR-083 ;
 * docs/business-rules.md BR-GEO-04 et BR-DEM-05). Mêmes textes et même règle que
 * src/lib/utils/territorySelection.ts du Web (comparés par tests/territory-reseller-type.test.mjs).
 *
 * - Les formulaires partent d'un état neutre : aucun pays (plus de « COD ») ni aucune province (plus
 *   de la première de la liste) n'est présélectionné.
 * - Seule une valeur déjà enregistrée (profil, demande d'origine) peut être proposée, si elle figure
 *   dans la liste affichée ; sa provenance est alors indiquée sous le champ.
 *
 * Module sans dépendance d'exécution : il est testé directement par Node.js.
 */

export const COUNTRY_PLACEHOLDER = "Sélectionner un pays";
export const PROVINCE_PLACEHOLDER = "Sélectionner une province";

export const PROFILE_TERRITORY_HINT =
  "Prérempli avec le territoire enregistré dans votre profil : modifiez-le si besoin.";
export const DEMAND_PROVINCE_HINT = "Prérempli avec la province de votre demande : modifiez-la si besoin.";

/**
 * Valeur enregistrée reprise dans un champ de sélection : seulement si elle est renseignée et
 * figure parmi les options affichées, sinon chaîne vide (état neutre, choix explicite exigé).
 */
export function savedSelection(savedId: string | null | undefined, optionIds: readonly string[]): string {
  const id = (savedId ?? "").trim();
  return id !== "" && optionIds.includes(id) ? id : "";
}
