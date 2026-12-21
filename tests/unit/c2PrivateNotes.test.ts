// Chantier C2 (ADR-076) : notes internes des produits dans une table privée.
// Vérifie la cohérence des migrations (035, 036, retour arrière) et l'absence de toute lecture ou
// écriture de la colonne héritée company_products.notes dans le code Web. La 035 a été appliquée en
// production pendant la séance 2 (ADR-090, 2026-12-10) et rangée dans supabase/migrations sans
// modification ; la 036 l'a été pendant P2 (ADR-108, 2026-12-21), rangée de même ; le retour arrière
// de la 035 reste dans supabase/pending.
import { test } from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const RACINE = new URL("../../", import.meta.url);
const lire = (chemin: string) => readFileSync(new URL(chemin, RACINE), "utf8");
const empreinte = (chemin: string) => createHash("sha256").update(readFileSync(new URL(chemin, RACINE))).digest("hex");
const M035 = "supabase/migrations/20261124000035_private_company_product_notes.sql";
const SHA_M035 = "bc294c4bfea97e25695803ad739b9e8d4d8702c55647bdb6c8f0b77c0e97cc9c";
const R035 = "supabase/pending/20261124000035_private_company_product_notes.rollback.sql";
const M036 = "supabase/migrations/20261124000036_drop_legacy_company_product_notes.sql";
const SHA_M036 = "11b54ada8e102e559b09688bdff9dfc0d06381cddfad276519a8ea3e9384a413";
const sansCommentaires = (sql: string) =>
  sql
    .split("\n")
    .filter((l) => !l.trim().startsWith("--"))
    .join("\n");

function fichiersSource(dossier: string): string[] {
  const out: string[] = [];
  for (const nom of readdirSync(dossier)) {
    const chemin = join(dossier, nom);
    if (statSync(chemin).isDirectory()) out.push(...fichiersSource(chemin));
    else if (/\.(ts|tsx)$/.test(nom)) out.push(chemin);
  }
  return out;
}

test("migrations C2 : 035 et 036 appliquées et rangées sans modification, retour arrière de la 035 conservé", () => {
  for (const f of [M035, R035, M036]) assert.ok(existsSync(new URL(f, RACINE)), `${f} présent`);
  assert.equal(empreinte(M035), SHA_M035, "035 rangée sans modification");
  assert.equal(empreinte(M036), SHA_M036, "036 rangée sans modification");
  const appliquees = readdirSync(new URL("supabase/migrations/", RACINE));
  assert.deepEqual(
    appliquees.filter((f) => /_03[56]_|000036_|private_company_product_notes|legacy_company_product_notes/.test(f)),
    ["20261124000035_private_company_product_notes.sql", "20261124000036_drop_legacy_company_product_notes.sql"],
    "035 et 036 rangées dans supabase/migrations"
  );
  const preparees = readdirSync(new URL("supabase/pending/", RACINE));
  assert.ok(!preparees.includes("20261124000035_private_company_product_notes.sql"), "035 retirée de supabase/pending");
  assert.ok(!preparees.includes("20261124000036_drop_legacy_company_product_notes.sql"), "036 retirée de supabase/pending");
  // En-têtes d'origine conservés : les fichiers ont été rangés sans modification (empreintes vérifiées ci-dessus).
  assert.match(lire(M035), /NON APPLIQUÉE — AUTORISATION EXPLICITE REQUISE/);
  assert.match(lire(M036), /NON APPLIQUÉE — AUTORISATION EXPLICITE REQUISE/);
  assert.match(lire(R035), /NE PAS EXÉCUTER SANS AUTORISATION EXPLICITE/);
});

test("035 : table privée fermée aux visiteurs, réservée aux membres, sans accès administrateur", () => {
  const sql = sansCommentaires(lire(M035));
  assert.match(sql, /REVOKE ALL ON TABLE public\.company_product_private_notes FROM PUBLIC, anon, authenticated;/);
  assert.doesNotMatch(sql, /GRANT[^;]*company_product_private_notes[^;]*\banon\b/);
  assert.match(sql, /ENABLE ROW LEVEL SECURITY/);
  const politique = /CREATE POLICY company_product_private_notes_member[\s\S]*?;/.exec(sql)?.[0] ?? "";
  assert.match(politique, /TO authenticated/);
  assert.match(politique, /USING \(public\.is_company_member\(company_id\)\)/);
  assert.match(politique, /WITH CHECK \(public\.is_company_member\(company_id\)\)/);
  assert.doesNotMatch(politique, /admin/i);
  assert.equal((sql.match(/CREATE POLICY/g) ?? []).length, 1, "une seule politique");
});

