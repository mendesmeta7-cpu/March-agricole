/**
 * Productions et récoltes de la Société (lot M6.2, S-03 du guide) : cycles culturaux déclarés sur
 * un produit actif du catalogue de la société, volume prévisionnel, unité, site, calendrier
 * saisonnier (mois récurrents), statut d'avancement, visibilité publique, analyse des demandes.
 *
 * Modèles côté Web (non modifiés) : CompanyProductionsView, ProductionCard, ProductionForm,
 * ProductionDetailView, src/lib/queries/productions.ts, src/lib/actions/productions.ts et
 * src/lib/utils/productionRules.ts (verrous A4, D1, D3, C-4, miroir de la règle SQL
 * guard_production_commitments de la migration 32, seule autorité).
 *
 * Le mobile n'utilise ces verrous que pour griser les champs et expliquer pourquoi : le serveur
 * décide. Photo facultative choisie sur le téléphone (ADR-107) ; sans photo, à la création, le
 * service reprend la photo du produit de la société ou du référentiel, et refuse la production
 * si aucune n'existe (main_image_url obligatoire).
 *
 * Module pur, testé par tests/company-productions.test.mjs.
 */
import { formatSeasonalPeriod } from "@/lib/season";
import type { PhotoFile } from "./photo";
import { groupQuantitiesByUnit, type UnitTotal } from "./marketDemands";
import { UNIT_OPTIONS, unitOptionLabel, unitOptionsWithCurrent, type UnitOption } from "./units";
import type { ProductionStatus } from "./status";

export interface CompanyProductionItem {
  id: string;
  title: string;
  description: string | null;
  imageUrl: string | null;
  locationName: string;
  expectedQuantity: number;
  unit: string;
  plantingStartMonth: number | null;
  plantingEndMonth: number | null;
  harvestStartMonth: number | null;
  harvestEndMonth: number | null;
  status: ProductionStatus;
  isPublic: boolean;
  createdAt: string;
  productId: string;
  productName: string;
  category: string;
  companyProductId: string | null;
  /** Dénomination propre du produit de la société. */
  companyProductName: string | null;
  /** Une campagne enregistrée « active » en dépend (filtre « Avec campagne » du Web). */
  hasActiveCampaign: boolean;
  /** A4 / D1 / D3 : campagne active ou suspendue effectivement ouverte (statut, produit, visibilité figés). */
  hasEngagingCampaign: boolean;
  /** C-4 : engagements exprimés dans l'unité (unité figée). */
  hasUnitCommitments: boolean;
  campaignsCount: number;
  demandsCount: number;
}

/** Produit actif de la société proposé dans le formulaire (company_products actifs). */
export interface ProductionProductOption {
  /** Identifiant du produit de la société (company_products.id). */
  id: string;
  productId: string;
  name: string;
  customName: string | null;
  category: string;
  unit: string | null;
  defaultUnit: string;
  /** Image reprise sans photo choisie : photo propre de la société, sinon image du référentiel. */
  imageUrl: string | null;
}

/** Liste des productions et produits actifs de la société (null : lecture échouée). */
export interface CompanyProductionList {
  productions: CompanyProductionItem[];
  products: ProductionProductOption[] | null;
}

/** Province de l'analyse des demandes : quantités par unité, jamais additionnées entre unités. */
export interface DemandRegion {
  provinceId: string;
  provinceName: string;
  demandsCount: number;
  quantities: UnitTotal[];
}

export interface ProductionDemandAnalysis {
  totalDemands: number;
  quantities: UnitTotal[];
  regions: DemandRegion[];
}

export interface CompanyProductionDetail {
  production: CompanyProductionItem;
  /** null : analyse illisible (DataUnavailableNotice du Web). */
  demandAnalysis: ProductionDemandAnalysis | null;
}

/**
 * Unités du formulaire de production (ProductionForm du Web) : depuis la mission corrective B3
 * (2026-11-29), la liste unique partagée avec le catalogue et les demandes (./units). Une ancienne
 * valeur (« sac 50kg ») reste proposée telle quelle, jamais convertie.
 */
export const PRODUCTION_UNIT_OPTIONS: readonly UnitOption[] = UNIT_OPTIONS;

