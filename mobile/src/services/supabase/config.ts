/**
 * Configuration publique du client Supabase du mobile (feuille de route § 3.9 et § 10.2).
 *
 * Les valeurs viennent de variables `EXPO_PUBLIC_*`, intégrées au paquet de l'application : elles
 * sont donc publiques. Elles ne sont fournies qu'au franchissement de la porte G2 ; sans elles,
 * l'application garde l'implémentation « non connectée ».
 *
 * Garde-fou : une clé secrète (`service_role`, `sb_secret_…`) placée par erreur dans ces variables
 * est refusée, et l'application reste non connectée plutôt que d'embarquer un secret qui
 * contournerait la RLS (AGENTS.md § 3, règle 3).
 */

export interface SupabasePublicConfig {
  /** Adresse du projet (`https://<ref>.supabase.co`). */
  url: string;
  /** Clé publique : JWT de rôle `anon`, ou clé publiable `sb_publishable_…`. */
  anonKey: string;
  /** Adresse du site Web, pour les liens d'e-mail tant que l'option W est retenue (D-16). */
  webUrl: string | null;
}

export type ConfigReading =
  | { status: "ready"; config: SupabasePublicConfig }
  | { status: "absent" }
  | { status: "invalid"; reason: string }
  | { status: "secret-refused"; reason: string };

/** Variables lues : celles qu'Expo intègre au paquet (préfixe `EXPO_PUBLIC_`). */
export interface PublicEnv {
  EXPO_PUBLIC_SUPABASE_URL?: string;
  EXPO_PUBLIC_SUPABASE_ANON_KEY?: string;
  EXPO_PUBLIC_WEB_URL?: string;
}

const BASE64_ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";

/** Décodage base64url sans dépendance (Hermes et Node), limité au texte ASCII et UTF-8. */
function decodeBase64Url(input: string): string | null {
  const clean = input.replace(/-/g, "+").replace(/_/g, "/");
  const bytes: number[] = [];
  let buffer = 0;
  let bits = 0;
  for (const char of clean) {
    if (char === "=") break;
    const value = BASE64_ALPHABET.indexOf(char);
    if (value < 0) return null;
    buffer = (buffer << 6) | value;
    bits += 6;
    if (bits >= 8) {
      bits -= 8;
      bytes.push((buffer >> bits) & 0xff);
    }
  }
  try {
    return decodeURIComponent(bytes.map((b) => "%" + b.toString(16).padStart(2, "0")).join(""));
  } catch {
    return null;
  }
}

/** Champ texte du contenu public d'une clé au format JWT, ou `null` si la clé n'est pas un JWT lisible. */
function jwtClaim(key: string, claim: "role" | "ref"): string | null {
  const parts = key.split(".");
  if (parts.length !== 3 || !parts[1]) return null;
  const payload = decodeBase64Url(parts[1]);
  if (!payload) return null;
  try {
    const value = (JSON.parse(payload) as Record<string, unknown> | null)?.[claim];
    return typeof value === "string" ? value : null;
  } catch {
    return null;
  }
}

/** Rôle porté par une clé au format JWT, ou `null` si la clé n'est pas un JWT lisible. */
export function jwtRole(key: string): string | null {
  return jwtClaim(key, "role");
}

/** Référence du projet Supabase qui a émis la clé (P6.2, connectionGuard.ts), ou `null`. */
export function jwtProjectRef(key: string): string | null {
  return jwtClaim(key, "ref");
}

function httpsOrigin(value: string): string | null {
  const match = /^https:\/\/([a-z0-9-]+(\.[a-z0-9-]+)+)(:\d+)?\/?$/i.exec(value.trim());
  return match ? value.trim().replace(/\/$/, "") : null;
}

export function readSupabaseConfig(env: PublicEnv): ConfigReading {
  const rawUrl = env.EXPO_PUBLIC_SUPABASE_URL?.trim() ?? "";
  const rawKey = env.EXPO_PUBLIC_SUPABASE_ANON_KEY?.trim() ?? "";
  const rawWeb = env.EXPO_PUBLIC_WEB_URL?.trim() ?? "";
  if (!rawUrl && !rawKey) return { status: "absent" };

  // Contrôle du secret d'abord : même une configuration incomplète ne doit jamais embarquer de secret.
  if (rawKey.startsWith("sb_secret_")) {
    return { status: "secret-refused", reason: "Clé secrète (sb_secret_) refusée dans l'application mobile." };
  }
  const role = jwtRole(rawKey);
  if (role !== null && role !== "anon") {
    return { status: "secret-refused", reason: `Clé de rôle « ${role} » refusée : seule la clé anon est admise.` };
  }

  const url = httpsOrigin(rawUrl);
  if (!url) return { status: "invalid", reason: "Adresse du projet absente ou non https." };
  if (!rawKey) return { status: "invalid", reason: "Clé publique absente." };
  if (role === null && !rawKey.startsWith("sb_publishable_")) {
    return { status: "invalid", reason: "Clé publique illisible (ni JWT anon, ni clé sb_publishable_)." };
  }
  const webUrl = rawWeb ? httpsOrigin(rawWeb) : null;
  if (rawWeb && !webUrl) return { status: "invalid", reason: "Adresse du site Web non https." };

  return { status: "ready", config: { url, anonKey: rawKey, webUrl } };
}

/**
 * Adresses de retour des e-mails pendant l'intégration (option W, recommandée par la feuille de
 * route § 13.2, décision D-16 attendue) : celles du Web, comme `src/lib/actions/auth.ts`.
 */
export function webAuthRedirects(webUrl: string | null): { signUp?: string; passwordReset?: string } {
  if (!webUrl) return {};
  return {
    signUp: `${webUrl}/auth/callback?flow=signup`,
    passwordReset: `${webUrl}/auth/callback?flow=recovery&type=recovery&next=/reset-password`,
  };
}
