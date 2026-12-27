// Mission A5 du 2026-11-29 (ADR-083) : mêmes règles sur Radiza Mobile que sur le Web — type de
// revendeur explicite (BR-RES-04), aucun territoire attribué d'office (BR-GEO-04), pays des demandes
// sur production décidé par le serveur (BR-DEM-05). Textes et résultats comparés aux modules du Web ;
// le câblage des écrans (sans banc React Native) est vérifié sur leur source.
// Exécution : npm test.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

import {
  COUNTRY_PLACEHOLDER,
  DEMAND_PROVINCE_HINT,
  PROFILE_TERRITORY_HINT,
  PROVINCE_PLACEHOLDER,
  savedSelection,
} from "../src/domain/territorySelection.ts";
import {
  RESELLER_TYPE_PLACEHOLDER,
  RESELLER_TYPE_REQUIRED,
  RESELLER_TYPES,
  buildOnboardingSubmission,
  isResellerType,
  parseResellerType,
} from "../src/domain/validation/access.ts";
import { PROFILE_MESSAGES, validateGeneralProfile } from "../src/domain/validation/profile.ts";

const webTerritory = await import(new URL("../../src/lib/utils/territorySelection.ts", import.meta.url).href);
const webResellerType = await import(new URL("../../src/lib/utils/resellerType.ts", import.meta.url).href);

const lire = (chemin) => readFileSync(fileURLToPath(new URL(`../${chemin}`, import.meta.url)), "utf8");
/** Code sans les lignes de commentaire (les commentaires citent les anciennes valeurs retirées). */
const code = (chemin) =>
  lire(chemin)
    .split(/\r?\n/)
    .filter((ligne) => !/^\s*(\/\/|\*|\/\*)/.test(ligne))
    .join("\n");

const emptyForm = {
  role: "reseller",
  phone: "",
  countryId: "c-id",
  provinceId: "p-id",
  city: "",
  companyName: "",
  companyPhone: "",
  companyAddress: "",
  companyDescription: "",
  businessName: "",
  resellerType: "",
  deliveryAddress: "",
};

// ─── Type de revendeur (BR-RES-04) ──────────────────────────────────────────

test("type de revendeur : mêmes valeurs, mêmes textes que le Web", () => {
  assert.deepEqual([...RESELLER_TYPES], [...webResellerType.RESELLER_TYPES]);
  assert.equal(RESELLER_TYPE_REQUIRED, webResellerType.RESELLER_TYPE_REQUIRED);
  assert.equal(RESELLER_TYPE_PLACEHOLDER, webResellerType.RESELLER_TYPE_PLACEHOLDER);
  assert.equal(PROFILE_MESSAGES.resellerTypeRequired, webResellerType.RESELLER_TYPE_REQUIRED);
});

test("type de revendeur : absent, invalide ou renseigné, même verdict que le Web", () => {
  const cas = [undefined, null, "", "   ", "admin", "Wholesaler", "grossiste", ...RESELLER_TYPES, " retailer "];
  for (const brut of cas) {
    const web = webResellerType.parseResellerType(brut);
    const mobile = parseResellerType(brut);
    assert.equal(mobile, web.ok ? web.value : null, String(brut));
    assert.equal(isResellerType(brut), webResellerType.isResellerType(brut), String(brut));
  }
});

test("onboarding Revendeur : sans type valide, aucune inscription envoyée", () => {
  for (const resellerType of ["", "  ", "inconnu"]) {
    assert.deepEqual(buildOnboardingSubmission({ ...emptyForm, resellerType }), {
      ok: false,
      message: RESELLER_TYPE_REQUIRED,
    });
  }
  const ok = buildOnboardingSubmission({ ...emptyForm, resellerType: "processor" });
  assert.equal(ok.ok, true);
  assert.equal(ok.submission.reseller.type, "processor");
});

test("profil Revendeur : type vide ou invalide refusé avec le message du Web, type enregistré conservé", () => {
  const draft = { fullName: "Nom Titulaire", businessName: "", resellerType: "", phone: "" };
  assert.deepEqual(validateGeneralProfile(draft), { ok: false, errors: { resellerType: RESELLER_TYPE_REQUIRED } });
  assert.deepEqual(validateGeneralProfile({ ...draft, resellerType: "autre" }), {
    ok: false,
    errors: { resellerType: RESELLER_TYPE_REQUIRED },
  });
  assert.equal(validateGeneralProfile({ ...draft, resellerType: "semi_wholesaler" }).value.resellerType, "semi_wholesaler");
});

