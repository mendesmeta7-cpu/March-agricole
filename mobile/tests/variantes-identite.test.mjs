// P6.2 — deux applications Android : barrière 1 (fabrication) et barrière 2 (démarrage).
// Les contrôles de fabrication s'exécutent ici tels que l'outil d'Expo les appelle (app.config.js) ;
// aucune valeur réelle de clé : des JWT d'essai portant la référence voulue.
import "./helpers/aliases.mjs";
import { test } from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, readdirSync, rmSync } from "node:fs";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { fakeJwt } from "./helpers/fakeSupabase.mjs";

const build = await import("../config/appVariants.ts");
const id = await import("../src/config/appIdentity.ts");
const guard = await import("../src/services/supabase/connectionGuard.ts");
const { APP_VARIANTS } = build;
const { essai, production } = APP_VARIANTS;
const read = (rel) => readFileSync(new URL(rel, import.meta.url), "utf8");
const base = JSON.parse(read("../app.json")).expo;

const refOf = (origin) => origin.slice("https://".length).split(".")[0];
const keyOf = (definition, role = "anon") => fakeJwt({ role, ref: refOf(definition.supabaseOrigin) });
const envOf = (definition, over = {}) => ({
  EAS_BUILD: "true",
  APP_VARIANT: definition.variant,
  EXPO_PUBLIC_SUPABASE_URL: definition.supabaseOrigin,
  EXPO_PUBLIC_SUPABASE_ANON_KEY: keyOf(definition),
  EXPO_PUBLIC_WEB_URL: definition.webOrigin ?? "",
  ...over,
});
const allImages = () => true;
const noImage = () => false;
const refuses = (env, pattern, images = allImages) => assert.throws(() => build.buildAppConfig(base, env, images), pattern);

// ── Identités ────────────────────────────────────────────────────────────────────────────────────
test("identités décidées : identifiants, noms, schémas et versions distincts ; projets et sites différents", () => {
  assert.deepEqual([essai.applicationId, production.applicationId], ["cd.synapta.radiza.essai", "cd.synapta.radiza"]);
  assert.deepEqual([essai.name, production.name], ["Radiza Essai", "Radiza"]);
  for (const field of ["applicationId", "name", "scheme", "supabaseOrigin", "webOrigin"]) assert.notEqual(essai[field], production[field], field);
  // Numéro Android : 1 de plus à chaque APK diffusé, pour l'application concernée seulement.
  // Essai : 0.3.0 (4), chantier de modernisation (ADR-110) ; production inchangée.
  assert.deepEqual([essai.versionCode, production.versionCode], [4, 1]);
  assert.deepEqual([essai.version, production.version], ["0.3.0", "0.2.0"]);
  for (const d of [essai, production]) {
    assert.match(d.applicationId, /^[a-z][a-z0-9_]*(\.[a-z][a-z0-9_]*)+$/);
    assert.match(d.supabaseOrigin, /^https:\/\/[a-z]{20}\.supabase\.co$/);
  }
  assert.equal(essai.supabaseOrigin, id.ESSAI_PROJECT_ORIGIN, "même projet d'essai à la fabrication et au démarrage");
});

// ── Barrière 1 ───────────────────────────────────────────────────────────────────────────────────
test("fabrication : application obligatoire et connue ; en développement, essai par défaut", () => {
  refuses(envOf(essai, { APP_VARIANT: undefined }), /APP_VARIANT absent/);
  refuses(envOf(essai, { APP_VARIANT: "  " }), /APP_VARIANT absent/);
  for (const v of ["Essai", "prod", "preview"]) refuses(envOf(essai, { APP_VARIANT: v }), /APP_VARIANT inconnu/);
  assert.equal(build.buildAppConfig(base, {}, noImage).extra.radiza.variant, "essai");
});

