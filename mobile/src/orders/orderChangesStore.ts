import {
  orderChanges,
  parseSeenOrders,
  rememberOrders,
  sameNews,
  seeAllOrders,
  seeOrder,
  type OrderChange,
  type OrderNews,
  type SeenOrders,
} from "@/domain/orderChanges";
import type { OrderStatus } from "@/domain/status";
import type { Result } from "@/services/contracts/result";

/** Mémoire des commandes vues, sur le téléphone ; remplacée par une imitation dans les tests. */
export interface SeenOrdersMemory {
  load(): Promise<string | null>;
  save(value: string): Promise<void>;
}

export interface OrderChangesState {
  /** `undefined` : première lecture en cours ; `null` : illisible, jamais zéro ; sinon, les commandes changées. */
  changes: readonly OrderChange[] | null | undefined;
  /** Augmente quand le serveur a enregistré autre chose qu'à la lecture précédente. */
  revision: number;
}

export type OrderChangesStore = ReturnType<typeof createOrderChangesStore>;

/**
 * Suivi des changements des commandes (ADR-111), pour un compte : relit le serveur à la demande, compare
 * avec ce qui a déjà été vu, et garde cette mémoire sur le téléphone. Une lecture en échec laisse le dernier
 * résultat connu ; une mémoire illisible repart de l'état présent.
 */
export function createOrderChangesStore(read: () => Promise<Result<OrderNews>>, memory: SeenOrdersMemory) {
  let state: OrderChangesState = { changes: undefined, revision: 0 };
  const listeners = new Set<() => void>();
  let active = false;
  let loading: Promise<SeenOrders | null> | null = null;
  let news: OrderNews | null = null;
  let seen: SeenOrders | null = null;
  let saved = "";
  let saving: Promise<void> = Promise.resolve();
  /** Commandes ouvertes avant la première lecture (notification touchée, application fermée). */
  const early = new Map<string, OrderStatus>();
  let running: Promise<void> | null = null;
  let again = false;

  const loadSeen = () => (loading ??= memory.load().then(parseSeenOrders).catch(() => null));

  function update(current: OrderNews, next: SeenOrders | null, revision = state.revision) {
    news = current;
    seen = rememberOrders(next, current);
    const value = JSON.stringify(seen);
    if (value !== saved) {
      saved = value;
      // L'une après l'autre : la valeur est écrite en plusieurs morceaux. Un échec laisse la pastille juste
      // tant que l'application est ouverte.
      saving = saving.then(() => memory.save(value)).catch(() => undefined);
    }
    state = { changes: orderChanges(current, seen), revision };
    for (const listener of [...listeners]) listener();
  }

  async function run() {
    const [stored, result] = await Promise.all([loadSeen(), read()]);
    if (!active) return; // compte déconnecté pendant la lecture
    if (!result.ok) {
      if (state.changes !== undefined) return;
      state = { ...state, changes: null };
      for (const listener of [...listeners]) listener();
      return;
    }
    const changed = news !== null && !sameNews(news, result.data);
    let next = rememberOrders(seen ?? stored, result.data);
    for (const [orderId, status] of early) next = seeOrder(next, result.data, orderId, status);
    early.clear();
    update(result.data, next, state.revision + (changed ? 1 : 0));
  }

  /** Une lecture à la fois ; demandée pendant une autre, elle suit : la première a pu partir trop tôt. */
  function refresh(): Promise<void> {
    if (!active) return Promise.resolve();
    if (running) {
      again = true;
      return running;
    }
    running = run()
      .catch(() => undefined)
      .finally(() => {
        running = null;
        if (!again) return;
        again = false;
        void refresh();
      });
    return running;
  }

  return {
    getState: () => state,

    subscribe(listener: () => void): () => void {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },

    start(): () => void {
      active = true;
      return () => {
        active = false;
      };
    },

    refresh,

    /** La fiche de cette commande est affichée avec ce statut. */
    viewed(orderId: string, status: OrderStatus) {
      if (news && seen) update(news, seeOrder(seen, news, orderId, status));
      else early.set(orderId, status);
    },

    viewedAll() {
      if (news && seen) update(news, seeAllOrders(seen, news));
    },
  };
}
