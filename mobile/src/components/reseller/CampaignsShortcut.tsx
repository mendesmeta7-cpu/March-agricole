import { StyleSheet, View } from "react-native";
import { useRouter } from "expo-router";
import { ChevronRight, Megaphone } from "lucide-react-native";

import { AppText, Card } from "@/components/ui";
import { campaignsShortcutTitle } from "@/domain/dashboard";
import { resellerRoutes } from "@/navigation/resellerRoutes";
import { earth, gray, radius, spacing } from "@/theme";

/**
 * Accès aux campagnes, sous les productions du tableau de bord (lot M3.1) : nombre de campagnes
 * actives lu sur le serveur, jamais un nombre inventé. Ouvre l'onglet Campagnes.
 */
export function CampaignsShortcut({ openCampaignsCount }: { openCampaignsCount: number | null }) {
  const router = useRouter();
  const title = campaignsShortcutTitle(openCampaignsCount);
  return (
    <Card
      onPress={() => router.navigate(resellerRoutes.campaigns)}
      accessibilityRole="link"
      accessibilityLabel={`${title}. Voir les campagnes`}
    >
      <View style={styles.row}>
        <View style={styles.icon}>
          <Megaphone size={20} color={earth[700]} />
        </View>
        <View style={styles.texts}>
          <AppText variant="label">{title}</AppText>
          <AppText variant="small" tone="muted">
            Commandez directement auprès des sociétés partenaires avec réservation immédiate de vos volumes.
          </AppText>
          <AppText variant="small" weight="bold" style={styles.link}>
            Voir les campagnes
          </AppText>
        </View>
        <ChevronRight size={20} color={gray[400]} />
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center", gap: spacing.md },
  icon: {
    width: 44,
    height: 44,
    borderRadius: radius.md,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: earth[100],
  },
  texts: { flex: 1, gap: 2 },
  link: { color: earth[800], marginTop: 2 },
});
