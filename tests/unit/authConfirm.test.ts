// /auth/confirm (D-16, architecture W, 2026-12-06) : contrôle des liens d'e-mail avant vérification
// par Supabase Auth. Logique pure (src/lib/auth/confirmLink.ts) ; la page et la route ne font
// qu'appliquer le plan. N-2 (lot Web 2, 2026-12-18) : confirmation en deux temps, la page n'utilise
// jamais le jeton, seul le formulaire envoyé à /auth/confirm/verify le fait.
import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import {
  confirmErrorCode,
  confirmPageCopy,
  isSessionCookie,
  isTrustedFormPost,
  pickConfirmParams,
  planConfirmation,
  priorSessionCookieNames,
  recoveryTarget,
} from "../../src/lib/auth/confirmLink.ts";

// Forme d'un token_hash d'e-mail Supabase (hexadécimal de 56 caractères) ; valeur de test, sans valeur réelle.
const HASH = "a".repeat(56);
const params = (q: Record<string, string>) => new URLSearchParams(q);

test("inscription : signup et email mènent à la confirmation (session fermée ensuite)", () => {
  for (const type of ["signup", "email"]) {
    const plan = planConfirmation(params({ token_hash: HASH, type }));
    assert.equal(plan.kind, "verify");
    if (plan.kind !== "verify") return;
    assert.equal(plan.type, type);
    assert.equal(plan.intent, "signup");
    assert.equal(plan.tokenHash, HASH);
  }
});

test("changement d'adresse : traité comme une confirmation, comme dans /auth/callback", () => {
  const plan = planConfirmation(params({ token_hash: HASH, type: "email_change" }));
  assert.equal(plan.kind, "verify");
  if (plan.kind === "verify") assert.equal(plan.intent, "signup");
});

test("récupération : intention recovery, destination /reset-password par défaut", () => {
  const plan = planConfirmation(params({ token_hash: HASH, type: "recovery" }));
  assert.equal(plan.kind, "verify");
  if (plan.kind !== "verify") return;
  assert.equal(plan.intent, "recovery");
  assert.equal(plan.recoveryTarget, "/reset-password");
});

test("types non employés par Radiza refusés : lien magique, invitation, inconnu, casse différente", () => {
  for (const type of ["magiclink", "invite", "sms", "phone_change", "SIGNUP", "recovery ", "", "signup,recovery"]) {
    const plan = planConfirmation(params({ token_hash: HASH, type }));
    // « recovery  » (espace final) est rogné, donc accepté : la lecture tolère les espaces, pas les variantes.
    if (type === "recovery ") {
      assert.equal(plan.kind, "verify");
      continue;
    }
    assert.equal(plan.kind, "invalid", `type ${JSON.stringify(type)}`);
  }
});

test("token_hash absent, trop court, trop long ou de forme suspecte : lien refusé avant tout appel", () => {
  const mauvais = ["", "abc", "a".repeat(15), "a".repeat(257), `${"a".repeat(20)}<script>`, `${"a".repeat(20)} ${"b".repeat(20)}`, `${"a".repeat(20)}%00`, "../".repeat(10)];
  for (const token_hash of mauvais) {
    assert.equal(planConfirmation(params({ token_hash, type: "signup" })).kind, "invalid", JSON.stringify(token_hash));
  }
  assert.equal(planConfirmation(params({ type: "signup" })).kind, "invalid");
  assert.equal(planConfirmation(params({ token_hash: HASH })).kind, "invalid");
  // Forme PKCE de Supabase (préfixe pkce_) acceptée : la vérification réelle reste celle du serveur Auth.
  assert.equal(planConfirmation(params({ token_hash: `pkce_${HASH}`, type: "recovery" })).kind, "verify");
});

test("next ne peut pas sortir de /reset-password (anti-redirection ouverte)", () => {
  const acceptes: Record<string, string> = {
    "/reset-password": "/reset-password",
    "/reset-password?source=mobile": "/reset-password?source=mobile",
    " /reset-password ": "/reset-password",
  };
  for (const [entree, attendu] of Object.entries(acceptes)) assert.equal(recoveryTarget(entree), attendu);

  for (const evil of [
    null,
    undefined,
    "",
    "/dashboard/company",
    "/reset-passwordx",
    "https://evil.example/reset-password",
    "//evil.example/reset-password",
    "/reset-password//evil.example",
    "/reset-password/\\evil",
    "/reset-password?u=https://evil.example",
    "/reset-password\n/evil",
    "javascript:alert(1)",
  ]) {
    assert.equal(recoveryTarget(evil), "/reset-password", JSON.stringify(evil));
  }

  const plan = planConfirmation(params({ token_hash: HASH, type: "recovery", next: "https://evil.example" }));
  assert.equal(plan.kind === "verify" && plan.recoveryTarget, "/reset-password");
});

