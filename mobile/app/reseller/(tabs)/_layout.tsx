import { Tabs } from "expo-router/js-tabs";
import { MoreHorizontal } from "lucide-react-native";

import { ordersTabLabel } from "@/domain/orderChanges";
import { resellerTabIcons as icons } from "@/navigation/sections";
import { tabBadge } from "@/navigation/tabBadge";
import { TabIcon } from "@/navigation/TabIcon";
import { useTabBarOptions } from "@/navigation/tabBarOptions";
import { useTabTransition } from "@/navigation/transitions";
import { useOrderChanges } from "@/orders/OrderChangesProvider";

/**
 * Onglets Revendeur : 4 rubriques + « Plus », libellés de ResellerBottomNav.tsx. « Commandes » porte le
 * nombre de commandes qui ont changé (ADR-111) ; aucune autre pastille dans la barre.
 */
export default function ResellerTabsLayout() {
  const options = useTabBarOptions();
  const transition = useTabTransition();
  const { count } = useOrderChanges();

  return (
    <Tabs screenOptions={{ ...options, ...transition }}>
      <Tabs.Screen
        name="index"
        options={{ title: "Tableau de bord", tabBarIcon: (props) => <TabIcon Icon={icons.index} {...props} /> }}
      />
      <Tabs.Screen
        name="campaigns"
        options={{ title: "Campagnes", tabBarIcon: (props) => <TabIcon Icon={icons.campaigns} {...props} /> }}
      />
      <Tabs.Screen
        name="demands"
        options={{ title: "Demandes", tabBarIcon: (props) => <TabIcon Icon={icons.demands} {...props} /> }}
      />
      <Tabs.Screen
        name="orders"
        options={{
          title: "Commandes",
          tabBarIcon: (props) => <TabIcon Icon={icons.orders} {...props} />,
          tabBarAccessibilityLabel: ordersTabLabel(count),
          ...tabBadge(count),
        }}
      />
      <Tabs.Screen
        name="more"
        options={{ title: "Plus", tabBarIcon: (props) => <TabIcon Icon={MoreHorizontal} {...props} /> }}
      />
    </Tabs>
  );
}
