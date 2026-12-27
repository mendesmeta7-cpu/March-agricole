import { StyleSheet, View } from "react-native";
import { CheckCircle2, Leaf, ShieldCheck, TrendingUp, Truck, type LucideIcon } from "lucide-react-native";

import { ACCOUNT_TYPE_CONTENT } from "@/components/access/accountTypeContent";
import { AppText, Card, Collapsible } from "@/components/ui";
import type { AccountType } from "@/domain/access";
import { PLATFORM_BENEFITS, type PlatformBenefitKey } from "@/domain/companyInsights";
import { iconSize, radius, spaceColors, spacing } from "@/theme";

const BENEFIT_ICONS: Record<PlatformBenefitKey, LucideIcon> = {
  quality: Leaf,
  security: ShieldCheck,
  logistics: Truck,
  growth: TrendingUp,
};

/**
 * Avantages du compte (ADR-110). Aucun texte nouveau : ce que le Web promet à ce type de compte à
 * l'inscription, puis les quatre engagements de la page d'accueil, repliés pour ne pas alourdir l'écran.
 */
export function AdvantagesCard({ accountType }: { accountType: AccountType }) {
  const content = ACCOUNT_TYPE_CONTENT[accountType];
  const tint = spaceColors[accountType];
  return (
    <Card>
      <View style={styles.body}>
        <View style={styles.head}>
          <View style={[styles.icon, { backgroundColor: tint.iconBg }]}>
            <content.Icon size={iconSize.md} color={tint.icon} />
          </View>
          <View style={styles.flex}>
            <AppText variant="body" weight="bold" accessibilityRole="header">
              Vos avantages sur Radiza
            </AppText>
            <AppText variant="caption" tone="muted">
              {content.choice.badge}
            </AppText>
          </View>
        </View>
        {content.onboarding.bullets.map((bullet) => (
          <View key={bullet} style={styles.bullet}>
            <CheckCircle2 size={iconSize.md} color={tint.bullet} />
            <AppText variant="small" tone="secondary" style={styles.flex}>
              {bullet}
            </AppText>
          </View>
        ))}
        <Collapsible title="Pourquoi choisir cette plateforme ?" style={styles.more}>
          {PLATFORM_BENEFITS.map((benefit) => {
            const Icon = BENEFIT_ICONS[benefit.key];
            return (
              <View key={benefit.key} style={styles.benefit}>
                <Icon size={iconSize.md} color={tint.icon} />
                <View style={styles.flex}>
                  <AppText variant="small" weight="bold">
                    {benefit.title}
                  </AppText>
                  <AppText variant="caption" weight="semibold" style={{ color: tint.icon }}>
                    {benefit.subtitle}
                  </AppText>
                  <AppText variant="caption" tone="muted">
                    {benefit.description}
                  </AppText>
                </View>
              </View>
            );
          })}
        </Collapsible>
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  body: { gap: spacing.md },
  head: { flexDirection: "row", alignItems: "center", gap: spacing.md },
  icon: { width: 36, height: 36, borderRadius: radius.md, alignItems: "center", justifyContent: "center" },
  bullet: { flexDirection: "row", alignItems: "flex-start", gap: spacing.sm },
  more: { marginBottom: -spacing.sm },
  benefit: { flexDirection: "row", alignItems: "flex-start", gap: spacing.md, paddingVertical: spacing.xs },
});
