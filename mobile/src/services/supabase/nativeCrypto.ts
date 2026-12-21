/**
 * Fournisseur WebCrypto natif du téléphone pour le PKCE d'auth-js (expo-crypto ~58.0.9, installé
 * sur autorisation du propriétaire le 2026-12-19, ADR-107). L'aléa et le SHA-256 viennent du module
 * natif d'Expo, jamais d'un polyfill JavaScript (règle 2 de pkce.ts) ; `verifySecurePkce` contrôle
 * ensuite le résultat sur le vecteur de la RFC 7636 avant toute inscription, tout mot de passe
 * oublié ou tout renvoi de l'e-mail de confirmation.
 *
 * Le module est reçu en paramètre : ce fichier n'importe rien de natif et se teste sous Node.
 */
import type { WebCryptoProvider } from "./pkce";

type TypedArray = Int8Array | Int16Array | Int32Array | Uint8Array | Uint16Array | Uint32Array | Uint8ClampedArray;

/** Partie d'expo-crypto employée ici (mêmes noms et signatures que le module). */
export interface ExpoCryptoLike {
  getRandomValues<T extends TypedArray>(typedArray: T): T;
  digest(algorithm: "SHA-256", data: ArrayBuffer | ArrayBufferView): Promise<ArrayBuffer>;
  CryptoDigestAlgorithm: { SHA256: "SHA-256" };
}

/** Adapte expo-crypto à l'interface attendue par `installWebCrypto`. */
export function expoCryptoProvider(module: ExpoCryptoLike): WebCryptoProvider {
  return {
    getRandomValues: <T extends ArrayBufferView | null>(array: T): T => {
      if (array === null) return array;
      return module.getRandomValues(array as unknown as TypedArray) as unknown as T;
    },
    digestSha256: (data) => module.digest(module.CryptoDigestAlgorithm.SHA256, data),
  };
}
