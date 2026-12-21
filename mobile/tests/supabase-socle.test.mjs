// Lot 4.1 (feuille de route d'intégration Supabase, § 10) : socle Supabase du mobile, sans réseau ni
// paquet supabase-js. Correspondance des erreurs (§ 3.4), configuration publique et refus des clés
// secrètes (§ 3.9), stockage de session en morceaux (§ 10.6), rafraîchissement selon AppState
// (§ 13.5), authentification, rôle lu dans profiles, onboarding, géographie, composition et
// séparation d'avec l'aperçu de démonstration (§ 10.5).
// Exécution : npm test.
import "./helpers/aliases.mjs";
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { fakeDb, fakeJwt, memorySecureStore } from "./helpers/fakeSupabase.mjs";

const errors = await import("../src/services/supabase/errors.ts");
const config = await import("../src/services/supabase/config.ts");
const storage = await import("../src/services/supabase/sessionStorage.ts");
const lifecycle = await import("../src/services/supabase/sessionLifecycle.ts");
const authMod = await import("../src/services/supabase/auth.ts");
const onboardingMod = await import("../src/services/supabase/onboarding.ts");
const geographyMod = await import("../src/services/supabase/geography.ts");
const supa = await import("../src/services/supabase/index.ts");
const { createUnconnectedServices } = await import("../src/services/unconnected/index.ts");
const { RESELLER_TYPE_REQUIRED } = await import("../src/domain/validation/access.ts");

const USER = { id: "00000000-0000-4000-8000-000000000001", email: "essai@example.invalid", user_metadata: {} };
const okProfile = (role, status = "completed") => ({ data: { role, onboarding_status: status }, error: null });

// ── Erreurs ────────────────────────────────────────────────────────────────────────────────────
test("erreurs : chaque situation de la § 3.4 donne le code du contrat", () => {
  const t = (e) => errors.toServiceError(e, "Repli.").code;
  assert.equal(t({ message: "Network request failed", name: "TypeError" }), "NETWORK");
  assert.equal(t({ message: "x", name: "AuthRetryableFetchError", status: 0 }), "NETWORK");
  assert.equal(t({ message: "JWT expired", code: "PGRST301" }), "UNAUTHENTICATED");
  assert.equal(t({ message: "Auth session missing!", name: "AuthSessionMissingError" }), "UNAUTHENTICATED");
  assert.equal(t({ message: "permission denied for table orders", code: "42501" }), "FORBIDDEN");
  assert.equal(t({ message: "JSON object requested, multiple (or no) rows returned", code: "PGRST116" }), "NOT_FOUND");
  assert.equal(t({ message: "duplicate key", code: "23505" }), "CONFLICT");
  assert.equal(t({ message: "Stock insuffisant.", code: "P0001" }), "VALIDATION");
  assert.equal(t({ message: "violates check constraint", code: "23514" }), "VALIDATION");
  assert.equal(t({ message: "bizarre", code: "XX000" }), "UNKNOWN");
  assert.equal(t(null), "UNKNOWN");
});

test("erreurs : seul un refus métier (P0001) est montré tel quel ; jamais un message technique", () => {
  assert.equal(errors.toServiceError({ message: "Stock disponible insuffisant.", code: "P0001" }, "Repli.").message, "Stock disponible insuffisant.");
  assert.equal(errors.toServiceError({ message: "new row violates check constraint \"x\"", code: "23514" }, "Repli.").message, "Repli.");
  assert.equal(errors.toServiceError({ message: "permission denied", code: "42501" }, "Repli.").message, errors.FORBIDDEN_MESSAGE);
  assert.equal(errors.toServiceError({ message: "Failed to fetch", name: "TypeError" }, "Repli.").message, errors.NETWORK_MESSAGE);
});

// ── Configuration ──────────────────────────────────────────────────────────────────────────────
test("configuration : absente → non connecté ; clé anon et https → prête", () => {
  assert.deepEqual(config.readSupabaseConfig({}), { status: "absent" });
  const r = config.readSupabaseConfig({
    EXPO_PUBLIC_SUPABASE_URL: "https://exemple-essai.supabase.co/",
    EXPO_PUBLIC_SUPABASE_ANON_KEY: fakeJwt({ role: "anon" }),
    EXPO_PUBLIC_WEB_URL: "https://web-essai.example",
  });
  assert.equal(r.status, "ready");
  assert.equal(r.config.url, "https://exemple-essai.supabase.co");
  assert.equal(r.config.webUrl, "https://web-essai.example");
  assert.equal(config.readSupabaseConfig({ EXPO_PUBLIC_SUPABASE_URL: "https://a.supabase.co", EXPO_PUBLIC_SUPABASE_ANON_KEY: "sb_publishable_essai" }).status, "ready");
});