/** Statuts proposés à la saisie (ProductionForm). */
export const PRODUCTION_STATUS_OPTIONS: readonly { value: ProductionStatus; label: string }[] = [
  { value: "draft", label: "Brouillon (interne uniquement)" },
  { value: "planned", label: "Planifiée (programme de saison)" },
  { value: "growing", label: "En culture (en champ)" },
  { value: "harvested", label: "Récoltée" },
  { value: "cancelled", label: "Annulée" },
];

/** Boutons du cycle de vie (ProductionDetailView), dans l'ordre du Web. */
export const PRODUCTION_LIFECYCLE: readonly { value: ProductionStatus; label: string }[] = [
  { value: "draft", label: "Brouillon" },
  { value: "planned", label: "Planifiée" },
  { value: "growing", label: "En culture" },
  { value: "harvested", label: "Récoltée" },
  { value: "cancelled", label: "Annulée" },
];

/** Filtre de statut (CompanyProductionsView). */
export const PRODUCTION_STATUS_FILTERS: readonly { value: "all" | ProductionStatus; label: string }[] = [
  { value: "all", label: "Tous les statuts" },
  { value: "growing", label: "En culture" },
  { value: "harvested", label: "Récoltée" },
  { value: "planned", label: "Planifiée" },
  { value: "draft", label: "Brouillon" },
  { value: "cancelled", label: "Annulée" },
];

export type ProductionQuickFilter = "all" | "growing" | "harvested" | "with_campaign";

/** Mois du calendrier saisonnier (1 à 12), plus « non défini ». */
export const MONTH_OPTIONS: readonly { value: string; label: string }[] = [
  { value: "", label: "— Non défini —" },
  ...["Janvier", "Février", "Mars", "Avril", "Mai", "Juin", "Juillet", "Août", "Septembre", "Octobre", "Novembre", "Décembre"].map(
    (label, i) => ({ value: String(i + 1), label })
  ),
];

/** Messages de verrouillage (productionRules.ts du Web). */
export const PRODUCTION_LOCK_MESSAGES = {
  status:
    "Impossible de modifier le statut d'une production récoltée tant qu'une campagne active ou suspendue y est rattachée. Terminez ou annulez d'abord la campagne.",
  product:
    "Impossible de changer le produit d'une production tant qu'une campagne active ou suspendue y est rattachée.",
  unit: "Impossible de changer l'unité de mesure d'une production tant qu'une campagne non annulée, une réservation en cours ou une proposition ouverte y est rattachée.",
  visibility:
    "Impossible de rendre non publique une production tant qu'une campagne active ou suspendue y est rattachée.",
} as const;

export const PRODUCTION_TEXTS = {
  title: "Productions & récoltes",
  description: (companyName: string) => `Suivez vos cycles culturaux réels pour la société « ${companyName} ».`,
  count: (count: number) => `${count} enregistrée(s)`,
  createAction: "Nouvelle production",
  catalogAction: "Catalogue produits",
  searchPlaceholder: "Rechercher par titre, produit, variété, localisation...",
  filterStatus: "Statut",
  filterProduct: "Produit",
  allProducts: "Tous les produits",
  quickAll: "Toutes",
  quickGrowing: "En champ",
  quickHarvested: "Récoltées",
  quickWithCampaign: "Avec campagne",
  noCatalogTitle: "Configurez d'abord votre catalogue produits",
  noCatalogDescription:
    "Avant de déclarer une récolte ou un cycle cultural, votre société doit enregistrer les produits qu'elle cultive dans son catalogue.",
  noCatalogAction: "Accéder au catalogue produits",
  emptyTitle: "Aucune production enregistrée pour le moment.",
  emptyDescription:
    "Déclarez votre première récolte pour suivre l'avancement de vos cultures en champ et préparer vos futures campagnes.",
  noResultTitle: "Aucun cycle de production ne correspond à vos critères de recherche.",
  resetFilters: "Réinitialiser tous les filtres",
  // Page du Web : produits illisibles (DataUnavailableNotice) ; sans production, la page entière échoue.
  productsUnavailableTitle: "Liste de produits indisponible",
  productsUnavailable:
    "Vos productions sont affichées, mais vos produits n'ont pas pu être chargés. Réessayez avant de créer ou de modifier une production.",
  pageUnavailable: "Lecture des produits de la société impossible",
  // Carte (ProductionCard)
  publicLabel: "Public",
  privateLabel: "Privé",
  publicHint: "Visible par les revendeurs dans leur tableau de bord",
  privateHint: "Privé (usage interne de la société)",
  noSeason: "Calendrier saisonnier non renseigné",
  planting: "Semis / Plantation",
  harvest: "Récolte",
  campaigns: (count: number) => `${count} campagne(s)`,
  demands: (count: number) => `${count} demande(s)`,
  readyForSale: "Prête pour commercialisation",
  edit: "Modifier",
  launchCampaign: "Campagne",
  detail: "Détail",
  // Suppression et archivage (ConfirmDialog de CompanyProductionsView)
  deleteTitle: "Supprimer ce cycle de production ?",
  deleteDescription: (title: string) =>
    `Êtes-vous certain de vouloir supprimer définitivement « ${title} » ? Cette action est irréversible. Si des campagnes, commandes ou demandes y sont rattachées, la suppression sera automatiquement rejetée pour préserver l'historique.`,
  deleteConfirm: "Supprimer définitivement",
  deleteCancel: "Conserver la production",
  deletedTitle: "Production supprimée",
  deletedDescription: "Le cycle de production a été retiré avec succès.",
  deleteFailed: "Suppression impossible",
  archive: "Archiver",
  archiveTitle: "Archiver cette production ?",
  archiveDescription: (title: string) =>
    `La production « ${title} » sera retirée du tableau de bord des revendeurs et son statut passera à annulé. L'historique des commandes et demandes antérieures restera intact.`,
  archiveConfirm: "Archiver la production",
  archivedTitle: "Production archivée",
  archivedDescription: "La production est passée en statut annulé et retirée du tableau de bord des revendeurs.",
  archiveFailed: "Archivage impossible",
} as const;

