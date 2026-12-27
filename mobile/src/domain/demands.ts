/**
 * Demandes d'approvisionnement du revendeur et propositions reçues (lot M5).
 *
 * Sources du Web (non modifiées) : src/lib/queries/demands.ts (forme des données),
 * src/components/demands/ResellerDemandsView.tsx, ResellerDemandCard.tsx,
 * ResellerDemandDetailDrawer.tsx, DemandResponsesModal.tsx, DemandFormModal.tsx,
 * ProductionDemandModal.tsx (libellés et règles d'affichage).
 *
 * Règle 3 : une demande n'est pas une commande (BR-DEM-03). Elle garde son type, son statut
 * (BR-DEM-04) et ses propositions ; une commande n'est créée que par le serveur, depuis une
 * proposition, avec réservation du stock. Les règles d'affichage ci-dessous sont celles des écrans
 * du Web ; le serveur refait tous les contrôles et reste seul juge.
 *
 * Module pur (imports de types seulement) : testé par tests/demands.test.mjs.
 */
import type { DemandStatus } from "./status";

// ─── Forme des données ────────────────────────────────────────────────────────

export type DemandType = "general" | "production";

/** Statuts d'une proposition (DemandResponseStatus du Web). */
export type ProposalStatus = "proposed" | "refused" | "accepted" | "ordered" | "cancelled";

/** Proposition d'une société en réponse à une demande (table demand_responses). */
export interface DemandProposal {
  id: string;
  status: ProposalStatus;
  /** Numéro quand la société a envoyé plusieurs propositions pour cette demande (1 = la première). */
  proposalNumber?: number | null;
  companyName: string | null;
  productionTitle: string | null;
  proposedQuantity: number;
  /** Unité de la proposition ; absente : celle de la demande (comme le Web). */
  unit: string | null;
  unitPrice: number;
  currency: string;
  message: string | null;
  createdAt: string;
  /** Version affichée (date du serveur, telle quelle) : un refus ne vise jamais une offre modifiée depuis. */
  updatedAt?: string | null;
  /** MP-1 (D-12) : date de livraison estimée annoncée par la société, AAAA-MM-JJ. */
  estimatedDeliveryDate?: string | null;
  /**
   * Refus par le revendeur (054, ADR-110) : date et heure du refus, `null` s'il n'a pas refusé, absente si
   * la base ne connaît pas encore le refus (« Refuser » n'est alors pas proposé).
   */
  refusedAt?: string | null;
  /** Motif facultatif donné par le revendeur ; la société le lit aussi. */
  refusalReason?: string | null;
}

export interface DemandProduction {
  id: string;
  title: string;
  imageUrl: string | null;
  expectedQuantity: number;
  unit: string;
  locationName: string | null;
}

/** Demande du revendeur connecté, avec ses propositions (getResellerDemands du Web). */
export interface ResellerDemand {
  id: string;
  type: DemandType;
  status: DemandStatus;
  productId: string;
  productName: string;
  productCategory: string | null;
  productImageUrl: string | null;
  quantity: number;
  unit: string;
  countryId: string;
  countryName: string;
  countryCode: string;
  provinceId: string;
  provinceName: string;
  city: string | null;
  /** Dates seules (AAAA-MM-JJ) ou absentes. */
  periodStart: string | null;
  periodEnd: string | null;
  notes: string | null;
  createdAt: string;
  targetCompany: { id: string; name: string } | null;
  production: DemandProduction | null;
  proposals: DemandProposal[];
}

/** Produit du catalogue national proposé dans le formulaire (getCatalogProducts du Web). */
export interface CatalogProduct {
  id: string;
  name: string;
  category: string | null;
  defaultUnit: string | null;
}

/**
 * Listes du formulaire de demande, lues en base comme sur la page du Web. Chaque liste vaut `null`
 * si sa lecture a échoué : elle n'est jamais présentée comme vide (Lot 2C du Web).
 */
