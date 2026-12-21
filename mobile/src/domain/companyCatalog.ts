/**
 * Catalogue produits de la Société (lot M6.2, S-02 du guide) : produits du référentiel national
 * associés à la société ou produits personnalisés privés, dénomination propre, unité, description,
 * archivage (désactivation), réactivation et retrait.
 *
 * Modèles côté Web (non modifiés) : CompanyProductsView, CompanyProductCard, AddProductDrawer,
 * EditProductDrawer, src/lib/queries/products.ts (getCatalogProducts, getCompanyProducts) et
 * src/lib/actions/products.ts. Textes repris du Web, sauf mention contraire.
 *
 * Non repris : les notes internes (table privée company_product_private_notes, migration 035 de
 * l'ADR-076, appliquée le 2026-12-10 : le mobile ne les lit ni ne les écrit) et la photo propre (aucune
 * dépendance de sélection d'image installée). Le serveur reste l'autorité : un produit déjà actif,
 * un produit rattaché à des productions ou une session absente sont refusés par lui.
 *
 * Module pur, testé par tests/company-catalog.test.mjs.
 */
import { groupQuantitiesByUnit, type UnitTotal } from "./marketDemands";
import type { PhotoFile } from "./photo";
import { DEFAULT_UNIT, UNIT_OPTIONS, unitOptionLabel, unitOptionsWithCurrent, type UnitOption } from "./units";

/** Référence du référentiel national (products, is_global = true, is_active = true). */
export interface CatalogReference {
  id: string;
  name: string;
  category: string;
  description: string | null;
  defaultUnit: string;
  imageUrl: string | null;
}

/** Produit configuré par la société (company_products et son produit). */
export interface CompanyProductItem {
  id: string;
  productId: string;
  /** Dénomination propre à la société. */
  customName: string | null;
  description: string | null;
  /** Photo propre à la société (affichée si elle existe ; envoyée depuis le mobile depuis le 2026-12-19). */
  imageUrl: string | null;
  unit: string | null;
  isActive: boolean;
  product: {
    id: string;
    name: string;
    category: string;
    defaultUnit: string;
    imageUrl: string | null;
    /** Faux : produit personnalisé privé de la société. */
    isGlobal: boolean;
  };
  productionsCount: number;
  /** C-5 : volume déclaré des productions, une ligne par unité de production, jamais additionné entre unités. */
  declaredVolumeByUnit: UnitTotal[];
}

/**
 * Unités proposées par AddProductDrawer et EditProductDrawer (valeurs enregistrées telles quelles) :
 * liste unique partagée avec les productions et les demandes (mission corrective B3, ./units).
 */
export const PRODUCT_UNIT_OPTIONS: readonly UnitOption[] = UNIT_OPTIONS;

/** Unité par défaut des actions du Web quand aucune n'est transmise. */
export const DEFAULT_PRODUCT_UNIT = DEFAULT_UNIT;

/** Catégorie proposée par le Web quand le référentiel n'en fournit aucune. */
export const FALLBACK_CATEGORY = "Autres productions agricoles";

