// Vrai client Supabase du mobile (D-15, 2026-12-03) : la vraie bibliothèque @supabase/supabase-js,
// branchée sur un faux serveur derrière `fetch` (aucun réseau). On éprouve ce que les doubles ne
// peuvent pas prouver : la forme réelle des requêtes (Auth, PostgREST, RPC), la session persistée en
// morceaux chiffrables, la reprise après redémarrage, la déconnexion, et la forme réelle des erreurs
// rendues par la bibliothèque. Valeurs d'essai seulement (Règle 2) ; adresse en .invalid.
import "./helpers/aliases.mjs";
import { test } from "node:test";
import assert from "node:assert/strict";
import { createHash, randomFillSync } from "node:crypto";
import { fakeJwt, memorySecureStore } from "./helpers/fakeSupabase.mjs";

const { createRadizaSupabaseClient, SESSION_STORAGE_KEY } = await import("../src/services/supabase/realClient.ts");
const { createChunkedSecureStorage } = await import("../src/services/supabase/sessionStorage.ts");
const authMod = await import("../src/services/supabase/auth.ts");
const notifMod = await import("../src/services/supabase/notifications.ts");
const geoMod = await import("../src/services/supabase/geography.ts");
const onboardingMod = await import("../src/services/supabase/onboarding.ts");
const feedMod = await import("../src/services/supabase/feed.ts");

const URL_PROJET = "https://projet-essai.supabase.invalid";
const ANON = fakeJwt({ role: "anon", iss: "supabase" });
const USER_ID = "00000000-0000-4000-8000-0000000000f1";
const NOW = new Date("2026-12-03T12:00:00.000Z");

function sessionBody(token = "t1") {
  const exp = Math.floor(Date.now() / 1000) + 3600;
  return {
    access_token: fakeJwt({ sub: USER_ID, role: "authenticated", exp, essai: token, remplissage: "x".repeat(900) }),
    token_type: "bearer",
    expires_in: 3600,
    expires_at: exp,
    refresh_token: "jeton-de-rafraichissement-essai",
    user: {
      id: USER_ID,
      aud: "authenticated",
      role: "authenticated",
      email: "revendeur@essai.invalid",
      app_metadata: { provider: "email" },
      user_metadata: { preferred_role: "reseller" },
      identities: [{ id: USER_ID }],
      created_at: "2026-12-01T00:00:00Z",
    },
  };
}

/** Faux serveur : routes « MÉTHODE /chemin » → réponse ou fonction ; chaque requête est notée. */
function fakeServer(routes) {
  const requests = [];
  const fetchImpl = async (input, init = {}) => {
    const url = new URL(typeof input === "string" ? input : input.url ?? String(input));
    const method = (init.method ?? "GET").toUpperCase();
    const headers = new Headers(init.headers);
    const body = typeof init.body === "string" ? init.body : null;
    const req = { method, path: url.pathname, params: url.searchParams, headers, body: body ? JSON.parse(body) : null };
    requests.push(req);
    const route = routes[`${method} ${url.pathname}`];
    if (!route) throw new Error(`Route non prévue : ${method} ${url.pathname}`);
    const r = typeof route === "function" ? route(req) : route;
    if (r instanceof Error) throw r;
    const status = r.status ?? 200;
    return new Response(r.body === undefined || status === 204 ? null : JSON.stringify(r.body), {
      status,
      headers: { "content-type": "application/json", ...(r.headers ?? {}) },
    });
  };
  return { fetchImpl, requests };
}

const profileRoute = { body: [{ role: "reseller", onboarding_status: "completed" }] };

function build(server, store = memorySecureStore()) {
  const db = createRadizaSupabaseClient({ url: URL_PROJET, anonKey: ANON }, createChunkedSecureStorage(store), { allowedOrigin: URL_PROJET, fetch: server.fetchImpl });
  return { db, store, auth: authMod.createSupabaseAuthService(db, {}) };
}

