// S-06 (ADR-103, 2026-12-15) : aiguillage du middleware, logique pure (src/lib/auth/routeGuard.ts).
// Le middleware lit la session et le profil, puis applique la décision rendue ici.
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  decideRoute,
  needsProfile,
  roleHome,
  type GuardDecision,
  type GuardProfile,
} from "../../src/lib/auth/routeGuard.ts";

const done = (role: string): GuardProfile => ({ role, onboardingStatus: "completed" });
const pending: GuardProfile = { role: "unassigned", onboardingStatus: "pending" };

function go(pathname: string, opts: { user?: boolean; profile?: GuardProfile | null; search?: string } = {}) {
  return decideRoute({
    pathname,
    search: opts.search ?? "",
    hasUser: opts.user ?? opts.profile !== undefined,
    profile: opts.profile,
  });
}

const to = (pathname: string, params?: Record<string, string>): GuardDecision =>
  params ? { kind: "redirect", pathname, params } : { kind: "redirect", pathname };
const NEXT: GuardDecision = { kind: "next" };

test("visiteur : espace protégé → connexion avec le chemin complet demandé (FUN-16)", () => {
  assert.deepEqual(go("/dashboard/company/orders/42", { user: false }), to("/login", { redirect: "/dashboard/company/orders/42" }));
  assert.deepEqual(
    go("/dashboard/reseller/campaigns", { user: false, search: "?statut=active" }),
    to("/login", { redirect: "/dashboard/reseller/campaigns?statut=active" })
  );
  assert.deepEqual(go("/dashboard", { user: false }), to("/login", { redirect: "/dashboard" }));
});

test("visiteur : pages publiques et pages d'authentification laissées passer", () => {
  for (const p of ["/", "/campaigns/abc", "/companies/xyz", "/privacy", "/terms", "/login", "/register", "/register/company",
    "/forgot-password", "/reset-password", "/auth/callback", "/auth/confirm", "/unauthorized"]) {
    assert.deepEqual(go(p, { user: false }), NEXT, p);
  }
});

test("visiteur : /onboarding → connexion", () => {
  assert.deepEqual(go("/onboarding", { user: false }), to("/login"));
});

test("profil absent ou illisible : connexion avec erreur explicite, sans boucle", () => {
  assert.deepEqual(go("/dashboard/company", { profile: null }), to("/login", { error: "profile_missing" }));
  assert.deepEqual(go("/onboarding", { profile: null }), to("/login", { error: "profile_missing" }));
  // Sur /login, le même compte reste sur la page (pas de renvoi vers l'espace : pas de boucle).
  assert.deepEqual(go("/login", { profile: null, search: "?error=profile_missing" }), NEXT);
});

test("onboarding non terminé : tout espace mène à /onboarding, qui reste accessible", () => {
  assert.deepEqual(go("/dashboard/company", { profile: pending }), to("/onboarding"));
  assert.deepEqual(go("/dashboard/admin/users", { profile: pending }), to("/onboarding"));
  assert.deepEqual(go("/dashboard", { profile: { role: "company", onboardingStatus: "pending" } }), to("/onboarding"));
  assert.deepEqual(go("/onboarding", { profile: pending }), NEXT);
  assert.deepEqual(go("/login", { profile: pending }), to("/onboarding"));
  assert.deepEqual(go("/register/reseller", { profile: pending }), to("/onboarding"));
});

test("onboarding terminé : /onboarding, /login et /register renvoient vers l'espace du rôle", () => {
  for (const role of ["company", "reseller", "admin"]) {
    const home = `/dashboard/${role}`;
    assert.deepEqual(go("/onboarding", { profile: done(role) }), to(home), role);
    assert.deepEqual(go("/login", { profile: done(role) }), to(home), role);
    assert.deepEqual(go("/register", { profile: done(role) }), to(home), role);
    assert.deepEqual(go("/register/company", { profile: done(role) }), to(home), role);
  }
});

test("aiguillage des routes génériques", () => {
  assert.deepEqual(go("/dashboard", { profile: done("company") }), to("/dashboard/company"));
  assert.deepEqual(go("/dashboard/", { profile: done("reseller") }), to("/dashboard/reseller"));
  assert.deepEqual(go("/dashboard/notifications", { profile: done("company") }), to("/dashboard/company/notifications"));
  assert.deepEqual(go("/dashboard/notifications", { profile: done("reseller") }), to("/dashboard/reseller/notifications"));
  assert.deepEqual(go("/dashboard/notifications", { profile: done("admin") }), to("/dashboard/admin"));
});

