/**
 * Notifications du téléphone (ADR-110) : contenu reçu, page ouverte, suivi de l'autorisation et de
 * l'enregistrement, verrou, et configuration réservée à Radiza Essai. Le module natif n'est jamais chargé
 * ici : l'appareil est remplacé par une imitation. Aucun réseau.
 */
import "./helpers/aliases.mjs";
import assert from "node:assert/strict";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { fakeDb, fakeJwt } from "./helpers/fakeSupabase.mjs";

const push = await import("../src/domain/push.ts");
const { pushHref } = await import("../src/navigation/pushRoutes.ts");
const { createPushController, PUSH_UNREACHABLE_MESSAGE } = await import("../src/notifications/pushController.ts");
const service = await import("../src/services/supabase/pushDevices.ts");
const gate = await import("../src/services/supabase/writeGate.ts");
const build = await import("../config/appVariants.ts");

const read = (path) => readFileSync(new URL(path, import.meta.url), "utf8").replace(/\r\n/g, "\n");
const TOKEN = "ExponentPushToken[essai-0001]";
const target = (over = {}) => ({
  notificationId: "n1", type: "COMMANDE_CREEE", relatedEntityType: "order", relatedEntityId: "o1", actionUrl: "/dashboard/company/orders/o1", ...over,
});

// ─── Contenu reçu et page ouverte ────────────────────────────────────────────

test("contenu reçu : lu seulement s'il vient de Radiza et s'il est complet", () => {
  assert.deepEqual(push.readPushData(target()), target());
  assert.deepEqual(push.readPushData({ notificationId: "n1", type: "X" }), {
    notificationId: "n1", type: "X", relatedEntityType: null, relatedEntityId: null, actionUrl: null,
  });
  for (const wrong of [null, undefined, "texte", 4, {}, { notificationId: "n1" }, { type: "X" }, { notificationId: " ", type: "X" }, { notificationId: 3, type: "X" }]) {
    assert.equal(push.readPushData(wrong), null, JSON.stringify(wrong));
  }
});

test("page ouverte : l'élément concerné, dans l'espace du compte connecté seulement", () => {
  assert.equal(pushHref("company", target()), "/company/orders/o1");
  assert.equal(
    pushHref("reseller", target({ type: "DEMANDE_REPONSE", relatedEntityType: "demand_response", relatedEntityId: "r1", actionUrl: "/dashboard/reseller/demands" })),
    "/reseller/demands/proposals/r1?par=proposition"
  );
  assert.equal(
    pushHref("reseller", target({ type: "DATE_ARRIVEE_MODIFIEE", actionUrl: "/dashboard/reseller/orders/o1" })),
    "/reseller/orders/o1"
  );
  // Compte changé entre-temps : jamais la page de l'autre espace.
  assert.equal(pushHref("reseller", target()), "/reseller/notifications");
  assert.equal(pushHref("company", target({ actionUrl: "/dashboard/reseller/orders/o1" })), "/company/notifications");
  // Adresse étrangère : page du type, jamais l'adresse reçue.
  assert.equal(pushHref("company", target({ actionUrl: "https://exemple.invalid/piege" })), "/company/orders/o1");
});

test("textes : une phrase avant la demande d'Android ; aucune promesse de réception hors connexion", () => {
  assert.equal(push.PUSH_TEXTS.why.split(/[.!?]\s*/).filter(Boolean).length, 1);
  assert.doesNotMatch(Object.values(push.PUSH_TEXTS).join(" "), /toujours|garanti|hors connexion|toutes les notifications/i);
});

// ─── Suivi : autorisation et enregistrement ──────────────────────────────────

