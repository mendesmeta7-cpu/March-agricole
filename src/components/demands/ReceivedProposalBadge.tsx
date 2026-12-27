import { CheckCircle, Clock, XCircle } from "lucide-react";
import type { DemandResponseItem } from "@/lib/queries/demands";

/** Vraie proposition, chiffrée ; une société qui décline la demande n'envoie ni quantité ni prix. */
export const hasOffer = (response: DemandResponseItem) => response.unit_price > 0;

export const DECLINED_WITHOUT_OFFER = "Cette société a répondu à votre demande sans faire de proposition.";

const TONES = {
  success: { className: "bg-emerald-100 text-emerald-800", Icon: CheckCircle },
  danger: { className: "bg-rose-100 text-rose-800", Icon: XCircle },
  warning: { className: "bg-amber-100 text-amber-800", Icon: Clock },
};

/** Statut d'une réponse vu par le revendeur ; aucun badge pour les statuts que rien n'écrit. */
function statusOf(response: DemandResponseItem): { label: string; tone: keyof typeof TONES } | null {
  // 054 : refus du revendeur (« cancelled » daté), distinct du refus de la société (« refused »).
  if (response.status === "cancelled" && response.reseller_refused_at) return { label: "Refusée par vous", tone: "danger" };
  if (response.status === "refused") return { label: hasOffer(response) ? "Retirée par la société" : "Demande refusée", tone: "danger" };
  if (response.status === "ordered") return { label: "Commandée", tone: "success" };
  if (response.status === "proposed") return { label: "En attente de votre décision", tone: "warning" };
  return null;
}

/** Badge d'une proposition reçue. `summary` : résumé de la fiche, où une proposition en attente est « Disponible ». */
export default function ReceivedProposalBadge({ response, summary = false }: { response: DemandResponseItem; summary?: boolean }) {
  const status: ReturnType<typeof statusOf> =
    summary && response.status === "proposed" ? { label: "Disponible", tone: "success" } : statusOf(response);
  if (!status) return null;
  const { className, Icon } = TONES[status.tone];
  return summary ? (
    <span className={`text-[11px] font-bold px-2 py-0.5 rounded-md shrink-0 ${className}`}>{status.label}</span>
  ) : (
    <span className={`text-[11px] font-bold px-2.5 py-1 rounded-full flex items-center gap-1 shrink-0 ${className}`}>
      <Icon className="w-3 h-3" aria-hidden="true" /> {status.label}
    </span>
  );
}
