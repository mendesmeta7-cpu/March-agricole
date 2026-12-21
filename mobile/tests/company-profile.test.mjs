// Profil de la Société (lot M6.1) : textes, vérification, coordonnées de repli et contrôle de
// saisie, comparés à CompanyProfileView.tsx et CompanyEditProfileDrawer.tsx du Web (non modifiés).
// Exécution : npm test.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

import {
  COMPANY_PROFILE_EDIT_TEXTS,
  COMPANY_PROFILE_TEXTS,
  companyContactEmail,
  companyContactPhone,
  isCompanyVerified,
  verificationTexts,
} from "../src/domain/companyProfile.ts";
import { COMPANY_PROFILE_MESSAGES, validateCompanyProfile } from "../src/domain/validation/companyProfile.ts";

const readWeb = (path) =>
  readFileSync(fileURLToPath(new URL(`../../${path}`, import.meta.url)), "utf8")
    .replace(/&apos;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/\{" "\}/g, " ")
    .replace(/\s+/g, " ");

const web = [
  "src/components/company/profile/CompanyProfileView.tsx",
  "src/components/company/profile/CompanyEditProfileDrawer.tsx",
  "src/app/dashboard/company/profile/page.tsx",
]
  .map(readWeb)
  .join("\n");

/** Textes propres au mobile (aucun équivalent sur le Web) : signalés comme tels dans le module. */
const MOBILE_ONLY = new Set(["webOnly", "editRights", "saving"]);

test("textes du profil et du formulaire repris du Web, mot pour mot (hors textes propres au mobile)", () => {
  for (const [name, texts] of [
    ["COMPANY_PROFILE_TEXTS", COMPANY_PROFILE_TEXTS],
    ["COMPANY_PROFILE_EDIT_TEXTS", COMPANY_PROFILE_EDIT_TEXTS],
    ["COMPANY_PROFILE_MESSAGES", COMPANY_PROFILE_MESSAGES],
  ]) {
    for (const [key, value] of Object.entries(texts)) {
      if (MOBILE_ONLY.has(key)) continue;
      assert.ok(web.includes(value), `${name}.${key} : ${value}`);
    }
  }
  for (const verified of [true, false]) {
    const { title, description } = verificationTexts(verified);
    assert.ok(web.includes(title), title);
    assert.ok(web.includes(description), description);
  }
});

test("textes propres au mobile : ni bouton factice, ni rôle supposé", () => {
  // Mot de passe, sessions et suppression du compte : dans l'application depuis l'ADR-107.
  assert.match(COMPANY_PROFILE_TEXTS.webOnly, /« Sécurité et session »/);
  assert.ok(!/Radiza Web/.test(COMPANY_PROFILE_TEXTS.webOnly), "plus rien n'est renvoyé vers le Web");
  assert.match(COMPANY_PROFILE_TEXTS.editRights, /le serveur le vérifie/);
  // Le Web écrit « Propriétaire du compte » en dur ; le mobile ne l'affirme pas.
  for (const value of Object.values(COMPANY_PROFILE_TEXTS)) assert.ok(!/Propriétaire du compte/.test(value), value);
});

test("vérification : seul le statut « verified » donne le badge", () => {
  assert.ok(isCompanyVerified({ verificationStatus: "verified" }));
  for (const status of ["pending", "rejected", "", "VERIFIED"]) assert.ok(!isCompanyVerified({ verificationStatus: status }), status);
});

test("coordonnées affichées : numéro et e-mail publics de la société seulement, jamais le numéro personnel ni l'adresse de connexion (décisions du 2026-12-03)", () => {
  assert.equal(companyContactPhone({ phone: "+243 81", personalPhone: "+243 99" }), "+243 81");
  assert.equal(companyContactPhone({ phone: null, personalPhone: "+243 99" }), null);
  assert.equal(companyContactPhone({ phone: "", personalPhone: "+243 99" }), null);
  assert.equal(companyContactPhone({ phone: "", personalPhone: null }), null);
  assert.equal(companyContactEmail({ email: "contact@ferme.cd", accountEmail: "compte@ferme.cd" }), "contact@ferme.cd");
  assert.equal(companyContactEmail({ email: null, accountEmail: "compte@ferme.cd" }), null);
  assert.equal(companyContactEmail({ email: "", accountEmail: "compte@ferme.cd" }), null);
  assert.equal(companyContactEmail({ email: null, accountEmail: null }), null);
});

test("contrôle de saisie : raison sociale d'au moins 2 caractères, champs vides enregistrés vides", () => {
  const draft = { name: "  Ferme de Maluku  ", description: "", phone: " +243 810 ", email: "  ", city: "Kinshasa", address: "" };
  assert.deepEqual(validateCompanyProfile(draft), {
    ok: true,
    value: { name: "Ferme de Maluku", description: null, phone: "+243 810", email: null, city: "Kinshasa", address: null },
  });
  for (const name of ["", " ", "A", " B "]) {
    assert.deepEqual(validateCompanyProfile({ ...draft, name }), { ok: false, error: COMPANY_PROFILE_MESSAGES.nameRequired }, name);
  }
  assert.ok(validateCompanyProfile({ ...draft, name: "AB" }).ok);
});
