"use server";

import { createClient } from "@/lib/supabase/server";
import { revalidatePath } from "next/cache";
import { productionDemandCountry } from "@/lib/utils/territorySelection";
import { demandRpcMessage, isMissingRpcFunction } from "@/lib/utils/demandRpc";

// W2 (MP-3, S-04 ; 2026-12-06, non déployé) : les quatre écritures des demandes du revendeur appellent
// d'abord les fonctions de MP-3a (create_general_demand, create_production_demand, update_demand,
// cancel_demand), qui refont tous les contrôles en base et notifient les sociétés dans la même
// transaction. Tant que MP-3a n'est pas appliquée, la fonction est absente (isMissingRpcFunction) et
// l'action suit le chemin direct d'avant (W1), inchangé. Ce chemin est retiré après MP-3b, qui ferme
// l'écriture directe (feuille de route § 9.3, n° 11, 13 et 14).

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

  // W2 : fonction de MP-3a (produit visible et actif, insertion et notification en une transaction).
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
  if (!isMissingRpcFunction(viaRpc.error)) {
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

  // Chemin W1 (MP-3a absente) — 3. Vérification de l'existence du produit
  const { data: product } = await supabase
    .from("products")
    .select("id, name, is_active")
    .eq("id", productId)
    .maybeSingle();

  if (!product || !product.is_active) {
    return { error: "Le produit sélectionné n'est pas actif dans le catalogue." };
  }

  // 4. Insertion dans la table demands (type général)
  const { data: inserted, error: insertError } = await supabase
    .from("demands")
    .insert({
      reseller_id: user.id,
      demand_type: "general",
      product_id: productId,
      production_id: null,
      target_company_id: null,
      quantity,
      unit,
      country_id: countryId,
      province_id: provinceId,
      city,
      target_period_start: targetPeriodStart,
      target_period_end: targetPeriodEnd,
      notes,
      status: "active",
    })
    .select("id")
    .single();

  if (insertError) {
    return { error: "La publication de votre demande a échoué. Veuillez vérifier vos informations et réessayer." };
  }

  // Notification RPC vers les exploitants concernés
  try {
    await supabase.rpc("notify_company_on_demand_received", {
      p_demand_id: inserted.id,
    });
  } catch (rpcErr) {
    console.error("Erreur notification RPC demande générale:", rpcErr);
  }

  revalidateGeneralDemandPaths();

  return {
    success: true,
    message: GENERAL_DEMAND_CREATED_MESSAGE,
    demandId: inserted.id,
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

  // W2 : fonction de MP-3a (production visible, publique, en culture ou récoltée ; pays de la société
  // lu en base, BR-DEM-05 ; province du formulaire seulement, BR-GEO-04 ; notification incluse).
  const viaRpc = await supabase.rpc("create_production_demand", {
    p_production_id: productionId,
    p_quantity: quantity,
    p_province_id: provinceId || null,
    p_city: city,
    p_notes: notes,
  });
  if (!isMissingRpcFunction(viaRpc.error)) {
    if (viaRpc.error || typeof viaRpc.data !== "string") {
      return {
        error: demandRpcMessage(viaRpc.error, "L'enregistrement de votre demande a échoué. Veuillez réessayer."),
      };
    }
    revalidateProductionDemandPaths(productionId);
    return { success: true, message: PRODUCTION_DEMAND_CREATED_MESSAGE, demandId: viaRpc.data };
  }

  // Chemin W1 (MP-3a absente) — 2. Vérification de la production
  const { data: production, error: prodErr } = await supabase
    .from("productions")
    .select("id, company_id, product_id, unit, status, is_public, company:companies(country_id)")
    .eq("id", productionId)
    .maybeSingle();

  if (prodErr || !production) {
    return { error: "Production introuvable." };
  }

  if (!production.is_public || !["growing", "harvested"].includes(production.status)) {
    return { error: "Cette production n'accepte pas de demandes actuellement." };
  }

  // Mission A5 (BR-DEM-05) : pays réellement enregistré pour la société productrice, sinon refus ;
  // plus d'identifiant de pays fixe attribué en silence.
  const country = productionDemandCountry(production.company);
  if (!country.ok) {
    return { error: country.error };
  }
  const countryId = country.countryId;

  // 3. Province de livraison choisie dans le formulaire (BR-GEO-04) : plus de reprise silencieuse
  // de la province du profil quand le formulaire n'en transmet aucune.
  const targetProvinceId = provinceId;
  if (!targetProvinceId) {
    return { error: "Veuillez spécifier votre province de livraison." };
  }

  // 4. Insertion dans la table demands (type production)
  const { data: inserted, error: insertError } = await supabase
    .from("demands")
    .insert({
      reseller_id: user.id,
      demand_type: "production",
      product_id: production.product_id,
      production_id: production.id,
      target_company_id: production.company_id,
      quantity,
      unit: production.unit,
      country_id: countryId,
      province_id: targetProvinceId,
      city,
      notes,
      status: "active",
    })
    .select("id")
    .single();

  if (insertError) {
    return { error: "L'enregistrement de votre demande a échoué. Veuillez réessayer." };
  }

  // Notification RPC vers la société exploitante
  try {
    await supabase.rpc("notify_company_on_demand_received", {
      p_demand_id: inserted.id,
    });
  } catch (rpcErr) {
    console.error("Erreur notification RPC demande production:", rpcErr);
  }

  revalidateProductionDemandPaths(productionId);

  return {
    success: true,
    message: PRODUCTION_DEMAND_CREATED_MESSAGE,
    demandId: inserted.id,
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

  // W2 : fonction de MP-3a (auteur seulement, demande générale active, colonnes du Web et elles seules).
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
  if (!isMissingRpcFunction(viaRpc.error)) {
    if (viaRpc.error) {
      return { error: demandRpcMessage(viaRpc.error, "La modification de la demande a échoué. Veuillez réessayer.") };
    }
    revalidateResellerDemandPaths();
    return { success: true, message: "Demande mise à jour avec succès." };
  }

  // Chemin W1 (MP-3a absente).
  const { error: updateError } = await supabase
    .from("demands")
    .update({
      quantity,
      unit,
      country_id: countryId,
      province_id: provinceId,
      city,
      target_period_start: targetPeriodStart,
      target_period_end: targetPeriodEnd,
      notes,
      updated_at: new Date().toISOString(),
    })
    .eq("id", demandId)
    .eq("reseller_id", user.id);

  if (updateError) {
    return { error: "La modification de la demande a échoué. Veuillez réessayer." };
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

  // W2 : fonction de MP-3a (auteur seulement ; active → cancelled ; déjà annulée : sans effet).
  const viaRpc = await supabase.rpc("cancel_demand", { p_demand_id: demandId });
  if (!isMissingRpcFunction(viaRpc.error)) {
    if (viaRpc.error) {
      return { error: demandRpcMessage(viaRpc.error, "L'annulation de la demande a échoué. Veuillez réessayer.") };
    }
    revalidateResellerDemandPaths();
    return { success: true, message: DEMAND_CANCELLED_MESSAGE };
  }

  // Chemin W1 (MP-3a absente).
  const { error } = await supabase
    .from("demands")
    .update({
      status: "cancelled",
      updated_at: new Date().toISOString(),
    })
    .eq("id", demandId)
    .eq("reseller_id", user.id);

  if (error) {
    return { error: "L'annulation de la demande a échoué. Veuillez réessayer." };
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
  ];
  const match = userFacing.find((m) => message?.includes(m));
  return match ?? fallback;
}