test("configuration : toute clé secrète est refusée (service_role, sb_secret_), même incomplète", () => {
  const url = "https://exemple-essai.supabase.co";
  assert.equal(config.readSupabaseConfig({ EXPO_PUBLIC_SUPABASE_URL: url, EXPO_PUBLIC_SUPABASE_ANON_KEY: fakeJwt({ role: "service_role" }) }).status, "secret-refused");
  assert.equal(config.readSupabaseConfig({ EXPO_PUBLIC_SUPABASE_ANON_KEY: "sb_secret_essai" }).status, "secret-refused");
  assert.equal(config.readSupabaseConfig({ EXPO_PUBLIC_SUPABASE_URL: url, EXPO_PUBLIC_SUPABASE_ANON_KEY: fakeJwt({ role: "authenticated" }) }).status, "secret-refused");
  assert.equal(config.readSupabaseConfig({ EXPO_PUBLIC_SUPABASE_URL: "http://a.supabase.co", EXPO_PUBLIC_SUPABASE_ANON_KEY: fakeJwt({ role: "anon" }) }).status, "invalid");
  assert.equal(config.readSupabaseConfig({ EXPO_PUBLIC_SUPABASE_URL: url, EXPO_PUBLIC_SUPABASE_ANON_KEY: "n-importe-quoi" }).status, "invalid");
});

test("configuration : adresses de retour des e-mails du Web (option W) seulement si le Web est configuré", () => {
  assert.deepEqual(config.webAuthRedirects(null), {});
  const r = config.webAuthRedirects("https://web-essai.example");
  assert.equal(r.signUp, "https://web-essai.example/auth/callback?flow=signup");
  assert.equal(r.passwordReset, "https://web-essai.example/auth/callback?flow=recovery&type=recovery&next=/reset-password");
  // Mêmes chemins que les actions du Web.
  const web = readFileSync(fileURLToPath(new URL("../../src/lib/actions/auth.ts", import.meta.url)), "utf8");
  assert.ok(web.includes('getAppUrl("/auth/callback?flow=signup")'));
  assert.ok(web.includes('getAppUrl("/auth/callback?flow=recovery&type=recovery&next=/reset-password")'));
});

// ── Stockage de session ────────────────────────────────────────────────────────────────────────
test("stockage : une session longue est découpée sous 2 048 octets par morceau et relue à l'identique", async () => {
  const store = memorySecureStore();
  const s = storage.createChunkedSecureStorage(store);
  const value = JSON.stringify({ access_token: "a".repeat(3000), user: { user_metadata: { full_name: "Ngalula Kabwè 🌽".repeat(40) } } });
  await s.setItem("sb-essai-auth-token", value);
  assert.equal(await s.getItem("sb-essai-auth-token"), value);
  for (const [k, v] of store.map) if (!k.endsWith(".n")) assert.ok(Buffer.byteLength(v, "utf8") <= 2048, k);
  assert.ok(Number(store.map.get("sb-essai-auth-token.n")) > 1);
});

test("stockage : une paire de substitution n'est jamais coupée ; les morceaux en trop sont effacés", async () => {
  const parts = storage.splitValue("a".repeat(599) + "🌽" + "b", 600);
  assert.equal(parts[0].length, 599);
  assert.equal(parts.join(""), "a".repeat(599) + "🌽" + "b");
  const store = memorySecureStore();
  const s = storage.createChunkedSecureStorage(store);
  await s.setItem("k", "x".repeat(2000));
  await s.setItem("k", "court");
  assert.deepEqual([...store.map.keys()].sort(), ["k.0", "k.n"]);
  await s.removeItem("k");
  assert.equal(store.map.size, 0);
});

test("stockage : morceau manquant → session absente et effacée (jamais reconstituée de travers)", async () => {
  const store = memorySecureStore();
  const s = storage.createChunkedSecureStorage(store);
  await s.setItem("k", "y".repeat(1500));
  store.map.delete("k.1");
  assert.equal(await s.getItem("k"), null);
  assert.equal(store.map.size, 0);
  await assert.rejects(() => s.setItem("clé interdite", "v"));
});

