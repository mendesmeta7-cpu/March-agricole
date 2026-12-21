"use server";

import { createClient } from "@/lib/supabase/server";
import { revalidatePath } from "next/cache";

/**
 * D-23 (ADR-106, 2026-12-18) : suppression de compte sur demande, traitée par l'administration.
 * Les écritures passent exclusivement par les fonctions de la migration 051
 * (request_account_deletion, cancel_account_deletion_request, process_account_deletion) :
 * la table account_deletion_requests n'accepte aucune écriture directe.
 */

export interface AccountDeletionActionResponse {
  success?: boolean;
  error?: string;
  message?: string;
}

export type AccountDeletionStatus =
  | { state: "none" }
  | { state: "pending"; requestedAt: string }
  | { state: "unavailable" };

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Messages des fonctions 051 qui peuvent être affichés tels quels. */
const USER_FACING = [
  "Vous devez être connecté pour demander la suppression de votre compte.",
  "Un compte administrateur ne peut pas être supprimé par cette demande.",
  "Le motif ne peut pas dépasser 1 000 caractères.",
  "Une demande de suppression de votre compte est déjà en cours de traitement.",
  "Action réservée à l'administration.",
  "La note ne peut pas dépasser 1 000 caractères.",
  "Demande de suppression introuvable.",
  "Cette demande a déjà été traitée.",
  "Indiquez le motif du refus.",
  "Un compte administrateur ne peut pas être supprimé par cette procédure.",
];

function deletionErrorMessage(error: { code?: string; message?: string }, fallback: string): string {
  if (error.code === "PGRST202" || error.code === "42883" || error.code === "PGRST205" || error.code === "42P01") {
    return "La suppression de compte n'est pas encore disponible sur ce serveur. Contactez l'administration.";
  }
  const message = error.message ?? "";
  // Refus pour activité en cours : le message de la base détaille ce qui reste à clôturer.
  if (message.startsWith("Suppression impossible pour le moment")) {
    return message;
  }
  return USER_FACING.find((m) => message.includes(m)) ?? fallback;
}

/** État de la demande de l'utilisateur connecté (lecture soumise à la RLS : sa propre demande). */
export async function getMyAccountDeletionStatusAction(): Promise<AccountDeletionStatus> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { state: "unavailable" };

  const { data, error } = await supabase
    .from("account_deletion_requests")
    .select("requested_at")
    .eq("user_id", user.id)
    .eq("status", "pending")
    .maybeSingle();

  if (error) {
    console.error("Lecture de la demande de suppression impossible:", error.message);
    return { state: "unavailable" };
  }
  return data ? { state: "pending", requestedAt: data.requested_at as string } : { state: "none" };
}

export async function requestAccountDeletionAction(reason: string): Promise<AccountDeletionActionResponse> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return { error: "Vous devez être connecté pour demander la suppression de votre compte." };
  }

  const trimmed = (reason ?? "").trim();
  if (trimmed.length > 1000) {
    return { error: "Le motif ne peut pas dépasser 1 000 caractères." };
  }

  const { error } = await supabase.rpc("request_account_deletion", { p_reason: trimmed || null });
  if (error) {
    console.error("Demande de suppression refusée:", error.message);
    return { error: deletionErrorMessage(error, "La demande de suppression n'a pas pu être enregistrée. Veuillez réessayer.") };
  }

  revalidatePath("/dashboard/admin/account-deletions");
  return {
    success: true,
    message: "Votre demande de suppression a été transmise à l'administration. Vous pouvez l'annuler tant qu'elle n'est pas traitée.",
  };
}

export async function cancelAccountDeletionRequestAction(): Promise<AccountDeletionActionResponse> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return { error: "Vous devez être connecté pour annuler votre demande." };
  }

  const { data, error } = await supabase.rpc("cancel_account_deletion_request");
  if (error) {
    console.error("Annulation de la demande de suppression refusée:", error.message);
    return { error: deletionErrorMessage(error, "L'annulation n'a pas pu être enregistrée. Veuillez réessayer.") };
  }
  if (data !== true) {
    return { error: "Aucune demande de suppression en cours." };
  }

  revalidatePath("/dashboard/admin/account-deletions");
  return { success: true, message: "Votre demande de suppression a été annulée." };
}

/** Administration : traiter (anonymiser et bloquer) ou refuser une demande. */
export async function processAccountDeletionAction(
  requestId: string,
  decision: "process" | "reject",
  note: string
): Promise<AccountDeletionActionResponse> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return { error: "Action réservée à l'administration." };
  }
  if (!UUID_PATTERN.test(requestId ?? "")) {
    return { error: "Demande de suppression introuvable." };
  }
  if (decision !== "process" && decision !== "reject") {
    return { error: "Décision inconnue." };
  }
  const trimmed = (note ?? "").trim();
  if (decision === "reject" && !trimmed) {
    return { error: "Indiquez le motif du refus." };
  }
  if (trimmed.length > 1000) {
    return { error: "La note ne peut pas dépasser 1 000 caractères." };
  }

  const { data, error } = await supabase.rpc("process_account_deletion", {
    p_request_id: requestId,
    p_decision: decision,
    p_note: trimmed || null,
  });
  if (error) {
    console.error("Traitement de la demande de suppression refusé:", error.message);
    return { error: deletionErrorMessage(error, "Le traitement de la demande a échoué. Veuillez réessayer.") };
  }

  revalidatePath("/dashboard/admin/account-deletions");
  return { success: true, message: typeof data === "string" ? data : "Demande traitée." };
}
