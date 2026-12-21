/**
 * `CompanyCampaignService` sur Supabase (espace Société), LECTURES seulement (2026-12-06). Mêmes
 * requêtes que le Web : src/lib/queries/campaigns.ts (getCompanyCampaigns, getCompanyCampaignById).
 *
 * - Statut : celui enregistré en base (`stored_status` du Web) ; le statut affiché est calculé par
 *   le mobile (effectiveCampaignStatus).
 * - Quantité réservée : réservations « active » ou « confirmed » (isConsumingReservation du Web).
 * - Zones de livraison héritées (campaign_delivery_zones) : lues comme sur le Web. Avec MP-6, la
 *   société reste autorisée à lire celles de ses campagnes (banc combiné : « société A 1/1/1 »).
 * - Formulaire de création (2026-12-07) : lectures de la page du Web (new/page.tsx et
 *   getCompanyEligibleProductions) : productions récoltées et leur disponibilité (RPC
 *   get_productions_campaign_availability, par lots ; erreur → disponibilité inconnue, jamais de
 *   valeur de repli), provinces du pays de la société, demande agrégée (vue anonymisée ; illisible → null).
 * - Création (W2, 2026-12-07) : SEULEMENT par public.create_campaign_with_destinations (MP-4, appliquée
 *   en production le 2026-12-14, ADR-099) : campagne, zones, destinations, dépôts et notification d'ouverture en
 *   une transaction, sous RLS et déclencheurs (A3, D2, B5 contrôlés aussi par la fonction). Fonction
 *   absente → NOT_CONNECTED, rien n'est écrit (pas de chemin direct non atomique sur le mobile).
 * - Statut, réouverture, report (2026-12-07) : mêmes écritures que le Web en production
 *   (updateCampaignStatusAction : pré-contrôles, écriture directe sous campaigns_manage et déclencheurs
 *   032, notification séparée ; reopenCampaignAction : reopen_campaign, dont les contrôles et messages
 *   sont ceux de l'action ; updateDestinationArrivalDateAction : update_destination_arrival_date). Aucune
 *   migration requise ; 038 ne modifie aucune de ces fonctions.
 * - Modification (phase Mobile, 2026-12-19) : mêmes contrôles et même écriture que updateCampaignAction
 *   du Web : lecture de la campagne de la société, contrôles du serveur dans l'ordre du Web, volume
 *   disponible hors de cette campagne (A3, D4), plan des destinations (rules/destinationSync.ts, copie
 *   du Web), refus d'une réouverture sans report (C3), destinations et dépôts liés à des commandes, puis
 *   UNE écriture atomique par public.update_campaign_with_destinations (MP-5, appliquée en production
 *   le 2026-12-14, ADR-098, et sur l'essai). Fonction absente → NOT_CONNECTED, rien n'est écrit. Sur le
 *   téléphone, l'écriture reste fermée par le verrou tant que la porte G3-2 n'est pas ouverte.
 * - Lien public : adresse du site.
 */
import type {
  CampaignAvailability,
  CampaignEditContext,
  CampaignFormContext,
  CampaignInput,
  CompanyCampaignDestination,
  CompanyCampaignItem,
  EligibleProduction,
  ProvinceDemand,
  ReopenInput,
} from "@/domain/companyCampaigns";
import { isCampaignEffectivelyOpen, parseMinOrderQuantity } from "@/domain/companyCampaigns";
import { normalizeStatus, type CampaignStatus } from "@/domain/status";
import { fail, ok, type CompanyCampaignService, type Result, type ServerMessage } from "../contracts";
import { isMalformedId } from "./campaigns";
import type { DbClient, DbError } from "./client";
import { currentUserId, requireCompanyId } from "./companyShared";
import { failFrom, fromThrown } from "./errors";
import { num, one, text, type Row } from "./resellerShared";
import { chunkIds, toProductionAvailability, type ProductionCampaignAvailability } from "./rules/campaignAvailability";
import { planDestinationSync, type ExistingDestination } from "./rules/destinationSync";
import { isMissingRpcFunction } from "./rules/demandRpc";

export const COMPANY_CAMPAIGNS_LOAD_FAILED_MESSAGE = "Lecture des campagnes de la société impossible.";
export const COMPANY_CAMPAIGN_LOAD_FAILED_MESSAGE = "Lecture de la campagne impossible.";
export const COMPANY_CAMPAIGN_NOT_FOUND_MESSAGE = "Campagne introuvable.";
export const CAMPAIGN_FORM_LOAD_FAILED_MESSAGE = "Lecture des données du formulaire de campagne impossible.";
/** Refus de droit (42501) : message du Web (toUserFacingDbError), pas le message générique de lecture. */
export const CAMPAIGN_FORBIDDEN_MESSAGE = "Action non autorisée sur cette campagne.";
export const CAMPAIGN_CREATE_FAILED_MESSAGE =
  "L'enregistrement de la campagne a échoué. Aucune modification n'a été enregistrée. Veuillez réessayer.";
export const CAMPAIGN_CREATE_NOT_AVAILABLE_MESSAGE =
  "Action pas encore disponible dans l'application (création de campagne : migration MP-4 non appliquée). Utilisez le site Web Radiza.";
export const CAMPAIGN_STATUS_FAILED_MESSAGE = "La modification du statut de la campagne a échoué. Veuillez réessayer.";
export const CAMPAIGN_STATUS_CHECK_FAILED_MESSAGE =
  "Impossible de vérifier la production de la campagne. Le statut n'a pas été modifié. Veuillez réessayer.";
export const CAMPAIGN_STATUS_NOT_FOUND_MESSAGE =
  "Le statut n'a pas pu être modifié : campagne introuvable ou accès non autorisé.";
export const CAMPAIGN_NO_ZONE_MESSAGE =
  "Impossible d'ouvrir une campagne commerciale sans aucune province de livraison définie.";
export const CAMPAIGN_END_PASSED_MESSAGE =
  "Impossible d'ouvrir une campagne commerciale dont la date de fin est déjà passée.";
