// Retours haptiques (lot M2, ADR-075). Exécution : npm test.
// Le noyau est testé avec un module factice qui enregistre les appels : il ne simule aucune donnée
// métier. Ces tests ne remplacent pas un essai sur un téléphone Android.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";

import {
  ANDROID_CONFIRM_REJECT_API,
  MAX_FAILURES,
  THROTTLE,
  createHaptics,
  hapticCall,
} from "../src/haptics/core.ts";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const flush = () => new Promise((resolve) => setImmediate(resolve));

const ANDROID_14 = { os: "android", version: 34 };
const ANDROID_10 = { os: "android", version: 29 };
const IOS = { os: "ios", version: "18.2" };

/** Module qui enregistre les appels ; `behaviour` : « ok », « reject » ou « throw ». */
function recorder(behaviour = "ok") {
  const calls = [];
  const answer = (call) => {
    calls.push(call);
    if (behaviour === "throw") throw new Error("module indisponible");
    return behaviour === "reject" ? Promise.reject(new Error("refusé")) : Promise.resolve();
  };
  return {
    calls,
    module: {
      selectionAsync: () => answer("selectionAsync"),
      notificationAsync: (type) => answer(`notificationAsync:${type}`),
      performAndroidHapticsAsync: (type) => answer(`performAndroidHapticsAsync:${type}`),
    },
  };
}

/** Horloge contrôlée par le test. */
function clock(start = 10_000) {
  let t = start;
  return { now: () => t, advance: (ms) => (t += ms) };
}

// ─── Correspondance avec les appels Expo ─────────────────────────────────────

test("Android 11 et plus : retour haptique du système (respecte le réglage du téléphone)", () => {
  assert.deepEqual(hapticCall("light", ANDROID_14), { method: "performAndroidHapticsAsync", type: "clock-tick" });
  assert.deepEqual(hapticCall("success", ANDROID_14), { method: "performAndroidHapticsAsync", type: "confirm" });
  assert.deepEqual(hapticCall("warning", ANDROID_14), { method: "performAndroidHapticsAsync", type: "long-press" });
  assert.deepEqual(hapticCall("error", ANDROID_14), { method: "performAndroidHapticsAsync", type: "reject" });
  assert.deepEqual(hapticCall("error", { os: "android", version: "30" }).type, "reject");
});

test("Android 10 et moins : aucun type absent de la version (l'appel échouerait)", () => {
  assert.equal(hapticCall("light", ANDROID_10).type, "clock-tick");
  assert.equal(hapticCall("success", ANDROID_10).type, "virtual-key");
  assert.equal(hapticCall("warning", ANDROID_10).type, "long-press");
  assert.equal(hapticCall("error", ANDROID_10).type, "long-press");
  // Version illisible : prudence, types disponibles partout.
  assert.equal(hapticCall("success", { os: "android", version: "inconnue" }).type, "virtual-key");
});

test("iOS : retours natifs (sélection, notifications)", () => {
  assert.deepEqual(hapticCall("light", IOS), { method: "selectionAsync" });
  assert.deepEqual(hapticCall("success", IOS), { method: "notificationAsync", type: "success" });
  assert.deepEqual(hapticCall("warning", IOS), { method: "notificationAsync", type: "warning" });
  assert.deepEqual(hapticCall("error", IOS), { method: "notificationAsync", type: "error" });
});

test("autre plateforme : aucun retour", () => {
  assert.equal(hapticCall("success", { os: "web", version: 0 }), null);
});

