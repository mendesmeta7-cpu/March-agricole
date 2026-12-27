import type { ReactNode } from "react";
import { StyleSheet, View } from "react-native";

import { Card, FadeIn, Skeleton, SkeletonLines, StatusNotice } from "@/components/ui";
import type { ResourceState } from "@/lib/resource";
import { radius, spacing } from "@/theme";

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
      <View accessible accessibilityLabel="Chargement en cours" accessibilityState={{ busy: true }} style={styles.sections}>
        <Card>
          <View style={styles.lines}>
            <View style={styles.head}>
              <Skeleton width={56} height={56} rounded={radius.md} />
              <View style={styles.headTexts}>
                <Skeleton width="75%" height={20} />
                <Skeleton width="45%" height={14} />
              </View>
            </View>
            <Skeleton width={110} height={24} rounded={radius.full} />
          </View>
        </Card>
        {[4, 3].map((lines) => (
          <Card key={lines}>
            <View style={styles.lines}>
              <Skeleton width="50%" height={16} />
              <SkeletonLines lines={lines} />
            </View>
          </Card>
        ))}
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
        variant={state.error.code === "NETWORK" ? "offline" : "unavailable"}
        title={unavailableTitle}
        description="Le chargement a échoué. Vérifiez votre connexion puis réessayez."
        onRetry={onRetry}
      />
    );
  }
  return (
    <FadeIn offset={0} style={styles.sections}>
      {children(state.data)}
    </FadeIn>
  );
}

const styles = StyleSheet.create({
  /** Même espacement entre les sections que l'écran, pendant l'attente comme une fois la fiche lue. */
  sections: { gap: spacing.lg },
  lines: { gap: spacing.md },
  head: { flexDirection: "row", alignItems: "center", gap: spacing.md },
  headTexts: { flex: 1, gap: spacing.sm },
});
