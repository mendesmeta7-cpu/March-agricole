import { Tabs } from "expo-router/js-tabs";
import { MoreHorizontal } from "lucide-react-native";

import { resellerTabIcons as icons } from "@/navigation/sections";
import { tabBarOptions } from "@/navigation/tabBarOptions";
import { useTabTransition } from "@/navigation/transitions";

/** Onglets Revendeur : 4 rubriques + « Plus », libellés de ResellerBottomNav.tsx. */
export default function ResellerTabsLayout() {
  const transition = useTabTransition();

  return (
    <Tabs screenOptions={{ ...tabBarOptions, ...transition }}>
      <Tabs.Screen
        name="index"
        options={{ title: "Tableau de bord", tabBarIcon: ({ color, size }) => <icons.index color={color} size={size} /> }}
      />
      <Tabs.Screen
        name="campaigns"
        options={{ title: "Campagnes", tabBarIcon: ({ color, size }) => <icons.campaigns color={color} size={size} /> }}
      />
      <Tabs.Screen
        name="demands"
        options={{ title: "Demandes", tabBarIcon: ({ color, size }) => <icons.demands color={color} size={size} /> }}
      />
      <Tabs.Screen
        name="orders"
        options={{ title: "Commandes", tabBarIcon: ({ color, size }) => <icons.orders color={color} size={size} /> }}
      />
      <Tabs.Screen
        name="more"
        options={{ title: "Plus", tabBarIcon: ({ color, size }) => <MoreHorizontal color={color} size={size} /> }}
      />
    </Tabs>
  );
}
