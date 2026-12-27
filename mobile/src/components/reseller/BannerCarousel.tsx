import { useCallback, useEffect, useRef, useState } from "react";
import {
  AccessibilityInfo,
  Animated,
  Linking,
  StyleSheet,
  View,
  useWindowDimensions,
  type LayoutChangeEvent,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
  type ScrollViewInstance,
} from "react-native";
import { Image } from "expo-image";
import { useFocusEffect, useRouter } from "expo-router";
import { ArrowRight, Megaphone, Pause, Play, Sparkles } from "lucide-react-native";

import { AppText, GradientFill, PressableScale, Skeleton, showToast } from "@/components/ui";
import {
  BANNER_ROTATION_MS,
  HIGHLIGHT_BADGE,
  HIGHLIGHT_FALLBACK_BADGE,
  bannerAction,
  highlightFallback,
  type BannerAction,
  type FeedBanner,
} from "@/domain/dashboard";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import { optimizedImageUrl } from "@/lib/imageUrl";
import type { ResourceState } from "@/lib/resource";
import { resellerRoutes, resellerTargetHref } from "@/navigation/resellerRoutes";
import { colors, emerald, forest, motion, radius, spacing, touchTarget } from "@/theme";

/**
 * Hauteur minimale des bannières sur téléphone (h-[190px] du Web). Les bannières d'un même carrousel
 * prennent la hauteur de la plus haute : un titre long ou une grande police ne sont jamais coupés.
 */
export const BANNER_HEIGHT = 190;
const BANNER_RADIUS = radius.xl;
/** Indicateur de position : point de 6 dp, 16 dp pour la bannière affichée (w-1.5 et w-4 du Web). */
const DOT = 6;
const DOT_ACTIVE = 16;

export interface BannerCarouselProps {
  banners: ResourceState<FeedBanner[]>;
  /** Nombre de campagnes ouvertes lu sur le serveur ; `null` s'il n'est pas connu. */
  openCampaignsCount: number | null;
}

/**
 * Bannières « À la une » du tableau de bord (FeedHighlightBanner du Web) :
 * - bannières administrées : défilement automatique toutes les 5 s, balayage, points de position,
 *   pause ; aucun défilement automatique si le système demande moins d'animations, si un lecteur
 *   d'écran est actif, pendant un balayage ou quand l'écran n'est pas affiché ;
 * - aucune bannière active, ou lecture impossible : bannière verte de repli du Web, comme lui.
 */
export function BannerCarousel({ banners, openCampaignsCount }: BannerCarouselProps) {
  if (banners.status === "loading") {
    return (
      <View accessible accessibilityLabel="Chargement des bannières">
        <Skeleton height={BANNER_HEIGHT} rounded={BANNER_RADIUS} />
      </View>
    );
  }
  const list = banners.status === "success" ? banners.data : [];
  if (list.length === 0) return <FallbackBanner count={openCampaignsCount} />;
  return <Carousel banners={list} />;
}

function useScreenReaderEnabled(): boolean {
  const [enabled, setEnabled] = useState(false);
  useEffect(() => {
    let active = true;
    AccessibilityInfo.isScreenReaderEnabled()
      .then((value) => {
        if (active) setEnabled(value);
      })
      .catch(() => {
        // Lecture impossible : comportement par défaut.
      });
    const subscription = AccessibilityInfo.addEventListener("screenReaderChanged", setEnabled);
    return () => {
      active = false;
      subscription.remove();
    };
  }, []);
  return enabled;
}