export interface DemandFormOptions {
  products: CatalogProduct[] | null;
  countries: { id: string; code: string; name: string }[] | null;
  /** Toutes les provinces, avec leur pays (même lecture que la page du Web). */
  provinces: { id: string; countryId: string; name: string }[] | null;
  /** Sociétés actives (choix « Société ciblée »). */
  companies: { id: string; name: string }[] | null;
  /** Territoire du revendeur (profil), proposé par défaut. */
  resellerCountryId: string | null;
  resellerProvinceId: string | null;
}

/** Demande générale envoyée au serveur (createGeneralDemandAction du Web). */
export interface GeneralDemandInput {
  productId: string;
  quantity: number;
  unit: string;
  countryId: string;
  provinceId: string;
  city: string;
  periodStart: string | null;
  periodEnd: string | null;
  /** Champ du formulaire du Web ; voir le guide mobile §7.10 (non enregistré aujourd'hui par le serveur du Web). */
  targetCompanyId: string | null;
  notes: string;
}

/** Modification d'une demande active (updateDemandAction du Web : le produit ne change pas). */
export type DemandUpdateInput = Omit<GeneralDemandInput, "productId">;

/**
 * Demande sur une production en culture ou récoltée (createProductionDemandAction du Web). Aucun pays
 * n'est envoyé : le serveur prend le pays réellement enregistré pour la société productrice et refuse
 * la demande s'il manque (mission A5, BR-DEM-05) ; la province est celle choisie dans le formulaire.
 */
export interface ProductionDemandInput {
  productionId: string;
  quantity: number;
  provinceId: string;
  city: string;
  /** Champ du formulaire du Web ; voir le guide mobile §7.10 (non enregistré aujourd'hui par le serveur du Web). */
  periodStart: string | null;
  notes: string;
}

/** Réponse du serveur après une écriture : message du serveur, affiché tel quel. */
export interface DemandWriteResult {
  demandId: string;
  message: string;
}

/** Commande depuis une proposition (createOrderFromDemandResponseAction du Web). */
export interface ProposalOrderInput {
  proposalId: string;
  deliveryProvinceId: string;
  deliveryCity: string;
  deliveryAddress: string;
  notes: string;
  /** Prix affiché au revendeur : le serveur refuse la commande s'il a changé entre-temps. */
  expectedUnitPrice: number;
}

export interface ProposalOrder {
  orderId: string;
  orderNumber: string;
  totalAmount: number;
  currency: string;
}

// ─── Libellés du Web ──────────────────────────────────────────────────────────

/** Filtre « Type de demande » (ResellerDemandsView). */
export type DemandTypeFilter = "all" | DemandType;
export const DEMAND_TYPE_FILTER_LABELS: Record<DemandTypeFilter, string> = {
  all: "Tous les types",
  general: "Demandes générales",
  production: "Demandes sur production",
};

/** Filtre « Statut du cycle de vie » (mêmes libellés que DemandStatusBadge). */
export type DemandStatusFilter = "all" | DemandStatus;
export const DEMAND_STATUS_FILTER_LABELS: Record<DemandStatusFilter, string> = {
  all: "Tous les statuts",
  active: "Active",
  converted: "Convertie en commande",
  cancelled: "Annulée",
  expired: "Expirée",
};

/** Pastille de type de la carte (ResellerDemandCard). */
export function demandTypeChip(type: DemandType): string {
  return type === "production" ? "Sur production" : "Demande générale";
}

/** Pastille de type de la fiche (ResellerDemandDetailDrawer). */
export function demandTypeDetail(type: DemandType): string {
  return type === "production" ? "Demande sur production" : "Demande générale du marché";
}

/** « 1 proposition », « 3 propositions ». */
export function proposalsCountLabel(count: number): string {
  return `${count} proposition${count > 1 ? "s" : ""}`;
}

/** Référence courte de la fiche : « #1a2b3c4d » (8 premiers caractères, comme le Web). */
export function demandReference(id: string): string {
  return `#${id.slice(0, 8)}`;
}

type ProposalState = Pick<DemandProposal, "status" | "refusedAt" | "unitPrice">;