test("les valeurs employées existent dans expo-haptics installé, aux niveaux d'API prévus", () => {
  const types = readFileSync(join(root, "node_modules/expo-haptics/build/Haptics.types.js"), "utf8");
  const enumValues = (name) =>
    new Set([...types.matchAll(new RegExp(`${name}\\["\\w+"\\] = "([\\w-]+)"`, "g"))].map((m) => m[1]));
  const android = enumValues("AndroidHaptics");
  const notification = enumValues("NotificationFeedbackType");
  for (const value of ["clock-tick", "confirm", "reject", "long-press", "virtual-key"]) {
    assert.ok(android.has(value), `AndroidHaptics « ${value} »`);
  }
  for (const value of ["success", "warning", "error"]) assert.ok(notification.has(value), `Notification « ${value} »`);

  // Code natif Android : CONFIRM et REJECT à partir d'Android 11 (R = API 30), les autres depuis toujours.
  const kotlin = readFileSync(
    join(root, "node_modules/expo-haptics/android/src/main/java/expo/modules/haptics/arguments/HapticsTypes.kt"),
    "utf8"
  );
  assert.match(kotlin, /CONFIRM, REJECT, GESTURE_START, GESTURE_END ->\s*Build\.VERSION_CODES\.R/);
  assert.match(kotlin, /CLOCK_TICK, CONTEXT_CLICK, KEYBOARD_TAP, LONG_PRESS, VIRTUAL_KEY ->\s*Build\.VERSION_CODES\.BASE/);
  assert.equal(ANDROID_CONFIRM_REJECT_API, 30);

  // Les quatre fonctions JS du paquet existent.
  const api = readFileSync(join(root, "node_modules/expo-haptics/build/Haptics.d.ts"), "utf8");
  for (const fn of ["selectionAsync", "notificationAsync", "performAndroidHapticsAsync"]) {
    assert.match(api, new RegExp(`export declare function ${fn}\\(`), fn);
  }
});

test("version installée : celle du SDK 58, déclarée dans package.json", () => {
  const pkg = JSON.parse(readFileSync(join(root, "package.json"), "utf8"));
  const sdk = JSON.parse(readFileSync(join(root, "node_modules/expo/bundledNativeModules.json"), "utf8"));
  const installed = JSON.parse(readFileSync(join(root, "node_modules/expo-haptics/package.json"), "utf8"));
  assert.equal(pkg.dependencies["expo-haptics"], sdk["expo-haptics"]);
  assert.equal(installed.version, "58.0.8");
});

// ─── Déclenchement ───────────────────────────────────────────────────────────

test("chaque fonction sémantique déclenche le bon appel Expo", async () => {
  const android = recorder();
  const c = clock();
  const h = createHaptics({ module: android.module, platform: ANDROID_14, now: c.now });
  for (const kind of ["light", "success", "warning", "error"]) {
    h[kind]();
    c.advance(2000);
  }
  await flush();
  assert.deepEqual(android.calls, [
    "performAndroidHapticsAsync:clock-tick",
    "performAndroidHapticsAsync:confirm",
    "performAndroidHapticsAsync:long-press",
    "performAndroidHapticsAsync:reject",
  ]);

  const ios = recorder();
  const ci = clock();
  const hi = createHaptics({ module: ios.module, platform: IOS, now: ci.now });
  for (const kind of ["light", "success", "warning", "error"]) {
    hi[kind]();
    ci.advance(2000);
  }
  assert.deepEqual(ios.calls, [
    "selectionAsync",
    "notificationAsync:success",
    "notificationAsync:warning",
    "notificationAsync:error",
  ]);
});

test("créer le service ne déclenche aucun retour", async () => {
  const r = recorder();
  createHaptics({ module: r.module, platform: ANDROID_14 });
  await flush();
  assert.deepEqual(r.calls, []);
});

test("jamais de rafale : retours rapprochés ignorés", () => {
  const r = recorder();
  const c = clock();
  const h = createHaptics({ module: r.module, platform: ANDROID_14, now: c.now });

  h.light();
  c.advance(THROTTLE.lightMs - 1);
  h.light(); // ignoré
  c.advance(1);
  h.light(); // joué
  assert.equal(r.calls.length, 2);

  // Horloge relative à la première erreur (t = 0).
  c.advance(10);
  h.error(); // t = 0 : joué ; une erreur n'est jamais retardée par un retour léger
  assert.equal(r.calls.length, 3);
  c.advance(10);
  h.light(); // t = 10 : ignoré, juste après l'erreur
  assert.equal(r.calls.length, 3);
  c.advance(THROTTLE.notificationMs - 20);
  h.warning(); // t = 290 : ignoré, deux notifications trop proches
  assert.equal(r.calls.length, 3);
  c.advance(10);
  h.warning(); // t = 300 : joué
  assert.equal(r.calls.length, 4);
  c.advance(THROTTLE.notificationMs + 100);
  h.error(); // t = 700 : ignoré, même erreur qu'à t = 0, moins d'une seconde avant
  assert.equal(r.calls.length, 4);
  c.advance(THROTTLE.sameNotificationMs - 700);
  h.error(); // t = 1000 : joué
  assert.deepEqual(r.calls.slice(2), [
    "performAndroidHapticsAsync:reject",
    "performAndroidHapticsAsync:long-press",
    "performAndroidHapticsAsync:reject",
  ]);
});