test("codes d'erreur : mêmes codes que /auth/callback, compris par /login", () => {
  assert.equal(confirmErrorCode("recovery"), "recovery_expired");
  assert.equal(confirmErrorCode("signup"), "confirmation_expired");
});

test("purge des cookies de session après inscription : mêmes motifs que /auth/callback", () => {
  for (const nom of ["sb-abcd-auth-token", "sb-abcd-auth-token.0", "supabase-auth", "my-auth-token"]) assert.equal(isSessionCookie(nom), true, nom);
  for (const nom of ["radiza_recovery_proof", "NEXT_LOCALE", "theme"]) assert.equal(isSessionCookie(nom), false, nom);
});

test("N-2 : champs du lien lus depuis la requête de la page (valeurs multiples) ou le formulaire", () => {
  const requete: Record<string, unknown> = { token_hash: [HASH, "b".repeat(56)], type: "recovery", next: "/reset-password", autre: "x" };
  const p = pickConfirmParams((k) => requete[k]);
  assert.equal(p.get("token_hash"), HASH);
  assert.equal(p.get("type"), "recovery");
  assert.equal(p.get("next"), "/reset-password");
  assert.equal(p.has("autre"), false);

  const form = new FormData();
  form.set("token_hash", HASH);
  form.set("type", "signup");
  form.set("next", new Blob(["/dashboard"]));
  const q = pickConfirmParams((k) => form.get(k));
  assert.equal(q.get("token_hash"), HASH);
  assert.equal(q.get("type"), "signup");
  assert.equal(q.has("next"), false, "un fichier n'est jamais lu comme une valeur");
  assert.equal(planConfirmation(q).kind, "verify");

  assert.equal(planConfirmation(pickConfirmParams(() => undefined)).kind, "invalid");
  assert.equal(planConfirmation(pickConfirmParams(() => [42, null])).kind, "invalid");
});

test("N-2 : formulaire admis seulement s'il vient de Radiza même", () => {
  const hotes = ["march-radiza.example", "localhost:3000"];
  const ok = (secFetchSite: string | null, origin: string | null) => isTrustedFormPost({ secFetchSite, origin }, hotes);
  // Fetch Metadata présent : seul same-origin passe, quelle que soit l'origine annoncée.
  assert.equal(ok("same-origin", "null"), true);
  assert.equal(ok("Same-Origin", null), true);
  for (const site of ["cross-site", "same-site", "none"]) assert.equal(ok(site, "https://march-radiza.example"), false, site);
  // Sans Fetch Metadata : l'origine doit être un hôte de Radiza.
  assert.equal(ok(null, "https://march-radiza.example"), true);
  assert.equal(ok(null, "http://localhost:3000"), true);
  assert.equal(ok(null, "https://evil.example"), false);
  assert.equal(ok(null, "https://march-radiza.example.evil.example"), false);
  assert.equal(ok(null, "pas une adresse"), false);
  // Origin absent ou null (page servie en no-referrer, anciens navigateurs) : admis.
  assert.equal(ok(null, null), true);
  assert.equal(ok(null, "null"), true);
  assert.equal(ok("", ""), true);
});

test("N-2 : textes de la page selon le type de lien, sans terme technique", () => {
  const types = ["signup", "email", "recovery", "email_change"] as const;
  for (const t of types) {
    const c = confirmPageCopy(t);
    for (const v of Object.values(c)) {
      assert.ok(v.length > 0, t);
      assert.doesNotMatch(v, /token|otp|hash|supabase/i, t);
    }
  }
  assert.deepEqual(confirmPageCopy("signup"), confirmPageCopy("email"));
  assert.match(confirmPageCopy("recovery").button, /mot de passe/);
  assert.notEqual(confirmPageCopy("email_change").title, confirmPageCopy("signup").title);
});

