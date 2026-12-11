// /auth/confirm (D-16, architecture W, 2026-12-06) : contrôle des liens d'e-mail avant vérification
// par Supabase Auth. Logique pure (src/lib/auth/confirmLink.ts) ; la route ne fait qu'appliquer le plan.
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  confirmErrorCode,
  isSessionCookie,
  planConfirmation,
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
