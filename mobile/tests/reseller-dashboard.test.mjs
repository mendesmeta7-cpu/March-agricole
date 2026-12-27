/**
 * Accueil du Revendeur et photos de profil (ADR-110, ADR-111) : salutation du Web, lectures sous l'identité
 * du revendeur, rien d'autre que son en-tête. Aucun réseau.
 */
import "./helpers/aliases.mjs";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { fakeDb } from "./helpers/fakeSupabase.mjs";

const d = await import("../src/domain/resellerDashboard.ts");
const { profileInitials } = await import("../src/domain/profile.ts");
const service = await import("../src/services/supabase/resellerDashboard.ts");
const notifications = await import("../src/services/supabase/notifications.ts");
const read = (path) => readFileSync(new URL(path, import.meta.url), "utf8");

const USER = "00000000-0000-4000-8000-0000000000c1";
const session = { data: { session: { user: { id: USER, email: "compte@essai.invalid" } } }, error: null };
const network = { data: null, error: { message: "TypeError: Network request failed" } };

test("salutation : « Bonjour, Prénom », comme l'en-tête du Web", () => {
  assert.equal(d.resellerGreeting("Paul Ilunga"), "Bonjour, Paul");
  assert.equal(d.resellerGreeting("  Paul  "), "Bonjour, Paul");
  assert.equal(d.resellerGreeting(null), "Bonjour");
  assert.match(read("../../src/components/reseller/ResellerHeader.tsx"), /return `Bonjour, \$\{firstName\}`;/);
});

test("lecture : nom, photo et territoire du seul revendeur connecté ; ni propositions ni commandes", async () => {
  const f = fakeDb({ auth: { getSession: session }, responses: {
    profiles: [{ data: { full_name: "Paul Ilunga", avatar_url: "https://essai.invalid/photo.jpg" }, error: null }],
    resellers: [{ data: { business_name: "Boutique d'essai", provinces: { name: "Province R" }, countries: [{ name: "Pays R" }] }, error: null }],
  } });
  assert.deepEqual(await service.createSupabaseResellerDashboardService(f.client).getSummary(), { ok: true, data: {
    fullName: "Paul Ilunga", businessName: "Boutique d'essai", avatarUrl: "https://essai.invalid/photo.jpg", location: "Province R, Pays R",
  } });
  assert.deepEqual(f.calls.map((c) => [c.key, c.ops.filter((o) => o[0] === "eq")]).sort(), [["profiles", [["eq", "id", USER]]], ["resellers", [["eq", "id", USER]]]]);
});

test("lecture : lieu en échec → nom et photo conservés ; nom illisible → erreur ; sans session, aucune requête", async () => {
  const profile = { data: { full_name: "Paul Ilunga", avatar_url: null }, error: null };
  const partial = fakeDb({ auth: { getSession: session }, responses: { profiles: [profile], resellers: [network] } });
  const r = await service.createSupabaseResellerDashboardService(partial.client).getSummary();
  assert.deepEqual(r.data, { fullName: "Paul Ilunga", businessName: null, avatarUrl: null, location: null });
  const broken = fakeDb({ auth: { getSession: session }, responses: { profiles: [network], resellers: [network] } });
  assert.equal((await service.createSupabaseResellerDashboardService(broken.client).getSummary()).error.code, "NETWORK");
  const closed = fakeDb();
  assert.equal((await service.createSupabaseResellerDashboardService(closed.client).getSummary()).error.code, "UNAUTHENTICATED");
  assert.equal(closed.calls.length, 0);
});

test("cloche : décompte exact des notifications non lues du compte ; échec distinct de zéro", async () => {
  const f = fakeDb({ auth: { getSession: session }, responses: { notifications: [{ data: null, error: null, count: 3 }, { data: null, error: null, count: 0 }, network] } });
  const n = notifications.createSupabaseNotificationService(f.client);
  assert.deepEqual(await n.countUnread(), { ok: true, data: 3 });
  assert.deepEqual(await n.countUnread(), { ok: true, data: 0 });
  assert.equal((await n.countUnread()).error.code, "NETWORK");
  assert.deepEqual(f.calls[0].ops.slice(1), [["select", "id", { count: "exact", head: true }], ["eq", "user_id", USER], ["is", "read_at", null]]);
});

test("photo de profil : demandée au serveur, initiales dessous, échec jamais définitif", () => {
  assert.equal(profileInitials("Paul Ilunga"), "PI");
  const avatar = read("../src/components/ui/Avatar.tsx");
  assert.match(avatar, /profileInitials\(name\)/);
  assert.match(avatar, /setFailedUri\(source\)/, "échec retenu pour cette adresse seulement");
  assert.match(avatar, /useOnReconnect\(\(\) => setFailedUri\(null\)\)/, "nouvel essai au retour du réseau");
  // Cause de l'absence des photos : l'adresse n'était pas demandée. Elle l'est dans chaque lecture d'en-tête.
  assert.match(read("../src/services/supabase/companyDashboard.ts"), /DASHBOARD_COMPANY_COLUMNS = "[^"]*logo_url/);
  assert.match(read("../src/services/supabase/resellerDashboard.ts"), /full_name, avatar_url/);
  for (const path of ["../app/company/profile.tsx", "../app/reseller/profile.tsx", "../src/components/reseller/HomeHeader.tsx", "../src/components/company/DashboardOverview.tsx"]) {
    const code = read(path);
    assert.match(code, /<Avatar|<ProfileHead|ProfileParts/, path);
  }
});
