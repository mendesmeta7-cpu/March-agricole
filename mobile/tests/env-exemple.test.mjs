// Modèle de configuration publique du mobile (`mobile/.env.example`, feuille de route d'intégration
// Supabase § 3.9 et § 4.1 ; ADR-090, lot mobile du 2026-12-10).
// Garde-fous : le modèle reste sans valeur, ne liste que les variables réellement lues par
// l'application, et les fichiers de valeurs restent hors de Git. Exécution : npm test.
import "./helpers/aliases.mjs";
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const lire = (chemin) => readFileSync(fileURLToPath(new URL(chemin, import.meta.url)), "utf8");
const modele = lire("../.env.example");
const gitignore = lire("../.gitignore");
const pointAcces = lire("../src/services/index.ts");
const config = await import("../src/services/supabase/config.ts");

const lignesUtiles = modele
  .split(/\r?\n/)
  .map((ligne) => ligne.trim())
  .filter((ligne) => ligne && !ligne.startsWith("#"));

test("le modèle ne contient que des variables EXPO_PUBLIC_* sans valeur", () => {
  assert.ok(lignesUtiles.length > 0, "le modèle doit lister au moins une variable");
  for (const ligne of lignesUtiles) {
    assert.match(ligne, /^EXPO_PUBLIC_[A-Z0-9_]+=$/, `ligne non conforme ou remplie : ${ligne}`);
  }
});

test("le modèle liste exactement les variables lues par l'application", () => {
  const dansModele = new Set(lignesUtiles.map((ligne) => ligne.slice(0, -1)));
  const luesParLeCode = new Set([...pointAcces.matchAll(/process\.env\.(EXPO_PUBLIC_[A-Z0-9_]+)/g)].map((m) => m[1]));
  assert.ok(luesParLeCode.size > 0, "le point d'accès doit lire des variables EXPO_PUBLIC_*");
  assert.deepEqual([...dansModele].sort(), [...luesParLeCode].sort());
});

test("aucune clé ni adresse de projet n'apparaît dans le modèle, commentaires compris", () => {
  assert.doesNotMatch(modele, /eyJ[A-Za-z0-9_-]{10,}/, "jeton JWT trouvé");
  assert.doesNotMatch(modele, /sb_(secret|publishable)_[A-Za-z0-9]/, "clé Supabase trouvée");
  assert.doesNotMatch(modele, /https:\/\/[a-z0-9]{20}\.supabase\.co/, "adresse réelle de projet trouvée");
});

test("les fichiers de valeurs restent hors de Git, le modèle non", () => {
  const motifs = gitignore.split(/\r?\n/).map((ligne) => ligne.trim());
  assert.ok(motifs.includes(".env*.local"), "motif .env*.local absent");
  assert.ok(motifs.includes(".env"), "motif .env absent");
  assert.ok(!motifs.some((m) => m === ".env*" || m === "*.example" || m === ".env.example"), "le modèle serait ignoré");
});

test("le modèle tel quel laisse l'application non connectée", () => {
  const env = Object.fromEntries(lignesUtiles.map((ligne) => [ligne.slice(0, -1), ""]));
  assert.deepEqual(config.readSupabaseConfig(env), { status: "absent" });
});
