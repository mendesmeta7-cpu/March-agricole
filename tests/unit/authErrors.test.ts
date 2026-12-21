// Messages des erreurs de Supabase Auth (ADR-103, 2026-12-15) : src/lib/auth/authErrors.ts.
// Les objets d'erreur reprennent la forme d'AuthApiError d'auth-js (code, status, message, reasons).
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  PASSWORD_MIN_LENGTH,
  authErrorMessage,
  classifyAuthError,
  isAuthRateLimited,
  weakPasswordMessage,
} from "../../src/lib/auth/authErrors.ts";

const err = (code: string | null, status: number, message: string, reasons?: string[]) => ({ code, status, message, reasons });

test("429 à l'inscription : ni « vérifiez vos informations », ni compte prétendu créé", () => {
  const e = err("over_email_send_rate_limit", 429, "email rate limit exceeded");
  assert.equal(classifyAuthError(e), "rate_limit_email");
  const msg = authErrorMessage("signup", e);
  assert.match(msg, /n'a pas été créé/);
  assert.match(msg, /plus tard/);
  assert.doesNotMatch(msg, /vérifier vos informations/);
});

test("429 à la connexion : jamais « mot de passe incorrect »", () => {
  for (const e of [
    err("over_request_rate_limit", 429, "Request rate limit reached"),
    err(null, 429, "Too many requests"),
  ]) {
    const msg = authErrorMessage("login", e);
    assert.match(msg, /Trop de tentatives de connexion/);
    assert.doesNotMatch(msg, /incorrect/);
    assert.equal(isAuthRateLimited(e), true);
  }
});

test("limite par utilisateur (« only request this after ») reconnue comme limite d'envoi", () => {
  const e = err("over_email_send_rate_limit", 429, "For security purposes, you can only request this after 42 seconds.");
  assert.equal(classifyAuthError(e), "rate_limit_email");
  assert.equal(classifyAuthError(err(null, 400, "For security purposes, you can only request this after 5 seconds.")), "rate_limit_email");
});

test("service injoignable (statut 0) ou en panne (5xx)", () => {
  assert.equal(classifyAuthError(err(null, 0, "fetch failed")), "service_unavailable");
  assert.equal(classifyAuthError(err(null, 503, "Service Unavailable")), "service_unavailable");
  assert.match(authErrorMessage("login", err(null, 502, "Bad Gateway")), /momentanément indisponible/);
});

test("connexion : identifiants faux et e-mail non confirmé", () => {
  assert.equal(authErrorMessage("login", err("invalid_credentials", 400, "Invalid login credentials")), "Email ou mot de passe incorrect.");
  assert.match(authErrorMessage("login", err("email_not_confirmed", 400, "Email not confirmed")), /pas encore été confirmée/);
  // Anciennes réponses sans code
  assert.equal(classifyAuthError(err(null, 400, "Invalid login credentials")), "invalid_credentials");
  assert.equal(classifyAuthError(err(null, 400, "Email not confirmed")), "email_not_confirmed");
  // Repli historique de la connexion
  assert.equal(authErrorMessage("login", err("unexpected_failure", 400, "Something odd")), "Email ou mot de passe incorrect.");
});

test("inscription : adresse déjà utilisée, adresse invalide, inscriptions fermées", () => {
  for (const e of [
    err("user_already_exists", 422, "User already registered"),
    err("email_exists", 422, "Email address already exists"),
    err(null, 400, "User already registered"),
  ]) {
    assert.match(authErrorMessage("signup", e), /déjà associée à un compte Radiza/);
  }
  assert.equal(authErrorMessage("signup", err("email_address_invalid", 400, "Email address is invalid")), "L'adresse email saisie n'est pas valide.");
  assert.equal(classifyAuthError(err("validation_failed", 400, "Unable to validate email address: invalid format")), "invalid_email");
  assert.match(authErrorMessage("signup", err("signup_disabled", 422, "Signups not allowed for this instance")), /fermées/);
  assert.equal(authErrorMessage("signup", err("unexpected_failure", 400, "Database error saving new user")),
    "La création du compte a échoué. Veuillez vérifier vos informations et réessayer.");
});

test("mot de passe trop court : longueur lue dans la réponse, sinon minimum du code", () => {
  assert.equal(
    weakPasswordMessage(err("weak_password", 422, "Password should be at least 8 characters.", ["length"])),
    "Le mot de passe doit comporter au moins 8 caractères."
  );
  assert.equal(
    weakPasswordMessage(err("weak_password", 422, "Password is too weak", ["length"])),
    `Le mot de passe doit comporter au moins ${PASSWORD_MIN_LENGTH} caractères.`
  );
});

test("mot de passe : composition exigée et mot de passe divulgué", () => {
  const compo = err("weak_password", 422,
    "Password should contain at least one character of each: abcdefghijklmnopqrstuvwxyz, ABCDEFGHIJKLMNOPQRSTUVWXYZ, 0123456789.",
    ["characters"]);
  assert.equal(weakPasswordMessage(compo), "Le mot de passe doit contenir au moins une minuscule, une majuscule et un chiffre.");
  const sym = err("weak_password", 422,
    "Password should contain at least one character of each: abcdefghijklmnopqrstuvwxyz, 0123456789, !@#$%^&*()_+-=[]{};'\\:\"|<>?,./`~.",
    ["characters"]);
  assert.equal(weakPasswordMessage(sym), "Le mot de passe doit contenir au moins une minuscule, un chiffre et un symbole.");
  assert.match(weakPasswordMessage(err("weak_password", 422, "Password is known to be weak and easy to guess", ["pwned"])), /fuites de données/);
});

test("changement de mot de passe : identique, réauthentification, code invalide", () => {
  assert.equal(authErrorMessage("password_update", err("same_password", 422, "New password should be different from the old password.")),
    "Le nouveau mot de passe doit être différent de l'ancien.");
  assert.equal(classifyAuthError(err(null, 422, "New password should be different from the old password.")), "same_password");
  assert.match(authErrorMessage("password_update", err("reauthentication_needed", 400, "Password update requires reauthentication")), /reconnectez-vous/);
  assert.match(authErrorMessage("password_update", err("reauthentication_not_valid", 400, "Verification code invalid")), /code de vérification/);
  assert.equal(authErrorMessage("password_update", err("unexpected_failure", 400, "Oops")), "La mise à jour du mot de passe a échoué. Veuillez réessayer.");
});

test("service d'e-mail intégré (adresse hors équipe) et CAPTCHA : messages propres, sans « vérifiez vos informations »", () => {
  const horsEquipe = err("email_address_not_authorized", 400, "Email address \"x@exemple.cd\" cannot be used as it is not authorized");
  assert.equal(classifyAuthError(horsEquipe), "email_not_authorized");
  assert.match(authErrorMessage("signup", horsEquipe), /pas encore ouvert/);
  assert.doesNotMatch(authErrorMessage("signup", horsEquipe), /vérifier vos informations/);
  assert.match(authErrorMessage("login", err("captcha_failed", 400, "captcha protection: request disallowed")), /vérification de sécurité/);
  assert.equal(classifyAuthError(err("reauth_nonce_missing", 400, "Nonce missing")), "reauthentication_needed");
});

test("un refus de code de vérification n'est pas pris pour un mot de passe faible", () => {
  assert.equal(classifyAuthError(err(null, 400, "Invalid nonce for password update")), "unknown");
  assert.equal(classifyAuthError(err(null, 422, "Password should be at least 6 characters")), "weak_password");
});

test("erreur absente : message par défaut, aucune exception", () => {
  assert.equal(classifyAuthError(null), "unknown");
  assert.equal(classifyAuthError(undefined), "unknown");
  assert.equal(isAuthRateLimited(null), false);
});

test("politique de mot de passe : 8 caractères minimum, sans règle de composition (décision du 2026-12-18)", () => {
  assert.equal(PASSWORD_MIN_LENGTH, 8);
  assert.equal(
    weakPasswordMessage(err("weak_password", 422, "Password is too weak", ["length"])),
    "Le mot de passe doit comporter au moins 8 caractères."
  );
});