function fakeDevice({ availability = "ready", permission = "undetermined", afterAsk = "granted", token = TOKEN, remembered = null } = {}) {
  const log = [];
  const device = {
    log,
    state: { permission, afterAsk, token, remembered },
    availability,
    channel: push.PUSH_CHANNEL.id,
    prepareChannel: async () => (log.push("canal"), device.channel),
    permission: async () => (log.push("autorisation lue"), device.state.permission),
    askPermission: async () => {
      log.push("autorisation demandée");
      device.state.permission = device.state.afterAsk;
      return device.state.permission;
    },
    token: async () => {
      log.push("jeton");
      if (device.state.token instanceof Error) throw device.state.token;
      return device.state.token;
    },
    remembered: async () => device.state.remembered,
    remember: async (value) => void (device.state.remembered = value),
  };
  return device;
}
function fakeService({ register = { ok: true, data: undefined }, unregister = { ok: true, data: undefined } } = {}) {
  const calls = [];
  const s = {
    calls,
    answers: { register, unregister },
    register: async (...args) => (calls.push(["register", ...args]), s.answers.register),
    unregister: async (...args) => {
      calls.push(["unregister", ...args]);
      return s.answers.unregister === "jamais" ? new Promise(() => {}) : s.answers.unregister;
    },
  };
  return s;
}
const controller = (device, svc) => createPushController(device, () => svc);

test("connexion : rien n'est demandé à Android ; l'application propose, sans insister", async () => {
  const [device, svc] = [fakeDevice(), fakeService()];
  const c = controller(device, svc);
  assert.equal(c.getState().status, "checking");
  await c.setAccount("u1");
  assert.equal(c.getState().status, "off");
  assert.ok(!device.log.includes("autorisation demandée"));
  assert.deepEqual(svc.calls, []);
});

test("activation : canal créé avant la demande, puis téléphone enregistré avec ce canal", async () => {
  const [device, svc] = [fakeDevice(), fakeService()];
  const c = controller(device, svc);
  await c.setAccount("u1");
  const seen = [];
  c.subscribe(() => seen.push(c.getState().busy));
  assert.equal(await c.enable(), "on");
  assert.ok(device.log.indexOf("canal") < device.log.indexOf("autorisation demandée"));
  assert.ok(device.log.indexOf("autorisation demandée") < device.log.indexOf("jeton"));
  assert.deepEqual(svc.calls, [["register", TOKEN, push.PUSH_CHANNEL.id]]);
  assert.equal(device.state.remembered, TOKEN);
  assert.ok(seen.includes(true) && seen.at(-1) === false, "attente visible, puis terminée");
});

test("refus d'Android : application utilisable, plus de question, réglages proposés", async () => {
  const [device, svc] = [fakeDevice({ afterAsk: "blocked" }), fakeService()];
  const c = controller(device, svc);
  await c.setAccount("u1");
  assert.equal(await c.enable(), "blocked");
  const asked = () => device.log.filter((x) => x === "autorisation demandée").length;
  assert.equal(await c.enable(), "blocked");
  assert.equal(asked(), 1, "Android n'est pas interrogé une seconde fois");
  assert.deepEqual(svc.calls, []);
  // Autorisation rendue dans les réglages : activée au retour dans l'application.
  device.state.permission = "granted";
  await c.resume();
  assert.equal(c.getState().status, "on");
});

test("une fois par lancement : pas d'enregistrement répété au retour dans l'application", async () => {
  const [device, svc] = [fakeDevice({ permission: "granted" }), fakeService()];
  const c = controller(device, svc);
  await c.setAccount("u1");
  await c.resume();
  await c.resume();
  await c.setAccount("u1");
  assert.equal(svc.calls.length, 1);
  await c.registerAgain();
  assert.equal(svc.calls.length, 2, "nouveau jeton : le serveur est prévenu");
  device.channel = "radiza-son-likembe-1";
  await c.registerAgain();
  assert.deepEqual(svc.calls.at(-1), ["register", TOKEN, "radiza-son-likembe-1"], "autre son : le serveur envoie sur son canal");
  await c.setAccount("u2");
  assert.equal(svc.calls.length, 4, "autre compte : téléphone enregistré à son nom");
});

