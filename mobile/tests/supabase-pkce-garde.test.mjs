// PKCE sûr ou rien (vérification demandée par le propriétaire le 2026-12-06, pilotage § 15).
// Aucune dépendance ajoutée : le fournisseur « natif » est simulé par node:crypto, comme le fera
// expo-crypto (SecRandomCopyBytes sur iOS, SecureRandom sur Android ; SHA-256 natif).
import "./helpers/aliases.mjs";
import { test } from "node:test";
import assert from "node:assert/strict";
import { createHash, randomFillSync } from "node:crypto";

const pkce = await import("../src/services/supabase/pkce.ts");

const nodeDigest = async (d) => {
  const view = ArrayBuffer.isView(d) ? Buffer.from(d.buffer, d.byteOffset, d.byteLength) : Buffer.from(d);
  const h = createHash("sha256").update(view).digest();
  return h.buffer.slice(h.byteOffset, h.byteOffset + h.length);
};
const nativeProvider = { getRandomValues: (a) => randomFillSync(a), digestSha256: nodeDigest };
// Polyfill faible, du type de ceux qui circulent : bon SHA-256, mais aléa tiré par Math.random.
const weakCrypto = () => ({
  getRandomValues: (a) => { for (let i = 0; i < a.length; i++) a[i] = Math.floor(Math.random() * 2 ** 32); return a; },
  subtle: { digest: async (_alg, d) => nodeDigest(d) },
});

test("vecteur RFC 7636 (annexe B) : le calcul d'auth-js donne le défi attendu", () => {
  const challenge = createHash("sha256").update(pkce.RFC7636_VERIFIER).digest("base64url");
  assert.equal(challenge, pkce.RFC7636_CHALLENGE);
});

test("présence : aléa, SHA-256, TextEncoder et btoa sont tous exigés", () => {
  assert.equal(pkce.hasSecureWebCrypto(globalThis), true, "Node fournit tout");
  assert.equal(pkce.hasSecureWebCrypto({}), false, "téléphone sans fournisseur : aucun crypto");
  assert.equal(pkce.hasSecureWebCrypto({ crypto: weakCrypto(), btoa }), false, "sans TextEncoder, auth-js passerait en plain");
  assert.equal(pkce.hasSecureWebCrypto({ crypto: weakCrypto(), TextEncoder }), false, "sans btoa, auth-js échouerait");
  assert.equal(pkce.hasSecureWebCrypto({ crypto: { getRandomValues: () => null }, TextEncoder, btoa }), false, "aléa sans SHA-256");
});

test("vérification : environnement complet accepté ; empreinte fausse, aléa dégénéré, TextEncoder absent refusés", async () => {
  assert.deepEqual(await pkce.verifySecurePkce(globalThis), { ok: true });

  const faux = { TextEncoder, btoa, crypto: { getRandomValues: (a) => randomFillSync(a), subtle: { digest: async (_alg, d) => createHash("sha1").update(Buffer.from(d)).digest().buffer } } };
  assert.deepEqual(await pkce.verifySecurePkce(faux), { ok: false, reason: "empreinte SHA-256 incorrecte" }, "étiquetée s256 par auth-js, mais fausse");

  const zeros = { TextEncoder, btoa, crypto: { getRandomValues: (a) => a, subtle: { digest: async (_alg, d) => nodeDigest(d) } } };
  assert.deepEqual(await pkce.verifySecurePkce(zeros), { ok: false, reason: "aléa dégénéré" });

  const sansEncodeur = { btoa, crypto: weakCrypto() };
  assert.equal((await pkce.verifySecurePkce(sansEncodeur)).ok, false);
});

test("téléphone : un polyfill tiers (Math.random) n'est jamais accepté ; seul le fournisseur natif posé par installWebCrypto l'est", async () => {
  const scope = { TextEncoder, btoa, crypto: weakCrypto() };
  assert.equal(pkce.hasSecureWebCrypto(scope), true, "présent…");
  assert.deepEqual(await pkce.verifySecurePkce(scope), { ok: true }, "…et indiscernable par le seul calcul : d'où l'exigence de provenance");
  assert.deepEqual(await pkce.verifySecurePkce(scope, { requireNativeProvider: true }), { ok: false, reason: "crypto non posé par le fournisseur natif" });

  assert.equal(pkce.installWebCrypto(nativeProvider, scope), false, "sans « replace », l'existant est conservé");
  assert.equal(pkce.installWebCrypto(nativeProvider, scope, { replace: true }), true, "sur le téléphone : remplacé par la source native");
  assert.equal(scope.crypto.getRandomValues, nativeProvider.getRandomValues);
  assert.deepEqual(await pkce.verifySecurePkce(scope, { requireNativeProvider: true }), { ok: true });
  await assert.rejects(scope.crypto.subtle.digest("SHA-1", new Uint8Array(1)), /non pris en charge/);
  assert.equal(Object.keys(scope.crypto).includes(String(pkce.NATIVE_PROVIDER_MARK)), false, "marque non énumérable");
});

test("porte PKCE : vérification faite une seule fois ; refus si elle échoue", async () => {
  let appels = 0;
  const gate = pkce.createPkceGate(async () => { appels++; return { ok: false, reason: "essai" }; });
  assert.equal(await gate(), false);
  assert.equal(await gate(), false);
  assert.equal(appels, 1);
  const ok = pkce.createPkceGate(async () => ({ ok: true }));
  assert.equal(await ok(), true);
});
