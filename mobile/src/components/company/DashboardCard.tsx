import type { ReactNode } from "react";
import { StyleSheet, View } from "react-native";
import type { LucideIcon } from "lucide-react-native";

import { AppText, Card } from "@/components/ui";
import { forest, iconSize, radius, spacing } from "@/theme";

export interface DashboardCardProps {
  title: string;
  subtitle?: string;
  Icon: LucideIcon;
  /** Teinte de l'icône et de son fond ; vert Radiza par défaut. */
  tint?: { icon: string; background: string };
  /** À droite du titre : lien « Tout voir », compteur. */
  aside?: ReactNode;
  children: ReactNode;
}

/** Bloc du tableau de bord Société : icône, titre, sous-titre, contenu (DashboardChartCard du Web). */
export function DashboardCard({ title, subtitle, Icon, tint, aside, children }: DashboardCardProps) {
  return (
    <Card>
      <View style={styles.body}>
        <View style={styles.head}>
          <View style={[styles.icon, { backgroundColor: tint?.background ?? forest[100] }]}>
            <Icon size={iconSize.md} color={tint?.icon ?? forest[700]} />
          </View>
          <View style={styles.texts}>
            <AppText variant="body" weight="bold" accessibilityRole="header">
              {title}
            </AppText>
            {subtitle ? (
              <AppText variant="caption" tone="muted">
                {subtitle}
              </AppText>
            ) : null}
          </View>
          {aside}
        </View>
        {children}
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  body: { gap: spacing.md },
  head: { flexDirection: "row", alignItems: "center", gap: spacing.md },
  icon: { width: 36, height: 36, borderRadius: radius.md, alignItems: "center", justifyContent: "center" },
  texts: { flex: 1 },
});
