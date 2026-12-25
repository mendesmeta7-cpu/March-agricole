// Changement du mot de passe sur le mobile (ADR-107), copie de changePasswordAction,
// requestPasswordSetupOtpAction et getUserSecurityStatusAction du Web : contrôles et messages, deux
// parcours séparés (mot de passe actuel / code reçu par e-mail), vérification sur un client temporaire
// qui ne touche jamais la session de l'appareil, fermeture des autres sessions, et verrou (G2 refuse
// sans réseau). Doubles du client et faux serveur : aucun réseau. Valeurs d'essai seulement (Règle 2).
import "./helpers/aliases.mjs";
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fakeDb, fakeJwt } from "./helpers/fakeSupabase.mjs";

const auth = await import("../src/services/supabase/auth.ts");
const gate = await import("../src/services/supabase/writeGate.ts");
const errors = await import("../src/services/supabase/errors.ts");
const real = await import("../src/services/supabase/realClient.ts");
const pc = await import("../src/domain/passwordChange.ts");
const { PASSWORD_MIN_LENGTH } = await import("../src/domain/validation/access.ts");
const { authErrorMessage } = await import("../src/domain/authErrors.ts");

const M = pc.PASSWORD_CHANGE_MESSAGES;
const read = (rel) => readFileSync(new URL(rel, import.meta.url), "utf8");
const readWeb = (rel) => readFileSync(new URL(`../../${rel}`, import.meta.url), "utf8").replace(/\r/g, "");

const USER = "00000000-0000-4000-8000-0000000000a1";
const EMAIL = "compte@essai.invalid";
const user = { data: { user: { id: USER, email: EMAIL } }, error: null };
const input = (over = {}) => ({ currentPassword: "Ancien-essai-1", otp: "", newPassword: "Nouveau-essai-2", confirmPassword: "Nouveau-essai-2", ...over });

/** Service sur un double du client, derrière le verrou choisi ; vérificateur facultatif et noté. */
function setup({ hasPassword = true, policy = gate.RECETTE_ESSAI_WRITE_POLICY, verify = { error: null }, withVerifier = true, authOver = {}, rpc } = {}) {
  const f = fakeDb({
    auth: { getUser: user, ...authOver },
    responses: { "rpc:auth_user_has_password": [rpc ?? { data: hasPassword, error: null }] },
  });
  const verified = [];
  const verifyPassword = withVerifier ? async (email, password) => (verified.push([email, password]), verify) : undefined;
  const svc = auth.createSupabaseAuthService(gate.createWriteGatedClient(f.client, policy), { securePkce: true, verifyPassword });
  const authOps = () => f.authCalls.map((c) => c[0]);
  return { f, svc, verified, authOps };
}

// ─── Textes et contrôles ────────────────────────────────────────────────────

test("messages : ceux de security.ts du Web, mot pour mot ; libellés de SecurityPasswordDrawer", () => {
  const web = readWeb("src/lib/actions/security.ts");
  for (const [key, value] of Object.entries(M)) {
    const expected = key === "tooShort" ? value.replace(String(PASSWORD_MIN_LENGTH), "${PASSWORD_MIN_LENGTH}") : value;
    assert.ok(web.includes(expected), `${key} : ${value}`);
  }
  const drawer = readWeb("src/components/security/SecurityPasswordDrawer.tsx");
  for (const [key, value] of Object.entries(pc.PASSWORD_CHANGE_TEXTS)) {
    // P6.2 : le Web annonce encore « 6 chiffres » alors que Supabase en envoie 8 ; le mobile est corrigé,
    // le Web le sera dans une prochaine livraison (pilotage § 30.10).
    if (key === "title" || key === "cancel" || key === "otpHelper" || key === "otpPlaceholder") continue;
    assert.ok(drawer.includes(value), `${key} : ${value}`);
  }
  assert.doesNotMatch(pc.PASSWORD_CHANGE_TEXTS.otpHelper, /\d/, "aucun nombre de chiffres annoncé");
  assert.equal(PASSWORD_MIN_LENGTH, 8);
});

