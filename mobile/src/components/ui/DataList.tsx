import { useRef, type ReactElement, type ReactNode } from "react";
import { FlatList, RefreshControl, StyleSheet, View, type FlatListProps, type ListRenderItem } from "react-native";

import type { ResourceState } from "@/lib/resource";
import { colors, spacing } from "@/theme";
import { Card } from "./Card";
import { EmptyState, type EmptyStateProps } from "./EmptyState";
import { FadeIn } from "./FadeIn";
import { Skeleton } from "./Skeleton";
import { StatusNotice } from "./StatusNotice";

/** Les éléments affichés dans ce délai après une lecture apparaissent en fondu ; ensuite, directement. */
const APPEAR_WINDOW_MS = 600;

const DEFAULT_UNAVAILABLE_DESCRIPTION =
  "Elles n'ont pas pu être chargées. Cela ne signifie pas qu'il n'y en a aucune.";

export interface DataListProps<T>
  extends Omit<
    FlatListProps<T>,
    "data" | "renderItem" | "refreshing" | "onRefresh" | "refreshControl" | "ListEmptyComponent" | "ListHeaderComponent"
  > {
  /** État de la lecture (useResource). */
  state: ResourceState<readonly T[]>;
  renderItem: ListRenderItem<T>;
  /** Relance la lecture : « Réessayer » et tirer pour actualiser. */
  onReload: () => void;
  /** Contenu au-dessus de la liste (recherche, filtres) : toujours affiché, quel que soit l'état. */
  header?: ReactNode;
  /** État vide quand la lecture a réussi sans résultat. */
  empty: EmptyStateProps;
  /** Titre de l'avis si la lecture échoue, ex. « Commandes indisponibles ». */
  unavailableTitle: string;
  /** Texte de l'avis (par défaut celui du Web : « … Cela ne signifie pas qu'il n'y en a aucune. »). */
  unavailableDescription?: string;
  /** Nombre de cartes de chargement (3 par défaut). */
  skeletonCount?: number;
}

/**
 * Liste de données avec ses quatre états, jamais confondus (ADR-049, ADR-054) :
 * - chargement : cartes squelettes (pas de liste vide trompeuse) ;
 * - panne de lecture : avis « … indisponibles » avec « Réessayer » ; service non branché : avis
 *   « non connecté » ;
 * - liste vide : état vide, seulement après une lecture réussie ;
 * - données : liste, tirer pour actualiser ; si l'actualisation échoue, les données lues restent
 *   affichées et l'échec est signalé au-dessus.
 *
 * Fluidité sur un téléphone modeste : rendu par lots (FlatList), éléments hors écran détachés, et
 * apparition en fondu limitée aux premiers éléments d'une lecture (pas à chaque défilement).
 */
export function DataList<T>({
  state,
  renderItem,
  onReload,
  header,
  empty,
  unavailableTitle,
  unavailableDescription = DEFAULT_UNAVAILABLE_DESCRIPTION,
  skeletonCount = 3,
  contentContainerStyle,
  ...rest
}: DataListProps<T>) {
  const data = state.status === "success" ? state.data : null;

  // Première donnée lue (après un chargement ou une panne) : les éléments affichés tout de suite
  // apparaissent en fondu décalé. Une actualisation ou un défilement ne rejoue pas l'animation.
  const appearUntil = useRef(0);
  const wasSuccess = useRef(false);
  if (state.status === "success" && !wasSuccess.current) appearUntil.current = Date.now() + APPEAR_WINDOW_MS;
  wasSuccess.current = state.status === "success";

  const renderAnimatedItem: ListRenderItem<T> = (info) => (
    <FadeIn index={info.index} skip={Date.now() > appearUntil.current}>
      {renderItem(info)}
    </FadeIn>
  );

  const refreshError = state.status === "success" ? state.refreshError : null;

  const listHeader =
    header || refreshError ? (
      <View style={styles.header}>
        {header}
        {refreshError ? (
          <StatusNotice
            variant={refreshError.code === "NOT_CONNECTED" ? "notConnected" : "unavailable"}
            title="Actualisation impossible"
            description="La liste affichée est celle du dernier chargement réussi."
            onRetry={onReload}
          />
        ) : null}
      </View>
    ) : undefined;

  let placeholder: ReactElement;
  if (state.status === "loading") {
    placeholder = <ListSkeleton count={skeletonCount} />;
  } else if (state.status === "error") {
    placeholder =
      state.error.code === "NOT_CONNECTED" ? (
        <StatusNotice variant="notConnected" title={unavailableTitle} description={state.error.message} />
      ) : (
        <StatusNotice
          variant="unavailable"
          title={unavailableTitle}
          description={unavailableDescription}
          onRetry={onReload}
        />
      );
  } else {
    placeholder = (
      <FadeIn>
        <EmptyState {...empty} />
      </FadeIn>
    );
  }

  return (
    <FlatList
      data={data ?? []}
      renderItem={renderAnimatedItem}
      ListHeaderComponent={listHeader}
      ListEmptyComponent={placeholder}
      ItemSeparatorComponent={Separator}
      refreshControl={
        state.status === "loading" ? undefined : (
          <RefreshControl
            refreshing={state.status === "success" && state.refreshing}
            onRefresh={onReload}
            colors={[colors.primary]}
            tintColor={colors.primary}
            progressBackgroundColor={colors.surface}
          />
        )
      }
      contentContainerStyle={[styles.content, contentContainerStyle]}
      keyboardShouldPersistTaps="handled"
      initialNumToRender={8}
      maxToRenderPerBatch={8}
      windowSize={7}
      {...rest}
    />
  );
}

function Separator() {
  return <View style={styles.separator} />;
}

/** Cartes de chargement d'une liste : la forme des cartes à venir, sans aucun contenu inventé. */
export function ListSkeleton({ count = 3 }: { count?: number }) {
  return (
    <View
      accessible
      accessibilityLabel="Chargement en cours"
      accessibilityState={{ busy: true }}
      style={styles.skeletons}
    >
      {Array.from({ length: count }, (_, i) => (
        <Card key={i}>
          <View style={styles.skeletonCard}>
            <View style={styles.skeletonTop}>
              <Skeleton width="55%" height={18} />
              <Skeleton width={72} height={22} rounded={11} />
            </View>
            <Skeleton width="80%" />
            <Skeleton width="40%" />
          </View>
        </Card>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  content: { flexGrow: 1, padding: spacing.lg },
  header: { gap: spacing.md, marginBottom: spacing.lg },
  separator: { height: spacing.md },
  skeletons: { gap: spacing.md },
  skeletonCard: { gap: spacing.md },
  skeletonTop: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", gap: spacing.md },
});