test("N-2 : la page n'appelle jamais Supabase ; seule la route POST vérifie le jeton", () => {
  const page = readFileSync("src/app/auth/confirm/page.tsx", "utf8");
  const formulaire = readFileSync("src/app/auth/confirm/ConfirmLinkForm.tsx", "utf8");
  const route = readFileSync("src/app/auth/confirm/verify/route.ts", "utf8");
  for (const [nom, code] of [["page", page], ["formulaire", formulaire]]) {
    assert.doesNotMatch(code, /verifyOtp|createClient|exchangeCodeForSession/, nom);
  }
  assert.match(formulaire, /method="post"/);
  assert.match(formulaire, /action="\/auth\/confirm\/verify"/);
  assert.equal(existsSync("src/app/auth/confirm/route.ts"), false, "une route GET sous /auth/confirm vérifierait à l'ouverture");

  assert.match(route, /export async function POST\(/);
  assert.match(route, /isTrustedFormPost\(/);
  assert.match(route, /NextResponse\.redirect\(new URL\(path, baseUrl\), 303\)/);
  const get = route.slice(route.indexOf("export function GET("));
  assert.ok(route.includes("export function GET("), "GET doit répondre par une redirection");
  assert.doesNotMatch(get, /verifyOtp/);
  assert.match(get, /invalid_link/);
});

test("N-3 : session déjà ouverte fermée AVANT la vérification, et purgée après un échec", () => {
  assert.deepEqual(
    priorSessionCookieNames(["sb-abcdefghijklmnopqrst-auth-token.0", "sb-abcdefghijklmnopqrst-auth-token.1", "radiza_oauth_role", "_ga"]),
    ["sb-abcdefghijklmnopqrst-auth-token.0", "sb-abcdefghijklmnopqrst-auth-token.1"]
  );
  assert.deepEqual(priorSessionCookieNames(["radiza_oauth_role", "_ga"]), []);

  const route = readFileSync("src/app/auth/confirm/verify/route.ts", "utf8");
  const post = route.slice(route.indexOf("export async function POST("), route.indexOf("export function GET("));
  const fermeture = post.indexOf("priorSessionCookieNames(");
  const verification = post.indexOf("verifyOtp(");
  assert.ok(fermeture > 0 && verification > 0, "fermeture et vérification présentes");
  assert.ok(fermeture < verification, "la session déjà ouverte doit être fermée avant verifyOtp");
  assert.ok(post.slice(fermeture, verification).includes('signOut({ scope: "local" })'), "fermeture de cet appareil seulement");
  // Échec de la vérification et erreur imprévue : cookies de l'ancienne session expirés dans la réponse.
  assert.equal((post.match(/expireCookies\(redirect\(baseUrl, `\/login\?error=\$\{confirmErrorCode\(plan\.intent\)\}`\), priorSession\)/g) ?? []).length, 2);
  // Récupération réussie : la nouvelle session (celle du compte qui a suivi le lien) n'est pas expirée.
  const recuperation = post.slice(post.indexOf('if (plan.intent === "recovery")'), post.indexOf("// Confirmation d'inscription"));
  assert.doesNotMatch(recuperation, /expireCookies/);
  // Aucune identité lue ni journalisée pour l'ancienne session.
  assert.doesNotMatch(post.slice(0, verification), /getUser\(|getSession\(/);
  // Suppression effective : Next.js écarte Max-Age=0 en fusionnant les cookies de la réponse avec ceux
  // de cookies() ; une date d'expiration passée est donc exigée, sinon le cookie est seulement vidé.
  assert.match(route, /EXPIRED_COOKIE = \{ maxAge: 0, expires: new Date\(0\), path: "\/" \}/);
  assert.doesNotMatch(route, /cookies\.set\([^)]*\{ maxAge: 0, path: "\/" \}\)/, "aucune suppression par Max-Age seul");
});

test("N-3 : la page signale une session ouverte sans jamais lire l'identité du compte", () => {
  const page = readFileSync("src/app/auth/confirm/page.tsx", "utf8");
  assert.match(page, /priorSessionCookieNames\(/);
  assert.match(page, /Une session Radiza est ouverte dans ce navigateur/);
  assert.doesNotMatch(page, /getUser\(|getSession\(|\.email\b|full_name|user\.id/);
});
