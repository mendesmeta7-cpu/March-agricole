/**
 * Affichage neutre des informations de compte et de localisation (mission corrective A4 et A5,
 * 2026-11-29). Aucune valeur n'est supposée : un rôle, un pays ou une province absents sont
 * annoncés comme non renseignés, jamais remplacés par « Propriétaire du compte » ou « RDC ».
 *
 * Module pur, sans dépendance (importable par les tests node:test, Web et mobile).
 */

/** Rôles de company_members (CHECK role IN ('owner', 'admin', 'member')). */
export const COMPANY_MEMBER_ROLE_LABELS: Record<string, string> = {
  owner: "Propriétaire du compte",
  admin: "Administrateur de la société",
  member: "Membre de la société",
};

export const NOT_PROVIDED_LABEL = "Non renseigné";
export const UNAVAILABLE_LABEL = "Indisponible";

/**
 * Rôle du compte dans la société, tel que lu dans company_members : « Indisponible » si la lecture
 * a échoué, « Non renseigné » si aucun rattachement n'est enregistré, la valeur brute si elle est
 * inconnue de cette liste (jamais un rôle supposé).
 */
export function companyMemberRoleLabel(
  role: string | null | undefined,
  unavailable = false
): string {
  if (unavailable) return UNAVAILABLE_LABEL;
  const value = (role ?? "").trim();
  if (!value) return NOT_PROVIDED_LABEL;
  return COMPANY_MEMBER_ROLE_LABELS[value] ?? value;
}

/** Libellé quand aucune partie d'une localisation n'est renseignée. */
export const LOCATION_NOT_PROVIDED = "Localisation non renseignée";

/**
 * Parties renseignées d'une localisation, jointes par « , » (ex. « Kikwit, Kwilu ») ; null si
 * aucune ne l'est. Aucune partie n'est remplacée par une valeur supposée.
 */
export function joinLocation(...parts: (string | null | undefined)[]): string | null {
  const text = parts
    .map((part) => (part ?? "").trim())
    .filter(Boolean)
    .join(", ");
  return text || null;
}

/** Comme `joinLocation`, avec « Localisation non renseignée » quand rien n'est connu. */
export function formatLocation(...parts: (string | null | undefined)[]): string {
  return joinLocation(...parts) ?? LOCATION_NOT_PROVIDED;
}
