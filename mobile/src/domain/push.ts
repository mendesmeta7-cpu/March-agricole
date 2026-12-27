/**
 * Notifications affichées par le téléphone (ADR-110). Règles pures : lecture du contenu reçu, canal
 * Android, textes. L'écran verrouillé ne montre que des textes fixes, écrits par le serveur
 * (supabase/functions/push-notifications/core.ts) : ni montant, ni nom, ni quantité.
 *
 * La page des notifications reste la source de vérité ; le message reçu ne sert qu'à prévenir et à
 * ouvrir la bonne page.
 *
 * Module pur (imports de types seulement) : testé par tests/push.test.mjs.
 */
import type { NotificationTarget } from "./notifications";

/**
 * Canal Android. Android fige le son et l'importance d'un canal dès sa création : pour changer l'un des
 * deux, créer un NOUVEAU canal (numéro suivant) et ranger l'ancien dans `RETIRED_PUSH_CHANNELS`. Le
 * téléphone annonce son canal au serveur, qui envoie donc toujours sur un canal qui existe.
 */
export const PUSH_CHANNEL = {
  id: "radiza-activite-1",
  name: "Activité Radiza",
  description: "Propositions, demandes, campagnes, commandes et livraisons.",
} as const;

/** Anciens canaux à retirer du téléphone (aucun à ce jour). */
export const RETIRED_PUSH_CHANNELS: readonly string[] = [];

export interface PushTarget extends NotificationTarget {
  notificationId: string;
}

const text = (value: unknown): string | null => (typeof value === "string" && value.trim() ? value : null);

/** Contenu joint au message par le serveur ; `null` s'il ne vient pas de Radiza ou s'il est incomplet. */
export function readPushData(data: unknown): PushTarget | null {
  if (data === null || typeof data !== "object") return null;
  const record = data as Record<string, unknown>;
  const notificationId = text(record.notificationId);
  const type = text(record.type);
  if (!notificationId || !type) return null;
  return {
    notificationId,
    type,
    relatedEntityType: text(record.relatedEntityType),
    relatedEntityId: text(record.relatedEntityId),
    actionUrl: text(record.actionUrl),
  };
}

export type PushSpace = "company" | "reseller";

/** Espace auquel la notification est destinée, d'après son adresse ; `null` si elle ne le dit pas. */
export function pushSpace(target: Pick<PushTarget, "actionUrl">): PushSpace | null {
  if (target.actionUrl?.startsWith("/dashboard/company")) return "company";
  if (target.actionUrl?.startsWith("/dashboard/reseller")) return "reseller";
  return null;
}

/**
 * Où en est ce téléphone :
 * - `checking`    : pas encore vérifié ;
 * - `unsupported` : cette version de l'application ne reçoit pas les notifications du téléphone ;
 * - `expo-go`     : Expo Go ne les reçoit pas sur Android (depuis le SDK 53) ; l'application installée, oui ;
 * - `off`         : jamais demandé ;
 * - `blocked`     : refusé dans Android ; seuls les réglages du téléphone peuvent l'autoriser ;
 * - `failed`      : autorisé, mais ce téléphone n'a pas pu être enregistré (réseau, serveur) ;
 * - `on`          : activé.
 */
export type PushStatus = "checking" | "unsupported" | "expo-go" | "off" | "blocked" | "failed" | "on";

export const PUSH_TEXTS = {
  title: "Notifications sur ce téléphone",
  /** Une phrase, avant la demande d'Android. */
  why: "Soyez prévenu des propositions, des commandes et des livraisons, même quand Radiza est fermée.",
  enable: "Activer les notifications",
  enabling: "Activation en cours...",
  later: "Plus tard",
  on: "Activées sur ce téléphone.",
  onDetail: "Le son et l'affichage se règlent dans les paramètres Android.",
  settings: "Ouvrir les paramètres",
  blocked: "Android bloque les notifications de Radiza. Autorisez-les dans les paramètres du téléphone.",
  failed: "Ce téléphone n'a pas pu être enregistré.",
  retry: "Réessayer",
  expoGo: "Expo Go ne reçoit pas les notifications d'Android. Essayez-les avec l'application Radiza Essai installée (APK).",
  enabledTitle: "Notifications activées",
  enabledDescription: "Ce téléphone vous préviendra, même quand Radiza est fermée.",
  open: "Touchez pour ouvrir.",
} as const;
