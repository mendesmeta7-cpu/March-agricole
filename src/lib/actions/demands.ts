"use server";

import { createClient } from "@/lib/supabase/server";
import { revalidatePath } from "next/cache";
import { demandRpcMessage } from "@/lib/utils/demandRpc";
import {
  ESTIMATED_DELIVERY_NO_TIMEZONE_MESSAGE,
  ESTIMATED_DELIVERY_PAST_MESSAGE,
  checkEstimatedDeliveryDate,
  parseEstimatedDeliveryDate,
} from "@/lib/demands/estimatedDeliveryDate";

// Écritures des demandes du revendeur (S-04) : les quatre actions passent SEULEMENT par les fonctions
// de MP-3a (create_general_demand, create_production_demand, update_demand, cancel_demand), qui refont
// tous les contrôles en base et notifient les sociétés dans la même transaction. MP-3a et MP-3b sont
// appliquées en production depuis le 2026-12-14 (ADR-099, ADR-100) : MP-3b a retiré aux comptes
// connectés l'insertion et la modification directes dans `demands`. L'ancien chemin direct (W1), suivi
// seulement si la fonction manquait, est donc retiré (lot E) : une fonction absente ou en échec rend
// le message de repli de l'action, et rien n'est écrit.

export interface ActionResponse {
  success?: boolean;
  error?: string;
  message?: string;
  demandId?: string;
}

/**
 * Récupère l'ID d'entreprise pour un utilisateur
 */
async function getCompanyIdForUser(supabase: any, userId: string): Promise<string | null> {
  const { data: memberData } = await supabase
    .from("company_members")
    .select("company_id")
    .eq("user_id", userId)
    .maybeSingle();

  if (memberData?.company_id) {
    return memberData.company_id;
  }

  const { data: company } = await supabase
    .from("companies")
    .select("id")
    .eq("created_by", userId)
    .maybeSingle();

  return company?.id || null;
}

/**
 * Crée une DEMANDE GÉNÉRALE (sans production ciblée) par un revendeur
 */
export async function createGeneralDemandAction(
  prevState: ActionResponse | null,
  formData: FormData
): Promise<ActionResponse> {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    return { error: "Vous devez être connecté pour exprimer une demande." };
  }

  // 1. Vérification du rôle revendeur
  const { data: profile } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .single();

  if (profile?.role !== "reseller" && profile?.role !== "admin") {
    return { error: "Seuls les revendeurs et acheteurs professionnels peuvent publier une demande." };
  }

  // 2. Extraction et validation des données du formulaire
  const productId = (formData.get("productId") as string)?.trim();
  const rawQuantity = formData.get("quantity") as string;
  const unit = (formData.get("unit") as string)?.trim() || "tonne";
  const countryId = (formData.get("countryId") as string)?.trim();
  const provinceId = (formData.get("provinceId") as string)?.trim();
  const city = (formData.get("city") as string)?.trim() || null;
  const targetPeriodStart = (formData.get("targetPeriodStart") as string)?.trim() || null;
  const targetPeriodEnd = (formData.get("targetPeriodEnd") as string)?.trim() || null;
  const notes = (formData.get("notes") as string)?.trim() || null;

  if (!productId) {
    return { error: "Veuillez sélectionner le produit agricole recherché." };
  }

  const quantity = Number(rawQuantity);
  if (isNaN(quantity) || quantity <= 0) {
    return { error: "La quantité recherchée doit être un nombre strictement positif." };
  }

  if (!countryId || !provinceId) {
    return { error: "Veuillez spécifier la zone géographique (Pays et Province) de livraison souhaitée." };
  }

  if (targetPeriodStart && targetPeriodEnd && targetPeriodEnd < targetPeriodStart) {
    return { error: "La date de fin de période souhaitée ne peut pas être antérieure à la date de début." };
  }

  // 3. Fonction de MP-3a : produit visible et actif, insertion et notification en une transaction.
  const viaRpc = await supabase.rpc("create_general_demand", {
    p_product_id: productId,
    p_quantity: quantity,
    p_unit: unit,
    p_country_id: countryId,
    p_province_id: provinceId,
    p_city: city,
    p_target_period_start: targetPeriodStart,
    p_target_period_end: targetPeriodEnd,
    p_notes: notes,
  });
  if (viaRpc.error || typeof viaRpc.data !== "string") {
    return {
      error: demandRpcMessage(
        viaRpc.error,
        "La publication de votre demande a échoué. Veuillez vérifier vos informations et réessayer."
      ),
    };
  }

  revalidateGeneralDemandPaths();

  return {
    success: true,
    message: GENERAL_DEMAND_CREATED_MESSAGE,
    demandId: viaRpc.data,
  };
}

