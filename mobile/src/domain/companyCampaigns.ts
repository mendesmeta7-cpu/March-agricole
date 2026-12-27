/**
 * Campagnes de la Société (lot M6.3, S-05 du guide) : liste par statut effectif, fiche (stock,
 * destinations, dépôts), actions de statut, report des dates d'une destination, réouverture,
 * partage du lien public, assistant de création et de modification en cinq étapes.
 *
 * Modèles côté Web (non modifiés) : CompanyCampaignsView, CompanyCampaignCard,
 * CompanyCampaignDetailDrawer, CampaignForm, ReopenCampaignDialog, CampaignShareActions,
 * src/lib/queries/campaigns.ts, src/lib/actions/campaigns.ts, src/lib/utils/campaignStatus.ts et
 * src/lib/utils/campaignReopenRules.ts (miroirs de is_campaign_effectively_open et
 * guard_campaign_business_rules, migration 32, seules autorités).
 *
 * Les contrôles repris ici guident la saisie ; le serveur reste l'autorité (volume disponible,
 * production récoltée, destinations liées à des commandes, notifications des revendeurs).
 * Dates au format AAAA-MM-JJ, comparées en UTC comme sur le Web.
 *
 * Module pur, testé par tests/company-campaigns.test.mjs.
 */
import { formatQuantityWithUnit } from "@/lib/format";
import { groupQuantitiesByUnit, type UnitTotal } from "./marketDemands";
import type { CampaignStatus, ProductionStatus } from "./status";
import { parseDateInput, toDateInput } from "./validation/demand";

// ─── Modèle ───────────────────────────────────────────────────────────────────

export interface CampaignDepotItem {
  id: string;
  name: string;
  commune: string;
  quartier: string | null;
  address: string;
  complement: string | null;
}

export interface CompanyCampaignDestination {
  id: string;
  provinceId: string;
  provinceName: string | null;
  cityName: string;
  expectedArrivalDate: string | null;
  previousArrivalDate: string | null;
  orderDeadlineDate: string | null;
  depots: CampaignDepotItem[];
}

export interface CompanyCampaignItem {
  id: string;
  title: string;
  description: string | null;
  productionId: string;
  productionTitle: string;
  productionStatus: ProductionStatus;
  productionExpectedQuantity: number;
  productionUnit: string;
  productName: string;
  category: string;
  imageUrl: string | null;
  marketableQuantity: number;
  reservedQuantity: number;
  availableQuantity: number;
  unit: string;
  unitPrice: number;
  currency: string;
  minOrderQuantity: number;
  startDate: string;
  endDate: string | null;
  availabilityPeriod: string | null;
  /** Statut enregistré en base (stored_status du Web). Le statut affiché est calculé. */
  status: CampaignStatus;
  destinations: CompanyCampaignDestination[];
  /** Provinces desservies des anciennes campagnes sans destination structurée (delivery_zones). */
  zones: { provinceId: string; provinceName: string }[];
}

/** Production récoltée proposée à l'étape 1 (EligibleProductionOption du Web). */
export interface EligibleProduction {
  id: string;
  title: string;
  productId: string;
  productName: string;
  expectedQuantity: number;
  unit: string;
  /** D4 : null si la disponibilité n'a pas pu être lue (aucune valeur de repli). */
  committedQuantity: number | null;
  availableQuantity: number | null;
}

/** Demande observée par province pour un produit (aide au choix des destinations). */
export interface ProvinceDemand {
  productId: string;
  provinceId: string;
  totalQuantity: number;
  unit: string;
}

/** Données du formulaire : productions récoltées, provinces, demandes observées (null : illisibles). */
export interface CampaignFormContext {
  productions: EligibleProduction[];
  provinces: { id: string; name: string }[];
  demands: ProvinceDemand[] | null;
}

/** Disponibilité de la production d'une campagne modifiée (la campagne elle-même exclue). */
export interface CampaignAvailability {
  available: number | null;
  committed: number | null;
  expected: number | null;
  unit: string;
  error: string | null;
}

export interface CampaignEditContext extends CampaignFormContext {
  campaign: CompanyCampaignItem;
  availability: CampaignAvailability;
}

// ─── Statut effectif et réouverture (campaignStatus.ts, campaignReopenRules.ts) ─

type DeadlineHolder = { orderDeadlineDate: string | null };
type StatusHolder = { status: CampaignStatus | string; endDate: string | null; destinations: readonly DeadlineHolder[] };

export function todayUtc(): string {
  return new Date().toISOString().split("T")[0] ?? "";
}

/**
 * getEffectiveCampaignStatus : le statut enregistré fait foi, sauf une campagne « active » dont la
 * date de fin est passée ou dont toutes les destinations sont expirées (« completed »).
 */
export function effectiveCampaignStatus(c: StatusHolder, today: string = todayUtc()): CampaignStatus {
  if (c.status !== "active") return (c.status as CampaignStatus) || "draft";
  if (c.endDate && c.endDate < today) return "completed";
  if (c.destinations.length > 0 && !c.destinations.some((d) => !d.orderDeadlineDate || d.orderDeadlineDate >= today)) {
    return "completed";
  }
  return "active";
}

/** C2 : statut ouvert, date générale non dépassée, et une destination ouverte (ou aucune). */
export function isCampaignEffectivelyOpen(c: StatusHolder, today: string = todayUtc()): boolean {
  if (!["draft", "active", "paused"].includes(c.status)) return false;
  if (c.endDate && c.endDate < today) return false;
  if (c.destinations.length === 0) return true;
  return c.destinations.some((d) => !d.orderDeadlineDate || d.orderDeadlineDate >= today);
}

/** Réouverture proposée : jamais pour une campagne annulée ou encore ouverte. */
export function canOfferReopen(c: StatusHolder, today: string = todayUtc()): boolean {
  if (c.status === "cancelled") return false;
  return !isCampaignEffectivelyOpen(c, today);
}

/** C3 : la date générale doit être prolongée seulement si elle est dépassée. */
export function isEndDateExtensionRequired(oldEndDate: string | null | undefined, today: string = todayUtc()): boolean {
  return !!oldEndDate && oldEndDate < today;
}