/**
 * Badge d'une proposition dans la liste des propositions (DemandResponsesModal). Les statuts sans
 * badge sur le Web (`accepted`, `cancelled`) n'en ont pas ici non plus.
 */
export function proposalBadge(proposal: ProposalState): { label: string; tone: "success" | "danger" | "warning" } | null {
  // 054 : refus du revendeur (statut « cancelled » daté), distinct du refus de la société (« refused »).
  if (proposal.status === "cancelled" && proposal.refusedAt) return { label: "Refusée par vous", tone: "danger" };
  if (proposal.status === "refused" && hasTerms(proposal)) return { label: "Retirée par la société", tone: "danger" };
  switch (proposal.status) {
    case "ordered":
      return { label: "Commandée", tone: "success" };
    case "refused":
      return { label: "Demande refusée", tone: "danger" };
    case "proposed":
      return { label: "En attente de votre décision", tone: "warning" };
    default:
      return null;
  }
}

/**
 * Badge d'une proposition dans le résumé de la fiche (ResellerDemandDetailDrawer : « Disponible »,
 * « Commandée »). Le Web y affiche le code brut des autres statuts : le libellé de la liste le
 * remplace ici.
 */
export function proposalSummaryBadge(proposal: ProposalState): string | null {
  if (proposal.status === "proposed") return "Disponible";
  return proposalBadge(proposal)?.label ?? null;
}

/** Proposition chiffrée ; une société qui décline la demande sans proposer n'envoie ni quantité ni prix. */
export function hasTerms(proposal: Pick<DemandProposal, "unitPrice">): boolean {
  return proposal.unitPrice > 0;
}

/** Une proposition se commande tant qu'elle est « proposée » (bouton « Accepter et Commander » du Web). */
export function canOrderProposal(proposal: Pick<DemandProposal, "status">): boolean {
  return proposal.status === "proposed";
}

/**
 * Une proposition se refuse tant qu'elle peut être commandée (même règle que refuse_demand_response, 054,
 * qui reste seule juge). Base sans la 054 (`refusedAt` absent) : non.
 */
export function canRefuseProposal(proposal: Pick<DemandProposal, "status" | "refusedAt">): boolean {
  return proposal.refusedAt === null && canOrderProposal(proposal);
}

/** Longueur maximale du motif (contrainte de la 054). */
export const REFUSAL_REASON_MAX = 500;

/** Modification permise sur une demande active générale (carte et fiche du Web). */
export function canEditDemand(demand: Pick<ResellerDemand, "status" | "type">): boolean {
  return demand.status === "active" && demand.type === "general";
}

/** Retrait permis sur une demande active (carte et fiche du Web). */
export function canCancelDemand(demand: Pick<ResellerDemand, "status">): boolean {
  return demand.status === "active";
}

/** Montant d'une proposition (quantité × prix unitaire), arrondi au centime pour l'affichage. */
export function proposalTotal(proposal: Pick<DemandProposal, "proposedQuantity" | "unitPrice">): number {
  return Math.round((proposal.proposedQuantity || 0) * (proposal.unitPrice || 0) * 100) / 100;
}

/**
 * Phrase de la période souhaitée, avec des dates déjà mises en forme (ResellerDemandDetailDrawer) :
 * « Du … au … », « À partir du … », « Au plus tard le … » ; aucune date : null.
 */
export function periodSentence(start: string | null, end: string | null): string | null {
  if (start && end) return `Du ${start} au ${end}`;
  if (start) return `À partir du ${start}`;
  if (end) return `Au plus tard le ${end}`;
  return null;
}

// ─── Liste : recherche, filtres, compteurs ────────────────────────────────────

export interface DemandFilters {
  type: DemandTypeFilter;
  status: DemandStatusFilter;
  /** Produit choisi, ou « all ». */
  productId: string;
  onlyWithProposals: boolean;
}

export const NO_DEMAND_FILTERS: DemandFilters = { type: "all", status: "all", productId: "all", onlyWithProposals: false };

