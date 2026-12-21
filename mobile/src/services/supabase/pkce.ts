/**
 * PKCE sûr ou rien (vérification du 2026-12-03, précisée le 2026-12-06 : pilotage § 9.4 et § 15).
 *
 * Ce que fait @supabase/auth-js 2.120.0 (lu dans node_modules, `lib/helpers.js`) :
 * - `code_verifier` : `crypto.getRandomValues(new Uint32Array(56))`, dont on garde l'octet de poids
 *   faible de chaque case → 112 caractères hexadécimaux (56 octets d'aléa). Si l'objet `crypto`
 *   n'existe pas du tout, repli SANS AVERTISSEMENT sur `Math.random` (non cryptographique).
 * - `code_challenge` : `crypto.subtle.digest('SHA-256', new TextEncoder().encode(verifier))`, puis
 *   `btoa` en base64url. Si `crypto`, `crypto.subtle` ou `TextEncoder` manque : simple
 *   `console.warn` et « défi » = vérificateur lui-même.
 * - méthode : `plain` si défi === vérificateur, sinon `s256`. Une empreinte fausse partirait donc
 *   étiquetée `s256` : seule une vérification à valeur connue la détecte.
 * React Native 0.88 et le runtime d'Expo SDK 58 ne posent aucun objet `crypto` (vérifié dans
 * node_modules/expo/src/winter) : sans fournisseur, le PKCE serait dégradé.
 *
 * Règles de ce module :
 * 1. Les demandes qui ouvrent un flux PKCE (inscription, mot de passe oublié) sont refusées tant
 *    que `verifySecurePkce` n'a pas réussi. La connexion par mot de passe (`grant_type=password`)
 *    n'emploie pas PKCE et n'est pas concernée.
 * 2. Sur le téléphone (`requireNativeProvider`), seul un `crypto` posé par `installWebCrypto` à
 *    partir d'un fournisseur natif (expo-crypto, installé le 2026-12-19 : nativeCrypto.ts, bootstrap.ts) est
 *    accepté : un polyfill tiers, éventuellement fondé sur `Math.random`, ne suffit jamais.
 * 3. `verifySecurePkce` refait le calcul d'auth-js sur le vecteur de l'annexe B de la RFC 7636
 *    (mêmes primitives globales : TextEncoder, crypto.subtle.digest, btoa) et contrôle l'aléa.
 */

type Digest = (algorithm: "SHA-256", data: ArrayBuffer | ArrayBufferView) => Promise<ArrayBuffer>;
type RandomFill = <T extends ArrayBufferView | null>(array: T) => T;

interface ScopeLike {
  crypto?: { getRandomValues?: unknown; subtle?: { digest?: unknown } };
  TextEncoder?: unknown;
  btoa?: unknown;
}

/** Marque posée par `installWebCrypto` sur l'objet `crypto` qu'elle crée à partir d'une source native. */
export const NATIVE_PROVIDER_MARK = Symbol.for("radiza.webcrypto.native");

/** Vecteur de l'annexe B de la RFC 7636 (méthode S256). */
export const RFC7636_VERIFIER = "dBjftJeZ4CVP-mB92K27uhbUJU1p1r_wW1gFWFOEjXk";
export const RFC7636_CHALLENGE = "E9Melhoa2OwvFrEMTJguCHaoeK1t8URWbuGJSstw-cM";

export const PKCE_UNAVAILABLE_MESSAGE =
  "L'inscription et la réinitialisation du mot de passe ne sont pas encore disponibles dans l'application. Utilisez le site Web Radiza, puis connectez-vous ici.";

/** Présence de tout ce qu'auth-js emploie pour un défi S256 (aléa, SHA-256, TextEncoder, btoa). */
export function hasSecureWebCrypto(scope: unknown = globalThis): boolean {
  const s = scope as ScopeLike;
  return (
    typeof s.crypto?.getRandomValues === "function" &&
    typeof s.crypto?.subtle?.digest === "function" &&
    typeof s.TextEncoder === "function" &&
    typeof s.btoa === "function"
  );
}

export interface WebCryptoProvider {
  /** Remplit le tableau avec un aléa de qualité cryptographique (source native). */
  getRandomValues: RandomFill;
  /** Empreinte SHA-256 (source native). */
  digestSha256: (data: ArrayBuffer | ArrayBufferView) => Promise<ArrayBuffer>;
}