export const REOPEN_MESSAGES = {
  endDateRequired:
    "Réouverture : la nouvelle date de fin est obligatoire et doit être au moins égale à aujourd'hui.",
  endDateAfterOld: "Réouverture : la nouvelle date de fin doit être strictement postérieure à l'ancienne.",
  deadlinePast: "La date limite reportée doit être au moins égale à aujourd'hui.",
  allExpired:
    "Réouverture impossible : toutes les destinations sont expirées. Reportez au moins une date limite de destination.",
} as const;

/** D5 : nouvelle date générale (null = inchangée) ; message d'erreur ou null. */
export function validateReopenEndDate(
  oldEndDate: string | null | undefined,
  newEndDate: string | null | undefined,
  today: string = todayUtc()
): string | null {
  const required = isEndDateExtensionRequired(oldEndDate, today);
  if (!newEndDate) return required ? REOPEN_MESSAGES.endDateRequired : null;
  if (newEndDate < today) return REOPEN_MESSAGES.endDateRequired;
  if (oldEndDate && newEndDate <= oldEndDate) return REOPEN_MESSAGES.endDateAfterOld;
  return null;
}

/** A12-bis / C3 : après report, reste-t-il une destination ouverte (ou aucune destination) ? */
export function destinationsOpenAfterReopen(
  destinations: readonly { id: string; orderDeadlineDate: string | null }[],
  newDeadlines: Readonly<Record<string, string | null | undefined>>,
  today: string = todayUtc()
): boolean {
  if (destinations.length === 0) return true;
  return destinations.some((d) => {
    const deadline = newDeadlines[d.id] ?? d.orderDeadlineDate;
    return !deadline || deadline >= today;
  });
}

/** Résumé des destinations (getCampaignDestinationsSummary). */
export function destinationsSummary(
  destinations: readonly DeadlineHolder[],
  today: string = todayUtc()
): { total: number; active: number; expired: number; noDeadline: number } {
  let active = 0;
  let expired = 0;
  let noDeadline = 0;
  for (const d of destinations) {
    if (!d.orderDeadlineDate) {
      noDeadline++;
      active++;
    } else if (d.orderDeadlineDate < today) expired++;
    else active++;
  }
  return { total: destinations.length, active, expired, noDeadline };
}

/** État d'une destination : sans date limite (ouverte), active, ou terminée. */
export function destinationState(d: DeadlineHolder, today: string = todayUtc()): "open" | "active" | "expired" {
  if (!d.orderDeadlineDate) return "open";
  return d.orderDeadlineDate < today ? "expired" : "active";
}

/** Actions permises par le statut (barre d'actions de CompanyCampaignDetailDrawer). */
export interface CampaignActions {
  effective: CampaignStatus;
  reopenable: boolean;
  /** Ouverte en base mais expirée (« Campagne arrivée à échéance »). */
  effectivelyCompleted: boolean;
  canEdit: boolean;
  /** « Ouvrir » (brouillon) ou « Réactiver » (suspendue). */
  canOpen: boolean;
  canPause: boolean;
  canComplete: boolean;
  canCancel: boolean;
  canPostpone: boolean;
  canShare: boolean;
}

export function campaignActions(c: StatusHolder, today: string = todayUtc()): CampaignActions {
  const effective = effectiveCampaignStatus(c, today);
  const reopenable = c.status !== "cancelled" && canOfferReopen(c, today);
  return {
    effective,
    reopenable,
    effectivelyCompleted: reopenable && c.status !== "completed",
    canEdit: !reopenable && effective !== "completed" && effective !== "cancelled",
    canOpen: c.status === "draft" || c.status === "paused",
    canPause: c.status === "active",
    canComplete: c.status === "active",
    canCancel: c.status !== "completed" && c.status !== "cancelled",
    canPostpone: c.status !== "completed" && c.status !== "cancelled",
    canShare: effective === "active",
  };
}

/** « open » : publier un brouillon ; « activate » : réactiver une campagne suspendue (même statut visé). */
export type CampaignStatusAction = "open" | "activate" | "pause" | "complete" | "cancel";

export const CAMPAIGN_ACTION_STATUS: Record<CampaignStatusAction, CampaignStatus> = {
  open: "active",
  activate: "active",
  pause: "paused",
  complete: "completed",
  cancel: "cancelled",
};

/** Confirmations (confirmConfig du Web). */
export const CAMPAIGN_CONFIRMS: Record<CampaignStatusAction, { title: string; description: string; confirm: string }> = {
  pause: {
    title: "Suspendre la campagne ?",
    description:
      "Les revendeurs ne pourront plus passer de nouvelles commandes jusqu'à la réactivation. Les commandes existantes restent intactes.",
    confirm: "Suspendre",
  },
  // Mission corrective B4 (2026-11-29) : ouvrir un brouillon n'est pas une réactivation.
  open: {
    title: "Ouvrir la campagne ?",
    description: "Le brouillon sera publié : la campagne deviendra visible et commandable par les revendeurs éligibles.",
    confirm: "Ouvrir la campagne",
  },
  activate: {
    title: "Réactiver la campagne ?",
    description: "La campagne redeviendra visible et commandable par les revendeurs éligibles.",
    confirm: "Réactiver",
  },
  complete: {
    title: "Clôturer la campagne ?",
    description:
      "La campagne sera définitivement fermée aux nouvelles commandes. Les commandes existantes restent accessibles.",
    confirm: "Clôturer définitivement",
  },
  cancel: {
    title: "Annuler la campagne ?",
    description:
      "Cette action est irréversible. Les commandes déjà passées devront être traitées ou résolues séparément.",
    confirm: "Annuler la campagne",
  },
};

/** Action du bouton qui rend une campagne active : « Ouvrir » un brouillon, « Réactiver » sinon (Web). */
export function openingAction(status: CampaignStatus): "open" | "activate" {
  return status === "draft" ? "open" : "activate";
}

/** Avis après un changement de statut (toast du Web). */
export function statusChangedDescription(status: CampaignStatus): string {
  const word =
    status === "active" ? "ouverte" : status === "paused" ? "suspendue" : status === "completed" ? "clôturée" : "annulée";
  return `La campagne est maintenant ${word}.`;
}

// ─── Liste (CompanyCampaignsView) ──────────────────────────────────────────────

export type CampaignTab = "all" | CampaignStatus;

export interface CampaignMetrics {
  total: number;
  active: number;
  draft: number;
  completed: number;
  /** FUN-04 : volume des campagnes actives par unité, jamais additionné entre unités. */
  activeVolumeByUnit: UnitTotal[];
}