const GENERAL_DEMAND_CREATED_MESSAGE =
  "Votre demande générale d'approvisionnement a été enregistrée et transmise aux producteurs.";

function revalidateGeneralDemandPaths() {
  revalidatePath("/dashboard/reseller/demands");
  revalidatePath("/dashboard/reseller");
  revalidatePath("/dashboard/admin/demands");
  revalidatePath("/dashboard/company/demands");
  revalidatePath("/dashboard/company/notifications");
}

// Rétrocompatibilité
export const createDemandAction = createGeneralDemandAction;

/**
 * Crée une DEMANDE LIÉE À UNE PRODUCTION SPÉCIFIQUE (En culture ou Récoltée)
 */
export async function createProductionDemandAction(
  prevStateOrFormData: ActionResponse | null | FormData,
  maybeFormData?: FormData
): Promise<ActionResponse> {
  const formData = maybeFormData || (prevStateOrFormData instanceof FormData ? prevStateOrFormData : new FormData());
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    return { error: "Vous devez être connecté pour exprimer une demande." };
  }

  // 1. Vérification du rôle revendeur
  const { data: profile } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .single();

  if (profile?.role !== "reseller" && profile?.role !== "admin") {
    return { error: "Seuls les revendeurs peuvent faire une demande sur une production." };
  }

  const productionId = ((formData.get("productionId") || formData.get("production_id")) as string)?.trim();
  const rawQuantity = formData.get("quantity") as string;
  const provinceId = ((formData.get("provinceId") || formData.get("province_id")) as string)?.trim();
  const city = (formData.get("city") as string)?.trim() || null;
  const notes = (formData.get("notes") as string)?.trim() || null;

  if (!productionId) {
    return { error: "Production de référence manquante." };
  }

  const quantity = Number(rawQuantity);
  if (isNaN(quantity) || quantity <= 0) {
    return { error: "La quantité souhaitée doit être un nombre strictement positif." };
  }

  // 2. Province de livraison choisie dans le formulaire (BR-GEO-04) : jamais reprise du profil. Même
  // contrôle et même message que create_production_demand, vérifiés ici avant l'envoi.
  if (!provinceId) {
    return { error: "Veuillez spécifier votre province de livraison." };
  }

  // 3. Fonction de MP-3a : production visible, publique, en culture ou récoltée ; pays de la société
  // lu en base (BR-DEM-05, mission A5) ; unité de la production ; notification incluse.
  const viaRpc = await supabase.rpc("create_production_demand", {
    p_production_id: productionId,
    p_quantity: quantity,
    p_province_id: provinceId,
    p_city: city,
    p_notes: notes,
  });
  if (viaRpc.error || typeof viaRpc.data !== "string") {
    return {
      error: demandRpcMessage(viaRpc.error, "L'enregistrement de votre demande a échoué. Veuillez réessayer."),
    };
  }

  revalidateProductionDemandPaths(productionId);

  return {
    success: true,
    message: PRODUCTION_DEMAND_CREATED_MESSAGE,
    demandId: viaRpc.data,
  };
}

