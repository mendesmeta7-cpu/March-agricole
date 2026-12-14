// Mission A5 du 2026-11-29 (ADR-083) : pays des demandes sur production (BR-DEM-05), type de revendeur
// explicite (BR-RES-04), aucun territoire attribué d'office dans les formulaires (BR-GEO-04).
// Les règles pures sont testées directement, avec les cas absent, invalide et renseigné ; le câblage
// des actions serveur et des composants (sans banc React ni base) est vérifié sur leur source.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync } from "node:fs";
import {
  COUNTRY_PLACEHOLDER,
  DEMAND_PROVINCE_HINT,
  PRODUCTION_DEMAND_COUNTRY_MISSING,
  PROFILE_TERRITORY_HINT,
  PROVINCE_PLACEHOLDER,
  productionDemandCountry,
  savedSelection,
} from "../../src/lib/utils/territorySelection.ts";
import {
  RESELLER_TYPE_PLACEHOLDER,
  RESELLER_TYPE_REQUIRED,
  RESELLER_TYPES,
  isResellerType,
  parseResellerType,
} from "../../src/lib/utils/resellerType.ts";

const RACINE = new URL("../../", import.meta.url);
const lire = (chemin: string) => readFileSync(new URL(chemin, RACINE), "utf8");
/** Code sans les lignes de commentaire (les commentaires citent les anciennes valeurs retirées). */
const code = (chemin: string) =>
  lire(chemin)
    .split(/\r?\n/)
    .filter((ligne) => !/^\s*(\/\/|\*|\/\*)/.test(ligne))
    .join("\n");

/** Fichiers .ts et .tsx de src/ (chemins relatifs à la racine). */
function sources(dossier = "src"): string[] {
  return readdirSync(new URL(`${dossier}/`, RACINE)).flatMap((nom) => {
    const chemin = `${dossier}/${nom}`;
    if (statSync(new URL(chemin, RACINE)).isDirectory()) return sources(chemin);
    return /\.(ts|tsx)$/.test(nom) ? [chemin] : [];
  });
}

/** Corps d'une fonction exportée, de sa déclaration à la suivante. */
function corps(source: string, nom: string): string {
  const debut = source.indexOf(`export async function ${nom}`);
  assert.ok(debut >= 0, `${nom} introuvable`);
  const suivante = source.indexOf("\nexport ", debut + 1);
  return source.slice(debut, suivante === -1 ? undefined : suivante);
}

// ─── Décision 1 : pays des demandes sur production (BR-DEM-05) ──────────────

test("A5-1 : pays absent de la société → refus explicite, aucun pays inventé", () => {
  const refus = { ok: false, error: PRODUCTION_DEMAND_COUNTRY_MISSING };
  for (const societe of [null, undefined, {}, [], [null], { country_id: null }, { country_id: "" }, { country_id: "   " }]) {
    assert.deepEqual(productionDemandCountry(societe), refus, JSON.stringify(societe));
  }
  assert.match(PRODUCTION_DEMAND_COUNTRY_MISSING, /compléter son profil/);
});

test("A5-1 : pays invalide (valeur non textuelle) → refus", () => {
  const refus = { ok: false, error: PRODUCTION_DEMAND_COUNTRY_MISSING };
  for (const societe of [{ country_id: 42 }, { country_id: { id: "x" } }, { country_id: true }, "c-id", 7]) {
    assert.deepEqual(productionDemandCountry(societe), refus, JSON.stringify(societe));
  }
});

test("A5-1 : pays renseigné → pays réel de la société (objet ou tableau de jointure)", () => {
  assert.deepEqual(productionDemandCountry({ country_id: "pays-societe" }), { ok: true, countryId: "pays-societe" });
  assert.deepEqual(productionDemandCountry([{ country_id: " pays-societe " }]), { ok: true, countryId: "pays-societe" });
});

test("A5-1 : plus aucun identifiant de pays fixe dans le code", () => {
  for (const chemin of sources()) {
    assert.ok(!lire(chemin).includes("c719f958-b43c-4eff-97ec-b8aca0eae4a5"), chemin);
  }
});

