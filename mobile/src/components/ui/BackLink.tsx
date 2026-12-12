import { StyleSheet } from "react-native";
import { useRouter, type Href } from "expo-router";
import { ArrowLeft } from "lucide-react-native";

import { colors, spacing, touchTarget } from "@/theme";
import { AppText } from "./AppText";
import { PressableScale } from "./PressableScale";

export interface BackLinkProps {
  /** Texte du lien, repris du Web (« Retour à l'accueil », « Retour au choix du profil »…). */
  label: string;
  /** Écran ouvert si aucun écran précédent n'existe dans la pile. */
  fallbackHref: Href;
  color?: string;
}

/** Lien de retour en haut d'écran, équivalent des liens « Retour » du Web. */
export function BackLink({ label, fallbackHref, color = colors.primary }: BackLinkProps) {
  const router = useRouter();
  return (
    <PressableScale
      feedback="opacity"
      accessibilityRole="link"
      accessibilityLabel={label}
      onPress={() => (router.canGoBack() ? router.back() : router.replace(fallbackHref))}
      hitSlop={4}
      style={styles.link}
    >
      <ArrowLeft size={18} color={color} />
      <AppText variant="label" style={{ color }}>
        {label}
      </AppText>
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  link: {
    flexDirection: "row",
    alignItems: "center",
    alignSelf: "flex-start",
    gap: spacing.sm,
    minHeight: touchTarget,
    paddingRight: spacing.sm,
  },
});
