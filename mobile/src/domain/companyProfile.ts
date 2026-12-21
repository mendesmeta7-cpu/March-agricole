import type { PhotoFile } from "./photo";
/**
 * Profil de la Société connectée (lot M6.1), calqué sur la page « Profil de la société » du Web
 * (src/app/dashboard/company/profile/page.tsx, components/company/profile/CompanyProfileView.tsx
 * et CompanyEditProfileDrawer.tsx) : mêmes champs, mêmes possibilités de modification, sauf le logo
 * (envoi de fichier, voie C, hors lot).
 *
 * La modification est réservée par le serveur au propriétaire ou à un administrateur de la société,
 * ou à son créateur (updateCompanyProfileAction, SEC-15) : le mobile n'en décide pas.
 *
 * Module pur : testé par tests/company-profile.test.mjs.
 */

export interface CompanyProfile {
  companyId: string;
  /** Compte connecté : identifiant, e-mail de connexion, nom complet et téléphone personnel (profiles). */
  userId: string;
  accountEmail: string | null;
  fullName: string | null;
  personalPhone: string | null;
  name: string;
  /** Identifiant public de la société. */
  slug: string | null;
  description: string | null;
  phone: string | null;
  email: string | null;
  city: string | null;
  address: string | null;
  logoUrl: string | null;
  /** `verified`, ou un autre statut (inscrite, en attente) affiché « inscrite sur la plateforme ». */
  verificationStatus: string;
  createdAt: string | null;
  countryName: string | null;
  countryCode: string | null;
  provinceName: string | null;
  /** Compteurs de l'activité ; `null` si la lecture a échoué : « Indisponible », jamais un faux 0 (Lot 7 du Web). */
  productionsCount: number | null;
  campaignsCount: number | null;
  ordersCount: number | null;
}

/** Champs envoyés par le formulaire du Web, hors logo. Les champs vides sont enregistrés vides. */
export interface UpdateCompanyProfileInput {
  name: string;
  description: string | null;
  phone: string | null;
  email: string | null;
  city: string | null;
  address: string | null;
  /** Nouveau logo (facultatif), ignoré si `removeLogo` est demandé. */
  logo?: PhotoFile | null;
  /** Retirer le logo actuel (prioritaire, comme sur le Web). */
  removeLogo?: boolean;
}

export const isCompanyVerified = (profile: Pick<CompanyProfile, "verificationStatus">): boolean =>
  profile.verificationStatus === "verified";

/** Titre et texte de l'encart de vérification (Lot 7 du Web, PRO-05). */
export function verificationTexts(verified: boolean): { title: string; description: string } {
  return verified
    ? {
        title: "Société vérifiée",
        description:
          "Votre société a été vérifiée par l'administration Radiza : le badge « Société vérifiée » apparaît sur votre fiche publique et sur vos productions.",
      }
    : {
        title: "Société inscrite sur la plateforme",
        description:
          "Le badge « Société vérifiée » s'affiche lorsque l'administration Radiza a vérifié votre société. Vous pouvez dès à présent préparer vos productions et consulter les demandes du marché.",
      };
}

/**
 * Téléphone de contact affiché : le numéro PUBLIC saisi par la Société, et lui seul. Le numéro
 * personnel du compte (`personalPhone`, profiles) est privé : aucun repli (décision du 2026-12-03,
 * appliquée aussi au Web).
 */
export function companyContactPhone(profile: Pick<CompanyProfile, "phone">): string | null {
  return profile.phone || null;
}

/**
 * E-mail de contact affiché : l'adresse PUBLIQUE saisie par la Société, et elle seule. L'adresse de
 * connexion est privée et n'est jamais présentée comme adresse de contact (décision du propriétaire du
 * 2026-12-03, appliquée aussi au Web : CompanyProfileView). Elle reste affichée à part (« accountEmail »).
 */
export function companyContactEmail(profile: Pick<CompanyProfile, "email">): string | null {
  return profile.email || null;
}