test("contrôles locaux dans l'ordre du Web ; deux parcours séparés", () => {
  const v = (over) => pc.validatePasswordChange({ hasPassword: true, currentPassword: "a", otp: "", newPassword: "Nouveau-1", confirmPassword: "Nouveau-1", ...over });
  assert.equal(v({ newPassword: "", confirmPassword: "" }), M.fieldsRequired);
  assert.equal(v({ newPassword: "Court-1", confirmPassword: "Court-1" }), M.tooShort);
  assert.equal(v({ confirmPassword: "Autre-123" }), M.mismatch);
  assert.equal(v({ currentPassword: "" }), M.currentRequired);
  assert.equal(v({ currentPassword: "Nouveau-1" }), M.sameAsCurrent);
  assert.equal(v({}), null);
  assert.equal(v({ hasPassword: false, otp: "" }), M.otpRequired);
  assert.equal(v({ hasPassword: false, otp: "12345" }), M.otpFormat);
  assert.equal(v({ hasPassword: false, otp: "12 3456" }), M.otpFormat);
  assert.equal(v({ hasPassword: false, otp: " 123456 " }), null);
});

// ─── Parcours avec mot de passe ─────────────────────────────────────────────

test("modification : vérification à part, même compte, mise à jour, autres sessions fermées", async () => {
  const { svc, verified, authOps, f } = setup();
  const r = await svc.changePassword(input());
  assert.deepEqual(r, { ok: true, data: { message: M.changed, otherSessionsRevoked: true } });
  assert.deepEqual(verified, [[EMAIL, "Ancien-essai-1"]], "mot de passe actuel vérifié pour le compte connecté");
  assert.deepEqual(authOps(), ["getUser", "getUser", "updateUser", "signOut"]);
  assert.deepEqual(f.authCalls.find((c) => c[0] === "updateUser")[1], { password: "Nouveau-essai-2" });
  assert.deepEqual(f.authCalls.find((c) => c[0] === "signOut")[1], { scope: "others" }, "cet appareil reste connecté");
  assert.ok(!f.authCalls.some((c) => c[0] === "signInWithPassword"), "la session de l'appareil n'est jamais remplacée");
});

test("modification : mot de passe actuel faux, refus 429, autre compte, refus de la mise à jour, révocation non confirmée", async () => {
  const faux = setup({ verify: { error: { message: "Invalid login credentials", status: 400, code: "invalid_credentials" } } });
  assert.deepEqual((await faux.svc.changePassword(input())).error, { code: "VALIDATION", message: M.currentIncorrect });
  assert.ok(!faux.authOps().includes("updateUser"));

  const limite = setup({ verify: { error: { message: "Request rate limit reached", status: 429, code: "over_request_rate_limit" } } });
  const refus = (await limite.svc.changePassword(input())).error;
  assert.notEqual(refus.message, M.currentIncorrect, "un refus 429 n'est jamais un mot de passe faux (ADR-103)");
  assert.equal(refus.message, authErrorMessage("login", { message: "Request rate limit reached", status: 429, code: "over_request_rate_limit" }));

  let n = 0;
  const conflit = setup({ authOver: { getUser: undefined } });
  conflit.f.client.auth.getUser = async () => (n++ === 0 ? user : { data: { user: { id: "autre", email: EMAIL } }, error: null });
  const gatedConflit = auth.createSupabaseAuthService(gate.createWriteGatedClient(conflit.f.client, gate.RECETTE_ESSAI_WRITE_POLICY), { verifyPassword: async () => ({ error: null }) });
  assert.deepEqual((await gatedConflit.changePassword(input())).error, { code: "UNAUTHENTICATED", message: M.sessionConflict });

  const sameErr = { message: "New password should be different from the old password.", status: 422, code: "same_password" };
  const identique = setup({ authOver: { updateUser: { data: { user: null }, error: sameErr } } });
  assert.deepEqual((await identique.svc.changePassword(input())).error, { code: "VALIDATION", message: authErrorMessage("password_update", sameErr) });
  assert.ok(!identique.authOps().includes("signOut"));

  const nonRevoque = setup({ authOver: { signOut: { error: { message: "échec d'essai", status: 500 } } } });
  assert.deepEqual((await nonRevoque.svc.changePassword(input())).data, { message: M.changedNotRevoked, otherSessionsRevoked: false });
});

