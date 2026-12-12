import { createClient } from "@/lib/supabase/server";
import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { getAppUrl } from "@/lib/utils/url";
import { RECOVERY_PROOF_COOKIE, RECOVERY_PROOF_MAX_AGE_SECONDS } from "@/lib/auth/recoveryProof";
import { confirmErrorCode, isSessionCookie, planConfirmation } from "@/lib/auth/confirmLink";

/**
 * /auth/confirm — liens d'e-mail vérifiés par le serveur (D-16, architecture W).
 * ÉCRIT LE 2026-12-06, NON DÉPLOYÉ. Les modèles d'e-mail de Supabase ne doivent pointer ici
 * qu'après le déploiement et la recette de cette route (décision du propriétaire du 2026-12-03).
 *
 * Lien attendu : /auth/confirm?token_hash=…&type=signup|email|email_change|recovery[&next=/reset-password]
 * - vérification auprès de Supabase Auth par `verifyOtp({ type, token_hash })`, côté serveur ;
 * - inscription : session fermée et cookies purgés, connexion explicite (/login?verified=true) ;
 * - récupération : session conservée, preuve de récupération (SEC-10), /reset-password seulement ;
 * - lien incomplet, d'un autre type ou refusé : /login?error=…, sans détail technique.
 * Réponses jamais mises en cache ; aucun jeton dans les journaux.
 */
function redirect(baseUrl: string, path: string): NextResponse {
  const response = NextResponse.redirect(new URL(path, baseUrl));
  response.headers.set("Cache-Control", "no-store");
  response.headers.set("Referrer-Policy", "no-referrer");
  return response;
}

export async function GET(request: Request) {
  const requestUrl = new URL(request.url);
  const baseUrl = getAppUrl() || requestUrl.origin;
  const plan = planConfirmation(requestUrl.searchParams);

  if (plan.kind === "invalid") {
    return redirect(baseUrl, "/login?error=invalid_link");
  }

  try {
    const supabase = await createClient();
    const { data, error } = await supabase.auth.verifyOtp({ type: plan.type, token_hash: plan.tokenHash });

    if (error || !data?.user) {
      console.warn("[Auth Confirm] Vérification refusée :", { type: plan.type, code: error?.code ?? null });
      return redirect(baseUrl, `/login?error=${confirmErrorCode(plan.intent)}`);
    }

    if (plan.intent === "recovery") {
      const response = redirect(baseUrl, plan.recoveryTarget);
      response.cookies.set(RECOVERY_PROOF_COOKIE, data.user.id, {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "lax",
        path: "/",
        maxAge: RECOVERY_PROOF_MAX_AGE_SECONDS,
      });
      return response;
    }

    // Confirmation d'inscription (ou de changement d'adresse) : connexion explicite exigée.
    try {
      await supabase.auth.signOut({ scope: "local" });
    } catch (signOutError) {
      console.warn("[Auth Confirm] Nettoyage de session :", signOutError);
    }
    const response = redirect(baseUrl, "/login?verified=true");
    try {
      const cookieStore = await cookies();
      cookieStore.getAll().forEach((cookie) => {
        if (isSessionCookie(cookie.name)) {
          cookieStore.delete(cookie.name);
          response.cookies.set(cookie.name, "", { maxAge: 0, path: "/" });
        }
      });
    } catch (cookieError) {
      console.warn("[Auth Confirm] Purge des cookies :", cookieError);
    }
    return response;
  } catch (fatalError) {
    console.error("[Auth Confirm] Erreur non gérée :", fatalError instanceof Error ? fatalError.message : "inconnue");
    return redirect(baseUrl, `/login?error=${confirmErrorCode(plan.intent)}`);
  }
}