/** Textes de la fiche (ProductionDetailView). */
export const PRODUCTION_DETAIL_TEXTS = {
  infoSummary: "Information sur la production",
  info: "Cette fiche enregistre exclusivement une production planifiée ou en cours. Elle ne constitue ni un stock physique disponible, ni une récolte certifiée, ni une campagne commerciale ouverte à la commande.",
  company: (companyName: string) => `Société : ${companyName}`,
  visual: "Visuel cultural",
  plantingLabel: "Plantation",
  harvestLabel: "Récolte",
  recurring: "Ces mois sont récurrents chaque année jusqu'à modification de votre part.",
  volume: "Volume prévisionnel déclaré",
  unit: (unit: string) => `Unité : ${unit}`,
  season: "Calendrier saisonnier récurrent (sans année calendaire)",
  noSeason: "Calendrier saisonnier non renseigné.",
  conditions: "Conditions de culture et précisions agronomiques",
  noConditions: "Aucune description complémentaire renseignée pour cette production.",
  visibilityPublic: "Visible revendeurs (Public)",
  visibilityPrivate: "Privé (masqué aux revendeurs)",
  visibilityTitle: "Visibilité publique",
  visibilityHint: "Visible sur le tableau de bord revendeur (si actif)",
  visibilityOn: "Visibilité activée",
  visibilityOff: "Passée en privé",
  visibilityOnDescription: "Cette production est désormais visible des revendeurs dans leur tableau de bord.",
  visibilityOffDescription: "Cette production est désormais masquée aux revendeurs.",
  visibilityFailed: "Erreur de visibilité",
  lifecycleTitle: "Gestion du cycle de vie cultural",
  lifecycleHint: "Faites évoluer le statut au fil de l'avancement effectif de la récolte :",
  createCampaign: "Créer une campagne commerciale",
  /** Dans la barre d'action, à côté de « Modifier » : une ligne sur un écran de 360 dp. */
  createCampaignShort: "Créer une campagne",
  saleRule:
    "Règle de commercialisation : Les campagnes ne peuvent être ouvertes que lorsque la production est passée au statut « Récoltée ».",
  statusUpdated: "Statut cultural mis à jour",
  statusUpdatedDescription: (label: string) => `Le cycle est désormais au statut « ${label} ».`,
  statusFailed: "Erreur de statut",
  analysisTitle: "Analyse territoriale des demandes pour ce produit",
  analysisHint: "Demandes exprimées par les revendeurs pour guider le choix de vos zones de livraison.",
  analysisCount: (count: number) => `${count} demande(s) enregistrée(s)`,
  analysisUnavailableTitle: "Analyse des demandes indisponible",
  analysisUnavailable:
    "Les demandes exprimées sur cette production n'ont pas pu être chargées. Ne vous fiez pas à cette section pour choisir vos zones de livraison avant d'avoir réessayé.",
  analysisEmpty: "Aucune demande territoriale ciblée sur ce produit pour l'instant.",
  analysisEmptyHint: (productName: string) =>
    `Dès que les revendeurs publieront des demandes pour ${productName}, la répartition par province s'affichera ici.`,
  analysisTotal: "Volume total recherché sur le marché :",
  analysisAdvice:
    "Conseil : Lors de la publication d'une campagne, sélectionnez en priorité les provinces présentant la plus forte concentration de demande.",
  provinceFallback: "Province non définie",
  // Suppression depuis la fiche (ConfirmDialog de ProductionDetailView, textes différents de la liste).
  edit: "Modifier",
  delete: "Supprimer",
  deleteTitle: "Supprimer cette production ?",
  deleteDescription: (title: string) =>
    `Êtes-vous certain de vouloir supprimer « ${title} » ? Cette action est irréversible et sera immédiatement bloquée côté serveur si des commandes, campagnes ou demandes y sont rattachées.`,
  deleteConfirm: "Supprimer définitivement",
  deleteCancel: "Conserver",
  deleteRefused: "Suppression refusée",
  deletedTitle: "Production supprimée",
  deletedDescription: "Le cycle cultural a été retiré avec succès.",
} as const;

