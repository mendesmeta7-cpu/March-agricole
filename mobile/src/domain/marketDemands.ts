/**
 * Demandes du marché vues par la Société (lot M6.1) : demandes générales et ciblées, analyse
 * territoriale, refus et propositions.
 *
 * Sources du Web (non modifiées) : src/app/dashboard/company/demands/page.tsx et [id]/page.tsx
 * (lectures), src/lib/queries/demands.ts (getCompanyGeneralDemands, getDemandById,
 * getAggregatedMarketDemands), src/components/demands/MarketDemandsAnalysisView.tsx,
 * CompanyDemandDetailView.tsx et CompanyDemandProposalModal.tsx (libellés et règles d'affichage),
 * src/lib/utils/unitSeries.ts (totaux par unité).
 *
 * Règle 3 : une demande n'est pas une commande (BR-DEM-03). Une proposition lie la demande à une
 * production réelle de la société ; aucun stock n'est réservé avant qu'un revendeur la commande.
 * Le serveur refait tous les contrôles (production de la société, même produit, demande ouverte,
 * proposition non convertie) et reste seul juge.
 *
 * Module pur (imports de types seulement) : testé par tests/market-demands.test.mjs.
 */
import type { DemandType, ProposalStatus } from "./demands";
import type { DemandStatus } from "./status";

// ─── Forme des données ────────────────────────────────────────────────────────

/** Réponse de la société connectée à une demande (une seule par société et par demande). */
export interface CompanyDemandResponse {
  id: string;
  status: ProposalStatus;
  proposedQuantity: number;
  /** Unité de la production proposée ; absente : celle de la demande. */
  unit: string | null;
  unitPrice: number;
  currency: string;
  message: string | null;
  productionTitle: string | null;
  createdAt: string;
  /** MP-1 (D-12) : date de livraison estimée, AAAA-MM-JJ, facultative. */
  estimatedDeliveryDate?: string | null;
}

/** Demande lue par la société (getCompanyGeneralDemands du Web : générales, ou ciblant la société). */
export interface MarketDemand {
  id: string;
  type: DemandType;
  status: DemandStatus;
  productId: string;
  productName: string;
  productCategory: string | null;
  productImageUrl: string | null;
  quantity: number;
  unit: string;
  countryName: string | null;
  provinceId: string;
  provinceName: string;
  city: string | null;
  /** Dates seules (AAAA-MM-JJ) ou absentes. */
  periodStart: string | null;
  periodEnd: string | null;
  notes: string | null;
  createdAt: string;
  /** Société ciblée par le revendeur, si la demande en cible une. */
  targetCompanyName: string | null;
  /** Réponse déjà enregistrée par la société connectée, s'il y en a une. */
  myResponse: CompanyDemandResponse | null;
}

/** Production de la société pouvant porter une proposition (statuts `growing` et `harvested`, comme le Web). */
export interface ProposalProduction {
  id: string;
  title: string;
  expectedQuantity: number;
  unit: string;
  status: string;
  productId: string;
}

/** Ligne de l'analyse territoriale (vue v_market_demands_aggregated, anonymisée). */
export interface MarketAggregate {
  productId: string;
  productName: string;
  productCategory: string;
  provinceId: string;
  provinceName: string;
  unit: string;
  demandsCount: number;
  totalQuantity: number;
}

/**
 * Page « Demandes du marché » : les demandes sont la lecture principale (son échec rend la page
 * indisponible) ; chaque lecture secondaire vaut `null` si elle a échoué, jamais une liste vide
 * (Lot 2C du Web).
 */
export interface MarketDemandsOverview {
  companyName: string | null;
  demands: MarketDemand[];
  aggregates: MarketAggregate[] | null;
  catalog: { id: string; name: string }[] | null;
  provinces: { id: string; name: string }[] | null;
  productions: ProposalProduction[] | null;
}

/** Revendeur auteur de la demande (dénomination, typologie, ville), tel que la page du Web le lit. */
export interface DemandReseller {
  businessName: string | null;
  resellerType: string | null;
  city: string | null;
}