export const CAMPAIGN_ALL_EXPIRED_MESSAGE =
  "Impossible d'ouvrir une campagne dont toutes les destinations sont déjà expirées.";
export const CAMPAIGN_REOPEN_FAILED_MESSAGE = "La réouverture de la campagne a échoué. Veuillez réessayer.";
export const DESTINATION_POSTPONE_FAILED_MESSAGE = "La modification de la date d'arrivée a échoué. Veuillez réessayer.";

/** PRODUCTION_STATUS_LABELS de src/lib/actions/campaigns.ts (message D2 du Web). */
const PRODUCTION_STATUS_LABELS: Record<string, string> = {
  draft: "brouillon",
  planned: "planifiée",
  growing: "en culture",
  harvested: "récoltée",
  cancelled: "annulée",
};

/** statusLabels de updateCampaignStatusAction. */
const STATUS_DONE_LABELS: Record<CampaignStatus, string> = {
  draft: "remise en brouillon",
  active: "ouverte aux revendeurs",
  paused: "suspendue",
  completed: "clôturée",
  cancelled: "annulée",
};

/** Productions récoltées de la société (getCompanyEligibleProductions, colonnes utiles au mobile). */
export const ELIGIBLE_PRODUCTION_COLUMNS = "id, title, product_id, expected_quantity, unit, product:products (name)";
/** Demande agrégée (vue anonymisée) : colonnes nommées, jamais « * ». */
export const CAMPAIGN_DEMAND_COLUMNS = "product_id, province_id, unit, total_demanded_quantity";

const todayUtc = () => new Date().toISOString().split("T")[0] ?? "";

/** Erreur d'une écriture de campagne : 42501 → message du Web ; P0001 tel quel ; sinon message de repli. */
const rows = (value: unknown): Row[] => (Array.isArray(value) ? (value as Row[]) : []);

function campaignWriteFail<T = never>(error: DbError, fallback: string): Result<T> {
  if (error.code === "42501") return fail("FORBIDDEN", CAMPAIGN_FORBIDDEN_MESSAGE);
  return failFrom(error, fallback);
}

/** Notification d'ouverture, second appel comme sur le Web : son échec n'annule pas l'écriture faite. */
async function notifyOpened(db: DbClient, campaignId: string): Promise<void> {
  try {
    await db.rpc("notify_resellers_on_campaign_opened", { p_campaign_id: campaignId });
  } catch {
    // Même comportement que le Web (avertissement journalisé, aucune annulation).
  }
}

// ─── Modification (updateCampaignAction du Web) ──────────────────────────────────────────────────
export const CAMPAIGN_UPDATE_FAILED_MESSAGE =
  "La mise à jour de la campagne a échoué. Aucune modification n'a été enregistrée. Veuillez réessayer.";
export const CAMPAIGN_UPDATE_READ_FAILED_MESSAGE =
  "Impossible de lire la campagne. Aucune modification n'a été enregistrée. Veuillez réessayer.";
export const CAMPAIGN_UPDATE_NOT_FOUND_MESSAGE = "Campagne introuvable ou non autorisée.";
export const CAMPAIGN_UPDATE_NOT_AVAILABLE_MESSAGE =
  "Action pas encore disponible dans l'application (modification de campagne : migration MP-5 non appliquée). Utilisez le site Web Radiza.";
export const CAMPAIGN_UPDATED_MESSAGE = "Campagne commerciale mise à jour avec succès !";
export const AVAILABILITY_CHECK_FAILED_MESSAGE =
  "Impossible de vérifier le volume encore disponible sur la production. Aucune modification n'a été enregistrée. Veuillez réessayer.";
/** getProductionAvailabilityAction du Web (ouverture du formulaire de modification). */
export const EDIT_AVAILABILITY_UNREADABLE_MESSAGE =
  "La disponibilité de la production est momentanément illisible. Veuillez réessayer.";
export const EDIT_PRODUCTION_NOT_FOUND_MESSAGE = "Production introuvable ou non autorisée.";
export const DESTINATIONS_READ_FAILED_MESSAGE =
  "Impossible de lire les destinations actuelles de la campagne. Aucune modification n'a été enregistrée. Veuillez réessayer.";
export const LINKED_ORDERS_CHECK_FAILED_MESSAGE =
  "Impossible de vérifier les commandes liées aux destinations. Aucune modification n'a été enregistrée. Veuillez réessayer.";
export const DESTINATION_LINKED_TO_ORDERS_MESSAGE =
  "Une destination que vous avez retirée est liée à des commandes existantes. Conservez-la dans la campagne (vous pouvez avancer sa date limite de commande) puis réessayez.";
export const DEPOT_LINKED_TO_ORDERS_MESSAGE =
  "Un point de dépôt que vous avez retiré est lié à des commandes existantes. Conservez-le dans la campagne puis réessayez.";
export const REOPEN_WITHOUT_POSTPONEMENT_MESSAGE =
  "Toutes les destinations de cette campagne sont expirées : l'ajout ou la suppression de destinations ne permet pas de la rouvrir. Reportez la date limite d'une destination existante (« Rouvrir la campagne »).";
export const NO_DESTINATION_MESSAGE = "Au moins une province ou destination de livraison doit être sélectionnée.";

/** Destination transmise au plan, aux clés du Web (ParsedDestination de campaigns.ts). */
export interface ParsedDepot {
  id?: string;
  name?: string;
  commune?: string;
  quartier?: string;
  address?: string;
  complement?: string;
}
export interface ParsedDestination {
  id?: string;
  province_id?: string;
  city_name?: string;
  expected_arrival_date?: string;
  order_deadline_date?: string | null;
  depots?: ParsedDepot[];
}

const clean = (value: unknown): string => (typeof value === "string" ? value.trim() : "");

