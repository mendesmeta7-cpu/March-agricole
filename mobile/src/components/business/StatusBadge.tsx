import { StyleSheet, View } from "react-native";
import {
  AlertCircle,
  Ban,
  CheckCheck,
  CheckCircle2,
  Clock,
  FileEdit,
  Megaphone,
  Package,
  PauseCircle,
  Sprout,
  Truck,
  XCircle,
  type LucideIcon,
} from "lucide-react-native";

import { AppText } from "@/components/ui";
import { normalizeStatus, statusLabel, type StatusEntity, type StatusOf } from "@/domain/status";
import { amber, blue, emerald, forest, gray, indigo, radius, rose, spacing } from "@/theme";

interface Look {
  bg: string;
  text: string;
  border: string;
  Icon: LucideIcon;
}

const look = (bg: string, text: string, border: string, Icon: LucideIcon): Look => ({ bg, text, border, Icon });

/** Couleurs et icônes des badges du Web (fond -50, texte -700/-800, bordure -200). */
const LOOKS: { [E in StatusEntity]: Record<StatusOf<E>, Look> } = {
  production: {
    draft: look(gray[100], gray[700], gray[200], FileEdit),
    planned: look(blue[50], blue[700], blue[200], Clock),
    growing: look(emerald[50], emerald[800], emerald[200], Sprout),
    harvested: look(amber[50], amber[800], amber[200], CheckCircle2),
    cancelled: look(rose[50], rose[700], rose[200], Ban),
  },
  campaign: {
    draft: look(gray[100], gray[700], gray[300], FileEdit),
    active: look(emerald[50], emerald[700], emerald[200], Megaphone),
    paused: look(amber[50], amber[800], amber[200], PauseCircle),
    completed: look(blue[50], blue[700], blue[200], CheckCircle2),
    cancelled: look(rose[50], rose[700], rose[200], Ban),
  },
  demand: {
    active: look(emerald[50], emerald[700], emerald[200], Clock),
    converted: look(blue[50], blue[700], blue[200], CheckCircle2),
    cancelled: look(rose[50], rose[700], rose[200], XCircle),
    expired: look(gray[100], gray[700], gray[300], AlertCircle),
  },
  order: {
    pending: look(amber[50], amber[800], amber[200], Clock),
    confirmed: look(blue[50], blue[800], blue[200], CheckCircle2),
    preparing: look(indigo[50], indigo[800], indigo[200], Package),
    ready: look(emerald[50], emerald[800], emerald[200], Truck),
    delivered: look(forest[50], forest[900], forest[200], CheckCheck),
    cancelled: look(rose[50], rose[800], rose[200], XCircle),
  },
};

export interface StatusBadgeProps<E extends StatusEntity> {
  entity: E;
  /** Valeur lue (une valeur inconnue prend le statut de repli du Web). */
  status: StatusOf<E> | string | null | undefined;
  /** Libellé court (commandes : « En attente » au lieu de « En attente de confirmation »). */
  compact?: boolean;
}

/**
 * Badge de statut d'une production, campagne, demande ou commande : libellé, couleur et icône du
 * Web. Le statut est porté par le texte, jamais par la seule couleur. Les commandes ont un badge à
 * coins arrondis, les autres entités une pastille, comme sur le Web.
 */
export function StatusBadge<E extends StatusEntity>({ entity, status, compact = false }: StatusBadgeProps<E>) {
  const key = normalizeStatus(entity, status);
  const l = (LOOKS[entity] as Record<string, Look>)[key] as Look;
  const label = statusLabel(entity, key, compact);

  return (
    <View
      accessible
      accessibilityLabel={`Statut : ${label}`}
      style={[
        styles.badge,
        entity === "order" ? styles.squared : styles.pill,
        { backgroundColor: l.bg, borderColor: l.border },
      ]}
    >
      <l.Icon size={14} color={l.text} />
      <AppText
        variant="caption"
        weight={entity === "campaign" || entity === "demand" ? "medium" : "semibold"}
        style={{ color: l.text }}
        numberOfLines={1}
      >
        {label}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    flexDirection: "row",
    alignItems: "center",
    alignSelf: "flex-start",
    gap: 6,
    paddingHorizontal: spacing.sm + 2,
    paddingVertical: 3,
    borderWidth: 1,
  },
  pill: { borderRadius: radius.full },
  squared: { borderRadius: radius.sm },
});
