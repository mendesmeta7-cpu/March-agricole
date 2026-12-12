"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  CompanyCampaignItem,
  CampaignDestination,
  CampaignStatus,
} from "@/lib/queries/campaigns";
import {
  getEffectiveCampaignStatus,
  getCampaignDestinationsSummary,
} from "@/lib/utils/campaignStatus";
import { Drawer } from "@/components/ui/Drawer";
import { ConfirmDialog, Dialog } from "@/components/ui/Dialog";
import { useToast } from "@/components/ui/Toast";
import {
  updateCampaignStatusAction,
  updateDestinationArrivalDateAction,
} from "@/lib/actions/campaigns";
import CampaignStatusBadge from "./CampaignStatusBadge";
import CampaignShareActions from "./CampaignShareActions";
import Link from "next/link";
import { publicCampaignPath } from "@/lib/utils/publicCampaign";
import ReopenCampaignDialog from "./ReopenCampaignDialog";
import { canOfferReopen } from "@/lib/utils/campaignReopenRules";
import {
  Megaphone,
  Tag,
  Calendar,
  MapPin,
  Building,
  AlertCircle,
  CheckCircle2,
  Clock,
  Tractor,
  Play,
  Pause,
  XCircle,
  CheckCircle,
  Edit,
  RotateCcw,
} from "lucide-react";
import { formatAmount, formatQuantity, formatQuantityWithUnit } from "@/lib/utils/numberFormat";

interface CompanyCampaignDetailDrawerProps {
  campaign: CompanyCampaignItem | null;
  isOpen: boolean;
  onClose: () => void;
  onEdit: (campaign: CompanyCampaignItem) => void;
}

