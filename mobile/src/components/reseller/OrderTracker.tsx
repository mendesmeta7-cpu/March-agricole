import { StyleSheet, View } from "react-native";
import { CheckCheck, CheckCircle2, Clock, Package, Truck, type LucideIcon } from "lucide-react-native";

import { AppText } from "@/components/ui";
import { ORDER_STEPS } from "@/domain/reseller";
import type { OrderStatus } from "@/domain/status";
import { colors, forest, gray, spacing } from "@/theme";

const ICONS: Record<string, LucideIcon> = {
  pending: Clock,
  confirmed: CheckCircle2,
  preparing: Package,
  ready: Truck,
  delivered: CheckCheck,
};

const DOT = 36;

/**
 * Suivi du cycle de vie d'une commande (ResellerOrderDetailView du Web, étapes empilées comme
 * sous 400 px) : étapes franchies, étape en cours, étapes à venir. Une commande annulée n'a pas de
 * suivi : l'écran affiche alors l'avis d'annulation à la place.
 */
export function OrderTracker({
  status,
  steps = ORDER_STEPS,
}: {
  status: OrderStatus;
  /** Étapes et libellés ; ceux du Revendeur par défaut (la Société a les siens, lot M4). */
  steps?: readonly { status: OrderStatus; label: string }[];
}) {
  const current = steps.findIndex((step) => step.status === status);
  const total = steps.length;

  return (
    <View accessibilityRole="list" accessibilityLabel="Suivi de la commande">
      {steps.map((step, index) => {
        const passed = current >= index;
        const isCurrent = current === index;
        const Icon = ICONS[step.status] ?? Clock;
        const state = isCurrent ? "étape en cours" : passed ? "étape franchie" : "étape à venir";
        return (
          <View
            key={step.status}
            accessible
            accessibilityLabel={`Étape ${index + 1} sur ${total} : ${step.label}, ${state}`}
            style={styles.step}
          >
            <View style={styles.rail}>
              <View
                style={[
                  styles.dot,
                  isCurrent ? styles.dotCurrent : passed ? styles.dotPassed : styles.dotFuture,
                ]}
              >
                <Icon size={16} color={passed ? colors.onPrimary : gray[400]} />
              </View>
              {index < total - 1 ? (
                <View style={[styles.line, { backgroundColor: current > index ? forest[600] : gray[200] }]} />
              ) : null}
            </View>
            <AppText
              variant="small"
              weight={isCurrent ? "bold" : "medium"}
              style={[styles.label, { color: isCurrent ? forest[900] : passed ? gray[800] : gray[500] }]}
            >
              {step.label}
            </AppText>
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  step: { flexDirection: "row", gap: spacing.md },
  rail: { alignItems: "center", width: DOT + 8 },
  dot: { width: DOT, height: DOT, borderRadius: DOT / 2, alignItems: "center", justifyContent: "center" },
  dotCurrent: { backgroundColor: forest[700], borderWidth: 4, borderColor: forest[100], width: DOT + 8, height: DOT + 8, borderRadius: (DOT + 8) / 2 },
  dotPassed: { backgroundColor: forest[600] },
  dotFuture: { backgroundColor: colors.surface, borderWidth: 2, borderColor: gray[300] },
  line: { width: 2, flex: 1, minHeight: 14 },
  label: { flex: 1, paddingTop: 9, paddingBottom: spacing.md },
});
