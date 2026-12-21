// Fournisseur cryptographique natif (expo-crypto ~58.0.9, installé sur autorisation le 2026-12-19,
// ADR-107) : adaptation à installWebCrypto, PKCE S256 vérifié sur le vecteur de la RFC 7636, et
// branchement dans bootstrap.ts avant la porte PKCE. Le module natif est simulé par WebCrypto de Node
// (mêmes primitives) ; aucun réseau.
import "./helpers/aliases.mjs";
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { webcrypto } from "node:crypto";

const { expoCryptoProvider } = await import("../src/services/supabase/nativeCrypto.ts");
const pkce = await import("../src/services/supabase/pkce.ts");
const read = (rel) => readFileSync(new URL(rel, import.meta.url), "utf8");

/** Double d'expo-crypto : mêmes noms et signatures, calculs par WebCrypto de Node. */
function fakeExpoCrypto() {
  const calls = [];
  return {
    calls,
    module: {
      CryptoDigestAlgorithm: { SHA256: "SHA-256" },
      getRandomValues: (array) => (calls.push(["getRandomValues", array.constructor.name]), webcrypto.getRandomValues(array)),
      digest: async (algorithm, data) => (calls.push(["digest", algorithm]), webcrypto.subtle.digest(algorithm, data)),
    },
  };
}

test("fournisseur natif : aléa et SHA-256 transmis à expo-crypto, tableau renvoyé tel quel", async () => {
  const { calls, module } = fakeExpoCrypto();
  const provider = expoCryptoProvider(module);
  const array = new Uint32Array(8);
  assert.equal(provider.getRandomValues(array), array);
  assert.equal(provider.getRandomValues(null), null);
  const hash = await provider.digestSha256(new TextEncoder().encode("abc"));
  assert.equal(Buffer.from(hash).toString("hex"), "ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad");
  assert.deepEqual(calls, [["getRandomValues", "Uint32Array"], ["digest", "SHA-256"]]);
});

test("PKCE : posé par le fournisseur natif, il passe le vecteur RFC 7636 et le contrôle de provenance", async () => {
  const scope = { TextEncoder, btoa };
  assert.equal(pkce.installWebCrypto(expoCryptoProvider(fakeExpoCrypto().module), scope, { replace: true }), true);
  assert.deepEqual(await pkce.verifySecurePkce(scope, { requireNativeProvider: true }), { ok: true });
  // Sans le fournisseur natif (crypto du moteur), la provenance est refusée.
  const engine = { TextEncoder, btoa, crypto: webcrypto };
  assert.equal((await pkce.verifySecurePkce(engine, { requireNativeProvider: true })).ok, false);
  // Un SHA-256 faux est détecté avant tout envoi.
  const broken = { TextEncoder, btoa };
  pkce.installWebCrypto({ getRandomValues: (a) => webcrypto.getRandomValues(a), digestSha256: async () => new ArrayBuffer(32) }, broken, { replace: true });
  assert.deepEqual(await pkce.verifySecurePkce(broken, { requireNativeProvider: true }), { ok: false, reason: "empreinte SHA-256 incorrecte" });
});

test("amorçage : expo-crypto posé (remplacement) avant la porte PKCE ; aucun polyfill JavaScript", () => {
  const boot = read("../src/services/supabase/bootstrap.ts");
  assert.match(boot, /import \* as ExpoCrypto from "expo-crypto";/);
  const install = boot.indexOf("installWebCrypto(expoCryptoProvider(ExpoCrypto as unknown as ExpoCryptoLike), globalThis, { replace: true });");
  const gateAt = boot.indexOf("createPkceGate(");
  assert.ok(install > 0, "fournisseur natif posé");
  assert.ok(gateAt > install, "posé avant la porte PKCE");
  const pkg = JSON.parse(read("../package.json"));
  for (const name of Object.keys(pkg.dependencies)) {
    assert.ok(!/crypto-js|get-random-values|webcrypto-shim|isomorphic-webcrypto/.test(name), `${name} : polyfill interdit`);
  }
});
