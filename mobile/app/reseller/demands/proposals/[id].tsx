import { useState } from "react";
import { StyleSheet, View } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { Clock } from "lucide-react-native";

import { DetailPage, ProposalCard, RefuseProposalSheet } from "@/components/reseller";
import { AppText, DetailScreen, showToast, type DetailRefresh } from "@/components/ui";
import {
  DEMAND_TEXTS,
  REFUSAL_TEXTS,
  canRefuseProposal,
  type ResellerDemand,
} from "@/domain/demands";
import { useMyDemand } from "@/hooks/demands";
import { useReloadOnFocus } from "@/hooks/useReloadOnFocus";
import { formatQuantityWithUnit } from "@/lib/format";
import { resellerRoutes } from "@/navigation/resellerRoutes";
import { PreviewBanner } from "@/preview/PreviewBanner";
import { gray, radius, spacing } from "@/theme";

/**
 * Propositions reçues pour une demande (DemandResponsesModal du Web) : chaque proposition, son
 * statut, « Accepter et Commander » tant qu'elle est proposée, et « Refuser » (054, ADR-110). La
 * commande se confirme sur l'écran suivant ; le serveur la crée et réserve le stock. Après un refus, la
 * société peut envoyer une nouvelle proposition : les précédentes restent dans la liste (ADR-112).
 * `par=proposition` : ouvert par une notification, qui désigne la proposition et non la demande.
 */
export default function DemandProposalsScreen() {
  const { id, par } = useLocalSearchParams<{ id: string; par?: string }>();
  const { state, reload } = useMyDemand(String(id ?? ""), par === "proposition");

  // Relecture au retour (après une commande, la proposition passe à « Commandée »).
  useReloadOnFocus(reload);

  return (
    <DetailPage
      state={state}
      onRetry={reload}
      unavailableTitle="Propositions indisponibles"
      notFoundTitle="Demande introuvable"
      notFoundDescription="Cette demande n'existe pas ou n'appartient pas à votre compte."
    >
      {(demand, refresh) => <Proposals demand={demand} refresh={refresh} />}
    </DetailPage>
  );
}

function Proposals({ demand, refresh }: { demand: ResellerDemand; refresh: DetailRefresh }) {
  const router = useRouter();
  // Suivie par son identifiant : si la société vient de la modifier, la relecture montre les nouvelles conditions.
  const [refusingId, setRefusingId] = useState<string | null>(null);
  const refusing = demand.proposals.find((p) => p.id === refusingId) ?? null;
  const count = demand.proposals.length;

  return (
    <DetailScreen refresh={refresh}>
      <PreviewBanner />
      <View style={styles.titleBlock}>
        <AppText variant="title" accessibilityRole="header">
          Propositions reçues ({count})
        </AppText>
        <AppText variant="small" tone="muted">
          Demande :{" "}
          <AppText variant="small" weight="bold" tone="secondary">
            {demand.productName}
          </AppText>{" "}
          • {formatQuantityWithUnit(demand.quantity, demand.unit)}
        </AppText>
      </View>

      {count === 0 ? (
        <View style={styles.empty}>
          <Clock size={28} color={gray[400]} />
          <AppText variant="label" align="center">
            {DEMAND_TEXTS.noProposalTitle}
          </AppText>
          <AppText variant="small" tone="muted" align="center">
            {DEMAND_TEXTS.noProposalList}
          </AppText>
        </View>
      ) : (
        demand.proposals.map((proposal) => (
          <ProposalCard
            key={proposal.id}
            proposal={proposal}
            demandUnit={demand.unit}
            onOrder={() => router.push(resellerRoutes.proposalOrder(demand.id, proposal.id))}
            onRefuse={canRefuseProposal(proposal) ? () => setRefusingId(proposal.id) : undefined}
          />
        ))
      )}

      <RefuseProposalSheet
        proposal={refusing}
        demandUnit={demand.unit}
        demandActive={demand.status === "active"}
        onClose={() => setRefusingId(null)}
        onOutdated={refresh.reload}
        onRefused={(message) => {
          setRefusingId(null);
          showToast({ title: REFUSAL_TEXTS.doneTitle, description: message, tone: "success" });
          refresh.reload();
        }}
      />
    </DetailScreen>
  );
}

const styles = StyleSheet.create({
  titleBlock: { gap: spacing.xs },
  empty: {
    alignItems: "center",
    gap: spacing.sm,
    padding: spacing.xl,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: gray[200],
    backgroundColor: gray[50],
  },
});