// ── Cycle de vie ───────────────────────────────────────────────────────────────────────────────
test("rafraîchissement : actif au premier plan, suspendu en arrière-plan, arrêté au détachement", () => {
  const calls = [];
  let listener;
  const auth = { startAutoRefresh: async () => calls.push("start"), stopAutoRefresh: async () => calls.push("stop") };
  const detach = lifecycle.attachAutoRefresh(auth, {
    currentState: "active",
    addEventListener: (_t, l) => ((listener = l), { remove: () => calls.push("removed") }),
  });
  listener("background");
  listener("active");
  detach();
  assert.deepEqual(calls, ["start", "stop", "start", "removed", "stop"]);
});

// ── Authentification et rôle ───────────────────────────────────────────────────────────────────
test("session : aucune session → null ; session → rôle et onboarding lus dans profiles", async () => {
  const empty = fakeDb();
  assert.deepEqual(await authMod.createSupabaseAuthService(empty.client).getSession(), { ok: true, data: null });

  const f = fakeDb({ auth: { getSession: { data: { session: { user: USER } }, error: null } }, responses: { profiles: [okProfile("reseller")] } });
  const r = await authMod.createSupabaseAuthService(f.client).getSession();
  assert.deepEqual(r, { ok: true, data: { userId: USER.id, email: USER.email, role: "reseller", onboardingCompleted: true } });
  assert.deepEqual(f.calls[0].ops, [["from", "profiles"], ["select", "role, onboarding_status"], ["eq", "id", USER.id], ["maybeSingle"]]);
});

test("session : rôle inconnu ou profil absent → erreur et session locale fermée (aucun accès par défaut)", async () => {
  const f = fakeDb({ auth: { getSession: { data: { session: { user: USER } }, error: null } }, responses: { profiles: [{ data: { role: "superviseur", onboarding_status: "completed" }, error: null }] } });
  const r = await authMod.createSupabaseAuthService(f.client).getSession();
  assert.equal(r.ok, false);
  assert.equal(r.error.message, authMod.UNKNOWN_ROLE_MESSAGE);
  assert.deepEqual(f.authCalls.at(-1), ["signOut", { scope: "local" }]);

  const g = fakeDb({ auth: { getSession: { data: { session: { user: USER } }, error: null } }, responses: { profiles: [{ data: null, error: null }] } });
  const r2 = await authMod.createSupabaseAuthService(g.client).getSession();
  assert.equal(r2.error.message, authMod.PROFILE_NOT_FOUND_MESSAGE);
});

test("session : jeton révoqué → retour à la connexion (null) ; hors réseau → NETWORK, session conservée", async () => {
  const f = fakeDb({ auth: { getSession: { data: { session: { user: USER } }, error: null } }, responses: { profiles: [{ data: null, error: { message: "JWT expired", code: "PGRST301" } }] } });
  assert.deepEqual(await authMod.createSupabaseAuthService(f.client).getSession(), { ok: true, data: null });
  assert.deepEqual(f.authCalls.at(-1), ["signOut", { scope: "local" }]);

  const g = fakeDb({ auth: { getSession: { data: { session: { user: USER } }, error: null } }, responses: { profiles: [new TypeError("Network request failed")] } });
  const r = await authMod.createSupabaseAuthService(g.client).getSession();
  assert.equal(r.error.code, "NETWORK");
  assert.ok(!g.authCalls.some((c) => c[0] === "signOut"));
});

