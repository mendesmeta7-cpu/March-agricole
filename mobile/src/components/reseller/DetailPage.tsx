import type { ReactNode } from "react";

import { Screen, type DetailRefresh } from "@/components/ui";
import { PreviewBanner } from "@/preview/PreviewBanner";
import { DetailState, type DetailStateProps } from "./DetailState";

export interface DetailPageProps<T> extends Omit<DetailStateProps<T>, "children"> {
  /** La fiche lue : un DetailScreen, avec son action principale fixée en bas. */
  children: (data: T, refresh: DetailRefresh) => ReactNode;
}

/**
 * Page d'une fiche (ADR-110) : chargement, élément introuvable et panne occupent la page (DetailState) ;
 * une fois la fiche lue, elle prend tout l'écran avec ses actions (DetailScreen), et reste affichée
 * pendant les actualisations.
 */
export function DetailPage<T>({ children, ...states }: DetailPageProps<T>) {
  const { state, onRetry } = states;
  if (state.status === "success") {
    return <>{children(state.data, { reload: onRetry, refreshing: state.refreshing, error: state.refreshError })}</>;
  }
  return (
    <Screen edges={["bottom"]} scroll>
      <PreviewBanner />
      <DetailState {...states}>{() => null}</DetailState>
    </Screen>
  );
}
