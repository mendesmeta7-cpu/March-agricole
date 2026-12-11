import { StyleSheet, View } from "react-native";
import { ArrowRight, Check } from "lucide-react-native";

import { AppText, PressableScale } from "@/components/ui";
import type { AccountType } from "@/domain/access";
import { colors, gray, radius, spacing } from "@/theme";
import { ACCOUNT_TYPE_CONTENT } from "./accountTypeContent";

export interface AccountTypeCardProps {
  type: AccountType;
  /** `choice` : carte du choix du compte (/register) ; `onboarding` : carte de sélection de l'onboarding. */
  context: "choice" | "onboarding";
  onPress: () => void;
  /** Sélection de l'onboarding : la carte devient un bouton radio. Absent : la carte est un lien. */
  selected?: boolean;
}

/** Carte Société ou Revendeur : icône, badge, description et points forts, teintes du Web. */
export function AccountTypeCard({ type, context, onPress, selected }: AccountTypeCardProps) {
  const content = ACCOUNT_TYPE_CONTENT[type];
  const { tint, Icon } = content;
  const texts = context === "choice" ? content.choice : content.onboarding;
  const isRadio = selected !== undefined;

  return (
    <PressableScale
      scaleTo={0.99}
      accessibilityRole={isRadio ? "radio" : "link"}
      accessibilityState={isRadio ? { checked: selected } : undefined}
      accessibilityLabel={`${content.name}. ${texts.description}`}
      accessibilityHint={isRadio ? undefined : "Ouvre le formulaire d'inscription dédié"}
      onPress={onPress}
      style={({ pressed }) => [
        styles.card,
        { borderColor: selected ? tint.borderStrong : isRadio ? gray[200] : tint.border },
        selected ? { backgroundColor: tint.soft } : null,
        pressed && !selected ? styles.pressed : null,
      ]}
    >
      <View style={styles.top}>
        <View style={[styles.iconBox, { backgroundColor: selected ? tint.solid : tint.iconBg }]}>
          <Icon size={26} color={selected ? colors.onPrimary : tint.icon} />
        </View>
        {isRadio && selected ? (
          <View style={[styles.selectedPill, { backgroundColor: tint.solid }]}>
            <Check size={14} color={colors.onPrimary} />
            <AppText variant="caption" weight="bold" tone="onPrimary">
              Sélectionné
            </AppText>
          </View>
        ) : null}
      </View>

      <View style={[styles.badge, { backgroundColor: selected ? colors.surface : tint.soft }]}>
        <AppText variant="caption" weight="semibold" style={[styles.badgeText, { color: tint.badgeText }]}>
          {content.choice.badge}
        </AppText>
      </View>

      <AppText variant="title" style={{ color: tint.title }}>
        {content.name}
      </AppText>
      <AppText variant="small" style={{ color: tint.text }}>
        {texts.description}
      </AppText>

      <View style={[styles.bullets, { borderTopColor: tint.border }]}>
        {texts.bullets.map((bullet) => (
          <View key={bullet} style={styles.bullet}>
            <View style={[styles.dot, { backgroundColor: tint.bullet }]} />
            <AppText variant="small" style={[styles.bulletText, { color: tint.badgeText }]}>
              {bullet}
            </AppText>
          </View>
        ))}
      </View>

      {context === "choice" ? (
        <View style={[styles.cta, { borderTopColor: tint.border }]}>
          <AppText variant="label" weight="bold" style={{ color: tint.solid }}>
            Continuer l'inscription
          </AppText>
          <ArrowRight size={18} color={tint.solid} />
        </View>
      ) : null}
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  card: {
    gap: spacing.sm,
    padding: spacing.xl,
    borderWidth: 2,
    borderRadius: radius.lg + 4,
    backgroundColor: colors.surface,
    shadowColor: gray[900],
    shadowOpacity: 0.05,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 1 },
    elevation: 1,
  },
  pressed: { backgroundColor: gray[50] },
  top: { flexDirection: "row", alignItems: "flex-start", justifyContent: "space-between", marginBottom: spacing.sm },
  iconBox: { width: 56, height: 56, borderRadius: radius.lg, alignItems: "center", justifyContent: "center" },
  selectedPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.xs,
    paddingHorizontal: 10,
    paddingVertical: spacing.xs,
    borderRadius: radius.full,
  },
  badge: { alignSelf: "flex-start", paddingHorizontal: 10, paddingVertical: spacing.xs, borderRadius: radius.sm - 2 },
  badgeText: { textTransform: "uppercase", letterSpacing: 0.8 },
  bullets: { gap: spacing.sm, marginTop: spacing.sm, paddingTop: spacing.lg, borderTopWidth: 1 },
  bullet: { flexDirection: "row", alignItems: "center", gap: spacing.sm },
  dot: { width: 6, height: 6, borderRadius: 3 },
  bulletText: { flex: 1 },
  cta: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: spacing.lg,
    paddingTop: spacing.lg,
    borderTopWidth: 1,
  },
});