test("connexion : messages du Web (adresse non confirmée, identifiants incorrects), réseau signalé", async () => {
  const notConfirmed = fakeDb({ auth: { signInWithPassword: { data: { user: null, session: null }, error: { message: "Email not confirmed", status: 400 } } } });
  assert.equal((await authMod.createSupabaseAuthService(notConfirmed.client).signInWithPassword({ email: " a@b.cd ", password: "x" })).error.message, authMod.EMAIL_NOT_CONFIRMED_MESSAGE);
  assert.deepEqual(notConfirmed.authCalls[0], ["signInWithPassword", { email: "a@b.cd", password: "x" }]);

  const bad = fakeDb({ auth: { signInWithPassword: { data: { user: null, session: null }, error: { message: "Invalid login credentials", status: 400 } } } });
  assert.equal((await authMod.createSupabaseAuthService(bad.client).signInWithPassword({ email: "a@b.cd", password: "x" })).error.message, authMod.BAD_CREDENTIALS_MESSAGE);

  const net = fakeDb({ auth: { signInWithPassword: { data: { user: null, session: null }, error: { message: "x", name: "AuthRetryableFetchError", status: 0 } } } });
  assert.equal((await authMod.createSupabaseAuthService(net.client).signInWithPassword({ email: "a@b.cd", password: "x" })).error.code, "NETWORK");

  const good = fakeDb({ auth: { signInWithPassword: { data: { user: USER, session: { user: USER } }, error: null } }, responses: { profiles: [okProfile("company", "pending")] } });
  const r = await authMod.createSupabaseAuthService(good.client).signInWithPassword({ email: "a@b.cd", password: "x" });
  assert.deepEqual(r.data, { userId: USER.id, email: USER.email, role: "company", onboardingCompleted: false });
});

test("inscription : type de compte transmis en preferred_role ; adresse déjà prise ; e-mail de confirmation", async () => {
  // 8 caractères au moins depuis le 2026-12-19 (alignement sur le Web).
  const input = { accountType: "reseller", fullName: " Essai ", email: "a@b.cd", phone: "", password: "secret12" };
  const sent = fakeDb({ auth: { signUp: { data: { user: { ...USER, identities: [{}] }, session: null }, error: null } } });
  const svc = authMod.createSupabaseAuthService(sent.client, { signUpRedirectUrl: "https://web-essai.example/auth/callback?flow=signup" });
  assert.deepEqual(await svc.signUp(input), { ok: true, data: { kind: "emailConfirmationRequired" } });
  assert.deepEqual(sent.authCalls[0][1].options, {
    emailRedirectTo: "https://web-essai.example/auth/callback?flow=signup",
    data: { preferred_role: "reseller", full_name: "Essai", phone: null },
  });

  const taken = fakeDb({ auth: { signUp: { data: { user: { ...USER, identities: [] }, session: null }, error: null } } });
  assert.equal((await authMod.createSupabaseAuthService(taken.client).signUp(input)).error.message, authMod.ALREADY_REGISTERED_MESSAGE);
  assert.equal((await authMod.createSupabaseAuthService(fakeDb().client).signUp({ ...input, password: "123" })).error.code, "VALIDATION");
});

test("mot de passe oublié : même réponse que le compte existe ou non ; seule la panne réseau est signalée", async () => {
  const apiError = fakeDb({ auth: { resetPasswordForEmail: { error: { message: "User not found", status: 400 } } } });
  const svc = authMod.createSupabaseAuthService(apiError.client, { passwordResetRedirectUrl: "https://web-essai.example/r" });
  assert.deepEqual(await svc.requestPasswordReset("a@b.cd"), { ok: true, data: undefined });
  assert.deepEqual(apiError.authCalls[0], ["resetPasswordForEmail", "a@b.cd", { redirectTo: "https://web-essai.example/r" }]);
  const net = fakeDb({ auth: { resetPasswordForEmail: new TypeError("Failed to fetch") } });
  assert.equal((await authMod.createSupabaseAuthService(net.client).requestPasswordReset("a@b.cd")).error.code, "NETWORK");
  assert.equal((await svc.requestPasswordReset("pas-une-adresse")).error.code, "VALIDATION");
});

test("déconnexion : cet appareil par défaut (D-16) ; session fermée ailleurs → écouteur prévenu", async () => {
  const f = fakeDb();
  const svc = authMod.createSupabaseAuthService(f.client);
  assert.equal((await svc.signOut()).ok, true);
  assert.deepEqual(f.authCalls[0], ["signOut", { scope: "local" }]);
  let ended = 0;
  const off = svc.onSessionEnded(() => (ended += 1));
  f.emit("TOKEN_REFRESHED");
  f.emit("SIGNED_OUT");
  off();
  f.emit("SIGNED_OUT");
  assert.equal(ended, 1);
  assert.equal(f.listenerCount(), 0);
});

