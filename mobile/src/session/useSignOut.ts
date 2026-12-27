import { useState } from "react";

import { confirmAction } from "@/components/ui";
import { push } from "@/notifications/push";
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
    // Ce téléphone ne doit plus recevoir les notifications de ce compte (ADR-110).
    await push.beforeSignOut();
    const result = await services.auth.signOut();
    setSigningOut(false);
    if (result.ok) {
      exitPreview();
      setSession(null);
    } else setError(result.error.message);
  };

  const confirmSignOut = async () => {
    const confirmed = await confirmAction({
      title: "Confirmation de déconnexion",
      message: `Êtes-vous certain de vouloir vous déconnecter de votre espace ${spaceName} ?`,
      consequence: "Rien n'est supprimé : vous retrouverez tout à votre prochaine connexion.",
      confirmLabel: "Me déconnecter",
    });
    if (confirmed) await signOut();
  };

  return { signingOut, error, confirmSignOut };
}
