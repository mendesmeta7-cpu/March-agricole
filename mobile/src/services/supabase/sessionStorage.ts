/**
 * Stockage de la session Supabase sur l'appareil (feuille de route § 3.3, § 10.6 et § 13.5).
 *
 * La session est chiffrée par le système (Android Keystore, trousseau iOS) grâce à
 * `expo-secure-store` (dépendance soumise à la décision D-15). SecureStore n'est pas prévu pour des
 * valeurs volumineuses (avertissement au-delà de 2 048 octets sur Android) et une session Supabase
 * dépasse souvent cette taille : la valeur est donc découpée en morceaux courts, chacun stocké dans
 * SecureStore, plutôt que chiffrée dans un stockage ordinaire (ce qui demanderait deux dépendances
 * de plus). Ce module ne dépend que de la forme de SecureStore : il se teste sans le paquet.
 *
 * Clés : `<clé>.n` (nombre de morceaux), `<clé>.0`, `<clé>.1`… Une session incomplète (morceau
 * manquant) est effacée et considérée comme absente : l'utilisateur se reconnecte, jamais une
 * session reconstituée de travers.
 */

/** Forme des fonctions d'`expo-secure-store` employées ici. */
export interface SecureStoreLike {
  getItemAsync(key: string): Promise<string | null>;
  setItemAsync(key: string, value: string): Promise<void>;
  deleteItemAsync(key: string): Promise<void>;
}

/** Interface de stockage attendue par `@supabase/supabase-js` (option `auth.storage`). */
export interface AuthStorage {
  getItem(key: string): Promise<string | null>;
  setItem(key: string, value: string): Promise<void>;
  removeItem(key: string): Promise<void>;
}

/**
 * 600 unités UTF-16 au plus par morceau : au pire 1 800 octets en UTF-8 (caractères accentués du nom
 * dans les métadonnées), sous la limite de 2 048 octets.
 */
export const CHUNK_LENGTH = 600;

/** Clés admises par SecureStore : lettres, chiffres, « . », « - » et « _ ». */
const KEY_PATTERN = /^[\w.-]+$/;

/** Découpe sans séparer une paire de substitution UTF-16 (emoji, caractères hors du plan de base). */
export function splitValue(value: string, size = CHUNK_LENGTH): string[] {
  const chunks: string[] = [];
  let index = 0;
  while (index < value.length) {
    let end = Math.min(index + size, value.length);
    const last = value.charCodeAt(end - 1);
    if (end < value.length && last >= 0xd800 && last <= 0xdbff) end -= 1;
    chunks.push(value.slice(index, end));
    index = end;
  }
  return chunks.length > 0 ? chunks : [""];
}

export function createChunkedSecureStorage(store: SecureStoreLike, size = CHUNK_LENGTH): AuthStorage {
  const countKey = (key: string) => `${key}.n`;
  const chunkKey = (key: string, i: number) => `${key}.${i}`;
  const assertKey = (key: string) => {
    if (!KEY_PATTERN.test(key)) throw new Error(`Clé de stockage non admise par SecureStore : ${key}`);
  };

  async function readCount(key: string): Promise<number | null> {
    const raw = await store.getItemAsync(countKey(key));
    if (raw === null) return null;
    const n = Number(raw);
    return Number.isInteger(n) && n > 0 ? n : null;
  }

  async function removeItem(key: string): Promise<void> {
    assertKey(key);
    const count = await readCount(key);
    await store.deleteItemAsync(countKey(key));
    for (let i = 0; i < (count ?? 0); i += 1) await store.deleteItemAsync(chunkKey(key, i));
  }

  return {
    async getItem(key) {
      assertKey(key);
      const count = await readCount(key);
      if (count === null) return null;
      const parts: string[] = [];
      for (let i = 0; i < count; i += 1) {
        const part = await store.getItemAsync(chunkKey(key, i));
        if (part === null) {
          await removeItem(key);
          return null;
        }
        parts.push(part);
      }
      return parts.join("");
    },

    async setItem(key, value) {
      assertKey(key);
      const previous = await readCount(key);
      const chunks = splitValue(value, size);
      // Le nombre de morceaux est retiré pendant l'écriture : une écriture interrompue laisse une
      // session absente (reconnexion), jamais un mélange de deux sessions.
      await store.deleteItemAsync(countKey(key));
      for (let i = 0; i < chunks.length; i += 1) await store.setItemAsync(chunkKey(key, i), chunks[i] ?? "");
      await store.setItemAsync(countKey(key), String(chunks.length));
      for (let i = chunks.length; i < (previous ?? 0); i += 1) await store.deleteItemAsync(chunkKey(key, i));
    },

    removeItem,
  };
}
