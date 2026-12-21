import type { createClient } from "@/lib/supabase/server";

type ServerClient = Awaited<ReturnType<typeof createClient>>;

/**
 * MP-1 / D-12 (option Z1, ADR-106) : date du jour (AAAA-MM-JJ) dans le fuseau de la province de
 * la société, lue par company_local_today (migration 045). Null si le fuseau n'est pas renseigné
 * ou si la lecture échoue : le formulaire propose alors d'envoyer sans date ; la base reste juge.
 */
export async function getCompanyLocalToday(
  supabase: ServerClient,
  companyId: string
): Promise<string | null> {
  const { data, error } = await supabase.rpc("company_local_today", { p_company_id: companyId });
  if (error) {
    console.error("Lecture de la date du jour de la société impossible:", error.message);
    return null;
  }
  return typeof data === "string" && /^\d{4}-\d{2}-\d{2}$/.test(data) ? data : null;
}