// ── Onboarding ─────────────────────────────────────────────────────────────────────────────────
test("onboarding : type verrouillé lu en base d'abord, puis dans les métadonnées de l'inscription", async () => {
  const user = { ...USER, user_metadata: { preferred_role: "reseller", full_name: "Méta" } };
  const f = fakeDb({ auth: { getUser: { data: { user }, error: null } }, responses: { profiles: [{ data: { full_name: "Base", phone: null, intended_role: "company" }, error: null }] } });
  const r = await onboardingMod.createSupabaseOnboardingService(f.client).getContext();
  assert.deepEqual(r.data, { email: USER.email, fullName: "Base", phone: null, lockedRole: "company" });
  assert.deepEqual(f.calls[0].ops.slice(0, 3), [["from", "profiles"], ["select", "full_name, phone, intended_role"], ["eq", "id", USER.id]]);
});

const submission = {
  role: "reseller", phone: " 0990000000 ", countryId: "00000000-0000-4000-a000-000000000001", provinceId: "00000000-0000-4000-a000-000000000002",
  city: " Ville ", company: null, reseller: { businessName: " Étab. ", type: "retailer", deliveryAddress: "" },
};

test("onboarding : paramètres exacts de complete_user_onboarding ; type transmis tel quel, jamais « wholesaler » supposé", async () => {
  const f = fakeDb({
    auth: { getUser: { data: { user: USER }, error: null } },
    responses: { profiles: [{ data: null, error: null }, { data: { intended_role: "reseller" }, error: null }], "rpc:complete_user_onboarding": [{ data: null, error: null }] },
  });
  assert.deepEqual(await onboardingMod.createSupabaseOnboardingService(f.client).complete(submission), { ok: true, data: undefined });
  assert.deepEqual(f.calls[0].ops, [["from", "profiles"], ["update", { phone: "0990000000" }], ["eq", "id", USER.id], ["is", "phone", null]]);
  assert.deepEqual(f.calls[2].ops[0], ["rpc", "complete_user_onboarding", {
    p_role: "reseller", p_country_id: submission.countryId, p_province_id: submission.provinceId, p_city: "Ville",
    p_company_name: null, p_company_description: null, p_company_address: null, p_company_phone: null,
    p_business_name: "Étab.", p_reseller_type: "retailer", p_delivery_address: null,
  }]);
  // Mêmes paramètres que l'action du Web.
  const web = readFileSync(fileURLToPath(new URL("../../src/lib/actions/auth.ts", import.meta.url)), "utf8");
  for (const p of Object.keys(f.calls[2].ops[0][2])) assert.ok(web.includes(`${p}:`), p);
});

test("onboarding : type absent refusé avant l'envoi ; type différent de l'inscription refusé ; refus métier montré tel quel", async () => {
  const none = fakeDb();
  assert.equal((await onboardingMod.createSupabaseOnboardingService(none.client).complete({ ...submission, reseller: { ...submission.reseller, type: null } })).error.message, RESELLER_TYPE_REQUIRED);
  assert.equal(none.calls.length, 0);

  const mismatch = fakeDb({ auth: { getUser: { data: { user: USER }, error: null } }, responses: { profiles: [{ data: null, error: null }, { data: { intended_role: "company" }, error: null }] } });
  assert.equal((await onboardingMod.createSupabaseOnboardingService(mismatch.client).complete(submission)).error.message, onboardingMod.ROLE_MISMATCH_MESSAGE);
  assert.ok(!mismatch.calls.some((c) => c.key.startsWith("rpc:")));

  const refused = fakeDb({
    auth: { getUser: { data: { user: USER }, error: null } },
    responses: { profiles: [{ data: null, error: null }, { data: null, error: null }], "rpc:complete_user_onboarding": [{ data: null, error: { message: "Province inconnue pour ce pays.", code: "P0001" } }] },
  });
  assert.deepEqual((await onboardingMod.createSupabaseOnboardingService(refused.client).complete(submission)).error, { code: "VALIDATION", message: "Province inconnue pour ce pays." });

  const done = fakeDb({
    auth: { getUser: { data: { user: USER }, error: null } },
    responses: { profiles: [{ data: null, error: null }, { data: null, error: null }], "rpc:complete_user_onboarding": [{ data: null, error: { message: "L'onboarding a déjà été finalisé.", code: "P0001" } }] },
  });
  assert.equal((await onboardingMod.createSupabaseOnboardingService(done.client).complete(submission)).ok, true);
});