/**
 * Fiche d'une demande pour la société (page [id] du Web). `productions` : `null` si illisibles ;
 * `proposalUnavailable` : la réponse existante n'a pas pu être vérifiée, la proposition est bloquée.
 */
export interface MarketDemandDetail {
  companyName: string | null;
  demand: MarketDemand;
  reseller: DemandReseller | null;
  productions: ProposalProduction[] | null;
  proposalUnavailable: boolean;
  /** Date du jour de la société dans le fuseau de sa province (company_local_today) ; null : inconnue. */
  companyToday?: string | null;
}

/** Proposition envoyée au serveur (createDemandProposalAction du Web). */
export interface ProposalInput {
  demandId: string;
  productionId: string;
  proposedQuantity: number;
  unitPrice: number;
  currency: "CDF" | "USD";
  message: string | null;
  /** MP-1 (D-12) : AAAA-MM-JJ ou null ; jamais antérieure à la date du jour de la société. */
  estimatedDeliveryDate?: string | null;
}

// ─── Recherche et filtres (MarketDemandsAnalysisView) ─────────────────────────

export const ALL = "all";

export interface MarketFilters {
  productId: string;
  provinceId: string;
}

export const NO_MARKET_FILTERS: MarketFilters = { productId: ALL, provinceId: ALL };

const lower = (value: string | null | undefined) => (value ?? "").toLowerCase();

/** Recherche du Web sur une demande : produit, province, ville, notes. */
export function marketDemandMatches(demand: MarketDemand, query: string, filters: MarketFilters): boolean {
  const q = query.trim().toLowerCase();
  const matchesSearch =
    !q ||
    lower(demand.productName).includes(q) ||
    lower(demand.provinceName).includes(q) ||
    lower(demand.city).includes(q) ||
    lower(demand.notes).includes(q);
  return (
    matchesSearch &&
    (filters.productId === ALL || demand.productId === filters.productId) &&
    (filters.provinceId === ALL || demand.provinceId === filters.provinceId)
  );
}

/** Recherche du Web sur une ligne agrégée : produit, province, catégorie. */
export function aggregateMatches(item: MarketAggregate, query: string, filters: MarketFilters): boolean {
  const q = query.trim().toLowerCase();
  const matchesSearch =
    !q ||
    lower(item.productName).includes(q) ||
    lower(item.provinceName).includes(q) ||
    lower(item.productCategory).includes(q);
  return (
    matchesSearch &&
    (filters.productId === ALL || item.productId === filters.productId) &&
    (filters.provinceId === ALL || item.provinceId === filters.provinceId)
  );
}

/** Nombre de critères actifs, recherche comprise (pastille « Filtres » du Web). */
export function activeMarketFiltersCount(filters: MarketFilters, query: string): number {
  return [filters.productId !== ALL, filters.provinceId !== ALL, query.trim() !== ""].filter(Boolean).length;
}

/**
 * Demandes affichées à la société (mission corrective A2, 2026-11-29) : celles qu'elle a refusées
 * sont exclues à chaque lecture, comme le fait le Web (excludeDemandsRefusedByCompany dans
 * getCompanyGeneralDemands), et celles refusées pendant la visite (`hidden`) dès la réponse du
 * serveur, avant la relecture. Le refus lui-même n'est jamais supposé côté interface.
 */
export function visibleMarketDemands<T extends Pick<MarketDemand, "id" | "myResponse">>(
  demands: readonly T[],
  hidden: ReadonlySet<string> = new Set()
): T[] {
  return demands.filter((d) => d.myResponse?.status !== "refused" && !hidden.has(d.id));
}

/** « 3 demandes en attente de réponse », ou « 1 résultat sur 3 » quand un filtre réduit la liste. */
export function demandsCountLabel(filtered: number, total: number): string {
  if (filtered === total) return `${total} demande${total > 1 ? "s" : ""} en attente de réponse`;
  return `${filtered} résultat${filtered > 1 ? "s" : ""} sur ${total}`;
}

