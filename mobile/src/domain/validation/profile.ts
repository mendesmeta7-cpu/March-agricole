import type { ResellerType } from "../access";
import type { UpdateResellerGeneralInput, UpdateResellerLocationInput } from "../profile";

/**
 * Contrôles de saisie du profil Revendeur, repris des formulaires et actions du Web
 * (ResellerEditProfileDrawer, updateResellerGeneralProfileAction ; ResellerEditLocationDrawer,
 * updateResellerLocationAction). Le serveur garde ses propres contrôles et reste seul juge.
 */
export const PROFILE_MESSAGES = {
  fullNameRequired: "Le nom complet du titulaire est obligatoire (minimum 2 caractères).",
  provinceRequired: "Veuillez sélectionner une province valide.",
  confirmationRequired: "Veuillez cocher la confirmation d'impact sur votre éligibilité aux commandes.",
  /** Message de ResellerEditProfileDrawer (mission A5), identique à RESELLER_TYPE_REQUIRED (comparé par test). */
  resellerTypeRequired:
    "Veuillez sélectionner votre type d'activité de distribution (Grossiste, Demi-grossiste, Détaillant ou Transformateur agroalimentaire).",
} as const;

const RESELLER_TYPES: readonly string[] = ["wholesaler", "semi_wholesaler", "retailer", "processor"];

const isResellerType = (value: string): value is ResellerType => RESELLER_TYPES.includes(value);

export interface GeneralProfileDraft {
  fullName: string;
  businessName: string;
  /** Chaîne vide : aucun type enregistré ni choisi (mission A5, jamais de « wholesaler » par défaut). */
  resellerType: ResellerType | "";
  phone: string;
}

export type GeneralProfileCheck =
  | { ok: true; value: UpdateResellerGeneralInput }
  | { ok: false; errors: { fullName?: string; resellerType?: string } };

export function validateGeneralProfile(draft: GeneralProfileDraft): GeneralProfileCheck {
  const fullName = draft.fullName.trim();
  const errors: { fullName?: string; resellerType?: string } = {};
  if (fullName.length < 2) errors.fullName = PROFILE_MESSAGES.fullNameRequired;
  // Mission A5 (BR-RES-04) : type absent ou hors des quatre valeurs refusé, comme ResellerEditProfileDrawer.
  if (!isResellerType(draft.resellerType)) errors.resellerType = PROFILE_MESSAGES.resellerTypeRequired;
  if (errors.fullName || !isResellerType(draft.resellerType)) return { ok: false, errors };
  return {
    ok: true,
    value: {
      fullName,
      businessName: draft.businessName.trim() || null,
      resellerType: draft.resellerType,
      phone: draft.phone.trim() || null,
    },
  };
}

export interface LocationDraft {
  provinceId: string | null;
  city: string;
  deliveryAddress: string;
  /** Case « Je confirme vouloir rattacher mon compte à … » du Web, obligatoire. */
  confirmed: boolean;
}

export type LocationCheck =
  | { ok: true; value: UpdateResellerLocationInput }
  | { ok: false; errors: { province?: string; confirmation?: string } };

export function validateLocation(draft: LocationDraft): LocationCheck {
  const errors: { province?: string; confirmation?: string } = {};
  if (!draft.provinceId) errors.province = PROFILE_MESSAGES.provinceRequired;
  if (!draft.confirmed) errors.confirmation = PROFILE_MESSAGES.confirmationRequired;
  if (!draft.provinceId || errors.confirmation) return { ok: false, errors };
  return {
    ok: true,
    value: {
      provinceId: draft.provinceId,
      city: draft.city.trim() || null,
      deliveryAddress: draft.deliveryAddress.trim() || null,
    },
  };
}
