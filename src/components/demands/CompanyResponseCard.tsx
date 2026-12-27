import { CheckCircle2, XCircle } from "lucide-react";
import Badge from "@/components/ui/Badge";
import Card from "@/components/ui/Card";
import type { DemandResponseItem, DemandResponseStatus } from "@/lib/queries/demands";
import { formatEstimatedDeliveryDate } from "@/lib/demands/estimatedDeliveryDate";
import { formatMoney, formatQuantityWithUnit } from "@/lib/utils/numberFormat";

interface ResponseDisplay {
  title: string;
  badge: string;
  badgeVariant: "forest" | "success" | "neutral" | "danger";
  cardClass: string;
  showTerms: boolean;
}

/**
 * FUN-13 — Présentation d'une réponse selon son statut réel (aucune règle métier nouvelle :
 * simple restitution des statuts existants de demand_responses).
 */
const PROPOSAL_STATUS_DISPLAY: Record<DemandResponseStatus, ResponseDisplay> = {
  proposed: {
    title: "Proposition Commerciale Transmise",
    badge: "En attente de validation revendeur",
    badgeVariant: "forest",
    cardClass: "border-emerald-200 bg-emerald-50/40",
    showTerms: true,
  },
  accepted: {
    title: "Proposition Acceptée",
    badge: "Acceptée par le revendeur",
    badgeVariant: "success",
    cardClass: "border-emerald-300 bg-emerald-50/60",
    showTerms: true,
  },
  ordered: {
    title: "Proposition Convertie en Commande",
    badge: "Commande créée par le revendeur",
    badgeVariant: "success",
    cardClass: "border-emerald-300 bg-emerald-50/60",
    showTerms: true,
  },
  refused: {
    title: "Demande refusée",
    badge: "Vous avez refusé cette demande",
    badgeVariant: "neutral",
    cardClass: "border-gray-200 bg-gray-50",
    showTerms: false,
  },
  cancelled: {
    title: "Proposition Annulée",
    badge: "Proposition annulée",
    badgeVariant: "danger",
    cardClass: "border-rose-200 bg-rose-50/40",
    showTerms: false,
  },
};

/**
 * Proposition refusée par le revendeur (054 : statut « cancelled » daté) ou retirée par la société
 * (« refused » avec un prix). Leurs conditions restent affichées : la société voit ce qu'elle proposait.
 */
const REFUSED_BY_RESELLER_DISPLAY: ResponseDisplay = {
  title: "Proposition refusée",
  badge: "Refusée par le revendeur",
  badgeVariant: "danger",
  cardClass: "border-rose-200 bg-rose-50/40",
  showTerms: true,
};
const WITHDRAWN_DISPLAY: ResponseDisplay = {
  title: "Proposition retirée",
  badge: "Retirée par votre société",
  badgeVariant: "neutral",
  cardClass: "border-gray-200 bg-gray-50",
  showTerms: true,
};

export function responseDisplay(response: DemandResponseItem): ResponseDisplay {
  if (response.status === "cancelled" && response.reseller_refused_at) return REFUSED_BY_RESELLER_DISPLAY;
  if (response.status === "refused" && response.unit_price > 0) return WITHDRAWN_DISPLAY;
  return PROPOSAL_STATUS_DISPLAY[response.status] ?? PROPOSAL_STATUS_DISPLAY.proposed;
}

const LONG_DATE = new Intl.DateTimeFormat("fr-FR", { day: "numeric", month: "long", year: "numeric" });
export const formatLongDate = (iso: string) => LONG_DATE.format(new Date(iso));

const OPEN_LOOK = {
  head: "text-emerald-950 border-emerald-200/60",
  line: "border-emerald-100/60",
  value: "text-emerald-950",
  total: "border-emerald-100/60 bg-emerald-100/50 text-emerald-900",
  message: "border-emerald-200/60",
};
const CLOSED_LOOK = {
  head: "text-gray-900 border-gray-200/80",
  line: "border-gray-200/70",
  value: "text-gray-900",
  total: "border-gray-200/70 bg-white/80 text-gray-800",
  message: "border-gray-200/70",
};

interface CompanyResponseCardProps {
  response: DemandResponseItem;
  /** Numéro quand la société a envoyé plusieurs propositions pour cette demande (1 = la première). */
  number: number | null;
  /** Unité de la demande, employée si la réponse n'en porte pas ; inconnue pour une demande terminée. */
  demandUnit?: string;
  /** La société a répondu plusieurs fois à cette demande. */
  hasHistory: boolean;
}

/**
 * Réponse de la société à une demande : statut, numéro et date d'envoi, refus du revendeur avec sa date et
 * son motif, conditions. Sert à la réponse actuelle et à chacune des précédentes (054, ADR-112).
 */