/** Saisie du mobile → destinations aux clés du Web ; aucun identifiant vide n'est transmis. */
export function toParsedDestinations(input: CampaignInput): ParsedDestination[] {
  return input.destinations.map((d) => ({
    ...(d.id ? { id: d.id } : {}),
    province_id: d.provinceId,
    city_name: d.cityName,
    expected_arrival_date: d.expectedArrivalDate,
    order_deadline_date: d.orderDeadlineDate,
    depots: d.depots.map((dp) => ({
      ...(dp.id ? { id: dp.id } : {}),
      name: dp.name,
      commune: dp.commune,
      ...(dp.quartier ? { quartier: dp.quartier } : {}),
      address: dp.address,
      ...(dp.complement ? { complement: dp.complement } : {}),
    })),
  }));
}

/** validateDestinations du Web (FUN-07) : mêmes contrôles, même ordre, mêmes messages. */
export function validateDestinations(destinations: ParsedDestination[]): string | null {
  const seenCities = new Set<string>();
  for (let i = 0; i < destinations.length; i++) {
    const dest = destinations[i];
    if (!dest) continue;
    const city = clean(dest.city_name);
    const label = city || `n°${i + 1}`;
    if (!city) return `Veuillez renseigner la ville de la destination n°${i + 1}.`;
    if (!clean(dest.province_id)) return `Veuillez sélectionner la province de la destination ${label}.`;
    if (!clean(dest.expected_arrival_date)) return `Veuillez renseigner la date prévue d'arrivée pour la destination ${label}.`;
    // Miroir de la contrainte uq_campaign_destinations_city (campaign_id, city_name)
    if (seenCities.has(city)) return `La ville ${city} figure plusieurs fois parmi les destinations.`;
    seenCities.add(city);
    const depots = Array.isArray(dest.depots) ? dest.depots : [];
    for (let j = 0; j < depots.length; j++) {
      const depot = depots[j];
      if (!depot) continue;
      if (!clean(depot.name)) return `Veuillez renseigner le nom du dépôt n°${j + 1} à ${city}.`;
      if (!clean(depot.commune)) return `Veuillez renseigner la commune du dépôt n°${j + 1} à ${city}.`;
      if (!clean(depot.address)) return `Veuillez renseigner l'adresse (rue, avenue ou marché) du dépôt n°${j + 1} à ${city}.`;
    }
  }
  return null;
}

/** Contrôles du serveur de updateCampaignAction, dans l'ordre du Web ; message ou null. */
export function validateCampaignUpdate(input: CampaignInput, destinations: ParsedDestination[], today: string): string | null {
  if (!input.title || input.title.trim().length < 3) return "Le titre doit comporter au moins 3 caractères.";
  if (Number.isNaN(input.marketableQuantity) || input.marketableQuantity <= 0) return "La quantité commercialisée doit être positive.";
  if (Number.isNaN(input.unitPrice) || input.unitPrice <= 0) return "Le prix unitaire doit être positif.";
  const minOrder = parseMinOrderQuantity(input.minOrderQuantity, input.marketableQuantity);
  if (!minOrder.ok) return minOrder.error;
  if (input.endDate && input.endDate < today) return "La date de clôture ne peut pas être dans le passé.";
  if (input.endDate && input.startDate && new Date(input.endDate) < new Date(input.startDate)) {
    return "La date de fin ne peut être antérieure à la date de début.";
  }
  const destinationsError = validateDestinations(destinations);
  if (destinationsError) return destinationsError;
  for (const d of destinations) {
    if (d.expected_arrival_date && d.expected_arrival_date < today) {
      return `La date prévue d'arrivée pour la destination ${clean(d.city_name)} ne peut pas être dans le passé.`;
    }
    if (d.order_deadline_date && d.order_deadline_date < today) {
      return `La date limite de commande pour la destination ${clean(d.city_name)} ne peut pas être dans le passé.`;
    }
  }
  return null;
}

const formatQty = (value: number): string => value.toLocaleString("fr-FR");

/** Message A3 aligné sur celui du déclencheur guard_campaign_business_rules (texte du Web). */
export function insufficientVolumeMessage(availability: ProductionCampaignAvailability): string {
  return `Volume insuffisant sur la production : ${formatQty(availability.committed_quantity)} ${availability.unit} déjà engagé(s) sur ${formatQty(availability.expected_quantity)} ${availability.unit} ; disponible pour cette campagne : ${formatQty(availability.available_quantity)} ${availability.unit}.`;
}

/** toUserFacingDbError du Web pour l'écriture de la campagne. */
export function campaignUpdateFail<T = never>(error: DbError, fallback: string): Result<T> {
  const msg = (error.message || "").trim();
  switch (error.code) {
    case "23505":
      return fail(
        "CONFLICT",
        msg.includes("uq_campaign_destinations_city")
          ? "Une même ville ne peut figurer qu'une seule fois parmi les destinations d'une campagne."
          : "Cet enregistrement existe déjà."
      );
    case "23503":
      return fail("VALIDATION", "Une référence est invalide (province, production, destination ou dépôt introuvable).");
    case "23502":
      return fail("VALIDATION", "Un champ obligatoire est manquant.");
    case "23514":
      return fail(
        "VALIDATION",
        msg.includes("currency")
          ? "Devise non prise en charge : seules les devises CDF et USD sont acceptées."
          : "Une valeur saisie ne respecte pas les contraintes de la plateforme."
      );
    default:
      return campaignWriteFail(error, fallback);
  }
}

/** Volume engageable d'une production, la campagne exclue (readProductionAvailability du Web). */
async function readProductionAvailability(
  db: DbClient,
  productionId: string,
  excludeCampaignId: string
): Promise<{ ok: true; availability: ProductionCampaignAvailability | null } | { ok: false; error: DbError }> {
  const { data, error } = await db.rpc("get_productions_campaign_availability", {
    p_production_ids: [productionId],
    p_exclude_campaign_id: excludeCampaignId,
  });
  if (error) return { ok: false, error };
  const row = rows(data).find((r) => text(r.production_id) === productionId);
  return { ok: true, availability: row ? toProductionAvailability(row as Parameters<typeof toProductionAvailability>[0]) : null };
}

