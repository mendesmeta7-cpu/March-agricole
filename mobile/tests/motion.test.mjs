// Règles d'animation (lot M2), vérifiées sur le code source :
// - toute animation tourne sur le pilote natif (aucun calcul JavaScript par image) ;
// - tout composant animé tient compte de la préférence « réduire les animations » ;
// - les transitions de navigation viennent toutes de src/navigation/transitions.ts.
// Exécution : npm test.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");

function sources(dir) {
  const files = [];
  for (const name of readdirSync(dir)) {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) files.push(...sources(path));
    else if (/\.(ts|tsx)$/.test(name) && !name.endsWith(".d.ts")) files.push(path);
  }
  return files;
}

const files = [...sources(join(root, "src")), ...sources(join(root, "app"))].map((path) => ({
  path: relative(root, path).replace(/\\/g, "/"),
  text: readFileSync(path, "utf8"),
}));

/** Argument de configuration (objet) d'un appel Animated.timing/spring/decay, par équilibrage des accolades. */
function animationConfigs(text) {
  const configs = [];
  const call = /Animated\.(timing|spring|decay)\(/g;
  for (const match of text.matchAll(call)) {
    const open = text.indexOf("{", match.index);
    let depth = 0;
    for (let i = open; i < text.length; i++) {
      if (text[i] === "{") depth++;
      else if (text[i] === "}" && --depth === 0) {
        configs.push(text.slice(open, i + 1));
        break;
      }
    }
  }
  return configs;
}

test("toutes les animations utilisent le pilote natif", () => {
  let count = 0;
  for (const { path, text } of files) {
    assert.ok(!/useNativeDriver:\s*false/.test(text), `${path} : useNativeDriver false interdit`);
    for (const config of animationConfigs(text)) {
      count++;
      assert.match(config, /useNativeDriver:\s*true/, `${path} : animation sans pilote natif\n${config}`);
    }
  }
  assert.ok(count >= 8, `animations trouvées : ${count}`);
});

test("aucune animation de mise en page (LayoutAnimation) ni bibliothèque d'animation ajoutée", () => {
  for (const { path, text } of files) {
    assert.ok(!/LayoutAnimation/.test(text), `${path} : LayoutAnimation`);
    assert.ok(!/from "react-native-reanimated"/.test(text), `${path} : reanimated n'est pas une dépendance`);
  }
  const pkg = JSON.parse(readFileSync(join(root, "package.json"), "utf8"));
  // expo-haptics est autorisée depuis l'ADR-075 (retours haptiques, voir tests/haptics.test.mjs).
  for (const name of ["react-native-reanimated", "moti", "lottie-react-native"]) {
    assert.equal(pkg.dependencies?.[name], undefined, `${name} non autorisée`);
  }
});

test("chaque fichier qui anime suit la préférence « réduire les animations »", () => {
  for (const { path, text } of files) {
    if (!/Animated\.(timing|spring|decay|loop)\(/.test(text)) continue;
    assert.match(text, /useReducedMotion\(\)/, `${path} : useReducedMotion absent`);
  }
});

test("les durées et courbes viennent des jetons motion (sauf la pulsation des squelettes)", () => {
  for (const { path, text } of files) {
    if (path.endsWith("theme/tokens.ts") || path.endsWith("ui/Skeleton.tsx")) continue;
    for (const config of animationConfigs(text)) {
      assert.ok(!/duration:\s*\d/.test(config), `${path} : durée écrite en dur\n${config}`);
      assert.ok(!/Easing\./.test(config), `${path} : courbe écrite en dur\n${config}`);
    }
  }
});

test("transitions de navigation : une seule source", () => {
  const stacks = files.filter(({ path, text }) => path.startsWith("app/") && /<Stack\b/.test(text));
  const tabs = files.filter(({ path, text }) => path.startsWith("app/") && /<Tabs\b/.test(text));
  assert.equal(stacks.length, 4, stacks.map((f) => f.path).join(", "));
  assert.equal(tabs.length, 2, tabs.map((f) => f.path).join(", "));
  for (const { path, text } of stacks) {
    assert.match(text, /useStackAnimation\("(root|push)"\)/, `${path} : useStackAnimation absent`);
    assert.ok(!/animation:\s*"/.test(text), `${path} : animation écrite en dur`);
  }
  for (const { path, text } of tabs) {
    assert.match(text, /useTabTransition\(\)/, `${path} : useTabTransition absent`);
  }
});