const PRODUCTION_DEMAND_CREATED_MESSAGE =
  "Votre demande sur cette production a été enregistrée avec succès. L'exploitant a été notifié.";

function revalidateProductionDemandPaths(productionId: string) {
  revalidatePath("/dashboard/reseller/demands");
  revalidatePath("/dashboard/reseller/productions/" + productionId);
  revalidatePath("/dashboard/company/productions/" + productionId);
  revalidatePath("/dashboard/company/demands");
  revalidatePath("/dashboard/company/notifications");
}

/**
 * Enregistre le REFUS d'une demande générale par une entreprise
 */
export async function refuseDemandAction(demandId: string): Promise<ActionResponse> {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    return { error: "Non authentifié." };
  }

  const companyId = await getCompanyIdForUser(supabase, user.id);
  if (!companyId) {
    return { error: "Aucune entreprise associée à votre compte." };
  }

  // Insertion ou mise à jour du refus dans demand_responses
  const { error } = await supabase
    .from("demand_responses")
    .upsert(
      {
        demand_id: demandId,
        company_id: companyId,
        production_id: null,
        status: "refused",
        updated_at: new Date().toISOString(),
      },
      { onConflict: "demand_id,company_id" }
    );

  if (error) {
    console.error("Erreur enregistrement refus:", error);
    return { error: proposalErrorMessage(error.message, "L'enregistrement du refus a échoué. Veuillez réessayer.") };
  }

  revalidatePath("/dashboard/company/demands");
  return { success: true, message: "Demande marquée comme refusée pour votre exploitation." };
}

/**
 * Crée une PROPOSITION / RÉPONSE FORMELLE à une demande générale par une entreprise
 */