export default function CompanyResponseCard({ response, number, demandUnit = "", hasHistory }: CompanyResponseCardProps) {
  const display = responseDisplay(response);
  const hasTerms = display.showTerms && response.proposed_quantity > 0 && response.unit_price > 0;
  const unit = response.unit || demandUnit;
  const refusedAt = response.status === "cancelled" ? response.reseller_refused_at : null;
  const delivery = formatEstimatedDeliveryDate(response.estimated_delivery_date);
  const look = display.badgeVariant === "danger" || display.badgeVariant === "neutral" ? CLOSED_LOOK : OPEN_LOOK;

  return (
    <Card className={`p-5 space-y-4 shadow-xs ${display.cardClass}`}>
      <div className={`border-b pb-3 space-y-1 ${look.head}`}>
        <h3 className="flex items-center gap-2 font-bold text-sm">
          {display.badgeVariant === "danger" ? (
            <XCircle className="w-4 h-4 text-rose-700 shrink-0" aria-hidden="true" />
          ) : (
            <CheckCircle2
              className={`w-4 h-4 shrink-0 ${display.badgeVariant === "neutral" ? "text-gray-500" : "text-emerald-700"}`}
              aria-hidden="true"
            />
          )}
          {display.title}
        </h3>
        {hasTerms && (
          <p className="text-xs text-gray-600">
            {number ? `Proposition n° ${number} · ` : ""}
            Envoyée le {formatLongDate(response.created_at)}
          </p>
        )}
      </div>

      {refusedAt && (
        <div className="p-3 rounded-xl bg-white border border-rose-200 text-xs text-gray-700 space-y-1.5">
          <p className="font-semibold text-rose-900">Le revendeur a refusé cette proposition le {formatLongDate(refusedAt)}.</p>
          {response.reseller_refusal_reason ? (
            <>
              <p className="font-bold text-rose-800">Motif donné par le revendeur</p>
              <p className="italic whitespace-pre-line break-words">« {response.reseller_refusal_reason} »</p>
            </>
          ) : (
            <p>Le revendeur n&apos;a pas indiqué de motif.</p>
          )}
          <p className="text-gray-500">Elle reste dans l&apos;historique et ne peut plus être modifiée.</p>
        </div>
      )}
      {response.status === "refused" && hasTerms && (
        <p className="text-xs text-gray-600 leading-relaxed">
          Votre société a retiré cette proposition le {formatLongDate(response.updated_at)}.
        </p>
      )}

      <div className="space-y-3 text-xs text-gray-700">
        {hasTerms ? (
          <>
            <div className={`flex justify-between items-center gap-3 py-1 border-b ${look.line}`}>
              <span className="text-gray-600">Quantité proposée</span>
              <span className={`font-bold text-right ${look.value}`}>{formatQuantityWithUnit(response.proposed_quantity, unit)}</span>
            </div>

            <div className={`flex justify-between items-center gap-3 py-1 border-b ${look.line}`}>
              <span className="text-gray-600">Prix unitaire</span>
              <span className={`font-bold text-sm text-right ${look.value}`}>
                {formatMoney(response.unit_price, response.currency)}/{unit}
              </span>
            </div>

            <div className={`flex justify-between items-center gap-3 py-1.5 border-b px-2 rounded-lg ${look.total}`}>
              <span className="font-semibold text-xs">Montant total</span>
              <span className={`font-extrabold text-sm text-right ${look.value}`}>
                {formatMoney(response.proposed_quantity * response.unit_price, response.currency)}
              </span>
            </div>

            {delivery && (
              <div className={`flex justify-between items-center gap-3 py-1 border-b ${look.line}`}>
                <span className="text-gray-600">Livraison estimée</span>
                <span className={`font-bold text-right ${look.value}`}>{delivery}</span>
              </div>
            )}

            {response.production && (
              <div className="py-1">
                <span className="text-gray-500 text-xs block">Production associée</span>
                <span className="font-semibold text-gray-900">{response.production.title}</span>
              </div>
            )}
          </>
        ) : (
          <p className="text-xs text-gray-600 leading-relaxed">
            {response.status !== "refused"
              ? "Cette proposition n'est plus active."
              : hasHistory
                ? `Votre société a refusé cette demande le ${formatLongDate(response.created_at)}.`
                : "Aucune proposition n'a été transmise au revendeur pour cette demande."}
          </p>
        )}

        {response.message && (
          <div className={`p-2.5 rounded-lg bg-white/80 border text-[11px] text-gray-600 italic ${look.message}`}>
            &ldquo;{response.message}&rdquo;
          </div>
        )}

        <div className="pt-2 text-center">
          <Badge variant={display.badgeVariant} size="md">
            {display.badge}
          </Badge>
        </div>
      </div>
    </Card>
  );
}