test("vrai client : connexion, profil lu, session chiffrable en morceaux, reprise après redémarrage, déconnexion locale", async () => {
  const S = sessionBody();
  const server = fakeServer({
    "POST /auth/v1/token": { body: S },
    "GET /rest/v1/profiles": profileRoute,
    "POST /auth/v1/logout": { status: 204 },
  });
  const { auth, store } = build(server);

  const signed = await auth.signInWithPassword({ email: "revendeur@essai.invalid", password: "mot-de-passe-essai" });
  assert.equal(signed.ok, true, JSON.stringify(signed));
  assert.deepEqual(signed.data, { userId: USER_ID, email: "revendeur@essai.invalid", role: "reseller", onboardingCompleted: true });

  const token = server.requests.find((r) => r.path === "/auth/v1/token");
  assert.equal(token.params.get("grant_type"), "password");
  assert.equal(token.headers.get("apikey"), ANON);
  assert.equal(token.body.email, "revendeur@essai.invalid");

  const profile = server.requests.find((r) => r.path === "/rest/v1/profiles");
  assert.equal(profile.params.get("select"), "role,onboarding_status");
  assert.equal(profile.params.get("id"), `eq.${USER_ID}`);
  assert.equal(profile.headers.get("authorization"), `Bearer ${S.access_token}`, "lecture faite avec le jeton de l'utilisateur");
  assert.equal(profile.headers.get("apikey"), ANON);

  // Session persistée sous la clé de l'application, en morceaux de moins de 2 048 octets.
  const keys = [...store.map.keys()];
  assert.ok(keys.includes(`${SESSION_STORAGE_KEY}.n`), keys.join(", "));
  const chunks = Number(store.map.get(`${SESSION_STORAGE_KEY}.n`));
  assert.ok(chunks >= 2, "session longue découpée");
  for (const k of keys) assert.ok(Buffer.byteLength(store.map.get(k), "utf8") < 2048, `${k} trop long`);
  assert.ok(keys.every((k) => /^[\w.-]+$/.test(k)), "clés admises par expo-secure-store");

  // Redémarrage : nouveau client sur le même stockage, session reprise sans nouvelle connexion.
  const before = server.requests.length;
  const restarted = build(server, store);
  const resumed = await restarted.auth.getSession();
  assert.equal(resumed.ok, true);
  assert.equal(resumed.data?.userId, USER_ID);
  assert.equal(server.requests.slice(before).filter((r) => r.path === "/auth/v1/token").length, 0, "aucune nouvelle connexion");

  // Déconnexion de cet appareil (D-16 par défaut) : session effacée du stockage.
  assert.equal((await restarted.auth.signOut()).ok, true);
  const logout = server.requests.find((r) => r.path === "/auth/v1/logout");
  assert.equal(logout.params.get("scope"), "local");
  assert.deepEqual([...store.map.keys()].filter((k) => k.startsWith(SESSION_STORAGE_KEY)), []);
  assert.equal((await restarted.auth.getSession()).data, null);
});

test("vrai client : refus de connexion rendus avec les messages du Web ; panne réseau signalée", async () => {
  const replies = [
    { status: 400, body: { code: 400, error_code: "invalid_credentials", msg: "Invalid login credentials" } },
    { status: 400, body: { code: 400, error_code: "email_not_confirmed", msg: "Email not confirmed" } },
    new TypeError("Network request failed"),
  ];
  const server = fakeServer({ "POST /auth/v1/token": () => replies.shift() });
  const { auth } = build(server);
  const bad = await auth.signInWithPassword({ email: "revendeur@essai.invalid", password: "faux" });
  assert.deepEqual([bad.error.code, bad.error.message], ["VALIDATION", authMod.BAD_CREDENTIALS_MESSAGE]);
  const unconfirmed = await auth.signInWithPassword({ email: "revendeur@essai.invalid", password: "x" });
  assert.deepEqual([unconfirmed.error.code, unconfirmed.error.message], ["VALIDATION", authMod.EMAIL_NOT_CONFIRMED_MESSAGE]);
  const offline = await auth.signInWithPassword({ email: "revendeur@essai.invalid", password: "x" });
  assert.equal(offline.error.code, "NETWORK");
});