test("cloisonnement par rôle", () => {
  assert.deepEqual(go("/dashboard/company/products", { profile: done("company") }), NEXT);
  assert.deepEqual(go("/dashboard/reseller/orders", { profile: done("reseller") }), NEXT);
  assert.deepEqual(go("/dashboard/admin", { profile: done("admin") }), NEXT);

  assert.deepEqual(go("/dashboard/company", { profile: done("reseller") }), to("/unauthorized"));
  assert.deepEqual(go("/dashboard/reseller/orders", { profile: done("company") }), to("/unauthorized"));
  assert.deepEqual(go("/dashboard/admin", { profile: done("company") }), to("/unauthorized"));
  assert.deepEqual(go("/dashboard/admin/users", { profile: done("reseller") }), to("/unauthorized"));
  // Un admin ne va jamais dans les espaces Société ou Revendeur.
  assert.deepEqual(go("/dashboard/company/orders", { profile: done("admin") }), to("/dashboard/admin"));
  assert.deepEqual(go("/dashboard/reseller", { profile: done("admin") }), to("/dashboard/admin"));
});

test("un préfixe voisin n'est pas pris pour un espace (/dashboard/companyX)", () => {
  assert.deepEqual(go("/dashboard/companyX", { profile: done("reseller") }), NEXT);
  assert.deepEqual(go("/dashboardx", { user: false }), NEXT);
});

test("rôle inconnu malgré un onboarding terminé : connexion avec erreur, sans boucle", () => {
  const odd = done("constructor");
  assert.deepEqual(go("/dashboard/company", { profile: odd }), to("/login", { error: "role_unknown" }));
  assert.deepEqual(go("/onboarding", { profile: odd }), to("/login", { error: "role_unknown" }));
  assert.deepEqual(go("/login", { profile: odd, search: "?error=role_unknown" }), NEXT);
  assert.equal(roleHome("toString"), null);
  assert.equal(roleHome(null), null);
});

test("AUTH-5.16 : retour Google sans compte → purge de session, sans lecture du profil", () => {
  const search = "?error=no_account_google";
  assert.equal(needsProfile("/register", search, true), false);
  assert.deepEqual(go("/register", { user: true, search }), { kind: "purge-session" });
  // Sans session, rien à purger.
  assert.deepEqual(go("/register", { user: false, search }), NEXT);
  // Seule la page /register elle-même est concernée.
  assert.equal(needsProfile("/register/company", search, true), true);
});

test("le profil n'est lu que pour les pages qui en dépendent", () => {
  for (const p of ["/dashboard", "/dashboard/company/orders", "/onboarding", "/login", "/register", "/register/reseller"]) {
    assert.equal(needsProfile(p, "", true), true, p);
  }
  for (const p of ["/", "/campaigns/abc", "/reset-password", "/forgot-password", "/auth/callback", "/privacy"]) {
    assert.equal(needsProfile(p, "", true), false, p);
  }
  assert.equal(needsProfile("/dashboard/company", "", false), false);
});

test("action serveur : jamais redirigée, profil non lu (l'action vérifie elle-même la session)", () => {
  for (const [pathname, hasUser] of [["/dashboard/company/orders", false], ["/onboarding", true], ["/login", true], ["/dashboard/admin", true]] as const) {
    assert.deepEqual(decideRoute({ pathname, search: "", hasUser, profile: undefined, serverAction: true }), NEXT, pathname);
    assert.equal(needsProfile(pathname, "", hasUser, true), false, pathname);
  }
});

test("session ouverte sur /reset-password : jamais détournée (flux de récupération)", () => {
  assert.deepEqual(go("/reset-password", { profile: done("company") }), NEXT);
  assert.deepEqual(go("/reset-password", { user: true }), NEXT);
});

test("N-3 : /login après un lien d'e-mail en échec, session d'un autre compte ouverte → session effacée, jamais son espace", () => {
  for (const code of ["confirmation_expired", "recovery_expired", "invalid_link", "access_denied"]) {
    const search = `?error=${code}`;
    for (const profile of [done("company"), done("reseller"), done("admin"), pending]) {
      assert.deepEqual(go("/login", { profile, search }), { kind: "purge-session" }, `${code} / ${profile.role}`);
    }
    assert.deepEqual(go("/login", { user: true, search }), { kind: "purge-session" }, code);
    // Profil inutile : il n'est pas lu.
    assert.equal(needsProfile("/login", search, true), false, code);
    // Visiteur sans session : la page de connexion s'affiche normalement.
    assert.deepEqual(go("/login", { user: false, search }), NEXT, code);
  }
});

test("N-3 : les autres messages de /login gardent l'aiguillage habituel", () => {
  for (const search of ["?error=profile_missing", "?error=role_unknown", "?verified=true", "?error=CONFIRMATION_EXPIRED", ""]) {
    assert.deepEqual(go("/login", { profile: done("company"), search }), to("/dashboard/company"), search);
  }
  // Seule la page /login est concernée.
  assert.deepEqual(go("/register", { profile: done("reseller"), search: "?error=confirmation_expired" }), to("/dashboard/reseller"));
});
