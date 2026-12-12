import type { ResellerType } from "./access";

/**
 * Profil du revendeur connecté (lot M3.1), calqué sur la page « Mon profil » du Web
 * (src/app/dashboard/reseller/profile/page.tsx, ResellerProfileView.tsx) et sur BR-RES-01 à 03 :
 * mêmes champs, mêmes possibilités de modification, aucun champ ajouté.
 */
export interface ResellerProfile {
  userId: string;
  /** E-mail de connexion : affiché, jamais modifiable depuis le profil. */
  email: string | null;
  fullName: string | null;
  phone: string | null;
  avatarUrl: string | null;
  /** Création du compte (`profiles.created_at`, sinon `resellers.created_at`). */
  createdAt: string | null;
  businessName: string | null;
  resellerType: ResellerType | null;
  countryId: string | null;
  countryName: string | null;
  countryCode: string | null;
  provinceId: string | null;
  provinceName: string | null;
  provinceCode: string | null;
  city: string | null;
  deliveryAddress: string | null;
  /** Compteurs de l'activité ; `null` si la lecture a échoué : « Indisponible », jamais un faux 0 (Lot 7 du Web). */
  ordersCount: number | null;
  demandsCount: number | null;
}

/** updateResellerGeneralProfileAction du Web. */
export interface UpdateResellerGeneralInput {
  fullName: string;
  businessName: string | null;
  resellerType: ResellerType;
  phone: string | null;
}

/** updateResellerLocationAction du Web : les commandes passées gardent leur destination. */
export interface UpdateResellerLocationInput {
  provinceId: string;
  city: string | null;
  deliveryAddress: string | null;
}

/** Libellés et descriptions de la page profil du Web (RESELLER_TYPE_LABELS, RESELLER_TYPE_DESCRIPTIONS). */
export const RESELLER_TYPE_LABELS: Record<ResellerType, string> = {
  wholesaler: "Grossiste",
  semi_wholesaler: "Demi-grossiste",
  retailer: "Détaillant",
  processor: "Transformateur agro-alimentaire",
};

export const RESELLER_TYPE_DESCRIPTIONS: Record<ResellerType, string> = {
  wholesaler: "Achat et distribution en très grands volumes",
  semi_wholesaler: "Distribution intermédiaire vers les détaillants",
  retailer: "Vente directe aux consommateurs sur les marchés urbains",
  processor: "Transformation industrielle ou artisanale de matière première",
};

/** Choix du formulaire de modification du Web (ResellerEditProfileDrawer). */
export const RESELLER_TYPE_EDIT_OPTIONS: readonly { value: ResellerType; label: string }[] = [
  { value: "wholesaler", label: "Grossiste (Achats en gros volumes)" },
  { value: "semi_wholesaler", label: "Demi-grossiste (Distribution intermédiaire)" },
  { value: "retailer", label: "Détaillant (Vente directe au consommateur)" },
  { value: "processor", label: "Transformateur agro-alimentaire (Matière première)" },
];

export const NOT_PROVIDED = "Non renseigné";
export const PHONE_MISSING_TEXT = "Non renseigné (conseillé pour les livraisons)";
export const ADDRESS_MISSING_TEXT =
  "Aucune adresse habituelle enregistrée. Vous pourrez la préciser lors de chaque commande.";
export const TERRITORY_RULE_TEXT =
  "Votre province de rattachement filtre automatiquement les campagnes commerciales desservant votre bassin de consommation pour garantir la fraîcheur et la faisabilité logistique.";
export const TERRITORY_CHANGE_WARNING =
  "Modifier votre province de rattachement mettra immédiatement à jour le catalogue de campagnes que vous pouvez commander. Vos commandes déjà passées restent strictement scellées avec leur destination, leurs prix et leur historique d'origine.";

/** Nom affiché : dénomination commerciale, sinon nom du titulaire, sinon « Revendeur » (Web). */
export function resellerDisplayName(profile: Pick<ResellerProfile, "businessName" | "fullName">): string {
  return profile.businessName?.trim() || profile.fullName?.trim() || "Revendeur";
}

/** Initiales de l'avatar sans photo : premières lettres des deux premiers mots, sinon deux premières lettres. */
export function profileInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  const [first, second] = parts;
  if (first && second) return `${first.charAt(0)}${second.charAt(0)}`.toUpperCase();
  return name.trim().slice(0, 2).toUpperCase();
}

/** Typologie affichée ; une valeur inconnue prend le libellé de repli du Web. */
export function resellerTypeLabel(type: string | null): string {
  if (!type) return "Non renseignée";
  return (RESELLER_TYPE_LABELS as Record<string, string>)[type] ?? "Revendeur";
}

export function resellerTypeDescription(type: string | null): string | null {
  if (!type) return null;
  return (RESELLER_TYPE_DESCRIPTIONS as Record<string, string>)[type] ?? null;
}

/** « Kinshasa, COD » : province et code du pays, chacun omis s'il manque. */
export function territoryShortLabel(profile: Pick<ResellerProfile, "provinceName" | "countryCode">): string {
  const parts = [profile.provinceName, profile.countryCode].filter((part): part is string => Boolean(part));
  return parts.length > 0 ? parts.join(", ") : "Territoire non renseigné";
}