test("vrai client : requêtes PostgREST conformes (colonnes, filtres, tri, mise à jour, RPC) et erreurs réelles", async () => {
  const patches = [
    { status: 204 },
    { status: 401, body: { code: "PGRST301", message: "JWT expired", details: null, hint: null } },
    { status: 403, body: { code: "42501", message: "permission denied for table notifications", details: null, hint: null } },
    new TypeError("Network request failed"),
    { status: 204 },
  ];
  const server = fakeServer({
    "POST /auth/v1/token": { body: sessionBody() },
    "GET /rest/v1/profiles": profileRoute,
    "GET /rest/v1/notifications": { body: [] },
    "PATCH /rest/v1/notifications": () => patches.shift(),
    "GET /rest/v1/countries": { body: [{ id: "00000000-0000-4000-8000-0000000000c1", code: "CD", name: "Pays d'essai" }] },
    "POST /rest/v1/rpc/complete_user_onboarding": { status: 400, body: { code: "P0001", message: "Refus métier d'essai.", details: null, hint: null } },
  });
  const { db, auth } = build(server);
  assert.equal((await auth.signInWithPassword({ email: "revendeur@essai.invalid", password: "x" })).ok, true);

  const notifications = notifMod.createSupabaseNotificationService(db, { now: () => NOW });
  assert.deepEqual((await notifications.listMine()).data, []);
  const list = server.requests.find((r) => r.method === "GET" && r.path === "/rest/v1/notifications");
  assert.equal(list.params.get("select"), "id,type,title,message,related_entity_type,related_entity_id,action_url,read_at,created_at");
  assert.equal(list.params.get("user_id"), `eq.${USER_ID}`);
  assert.equal(list.params.get("order"), "created_at.desc");

  assert.equal((await notifications.markRead("00000000-0000-4000-8000-00000000a001")).ok, true);
  const patch = server.requests.find((r) => r.method === "PATCH");
  assert.deepEqual(patch.body, { read_at: "2026-12-03T12:00:00.000Z" });
  assert.equal(patch.params.get("id"), "eq.00000000-0000-4000-8000-00000000a001");
  assert.equal(patch.params.get("user_id"), `eq.${USER_ID}`);

  assert.equal((await notifications.markAllRead()).error.code, "UNAUTHENTICATED");
  assert.equal((await notifications.markAllRead()).error.code, "FORBIDDEN");
  assert.equal((await notifications.markAllRead()).error.code, "NETWORK");
  assert.equal((await notifications.markAllRead()).ok, true);
  const all = server.requests.filter((r) => r.method === "PATCH").at(-1);
  assert.equal(all.params.get("read_at"), "is.null");

  const geo = geoMod.createSupabaseGeographyService(db);
  assert.equal((await geo.listCountries()).data.length, 1);
  const countries = server.requests.find((r) => r.path === "/rest/v1/countries");
  assert.equal(countries.params.get("select"), "id,code,name");
  assert.equal(countries.params.get("is_active"), "eq.true");
  assert.equal(countries.params.get("order"), "name.asc");

  // RPC : paramètres nommés envoyés tels quels ; un refus métier (P0001) est montré à l'utilisateur.
  const onboarding = onboardingMod.createSupabaseOnboardingService(db);
  const rpcSent = await db.rpc("complete_user_onboarding", { p_role: "reseller", p_country_id: "00000000-0000-4000-8000-0000000000c1" });
  assert.equal(rpcSent.error.code, "P0001");
  const rpc = server.requests.find((r) => r.path === "/rest/v1/rpc/complete_user_onboarding");
  assert.deepEqual(rpc.body, { p_role: "reseller", p_country_id: "00000000-0000-4000-8000-0000000000c1" });
  assert.equal(typeof onboarding.complete, "function");

  // Toutes les requêtes portent la clé publique, jamais une autre.
  assert.ok(server.requests.every((r) => r.headers.get("apikey") === ANON));
});

