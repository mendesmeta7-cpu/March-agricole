import Constants from "expo-constants";

import { AppText } from "@/components/ui/AppText";
import { appVersionLabel } from "@/config/appIdentity";
import { supabaseConfigStatus } from "@/services";

/**
 * Application, version et état de la connexion (P6.2) : permet de vérifier sur le téléphone quel APK est
 * installé, sans afficher d'adresse ni de clé.
 */
export function AppVersionLine() {
  const refused = supabaseConfigStatus !== "ready" && supabaseConfigStatus !== "absent";
  return (
    <AppText variant="caption" align="center" tone="muted">
      {appVersionLabel(Constants.expoConfig)}
      {refused ? "\nConnexion désactivée : configuration non conforme à cette application." : ""}
    </AppText>
  );
}
