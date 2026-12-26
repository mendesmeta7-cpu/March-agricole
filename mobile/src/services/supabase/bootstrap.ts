/**
 * Amorçage des services de l'application (modules natifs : expo-secure-store, AppState).
 *
 * - Configuration absente → services « non connectés » : aucun écran ne change, aucun réseau.
 * - Configuration invalide ou clé secrète → services « non connectés » et avertissement en
 *   développement ; jamais de connexion avec une clé refusée.
 * - Identité de l'application (P6.2) : adresse, clé et site Web doivent être ceux de cette application
 *   (connectionGuard.ts) ; sinon services « non connectés », sans repli. Chaque requête est ensuite
 *   contrôlée au départ (destinationGuard.ts).
 * - Configuration prête → vrai client Supabase, session chiffrée en morceaux, rafraîchissement
 *   au premier plan, et seuls les contrats de `MOBILE_ENABLED_CONTRACTS` branchés.
 * - Les services ne reçoivent que le client VERROUILLÉ de `writeGate.ts` : lectures transmises,
 *   écritures refusées sur le téléphone selon `WRITE_POLICY_BY_APP` (depuis le 2026-12-26 : ouvertes
 *   dans Radiza Essai, vers radiza-essai seulement ; Radiza, en production, reste en consultation, G2).
 *
 * Aucune configuration n'est livrée avec le dépôt : les valeurs publiques sont saisies par le
 * propriétaire dans `mobile/.env.local` (ignoré par Git). Porte G2 validée le 2026-12-12 pour une
 * première connexion contrôlée, avec les comptes et données de test existants (feuille de route § 4.1).
 */
import * as ExpoCrypto from "expo-crypto";
import * as SecureStore from "expo-secure-store";
import { AppState } from "react-native";
import type { AppIdentityReading } from "@/config/appIdentity";
import type { Services } from "../contracts";
import type { PublicEnv } from "./config";
import { decideConnection, type ConnectionDecision } from "./connectionGuard";
import { composeServices, createSupabaseServices, MOBILE_ENABLED_CONTRACTS } from "./index";
import { expoCryptoProvider, type ExpoCryptoLike } from "./nativeCrypto";
import { createPkceGate, installWebCrypto, verifySecurePkce } from "./pkce";
import { createPasswordVerifier, createRadizaSupabaseClient } from "./realClient";
import { attachAutoRefresh } from "./sessionLifecycle";
import { createChunkedSecureStorage } from "./sessionStorage";
import { createWriteGatedClient, effectiveWritePolicy, WRITE_POLICY_BY_APP } from "./writeGate";

export interface AppServices {
  services: Services;
  config: ConnectionDecision["status"];
}

export function createAppServices(env: PublicEnv, base: Services, app: AppIdentityReading): AppServices {
  const reading = decideConnection(env, app);
  if (reading.status !== "ready") {
    if (__DEV__ && reading.status !== "absent") {
      console.warn(`Supabase non branché (${reading.status}) : ${reading.reason}`);
    }
    return { services: base, config: reading.status };
  }
  const { identity } = reading;
  const allowedOrigin = identity.supabaseOrigin;
  const db = createRadizaSupabaseClient(reading.config, createChunkedSecureStorage(SecureStore), { allowedOrigin });
  attachAutoRefresh(db.auth, AppState);
  // PKCE : sur le téléphone, seul un `crypto` posé par installWebCrypto depuis une source native est
  // accepté (pkce.ts). Fournisseur : expo-crypto (autorisé le 2026-12-19, ADR-107), qui remplace tout
  // objet `crypto` déjà présent. verifySecurePkce contrôle ensuite le vecteur de la RFC 7636 : en cas
  // d'échec, l'inscription, le mot de passe oublié et le renvoi restent refusés proprement.
  installWebCrypto(expoCryptoProvider(ExpoCrypto as unknown as ExpoCryptoLike), globalThis, { replace: true });
  const securePkce = createPkceGate(() => verifySecurePkce(globalThis, { requireNativeProvider: true }));
  // Le client d'origine garde la session (stockage, rafraîchissement) ; les services n'en voient que
  // la version verrouillée : aucune écriture ne part du téléphone hors de la politique en cours.
  // Une politique ne s'applique que dans l'application qu'elle nomme, sur son projet ; ailleurs, G2.
  const policy = effectiveWritePolicy(WRITE_POLICY_BY_APP[identity.variant], identity, reading.config.url);
  const gated = createWriteGatedClient(db, policy);
  // Changement du mot de passe : le vérificateur (client temporaire sans session persistée) n'existe que
  // si la politique effective ouvre la mise à jour du mot de passe ; sous G2, aucune vérification ne part.
  const passwordWritesOpen = policy.auth.includes("updateUser");
  const verifyPassword = passwordWritesOpen ? createPasswordVerifier(reading.config, { allowedOrigin }) : undefined;
  const overrides = createSupabaseServices(gated, { config: reading.config, contracts: MOBILE_ENABLED_CONTRACTS, securePkce, verifyPassword });
  return { services: composeServices(base, overrides), config: "ready" };
}
