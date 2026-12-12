// NotificationService sur Supabase (mission B, 2026-12-03) : mêmes requêtes que le Web, colonnes
// explicites, seule la colonne read_at est écrite (droit vérifié au relevé du 2026-12-03). Aucun réseau :
// double de test du client. Les valeurs sont des valeurs d'essai, jamais des données de l'application.
import "./helpers/aliases.mjs";
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { fakeDb } from "./helpers/fakeSupabase.mjs";

const mod = await import("../src/services/supabase/notifications.ts");
const supa = await import("../src/services/supabase/index.ts");
const { createUnconnectedServices } = await import("../src/services/unconnected/index.ts");

const USER = "00000000-0000-4000-8000-0000000000e1";
const session = { data: { session: { user: { id: USER } } }, error: null };
const COLUMNS = "id, type, title, message, related_entity_type, related_entity_id, action_url, read_at, created_at";
const NOW = new Date("2026-12-03T12:00:00.000Z");
const row = (over = {}) => ({
  id: "00000000-0000-4000-8000-00000000a001",
  type: "DEMANDE_REPONSE",
  title: "Titre d'essai",
  message: "Message d'essai",
  related_entity_type: "demand",
  related_entity_id: "00000000-0000-4000-8000-00000000b001",
  action_url: "/dashboard/reseller/demands/00000000-0000-4000-8000-00000000b001",
  read_at: null,
  created_at: "2026-12-02T08:00:00+00:00",
  ...over,
});

test("notifications : même lecture que le Web (colonnes explicites, les siennes, plus récentes d'abord)", async () => {
  const f = fakeDb({
    auth: { getSession: session },
    responses: { notifications: [{ data: [row(), row({ id: null }), row({ id: "00000000-0000-4000-8000-00000000a002", type: "TYPE_INCONNU", read_at: "2026-12-02T09:00:00+00:00", message: "" })], error: null }] },
  });
  const r = await mod.createSupabaseNotificationService(f.client).listMine();
  assert.equal(r.ok, true);
  assert.deepEqual(f.calls[0].ops, [["from", "notifications"], ["select", COLUMNS], ["eq", "user_id", USER], ["order", "created_at", { ascending: false }]]);
  assert.ok(!COLUMNS.includes("user_id"), "user_id ne sert que de filtre");
  // La ligne sans identifiant est écartée ; un type inconnu et un message vide sont conservés tels quels.
  assert.deepEqual(r.data.map((n) => n.id), ["00000000-0000-4000-8000-00000000a001", "00000000-0000-4000-8000-00000000a002"]);
  assert.deepEqual(r.data[0], {
    id: "00000000-0000-4000-8000-00000000a001",
    type: "DEMANDE_REPONSE",
    title: "Titre d'essai",
    message: "Message d'essai",
    relatedEntityType: "demand",
    relatedEntityId: "00000000-0000-4000-8000-00000000b001",
    actionUrl: "/dashboard/reseller/demands/00000000-0000-4000-8000-00000000b001",
    readAt: null,
    createdAt: "2026-12-02T08:00:00+00:00",
  });
  assert.equal(r.data[1].type, "TYPE_INCONNU");
  assert.equal(r.data[1].message, "");
});

test("notifications : sans session → UNAUTHENTICATED sans requête ; panne → erreur, jamais une liste vide", async () => {
  const none = fakeDb();
  const r1 = await mod.createSupabaseNotificationService(none.client).listMine();
  assert.equal(r1.error.code, "UNAUTHENTICATED");
  assert.equal(none.calls.length, 0);

  const f = fakeDb({
    auth: { getSession: session },
    // Panne réseau telle que postgrest-js la rend sur React Native (code vide), puis rejet de fetch, puis jeton expiré.
    responses: { notifications: [{ data: null, error: { message: "TypeError: Network request failed", details: "", hint: "", code: "" } }, new TypeError("Network request failed"), { data: null, error: { message: "x", code: "PGRST301" } }] },
  });
  const svc = mod.createSupabaseNotificationService(f.client);
  const down = await svc.listMine();
  assert.equal(down.ok, false);
  assert.equal(down.error.code, "NETWORK");
  assert.equal((await svc.listMine()).error.code, "NETWORK");
  const expired = await svc.listMine();
  assert.equal(expired.error.code, "UNAUTHENTICATED");
});

