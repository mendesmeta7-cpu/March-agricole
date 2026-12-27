import { useEffect, useRef, type ReactElement, type ReactNode } from "react";
import {
  FlatList,
  RefreshControl,
  StyleSheet,
  View,
  type FlatListProps,
  type ListRenderItem,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
} from "react-native";

import type { ResourceState } from "@/lib/resource";
import { colors, radius, spacing } from "@/theme";
import { Card } from "./Card";
import { EmptyState, type EmptyStateProps } from "./EmptyState";
import { FadeIn } from "./FadeIn";
import { RefreshNotice } from "./RefreshNotice";
import { Skeleton } from "./Skeleton";
import { StatusNotice } from "./StatusNotice";

/** Les éléments affichés dans ce délai après une lecture apparaissent en fondu ; ensuite, directement. */
const APPEAR_WINDOW_MS = 600;

const DEFAULT_UNAVAILABLE_DESCRIPTION =
  "Elles n'ont pas pu être chargées. Cela ne signifie pas qu'il n'y en a aucune.";

/** Lignes qui ne sont pas des données : barre de filtres collante, puis état vide, chargement ou panne. */
const BAR: unique symbol = Symbol("barre");
const PLACEHOLDER: unique symbol = Symbol("etat");
type Row<T> = T | typeof BAR | typeof PLACEHOLDER;