test("035 : protection effective dès l'application (transfert, détournement, garde-fou)", () => {
  const sql = sansCommentaires(lire(M035));
  assert.match(sql, /INSERT INTO public\.company_product_private_notes[\s\S]*FROM public\.company_products/);
  assert.match(sql, /UPDATE public\.company_products SET notes = NULL WHERE notes IS NOT NULL;/);
  assert.match(sql, /BEFORE INSERT OR UPDATE ON public\.company_products[\s\S]*WHEN \(NEW\.notes IS NOT NULL\)/);
  assert.match(sql, /SECURITY INVOKER/);
  assert.doesNotMatch(sql, /SECURITY DEFINER/);
  assert.match(sql, /NEW\.notes := NULL;/);
  assert.match(sql, /CHECK \(notes IS NULL\)/);
  assert.match(sql, /FOREIGN KEY \(company_product_id, company_id\)[\s\S]*DEFERRABLE INITIALLY DEFERRED/);
  // La colonne héritée n'est pas supprimée par la 035 (version Web déployée préservée).
  assert.doesNotMatch(sql, /DROP COLUMN/);
});

test("036 : suppression de la colonne héritée seulement après la 035", () => {
  const brut = lire(M036);
  assert.match(brut, /DÉPLOYÉE et vérifiée en production/);
  const sql = sansCommentaires(brut);
  assert.match(sql, /la migration 035 n''est pas appliquée/);
  assert.match(sql, /ALTER TABLE public\.company_products DROP COLUMN notes;/);
});

test("Web : la colonne héritée company_products.notes n'est plus ni lue ni écrite", () => {
  const src = fileURLToPath(new URL("src/", RACINE));
  for (const fichier of fichiersSource(src)) {
    const code = readFileSync(fichier, "utf8");
    let debut = code.indexOf('.from("company_products")');
    while (debut !== -1) {
      const fin = code.indexOf(";", debut);
      const chaine = code.slice(debut, fin === -1 ? undefined : fin);
      assert.doesNotMatch(chaine, /\bnotes\b/, `${fichier} : company_products utilisé avec notes`);
      debut = code.indexOf('.from("company_products")', debut + 1);
    }
    for (const m of code.matchAll(/company_products\s*\(([^)]*)\)/g)) {
      assert.doesNotMatch(m[1], /\bnotes\b/, `${fichier} : jointure company_products avec notes`);
    }
  }
  const query = lire("src/lib/queries/products.ts");
  assert.match(query, /\.from\("company_product_private_notes"\)/);
  assert.match(query, /throw new Error\("Lecture des notes internes des produits impossible"\)/);
});

test("Web : les trois écritures de notes passent par la table privée", () => {
  const actions = lire("src/lib/actions/products.ts");
  assert.doesNotMatch(actions, /notes:\s*notes/);
  assert.equal((actions.match(/await saveCompanyProductPrivateNote\(/g) ?? []).length, 3);
  assert.match(actions, /\.from\("company_product_private_notes"\)[\s\S]*?\.upsert\(/);
  assert.match(actions, /onConflict: "company_product_id"/);
});

test("Web : seule la page Produits demande les notes internes", () => {
  assert.match(lire("src/app/dashboard/company/products/page.tsx"), /getCompanyProducts\(company\.id, \{ includeNotes: true \}\)/);
  for (const page of [
    "src/app/dashboard/company/productions/page.tsx",
    "src/app/dashboard/company/productions/new/page.tsx",
    "src/app/dashboard/company/productions/[id]/edit/page.tsx",
  ]) {
    assert.doesNotMatch(lire(page), /includeNotes/, `${page} ne doit pas lire les notes`);
  }
});