// Depuis le lot E (2026-12-14, MP-3a et MP-3b appliquées) : l'action n'écrit plus elle-même, la
// fonction create_production_demand lit le pays de la société et refuse sans lui (BR-DEM-05).
test("A5-1 : create_production_demand prend le pays de la société et refuse sans lui, avec le message du Web", () => {
  const mp3a = lire("supabase/migrations/20261206000042_mp3a_demandes_par_rpc.sql");
  const debut = mp3a.indexOf("CREATE OR REPLACE FUNCTION public.create_production_demand(");
  assert.ok(debut >= 0, "fonction create_production_demand");
  const fonction = mp3a.slice(debut, mp3a.indexOf("$function$;", debut));
  assert.match(fonction, /SELECT c\.country_id INTO v_country_id/, "pays lu sur la société productrice");
  assert.match(fonction, /IF v_country_id IS NULL THEN/, "refus si le pays manque");
  assert.ok(
    fonction.includes(`RAISE EXCEPTION '${PRODUCTION_DEMAND_COUNTRY_MISSING.replace(/'/g, "''")}'`),
    "même message que le Web"
  );
  assert.ok(!/p_country_id/.test(fonction), "aucun pays reçu du client");
});

test("A5-1 : createProductionDemandAction n'envoie aucun pays et ne reprend plus la province du profil", () => {
  const action = corps(code("src/lib/actions/demands.ts"), "createProductionDemandAction");
  assert.ok(!action.includes(".insert("), "aucune insertion directe");
  assert.ok(!action.includes("p_country_id"), "aucun pays envoyé à la fonction");
  const refusProvince = action.indexOf("if (!provinceId)");
  const appel = action.indexOf('supabase.rpc("create_production_demand"');
  assert.ok(refusProvince > 0 && appel > refusProvince, "province du formulaire exigée avant l'appel");
  assert.ok(action.includes("p_province_id: provinceId,"), "province du formulaire seulement");
  assert.ok(!/reseller\??\.province_id/.test(action), "plus de province du profil reprise en silence");
});

// ─── Décision 2 : type de revendeur explicite (BR-RES-04) ───────────────────

test("A5-2 : les quatre valeurs autorisées sont inchangées (contrainte CHECK de resellers)", () => {
  assert.deepEqual([...RESELLER_TYPES], ["wholesaler", "semi_wholesaler", "retailer", "processor"]);
  const migration = lire("supabase/migrations/20260909000002_create_identity_and_actors.sql");
  assert.ok(
    migration.includes("CHECK (reseller_type IN ('wholesaler', 'semi_wholesaler', 'retailer', 'processor'))"),
    "valeurs de la base"
  );
});

test("A5-2 : type absent → refus avec message, aucun « wholesaler » par défaut", () => {
  for (const brut of [undefined, null, "", "   "]) {
    assert.deepEqual(parseResellerType(brut), { ok: false, error: RESELLER_TYPE_REQUIRED }, String(brut));
  }
  assert.match(RESELLER_TYPE_REQUIRED, /Grossiste, Demi-grossiste, Détaillant ou Transformateur/);
});

test("A5-2 : type invalide → refus", () => {
  for (const brut of ["admin", "Wholesaler", "grossiste", "wholesaler;", "company"]) {
    assert.deepEqual(parseResellerType(brut), { ok: false, error: RESELLER_TYPE_REQUIRED }, brut);
    assert.equal(isResellerType(brut), false, brut);
  }
  assert.equal(isResellerType(undefined), false);
  assert.equal(isResellerType(3), false);
});

test("A5-2 : type renseigné → valeur conservée telle que choisie", () => {
  for (const type of RESELLER_TYPES) {
    assert.deepEqual(parseResellerType(type), { ok: true, value: type });
    assert.deepEqual(parseResellerType(`  ${type} `), { ok: true, value: type });
  }
});