export interface DataListProps<T>
  extends Omit<
    FlatListProps<T>,
    | "data"
    | "renderItem"
    | "keyExtractor"
    | "refreshing"
    | "onRefresh"
    | "refreshControl"
    | "ListEmptyComponent"
    | "ListHeaderComponent"
    | "stickyHeaderIndices"
    | "getItemLayout"
    | "CellRendererComponent"
    | "viewabilityConfigCallbackPairs"
    | "onViewableItemsChanged"
    | "onScroll"
    | "scrollEventThrottle"
  > {
  /** État de la lecture (useResource). */
  state: ResourceState<readonly T[]>;
  renderItem: ListRenderItem<T>;
  keyExtractor: (item: T, index: number) => string;
  /** Relance la lecture : « Réessayer » et tirer pour actualiser. */
  onReload: () => void;
  /** Contenu au-dessus de la liste (titre, compteurs, recherche) : toujours affiché, quel que soit l'état. */
  header?: ReactNode;
  /** Barre de filtres (FilterBar) : sous l'en-tête, elle reste en haut de l'écran quand la liste défile. */
  bar?: ReactNode;
  /**
   * Filtres et recherche en cours, résumés en un texte : quand il change alors que la liste a défilé,
   * elle revient aux premiers résultats, juste sous la barre. Un retour de fiche ne le change pas : la
   * position est gardée.
   */
  resetKey?: string;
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
 * - panne de lecture : avis « … indisponibles » avec « Réessayer » ; hors connexion, il le dit ;
 *   service non branché : avis « non connecté » ;
 * - liste vide : état vide, seulement après une lecture réussie ;
 * - données : liste, tirer pour actualiser ; si l'actualisation échoue, les données lues restent
 *   affichées et l'échec est signalé au-dessus.
 *
 * Fluidité sur un téléphone modeste : rendu par lots (FlatList), cartes mémorisées par leurs écrans,
 * et apparition en fondu limitée aux premiers éléments d'une lecture (pas à chaque défilement).
 */
export function DataList<T>({
  state,
  renderItem,
  keyExtractor,
  onReload,
  header,
  bar,
  resetKey,
  empty,
  unavailableTitle,
  unavailableDescription = DEFAULT_UNAVAILABLE_DESCRIPTION,
  skeletonCount = 3,
  contentContainerStyle,
  ...rest
}: DataListProps<T>) {
  const items = state.status === "success" ? state.data : null;

  // Première donnée lue (après un chargement ou une panne) : les éléments affichés tout de suite
  // apparaissent en fondu décalé. Une actualisation ou un défilement ne rejoue pas l'animation.
  const appearUntil = useRef(0);
  const wasSuccess = useRef(false);
  if (state.status === "success" && !wasSuccess.current) appearUntil.current = Date.now() + APPEAR_WINDOW_MS;
  wasSuccess.current = state.status === "success";

  const list = useRef<FlatList<Row<T>>>(null);
  const offset = useRef(0);
  const barTop = useRef(0);
  const lastReset = useRef({ key: resetKey, at: 0 });
  const toFirstResults = () => {
    if (offset.current > barTop.current) list.current?.scrollToOffset({ offset: barTop.current, animated: false });
  };
  useEffect(() => {
    if (lastReset.current.key === resetKey) return;
    lastReset.current = { key: resetKey, at: Date.now() };
    toFirstResults();
  }, [resetKey]);

  const refreshError = state.status === "success" ? state.refreshError : null;

  const listHeader =
    header || refreshError ? (
      <View
        style={[styles.header, bar ? styles.headerWithBar : null]}
        onLayout={(event) => {
          barTop.current = spacing.lg + event.nativeEvent.layout.height + spacing.sm;
          // L'en-tête a changé de hauteur avec le filtre (bannière masquée) : position recalée.
          if (Date.now() - lastReset.current.at < APPEAR_WINDOW_MS) toFirstResults();
        }}
      >
        {header}
        <RefreshNotice
          error={refreshError}
          description="La liste affichée est celle du dernier chargement réussi."
          onRetry={onReload}
        />
      </View>
    ) : undefined;

  let placeholder: ReactElement;
  if (state.status === "loading") {
    placeholder = <ListSkeleton count={skeletonCount} />;
  } else if (state.status === "error") {
    placeholder =
      state.error.code === "NOT_CONNECTED" ? (
        <StatusNotice variant="notConnected" title={unavailableTitle} description={state.error.message} />
      ) : state.error.code === "NETWORK" ? (
        <StatusNotice variant="offline" title={unavailableTitle} description={state.error.message} onRetry={onReload} />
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

  const isEmpty = !items || items.length === 0;
  // La barre occupe la première ligne : c'est elle que la liste garde en haut.
  const rows: readonly Row<T>[] = bar ? [BAR, ...(isEmpty ? [PLACEHOLDER as Row<T>] : items)] : (items ?? []);
  const lead = bar ? 1 : 0;

  const renderRow: ListRenderItem<Row<T>> = (info) => {
    if (info.item === BAR) return <>{bar}</>;
    if (info.item === PLACEHOLDER) return placeholder;
    const index = info.index - lead;
    return (
      <FadeIn index={index} skip={Date.now() > appearUntil.current}>
        {renderItem({ ...info, item: info.item as T, index } as Parameters<ListRenderItem<T>>[0])}
      </FadeIn>
    );
  };

  return (
    <FlatList<Row<T>>
      ref={list}
      data={rows}
      onScroll={(event: NativeSyntheticEvent<NativeScrollEvent>) => {
        offset.current = event.nativeEvent.contentOffset.y;
      }}
      scrollEventThrottle={64}
      renderItem={renderRow}
      keyExtractor={(row, index) =>
        row === BAR ? "radiza-barre" : row === PLACEHOLDER ? "radiza-etat" : keyExtractor(row as T, index - lead)
      }
      ListHeaderComponent={listHeader}
      ListEmptyComponent={placeholder}
      // Rang compté avec l'en-tête : la barre suit l'en-tête, ou vient en premier sans lui.
      stickyHeaderIndices={bar ? [listHeader ? 1 : 0] : undefined}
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
      keyboardDismissMode="on-drag"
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
              <Skeleton width={touchThumb} height={touchThumb} rounded={radius.md} />
              <View style={styles.skeletonTitle}>
                <Skeleton width="70%" height={18} />
                <Skeleton width="45%" height={12} />
              </View>
              <Skeleton width={72} height={22} rounded={radius.full} />
            </View>
            <View style={styles.skeletonLine}>
              <Skeleton width="35%" height={14} />
              <Skeleton width="25%" height={14} />
            </View>
            <View style={styles.skeletonLine}>
              <Skeleton width="28%" height={14} />
              <Skeleton width="38%" height={14} />
            </View>
          </View>
        </Card>
      ))}
    </View>
  );
}

/** Vignette des cartes (photo du produit), reprise par le squelette. */
const touchThumb = 44;

const styles = StyleSheet.create({
  content: { flexGrow: 1, padding: spacing.lg },
  header: { gap: spacing.md, marginBottom: spacing.lg },
  /** La barre a ses propres marges : l'en-tête s'en rapproche. */
  headerWithBar: { marginBottom: spacing.sm },
  separator: { height: spacing.md },
  skeletons: { gap: spacing.md },
  skeletonCard: { gap: spacing.md },
  skeletonTop: { flexDirection: "row", alignItems: "center", gap: spacing.md },
  skeletonTitle: { flex: 1, gap: spacing.xs + 2 },
  skeletonLine: { flexDirection: "row", justifyContent: "space-between", gap: spacing.md },
});
