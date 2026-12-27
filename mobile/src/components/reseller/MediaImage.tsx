import { useState } from "react";
import { StyleSheet, View, type StyleProp, type ViewStyle } from "react-native";
import { Image } from "expo-image";
import { ImageOff } from "lucide-react-native";

import { AppText } from "@/components/ui";
import { useOnReconnect } from "@/hooks/useConnectivity";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import { gray, iconSize, motion } from "@/theme";

export interface MediaImageProps {
  uri: string | null;
  /** Description de l'image pour le lecteur d'écran. */
  label: string;
  /** Texte de l'emplacement vide (« Visuel en cours » du Web). */
  placeholder?: string;
  style?: StyleProp<ViewStyle>;
  /** Emplacement vide réduit à l'icône (vignettes). */
  compact?: boolean;
  /** Grande photo d'une fiche : sans photo enregistrée, l'emplacement laisse la place aux informations. */
  shortWhenEmpty?: boolean;
}

/**
 * Photo d'une production, d'un produit ou logo : expo-image (cache, fondu d'apparition). Sans
 * adresse ou si l'image ne se charge pas, un emplacement neutre la remplace : jamais d'image inventée.
 */
export function MediaImage({
  uri,
  label,
  placeholder = "Visuel en cours",
  style,
  compact = false,
  shortWhenEmpty = false,
}: MediaImageProps) {
  const reduced = useReducedMotion();
  // Échec retenu pour cette adresse seulement : une image changée ou le retour du réseau relance l'essai.
  const [failedUri, setFailedUri] = useState<string | null>(null);
  useOnReconnect(() => setFailedUri(null));

  if (!uri || failedUri === uri) {
    return (
      <View
        // Une photo qui ne se charge pas garde sa place : la fiche ne bouge pas.
        style={[styles.placeholder, style, shortWhenEmpty && !uri ? styles.short : null]}
        accessible
        accessibilityLabel={`${label} : ${placeholder}`}
      >
        <ImageOff size={compact ? iconSize.md : iconSize.hero} color={gray[300]} />
        {compact ? null : (
          <AppText variant="caption" tone="muted" align="center">
            {placeholder}
          </AppText>
        )}
      </View>
    );
  }

  return (
    <View style={[styles.frame, style]}>
      <Image
        source={{ uri }}
        accessibilityLabel={label}
        contentFit="cover"
        transition={reduced ? 0 : motion.enter}
        recyclingKey={uri}
        onError={() => setFailedUri(uri)}
        style={StyleSheet.absoluteFill}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  frame: { overflow: "hidden", backgroundColor: gray[100] },
  placeholder: {
    alignItems: "center",
    justifyContent: "center",
    gap: 4,
    backgroundColor: gray[50],
    overflow: "hidden",
  },
  short: { aspectRatio: undefined, height: 112, backgroundColor: gray[100] },
});
