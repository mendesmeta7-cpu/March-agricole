/**
 * Barrière 1 (fabrication) — identité des deux applications Android (P6.2, décision du 2026-12-25).
 *
 * Un seul code, deux applications : « Radiza Essai » (projet Supabase d'essai) et « Radiza »
 * (production). Ce module sert SEULEMENT à `app.config.js`, donc à la fabrication : aucun fichier de
 * `src/` ou `app/` ne doit l'importer (tests/variantes-identite.test.mjs). Il contient en effet les
 * deux projets, alors que chaque application ne doit embarquer que le sien : `buildAppConfig` ne
 * transmet que l'identité de l'application choisie (`extra.radiza`).
 *
 * Règles :
 * - fabrication (EAS, ou lot JavaScript de production) : application nommée par `APP_VARIANT`, adresse
 *   et clé présentes et conformes, images de l'application présentes ; sinon arrêt, sans repli ;
 * - développement (`expo start`) : « essai » par défaut ; une valeur présente mais d'un autre projet
 *   arrête aussi la commande ;
 * - aucun droit d'écriture ne se décide ici : voir src/services/supabase/writeGate.ts.
 */

export type AppVariant = "essai" | "production";

export interface VariantDefinition {
  variant: AppVariant;
  /** Nom affiché sous l'icône. */
  name: string;
  /** Identifiant Android : ne change plus après la première diffusion. */
  applicationId: string;
  scheme: string;
  version: string;
  /** Numéro Android : augmente à chaque APK diffusé de cette application, indépendamment de l'autre. */
  versionCode: number;
  /** Seul projet Supabase admis. Adresse publique : elle figure dans l'application fabriquée. */
  supabaseOrigin: string;
  /** Seul site Web admis ; `null` tant qu'aucun site HTTPS n'est décidé pour cette application. */
  webOrigin: string | null;
  splashBackground: string;
}

export const APP_VARIANTS: Readonly<Record<AppVariant, Readonly<VariantDefinition>>> = Object.freeze({
  essai: Object.freeze({
    variant: "essai",
    name: "Radiza Essai",
    applicationId: "cd.synapta.radiza.essai",
    scheme: "radiza-essai",
    version: "0.3.0",
    versionCode: 4,
    supabaseOrigin: "https://ptbzpnizrjbsmehwhvby.supabase.co",
    // Site d'essai HTTPS à décider avant la recette complète (docs/mobile-android-variantes.md § 6).
    webOrigin: null,
    splashBackground: "#F7F3E8",
  }),
  production: Object.freeze({
    variant: "production",
    name: "Radiza",
    applicationId: "cd.synapta.radiza",
    scheme: "radiza",
    version: "0.2.0",
    versionCode: 1,
    supabaseOrigin: "https://gonerlgkdnbdewjbebvq.supabase.co",
    webOrigin: "https://march-agricole.vercel.app",
    splashBackground: "#0F5A14",
  }),
});

/** Environnement lu : `process.env` à la fabrication, un objet simple dans les tests. */
export type BuildEnv = Readonly<Record<string, string | undefined>>;

export class VariantError extends Error {
  constructor(message: string) {
    super(`[Radiza] Fabrication refusée : ${message}`);
    this.name = "VariantError";
  }
}

/**
 * Fabrication réelle : EAS (`EAS_BUILD`), ou lot JavaScript de production (`expo export`, compilation
 * native locale). Tous les contrôles deviennent alors obligatoires.
 */
export function isStrictBuild(env: BuildEnv): boolean {
  return env.EAS_BUILD === "true" || env.NODE_ENV === "production";
}

export function selectVariant(env: BuildEnv, strict: boolean): VariantDefinition {
  const asked = env.APP_VARIANT?.trim() ?? "";
  if (!asked) {
    if (strict) throw new VariantError("APP_VARIANT absent ; préciser « essai » ou « production ».");
    return APP_VARIANTS.essai;
  }
  if (asked !== "essai" && asked !== "production") {
    throw new VariantError(`APP_VARIANT inconnu ; valeurs admises : « essai » et « production ».`);
  }
  return APP_VARIANTS[asked];
}

function normalizedOrigin(value: string): string {
  return value.trim().replace(/\/$/, "");
}

