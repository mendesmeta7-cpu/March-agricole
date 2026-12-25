/**
 * Barrière 2 (démarrage) — l'application ne se connecte qu'à SON projet Supabase (P6.2).
 *
 * `readSupabaseConfig` juge la forme (https, clé publique, aucun secret) ; ici, on juge la destination :
 * adresse, référence portée par la clé et site Web doivent être ceux de l'identité embarquée. Un seul
 * écart suffit : aucun client n'est créé et l'application reste « non connectée ». Sans repli.
 */
import type { AppIdentity, AppIdentityReading } from "@/config/appIdentity";
import { jwtProjectRef, readSupabaseConfig, type PublicEnv, type SupabasePublicConfig } from "./config";

export type ConnectionDecision =
  | { status: "ready"; config: SupabasePublicConfig; identity: AppIdentity }
  | { status: "absent" }
  | { status: "invalid" | "secret-refused" | "identity-refused"; reason: string };

export function decideConnection(env: PublicEnv, app: AppIdentityReading): ConnectionDecision {
  const reading = readSupabaseConfig(env);
  if (reading.status !== "ready") return reading;
  const refused = (reason: string): ConnectionDecision => ({ status: "identity-refused", reason });
  if (app.status !== "ready") return refused(app.reason);

  const { config } = reading;
  const { identity } = app;
  if (config.url !== identity.supabaseOrigin) return refused("l'adresse Supabase n'est pas celle de cette application");
  // Une clé publiable (`sb_publishable_`) ne porte pas la référence de son projet : l'adresse, déjà
  // fixée, décide, et le serveur refuse la clé d'un autre projet.
  if (!config.anonKey.startsWith("sb_publishable_") && `https://${jwtProjectRef(config.anonKey)}.supabase.co` !== identity.supabaseOrigin) {
    return refused("la clé Supabase n'appartient pas au projet de cette application");
  }
  if (config.webUrl !== null && config.webUrl !== identity.webOrigin) return refused("le site Web n'est pas celui de cette application");
  return { status: "ready", config, identity };
}