test("vrai client : inscription et mot de passe oublié en PKCE (défi seulement, vérificateur dans le stockage chiffré)", async () => {
  const server = fakeServer({
    "POST /auth/v1/signup": {
      body: { id: USER_ID, aud: "authenticated", role: "", email: "revendeur@essai.invalid", identities: [{ id: USER_ID }], user_metadata: {}, app_metadata: {}, created_at: "2026-12-03T00:00:00Z" },
    },
    "POST /auth/v1/recover": { body: {} },
    // Code d'essai inconnu du faux serveur : la bibliothèque efface quand même le vérificateur.
    "POST /auth/v1/token": { status: 400, body: { code: 400, error_code: "flow_state_not_found", msg: "invalid flow state" } },
  });
  const store = memorySecureStore();
  const db = createRadizaSupabaseClient({ url: URL_PROJET, anonKey: ANON }, createChunkedSecureStorage(store), { allowedOrigin: URL_PROJET, fetch: server.fetchImpl });
  const WEB = "https://web-essai.invalid";
  const auth = authMod.createSupabaseAuthService(db, {
    signUpRedirectUrl: `${WEB}/auth/callback?flow=signup`,
    passwordResetRedirectUrl: `${WEB}/auth/callback?flow=recovery&type=recovery&next=/reset-password`,
  });

  const signed = await auth.signUp({ email: "revendeur@essai.invalid", password: "mot-de-passe-essai", fullName: "Revendeur d'essai", accountType: "reseller" });
  assert.deepEqual(signed, { ok: true, data: { kind: "emailConfirmationRequired" } });
  const signup = server.requests.find((r) => r.path === "/auth/v1/signup");
  assert.equal(signup.params.get("redirect_to"), `${WEB}/auth/callback?flow=signup`, "adresse de retour inchangée : aucun paramètre ajouté");
  assert.deepEqual(signup.body.data, { preferred_role: "reseller", full_name: "Revendeur d'essai", phone: null });

  // Le vérificateur (`code_verifier`) est tiré et rangé sur l'appareil, dans le stockage chiffré ;
  // seul son empreinte SHA-256 (le défi, méthode S256) part, dans le corps POST de /signup.
  const storage = createChunkedSecureStorage(store);
  const readVerifier = async () => JSON.parse((await storage.getItem(`${SESSION_STORAGE_KEY}-code-verifier`)) ?? "null");
  const verifier = await readVerifier();
  assert.match(verifier, /^[0-9a-f]{112}$/, "56 octets aléatoires (WebCrypto), en hexadécimal");
  assert.ok([...store.map.keys()].every((k) => /^[\w.-]+$/.test(k)), "clés admises par expo-secure-store");
  assert.equal(signup.body.code_challenge_method, "s256");
  assert.equal(signup.body.code_challenge, createHash("sha256").update(verifier).digest("base64url"), "défi = SHA-256(vérificateur)");
  assert.notEqual(signup.body.code_challenge, verifier);

  // Mot de passe oublié : nouveau couple ; le vérificateur rangé porte la marque « /recovery ».
  assert.equal((await auth.requestPasswordReset("revendeur@essai.invalid")).ok, true);
  const recover = server.requests.find((r) => r.path === "/auth/v1/recover");
  assert.equal(recover.params.get("redirect_to"), `${WEB}/auth/callback?flow=recovery&type=recovery&next=/reset-password`);
  const recoveryStored = await readVerifier();
  assert.match(recoveryStored, /^[0-9a-f]{112}\/recovery$/);
  const recoveryVerifier = recoveryStored.split("/")[0];
  assert.equal(recover.body.code_challenge_method, "s256");
  assert.equal(recover.body.code_challenge, createHash("sha256").update(recoveryVerifier).digest("base64url"));

  // Jusqu'ici, aucun vérificateur n'a quitté l'appareil : ni dans une adresse, ni dans un corps.
  const everything = () => JSON.stringify(server.requests.map((r) => [r.path, [...r.params], r.body]));
  for (const v of [verifier, recoveryVerifier]) assert.ok(!everything().includes(v), "vérificateur resté sur l'appareil");

  // Échange PKCE normal (inutile dans l'architecture D-16 retenue, où le Web vérifie le lien par
  // token_hash, mais éprouvé ici) : code + vérificateur envoyés au seul serveur d'authentification,
  // en POST, puis vérificateur effacé de l'appareil.
  const before = server.requests.length;
  await db.auth.exchangeCodeForSession("code-a-usage-unique-essai");
  const exchange = server.requests.slice(before).find((r) => r.path === "/auth/v1/token");
  assert.equal(exchange.method, "POST");
  assert.equal(exchange.params.get("grant_type"), "pkce");
  assert.deepEqual([...exchange.params.keys()], ["grant_type"], "rien d'autre dans l'adresse");
  assert.deepEqual(exchange.body, { auth_code: "code-a-usage-unique-essai", code_verifier: recoveryVerifier });
  assert.equal(await readVerifier(), null, "vérificateur effacé après l'échange");
  assert.ok(server.requests.every((r) => ![...r.params.values()].some((p) => p.includes(verifier) || p.includes(recoveryVerifier))), "jamais dans une adresse");
  assert.ok(server.requests.every((r) => r.headers.get("apikey") === ANON));
});