test("refus sûrs : contrôle local sans réseau, sans session, statut illisible ou non booléen", async () => {
  const court = setup();
  assert.deepEqual((await court.svc.changePassword(input({ newPassword: "Court-1", confirmPassword: "Court-1" }))).error, { code: "VALIDATION", message: M.tooShort });
  assert.equal(court.f.calls.length + court.f.authCalls.length, 0, "aucun appel");

  const sansSession = setup({ authOver: { getUser: { data: { user: null }, error: null } } });
  assert.deepEqual((await sansSession.svc.changePassword(input())).error, { code: "UNAUTHENTICATED", message: M.sessionInvalid });
  for (const rpc of [{ data: "true", error: null }, { data: null, error: null }, { data: null, error: { message: "erreur d'essai", code: "XX000" } }]) {
    const s = setup({ rpc });
    assert.deepEqual((await s.svc.changePassword(input())).error, { code: "UNKNOWN", message: M.statusUnverifiable }, JSON.stringify(rpc));
    assert.equal(s.verified.length, 0);
    assert.ok(!s.authOps().includes("updateUser"));
  }
  // Statut : mêmes refus sûrs, messages de getUserSecurityStatusAction.
  assert.deepEqual(await setup({ hasPassword: false }).svc.getPasswordStatus(), { ok: true, data: { hasPassword: false } });
  assert.deepEqual((await setup({ rpc: { data: 1, error: null } }).svc.getPasswordStatus()).error, { code: "UNKNOWN", message: M.statusFailed });
  assert.deepEqual((await setup({ authOver: { getUser: { data: { user: null }, error: null } } }).svc.getPasswordStatus()).error, { code: "UNAUTHENTICATED", message: M.statusSessionInvalid });
});

// ─── Parcours sans mot de passe (compte Google) ─────────────────────────────

test("compte Google : code envoyé par réauthentification, puis mot de passe défini avec ce code", async () => {
  const code = setup({ hasPassword: false });
  assert.deepEqual(await code.svc.requestPasswordSetupCode(), { ok: true, data: M.codeSent });
  assert.deepEqual(code.authOps(), ["getUser", "reauthenticate"]);

  const deja = setup({ hasPassword: true });
  assert.deepEqual((await deja.svc.requestPasswordSetupCode()).error, { code: "CONFLICT", message: M.codeHasPassword });
  assert.ok(!deja.authOps().includes("reauthenticate"));
  const limite = setup({ hasPassword: false, authOver: { reauthenticate: { error: { message: "email rate limit exceeded", status: 429, code: "over_email_send_rate_limit" } } } });
  assert.deepEqual((await limite.svc.requestPasswordSetupCode()).error, { code: "VALIDATION", message: M.codeRateLimited });

  const defini = setup({ hasPassword: false, withVerifier: false });
  const r = await defini.svc.changePassword(input({ currentPassword: "", otp: " 123456 " }));
  assert.deepEqual(r.data, { message: M.defined, otherSessionsRevoked: true });
  assert.deepEqual(defini.f.authCalls.find((c) => c[0] === "updateUser")[1], { password: "Nouveau-essai-2", nonce: "123456" });
  assert.equal(defini.verified.length, 0, "aucun mot de passe actuel à vérifier");

  const expire = setup({ hasPassword: false, authOver: { updateUser: { data: { user: null }, error: { message: "Nonce has expired or is invalid", status: 401 } } } });
  assert.deepEqual((await expire.svc.changePassword(input({ otp: "123456" }))).error, { code: "VALIDATION", message: M.otpInvalid });
  const sansCode = setup({ hasPassword: false });
  assert.deepEqual((await sansCode.svc.changePassword(input({ otp: "" }))).error, { code: "VALIDATION", message: M.otpRequired });
});

// ─── Verrou et amorçage ─────────────────────────────────────────────────────

