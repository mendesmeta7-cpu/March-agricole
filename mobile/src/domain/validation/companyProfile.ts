import type { UpdateCompanyProfileInput } from "../companyProfile";

/**
 * Contrôle de saisie du profil Société, repris de CompanyEditProfileDrawer du Web (raison sociale
 * d'au moins 2 caractères ; autres champs facultatifs, enregistrés vides s'ils le sont). Le serveur
 * (updateCompanyProfileAction) vérifie les droits et reste seul juge.
 *
 * Module sans dépendance d'exécution : testé par tests/company-profile.test.mjs.
 */
export const COMPANY_PROFILE_MESSAGES = {
  nameRequired: "La raison sociale de la société est obligatoire (minimum 2 caractères).",
} as const;

export interface CompanyProfileDraft {
  name: string;
  description: string;
  phone: string;
  email: string;
  city: string;
  address: string;
}

export type CompanyProfileCheck = { ok: true; value: UpdateCompanyProfileInput } | { ok: false; error: string };

export function validateCompanyProfile(draft: CompanyProfileDraft): CompanyProfileCheck {
  const name = draft.name.trim();
  if (name.length < 2) return { ok: false, error: COMPANY_PROFILE_MESSAGES.nameRequired };
  return {
    ok: true,
    value: {
      name,
      description: draft.description.trim() || null,
      phone: draft.phone.trim() || null,
      email: draft.email.trim() || null,
      city: draft.city.trim() || null,
      address: draft.address.trim() || null,
    },
  };
}