export const CATALOG_TEXTS = {
  title: "Catalogue produits",
  description: (companyName: string) =>
    `Configurez les produits et variétés cultivés par ${companyName}. Ce catalogue sert de base obligatoire pour déclarer vos parcelles et publier vos campagnes.`,
  companyFallback: "votre société",
  activeBadge: (count: number) => `${count} active${count > 1 ? "s" : ""}`,
  addAction: "Associer un produit",
  statLinked: "Productions Liées",
  statLinkedHint: "Cycle(s) cultural(aux) rattaché(s)",
  statVolume: "Volume Total Déclaré",
  statVolumeHintMany: "Quantités cumulées par unité, sans conversion",
  statVolumeHintOne: "Quantités cumulées des productions",
  emptyTitle: "Votre société n'a configuré aucun produit",
  emptyDescription:
    "Associez vos premiers produits depuis le référentiel national commun ou créez une référence personnalisée. Vos produits configurés serviront de point de départ obligatoire pour déclarer vos récoltes (Phase S4) et publier vos campagnes.",
  emptyAction: "Associer mon premier produit",
  // Le Web cherche aussi dans les notes internes, que le mobile ne lit pas (migration 035).
  searchPlaceholder: "Rechercher par produit, variété, catégorie ou unité",
  filterCategory: "Catégorie",
  allCategories: "Toutes les catégories",
  segmentAll: "Tous",
  segmentActive: "Actifs",
  segmentInactive: "Archivés",
  activeHint: "Actifs : utilisables pour déclarer une production",
  noResultTitle: "Aucun produit ne correspond à vos filtres",
  noResultDescription:
    "Essayez de modifier votre mot-clé de recherche ou réinitialisez les critères de catégorie et de statut.",
  resetFilters: "Réinitialiser les filtres",
  // Carte (CompanyProductCard)
  catalogRef: "Réf. catalogue :",
  active: "Actif",
  inactive: "Archivé",
  ownPhoto: "Photo propre",
  privateProduct: "Produit privé",
  unit: "Unité",
  productions: "Productions",
  cycles: (count: number) => `${count} cycle${count > 1 ? "s" : ""}`,
  declaredVolume: "Volume déclaré cumulé :",
  noCycle: "Aucun cycle cultural rattaché",
  readyForProduction: "Prêt pour une production",
  edit: "Modifier",
  archive: "Archiver",
  reactivate: "Réactiver",
  remove: "Supprimer",
  // Retrait (ConfirmDialog de CompanyProductsView)
  deleteTitle: "Retirer ce produit de votre société ?",
  deleteDescription: (name: string, productionsCount: number) =>
    productionsCount > 0
      ? `Attention : « ${name} » est rattaché à ${productionsCount} cycle(s) cultural(aux). Sa suppression physique sera bloquée par le système pour protéger votre historique agronomique. Nous vous recommandons de l'archiver.`
      : `Êtes-vous certain de vouloir supprimer « ${name} » du catalogue de votre société ? Cette action ne supprime jamais le produit officiel du catalogue commun.`,
  deleteConfirm: "Supprimer",
  // Toasts de CompanyProductsView (titre de l'avis sur le mobile ; message du serveur en description).
  deletedTitle: (name: string) => `« ${name} » a été retiré de votre société.`,
  deleteFailed: "Impossible de supprimer ce produit.",
  toggledTitle: (name: string, nowActive: boolean) =>
    nowActive ? `« ${name} » a été réactivé dans votre société.` : `« ${name} » a été archivé.`,
  statusFailed: "Impossible de mettre à jour le statut du produit.",
  // Photo et notes internes : non disponibles sur le mobile (texte propre au mobile).
  unavailableTitle: "Notes internes",
  unavailableDescription:
    "Les notes internes de votre équipe se consultent et se modifient depuis Radiza Web ; l'application mobile ne les lit ni ne les modifie.",
  // Photo propre (textes du Web, EditProductDrawer).
  photoCustom: "Photo propre à votre société",
  photoDefault: "L'image du catalogue commun s'applique tant qu'aucune photo propre n'est téléversée.",
  photoRemove: "Rétablir visuel catalogue",
} as const;

/** Textes de l'ajout (AddProductDrawer). */
export const ADD_PRODUCT_TEXTS = {
  title: "Ajouter un produit à votre société",
  stepSearch: "Étape 1 sur 2 : Recherchez et sélectionnez le produit dans le référentiel officiel.",
  stepConfigure: "Étape 2 sur 2 : Personnalisez l'unité de mesure, votre dénomination et votre photo.",
  configureTitle: (name: string) => `Configurer : ${name}`,
  customTitle: "Créer un produit personnalisé privé",
  // Photo (textes du Web, AddProductDrawer et EditProductDrawer).
  photo: "Photo personnalisée de votre société",
  photoHelper: "Cette photo est propre à votre société et n'écrase JAMAIS l'image officielle du catalogue commun.",
  customHint: "Ce produit sera strictement privé et utilisable uniquement par votre société.",
  searchPlaceholder: "Rechercher par nom (ex: Maïs, Tomate, Manioc, Haricot...)",
  allCategories: (count: number) => `Toutes (${count})`,
  defaultUnit: "Unité par défaut :",
  referencesCount: (count: number) => `${count} références administrées disponibles.`,
  noReference: "Aucun produit correspondant dans le catalogue officiel",
  noReferenceHint:
    "Le produit que vous cultivez ne figure pas encore au référentiel centralisé ? Vous pouvez créer un produit personnalisé privé pour votre société.",
  customAction: "Produit personnalisé privé →",
  customActionLong: "Créer un produit personnalisé privé",
  customName: "Dénomination spécifique à votre société",
  customNameHelper:
    "Nom commercial ou appellation locale qui distinguera vos récoltes (ex: Maïs doux de Bandundu, Variété F1...).",
  customNamePlaceholder: (name: string) => `Ex: ${name} de la Vallée`,
  unit: "Unité de mesure principale de la société",
  unitHelper: "Unité de base pour le suivi des stocks et la commercialisation de ce produit.",
  description: "Description propre à votre production",
  descriptionHelper: "Précisez les qualités gustatives, le calibre, le terroir ou les spécifications de tri.",
  descriptionPlaceholder: "Qualités agronomiques, calibre, sol de culture...",
  backToCatalog: "Retour au catalogue",
  submitAssociate: "Enregistrer dans ma société",
  submitting: "Enregistrement...",
  privateTitle: "Produit personnalisé strictement privé",
  privateText:
    "Ce produit sera utilisable exclusivement par votre société pour déclarer vos cycles de productions et publier vos campagnes. Il n'apparaîtra pas dans le catalogue commun partagé.",
  name: "Nom du produit personnalisé",
  nameHelper: "Ex: Arachide rouge de Bandundu, Soja local bio...",
  namePlaceholder: "Ex: Arachide rouge de Bandundu",
  category: "Catégorie agronomique",
  defaultUnitField: "Unité de mesure par défaut",
  companyName: "Dénomination spécifique de la société (optionnelle)",
  companyNameHelper: "Appellation commerciale propre si différente du nom général.",
  companyNamePlaceholder: "Dénomination commerciale propre...",
  generalDescription: "Description générale (optionnelle)",
  generalDescriptionHelper: "Caractéristiques, qualité gustative ou particularités de culture.",
  generalDescriptionPlaceholder: "Description du produit et de ses caractéristiques...",
  backToSearch: "Retour à la recherche",
  submitCustom: "Créer et ajouter à ma société",
  submittingCustom: "Création en cours...",
  successAssociate: "Produit associé à votre société avec succès.",
  successCustom: "Produit personnalisé enregistré avec succès.",
  failedTitle: "Action impossible",
  catalogUnavailable: "Catalogue général indisponible",
} as const;

