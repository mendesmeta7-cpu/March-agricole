import type { AccountType } from "@/domain/access";
import type { Session } from "@/domain/auth";
import type { Result } from "./result";

export interface SignInInput {
  email: string;
  password: string;
}

/** Inscription (étape 1 sur 2 du Web) : le type de compte est transmis comme `preferred_role`. */
export interface SignUpInput {
  accountType: AccountType;
  fullName: string;
  email: string;
  phone: string | null;
  password: string;
}

/**
 * Issue d'une inscription acceptée : soit un email de confirmation a été envoyé (comportement du Web),
 * soit le compte est ouvert immédiatement et la session est disponible.
 */
export type SignUpOutcome = { kind: "emailConfirmationRequired" } | { kind: "signedIn"; session: Session };

/** Changement du mot de passe (ADR-107) : mot de passe actuel, ou code reçu par e-mail (compte Google). */
export interface ChangePasswordInput {
  currentPassword: string;
  otp: string;
  newPassword: string;
  confirmPassword: string;
}

export interface ChangePasswordOutcome {
  message: string;
  otherSessionsRevoked: boolean;
}

/**
 * Authentification. Implémentation réelle prévue : Supabase Auth (clé publique, session sur l'appareil),
 * après la validation de la sécurité Supabase (ADR-067, ADR-072).
 */
export interface AuthService {
  /** Session en cours sur l'appareil, ou `null` s'il n'y en a pas. */
  getSession(): Promise<Result<Session | null>>;
  signInWithPassword(input: SignInInput): Promise<Result<Session>>;
  signUp(input: SignUpInput): Promise<Result<SignUpOutcome>>;
  /**
   * Demande d'un lien de réinitialisation. Le lien ouvre la page Web de nouveau mot de passe ;
   * la réponse ne révèle jamais si un compte existe pour cette adresse.
   */
  requestPasswordReset(email: string): Promise<Result<void>>;
  /**
   * Renvoi de l'e-mail de confirmation d'une inscription (Web : /resend-confirmation). Comme la
   * réinitialisation, la réponse ne révèle jamais si un compte en attente existe pour cette adresse.
   */
  resendConfirmation(email: string): Promise<Result<void>>;
  /** Déconnexion de CET appareil seulement (décision du propriétaire du 2026-12-18). */
  signOut(): Promise<Result<void>>;
  /**
   * Fermeture de TOUTES les sessions du compte : navigateurs, autres téléphones et cet appareil
   * (action distincte, comme la carte « Fermer toutes les sessions » du Web).
   */
  signOutEverywhere(): Promise<Result<void>>;
  /** Le compte a-t-il un mot de passe ? (`auth_user_has_password`, refus si la réponse n'est pas sûre). */
  getPasswordStatus(): Promise<Result<{ hasPassword: boolean }>>;
  /** Compte sans mot de passe (Google) : envoi du code de réauthentification ; renvoie le message du Web. */
  requestPasswordSetupCode(): Promise<Result<string>>;
  /** Modification ou première définition du mot de passe, puis fermeture des autres sessions. */
  changePassword(input: ChangePasswordInput): Promise<Result<ChangePasswordOutcome>>;
  /**
   * Facultatif (feuille de route § 13.4) : prévient quand la session se ferme hors de l'application
   * (déconnexion globale, jeton refusé). Renvoie la fonction de désabonnement. Absent de
   * l'implémentation « non connectée », qui n'a jamais de session.
   */
  onSessionEnded?(listener: () => void): () => void;
}