/** Contenu public d'une clé au format JWT, ou `null`. */
function jwtPayload(key: string): { ref?: unknown; role?: unknown } | null {
  const parts = key.split(".");
  if (parts.length !== 3 || !parts[1]) return null;
  try {
    const parsed: unknown = JSON.parse(atob(parts[1].replace(/-/g, "+").replace(/_/g, "/")));
    return parsed !== null && typeof parsed === "object" ? parsed : null;
  } catch {
    return null;
  }
}

function projectRef(origin: string): string {
  return origin.replace(/^https:\/\//, "").split(".")[0] ?? "";
}

/** Les messages ne citent jamais une valeur : seulement le nom de la variable et la règle. */
export function checkEnvironment(definition: VariantDefinition, env: BuildEnv, strict: boolean): void {
  const url = env.EXPO_PUBLIC_SUPABASE_URL?.trim() ?? "";
  const key = env.EXPO_PUBLIC_SUPABASE_ANON_KEY?.trim() ?? "";
  const web = env.EXPO_PUBLIC_WEB_URL?.trim() ?? "";
  const label = `« ${definition.name} »`;

  if (key.startsWith("sb_secret_")) throw new VariantError("clé secrète dans EXPO_PUBLIC_SUPABASE_ANON_KEY.");
  const payload = key ? jwtPayload(key) : null;
  if (payload && payload.role !== "anon") throw new VariantError("la clé Supabase n'est pas la clé publique « anon ».");

  if (strict && !url) throw new VariantError(`EXPO_PUBLIC_SUPABASE_URL absente pour ${label}.`);
  if (strict && !key) throw new VariantError(`EXPO_PUBLIC_SUPABASE_ANON_KEY absente pour ${label}.`);

  if (url && normalizedOrigin(url) !== definition.supabaseOrigin) {
    throw new VariantError(`EXPO_PUBLIC_SUPABASE_URL ne vise pas le projet de ${label}.`);
  }
  if (key) {
    if (payload) {
      if (payload.ref !== projectRef(definition.supabaseOrigin)) {
        throw new VariantError(`EXPO_PUBLIC_SUPABASE_ANON_KEY n'appartient pas au projet de ${label}.`);
      }
    } else if (!key.startsWith("sb_publishable_")) {
      throw new VariantError("EXPO_PUBLIC_SUPABASE_ANON_KEY illisible (ni clé « anon », ni clé publiable).");
    }
  }
  if (web && normalizedOrigin(web) !== definition.webOrigin) {
    throw new VariantError(`EXPO_PUBLIC_WEB_URL n'est pas le site déclaré pour ${label}.`);
  }
  if (strict && definition.webOrigin && !web) throw new VariantError(`EXPO_PUBLIC_WEB_URL absente pour ${label}.`);

  // Aucune autre variable publique ne doit transporter une adresse de l'autre application : tout
  // `EXPO_PUBLIC_*` cité dans le code finit dans le paquet.
  const other = definition.variant === "essai" ? APP_VARIANTS.production : APP_VARIANTS.essai;
  const foreign = [projectRef(other.supabaseOrigin), other.webOrigin ? projectRef(other.webOrigin) : ""].filter(Boolean);
  for (const [name, value] of Object.entries(env)) {
    if (!name.startsWith("EXPO_PUBLIC_") || !value) continue;
    if (foreign.some((part) => value.includes(part))) {
      throw new VariantError(`${name} contient une adresse de l'autre application.`);
    }
  }
}

/** Images attendues pour une application (chemins relatifs à `mobile/`). */
export function variantImages(variant: AppVariant) {
  const dir = `./assets/variants/${variant}`;
  return {
    icon: `${dir}/icon.png`,
    foreground: `${dir}/adaptive-foreground.png`,
    monochrome: `${dir}/adaptive-monochrome.png`,
    splash: `${dir}/splash.png`,
  } as const;
}

/** Couche de fond de l'icône adaptative. */
export const ICON_BACKGROUND: Readonly<Record<AppVariant, string>> = Object.freeze({
  essai: "#F7F3E8",
  production: "#0F5A14",
});

/** Couleur principale de la marque (src/theme/colors.ts), appliquée par Android à la petite icône. */
const NOTIFICATION_COLOR = "#2f563d";
/** Même identifiant que PUSH_CHANNEL (src/domain/push.ts), que ce module ne peut pas importer. */
const NOTIFICATION_CHANNEL = "radiza-activite-1";
/** Sons à essayer sur le téléphone (src/domain/soundTrial.ts). Un nom de ressource Android : a-z, 0-9 et _. */
const TRIAL_SOUND_FILES = ["radiza_1_likembe.wav", "radiza_2_marimba.wav", "radiza_3_clochette.wav"];
/** Fichier Firebase déposé à la main pour un essai local ; ignoré par Git. */
const LOCAL_GOOGLE_SERVICES = "./google-services.json";

/**
 * Notifications Android (ADR-110) : RADIZA ESSAI SEULEMENT. La configuration de production ne change pas.
 * L'envoi demande le fichier Firebase de « cd.synapta.radiza.essai » : EAS le fournit par la variable de
 * type fichier `GOOGLE_SERVICES_JSON` (jamais dans Git). Sans lui, la fabrication reste possible, mais
 * l'application ne propose pas les notifications du téléphone (`extra.push` absent). Les sons à essayer
 * (ADR-111) n'en dépendent pas : l'application en reçoit la liste (`extra.sons`).
 */
function notificationConfig(definition: VariantDefinition, env: BuildEnv, fileExists: (path: string) => boolean) {
  if (definition.variant !== "essai") return { plugins: [], android: {}, extra: {} };
  const dir = `./assets/variants/${definition.variant}`;
  const icon = `${dir}/notification.png`;
  const sounds = TRIAL_SOUND_FILES.filter((file) => fileExists(`${dir}/sons/${file}`));
  const googleServicesFile =
    env.GOOGLE_SERVICES_JSON?.trim() || (fileExists(LOCAL_GOOGLE_SERVICES) ? LOCAL_GOOGLE_SERVICES : "");
  return {
    plugins: [
      [
        "expo-notifications",
        {
          ...(fileExists(icon) ? { icon } : {}),
          color: NOTIFICATION_COLOR,
          defaultChannel: NOTIFICATION_CHANNEL,
          ...(sounds.length > 0 ? { sounds: sounds.map((file) => `${dir}/sons/${file}`) } : {}),
        },
      ],
    ],
    android: googleServicesFile ? { googleServicesFile } : {},
    extra: { ...(googleServicesFile ? { push: "android" } : {}), ...(sounds.length > 0 ? { sons: sounds } : {}) },
  };
}

/** Partie commune lue dans app.json. */
export interface BaseConfig {
  android?: Record<string, unknown>;
  plugins?: unknown[];
  extra?: Record<string, unknown>;
  [key: string]: unknown;
}

/**
 * Configuration Expo d'UNE application. `fileExists` reçoit un chemin relatif à `mobile/`.
 * Tant que les images d'une application ne sont pas intégrées, le développement garde celles du modèle
 * et toute fabrication s'arrête : aucun APK ne peut sortir avec les icônes du modèle Expo.
 */
export function buildAppConfig(base: BaseConfig, env: BuildEnv, fileExists: (path: string) => boolean) {
  const strict = isStrictBuild(env);
  const definition = selectVariant(env, strict);
  checkEnvironment(definition, env, strict);

  const images = variantImages(definition.variant);
  const missing = Object.values(images).filter((path) => !fileExists(path));
  if (strict && missing.length > 0) {
    throw new VariantError(`images de « ${definition.name} » absentes (${missing.length} sur 4) ; maquettes à valider puis à intégrer.`);
  }
  const ready = missing.length === 0;
  const notifications = notificationConfig(definition, env, fileExists);

  return {
    ...base,
    name: definition.name,
    scheme: definition.scheme,
    version: definition.version,
    ...(ready ? { icon: images.icon } : {}),
    android: {
      ...base.android,
      package: definition.applicationId,
      versionCode: definition.versionCode,
      ...(ready
        ? {
            adaptiveIcon: {
              backgroundColor: ICON_BACKGROUND[definition.variant],
              foregroundImage: images.foreground,
              monochromeImage: images.monochrome,
            },
          }
        : {}),
      ...notifications.android,
    },
    plugins: [
      ...(base.plugins ?? []),
      ...notifications.plugins,
      ...(ready
        ? [["expo-splash-screen", { image: images.splash, imageWidth: 200, resizeMode: "contain", backgroundColor: definition.splashBackground }]]
        : []),
    ],
    extra: {
      ...base.extra,
      ...notifications.extra,
      // Identité relue au démarrage (barrière 2) : celle de cette application seulement.
      radiza: {
        variant: definition.variant,
        applicationId: definition.applicationId,
        supabaseOrigin: definition.supabaseOrigin,
        // Texte vide si aucun site : dans la configuration embarquée, Expo remplace `null` par `{}`.
        webOrigin: definition.webOrigin ?? "",
      },
    },
  };
}
