import PageHeader from "@/components/ui/PageHeader";
import type { DemandResponseItem } from "@/lib/queries/demands";
import { proposalNumbers } from "@/lib/utils/demandResponses";
import CompanyResponseCard from "./CompanyResponseCard";

/**
 * Demande générale terminée : la société ne lit plus la demande (politique demands_select), mais ses
 * propositions, leurs refus et leurs motifs lui restent lisibles (054, ADR-112).
 */
export default function CompanyClosedDemandView({ responses }: { responses: DemandResponseItem[] }) {
  const numbers = proposalNumbers(responses);
  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      <PageHeader
        breadcrumb={[
          { href: "/dashboard/company", label: "Tableau de bord" },
          { href: "/dashboard/company/demands", label: "Demandes du marché" },
        ]}
        title="Demande terminée"
        description="Cette demande n'est plus ouverte et ses détails ne sont plus visibles. Vos propositions restent consultables ici."
      />
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6 items-start">
        {responses.map((response) => (
          <CompanyResponseCard
            key={response.id}
            response={response}
            number={numbers.get(response.id) ?? null}
            hasHistory={responses.length > 1}
          />
        ))}
      </div>
    </div>
  );
}
