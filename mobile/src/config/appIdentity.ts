/**
 * Barrière 2 (démarrage) — identité de l'application en cours d'exécution (P6.2).
 *
 * L'identité est écrite dans l'application à la fabrication (`extra.radiza`, config/appVariants.ts) et
 * relue ici, avec l'identifiant Android de la configuration embarquée. Toute incohérence refuse
 * l'identité : l'application reste alors « non connectée » (services/supabase/connectionGuard.ts).
 *
 * Ce module fait partie du paquet des deux applications : il ne nomme que le projet d'essai. L'adresse
 * de production n'est connue que de l'application de production, par sa propre configuration.
 *
 * Limite : l'identifiant lu est celui de la configuration embarquée, écrite par la même fabrication
 * que l'APK, et non celui que rapporte Android (il faudrait une dépendance native de plus). Le
 * contrôle de l'APK avant installation compare les deux (docs/mobile-android-variantes.md § 4).
 */

export type AppVariant = "essai" | "production";

export interface AppIdentity {
  variant: AppVariant;
  applicationId: string;
  /** Seul projet Supabase que cette application peut joindre. */
  supabaseOrigin: string;
  /** Seul site Web admis dans les liens ; `null` : aucun. */
  webOrigin: string | null;
}

export type AppIdentityReading = { status: "ready"; identity: AppIdentity } | { status: "refused"; reason: string };

/**
 * Adresse du projet d'essai (radiza-essai, option A du 2026-12-14). Seule adresse où une politique
 * d'écriture d'essai s'applique ; comparée à l'adresse normalisée de config.ts (https, sans « / » final).
 */
export const ESSAI_PROJECT_ORIGIN = "https://ptbzpnizrjbsmehwhvby.supabase.co";

const APPLICATION_IDS: Readonly<Record<AppVariant, string>> = Object.freeze({
  essai: "cd.synapta.radiza.essai",
  production: "cd.synapta.radiza",
});

const SUPABASE_ORIGIN = /^https:\/\/[a-z]{20}\.supabase\.co$/;
const WEB_ORIGIN = /^https:\/\/[a-z0-9-]+(\.[a-z0-9-]+)+$/;

function record(value: unknown): Record<string, unknown> | null {
  return value !== null && typeof value === "object" && !Array.isArray(value) ? (value as Record<string, unknown>) : null;
}

/**
 * @param expoConfig configuration embarquée (`Constants.expoConfig`).
 * @param development `__DEV__` : Expo Go et développement local, toujours sur l'essai.
 */
export function readAppIdentity(expoConfig: unknown, development: boolean): AppIdentityReading {
  const refused = (reason: string): AppIdentityReading => ({ status: "refused", reason });
  const config = record(expoConfig);
  const declared = record(record(config?.extra)?.radiza);
  if (!declared) return refused("identité absente de la configuration embarquée");

  const { variant, applicationId, supabaseOrigin, webOrigin } = declared;
  if (variant !== "essai" && variant !== "production") return refused("application inconnue");
  if (applicationId !== APPLICATION_IDS[variant]) return refused("identifiant déclaré non conforme");
  if (record(config?.android)?.package !== applicationId) return refused("identifiant Android non conforme");
  if (typeof supabaseOrigin !== "string" || !SUPABASE_ORIGIN.test(supabaseOrigin)) return refused("projet non conforme");
  // Dans les deux sens : l'essai ne vise que son projet, la production ne vise jamais celui de l'essai.
  if ((variant === "essai") !== (supabaseOrigin === ESSAI_PROJECT_ORIGIN)) return refused("projet d'une autre application");
  // Texte vide : aucun site. Toute autre valeur, absence comprise, refuse l'identité.
  if (typeof webOrigin !== "string" || (webOrigin !== "" && !WEB_ORIGIN.test(webOrigin))) return refused("site Web non conforme");
  if (development && variant !== "essai") return refused("production inaccessible en développement");

  return { status: "ready", identity: Object.freeze({ variant, applicationId, supabaseOrigin, webOrigin: webOrigin || null }) };
}

/** Texte affiché sous le menu et sur l'accueil : quelle application, quelle version, quel environnement. */
export function appVersionLabel(expoConfig: unknown): string {
  const config = record(expoConfig);
  const name = typeof config?.name === "string" ? config.name : "Radiza";
  const version = typeof config?.version === "string" ? config.version : "?";
  const code = record(config?.android)?.versionCode;
  return `${name} · version ${version}${typeof code === "number" ? ` (${code})` : ""}`;
}
