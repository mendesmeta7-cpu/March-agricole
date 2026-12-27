import { useCallback, useEffect, useRef, useState } from "react";

import type { FeedCycleFilter, FeedPage, FeedProduction } from "@/domain/reseller";
import type { ResourceState } from "@/lib/resource";
import { useServices } from "@/services/useServices";
import { useResource } from "./useResource";

/**
 * Lectures de l'espace Revendeur (lot M3). Chaque hook passe par `useServices()` : services de
 * l'application, ou de l'aperçu de démonstration en développement (ADR-077). Les écrans n'appellent
 * jamais une implémentation directement.
 */

/** En-tête de l'accueil (ADR-110). */
export function useResellerSummary() {
  const services = useServices();
  return useResource(() => services.resellerDashboard.getSummary(), [services]);
}

export function useFeedFilterOptions() {
  const services = useServices();
  return useResource(() => services.feed.getFilterOptions(), [services]);
}

/** Bannières « À la une » du tableau de bord (lot M3.1). */
export function useFeedBanners() {
  const services = useServices();
  return useResource(() => services.feed.listBanners(), [services]);
}

/** Nombre de campagnes ouvertes (bannière de repli et accès aux campagnes, lot M3.1). */
export function useOpenCampaignsCount() {
  const services = useServices();
  return useResource(() => services.campaigns.countOpen(), [services]);
}

export function useProduction(productionId: string) {
  const services = useServices();
  return useResource(() => services.feed.getProduction(productionId), [services, productionId]);
}

export function useCompanyProfile(companyId: string) {
  const services = useServices();
  return useResource(() => services.companies.getProfile(companyId), [services, companyId]);
}

export function useCompanyProductions(companyId: string) {
  const services = useServices();
  return useResource(() => services.companies.listProductions(companyId), [services, companyId]);
}

export function useResellerCampaigns() {
  const services = useServices();
  return useResource(() => services.campaigns.listForReseller(), [services]);
}

export function useResellerCampaign(campaignId: string) {
  const services = useServices();
  return useResource(() => services.campaigns.getForReseller(campaignId), [services, campaignId]);
}

export function useOrderFormContext(campaignId: string) {
  const services = useServices();
  return useResource(() => services.campaigns.getOrderContext(campaignId), [services, campaignId]);
}

export function useMyOrders() {
  const services = useServices();
  return useResource(() => services.orders.listMine(), [services]);
}

export function useMyOrder(orderId: string) {
  const services = useServices();
  return useResource(() => services.orders.getMine(orderId), [services, orderId]);
}

export function usePickupPass(orderId: string) {
  const services = useServices();
  return useResource(() => services.orders.getPickupPass(orderId), [services, orderId]);
}

/** Valeur recopiée après un délai sans changement (recherche du flux : 350 ms, comme le Web). */
export function useDebouncedValue<T>(value: T, delayMs: number): T {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delayMs);
    return () => clearTimeout(timer);
  }, [value, delayMs]);
  return debounced;
}

// ─── Flux paginé ──────────────────────────────────────────────────────────────

export interface FeedFilters {
  search: string;
  category: string;
  cycle: FeedCycleFilter;
  provinceId: string;
}

export interface UseFeed {
  /** Productions lues (première page puis pages suivantes), avec l'état de la première lecture. */
  state: ResourceState<FeedProduction[]>;
  /** Nombre total annoncé par le serveur ; null tant qu'aucune page n'est lue. */
  total: number | null;
  hasMore: boolean;
  loadingMore: boolean;
  /** Échec du chargement des productions suivantes (les productions déjà lues restent affichées). */
  loadMoreError: boolean;
  loadMore: () => void;
  reload: () => void;
}

interface Extra {
  /** Première page à laquelle se rattachent les pages suivantes. */
  base: FeedPage | null;
  items: FeedProduction[];
  page: number;
  total: number | null;
}

const NO_EXTRA: Extra = { base: null, items: [], page: 1, total: null };

/**
 * Flux des productions, filtré et paginé par le serveur (FUN-06) : la première page est relue à
 * chaque changement de filtre ; « Charger plus » ajoute la page suivante sans doublon.
 */
export function useFeed(filters: FeedFilters): UseFeed {
  const services = useServices();
  const { search, category, cycle, provinceId } = filters;
  const first = useResource(
    () => services.feed.listProductions({ search: search.trim(), category, cycle, provinceId, page: 1 }),
    [services, search, category, cycle, provinceId]
  );
  const firstPage = first.state.status === "success" ? first.state.data : null;

  const [extra, setExtra] = useState<Extra>(NO_EXTRA);
  const [loadingMore, setLoadingMore] = useState(false);
  const [loadMoreError, setLoadMoreError] = useState(false);
  const request = useRef(0);

  // Nouvelle première page (filtre, actualisation) : les pages suivantes déjà lues sont oubliées.
  useEffect(() => {
    request.current += 1;
    setExtra(NO_EXTRA);
    setLoadingMore(false);
    setLoadMoreError(false);
  }, [firstPage]);

  const current = extra.base === firstPage ? extra : NO_EXTRA;
  const items = firstPage ? mergeUnique(firstPage.items, current.items) : [];
  const total = current.total ?? firstPage?.totalCount ?? null;
  const hasMore = firstPage !== null && total !== null && items.length < total;

  const loadMore = useCallback(() => {
    if (!firstPage || loadingMore || !hasMore) return;
    const id = ++request.current;
    const nextPage = current.page + 1;
    setLoadingMore(true);
    setLoadMoreError(false);
    services.feed
      .listProductions({ search: search.trim(), category, cycle, provinceId, page: nextPage })
      .then((result) => {
        if (id !== request.current) return;
        setLoadingMore(false);
        if (!result.ok) {
          setLoadMoreError(true);
          return;
        }
        setExtra({
          base: firstPage,
          items: mergeUnique(current.items, result.data.items),
          page: result.data.page,
          total: result.data.totalCount,
        });
      })
      .catch(() => {
        if (id !== request.current) return;
        setLoadingMore(false);
        setLoadMoreError(true);
      });
  }, [services, firstPage, loadingMore, hasMore, current, search, category, cycle, provinceId]);

  const state: ResourceState<FeedProduction[]> =
    first.state.status === "success" ? { ...first.state, data: items } : first.state;

  return { state, total, hasMore, loadingMore, loadMoreError, loadMore, reload: first.reload };
}

function mergeUnique(a: readonly FeedProduction[], b: readonly FeedProduction[]): FeedProduction[] {
  const seen = new Set(a.map((item) => item.id));
  return [...a, ...b.filter((item) => !seen.has(item.id))];
}
