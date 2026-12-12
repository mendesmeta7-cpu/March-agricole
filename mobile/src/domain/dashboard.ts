/**
 * Tableau de bord du Revendeur, éléments du lot M3.1 : bannières « À la une » (FeedHighlightBanner du
 * Web, table `feed_banners` administrée), catégories du flux (CategoryScroller, table `feed_categories`)
 * et accès aux campagnes. Règles d'affichage seulement : contenus et compteurs viennent du serveur.
 */

/** Bannière active du flux, dans l'ordre fixé par l'administration (`sort_order`). */
export interface FeedBanner {
  id: string;
  title: string;
  subtitle: string | null;
  buttonLabel: string | null;
  buttonUrl: string | null;
  /**
   * Image : adresse lue en base (Cloudinary), ou ressource intégrée à l'application (aperçu de
   * démonstration seulement, ADR-077). `null` : aucune image, la bannière garde le fond vert de Radiza.
   */
  image: string | number | null;
}

/** Délai entre deux bannières quand le défilement automatique est actif (ROTATION_DELAY_MS du Web). */
export const BANNER_ROTATION_MS = 5000;

/** Écrans de l'espace Revendeur qu'un lien de bannière peut ouvrir. */
export type ResellerTarget =
  | { screen: "dashboard" }
  | { screen: "campaigns" }
  | { screen: "demands" }
  | { screen: "orders" }
  | { screen: "notifications" }
  | { screen: "profile" }
  | { screen: "campaign"; id: string }
  | { screen: "production"; id: string }
  | { screen: "company"; id: string }
  | { screen: "order"; id: string };

export type BannerAction =
  | { kind: "none" }
  | { kind: "internal"; target: ResellerTarget }
  | { kind: "external"; url: string };

/** Destination du bouton quand l'administration n'en donne pas (lien par défaut du Web). */
export const DEFAULT_BANNER_PATH = "/dashboard/reseller/campaigns";

const STATIC_PATHS: Record<string, ResellerTarget> = {
  "/dashboard/reseller": { screen: "dashboard" },
  "/dashboard/reseller/feed": { screen: "dashboard" },
  "/dashboard/reseller/campaigns": { screen: "campaigns" },
  "/dashboard/reseller/demands": { screen: "demands" },
  "/dashboard/reseller/orders": { screen: "orders" },
  "/dashboard/reseller/notifications": { screen: "notifications" },
  "/dashboard/reseller/profile": { screen: "profile" },
};

const DYNAMIC_PATHS: [RegExp, (id: string) => ResellerTarget][] = [
  [/^\/dashboard\/reseller\/productions\/([^/]+)$/, (id) => ({ screen: "production", id })],
  [/^\/dashboard\/reseller\/companies\/([^/]+)$/, (id) => ({ screen: "company", id })],
  [/^\/dashboard\/reseller\/orders\/([^/]+)$/, (id) => ({ screen: "order", id })],
  // Pages publiques du Web : ouvertes dans l'espace Revendeur pour la même campagne ou société.
  [/^\/campaigns\/([^/]+)$/, (id) => ({ screen: "campaign", id })],
  [/^\/companies\/([^/]+)$/, (id) => ({ screen: "company", id })],
];

/**
 * Adresse interne du Web (pages de l'espace Revendeur et pages publiques liées) → écran mobile.
 * `null` si l'application n'a pas d'écran équivalent : le bouton n'est alors pas affiché.
 */
export function webPathToTarget(path: string): ResellerTarget | null {
  const clean = (path.split(/[?#]/)[0] ?? "").replace(/\/+$/, "");
  if (!clean.startsWith("/")) return null;
  const fixed = STATIC_PATHS[clean];
  if (fixed) return fixed;
  for (const [pattern, build] of DYNAMIC_PATHS) {
    const match = pattern.exec(clean);
    if (!match?.[1]) continue;
    try {
      return build(decodeURIComponent(match[1]));
    } catch {
      return null;
    }
  }
  return null;
}

/**
 * Bouton d'une bannière, avec les règles du Web : aucun bouton sans libellé ; lien http(s) ouvert
 * hors de l'application ; sinon lien interne, la page des campagnes par défaut.
 */
export function bannerAction(banner: Pick<FeedBanner, "buttonLabel" | "buttonUrl">): BannerAction {
  if (!banner.buttonLabel || banner.buttonLabel.trim() === "") return { kind: "none" };
  const url = banner.buttonUrl?.trim() ?? "";
  if (/^https?:\/\//i.test(url)) return { kind: "external", url };
  const target = webPathToTarget(url || DEFAULT_BANNER_PATH);
  return target ? { kind: "internal", target } : { kind: "none" };
}

/** Pastille de la bannière de repli (aucune bannière administrée active ou lisible). */
export const HIGHLIGHT_FALLBACK_BADGE = "Récoltes & Disponibilités réelles";

/** Pastille des bannières administrées. */
export const HIGHLIGHT_BADGE = "À la une";

/**
 * Bannière de repli du Web. Le nombre de campagnes actives vient du serveur ; s'il n'est pas connu
 * (`null`), le texte neutre est affiché, jamais un nombre inventé.
 */
export function highlightFallback(openCampaignsCount: number | null): { title: string; description: string } {
  const n = openCampaignsCount ?? 0;
  if (n > 0) {
    const s = n > 1 ? "s" : "";
    return {
      title: `${n} campagne${s} active${s}`,
      description:
        "Commandez directement auprès des sociétés partenaires avec réservation immédiate de vos volumes.",
    };
  }
  return {
    title: "Productions & récoltes",
    description: "Découvrez les productions en culture et récoltées, et transmettez vos demandes aux sociétés.",
  };
}

/** Accès aux campagnes, sous les productions : titre selon le nombre lu (aucun nombre s'il est inconnu). */
export function campaignsShortcutTitle(openCampaignsCount: number | null): string {
  if (openCampaignsCount === null) return "Campagnes ouvertes";
  if (openCampaignsCount === 0) return "Aucune campagne ouverte pour le moment";
  const s = openCampaignsCount > 1 ? "s" : "";
  return `${openCampaignsCount} campagne${s} active${s}`;
}

/** Icônes de repli des catégories sans image (getCategoryFallbackIcon du Web). */
export type CategoryIconKey = "fruit" | "vegetable" | "cereal" | "tuber" | "legume" | "oilseed" | "cashCrop" | "other";

/** Même ordre de reconnaissance que le Web, sur le nom de la catégorie. */
export function categoryIconKey(name: string): CategoryIconKey {
  const n = name.toLowerCase();
  if (n.includes("fruit")) return "fruit";
  if (n.includes("légume") || n.includes("legume")) return "vegetable";
  if (n.includes("céréale") || n.includes("cereale") || n.includes("maïs")) return "cereal";
  if (n.includes("tubercule") || n.includes("manioc")) return "tuber";
  if (n.includes("légumineuse") || n.includes("legumineuse") || n.includes("haricot")) return "legume";
  if (n.includes("oléagineux") || n.includes("oleagineux") || n.includes("huile")) return "oilseed";
  if (n.includes("rente") || n.includes("café") || n.includes("cacao")) return "cashCrop";
  return "other";
}

/** Valeur du filtre « toutes les catégories » (même valeur que le Web). */
export const ALL_CATEGORIES = "all";
