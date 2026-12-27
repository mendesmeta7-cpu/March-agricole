import { Tabs } from "expo-router/js-tabs";
import { MoreHorizontal } from "lucide-react-native";

import { companyTabIcons as icons } from "@/navigation/sections";
import { TabIcon } from "@/navigation/TabIcon";
import { useTabBarOptions } from "@/navigation/tabBarOptions";
import { useTabTransition } from "@/navigation/transitions";

/** Onglets Société : 4 rubriques + « Plus », libellés de CompanyBottomNav.tsx. */
export default function CompanyTabsLayout() {
  const options = useTabBarOptions();
  const transition = useTabTransition();

  return (
    <Tabs screenOptions={{ ...options, ...transition }}>
      <Tabs.Screen
        name="index"
        options={{ title: "Tableau de bord", tabBarIcon: (props) => <TabIcon Icon={icons.index} {...props} /> }}
      />
      <Tabs.Screen
        name="productions"
        options={{ title: "Productions", tabBarIcon: (props) => <TabIcon Icon={icons.productions} {...props} /> }}
      />
      <Tabs.Screen
        name="campaigns"
        options={{ title: "Campagnes", tabBarIcon: (props) => <TabIcon Icon={icons.campaigns} {...props} /> }}
      />
      <Tabs.Screen
        name="orders"
        options={{ title: "Commandes", tabBarIcon: (props) => <TabIcon Icon={icons.orders} {...props} /> }}
      />
      <Tabs.Screen
        name="more"
        options={{ title: "Plus", tabBarIcon: (props) => <TabIcon Icon={MoreHorizontal} {...props} /> }}
      />
    </Tabs>
  );
}
