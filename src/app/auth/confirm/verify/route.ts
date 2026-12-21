import { createClient } from "@/lib/supabase/server";
import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { getAppUrl } from "@/lib/utils/url";
import { RECOVERY_PROOF_COOKIE, RECOVERY_PROOF_MAX_AGE_SECONDS } from "@/lib/auth/recoveryProof";
import {
  confirmErrorCode,
  isSessionCookie,
  isTrustedFormPost,
  pickConfirmParams,
  planConfirmation,
  priorSessionCookieNames,
} from "@/lib/auth/confirmLink";

/**
 * /auth/confirm/verify — vérification des liens d'e-mail par le serveur (D-16, architecture W).
 * Écrite le 2026-12-06 sous /auth/confirm (GET) ; déplacée ici le 2026-12-18 (lot Web 2, N-2) :
 * la vérification n'a plus lieu qu'à l'envoi du formulaire de la page /auth/confirm (POST), pour
 * que l'ouverture du lien par l'aperçu d'une messagerie ne consomme pas le jeton.
 *
 * Champs attendus : token_hash, type (signup|email|email_change|recovery), next (/reset-password).
 * - envoi venu d'un autre site : refusé (isTrustedFormPost) ;
 * - vérification auprès de Supabase Auth par `verifyOtp({ type, token_hash })`, côté serveur ;
 * - inscription : session fermée et cookies purgés, connexion explicite (/login?verified=true) ;
 * - récupération : session conservée, preuve de récupération (SEC-10), /reset-password seulement ;
 * - lien incomplet, d'un autre type ou refusé : /login?error=…, sans détail technique.
 * - N-3 (2026-12-19) : une session déjà ouverte dans ce navigateur, peut-être celle d'un autre
 *   compte, est fermée AVANT la vérification (déconnexion de cet appareil). Aucun échec ne peut
 *   donc laisser la personne qui suit le lien dans l'espace de ce compte.
 * Redirections 303 (le navigateur suit en GET) ; réponses jamais mises en cache ; aucun jeton
 * dans les journaux.
 */
function redirect(baseUrl: string, path: string): NextResponse {
  const response = NextResponse.redirect(new URL(path, baseUrl), 303);
  response.headers.set("Cache-Control", "no-store");
  response.headers.set("Referrer-Policy", "no-referrer");
  return response;
}

/**
 * Options d'expiration d'un cookie. `expires` est indispensable : quand Next.js fusionne les cookies
 * de la réponse avec ceux du magasin (cookies()), il relit les en-têtes et écarte `Max-Age=0` (valeur
 * nulle) ; sans date passée, le cookie était seulement vidé, pas supprimé (constaté le 2026-12-19, N-3).
 */
const EXPIRED_COOKIE = { maxAge: 0, expires: new Date(0), path: "/" } as const;

/** Fait expirer les cookies nommés dans la réponse (en plus de leur retrait du magasin de cookies). */
function expireCookies(response: NextResponse, names: readonly string[]): NextResponse {
  names.forEach((name) => response.cookies.set(name, "", EXPIRED_COOKIE));
  return response;
}

function trustedHosts(request: Request, requestUrl: URL, baseUrl: string): string[] {
  const hosts = [requestUrl.host];
  const hostHeader = request.headers.get("host");
  if (hostHeader) hosts.push(hostHeader);
  try {
    hosts.push(new URL(baseUrl).host);
  } catch {
    // getAppUrl() vide : l'hôte de la requête suffit.
  }
  return hosts;
}

export async function POST(request: Request) {
  const requestUrl = new URL(request.url);
  const baseUrl = getAppUrl() || requestUrl.origin;

  const trusted = isTrustedFormPost(
    { secFetchSite: request.headers.get("sec-fetch-site"), origin: request.headers.get("origin") },
    trustedHosts(request, requestUrl, baseUrl)
  );
  if (!trusted) {
    console.warn("[Auth Confirm] Envoi refusé : formulaire venu d'un autre site.");
    return redirect(baseUrl, "/login?error=invalid_link");
  }

  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return redirect(baseUrl, "/login?error=invalid_link");
  }

  const plan = planConfirmation(pickConfirmParams((key) => form.get(key)));
  if (plan.kind === "invalid") {
    return redirect(baseUrl, "/login?error=invalid_link");
  }

  let priorSession: string[] = [];
  try {
    const supabase = await createClient();

    // N-3 : session déjà ouverte dans ce navigateur (peut-être un autre compte) fermée avant toute
    // vérification ; son identité n'est ni lue ni journalisée.
    try {
      const cookieStore = await cookies();
      priorSession = priorSessionCookieNames(cookieStore.getAll().map((cookie) => cookie.name));
      if (priorSession.length > 0) {
        try {
          await supabase.auth.signOut({ scope: "local" });
        } catch (signOutError) {
          console.warn("[Auth Confirm] Fermeture de la session déjà ouverte :", signOutError);
        }
        priorSession.forEach((name) => cookieStore.delete(name));
      }
    } catch (cookieError) {
      console.warn("[Auth Confirm] Lecture des cookies :", cookieError);
    }

    const { data, error } = await supabase.auth.verifyOtp({ type: plan.type, token_hash: plan.tokenHash });

    if (error || !data?.user) {
      console.warn("[Auth Confirm] Vérification refusée :", { type: plan.type, code: error?.code ?? null });
      return expireCookies(redirect(baseUrl, `/login?error=${confirmErrorCode(plan.intent)}`), priorSession);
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
    const response = expireCookies(redirect(baseUrl, "/login?verified=true"), priorSession);
    try {
      const cookieStore = await cookies();
      cookieStore.getAll().forEach((cookie) => {
        if (isSessionCookie(cookie.name)) {
          cookieStore.delete(cookie.name);
          response.cookies.set(cookie.name, "", EXPIRED_COOKIE);
        }
      });
    } catch (cookieError) {
      console.warn("[Auth Confirm] Purge des cookies :", cookieError);
    }
    return response;
  } catch (fatalError) {
    console.error("[Auth Confirm] Erreur non gérée :", fatalError instanceof Error ? fatalError.message : "inconnue");
    return expireCookies(redirect(baseUrl, `/login?error=${confirmErrorCode(plan.intent)}`), priorSession);
  }
}

/** Adresse ouverte directement (sans formulaire) : aucune vérification, retour à la connexion. */
export function GET(request: Request) {
  const requestUrl = new URL(request.url);
  return redirect(getAppUrl() || requestUrl.origin, "/login?error=invalid_link");
}
