// Phase Mobile (2026-12-19) : parité du compte et de l'authentification avec le Web.
// - messages d'erreur de Supabase Auth : copie mobile comparée au module du Web, sur les mêmes erreurs ;
// - longueur minimale du mot de passe : 8, égale au Web ;
// - connexion et inscription refusées en 429 : messages du Web, jamais « mot de passe incorrect » ;
// - renvoi de l'e-mail de confirmation : même réponse que l'adresse existe ou non ; verrou respecté ;
// - « Se déconnecter » : cet appareil seulement ; « Fermer toutes les sessions » : portée globale ;
// - demande de suppression de compte (D-23) : appels et messages du Web, base sans la 051, verrou.
// Aucun réseau : double de test du client Supabase.
import "./helpers/aliases.mjs";
import { test } from "node:test";
import assert from "node:assert/strict";
import { fakeDb } from "./helpers/fakeSupabase.mjs";

const mobile = await import("../src/domain/authErrors.ts");
const web = await import("../../src/lib/auth/authErrors.ts");
const access = await import("../src/domain/validation/access.ts");
const authMod = await import("../src/services/supabase/auth.ts");
const deletion = await import("../src/services/supabase/accountDeletion.ts");
const gate = await import("../src/services/supabase/writeGate.ts");
const { createUnconnectedServices } = await import("../src/services/unconnected/index.ts");

const ERREURS = [
  null,
  { code: "over_email_send_rate_limit", status: 429, message: "email rate limit exceeded" },
  { code: "over_request_rate_limit", status: 429, message: "Request rate limit reached" },
  { status: 429, message: "Too many requests" },
  { status: 429, message: "For security purposes, you can only request this after 30 seconds. email" },
  { code: "invalid_credentials", status: 400, message: "Invalid login credentials" },
  { message: "Invalid login credentials" },
  { code: "email_not_confirmed", status: 400, message: "Email not confirmed" },
  { code: "user_already_exists", status: 422, message: "User already registered" },
  { code: "weak_password", status: 422, message: "Password should be at least 8 characters.", reasons: ["length"] },
  { code: "weak_password", status: 422, message: "Password is known to be weak", reasons: ["pwned"] },
  { code: "weak_password", status: 422, message: "Password should contain abcdefghijklmnopqrstuvwxyz, 0123456789", reasons: ["characters"] },
  { code: "email_address_invalid", status: 400, message: "Email address is invalid" },
  { code: "email_address_not_authorized", status: 400, message: "Email address not authorized" },
  { code: "captcha_failed", status: 400, message: "captcha" },
  { code: "signup_disabled", status: 422, message: "Signups not allowed" },
  { status: 503, message: "Service unavailable" },
  { status: 0, message: "Failed to fetch" },
  { code: "inconnu", status: 400, message: "Quelque chose" },
];

test("messages d'erreur Auth : copie mobile identique au module du Web, dans les trois contextes", () => {
  assert.equal(mobile.PASSWORD_MIN_LENGTH, web.PASSWORD_MIN_LENGTH);
  assert.equal(access.PASSWORD_MIN_LENGTH, 8);
  for (const erreur of ERREURS) {
    assert.equal(mobile.classifyAuthError(erreur), web.classifyAuthError(erreur), JSON.stringify(erreur));
    assert.equal(mobile.isAuthRateLimited(erreur), web.isAuthRateLimited(erreur), JSON.stringify(erreur));
    for (const contexte of ["login", "signup", "password_update"]) {
      assert.equal(mobile.authErrorMessage(contexte, erreur), web.authErrorMessage(contexte, erreur), `${contexte} ${JSON.stringify(erreur)}`);
    }
  }
});

const service = (auth = {}) => {
  const f = fakeDb({ auth });
  return { f, svc: authMod.createSupabaseAuthService(f.client, { securePkce: true, signUpRedirectUrl: "https://web.exemple.invalid/auth/callback?flow=signup" }) };
};