// ─── Indisponibilité et erreurs ──────────────────────────────────────────────

test("module absent : aucun retour, aucune erreur", () => {
  const h = createHaptics({ module: null, platform: ANDROID_14 });
  assert.doesNotThrow(() => {
    h.light();
    h.success();
    h.warning();
    h.error();
  });
  assert.equal(h.isActive(), false);
});

test("appel qui lève une erreur : absorbé, l'action continue", () => {
  const r = recorder("throw");
  const c = clock();
  const h = createHaptics({ module: r.module, platform: ANDROID_14, now: c.now });
  assert.doesNotThrow(() => h.error());
  assert.equal(r.calls.length, 1);
});

test("appel refusé (promesse rejetée) : absorbé, puis coupure après des échecs répétés", async () => {
  const r = recorder("reject");
  const c = clock();
  const h = createHaptics({ module: r.module, platform: ANDROID_14, now: c.now });
  for (let i = 0; i < MAX_FAILURES + 2; i++) {
    h.error();
    c.advance(5000);
    await flush();
  }
  assert.equal(r.calls.length, MAX_FAILURES, "plus aucun appel après la coupure");
  assert.equal(h.isActive(), false);
});

test("un succès remet le compteur d'échecs à zéro", async () => {
  let fail = true;
  const calls = [];
  const module = {
    selectionAsync: () => Promise.resolve(),
    notificationAsync: () => Promise.resolve(),
    performAndroidHapticsAsync: (type) => {
      calls.push(type);
      return fail ? Promise.reject(new Error("refusé")) : Promise.resolve();
    },
  };
  const c = clock();
  const h = createHaptics({ module, platform: ANDROID_14, now: c.now });
  for (let i = 0; i < MAX_FAILURES - 1; i++) {
    h.error();
    c.advance(5000);
    await flush();
  }
  fail = false;
  h.success();
  c.advance(5000);
  await flush();
  fail = true;
  for (let i = 0; i < MAX_FAILURES - 1; i++) {
    h.error();
    c.advance(5000);
    await flush();
  }
  assert.equal(h.isActive(), true);
  assert.equal(calls.length, 2 * (MAX_FAILURES - 1) + 1);
});

test("retours coupés par l'application : aucun appel", () => {
  const r = recorder();
  const h = createHaptics({ module: r.module, platform: ANDROID_14 });
  h.setEnabled(false);
  h.success();
  h.light();
  assert.deepEqual(r.calls, []);
  assert.equal(h.isActive(), false);
  h.setEnabled(true);
  h.success();
  assert.equal(r.calls.length, 1);
});

// ─── Emploi dans le code ─────────────────────────────────────────────────────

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

