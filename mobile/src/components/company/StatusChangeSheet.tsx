import { useEffect, useState } from "react";
import { StyleSheet, View } from "react-native";

import { StatusBadge } from "@/components/business";
import { AppText, BottomSheet, Button, ChoiceList, StatusNotice } from "@/components/ui";
import {
  COMPANY_ORDER_STATUS_LABELS,
  nextCompanyStatuses,
  statusUpdatedMessage,
  type CompanyForwardStatus,
} from "@/domain/companyOrders";
import type { OrderStatus } from "@/domain/status";
import { haptics } from "@/haptics";
import { UNEXPECTED_ERROR } from "@/lib/resource";
import type { Result } from "@/services";
import { useServices } from "@/services/useServices";
import { forest, spacing } from "@/theme";
import { failureNotice, type ActionNotice } from "./useStatusUpdate";

export interface StatusChangeSheetProps {
  order: { id: string; orderNumber: string; status: OrderStatus };
  visible: boolean;
  onClose: () => void;
  /** Statut appliqué par le serveur : l'écran relit la commande. */
  onUpdated: (notice: ActionNotice) => void;
}

/**
 * « Actualiser l'état logistique » (dialogue de statut du Web) : seuls les statuts suivants sont
 * proposés (BR-ORD-05-bis) ; la livraison et l'annulation ont leurs propres actions. Le serveur
 * refuse toute transition non permise.
 */
export function StatusChangeSheet({ order, visible, onClose, onUpdated }: StatusChangeSheetProps) {
  const services = useServices();
  const options = nextCompanyStatuses(order.status);
  const [choice, setChoice] = useState<CompanyForwardStatus | null>(options[0] ?? null);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<ActionNotice | null>(null);

  // À chaque ouverture : premier statut suivant présélectionné, aucun avis ancien.
  useEffect(() => {
    if (visible) {
      setChoice(nextCompanyStatuses(order.status)[0] ?? null);
      setError(null);
    }
  }, [visible, order.status]);

  const submit = async () => {
    if (!choice) return;
    setSending(true);
    setError(null);
    let result: Result<void>;
    try {
      result = await services.companyOrders.updateStatus(order.id, choice);
    } catch {
      result = { ok: false, error: UNEXPECTED_ERROR };
    }
    setSending(false);
    if (result.ok) {
      haptics.success();
      onUpdated({ variant: "info", title: "Statut mis à jour", description: statusUpdatedMessage(order.orderNumber, choice) });
      return;
    }
    haptics.error();
    setError(failureNotice(result.error, "Erreur de mise à jour"));
  };

  return (
    <BottomSheet
      visible={visible}
      onClose={() => {
        if (!sending) onClose();
      }}
      title="Actualiser l'état logistique"
      description={`Commande ${order.orderNumber}`}
      notice={error ? <StatusNotice variant={error.variant} title={error.title} description={error.description} /> : null}
      footer={
        <View style={styles.actions}>
          <Button
            label="Enregistrer"
            fullWidth
            loading={sending}
            loadingLabel="Enregistrement..."
            disabled={!choice}
            onPress={() => void submit()}
          />
          <Button label="Fermer" variant="outline" fullWidth disabled={sending} onPress={onClose} />
        </View>
      }
    >
      <View style={styles.current}>
        <AppText variant="small" tone="muted">
          Statut actuel
        </AppText>
        <StatusBadge entity="order" status={order.status} />
      </View>
      {options.length > 0 && choice ? (
        <ChoiceList<CompanyForwardStatus>
          label="Nouveau statut"
          helper="Le statut ne peut qu'avancer. La livraison se confirme via le QR code ou le numéro de commande ; l'annulation via « Annuler la commande »."
          options={options.map((value) => ({ value, label: COMPANY_ORDER_STATUS_LABELS[value] }))}
          value={choice}
          onChange={setChoice}
          disabled={sending}
          accentColor={forest[700]}
        />
      ) : (
        <AppText variant="small" tone="secondary">
          Aucun changement de statut n'est possible pour cette commande.
        </AppText>
      )}
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  actions: { flex: 1, gap: spacing.sm },
  current: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: spacing.md },
});
