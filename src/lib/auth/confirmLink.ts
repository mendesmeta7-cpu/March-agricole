/**
 * Liens d'e-mail vérifiés par le serveur Web (architecture W de D-16, validée sur le principe le
 * 2026-12-03 ; écrite le 2026-12-06, NON DÉPLOYÉE). Logique pure, sans dépendance : testée par
 * tests/unit/authConfirm.test.ts ; employée par src/app/auth/confirm/route.ts.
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