// ─── Indicateurs (BR-FIN-04 : un total par unité, jamais d'addition entre unités) ─

export interface UnitTotal {
  /** Clé normalisée (espaces retirés aux extrémités, minuscules). */
  unitKey: string;
  /** Libellé d'origine (premier rencontré). */
  unitLabel: string;
  total: number;
  count: number;
}

/** Libellé d'une unité absente (unitSeries.ts du Web) : jamais remplacée par une valeur supposée. */
export const UNKNOWN_UNIT_LABEL = "unité non précisée";

/**
 * Copie de groupQuantitiesByUnit (unitSeries.ts du Web) : regroupe par unité normalisée, arrondit
 * au millième, trie par nombre d'éléments décroissant puis par libellé.
 */
export function groupQuantitiesByUnit<T>(
  items: readonly T[],
  getQuantity: (item: T) => number | null | undefined,
  getUnit: (item: T) => string | null | undefined
): UnitTotal[] {
  const map = new Map<string, UnitTotal>();
  for (const item of items) {
    const raw = getQuantity(item);
    if (raw === null || raw === undefined) continue;
    const quantity = Number(raw);
    if (!Number.isFinite(quantity)) continue;
    const unit = getUnit(item);
    const unitKey = (unit ?? "").trim().toLowerCase();
    const entry = map.get(unitKey) ?? { unitKey, unitLabel: (unit ?? "").trim() || UNKNOWN_UNIT_LABEL, total: 0, count: 0 };
    entry.total = Math.round((entry.total + quantity) * 1000) / 1000;
    entry.count += 1;
    map.set(unitKey, entry);
  }
  return Array.from(map.values()).sort(
    (a, b) => b.count - a.count || a.unitLabel.localeCompare(b.unitLabel, "fr", { sensitivity: "base" })
  );
}

export interface MarketStats {
  volumeByUnit: UnitTotal[];
  totalDemands: number;
  distinctProvinces: number;
  distinctProducts: number;
}

/** Indicateurs du Web, calculés sur l'analyse territoriale lue (jamais affichés sans lecture réussie). */
export function marketStats(aggregates: readonly MarketAggregate[]): MarketStats {
  return {
    volumeByUnit: groupQuantitiesByUnit(aggregates, (a) => a.totalQuantity, (a) => a.unit),
    totalDemands: aggregates.reduce((sum, a) => sum + a.demandsCount, 0),
    distinctProvinces: new Set(aggregates.map((a) => a.provinceId)).size,
    distinctProducts: new Set(aggregates.map((a) => a.productId)).size,
  };
}

// ─── Productions compatibles ──────────────────────────────────────────────────

/** Filtrage strict du Web : seules les productions du produit demandé. */
export function eligibleProductions(
  productions: readonly ProposalProduction[],
  productId: string
): ProposalProduction[] {
  return productions.filter((p) => p.productId === productId);
}

/** « 2 productions compatibles dans votre société ». */
export function compatibleLabel(count: number): string {
  const s = count > 1 ? "s" : "";
  return `${count} production${s} compatible${s} dans votre société`;
}

/** Pastille d'une production dans le choix de la proposition (« Récoltée », « En culture »). */
export function productionStageLabel(status: string): string {
  if (status === "harvested") return "Récoltée";
  if (status === "growing") return "En culture";
  return status;
}

// ─── Période et revendeur ─────────────────────────────────────────────────────

/**
 * Période de la carte, avec des dates déjà mises en forme (mois et année) : « nov. 2026 → janv.
 * 2027 », « Dès nov. 2026 », « Avant janv. 2027 » ; aucune date : null.
 */
export function cardPeriodLabel(start: string | null, end: string | null): string | null {
  if (start && end) return `${start} → ${end}`;
  if (start) return `Dès ${start}`;
  if (end) return `Avant ${end}`;
  return null;
}

