import { useEffect } from "react";
import { Animated, Easing, StyleSheet, View, type DimensionValue } from "react-native";

import { useReducedMotion } from "@/hooks/useReducedMotion";
import { colors, radius, spacing } from "@/theme";

/**
 * Pulsation unique partagée par tous les blocs de chargement affichés : ils battent ensemble (plus
 * calme qu'une liste de blocs décalés) et une seule animation tourne, quel que soit leur nombre.
 * Rythme de `animate-pulse` du Web : opacité 1 → 0,5 → 1 en 2 s.
 */
const pulse = new Animated.Value(1);
const PULSE_HALF = 1000;
const pulseEasing = Easing.bezier(0.4, 0, 0.6, 1);
let users = 0;
let loop: Animated.CompositeAnimation | null = null;

function acquirePulse() {
  users += 1;
  if (users === 1) {
    loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, { toValue: 0.5, duration: PULSE_HALF, easing: pulseEasing, useNativeDriver: true }),
        Animated.timing(pulse, { toValue: 1, duration: PULSE_HALF, easing: pulseEasing, useNativeDriver: true }),
      ])
    );
    loop.start();
  }
}

function releasePulse() {
  users = Math.max(0, users - 1);
  if (users === 0 && loop) {
    loop.stop();
    loop = null;
    pulse.setValue(1);
  }
}

export interface SkeletonProps {
  width?: DimensionValue;
  height?: number;
  rounded?: number;
}

/** Bloc de chargement à pulsation douce ; immobile si le système demande moins d'animations. */
export function Skeleton({ width = "100%", height = 16, rounded = radius.sm }: SkeletonProps) {
  const reduced = useReducedMotion();

  useEffect(() => {
    if (reduced) return;
    acquirePulse();
    return releasePulse;
  }, [reduced]);

  return (
    <Animated.View
      importantForAccessibility="no-hide-descendants"
      style={{ width, height, borderRadius: rounded, backgroundColor: colors.skeleton, opacity: reduced ? 1 : pulse }}
    />
  );
}

/** Plusieurs lignes de texte en chargement ; la dernière est plus courte. */
export function SkeletonLines({ lines = 3 }: { lines?: number }) {
  return (
    <View style={styles.lines}>
      {Array.from({ length: lines }, (_, i) => (
        <Skeleton key={i} width={i === lines - 1 ? "60%" : "100%"} />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  lines: { gap: spacing.sm },
});