test("PKCE sûr ou rien : sans WebCrypto, inscription et mot de passe oublié refusés sans requête ; connexion par mot de passe inchangée", async () => {
  const { hasSecureWebCrypto, installWebCrypto, PKCE_UNAVAILABLE_MESSAGE } = await import("../src/services/supabase/pkce.ts");
  // Environnement du téléphone (React Native 0.88, Expo SDK 58) : aucun objet `crypto`.
  assert.equal(hasSecureWebCrypto({}), false);
  assert.equal(hasSecureWebCrypto({ crypto: { getRandomValues: () => null } }), false, "aléa sans SHA-256 : insuffisant");
  assert.equal(hasSecureWebCrypto(globalThis), true, "Node fournit WebCrypto");

  const server = fakeServer({ "POST /auth/v1/token": { body: sessionBody() }, "GET /rest/v1/profiles": profileRoute });
  const db = createRadizaSupabaseClient({ url: URL_PROJET, anonKey: ANON }, createChunkedSecureStorage(memorySecureStore()), { allowedOrigin: URL_PROJET, fetch: server.fetchImpl });
  const auth = authMod.createSupabaseAuthService(db, { securePkce: false });
  const up = await auth.signUp({ email: "revendeur@essai.invalid", password: "mot-de-passe-essai", fullName: "Revendeur", accountType: "reseller" });
  assert.deepEqual(up, { ok: false, error: { code: "NOT_CONNECTED", message: PKCE_UNAVAILABLE_MESSAGE } });
  const reset = await auth.requestPasswordReset("revendeur@essai.invalid");
  assert.equal(reset.error.code, "NOT_CONNECTED");
  assert.equal(server.requests.length, 0, "aucune requête : jamais de PKCE dégradé");
  assert.equal((await auth.signInWithPassword({ email: "revendeur@essai.invalid", password: "x" })).ok, true, "grant_type=password n'emploie pas PKCE");

  // Fournisseur natif (prévu : expo-crypto, sur accord) : pose les deux primitives, sans écraser l'existant.
  const scope = { TextEncoder, btoa };
  const provider = {
    getRandomValues: (a) => randomFillSync(a),
    digestSha256: async (d) => { const h = createHash("sha256").update(Buffer.from(d.buffer ?? d)).digest(); return h.buffer.slice(h.byteOffset, h.byteOffset + h.length); },
  };
  assert.equal(installWebCrypto(provider, scope), true);
  assert.equal(hasSecureWebCrypto(scope), true);
  const out = await scope.crypto.subtle.digest("SHA-256", new TextEncoder().encode("abc"));
  assert.equal(Buffer.from(out).toString("hex"), createHash("sha256").update("abc").digest("hex"));
  await assert.rejects(scope.crypto.subtle.digest("SHA-1", new Uint8Array(1)));
  const own = { crypto: globalThis.crypto };
  assert.equal(installWebCrypto(provider, own), false, "implémentation existante conservée");
  assert.equal(own.crypto, globalThis.crypto);
});

