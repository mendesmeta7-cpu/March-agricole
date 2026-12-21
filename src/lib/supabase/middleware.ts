import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { decideRoute, needsProfile, type GuardProfile } from "@/lib/auth/routeGuard";

/**
 * Middleware de session de Radiza, branché par src/middleware.ts (S-06, ADR-103).
 *
 * 1. Rafraîchit la session Supabase à chaque requête (getUser) et repose les cookies.
 * 2. Lit le profil (role, onboarding_status) seulement pour les pages qui en dépendent.
 * 3. Applique l'aiguillage décidé par src/lib/auth/routeGuard.ts (AUTH-4.2, AUTH-5.16).
 *
 * Les gabarits des espaces et les règles RLS restent les protections de fond : ce middleware
 * ne les remplace pas, il évite les déconnexions silencieuses et les détours inutiles.
 */

/**
 * Propage l'intégralité des cookies Supabase (sessions, tokens rafraîchis)
 * sur les réponses de redirection Next.js pour éviter toute perte d'état.
 */
function redirectWithCookies(url: URL, supabaseResponse: NextResponse) {
  const redirectResponse = NextResponse.redirect(url);
  supabaseResponse.cookies.getAll().forEach((cookie) => {
    redirectResponse.cookies.set(cookie.name, cookie.value, cookie);
  });
  return redirectResponse;
}

/** Cookies de session Supabase, jetons découpés (sb-…-auth-token.0, .1…) compris. */
function isSupabaseSessionCookie(name: string): boolean {
  return name.startsWith("sb-") || name.includes("auth-token") || name.includes("supabase");
}

export async function updateSession(request: NextRequest) {
  let supabaseResponse = NextResponse.next({
    request,
  });

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet: Array<{ name: string; value: string; options?: any }>) {
          cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
          supabaseResponse = NextResponse.next({
            request,
          });
          cookiesToSet.forEach(({ name, value, options }) =>
            supabaseResponse.cookies.set(name, value, options)
          );
        },
      },
    }
  );

  // IMPORTANT: Ne pas exécuter de code entre createServerClient et
  // supabase.auth.getUser(). Un appel à getUser() rafraîchit le token.
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { pathname, search } = request.nextUrl;
  // Actions serveur : session rafraîchie ci-dessus, jamais redirigées (voir routeGuard.ts).
  const serverAction = request.method === "POST" && request.headers.has("next-action");

  // Lecture du profil (role ET onboarding_status, AUTH-4.2) uniquement si la décision en dépend.
  // null : profil absent ou erreur de lecture, jamais d'accès par défaut.
  let profile: GuardProfile | null | undefined;
  if (user && needsProfile(pathname, search, true, serverAction)) {
    const { data, error } = await supabase
      .from("profiles")
      .select("role, onboarding_status")
      .eq("id", user.id)
      .single();
    profile =
      error || !data
        ? null
        : {
            role: (data.role as string | null) ?? null,
            onboardingStatus: (data.onboarding_status as string | null) ?? null,
          };
  }

  const decision = decideRoute({ pathname, search, hasUser: Boolean(user), profile, serverAction });

  if (decision.kind === "redirect") {
    // URL propre : aucun paramètre de la requête d'origine n'est repris.
    const url = request.nextUrl.clone();
    url.pathname = decision.pathname;
    url.search = "";
    for (const [key, value] of Object.entries(decision.params ?? {})) {
      url.searchParams.set(key, value);
    }
    return redirectWithCookies(url, supabaseResponse);
  }

  if (decision.kind === "purge-session") {
    // AUTH-5.16 : retour de Google sans compte. La page d'inscription s'affiche avec son
    // message, sans détour par /onboarding ; purge défensive des cookies de session résiduels.
    // N-3 (2026-12-19) : même traitement pour /login après un lien d'e-mail en échec, afin de
    // ne jamais afficher l'espace d'un autre compte resté connecté dans ce navigateur.
    request.cookies.getAll().forEach((cookie) => {
      if (isSupabaseSessionCookie(cookie.name)) {
        supabaseResponse.cookies.set(cookie.name, "", {
          maxAge: 0,
          expires: new Date(0),
          path: "/",
        });
      }
    });
  }

  return supabaseResponse;
}