/** Libellés courts de la fiche du Web (resellerTypeLabels de CompanyDemandDetailView). */
export const DEMAND_RESELLER_TYPE_LABELS: Record<string, string> = {
  wholesaler: "Grossiste",
  semi_wholesaler: "Demi-grossiste",
  retailer: "Détaillant",
  processor: "Transformateur",
};

/**
 * Typologie du revendeur. Le Web affiche « Grossiste » quand la typologie manque ; le mobile
 * n'affirme pas une typologie inconnue et garde le libellé de repli « Revendeur ».
 */
export function demandResellerTypeLabel(type: string | null): string {
  return (type && DEMAND_RESELLER_TYPE_LABELS[type]) || "Revendeur";
}

// ─── Réponse de la société (FUN-13 du Web) ────────────────────────────────────

export type ResponseTone = "forest" | "success" | "neutral" | "danger";

export interface ResponseDisplay {
  title: string;
  badge: string;
  tone: ResponseTone;
  /** Quantité, prix et montant affichés (si renseignés). */
  showTerms: boolean;
}

/** PROPOSAL_STATUS_DISPLAY du Web : simple restitution des statuts existants de demand_responses. */
export const RESPONSE_DISPLAY: Record<ProposalStatus, ResponseDisplay> = {
  proposed: {
    title: "Proposition Commerciale Transmise",
    badge: "En attente de validation revendeur",
    tone: "forest",
    showTerms: true,
  },
  accepted: { title: "Proposition Acceptée", badge: "Acceptée par le revendeur", tone: "success", showTerms: true },
  ordered: {
    title: "Proposition Convertie en Commande",
    badge: "Commande créée par le revendeur",
    tone: "success",
    showTerms: true,
  },
  refused: { title: "Demande refusée", badge: "Vous avez refusé cette demande", tone: "neutral", showTerms: false },
  cancelled: { title: "Proposition Annulée", badge: "Proposition annulée", tone: "danger", showTerms: false },
};

/** Affichage d'une réponse ; un statut inconnu prend celui de « proposée », comme le Web. */
export function responseDisplay(status: string): ResponseDisplay {
  return (RESPONSE_DISPLAY as Record<string, ResponseDisplay>)[status] ?? RESPONSE_DISPLAY.proposed;
}

/** Conditions affichées seulement si le statut les montre et que quantité et prix sont positifs. */
export function responseHasTerms(response: Pick<CompanyDemandResponse, "status" | "proposedQuantity" | "unitPrice">): boolean {
  return responseDisplay(response.status).showTerms && response.proposedQuantity > 0 && response.unitPrice > 0;
}

/** Phrase sans conditions (refus, proposition annulée). */
export function responseWithoutTermsText(status: string): string {
  return status === "refused"
    ? "Aucune proposition n'a été transmise au revendeur pour cette demande."
    : "Cette proposition n'est plus active.";
}

// ─── Textes du Web ────────────────────────────────────────────────────────────