/** Corps des appels useEffect et useLayoutEffect, par équilibrage des parenthèses. */
function effectBodies(text) {
  const bodies = [];
  for (const match of text.matchAll(/use(?:Layout)?Effect\(/g)) {
    const open = match.index + match[0].length - 1;
    let depth = 0;
    for (let i = open; i < text.length; i++) {
      if (text[i] === "(") depth++;
      else if (text[i] === ")" && --depth === 0) {
        bodies.push(text.slice(open, i + 1));
        break;
      }
    }
  }
  return bodies;
}

test("seul src/haptics/index.ts importe expo-haptics", () => {
  const importers = files.filter(({ text }) => /from "expo-haptics"/.test(text)).map((f) => f.path);
  assert.deepEqual(importers, ["src/haptics/index.ts"]);
});

test("aucun retour haptique à la navigation ni sur les éléments d'appui génériques", () => {
  const noHaptics = files.filter(
    ({ path }) =>
      /^app\/.*_layout\.tsx$/.test(path) ||
      path === "app/index.tsx" ||
      path.startsWith("src/navigation/") ||
      /src\/components\/ui\/(PressableScale|Button|BackLink|BottomSheet|Card|DataList|FadeIn|Screen|ActiveFilters|SearchField|StatusNotice)\.tsx$/.test(path)
  );
  assert.ok(noHaptics.length >= 15, `fichiers contrôlés : ${noHaptics.length}`);
  for (const { path, text } of noHaptics) {
    assert.ok(!/@\/haptics|haptics\./.test(text), `${path} : retour haptique interdit ici`);
  }
});

test("retours haptiques limités aux résultats d'action et aux changements de sélection", () => {
  const allowed = new Set([
    "app/(auth)/login.tsx",
    "app/(auth)/forgot-password.tsx",
    "src/components/access/RegisterForm.tsx",
    "src/components/access/OnboardingForm.tsx",
    "src/components/ui/ChoiceList.tsx",
    "src/components/ui/FilterSheet.tsx",
    "src/components/ui/SelectField.tsx",
    // Lot M3 : résultat de la commande et de l'annulation (succès, saisie à corriger, échec).
    "app/reseller/orders/new/[campaignId].tsx",
    "app/reseller/orders/[id].tsx",
    // Lot M3.1 : choix d'une catégorie (sélection qui change) et résultat des formulaires du profil.
    "src/components/reseller/CategoryScroller.tsx",
    "app/reseller/profile/edit.tsx",
    "app/reseller/profile/territory.tsx",
    // Lot M4 : onglets et périodes (sélection qui change), résultat des changements de statut, de
    // l'annulation, de la recherche et de la confirmation de livraison.
    "src/components/company/ChipTabs.tsx",
    "src/components/company/useStatusUpdate.ts",
    "src/components/company/StatusChangeSheet.tsx",
    "src/components/company/CancelOrderSheet.tsx",
    "app/company/orders/delivery.tsx",
    // Lot M5 : résultat de la publication, de la modification et du retrait d'une demande, de la
    // demande sur production, de la commande depuis une proposition et du marquage des notifications.
    "src/components/reseller/DemandForm.tsx",
    "app/reseller/demands/[id].tsx",
    "app/reseller/demands/production/[productionId].tsx",
    "app/reseller/demands/accept/[demandId]/[responseId].tsx",
    // Lot M6.1 : résultat du refus d'une demande, de la proposition et de la modification du profil de
    // la Société.
    "app/company/demands.tsx",
    "app/company/demands/propose/[id].tsx",
    "app/company/profile/edit.tsx",
    // Lot M6.2 : résultat des actions du catalogue (ajout, modification, archivage, suppression) et
    // des productions (déclaration, modification, statut, visibilité, archivage, suppression).
    "app/company/products.tsx",
    "app/company/products/add.tsx",
    "app/company/products/edit/[id].tsx",
    "src/components/company/ProductionFormView.tsx",
    "app/company/productions/[id].tsx",
    // Lot M6.3 : résultat des changements de statut, du partage, de la création, de la modification,
    // de la réouverture d'une campagne et du report des dates d'une destination.
    "app/company/campaigns/[id].tsx",
    "src/components/company/CampaignWizard.tsx",
    "app/company/campaigns/reopen/[id].tsx",
    "app/company/campaigns/dates/[id].tsx",
    // Phase Mobile, lot M7 (2026-12-19) : résultat du renvoi de l'e-mail de confirmation.
    "app/(auth)/resend-confirmation.tsx",
    // ADR-110 : date et filtre choisis (sélection qui change), résultat du refus d'une proposition et du
    // marquage des notifications, commun aux deux espaces.
    "src/components/ui/CalendarSheet.tsx",
    "src/components/ui/FilterBar.tsx",
    "src/components/reseller/RefuseProposalSheet.tsx",
    "src/hooks/useNotificationInbox.ts",
  ]);
  for (const { path, text } of files) {
    if (path.startsWith("src/haptics/")) continue;
    const used = /haptics\.(light|success|warning|error)\(/.test(text);
    if (used) assert.ok(allowed.has(path), `${path} : emploi non prévu (ADR-075)`);
    // Jamais dans un effet : un retour suit toujours une action de l'utilisateur.
    for (const body of effectBodies(text)) assert.ok(!/haptics\./.test(body), `${path} : retour dans un effet`);
  }
  // Retour léger : seulement quand la sélection change.
  for (const path of [
    "src/components/ui/ChoiceList.tsx",
    "src/components/ui/FilterSheet.tsx",
    "src/components/ui/SelectField.tsx",
    "src/components/ui/CalendarSheet.tsx",
    "src/components/ui/FilterBar.tsx",
    "src/components/reseller/CategoryScroller.tsx",
    "src/components/company/ChipTabs.tsx",
  ]) {
    const text = files.find((f) => f.path === path).text;
    assert.match(text, /if \((!selected|!isSelected|option\.value !== value|value !== selected)\) haptics\.light\(\);/, path);
  }
});