// ── Géographie ─────────────────────────────────────────────────────────────────────────────────
test("géographie : mêmes requêtes que le Web ; panne → erreur, jamais une liste vide", async () => {
  const f = fakeDb({ responses: {
    countries: [{ data: [{ id: "c1", code: "CD", name: "Pays d'essai" }, { id: null, name: "incomplet" }], error: null }, { data: null, error: { message: "x", name: "TypeError" } }],
    provinces: [{ data: [{ id: "p1", country_id: "c1", code: "KN", name: "Province d'essai" }], error: null }],
  } });
  const geo = geographyMod.createSupabaseGeographyService(f.client);
  assert.deepEqual((await geo.listCountries()).data, [{ id: "c1", code: "CD", name: "Pays d'essai" }]);
  assert.deepEqual(f.calls[0].ops, [["from", "countries"], ["select", "id, code, name"], ["eq", "is_active", true], ["order", "name"]]);
  const down = await geo.listCountries();
  assert.equal(down.ok, false);
  assert.equal(down.error.message, "Impossible de charger la liste des pays.");
  assert.deepEqual((await geo.listProvinces("c1")).data, [{ id: "p1", countryId: "c1", code: "KN", name: "Province d'essai" }]);
});

// ── Composition et garde-fous ──────────────────────────────────────────────────────────────────
test("composition : seuls les contrats choisis sont branchés ; les autres restent « non connectés »", async () => {
  const f = fakeDb();
  const cfg = { url: "https://exemple-essai.supabase.co", anonKey: "sb_publishable_essai", webUrl: null };
  const services = supa.composeServices(createUnconnectedServices(), supa.createSupabaseServices(f.client, { config: cfg, contracts: ["geography"] }));
  assert.equal((await services.auth.signInWithPassword({ email: "a@b.cd", password: "x" })).error.code, "NOT_CONNECTED");
  assert.equal((await services.feed.listBanners()).error.code, "NOT_CONNECTED");
  assert.equal(typeof services.geography.listCountries, "function");
  assert.notEqual(services.geography, createUnconnectedServices().geography);
});

test("garde-fous : l'implémentation Supabase n'importe jamais l'aperçu, ne lit jamais « * », n'emploie aucune clé secrète", () => {
  const dir = fileURLToPath(new URL("../src/services/supabase/", import.meta.url));
  // Dossiers compris (rules/ : copies des modules purs du Web).
  for (const file of readdirSync(dir, { recursive: true }).filter((f) => String(f).endsWith(".ts"))) {
    // Code seulement : les commentaires peuvent citer ce qui est interdit.
    const src = readFileSync(dir + file, "utf8").replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "");
    assert.ok(!/preview/.test(src), `${file} importe l'aperçu`);
    assert.ok(!/select\(\s*["'`]\*/.test(src), `${file} lit *`);
    assert.ok(!/service_role["'`]\s*[,)]/.test(src) || file === "config.ts", `${file} emploie service_role`);
    // Feuille de route § 10.3 : jamais le jeton côté Société (BR-ORD-07) ; le QR de retrait pour
    // l'acheteur seulement : une seule lecture, dans la sélection du passe de retrait du Revendeur.
    if (String(file).replace(/\\/g, "/") === "orders.ts") {
      assert.ok(/PICKUP_PASS_COLUMNS = `[^`]*qr_code_token[^`]*`/.test(src), "orders.ts : passe de retrait sans jeton");
      // Hors de la sélection du passe et de getPickupPass (filtré sur reseller_id), aucune mention.
      const outside = src
        .replace(/PICKUP_PASS_COLUMNS = `[^`]*`/, "")
        .replace(/async getPickupPass\([\s\S]*?\n    async create\(/, "");
      assert.ok(!/qr_code_token/.test(outside), "orders.ts : le jeton n'est lu que par le passe de retrait");
      assert.ok(/async getPickupPass\([\s\S]*?\.eq\("reseller_id", user\.data\)[\s\S]*?\n    async create\(/.test(src), "passe de retrait : acheteur seulement");
    } else {
      assert.ok(!/qr_code_token/.test(src), `${file} lit le jeton du QR`);
    }
  }
  const demo = readFileSync(fileURLToPath(new URL("../src/preview/demoServices.ts", import.meta.url)), "utf8");
  assert.ok(!/services\/supabase|@supabase/.test(demo), "l'aperçu appelle Supabase");
});