test("fabrication : adresse, clé ou site d'un autre projet, absents ou secrets → arrêt, dans les deux sens", () => {
  for (const [mine, other] of [[essai, production], [production, essai]]) {
    assert.equal(build.buildAppConfig(base, envOf(mine), allImages).android.package, mine.applicationId);
    refuses(envOf(mine, { EXPO_PUBLIC_SUPABASE_URL: other.supabaseOrigin }), /ne vise pas le projet/);
    refuses(envOf(mine, { EXPO_PUBLIC_SUPABASE_URL: `${mine.supabaseOrigin}.exemple.invalid` }), /ne vise pas le projet/);
    refuses(envOf(mine, { EXPO_PUBLIC_SUPABASE_URL: "https://autre.example" }), /ne vise pas le projet/);
    refuses(envOf(mine, { EXPO_PUBLIC_SUPABASE_ANON_KEY: keyOf(other) }), /n'appartient pas au projet/);
    refuses(envOf(mine, { EXPO_PUBLIC_SUPABASE_ANON_KEY: fakeJwt({ role: "anon" }) }), /n'appartient pas au projet/);
    refuses(envOf(mine, { EXPO_PUBLIC_SUPABASE_ANON_KEY: keyOf(mine, "service_role") }), /clé publique/);
    refuses(envOf(mine, { EXPO_PUBLIC_SUPABASE_ANON_KEY: "sb_secret_essai" }), /clé secrète/);
    refuses(envOf(mine, { EXPO_PUBLIC_SUPABASE_ANON_KEY: "illisible" }), /illisible/);
    refuses(envOf(mine, { EXPO_PUBLIC_SUPABASE_URL: "" }), /absente/);
    refuses(envOf(mine, { EXPO_PUBLIC_SUPABASE_ANON_KEY: "" }), /absente/);
    refuses(envOf(mine, { EXPO_PUBLIC_AUTRE: `x-${refOf(other.supabaseOrigin)}-y` }), /EXPO_PUBLIC_AUTRE contient une adresse de l'autre application/);
  }
  refuses(envOf(essai, { EXPO_PUBLIC_WEB_URL: production.webOrigin }), /n'est pas le site déclaré/);
  refuses(envOf(essai, { EXPO_PUBLIC_WEB_URL: "http://localhost:3000" }), /n'est pas le site déclaré/);
  refuses(envOf(production, { EXPO_PUBLIC_WEB_URL: "" }), /EXPO_PUBLIC_WEB_URL absente/);
  // Un écart présent arrête aussi le développement ; une valeur absente, non (application « non connectée »).
  refuses({ EXPO_PUBLIC_SUPABASE_URL: production.supabaseOrigin }, /ne vise pas le projet/);
  // NODE_ENV=production (lot JavaScript de production sans EAS) est contrôlé comme une fabrication.
  refuses({ NODE_ENV: "production" }, /APP_VARIANT absent/);
});

test("fabrication : le message d'erreur ne cite ni adresse ni clé", () => {
  const key = keyOf(production);
  for (const over of [{ EXPO_PUBLIC_SUPABASE_URL: production.supabaseOrigin }, { EXPO_PUBLIC_SUPABASE_ANON_KEY: key }]) {
    try {
      build.buildAppConfig(base, envOf(essai, over), allImages);
      assert.fail("refus attendu");
    } catch (e) {
      assert.equal(e.name, "VariantError");
      assert.ok(!e.message.includes(refOf(production.supabaseOrigin)) && !e.message.includes(key));
    }
  }
});

test("fabrication : refusée tant que les images de l'application manquent ; aucune icône du modèle dans un APK", () => {
  for (const d of [essai, production]) {
    refuses(envOf(d), /images de .* absentes \(4 sur 4\)/, noImage);
    refuses(envOf(d), /absentes \(1 sur 4\)/, (p) => !p.endsWith("splash.png"));
    const c = build.buildAppConfig(base, envOf(d), allImages);
    for (const path of [c.icon, c.android.adaptiveIcon.foregroundImage, c.android.adaptiveIcon.monochromeImage]) {
      assert.ok(path.startsWith(`./assets/variants/${d.variant}/`), path);
    }
    const splash = c.plugins.find((p) => Array.isArray(p) && p[0] === "expo-splash-screen");
    assert.ok(splash[1].image.startsWith(`./assets/variants/${d.variant}/`));
  }
});

test("configuration produite : une seule identité embarquée ; rien de la production dans l'essai", () => {
  const text = JSON.stringify(build.buildAppConfig(base, envOf(essai), allImages));
  assert.ok(!text.includes(refOf(production.supabaseOrigin)), "référence de production absente de Radiza Essai");
  assert.ok(!text.includes(production.webOrigin), "site de production absent de Radiza Essai");
  const prod = JSON.stringify(build.buildAppConfig(base, envOf(production), allImages));
  assert.ok(!prod.includes(refOf(essai.supabaseOrigin)), "référence d'essai absente de la configuration de production");
  for (const d of [essai, production]) {
    const c = build.buildAppConfig(base, envOf(d), allImages);
    assert.deepEqual(c.extra.radiza, { variant: d.variant, applicationId: d.applicationId, supabaseOrigin: d.supabaseOrigin, webOrigin: d.webOrigin ?? "" });
    assert.deepEqual([c.name, c.scheme, c.version, c.android.versionCode], [d.name, d.scheme, d.version, d.versionCode]);
    assert.equal(c.android.allowBackup, false);
    assert.deepEqual(c.android.blockedPermissions, ["android.permission.SYSTEM_ALERT_WINDOW"]);
    assert.ok(c.plugins.some((p) => Array.isArray(p) && p[0] === "expo-camera"), "modules communs gardés");
  }
});

test("projet Expo : un seul pour les deux applications ; app.json commun, sans identité d'application", () => {
  // `eas init` recopie la configuration calculée dans app.json : l'identité de l'essai s'y retrouverait.
  assert.deepEqual(Object.keys(base.extra), ["eas"]);
  assert.equal(base.owner, "synapta-sarl");
  assert.match(base.extra.eas.projectId, /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/);
  for (const field of ["scheme", "version"]) assert.equal(base[field], undefined, field);
  assert.equal(base.android.package, undefined);
  for (const d of [essai, production]) {
    const c = build.buildAppConfig(base, envOf(d), allImages);
    assert.deepEqual([c.owner, c.slug, c.extra.eas.projectId], ["synapta-sarl", "radiza-mobile", base.extra.eas.projectId]);
    assert.equal(c.extra.radiza.variant, d.variant);
  }
});

test("app.config.js : branché sur la table, avec l'environnement réel et les fichiers réels", () => {
  const require = createRequire(import.meta.url);
  const make = require("../app.config.js");
  const saved = { ...process.env };
  try {
    for (const k of Object.keys(process.env)) if (/^(EXPO_PUBLIC_|APP_VARIANT|EAS_|NODE_ENV)/.test(k)) delete process.env[k];
    assert.equal(make({ config: base }).android.package, essai.applicationId);
    Object.assign(process.env, envOf(essai, { EXPO_PUBLIC_SUPABASE_URL: production.supabaseOrigin }));
    assert.throws(() => make({ config: base }), /ne vise pas le projet/);
  } finally {
    for (const k of Object.keys(process.env)) if (!(k in saved)) delete process.env[k];
    Object.assign(process.env, saved);
  }
});

test("séparation du code : la table des deux projets n'est jamais importée par l'application, qui ne nomme pas la production", () => {
  const files = [];
  const walk = (dir) => {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      const full = new URL(encodeURIComponent(entry.name) + (entry.isDirectory() ? "/" : ""), dir);
      if (entry.isDirectory()) walk(full);
      else if (/\.(ts|tsx|js|json)$/.test(entry.name)) files.push(full);
    }
  };
  walk(new URL("../src/", import.meta.url));
  walk(new URL("../app/", import.meta.url));
  assert.ok(files.length > 100);
  for (const file of files) {
    const src = readFileSync(file, "utf8");
    const name = fileURLToPath(file);
    assert.doesNotMatch(src, /(from|import|require\()\s*\(?["'][^"']*(appVariants|app\.config)/, `${name} : import de la table de fabrication`);
    assert.ok(!src.includes(refOf(production.supabaseOrigin)), `${name} : référence de production`);
    assert.ok(!src.includes(new URL(production.webOrigin).host), `${name} : site de production`);
  }
});

// ── Profils EAS et exclusions ────────────────────────────────────────────────────────────────────
test("eas.json : deux profils APK internes, environnements distincts, aucune valeur ni droit d'écriture", () => {
  const eas = JSON.parse(read("../eas.json"));
  assert.deepEqual(eas.cli, { requireCommit: true, appVersionSource: "local" });
  assert.deepEqual(Object.keys(eas.build).sort(), ["essai", "production"]);
  assert.deepEqual([eas.build.essai.environment, eas.build.production.environment], ["preview", "production"]);
  for (const [name, p] of Object.entries(eas.build)) {
    // APK allégés aux deux familles de processeurs des téléphones (propriété Gradle de React Native) : essai, puis production (P6.5).
    assert.deepEqual(p.env, { APP_VARIANT: name, ORG_GRADLE_PROJECT_reactNativeArchitectures: "arm64-v8a,armeabi-v7a" }, "l'application et ses processeurs seulement");
    assert.equal(p.distribution, "internal");
    assert.equal(p.android.buildType, "apk");
  }
  assert.doesNotMatch(read("../eas.json"), /supabase|EXPO_PUBLIC|submit|app-bundle/i);
});

test("exclusions : clés de signature et paquets hors de Git ; envoi à EAS limité à mobile/, sans valeurs locales", () => {
  const git = read("../.gitignore").split(/\r?\n/);
  for (const p of ["*.jks", "*.keystore", "keystore.properties", "credentials.json", "/credentials/", "*.apk", "*.aab", ".env*.local", ".env"]) assert.ok(git.includes(p), `.gitignore : ${p}`);
  const eas = readFileSync(new URL("../../.easignore", import.meta.url), "utf8").split(/\r?\n/);
  assert.ok(eas.indexOf("/*") >= 0 && eas.indexOf("!/mobile") > eas.indexOf("/*"), "racine exclue, puis mobile/ repris");
  for (const p of [".env", ".env.*", "credentials.json", "/mobile/credentials", "*.jks", "*.keystore", "*.p12", "node_modules"]) assert.ok(eas.indexOf(p) > eas.indexOf("!/mobile"), `.easignore : ${p}`);
  assert.equal(eas.filter((l) => l.startsWith("!")).length, 1, "une seule reprise");
});

// ── Barrière 2 ───────────────────────────────────────────────────────────────────────────────────
const embedded = (d) => build.buildAppConfig(base, envOf(d), allImages);
const identityOf = (d, dev = false) => id.readAppIdentity(embedded(d), dev);

test("démarrage : identité relue de la configuration produite par la fabrication", () => {
  for (const d of [essai, production]) {
    const r = identityOf(d);
    assert.equal(r.status, "ready");
    assert.deepEqual({ ...r.identity }, { variant: d.variant, applicationId: d.applicationId, supabaseOrigin: d.supabaseOrigin, webOrigin: d.webOrigin });
    assert.ok(Object.isFrozen(r.identity));
  }
  assert.equal(identityOf(essai, true).status, "ready");
  assert.deepEqual(identityOf(production, true), { status: "refused", reason: "production inaccessible en développement" });
});

test("démarrage : configuration écrite dans l'APK par Expo → identité acceptée et connexion prête", () => {
  // Expo évalue la configuration avant de l'embarquer et change certaines valeurs : `null` devient `{}`.
  // Le premier APK d'essai (2026-12-25) refusait ainsi de se connecter. Les autres tests lisent la sortie
  // de buildAppConfig ; celui-ci exécute le script d'expo-constants qui écrit le fichier embarqué.
  const root = fileURLToPath(new URL("..", import.meta.url));
  const out = mkdtempSync(join(tmpdir(), "radiza-config-"));
  try {
    for (const d of [essai, production]) {
      const env = envOf(d);
      const args = ["--no-warnings", join(root, "node_modules/expo-constants/scripts/getAppConfig.js"), root, out, "android", "false", "production"];
      execFileSync(process.execPath, args, { cwd: root, env: { ...process.env, ...env, EXPO_NO_DOTENV: "1" }, stdio: "pipe" });
      const written = JSON.parse(readFileSync(join(out, "app.config"), "utf8"));
      assert.deepEqual(written.extra.radiza, embedded(d).extra.radiza, `${d.name} : identité modifiée par Expo`);
      const app = id.readAppIdentity(written, false);
      assert.equal(app.status, "ready", app.reason);
      assert.deepEqual({ ...app.identity }, { variant: d.variant, applicationId: d.applicationId, supabaseOrigin: d.supabaseOrigin, webOrigin: d.webOrigin });
      const decision = guard.decideConnection(env, app);
      assert.equal(decision.status, "ready", decision.reason);
      assert.equal(decision.config.url, d.supabaseOrigin);
    }
  } finally {
    rmSync(out, { recursive: true, force: true });
  }
});

test("démarrage : identité absente, incomplète ou croisée → refusée", () => {
  const with_ = (d, radiza, android = {}) => {
    const c = embedded(d);
    return { ...c, android: { ...c.android, ...android }, extra: { radiza: { ...c.extra.radiza, ...radiza } } };
  };
  const cases = [
    null, undefined, "texte", [], {}, { extra: {} }, { extra: { radiza: null } },
    with_(essai, { variant: "autre" }),
    with_(essai, { variant: "production" }),
    with_(production, { variant: "essai" }),
    with_(essai, { applicationId: production.applicationId }),
    with_(essai, {}, { package: production.applicationId }),
    with_(essai, {}, { package: undefined }),
    with_(essai, { supabaseOrigin: production.supabaseOrigin }),
    with_(production, { supabaseOrigin: essai.supabaseOrigin }),
    with_(production, { supabaseOrigin: "https://autre.example" }),
    with_(production, { supabaseOrigin: `${production.supabaseOrigin}/` }),
    with_(production, { supabaseOrigin: undefined }),
    with_(production, { webOrigin: "http://march-agricole.example" }),
    with_(production, { webOrigin: undefined }),
    with_(essai, { webOrigin: undefined }),
    with_(essai, { webOrigin: null }),
    with_(essai, { webOrigin: {} }),
  ];
  cases.forEach((c, i) => assert.equal(id.readAppIdentity(c, false).status, "refused", `cas ${i}`));
});

test("démarrage : connexion seulement avec l'adresse, la clé et le site de l'application", () => {
  for (const [mine, other] of [[essai, production], [production, essai]]) {
    const app = identityOf(mine);
    const env = envOf(mine);
    const ok = guard.decideConnection(env, app);
    assert.equal(ok.status, "ready");
    assert.equal(ok.config.url, mine.supabaseOrigin);
    const refused = (over, reading = app) => guard.decideConnection({ ...env, ...over }, reading).status;
    assert.equal(refused({ EXPO_PUBLIC_SUPABASE_URL: other.supabaseOrigin }), "identity-refused");
    assert.equal(refused({ EXPO_PUBLIC_SUPABASE_URL: other.supabaseOrigin, EXPO_PUBLIC_SUPABASE_ANON_KEY: keyOf(other) }), "identity-refused", "environnement entier de l'autre application");
    assert.equal(refused({ EXPO_PUBLIC_SUPABASE_ANON_KEY: keyOf(other) }), "identity-refused");
    assert.equal(refused({ EXPO_PUBLIC_SUPABASE_ANON_KEY: fakeJwt({ role: "anon" }) }), "identity-refused", "clé sans référence");
    assert.equal(refused({ EXPO_PUBLIC_WEB_URL: "https://autre.example" }), "identity-refused");
    assert.equal(refused({}, { status: "refused", reason: "x" }), "identity-refused");
    assert.equal(refused({}, identityOf(other)), "identity-refused");
    assert.equal(refused({ EXPO_PUBLIC_SUPABASE_ANON_KEY: "sb_publishable_essai" }), "ready", "clé publiable : l'adresse décide");
    assert.equal(refused({ EXPO_PUBLIC_SUPABASE_ANON_KEY: "sb_secret_x" }), "secret-refused");
    assert.equal(guard.decideConnection({}, app).status, "absent");
  }
});

test("amorçage : la décision de connexion précède la création du client ; l'identité vient de la configuration embarquée", () => {
  const boot = read("../src/services/supabase/bootstrap.ts");
  assert.ok(boot.indexOf("decideConnection(env, app)") < boot.indexOf("createRadizaSupabaseClient(reading.config"));
  assert.match(boot, /if \(reading\.status !== "ready"\) \{[\s\S]*?return \{ services: base, config: reading\.status \};\s*\}/);
  assert.match(boot, /const allowedOrigin = identity\.supabaseOrigin;/);
  assert.doesNotMatch(boot, /readSupabaseConfig\(/, "aucun chemin sans contrôle d'identité");
  assert.match(read("../src/services/index.ts"), /readAppIdentity\(Constants\.expoConfig, __DEV__\)/);
});

test("images validées le 2026-12-25 : quatre PNG de 1024 × 1024 par application, propres à chacune", () => {
  const files = { essai: [], production: [] };
  for (const variant of ["essai", "production"]) {
    for (const path of Object.values(build.variantImages(variant))) {
      const png = readFileSync(new URL(`../${path.slice(2)}`, import.meta.url));
      assert.equal(png.subarray(1, 4).toString("latin1"), "PNG", path);
      assert.deepEqual([png.readUInt32BE(16), png.readUInt32BE(20)], [1024, 1024], path);
      files[variant].push(png.toString("base64"));
    }
  }
  files.essai.forEach((png, i) => assert.notEqual(png, files.production[i], "essai et production ont des images différentes"));
  // Avec les images réelles du dépôt : la fabrication n'est plus arrêtée par leur absence.
  const real = (path) => existsSync(new URL(`../${path.slice(2)}`, import.meta.url));
  for (const d of [essai, production]) assert.equal(build.buildAppConfig(base, envOf(d), real).icon, `./assets/variants/${d.variant}/icon.png`);
  assert.deepEqual([essai.splashBackground, production.splashBackground], ["#F7F3E8", "#0F5A14"]);
  assert.deepEqual({ ...build.ICON_BACKGROUND }, { essai: "#F7F3E8", production: "#0F5A14" });
});

test("modules natifs : versions prévues par Expo, y compris les modules indirects compilés dans l'APK", () => {
  // `expo install --check` ne regarde que les dépendances directes. gesture-handler, reanimated et
  // worklets arrivent par expo-router : npm prendrait leur dernière version, pas celle d'Expo.
  const expected = JSON.parse(read("../node_modules/expo/bundledNativeModules.json"));
  const pkg = JSON.parse(read("../package.json"));
  const lock = JSON.parse(read("../package-lock.json")).packages;
  for (const name of ["react-native-gesture-handler", "react-native-reanimated", "react-native-worklets"]) {
    assert.equal(pkg.overrides?.[name], expected[name], `${name} : à aligner sur bundledNativeModules.json après chaque mise à jour d'Expo`);
  }
  for (const [name, range] of Object.entries(expected)) {
    const entry = lock[`node_modules/${name}`];
    if (!entry) continue;
    const wanted = range.replace(/^[~^]/, "").split(".").map(Number);
    const got = entry.version.split(".").map(Number);
    const ok = range.startsWith("^") ? got[0] === wanted[0] : range.startsWith("~") ? got[0] === wanted[0] && got[1] === wanted[1] && got[2] >= wanted[2] : entry.version === range;
    assert.ok(ok, `${name} ${entry.version}, attendu ${range}`);
  }
});

test("outils React Native : même version que react-native, sinon Expo refuse d'installer les paquets", () => {
  // worklets accepte n'importe quelle version de @react-native/metro-config : npm prendrait la dernière.
  // npm 11, sur le poste, tolère l'écart ; npm 10, utilisé par Expo pour fabriquer, refuse le fichier de verrou.
  const pkg = JSON.parse(read("../package.json"));
  const lock = JSON.parse(read("../package-lock.json")).packages;
  assert.equal(pkg.overrides?.["@react-native/metro-config"], "$react-native");
  const { version } = lock["node_modules/react-native"];
  const others = Object.entries(lock).filter(([path, entry]) => /node_modules\/@react-native\/[^/]+$/.test(path) && entry.version !== version);
  assert.deepEqual(others.map(([path, entry]) => `${path} ${entry.version}`), []);
});
