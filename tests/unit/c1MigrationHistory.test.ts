// Chantier C1 (ADR-076) : scripts de rapprochement de l'historique des migrations et migration
// de rattrapage 037. Vérifie que les scripts couvrent exactement les 34 fichiers rapprochés du
// dépôt, sans recouvrement, et qu'aucune migration encore préparée n'est rangée là où un outil
// l'appliquerait automatiquement. Depuis la séance 2 (ADR-090, 2026-12-09/10), les migrations 034,
// 035 et 037 appliquées en production sont rangées dans supabase/migrations sans modification.
// Phase 3 : la 038 (ADR-096, 2026-12-13), MP-6, version 20261203000040 (ADR-097, 2026-12-13), puis MP-2,
// version 20261203000039, et MP-5, version 20261203000041 (ADR-098, 2026-12-14, MP-5 dans sa forme sans
// DROP), puis MP-3a, version 20261206000042, et MP-4, version 20261207000044 (ADR-099, 2026-12-14, lot C),
// et enfin MP-3b, version 20261206000043 (ADR-100, 2026-12-14, lot D), appliquées par execute_sql et
// inscrites dans l'historique, y sont rangées de même. P2 de la mise en production (ADR-108, 2026-12-21) :
// les 045 à 051, la 053 puis la 036, appliquées par execute_sql et inscrites dans l'historique (53 lignes),
// y sont rangées de même, puis la 052 pendant P4 (même jour). Le dossier compte 54 fichiers : les 34 rapprochés,
// les 3 de la séance 2, les 7 de la phase 3, les 9 de P2 et la 052 de P4, vérifiés par leur empreinte.
// ADR-110 (2026-12-27) : la 054 (refus d'une proposition) et la 055 (notifications du téléphone) sont préparées
// dans supabase/pending, appliquées nulle part. Une fois appliquées en production, elles rejoindront le dossier.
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
// Migrations de la phase 3 appliquées en production (ADR-096 à ADR-100), rangées sans modification.
const PHASE_3: Record<string, string> = {
  "20261203000038_security_definer_hardening.sql": "874d91bf69cb7103cb6bbbb5052a8fc06e1898f770692b2fa42cd2effa2a9431",
  "20261203000040_mp6_zones_livraison_visibilite.sql": "5a94a323368dc3cdc032ed631e910909eb216e7959f46e99af7fa80cca2f56c5",
  "20261203000039_mp2_onboarding_type_explicite.sql": "1f8632aeec2ffb050630967f360992e925c55e021d44ab439f2783ad24117d61",
  "20261203000041_mp5_min_order_le_marketable.sql": "51e8b08d3a6799516fb2e1b6601c60d544176c627e1fbee60647026ef926b474",
  "20261206000042_mp3a_demandes_par_rpc.sql": "b31a81934eda0e85baf0ef07fb091913afc7aef6a90828a463150f227af76d9f",
  "20261207000044_mp4_creation_campagne_par_rpc.sql": "afc2ed990e9b1031249beef3e621e053447f1f3d981a733ad143827b8221e1bf",
  "20261206000043_mp3b_fermeture_ecriture_directe_demandes.sql": "bedb95b87b028d4d2903c219584599b82819d22de8b51bc2161a817e54216939",
};
// Migrations de P2 appliquées en production le 2026-12-21 (ADR-108), rangées sans modification.
const P2: Record<string, string> = {
  "20261218000045_mp1_date_livraison_estimee.sql": "4865d3c88d10d88e2a3ed7d69b2a6f38fbed90198a285473f1c31179994848be",
  "20261218000046_d12_fuseaux_provinces.sql": "3dd470a255ce29c8a0faf0524fb7651c60e4ca14cfba1363bffa7f8ee28acd58",
  "20261218000047_d26_campagnes_creation_ouverture.sql": "a77b1d6d8f628ad9e93aeb159b2b1c9459a3ab97ee95950da91040fa021e1a44",
  "20261218000048_accents_messages_destinations.sql": "33e04135bfae94dfb2476f7b78f3a4b49d02d6476de235bf883542c6953502b5",
  "20261218000049_a5_retrait_defaut_wholesaler.sql": "5b89ade7292cd115352d507a9bfb4cc6574410a581b19e775542408b84380874",
  "20261218000050_ux4b_tendance_demandes.sql": "8080c9a6b144f7bae740da48efe3b1b7ddadfb87c30d563d63895e709cd6c970",
  "20261218000051_d23_suppression_compte.sql": "70189a8ac19b991072dd76830551d15ac8121de4ccd3fdd3d40428494fc1e46b",
  "20261219000053_d23_minimisation_donnees.sql": "cc673491bedfc8264e485956e06dc6a829bfbde042a4dc1af54110a333e01fbf",
  "20261124000036_drop_legacy_company_product_notes.sql": "11b54ada8e102e559b09688bdff9dfc0d06381cddfad276519a8ea3e9384a413",
};
// Migration de P4 appliquée en production le 2026-12-21 (ADR-108, suite), rangée sans modification.
const P4: Record<string, string> = {
  "20261218000052_mp7b_photos_dossier_societe.sql": "e15243e5fb3996855d5f908f99b4a423f9be294de0f5f9c8c41de047326cb0c8",
};
// Migrations préparées, non appliquées en production (ADR-110).
const PREPAREES = ["20261227000054_refus_proposition_revendeur.sql", "20261227000055_notifications_push.sql"];
const RANGEES = { ...SEANCE_2, ...PHASE_3, ...P2, ...P4 };
const fichiersC1 = fichiers.filter((f) => !(f in RANGEES));

