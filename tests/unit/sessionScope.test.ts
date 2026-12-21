// Mission de finalisation du Web (2026-12-18, ADR-105) : la déconnexion normale ne ferme que
// la session de cet appareil ; « Fermer toutes les sessions » est une action distincte ; renvoi
// de l'e-mail de confirmation sans révéler l'existence d'un compte.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync, existsSync } from "node:fs";
import { join } from "node:path";
import { decideRoute } from "../../src/lib/auth/routeGuard.ts";

const actions = readFileSync("src/lib/actions/auth.ts", "utf8");

function corps(nom: string): string {
  const debut = actions.indexOf(`export async function ${nom}(`);
  assert.ok(debut >= 0, `${nom} absente`);
  const suite = actions.indexOf("\nexport ", debut + 10);
  return actions.slice(debut, suite < 0 ? undefined : suite);
}

test("déconnexion normale : cet appareil seulement", () => {
  const logout = corps("logoutAction");
  assert.match(logout, /signOutAndPurge\("local"\)/);
  assert.match(logout, /redirect\("\/login"\)/);
});

test("« Fermer toutes les sessions » : action distincte, toutes les sessions du compte", () => {
  const tout = corps("logoutAllDevicesAction");
  assert.match(tout, /signOutAndPurge\("global"\)/);
  assert.match(tout, /redirect\("\/login\?sessions=closed"\)/);
  assert.match(actions, /await supabase\.auth\.signOut\(\{ scope \}\)/);
});

test("après une réinitialisation du mot de passe, toutes les sessions restent fermées (SEC-10)", () => {
  assert.match(corps("resetPasswordAction"), /signOut\(\{ scope: "global" \}\)/);
});

test("aucun appel signOut() sans portée dans le Web (la valeur par défaut serait globale)", () => {
  const fichiers: string[] = [];
  const parcourir = (dossier: string) => {
    for (const nom of readdirSync(dossier)) {
      const chemin = join(dossier, nom);
      if (statSync(chemin).isDirectory()) parcourir(chemin);
      else if (/\.tsx?$/.test(nom)) fichiers.push(chemin);
    }
  };
  parcourir("src");
  const fautifs = fichiers.filter((f) => /auth\.signOut\(\s*\)/.test(readFileSync(f, "utf8")));
  assert.deepEqual(fautifs, []);
  for (const f of ["src/components/company/CompanySidebar.tsx", "src/components/company/CompanyBottomNav.tsx",
    "src/components/dashboard/AppHeader.tsx", "src/components/reseller/ResellerSidebar.tsx", "src/components/reseller/ResellerLogoutButton.tsx"]) {
    assert.match(readFileSync(f, "utf8"), /signOut\(\{ scope: "local" \}\)/, f);
  }
});

test("« Fermer toutes les sessions » proposé dans les deux profils, après confirmation", () => {
  const carte = readFileSync("src/components/security/SignOutEverywhereCard.tsx", "utf8");
  assert.match(carte, /logoutAllDevicesAction\(\)/);
  assert.match(carte, /<ConfirmDialog/);
  assert.match(carte, /\/login\?sessions=closed/);
  for (const f of ["src/components/company/profile/CompanyProfileView.tsx", "src/components/reseller/ResellerProfileView.tsx"]) {
    assert.match(readFileSync(f, "utf8"), /<SignOutEverywhereCard \/>/, f);
  }
  const login = readFileSync("src/app/login/page.tsx", "utf8");
  assert.match(login, /searchParams\.get\("sessions"\) === "closed"/);
});

test("renvoi de l'e-mail de confirmation : même réponse que le compte existe ou non", () => {
  const renvoi = corps("resendConfirmationAction");
  assert.match(renvoi, /auth\.resend\(\{\s*type: "signup"/);
  // Le refus est journalisé (code et statut), jamais renvoyé à la page.
  assert.match(renvoi, /console\.warn\([^)]*\{\s*code: resendError\.code \?\? null,\s*status: resendError\.status \?\? null,?\s*\}/);
  assert.doesNotMatch(renvoi, /return \{ error: authErrorMessage/);
  const retours = renvoi.match(/return \{[^}]*\}/g) ?? [];
  const sansErreurDeSaisie = retours.filter((r) => !r.includes("Veuillez saisir") && !r.includes("n'est pas valide"));
  assert.ok(sansErreurDeSaisie.length > 0);
  for (const r of sansErreurDeSaisie) assert.doesNotMatch(r, /error/, r);
});

test("renvoi de l'e-mail : page publique, liens depuis la connexion et les inscriptions", () => {
  assert.ok(existsSync("src/app/resend-confirmation/page.tsx"));
  assert.deepEqual(decideRoute({ pathname: "/resend-confirmation", search: "", hasUser: false, profile: undefined }), { kind: "next" });
  const login = readFileSync("src/app/login/page.tsx", "utf8");
  assert.match(login, /href="\/resend-confirmation"/);
  assert.match(login, /state\?\.unconfirmed/);
  for (const f of ["src/app/register/company/page.tsx", "src/app/register/reseller/page.tsx"]) {
    assert.match(readFileSync(f, "utf8"), /href="\/resend-confirmation"/, f);
  }
  assert.match(corps("loginAction"), /unconfirmed: classifyAuthError\(error\) === "email_not_confirmed"/);
});