export function campaignMetrics(items: readonly CompanyCampaignItem[], today: string = todayUtc()): CampaignMetrics {
  const withEffective = items.map((c) => ({ c, e: effectiveCampaignStatus(c, today) }));
  const active = withEffective.filter((x) => x.e === "active");
  return {
    total: items.length,
    active: active.length,
    draft: withEffective.filter((x) => x.e === "draft").length,
    completed: withEffective.filter((x) => x.e === "completed").length,
    activeVolumeByUnit: groupQuantitiesByUnit(active, (x) => x.c.marketableQuantity, (x) => x.c.unit).filter(
      (u) => u.total !== 0
    ),
  };
}

/** Onglets du Web : compteurs affichés pour Toutes, Actives, Brouillons et Clôturées seulement. */
export function campaignTabs(m: CampaignMetrics): { value: CampaignTab; label: string; count?: number }[] {
  return [
    { value: "all", label: "Toutes", count: m.total },
    { value: "active", label: "Actives", count: m.active },
    { value: "draft", label: "Brouillons", count: m.draft },
    { value: "paused", label: "Suspendues" },
    { value: "completed", label: "Clôturées", count: m.completed },
    { value: "cancelled", label: "Annulées" },
  ];
}

/** Filtre par statut effectif et recherche (titre, produit, production). */
export function campaignMatches(c: CompanyCampaignItem, tab: CampaignTab, search: string, today: string = todayUtc()): boolean {
  const matchesStatus = tab === "all" || effectiveCampaignStatus(c, today) === tab;
  const q = search.trim().toLowerCase();
  const matchesSearch =
    q === "" ||
    c.title.toLowerCase().includes(q) ||
    c.productName.toLowerCase().includes(q) ||
    c.productionTitle.toLowerCase().includes(q);
  return matchesStatus && matchesSearch;
}

/** Taux de réservation (arrondi) ; 0 si le volume commercialisé est nul. */
export function reservationRate(c: Pick<CompanyCampaignItem, "marketableQuantity" | "reservedQuantity">): number {
  return c.marketableQuantity > 0 ? Math.round((c.reservedQuantity / c.marketableQuantity) * 100) : 0;
}

export const CAMPAIGN_TEXTS = {
  title: "Campagnes",
  description:
    "Publiez vos campagnes, fixez vos prix par unité et délimitez précisément les provinces éligibles à la livraison.",
  createAction: "Nouvelle Campagne",
  searchPlaceholder: "Rechercher par titre, produit, production...",
  metricTotal: "Total",
  metricActive: "Actives",
  metricVolume: "Volume actif",
  metricDraft: "Brouillons",
  emptyTitle: "Aucune campagne commerciale",
  emptyDescription:
    "Aucune campagne n'a encore été créée pour votre société. Créez votre première campagne pour valoriser vos productions auprès des revendeurs.",
  emptyAction: "Lancer ma première campagne",
  noResultTitle: "Aucun résultat",
  noResultDescription:
    "Aucune campagne ne correspond aux filtres de recherche actuels. Modifiez les filtres ou effacez la recherche.",
  resetFilters: "Réinitialiser les filtres",
  reminderTitle: "Rappel de fonctionnement",
  reminder:
    "Une campagne met en vente tout ou partie d'une production, à un prix et dans des conditions fixés. Elle ne génère aucune réservation tant qu'une commande n'est pas confirmée. Une destination arrivée à échéance reste commandable dans les autres destinations encore actives.",
  editClosed: "Campagne clôturée : ouvrez le détail et utilisez « Rouvrir la campagne ».",
  editCancelled: "Une campagne annulée ne peut plus être modifiée.",
  // Carte et fiche
  unitPrice: "Prix unitaire",
  totalVolume: "Volume total",
  reserved: "Réservé",
  available: "Disponible",
  total: "Total",
  stockTitle: "Stock & Réservations",
  reservationRate: "Taux de réservation",
  validity: (start: string, end: string | null) =>
    end ? `Campagne valable du ${start} au ${end}` : `Campagne valable du ${start} (sans date de fin globale)`,
  production: "Production adossée",
  declaredVolume: (volume: string) => `Volume déclaré : ${volume}`,
  destinations: (count: number) => `Destinations (${count})`,
  destinationsActive: (count: number) => `${count} active${count > 1 ? "s" : ""}`,
  destinationsExpired: (count: number) => `${count} terminée${count > 1 ? "s" : ""}`,
  arrival: "Arrivée :",
  deadline: "Limite :",
  noDeadline: "Sans date limite",
  stateActive: "Active",
  stateExpired: "Terminée",
  postpone: "Reporter la date →",
  noZone: "Aucune zone de livraison configurée.",
  computedStatus: "Statut calculé (expirations destinations)",
  closedEffective: "Campagne arrivée à échéance",
  closedStored: "Campagne clôturée",
  closedEffectiveText:
    "Sa date de fin ou les dates limites de toutes ses destinations sont dépassées : elle n'accepte plus de commandes. ",
  closedStoredText: "Elle n'accepte plus de nouvelles commandes. ",
  closedHelp:
    "Une campagne clôturée n'est plus modifiable. Pour la rendre de nouveau commandable, utilisez « Rouvrir la campagne » : vous pourrez reporter sa date de fin et les dates limites de ses destinations. Les commandes existantes restent consultables depuis l'espace Commandes.",
  shareTitle: "Partager la campagne",
  shareText: "Le lien mène à sa page publique : offre, société, villes et dates de destination, sans adresse de dépôt.",
  shareAction: "Partager",
  shareMessage: (title: string) => `${title} — campagne sur Radiza`,
  // Échec de la lecture du lien public (propre au mobile : le Web le construit depuis son adresse).
  shareFailed: "Partage impossible",
  pricing: "Tarification",
  minQuantity: (quantity: string) => `Quantité minimum : ${quantity}`,
  edit: "Modifier",
  reopen: "Rouvrir la campagne",
  open: "Ouvrir",
  reactivate: "Réactiver",
  pause: "Suspendre",
  complete: "Clôturer",
  cancel: "Annuler la campagne",
  statusUpdated: "Statut mis à jour",
  statusFailed: "Erreur",
  // Commandes de la campagne (filtre « Campagne » de l'écran Commandes, M4) : libellé propre au mobile.
  ordersAction: "Voir les commandes de cette campagne",
  /** Dans la barre d'action, à côté de « Modifier » : une ligne sur un écran de 360 dp. */
  ordersActionShort: "Voir les commandes",
  // Fiche mobile (ADR-110) : suspendre et clôturer, réunis sous un titre.
  manageTitle: "Gérer la campagne",
} as const;