export default function CompanyCampaignDetailDrawer({
  campaign,
  isOpen,
  onClose,
  onEdit,
}: CompanyCampaignDetailDrawerProps) {
  const { toast } = useToast();
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  // Mission corrective B4 : « open » (ouvrir un brouillon) et « activate » (réactiver une campagne
  // suspendue) ont chacun leur confirmation ; les deux passent la campagne au statut « active ».
  const [confirmAction, setConfirmAction] = useState<{
    type: "pause" | "open" | "activate" | "complete" | "cancel";
    label: string;
  } | null>(null);

  // Modal report de date
  const [editingDest, setEditingDest] = useState<CampaignDestination | null>(null);
  const [newArrivalDate, setNewArrivalDate] = useState("");
  const [newDeadlineDate, setNewDeadlineDate] = useState("");
  const [isUpdatingDate, setIsUpdatingDate] = useState(false);
  const [updateDateError, setUpdateDateError] = useState<string | null>(null);
  const [isReopenOpen, setIsReopenOpen] = useState(false);

  if (!campaign) return null;

  const todayStr = new Date().toISOString().split("T")[0];
  const effectiveStatus = getEffectiveCampaignStatus(campaign);
  const destSummary = getCampaignDestinationsSummary(campaign.destinations);
  const storedStatus = campaign.stored_status ?? campaign.status;
  // D7 / A12 — réouverture proposée si la campagne est clôturée, ou ouverte en base
  // mais effectivement expirée ; jamais pour une campagne annulée.
  const isReopenable =
    storedStatus !== "cancelled" &&
    canOfferReopen({ ...campaign, status: storedStatus });
  const isEffectivelyCompleted = isReopenable && storedStatus !== "completed";

  const formatDate = (dateStr?: string | null) => {
    if (!dateStr) return "—";
    try {
      return new Intl.DateTimeFormat("fr-FR", {
        day: "numeric",
        month: "long",
        year: "numeric",
      }).format(new Date(dateStr));
    } catch {
      return dateStr;
    }
  };

  const getDestinationState = (dest: CampaignDestination) => {
    if (!dest.order_deadline_date) return "open";
    return dest.order_deadline_date < todayStr ? "expired" : "active";
  };

  const handleStatusChange = (newStatus: CampaignStatus) => {
    setConfirmAction(null);
    startTransition(async () => {
      try {
        const res = await updateCampaignStatusAction(campaign.id, newStatus);
        if (res.success) {
          toast.success("Statut mis à jour", {
            description: `La campagne est maintenant ${newStatus === "active" ? "ouverte" : newStatus === "paused" ? "suspendue" : newStatus === "completed" ? "clôturée" : "annulée"}.`,
          });
          // FUN-08 : la liste, les compteurs et ce tiroir sont rechargés depuis le serveur.
          router.refresh();
        } else {
          toast.error("Erreur", { description: res.error || "Impossible de changer le statut." });
        }
      } catch {
        toast.error("Erreur réseau", { description: "Veuillez réessayer." });
      }
    });
  };

  const openDateModal = (dest: CampaignDestination) => {
    setEditingDest(dest);
    setNewArrivalDate(dest.expected_arrival_date || "");
    setNewDeadlineDate(dest.order_deadline_date || "");
    setUpdateDateError(null);
  };

  const handleSaveDate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingDest || !newArrivalDate) return;
    if (newArrivalDate < todayStr) {
      setUpdateDateError("La date d'arrivée ne peut pas être dans le passé.");
      return;
    }
    if (newDeadlineDate && newDeadlineDate < todayStr) {
      setUpdateDateError("La date limite de commande ne peut pas être dans le passé.");
      return;
    }
    setIsUpdatingDate(true);
    setUpdateDateError(null);
    try {
      const res = await updateDestinationArrivalDateAction(
        editingDest.id,
        newArrivalDate,
        newDeadlineDate || null
      );
      if (res.success) {
        toast.success("Date mise à jour", {
          description: `Les dates de ${editingDest.city_name} ont été actualisées.`,
        });
        editingDest.expected_arrival_date = newArrivalDate;
        editingDest.order_deadline_date = newDeadlineDate || null;
        setEditingDest(null);
        router.refresh();
      } else {
        setUpdateDateError(res.error || "Impossible de mettre à jour.");
      }
    } catch {
      setUpdateDateError("Erreur de connexion.");
    } finally {
      setIsUpdatingDate(false);
    }
  };

  const stockPercent =
    campaign.marketable_quantity > 0
      ? Math.round((campaign.reserved_quantity / campaign.marketable_quantity) * 100)
      : 0;

  const confirmConfig = {
    pause: {
      title: "Suspendre la campagne ?",
      description: "Les revendeurs ne pourront plus passer de nouvelles commandes jusqu'à la réactivation. Les commandes existantes restent intactes.",
      confirmText: "Suspendre",
      variant: "warning" as const,
    },
    open: {
      title: "Ouvrir la campagne ?",
      description: "Le brouillon sera publié : la campagne deviendra visible et commandable par les revendeurs éligibles.",
      confirmText: "Ouvrir la campagne",
      variant: "success" as const,
    },
    activate: {
      title: "Réactiver la campagne ?",
      description: "La campagne redeviendra visible et commandable par les revendeurs éligibles.",
      confirmText: "Réactiver",
      variant: "success" as const,
    },
    complete: {
      title: "Clôturer la campagne ?",
      description: "La campagne sera définitivement fermée aux nouvelles commandes. Les commandes existantes restent accessibles.",
      confirmText: "Clôturer définitivement",
      variant: "info" as const,
    },
    cancel: {
      title: "Annuler la campagne ?",
      description: "Cette action est irréversible. Les commandes déjà passées devront être traitées ou résolues séparément.",
      confirmText: "Annuler la campagne",
      variant: "destructive" as const,
    },
  };

  return (
    <>
      <Drawer
        isOpen={isOpen}
        onClose={onClose}
        size="xl"
        title={
          <div className="space-y-1">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="px-2 py-0.5 rounded-md bg-forest-50 text-forest-800 text-[11px] font-semibold border border-forest-200/60">
                {campaign.product.category}
              </span>
              <span className="text-xs text-gray-500">{campaign.product.name}</span>
            </div>
            <p className="text-base font-bold text-gray-950 leading-tight">{campaign.title}</p>
          </div>
        }
        icon={<Megaphone className="w-5 h-5" />}
      >
        <div className="space-y-5">
          {/* Campagne clôturée ou arrivée à échéance : modification fermée, réouverture possible */}
          {isReopenable && (
            <div
              id="campaign-reopen-explanation"
              className="p-3.5 rounded-2xl bg-blue-50 border border-blue-200 flex items-start gap-3"
            >
              <CheckCircle2 className="w-5 h-5 text-blue-600 shrink-0 mt-0.5" aria-hidden="true" />
              <div>
                <p className="text-sm font-bold text-blue-900">
                  {isEffectivelyCompleted ? "Campagne arrivée à échéance" : "Campagne clôturée"}
                </p>
                <p className="text-xs text-blue-700 mt-0.5 leading-relaxed">
                  {isEffectivelyCompleted
                    ? "Sa date de fin ou les dates limites de toutes ses destinations sont dépassées : elle n'accepte plus de commandes. "
                    : "Elle n'accepte plus de nouvelles commandes. "}
                  Une campagne clôturée n&apos;est plus modifiable. Pour la rendre de nouveau commandable,
                  utilisez « Rouvrir la campagne » : vous pourrez reporter sa date de fin et les dates limites
                  de ses destinations. Les commandes existantes restent consultables depuis l&apos;espace Commandes.
                </p>
              </div>
            </div>
          )}

          {/* Statut effectif */}
          <div className="flex items-center justify-between">
            <CampaignStatusBadge status={effectiveStatus} size="md" />
            {effectiveStatus !== campaign.status && (
              <span className="text-xs text-gray-400 italic">
                Statut calculé (expirations destinations)
              </span>
            )}
          </div>

          {/* Lot UX/UI 5B : partage de la page publique, pour une campagne ouverte seulement */}
          {effectiveStatus === "active" && (
            <div className="rounded-2xl border border-forest-100 bg-forest-50/50 p-4 space-y-3">
              <div>
                <p className="text-sm font-bold text-gray-900">Partager la campagne</p>
                <p className="text-xs text-gray-600 mt-0.5 leading-relaxed">
                  Le lien mène à sa page publique : offre, société, villes et dates de destination, sans
                  adresse de dépôt.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <CampaignShareActions campaignId={campaign.id} title={campaign.title} size="sm" />
                <Link
                  href={publicCampaignPath(campaign.id)}
                  className="inline-flex items-center justify-center min-h-[44px] px-3 rounded-xl text-sm font-semibold text-forest-800 hover:bg-forest-50 transition-colors"
                >
                  Voir la page publique
                </Link>
              </div>
            </div>
          )}

          {/* Indicateurs de stock */}
          <div className="rounded-2xl bg-gray-50 border border-gray-100 p-4 space-y-3">
            <h4 className="text-xs font-bold text-gray-700 uppercase tracking-wider">
              Stock &amp; Réservations
            </h4>
            <div className="grid grid-cols-3 gap-3">
              <div className="text-center">
                <span className="block text-[11px] text-gray-500 uppercase font-medium">Total</span>
                <span className="block text-xl font-extrabold text-gray-900 mt-0.5">
                  {formatQuantity(campaign.marketable_quantity)}
                </span>
                <span className="block text-xs text-gray-500">{campaign.unit}</span>
              </div>
              <div className="text-center">
                <span className="block text-[11px] text-amber-700 uppercase font-medium">Réservé</span>
                <span className="block text-xl font-extrabold text-amber-700 mt-0.5">
                  {formatQuantity(campaign.reserved_quantity)}
                </span>
                <span className="block text-xs text-gray-500">{campaign.unit}</span>
              </div>
              <div className="text-center">
                <span className="block text-[11px] text-emerald-700 uppercase font-medium">Disponible</span>
                <span className="block text-xl font-extrabold text-emerald-700 mt-0.5">
                  {formatQuantity(campaign.available_quantity)}
                </span>
                <span className="block text-xs text-gray-500">{campaign.unit}</span>
              </div>
            </div>
            {/* Barre de progression */}
            <div className="space-y-1">
              <div className="flex justify-between text-xs text-gray-500">
                <span>Taux de réservation</span>
                <span className="font-semibold">{stockPercent}%</span>
              </div>
              <div className="h-2 rounded-full bg-gray-200 overflow-hidden">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-amber-400 to-amber-500 transition-all duration-500"
                  style={{ width: `${Math.min(stockPercent, 100)}%` }}
                />
              </div>
            </div>
          </div>

          {/* Tarification */}
          <div className="rounded-2xl bg-forest-50/50 border border-forest-100 p-4 space-y-2">
            <h4 className="text-xs font-bold text-forest-800 uppercase tracking-wider flex items-center gap-1.5">
              <Tag className="w-3.5 h-3.5" /> Tarification
            </h4>
            <div className="flex items-baseline gap-2">
              <span className="text-2xl font-extrabold text-forest-900 whitespace-nowrap">
                {formatAmount(campaign.unit_price)}
              </span>
              <span className="text-sm text-forest-700 font-semibold">{campaign.currency}</span>
              <span className="text-xs text-gray-500">/ {campaign.unit}</span>
            </div>
            {campaign.min_order_quantity > 1 && (
              <p className="text-xs text-gray-500">
                Quantité minimum : {formatQuantityWithUnit(campaign.min_order_quantity, campaign.unit)}
              </p>
            )}
          </div>

          {/* Dates d'offre */}
          <div className="flex items-center gap-2 text-xs text-gray-600 bg-gray-50 rounded-xl p-3 border border-gray-100">
            <Calendar className="w-4 h-4 text-gray-400 shrink-0" />
            <span>
              Campagne valable du <strong>{formatDate(campaign.start_date)}</strong>
              {campaign.end_date
                ? <> au <strong>{formatDate(campaign.end_date)}</strong></>
                : <> (sans date de fin globale)</>}
            </span>
          </div>

          {/* Production parente */}
          <div className="flex items-start gap-3 bg-forest-50/40 rounded-xl p-3 border border-forest-100">
            <Tractor className="w-4 h-4 text-forest-700 shrink-0 mt-0.5" />
            <div className="min-w-0">
              <p className="text-xs text-gray-500 uppercase font-medium">Production adossée</p>
              <p className="text-sm font-bold text-gray-900 truncate">{campaign.production.title}</p>
              <p className="text-xs text-gray-500 mt-0.5">
                Volume déclaré : {formatQuantityWithUnit(campaign.production.expected_quantity, campaign.production.unit)}
              </p>
            </div>
          </div>

          {/* Zones & Destinations */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h4 className="text-xs font-bold text-gray-700 uppercase tracking-wider flex items-center gap-1.5">
                <MapPin className="w-3.5 h-3.5 text-gray-400" />
                Destinations ({destSummary.total})
              </h4>
              {destSummary.total > 0 && (
                <div className="flex items-center gap-2 text-xs">
                  {destSummary.active > 0 && (
                    <span className="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 font-semibold">
                      {destSummary.active} active{destSummary.active > 1 ? "s" : ""}
                    </span>
                  )}
                  {destSummary.expired > 0 && (
                    <span className="px-2 py-0.5 rounded-full bg-rose-50 text-rose-700 border border-rose-200 font-semibold">
                      {destSummary.expired} terminée{destSummary.expired > 1 ? "s" : ""}
                    </span>
                  )}
                </div>
              )}
            </div>

            {campaign.destinations && campaign.destinations.length > 0 ? (
              <div className="space-y-2">
                {campaign.destinations.map((dest) => {
                  const state = getDestinationState(dest);
                  return (
                    <div
                      key={dest.id}
                      className={`rounded-xl border p-3 space-y-1.5 ${
                        state === "expired"
                          ? "bg-rose-50/50 border-rose-200/80"
                          : "bg-white border-gray-200"
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <div
                            className={`w-2 h-2 rounded-full shrink-0 mt-0.5 ${
                              state === "expired" ? "bg-rose-400" : "bg-emerald-400"
                            }`}
                          />
                          <span className="text-sm font-bold text-gray-900">{dest.city_name}</span>
                          {dest.provinces?.name && (
                            <span className="text-xs text-gray-500">({dest.provinces.name})</span>
                          )}
                        </div>
                        <span
                          className={`text-[11px] font-semibold px-2 py-0.5 rounded-full ${
                            state === "expired"
                              ? "bg-rose-100 text-rose-700"
                              : "bg-emerald-100 text-emerald-700"
                          }`}
                        >
                          {state === "expired" ? "Terminée" : "Active"}
                        </span>
                      </div>

                      <div className="grid grid-cols-2 gap-2 text-xs text-gray-600 pl-4">
                        <div className="flex items-center gap-1">
                          <Calendar className="w-3 h-3 text-gray-400" />
                          <span>Arrivée : <strong>{formatDate(dest.expected_arrival_date)}</strong></span>
                        </div>
                        {dest.order_deadline_date ? (
                          <div className={`flex items-center gap-1 ${state === "expired" ? "text-rose-600 font-semibold" : "text-amber-700"}`}>
                            <AlertCircle className="w-3 h-3" />
                            <span>Limite : <strong>{formatDate(dest.order_deadline_date)}</strong></span>
                          </div>
                        ) : (
                          <div className="flex items-center gap-1 text-gray-400">
                            <Clock className="w-3 h-3" />
                            <span>Sans date limite</span>
                          </div>
                        )}
                      </div>

                      {dest.depots && dest.depots.length > 0 && (
                        <div className="pl-4 space-y-1 pt-1 border-t border-gray-100">
                          {dest.depots.map((depot) => (
                            <div key={depot.id} className="flex items-start gap-1.5 text-xs text-gray-600">
                              <Building className="w-3 h-3 text-gray-400 shrink-0 mt-0.5" />
                              <span>
                                <strong>{depot.name}</strong> — {depot.commune}
                                {depot.quartier ? `, ${depot.quartier}` : ""}
                              </span>
                            </div>
                          ))}
                        </div>
                      )}

                      {/* Bouton reporter date — disponible si non completed/cancelled */}
                      {campaign.status !== "completed" && campaign.status !== "cancelled" && (
                        <div className="pl-4 pt-1">
                          <button
                            type="button"
                            onClick={() => openDateModal(dest)}
                            className="text-xs text-forest-700 hover:text-forest-900 font-semibold hover:underline"
                          >
                            Reporter la date →
                          </button>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="space-y-1.5">
                {/* Affichage zones provinces si pas de destinations structurées */}
                {campaign.delivery_zones.length > 0 ? (
                  <div className="flex flex-wrap gap-1.5">
                    {campaign.delivery_zones.map((zone) => (
                      <span
                        key={zone.id}
                        className="px-2.5 py-1 rounded-xl bg-white border border-gray-200 text-gray-700 text-xs font-medium shadow-xs"
                      >
                        {zone.provinces?.name || "Province"}
                      </span>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs text-gray-400 italic">Aucune zone de livraison configurée.</p>
                )}
              </div>
            )}
          </div>

          {/* Description */}
          {campaign.description && (
            <div className="bg-gray-50 rounded-xl p-3 border border-gray-100">
              <p className="text-xs text-gray-500 italic leading-relaxed">&ldquo;{campaign.description}&rdquo;</p>
            </div>
          )}

        </div>
      </Drawer>

      {/* Actions dans le footer du drawer — injectées via un portal */}
      {isOpen && !isReopenOpen && !confirmAction && (
        <div className="fixed bottom-0 right-0 z-[55] sm:max-w-2xl w-full px-5 py-3.5 bg-white border-t border-gray-100 flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => { onClose(); onEdit(campaign); }}
            disabled={isPending || isReopenable || effectiveStatus === "completed" || effectiveStatus === "cancelled"}
            aria-describedby={isReopenable ? "campaign-reopen-explanation" : undefined}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-xl bg-white border border-gray-200 text-gray-700 hover:bg-gray-50 transition-colors disabled:opacity-50"
          >
            <Edit className="w-3.5 h-3.5" />
            Modifier
          </button>

          <div className="flex items-center gap-2">
            {isReopenable && (
              <button
                type="button"
                onClick={() => setIsReopenOpen(true)}
                disabled={isPending}
                aria-describedby="campaign-reopen-explanation"
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold rounded-xl bg-forest-700 text-white hover:bg-forest-800 transition-colors disabled:opacity-50"
              >
                <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                Rouvrir la campagne
              </button>
            )}

            {(campaign.status === "draft" || campaign.status === "paused") && (
              <button
                type="button"
                onClick={() =>
                  setConfirmAction(
                    campaign.status === "draft"
                      ? { type: "open", label: "Ouvrir" }
                      : { type: "activate", label: "Réactiver" }
                  )
                }
                disabled={isPending}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold rounded-xl bg-forest-700 text-white hover:bg-forest-800 transition-colors disabled:opacity-50"
              >
                <Play className="w-3.5 h-3.5 fill-current" />
                {campaign.status === "draft" ? "Ouvrir" : "Réactiver"}
              </button>
            )}

            {campaign.status === "active" && (
              <>
                <button
                  type="button"
                  onClick={() => setConfirmAction({ type: "pause", label: "Suspendre" })}
                  disabled={isPending}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-xl bg-amber-100 text-amber-900 hover:bg-amber-200 transition-colors disabled:opacity-50"
                >
                  <Pause className="w-3.5 h-3.5" />
                  Suspendre
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmAction({ type: "complete", label: "Clôturer" })}
                  disabled={isPending}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-xl bg-blue-100 text-blue-900 hover:bg-blue-200 transition-colors disabled:opacity-50"
                >
                  <CheckCircle className="w-3.5 h-3.5" />
                  Clôturer
                </button>
              </>
            )}

            {campaign.status !== "completed" && campaign.status !== "cancelled" && (
              <button
                type="button"
                onClick={() => setConfirmAction({ type: "cancel", label: "Annuler" })}
                disabled={isPending}
                className="inline-flex items-center gap-1.5 px-2.5 py-2 text-xs font-medium rounded-xl text-rose-600 hover:bg-rose-50 transition-colors disabled:opacity-50"
                title="Annuler la campagne"
                aria-label="Annuler la campagne"
              >
                <XCircle className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>
      )}

      {/* Réouverture (D7 / A12 / C3 / D5) */}
      {isReopenable && (
        <ReopenCampaignDialog
          campaign={campaign}
          isOpen={isReopenOpen}
          onClose={() => setIsReopenOpen(false)}
        />
      )}

      {/* ConfirmDialog pour les actions de statut */}
      {confirmAction && (
        <ConfirmDialog
          isOpen={true}
          onClose={() => setConfirmAction(null)}
          onConfirm={() =>
            handleStatusChange(
              confirmAction.type === "pause"
                ? "paused"
                : confirmAction.type === "activate" || confirmAction.type === "open"
                ? "active"
                : confirmAction.type === "complete"
                ? "completed"
                : "cancelled"
            )
          }
          title={confirmConfig[confirmAction.type].title}
          description={confirmConfig[confirmAction.type].description}
          confirmText={confirmConfig[confirmAction.type].confirmText}
          variant={confirmConfig[confirmAction.type].variant}
          isLoading={isPending}
        />
      )}

      {/* Modal report de date */}
      <Dialog
        isOpen={!!editingDest}
        onClose={() => setEditingDest(null)}
        size="md"
        isDismissable={!isUpdatingDate}
        showCloseButton={!isUpdatingDate}
        icon={<Calendar className="w-5 h-5" />}
        title="Reporter la date d'arrivée"
        footer={
          <>
            <button
              type="button"
              onClick={() => setEditingDest(null)}
              disabled={isUpdatingDate}
              className="px-4 py-2 rounded-xl text-xs font-semibold text-gray-600 hover:bg-gray-100"
            >
              Annuler
            </button>
            <button
              type="submit"
              form="campaign-date-form"
              disabled={isUpdatingDate || !newArrivalDate}
              className="px-4 py-2 rounded-xl text-xs font-bold text-white bg-forest-700 hover:bg-forest-800 transition-colors disabled:opacity-50 inline-flex items-center gap-1.5"
            >
              {isUpdatingDate ? "Enregistrement..." : "Confirmer le report"}
            </button>
          </>
        }
      >
        {editingDest && (
          <form id="campaign-date-form" onSubmit={handleSaveDate} className="space-y-4">
            <div>
              <span className="text-xs text-gray-500">Ville :</span>
              <span className="text-base font-bold text-gray-900 block">{editingDest.city_name}</span>
              <span className="text-xs text-gray-500">
                Date actuelle : {formatDate(editingDest.expected_arrival_date)}
              </span>
            </div>

            {updateDateError && (
              <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-start gap-2">
                <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                {updateDateError}
              </div>
            )}

            <div className="space-y-1.5">
              <label htmlFor="campaign-date-arrival" className="block text-xs font-bold text-gray-800 uppercase tracking-wider">
                Nouvelle Date d&apos;Arrivée *
              </label>
              <input
                id="campaign-date-arrival"
                type="date"
                min={todayStr}
                value={newArrivalDate}
                onChange={(e) => setNewArrivalDate(e.target.value)}
                required
                className="w-full px-3.5 py-2.5 rounded-xl border border-gray-300 text-sm focus:ring-2 focus:ring-forest-500 outline-none"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="campaign-date-deadline" className="block text-xs font-bold text-gray-800 uppercase tracking-wider">
                Date Limite de Commande <span className="text-gray-400 font-normal normal-case">(optionnel)</span>
              </label>
              <input
                id="campaign-date-deadline"
                type="date"
                min={todayStr}
                value={newDeadlineDate}
                onChange={(e) => setNewDeadlineDate(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-gray-300 text-sm focus:ring-2 focus:ring-forest-500 outline-none"
              />
              <p className="text-xs text-gray-500 leading-relaxed">
                Après cette date, aucune nouvelle commande pour {editingDest.city_name}.
                Les autres destinations restent actives.
              </p>
            </div>

            <div className="p-3 rounded-xl bg-amber-50/80 border border-amber-200 text-amber-900 text-xs leading-relaxed">
              <span className="font-bold block">Impact automatique :</span>
              <p>• Les dates de <strong>{editingDest.city_name}</strong> seront actualisées.</p>
              <p>• Une notification ciblée sera envoyée aux revendeurs concernés.</p>
            </div>
          </form>
        )}
      </Dialog>
    </>
  );
}