/** Recherche du Web : produit, province, ville, notes, société ciblée, production. */
export function demandMatchesSearch(demand: ResellerDemand, query: string): boolean {
  const q = query.trim().toLocaleLowerCase("fr-FR");
  if (!q) return true;
  return [
    demand.productName,
    demand.provinceName,
    demand.city ?? "",
    demand.notes ?? "",
    demand.targetCompany?.name ?? "",
    demand.production?.title ?? "",
  ].some((value) => value.toLocaleLowerCase("fr-FR").includes(q));
}

export function demandMatchesFilters(demand: ResellerDemand, filters: DemandFilters): boolean {
  return (
    (filters.type === "all" || demand.type === filters.type) &&
    (filters.status === "all" || demand.status === filters.status) &&
    (filters.productId === "all" || demand.productId === filters.productId) &&
    (!filters.onlyWithProposals || demand.proposals.length > 0)
  );
}

/** Nombre de critères choisis (la recherche est comptée à part, par son champ). */
export function activeDemandFiltersCount(filters: DemandFilters): number {
  return (
    (filters.type !== "all" ? 1 : 0) +
    (filters.status !== "all" ? 1 : 0) +
    (filters.productId !== "all" ? 1 : 0) +
    (filters.onlyWithProposals ? 1 : 0)
  );
}

export interface DemandStats {
  total: number;
  active: number;
  converted: number;
  /** Somme des propositions de toutes les demandes (« Propositions reçues » du Web). */
  proposals: number;
}

/** Compteurs du Web, calculés sur les demandes réellement lues. */
export function countDemands(demands: readonly ResellerDemand[]): DemandStats {
  return demands.reduce<DemandStats>(
    (acc, d) => ({
      total: acc.total + 1,
      active: acc.active + (d.status === "active" ? 1 : 0),
      converted: acc.converted + (d.status === "converted" ? 1 : 0),
      proposals: acc.proposals + d.proposals.length,
    }),
    { total: 0, active: 0, converted: 0, proposals: 0 }
  );
}

/** Produits présents dans les demandes lues, par ordre alphabétique (filtre « Produit »). */
export function demandProductOptions(demands: readonly ResellerDemand[]): { value: string; label: string }[] {
  const seen = new Map<string, string>();
  for (const d of demands) if (!seen.has(d.productId)) seen.set(d.productId, d.productName);
  return [...seen.entries()]
    .map(([value, label]) => ({ value, label }))
    .sort((a, b) => a.label.localeCompare(b.label, "fr-FR"));
}

// ─── Textes des écrans du Web ─────────────────────────────────────────────────

