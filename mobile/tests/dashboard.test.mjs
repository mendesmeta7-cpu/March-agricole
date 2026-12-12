// Tableau de bord Revendeur (lot M3.1) : bannières, catégories, accès aux campagnes, images.
// Règles comparées au Web (FeedHighlightBanner, CategoryScroller, cloudinaryUrl) et à la migration 022.
// Exécution : npm test. Les valeurs d'entrée sont des cas de test, pas des données affichées.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

import {
  ALL_CATEGORIES,
  BANNER_ROTATION_MS,
  DEFAULT_BANNER_PATH,
  HIGHLIGHT_BADGE,
  HIGHLIGHT_FALLBACK_BADGE,
  bannerAction,
  campaignsShortcutTitle,
  categoryIconKey,
  highlightFallback,
  webPathToTarget,
} from "../src/domain/dashboard.ts";
import { optimizedImageUrl } from "../src/lib/imageUrl.ts";
import { getOptimizedCloudinaryUrl } from "../../src/lib/cloudinaryUrl.ts";

const mobileRoot = join(dirname(fileURLToPath(import.meta.url)), "..");
const webRoot = join(mobileRoot, "..");
const readWeb = (path) => readFileSync(join(webRoot, path), "utf8");
const readMobile = (path) => readFileSync(join(mobileRoot, path), "utf8");

const SEED_MIGRATION = "supabase/migrations/20260927000022_feed_categories_banners_and_profile_avatar.sql";

