// Tests des contrôles de saisie des écrans d'accès (lot M1).
// Exécution : node --test tests/ (Node 24, qui retire les types du module .ts importé).
import { test } from "node:test";
import assert from "node:assert/strict";

import {
  PASSWORD_MIN_LENGTH,
  buildOnboardingSubmission,
  isValidEmail,
  parseResellerType,
  RESELLER_TYPE_REQUIRED,
  validatePasswordResetEmail,
  validateSignIn,
  validateSignUp,
} from "../src/domain/validation/access.ts";

const emptyForm = {
  role: null,
  phone: "",
  countryId: "",
  provinceId: "",
  city: "",
  companyName: "",
  companyPhone: "",
  companyAddress: "",
  companyDescription: "",
  businessName: "",
  resellerType: "",
  deliveryAddress: "",
};

test("adresse e-mail : contrôle syntaxique léger du Web", () => {
  assert.equal(isValidEmail("contact@ferme-agro.cd"), true);
  assert.equal(isValidEmail("  contact@ferme-agro.cd  "), true);
  assert.equal(isValidEmail("contact@ferme"), false);
  assert.equal(isValidEmail("contact ferme@agro.cd"), false);
  assert.equal(isValidEmail(""), false);
});

test("connexion : email et mot de passe obligatoires", () => {
  const message = "Veuillez renseigner votre email et votre mot de passe.";
  assert.equal(validateSignIn({ email: "", password: "x" }), message);
  assert.equal(validateSignIn({ email: "   ", password: "x" }), message);
  assert.equal(validateSignIn({ email: "a@b.cd", password: "" }), message);
  assert.equal(validateSignIn({ email: "a@b.cd", password: "x" }), null);
});

test("inscription : champs obligatoires, message propre à chaque type de compte", () => {
  const input = { fullName: "", email: "a@b.cd", password: "secret1" };
  assert.equal(
    validateSignUp("company", input),
    "Veuillez renseigner votre nom complet, votre adresse email et votre mot de passe."
  );
  assert.equal(
    validateSignUp("reseller", input),
    "Veuillez renseigner votre nom et prénom, votre adresse email et votre mot de passe."
  );
  assert.notEqual(validateSignUp("company", { ...input, fullName: "Nom", email: " " }), null);
  assert.notEqual(validateSignUp("company", { ...input, fullName: "Nom", password: "" }), null);
});

test("inscription : longueur du mot de passe puis format de l'e-mail, dans l'ordre du Web", () => {
  // 8 caractères depuis le 2026-12-18 (décision du propriétaire), alignés sur le mobile le 2026-12-19.
  assert.equal(PASSWORD_MIN_LENGTH, 8);
  assert.equal(
    validateSignUp("company", { fullName: "Nom", email: "pas-un-email", password: "1234567" }),
    "Le mot de passe doit contenir au moins 8 caractères."
  );
  assert.equal(
    validateSignUp("reseller", { fullName: "Nom", email: "pas-un-email", password: "12345678" }),
    "L'adresse email saisie n'est pas valide."
  );
  assert.equal(validateSignUp("reseller", { fullName: "Nom", email: "a@b.cd", password: "12345678" }), null);
});

test("mot de passe oublié : e-mail obligatoire et valide", () => {
  assert.equal(validatePasswordResetEmail(""), "Veuillez saisir votre adresse e-mail.");
  assert.equal(validatePasswordResetEmail("abc"), "L'adresse e-mail saisie n'est pas valide.");
  assert.equal(validatePasswordResetEmail(" a@b.cd "), null);
});

test("type de revendeur : une des quatre valeurs, sinon aucun type (mission A5, plus de « wholesaler » par défaut)", () => {
  for (const value of ["wholesaler", "semi_wholesaler", "retailer", "processor"]) {
    assert.equal(parseResellerType(value), value);
    assert.equal(parseResellerType(` ${value} `), value);
  }
  for (const value of [undefined, null, "", "   ", "admin", "Wholesaler", "grossiste"]) {
    assert.equal(parseResellerType(value), null, String(value));
  }
});

test("onboarding : type d'activité obligatoire et limité à Société ou Revendeur", () => {
  const message = "Veuillez sélectionner un type d'activité valide (Société agricole ou Revendeur professionnel).";
  for (const role of [null, "", "admin", "unassigned"]) {
    const result = buildOnboardingSubmission({ ...emptyForm, role, countryId: "c", provinceId: "p" });
    assert.deepEqual(result, { ok: false, message });
  }
});

test("onboarding : pays et province obligatoires (BR-RES-01)", () => {
  const message = "Veuillez sélectionner votre pays et votre province d'opération.";
  assert.deepEqual(buildOnboardingSubmission({ ...emptyForm, role: "reseller", countryId: "c" }), {
    ok: false,
    message,
  });
  assert.deepEqual(buildOnboardingSubmission({ ...emptyForm, role: "company", provinceId: "p" }), {
    ok: false,
    message,
  });
});

test("onboarding Société : raison sociale obligatoire, champs facultatifs à null, aucune donnée revendeur", () => {
  const base = { ...emptyForm, role: "company", countryId: "c-id", provinceId: "p-id" };
  assert.deepEqual(buildOnboardingSubmission({ ...base, companyName: "   " }), {
    ok: false,
    message: "La dénomination ou le nom commercial de votre entreprise est obligatoire.",
  });

  const result = buildOnboardingSubmission({
    ...base,
    companyName: "  Ferme du test  ",
    phone: " ",
    city: "  Kikwit ",
    businessName: "ignoré",
    resellerType: "retailer",
  });
  assert.equal(result.ok, true);
  assert.deepEqual(result.submission, {
    role: "company",
    phone: null,
    countryId: "c-id",
    provinceId: "p-id",
    city: "Kikwit",
    company: { name: "Ferme du test", phone: null, address: null, description: null },
    reseller: null,
  });
});

test("onboarding Revendeur : enseigne facultative, type choisi conservé, aucune donnée société", () => {
  const result = buildOnboardingSubmission({
    ...emptyForm,
    role: "reseller",
    countryId: "c-id",
    provinceId: "p-id",
    businessName: "",
    resellerType: " retailer ",
    deliveryAddress: " Dépôt 12 ",
    companyName: "ignoré",
  });
  assert.equal(result.ok, true);
  assert.deepEqual(result.submission, {
    role: "reseller",
    phone: null,
    countryId: "c-id",
    provinceId: "p-id",
    city: null,
    company: null,
    reseller: { businessName: null, type: "retailer", deliveryAddress: "Dépôt 12" },
  });
});

test("onboarding Revendeur : type absent ou invalide refusé, jamais remplacé par « wholesaler » (mission A5)", () => {
  const base = { ...emptyForm, role: "reseller", countryId: "c-id", provinceId: "p-id" };
  for (const resellerType of ["", "   ", "inconnu", "admin"]) {
    assert.deepEqual(buildOnboardingSubmission({ ...base, resellerType }), {
      ok: false,
      message: RESELLER_TYPE_REQUIRED,
    });
  }
  // Ordre du Web : le pays et la province sont contrôlés avant le type.
  assert.deepEqual(buildOnboardingSubmission({ ...base, provinceId: "", resellerType: "" }), {
    ok: false,
    message: "Veuillez sélectionner votre pays et votre province d'opération.",
  });
});
