import { Stack } from "expo-router";

import { SpaceGuard } from "@/navigation/SpaceGuard";
import { useStackAnimation } from "@/navigation/transitions";
import { OrderChangesProvider } from "@/orders/OrderChangesProvider";
import { colors } from "@/theme";

/**
 * Espace Revendeur : garde de rôle, suivi des changements des commandes (ADR-111), onglets, puis écrans
 * empilés avec en-tête et retour.
 */
export default function ResellerLayout() {
  const animation = useStackAnimation("push");

  return (
    <SpaceGuard space="reseller">
      <OrderChangesProvider>
        <Stack
          screenOptions={{
            headerShadowVisible: false,
            headerStyle: { backgroundColor: colors.surface },
            headerTintColor: colors.text,
            contentStyle: { backgroundColor: colors.background },
            animation,
          }}
        >
          <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
          <Stack.Screen name="notifications" options={{ title: "Notifications" }} />
          <Stack.Screen name="profile" options={{ title: "Mon profil" }} />
          {/* Lot M3.1 : modification du profil et du territoire principal (formulaires du Web). */}
          <Stack.Screen name="profile/edit" options={{ title: "Modifier mon profil" }} />
          <Stack.Screen name="profile/territory" options={{ title: "Modifier le territoire" }} />
          {/* Lot M3 : fiches et formulaire ouverts depuis le flux, les campagnes et les commandes. */}
          <Stack.Screen name="productions/[id]" options={{ title: "Détail de la production" }} />
          <Stack.Screen name="companies/[id]" options={{ title: "Fiche de la société" }} />
          <Stack.Screen name="campaigns/[id]" options={{ title: "Détail de la campagne" }} />
          <Stack.Screen name="orders/new/[campaignId]" options={{ title: "Passer une commande" }} />
          <Stack.Screen name="orders/[id]" options={{ title: "Détail de la commande" }} />
          <Stack.Screen name="orders/pickup/[id]" options={{ title: "QR code de retrait" }} />
          {/* Lot M5 : demandes d'approvisionnement, propositions reçues et commande depuis une proposition. */}
          <Stack.Screen name="demands/new" options={{ title: "Exprimer une demande" }} />
          <Stack.Screen name="demands/[id]" options={{ title: "Détail de la demande" }} />
          <Stack.Screen name="demands/edit/[id]" options={{ title: "Modifier ma demande" }} />
          <Stack.Screen name="demands/proposals/[id]" options={{ title: "Propositions reçues" }} />
          <Stack.Screen name="demands/accept/[demandId]/[responseId]" options={{ title: "Accepter la proposition" }} />
          <Stack.Screen name="demands/production/[productionId]" options={{ title: "Demande sur production" }} />
        </Stack>
      </OrderChangesProvider>
    </SpaceGuard>
  );
}
