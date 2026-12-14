/**
 * `AuthService` sur Supabase Auth (lots 4.2 et 4.3 de la feuille de route ; modèle :
 * src/lib/actions/auth.ts du Web, mêmes messages). Le rôle et l'état de l'onboarding sont lus dans
 * `profiles` après chaque ouverture de session : aucun rôle supposé (§ 3.3, § 13.5).
 */
import type { UserRole, Session } from "@/domain/auth";
import { fail, ok, type AuthService, type Result, type SignInInput, type SignUpInput } from "../contracts";
import type { AuthSessionLike, AuthUserLike, DbClient } from "./client";
import { failFrom, fromThrown, toServiceError } from "./errors";
import { createPkceGate, PKCE_UNAVAILABLE_MESSAGE, verifySecurePkce } from "./pkce";

export const EMAIL_NOT_CONFIRMED_MESSAGE =
  "Votre adresse email n'a pas encore été confirmée. Veuillez vérifier votre boîte de réception ou vos spams pour activer votre compte.";
export const BAD_CREDENTIALS_MESSAGE = "Email ou mot de passe incorrect.";
export const PROFILE_NOT_FOUND_MESSAGE = "Profil utilisateur non trouvé. Veuillez contacter le support.";
export const UNKNOWN_ROLE_MESSAGE = "Compte incomplet ou non reconnu. Veuillez contacter le support.";
export const ALREADY_REGISTERED_MESSAGE =
  "Cette adresse email est déjà associée à un compte Radiza. Veuillez vous connecter avec vos identifiants ou réinitialiser votre mot de passe si vous l'avez oublié.";
export const SIGNUP_FAILED_MESSAGE =
  "La création du compte a échoué. Veuillez vérifier vos informations et réessayer.";
export const INVALID_EMAIL_MESSAGE = "L'adresse e-mail saisie n'est pas valide.";
export const SESSION_READ_FAILED_MESSAGE = "Impossible de vérifier votre session.";

const ROLES: readonly UserRole[] = ["company", "reseller", "admin", "unassigned"];
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export interface SupabaseAuthOptions {
  /** Adresse de retour du lien de confirmation (option retenue en D-16) ; absente : Site URL du projet. */
  signUpRedirectUrl?: string;
  /** Adresse de retour du lien de réinitialisation (D-16). */
  passwordResetRedirectUrl?: string;
  /**
   * Portée de la déconnexion (D-16). `local` : cet appareil seulement, la session Web reste ouverte.
   * Le Web emploie `global` ; le choix reste au propriétaire.
   */
  signOutScope?: "local" | "global";
  /**
   * PKCE sûr disponible (`pkce.ts`). Faux : inscription et mot de passe oublié refusés plutôt que
   * menés en PKCE dégradé (`plain`, `Math.random`). Une fonction est appelée une seule fois, au
   * premier besoin. Par défaut : `verifySecurePkce` sur l'environnement courant ; l'amorçage du
   * téléphone exige en plus le fournisseur natif (`bootstrap.ts`).
   */
  securePkce?: boolean | (() => Promise<boolean>);
}

/** Rôle et onboarding de l'utilisateur, lus dans `profiles` (RLS : sa propre ligne). */
export async function readSessionProfile(db: DbClient, user: AuthUserLike): Promise<Result<Session>> {
  try {
    const { data, error } = await db
      .from("profiles")
      .select("role, onboarding_status")
      .eq("id", user.id)
      .maybeSingle();
    if (error) return failFrom(error, SESSION_READ_FAILED_MESSAGE);
    const row = data as { role?: unknown; onboarding_status?: unknown } | null;
    if (!row) return fail("NOT_FOUND", PROFILE_NOT_FOUND_MESSAGE);
    const role = ROLES.find((r) => r === row.role);
    if (!role) return fail("UNKNOWN", UNKNOWN_ROLE_MESSAGE);
    return ok({
      userId: user.id,
      email: user.email ?? null,
      role,
      onboardingCompleted: row.onboarding_status === "completed",
    });
  } catch (thrown) {
    return failFrom(fromThrown(thrown), SESSION_READ_FAILED_MESSAGE);
  }
}

function isEmailNotConfirmed(message: string): boolean {
  const m = message.toLowerCase();
  return m.includes("email not confirmed") || m.includes("email_not_confirmed") || m.includes("not confirmed");
}

