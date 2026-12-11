// Aperçu de démonstration (lot M3, ADR-077 ; espace Société au lot M6.1, ADR-081) et services
// « non connectés », vérifiés sur le code source :
// - l'aperçu n'existe qu'en développement et n'ouvre que l'espace choisi (Revendeur ou Société) ;
// - les données de démonstration ne sont chargées que par un seul chemin, et sont signalées comme telles ;
// - aucune écriture ni accès réseau dans l'aperçu ;
// - chaque méthode des contrats Revendeur répond « non connecté » hors aperçu ;
// - chaque écran des lots M3 et M3.1 affiche le bandeau d'aperçu ;
// - les visuels de démonstration (assets/preview) ne sont chargés que par les données de démonstration.
// Exécution : npm test.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const read = (path) => readFileSync(join(root, path), "utf8");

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

test("l'aperçu n'existe qu'en mode développement", () => {
  const store = read("src/preview/store.ts");
  assert.match(store, /export const PREVIEW_AVAILABLE: boolean = __DEV__;/);
  assert.match(store, /if \(!PREVIEW_AVAILABLE \|\| active\) return;/, "enterPreview sans effet hors développement");
  assert.match(store, /return PREVIEW_AVAILABLE && value;/);
});

test("données de démonstration chargées par un seul chemin, dans une branche __DEV__", () => {
  const demoImporters = files
    .filter(({ path, text }) => !path.startsWith("src/preview/") && /preview\/demo(Data|Services)/.test(text))
    .map((f) => f.path);
  assert.deepEqual(demoImporters, ["src/services/useServices.ts"]);
  const useServices = read("src/services/useServices.ts");
  assert.match(useServices, /if \(__DEV__ && preview\) \{[\s\S]*require\("\.\.\/preview\/demoServices"\)/);
  assert.ok(!/^import .*preview\/demo/m.test(useServices), "aucun import statique du module de démonstration");

  const dataImporters = files.filter(({ text }) => /from "\.\/demoData"|preview\/demoData/.test(text)).map((f) => f.path);
  assert.deepEqual(dataImporters, ["src/preview/demoServices.ts"]);
});

test("l'aperçu n'ouvre que l'espace choisi et ne crée aucune session", () => {
  const guard = read("src/navigation/SpaceGuard.tsx");
  // ADR-081 : l'aperçu retient son espace ; la garde n'ouvre que celui-là, jamais l'autre.
  assert.match(guard, /previewSpace === space/);
  assert.ok(!/usePreviewActive/.test(guard), "la garde ne se contente pas d'un aperçu actif");
  const store = read("src/preview/store.ts");
  assert.match(store, /export function enterPreview\(space: MobileSpace\)/);
  const welcome = read("app/(auth)/welcome.tsx");
  assert.match(welcome, /enterPreview\("reseller"\)/);
  assert.match(welcome, /enterPreview\("company"\)/);
  assert.match(welcome, /Aperçu de l'espace Société \(démonstration\)/);
  for (const { path, text } of files.filter((f) => f.path.startsWith("src/preview/"))) {
    assert.ok(!/setSession\(/.test(text), `${path} : aucune session`);
    assert.ok(!/signInWithPassword|getSession/.test(text), `${path} : authentification inchangée`);
  }
});

test("données de démonstration signalées comme telles", () => {
  const data = read("src/preview/demoData.ts");
  assert.match(data, /DONNÉES DE DÉMONSTRATION/);
  const companyNames = [...data.matchAll(/^\s+name: "([^"]+)",\s*$/gm)].map((m) => m[1]);
  const companies = companyNames.filter((n) => n.startsWith("Société"));
  assert.ok(companies.length >= 2, "sociétés de démonstration présentes");
  for (const name of companies) assert.match(name, /démonstration/, name);
  // `\b` : les titres seulement, pas les sous-titres des bannières (`subtitle:`, lot M3.1).
  const titles = [...data.matchAll(/\btitle: "([^"]+)"/g)].map((m) => m[1]);
  assert.ok(titles.length > 0);
  for (const title of titles) assert.match(title, /démonstration/, title);
  const orderNumbers = [...data.matchAll(/orderNumber: "([^"]+)"/g)].map((m) => m[1]);
  assert.ok(orderNumbers.length >= 5);
  for (const number of orderNumbers) assert.match(number, /^DEMO-/, number);
  assert.ok(!/https?:\/\//.test(data), "aucune adresse réseau (images comprises)");
});

test("aucune écriture ni accès réseau dans l'aperçu", () => {
  const demo = read("src/preview/demoServices.ts");
  assert.match(demo, /create: refuseWrite,/);
  assert.match(demo, /cancel: refuseWrite,/);
  // Lot M3.1 : le profil se lit dans l'aperçu, mais aucune modification n'est envoyée.
  assert.match(demo, /updateResellerGeneral: refuseProfileWrite,/);
  assert.match(demo, /updateResellerLocation: refuseProfileWrite,/);
  // Lot M5 : demandes et notifications se lisent dans l'aperçu ; publier, modifier, retirer une
  // demande, commander depuis une proposition et marquer comme lu sont refusés.
  assert.match(demo, /createFromProposal: refuseWrite,/);
  for (const method of ["createGeneral", "update", "createOnProduction", "cancel"]) {
    assert.match(demo, new RegExp(`\\b${method}: refuseDemandWrite,`), method);
  }
  assert.match(demo, /markRead: refuseNotificationWrite,/);
  assert.match(demo, /markAllRead: refuseNotificationWrite,/);
  // Lot M6.1 (ADR-081) : l'espace Société se lit dans l'aperçu ; changer un statut, annuler,
  // confirmer une livraison, refuser une demande, proposer et modifier le profil sont refusés.
  for (const method of ["updateStatus", "cancel", "confirmDelivery"]) {
    assert.match(demo, new RegExp(`\\b${method}: refuseOrderUpdate,`), method);
  }
  assert.match(demo, /refuse: refuseMarketWrite,/);
  assert.match(demo, /propose: refuseMarketWrite,/);
  assert.match(demo, /updateCompanyProfile: refuseProfileWrite,/);
  // Lots M6.2 et M6.3 (ADR-082) : catalogue, productions et campagnes se lisent dans l'aperçu ;
  // chaque création, modification, suppression, archivage, changement de statut, réouverture,
  // report de date et partage est refusé.
  for (const method of ["associate", "createCustom", "update", "setActive", "remove"]) {
    assert.match(demo, new RegExp(`\\b${method}: refuseCatalogWrite,`), method);
  }
  for (const method of ["create", "update", "setStatus", "setVisibility", "archive", "remove"]) {
    assert.match(demo, new RegExp(`\\b${method}: refuseProductionWrite,`), method);
  }
  for (const method of ["create", "update", "setStatus", "reopen", "postponeDestination"]) {
    assert.match(demo, new RegExp(`\\b${method}: refuseCampaignWrite,`), method);
  }
  assert.match(demo, /publicLink: refuseShare,/);
  for (const { path, text } of files.filter((f) => f.path.startsWith("src/preview/"))) {
    assert.ok(!/\bfetch\(|XMLHttpRequest|WebSocket|supabase/i.test(text), `${path} : accès réseau interdit`);
  }
});

test("hors aperçu, chaque méthode des contrats Revendeur, Profil et Société répond « non connecté »", () => {
  const unconnected = read("src/services/unconnected/index.ts");
  for (const [contract, minimum] of [
    // Lot M5 : commande depuis une proposition (16 méthodes).
    ["src/services/contracts/reseller.ts", 16],
    // Lot M6.1 : profil de la Société (lecture et modification).
    ["src/services/contracts/profile.ts", 5],
    // Lot M4 : commandes reçues, livraison et tableau de bord de la Société.
    ["src/services/contracts/company.ts", 7],
    // Lot M5 : demandes d'approvisionnement et notifications du revendeur.
    ["src/services/contracts/demands.ts", 7],
    ["src/services/contracts/notifications.ts", 3],
    // Lot M6.1 : demandes du marché vues par la Société.
    ["src/services/contracts/marketDemands.ts", 4],
    // Lots M6.2 et M6.3 : catalogue produits, productions et campagnes de la Société.
    ["src/services/contracts/companyProductions.ts", 16],
    ["src/services/contracts/companyCampaigns.ts", 10],
  ]) {
    const methods = [...read(contract).matchAll(/^\s{2}(\w+)\(/gm)].map((m) => m[1]);
    assert.ok(methods.length >= minimum, `${contract} : ${methods.join(", ")}`);
    for (const method of methods) {
      assert.match(unconnected, new RegExp(`\\b${method}: notConnected,`), method);
    }
  }
});

test("visuels de démonstration chargés uniquement par les données de démonstration", () => {
  const users = files.filter(({ text }) => /assets\/preview\//.test(text)).map((f) => f.path);
  assert.deepEqual(users, ["src/preview/demoData.ts"]);
  const names = readdirSync(join(root, "assets", "preview")).sort();
  assert.deepEqual(names, ["banniere-chaine.jpg", "banniere-detaillants.jpg", "banniere-revendeurs.jpg"]);
  for (const name of names) {
    const size = statSync(join(root, "assets", "preview", name)).size;
    assert.ok(size < 150 * 1024, `${name} : ${size} octets`);
  }
});

test("chaque écran des lots M3 et M3.1 affiche le bandeau d'aperçu", () => {
  const screens = [
    "app/reseller/(tabs)/index.tsx",
    "app/reseller/(tabs)/campaigns.tsx",
    "app/reseller/(tabs)/orders.tsx",
    "app/reseller/productions/[id].tsx",
    "app/reseller/companies/[id].tsx",
    "app/reseller/campaigns/[id].tsx",
    "app/reseller/orders/new/[campaignId].tsx",
    "app/reseller/orders/[id].tsx",
    "app/reseller/orders/pickup/[id].tsx",
    // Lot M3.1 : profil et formulaires du profil.
    "app/reseller/profile.tsx",
    "app/reseller/profile/edit.tsx",
    "app/reseller/profile/territory.tsx",
    // Lot M5 : demandes, propositions, commande depuis une proposition, notifications.
    "app/reseller/(tabs)/demands.tsx",
    "app/reseller/demands/[id].tsx",
    "app/reseller/demands/new.tsx",
    "app/reseller/demands/edit/[id].tsx",
    "app/reseller/demands/proposals/[id].tsx",
    "app/reseller/demands/accept/[demandId]/[responseId].tsx",
    "app/reseller/demands/production/[productionId].tsx",
    "app/reseller/notifications.tsx",
    "src/components/reseller/DemandForm.tsx",
    // Lot M6.1 (ADR-081) : écrans de l'espace Société, lot M4 compris.
    "app/company/(tabs)/index.tsx",
    "app/company/(tabs)/orders.tsx",
    "app/company/orders/[id].tsx",
    "app/company/orders/delivery.tsx",
    "app/company/demands.tsx",
    "app/company/demands/[id].tsx",
    "app/company/demands/propose/[id].tsx",
    "app/company/notifications.tsx",
    "app/company/profile.tsx",
    "app/company/profile/edit.tsx",
    // Lot M6.2 (ADR-082) : catalogue produits et productions.
    "app/company/products.tsx",
    "app/company/products/add.tsx",
    "app/company/products/edit/[id].tsx",
    "app/company/(tabs)/productions.tsx",
    "app/company/productions/[id].tsx",
    "app/company/productions/new.tsx",
    "app/company/productions/edit/[id].tsx",
    "src/components/company/ProductionFormView.tsx",
    // Lot M6.3 (ADR-082) : campagnes.
    "app/company/(tabs)/campaigns.tsx",
    "app/company/campaigns/[id].tsx",
    "app/company/campaigns/new.tsx",
    "app/company/campaigns/edit/[id].tsx",
    "app/company/campaigns/reopen/[id].tsx",
    "app/company/campaigns/dates/[id].tsx",
    "src/components/company/CampaignWizard.tsx",
  ];
  for (const path of screens) assert.match(read(path), /<PreviewBanner \/>/, path);
});

test("les écrans passent par les hooks et useServices, jamais par une implémentation", () => {
  for (const { path, text } of files.filter((f) => /^(app\/(reseller|company)|src\/components\/(company|reseller))\//.test(f.path))) {
    assert.ok(!/services\/unconnected|preview\/demo/.test(text), `${path} : implémentation importée`);
    assert.ok(!/import \{[^}]*\bservices\b[^}]*\} from "@\/services"/.test(text), `${path} : services globaux importés`);
    if (/services\.(feed|orders|campaigns|companies|profile|geography|companyOrders|companyDashboard|demands|notifications|marketDemands|companyProducts|companyProductions|companyCampaigns)\./.test(text)) {
      assert.match(text, /useServices\(\)/, path);
    }
  }
});

test("espace Société (lot M6.1, ADR-081) : seul le bandeau d'aperçu, jamais les données de démonstration", () => {
  // Les écrans et composants Société n'importent du dossier preview que le bandeau.
  for (const { path, text } of files.filter((f) => /^(app\/company|src\/components\/company)\//.test(f.path))) {
    const previewImports = [...text.matchAll(/from "@\/preview\/([^"]+)"/g)].map((m) => m[1]);
    for (const name of previewImports) assert.equal(name, "PreviewBanner", `${path} : ${name}`);
  }
  // Chaque espace n'expose que ses propres lectures : l'aperçu Revendeur ne définit aucun service Société,
  // et l'aperçu Société aucun service Revendeur (flux, campagnes, commandes du revendeur, demandes).
  const demo = read("src/preview/demoServices.ts");
  const reseller = demo.slice(demo.indexOf("function resellerPreview"), demo.indexOf("function companyPreview"));
  const company = demo.slice(demo.indexOf("function companyPreview"));
  assert.ok(reseller.length > 0 && company.length > 0);
  assert.ok(!/companyOrders|companyDashboard|marketDemands|getCompanyProfile|companyProducts:|companyProductions:|companyCampaigns:/.test(reseller), "aperçu Revendeur");
  assert.ok(!/\b(feed|campaigns|orders|demands|companies|geography):/.test(company), "aperçu Société");
});