export async function createDemandProposalAction(
  prevStateOrFormData: ActionResponse | null | FormData,
  maybeFormData?: FormData
): Promise<ActionResponse> {
  const formData = maybeFormData || (prevStateOrFormData instanceof FormData ? prevStateOrFormData : new FormData());
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    return { error: "Vous devez être connecté pour proposer une réponse." };
  }

  const companyId = await getCompanyIdForUser(supabase, user.id);
  if (!companyId) {
    return { error: "Aucune entreprise agricole associée." };
  }

  const demandId = ((formData.get("demandId") || formData.get("demand_id")) as string)?.trim();
  const productionId = ((formData.get("productionId") || formData.get("production_id")) as string)?.trim();
  const rawQuantity = ((formData.get("proposedQuantity") || formData.get("proposed_quantity") || formData.get("quantity")) as string);
  const rawPrice = ((formData.get("unitPrice") || formData.get("unit_price")) as string);
  const message = (formData.get("message") as string)?.trim() || null;

  if (!demandId || !productionId) {
    return { error: "Veuillez sélectionner une production réelle de votre exploitation." };
  }

  const proposedQuantity = Number(rawQuantity);
  if (isNaN(proposedQuantity) || !isFinite(proposedQuantity) || proposedQuantity <= 0) {
    return { error: "La quantité proposée doit être un nombre fini et strictement supérieur à zéro." };
  }

  if (proposedQuantity > 999999999) {
    return { error: "La quantité proposée dépasse la limite maximale autorisée." };
  }

  const unitPrice = Number(rawPrice);
  if (isNaN(unitPrice) || !isFinite(unitPrice) || unitPrice <= 0) {
    return { error: "Le prix unitaire doit être un nombre fini et strictement supérieur à zéro." };
  }

  if (unitPrice > 999999999) {
    return { error: "Le prix unitaire dépasse la limite maximale autorisée." };
  }

  const rawCurrency = ((formData.get("currency") as string) || "CDF").toUpperCase().trim();
  if (rawCurrency !== "CDF" && rawCurrency !== "USD") {
    return { error: "Devise invalide. Seules les devises CDF et USD sont acceptées." };
  }
  const currency = rawCurrency;

  // MP-1 / D-12 (Z1) : date de livraison estimée facultative, jamais antérieure à la date du jour
  // de la société (fuseau de sa province). La garde de la base (045) reste seule juge ; ce
  // contrôle préalable donne seulement un message immédiat.
  const parsedDelivery = parseEstimatedDeliveryDate(formData.get("estimated_delivery_date"));
  if (!parsedDelivery.ok) {
    return { error: parsedDelivery.error };
  }
  const estimatedDeliveryDate = parsedDelivery.value;
  if (estimatedDeliveryDate) {
    const { data: companyToday, error: todayErr } = await supabase.rpc("company_local_today", {
      p_company_id: companyId,
    });
    if (todayErr) {
      console.error("Erreur lecture de la date du jour de la société:", todayErr);
    } else {
      const deliveryError = checkEstimatedDeliveryDate(estimatedDeliveryDate, (companyToday as string | null) ?? null);
      if (deliveryError) {
        return { error: deliveryError };
      }
    }
  }

  // 1. Vérification que la production appartient bien à l'entreprise
  const { data: production, error: prodErr } = await supabase
    .from("productions")
    .select("id, title, product_id, unit, status, company_id, products:product_id(name)")
    .eq("id", productionId)
    .eq("company_id", companyId)
    .maybeSingle();

  if (prodErr || !production) {
    return { error: "La production sélectionnée n'appartient pas à votre exploitation." };
  }

  // 2. Récupération des informations de la demande et de l'entreprise
  const { data: demand, error: demErr } = await supabase
    .from("demands")
    .select("id, reseller_id, quantity, unit, product_id")
    .eq("id", demandId)
    .maybeSingle();

  if (demErr || !demand) {
    return { error: "Demande introuvable." };
  }

  // Contrôle strict de correspondance produit (Règle Métier Section 5)
  if (production.product_id !== demand.product_id) {
    return { error: "La production sélectionnée ne correspond pas au produit demandé." };
  }

  // 3. Enregistrement de la proposition
  const { data: responseData, error: respErr } = await supabase
    .from("demand_responses")
    .upsert(
      {
        demand_id: demandId,
        company_id: companyId,
        production_id: production.id,
        proposed_quantity: proposedQuantity,
        unit: production.unit,
        unit_price: unitPrice,
        currency,
        message,
        estimated_delivery_date: estimatedDeliveryDate,
        status: "proposed",
        updated_at: new Date().toISOString(),
      },
      { onConflict: "demand_id,company_id" }
    )
    .select("id")
    .single();

  if (respErr) {
    console.error("Erreur enregistrement proposition:", respErr);
    return { error: proposalErrorMessage(respErr.message, "L'envoi de votre proposition a échoué. Veuillez réessayer.") };
  }

  // 4. Notification du revendeur : le texte est construit en base à partir de la
  //    proposition enregistrée (plus d'insertion directe de notification — SEC-06).
  const { error: notifErr } = await supabase.rpc("notify_reseller_of_demand_response", {
    p_response_id: responseData.id,
  });
  if (notifErr) {
    console.error("Erreur notification proposition:", notifErr);
  }

  revalidatePath("/dashboard/company/demands");
  revalidatePath(`/dashboard/company/demands/${demandId}`);
  revalidatePath("/dashboard/reseller/demands");
  revalidatePath("/dashboard/reseller/notifications");

  return {
    success: true,
    message: "Votre proposition a été transmise au revendeur avec succès.",
  };
}

/**
 * Met à jour une demande existante
 */