test("dépôt : 54 migrations appliquées, les 34 du rapprochement C1, les 3 de la séance 2, les 7 de la phase 3, les 9 de P2 et la 052 de P4, aucune migration préparée parmi elles", () => {
  assert.equal(fichiers.length, 54);
  assert.deepEqual(fichiers.filter((f) => f in RANGEES), Object.keys(RANGEES).sort());
  for (const [f, sha] of Object.entries(RANGEES)) {
    assert.equal(empreinte(`supabase/migrations/${f}`), sha, `${f} rangé sans modification`);
    assert.ok(!existsSync(new URL(`supabase/pending/${f}`, RACINE)), `${f} retiré de supabase/pending`);
  }
  assert.equal(fichiersC1.length, 34);
  assert.ok(!fichiersC1.some((f) => /^2026112|^202612/.test(f)));
  // Migrations préparées : exactement la 054 et la 055, chacune avec son retour arrière et son avertissement.
  const preparees = readdirSync(new URL("supabase/pending/", RACINE)).filter((f) => /^\d{14}_.+\.sql$/.test(f) && !f.endsWith(".rollback.sql")).sort();
  assert.deepEqual(preparees, PREPAREES);
  for (const f of PREPAREES) {
    assert.ok(!fichiers.includes(f), `${f} : pas encore parmi les migrations appliquées`);
    assert.ok(existsSync(new URL(`supabase/pending/${f.replace(/\.sql$/, ".rollback.sql")}`, RACINE)), `${f} : retour arrière prêt`);
    assert.match(lire(`supabase/pending/${f}`).slice(0, 2500), /NON APPLIQUÉE/, `${f} : avertissement en tête`);
  }
  // La 036 n'a pas de fichier de retour arrière (procédure écrite dans son en-tête).
  for (const f of [...Object.keys(PHASE_3), ...Object.keys(P2).filter((f) => !/^20261124000036_/.test(f)), ...Object.keys(P4)]) {
    assert.ok(existsSync(new URL(`supabase/pending/${f.replace(/\.sql$/, ".rollback.sql")}`, RACINE)), `${f} : retour arrière conservé dans supabase/pending`);
  }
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
