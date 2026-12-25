/**
 * Vrai client Supabase du mobile (décision D-15 du 2026-12-03 : `@supabase/supabase-js` et
 * `expo-secure-store` autorisés). Ce module ne dépend que de supabase-js (JavaScript pur) : il est
 * éprouvé sous Node avec un faux `fetch` (tests/supabase-client-reel.test.mjs). Les modules natifs
 * (stockage chiffré, cycle de vie) sont branchés par `bootstrap.ts`.
 *
 * Réglages (guide Expo de Supabase, feuille de route § 10.2) :
 * - clé publique seulement (`anon` ou `sb_publishable_`), vérifiée en amont par `readSupabaseConfig` ;
 * - session persistée dans le stockage fourni (expo-secure-store en morceaux), jamais en clair ;
 * - rafraîchissement automatique, piloté au premier plan par `attachAutoRefresh` ;
 * - aucune lecture de session dans une URL (`detectSessionInUrl: false`) : les liens d'e-mail
 *   relèvent de la décision D-16, non prise ;
 * - flux PKCE, comme le Web (`@supabase/ssr`). Le flux implicite, défaut de supabase-js, ferait
 *   revenir un lien d'e-mail demandé depuis le mobile sur le Web avec les jetons de session dans
 *   le fragment de l'adresse, que `/auth/callback` ne lit pas (« lien invalide ») et que le
 *   navigateur garderait dans la barre d'adresse et l'historique. En PKCE, le lien ne porte qu'un
 *   code à usage unique (vérificateur `radiza.auth-code-verifier` dans le stockage chiffré) ;
 *   architecture proposée pour D-16 : docs/pilotage-missions-A-B.md § 9 ;
 * - pas d'option `lock` : dépréciée depuis supabase-js 2.120, le client coordonne lui-même le
 *   rafraîchissement du jeton.
 */
import { createClient } from "@supabase/supabase-js";
import type { DbClient, DbError } from "./client";
import type { SupabasePublicConfig } from "./config";
import { createDestinationGuardedFetch } from "./destinationGuard";
import type { AuthStorage } from "./sessionStorage";

/** Clé de la session dans le stockage (caractères admis par expo-secure-store). */
export const SESSION_STORAGE_KEY = "radiza.auth";

export interface RealClientOptions {
  /**
   * Seule adresse que ce client peut joindre : celle de l'identité de l'application, et non celle de
   * la configuration, pour que les deux se contrôlent l'une l'autre (destinationGuard.ts, P6.2).
   */
  allowedOrigin: string;
  /** `fetch` à employer (tests) ; par défaut celui de React Native. */
  fetch?: typeof fetch;
}

/** Vérifie un mot de passe sans toucher à la session de l'appareil (changement du mot de passe). */
export type PasswordVerifier = (email: string, password: string) => Promise<{ error: DbError | null }>;

/**
 * Vérificateur du mot de passe actuel, comme le « client temporaire non persistant » de
 * changePasswordAction du Web : session en mémoire seulement (jamais dans le stockage chiffré, jamais
 * rafraîchie), puis refermée aussitôt sur le serveur (`scope: "local"`, propre à ce client). La
 * session de l'appareil n'est ni lue ni remplacée. Créé par l'amorçage seulement si la politique
 * d'écriture en cours ouvre le changement du mot de passe.
 */
export function createPasswordVerifier(config: Pick<SupabasePublicConfig, "url" | "anonKey">, options: RealClientOptions): PasswordVerifier {
  return async (email, password) => {
    const client = createClient(config.url, config.anonKey, {
      auth: {
        storageKey: "radiza.verification",
        persistSession: false,
        autoRefreshToken: false,
        detectSessionInUrl: false,
      },
      global: { fetch: createDestinationGuardedFetch(options.allowedOrigin, options.fetch) },
    });
    const { error } = await client.auth.signInWithPassword({ email, password });
    if (error) return { error: error as unknown as DbError };
    // Session de vérification refermée tout de suite (le Web la laisse à la révocation des autres sessions).
    try {
      await client.auth.signOut({ scope: "local" });
    } catch {
      // Sans effet sur le résultat : la révocation des autres sessions la fermera aussi.
    }
    return { error: null };
  };
}

export function createRadizaSupabaseClient(
  config: Pick<SupabasePublicConfig, "url" | "anonKey">,
  storage: AuthStorage,
  options: RealClientOptions
): DbClient {
  const client = createClient(config.url, config.anonKey, {
    auth: {
      storage,
      storageKey: SESSION_STORAGE_KEY,
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: false,
      flowType: "pkce",
    },
    global: { fetch: createDestinationGuardedFetch(options.allowedOrigin, options.fetch) },
  });
  // Les services n'emploient que le sous-ensemble décrit par `DbClient` (client.ts). Les types de
  // supabase-js découpent ce sous-ensemble en plusieurs constructeurs de requête : la conversion est
  // donc vérifiée à l'exécution, appel par appel, par les tests du vrai client.
  return client as unknown as DbClient;
}