/** Textes de la modification (EditProductDrawer). */
export const EDIT_PRODUCT_TEXTS = {
  title: "Modifier la configuration du produit",
  reference: "Référence officielle administrée",
  catalogUnit: (unit: string) => `Unité catalogue : ${unit}`,
  linked: (count: number) =>
    `${count} cycle${count > 1 ? "s" : ""} cultural${count > 1 ? "aux" : ""} rattaché${count > 1 ? "s" : ""}`,
  linkedVolume: (volume: string) => `Volume total déclaré cumulé : ${volume}.`,
  noProduction: "Aucune production rattachée pour l'instant. Vous pourrez déclarer des récoltes ultérieurement.",
  customNameHelper:
    "Nom commercial ou appellation locale propre à votre société (ex: Maïs de Matadi, Pastèque de la Vallée...).",
  unitHelper: "Unité de référence retenue pour vos déclarations de récoltes et campagnes.",
  descriptionHelper: "Précisions sur vos critères de tri, qualités organoleptiques, calibre ou terroir.",
  descriptionPlaceholder: "Précisions sur vos critères de tri, calibre, goût...",
  submit: "Enregistrer",
  submitting: "Enregistrement...",
  success: "Fiche produit mise à jour avec succès.",
} as const;

/** Nom affiché d'un produit de la société : dénomination propre, sinon nom du référentiel. */
export function productDisplayName(item: Pick<CompanyProductItem, "customName" | "product">): string {
  return item.customName?.trim() || item.product.name;
}

/** Libellé d'une unité de produit (liste du Web), sinon la valeur enregistrée. */
export const productUnitLabel = unitOptionLabel;

/** Options d'unité : celles du Web, plus la valeur actuelle si elle n'en fait pas partie (jamais remplacée en silence). */
export const productUnitOptions = unitOptionsWithCurrent;

export type ProductStatusFilter = "all" | "active" | "inactive";

export interface ProductFilters {
  search: string;
  /** "all" ou nom de catégorie. */
  category: string;
  status: ProductStatusFilter;
}

export const NO_PRODUCT_FILTERS: ProductFilters = { search: "", category: "all", status: "all" };

/** Filtre combiné de CompanyProductsView (sans les notes internes, non lues). */
export function productMatches(item: CompanyProductItem, filters: ProductFilters): boolean {
  const q = filters.search.trim().toLowerCase();
  const matchesQuery =
    !q ||
    item.product.name.toLowerCase().includes(q) ||
    (item.customName ?? "").toLowerCase().includes(q) ||
    item.product.category.toLowerCase().includes(q) ||
    (item.description ?? "").toLowerCase().includes(q) ||
    (item.unit ?? "").toLowerCase().includes(q);
  const matchesCategory = filters.category === "all" || item.product.category === filters.category;
  const matchesStatus =
    filters.status === "all" ||
    (filters.status === "active" && item.isActive) ||
    (filters.status === "inactive" && !item.isActive);
  return matchesQuery && matchesCategory && matchesStatus;
}

/** Catégories distinctes, triées. */
export function productCategories(items: readonly { product: { category: string } }[]): string[] {
  return Array.from(new Set(items.map((i) => i.product.category).filter(Boolean))).sort((a, b) =>
    a.localeCompare(b, "fr", { sensitivity: "base" })
  );
}

export interface ProductStats {
  total: number;
  active: number;
  inactive: number;
  productionsCount: number;
  /** Volumes regroupés par unité entre produits, jamais additionnés entre unités ni convertis. */
  volumeByUnit: UnitTotal[];
}

