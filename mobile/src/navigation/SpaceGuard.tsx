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
 * Il n'existe pas hors de `__DEV__` (preview/store.ts).
 */
export function SpaceGuard({ space, children }: { space: MobileSpace; children: ReactNode }) {
  const { state } = useSession();
  const previewSpace = usePreviewSpace();
  const allowed =
    previewSpace === space ||
    (state.status === "ready" &&
      state.session !== null &&
      state.session.role === space &&
      state.session.onboardingCompleted);

  if (!allowed) return <Redirect href="/" />;
  return <>{children}</>;
}