// ─── Report des dates d'une destination ───────────────────────────────────────

export const POSTPONE_TEXTS = {
  title: "Reporter la date d'arrivée",
  current: (date: string) => `Date actuelle : ${date}`,
  arrival: "Nouvelle Date d'Arrivée",
  deadline: "Date Limite de Commande",
  deadlineHelper: (city: string) => `Après cette date, aucune nouvelle commande pour ${city}. Les autres destinations restent actives.`,
  impactTitle: "Impact automatique :",
  impactDates: (city: string) => `Les dates de ${city} seront actualisées.`,
  impactNotify: "Une notification ciblée sera envoyée aux revendeurs concernés.",
  arrivalPast: "La date d'arrivée ne peut pas être dans le passé.",
  deadlinePast: "La date limite de commande ne peut pas être dans le passé.",
  submit: "Confirmer le report",
  submitting: "Enregistrement...",
  success: "Date mise à jour",
  successDescription: (city: string) => `Les dates de ${city} ont été actualisées.`,
  failed: "Impossible de mettre à jour.",
  notFound: "Destination introuvable dans cette campagne.",
} as const;

/** Contrôles du report (handleSaveDate du Web) ; dates déjà lues au format AAAA-MM-JJ. */
export function validatePostpone(arrival: string | null, deadline: string | null, today: string = todayUtc()): string | null {
  if (!arrival) return null; // bouton désactivé sans date d'arrivée
  if (arrival < today) return POSTPONE_TEXTS.arrivalPast;
  if (deadline && deadline < today) return POSTPONE_TEXTS.deadlinePast;
  return null;
}

// ─── Réouverture (ReopenCampaignDialog) ───────────────────────────────────────

export const REOPEN_TEXTS = {
  title: "Rouvrir la campagne",
  rulesTitle: "Règles de réouverture",
  rules: [
    "Si la date de fin générale est dépassée, une nouvelle date est obligatoire : au moins égale à aujourd'hui et strictement postérieure à l'ancienne.",
    "Si la date de fin générale est encore valide, il n'est pas nécessaire de la prolonger.",
    "Si toutes les destinations sont expirées, reportez la date limite d'au moins une destination (au moins égale à aujourd'hui).",
    "Le volume de la campagne est revérifié : la production doit être récoltée et disposer d'un volume suffisant.",
  ],
  endDate: "Nouvelle date de fin générale",
  endDateRequired: (date: string) => `La date de fin actuelle (${date}) est dépassée : une nouvelle date est obligatoire.`,
  endDateValid: (date: string) => `Date de fin actuelle : ${date} (encore valide). Laissez vide pour la conserver.`,
  endDateNone: "Aucune date de fin générale. Laissez vide pour conserver une campagne sans date de fin.",
  deadlinesTitle: "Dates limites de commande par destination",
  deadlinesAllExpired: "Toutes les destinations sont expirées : reportez la date limite d'au moins une destination.",
  deadlinesOptional: "Facultatif : reportez la date limite des destinations que vous souhaitez rouvrir.",
  destinationLabel: (city: string, province: string | null) => `${city}${province ? ` (${province})` : ""}`,
  currentDeadline: (date: string, expired: boolean) => `Date limite actuelle : ${date}${expired ? " — expirée" : " — encore ouverte"}`,
  noDeadline: "Sans date limite (destination ouverte)",
  submit: "Rouvrir la campagne",
  submitting: "Réouverture...",
  success: "Campagne rouverte",
  failed: "La réouverture de la campagne a échoué.",
  notReopenable: "Cette campagne ne peut pas être rouverte (annulée ou encore ouverte).",
} as const;

export interface ReopenInput {
  newEndDate: string | null;
  deadlines: { destinationId: string; orderDeadlineDate: string }[];
}

/**
 * Contrôles en ligne de la réouverture et charge transmise : seules les dates limites modifiées
 * sont envoyées (handleSubmit du Web).
 */
export function validateReopen(
  campaign: Pick<CompanyCampaignItem, "endDate" | "destinations">,
  newEndDate: string | null,
  newDeadlines: Readonly<Record<string, string | null>>,
  today: string = todayUtc()
): { ok: true; value: ReopenInput } | { ok: false; endDate: string | null; deadlines: Record<string, string>; destinations: string | null } {
  const endDate = validateReopenEndDate(campaign.endDate, newEndDate, today);
  const deadlines: Record<string, string> = {};
  for (const [id, value] of Object.entries(newDeadlines)) {
    if (value && value < today) deadlines[id] = REOPEN_MESSAGES.deadlinePast;
  }
  const filled = Object.fromEntries(Object.entries(newDeadlines).filter(([, v]) => Boolean(v))) as Record<string, string>;
  const destinations = destinationsOpenAfterReopen(campaign.destinations, filled, today) ? null : REOPEN_MESSAGES.allExpired;
  if (endDate || destinations || Object.keys(deadlines).length > 0) return { ok: false, endDate, deadlines, destinations };
  return {
    ok: true,
    value: {
      newEndDate,
      deadlines: Object.entries(filled)
        .filter(([id, value]) => value !== (campaign.destinations.find((d) => d.id === id)?.orderDeadlineDate ?? null))
        .map(([destinationId, orderDeadlineDate]) => ({ destinationId, orderDeadlineDate })),
    },
  };
}

// ─── Assistant de création et de modification (CampaignForm) ─────────────────

export const CAMPAIGN_CURRENCIES = ["USD", "CDF"] as const;

export const WIZARD_STEPS = [
  "Production et offre",
  "Calendrier et présentation",
  "Destinations",
  "Configuration par destination",
  "Vérification et publication",
] as const;

