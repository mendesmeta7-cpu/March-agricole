import type { ReactNode } from "react";
import { StyleSheet, View } from "react-native";
import type { LucideIcon } from "lucide-react-native";

import { AppText } from "@/components/ui";
import type { AccountType } from "@/domain/access";
import { radius, spaceColors, spacing } from "@/theme";

export interface NoticeBoxProps {
  space: AccountType;
  Icon: LucideIcon;
  /** Début en gras (ex. « Étape 1 sur 2 : »). */
  lead?: string;
  children: ReactNode;
}

/** Encadré d'information teinté selon le type de compte (encadrés « Étape 1 sur 2 » et territoire du Web). */
export function NoticeBox({ space, Icon, lead, children }: NoticeBoxProps) {
  const tint = spaceColors[space];
  return (
    <View
      accessibilityRole="summary"
      style={[styles.box, { backgroundColor: tint.soft, borderColor: tint.border }]}
    >
      <Icon size={18} color={tint.icon} />
      <AppText variant="small" style={[styles.text, { color: tint.text }]}>
        {lead ? <AppText variant="small" weight="bold" style={{ color: tint.text }}>{lead} </AppText> : null}
        {children}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  box: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: spacing.md,
    padding: spacing.lg,
    borderWidth: 1,
    borderRadius: radius.md,
  },
  text: { flex: 1 },
});