function Carousel({ banners }: { banners: FeedBanner[] }) {
  const reduced = useReducedMotion();
  const screenReader = useScreenReaderEnabled();
  const { width: windowWidth } = useWindowDimensions();
  const [width, setWidth] = useState(windowWidth - spacing.lg * 2);
  const [index, setIndex] = useState(0);
  const [userPaused, setUserPaused] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [focused, setFocused] = useState(true);
  // RN 0.88 : ScrollView n'est plus une classe ; l'instance porte scrollTo (ScrollViewImperativeMethods).
  const scrollRef = useRef<ScrollViewInstance>(null);
  const indexRef = useRef(0);
  const scrollX = useRef(new Animated.Value(0)).current;
  // Position suivie par le pilote natif : les points de position suivent le doigt sans calcul JS.
  const onScroll = useRef(
    Animated.event([{ nativeEvent: { contentOffset: { x: scrollX } } }], { useNativeDriver: true })
  ).current;

  const total = banners.length;
  const multiple = total > 1;
  const canRotate = multiple && !reduced && !screenReader;
  const autoRotate = canRotate && !userPaused && !dragging && focused;

  // Écran quitté (autre onglet, fiche ouverte) : plus de défilement jusqu'au retour.
  useFocusEffect(
    useCallback(() => {
      setFocused(true);
      return () => setFocused(false);
    }, [])
  );

  const show = useCallback(
    (next: number, animated: boolean) => {
      indexRef.current = next;
      setIndex(next);
      scrollRef.current?.scrollTo({ x: next * width, animated });
    },
    [width]
  );

  useEffect(() => {
    if (!autoRotate) return;
    const timer = setInterval(() => show((indexRef.current + 1) % total, true), BANNER_ROTATION_MS);
    return () => clearInterval(timer);
  }, [autoRotate, show, total]);

  // Largeur réelle connue ou changée (rotation) : la bannière affichée reste en place.
  useEffect(() => {
    scrollRef.current?.scrollTo({ x: indexRef.current * width, animated: false });
  }, [width]);

  // Liste raccourcie après une actualisation : retour à une bannière existante.
  useEffect(() => {
    if (indexRef.current > total - 1) show(0, false);
  }, [show, total]);

  const onLayout = (event: LayoutChangeEvent) => {
    const measured = Math.round(event.nativeEvent.layout.width);
    if (measured > 0 && measured !== width) setWidth(measured);
  };

  const onMomentumEnd = (event: NativeSyntheticEvent<NativeScrollEvent>) => {
    const next = Math.max(0, Math.min(total - 1, Math.round(event.nativeEvent.contentOffset.x / width)));
    indexRef.current = next;
    setIndex(next);
    setDragging(false);
  };

  return (
    <View
      style={styles.frame}
      onLayout={onLayout}
      accessibilityLabel="Bannières à la une"
      accessibilityHint={multiple ? "Balayez horizontalement pour changer de bannière" : undefined}
    >
      <Animated.ScrollView
        ref={scrollRef}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        decelerationRate="fast"
        scrollEventThrottle={16}
        onScroll={onScroll}
        onScrollBeginDrag={() => setDragging(true)}
        onScrollEndDrag={() => setDragging(false)}
        onMomentumScrollEnd={onMomentumEnd}
      >
        {banners.map((banner, i) => (
          <Slide
            key={banner.id}
            banner={banner}
            width={width}
            position={i + 1}
            total={total}
            active={i === index}
            reduced={reduced}
            roomForPause={canRotate}
          />
        ))}
      </Animated.ScrollView>

      {canRotate ? (
        <PressableScale
          feedback="opacity"
          onPress={() => setUserPaused((value) => !value)}
          accessibilityRole="button"
          accessibilityLabel={
            userPaused ? "Reprendre le défilement des bannières" : "Mettre en pause le défilement des bannières"
          }
          style={styles.pause}
        >
          <View style={styles.pauseDot}>
            {userPaused ? <Play size={16} color={colors.onDark} /> : <Pause size={16} color={colors.onDark} />}
          </View>
        </PressableScale>
      ) : null}

      {multiple ? (
        <View style={styles.dots}>
          {banners.map((banner, i) => {
            const inputRange = [(i - 1) * width, i * width, (i + 1) * width];
            const scaleX = scrollX.interpolate({ inputRange, outputRange: [1, DOT_ACTIVE / DOT, 1], extrapolate: "clamp" });
            const opacity = scrollX.interpolate({ inputRange, outputRange: [0.5, 1, 0.5], extrapolate: "clamp" });
            return (
              <PressableScale
                key={banner.id}
                feedback="none"
                onPress={() => show(i, !reduced)}
                accessibilityRole="button"
                accessibilityLabel={`Afficher la bannière ${i + 1} sur ${total}`}
                accessibilityState={{ selected: i === index }}
                hitSlop={{ top: 6, bottom: 6 }}
                style={styles.dotTarget}
              >
                <Animated.View style={[styles.dot, { opacity, transform: [{ scaleX }] }]} />
              </PressableScale>
            );
          })}
        </View>
      ) : null}
    </View>
  );
}

