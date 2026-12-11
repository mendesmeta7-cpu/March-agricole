// Profil Revendeur (lot M3.1) : libellés, affichage et contrôles de saisie, comparés aux fichiers du Web
// (ResellerProfileView, ResellerEditProfileDrawer, ResellerEditLocationDrawer, actions resellers).
// Exécution : npm test. Les valeurs d'entrée sont des cas de test, pas des données affichées.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

import {
  ADDRESS_MISSING_TEXT,
  NOT_PROVIDED,
  PHONE_MISSING_TEXT,
  RESELLER_TYPE_DESCRIPTIONS,
  RESELLER_TYPE_EDIT_OPTIONS,
  RESELLER_TYPE_LABELS,
  TERRITORY_CHANGE_WARNING,
  TERRITORY_RULE_TEXT,
  profileInitials,
  resellerDisplayName,
  resellerTypeDescription,
  resellerTypeLabel,
  territoryShortLabel,
} from "../src/domain/profile.ts";
import { PROFILE_MESSAGES, validateGeneralProfile, validateLocation } from "../src/domain/validation/profile.ts";

const webRoot = join(dirname(fileURLToPath(import.meta.url)), "..", "..");
const readWeb = (path) => readFileSync(join(webRoot, path), "utf8");
const VIEW = "src/components/reseller/ResellerProfileView.tsx";
const EDIT = "src/components/reseller/ResellerEditProfileDrawer.tsx";
const LOCATION = "src/components/reseller/ResellerEditLocationDrawer.tsx";

/**
 * Texte JSX du Web ramené au texte affiché : balises de mise en forme (`<strong>`) et `{" "}` retirés,
 * apostrophes décodées, espaces et retours à la ligne normalisés.
 */
const flat = (text) =>
  text
    .replace(/<\/?(strong|em|b|span)\b[^>]*>/g, "")
    .replace(/\{" "\}/g, " ")
    .replace(/&apos;/g, "'")
    .replace(/\s+/g, " ");

/** { clé: "texte" } d'un objet littéral du Web. */
function webRecord(source, name) {
  const start = source.indexOf(`const ${name}`);
  assert.ok(start >= 0, name);
  const body = source.slice(start, source.indexOf("};", start));
  return Object.fromEntries([...body.matchAll(/(\w+):\s*"([^"]+)"/g)].map(([, key, value]) => [key, value]));
}

test("typologies : libellés et descriptions de la page profil du Web", () => {
  const view = readWeb(VIEW);
  assert.deepEqual({ ...RESELLER_TYPE_LABELS }, webRecord(view, "RESELLER_TYPE_LABELS"));
  assert.deepEqual({ ...RESELLER_TYPE_DESCRIPTIONS }, webRecord(view, "RESELLER_TYPE_DESCRIPTIONS"));
  assert.equal(resellerTypeLabel("retailer"), "Détaillant");
  assert.equal(resellerTypeLabel("inconnu"), "Revendeur", "repli du Web");
  assert.equal(resellerTypeLabel(null), "Non renseignée", "aucune typologie supposée");
  assert.equal(resellerTypeDescription("processor"), RESELLER_TYPE_DESCRIPTIONS.processor);
  assert.equal(resellerTypeDescription(null), null);
  assert.equal(resellerTypeDescription("inconnu"), null);
});

test("choix du formulaire de modification : ceux du Web, dans le même ordre", () => {
  const edit = readWeb(EDIT);
  const web = [...edit.matchAll(/\{ value: "(\w+)", label: "([^"]+)" \}/g)].map(([, value, label]) => ({ value, label }));
  assert.deepEqual(RESELLER_TYPE_EDIT_OPTIONS.map((o) => ({ ...o })), web);
});

test("textes de la page profil et du formulaire de territoire repris du Web", () => {
  const view = flat(readWeb(VIEW));
  const location = flat(readWeb(LOCATION));
  assert.ok(view.includes(NOT_PROVIDED));
  assert.ok(view.includes(PHONE_MISSING_TEXT));
  assert.ok(view.includes(ADDRESS_MISSING_TEXT));
  assert.ok(view.includes(TERRITORY_RULE_TEXT));
  assert.ok(location.includes(TERRITORY_CHANGE_WARNING));
});

test("messages de contrôle : ceux des formulaires du Web", () => {
  assert.ok(readWeb(EDIT).includes(PROFILE_MESSAGES.fullNameRequired));
  const location = flat(readWeb(LOCATION));
  assert.ok(location.includes(PROFILE_MESSAGES.provinceRequired));
  assert.ok(location.includes(PROFILE_MESSAGES.confirmationRequired));
});

test("nom affiché et initiales : même règle que le Web", () => {
  assert.equal(resellerDisplayName({ businessName: "Établissement A", fullName: "Titulaire B" }), "Établissement A");
  assert.equal(resellerDisplayName({ businessName: "  ", fullName: "Titulaire B" }), "Titulaire B");
  assert.equal(resellerDisplayName({ businessName: null, fullName: null }), "Revendeur");
  assert.equal(profileInitials("Établissement de test"), "ÉD");
  assert.equal(profileInitials("  deux   espaces "), "DE");
  assert.equal(profileInitials("Revendeur"), "RE");
  assert.equal(profileInitials("x"), "X");
});

test("territoire résumé : province et code du pays, chacun omis s'il manque", () => {
  assert.equal(territoryShortLabel({ provinceName: "Province A", countryCode: "AAA" }), "Province A, AAA");
  assert.equal(territoryShortLabel({ provinceName: "Province A", countryCode: null }), "Province A");
  assert.equal(territoryShortLabel({ provinceName: null, countryCode: null }), "Territoire non renseigné");
});

test("profil général : nom complet obligatoire (2 caractères), champs facultatifs vides → null", () => {
  const draft = { fullName: " Nom Titulaire ", businessName: "  ", resellerType: "retailer", phone: "" };
  assert.deepEqual(validateGeneralProfile(draft), {
    ok: true,
    value: { fullName: "Nom Titulaire", businessName: null, resellerType: "retailer", phone: null },
  });
  assert.deepEqual(validateGeneralProfile({ ...draft, fullName: " a " }), {
    ok: false,
    errors: { fullName: PROFILE_MESSAGES.fullNameRequired },
  });
  const badType = validateGeneralProfile({ ...draft, resellerType: "autre" });
  assert.equal(badType.ok, false);
  assert.ok(badType.errors.resellerType);
  assert.deepEqual(validateGeneralProfile({ ...draft, businessName: " Boutique ", phone: " +000 " }).value, {
    fullName: "Nom Titulaire",
    businessName: "Boutique",
    resellerType: "retailer",
    phone: "+000",
  });
});

test("territoire : province et confirmation obligatoires, ville et adresse facultatives", () => {
  const draft = { provinceId: "p-1", city: " Ville ", deliveryAddress: "", confirmed: true };
  assert.deepEqual(validateLocation(draft), {
    ok: true,
    value: { provinceId: "p-1", city: "Ville", deliveryAddress: null },
  });
  assert.deepEqual(validateLocation({ ...draft, provinceId: null, confirmed: false }), {
    ok: false,
    errors: { province: PROFILE_MESSAGES.provinceRequired, confirmation: PROFILE_MESSAGES.confirmationRequired },
  });
  assert.deepEqual(validateLocation({ ...draft, confirmed: false }), {
    ok: false,
    errors: { confirmation: PROFILE_MESSAGES.confirmationRequired },
  });
});