export interface InstallOptions {
  /**
   * Remplace tout objet `crypto` existant. À employer sur le téléphone, où aucun WebCrypto natif
   * n'existe : un éventuel polyfill posé par une autre bibliothèque est écarté au profit de la
   * source native. Par défaut : une implémentation existante (navigateur, Node) est conservée.
   */
  replace?: boolean;
}

/**
 * Pose `crypto.getRandomValues` et `crypto.subtle.digest('SHA-256', …)` à partir d'un fournisseur
 * natif et marque l'objet comme tel. Renvoie vrai si l'objet posé est complet.
 */
export function installWebCrypto(provider: WebCryptoProvider, scope: object = globalThis, options: InstallOptions = {}): boolean {
  const target = scope as { crypto?: Record<string | symbol, unknown> };
  if (!options.replace && typeof target.crypto?.getRandomValues === "function" && typeof (target.crypto?.subtle as { digest?: unknown } | undefined)?.digest === "function") {
    return false;
  }
  const digest: Digest = async (algorithm, data) => {
    if (algorithm !== "SHA-256") throw new Error(`Algorithme non pris en charge : ${String(algorithm)}`);
    return provider.digestSha256(data);
  };
  const value: Record<string | symbol, unknown> = { getRandomValues: provider.getRandomValues, subtle: { digest } };
  Object.defineProperty(value, NATIVE_PROVIDER_MARK, { value: true, enumerable: false });
  Object.defineProperty(target, "crypto", { value, configurable: true, writable: true });
  return typeof value.getRandomValues === "function";
}

export interface PkceCheck {
  ok: boolean;
  /** Raison d'un refus (diagnostic de développement ; jamais montrée telle quelle à l'utilisateur). */
  reason?: string;
}

export interface VerifyOptions {
  /** Exiger un `crypto` posé par `installWebCrypto` (téléphone). */
  requireNativeProvider?: boolean;
}

/**
 * Vérifie, par les mêmes primitives globales qu'auth-js, que le PKCE partira en S256 avec un aléa
 * natif : présence, provenance, vecteur RFC 7636 et contrôle de l'aléa. N'émet aucune requête.
 */
export async function verifySecurePkce(scope: unknown = globalThis, options: VerifyOptions = {}): Promise<PkceCheck> {
  try {
    if (!hasSecureWebCrypto(scope)) return { ok: false, reason: "WebCrypto, TextEncoder ou btoa absent" };
    const s = scope as {
      crypto: { getRandomValues: RandomFill; subtle: { digest: Digest } } & Record<symbol, unknown>;
      TextEncoder: new () => { encode(text: string): Uint8Array };
      btoa: (text: string) => string;
    };
    if (options.requireNativeProvider && s.crypto[NATIVE_PROVIDER_MARK] !== true) {
      return { ok: false, reason: "crypto non posé par le fournisseur natif" };
    }

    // Calcul d'auth-js (generatePKCEChallenge) sur le vecteur connu.
    const hash = await s.crypto.subtle.digest("SHA-256", new s.TextEncoder().encode(RFC7636_VERIFIER));
    const binary = Array.from(new Uint8Array(hash), (c) => String.fromCharCode(c)).join("");
    const challenge = s.btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
    if (challenge !== RFC7636_CHALLENGE) return { ok: false, reason: "empreinte SHA-256 incorrecte" };

    // Aléa, comme generatePKCEVerifier : deux tirages de Uint32Array(56), octets de poids faible.
    const lowBytes = (a: Uint32Array) => Array.from(a, (n) => n & 0xff);
    const a = s.crypto.getRandomValues(new Uint32Array(56));
    const b = s.crypto.getRandomValues(new Uint32Array(56));
    if (!(a instanceof Uint32Array) || !(b instanceof Uint32Array)) return { ok: false, reason: "getRandomValues ne renvoie pas le tableau" };
    const la = lowBytes(a);
    const lb = lowBytes(b);
    if (la.every((x) => x === la[0]) || la.join(",") === lb.join(",")) return { ok: false, reason: "aléa dégénéré" };
    return { ok: true };
  } catch (thrown) {
    return { ok: false, reason: thrown instanceof Error ? thrown.message : "erreur inconnue" };
  }
}

/** Vérification faite une seule fois, au premier besoin (inscription ou mot de passe oublié). */
export function createPkceGate(check: () => Promise<PkceCheck>): () => Promise<boolean> {
  let pending: Promise<boolean> | null = null;
  return () => {
    pending ??= check().then((r) => {
      if (!r.ok && typeof __DEV__ !== "undefined" && __DEV__) console.warn(`PKCE refusé : ${r.reason}`);
      return r.ok;
    });
    return pending;
  };
}