export async function updateDemandAction(
  prevState: ActionResponse | null,
  formData: FormData
): Promise<ActionResponse> {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    return { error: "Vous devez être connecté pour modifier cette demande." };
  }

  const demandId = formData.get("demandId") as string;
  if (!demandId) {
    return { error: "Identifiant de demande manquant." };
  }

  const { data: existing } = await supabase
    .from("demands")
    .select("id, reseller_id, status")
    .eq("id", demandId)
    .maybeSingle();

  if (!existing || existing.reseller_id !== user.id) {
    return { error: "Demande introuvable ou vous n'avez pas l'autorisation de la modifier." };
  }

  if (existing.status !== "active") {
    return { error: "Seules les demandes actives peuvent être modifiées." };
  }

  const rawQuantity = formData.get("quantity") as string;
  const unit = (formData.get("unit") as string)?.trim() || "tonne";
  const countryId = (formData.get("countryId") as string)?.trim();
  const provinceId = (formData.get("provinceId") as string)?.trim();
  const city = (formData.get("city") as string)?.trim() || null;
  const targetPeriodStart = (formData.get("targetPeriodStart") as string)?.trim() || null;
  const targetPeriodEnd = (formData.get("targetPeriodEnd") as string)?.trim() || null;
  const notes = (formData.get("notes") as string)?.trim() || null;

  const quantity = Number(rawQuantity);
  if (isNaN(quantity) || quantity <= 0) {
    return { error: "La quantité recherchée doit être un nombre strictement positif." };
  }

  if (!countryId || !provinceId) {
    return { error: "Veuillez spécifier la zone géographique." };
  }

  if (targetPeriodStart && targetPeriodEnd && targetPeriodEnd < targetPeriodStart) {
    return { error: "La date de fin ne peut pas être antérieure à la date de début." };
  }

  // Fonction de MP-3a : auteur seulement, demande générale active, colonnes du Web et elles seules.
  const viaRpc = await supabase.rpc("update_demand", {
    p_demand_id: demandId,
    p_quantity: quantity,
    p_unit: unit,
    p_country_id: countryId,
    p_province_id: provinceId,
    p_city: city,
    p_target_period_start: targetPeriodStart,
    p_target_period_end: targetPeriodEnd,
    p_notes: notes,
  });
  if (viaRpc.error) {
    return { error: demandRpcMessage(viaRpc.error, "La modification de la demande a échoué. Veuillez réessayer.") };
  }

  revalidateResellerDemandPaths();

  return { success: true, message: "Demande mise à jour avec succès." };
}

function revalidateResellerDemandPaths() {
  revalidatePath("/dashboard/reseller/demands");
  revalidatePath("/dashboard/reseller");
  revalidatePath("/dashboard/admin/demands");
  revalidatePath("/dashboard/company/demands");
}

/**
 * Annule une demande existante
 */
export async function cancelDemandAction(demandId: string): Promise<ActionResponse> {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    return { error: "Non authentifié." };
  }

  // Fonction de MP-3a : auteur seulement ; active → cancelled ; déjà annulée : sans effet.
  const viaRpc = await supabase.rpc("cancel_demand", { p_demand_id: demandId });
  if (viaRpc.error) {
    return { error: demandRpcMessage(viaRpc.error, "L'annulation de la demande a échoué. Veuillez réessayer.") };
  }

  revalidateResellerDemandPaths();

  return {
    success: true,
    message: DEMAND_CANCELLED_MESSAGE,
  };
}

const DEMAND_CANCELLED_MESSAGE = "Demande annulée. Elle ne sera plus comptabilisée dans l'analyse de marché.";

/**
 * Messages levés par le trigger de garde des propositions (migration 30) qui
 * peuvent être affichés tels quels ; tout autre message technique est masqué.
 */
function proposalErrorMessage(message: string | undefined | null, fallback: string): string {
  const userFacing = [
    "La production proposée doit appartenir à votre exploitation.",
    "Cette demande n'est plus ouverte aux propositions.",
    "Cette proposition a déjà été convertie en commande et ne peut plus être modifiée.",
    "Quantité et prix unitaire doivent être strictement positifs.",
    ESTIMATED_DELIVERY_PAST_MESSAGE,
    ESTIMATED_DELIVERY_NO_TIMEZONE_MESSAGE,
  ];
  const match = userFacing.find((m) => message?.includes(m));
  return match ?? fallback;
}
