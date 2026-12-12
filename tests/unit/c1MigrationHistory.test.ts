// Chantier C1 (ADR-076) : scripts de rapprochement de l'historique des migrations et migration
// de rattrapage 037. Vérifie que les scripts couvrent exactement les 34 fichiers rapprochés du
// dépôt, sans recouvrement, et qu'aucune migration encore préparée n'est rangée là où un outil
// l'appliquerait automatiquement. Depuis la séance 2 (ADR-090, 2026-12-09/10), les migrations 034,
// 035 et 037 appliquées en production sont rangées dans supabase/migrations sans modification :
// le dossier compte 37 fichiers, les 34 rapprochés et ces 3, vérifiés par leur empreinte.
import { test } from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { existsSync, readdirSync, readFileSync } from "node:fs";

const RACINE = new URL("../../", import.meta.url);
const lire = (chemin: string) => readFileSync(new URL(chemin, RACINE), "utf8");
const empreinte = (chemin: string) => createHash("sha256").update(readFileSync(new URL(chemin, RACINE))).digest("hex");
const OPS = "supabase/operations/";
const A = lire(`${OPS}2026-11-24_c1_rapprochement_historique_A.sql`);
const B = lire(`${OPS}2026-11-24_c1_rapprochement_historique_B.sql`);
const R = lire(`${OPS}2026-11-24_c1_rapprochement_historique_retour_arriere.sql`);
const fichiers = readdirSync(new URL("supabase/migrations/", RACINE)).filter((f) => /^\d{14}_.+\.sql$/.test(f)).sort();
const versionsInserees = (sql: string) =>
  [...sql.matchAll(/^\s+\('(\d{14})', '([a-z0-9_]+)', NULL, '/gm)].map((m) => `${m[1]}_${m[2]}.sql`);
const renumerotees = [...A.matchAll(/^\s+\('\d{14}', '(\d{14})', '([a-z0-9_]+)'\)/gm)].map((m) => `${m[1]}_${m[2]}.sql`);
const INCHANGEES = [
  "20261011000026_auth_onboarding_and_provisional_role.sql",
  "20261013000027_enforce_intended_role_locking.sql",
  "20261015000028_set_oauth_intended_role.sql",
  "20261030112554_auth_user_has_password.sql",
];
// Migrations appliquées en production pendant la séance 2 (ADR-090), rangées sans modification.
const SEANCE_2: Record<string, string> = {
  "20261118000034_revoke_anon_select_campaign_depots.sql": "1add1a6c069fce6264e952ab3783eeed2790f84503ad263e7c5824af5de0cb0a",
  "20261124000035_private_company_product_notes.sql": "bc294c4bfea97e25695803ad739b9e8d4d8702c55647bdb6c8f0b77c0e97cc9c",
  "20261124000037_drop_stale_products_select_active.sql": "338f253d0f209e34929740a4763e70a6894d2d1daa27e9514f34d95010bab431",
};
const fichiersC1 = fichiers.filter((f) => !(f in SEANCE_2));

test("dépôt : 37 migrations appliquées, les 34 du rapprochement C1 et les 3 de la séance 2, aucune migration préparée parmi elles", () => {
  assert.equal(fichiers.length, 37);
  assert.deepEqual(fichiers.filter((f) => f in SEANCE_2), Object.keys(SEANCE_2).sort());
  for (const [f, sha] of Object.entries(SEANCE_2)) {
    assert.equal(empreinte(`supabase/migrations/${f}`), sha, `${f} rangé sans modification`);
    assert.ok(!existsSync(new URL(`supabase/pending/${f}`, RACINE)), `${f} retiré de supabase/pending`);
  }
  assert.equal(fichiersC1.length, 34);
  assert.ok(!fichiersC1.some((f) => /^2026112/.test(f)));
  assert.ok(!fichiers.some((f) => /^20261124000036_|^20261203|^20261206|^20261207/.test(f)), "036 et migrations 038 à 044 toujours préparées");
});

test("C1 : renumérotées + inchangées + variante A + variante B = les 34 fichiers rapprochés, sans doublon", () => {
  const a = versionsInserees(A);
  const b = versionsInserees(B);
  assert.equal(renumerotees.length, 10);
  assert.equal(a.length, 15);
  assert.equal(b.length, 5);
  const tous = [...renumerotees, ...INCHANGEES, ...a, ...b].sort();
  assert.deepEqual(tous, fichiersC1);
  assert.equal(new Set(tous).size, 34);
});

test("C1 : marquage honnête des inscriptions", () => {
  assert.equal((A.match(/'rapprochement-2026-11-24 : prouvée'\)/g) ?? []).length, 14);
  assert.match(A, /\('20260923000019', 'enforce_reseller_regional_eligibility', NULL, 'rapprochement-2026-11-24 : fortement étayée'\)/);
  assert.equal((B.match(/'rapprochement-2026-11-24 : remplacée, application non prouvée'\)/g) ?? []).length, 5);
  for (const v of ["011", "012", "013", "020", "025"]) assert.doesNotMatch(A, new RegExp(`\\('\\d{11}${v}', '[a-z_]+', NULL`));
});

test("C1 : scripts non exécutés, sans commande CLI, avec copie de sauvegarde et retour arrière", () => {
  for (const sql of [A, B, R]) {
    assert.match(sql, /OPÉRATION NON EXÉCUTÉE — AUTORISATION EXPLICITE REQUISE/);
    const code = sql.split("\n").filter((l) => !l.trim().startsWith("--")).join("\n");
    assert.doesNotMatch(code, /migration repair|db push|DROP TABLE/i);
  }
  assert.match(A, /CREATE TABLE supabase_migrations\.schema_migrations_avant_rapprochement_20261124 AS/);
  assert.match(A, /REVOKE ALL ON TABLE supabase_migrations\.schema_migrations_avant_rapprochement_20261124 FROM PUBLIC, anon, authenticated;/);
  assert.match(R, /INSERT INTO supabase_migrations\.schema_migrations\s+SELECT \* FROM supabase_migrations\.schema_migrations_avant_rapprochement_20261124;/);
});

test("037 : rattrapage limité à la politique products_select_active", () => {
  const f = "supabase/migrations/20261124000037_drop_stale_products_select_active.sql";
  assert.ok(existsSync(new URL(f, RACINE)));
  const sql = lire(f);
  // En-tête d'origine conservé : le fichier a été rangé sans modification (empreinte vérifiée plus haut).
  assert.match(sql, /NON APPLIQUÉE — AUTORISATION EXPLICITE REQUISE/);
  const instructions = sql.split("\n").filter((l) => !l.trim().startsWith("--") && l.trim() !== "").join("\n")
    .split(";").map((s) => s.trim()).filter(Boolean);
  assert.deepEqual(instructions, ['DROP POLICY IF EXISTS "products_select_active" ON public.products']);
  const m008 = lire("supabase/migrations/20260909000008_create_rls_policies.sql");
  assert.match(m008, /CREATE POLICY "products_select_active" ON public\.products/);
});
