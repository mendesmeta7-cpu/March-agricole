/**
 * Essai du son des notifications (ADR-111) : sons présents et courts, un canal Android par son, Radiza Essai
 * installée seulement, aucun son imposé. Le son lui-même ne se vérifie que sur un téléphone, avec l'APK.
 */
import "./helpers/aliases.mjs";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { test } from "node:test";
import { fakeJwt } from "./helpers/fakeSupabase.mjs";

const trial = await import("../src/domain/soundTrial.ts");
const { PUSH_CHANNEL } = await import("../src/domain/push.ts");
const build = await import("../config/appVariants.ts");
const at = (path) => new URL(path, import.meta.url);
const read = (path) => readFileSync(at(path), "utf8").replace(/\r\n/g, "\n");

const base = JSON.parse(read("../app.json")).expo;
const config = (d, exists = (path) => existsSync(at(`../${path}`))) =>
  build.buildAppConfig(base, {
    APP_VARIANT: d.variant, EAS_BUILD: "true", EXPO_PUBLIC_SUPABASE_URL: d.supabaseOrigin,
    EXPO_PUBLIC_SUPABASE_ANON_KEY: fakeJwt({ role: "anon", ref: new URL(d.supabaseOrigin).host.split(".")[0] }), EXPO_PUBLIC_WEB_URL: d.webOrigin ?? "",
  }, exists);
const { essai, production } = build.APP_VARIANTS;
const files = trial.TRIAL_SOUNDS.flatMap((s) => (s.file ? [s.file] : []));
const pluginOf = (c) => c.plugins.find((p) => Array.isArray(p) && p[0] === "expo-notifications");

test("sons : ceux du projet, courts, avec un nom admis par Android, placés dans l'APK d'essai", () => {
  const c = config(essai);
  assert.deepEqual(pluginOf(c)[1].sounds, files.map((file) => `./assets/variants/essai/sons/${file}`));
  assert.deepEqual(c.extra.sons, files, "l'application connaît les sons qu'elle contient");
  for (const file of files) {
    assert.match(file, /^[a-z][a-z0-9_]*\.wav$/);
    const wav = readFileSync(at(`../assets/variants/essai/sons/${file}`));
    assert.equal(wav.toString("latin1", 0, 4) + wav.toString("latin1", 8, 12), "RIFFWAVE", file);
    const seconds = wav.readUInt32LE(40) / wav.readUInt32LE(28);
    assert.ok(seconds > 0.5 && seconds < 1.5, `${file} : ${seconds} s`);
  }
});

test("Radiza (production) : aucun son, aucun essai", () => {
  const c = config(production);
  assert.deepEqual([pluginOf(c), c.extra.sons], [undefined, undefined]);
  assert.deepEqual(trial.availableSounds(c.extra.sons), []);
});

test("un canal par son : aucun canal n'est partagé, et le serveur accepte leurs noms", () => {
  const ids = trial.TRIAL_SOUNDS.map((s) => s.channel.id);
  assert.equal(new Set(ids).size, ids.length);
  // Règle de la 055 (push_devices.channel_id).
  const rule = read("../../supabase/pending/20261227000055_notifications_push.sql").match(/channel_id ~ '([^']+)'/)[1];
  for (const id of ids) assert.match(id, new RegExp(rule));
  assert.equal(new Set(trial.TRIAL_SOUNDS.map((s) => s.channel.name)).size, ids.length, "reconnaissables dans Android");
});

test("rien n'est décidé : le son du téléphone reste le réglage", () => {
  assert.equal(trial.PHONE_SOUND.file, null);
  assert.equal(trial.PHONE_SOUND.channel, PUSH_CHANNEL);
  const sounds = trial.availableSounds(files);
  assert.equal(sounds.length, 4);
  for (const id of [null, "", "inconnu"]) assert.equal(trial.chosenSound(id, sounds), trial.PHONE_SOUND);
  assert.equal(trial.chosenSound("marimba", sounds).file, "radiza_2_marimba.wav");
  // Son retiré d'une version suivante : retour à celui du téléphone, jamais un canal sans fichier.
  assert.equal(trial.chosenSound("marimba", trial.availableSounds([files[0]])), trial.PHONE_SOUND);
  for (const none of [undefined, null, {}, [], "son"]) assert.deepEqual(trial.availableSounds(none), []);
});

test("notification d'essai : vraie notification d'Android, sans serveur, et la seule montrée application ouverte", () => {
  assert.ok(trial.TRIAL_DELAY_SECONDS < 10, "au-delà, Android peut la retarder");
  assert.deepEqual([trial.TRIAL_DATA, { notificationId: "n1" }, null, undefined].map(trial.isTrial), [true, false, false, false]);
  const device = read("../src/notifications/pushDevice.ts");
  assert.match(device, /Platform\.OS === "android" && !isRunningInExpoGo\(\) \? availableSounds\(Constants\.expoConfig\?\.extra\?\.sons\) : \[\]/);
  assert.match(device, /\.\.\.\(file \? \{ sound: file \} : \{\}\)/, "sans fichier, réglage absent : `null` rendrait le canal muet");
  assert.match(device, /const shown = isTrial\(request\.content\.data\);\s*return \{ shouldShowBanner: shown, shouldShowList: shown, shouldPlaySound: shown/);
  // Le canal existe avant la question d'Android, et la notification part sur ce canal.
  const play = device.slice(device.indexOf("async play("), device.indexOf("export interface PushEvents"));
  assert.ok(play.indexOf("createChannel(sound)") < play.indexOf("askPermission()"));
  assert.match(play, /channelId: sound\.channel\.id/);
  assert.doesNotMatch(play, /getExpoPushTokenAsync|services\./);
});

test("écran : dans Mon profil des deux espaces ; textes honnêtes", () => {
  for (const path of ["../app/company/profile.tsx", "../app/reseller/profile.tsx"]) assert.match(read(path), /<PushCard place="profile" \/>\s*<SoundTrialCard \/>/);
  assert.match(read("../src/components/account/SoundTrialCard.tsx"), /if \(soundTrial\.sounds\.length === 0\) return null;/);
  assert.match(trial.TRIAL_TEXTS.help, /mode silencieux/);
});