export function createSupabaseAuthService(db: DbClient, options: SupabaseAuthOptions = {}): AuthService {
  const auth = db.auth;
  const pkceReady: () => Promise<boolean> =
    typeof options.securePkce === "boolean"
      ? ((value) => async () => value)(options.securePkce)
      : options.securePkce ?? createPkceGate(() => verifySecurePkce(globalThis));

  /** Session ouverte mais profil illisible : la session locale est fermée, pas d'accès par défaut. */
  async function profileOrSignOut(user: AuthUserLike): Promise<Result<Session>> {
    const profile = await readSessionProfile(db, user);
    if (!profile.ok && profile.error.code !== "NETWORK") {
      await auth.signOut({ scope: "local" }).catch(() => undefined);
    }
    return profile;
  }

  return {
    async getSession() {
      try {
        const { data, error } = await auth.getSession();
        if (error) return failFrom(error, SESSION_READ_FAILED_MESSAGE);
        const session: AuthSessionLike | null = data.session;
        if (!session) return ok(null);
        const profile = await profileOrSignOut(session.user);
        if (profile.ok) return profile;
        // Session révoquée ou expirée (§ 13.4) : retour à la connexion, session locale effacée.
        if (profile.error.code === "UNAUTHENTICATED") return ok(null);
        return profile;
      } catch (thrown) {
        return failFrom(fromThrown(thrown), SESSION_READ_FAILED_MESSAGE);
      }
    },

    async signInWithPassword({ email, password }: SignInInput) {
      const cleanEmail = email.trim();
      if (!cleanEmail || !password) {
        return fail("VALIDATION", "Veuillez renseigner votre email et votre mot de passe.");
      }
      try {
        const { data, error } = await auth.signInWithPassword({ email: cleanEmail, password });
        if (error) {
          const mapped = toServiceError(error, BAD_CREDENTIALS_MESSAGE);
          if (mapped.code === "NETWORK") return fail(mapped.code, mapped.message);
          if (isEmailNotConfirmed(error.message ?? "")) return fail("VALIDATION", EMAIL_NOT_CONFIRMED_MESSAGE);
          return fail("VALIDATION", BAD_CREDENTIALS_MESSAGE);
        }
        if (!data.user) return fail("UNKNOWN", "Session introuvable après connexion.");
        return profileOrSignOut(data.user);
      } catch (thrown) {
        return failFrom(fromThrown(thrown), BAD_CREDENTIALS_MESSAGE);
      }
    },

    async signUp(input: SignUpInput) {
      const email = input.email.trim();
      const fullName = input.fullName.trim();
      if (!email || !input.password || !fullName) {
        return fail("VALIDATION", "Veuillez renseigner votre nom complet, votre adresse email et votre mot de passe.");
      }
      if (input.password.length < 6) {
        return fail("VALIDATION", "Le mot de passe doit contenir au moins 6 caractères.");
      }
      if (!(await pkceReady())) return fail("NOT_CONNECTED", PKCE_UNAVAILABLE_MESSAGE);
      try {
        const { data, error } = await auth.signUp({
          email,
          password: input.password,
          options: {
            ...(options.signUpRedirectUrl ? { emailRedirectTo: options.signUpRedirectUrl } : {}),
            // Type de compte mémorisé comme sur le Web : `preferred_role`, puis `profiles.intended_role`.
            data: { preferred_role: input.accountType, full_name: fullName, phone: input.phone?.trim() || null },
          },
        });
        if (error) {
          const mapped = toServiceError(error, SIGNUP_FAILED_MESSAGE);
          // NOT_CONNECTED : création de compte refusée sur le téléphone par le verrou (writeGate.ts).
          if (mapped.code === "NETWORK" || mapped.code === "NOT_CONNECTED") return fail(mapped.code, mapped.message);
          const m = error.message ?? "";
          if (m.includes("already registered") || m.includes("already been registered")) {
            return fail("VALIDATION", ALREADY_REGISTERED_MESSAGE);
          }
          if (m.toLowerCase().includes("password")) {
            return fail("VALIDATION", "Le mot de passe doit comporter au moins 6 caractères.");
          }
          if (m.toLowerCase().includes("invalid email")) return fail("VALIDATION", INVALID_EMAIL_MESSAGE);
          return fail("VALIDATION", SIGNUP_FAILED_MESSAGE);
        }
        if (!data.user) return fail("UNKNOWN", "Erreur lors de la création du compte.");
        if (Array.isArray(data.user.identities) && data.user.identities.length === 0) {
          return fail("VALIDATION", ALREADY_REGISTERED_MESSAGE);
        }
        if (!data.session) return ok({ kind: "emailConfirmationRequired" as const });
        const profile = await profileOrSignOut(data.session.user);
        return profile.ok ? ok({ kind: "signedIn" as const, session: profile.data }) : profile;
      } catch (thrown) {
        return failFrom(fromThrown(thrown), SIGNUP_FAILED_MESSAGE);
      }
    },

    async requestPasswordReset(email: string) {
      const cleanEmail = email.trim();
      if (!cleanEmail) return fail("VALIDATION", "Veuillez saisir votre adresse e-mail.");
      if (!EMAIL_PATTERN.test(cleanEmail)) return fail("VALIDATION", INVALID_EMAIL_MESSAGE);
      if (!(await pkceReady())) return fail("NOT_CONNECTED", PKCE_UNAVAILABLE_MESSAGE);
      try {
        const { error } = await auth.resetPasswordForEmail(
          cleanEmail,
          options.passwordResetRedirectUrl ? { redirectTo: options.passwordResetRedirectUrl } : undefined
        );
        // Comme le Web : même réponse que le compte existe ou non. Seuls une panne réseau et le refus
        // du verrou des écritures (writeGate.ts) sont signalés : ils ne révèlent rien sur l'existence
        // d'un compte, et l'e-mail n'est pas parti (jamais de faux « e-mail envoyé »).
        if (error) {
          const code = toServiceError(error, "").code;
          if (code === "NETWORK" || code === "NOT_CONNECTED") return failFrom(error, "");
        }
        return ok(undefined);
      } catch (thrown) {
        const e = fromThrown(thrown);
        return toServiceError(e, "").code === "NETWORK" ? failFrom(e, "") : ok(undefined);
      }
    },

    async signOut() {
      try {
        const { error } = await auth.signOut({ scope: options.signOutScope ?? "local" });
        if (error) return failFrom(error, "La déconnexion a échoué. Veuillez réessayer.");
        return ok(undefined);
      } catch (thrown) {
        return failFrom(fromThrown(thrown), "La déconnexion a échoué. Veuillez réessayer.");
      }
    },

    onSessionEnded(listener: () => void) {
      // Déconnexion ailleurs, jeton de rafraîchissement refusé : l'écran revient à l'accueil.
      // Rien d'autre n'est fait dans ce rappel (Supabase déconseille d'y appeler le client).
      const { data } = auth.onAuthStateChange((event) => {
        if (event === "SIGNED_OUT") listener();
      });
      return () => data.subscription.unsubscribe();
    },
  };
}