export const WIZARD_TEXTS = {
  createTitle: "Nouvelle campagne",
  editTitle: "Modifier la campagne",
  stepOf: (n: number, total: number) => `Étape ${n} sur ${total}`,
  production: "Production de Référence (Obligatoire)",
  productionPlaceholder: "Sélectionner une production...",
  noProduction:
    "Aucune production récoltée disponible. Une campagne ne peut être créée que sur une production au statut « Récoltée » : faites évoluer le statut de votre production depuis l'espace Productions, puis revenez ici.",
  productionOption: (title: string, product: string, available: string | null) =>
    available === null ? `${title} — ${product} (disponibilité illisible)` : `${title} — ${product} (disponible : ${available})`,
  availableFor: "Disponible pour cette campagne :",
  committed: (committed: string, expected: string) =>
    `Déjà engagé sur d'autres campagnes ou commandes : ${committed} sur un volume déclaré de ${expected}.`,
  availabilityUnreadable: "La disponibilité de cette production est momentanément illisible.",
  titleLabel: "Titre de la campagne",
  titlePlaceholder: "Ex: Maïs Blanc Séché - Arrivage Kinshasa Octobre",
  quantity: (unit: string) => `Quantité Mise en Vente (${unit})`,
  quantityPlaceholder: (max: string | null) => (max === null ? "Disponibilité en cours de vérification" : `Max : ${max}`),
  quantityHint: (max: string | null) =>
    max === null
      ? "Le volume disponible doit être vérifié avant l'enregistrement."
      : `Doit être ≤ au volume disponible pour cette campagne (${max}).`,
  unitPrice: "Prix Unitaire Ferme",
  unitPricePlaceholder: "Ex: 450",
  currency: "Devise",
  pricePer: (unit: string) => `Prix par ${unit}`,
  // Mission corrective B5 (2026-11-29) : quantité minimale par commande, optionnelle.
  minOrder: (unit: string) => `Quantité minimale par commande (${unit})`,
  minOrderPlaceholder: (defaultValue: number) => `Par défaut : ${defaultValue}`,
  minOrderHint: (defaultValue: number) =>
    `Optionnelle (${defaultValue} par défaut) : un revendeur ne peut pas commander moins. Elle ne peut pas dépasser la quantité mise en vente.`,
  startDate: "Date d'Ouverture de Vente",
  endDate: "Date de Clôture (Fin Commerciale)",
  endDateHint: "À cette date, la campagne sera automatiquement clôturée.",
  availabilityPeriod: "Précision de Disponibilité",
  availabilityPeriodPlaceholder: "Ex: Enlèvement sous 48h, bord champ",
  description: "Description / Modalités",
  descriptionPlaceholder: "Conditionnement en sacs de 50kg, etc.",
  destinations: (count: number) => `Destinations Desservies (${count} sélectionnée${count > 1 ? "s" : ""})`,
  destinationsHint:
    "Cochez les territoires que vous desservez dans cette campagne. Chaque territoire sélectionné génère automatiquement son bloc de configuration.",
  // Pages de création et de modification : demande du marché illisible (DataUnavailableNotice).
  demandsUnavailableTitle: "Demande du marché indisponible",
  demandsUnavailable: "L'indication de la demande du marché n'a pas pu être chargée.",
  selectAll: "Tout sélectionner",
  clearAll: "Effacer",
  noDestination: "Aucune destination sélectionnée pour cette campagne.",
  noDestinationHint:
    "Cochez au moins un territoire ci-dessus pour définir sa date d'arrivée prévue et ses dépôts de retrait.",
  configTitle: "Configuration des Arrivées & Dépôts par Destination",
  configCount: (count: number) => `${count} destination${count > 1 ? "s" : ""} active${count > 1 ? "s" : ""}`,
  territory: "Territoire de destination",
  removeDestination: "Retirer",
  arrival: (city: string) => `Date Prévue d'Arrivée à ${city}`,
  deadline: "Date Limite de Commande",
  deadlineHint: (city: string) => `Fermera automatiquement les commandes pour ${city}.`,
  depots: (count: number) => `Points / Dépôts d'arrivée (${count})`,
  addDepot: (city: string) => `Ajouter un dépôt à ${city}`,
  depotTitle: (index: number, city: string) => `Dépôt #${index} (${city})`,
  removeDepot: "Supprimer ce dépôt",
  depotName: "Nom du Dépôt",
  depotNamePlaceholder: "Ex: Dépôt Central Lemba",
  depotCommune: "Commune",
  depotCommunePlaceholder: "Ex: Lemba, Limete...",
  depotQuartier: "Quartier",
  depotQuartierPlaceholder: "Ex: Quartier 1",
  depotAddress: "Rue / Avenue / Marché",
  depotAddressPlaceholder: "Ex: 1ère Rue, Marché central",
  depotComplement: "Repère / Complément",
  depotComplementPlaceholder: "Ex: En face de la station",
  recapProduction: "Production",
  recapTitle: "Titre",
  recapQuantity: "Quantité mise en vente",
  recapPrice: "Prix unitaire",
  recapMinOrder: "Quantité minimale par commande",
  recapPeriod: "Période de vente",
  recapDestinations: "Destinations",
  recapDestination: (city: string, depots: number) => `${city} (${depots} dépôt${depots > 1 ? "s" : ""})`,
  initialStatus: "Statut initial",
  statusActiveHint: "La campagne sera directement visible pour les revendeurs.",
  statusDraftHint: "La campagne sera enregistrée en brouillon privé.",
  statusDraft: "Brouillon",
  statusActive: "Publier (Actif)",
  previous: "Précédent",
  cancel: "Annuler",
  next: "Suivant",
  submitCreate: "Enregistrer la campagne",
  submitEdit: "Mettre à jour la campagne",
  submitting: "Enregistrement...",
  edit: "Modifier",
  toCorrect: "Un point est à corriger",
  created: "Campagne enregistrée",
  saved: "Campagne mise à jour",
  failed: "La campagne n'a pas été enregistrée",
  // Sortie sans enregistrer (useUnsavedChangesGuard du Web, employé par ce formulaire).
  leaveTitle: "Quitter sans enregistrer ?",
  leaveText:
    "Les modifications de ce formulaire n'ont pas été enregistrées. Si vous quittez cette page, elles seront perdues.",
  leaveConfirm: "Quitter sans enregistrer",
  leaveCancel: "Continuer la saisie",
} as const;

