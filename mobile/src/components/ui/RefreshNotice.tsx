import type { ServiceError } from "@/services/contracts/result";
import { StatusNotice } from "./StatusNotice";

export interface RefreshNoticeProps {
  /** Échec de la dernière actualisation (ResourceState.refreshError) ; rien n'est affiché sans échec. */
  error: ServiceError | null;
  /** Ce qui reste affiché (« La liste affichée est celle du dernier chargement réussi. »). */
  description: string;
  onRetry: () => void;
}

/** Actualisation en échec : la donnée déjà lue reste affichée, l'échec est signalé au-dessus. */
export function RefreshNotice({ error, description, onRetry }: RefreshNoticeProps) {
  if (!error) return null;
  return (
    <StatusNotice
      variant={error.code === "NOT_CONNECTED" ? "notConnected" : error.code === "NETWORK" ? "offline" : "unavailable"}
      title="Actualisation impossible"
      description={description}
      onRetry={onRetry}
    />
  );
}
