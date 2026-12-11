import { Tabs } from "expo-router/js-tabs";
import { MoreHorizontal } from "lucide-react-native";

import { companyTabIcons as icons } from "@/navigation/sections";
import { tabBarOptions } from "@/navigation/tabBarOptions";
import { useTabTransition } from "@/navigation/transitions";

/** Onglets Société : 4 rubriques + « Plus », libellés de CompanyBottomNav.tsx. */
export default function CompanyTabsLayout() {
  const transition = useTabTransition();

  return (
    <Tabs screenOptions={{ ...tabBarOptions, ...transition }}>
      <Tabs.Screen
        name="index"
        options={{ title: "Tableau de bord", tabBarIcon: ({ color, size }) => <icons.index color={color} size={size} /> }}
      />
      <Tabs.Screen
        name="productions"
        options={{ title: "Productions", tabBarIcon: ({ color, size }) => <icons.productions color={color} size={size} /> }}
      />
      <Tabs.Screen
        name="campaigns"
        options={{ title: "Campagnes", tabBarIcon: ({ color, size }) => <icons.campaigns color={color} size={size} /> }}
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
