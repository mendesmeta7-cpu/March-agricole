import { StyleSheet } from "react-native";
import Svg, { Defs, LinearGradient, Rect, Stop } from "react-native-svg";

export interface GradientStop {
  /** Position de 0 à 1. */
  offset: number;
  color: string;
  opacity?: number;
}

export interface GradientFillProps {
  /** Identifiant du dégradé, unique dans l'écran (lettres, chiffres, tirets). */
  id: string;
  stops: readonly GradientStop[];
  /** `horizontal` : bg-gradient-to-r du Web ; `diagonal` : bg-gradient-to-br. */
  direction?: "horizontal" | "diagonal";
}

/**
 * Dégradé de fond (classes bg-gradient-* du Web) dessiné avec react-native-svg, déjà installé :
 * aucune dépendance ajoutée. Décoratif : ignoré par le lecteur d'écran, ne capte aucun appui.
 */
export function GradientFill({ id, stops, direction = "horizontal" }: GradientFillProps) {
  const end = direction === "horizontal" ? { x2: "1", y2: "0" } : { x2: "1", y2: "1" };
  return (
    <Svg
      width="100%"
      height="100%"
      style={StyleSheet.absoluteFill}
      pointerEvents="none"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      <Defs>
        <LinearGradient id={id} x1="0" y1="0" {...end}>
          {stops.map((stop) => (
            <Stop key={stop.offset} offset={stop.offset} stopColor={stop.color} stopOpacity={stop.opacity ?? 1} />
          ))}
        </LinearGradient>
      </Defs>
      <Rect x="0" y="0" width="100%" height="100%" fill={`url(#${id})`} />
    </Svg>
  );
}
