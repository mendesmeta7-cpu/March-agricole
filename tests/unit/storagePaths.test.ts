// MP-7a (D-14, 2026-12-18, ADR-105) : les photos envoyées par une société sont rangées sous
// {dossier}/{identifiant de la société}/{uuid}.{ext}. Le premier dossier reste l'un de ceux que la
// politique d'insertion actuelle (030) admet ; le second prépare le contrôle d'appartenance de MP-7b.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const ENVOIS: Record<string, { dossier: string; nombre: number }> = {
  "src/lib/actions/company.ts": { dossier: "logos", nombre: 1 },
  "src/lib/actions/productions.ts": { dossier: "productions", nombre: 2 },
  "src/lib/actions/products.ts": { dossier: "company-products", nombre: 3 },
};

test("MP-7a : chaque envoi d'une société porte son identifiant en second segment", () => {
  for (const [fichier, { dossier, nombre }] of Object.entries(ENVOIS)) {
    const code = readFileSync(fichier, "utf8");
    const chemins = [...code.matchAll(/const filePath = `([^`]+)`;/g)].map((m) => m[1]);
    assert.equal(chemins.length, nombre, fichier);
    for (const chemin of chemins) {
      assert.equal(chemin, `${dossier}/\${companyId}/\${crypto.randomUUID()}.\${${dossier === "logos" ? "extension" : "ext"}}`, fichier);
    }
  }
});

test("MP-7a : premiers dossiers admis par la politique d'insertion de la 030", () => {
  const politique = readFileSync("supabase/migrations/20261101000030_security_hardening.sql", "utf8");
  const insertion = politique.slice(politique.indexOf("CREATE POLICY public_assets_insert_auth"));
  assert.match(insertion, /\(storage\.foldername\(name\)\)\[1\] IN \('logos', 'productions', 'company-products'\)/);
});
