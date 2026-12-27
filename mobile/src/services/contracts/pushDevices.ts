import type { Result } from "./result";

/**
 * Téléphones à prévenir (ADR-110, migration 055). Le serveur lie le téléphone au compte connecté ET à sa
 * session : une session fermée n'est plus prévenue, même si le téléphone n'a pas pu l'annoncer.
 */
export interface PushDeviceService {
  /** Enregistre ce téléphone, ou met à jour sa date. `channelId` : canal Android créé sur ce téléphone. */
  register(token: string, channelId: string): Promise<Result<void>>;
  /** Retire ce téléphone du compte connecté ; `null` : tous les téléphones du compte. */
  unregister(token: string | null): Promise<Result<void>>;
}
