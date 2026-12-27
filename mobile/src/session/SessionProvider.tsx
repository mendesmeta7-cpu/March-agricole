import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";

import type { Session } from "@/domain/auth";
import { clearListMemory } from "@/hooks/useListMemory";
import { setRealSessionPresent } from "@/preview/store";
import { services, type ServiceError } from "@/services";

export type SessionState =
  | { status: "loading" }
  | { status: "ready"; session: Session | null }
  | { status: "error"; error: ServiceError };

interface SessionContextValue {
  state: SessionState;
  refresh: () => Promise<void>;
  setSession: (session: Session | null) => void;
}

const SessionContext = createContext<SessionContextValue | null>(null);

/** Session de l'utilisateur, lue par le service d'authentification au démarrage. */
export function SessionProvider({ children }: { children: ReactNode }) {
  const [state, setRawState] = useState<SessionState>({ status: "loading" });

  // Tout changement d'état passe ici. D-21 : l'aperçu de démonstration est fermé (et ne peut s'ouvrir)
  // tant qu'une session réelle existe ou n'est pas encore écartée (lecture en cours, erreur).
  const setState = useCallback((next: SessionState) => {
    // Plus de session : filtres et recherches gardés en mémoire oubliés, pour le compte suivant.
    if (next.status === "ready" && next.session === null) clearListMemory();
    setRealSessionPresent(next.status !== "ready" || next.session !== null);
    setRawState(next);
  }, []);

  const refresh = useCallback(async () => {
    setState({ status: "loading" });
    const result = await services.auth.getSession();
    setState(result.ok ? { status: "ready", session: result.data } : { status: "error", error: result.error });
  }, [setState]);

  const setSession = useCallback((session: Session | null) => {
    setState({ status: "ready", session });
  }, [setState]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  // Session fermée hors de l'application (feuille de route § 13.4) : retour à l'accueil.
  useEffect(() => services.auth.onSessionEnded?.(() => setState({ status: "ready", session: null })), [setState]);

  const value = useMemo(() => ({ state, refresh, setSession }), [state, refresh, setSession]);
  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>;
}

export function useSession(): SessionContextValue {
  const value = useContext(SessionContext);
  if (!value) throw new Error("useSession doit être utilisé dans SessionProvider.");
  return value;
}
