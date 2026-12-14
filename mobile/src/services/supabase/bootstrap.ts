/**
 * Amorçage des services de l'application (modules natifs : expo-secure-store, AppState).
 *
 * - Configuration absente → services « non connectés » : aucun écran ne change, aucun réseau.
 * - Configuration invalide ou clé secrète → services « non connectés » et avertissement en
 *   développement ; jamais de connexion avec une clé refusée.
 * - Configuration prête → vrai client Supabase, session chiffrée en morceaux, rafraîchissement
 *   au premier plan, et seuls les contrats de `MOBILE_ENABLED_CONTRACTS` branchés.
 * - Les services ne reçoivent que le client VERROUILLÉ de `writeGate.ts` : lectures transmises,
 *   écritures refusées sur le téléphone selon `MOBILE_WRITE_POLICY` (porte G2 : consultation seulement).
 *
 * Aucune configuration n'est livrée avec le dépôt : les valeurs publiques sont saisies par le
 * propriétaire dans `mobile/.env.local` (ignoré par Git). Porte G2 validée le 2026-12-12 pour une
 * première connexion contrôlée, avec les comptes et données de test existants (feuille de route § 4.1).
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
import { createWriteGatedClient, MOBILE_WRITE_POLICY } from "./writeGate";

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
  // Le client d'origine garde la session (stockage, rafraîchissement) ; les services n'en voient que
  // la version verrouillée : aucune écriture ne part du téléphone hors de la politique en cours.
  const gated = createWriteGatedClient(db, MOBILE_WRITE_POLICY);
  const overrides = createSupabaseServices(gated, { config: reading.config, contracts: MOBILE_ENABLED_CONTRACTS, securePkce });
  return { services: composeServices(base, overrides), config: "ready" };
}