/** Textes du formulaire (ProductionForm). */
export const PRODUCTION_FORM_TEXTS = {
  createTitle: "Déclarer une nouvelle production",
  editTitle: "Modifier le cycle de production",
  intro: "Renseignez les caractéristiques réelles de votre cycle cultural sans incidence sur vos stocks actuels.",
  estimateTitle: "Information importante :",
  estimate:
    "La quantité déclarée ici représente une estimation de récolte. Elle ne constitue ni un stock physique immédiatement commercialisable, ni une campagne ouverte à la commande.",
  noProductTitle: "Aucun produit configuré",
  noProduct:
    "Votre société ne dispose d'aucun produit actif dans son catalogue. Veuillez d'abord ajouter vos produits depuis la rubrique Catalogue produits.",
  product: "Produit cultivé",
  productHelper: "Sélectionnez le produit cultivé enregistré dans le catalogue de votre société.",
  productLocked: "Le produit d'une production n'est plus modifiable après sa création.",
  title: "Intitulé du cycle",
  titleHelper: "Dénomination distinctive (ex. Parcelle Nord - Maïs Blanc).",
  titlePlaceholder: "Ex. Récolte Maïs Blanc - Saison A",
  location: "Site / Localisation de culture",
  locationHelper: "Commune, village ou parcelle d'implantation.",
  locationPlaceholder: "Ex. Site de Maluku, Kinshasa",
  quantity: "Volume prévisionnel planifié",
  quantityHelper: "Quantité totale estimée ou récoltée (non engagée).",
  quantityPlaceholder: "Ex. 500",
  unit: "Unité de mesure",
  unitHelper: "Unité de pesée ou de conditionnement.",
  seasonTitle: "Calendrier saisonnier récurrent",
  seasonHint: "(sans année calendaire)",
  seasonText:
    "Spécifiez les mois indicatifs de semis et de récolte. Ces repères saisonniers se répètent cycliquement chaque année et orientent les revendeurs sans contrainte d'année calendaire.",
  plantingTitle: "Période de plantation / semis",
  harvestTitle: "Période de récolte",
  startMonth: "Mois de début",
  endMonth: "Mois de fin",
  plantingPreview: (period: string) => `Semis / Plantation : ${period}`,
  harvestPreview: (period: string) => `Récolte : ${period}`,
  status: "Statut du cycle cultural",
  statusHelper: "Étape agronomique d'avancement.",
  visibility: "Visibilité publique",
  visibilityHelper: "Visible sur le tableau de bord revendeur (si actif)",
  conditions: "Conditions culturales & Précisions agronomiques",
  conditionsHelper: "Optionnel — Variété exacte, méthodes culturales (bio, raisonné), état sanitaire...",
  conditionsPlaceholder: "Précisez la variété, le mode de culture, l'état sanitaire de la récolte...",
  // Photo (libellé du Web ; l'explication de la reprise de l'image du produit est propre au mobile).
  photoTitle: "Photographie du champ / de la culture",
  photoHelperCreate:
    "Format JPG, PNG ou WebP. Max 5 Mo. Sans photo choisie, l'image du produit est reprise ; si le produit n'en a aucune, la production ne peut pas être enregistrée.",
  photoHelperEdit: "Format JPG, PNG ou WebP. Max 5 Mo. Sans nouvelle photo, la photographie actuelle est conservée.",
  submitCreate: "Créer la production",
  submitEdit: "Enregistrer les modifications",
  submitting: "Enregistrement...",
  created: "Production créée",
  createdDescription: "Production créée avec succès.",
  saved: "Modifications enregistrées",
  savedDescription: "Production mise à jour.",
  failed: "Erreur d'enregistrement",
  // Sortie sans enregistrer (useUnsavedChangesGuard du Web, employé par ce formulaire).
  leaveTitle: "Quitter sans enregistrer ?",
  leaveText:
    "Les modifications de ce formulaire n'ont pas été enregistrées. Si vous quittez cette page, elles seront perdues.",
  leaveConfirm: "Quitter sans enregistrer",
  leaveCancel: "Continuer la saisie",
} as const;

