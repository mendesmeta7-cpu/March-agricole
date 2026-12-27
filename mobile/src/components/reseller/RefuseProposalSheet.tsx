import { useEffect, useRef, useState } from "react";
import { StyleSheet, View } from "react-native";
import { Info } from "lucide-react-native";

import { AppText, BottomSheet, Button, StatusNotice, TextField } from "@/components/ui";
import { REFUSAL_REASON_MAX, REFUSAL_TEXTS, proposalTotal, type DemandProposal } from "@/domain/demands";
import { haptics } from "@/haptics";
import { formatMoney, formatQuantityWithUnit, unitLabel } from "@/lib/format";
import { UNEXPECTED_ERROR } from "@/lib/resource";
import type { ServiceError } from "@/services";
import { useServices } from "@/services/useServices";
import { amber, colors, gray, iconSize, radius, spacing } from "@/theme";

/**
 * Confirmation du refus d'une proposition (054, ADR-110) : offre concernée, motif facultatif, conséquence,
 * puis « Refuser la proposition ». Le serveur enregistre le refus et prévient la société. Un seul envoi à la
 * fois ; après un échec, le motif saisi reste dans le champ. Le refus porte sur la version affichée : si la
 * société vient de la modifier, rien n'est enregistré et la feuille montre les nouvelles conditions.
 */
export function RefuseProposalSheet({
  proposal,
  demandUnit,
  demandActive,
  onClose,
  onOutdated,
  onRefused,
}: {
  /** Proposition à refuser ; `null` : feuille fermée. */
  proposal: DemandProposal | null;
  demandUnit: string;
  /** Demande encore active : la société pourra proposer de nouveau. */
  demandActive: boolean;
  onClose: () => void;
  /** Refus rejeté par le serveur : la proposition affichée n'est plus à jour. */
  onOutdated: () => void;
  onRefused: (message: string) => void;
}) {
  const services = useServices();
  const [reason, setReason] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<ServiceError | null>(null);
  const busy = useRef(false);
  /** Dernière proposition ouverte : le texte reste en place pendant que la feuille se referme. */
  const [shown, setShown] = useState<DemandProposal | null>(proposal);

  const openedId = proposal?.id ?? null;
  useEffect(() => {
    if (proposal) setShown(proposal);
  }, [proposal]);
  // Remise à zéro à l'ouverture seulement : une relecture garde le motif et le message du serveur.
  useEffect(() => {
    if (openedId === null) return;
    setReason("");
    setError(null);
  }, [openedId]);

  const submit = async () => {
    // Double appui : l'envoi en cours n'est jamais doublé (l'état affiché suit avec un temps de retard).
    if (!proposal || busy.current) return;
    busy.current = true;
    setSending(true);
    setError(null);
    let result;
    try {
      result = await services.demands.refuseProposal(proposal.id, reason, proposal.updatedAt ?? null);
    } catch {
      result = { ok: false as const, error: UNEXPECTED_ERROR };
    }
    busy.current = false;
    setSending(false);
    if (result.ok) {
      haptics.success();
      onRefused(result.data.message);
      return;
    }
    haptics.error();
    setError(result.error);
    if (result.error.code === "VALIDATION") onOutdated();
  };

  const unit = shown?.unit || demandUnit;
  return (
    <BottomSheet
      visible={proposal !== null}
      onClose={() => {
        if (!sending) onClose();
      }}
      title={REFUSAL_TEXTS.title}
      notice={
        error ? (
          <StatusNotice
            variant={error.code === "NOT_CONNECTED" ? "notConnected" : "error"}
            title={error.code === "NOT_CONNECTED" ? "Refus non envoyé" : "Refus non enregistré"}
            description={error.message}
          />
        ) : null
      }
      footer={
        <View style={styles.actions}>
          <Button
            label={REFUSAL_TEXTS.confirm}
            variant="danger"
            fullWidth
            loading={sending}
            loadingLabel={REFUSAL_TEXTS.sending}
            onPress={() => void submit()}
          />
          <Button label={REFUSAL_TEXTS.keep} variant="outline" fullWidth disabled={sending} onPress={onClose} />
        </View>
      }
    >
      <AppText variant="body" tone="secondary">
        {REFUSAL_TEXTS.description(shown?.companyName || "cette société")}
      </AppText>

      {shown ? (
        <View style={styles.offer} accessible>
          <AppText variant="small" weight="bold">
            {formatQuantityWithUnit(shown.proposedQuantity, unit)} à {formatMoney(shown.unitPrice, shown.currency)}/{unitLabel(unit)}
          </AppText>
          <AppText variant="caption" tone="muted">
            Montant total : {formatMoney(proposalTotal(shown), shown.currency)}
          </AppText>
        </View>
      ) : null}

      <View style={styles.consequence}>
        <Info size={iconSize.md} color={colors.warningIcon} />
        <AppText variant="small" style={[styles.flex, { color: amber[900] }]}>
          {REFUSAL_TEXTS.consequence(demandActive)}
        </AppText>
      </View>

      <TextField
        label={REFUSAL_TEXTS.reasonLabel}
        optional
        multiline
        value={reason}
        onChangeText={setReason}
        maxLength={REFUSAL_REASON_MAX}
        placeholder={REFUSAL_TEXTS.reasonPlaceholder}
        helper={REFUSAL_TEXTS.reasonHelper}
        editable={!sending}
      />

    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  actions: { flex: 1, gap: spacing.sm },
  offer: {
    gap: 2,
    padding: spacing.md,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: gray[200],
    backgroundColor: gray[50],
  },
  consequence: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: spacing.sm,
    padding: spacing.md,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.warningBorder,
    backgroundColor: colors.warningSoft,
  },
});