/** Une commande au moins sur ces destinations ou dépôts (colonne destination_id ou depot_id). */
async function hasLinkedOrder(
  db: DbClient,
  column: "destination_id" | "depot_id",
  ids: string[]
): Promise<{ ok: true; found: boolean } | { ok: false; error: DbError }> {
  if (ids.length === 0) return { ok: true, found: false };
  const { data, error } = await db.from("orders").select("id").in(column, ids).limit(1);
  if (error) return { ok: false, error };
  return { ok: true, found: rows(data).length > 0 };
}

/** Arguments de create_campaign_with_destinations (mêmes clés que createCampaignAction du Web). */
export function createCampaignArgs(input: CampaignInput) {
  const provinceIds = Array.from(new Set(input.destinations.map((d) => d.provinceId).filter(Boolean)));
  return {
    p_production_id: input.productionId,
    p_fields: {
      title: input.title,
      description: input.description,
      marketable_quantity: input.marketableQuantity,
      unit_price: input.unitPrice,
      currency: input.currency,
      min_order_quantity: input.minOrderQuantity,
      start_date: input.startDate,
      end_date: input.endDate,
      availability_period: input.availabilityPeriod,
      status: input.status,
    },
    p_province_ids: provinceIds,
    p_destinations: input.destinations.map((d) => ({
      province_id: d.provinceId,
      city_name: d.cityName,
      expected_arrival_date: d.expectedArrivalDate,
      order_deadline_date: d.orderDeadlineDate || null,
      depots: d.depots.map((dep) => ({
        name: dep.name,
        commune: dep.commune,
        quartier: dep.quartier,
        address: dep.address,
        complement: dep.complement,
      })),
    })),
  };
}

/** getCompanyCampaigns / getCompanyCampaignById du Web. */
export const COMPANY_CAMPAIGN_COLUMNS = `
      id,
      company_id,
      production_id,
      product_id,
      title,
      description,
      marketable_quantity,
      unit,
      unit_price,
      currency,
      min_order_quantity,
      start_date,
      end_date,
      availability_period,
      status,
      created_at,
      product:products!inner (
        id,
        name,
        category,
        default_unit,
        image_url
      ),
      production:productions!inner (
        id,
        title,
        main_image_url,
        expected_quantity,
        unit,
        status
      ),
      delivery_zones:campaign_delivery_zones (
        id,
        province_id,
        provinces (
          id,
          name
        )
      ),
      destinations:campaign_destinations (
        id,
        province_id,
        city_name,
        expected_arrival_date,
        order_deadline_date,
        previous_arrival_date,
        created_at,
        provinces (
          id,
          name
        ),
        depots:campaign_depots (
          id,
          name,
          commune,
          quartier,
          address,
          complement,
          created_at
        )
      ),
      stock_reservations (
        id,
        quantity,
        status
      )
    `;

/** isConsumingReservation (src/lib/utils/stockRules.ts du Web). */
export const isConsumingReservation = (status: unknown) => status === "active" || status === "confirmed";

function toDestination(d: Row): CompanyCampaignDestination | null {
  const id = text(d.id);
  if (!id) return null;
  return {
    id,
    provinceId: text(d.province_id) ?? "",
    provinceName: text(one(d.provinces)?.name),
    cityName: text(d.city_name) ?? "",
    expectedArrivalDate: text(d.expected_arrival_date),
    previousArrivalDate: text(d.previous_arrival_date),
    orderDeadlineDate: text(d.order_deadline_date),
    depots: rows(d.depots)
      .filter((p) => text(p.id))
      .map((p) => ({
        id: text(p.id) ?? "",
        name: text(p.name) ?? "",
        commune: text(p.commune) ?? "",
        quartier: text(p.quartier),
        address: text(p.address) ?? "",
        complement: text(p.complement),
      })),
  };
}

export function toCompanyCampaignItem(row: Row): CompanyCampaignItem | null {
  const id = text(row.id);
  const product = one(row.product);
  const production = one(row.production);
  if (!id || !product || !production) return null;
  const marketable = num(row.marketable_quantity);
  const reserved = rows(row.stock_reservations)
    .filter((r) => isConsumingReservation(r.status))
    .reduce((sum, r) => sum + num(r.quantity), 0);
  const createdAt = (d: Row) => text(d.created_at) ?? "";
  return {
    id,
    title: text(row.title) ?? "",
    description: text(row.description),
    productionId: text(row.production_id) ?? text(production.id) ?? "",
    productionTitle: text(production.title) ?? "",
    productionStatus: normalizeStatus("production", text(production.status)),
    productionExpectedQuantity: num(production.expected_quantity),
    productionUnit: text(production.unit) ?? "",
    productName: text(product.name) ?? "",
    category: text(product.category) ?? "",
    imageUrl: text(production.main_image_url) ?? text(product.image_url),
    marketableQuantity: marketable,
    reservedQuantity: reserved,
    availableQuantity: Math.max(0, marketable - reserved),
    unit: text(row.unit) ?? "",
    unitPrice: num(row.unit_price),
    currency: text(row.currency) ?? "",
    minOrderQuantity: num(row.min_order_quantity, 1) || 1,
    startDate: text(row.start_date) ?? "",
    endDate: text(row.end_date),
    availabilityPeriod: text(row.availability_period),
    status: normalizeStatus("campaign", text(row.status)),
    destinations: rows(row.destinations)
      .sort((a, b) => createdAt(a).localeCompare(createdAt(b)))
      .map(toDestination)
      .filter((d): d is CompanyCampaignDestination => d !== null),
    zones: rows(row.delivery_zones)
      .map((z) => ({ provinceId: text(z.province_id) ?? "", provinceName: text(one(z.provinces)?.name) ?? "" }))
      .filter((z) => z.provinceId !== ""),
  };
}