export const WIZARD_ERRORS = {
  productionRequired: "Veuillez sélectionner une production de référence.",
  availabilityUnreadable: "Le volume disponible de la production est momentanément illisible.",
  quantityInvalid: "La quantité mise en vente doit être strictement positive.",
  quantityOver: (quantity: string, max: string) =>
    `La quantité mise en vente (${quantity}) dépasse le volume disponible pour cette campagne (${max}).`,
  priceInvalid: "Le prix unitaire doit être strictement positif.",
  // Contrôle du serveur (createCampaignAction), repris pour ne pas attendre l'envoi.
  titleTooShort: "Le titre de la campagne doit comporter au moins 3 caractères.",
  invalidDate: "Date invalide : saisissez-la au format JJ/MM/AAAA.",
  startRequired: "La date de début de commercialisation est obligatoire.",
  startPast: "La date d'ouverture de vente ne peut pas être dans le passé.",
  endPast: "La date de clôture commerciale ne peut pas être dans le passé.",
  endBeforeStart: "La date de clôture ne peut pas être antérieure à la date d'ouverture.",
  noDestination: "Veuillez sélectionner au moins une destination à desservir pour cette campagne.",
  arrivalRequired: (city: string) => `Veuillez renseigner la date prévue d'arrivée pour la destination ${city}.`,
  arrivalPast: (city: string) => `La date prévue d'arrivée pour ${city} ne peut pas être dans le passé.`,
  deadlinePast: (city: string) => `La date limite de commande pour ${city} ne peut pas être dans le passé.`,
  noDepot: (city: string) => `Veuillez ajouter au moins un point de dépôt pour la destination ${city}.`,
  depotName: (index: number, city: string) => `Veuillez renseigner le nom du dépôt #${index} à ${city}.`,
  depotCommune: (index: number, city: string) => `Veuillez renseigner la commune pour le dépôt #${index} à ${city}.`,
  depotAddress: (index: number, city: string) =>
    `Veuillez renseigner la rue / avenue / marché pour le dépôt #${index} à ${city}.`,
} as const;

// ─── Quantité minimale de commande (mission corrective B5, 2026-11-29) ─────────

/**
 * Copie de src/lib/utils/campaignMinOrder.ts du Web, comparée par tests/company-campaigns.test.mjs
 * (arbitrage du 2026-11-29, business-rules.md §12) : optionnelle, 1 par défaut, strictement
 * positive, jamais supérieure à la quantité mise en vente. Le serveur reste l'autorité (CHECK en
 * base, refus d'une commande inférieure par le RPC de réservation).
 */
export const DEFAULT_MIN_ORDER_QUANTITY = 1;

export const MIN_ORDER_QUANTITY_ERRORS = {
  notPositive: "La quantité minimale de commande doit être strictement positive.",
  aboveMarketable: "La quantité minimale de commande ne peut pas dépasser la quantité mise en vente.",
} as const;

export type MinOrderQuantityResult = { ok: true; value: number } | { ok: false; error: string };

/** Vide ou absente : 1. Non numérique, nulle ou négative : refusée. Au-delà de la quantité mise en vente connue : refusée. */
export function parseMinOrderQuantity(
  raw: string | number | null | undefined,
  marketableQuantity?: number | null
): MinOrderQuantityResult {
  const text = typeof raw === "number" ? String(raw) : (raw ?? "").trim();
  if (text === "") return { ok: true, value: DEFAULT_MIN_ORDER_QUANTITY };

  const value = Number(text.replace(",", "."));
  if (!Number.isFinite(value) || value <= 0) {
    return { ok: false, error: MIN_ORDER_QUANTITY_ERRORS.notPositive };
  }
  if (
    typeof marketableQuantity === "number" &&
    Number.isFinite(marketableQuantity) &&
    marketableQuantity > 0 &&
    value > marketableQuantity
  ) {
    return { ok: false, error: MIN_ORDER_QUANTITY_ERRORS.aboveMarketable };
  }
  return { ok: true, value };
}

export interface DepotDraft {
  id: string | null;
  name: string;
  commune: string;
  quartier: string;
  address: string;
  complement: string;
}

export interface DestinationDraft {
  id: string | null;
  provinceId: string;
  provinceName: string | null;
  cityName: string;
  /** Saisie JJ/MM/AAAA. */
  arrivalText: string;
  deadlineText: string;
  depots: DepotDraft[];
}

export interface CampaignDraft {
  productionId: string;
  title: string;
  description: string;
  quantityText: string;
  unitPriceText: string;
  currency: string;
  /** Saisie libre (mission corrective B5) : « 1 » à la création, valeur de la campagne en modification ; vide : 1. */
  minOrderQuantityText: string;
  startText: string;
  endText: string;
  availabilityPeriod: string;
  destinations: DestinationDraft[];
  status: "draft" | "active";
}

/** Nombre saisi au format français ; NaN si illisible. */
export function parseCampaignNumber(text: string): number {
  const normalized = text.replace(/[\s  ]/g, "").replace(",", ".");
  if (!/^\d+(\.\d+)?$/.test(normalized)) return Number.NaN;
  return Number(normalized);
}

const numberText = (value: number | null | undefined) =>
  value === null || value === undefined || !Number.isFinite(value) || value === 0 ? "" : String(value).replace(".", ",");

/** Nouvelle campagne : production demandée si elle est éligible, sinon la première (CampaignForm). */
export function newCampaignDraft(
  productions: readonly EligibleProduction[],
  defaultProductionId: string | null,
  today: string = todayUtc()
): CampaignDraft {
  const initial =
    (defaultProductionId ? productions.find((p) => p.id === defaultProductionId) : undefined) ?? productions[0];
  return {
    productionId: initial?.id ?? "",
    title: initial ? `Campagne ${initial.title}` : "",
    description: "",
    quantityText: numberText(initial?.availableQuantity),
    unitPriceText: "",
    currency: "USD",
    minOrderQuantityText: String(DEFAULT_MIN_ORDER_QUANTITY),
    startText: toDateInput(today),
    endText: "",
    availabilityPeriod: "",
    destinations: [],
    status: "draft",
  };
}

/** Choix d'une autre production : titre et quantité suggérés comme à l'ouverture du Web. */
export function withProduction(draft: CampaignDraft, production: EligibleProduction | undefined): CampaignDraft {
  if (!production) return { ...draft, productionId: "" };
  return {
    ...draft,
    productionId: production.id,
    title: draft.title.trim() ? draft.title : `Campagne ${production.title}`,
    quantityText: draft.quantityText.trim() ? draft.quantityText : numberText(production.availableQuantity),
  };
}

