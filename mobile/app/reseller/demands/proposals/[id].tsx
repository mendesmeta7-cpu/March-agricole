import { useCallback, useRef } from "react";
import { StyleSheet, View } from "react-native";
import { useFocusEffect, useLocalSearchParams, useRouter } from "expo-router";
import { Clock } from "lucide-react-native";

import { DetailState, ProposalCard } from "@/components/reseller";
import { AppText, Screen } from "@/components/ui";
import { DEMAND_TEXTS, type ResellerDemand } from "@/domain/demands";
import { useMyDemand } from "@/hooks/demands";
import { formatQuantityWithUnit } from "@/lib/format";
import { resellerRoutes } from "@/navigation/resellerRoutes";
import { PreviewBanner } from "@/preview/PreviewBanner";
import { gray, radius, spacing } from "@/theme";

/**
 * Propositions reçues pour une demande (DemandResponsesModal du Web) : chaque proposition, son
 * statut, et « Accepter et Commander » tant qu'elle est proposée. La commande se confirme sur
 * l'écran suivant ; le serveur la crée et réserve le stock.
 */
export default function DemandProposalsScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { state, reload } = useMyDemand(String(id ?? ""));

  // Relecture au retour (après une commande, la proposition passe à « Commandée »).
  const firstFocus = useRef(true);
  useFocusEffect(
    useCallback(() => {
      if (firstFocus.current) {
        firstFocus.current = false;
        return;
      }
      reload();
    }, [reload])
  );

  return (
    <Screen edges={["bottom"]} scroll>
      <PreviewBanner />
      <DetailState
        state={state}
        onRetry={reload}
        unavailableTitle="Propositions indisponibles"
        notFoundTitle="Demande introuvable"
        notFoundDescription="Cette demande n'existe pas ou n'appartient pas à votre compte."
      >
        {(demand) => <Proposals demand={demand} />}
      </DetailState>
    </Screen>
  );
}

function Proposals({ demand }: { demand: ResellerDemand }) {
  const router = useRouter();
  const count = demand.proposals.length;

  return (
    <>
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
          />
        ))
      )}
    </>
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
