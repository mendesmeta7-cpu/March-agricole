import { createClient } from "@/lib/supabase/server";
import { getCurrentCompanyId, getCurrentUser } from "@/lib/auth/currentCompany";
import CompanyAccountMissing from "@/components/company/CompanyAccountMissing";
import { getCompanyDemandResponses, getDemandById } from "@/lib/queries/demands";
import { notFound, redirect } from "next/navigation";
import { settleRead } from "@/lib/utils/settleRead";
import { readRows } from "@/lib/utils/readErrors";
import CompanyClosedDemandView from "@/components/demands/CompanyClosedDemandView";
import CompanyDemandDetailView from "@/components/demands/CompanyDemandDetailView";
import { getCompanyLocalToday } from "@/lib/queries/companyLocalToday";
import type { Metadata } from "next";

// Lot UX/UI 6B (NAV-04) : titre d'onglet propre à la page.
export const metadata: Metadata = { title: "Détail de la demande — Radiza" };

interface CompanyDemandDetailPageProps {
  params: Promise<{
    id: string;
  }>;
}

export default async function CompanyDemandDetailPage(props: CompanyDemandDetailPageProps) {
  const params = await props.params;
  const supabase = await createClient();
  const user = await getCurrentUser();

  if (!user) {
    redirect(`/login?redirect=/dashboard/company/demands/${params.id}`);
  }

  // 1. Entreprise rattachée (membre ou créateur) — résolution mutualisée et mise en cache (FUN-18)
  const companyId = await getCurrentCompanyId();

  if (!companyId) {
    return <CompanyAccountMissing />;
  }

  const { data: company } = await supabase
    .from("companies")
    .select("id, name")
    .eq("id", companyId)
    .single();

  // 2. Demande exacte et réponses de la société (l'actuelle et les précédentes, ADR-112)
  // Lot 2C : les réponses et les productions sont des lectures isolées. Une proposition illisible
  // n'est jamais présentée comme absente : le formulaire de nouvelle proposition est bloqué.
  const [demand, responsesRead] = await Promise.all([
    getDemandById(params.id),
    settleRead(getCompanyDemandResponses(params.id, companyId), []),
  ]);

  if (!demand) {
    // Demande générale terminée : elle n'est plus lisible, les propositions de la société le restent.
    if (responsesRead.data.length > 0) return <CompanyClosedDemandView responses={responsesRead.data} />;
    if (responsesRead.failed) throw new Error("Lecture des propositions de la société impossible");
    notFound();
  }

  // 3. Chargement conjoint des productions de l'entreprise et du revendeur
  const productionsQuery = supabase
    .from("productions")
    .select("id, title, expected_quantity, unit, status, product_id")
    .eq("company_id", companyId)
    .in("status", ["growing", "harvested"])
    .order("created_at", { ascending: false });

  const [productionsRead, resellerRes, deliveryDateToday] = await Promise.all([
    settleRead(readRows(productionsQuery, "productions de la société"), []),
    supabase
      .from("resellers")
      .select("business_name, reseller_type, city")
      .eq("id", demand.reseller_id)
      .maybeSingle(),
    // MP-1 / D-12 (Z1) : date minimale du champ « date de livraison estimée »
    getCompanyLocalToday(supabase, companyId),
  ]);

  // Après « Réessayer », l'état local de la vue repart des données relues
  // dès que l'une des deux lectures isolées change d'état.
  return (
    <CompanyDemandDetailView
      key={`${responsesRead.failed ? "proposition-illisible" : "proposition-lue"}-${productionsRead.failed ? "productions-illisibles" : "productions-lues"}`}
      demand={demand}
      companyProductions={productionsRead.data}
      responses={responsesRead.data}
      proposalUnavailable={responsesRead.failed}
      productionsUnavailable={productionsRead.failed}
      companyName={company?.name || "Société"}
      resellerInfo={resellerRes.data}
      deliveryDateToday={deliveryDateToday}
    />
  );
}