export const PRODUCTION_ERRORS = {
  productRequired: "Veuillez sélectionner un produit cultivé par votre exploitation.",
  titleTooShort: "Le titre de la production doit comporter au moins 3 caractères.",
  quantityInvalid: "La quantité planifiée doit être un nombre strictement positif.",
  locationRequired: "Veuillez renseigner la localisation ou le site de l'exploitation.",
  locationRequiredEdit: "Veuillez renseigner la localisation.",
} as const;

/** Libellé d'une unité de production (liste du Web), sinon la valeur enregistrée. */
export const productionUnitLabel = unitOptionLabel;

/**
 * Options d'unité : celles du Web, plus la valeur actuelle si elle n'en fait pas partie (ancienne
 * saisie comme « sac 50kg », unité libre) : jamais remplacée en silence.
 */
export const productionUnitOptions = unitOptionsWithCurrent;

/** Libellé d'un produit dans le formulaire : « Dénomination (Produit) » ou nom du produit. */
export function productOptionLabel(option: Pick<ProductionProductOption, "name" | "customName">): string {
  return option.customName ? `${option.customName} (${option.name})` : option.name;
}

/** Valeurs initiales d'une nouvelle production (ProductionForm). */
export function defaultProductionValues(product: ProductionProductOption | undefined): { title: string; unit: string } {
  return {
    title: product ? `Production de ${product.customName || product.name}` : "",
    unit: product?.unit || product?.defaultUnit || "tonne",
  };
}

export interface ProductionFilters {
  search: string;
  status: "all" | ProductionStatus;
  /** "all" ou identifiant du produit du référentiel (products.id), comme sur le Web. */
  productId: string;
  quick: ProductionQuickFilter;
}

export const NO_PRODUCTION_FILTERS: ProductionFilters = { search: "", status: "all", productId: "all", quick: "all" };

/** Filtre combiné de CompanyProductionsView. */
export function productionMatches(p: CompanyProductionItem, filters: ProductionFilters): boolean {
  const q = filters.search.trim().toLowerCase();
  const matchesSearch =
    !q ||
    p.title.toLowerCase().includes(q) ||
    p.productName.toLowerCase().includes(q) ||
    (p.companyProductName ?? "").toLowerCase().includes(q) ||
    p.locationName.toLowerCase().includes(q) ||
    (p.description ?? "").toLowerCase().includes(q);
  const matchesStatus = filters.status === "all" || p.status === filters.status;
  const matchesProduct = filters.productId === "all" || p.productId === filters.productId;
  const matchesQuick =
    filters.quick === "growing"
      ? p.status === "growing"
      : filters.quick === "harvested"
        ? p.status === "harvested"
        : filters.quick === "with_campaign"
          ? p.hasActiveCampaign
          : true;
  return matchesSearch && matchesStatus && matchesProduct && matchesQuick;
}

