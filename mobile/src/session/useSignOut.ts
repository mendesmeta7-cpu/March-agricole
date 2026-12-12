import { useState } from "react";
import { Alert } from "react-native";

import { exitPreview } from "@/preview/store";
import { services } from "@/services";
import { useSession } from "./SessionProvider";

/**
 * Déconnexion avec confirmation, comme sur le Web (ResellerLogoutButton). Partagée par le menu
 * « Plus » et le profil Revendeur (lot M3.1). Ferme aussi l'aperçu de démonstration s'il est ouvert
 * (ADR-077) ; sans effet sinon.
 */
export function useSignOut(spaceName: string) {
  const { setSession } = useSession();
  const [signingOut, setSigningOut] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const signOut = async () => {
    setSigningOut(true);
    setError(null);
    const result = await services.auth.signOut();
    setSigningOut(false);
    if (result.ok) {
      exitPreview();
      setSession(null);
    } else setError(result.error.message);
  };

  const confirmSignOut = () => {
    Alert.alert(
      "Confirmation de déconnexion",
      `Êtes-vous certain de vouloir vous déconnecter de votre espace ${spaceName} ?`,
      [
        { text: "Annuler", style: "cancel" },
        { text: "Oui, me déconnecter", style: "destructive", onPress: () => void signOut() },
      ]
    );
  };

  return { signingOut, error, confirmSignOut };
}
