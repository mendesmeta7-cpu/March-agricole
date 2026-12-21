/**
 * Liens d'e-mail vérifiés par le serveur Web (architecture W de D-16, validée sur le principe le
 * 2026-12-03 ; écrite le 2026-12-06). Logique pure, sans dépendance : testée par
 * tests/unit/authConfirm.test.ts ; employée par src/app/auth/confirm/page.tsx et
 * src/app/auth/confirm/verify/route.ts.
 *
 * N-2 (lot Web 2, 2026-12-18) : confirmation en deux temps. Les aperçus des messageries
 * (TelegramBot, WhatsApp…) ouvrent les liens par un GET dès qu'ils sont collés. La page
 * /auth/confirm n'utilise donc jamais le jeton : elle affiche un bouton, et seul l'envoi du
 * formulaire (POST vers /auth/confirm/verify) appelle `verifyOtp`.
 *
 * Le lien reçu par e-mail porte `token_hash` et `type` (modèles d'e-mail Supabase à modifier
 * seulement APRÈS le déploiement de cette page, sur autorisation). Le serveur Web les vérifie
 * auprès de Supabase Auth (`verifyOtp`) : aucun `code_verifier` n'est nécessaire, si bien qu'un lien
 * demandé depuis le mobile s'ouvre aussi sur le Web.
 *
 * Mêmes issues que /auth/callback : confirmation d'inscription → session fermée, connexion
 * explicite (/login?verified=true) ; récupération → session conservée et preuve de récupération,
 * /reset-password seulement.
 */

export type ConfirmOtpType = "signup" | "email" | "recovery" | "email_change";
export type ConfirmIntent = "signup" | "recovery";

export type ConfirmPlan =
  | { kind: "invalid" }
  | { kind: "verify"; type: ConfirmOtpType; tokenHash: string; intent: ConfirmIntent; recoveryTarget: string };

/** Types acceptés en V1 : ni lien magique, ni invitation (non employés par Radiza). */
const ACCEPTED_TYPES: readonly ConfirmOtpType[] = ["signup", "email", "recovery", "email_change"];

/** Forme d'un `token_hash` (hexadécimal, éventuellement préfixé `pkce_`) ; vérifié ensuite par Supabase. */
const TOKEN_HASH_PATTERN = /^[A-Za-z0-9_-]{16,256}$/;

const DEFAULT_RECOVERY_TARGET = "/reset-password";

/** Destination après récupération : /reset-password (ou un sous-chemin), jamais ailleurs. */
export function recoveryTarget(next: string | null | undefined): string {
  if (!next || typeof next !== "string") return DEFAULT_RECOVERY_TARGET;
  const t = next.trim();
  const sur =
    (t === DEFAULT_RECOVERY_TARGET || t.startsWith(`${DEFAULT_RECOVERY_TARGET}?`) || t.startsWith(`${DEFAULT_RECOVERY_TARGET}/`)) &&
    !t.includes("//") &&
    !t.includes("\\") &&
    !t.includes("://") &&
    !/[\u0000-\u001f]/.test(t);
  return sur ? t : DEFAULT_RECOVERY_TARGET;
}

/** Lecture et contrôle des paramètres du lien. Tout lien incomplet ou d'un autre type est refusé. */
export function planConfirmation(params: URLSearchParams): ConfirmPlan {
  const tokenHash = params.get("token_hash")?.trim() ?? "";
  const rawType = params.get("type")?.trim() ?? "";
  const type = ACCEPTED_TYPES.find((t) => t === rawType);
  if (!type || !TOKEN_HASH_PATTERN.test(tokenHash)) return { kind: "invalid" };
  const intent: ConfirmIntent = type === "recovery" ? "recovery" : "signup";
  return { kind: "verify", type, tokenHash, intent, recoveryTarget: recoveryTarget(params.get("next")) };
}