export function createSupabaseCompanyCampaignService(db: DbClient, options: { webUrl?: string | null } = {}): CompanyCampaignService {
  const service: CompanyCampaignService = {
    async listMine() {
      const company = await requireCompanyId(db, COMPANY_CAMPAIGNS_LOAD_FAILED_MESSAGE);
      if (!company.ok) return company;
      try {
        const { data, error } = await db
          .from("campaigns")
          .select(COMPANY_CAMPAIGN_COLUMNS)
          .eq("company_id", company.data)
          .order("created_at", { ascending: false });
        if (error) return failFrom(error, COMPANY_CAMPAIGNS_LOAD_FAILED_MESSAGE);
        return ok(rows(data).map(toCompanyCampaignItem).filter((c): c is CompanyCampaignItem => c !== null));
      } catch (thrown) {
        return failFrom(fromThrown(thrown), COMPANY_CAMPAIGNS_LOAD_FAILED_MESSAGE);
      }
    },

    async getMine(campaignId: string): Promise<Result<CompanyCampaignItem>> {
      const company = await requireCompanyId(db, COMPANY_CAMPAIGN_LOAD_FAILED_MESSAGE);
      if (!company.ok) return company;
      try {
        const { data, error } = await db
          .from("campaigns")
          .select(COMPANY_CAMPAIGN_COLUMNS)
          .eq("id", campaignId)
          .eq("company_id", company.data)
          .maybeSingle();
        if (error) {
          if (isMalformedId(error)) return fail("NOT_FOUND", COMPANY_CAMPAIGN_NOT_FOUND_MESSAGE);
          return failFrom(error, COMPANY_CAMPAIGN_LOAD_FAILED_MESSAGE);
        }
        const campaign = data ? toCompanyCampaignItem(data as Row) : null;
        return campaign ? ok(campaign) : fail("NOT_FOUND", COMPANY_CAMPAIGN_NOT_FOUND_MESSAGE);
      } catch (thrown) {
        return failFrom(fromThrown(thrown), COMPANY_CAMPAIGN_LOAD_FAILED_MESSAGE);
      }
    },

    async publicLink(campaignId: string) {
      const base = (options.webUrl ?? "").replace(/\/+$/, "");
      if (!base) return fail("NOT_CONNECTED", "Adresse du site Web non configurée.");
      return ok(`${base}/campaigns/${encodeURIComponent(campaignId)}`);
    },

    async getFormContext(): Promise<Result<CampaignFormContext>> {
      const company = await requireCompanyId(db, CAMPAIGN_FORM_LOAD_FAILED_MESSAGE);
      if (!company.ok) return company;
      try {
        const [companyRow, productionRows, demandRows] = await Promise.all([
          db.from("companies").select("country_id").eq("id", company.data).single(),
          db
            .from("productions")
            .select(ELIGIBLE_PRODUCTION_COLUMNS)
            .eq("company_id", company.data)
            .eq("status", "harvested")
            .order("created_at", { ascending: false }),
          db.from("v_market_demands_aggregated").select(CAMPAIGN_DEMAND_COLUMNS).order("total_demanded_quantity", { ascending: false }),
        ]);
        // Sans pays ni productions lisibles, le formulaire serait trompeur : pas de faux vide.
        if (companyRow.error) return failFrom(companyRow.error, CAMPAIGN_FORM_LOAD_FAILED_MESSAGE);
        if (productionRows.error) return failFrom(productionRows.error, CAMPAIGN_FORM_LOAD_FAILED_MESSAGE);
        const countryId = text((companyRow.data as Row | null)?.country_id);
        let provinces: { id: string; name: string }[] = [];
        if (countryId) {
          const read = await db.from("provinces").select("id, name").eq("country_id", countryId).order("name");
          if (read.error) return failFrom(read.error, CAMPAIGN_FORM_LOAD_FAILED_MESSAGE);
          provinces = rows(read.data)
            .map((p) => ({ id: text(p.id) ?? "", name: text(p.name) ?? "" }))
            .filter((p) => p.id !== "");
        }

        const harvested = rows(productionRows.data).filter((p) => text(p.id));
        const byId = new Map<string, ReturnType<typeof toProductionAvailability>>();
        let availabilityFailed = false;
        for (const ids of chunkIds(harvested.map((p) => text(p.id) ?? ""))) {
          const read = await db.rpc("get_productions_campaign_availability", { p_production_ids: ids });
          if (read.error) {
            availabilityFailed = true;
            break;
          }
          for (const row of rows(read.data)) {
            const parsed = toProductionAvailability(row as Parameters<typeof toProductionAvailability>[0]);
            byId.set(parsed.production_id, parsed);
          }
        }
        const productions: EligibleProduction[] = harvested.map((p) => {
          const id = text(p.id) ?? "";
          const availability = availabilityFailed ? undefined : byId.get(id);
          return {
            id,
            title: text(p.title) ?? "",
            productId: text(p.product_id) ?? "",
            productName: text(one(p.product)?.name) || "Produit",
            expectedQuantity: num(p.expected_quantity),
            unit: text(p.unit) ?? "",
            committedQuantity: availability ? availability.committed_quantity : null,
            availableQuantity: availability ? availability.available_quantity : null,
          };
        });

        const demands: ProvinceDemand[] | null = demandRows.error
          ? null
          : rows(demandRows.data)
              .map((d) => ({
                productId: text(d.product_id) ?? "",
                provinceId: text(d.province_id) ?? "",
                totalQuantity: num(d.total_demanded_quantity),
                unit: text(d.unit) ?? "",
              }))
              .filter((d) => d.productId !== "" && d.provinceId !== "");
        return ok({ productions, provinces, demands });
      } catch (thrown) {
        return failFrom(fromThrown(thrown), CAMPAIGN_FORM_LOAD_FAILED_MESSAGE);
      }
    },

    /**
     * Page de modification du Web : campagne de la société, mêmes lectures que le formulaire de
     * création, puis disponibilité de la production SANS cette campagne (D4). Une disponibilité
     * illisible n'est jamais remplacée par une valeur : le formulaire bloque l'étape 1 avec le message.
     */
    async getEditContext(campaignId: string): Promise<Result<CampaignEditContext>> {
      const [campaign, context] = await Promise.all([service.getMine(campaignId), service.getFormContext()]);
      if (!campaign.ok) return campaign;
      if (!context.ok) return context;
      const fallbackUnit = campaign.data.productionUnit || campaign.data.unit || "tonne";
      const unreadable = (error: string): CampaignAvailability => ({
        available: null,
        committed: null,
        expected: null,
        unit: fallbackUnit,
        error,
      });
      let availability: CampaignAvailability;
      try {
        const read = await readProductionAvailability(db, campaign.data.productionId, campaignId);
        availability = !read.ok
          ? unreadable(EDIT_AVAILABILITY_UNREADABLE_MESSAGE)
          : !read.availability
            ? unreadable(EDIT_PRODUCTION_NOT_FOUND_MESSAGE)
            : {
                available: read.availability.available_quantity,
                committed: read.availability.committed_quantity,
                expected: read.availability.expected_quantity,
                unit: read.availability.unit || fallbackUnit,
                error: null,
              };
      } catch {
        availability = unreadable(EDIT_AVAILABILITY_UNREADABLE_MESSAGE);
      }
      return ok({ ...context.data, campaign: campaign.data, availability });
    },

    async create(input: CampaignInput): Promise<Result<ServerMessage & { id: string }>> {
      const user = await currentUserId(db, CAMPAIGN_CREATE_FAILED_MESSAGE);
      if (!user.ok) return user;
      try {
        const { data, error } = await db.rpc("create_campaign_with_destinations", createCampaignArgs(input));
        if (error) {
          if (isMissingRpcFunction(error)) return fail("NOT_CONNECTED", CAMPAIGN_CREATE_NOT_AVAILABLE_MESSAGE);
          return campaignWriteFail(error, CAMPAIGN_CREATE_FAILED_MESSAGE);
        }
        if (typeof data !== "string" || !data) return fail("UNKNOWN", CAMPAIGN_CREATE_FAILED_MESSAGE);
        return ok({
          id: data,
          message: input.status === "active" ? "Campagne commerciale ouverte avec succès !" : "Campagne enregistrée comme brouillon.",
        });
      } catch (thrown) {
        return failFrom(fromThrown(thrown), CAMPAIGN_CREATE_FAILED_MESSAGE);
      }
    },

    async update(campaignId: string, input: CampaignInput): Promise<Result<ServerMessage>> {
      const company = await requireCompanyId(db, CAMPAIGN_UPDATE_FAILED_MESSAGE);
      if (!company.ok) return company;
      try {
        // Vérification préalable de la campagne (société courante seulement).
        const current = await db
          .from("campaigns")
          .select("id, company_id, production_id, status, end_date, marketable_quantity, campaign_destinations(order_deadline_date)")
          .eq("id", campaignId)
          .eq("company_id", company.data)
          .maybeSingle();
        if (current.error) {
          if (isMalformedId(current.error)) return fail("NOT_FOUND", CAMPAIGN_UPDATE_NOT_FOUND_MESSAGE);
          return failFrom(current.error, CAMPAIGN_UPDATE_READ_FAILED_MESSAGE);
        }
        const row = current.data as Row | null;
        if (!row) return fail("NOT_FOUND", CAMPAIGN_UPDATE_NOT_FOUND_MESSAGE);

        const today = todayUtc();
        const destinations = toParsedDestinations(input);
        const provinceIds = Array.from(new Set(destinations.map((d) => clean(d.province_id)).filter(Boolean)));
        const invalid = validateCampaignUpdate(input, destinations, today);
        if (invalid) return fail("VALIDATION", invalid);
        const minOrder = parseMinOrderQuantity(input.minOrderQuantity, input.marketableQuantity);
        const minOrderQuantity = minOrder.ok ? minOrder.value : input.minOrderQuantity;

        // A3 / D4 : volume de la production HORS cette campagne, pour un engagement nouveau ou accru.
        const status = text(row.status) ?? "";
        const storedDeadlines = rows(row.campaign_destinations).map((d) => ({ orderDeadlineDate: text(d.order_deadline_date) }));
        const previousQuantity = num(row.marketable_quantity);
        const wasOpen = isCampaignEffectivelyOpen({ status, endDate: text(row.end_date), destinations: storedDeadlines }, today);
        const willBeOpen = isCampaignEffectivelyOpen(
          {
            status,
            endDate: input.endDate,
            destinations:
              destinations.length > 0
                ? destinations.map((d) => ({ orderDeadlineDate: d.order_deadline_date || null }))
                : storedDeadlines,
          },
          today
        );
        if (willBeOpen && (input.marketableQuantity > previousQuantity || !wasOpen)) {
          const read = await readProductionAvailability(db, text(row.production_id) ?? "", campaignId);
          if (!read.ok) return failFrom(read.error, AVAILABILITY_CHECK_FAILED_MESSAGE);
          if (read.availability && input.marketableQuantity > read.availability.available_quantity) {
            return fail("CONFLICT", insufficientVolumeMessage(read.availability));
          }
        }

        if (provinceIds.length === 0 && destinations.length === 0) return fail("VALIDATION", NO_DESTINATION_MESSAGE);

        // Plan des destinations et dépôts, AVANT toute écriture (FUN-11, C-6).
        let destinationPlan: Record<string, unknown> | null = null;
        if (destinations.length > 0) {
          const [destRes, depotRes] = await Promise.all([
            db.from("campaign_destinations").select("id, city_name, order_deadline_date").eq("campaign_id", campaignId),
            db.from("campaign_depots").select("id, campaign_destination_id").eq("campaign_id", campaignId),
          ]);
          const readError = destRes.error ?? depotRes.error;
          if (readError) return failFrom(readError, DESTINATIONS_READ_FAILED_MESSAGE);
          const existingDests: ExistingDestination[] = rows(destRes.data)
            .map((d) => ({ id: text(d.id) ?? "", city_name: text(d.city_name) ?? "", order_deadline_date: text(d.order_deadline_date) }))
            .filter((d) => d.id !== "");
          const existingDestIds = existingDests.map((d) => d.id);
          const existingDepots = rows(depotRes.data)
            .map((d) => ({ id: text(d.id) ?? "", campaign_destination_id: text(d.campaign_destination_id) ?? "" }))
            .filter((d) => d.id !== "");

          const syncPlan = planDestinationSync(existingDests, destinations, today);
          const destsToDelete = [...syncPlan.earlyDeletes, ...syncPlan.deletes];

          // C3 / R-4 : seul le report d'une destination existante peut rouvrir la campagne.
          if (status !== "cancelled" && syncPlan.reopensWithoutPostponement) {
            return fail("CONFLICT", REOPEN_WITHOUT_POSTPONEMENT_MESSAGE);
          }

          // Dépôts retirés d'une destination conservée (seulement si des dépôts sont transmis pour elle) ;
          // une destination reprise perd tous les dépôts qui ne lui sont pas transmis.
          const depotsToDelete: string[] = [];
          for (const dest of syncPlan.resolved) {
            if (!dest.id || !existingDestIds.includes(dest.id)) continue;
            const reused = syncPlan.reusedIds.includes(dest.id);
            if (!reused && (!dest.depots || dest.depots.length === 0)) continue;
            const submittedDepotIds = (dest.depots || []).map((dp) => dp.id).filter(Boolean) as string[];
            existingDepots
              .filter((dp) => dp.campaign_destination_id === dest.id && !submittedDepotIds.includes(dp.id))
              .forEach((dp) => depotsToDelete.push(dp.id));
          }
          // Les dépôts d'une destination supprimée disparaissent avec elle (ON DELETE CASCADE).
          const cascadedDepotIds = existingDepots.filter((dp) => destsToDelete.includes(dp.campaign_destination_id)).map((dp) => dp.id);

          // Une destination ou un dépôt référencé par des commandes n'est jamais supprimé (historique).
          const [onDest, onDepot] = await Promise.all([
            hasLinkedOrder(db, "destination_id", destsToDelete),
            hasLinkedOrder(db, "depot_id", [...depotsToDelete, ...cascadedDepotIds]),
          ]);
          if (!onDest.ok) return failFrom(onDest.error, LINKED_ORDERS_CHECK_FAILED_MESSAGE);
          if (!onDepot.ok) return failFrom(onDepot.error, LINKED_ORDERS_CHECK_FAILED_MESSAGE);
          if (onDest.found) return fail("CONFLICT", DESTINATION_LINKED_TO_ORDERS_MESSAGE);
          if (onDepot.found) return fail("CONFLICT", DEPOT_LINKED_TO_ORDERS_MESSAGE);

          const destinationRow = (dest: ParsedDestination) => ({
            id: dest.id ?? null,
            province_id: clean(dest.province_id),
            city_name: clean(dest.city_name),
            expected_arrival_date: dest.expected_arrival_date,
            order_deadline_date: dest.order_deadline_date || null,
          });
          const existingDepotIds = existingDepots.map((dp) => dp.id);
          destinationPlan = {
            early_deletes: syncPlan.earlyDeletes,
            updates_open: syncPlan.updatesKeepingOpen.map(destinationRow),
            inserts: syncPlan.inserts.map(destinationRow),
            updates_closing: syncPlan.updatesClosing.map(destinationRow),
            depot_deletes: depotsToDelete,
            deletes: syncPlan.deletes,
            depots: syncPlan.resolved.flatMap((dest) =>
              (dest.depots || []).map((depot) => ({
                city_name: clean(dest.city_name),
                id: depot.id && existingDepotIds.includes(depot.id) ? depot.id : null,
                name: clean(depot.name),
                commune: clean(depot.commune),
                quartier: clean(depot.quartier) || null,
                address: clean(depot.address),
                complement: clean(depot.complement) || null,
              }))
            ),
          };
        }

        // Écriture atomique (C-6) : champs, zones, destinations et dépôts dans une seule transaction.
        const { error } = await db.rpc("update_campaign_with_destinations", {
          p_campaign_id: campaignId,
          p_fields: {
            title: input.title.trim(),
            description: input.description,
            marketable_quantity: input.marketableQuantity,
            unit_price: input.unitPrice,
            currency: input.currency,
            min_order_quantity: minOrderQuantity,
            start_date: input.startDate,
            end_date: input.endDate,
            availability_period: input.availabilityPeriod,
          },
          p_province_ids: provinceIds,
          p_destination_plan: destinationPlan,
        });
        if (error) {
          if (isMissingRpcFunction(error)) return fail("NOT_CONNECTED", CAMPAIGN_UPDATE_NOT_AVAILABLE_MESSAGE);
          return campaignUpdateFail(error, CAMPAIGN_UPDATE_FAILED_MESSAGE);
        }
        return ok({ message: CAMPAIGN_UPDATED_MESSAGE });
      } catch (thrown) {
        return failFrom(fromThrown(thrown), CAMPAIGN_UPDATE_FAILED_MESSAGE);
      }
    },

    async setStatus(campaignId: string, status: CampaignStatus): Promise<Result<ServerMessage>> {
      const company = await requireCompanyId(db, CAMPAIGN_STATUS_FAILED_MESSAGE);
      if (!company.ok) return company;
      try {
        // D2 — ouverture ou suspension seulement sur une production récoltée (pré-contrôle du Web ;
        // le déclencheur guard_campaign_business_rules reste l'autorité).
        if (status === "active" || status === "paused") {
          const read = await db
            .from("campaigns")
            .select("id, status, production:productions(status)")
            .eq("id", campaignId)
            .eq("company_id", company.data)
            .maybeSingle();
          if (read.error) {
            if (isMalformedId(read.error)) return fail("NOT_FOUND", CAMPAIGN_STATUS_NOT_FOUND_MESSAGE);
            return failFrom(read.error, CAMPAIGN_STATUS_CHECK_FAILED_MESSAGE);
          }
          const current = read.data as Row | null;
          if (!current) return fail("NOT_FOUND", CAMPAIGN_STATUS_NOT_FOUND_MESSAGE);
          const productionStatus = text(one(current.production)?.status);
          if (current.status !== status && productionStatus !== "harvested") {
            const label = productionStatus ? PRODUCTION_STATUS_LABELS[productionStatus] || productionStatus : "inconnu";
            return fail(
              "VALIDATION",
              `Une campagne ne peut être créée ou ouverte que sur une production récoltée (statut actuel de la production : ${label}).`
            );
          }
        }

        // Ouverture : provinces de livraison, date de fin et destinations encore ouvertes (pré-contrôles du
        // Web). Une lecture en échec est signalée comme telle (le Web la confondait avec « aucune province »).
        if (status === "active") {
          const zones = await db.from("campaign_delivery_zones").select("id", { count: "exact", head: true }).eq("campaign_id", campaignId);
          if (zones.error) return failFrom(zones.error, CAMPAIGN_STATUS_CHECK_FAILED_MESSAGE);
          if (!zones.count) return fail("VALIDATION", CAMPAIGN_NO_ZONE_MESSAGE);
          const dates = await db
            .from("campaigns")
            .select("id, end_date, campaign_destinations (id, order_deadline_date)")
            .eq("id", campaignId)
            .eq("company_id", company.data)
            .single();
          if (dates.error) return failFrom(dates.error, CAMPAIGN_STATUS_CHECK_FAILED_MESSAGE);
          const campaign = dates.data as Row | null;
          if (campaign) {
            const today = todayUtc();
            const endDate = text(campaign.end_date);
            if (endDate && endDate < today) return fail("VALIDATION", CAMPAIGN_END_PASSED_MESSAGE);
            const destinations = rows(campaign.campaign_destinations);
            const deadline = (d: Row) => text(d.order_deadline_date);
            if (destinations.length > 0 && !destinations.some((d) => !deadline(d) || (deadline(d) ?? "") >= today)) {
              return fail("VALIDATION", CAMPAIGN_ALL_EXPIRED_MESSAGE);
            }
          }
        }

        // FUN-11 : 0 ligne modifiée = refus explicite, jamais de faux succès.
        const { data, error } = await db
          .from("campaigns")
          .update({ status })
          .eq("id", campaignId)
          .eq("company_id", company.data)
          .select("id");
        if (error) return campaignWriteFail(error, CAMPAIGN_STATUS_FAILED_MESSAGE);
        if (rows(data).length === 0) return fail("NOT_FOUND", CAMPAIGN_STATUS_NOT_FOUND_MESSAGE);
        if (status === "active") await notifyOpened(db, campaignId);
        return ok({ message: `Campagne commerciale ${STATUS_DONE_LABELS[status] ?? status} avec succès.` });
      } catch (thrown) {
        return failFrom(fromThrown(thrown), CAMPAIGN_STATUS_FAILED_MESSAGE);
      }
    },

    async reopen(campaignId: string, input: ReopenInput): Promise<Result<ServerMessage>> {
      const user = await currentUserId(db, CAMPAIGN_REOPEN_FAILED_MESSAGE);
      if (!user.ok) return user;
      // Contrôles faits par reopen_campaign (032), avec les messages de reopenCampaignAction : campagne de
      // la société, non annulée, non ouverte ; date de fin ; dates limites ; au moins une destination ouverte.
      const endDate = input.newEndDate && input.newEndDate.trim() !== "" ? input.newEndDate.trim() : null;
      try {
        const { data, error } = await db.rpc("reopen_campaign", {
          p_campaign_id: campaignId,
          p_new_end_date: endDate,
          p_destination_deadlines: input.deadlines.map((d) => ({
            destination_id: d.destinationId,
            order_deadline_date: d.orderDeadlineDate,
          })),
        });
        if (error) return campaignWriteFail(error, CAMPAIGN_REOPEN_FAILED_MESSAGE);
        const newStatus = typeof data === "string" ? data : null;
        if (newStatus === "active") await notifyOpened(db, campaignId);
        const message =
          newStatus === "active"
            ? "Campagne rouverte : elle est de nouveau ouverte aux commandes des revendeurs."
            : newStatus === "paused"
              ? "Campagne rouverte. Elle reste suspendue : réactivez-la pour accepter de nouvelles commandes."
              : newStatus === "draft"
                ? "Campagne rouverte. Elle reste en brouillon : ouvrez-la pour la rendre visible aux revendeurs."
                : "Campagne rouverte avec succès.";
        return ok({ message });
      } catch (thrown) {
        return failFrom(fromThrown(thrown), CAMPAIGN_REOPEN_FAILED_MESSAGE);
      }
    },

    async postponeDestination(destinationId: string, expectedArrivalDate: string, orderDeadlineDate: string | null) {
      const user = await currentUserId(db, DESTINATION_POSTPONE_FAILED_MESSAGE);
      if (!user.ok) return user;
      if (!destinationId || !expectedArrivalDate) return fail("VALIDATION", "Paramètres de modification de date manquants.");
      try {
        const { data, error } = await db.rpc("update_destination_arrival_date", {
          p_destination_id: destinationId,
          p_new_arrival_date: expectedArrivalDate,
          p_new_order_deadline: orderDeadlineDate || null,
        });
        if (error) return campaignWriteFail(error, DESTINATION_POSTPONE_FAILED_MESSAGE);
        const first = rows(data)[0];
        return ok({ message: text(first?.message) || "Date d'arrivée mise à jour et revendeurs notifiés avec succès." });
      } catch (thrown) {
        return failFrom(fromThrown(thrown), DESTINATION_POSTPONE_FAILED_MESSAGE);
      }
    },
  };
  return service;
}