const depotDraft = (name: string): DepotDraft => ({ id: null, name, commune: "", quartier: "", address: "", complement: "" });

/** Modification : valeurs de la campagne ; anciennes campagnes sans destination reconstruites depuis leurs provinces. */
export function draftFromCampaign(c: CompanyCampaignItem, today: string = todayUtc()): CampaignDraft {
  const destinations: DestinationDraft[] =
    c.destinations.length > 0
      ? c.destinations.map((d) => ({
          id: d.id,
          provinceId: d.provinceId,
          provinceName: d.provinceName,
          cityName: d.cityName,
          arrivalText: toDateInput(d.expectedArrivalDate),
          deadlineText: toDateInput(d.orderDeadlineDate),
          depots: d.depots.map((dep) => ({
            id: dep.id,
            name: dep.name,
            commune: dep.commune,
            quartier: dep.quartier ?? "",
            address: dep.address,
            complement: dep.complement ?? "",
          })),
        }))
      : c.zones.map((z) => ({
          id: null,
          provinceId: z.provinceId,
          provinceName: z.provinceName,
          cityName: z.provinceName || "Territoire",
          arrivalText: toDateInput(c.startDate || today),
          deadlineText: "",
          depots: [depotDraft(`Dépôt principal ${z.provinceName || "Territoire"}`)],
        }));
  return {
    productionId: c.productionId,
    title: c.title,
    description: c.description ?? "",
    quantityText: numberText(c.marketableQuantity),
    unitPriceText: numberText(c.unitPrice),
    currency: c.currency || "USD",
    // Comme le Web (campaignToEdit.min_order_quantity || 1).
    minOrderQuantityText: numberText(c.minOrderQuantity || DEFAULT_MIN_ORDER_QUANTITY),
    startText: toDateInput(c.startDate),
    endText: toDateInput(c.endDate),
    availabilityPeriod: c.availabilityPeriod ?? "",
    destinations,
    status: c.status === "active" ? "active" : "draft",
  };
}

/** Date d'arrivée proposée pour une nouvelle destination : ouverture de vente, sinon aujourd'hui. */
function defaultArrival(draft: CampaignDraft, today: string): string {
  const start = parseDateInput(draft.startText);
  return start.ok && start.value ? toDateInput(start.value) : toDateInput(today);
}

function newDestination(province: { id: string; name: string }, arrivalText: string): DestinationDraft {
  return {
    id: null,
    provinceId: province.id,
    provinceName: province.name,
    cityName: province.name,
    arrivalText,
    deadlineText: "",
    depots: [depotDraft(`Dépôt principal ${province.name}`)],
  };
}

/** Coche ou décoche un territoire (une destination par province). */
export function toggleDestination(
  draft: CampaignDraft,
  province: { id: string; name: string },
  today: string = todayUtc()
): CampaignDraft {
  if (draft.destinations.some((d) => d.provinceId === province.id)) {
    return { ...draft, destinations: draft.destinations.filter((d) => d.provinceId !== province.id) };
  }
  return { ...draft, destinations: [...draft.destinations, newDestination(province, defaultArrival(draft, today))] };
}

/** « Tout sélectionner » : les destinations déjà configurées sont conservées. */
export function selectAllDestinations(
  draft: CampaignDraft,
  provinces: readonly { id: string; name: string }[],
  today: string = todayUtc()
): CampaignDraft {
  const arrival = defaultArrival(draft, today);
  return {
    ...draft,
    destinations: provinces.map((p) => draft.destinations.find((d) => d.provinceId === p.id) ?? newDestination(p, arrival)),
  };
}

export function updateDestination(draft: CampaignDraft, index: number, patch: Partial<DestinationDraft>): CampaignDraft {
  return { ...draft, destinations: draft.destinations.map((d, i) => (i === index ? { ...d, ...patch } : d)) };
}

export function removeDestination(draft: CampaignDraft, index: number): CampaignDraft {
  return { ...draft, destinations: draft.destinations.filter((_, i) => i !== index) };
}

export function addDepot(draft: CampaignDraft, index: number): CampaignDraft {
  return {
    ...draft,
    destinations: draft.destinations.map((d, i) =>
      i === index ? { ...d, depots: [...d.depots, depotDraft(`Dépôt #${d.depots.length + 1} ${d.cityName}`)] } : d
    ),
  };
}

/** Retrait d'un dépôt : au moins un dépôt est conservé par destination. */
export function removeDepot(draft: CampaignDraft, index: number, depotIndex: number): CampaignDraft {
  return {
    ...draft,
    destinations: draft.destinations.map((d, i) =>
      i === index && d.depots.length > 1 ? { ...d, depots: d.depots.filter((_, j) => j !== depotIndex) } : d
    ),
  };
}

export function updateDepot(draft: CampaignDraft, index: number, depotIndex: number, patch: Partial<DepotDraft>): CampaignDraft {
  return {
    ...draft,
    destinations: draft.destinations.map((d, i) =>
      i === index ? { ...d, depots: d.depots.map((dep, j) => (j === depotIndex ? { ...dep, ...patch } : dep)) } : d
    ),
  };
}

/** Volume maximal : disponible, ou quantité actuelle de la campagne modifiée si elle est supérieure. */
export function maxAllowedQuantity(availability: Pick<CampaignAvailability, "available">, originalQuantity = 0): number | null {
  return availability.available === null ? null : Math.max(availability.available, originalQuantity);
}

/** Disponibilité d'une production éligible (création). */
export function availabilityOf(production: EligibleProduction | undefined): CampaignAvailability {
  return {
    available: production?.availableQuantity ?? null,
    committed: production?.committedQuantity ?? null,
    expected: production?.expectedQuantity ?? null,
    unit: production?.unit || "tonne",
    error:
      production && production.availableQuantity === null
        ? "La disponibilité de cette production est momentanément illisible. Veuillez recharger la page."
        : null,
  };
}

