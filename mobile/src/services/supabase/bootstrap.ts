/**
 * Amorçage des services de l'application (modules natifs : expo-secure-store, AppState).
 *
 * - Configuration absente → services « non connectés » : aucun écran ne change, aucun réseau.
 * - Configuration invalide ou clé secrète → services « non connectés » et avertissement en
 *   développement ; jamais de connexion avec une clé refusée.
 * - Configuration prête → vrai client Supabase, session chiffrée en morceaux, rafraîchissement
 *   au premier plan, et seuls les contrats de `MOBILE_ENABLED_CONTRACTS` branchés.
 *
 * Aucune configuration n'est livrée avec le dépôt : la première connexion réelle du mobile reste
 * soumise à la porte G2 de la feuille de route (feuille de route § 9, pilotage § 4).
 */
import * as SecureStore from "expo-secure-store";
import { AppState } from "react-native";
import type { Services } from "../contracts";
import { readSupabaseConfig, type ConfigReading, type PublicEnv } from "./config";
import { composeServices, createSupabaseServices, MOBILE_ENABLED_CONTRACTS } from "./index";
import { createPkceGate, verifySecurePkce } from "./pkce";
import { createRadizaSupabaseClient } from "./realClient";
import { attachAutoRefresh } from "./sessionLifecycle";
import { createChunkedSecureStorage } from "./sessionStorage";

export interface AppServices {
  services: Services;
  config: ConfigReading["status"];
}

export function createAppServices(env: PublicEnv, base: Services): AppServices {
  const reading = readSupabaseConfig(env);
  if (reading.status !== "ready") {
    if (__DEV__ && reading.status !== "absent") {
      console.warn(`Supabase non branché (${reading.status}) : ${reading.reason}`);
    }
    return { services: base, config: reading.status };
  }
  const db = createRadizaSupabaseClient(reading.config, createChunkedSecureStorage(SecureStore));
  attachAutoRefresh(db.auth, AppState);
  // PKCE : sur le téléphone, seul un `crypto` posé par installWebCrypto depuis une source native est
  // accepté (pkce.ts). Aucun fournisseur n'est encore installé (expo-crypto en attente d'accord) :
  // l'inscription et le mot de passe oublié restent refusés proprement.
  const securePkce = createPkceGate(() => verifySecurePkce(globalThis, { requireNativeProvider: true }));
  const overrides = createSupabaseServices(db, { config: reading.config, contracts: MOBILE_ENABLED_CONTRACTS, securePkce });
  return { services: composeServices(base, overrides), config: "ready" };
}