export const DEMAND_TEXTS = {
  pageDescription:
    "Exprimez vos besoins d'approvisionnement auprès des sociétés de vos bassins cibles. Une demande ne réserve aucun stock : elle permet aux sociétés de vous soumettre des propositions.",
  createAction: "Exprimer une demande générale",
  emptyTitle: "Vous n'avez encore exprimé aucune demande d'achat.",
  emptyDescription:
    "Publiez vos prévisions d'approvisionnement en produits agricoles auprès des sociétés ou parcourez les productions publiques pour formuler une demande directe.",
  noResultTitle: "Aucune demande ne correspond à vos filtres",
  noResultDescription:
    "Essayez de modifier votre mot-clé de recherche ou de réinitialiser vos critères de filtrage.",
  lifecycleTitle: "Cycle de vie transparent",
  lifecycle: [
    "1. Vous publiez une demande générale ou ciblez une production.",
    "2. Les sociétés qualifiées vous soumettent des propositions chiffrées (quantité, prix ferme).",
    "3. Vous choisissez la proposition idéale pour passer commande, avec réservation du stock.",
  ],
  onlyWithProposals: "Afficher uniquement les demandes ayant reçu des propositions",
  cancelTitle: "Retirer cette demande ?",
  cancelDescription:
    "Cette demande ne sera plus visible par les sociétés et ne pourra plus recevoir de nouvelles propositions. Cette action est irréversible.",
  cancelConfirm: "Confirmer l'annulation",
  cancelKeep: "Conserver la demande",
  cancelledFallback: "Votre demande a été retirée du marché.",
  territoryHint:
    "Cette demande est visible par les sociétés desservant ce territoire ou capables d'y acheminer leurs récoltes.",
  noProposalTitle: "Aucune proposition reçue pour l'instant",
  noProposalDetail:
    "Les sociétés notifiées analyseront votre demande en fonction de leurs récoltes et vous adresseront leurs propositions directement ici.",
  noProposalList:
    "Les sociétés de votre zone ont été notifiées. Leurs propositions s'afficheront ici dès qu'elles y répondront.",
  orderSuccessTitle: "Commande validée avec succès !",
  orderSuccessNote:
    "Le stock a été réservé et la société a été notifiée. Vous pouvez suivre l'acheminement dans votre espace Commandes.",
  formInfo:
    "Une demande est une expression de besoin territorial. Elle n'engage aucun paiement, ne réserve aucun stock et ne constitue pas une commande.",
  formDescription: "Informez les sociétés des volumes recherchés dans votre province.",
  noCatalogProduct: "Aucun produit disponible dans le catalogue national.",
  allCompanies: "Toutes les sociétés (ouvert au marché)",
  targetCompanyHint:
    "Laissez \"Toutes les sociétés\" pour que votre demande soit visible par l'ensemble des sociétés de la région.",
  notesPlaceholder: "Précisez la variété souhaitée, le conditionnement attendu, le taux d'humidité toléré...",
  productionFormDescription: "Signalez à la société votre intention d'achat sur cette récolte.",
  productionFormInfo:
    "Votre demande sera transmise à la société pour l'aider à planifier sa logistique et ses futures campagnes commerciales.",
  productionNotesPlaceholder:
    "Ex: Nous disposons de nos propres camions frigorifiques et cherchons un approvisionnement régulier...",
  catalogUnavailableTitle: "Catalogue de produits indisponible",
  catalogUnavailable:
    "Le catalogue n'a pas pu être chargé. Réessayez avant de publier une nouvelle demande.",
  formListsUnavailableTitle: "Formulaire de demande incomplet",
  formListsUnavailable:
    "Les listes de pays, de provinces ou de sociétés n'ont pas pu être chargées. Réessayez avant de publier une demande ou de commander à partir d'une proposition.",
} as const;

/** Refus d'une proposition (054, ADR-110) ; le Web reprend ces textes (DemandResponsesModal). */
export const REFUSAL_TEXTS = {
  action: "Refuser",
  title: "Refuser cette proposition ?",
  description: (company: string) => `Vous refusez la proposition de ${company}. Elle ne pourra plus être acceptée.`,
  /** Demande active : le refus ne ferme rien, la société peut proposer de nouveau (ADR-112). */
  consequence: (demandActive: boolean) =>
    demandActive
      ? "La société est informée de votre refus, avec votre motif si vous en donnez un. Elle pourra vous envoyer une nouvelle proposition, et votre demande reste ouverte aux autres sociétés."
      : "La société est informée de votre refus, avec votre motif si vous en donnez un.",
  reasonLabel: "Motif du refus",
  reasonPlaceholder: "Ex: prix trop élevé, livraison trop tardive...",
  reasonHelper: "Il sera lu par la société. Ne donnez pas d'information confidentielle.",
  confirm: "Refuser la proposition",
  keep: "Garder la proposition",
  sending: "Envoi du refus...",
  doneTitle: "Proposition refusée",
  doneFallback: "Proposition refusée. La société en est informée.",
  refusedOn: (date: string) => `Refusée le ${date}`,
  reason: (reason: string) => `Motif : ${reason}`,
} as const;

/** Propositions successives d'une même société (054, ADR-112). */
export const proposalNumberLabel = (n: number) => `Proposition n° ${n}`;
export const DECLINED_WITHOUT_OFFER = "Cette société a répondu à votre demande sans faire de proposition.";

/** Statuts de production pour lesquels le Web propose « Faire une demande sur cette production ». */
export const PRODUCTION_DEMAND_STATUS_LABELS: Record<string, string> = {
  growing: "En cours de culture",
  harvested: "Récoltée / Disponible",
};