export function productStats(items: readonly CompanyProductItem[]): ProductStats {
  const active = items.filter((i) => i.isActive).length;
  return {
    total: items.length,
    active,
    inactive: items.length - active,
    productionsCount: items.reduce((sum, i) => sum + (i.productionsCount || 0), 0),
    volumeByUnit: groupQuantitiesByUnit(
      items.flatMap((i) => i.declaredVolumeByUnit.filter((u) => u.total !== 0)),
      (u) => u.total,
      (u) => u.unitLabel
    ),
  };
}

/** Recherche dans le référentiel (AddProductDrawer) : nom, catégorie, description ; catégorie choisie. */
export function catalogMatches(reference: CatalogReference, search: string, category: string): boolean {
  const q = search.trim().toLowerCase();
  const matchesSearch =
    !q ||
    reference.name.toLowerCase().includes(q) ||
    reference.category.toLowerCase().includes(q) ||
    (reference.description ?? "").toLowerCase().includes(q);
  return matchesSearch && (category === "all" || reference.category === category);
}

// ─── Saisies et contrôles (repris des actions du Web) ─────────────────────────

export interface AssociateProductInput {
  productId: string;
  customName: string | null;
  description: string | null;
  unit: string;
  /** Photo propre à la société (facultative), choisie sur le téléphone. */
  photo?: PhotoFile | null;
}

export interface CustomProductInput {
  name: string;
  category: string;
  defaultUnit: string;
  productDescription: string | null;
  customName: string | null;
  companyDescription: string | null;
  /** Image du produit (facultative). */
  photo?: PhotoFile | null;
}

export interface UpdateCompanyProductInput {
  companyProductId: string;
  customName: string | null;
  description: string | null;
  unit: string;
  /** Nouvelle photo propre (facultative) ; l'emporte sur `removePhoto`. */
  photo?: PhotoFile | null;
  /** Retirer la photo propre (l'image du référentiel s'affiche alors). */
  removePhoto?: boolean;
}

export const CATALOG_ERRORS = {
  productRequired: "Veuillez sélectionner un produit dans le catalogue.",
  nameTooShort: "Le nom du produit doit comporter au moins 2 caractères.",
  categoryRequired: "Veuillez spécifier la catégorie agronomique du produit.",
  idMissing: "Identifiant du produit manquant.",
} as const;

const optional = (value: string): string | null => value.trim() || null;

export type CatalogCheck<T> = { ok: true; value: T } | { ok: false; error: string };

/** associateCatalogProductAction : produit choisi obligatoire, unité « tonne » par défaut. */
export function buildAssociateInput(form: {
  productId: string;
  customName: string;
  description: string;
  unit: string;
}): CatalogCheck<AssociateProductInput> {
  if (!form.productId) return { ok: false, error: CATALOG_ERRORS.productRequired };
  return {
    ok: true,
    value: {
      productId: form.productId,
      customName: optional(form.customName),
      description: optional(form.description),
      unit: form.unit.trim() || DEFAULT_PRODUCT_UNIT,
    },
  };
}

/** createAndAssociateProductAction : nom d'au moins 2 caractères, catégorie obligatoire. */
export function buildCustomProductInput(form: {
  name: string;
  category: string;
  defaultUnit: string;
  productDescription: string;
  customName: string;
  companyDescription: string;
}): CatalogCheck<CustomProductInput> {
  const name = form.name.trim();
  if (name.length < 2) return { ok: false, error: CATALOG_ERRORS.nameTooShort };
  const category = form.category.trim();
  if (!category) return { ok: false, error: CATALOG_ERRORS.categoryRequired };
  return {
    ok: true,
    value: {
      name,
      category,
      defaultUnit: form.defaultUnit.trim() || DEFAULT_PRODUCT_UNIT,
      productDescription: optional(form.productDescription),
      customName: optional(form.customName),
      companyDescription: optional(form.companyDescription),
    },
  };
}

/** updateCompanyProductAction : identifiant obligatoire, unité « tonne » par défaut. */
export function buildUpdateProductInput(form: {
  companyProductId: string;
  customName: string;
  description: string;
  unit: string;
}): CatalogCheck<UpdateCompanyProductInput> {
  if (!form.companyProductId) return { ok: false, error: CATALOG_ERRORS.idMissing };
  return {
    ok: true,
    value: {
      companyProductId: form.companyProductId,
      customName: optional(form.customName),
      description: optional(form.description),
      unit: form.unit.trim() || DEFAULT_PRODUCT_UNIT,
    },
  };
}

/** Message de succès de la bascule (toggleCompanyProductStatusAction), si le serveur n'en donne pas. */
export function toggleSuccessMessage(nowActive: boolean): string {
  return nowActive ? "Produit réactivé dans votre exploitation." : "Produit archivé (désactivé).";
}
