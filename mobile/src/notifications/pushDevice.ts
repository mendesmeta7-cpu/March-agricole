import Constants from "expo-constants";
import { isRunningInExpoGo } from "expo";
import * as SecureStore from "expo-secure-store";
import { Platform } from "react-native";

import { PUSH_CHANNEL, RETIRED_PUSH_CHANNELS, readPushData, type PushTarget } from "@/domain/push";
import {
  PHONE_SOUND,
  TRIAL_DATA,
  TRIAL_DELAY_SECONDS,
  TRIAL_TEXTS,
  availableSounds,
  chosenSound,
  isTrial,
  type TrialOutcome,
  type TrialSound,
} from "@/domain/soundTrial";
import { colors } from "@/theme";
import type { PushDevice, PushPermission } from "./pushController";

/**
 * Seul accès au module natif `expo-notifications` (ADR-110). Il n'est chargé que dans une application
 * installée qui a été fabriquée pour recevoir les notifications (`extra.push`, config/appVariants.ts) :
 * jamais dans Expo Go, qui ne les reçoit pas sur Android, ni dans l'application de production.
 */
type NotificationsModule = typeof import("expo-notifications");
let loading: Promise<NotificationsModule> | null = null;
const load = () => (loading ??= import("expo-notifications"));

const TOKEN_KEY = "radiza.push.jeton";
const LATER_KEY = "radiza.push.plus-tard";
const SOUND_KEY = "radiza.push.son";

function readAvailability(): PushDevice["availability"] {
  if (Platform.OS !== "android") return "unsupported";
  if (isRunningInExpoGo()) return "expo-go";
  return Constants.expoConfig?.extra?.push === "android" ? "ready" : "unsupported";
}

function toPermission(answer: { granted: boolean; canAskAgain: boolean }): PushPermission {
  if (answer.granted) return "granted";
  return answer.canAskAgain ? "undetermined" : "blocked";
}

/** Un canal suit le mode silencieux du téléphone. Écran verrouillé : réglage de l'utilisateur respecté. */
async function createChannel({ channel, file }: TrialSound) {
  const Notifications = await load();
  return Notifications.setNotificationChannelAsync(channel.id, {
    name: channel.name,
    description: PUSH_CHANNEL.description,
    importance: Notifications.AndroidImportance.HIGH,
    lockscreenVisibility: Notifications.AndroidNotificationVisibility.PRIVATE,
    lightColor: colors.primary,
    showBadge: true,
    // Réglage absent : son choisi dans Android. `null` rendrait le canal muet.
    ...(file ? { sound: file } : {}),
  });
}

export const pushDevice: PushDevice = {
  availability: readAvailability(),

  async prepareChannel() {
    const Notifications = await load();
    // Canal par défaut de l'application (config/appVariants.ts) : il existe toujours.
    await createChannel(PHONE_SOUND);
    for (const id of RETIRED_PUSH_CHANNELS) await Notifications.deleteNotificationChannelAsync(id);
    const sound = await soundTrial.chosen();
    if (sound !== PHONE_SOUND) await createChannel(sound);
    return sound.channel.id;
  },

  async permission() {
    const Notifications = await load();
    return toPermission(await Notifications.getPermissionsAsync());
  },

  async askPermission() {
    const Notifications = await load();
    return toPermission(await Notifications.requestPermissionsAsync());
  },

  async token() {
    const Notifications = await load();
    const { data } = await Notifications.getExpoPushTokenAsync({
      projectId: Constants.expoConfig?.extra?.eas?.projectId,
    });
    return data;
  },

  remembered: () => SecureStore.getItemAsync(TOKEN_KEY),
  remember: (token) => (token ? SecureStore.setItemAsync(TOKEN_KEY, token) : SecureStore.deleteItemAsync(TOKEN_KEY)),
};

/** Une seule notification d'essai à la fois : la suivante remplace la précédente. */
const TRIAL_ID = "radiza-essai-son";

/**
 * Essai du son (ADR-111), sans Firebase, sans serveur et sans réseau : la notification est programmée par le
 * téléphone lui-même. Seulement dans une application installée qui contient les sons (Radiza Essai) ;
 * Expo Go ne peut pas les contenir.
 */
