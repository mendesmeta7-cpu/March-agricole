import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useSyncExternalStore, type ReactNode } from "react";
import { AppState } from "react-native";
import { usePathname } from "expo-router";

import { orderChangeText } from "@/domain/orderChanges";
import type { OrderSummary } from "@/domain/reseller";
import { useOnReconnect } from "@/hooks/useConnectivity";
import { subscribeUnreadChanged } from "@/notifications/unreadSignal";
import { useSeenOrdersMemory, useServices } from "@/services/useServices";
import { useSession } from "@/session/SessionProvider";
import { createOrderChangesStore, type OrderChangesStore } from "./orderChangesStore";

/** Écran immobile : la pastille suit le serveur avec une minute de retard au plus. */
const REFRESH_MS = 60_000;
/** Navigation rapide : une lecture suffit pour plusieurs écrans. */
const NAVIGATION_MS = 3_000;

const StoreContext = createContext<OrderChangesStore | null>(null);

/**
 * Suivi des changements des commandes du revendeur (ADR-111), pour tout son espace : pastille de l'onglet
 * « Commandes », repère « Nouveau » dans la liste. Relu à l'ouverture, à chaque changement d'écran, au
 * retour dans l'application ou du réseau, quand une notification est lue ou reçue, et chaque minute tant
 * que l'application est au premier plan. Rien ne tourne en arrière-plan.
 */
export function OrderChangesProvider({ children }: { children: ReactNode }) {
  const services = useServices();
  const { state } = useSession();
  const pathname = usePathname();
  const account = state.status === "ready" ? (state.session?.userId ?? null) : null;
  const memory = useSeenOrdersMemory(account);
  const store = useMemo(() => createOrderChangesStore(() => services.orders.readNews(), memory), [services, memory]);
  const lastRead = useRef(0);
  const refresh = useCallback(() => {
    lastRead.current = Date.now();
    void store.refresh();
  }, [store]);

  useEffect(() => {
    const stop = store.start();
    refresh();
    return stop;
  }, [store, refresh]);
  useEffect(() => {
    if (Date.now() - lastRead.current > NAVIGATION_MS) refresh();
  }, [pathname, refresh]);
  useEffect(() => subscribeUnreadChanged(refresh), [refresh]);
  useOnReconnect(refresh);
  useEffect(() => {
    let timer: ReturnType<typeof setInterval> | undefined;
    const watch = (on: boolean) => {
      clearInterval(timer);
      timer = on ? setInterval(refresh, REFRESH_MS) : undefined;
    };
    watch(AppState.currentState !== "background");
    const subscription = AppState.addEventListener("change", (next) => {
      watch(next === "active");
      if (next === "active") refresh();
    });
    return () => {
      subscription.remove();
      watch(false);
    };
  }, [refresh]);

  return <StoreContext.Provider value={store}>{children}</StoreContext.Provider>;
}

function useStore(): OrderChangesStore {
  const store = useContext(StoreContext);
  if (!store) throw new Error("À utiliser dans OrderChangesProvider (espace Revendeur).");
  return store;
}

export interface OrderChangesView {
  /** Commandes changées ; `undefined` : lecture en cours ; `null` : illisible. */
  count: number | null | undefined;
  /** À donner à `useReloadOnFocus` : l'écran ouvert est relu quand le serveur a enregistré autre chose. */
  revision: number;
  refresh: () => Promise<void>;
  viewedAll: () => void;
}

export function useOrderChanges(): OrderChangesView {
  const store = useStore();
  const count = useSyncExternalStore(store.subscribe, () => {
    const { changes } = store.getState();
    return changes ? changes.length : changes;
  });
  const revision = useSyncExternalStore(store.subscribe, () => store.getState().revision);
  return { count, revision, refresh: store.refresh, viewedAll: store.viewedAll };
}

/** Ce qui a changé sur cette commande, en toutes lettres ; `null` si rien n'est nouveau. */
export function useOrderChangeText(orderId: string): string | null {
  const store = useStore();
  return useSyncExternalStore(store.subscribe, () => {
    const change = store.getState().changes?.find((c) => c.orderId === orderId);
    return change ? orderChangeText(change) : null;
  });
}

/** La fiche de cette commande est à l'écran : ses changements sont vus. */
export function useOrderViewed(order: Pick<OrderSummary, "id" | "status"> | null) {
  const store = useStore();
  useEffect(() => {
    if (order) store.viewed(order.id, order.status);
  }, [store, order]);
}
