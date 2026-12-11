/**
 * Rafraîchissement du jeton selon l'état de l'application (feuille de route § 3.3 et § 13.5) :
 * actif au premier plan, suspendu en arrière-plan, comme le recommande Supabase pour React Native.
 * L'objet `AppState` de React Native est injecté : le module se teste sans React Native.
 */
import type { AuthClientLike } from "./client";

export type AppStateStatusLike = "active" | "background" | "inactive" | "unknown" | "extension" | string;

export interface AppStateLike {
  currentState: AppStateStatusLike | null | undefined;
  addEventListener(type: "change", listener: (state: AppStateStatusLike) => void): { remove(): void };
}

/** Démarre ou suspend le rafraîchissement ; renvoie la fonction qui détache l'écoute. */
export function attachAutoRefresh(auth: Pick<AuthClientLike, "startAutoRefresh" | "stopAutoRefresh">, appState: AppStateLike) {
  const apply = (state: AppStateStatusLike | null) => {
    if (state === "active") void auth.startAutoRefresh();
    else void auth.stopAutoRefresh();
  };
  apply(appState.currentState ?? "active");
  const subscription = appState.addEventListener("change", apply);
  return () => {
    subscription.remove();
    void auth.stopAutoRefresh();
  };
}
