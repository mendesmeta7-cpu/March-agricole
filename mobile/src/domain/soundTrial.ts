/**
 * Essai du son des notifications (ADR-111), dans Radiza Essai installée seulement : le son du téléphone et
 * les trois sons proposés, à comparer dans de vraies notifications d'Android. Aucun n'est retenu pour
 * Radiza : celui du téléphone reste le réglage tant qu'un autre n'est pas choisi sur ce téléphone.
 *
 * Android fige le son d'un canal dès sa création, et un canal supprimé puis recréé reprend ses anciens
 * réglages. Chaque son a donc son canal : en choisir un autre change de canal, jamais un canal existant.
 *
 * Module pur : testé par tests/sound-trial.test.mjs. Le son décidé, retirer ce fichier, SoundTrialCard et
 * les sons de config/appVariants.ts (docs/mobile-notifications-android.md, § 8).
 */
import { PUSH_CHANNEL } from "./push";

export interface TrialSound {
  id: string;
  label: string;
  /** Fichier placé dans l'APK ; `null` : le son choisi dans Android. */
  file: string | null;
  channel: { id: string; name: string };
}

const proposal = (id: string, label: string, file: string): TrialSound => ({
  id,
  label,
  file,
  channel: { id: `radiza-son-${id}-1`, name: `${PUSH_CHANNEL.name}, son ${id}` },
});

export const PHONE_SOUND: TrialSound = { id: "telephone", label: "Son du téléphone", file: null, channel: PUSH_CHANNEL };

export const TRIAL_SOUNDS: readonly TrialSound[] = [
  PHONE_SOUND,
  proposal("likembe", "Likembe : trois notes qui montent", "radiza_1_likembe.wav"),
  proposal("marimba", "Marimba : deux notes de bois", "radiza_2_marimba.wav"),
  proposal("clochette", "Clochette : une note claire", "radiza_3_clochette.wav"),
];

/** Sons proposés par cette application, d'après les fichiers qu'elle contient ; aucun fichier : aucun essai. */
export function availableSounds(files: unknown): readonly TrialSound[] {
  if (!Array.isArray(files) || files.length === 0) return [];
  return TRIAL_SOUNDS.filter((sound) => sound.file === null || files.includes(sound.file));
}

/** Son retenu sur ce téléphone ; à défaut, celui du téléphone. */
export function chosenSound(id: string | null, sounds: readonly TrialSound[]): TrialSound {
  return sounds.find((sound) => sound.id === id) ?? PHONE_SOUND;
}

/** Sous dix secondes, Android ne retarde pas la notification ; assez pour verrouiller le téléphone. */
export const TRIAL_DELAY_SECONDS = 5;

/** Marque des notifications d'essai : elles ne viennent pas du serveur et n'ouvrent aucune page. */
export const TRIAL_DATA = { essaiSon: true } as const;
export const isTrial = (data: unknown): boolean => (data as { essaiSon?: unknown } | null | undefined)?.essaiSon === true;

/**
 * Suite d'un essai :
 * - `soon`    : la notification arrive ;
 * - `missing` : le son n'est pas dans cette application, Android joue celui du téléphone ;
 * - `muted`   : cette catégorie est coupée ou sans son dans les réglages d'Android ;
 * - `blocked` : notifications non autorisées ; rien n'arrivera.
 */
export type TrialOutcome = "soon" | "missing" | "muted" | "blocked";

export const TRIAL_TEXTS = {
  title: "Essai du son",
  why: "Choisissez un son, puis écoutez-le dans une vraie notification d'Android. Il servira aussi aux notifications reçues sur ce téléphone.",
  field: "Son des notifications",
  play: `Écouter dans ${TRIAL_DELAY_SECONDS} secondes`,
  notificationTitle: "Essai du son",
  settings: "Ouvrir les paramètres",
  help: "Rien entendu ? Vérifiez le volume des notifications, le mode silencieux et « Ne pas déranger ». Attendez deux minutes entre deux essais si le son faiblit.",
  outcome: {
    soon: "La notification arrive. Verrouillez le téléphone pour l'entendre écran éteint.",
    missing: "Ce son n'est pas dans cette version : vous entendrez celui du téléphone.",
    muted: "Android a coupé le son de cette catégorie. Rétablissez-le dans les paramètres.",
    blocked: "Android bloque les notifications de Radiza. Autorisez-les dans les paramètres.",
  } satisfies Record<TrialOutcome, string>,
} as const;
