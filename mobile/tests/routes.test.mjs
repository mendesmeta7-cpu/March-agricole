// Arborescence des routes d'Expo Router (lot M1) : routes d'accès présentes, sans conflit,
// et noms déclarés dans app/(auth)/_layout.tsx identiques aux écrans réels.
// Exécution : node --test tests/ (aucun écran n'est chargé : seul le nom des fichiers est lu).
import { test } from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { createRequire } from "node:module";
import { join, relative, sep } from "node:path";
import { fileURLToPath } from "node:url";

const require = createRequire(import.meta.url);
const appDir = fileURLToPath(new URL("../app", import.meta.url));

function listFiles(dir) {
  return readdirSync(dir).flatMap((name) => {
    const full = join(dir, name);
    return statSync(full).isDirectory() ? listFiles(full) : [full];
  });
}

const keys = listFiles(appDir)
  .filter((file) => /\.(tsx?|jsx?)$/.test(file))
  .map((file) => "./" + relative(appDir, file).split(sep).join("/"));

/** Équivalent minimal de `require.context` : les modules ne sont jamais exécutés. */
const context = Object.assign(() => ({ default: function Screen() {} }), {
  keys: () => keys,
  resolve: (key) => key,
  id: "app",
});

const { getRoutes } = require("expo-router/build/getRoutes");
const tree = getRoutes(context, {
  internal_stripLoadRoute: true,
  platform: "android",
  skipGenerated: true,
  ignoreEntryPoints: true,
});

function findLayout(node, contextKey) {
  if (node.contextKey === contextKey) return node;
  for (const child of node.children ?? []) {
    const found = findLayout(child, contextKey);
    if (found) return found;
  }
  return null;
}

test("l'arborescence des routes se construit sans conflit", () => {
  assert.ok(tree, "getRoutes a renvoyé une arborescence");
});

test("les écrans d'accès du lot M1 sont tous présents dans le groupe (auth)", () => {
  const auth = findLayout(tree, "./(auth)/_layout.tsx");
  assert.ok(auth, "mise en page app/(auth)/_layout.tsx trouvée");
  const routes = auth.children.map((child) => child.route).sort();
  assert.deepEqual(routes, [
    "forgot-password",
    "login",
    "onboarding",
    "register",
    "register/company",
    "register/reseller",
    "resend-confirmation",
    "welcome",
  ]);
});

test("chaque Stack.Screen de app/(auth)/_layout.tsx désigne un écran existant, et réciproquement", () => {
  const auth = findLayout(tree, "./(auth)/_layout.tsx");
  const source = readFileSync(join(appDir, "(auth)", "_layout.tsx"), "utf8");
  const declared = [...source.matchAll(/<Stack\.Screen\s+name="([^"]+)"/g)].map((m) => m[1]).sort();
  const actual = auth.children.map((child) => child.route).sort();
  assert.deepEqual(declared, actual);
});

test("les espaces Société et Revendeur restent en place", () => {
  assert.ok(findLayout(tree, "./company/_layout.tsx"), "espace Société");
  assert.ok(findLayout(tree, "./reseller/_layout.tsx"), "espace Revendeur");
});

test("espace Revendeur (lots M3, M3.1 et M5) : fiches, formulaires, profil, QR et demandes empilés au-dessus des onglets", () => {
  const reseller = findLayout(tree, "./reseller/_layout.tsx");
  const routes = reseller.children.map((child) => child.route).sort();
  assert.deepEqual(routes, [
    "(tabs)",
    "campaigns/[id]",
    "companies/[id]",
    // Lot M5 : demandes d'approvisionnement, propositions reçues, commande depuis une proposition.
    "demands/[id]",
    "demands/accept/[demandId]/[responseId]",
    "demands/edit/[id]",
    "demands/new",
    "demands/production/[productionId]",
    "demands/proposals/[id]",
    "notifications",
    "orders/[id]",
    "orders/new/[campaignId]",
    "orders/pickup/[id]",
    "productions/[id]",
    "profile",
    "profile/edit",
    "profile/territory",
  ]);
  const tabs = findLayout(tree, "./reseller/(tabs)/_layout.tsx");
  assert.deepEqual(tabs.children.map((child) => child.route).sort(), ["campaigns", "demands", "index", "more", "orders"]);
});

test("chaque Stack.Screen de app/reseller/_layout.tsx désigne un écran existant, et réciproquement", () => {
  const reseller = findLayout(tree, "./reseller/_layout.tsx");
  const source = readFileSync(join(appDir, "reseller", "_layout.tsx"), "utf8");
  const declared = [...source.matchAll(/<Stack\.Screen\s+name="([^"]+)"/g)].map((m) => m[1]).sort();
  assert.deepEqual(declared, reseller.children.map((child) => child.route).sort());
});

test("espace Société (lots M4, M6.1, M6.2 et M6.3) : fiches, formulaires, livraison et profil empilés au-dessus des onglets", () => {
  const company = findLayout(tree, "./company/_layout.tsx");
  const routes = company.children.map((child) => child.route).sort();
  assert.deepEqual(routes, [
    "(tabs)",
    // Lot M6.3 : fiche, création, modification, réouverture d'une campagne, report des dates.
    "campaigns/[id]",
    "campaigns/dates/[id]",
    "campaigns/edit/[id]",
    "campaigns/new",
    "campaigns/reopen/[id]",
    "demands",
    "demands/[id]",
    "demands/propose/[id]",
    "notifications",
    "orders/[id]",
    "orders/delivery",
    // Lot M6.2 : fiche, déclaration et modification d'une production ; ajout et modification d'un produit.
    "productions/[id]",
    "productions/edit/[id]",
    "productions/new",
    "products",
    "products/add",
    "products/edit/[id]",
    "profile",
    "profile/edit",
  ]);
  const tabs = findLayout(tree, "./company/(tabs)/_layout.tsx");
  assert.deepEqual(tabs.children.map((child) => child.route).sort(), ["campaigns", "index", "more", "orders", "productions"]);
});

test("chaque Stack.Screen de app/company/_layout.tsx désigne un écran existant, et réciproquement", () => {
  const company = findLayout(tree, "./company/_layout.tsx");
  const source = readFileSync(join(appDir, "company", "_layout.tsx"), "utf8");
  const declared = [...source.matchAll(/<Stack\.Screen\s+name="([^"]+)"/g)].map((m) => m[1]).sort();
  assert.deepEqual(declared, company.children.map((child) => child.route).sort());
});
