import * as SecureStore from "expo-secure-store";

import { createChunkedSecureStorage } from "@/services/supabase/sessionStorage";
import type { SeenOrdersMemory } from "./orderChangesStore";

/**
 * Commandes déjà vues par ce compte sur ce téléphone (ADR-111), dans le stockage déjà employé par la
 * session. Elles survivent à une déconnexion : le compte retrouve ses changements non vus. Sans compte,
 * rien n'est gardé.
 */
export function seenOrdersMemory(account: string | null): SeenOrdersMemory {
  if (!account) return { load: async () => null, save: async () => undefined };
  const storage = createChunkedSecureStorage(SecureStore);
  const key = `radiza.commandes.vues.${account}`;
  return { load: () => storage.getItem(key), save: (value) => storage.setItem(key, value) };
}
