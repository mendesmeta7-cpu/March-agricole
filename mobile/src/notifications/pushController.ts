import type { PushStatus } from "@/domain/push";
import type { PushDeviceService } from "@/services/contracts/pushDevices";

/** Autorisation d'Android : `undetermined` peut encore être demandée, `blocked` seulement dans les réglages. */
export type PushPermission = "granted" | "undetermined" | "blocked";

/** Ce que le téléphone sait faire (pushDevice.ts) ; remplacé par une imitation dans les tests. */
export interface PushDevice {
  availability: "ready" | "unsupported" | "expo-go";
  /** Crée le canal Android (son, importance), sans effet s'il existe déjà ; rend son identifiant. */
  prepareChannel(): Promise<string>;
  permission(): Promise<PushPermission>;
  askPermission(): Promise<PushPermission>;
  /** Jeton d'envoi de ce téléphone ; demande le réseau. */
  token(): Promise<string>;
  /** Jeton enregistré auprès du serveur, gardé d'un lancement à l'autre. */
  remembered(): Promise<string | null>;
  remember(token: string | null): Promise<void>;
}

export interface PushState {
  status: PushStatus;
  /** Activation demandée par l'utilisateur, en cours. */
  busy: boolean;
  /** Raison d'un enregistrement impossible. */
  error: string | null;
}

export const PUSH_UNREACHABLE_MESSAGE = "Vérifiez votre connexion, puis réessayez.";
/** Une déconnexion n'attend jamais plus longtemps le retrait du téléphone. */
const SIGN_OUT_WAIT_MS = 3000;

export type PushController = ReturnType<typeof createPushController>;

/**
 * Suivi des notifications sur ce téléphone (ADR-110) :
 * - rien n'est demandé à Android sans une action de l'utilisateur (`enable`) ;
 * - le canal existe toujours avant la demande d'autorisation ;
 * - téléphone enregistré une fois par compte et par lancement, puis si son jeton change ;
 * - autorisation retirée dans Android, ou déconnexion : le téléphone est retiré du serveur ;
 * - aucun échec n'empêche l'application de fonctionner.
 */
export function createPushController(device: PushDevice, service: () => PushDeviceService) {
  let state: PushState = { status: "checking", busy: false, error: null };
  const listeners = new Set<() => void>();
  let account: string | null = null;
  /** Compte pour lequel ce téléphone est enregistré depuis le lancement. */
  let registeredFor: string | null = null;
  /** Une opération à la fois : un retour au premier plan n'interrompt pas une activation. */
  let queue: Promise<void> = Promise.resolve();

  const set = (next: Partial<PushState>) => {
    state = { ...state, ...next };
    for (const listener of [...listeners]) listener();
  };

  const serial = (task: () => Promise<void>): Promise<void> => {
    queue = queue.then(task).catch(() => set({ status: "failed", error: PUSH_UNREACHABLE_MESSAGE }));
    return queue;
  };

  async function forget() {
    const token = await device.remembered();
    if (!token) return;
    registeredFor = null;
    const result = await service().unregister(token);
    if (result.ok) await device.remember(null);
  }

  async function register(owner: string, channelId: string) {
    const token = await device.token();
    if (account !== owner) return; // déconnexion pendant la demande
    const result = await service().register(token, channelId);
    if (account !== owner) return;
    if (!result.ok) {
      set({ status: "failed", error: result.error.message });
      return;
    }
    registeredFor = owner;
    await device.remember(token);
    set({ status: "on", error: null });
  }

  async function check(ask: boolean) {
    if (device.availability !== "ready") {
      set({ status: device.availability, error: null });
      return;
    }
    const owner = account;
    if (!owner) return;
    const channelId = await device.prepareChannel();
    let permission = await device.permission();
    if (ask && permission === "undetermined") permission = await device.askPermission();
    if (permission !== "granted") {
      set({ status: permission === "blocked" ? "blocked" : "off", error: null });
      await forget();
      return;
    }
    if (registeredFor !== owner || state.status !== "on") await register(owner, channelId);
  }

  return {
    getState: () => state,

    subscribe(listener: () => void): () => void {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },

    /** Compte connecté, ou `null`. Un compte différent demande un nouvel enregistrement. */
    setAccount(next: string | null): Promise<void> {
      if (next === account) return queue;
      account = next;
      registeredFor = null;
      set({ status: "checking", error: null });
      return next ? serial(() => check(false)) : queue;
    },

    /** Retour au premier plan : l'autorisation a pu changer dans les réglages d'Android. */
    resume(): Promise<void> {
      return account ? serial(() => check(false)) : queue;
    },

    /** Jeton renouvelé par Android, ou autre son choisi (autre canal) : le serveur doit le savoir. */
    registerAgain(): Promise<void> {
      registeredFor = null;
      return account ? serial(() => check(false)) : queue;
    },

    /** Action de l'utilisateur : autorisation demandée si Android le permet encore, puis enregistrement. */
    async enable(): Promise<PushStatus> {
      set({ busy: true });
      await serial(() => check(true));
      set({ busy: false });
      return state.status;
    },

    /**
     * Avant la fermeture de la session. Jamais bloquant : si le serveur ne répond pas, il cesse de lui-même
     * de prévenir un téléphone dont la session est fermée (migration 055).
     */
    async beforeSignOut(everywhere = false): Promise<void> {
      if (device.availability !== "ready" || !account) return;
      registeredFor = null;
      try {
        const token = await device.remembered();
        if (!everywhere && !token) return;
        let timer: ReturnType<typeof setTimeout> | undefined;
        const limit = new Promise<void>((resolve) => {
          timer = setTimeout(resolve, SIGN_OUT_WAIT_MS);
        });
        await Promise.race([service().unregister(everywhere ? null : token), limit]);
        clearTimeout(timer);
        await device.remember(null);
      } catch {
        // La déconnexion continue ; la session fermée suffit à couper les envois.
      }
    },
  };
}
