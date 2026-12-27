import { useCallback, useRef, useState } from "react";

import { statusUpdatedMessage, type CompanyForwardStatus } from "@/domain/companyOrders";
import { showToast } from "@/components/ui/Toast";
import { haptics } from "@/haptics";
import { UNEXPECTED_ERROR } from "@/lib/resource";
import type { Result } from "@/services";
import { useServices } from "@/services/useServices";

/** Résultat d'une action : annoncé en message bref (toast du Web), ou affiché dans son panneau. */
export interface ActionNotice {
  variant: "info" | "error" | "notConnected";
  title: string;
  description: string;
}

/** Avis d'échec d'un envoi : « non connecté » distingué d'un refus du serveur. */
export function failureNotice(error: { code: string; message: string }, title: string): ActionNotice {
  return error.code === "NOT_CONNECTED"
    ? { variant: "notConnected", title, description: error.message }
    : { variant: "error", title, description: error.message || "Erreur inattendue." };
}

/**
 * Message bref en haut de l'écran : il se voit où que la liste ait défilé. Un échec reste plus
 * longtemps, avec sa raison.
 */
export function announce(notice: ActionNotice) {
  showToast({ title: notice.title, description: notice.description, tone: notice.variant === "info" ? "success" : "error" });
}

/**
 * Changement de statut d'une commande par la Société (actions rapides de la carte et de la fiche).
 * Le serveur décide (update_order_status refuse toute transition non permise) ; l'écran relit
 * ensuite la commande. Un seul envoi à la fois.
 */
export function useStatusUpdate(onUpdated: () => void) {
  const services = useServices();
  const [pendingId, setPendingId] = useState<string | null>(null);
  const busy = useRef(false);

  const advance = useCallback(
    async (order: { id: string; orderNumber: string }, next: CompanyForwardStatus) => {
      if (busy.current) return;
      busy.current = true;
      setPendingId(order.id);
      let result: Result<void>;
      try {
        result = await services.companyOrders.updateStatus(order.id, next);
      } catch {
        result = { ok: false, error: UNEXPECTED_ERROR };
      }
      busy.current = false;
      setPendingId(null);
      if (result.ok) {
        haptics.success();
        announce({ variant: "info", title: "Statut mis à jour", description: statusUpdatedMessage(order.orderNumber, next) });
        onUpdated();
        return;
      }
      // Envoi refusé ou échoué, « non connecté » compris (ADR-075).
      haptics.error();
      announce(failureNotice(result.error, "Erreur de mise à jour"));
    },
    [services, onUpdated]
  );

  return { advance, pendingId };
}