export const MARKET_TEXTS = {
  title: "Demandes du marché",
  description: (companyName: string) =>
    `Consultez les demandes des revendeurs et répondez directement avec vos productions réelles pour « ${companyName} ».`,
  companyFallback: "Société",
  tabGeneral: "Demandes générales",
  tabTerritorial: "Analyse territoriale",
  statVolume: "Volume total recherché",
  statProvinces: "Provinces en demande",
  statProducts: "Produits ciblés",
  searchPlaceholder: "Filtrer par produit, province, localité, notes...",
  filterProduct: "Produit",
  filterProvince: "Province de livraison",
  allProducts: "Tous les produits",
  allProvinces: "Toutes les provinces",
  showAll: "Voir toutes les demandes",
  resetFilters: "Réinitialiser les filtres",
  generalEmptyTitle: "Aucune demande générale en attente",
  generalEmptyDescription:
    "Dès qu'un revendeur publiera une demande nationale ou régionale, elle apparaîtra ici pour vous permettre d'y répondre avec vos productions réelles.",
  noResultTitle: "Aucun résultat trouvé",
  noResultDescription: "Aucune demande ne correspond à vos critères de recherche.",
  demandBadge: "Demande exprimée",
  volumeLabel: "Volume recherché",
  targeted: (name: string) => `Ciblé : ${name}`,
  productionsUnverified: "Productions non vérifiées : réessayez avant de répondre",
  noCompatible: "Aucune production correspondante actuellement",
  examine: "Examiner",
  respond: "Répondre",
  refuseAction: "Refuser cette demande",
  territorialIntro:
    "Vue agrégée et anonymisée des demandes par produit et par province. Ces données vous permettent d'orienter vos futures campagnes commerciales vers les bassins à forte demande.",
  territorialEmptyTitle: "Aucune demande sur le marché",
  territorialEmptyDescription:
    "Dès que des revendeurs formuleront des demandes dans leurs provinces, les volumes agrégés apparaîtront automatiquement ici pour orienter vos futures campagnes.",
  aggregateNoResultTitle: "Aucun agrégat trouvé",
  aggregateNoResultDescription: "Aucune donnée ne correspond à vos critères de filtrage.",
  tableTitle: "Cartographie des demandes par territoire",
  tableRows: (n: number) => `${n} ligne${n > 1 ? "s" : ""} — Données réelles groupées`,
  anonymousBadge: "Vue agrégée anonyme",
  activeBadge: "Demandes actives",
  tableFooter: "Données agrégées et anonymisées — aucun revendeur n'est identifiable",
  tableTotal: (n: number) => `Total : ${n} demande(s)`,
  tableVolume: (text: string) => `Volume recherché : ${text}`,
  campaignTitle: "Prêt à lancer une campagne commerciale ?",
  campaignDescription:
    "Une fois votre récolte terminée, créez une campagne commerciale adossée à votre production pour cibler directement ces bassins de demande.",
  campaignAction: "Mes productions",
  howTitle: "Comment fonctionnent les demandes du marché ?",
  howText:
    "Les revendeurs expriment leurs besoins en produits agricoles (produit, volume, province de livraison, période souhaitée). En tant que société agricole, vous pouvez répondre à ces demandes en associant l'une de vos productions réelles et en soumettant un volume et un prix ferme. Le revendeur pourra ensuite transformer votre proposition en commande.",
  howRule: "Règle clé : Une demande ≠ une commande. Aucun stock n'est réservé avant l'acceptation d'une proposition.",
  refuseTitle: "Refuser cette demande ?",
  refuseDescription: (productName: string, quantityText: string, provinceName: string) =>
    `Vous allez refuser la demande pour « ${productName} » (${quantityText}, province ${provinceName}). Elle sera retirée de votre tableau de bord.`,
  refuseConfirm: "Confirmer le refus",
  refusedTitle: "Demande refusée",
  refusedDescription: "La demande a été retirée de votre tableau de bord.",
  aggregatesUnavailableTitle: "Analyse du marché incomplète",
  aggregatesUnavailable:
    "Les demandes sont affichées, mais les données agrégées ou le catalogue n'ont pas pu être chargés. Ne vous fiez pas à l'analyse du marché pour le moment.",
  productionsUnavailableTitle: "Vos productions sont indisponibles",
  productionsUnavailable:
    "Les demandes sont affichées, mais vos productions n'ont pas pu être chargées. Réessayez avant de faire une proposition.",
  provincesUnavailableTitle: "Liste des provinces indisponible",
  provincesUnavailable:
    "Les demandes sont affichées, mais le filtre par province est incomplet. Réessayez dans un instant.",
} as const;

