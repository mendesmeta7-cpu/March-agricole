/**
 * Messages des erreurs de Supabase Auth (phase Mobile, 2026-12-19) : COPIE de src/lib/auth/authErrors.ts
 * du Web (ADR-103), pour que le téléphone affiche exactement les mêmes messages, 429 compris (un refus
 * pour excès de demandes n'est jamais présenté comme un mot de passe faux ou une inscription invalide).
 * Le module mobile ne peut pas importer le Web (Metro) : la parité est vérifiée par
 * tests/auth-erreurs-parite.test.mjs, qui compare les deux modules sur les mêmes erreurs.
 *
 * Module sans dépendance d'exécution : testé directement par Node.js.
 */
import { PASSWORD_MIN_LENGTH } from "./validation/access";

export { PASSWORD_MIN_LENGTH };


export type AuthErrorLike =
  | {
      code?: string | null;
      status?: number | null;
      message?: string | null;
      reasons?: readonly string[] | null;
    }
  | null
  | undefined;

export type AuthErrorKind =
  | "rate_limit_email"
  | "rate_limit_request"
  | "service_unavailable"
  | "invalid_credentials"
  | "email_not_confirmed"
  | "user_exists"
  | "weak_password"
  | "same_password"
  | "reauthentication_needed"
  | "reauthentication_invalid"
  | "invalid_email"
  | "email_not_authorized"
  | "captcha_failed"
  | "signup_disabled"
  | "unknown";

export type AuthErrorContext = "login" | "signup" | "password_update";

export function classifyAuthError(error: AuthErrorLike): AuthErrorKind {
  if (!error) return "unknown";
  const code = typeof error.code === "string" ? error.code : "";
  const message = (error.message ?? "").toLowerCase();
  const status = typeof error.status === "number" ? error.status : null;

  switch (code) {
    case "over_email_send_rate_limit":
      return "rate_limit_email";
    case "over_request_rate_limit":
    case "over_sms_send_rate_limit":
      return "rate_limit_request";
    case "invalid_credentials":
      return "invalid_credentials";
    case "email_not_confirmed":
      return "email_not_confirmed";
    case "user_already_exists":
    case "email_exists":
      return "user_exists";
    case "weak_password":
      return "weak_password";
    case "same_password":
      return "same_password";
    case "reauthentication_needed":
    case "reauth_nonce_missing":
      return "reauthentication_needed";
    case "reauthentication_not_valid":
      return "reauthentication_invalid";
    case "email_address_invalid":
      return "invalid_email";
    // Service d'e-mail intégré de Supabase (sans SMTP personnalisé) : il n'écrit qu'aux
    // adresses des membres de l'équipe du projet.
    case "email_address_not_authorized":
      return "email_not_authorized";
    // CAPTCHA activé dans Auth alors que l'application n'envoie aucun jeton (S-15).
    case "captcha_failed":
      return "captcha_failed";
    case "signup_disabled":
    case "email_provider_disabled":
      return "signup_disabled";
    case "validation_failed":
      if (message.includes("email")) return "invalid_email";
      break;
  }

  if (status === 429) return message.includes("email") ? "rate_limit_email" : "rate_limit_request";
  // auth-js signale une panne réseau par le statut 0, une panne du service par 5xx.
  if (status === 0 || (status !== null && status >= 500)) return "service_unavailable";

  // Anciennes réponses sans code : repli sur le texte.
  if (message.includes("rate limit") || message.includes("too many requests")) {
    return message.includes("email") ? "rate_limit_email" : "rate_limit_request";
  }
  if (message.includes("you can only request this after")) return "rate_limit_email";
  if (message.includes("not confirmed")) return "email_not_confirmed";
  if (message.includes("invalid login credentials")) return "invalid_credentials";
  if (message.includes("already registered") || message.includes("already been registered")) return "user_exists";
  if (message.includes("should be different") || message.includes("same password")) return "same_password";
  if (message.includes("invalid email") || (message.includes("email") && message.includes("invalid"))) {
    return "invalid_email";
  }
  // Textes de refus d'un mot de passe faible (« Password should be at least… »,
  // « Password should contain… », « Password is known to be weak… »), et eux seuls :
  // un refus de code de vérification mentionne aussi « password ».
  if (/password (should|is known|is too)/.test(message)) return "weak_password";
  return "unknown";
}

export function isAuthRateLimited(error: AuthErrorLike): boolean {
  const kind = classifyAuthError(error);
  return kind === "rate_limit_email" || kind === "rate_limit_request";
}