/** Code d'erreur affiché par /login après un échec de vérification (mêmes codes que /auth/callback). */
export function confirmErrorCode(intent: ConfirmIntent): "recovery_expired" | "confirmation_expired" {
  return intent === "recovery" ? "recovery_expired" : "confirmation_expired";
}

/** Cookies de session Supabase à purger après une confirmation d'inscription (comme /auth/callback). */
export function isSessionCookie(name: string): boolean {
  return name.startsWith("sb-") || name.includes("auth-token") || name.includes("supabase");
}

/**
 * N-3 (2026-12-19) : noms des cookies de session déjà présents dans le navigateur qui ouvre le
 * lien. Ils peuvent appartenir à un autre compte : la vérification les ferme avant d'agir, et la
 * page /auth/confirm le signale sans jamais lire ni afficher l'identité du compte connecté.
 */
export function priorSessionCookieNames(names: readonly string[]): string[] {
  return names.filter(isSessionCookie);
}

/** Champs lus dans la requête de la page ou dans le formulaire : seulement ceux du lien. */
const CONFIRM_FIELDS = ["token_hash", "type", "next"] as const;

/**
 * Paramètres du lien, lus depuis la requête de la page (valeurs éventuellement multiples) ou
 * depuis le formulaire envoyé (FormData) : seules les chaînes sont retenues, la première si
 * plusieurs. Le résultat passe ensuite par planConfirmation(), qui fait tous les contrôles.
 */
export function pickConfirmParams(read: (key: string) => unknown): URLSearchParams {
  const params = new URLSearchParams();
  for (const key of CONFIRM_FIELDS) {
    const raw = read(key);
    const value = Array.isArray(raw) ? raw.find((v) => typeof v === "string") : raw;
    if (typeof value === "string") params.set(key, value);
  }
  return params;
}

export type FormPostHeaders = { secFetchSite: string | null; origin: string | null };

/**
 * Le formulaire de /auth/confirm doit avoir été envoyé depuis Radiza même (défense contre un
 * envoi silencieux depuis un autre site). Ordre des preuves :
 * 1. `Sec-Fetch-Site` (Chrome, Edge, Firefox, Safari 16.4+) : seul `same-origin` est admis ;
 * 2. sinon `Origin` : admis s'il désigne un hôte de Radiza ;
 * 3. `Origin` absent ou `null` : admis. La page est servie avec `Referrer-Policy: no-referrer`,
 *    et les navigateurs envoient alors `Origin: null` pour leurs propres formulaires.
 */
export function isTrustedFormPost(headers: FormPostHeaders, trustedHosts: readonly string[]): boolean {
  const site = headers.secFetchSite?.trim().toLowerCase();
  if (site) return site === "same-origin";
  const origin = headers.origin?.trim();
  if (!origin || origin === "null") return true;
  try {
    const host = new URL(origin).host.toLowerCase();
    return trustedHosts.some((h) => h.toLowerCase() === host);
  } catch {
    return false;
  }
}

export type ConfirmPageCopy = { title: string; text: string; button: string; pending: string };

/** Textes de la page /auth/confirm, selon le type de lien (aucun texte technique). */
export function confirmPageCopy(type: ConfirmOtpType): ConfirmPageCopy {
  switch (type) {
    case "recovery":
      return {
        title: "Réinitialiser votre mot de passe",
        text: "Poursuivez pour choisir un nouveau mot de passe pour votre compte Radiza.",
        button: "Choisir un nouveau mot de passe",
        pending: "Vérification du lien…",
      };
    case "email_change":
      return {
        title: "Confirmer votre nouvelle adresse e-mail",
        text: "Confirmez le changement d'adresse e-mail de votre compte Radiza.",
        button: "Confirmer la nouvelle adresse",
        pending: "Confirmation en cours…",
      };
    default:
      return {
        title: "Confirmer votre adresse e-mail",
        text: "Confirmez votre adresse e-mail pour activer votre compte Radiza. Vous pourrez ensuite vous connecter.",
        button: "Confirmer mon adresse e-mail",
        pending: "Confirmation en cours…",
      };
  }
}
