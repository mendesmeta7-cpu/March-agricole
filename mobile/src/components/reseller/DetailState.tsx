import type { ReactNode } from "react";
import { StyleSheet, View } from "react-native";

import { Card, Skeleton, SkeletonLines, StatusNotice } from "@/components/ui";
import type { ResourceState } from "@/lib/resource";
import { spacing } from "@/theme";

export interface DetailStateProps<T> {
  state: ResourceState<T>;
  onRetry: () => void;
  /** Titre de l'avis si la lecture échoue, ex. « Commande indisponible ». */
  unavailableTitle: string;
  /** Titre si l'élément n'existe pas ou n'est pas accessible au compte, ex. « Commande introuvable ». */
  notFoundTitle: string;
  notFoundDescription?: string;
  children: (data: T) => ReactNode;
}

/**
 * États d'une fiche (production, société, campagne, commande), jamais confondus :
 * chargement (squelettes), service non branché, élément introuvable, panne avec « Réessayer »,
 * puis la fiche. Équivalent mobile des pages `loading`, `not-found` et des avis du Web.
 */
export function DetailState<T>({
  state,
  onRetry,
  unavailableTitle,
  notFoundTitle,
  notFoundDescription = "Cet élément n'existe pas ou n'est pas accessible depuis votre compte.",
  children,
}: DetailStateProps<T>) {
  if (state.status === "loading") {
    return (
      <View accessible accessibilityLabel="Chargement en cours" accessibilityState={{ busy: true }} style={styles.loading}>
        <Skeleton height={180} rounded={16} />
        <Card>
          <View style={styles.lines}>
            <Skeleton width="65%" height={20} />
            <SkeletonLines lines={3} />
          </View>
        </Card>
        <Card>
          <SkeletonLines lines={4} />
        </Card>
      </View>
    );
  }
  if (state.status === "error") {
    if (state.error.code === "NOT_CONNECTED") {
      return <StatusNotice variant="notConnected" title={unavailableTitle} description={state.error.message} />;
    }
    if (state.error.code === "NOT_FOUND" || state.error.code === "FORBIDDEN") {
      return <StatusNotice variant="info" title={notFoundTitle} description={notFoundDescription} />;
    }
    return (
      <StatusNotice
        variant="unavailable"
        title={unavailableTitle}
        description="Le chargement a échoué. Vérifiez votre connexion puis réessayez."
        onRetry={onRetry}
      />
    );
  }
  return <>{children(state.data)}</>;
}

const styles = StyleSheet.create({
  loading: { gap: spacing.lg },
  lines: { gap: spacing.md },
});