test("échec : raison affichée, nouvel essai possible ; jamais annoncé comme activé", async () => {
  const [device, svc] = [fakeDevice({ permission: "granted" }), fakeService({ register: { ok: false, error: { code: "UNKNOWN", message: "Raison du serveur." } } })];
  const c = controller(device, svc);
  await c.setAccount("u1");
  assert.deepEqual([c.getState().status, c.getState().error], ["failed", "Raison du serveur."]);
  svc.answers.register = { ok: true, data: undefined };
  assert.equal(await c.enable(), "on");
  assert.equal(c.getState().error, null);

  const offline = fakeDevice({ permission: "granted", token: new Error("réseau") });
  const c2 = controller(offline, fakeService());
  await c2.setAccount("u1");
  assert.deepEqual([c2.getState().status, c2.getState().error], ["failed", PUSH_UNREACHABLE_MESSAGE]);
  offline.state.token = TOKEN;
  await c2.resume();
  assert.equal(c2.getState().status, "on", "réessayé au retour dans l'application");
});

test("autorisation retirée dans Android : le téléphone est retiré du serveur", async () => {
  const [device, svc] = [fakeDevice({ permission: "granted" }), fakeService()];
  const c = controller(device, svc);
  await c.setAccount("u1");
  device.state.permission = "blocked";
  await c.resume();
  assert.equal(c.getState().status, "blocked");
  assert.deepEqual(svc.calls.at(-1), ["unregister", TOKEN]);
  assert.equal(device.state.remembered, null);
});

test("déconnexion : ce téléphone retiré, ou tous ; jamais bloquante si le serveur ne répond pas", async (t) => {
  const [device, svc] = [fakeDevice({ permission: "granted" }), fakeService()];
  const c = controller(device, svc);
  await c.setAccount("u1");
  await c.beforeSignOut();
  assert.deepEqual(svc.calls.at(-1), ["unregister", TOKEN]);
  assert.equal(device.state.remembered, null);
  await c.beforeSignOut(true);
  assert.deepEqual(svc.calls.at(-1), ["unregister", null], "« Fermer toutes les sessions » : tous les téléphones");

  const silent = fakeService({ unregister: "jamais" });
  const c2 = controller(fakeDevice({ permission: "granted" }), silent);
  await c2.setAccount("u1");
  t.mock.timers.enable({ apis: ["setTimeout"] });
  const leaving = c2.beforeSignOut();
  for (let i = 0; i < 5; i++) await Promise.resolve();
  t.mock.timers.tick(3000);
  await leaving;
});

test("déconnexion pendant l'enregistrement : rien n'est annoncé pour l'ancien compte", async () => {
  const device = fakeDevice({ permission: "granted" });
  let release;
  device.token = () => new Promise((resolve) => (release = () => resolve(TOKEN)));
  const svc = fakeService();
  const c = controller(device, svc);
  const connecting = c.setAccount("u1");
  await new Promise((resolve) => setImmediate(resolve));
  void c.setAccount(null);
  release();
  await connecting;
  assert.deepEqual(svc.calls, []);
  assert.notEqual(c.getState().status, "on");
});

test("Expo Go et version sans notifications : aucun module natif, aucun appel", async () => {
  for (const availability of ["expo-go", "unsupported"]) {
    const [device, svc] = [fakeDevice({ availability }), fakeService()];
    const c = controller(device, svc);
    await c.setAccount("u1");
    assert.equal(c.getState().status, availability);
    assert.equal(await c.enable(), availability);
    await c.beforeSignOut();
    assert.deepEqual([device.log, svc.calls], [[], []]);
  }
});

// ─── Service et verrou ───────────────────────────────────────────────────────

