import { useState } from "react";
import { StyleSheet, View } from "react-native";
import { Image } from "expo-image";
import { Building2 } from "lucide-react-native";

import { profileInitials } from "@/domain/profile";
import { useOnReconnect } from "@/hooks/useConnectivity";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import { optimizedImageUrl } from "@/lib/imageUrl";
import { avatarSize, colors, earth, forest, motion, radius } from "@/theme";
import { AppText } from "./AppText";

export interface AvatarProps {
  /** Nom de la personne ou de la société : lu par le lecteur d'écran, et ses initiales en repli. */
  name: string;
  uri: string | null | undefined;
  size?: number;
  /** `person` : photo ronde ; `company` : logo aux coins arrondis, sur fond blanc, jamais rogné. */
  kind?: "person" | "company";
  /** Teinte de l'espace : forest (Société, par défaut) ou earth (Revendeur). */
  tone?: "forest" | "earth";
  /** Posé sur un en-tête foncé : bordure claire. */
  onDark?: boolean;
}

/**
 * Photo de profil ou logo (ADR-110). Les initiales (ou l'icône de société) sont toujours dessinées
 * dessous : l'image vient les recouvrir une fois chargée. Un chargement lent ne laisse donc plus un
 * rond vide, et une image illisible laisse place aux initiales.
 *
 * L'échec est retenu pour cette adresse seulement : une photo changée, ou le retour du réseau,
 * relance l'essai (l'ancien composant gardait l'échec jusqu'à la fermeture de l'écran).
 */
export function Avatar({ name, uri, size = avatarSize.md, kind = "person", tone = "forest", onDark = false }: AvatarProps) {
  const reduced = useReducedMotion();
  const [failedUri, setFailedUri] = useState<string | null>(null);
  useOnReconnect(() => setFailedUri(null));

  const company = kind === "company";
  const palette = tone === "earth" ? earth : forest;
  const source = uri && failedUri !== uri ? uri : null;
  const box = {
    width: size,
    height: size,
    borderRadius: company ? Math.min(radius.lg, Math.round(size / 4)) : radius.full,
    borderColor: onDark ? colors.onDarkBorder : palette[200],
    backgroundColor: company ? colors.surface : palette[100],
  };

  return (
    <View
      accessible
      accessibilityRole="image"
      accessibilityLabel={company ? `Logo de ${name}` : `Photo de profil de ${name}`}
      style={[styles.frame, box]}
    >
      {company ? (
        <Building2 size={Math.round(size * 0.45)} color={palette[700]} />
      ) : (
        <AppText
          weight="bold"
          maxFontSizeMultiplier={1}
          style={{ color: palette[800], fontSize: Math.round(size * 0.34), lineHeight: Math.round(size * 0.44) }}
        >
          {profileInitials(name)}
        </AppText>
      )}
      {source ? (
        <Image
          source={{ uri: optimizedImageUrl(source, { width: size * 3, height: size * 3, crop: company ? "fit" : "fill" }) }}
          contentFit={company ? "contain" : "cover"}
          transition={reduced ? 0 : motion.enter}
          recyclingKey={source}
          onError={() => setFailedUri(source)}
          style={[StyleSheet.absoluteFill, company ? styles.logo : null]}
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  frame: { alignItems: "center", justifyContent: "center", overflow: "hidden", borderWidth: 1 },
  /** Un logo transparent ne laisse pas voir l'icône de repli. */
  logo: { backgroundColor: colors.surface },
});