const CHARACTER_CLASSES: ReadonlyArray<[string, string]> = [
  ["abcdefghijklmnopqrstuvwxyz", "une minuscule"],
  ["ABCDEFGHIJKLMNOPQRSTUVWXYZ", "une majuscule"],
  ["0123456789", "un chiffre"],
  ["!@#$%^&*", "un symbole"],
];

function listeFrancaise(items: string[]): string {
  if (items.length <= 1) return items.join("");
  return `${items.slice(0, -1).join(", ")} et ${items[items.length - 1]}`;
}

/** Message d'un mot de passe refusé, d'après les raisons et le texte rendus par Supabase Auth. */
export function weakPasswordMessage(error: AuthErrorLike): string {
  const reasons = error?.reasons ?? [];
  const message = error?.message ?? "";

  if (reasons.includes("pwned")) {
    return "Ce mot de passe figure dans des fuites de données connues. Veuillez en choisir un autre.";
  }
  if (reasons.includes("characters")) {
    const demandes = CHARACTER_CLASSES.filter(([jeu]) => message.includes(jeu)).map(([, libelle]) => libelle);
    return demandes.length > 0
      ? `Le mot de passe doit contenir au moins ${listeFrancaise(demandes)}.`
      : "Le mot de passe ne mêle pas les types de caractères demandés (minuscules, majuscules, chiffres ou symboles).";
  }
  const longueur = /at least (\d+) characters/i.exec(message);
  const minimum = longueur ? Number(longueur[1]) : PASSWORD_MIN_LENGTH;
  return `Le mot de passe doit comporter au moins ${minimum} caractères.`;
}

const MESSAGE_PAR_DEFAUT: Record<AuthErrorContext, string> = {
  login: "Email ou mot de passe incorrect.",
  signup: "La création du compte a échoué. Veuillez vérifier vos informations et réessayer.",
  password_update: "La mise à jour du mot de passe a échoué. Veuillez réessayer.",
};

export function authErrorMessage(context: AuthErrorContext, error: AuthErrorLike): string {
  switch (classifyAuthError(error)) {
    case "rate_limit_email":
      return context === "signup"
        ? "Votre compte n'a pas été créé : le nombre d'e-mails de confirmation autorisés est momentanément atteint. Veuillez réessayer un peu plus tard."
        : "Le nombre d'envois d'e-mails autorisés est momentanément atteint. Veuillez réessayer un peu plus tard.";
    case "rate_limit_request":
      return context === "login"
        ? "Trop de tentatives de connexion en peu de temps. Veuillez patienter quelques minutes avant de réessayer."
        : "Trop de demandes en peu de temps. Veuillez patienter quelques minutes avant de réessayer.";
    case "service_unavailable":
      return "Le service d'authentification est momentanément indisponible. Veuillez réessayer dans quelques instants.";
    case "invalid_credentials":
      return "Email ou mot de passe incorrect.";
    case "email_not_confirmed":
      return "Votre adresse email n'a pas encore été confirmée. Veuillez vérifier votre boîte de réception ou vos spams pour activer votre compte.";
    case "user_exists":
      return "Cette adresse email est déjà associée à un compte Radiza. Veuillez vous connecter ou réinitialiser votre mot de passe si vous l'avez oublié.";
    case "weak_password":
      return weakPasswordMessage(error);
    case "same_password":
      return "Le nouveau mot de passe doit être différent de l'ancien.";
    case "reauthentication_needed":
      return "Par sécurité, votre connexion est trop ancienne pour changer de mot de passe. Déconnectez-vous, reconnectez-vous, puis recommencez.";
    case "reauthentication_invalid":
      return "Le code de vérification est invalide ou a expiré. Veuillez demander un nouveau code.";
    case "invalid_email":
      return "L'adresse email saisie n'est pas valide.";
    case "email_not_authorized":
      return "L'envoi d'e-mails vers cette adresse n'est pas encore ouvert : l'opération n'a pas abouti. Veuillez réessayer plus tard ou contacter Radiza.";
    case "captcha_failed":
      return "La vérification de sécurité a échoué. Veuillez réessayer dans quelques instants.";
    case "signup_disabled":
      return "Les inscriptions par adresse e-mail sont momentanément fermées. Veuillez réessayer plus tard.";
    default:
      return MESSAGE_PAR_DEFAUT[context];
  }
}