test("verrou G2 : statut lisible, mais aucun envoi de code, aucune vérification, aucune mise à jour", async () => {
  // Sous G2, l'amorçage ne fournit pas de vérificateur.
  const g2 = setup({ policy: gate.G2_WRITE_POLICY, withVerifier: false });
  assert.deepEqual(await g2.svc.getPasswordStatus(), { ok: true, data: { hasPassword: true } }, "lecture autorisée");
  const g2b = setup({ policy: gate.G2_WRITE_POLICY, withVerifier: false });
  assert.deepEqual((await g2b.svc.changePassword(input())).error, { code: "NOT_CONNECTED", message: errors.READ_ONLY_MESSAGE });
  assert.ok(!g2b.authOps().includes("updateUser"));
  const g2c = setup({ policy: gate.G2_WRITE_POLICY, hasPassword: false });
  assert.equal((await g2c.svc.requestPasswordSetupCode()).error.code, "NOT_CONNECTED");
  assert.ok(!g2c.authOps().includes("reauthenticate"), "rien n'a atteint Supabase Auth");
  const g2d = setup({ policy: gate.G2_WRITE_POLICY, hasPassword: false });
  assert.equal((await g2d.svc.changePassword(input({ otp: "123456" }))).error.code, "NOT_CONNECTED");
  assert.ok(!g2d.authOps().includes("updateUser"));

  assert.ok(gate.RECETTE_ESSAI_WRITE_POLICY.auth.includes("updateUser") && gate.RECETTE_ESSAI_WRITE_POLICY.auth.includes("reauthenticate"));
  assert.ok(!gate.G3_1_WRITE_POLICY.auth.includes("updateUser"));
  assert.ok(gate.READ_ONLY_RPCS.includes("auth_user_has_password"));
  const boot = read("../src/services/supabase/bootstrap.ts");
  assert.match(boot, /const passwordWritesOpen = policy\.auth\.includes\("updateUser"\);/);
  assert.match(boot, /const verifyPassword = passwordWritesOpen \? createPasswordVerifier\(reading\.config, \{ allowedOrigin \}\) : undefined;/);
});

test("vérificateur : client temporaire, session en mémoire refermée aussitôt, rien d'enregistré sur l'appareil", async () => {
  const requests = [];
  const exp = Math.floor(Date.now() / 1000) + 3600;
  const token = fakeJwt({ sub: USER, role: "authenticated", exp });
  const fetchImpl = async (url, init = {}) => {
    const u = new URL(String(url));
    requests.push(`${(init.method ?? "GET").toUpperCase()} ${u.pathname}${u.search}`);
    if (u.pathname === "/auth/v1/token") {
      const body = JSON.parse(init.body);
      if (body.password !== "Ancien-essai-1") {
        return new Response(JSON.stringify({ code: "invalid_credentials", error_code: "invalid_credentials", msg: "Invalid login credentials" }), { status: 400, headers: { "content-type": "application/json" } });
      }
      return new Response(
        JSON.stringify({ access_token: token, token_type: "bearer", expires_in: 3600, expires_at: exp, refresh_token: "r-essai", user: { id: USER, aud: "authenticated", email: EMAIL, app_metadata: {}, user_metadata: {}, created_at: "2026-12-01T00:00:00Z" } }),
        { status: 200, headers: { "content-type": "application/json" } }
      );
    }
    if (u.pathname === "/auth/v1/logout") return new Response(null, { status: 204 });
    throw new Error(`Route non prévue : ${u.pathname}`);
  };
  const verify = real.createPasswordVerifier({ url: "https://projet-essai.supabase.invalid", anonKey: fakeJwt({ role: "anon" }) }, { allowedOrigin: "https://projet-essai.supabase.invalid", fetch: fetchImpl });
  assert.deepEqual(await verify(EMAIL, "Ancien-essai-1"), { error: null });
  assert.deepEqual(requests, ["POST /auth/v1/token?grant_type=password", "POST /auth/v1/logout?scope=local"]);
  const refus = await verify(EMAIL, "faux");
  assert.equal(refus.error.code, "invalid_credentials");
  assert.equal(requests.length, 3, "aucune déconnexion quand la vérification échoue");
  const src = read("../src/services/supabase/realClient.ts");
  assert.match(src, /persistSession: false,\s*autoRefreshToken: false,\s*detectSessionInUrl: false/);
  assert.match(src, /storageKey: "radiza\.verification"/);
});

test("écran : carte « Gestion du mot de passe » dans « Sécurité et session », sans retour haptique ni journal", () => {
  const card = read("../src/components/account/PasswordChangeCard.tsx");
  assert.match(read("../src/components/account/AccountSecuritySection.tsx"), /<PasswordChangeCard \/>/);
  assert.match(card, /services\.auth\.getPasswordStatus\(\)/);
  assert.match(card, /services\.auth\.changePassword\(/);
  assert.match(card, /services\.auth\.requestPasswordSetupCode\(\)/);
  assert.ok(!/console\.|haptics/.test(card), "aucun journal, aucun retour haptique");
  assert.ok(!/useEffect/.test(card), "statut lu à l'ouverture seulement");
  assert.match(card, /autoComplete="current-password"/);
  assert.match(card, /autoComplete="new-password"/);
});