test("service : deux fonctions de la 055 ; ni compte ni session envoyés par le téléphone", async () => {
  const f = fakeDb({ responses: {
    "rpc:register_push_device": [{ data: null, error: null }, { data: null, error: { code: "PGRST202", message: "Could not find the function" } }],
    "rpc:unregister_push_device": [{ data: null, error: null }, { data: null, error: { message: "TypeError: Network request failed" } }],
  } });
  const s = service.createSupabasePushDeviceService(f.client);
  assert.equal((await s.register(TOKEN, "canal")).ok, true);
  assert.deepEqual(f.calls[0].ops[0], ["rpc", "register_push_device", { p_expo_token: TOKEN, p_channel_id: "canal", p_platform: "android" }]);
  assert.equal((await s.unregister(null)).ok, true);
  assert.deepEqual(f.calls[1].ops[0], ["rpc", "unregister_push_device", { p_expo_token: null }]);
  const missing = await s.register(TOKEN, "canal");
  assert.deepEqual([missing.error.code, missing.error.message], ["NOT_CONNECTED", service.PUSH_NOT_AVAILABLE_MESSAGE]);
  assert.equal((await s.unregister(TOKEN)).error.code, "NETWORK");
});

test("verrou : enregistrement ouvert dans Radiza Essai, fermé dans Radiza (production)", async () => {
  for (const [app, reached] of [["essai", 2], ["production", 0]]) {
    const f = fakeDb({ responses: { "rpc:register_push_device": [{ data: null, error: null }], "rpc:unregister_push_device": [{ data: null, error: null }] } });
    const s = service.createSupabasePushDeviceService(gate.createWriteGatedClient(f.client, gate.WRITE_POLICY_BY_APP[app]));
    await s.register(TOKEN, "canal");
    await s.unregister(TOKEN);
    assert.equal(f.calls.length, reached, app);
  }
});

// ─── Code : un seul point d'accès au module natif ────────────────────────────

test("expo-notifications : un seul fichier, chargé à la demande, jamais dans Expo Go", () => {
  const importers = [];
  const walk = (dir) => {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      const full = new URL(encodeURIComponent(entry.name) + (entry.isDirectory() ? "/" : ""), dir);
      if (entry.isDirectory()) walk(full);
      else if (/\.tsx?$/.test(entry.name) && /["']expo-notifications["']/.test(readFileSync(full, "utf8"))) importers.push(fileURLToPath(full).replace(/\\/g, "/"));
    }
  };
  walk(new URL("../src/", import.meta.url));
  walk(new URL("../app/", import.meta.url));
  assert.equal(importers.length, 1);
  assert.match(importers[0], /src\/notifications\/pushDevice\.ts$/);
  const device = read("../src/notifications/pushDevice.ts");
  assert.doesNotMatch(device, /^import [^\n]*from "expo-notifications"/m, "aucun import au démarrage");
  assert.match(device, /if \(isRunningInExpoGo\(\)\) return "expo-go";/);
  assert.match(device, /extra\?\.push === "android" \? "ready" : "unsupported"/);
  // Android annonce le jeton à chaque lecture : seul un jeton différent provoque un nouvel enregistrement.
  assert.match(device, /const changed = known !== null && known !== token;/);
});

test("branchement : racine, déconnexions, cloche ; la liste reste la source de vérité", () => {
  assert.match(read("../app/_layout.tsx"), /<PushNotifications \/>/);
  assert.match(read("../src/session/useSignOut.ts"), /await push\.beforeSignOut\(\);\s*const result = await services\.auth\.signOut\(\);/);
  assert.match(read("../src/components/account/AccountSecuritySection.tsx"), /await push\.beforeSignOut\(true\);\s*const result = await services\.auth\.signOutEverywhere\(\);/);
  const root = read("../src/components/app/PushNotifications.tsx");
  assert.match(root, /notificationReceived\(\);/);
  assert.match(root, /=== `\/\$\{current\}\/notifications`\) return;/, "pas de message par-dessus la liste");
  assert.match(root, /AppState\.addEventListener/, "relecture au retour dans l'application");
  for (const path of ["../app/company/notifications.tsx", "../app/reseller/notifications.tsx"]) assert.match(read(path), /<PushCard place="inbox" \/>/);
  for (const path of ["../app/company/profile.tsx", "../app/reseller/profile.tsx"]) assert.match(read(path), /<PushCard place="profile" \/>/);
});