export const COMPANY_PROFILE_TEXTS = {
  presentationTitle: "Présentation de la société",
  presentationSubtitle: "Description officielle de votre activité agricole",
  noDescription: "Aucune description n'a encore été rédigée pour cette société.",
  addDescription: "Ajouter une présentation",
  infoTitle: "Informations de la société",
  infoSubtitle: "Identification unique de l'entité sur Radiza",
  name: "Nom de la société",
  slug: "Identifiant public",
  registeredSince: "Inscrite sur Radiza depuis le",
  verification: "Statut de vérification",
  contactTitle: "Coordonnées Directes",
  contactSubtitle: "Canaux de contact officiels pour les partenaires",
  phone: "Téléphone du Siège",
  email: "Email Professionnel",
  territoryTitle: "Implantation Territoriale",
  territorySubtitle: "Localisation géographique officielle",
  country: "Pays",
  province: "Province",
  city: "Ville ou Territoire",
  address: "Adresse physique précise",
  noAddress: "Aucune adresse physique précise enregistrée.",
  activityTitle: "Activité",
  countersUnavailableTitle: "Chiffres d'activité indisponibles",
  countersUnavailable:
    "Certains compteurs n'ont pas pu être chargés : ils sont marqués « Indisponible » au lieu d'un nombre. Réessayez dans un instant.",
  productions: "Productions & récoltes",
  productionsHint: "Cultures et parcelles suivies",
  campaigns: "Campagnes",
  campaignsHint: "Lots commercialisables ouverts",
  orders: "Commandes reçues",
  ordersHint: "Réservations fermes des revendeurs",
  transparencyTitle: "Transparence & Intégrité des Données",
  transparency:
    "Les chiffres affichés ci-dessus proviennent exclusivement de vos transactions réelles sur la base de données. Radiza ne simule aucune statistique commerciale.",
  accountTitle: "Responsable du compte",
  fullName: "Nom complet",
  personalPhone: "Téléphone personnel",
  sessionTitle: "Session & Déconnexion",
  sessionSubtitle: "Gestion sécurisée de votre accès",
  accountId: "Identifiant Session Sécurisé",
  accountEmail: "Email d'Authentification",
  signOut: "Se déconnecter de l'espace Société",
  notProvided: "Non renseigné",
  notSpecified: "Non spécifiée",
  provinceMissing: "Province non renseignée",
  dateMissing: "Non renseignée",
  /** Propre au mobile : où se trouvent le mot de passe et les sessions (aucun bouton factice). */
  webOnly:
    "Mot de passe, sessions et suppression du compte : dans la section « Sécurité et session », en bas de cette page.",
  /** Propre au mobile : rappel du contrôle du serveur (SEC-15), au lieu d'un rôle supposé. */
  editRights:
    "Seuls le propriétaire, un administrateur ou le créateur de la société peuvent modifier ces informations : le serveur le vérifie à l'enregistrement.",
} as const;

export const COMPANY_PROFILE_EDIT_TEXTS = {
  title: "Modifier le profil de la société",
  description: "Renseignements légaux, coordonnées et identité visuelle",
  // Logo (textes du Web, CompanyEditProfileDrawer).
  logo: "Logo officiel de la société",
  logoHelper: "Image affichée sur votre profil et vos documents officiels",
  logoFormats: "Formats acceptés : JPG, PNG, WebP (Max 5 Mo).",
  logoRemove: "Supprimer",
  name: "Raison sociale / Nom de la société",
  nameHelper: "Le nom officiel sous lequel votre société est enregistrée",
  namePlaceholder: "Ex: Ferme Agro-Pastorale de Maluku",
  descriptionLabel: "Présentation de l'activité & Filières",
  descriptionHelper: "Décrivez vos cultures, cheptels, méthodes et vocations agricoles",
  descriptionPlaceholder:
    "Ex: Notre exploitation cultive du maïs grain, du manioc et des légumes de plein champ selon des normes éco-responsables...",
  contactSection: "Coordonnées du Siège",
  phone: "Téléphone professionnel",
  phonePlaceholder: "Ex: +243 810 000 000",
  email: "Email de contact",
  emailPlaceholder: "Ex: contact@ferme.cd",
  locationSection: "Localisation & Adresse",
  city: "Ville ou Territoire",
  cityPlaceholder: "Ex: Kinshasa",
  address: "Adresse physique précise",
  addressPlaceholder: "Ex: Route nationale 1, Plateau de Bateke",
  save: "Enregistrer les modifications",
  /** Libellé de chargement du profil Revendeur mobile : le bouton du Web n'affiche qu'un indicateur. */
  saving: "Enregistrement en cours...",
  validationTitle: "Erreur de validation",
  successTitle: "Profil mis à jour",
  success: "Les informations de votre société ont été modifiées avec succès.",
  errorTitle: "Erreur d'enregistrement",
} as const;