test("connexion refusée en 429 : message du Web, jamais « mot de passe incorrect »", async () => {
  const { svc } = service({ signInWithPassword: { data: { user: null, session: null }, error: { code: "over_request_rate_limit", status: 429, message: "Request rate limit reached" } } });
  const r = await svc.signInWithPassword({ email: "essai@example.invalid", password: "12345678" });
  assert.equal(r.ok, false);
  assert.equal(r.error.message, web.authErrorMessage("login", { code: "over_request_rate_limit", status: 429 }));
  assert.notEqual(r.error.message, authMod.BAD_CREDENTIALS_MESSAGE);
  const mauvais = service({ signInWithPassword: { data: { user: null, session: null }, error: { code: "invalid_credentials", status: 400, message: "Invalid login credentials" } } });
  const r2 = await mauvais.svc.signInWithPassword({ email: "essai@example.invalid", password: "12345678" });
  assert.equal(r2.error.message, authMod.BAD_CREDENTIALS_MESSAGE);
});

test("inscription : 8 caractères exigés avant tout envoi ; 429 = « votre compte n'a pas été créé »", async () => {
  const court = service();
  const r = await court.svc.signUp({ accountType: "reseller", fullName: "Essai", email: "essai@example.invalid", phone: null, password: "1234567" });
  assert.equal(r.ok, false);
  assert.equal(r.error.message, "Le mot de passe doit contenir au moins 8 caractères.");
  assert.equal(court.f.authCalls.filter(([nom]) => nom === "signUp").length, 0);

  const limite = service({ signUp: { data: { user: null, session: null }, error: { code: "over_email_send_rate_limit", status: 429, message: "email rate limit exceeded" } } });
  const r2 = await limite.svc.signUp({ accountType: "company", fullName: "Essai", email: "essai@example.invalid", phone: null, password: "12345678" });
  assert.equal(r2.error.message, "Votre compte n'a pas été créé : le nombre d'e-mails de confirmation autorisés est momentanément atteint. Veuillez réessayer un peu plus tard.");

  const faible = service({ signUp: { data: { user: null, session: null }, error: { code: "weak_password", status: 422, message: "Password is known to be weak", reasons: ["pwned"] } } });
  const r3 = await faible.svc.signUp({ accountType: "company", fullName: "Essai", email: "essai@example.invalid", phone: null, password: "12345678" });
  assert.equal(r3.error.message, "Ce mot de passe figure dans des fuites de données connues. Veuillez en choisir un autre.");
});

test("renvoi de l'e-mail : appel du Web, même réponse que l'adresse existe ou non, panne réseau signalée", async () => {
  const { f, svc } = service();
  const r = await svc.resendConfirmation("  essai@example.invalid ");
  assert.equal(r.ok, true);
  assert.deepEqual(f.authCalls.find(([nom]) => nom === "resend")[1], {
    type: "signup",
    email: "essai@example.invalid",
    options: { emailRedirectTo: "https://web.exemple.invalid/auth/callback?flow=signup" },
  });
  const limite = service({ resend: { error: { code: "over_email_send_rate_limit", status: 429, message: "email rate limit exceeded" } } });
  assert.equal((await limite.svc.resendConfirmation("essai@example.invalid")).ok, true, "429 non révélé, comme le Web");
  const reseau = service({ resend: { error: { status: 0, name: "AuthRetryableFetchError", message: "Failed to fetch" } } });
  const r3 = await reseau.svc.resendConfirmation("essai@example.invalid");
  assert.equal(r3.ok, false);
  assert.equal(r3.error.code, "NETWORK");
  assert.equal((await svc.resendConfirmation("pas-un-email")).error.code, "VALIDATION");
});

test("renvoi de l'e-mail sous le verrou G2 : refusé sur le téléphone, rien n'est envoyé", async () => {
  const f = fakeDb();
  const svc = authMod.createSupabaseAuthService(gate.createWriteGatedClient(f.client, gate.G2_WRITE_POLICY), { securePkce: true });
  const r = await svc.resendConfirmation("essai@example.invalid");
  assert.equal(r.ok, false);
  assert.equal(r.error.code, "NOT_CONNECTED");
  assert.equal(f.authCalls.filter(([nom]) => nom === "resend").length, 0);
  assert.equal(gate.G2_WRITE_POLICY.auth.includes("resend"), false);
  assert.equal(gate.G3_1_WRITE_POLICY.auth.includes("resend"), false);
});

