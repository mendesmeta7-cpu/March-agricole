import { useEffect, useState } from "react";
import { StyleSheet, View } from "react-native";

import { AppText, BottomSheet, Button, StatusNotice } from "@/components/ui";
import { orderCancelledMessage } from "@/domain/companyOrders";
import { haptics } from "@/haptics";
import { formatQuantityWithUnit } from "@/lib/format";
import { UNEXPECTED_ERROR } from "@/lib/resource";
import type { Result } from "@/services";
import { useServices } from "@/services/useServices";
import { spacing } from "@/theme";
import { failureNotice, type ActionNotice } from "./useStatusUpdate";

export interface CancelOrderSheetProps {
  order: { id: string; orderNumber: string; resellerName: string; quantity: number; unit: string };
  visible: boolean;
  onClose: () => void;
  onCancelled: (notice: ActionNotice) => void;
}

/**
 * « Annuler cette commande ? » (CompanyOrdersView du Web) : proposée seulement pour une commande
 * `pending` ou `confirmed` (BR-ORD-05-ter) ; le serveur vérifie de nouveau et libère le stock réservé.
 */
export function CancelOrderSheet({ order, visible, onClose, onCancelled }: CancelOrderSheetProps) {
  const services = useServices();
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<ActionNotice | null>(null);

  useEffect(() => {
    if (visible) setError(null);
  }, [visible]);

  const confirm = async () => {
    setSending(true);
    setError(null);
    let result: Result<void>;
    try {
      result = await services.companyOrders.cancel(order.id);
    } catch {
      result = { ok: false, error: UNEXPECTED_ERROR };
    }
    setSending(false);
    if (result.ok) {
      haptics.success();
      onCancelled({ variant: "info", title: "Commande annulée", description: orderCancelledMessage(order.orderNumber) });
      return;
    }
    haptics.error();
    setError(failureNotice(result.error, "Erreur lors de l'annulation"));
  };

  return (
    <BottomSheet
      visible={visible}
      onClose={() => {
        if (!sending) onClose();
      }}
      title="Annuler cette commande ?"
      notice={error ? <StatusNotice variant={error.variant} title={error.title} description={error.description} /> : null}
      footer={
        <View style={styles.actions}>
          <Button
            label="Confirmer l'annulation"
            variant="danger"
            fullWidth
            loading={sending}
            loadingLabel="Annulation en cours..."
            onPress={() => void confirm()}
          />
          <Button label="Conserver la commande" variant="outline" fullWidth disabled={sending} onPress={onClose} />
        </View>
      }
    >
      <AppText variant="body" tone="secondary">
        Êtes-vous certain de vouloir annuler la commande{" "}
        <AppText variant="body" weight="bold">
          {order.orderNumber}
        </AppText>{" "}
        ({order.resellerName}) ? Cette action libérera immédiatement les{" "}
        {formatQuantityWithUnit(order.quantity, order.unit)} réservés pour les remettre en stock disponible sur votre
        campagne.
      </AppText>
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  actions: { flex: 1, gap: spacing.sm },
});