export const soundTrial = {
  sounds: Platform.OS === "android" && !isRunningInExpoGo() ? availableSounds(Constants.expoConfig?.extra?.sons) : [],

  /** Son retenu sur ce téléphone ; un choix illisible revient à celui du téléphone. */
  async chosen(): Promise<TrialSound> {
    if (soundTrial.sounds.length === 0) return PHONE_SOUND;
    return chosenSound(await SecureStore.getItemAsync(SOUND_KEY).catch(() => null), soundTrial.sounds);
  },

  choose: (sound: TrialSound) => SecureStore.setItemAsync(SOUND_KEY, sound.id),

  async play(sound: TrialSound): Promise<TrialOutcome> {
    const Notifications = await load();
    const channel = await createChannel(sound);
    let permission = await pushDevice.permission();
    if (permission === "undetermined") permission = await pushDevice.askPermission();
    if (permission !== "granted") return "blocked";
    await Notifications.dismissNotificationAsync(TRIAL_ID);
    await Notifications.scheduleNotificationAsync({
      identifier: TRIAL_ID,
      content: { title: TRIAL_TEXTS.notificationTitle, body: sound.label, data: TRIAL_DATA },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
        seconds: TRIAL_DELAY_SECONDS,
        channelId: sound.channel.id,
      },
    });
    // Réglages réels du canal : l'utilisateur a pu couper son ou catégorie dans Android.
    if (channel && (channel.importance < Notifications.AndroidImportance.DEFAULT || channel.sound === null)) return "muted";
    return sound.file && channel?.sound === "default" ? "missing" : "soon";
  },
};

export interface PushEvents {
  /** Reçue pendant que l'application est ouverte : Android ne montre rien, l'application s'en charge. */
  onReceived: (target: PushTarget, shown: { title: string | null; body: string | null }) => void;
  /** Touchée par l'utilisateur, application ouverte, en arrière-plan ou fermée. */
  onOpened: (target: PushTarget) => void;
  /** Android a donné un autre jeton à ce téléphone pendant que l'application est ouverte. */
  onTokenChanged: () => void;
}

/** Écoute les notifications du téléphone ; rend la fonction qui arrête l'écoute. */
export function listenToPush(events: PushEvents): () => void {
  if (pushDevice.availability !== "ready") return () => {};
  let stopped = false;
  let stop = () => {};
  void load()
    .then((Notifications) => {
      if (stopped) return;
      // Application ouverte : un seul message, celui de l'application (pas de doublon avec Android). L'essai
      // du son, lui, passe toujours par Android.
      Notifications.setNotificationHandler({
        handleNotification: async ({ request }) => {
          const shown = isTrial(request.content.data);
          return { shouldShowBanner: shown, shouldShowList: shown, shouldPlaySound: shown, shouldSetBadge: false };
        },
      });

      // La notification qui a lancé l'application peut être annoncée deux fois : ouverte une seule fois.
      let lastOpened: string | null = null;
      type Response = Parameters<Parameters<NotificationsModule["addNotificationResponseReceivedListener"]>[0]>[0];
      const open = (response: Response) => {
        const { identifier, content } = response.notification.request;
        if (identifier === lastOpened) return;
        lastOpened = identifier;
        Notifications.clearLastNotificationResponse();
        const target = readPushData(content.data);
        if (target) events.onOpened(target);
      };

      const received = Notifications.addNotificationReceivedListener((notification) => {
        const { content } = notification.request;
        const target = readPushData(content.data);
        if (target) events.onReceived(target, { title: content.title, body: content.body });
      });
      const opened = Notifications.addNotificationResponseReceivedListener(open);
      // Android annonce aussi le jeton à chaque lecture (PushTokenModule) : seul un jeton DIFFÉRENT compte,
      // sinon chaque enregistrement en provoquerait un autre, sans fin.
      let known: string | null = null;
      const renewed = Notifications.addPushTokenListener(({ data }) => {
        const token = String(data);
        const changed = known !== null && known !== token;
        known = token;
        if (changed) events.onTokenChanged();
      });
      stop = () => {
        received.remove();
        opened.remove();
        renewed.remove();
      };

      const launchedBy = Notifications.getLastNotificationResponse();
      if (launchedBy) open(launchedBy);
    })
    .catch(() => {
      // Module indisponible : la page des notifications continue de fonctionner.
    });
  return () => {
    stopped = true;
    stop();
  };
}

/** Retire de la barre d'Android une notification lue dans l'application, ou toutes (`null`). */
export async function clearFromTray(notificationId: string | null): Promise<void> {
  if (pushDevice.availability !== "ready") return;
  try {
    const Notifications = await load();
    if (notificationId === null) {
      await Notifications.dismissAllNotificationsAsync();
      return;
    }
    for (const { request } of await Notifications.getPresentedNotificationsAsync()) {
      if (readPushData(request.content.data)?.notificationId === notificationId) {
        await Notifications.dismissNotificationAsync(request.identifier);
      }
    }
  } catch {
    // Confort seulement : l'utilisateur peut toujours l'écarter lui-même.
  }
}

/** « Plus tard » sur le tableau de bord : la proposition reste dans la page des notifications et le profil. */
export const pushPrompt = {
  isPostponed: async () => (await SecureStore.getItemAsync(LATER_KEY)) !== null,
  postpone: () => SecureStore.setItemAsync(LATER_KEY, "oui"),
};