export function productionStats(items: readonly CompanyProductionItem[]): {
  total: number;
  growing: number;
  harvested: number;
  withCampaign: number;
} {
  return {
    total: items.length,
    growing: items.filter((p) => p.status === "growing").length,
    harvested: items.filter((p) => p.status === "harvested").length,
    withCampaign: items.filter((p) => p.hasActiveCampaign).length,
  };
}

/** Une campagne ne peut être créée que sur une production récoltée (createCampaignAction). */
export function canLaunchCampaign(p: Pick<CompanyProductionItem, "status">): boolean {
  return p.status === "harvested";
}

/** « Prête pour commercialisation » : récoltée et sans campagne active (ProductionCard). */
export function readyForSale(p: Pick<CompanyProductionItem, "status" | "hasActiveCampaign">): boolean {
  return p.status === "harvested" && !p.hasActiveCampaign;
}

/** Verrous d'une production existante (ProductionForm et ProductionDetailView). */
export function productionLocks(p: Pick<CompanyProductionItem, "hasEngagingCampaign" | "hasUnitCommitments" | "isPublic">): {
  status: boolean;
  unit: boolean;
  visibility: boolean;
} {
  return {
    status: p.hasEngagingCampaign,
    unit: p.hasUnitCommitments,
    visibility: p.hasEngagingCampaign && p.isPublic,
  };
}

/** Semis et récolte affichés (formatSeasonalPeriod du Web). */
export function productionSeason(p: Pick<
  CompanyProductionItem,
  "plantingStartMonth" | "plantingEndMonth" | "harvestStartMonth" | "harvestEndMonth"
>): { planting: string | null; harvest: string | null } {
  return {
    planting: formatSeasonalPeriod(p.plantingStartMonth, p.plantingEndMonth),
    harvest: formatSeasonalPeriod(p.harvestStartMonth, p.harvestEndMonth),
  };
}

// ─── Saisie et contrôles (createProductionAction, updateProductionAction) ─────

export interface ProductionInput {
  companyProductId: string;
  title: string;
  description: string | null;
  expectedQuantity: number;
  unit: string;
  plantingStartMonth: number | null;
  plantingEndMonth: number | null;
  harvestStartMonth: number | null;
  harvestEndMonth: number | null;
  locationName: string;
  status: ProductionStatus;
  isPublic: boolean;
  /** Photo du champ ou de la culture (facultative) : remplace l'image actuelle ou celle du produit. */
  photo?: PhotoFile | null;
}

export interface ProductionForm {
  companyProductId: string;
  title: string;
  description: string;
  quantityText: string;
  unit: string;
  plantingStartMonth: string;
  plantingEndMonth: string;
  harvestStartMonth: string;
  harvestEndMonth: string;
  locationName: string;
  status: ProductionStatus;
  isPublic: boolean;
}

export type ProductionField = "companyProductId" | "title" | "quantity" | "locationName";
export type ProductionErrors = Partial<Record<ProductionField, string>>;

/** Nombre saisi au format français (virgule ou point décimal, espaces ignorés) ; NaN si illisible. */
export function parseProductionNumber(text: string): number {
  const normalized = text.replace(/[\s  ]/g, "").replace(",", ".");
  if (!/^\d+(\.\d+)?$/.test(normalized)) return Number.NaN;
  return Number(normalized);
}

/** Mois saisi : 1 à 12, sinon null (parseMonth du Web). */
export function parseMonth(raw: string): number | null {
  if (!raw || raw.trim() === "") return null;
  const n = Number.parseInt(raw, 10);
  return Number.isNaN(n) || n < 1 || n > 12 ? null : n;
}

/**
 * Contrôles de createProductionAction (et updateProductionAction, `editing`) dans l'ordre du Web.
 * Toutes les erreurs sont rendues à la fois pour les afficher sous les champs.
 */