export const DEMAND_DETAIL_TEXTS = {
  title: (productName: string | null) => `Demande de ${productName || "Produit agricole"}`,
  description: (quantityText: string, provinceName: string | null) =>
    `Demande reçue pour ${quantityText} à destination de ${provinceName || "Région"}.`,
  statusActive: "Demande en attente de propositions",
  statusOther: (label: string) => `Statut : ${label}`,
  published: (date: string) => `Publiée le ${date}`,
  quantity: "Quantité demandée",
  destination: "Destination souhaitée",
  periodLabel: "Période d'approvisionnement souhaitée :",
  periodFallback: "Dès disponibilité de la récolte",
  notesTitle: "Instructions ou précisions du revendeur :",
  resellerTitle: "Profil du revendeur",
  resellerFallback: "Revendeur",
  locality: (place: string) => `Localité : ${place}`,
  proposalUnverifiedTitle: "Proposition existante non vérifiée",
  proposalUnverified:
    "Nous n'avons pas pu vérifier si votre société a déjà répondu à cette demande. Pour éviter une proposition en double, le formulaire est bloqué : réessayez dans un instant.",
  formTitle: "Formuler une Proposition",
  productionsUnavailableTitle: "Vos productions sont indisponibles",
  productionsUnavailable: "Vos productions n'ont pas pu être chargées. Réessayez pour formuler une proposition.",
  noProductionTitle: "Aucune production disponible pour ce produit",
  noProduction: (productName: string | null) =>
    `Vous n'avez actuellement aucune récolte enregistrée pour « ${productName ?? ""} ». Enregistrez une production pour pouvoir formuler une proposition ferme.`,
  manageProductions: "Gérer mes productions",
  termsQuantity: "Quantité proposée",
  termsPrice: "Prix unitaire",
  termsTotal: "Montant total",
  termsProduction: "Production associée",
} as const;

export const PROPOSAL_TEXTS = {
  title: "Formuler une proposition commerciale",
  description: "Répondez à la demande du revendeur avec vos volumes et conditions tarifaires.",
  demandLabel: (quantityText: string) => `Demande : ${quantityText}`,
  productFallback: "Produit recherché",
  destination: (provinceName: string | null, city: string | null) =>
    `Destination : ${provinceName || "Province"}${city ? ` (${city})` : ""}`,
  production: "Associer à l'une de vos productions réelles",
  noEligible: (productName: string | null) =>
    `Vous n'avez aucune production active de ${productName || "ce produit"} déclarée dans votre société. Vous devez d'abord créer ou déclarer cette production.`,
  productionOption: (title: string, stage: string, availableText: string) => `${title} — ${stage} — ${availableText} disponibles`,
  quantity: (unit: string) => `Quantité proposée (${unit})`,
  quantityPlaceholder: "Ex: 20",
  unitPrice: (currency: string, unit: string) => `Prix unitaire (${currency}/${unit})`,
  unitPricePlaceholder: "Ex: 1000000",
  currency: "Devise",
  totalLabel: "Montant total de votre proposition :",
  totalDetail: (quantityText: string, priceText: string, unit: string) => `Détail : ${quantityText} × ${priceText}/${unit}`,
  totalHint: "Renseignez une quantité et un prix unitaire valides pour calculer le montant total.",
  message: "Message et conditions logistiques pour le revendeur (optionnel)",
  messagePlaceholder:
    "Ex: Marchandise conditionnée en sacs de 50 kg, disponible au dépôt de Kolwezi ou livrable sous 48h...",
  submit: "Transmettre ma proposition",
  submitting: "Envoi...",
  successTitle: "Proposition envoyée",
  success: "Votre proposition commerciale a été envoyée au revendeur avec succès !",
  /** Propre au mobile : rappel factuel de l'enregistrement du Web (une réponse par société et par demande). */
  existing: (badge: string) =>
    `Votre société a déjà répondu à cette demande (« ${badge} »). Le serveur n'enregistre qu'une réponse par société et par demande, et décide si elle peut être remplacée.`,
} as const;

/** Devises acceptées par createDemandProposalAction, dans l'ordre du Web ; « USD » y est présélectionnée. */
export const PROPOSAL_CURRENCIES = ["CDF", "USD"] as const;
export const DEFAULT_PROPOSAL_CURRENCY = "USD";