test("« Se déconnecter » ferme cet appareil ; « Fermer toutes les sessions » est global, même sous le verrou", async () => {
  const f = fakeDb();
  const svc = authMod.createSupabaseAuthService(gate.createWriteGatedClient(f.client, gate.G2_WRITE_POLICY), { securePkce: true });
  assert.equal((await svc.signOut()).ok, true);
  assert.equal((await svc.signOutEverywhere()).ok, true);
  const portees = f.authCalls.filter(([nom]) => nom === "signOut").map(([, o]) => o.scope);
  assert.deepEqual(portees, ["local", "global"]);
  const unconnected = createUnconnectedServices();
  assert.equal((await unconnected.auth.signOutEverywhere()).ok, true);
  assert.equal((await unconnected.auth.resendConfirmation("essai@example.invalid")).error.code, "NOT_CONNECTED");
});

const USER = { id: "00000000-0000-4000-8000-000000000001", email: "essai@example.invalid" };
const session = { getSession: { data: { session: { user: USER, access_token: "a", refresh_token: "r" } }, error: null } };

test("suppression de compte : état lu sur sa propre demande en attente", async () => {
  const f = fakeDb({ auth: session, responses: { account_deletion_requests: [{ data: { requested_at: "2026-12-19T10:00:00Z" }, error: null }, { data: null, error: null }] } });
  const svc = deletion.createSupabaseAccountDeletionService(f.client);
  assert.deepEqual((await svc.getStatus()).data, { state: "pending", requestedAt: "2026-12-19T10:00:00Z" });
  assert.deepEqual((await svc.getStatus()).data, { state: "none" });
  const lecture = f.calls.find((c) => c.key === "account_deletion_requests");
  assert.ok(JSON.stringify(lecture.ops).includes(USER.id));
  assert.ok(JSON.stringify(lecture.ops).includes("pending"));
});

test("suppression de compte : base sans la 051 → message du Web ; refus rédigés par la base montrés tels quels", async () => {
  const absente = fakeDb({ auth: session, responses: { account_deletion_requests: [{ data: null, error: { code: "PGRST205", message: "relation absente" } }], "rpc:request_account_deletion": [{ data: null, error: { code: "PGRST202", message: "fonction absente" } }] } });
  const svc = deletion.createSupabaseAccountDeletionService(absente.client);
  assert.equal((await svc.getStatus()).error.message, deletion.DELETION_NOT_AVAILABLE_MESSAGE);
  assert.equal((await svc.request("")).error.message, deletion.DELETION_NOT_AVAILABLE_MESSAGE);
  const enCours = fakeDb({ responses: { "rpc:request_account_deletion": [{ data: null, error: { code: "P0001", message: "Une demande de suppression de votre compte est déjà en cours de traitement." } }] } });
  const r = await deletion.createSupabaseAccountDeletionService(enCours.client).request("motif");
  assert.equal(r.error.message, "Une demande de suppression de votre compte est déjà en cours de traitement.");
  assert.equal((await svc.request("x".repeat(1001))).error.message, deletion.REASON_TOO_LONG_MESSAGE);
});

test("suppression de compte : demande, annulation et messages du Web ; motif vide envoyé comme absent", async () => {
  const f = fakeDb({ responses: { "rpc:request_account_deletion": [{ data: "00000000-0000-4000-8000-0000000000aa", error: null }], "rpc:cancel_account_deletion_request": [{ data: true, error: null }, { data: false, error: null }] } });
  const svc = deletion.createSupabaseAccountDeletionService(f.client);
  assert.equal((await svc.request("   ")).data, deletion.DELETION_REQUESTED_MESSAGE);
  assert.deepEqual(f.calls.find((c) => c.key === "rpc:request_account_deletion").ops[0].slice(-1)[0] ?? null, { p_reason: null });
  assert.equal((await svc.cancel()).data, deletion.DELETION_CANCELLED_MESSAGE);
  assert.equal((await svc.cancel()).error.message, deletion.NO_PENDING_DELETION_MESSAGE);
});

test("suppression de compte sous le verrou G2 : écritures refusées sur le téléphone, lecture permise", async () => {
  const f = fakeDb({ auth: session, responses: { account_deletion_requests: [{ data: null, error: null }] } });
  const svc = deletion.createSupabaseAccountDeletionService(gate.createWriteGatedClient(f.client, gate.G2_WRITE_POLICY));
  assert.deepEqual((await svc.getStatus()).data, { state: "none" });
  const r = await svc.request("motif");
  assert.equal(r.error.code, "NOT_CONNECTED");
  assert.equal((await svc.cancel()).error.code, "NOT_CONNECTED");
  assert.equal(f.calls.filter((c) => c.key.startsWith("rpc:")).length, 0);
});