export function validateProduction(
  form: ProductionForm,
  editing = false
): { ok: true; value: ProductionInput } | { ok: false; errors: ProductionErrors } {
  const errors: ProductionErrors = {};
  if (!editing && !form.companyProductId) errors.companyProductId = PRODUCTION_ERRORS.productRequired;
  const title = form.title.trim();
  if (title.length < 3) errors.title = PRODUCTION_ERRORS.titleTooShort;
  const quantity = parseProductionNumber(form.quantityText);
  if (Number.isNaN(quantity) || quantity <= 0) errors.quantity = PRODUCTION_ERRORS.quantityInvalid;
  const location = form.locationName.trim();
  if (location.length < 2) {
    errors.locationName = editing ? PRODUCTION_ERRORS.locationRequiredEdit : PRODUCTION_ERRORS.locationRequired;
  }
  if (Object.keys(errors).length > 0) return { ok: false, errors };
  return {
    ok: true,
    value: {
      companyProductId: form.companyProductId,
      title,
      description: form.description.trim() || null,
      expectedQuantity: quantity,
      unit: form.unit.trim() || "tonne",
      plantingStartMonth: parseMonth(form.plantingStartMonth),
      plantingEndMonth: parseMonth(form.plantingEndMonth),
      harvestStartMonth: parseMonth(form.harvestStartMonth),
      harvestEndMonth: parseMonth(form.harvestEndMonth),
      locationName: location,
      status: form.status,
      isPublic: form.isPublic,
    },
  };
}

/** Formulaire prérempli depuis une production existante. */
export function productionToForm(p: CompanyProductionItem): ProductionForm {
  const month = (m: number | null) => (m ? String(m) : "");
  return {
    companyProductId: p.companyProductId ?? "",
    title: p.title,
    description: p.description ?? "",
    quantityText: String(p.expectedQuantity).replace(".", ","),
    unit: p.unit,
    plantingStartMonth: month(p.plantingStartMonth),
    plantingEndMonth: month(p.plantingEndMonth),
    harvestStartMonth: month(p.harvestStartMonth),
    harvestEndMonth: month(p.harvestEndMonth),
    locationName: p.locationName,
    status: p.status,
    isPublic: p.isPublic,
  };
}

// ─── Analyse des demandes (getProductionDemandsAnalysis du Web) ───────────────

export interface AnalysisDemand {
  provinceId: string | null;
  provinceName: string | null;
  quantity: number;
  unit: string | null;
}

/**
 * Demandes actives liées à la production, regroupées par province, quantités ventilées par unité
 * (BR-FIN-04, C-5). Tri : quantité décroissante quand une seule unité est en jeu, sinon nombre de
 * demandes décroissant puis nom. Même logique que buildDemandAnalysisByUnit du Web
 * (src/lib/utils/unitSeries.ts), qui additionnait les unités avant la mission corrective B1
 * du 2026-11-29 ; comparées par tests/company-productions.test.mjs.
 */
export function buildDemandAnalysis(demands: readonly AnalysisDemand[]): ProductionDemandAnalysis {
  const byProvince = new Map<string, { name: string; items: AnalysisDemand[] }>();
  for (const d of demands) {
    const key = d.provinceId ?? "";
    const entry = byProvince.get(key) ?? { name: d.provinceName || PRODUCTION_DETAIL_TEXTS.provinceFallback, items: [] };
    entry.items.push(d);
    byProvince.set(key, entry);
  }
  const quantities = groupQuantitiesByUnit(demands, (d) => d.quantity, (d) => d.unit);
  const singleUnit = quantities.length === 1;
  const regions: DemandRegion[] = Array.from(byProvince.entries())
    .map(([provinceId, { name, items }]) => ({
      provinceId,
      provinceName: name,
      demandsCount: items.length,
      quantities: groupQuantitiesByUnit(items, (d) => d.quantity, (d) => d.unit),
    }))
    .sort((a, b) =>
      singleUnit
        ? (b.quantities[0]?.total ?? 0) - (a.quantities[0]?.total ?? 0)
        : b.demandsCount - a.demandsCount || a.provinceName.localeCompare(b.provinceName, "fr", { sensitivity: "base" })
    );
  return { totalDemands: demands.length, quantities, regions };
}

/**
 * Part (en %) d'une province dans la quantité totale demandée (calcul du Web), seulement quand une
 * seule unité est en jeu ; null sinon (aucune part calculée entre unités différentes).
 */
export function regionShare(region: Pick<DemandRegion, "quantities">, analysis: Pick<ProductionDemandAnalysis, "quantities">): number | null {
  const total = analysis.quantities.length === 1 ? (analysis.quantities[0]?.total ?? 0) : null;
  if (total === null || region.quantities.length !== 1) return null;
  const value = region.quantities[0]?.total ?? 0;
  return total > 0 ? Math.round((value / total) * 100) : 0;
}
