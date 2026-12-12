import { Building2, MapPin, ShieldAlert, Store, type LucideIcon } from "lucide-react-native";

import type { AccountType } from "@/domain/access";
import { spaceColors } from "@/theme";

/**
 * Textes et teintes de chaque type de compte, repris mot pour mot du Web :
 * src/app/register/page.tsx, src/app/register/company|reseller/page.tsx et
 * src/components/onboarding/OnboardingForm.tsx. Aucune donnée : uniquement des libellés d'interface.
 */
export interface AccountTypeContent {
  name: string;
  Icon: LucideIcon;
  tint: (typeof spaceColors)[AccountType];
  buttonVariant: "primary" | "accent";
  /** Carte du choix du compte (/register). */
  choice: { badge: string; description: string; bullets: readonly string[] };
  /** Carte de sélection de l'onboarding (si aucun type n'est verrouillé, BR-AUTH-03). */
  onboarding: { description: string; bullets: readonly string[] };
  /** Formulaire d'inscription, étape 1 sur 2. */
  register: {
    title: string;
    subtitle: string;
    StepIcon: LucideIcon;
    stepText: string;
    fullNameLabel: string;
    fullNamePlaceholder: string;
    phoneLabel: string;
    phonePlaceholder: string;
    emailLabel: string;
    emailPlaceholder: string;
    submitLabel: string;
  };
}

export const ACCOUNT_TYPE_CONTENT: Record<AccountType, AccountTypeContent> = {
  company: {
    name: "Société",
    Icon: Building2,
    tint: spaceColors.company,
    buttonVariant: "primary",
    choice: {
      badge: "Production & Vente",
      description: "Vous produisez, transformez ou commercialisez des produits agricoles.",
      bullets: [
        "Fermes, plantations et coopératives",
        "Publication et valorisation des récoltes",
        "Gestion des productions et des campagnes",
      ],
    },
    onboarding: {
      description:
        "Ferme, plantation, coopérative ou agro-industrie qui produit, récolte et vend des produits agricoles.",
      bullets: [
        "Enregistrement des récoltes & productions",
        "Lancement de campagnes",
        "Observation de la demande nationale en temps réel",
      ],
    },
    register: {
      title: "Inscription Entreprise Agricole",
      subtitle: "Créez le profil de votre ferme, plantation ou coopérative",
      StepIcon: ShieldAlert,
      stepText:
        "Créez votre accès responsable. La configuration détaillée de votre société (dénomination, localisation et filières) s'effectue lors de l'activation de votre compte.",
      fullNameLabel: "Nom complet du responsable",
      fullNamePlaceholder: "Ex: Jean Mukendi",
      phoneLabel: "Numéro de téléphone",
      phonePlaceholder: "Ex: +243 990 000 000",
      emailLabel: "Adresse email professionnelle",
      emailPlaceholder: "contact@ferme-agro.cd",
      submitLabel: "Créer mon compte Société",
    },
  },
  reseller: {
    name: "Revendeur",
    Icon: Store,
    tint: spaceColors.reseller,
    buttonVariant: "accent",
    choice: {
      badge: "Achat & Distribution",
      description: "Vous recherchez des productions agricoles pour votre activité commerciale.",
      bullets: [
        "Grossistes, détaillants et transformateurs",
        "Publication de demandes d'approvisionnement",
        "Commandes avec réservation du stock",
      ],
    },
    onboarding: {
      description:
        "Grossiste, demi-grossiste, détaillant ou transformateur qui achète des produits agricoles pour le marché.",
      bullets: [
        "Accès aux productions publiées par les sociétés",
        "Commandes avec réservation du stock",
        "Publication de demandes d'approvisionnement",
      ],
    },
    register: {
      title: "Inscription Revendeur Professionnel",
      subtitle: "Achetez et approvisionnez votre réseau en produits agricoles",
      StepIcon: MapPin,
      stepText:
        "Créez votre accès revendeur. La sélection de votre territoire d'opération (pays, province) et de votre profil s'effectue lors de l'activation de votre compte.",
      fullNameLabel: "Nom et prénom",
      fullNamePlaceholder: "Ex: Alain Kalombo",
      phoneLabel: "Téléphone de contact",
      phonePlaceholder: "Ex: +243 810 000 000",
      emailLabel: "Adresse email",
      emailPlaceholder: "alain@distribution-vivres.cd",
      submitLabel: "Créer mon compte Revendeur",
    },
  },
};

/** Types d'activité de distribution (libellés et descriptions de OnboardingForm.tsx). */
export const RESELLER_TYPE_OPTIONS = [
  { value: "wholesaler", label: "Grossiste", description: "Achat et vente en gros volumes" },
  { value: "semi_wholesaler", label: "Demi-grossiste", description: "Distribution intermédiaire vers commerces" },
  { value: "retailer", label: "Détaillant", description: "Vente directe au consommateur final" },
  { value: "processor", label: "Transformateur agroalimentaire", description: "Transformation industrielle ou artisanale" },
] as const;
