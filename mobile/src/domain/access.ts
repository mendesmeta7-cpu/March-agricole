/**
 * Accès et onboarding : types alignés sur le Web (src/lib/actions/auth.ts, OnboardingForm.tsx)
 * et sur la RPC `complete_user_onboarding`. Aucune logique de sécurité ici : le type de compte
 * est verrouillé côté serveur (BR-AUTH-01 à 04).
 */
import type { MobileSpace } from "./auth";

/** Type de compte choisi à l'inscription (`preferred_role`, puis `profiles.intended_role`). */
export type AccountType = MobileSpace;

/** Valeurs de `resellers.reseller_type` acceptées par la RPC (liste et défaut : validation/access.ts). */
export type ResellerType = "wholesaler" | "semi_wholesaler" | "retailer" | "processor";

/** Contexte de l'onboarding, lu sur le serveur pour l'utilisateur connecté. */
export interface OnboardingContext {
  email: string | null;
  fullName: string | null;
  phone: string | null;
  /** Type verrouillé (`intended_role`, sinon `preferred_role`) ; `null` : choix contrôlé (BR-AUTH-03). */
  lockedRole: AccountType | null;
}

/** Données envoyées à la finalisation de l'onboarding (paramètres de `complete_user_onboarding`). */
export interface OnboardingSubmission {
  role: AccountType;
  phone: string | null;
  countryId: string;
  provinceId: string;
  city: string | null;
  company: { name: string; phone: string | null; address: string | null; description: string | null } | null;
  reseller: { businessName: string | null; type: ResellerType; deliveryAddress: string | null } | null;
}