/** Noms insérés dans feed_categories par la migration 022, dans l'ordre de sort_order. */
function seededCategories() {
  const sql = readWeb(SEED_MIGRATION);
  const block = sql.slice(sql.indexOf("INSERT INTO public.feed_categories"));
  const values = block.slice(0, block.indexOf(";"));
  return [...values.matchAll(/\('([^']+)',\s*(\d+)\)/g)]
    .map(([, name, order]) => ({ name, order: Number(order) }))
    .sort((a, b) => a.order - b.order)
    .map((c) => c.name);
}

test("bannières : délai de rotation, pastilles et lien par défaut du Web", () => {
  const web = readWeb("src/components/feed/FeedHighlightBanner.tsx");
  assert.match(web, new RegExp(`ROTATION_DELAY_MS\\s*=\\s*${BANNER_ROTATION_MS}\\b`));
  assert.ok(web.includes(HIGHLIGHT_FALLBACK_BADGE), "pastille de repli");
  assert.ok(web.includes(HIGHLIGHT_BADGE), "pastille « À la une »");
  assert.ok(web.includes(DEFAULT_BANNER_PATH), "lien par défaut");
});

test("bannière de repli : textes du Web, aucun nombre inventé", () => {
  const web = readWeb("src/components/feed/FeedHighlightBanner.tsx");
  for (const count of [null, 0, 1, 3]) {
    const { description } = highlightFallback(count);
    assert.ok(web.includes(description), `description pour ${count}`);
  }
  assert.equal(highlightFallback(null).title, "Productions & récoltes");
  assert.equal(highlightFallback(0).title, "Productions & récoltes");
  assert.equal(highlightFallback(1).title, "1 campagne active");
  assert.equal(highlightFallback(3).title, "3 campagnes actives");
});

test("accès aux campagnes : titre selon le nombre lu, neutre s'il est inconnu", () => {
  assert.equal(campaignsShortcutTitle(null), "Campagnes ouvertes");
  assert.equal(campaignsShortcutTitle(0), "Aucune campagne ouverte pour le moment");
  assert.equal(campaignsShortcutTitle(1), "1 campagne active");
  assert.equal(campaignsShortcutTitle(4), "4 campagnes actives");
});

test("bouton de bannière : aucun sans libellé, externe en http(s), interne sinon", () => {
  assert.deepEqual(bannerAction({ buttonLabel: null, buttonUrl: "/dashboard/reseller/orders" }), { kind: "none" });
  assert.deepEqual(bannerAction({ buttonLabel: "   ", buttonUrl: null }), { kind: "none" });
  assert.deepEqual(bannerAction({ buttonLabel: "Voir", buttonUrl: null }), {
    kind: "internal",
    target: { screen: "campaigns" },
  });
  assert.deepEqual(bannerAction({ buttonLabel: "Voir", buttonUrl: "https://exemple.invalid/page" }), {
    kind: "external",
    url: "https://exemple.invalid/page",
  });
  assert.deepEqual(bannerAction({ buttonLabel: "Voir", buttonUrl: "/dashboard/reseller/orders" }), {
    kind: "internal",
    target: { screen: "orders" },
  });
  assert.deepEqual(bannerAction({ buttonLabel: "Voir", buttonUrl: "/admin/banners" }), { kind: "none" }, "sans écran mobile");
});

test("adresses internes du Web → écrans de l'espace Revendeur", () => {
  assert.deepEqual(webPathToTarget("/dashboard/reseller"), { screen: "dashboard" });
  assert.deepEqual(webPathToTarget("/dashboard/reseller/feed/"), { screen: "dashboard" });
  assert.deepEqual(webPathToTarget("/dashboard/reseller/campaigns?tab=open"), { screen: "campaigns" });
  assert.deepEqual(webPathToTarget("/dashboard/reseller/demands#liste"), { screen: "demands" });
  assert.deepEqual(webPathToTarget("/dashboard/reseller/notifications"), { screen: "notifications" });
  assert.deepEqual(webPathToTarget("/dashboard/reseller/profile"), { screen: "profile" });
  assert.deepEqual(webPathToTarget("/dashboard/reseller/productions/abc-1"), { screen: "production", id: "abc-1" });
  assert.deepEqual(webPathToTarget("/dashboard/reseller/companies/c%20d"), { screen: "company", id: "c d" });
  assert.deepEqual(webPathToTarget("/dashboard/reseller/orders/o-9"), { screen: "order", id: "o-9" });
  assert.deepEqual(webPathToTarget("/campaigns/k-2"), { screen: "campaign", id: "k-2" });
  assert.deepEqual(webPathToTarget("/companies/s-3"), { screen: "company", id: "s-3" });
  assert.equal(webPathToTarget("dashboard/reseller"), null, "adresse relative");
  assert.equal(webPathToTarget("/dashboard/company/products"), null, "autre espace");
  assert.equal(webPathToTarget("/dashboard/reseller/productions/%E0%A4%A"), null, "identifiant mal encodé");
  assert.equal(webPathToTarget("/dashboard/reseller/productions/a/b"), null);
});

test("catégories de l'aperçu : exactement celles de la migration 022, sans image inventée", () => {
  const seeds = seededCategories();
  assert.equal(seeds.length, 9);
  const demo = readMobile("src/preview/demoData.ts");
  const start = demo.indexOf("export const DEMO_FILTER_OPTIONS");
  const block = demo.slice(start, demo.indexOf("].map(", start));
  const names = [...block.matchAll(/^\s+"([^"]+)",$/gm)].map((m) => m[1]);
  assert.deepEqual(names, seeds);
  assert.match(demo.slice(start), /\.map\(\(name\) => \(\{ value: name, label: name, imageUrl: null \}\)\)/);
});

test("icônes de repli des catégories : même ordre de reconnaissance que le Web", () => {
  const web = readWeb("src/components/feed/CategoryScroller.tsx");
  const webTerms = [...web.matchAll(/normalized\.includes\("([^"]+)"\)/g)].map((m) => m[1]);
  const mobileTerms = [...readMobile("src/domain/dashboard.ts").matchAll(/n\.includes\("([^"]+)"\)/g)].map((m) => m[1]);
  assert.deepEqual(mobileTerms, webTerms);

  // Les neuf catégories en base ; « Épices et aromates » et « Autres productions agricoles » : icône générique.
  const expected = {
    "Céréales": "cereal",
    "Tubercules et racines": "tuber",
    "Légumes": "vegetable",
    "Légumes-feuilles / Produits locaux": "vegetable",
    "Fruits": "fruit",
    "Légumineuses": "legume",
    "Oléagineux": "oilseed",
    "Épices et aromates": "other",
    "Autres productions agricoles": "other",
  };
  for (const name of seededCategories()) assert.equal(categoryIconKey(name), expected[name], name);
  assert.equal(categoryIconKey("Maïs"), "cereal");
  assert.equal(categoryIconKey("Manioc"), "tuber");
  assert.equal(categoryIconKey("Haricots"), "legume");
  assert.equal(categoryIconKey("Huile de palme"), "oilseed");
  assert.equal(categoryIconKey("Café et cacao"), "cashCrop");
  assert.equal(ALL_CATEGORIES, "all");
});

test("adresses d'images : mêmes transformations Cloudinary que le Web", () => {
  const cases = [
    ["https://res.cloudinary.com/compte/image/upload/v1/dossier/photo.jpg", { width: 960, height: 480, crop: "fill" }],
    ["https://res.cloudinary.com/compte/image/upload/v1/photo.png", { width: 120 }],
    ["https://res.cloudinary.com/compte/image/upload/v1/photo.png", undefined],
    ["https://res.cloudinary.com/compte/image/fetch/photo.png", { width: 120 }],
  ];
  for (const [url, options] of cases) {
    assert.equal(optimizedImageUrl(url, options), getOptimizedCloudinaryUrl(url, options), url);
  }
  assert.equal(optimizedImageUrl("", { width: 10 }), "");
  assert.equal(optimizedImageUrl(null), "");
  assert.equal(optimizedImageUrl("https://exemple.invalid/photo.jpg", { width: 10 }), "https://exemple.invalid/photo.jpg");
  assert.equal(optimizedImageUrl("dossier/identifiant-brut", { width: 10 }), "dossier/identifiant-brut");
});