export interface CampaignInput {
  productionId: string;
  title: string;
  description: string | null;
  marketableQuantity: number;
  unitPrice: number;
  currency: string;
  minOrderQuantity: number;
  startDate: string;
  endDate: string | null;
  availabilityPeriod: string | null;
  /** Statut initial (création seulement ; ignoré en modification). */
  status: "draft" | "active";
  destinations: {
    id: string | null;
    provinceId: string;
    cityName: string;
    expectedArrivalDate: string;
    orderDeadlineDate: string | null;
    depots: {
      id: string | null;
      name: string;
      commune: string;
      quartier: string | null;
      address: string;
      complement: string | null;
    }[];
  }[];
}

export interface WizardContext {
  editing: boolean;
  availability: CampaignAvailability;
  /** Quantité actuelle de la campagne modifiée (0 à la création). */
  originalQuantity: number;
  today?: string;
}

const isoOf = (text: string): { ok: true; value: string | null } | { ok: false } => parseDateInput(text);

/** Contrôles d'une étape (validerEtape du Web, 1 à 4), dans l'ordre du Web ; message ou null. */
export function validateWizardStep(step: number, draft: CampaignDraft, ctx: WizardContext): string | null {
  const today = ctx.today ?? todayUtc();
  if (step === 1) {
    if (!draft.productionId) return WIZARD_ERRORS.productionRequired;
    const max = maxAllowedQuantity(ctx.availability, ctx.originalQuantity);
    if (max === null) return ctx.availability.error || WIZARD_ERRORS.availabilityUnreadable;
    if (draft.title.trim().length < 3) return WIZARD_ERRORS.titleTooShort;
    const quantity = parseCampaignNumber(draft.quantityText);
    if (Number.isNaN(quantity) || quantity <= 0) return WIZARD_ERRORS.quantityInvalid;
    if (quantity > max) {
      return WIZARD_ERRORS.quantityOver(
        formatQuantityWithUnit(quantity, ctx.availability.unit),
        formatQuantityWithUnit(max, ctx.availability.unit)
      );
    }
    const price = parseCampaignNumber(draft.unitPriceText);
    if (Number.isNaN(price) || price <= 0) return WIZARD_ERRORS.priceInvalid;
    // Mission corrective B5 : même contrôle que l'étape 1 du Web et que les actions du serveur.
    const minOrder = parseMinOrderQuantity(draft.minOrderQuantityText, quantity);
    if (!minOrder.ok) return minOrder.error;
  }
  if (step === 2) {
    const start = isoOf(draft.startText);
    const end = isoOf(draft.endText);
    if (!start.ok || !end.ok) return WIZARD_ERRORS.invalidDate;
    if (!start.value) return WIZARD_ERRORS.startRequired;
    if (!ctx.editing && start.value < today) return WIZARD_ERRORS.startPast;
    if (end.value && end.value < today) return WIZARD_ERRORS.endPast;
    if (end.value && end.value < start.value) return WIZARD_ERRORS.endBeforeStart;
  }
  if (step === 3) {
    if (draft.destinations.length === 0) return WIZARD_ERRORS.noDestination;
  }
  if (step === 4) {
    for (const dest of draft.destinations) {
      const city = dest.cityName;
      const arrival = isoOf(dest.arrivalText);
      const deadline = isoOf(dest.deadlineText);
      if (!arrival.ok || !deadline.ok) return WIZARD_ERRORS.invalidDate;
      if (!arrival.value) return WIZARD_ERRORS.arrivalRequired(city);
      if (arrival.value < today) return WIZARD_ERRORS.arrivalPast(city);
      if (deadline.value && deadline.value < today) return WIZARD_ERRORS.deadlinePast(city);
      if (dest.depots.length === 0) return WIZARD_ERRORS.noDepot(city);
      for (let j = 0; j < dest.depots.length; j++) {
        const dep = dest.depots[j];
        if (!dep) continue;
        if (!dep.name.trim()) return WIZARD_ERRORS.depotName(j + 1, city);
        if (!dep.commune.trim()) return WIZARD_ERRORS.depotCommune(j + 1, city);
        if (!dep.address.trim()) return WIZARD_ERRORS.depotAddress(j + 1, city);
      }
    }
  }
  return null;
}

/** Contrôle des étapes 1 à 4 puis charge transmise au serveur ; `step` : étape à corriger. */
export function buildCampaignInput(
  draft: CampaignDraft,
  ctx: WizardContext
): { ok: true; value: CampaignInput } | { ok: false; step: number; error: string } {
  for (const step of [1, 2, 3, 4]) {
    const error = validateWizardStep(step, draft, ctx);
    if (error) return { ok: false, step, error };
  }
  const start = parseDateInput(draft.startText);
  const end = parseDateInput(draft.endText);
  const marketableQuantity = parseCampaignNumber(draft.quantityText);
  const minOrder = parseMinOrderQuantity(draft.minOrderQuantityText, marketableQuantity);
  const iso = (text: string) => {
    const r = parseDateInput(text);
    return r.ok ? r.value : null;
  };
  return {
    ok: true,
    value: {
      productionId: draft.productionId,
      title: draft.title.trim(),
      description: draft.description.trim() || null,
      marketableQuantity,
      unitPrice: parseCampaignNumber(draft.unitPriceText),
      currency: draft.currency,
      minOrderQuantity: minOrder.ok ? minOrder.value : DEFAULT_MIN_ORDER_QUANTITY,
      startDate: (start.ok && start.value) || "",
      endDate: end.ok ? end.value : null,
      availabilityPeriod: draft.availabilityPeriod.trim() || null,
      status: draft.status,
      destinations: draft.destinations.map((d) => ({
        id: d.id,
        provinceId: d.provinceId,
        cityName: d.cityName.trim(),
        expectedArrivalDate: iso(d.arrivalText) ?? "",
        orderDeadlineDate: iso(d.deadlineText),
        depots: d.depots.map((dep) => ({
          id: dep.id,
          name: dep.name.trim(),
          commune: dep.commune.trim(),
          quartier: dep.quartier.trim() || null,
          address: dep.address.trim(),
          complement: dep.complement.trim() || null,
        })),
      })),
    },
  };
}

/** Demande observée pour une province et le produit de la production choisie. */
export function provinceDemand(
  demands: readonly ProvinceDemand[] | null,
  productId: string | undefined,
  provinceId: string
): ProvinceDemand | undefined {
  if (!demands || !productId) return undefined;
  return demands.find((d) => d.productId === productId && d.provinceId === provinceId);
}