function Slide({
  banner,
  width,
  position,
  total,
  active,
  reduced,
  roomForPause,
}: {
  banner: FeedBanner;
  width: number;
  position: number;
  total: number;
  active: boolean;
  reduced: boolean;
  /** Marge à droite du texte, sous le bouton de pause. */
  roomForPause: boolean;
}) {
  const [failed, setFailed] = useState(false);
  const action = bannerAction(banner);
  // Adresse lue sur le serveur, ou image locale de l'aperçu de démonstration.
  const source =
    typeof banner.image === "string" && banner.image
      ? { uri: optimizedImageUrl(banner.image, { width: 1400, crop: "limit" }) }
      : banner.image || null;

  return (
    <View
      style={[styles.slide, { width }]}
      // Une bannière masquée n'est ni lue ni atteignable (inert et aria-hidden du Web).
      importantForAccessibility={active ? "auto" : "no-hide-descendants"}
      accessibilityElementsHidden={!active}
    >
      {source && !failed ? (
        <Image
          source={source}
          contentFit="cover"
          transition={reduced ? 0 : motion.enter}
          onError={() => setFailed(true)}
          style={StyleSheet.absoluteFill}
          accessible={false}
        />
      ) : null}
      <GradientFill
        id={`banniere-voile-${position}`}
        stops={[
          { offset: 0, color: forest[950], opacity: 0.9 },
          { offset: 0.5, color: forest[900], opacity: 0.75 },
          { offset: 1, color: forest[900], opacity: 0.15 },
        ]}
      />
      {/* Points de position sous le bouton, centrés : à sa droite, ils coupaient son libellé. */}
      <View style={[styles.content, total > 1 ? styles.contentAboveDots : null]}>
        <View
          accessible
          accessibilityLabel={[banner.title, banner.subtitle].filter(Boolean).join(". ")}
          accessibilityHint={total > 1 ? `Bannière ${position} sur ${total}` : undefined}
          style={[styles.texts, roomForPause ? styles.textsUnderPause : null]}
        >
          <Badge label={HIGHLIGHT_BADGE} />
          <AppText variant="lead" weight="bold" numberOfLines={2} style={styles.title}>
            {banner.title}
          </AppText>
          {banner.subtitle ? (
            <AppText variant="caption" numberOfLines={2} style={styles.subtitle}>
              {banner.subtitle}
            </AppText>
          ) : null}
        </View>
        {action.kind !== "none" && banner.buttonLabel ? (
          <BannerButton label={banner.buttonLabel.trim()} action={action} />
        ) : null}
      </View>
    </View>
  );
}

function FallbackBanner({ count }: { count: number | null }) {
  const router = useRouter();
  const { title, description } = highlightFallback(count);
  return (
    <View style={[styles.frame, styles.fallback]}>
      <GradientFill
        id="banniere-repli"
        direction="diagonal"
        stops={[
          { offset: 0, color: forest[800] },
          { offset: 0.5, color: forest[700] },
          { offset: 1, color: forest[900] },
        ]}
      />
      <View style={[styles.glow, styles.glowLarge]} />
      <View style={[styles.glow, styles.glowSmall]} />
      <View style={styles.texts}>
        <Badge label={HIGHLIGHT_FALLBACK_BADGE} />
        <AppText variant="title" weight="bold" accessibilityRole="header" style={styles.title}>
          {title}
        </AppText>
        <AppText variant="small" style={styles.subtitle}>
          {description}
        </AppText>
      </View>
      <BannerButton label="Voir les campagnes" onPress={() => router.navigate(resellerRoutes.campaigns)} />
    </View>
  );
}

