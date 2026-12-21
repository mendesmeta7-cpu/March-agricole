/**
 * S-06 (ADR-103, 2026-12-15) : aiguillage des requêtes par le middleware, en logique pure.
 *
 * Le middleware (src/middleware.ts → src/lib/supabase/middleware.ts) lit la session et,
 * seulement quand needsProfile() le demande, le profil ; il applique ensuite la décision
 * rendue par decideRoute(). Les règles sont celles d'AUTH-4.2 et d'AUTH-5.16, reprises sans
 * changement. Seules nouveautés : les URL de redirection ne reprennent aucun paramètre de
 * la requête d'origine, et ?redirect= garde le chemin demandé avec sa requête (FUN-16).
 */

export type GuardProfile = {
  role: string | null;
  onboardingStatus: string | null;
};

export type GuardDecision =
  | { kind: "next" }
  | { kind: "redirect"; pathname: string; params?: Record<string, string> }
  | { kind: "purge-session" };

export type GuardInput = {
  pathname: string;
  /** Partie requête de l'URL, avec son « ? » (ou chaîne vide). */
  search: string;
  hasUser: boolean;
  /** null : profil absent ou illisible ; undefined : profil non lu (inutile pour cette requête). */
  profile: GuardProfile | null | undefined;
  /**
   * Appel d'action serveur (en-tête `next-action`). Jamais redirigé : le client Next suivrait
   * la redirection 307 en rejouant le POST sur la page cible, d'où une erreur au lieu du message
   * de l'action. Chaque action vérifie elle-même la session (ses identifiants sont communs à
   * toutes les pages : le chemin ne la protège pas).
   */
  serverAction?: boolean;
};

const NEXT: GuardDecision = { kind: "next" };

function redirectTo(pathname: string, params?: Record<string, string>): GuardDecision {
  return params ? { kind: "redirect", pathname, params } : { kind: "redirect", pathname };
}

function isUnder(pathname: string, base: string): boolean {
  return pathname === base || pathname.startsWith(`${base}/`);
}

/** Espace de travail de chaque rôle ; null pour tout autre rôle. */
export function roleHome(role: string | null | undefined): string | null {
  switch (role) {
    case "company":
      return "/dashboard/company";
    case "reseller":
      return "/dashboard/reseller";
    case "admin":
      return "/dashboard/admin";
    default:
      return null;
  }
}

export function isDashboardPath(pathname: string): boolean {
  return isUnder(pathname, "/dashboard");
}

export function isOnboardingPath(pathname: string): boolean {
  return pathname === "/onboarding" || pathname === "/onboarding/";
}

export function isAuthEntryPath(pathname: string): boolean {
  return pathname === "/login" || isUnder(pathname, "/register");
}

/** AUTH-5.16 : retour de Google sans compte Radiza, la page d'inscription doit s'afficher. */
export function isGoogleNoAccountReturn(pathname: string, search: string): boolean {
  return pathname === "/register" && new URLSearchParams(search).get("error") === "no_account_google";
}

/**
 * Codes d'erreur des liens d'e-mail (confirmation, récupération) renvoyés vers /login par
 * /auth/confirm/verify et /auth/callback.
 */
export const EMAIL_LINK_ERROR_CODES: readonly string[] = [
  "confirmation_expired",
  "recovery_expired",
  "invalid_link",
  "access_denied",
];

/**
 * N-3 (2026-12-19) : lien d'e-mail en échec ouvert dans un navigateur où un AUTRE compte est
 * connecté. La page de connexion doit s'afficher avec son message, jamais l'espace du compte déjà
 * connecté : la personne qui suit le lien n'est pas forcément celle de la session ouverte.
 */
export function isEmailLinkFailure(pathname: string, search: string): boolean {
  if (pathname !== "/login") return false;
  const error = new URLSearchParams(search).get("error");
  return error !== null && EMAIL_LINK_ERROR_CODES.includes(error);
}

/** Le profil n'est lu que pour les pages qui en dépendent (une lecture par requête au plus). */
export function needsProfile(pathname: string, search: string, hasUser: boolean, serverAction = false): boolean {
  if (!hasUser || serverAction) return false;
  if (isDashboardPath(pathname) || isOnboardingPath(pathname)) return true;
  return (
    isAuthEntryPath(pathname) &&
    !isGoogleNoAccountReturn(pathname, search) &&
    !isEmailLinkFailure(pathname, search)
  );
}

function needsOnboarding(profile: GuardProfile): boolean {
  return profile.role === "unassigned" || profile.onboardingStatus !== "completed";
}

export function decideRoute({ pathname, search, hasUser, profile, serverAction }: GuardInput): GuardDecision {
  // 0. Action serveur : session rafraîchie par le middleware, aucun aiguillage.
  if (serverAction) return NEXT;

  // 1. Espaces de travail (AUTH-4.2)
  if (isDashboardPath(pathname)) {
    if (!hasUser) return redirectTo("/login", { redirect: `${pathname}${search}` });
    if (!profile) return redirectTo("/login", { error: "profile_missing" });
    if (needsOnboarding(profile)) return redirectTo("/onboarding");

    const role = profile.role;
    const home = roleHome(role);
    if (!home) return redirectTo("/login", { error: "role_unknown" });

    if (pathname === "/dashboard" || pathname === "/dashboard/") return redirectTo(home);
    if (pathname === "/dashboard/notifications" || pathname === "/dashboard/notifications/") {
      return redirectTo(role === "admin" ? home : `${home}/notifications`);
    }

    // Cloisonnement par rôle : un admin ne va jamais dans les espaces Société ou Revendeur.
    if (isUnder(pathname, "/dashboard/company") && role !== "company") {
      return redirectTo(role === "admin" ? "/dashboard/admin" : "/unauthorized");
    }
    if (isUnder(pathname, "/dashboard/reseller") && role !== "reseller") {
      return redirectTo(role === "admin" ? "/dashboard/admin" : "/unauthorized");
    }
    if (isUnder(pathname, "/dashboard/admin") && role !== "admin") {
      return redirectTo("/unauthorized");
    }
    return NEXT;
  }

  // 2. Onboarding : réservé aux comptes connectés qui ne l'ont pas terminé
  if (isOnboardingPath(pathname)) {
    if (!hasUser) return redirectTo("/login");
    if (!profile) return redirectTo("/login", { error: "profile_missing" });
    if (profile.onboardingStatus === "completed" && profile.role !== "unassigned") {
      const home = roleHome(profile.role);
      return home ? redirectTo(home) : redirectTo("/login", { error: "role_unknown" });
    }
    return NEXT;
  }

  // 3. Connexion et inscription alors qu'une session est ouverte
  if (hasUser && isAuthEntryPath(pathname)) {
    if (isGoogleNoAccountReturn(pathname, search)) return { kind: "purge-session" };
    if (isEmailLinkFailure(pathname, search)) return { kind: "purge-session" };
    if (!profile) return NEXT;
    if (needsOnboarding(profile)) return redirectTo("/onboarding");
    const home = roleHome(profile.role);
    return home ? redirectTo(home) : NEXT;
  }

  return NEXT;
}