test("notifications : marquer comme lue n'écrit que read_at, sur la sienne seulement (comme le Web)", async () => {
  const f = fakeDb({
    auth: { getSession: session },
    responses: { notifications: [{ data: null, error: null }, { data: null, error: { message: "permission denied for table notifications", code: "42501" } }] },
  });
  const svc = mod.createSupabaseNotificationService(f.client, { now: () => NOW });
  assert.equal((await svc.markRead("00000000-0000-4000-8000-00000000a001")).ok, true);
  assert.deepEqual(f.calls[0].ops, [
    ["from", "notifications"],
    ["update", { read_at: "2026-12-03T12:00:00.000Z" }],
    ["eq", "id", "00000000-0000-4000-8000-00000000a001"],
    ["eq", "user_id", USER],
  ]);
  const refused = await svc.markRead("00000000-0000-4000-8000-00000000a001");
  assert.equal(refused.error.code, "FORBIDDEN");

  const empty = await svc.markRead("");
  assert.equal(empty.error.code, "VALIDATION");
  assert.equal(f.calls.length, 2, "aucune requête pour un identifiant vide");
});

test("notifications : tout marquer ne touche que les non lues de l'utilisateur ; échec → message du Web", async () => {
  const f = fakeDb({
    auth: { getSession: session },
    responses: { notifications: [{ data: null, error: null }, { data: null, error: { message: "x", code: "XX000" } }] },
  });
  const svc = mod.createSupabaseNotificationService(f.client, { now: () => NOW });
  assert.equal((await svc.markAllRead()).ok, true);
  assert.deepEqual(f.calls[0].ops, [
    ["from", "notifications"],
    ["update", { read_at: "2026-12-03T12:00:00.000Z" }],
    ["eq", "user_id", USER],
    ["is", "read_at", null],
  ]);
  const failed = await svc.markAllRead();
  assert.equal(failed.error.code, "UNKNOWN");
  assert.equal(failed.error.message, mod.NOTIFICATIONS_UPDATE_FAILED_MESSAGE);
});

test("notifications : parité avec le Web et avec les droits de la base (read_at seule colonne modifiable)", () => {
  const read = (rel) => readFileSync(fileURLToPath(new URL(rel, import.meta.url)), "utf8");
  const webActions = read("../../src/lib/actions/notifications.ts");
  assert.equal((webActions.match(/\.update\(\{ read_at: new Date\(\)\.toISOString\(\) \}\)/g) ?? []).length, 2);
  assert.ok(webActions.includes('.is("read_at", null)'));
  assert.ok(webActions.includes(mod.NOTIFICATION_UPDATE_FAILED_MESSAGE));
  assert.ok(webActions.includes(mod.NOTIFICATIONS_UPDATE_FAILED_MESSAGE));
  const mig030 = read("../../supabase/migrations/20261101000030_security_hardening.sql");
  assert.ok(mig030.includes("GRANT UPDATE (read_at) ON public.notifications TO authenticated;"));
  const src = read("../src/services/supabase/notifications.ts").replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "");
  for (const m of src.matchAll(/\.update\(\{([^}]*)\}\)/g)) assert.deepEqual(m[1].split(",").map((s) => s.split(":")[0].trim()), ["read_at"]);
  assert.ok(!/\.(insert|delete)\(/.test(src), "l'application ne crée ni ne supprime de notification");
});

test("notifications : branchées seulement si le contrat est choisi", async () => {
  const f = fakeDb();
  const cfg = { url: "https://exemple-essai.supabase.co", anonKey: "sb_publishable_essai", webUrl: null };
  const base = createUnconnectedServices();
  const off = supa.composeServices(base, supa.createSupabaseServices(f.client, { config: cfg, contracts: ["geography"] }));
  assert.equal((await off.notifications.listMine()).error.code, "NOT_CONNECTED");
  const on = supa.composeServices(base, supa.createSupabaseServices(f.client, { config: cfg, contracts: ["notifications"] }));
  assert.equal((await on.notifications.listMine()).error.code, "UNAUTHENTICATED");
});