function Badge({ label }: { label: string }) {
  return (
    <View style={styles.badge} importantForAccessibility="no-hide-descendants">
      <Sparkles size={14} color={emerald[200]} />
      <AppText variant="caption" weight="semibold" style={styles.badgeText}>
        {label}
      </AppText>
    </View>
  );
}

function BannerButton({ label, action, onPress }: { label: string; action?: BannerAction; onPress?: () => void }) {
  const router = useRouter();
  const press = async () => {
    if (onPress) return onPress();
    if (!action || action.kind === "none") return;
    if (action.kind === "internal") {
      router.navigate(resellerTargetHref(action.target));
      return;
    }
    try {
      await Linking.openURL(action.url);
    } catch {
      showToast({ tone: "error", title: "Lien indisponible", description: "Ce lien n'a pas pu être ouvert." });
    }
  };
  return (
    <PressableScale
      onPress={() => void press()}
      accessibilityRole={action?.kind === "external" ? "link" : "button"}
      accessibilityLabel={label}
      accessibilityHint={action?.kind === "external" ? "Ouvre le lien dans le navigateur" : undefined}
      style={styles.cta}
    >
      <Megaphone size={16} color={forest[700]} />
      <AppText variant="small" weight="bold" numberOfLines={2} style={styles.ctaText}>
        {label}
      </AppText>
      <ArrowRight size={16} color={forest[700]} />
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  frame: { borderRadius: BANNER_RADIUS, overflow: "hidden", backgroundColor: forest[800] },
  slide: { minHeight: BANNER_HEIGHT, backgroundColor: forest[800] },
  content: { flex: 1, padding: spacing.lg, paddingBottom: spacing.lg + 4, justifyContent: "space-between", gap: spacing.md },
  contentAboveDots: { paddingBottom: spacing.xxl + spacing.xs },
  texts: { gap: 6, maxWidth: 520 },
  textsUnderPause: { paddingRight: 36 },
  title: { color: colors.onDark },
  subtitle: { color: forest[100] },
  badge: {
    flexDirection: "row",
    alignItems: "center",
    alignSelf: "flex-start",
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 2,
    borderRadius: radius.full,
    backgroundColor: colors.onImageBadge,
  },
  badgeText: { color: emerald[200] },
  cta: {
    flexDirection: "row",
    alignItems: "center",
    alignSelf: "flex-start",
    gap: spacing.sm,
    minHeight: touchTarget,
    maxWidth: "100%",
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.xs,
    borderRadius: radius.lg,
    backgroundColor: colors.surface,
  },
  ctaText: { color: forest[900], flexShrink: 1 },
  fallback: { padding: spacing.lg + 4, gap: spacing.lg },
  glow: { position: "absolute", borderRadius: radius.full },
  glowLarge: { width: 192, height: 192, right: -40, bottom: -40, backgroundColor: colors.glowForest },
  glowSmall: { width: 128, height: 128, right: 48, top: 8, backgroundColor: colors.glowEmerald },
  pause: { position: "absolute", top: 4, right: 4, width: 44, height: 44, alignItems: "center", justifyContent: "center" },
  pauseDot: {
    width: 32,
    height: 32,
    borderRadius: radius.full,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.imageOverlay,
  },
  dots: {
    position: "absolute",
    bottom: spacing.xs,
    alignSelf: "center",
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: spacing.xs,
    borderRadius: radius.full,
    backgroundColor: colors.imageOverlay,
  },
  dotTarget: { width: 24, height: 24, alignItems: "center", justifyContent: "center" },
  dot: { width: DOT, height: DOT, borderRadius: DOT / 2, backgroundColor: colors.onDark },
});
