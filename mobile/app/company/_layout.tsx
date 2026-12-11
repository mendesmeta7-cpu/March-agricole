import { Stack } from "expo-router";

import { SpaceGuard } from "@/navigation/SpaceGuard";
import { useStackAnimation } from "@/navigation/transitions";
import { colors } from "@/theme";

/** Espace Société : garde de rôle, onglets, puis écrans empilés avec en-tête et retour. */
export default function CompanyLayout() {
  const animation = useStackAnimation("push");

  return (
    <SpaceGuard space="company">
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
        <Stack.Screen name="products" options={{ title: "Catalogue produits" }} />
        <Stack.Screen name="demands" options={{ title: "Demandes du marché" }} />
        <Stack.Screen name="notifications" options={{ title: "Notifications" }} />
        <Stack.Screen name="profile" options={{ title: "Profil de la société" }} />
        {/* Lot M4 : fiche d'une commande reçue, recherche et confirmation de livraison. */}
        <Stack.Screen name="orders/[id]" options={{ title: "Détail de la commande" }} />
        <Stack.Screen name="orders/delivery" options={{ title: "Livraison" }} />
        {/* Lot M6.1 : fiche d'une demande du marché, proposition, modification du profil. */}
        <Stack.Screen name="demands/[id]" options={{ title: "Détail de la demande" }} />
        <Stack.Screen name="demands/propose/[id]" options={{ title: "Formuler une proposition" }} />
        <Stack.Screen name="profile/edit" options={{ title: "Modifier le profil" }} />
        {/* Lot M6.2 : catalogue produits (ajout, modification) et productions (fiche, déclaration, modification). */}
        <Stack.Screen name="products/add" options={{ title: "Ajouter un produit" }} />
        <Stack.Screen name="products/edit/[id]" options={{ title: "Modifier le produit" }} />
        <Stack.Screen name="productions/[id]" options={{ title: "Détail de la production" }} />
        <Stack.Screen name="productions/new" options={{ title: "Nouvelle production" }} />
        <Stack.Screen name="productions/edit/[id]" options={{ title: "Modifier la production" }} />
        {/* Lot M6.3 : fiche, création, modification, réouverture d'une campagne, report des dates d'une destination. */}
        <Stack.Screen name="campaigns/[id]" options={{ title: "Détail de la campagne" }} />
        <Stack.Screen name="campaigns/new" options={{ title: "Nouvelle campagne" }} />
        <Stack.Screen name="campaigns/edit/[id]" options={{ title: "Modifier la campagne" }} />
        <Stack.Screen name="campaigns/reopen/[id]" options={{ title: "Rouvrir la campagne" }} />
        <Stack.Screen name="campaigns/dates/[id]" options={{ title: "Reporter la date" }} />
      </Stack>
    </SpaceGuard>
  );
}