test("A5-2 : l'inscription refuse un type absent ou invalide avant l'appel à complete_user_onboarding", () => {
  const action = corps(code("src/lib/actions/auth.ts"), "completeOnboardingAction");
  assert.ok(!/(\|\||\?\?)\s*["']wholesaler["']/.test(action), "plus de repli « wholesaler »");
  const controle = action.indexOf('parseResellerType(formData.get("resellerType")');
  const refus = action.indexOf("if (!typeCheck.ok)");
  const appel = action.indexOf('rpc("complete_user_onboarding"');
  assert.ok(controle > 0 && refus > controle && appel > refus, "contrôle et refus avant l'appel");
  assert.ok(action.includes("resellerType = typeCheck.value;"));
});

test("A5-2 : formulaires Web sans type présélectionné", () => {
  const onboarding = code("src/components/onboarding/OnboardingForm.tsx");
  assert.ok(!onboarding.includes('useState("wholesaler")'));
  assert.ok(onboarding.includes('const [resellerType, setResellerType] = useState("");'));
  assert.ok(onboarding.includes("placeholder={RESELLER_TYPE_PLACEHOLDER}"));

  const edition = code("src/components/reseller/ResellerEditProfileDrawer.tsx");
  assert.ok(!edition.includes('currentResellerType = "wholesaler"'));
  assert.ok(!edition.includes('|| "wholesaler"'));
  assert.ok(edition.includes("parseResellerType(resellerType)"));
  assert.ok(edition.includes("placeholder={RESELLER_TYPE_PLACEHOLDER}"));
  assert.equal(RESELLER_TYPE_PLACEHOLDER, "Sélectionner un type d'activité");
});

// ─── Décision 3 : pays et province sans présélection (BR-GEO-04) ────────────

test("A5-3 : états neutres « Sélectionner un pays » et « Sélectionner une province »", () => {
  assert.equal(COUNTRY_PLACEHOLDER, "Sélectionner un pays");
  assert.equal(PROVINCE_PLACEHOLDER, "Sélectionner une province");
  assert.match(PROFILE_TERRITORY_HINT, /profil/);
  assert.match(DEMAND_PROVINCE_HINT, /demande/);
});

test("A5-3 : valeur enregistrée absente → état neutre", () => {
  for (const enregistre of [undefined, null, "", "   "]) {
    assert.equal(savedSelection(enregistre, ["p1", "p2"]), "", String(enregistre));
  }
});

test("A5-3 : valeur enregistrée invalide (hors liste) → état neutre, jamais le premier élément", () => {
  assert.equal(savedSelection("inconnue", ["p1", "p2"]), "");
  assert.equal(savedSelection("p1", []), "");
});

test("A5-3 : valeur enregistrée présente dans la liste → proposée", () => {
  assert.equal(savedSelection("p2", ["p1", "p2"]), "p2");
  assert.equal(savedSelection(" p2 ", ["p1", "p2"]), "p2");
});

test("A5-3 : plus de « COD », de premier pays ni de première province présélectionnés dans les formulaires", () => {
  const formulaires = [
    "src/components/GeographySelector.tsx",
    "src/components/demands/DemandFormModal.tsx",
    "src/components/demands/ProductionDemandModal.tsx",
    "src/components/demands/DemandResponsesModal.tsx",
  ];
  for (const chemin of formulaires) {
    const source = code(chemin);
    assert.ok(!/["']COD["']/.test(source), `${chemin} : COD`);
    assert.ok(!/countries\[0\]|provinces\[0\]|data\[0\]/.test(source), `${chemin} : premier élément`);
  }
  const selecteur = code("src/components/GeographySelector.tsx");
  assert.ok(!selecteur.includes("defaultCountryCode"));
  assert.ok(selecteur.includes("placeholder={COUNTRY_PLACEHOLDER}"));
  assert.ok(selecteur.includes("PROVINCE_PLACEHOLDER"));

  const demande = code("src/components/demands/DemandFormModal.tsx");
  assert.ok(demande.includes("savedSelection(defaultCountryId"));
  assert.ok(demande.includes("placeholder={COUNTRY_PLACEHOLDER}"));
  assert.ok(demande.includes("placeholder={PROVINCE_PLACEHOLDER}"));
  assert.ok(demande.includes("{PROFILE_TERRITORY_HINT}"), "provenance affichée");
  assert.ok(demande.includes(".filter((p) => p.country_id === countryId)"), "provinces du pays choisi");

  assert.ok(code("src/components/demands/ProductionDemandModal.tsx").includes("savedSelection(defaultProvinceId"));
  assert.ok(code("src/components/demands/DemandResponsesModal.tsx").includes("savedSelection(demand?.province_id"));
  assert.ok(code("src/components/demands/DemandResponsesModal.tsx").includes("{DEMAND_PROVINCE_HINT}"));
});