test("type de revendeur : plus de valeur par défaut dans les écrans", () => {
  assert.ok(!lire("src/domain/validation/access.ts").includes("DEFAULT_RESELLER_TYPE"));
  assert.ok(!lire("src/domain/validation/access.ts").includes("normalizeResellerType"));
  const onboarding = code("src/components/access/OnboardingForm.tsx");
  assert.ok(onboarding.includes('useState<ResellerType | "">("")'));
  const edition = code("app/reseller/profile/edit.tsx");
  assert.ok(!edition.includes("DEFAULT_RESELLER_TYPE"));
  assert.ok(edition.includes("placeholder={RESELLER_TYPE_PLACEHOLDER}"));
});

// ─── Pays et province (BR-GEO-04) ───────────────────────────────────────────

test("territoire : mêmes textes que le Web", () => {
  assert.equal(COUNTRY_PLACEHOLDER, webTerritory.COUNTRY_PLACEHOLDER);
  assert.equal(PROVINCE_PLACEHOLDER, webTerritory.PROVINCE_PLACEHOLDER);
  assert.equal(PROFILE_TERRITORY_HINT, webTerritory.PROFILE_TERRITORY_HINT);
  assert.equal(DEMAND_PROVINCE_HINT, webTerritory.DEMAND_PROVINCE_HINT);
  assert.equal(COUNTRY_PLACEHOLDER, "Sélectionner un pays");
  assert.equal(PROVINCE_PLACEHOLDER, "Sélectionner une province");
});

test("territoire : valeur enregistrée absente, invalide ou présente, même résultat que le Web", () => {
  const options = ["p1", "p2"];
  for (const enregistre of [undefined, null, "", "  ", "inconnue", "p2", " p1 "]) {
    assert.equal(savedSelection(enregistre, options), webTerritory.savedSelection(enregistre, options), String(enregistre));
  }
  assert.equal(savedSelection(undefined, options), "", "jamais le premier élément");
  assert.equal(savedSelection("p2", options), "p2");
});

test("territoire : plus de « COD », de premier pays ni de première province présélectionnés", () => {
  for (const chemin of [
    "src/domain/geography.ts",
    "src/components/access/GeographyFields.tsx",
    "src/components/reseller/DemandForm.tsx",
    "app/reseller/demands/production/[productionId].tsx",
  ]) {
    const source = code(chemin);
    assert.ok(!/["']COD["']|DEFAULT_COUNTRY_CODE/.test(source), `${chemin} : COD`);
    assert.ok(!/countries\[0\]|provinces\??\.?\[0\]|data\[0\]/.test(source), `${chemin} : premier élément`);
  }
  const champs = code("src/components/access/GeographyFields.tsx");
  assert.ok(champs.includes("COUNTRY_PLACEHOLDER") && champs.includes("PROVINCE_PLACEHOLDER"));

  const demande = code("src/components/reseller/DemandForm.tsx");
  assert.ok(demande.includes("savedSelection(options.resellerCountryId"));
  // Aide de la partie « Territoire » du formulaire (FormSection), seulement si le profil a rempli un champ.
  assert.ok(demande.includes("description={territoryFromProfile ? PROFILE_TERRITORY_HINT : undefined}"), "provenance affichée");
  assert.ok(demande.includes('setProvinceId("");'), "province vidée au changement de pays");

  assert.ok(code("app/reseller/demands/production/[productionId].tsx").includes("savedSelection(options.resellerProvinceId"));
  assert.ok(code("app/reseller/demands/accept/[demandId]/[responseId].tsx").includes("DEMAND_PROVINCE_HINT"));
});

// ─── Pays des demandes sur production (BR-DEM-05) ───────────────────────────

test("demande sur production : aucun pays envoyé par l'application, le serveur prend celui de la société", () => {
  const source = lire("src/domain/demands.ts");
  const debut = source.indexOf("export interface ProductionDemandInput");
  const corps = source.slice(debut, source.indexOf("}", debut));
  assert.ok(debut > 0);
  assert.ok(!/country/i.test(corps), "aucun champ pays");
  assert.ok(corps.includes("provinceId: string;"));
});