test("vrai client : flux du Revendeur (filtre OU encodé, filtres des tables jointes, page, total lu dans Content-Range)", async () => {
  const day = (offset) => new Date(Date.now() + offset * 86_400_000).toISOString().split("T")[0];
  const P1 = "00000000-0000-4000-8000-0000000000a1";
  const server = fakeServer({
    "POST /auth/v1/token": { body: sessionBody() },
    "GET /rest/v1/profiles": profileRoute,
    "GET /rest/v1/resellers": { body: [{ id: USER_ID, province_id: P1, country_id: null, provinces: { name: "Province d'essai" } }] },
    "GET /rest/v1/products": { body: [{ id: "00000000-0000-4000-8000-00000000d001" }] },
    "GET /rest/v1/companies": { body: [] },
    "GET /rest/v1/productions": {
      headers: { "content-range": "12-12/13" },
      body: [{
        id: "00000000-0000-4000-8000-00000000e001", title: "Production d'essai", unit: "tonne", expected_quantity: "8", status: "harvested",
        product: { name: "Produit d'essai", category: "Catégorie d'essai" },
        company: { id: "00000000-0000-4000-8000-00000000f001", name: "Société d'essai", verification_status: "verified" },
        campaigns: [{ id: "00000000-0000-4000-8000-00000000c001", title: "Campagne", status: "active", end_date: day(5), unit_price: "3", min_order_quantity: 1,
          campaign_destinations: [{ id: "d", province_id: P1, city_name: "Ville", order_deadline_date: null }], campaign_delivery_zones: [] }],
      }],
    },
    "POST /rest/v1/rpc/get_campaigns_available_quantity": { body: [{ campaign_id: "00000000-0000-4000-8000-00000000c001", available_quantity: 2 }] },
  });
  const { db, auth } = build(server);
  assert.equal((await auth.signInWithPassword({ email: "revendeur@essai.invalid", password: "x" })).ok, true);
  const page = await feedMod.createSupabaseFeedService(db).listProductions({ search: "maïs", category: "Catégorie d'essai", cycle: "harvested", provinceId: P1, page: 2 });
  assert.equal(page.ok, true, JSON.stringify(page));
  assert.equal(page.data.totalCount, 13, "total lu dans Content-Range");
  assert.deepEqual(page.data.items[0].campaign.access, { isEligible: true, canOrder: true, reason: "ORDER_ALLOWED", message: null });
  const q = server.requests.find((r) => r.path === "/rest/v1/productions");
  assert.ok(q.params.get("select").includes("verification_status") && !/\s/.test(q.params.get("select")), "colonnes sans espaces");
  assert.deepEqual(q.params.getAll("status"), ["in.(planned,growing,harvested)", "eq.harvested"]);
  assert.equal(q.params.get("is_public"), "eq.true");
  assert.equal(q.params.get("product.category"), "eq.Catégorie d'essai");
  assert.equal(q.params.get("company.province_id"), `eq.${P1}`);
  assert.equal(q.params.get("or"), "(title.ilike.%maïs%,location_name.ilike.%maïs%,product_id.in.(00000000-0000-4000-8000-00000000d001))");
  assert.equal(q.params.get("order"), "created_at.desc,id.desc");
  assert.deepEqual([q.params.get("offset"), q.params.get("limit")], ["12", "12"]);
  assert.match(q.headers.get("prefer") ?? "", /count=exact/);
  const rpc = server.requests.find((r) => r.path === "/rest/v1/rpc/get_campaigns_available_quantity");
  assert.deepEqual(rpc.body, { p_campaign_ids: ["00000000-0000-4000-8000-00000000c001"] });
});