// ─── Fabrication : Radiza Essai seulement ────────────────────────────────────

const base = JSON.parse(read("../app.json")).expo;
const ref = (d) => new URL(d.supabaseOrigin).host.split(".")[0];
const env = (d, over = {}) => ({
  APP_VARIANT: d.variant, EAS_BUILD: "true", EXPO_PUBLIC_SUPABASE_URL: d.supabaseOrigin,
  EXPO_PUBLIC_SUPABASE_ANON_KEY: fakeJwt({ role: "anon", ref: ref(d) }), EXPO_PUBLIC_WEB_URL: d.webOrigin ?? "", ...over,
});
const { essai, production } = build.APP_VARIANTS;
const pluginOf = (config) => config.plugins.find((p) => Array.isArray(p) && p[0] === "expo-notifications");

test("Radiza Essai : icône blanche, vert Radiza, canal du téléphone ; envoi actif seulement avec le fichier Firebase", () => {
  const without = build.buildAppConfig(base, env(essai), (p) => p !== "./google-services.json");
  const { sounds, ...options } = pluginOf(without)[1];
  assert.deepEqual(options, { icon: "./assets/variants/essai/notification.png", color: "#2f563d", defaultChannel: push.PUSH_CHANNEL.id });
  assert.equal(sounds.length, 3, "sons à essayer : tests/sound-trial.test.mjs");
  assert.equal(without.android.googleServicesFile, undefined);
  assert.equal(without.extra.push, undefined, "sans Firebase, les notifications du téléphone ne sont pas proposées");
  const ready = build.buildAppConfig(base, env(essai, { GOOGLE_SERVICES_JSON: "/eas/google-services.json" }), (p) => p !== "./google-services.json");
  assert.equal(ready.android.googleServicesFile, "/eas/google-services.json");
  assert.equal(ready.extra.push, "android");
});

test("Radiza (production) : configuration identique à avant, même si le fichier Firebase est présent", () => {
  const config = build.buildAppConfig(base, env(production, { GOOGLE_SERVICES_JSON: "/eas/google-services.json" }), () => true);
  assert.equal(pluginOf(config), undefined);
  assert.equal(config.android.googleServicesFile, undefined);
  assert.equal(config.extra.push, undefined);
  assert.doesNotMatch(JSON.stringify(config), /notification/i);
  assert.deepEqual([config.version, config.android.versionCode, config.android.package], ["0.2.0", 1, "cd.synapta.radiza"]);
  assert.deepEqual(config.plugins.slice(0, -1), base.plugins, "mêmes modules déclarés qu'app.json");
  assert.deepEqual(JSON.parse(read("../eas.json")).build.production.env, { APP_VARIANT: "production", ORG_GRADLE_PROJECT_reactNativeArchitectures: "arm64-v8a,armeabi-v7a" });
});

test("icône : 96 × 96, blanche sur fond transparent ; fichiers Firebase hors de Git et des envois", () => {
  const png = readFileSync(new URL("../assets/variants/essai/notification.png", import.meta.url));
  assert.deepEqual([png.readUInt32BE(16), png.readUInt32BE(20)], [96, 96]);
  assert.equal(png[25], 6, "couleurs avec transparence");
  for (const file of ["../.gitignore", "../../.easignore"]) {
    const rules = read(file).split("\n");
    for (const rule of ["google-services*.json", "*firebase-adminsdk*.json"]) assert.ok(rules.includes(rule), `${file} : ${rule}`);
  }
  assert.ok(!existsSync(new URL("../assets/variants/production/notification.png", import.meta.url)));
});
