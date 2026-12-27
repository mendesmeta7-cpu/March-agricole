/**
 * Thème unique (ADR-110) : les valeurs graphiques ne s'écrivent que dans src/theme ; l'identité Radiza et
 * la charte du Web sont conservées à l'identique.
 */
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

import "./helpers/aliases.mjs";

const read = (path) => readFileSync(new URL(path, import.meta.url), "utf8");
const { colors, earth, forest, gray, spaceColors } = await import("../src/theme/colors.ts");

/** Fichiers .ts et .tsx de src/ et app/, hors du thème. */
function sources() {
  const files = [];
  const walk = (dir) => {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      const full = new URL(encodeURIComponent(entry.name) + (entry.isDirectory() ? "/" : ""), dir);
      if (entry.isDirectory()) {
        if (!full.href.endsWith("/src/theme/")) walk(full);
      } else if (/\.tsx?$/.test(entry.name)) files.push(full);
    }
  };
  walk(new URL("../src/", import.meta.url));
  walk(new URL("../app/", import.meta.url));
  return files.map((file) => ({ name: fileURLToPath(file), code: withoutComments(readFileSync(file, "utf8")) }));
}

const withoutComments = (code) => code.replace(/\/\*[\s\S]*?\*\//g, "").replace(/(^|\s)\/\/.*$/gm, "$1");

const files = sources();

test("aucune valeur graphique en dur hors de src/theme", () => {
  assert.ok(files.length > 200, `${files.length} fichiers lus`);
  const rules = [
    [/["'`]#[0-9a-fA-F]{3,8}["'`]/, "couleur hexadécimale"],
    [/\b(rgba?|hsla?)\(/, "couleur rgb ou hsl"],
    [/fontFamily:\s*["'`]/, "police"],
    [/\b(shadowColor|shadowOpacity|shadowRadius|shadowOffset|elevation):/, "ombre"],
    [/borderRadius:\s*[1-9]/, "arrondi"],
    [/fontSize:\s*\d/, "taille de texte"],
  ];
  const found = [];
  for (const { name, code } of files) {
    for (const [pattern, label] of rules) if (pattern.test(code)) found.push(`${label} : ${name}`);
  }
  assert.deepEqual(found, []);
});

test("identité : vert Radiza, teintes de chaque espace et charte du Web inchangées", () => {
  assert.equal(colors.primary, "#2f563d");
  assert.equal(forest[700], "#2f563d");
  assert.equal(spaceColors.company.solid, forest[700]);
  assert.equal(spaceColors.reseller.solid, earth[700]);

  const web = read("../../tailwind.config.ts");
  for (const [name, palette] of Object.entries({ forest, earth })) {
    const block = web.match(new RegExp(`${name}:\\s*\\{([^}]*)\\}`))?.[1];
    assert.ok(block, `palette ${name} du Web`);
    const values = Object.fromEntries([...block.matchAll(/(\d+):\s*["'](#[0-9a-fA-F]{6})["']/g)].map((m) => [m[1], m[2].toLowerCase()]));
    assert.deepEqual(values, Object.fromEntries(Object.entries(palette)), name);
  }
  assert.equal(gray[900], "#111827");
});

test("couleur des notifications Android : le vert du thème", () => {
  assert.match(read("../config/appVariants.ts"), new RegExp(`NOTIFICATION_COLOR = "${colors.primary}"`));
});

test("confirmations : panneaux de Radiza, jamais d'alerte du système", () => {
  const found = files.filter(({ code }) => /\bAlert\b/.test(code) && /from "react-native"/.test(code) && /\bAlert\.alert\(/.test(code));
  assert.deepEqual(found.map((f) => f.name), []);
});

test("CLAUDE.md : règles graphiques écrites, avec l'obligation de passer par le thème", () => {
  const text = read("../../CLAUDE.md");
  assert.match(text, /^@AGENTS\.md/);
  assert.match(text, /#2f563d/);
  assert.match(text, /Toute couleur, taille de texte, arrondi, ombre, espacement ou durée vient de `@\/theme`/);
});
