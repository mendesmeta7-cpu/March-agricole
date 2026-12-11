import type { OnboardingContext, OnboardingSubmission } from "@/domain/access";
import type { Result } from "./result";

/**
 * Finalisation de l'inscription (étape 2 sur 2). Implémentation réelle prévue : lecture du profil de
 * l'utilisateur connecté et RPC `complete_user_onboarding`, qui crée le profil d'entreprise ou de
 * revendeur — jamais une production (BR-COMP-01 à 03) — et verrouille le type de compte (BR-AUTH-01 à 04).
 */
export interface OnboardingService {
  /** Identité et type de compte verrouillé de l'utilisateur connecté. */
  getContext(): Promise<Result<OnboardingContext>>;
  complete(submission: OnboardingSubmission): Promise<Result<void>>;
}
