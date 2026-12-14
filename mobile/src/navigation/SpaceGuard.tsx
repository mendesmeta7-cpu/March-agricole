import type { ReactNode } from "react";
import { Redirect } from "expo-router";

import type { MobileSpace } from "@/domain/auth";
import { usePreviewSpace } from "@/preview/store";
import { useSession } from "@/session/SessionProvider";

/**
 * Garde d'accès à un espace : sans session valide pour ce rôle, retour à l'aiguillage (`/`).
 * Confort de navigation uniquement : l'isolement des données reste assuré par la RLS en base.
 *
 * Exception de développement (ADR-077, étendue par l'ADR-081) : l'aperçu de démonstration ouvre,
 * sans session, le seul espace choisi (Revendeur ou Société), avec les services de démonstration.
 * Il n'existe pas hors de `__DEV__` (preview/store.ts). Avec une session réelle, l'aperçu n'ouvre
 * rien (D-21) : seul le rôle de la session compte.
 */
export function SpaceGuard({ space, children }: { space: MobileSpace; children: ReactNode }) {
  const { state } = useSession();
  const previewSpace = usePreviewSpace();
  const session = state.status === "ready" ? state.session : null;
  const allowed = session ? session.role === space && session.onboardingCompleted : previewSpace === space;

  if (!allowed) return <Redirect href="/" />;
  return <>{children}</>;
}
