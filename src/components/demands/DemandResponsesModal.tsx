"use client";

import { useState, useTransition, useMemo } from "react";
import { Drawer } from "@/components/ui/Drawer";
import { DemandItem, DemandResponseItem } from "@/lib/queries/demands";
import { Province } from "@/lib/queries/geography";
import { createOrderFromDemandResponseAction } from "@/lib/actions/orders";
import { refuseProposalAction } from "@/lib/actions/demands";
import { ConfirmDialog } from "@/components/ui/Dialog";
import Select from "@/components/ui/Select";
import ReceivedProposalBadge, { DECLINED_WITHOUT_OFFER, hasOffer } from "./ReceivedProposalBadge";
import {
  Building2,
  Calendar,
  MapPin,
  AlertCircle,
  ShoppingBag,
  Clock,
  CheckCircle2,
  XCircle,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { formatMoney, formatQuantity, formatQuantityWithUnit } from "@/lib/utils/numberFormat";
import { formatEstimatedDeliveryDate } from "@/lib/demands/estimatedDeliveryDate";
import { DEMAND_PROVINCE_HINT, PROVINCE_PLACEHOLDER, savedSelection } from "@/lib/utils/territorySelection";
import { proposalNumbers } from "@/lib/utils/demandResponses";

/** Longueur maximale du motif (contrainte de la migration 054). */
const REFUSAL_REASON_MAX = 500;

interface DemandResponsesModalProps {
  isOpen: boolean;
  onClose: () => void;
  demand: DemandItem | null;
  provinces: Province[];
  onOrderSuccess?: (orderNumber: string) => void;
  onRefused?: (message: string) => void;
}

export default function DemandResponsesModal({
  isOpen,
  onClose,
  demand,
  provinces,
  onOrderSuccess,
  onRefused,
}: DemandResponsesModalProps) {
  const router = useRouter();
  const [selectedResponse, setSelectedResponse] = useState<DemandResponseItem | null>(null);
  const [isOrdering, setIsOrdering] = useState(false);
  const [isPending, startTransition] = useTransition();
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successOrder, setSuccessOrder] = useState<{
    orderNumber: string;
    totalAmount: number;
    currency: string;
  } | null>(null);

  // Form states for ordering
  // Mission A5 (BR-GEO-04) : seule la province de la demande peut être proposée (provenance affichée) ;
  // sinon état neutre, plus de première province de la liste.
  const [deliveryProvinceId, setDeliveryProvinceId] = useState(() =>
    savedSelection(demand?.province_id, provinces.map((p) => p.id))
  );
  const [provinceFromDemand, setProvinceFromDemand] = useState(() => deliveryProvinceId !== "");
  const [deliveryCity, setDeliveryCity] = useState(demand?.city || "");
  const [deliveryAddress, setDeliveryAddress] = useState("");
  const [orderNotes, setOrderNotes] = useState("");

  // Refus d'une proposition (054) : suivie par son identifiant, avec ses conditions relues.
  const [refusingId, setRefusingId] = useState<string | null>(null);
  const [refusalReason, setRefusalReason] = useState("");
  const [refusalError, setRefusalError] = useState<string | null>(null);

  const provinceOptions = useMemo(
    () => provinces.map((p) => ({ value: p.id, label: p.name })),
    [provinces]
  );

  if (!isOpen || !demand) return null;

  const responses = demand.responses || [];
  const numbers = proposalNumbers(responses);
  // Date du refus absente : base sans la migration 054, le refus n'est pas proposé.
  const canRefuse = (resp: DemandResponseItem) => resp.status === "proposed" && resp.reseller_refused_at === null;
  const refusing = responses.find((resp) => resp.id === refusingId && canRefuse(resp)) ?? null;

  const handleStartOrder = (resp: DemandResponseItem) => {
    setSelectedResponse(resp);
    setIsOrdering(true);
    setErrorMessage(null);
    const demandProvinceId = savedSelection(demand.province_id, provinces.map((p) => p.id));
    setDeliveryProvinceId(demandProvinceId);
    setProvinceFromDemand(demandProvinceId !== "");
    setDeliveryCity(demand.city || "");
  };

  const handleConfirmOrder = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedResponse) return;

    setErrorMessage(null);

    startTransition(async () => {
      try {
        const res = await createOrderFromDemandResponseAction({
          response_id: selectedResponse.id,
          delivery_province_id: deliveryProvinceId,
          delivery_city: deliveryCity,
          delivery_address: deliveryAddress,
          notes: orderNotes,
          // Prix affiché au revendeur : le serveur refuse la commande s'il a changé.
          expected_unit_price: selectedResponse.unit_price,
        });

        if (!res.success || res.error || !res.data) {
          // Le message métier renvoyé par le serveur (stock insuffisant, prix invalide
          // ou modifié…) est affiché tel quel ; aucun succès n'est annoncé.
          setErrorMessage(res.error || "Une erreur est survenue lors de la validation de la commande.");
        } else {
          setSuccessOrder({
            orderNumber: res.data.orderNumber,
            totalAmount: res.data.totalAmount,
            currency: res.data.currency || selectedResponse.currency,
          });
          onOrderSuccess?.(res.data.orderNumber);
        }
      } catch {
        setErrorMessage("La commande n'a pas pu être envoyée. Vérifiez votre connexion puis réessayez.");
      }
    });
  };

  const startRefusal = (responseId: string) => {
    setRefusingId(responseId);
    setRefusalReason("");
    setRefusalError(null);
  };

  const handleConfirmRefusal = () => {
    if (!refusing || isPending) return;
    setRefusalError(null);
    startTransition(async () => {
      try {
        // Version affichée : une proposition modifiée entre-temps n'est jamais refusée sans être relue.
        const res = await refuseProposalAction({
          responseId: refusing.id,
          reason: refusalReason,
          seenVersion: refusing.updated_at,
        });
        if (res.error) {
          setRefusalError(res.error);
        } else {
          setRefusingId(null);
          onRefused?.(res.message || "Proposition refusée. La société en est informée.");
        }
      } catch {
        setRefusalError("Le refus n'a pas pu être envoyé. Vérifiez votre connexion puis réessayez.");
      }
    });
  };

  // Lot UX/UI 5B : grand tiroir partagé (focus, Échap bloqué pendant l'envoi, verrouillage compté).
  return (
    <>
    <Drawer
      isOpen={isOpen}
      onClose={onClose}
      size="xl"
      isDismissable={!isPending}
      showCloseButton={!isPending}
      title={`Propositions reçues (${responses.length})`}
      description={
        <>
          Demande : <strong className="text-gray-800">{demand.product?.name || "Produit"}</strong> •{" "}
          {formatQuantityWithUnit(demand.quantity, demand.unit)}
        </>
      }
    >
        <div className="space-y-4">
          {successOrder ? (
            <div className="p-6 text-center space-y-4 animate-in zoom-in-95 duration-200">
              <div className="w-14 h-14 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center mx-auto">
                <CheckCircle2 className="w-8 h-8" />
              </div>
              <div className="space-y-1">
                <h3 className="text-lg font-bold text-gray-900">Commande validée avec succès !</h3>
                <p className="text-xs text-gray-600">
                  N° de commande : <strong className="font-mono text-emerald-800">{successOrder.orderNumber}</strong>
                </p>
                <p className="text-xs font-semibold text-gray-700">
                  Montant total : {formatMoney(successOrder.totalAmount, successOrder.currency)}
                </p>
              </div>
              <p className="text-xs text-gray-500 bg-gray-50 p-3 rounded-xl border border-gray-200/60 max-w-md mx-auto">
                Le stock a été réservé et la société a été notifiée. Vous pouvez suivre l&apos;acheminement dans votre espace Commandes.
              </p>
              <div className="pt-2 flex justify-center gap-3">
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    router.push("/dashboard/reseller/orders");
                  }}
                  className="px-5 py-2.5 text-xs font-bold text-white bg-earth-800 hover:bg-earth-900 rounded-xl transition-all shadow-sm flex items-center gap-2"
                >
                  <ShoppingBag className="w-4 h-4" />
                  Voir mes commandes
                </button>
              </div>
            </div>
          ) : isOrdering && selectedResponse ? (
            /* Formulaire de commande */
            <form onSubmit={handleConfirmOrder} className="space-y-4 animate-in slide-in-from-right-4 duration-200">
              <div className="flex items-center justify-between pb-2 border-b border-gray-100">
                <span className="text-xs font-bold text-gray-800">
                  Confirmation de commande chez {selectedResponse.company?.name || "Société"}
                </span>
                <button
                  type="button"
                  onClick={() => setIsOrdering(false)}
                  className="text-xs text-earth-700 hover:underline font-semibold"
                >
                  ← Revenir aux propositions
                </button>
              </div>

              {errorMessage && (
                <div role="alert" className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-start gap-2.5">
                  <AlertCircle className="w-4 h-4 shrink-0 text-rose-600 mt-0.5" />
                  <div className="flex-1 leading-relaxed">{errorMessage}</div>
                </div>
              )}

              {/* Récapitulatif de l'offre */}
              <div className="p-3.5 bg-earth-50/70 border border-earth-200/80 rounded-xl space-y-2 text-xs">
                <div className="flex justify-between items-center">
                  <span className="text-gray-600 font-medium">Production :</span>
                  <span className="font-bold text-gray-900">{selectedResponse.production?.title || demand.product?.name || "Production réelle"}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-gray-600 font-medium">Quantité :</span>
                  <span className="font-bold text-gray-900">{selectedResponse.proposed_quantity} {demand.unit}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-gray-600 font-medium">Prix unitaire :</span>
                  <span className="font-bold text-gray-900">{formatMoney(selectedResponse.unit_price, selectedResponse.currency)}/{demand.unit}</span>
                </div>
                <div className="pt-2 border-t border-earth-200 flex justify-between items-center text-sm">
                  <span className="font-bold text-earth-950">Total à régler :</span>
                  <span className="font-extrabold text-earth-800">
                    {formatMoney((selectedResponse.proposed_quantity || 0) * (selectedResponse.unit_price || 0), selectedResponse.currency)}
                  </span>
                </div>
              </div>

              {/* Province de livraison */}
              <div className="space-y-1.5">
                <label htmlFor="demand-order-province" className="block text-xs font-semibold text-gray-800">
                  Province de livraison <span className="text-rose-500">*</span>
                </label>
                <Select
                  id="demand-order-province"
                  required
                  searchable
                  leftIcon={<MapPin className="w-4 h-4 text-earth-700" />}
                  placeholder={PROVINCE_PLACEHOLDER}
                  value={deliveryProvinceId}
                  onChange={(e) => {
                    setDeliveryProvinceId(e.target.value);
                    setProvinceFromDemand(false);
                  }}
                  options={provinceOptions}
                />
                {provinceFromDemand && (
                  <p className="text-[11px] text-gray-600 leading-relaxed">{DEMAND_PROVINCE_HINT}</p>
                )}
              </div>

              {/* Ville & Adresse */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <label htmlFor="demand-order-city" className="block text-xs font-semibold text-gray-800">Ville / Commune</label>
                  <input
                    id="demand-order-city"
                    type="text"
                    autoComplete="address-level2"
                    placeholder="Ex: Lubumbashi"
                    value={deliveryCity}
                    onChange={(e) => setDeliveryCity(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-xs rounded-xl border border-gray-300 focus:ring-2 focus:ring-earth-600 focus:border-earth-600"
                  />
                </div>
                <div className="space-y-1.5">
                  <label htmlFor="demand-order-address" className="block text-xs font-semibold text-gray-800">Adresse / Point de livraison</label>
                  <input
                    id="demand-order-address"
                    type="text"
                    autoComplete="street-address"
                    placeholder="Ex: Dépôt Avenue des Usines N°12"
                    value={deliveryAddress}
                    onChange={(e) => setDeliveryAddress(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-xs rounded-xl border border-gray-300 focus:ring-2 focus:ring-earth-600 focus:border-earth-600"
                  />
                </div>
              </div>

              {/* Notes logistiques */}
              <div className="space-y-1.5">
                <label htmlFor="demand-order-notes" className="block text-xs font-semibold text-gray-800">Notes pour la société (optionnel)</label>
                <textarea
                  id="demand-order-notes"
                  rows={2}
                  placeholder="Instructions de déchargement ou contact sur place..."
                  value={orderNotes}
                  onChange={(e) => setOrderNotes(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-xs rounded-xl border border-gray-300 focus:ring-2 focus:ring-earth-600 focus:border-earth-600 resize-none"
                />
              </div>

              <div className="pt-3 border-t border-gray-100 flex items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setIsOrdering(false)}
                  disabled={isPending}
                  className="px-4 py-2 text-xs font-semibold text-gray-600 hover:text-gray-800 rounded-xl hover:bg-gray-100"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  disabled={isPending}
                  className="px-5 py-2.5 text-xs font-bold text-white bg-emerald-700 hover:bg-emerald-800 active:scale-95 disabled:opacity-50 rounded-xl shadow-sm transition-all flex items-center gap-1.5"
                >
                  {isPending ? (
                    <>
                      <span className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                      Création de la commande...
                    </>
                  ) : (
                    <>
                      <ShoppingBag className="w-3.5 h-3.5" />
                      Confirmer et Commander ({formatMoney((selectedResponse.proposed_quantity || 0) * (selectedResponse.unit_price || 0), selectedResponse.currency)})
                    </>
                  )}
                </button>
              </div>
            </form>
          ) : responses.length === 0 ? (
            /* État vide soigné (Règle 2) */
            <div className="p-8 text-center space-y-3">
              <div className="w-12 h-12 rounded-full bg-gray-100 text-gray-400 flex items-center justify-center mx-auto">
                <Clock className="w-6 h-6" />
              </div>
              <h3 className="text-sm font-bold text-gray-800">Aucune proposition reçue pour l&apos;instant</h3>
              <p className="text-xs text-gray-500 max-w-sm mx-auto">
                Les sociétés de votre zone ont été notifiées. Leurs propositions s&apos;afficheront ici dès qu&apos;elles y répondront.
              </p>
            </div>
          ) : (
            /* Liste des propositions reçues : à décider d'abord, puis l'historique (ADR-112) */
            <div className="space-y-3">
              {refusalError && !refusing && (
                <div role="alert" className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-start gap-2.5">
                  <AlertCircle className="w-4 h-4 shrink-0 text-rose-600 mt-0.5" aria-hidden="true" />
                  <div className="flex-1 leading-relaxed">{refusalError}</div>
                </div>
              )}
              {responses.map((resp) => {
                const isProposed = resp.status === "proposed";
                const offer = hasOffer(resp);
                const number = numbers.get(resp.id);
                const companyName = resp.company?.name || "Société";

                return (
                  <div
                    key={resp.id}
                    className="p-4 rounded-2xl border border-gray-200 hover:border-earth-300 transition-all bg-white hover:shadow-sm space-y-3"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div className="flex items-center gap-2.5">
                        <div className="w-9 h-9 shrink-0 rounded-xl bg-earth-100 text-earth-800 font-bold flex items-center justify-center text-xs shadow-2xs">
                          <Building2 className="w-4 h-4" />
                        </div>
                        <div>
                          <h4 className="text-xs font-bold text-gray-900">{companyName}</h4>
                          {number && <p className="text-xs font-semibold text-gray-700">Proposition n° {number}</p>}
                          {offer && (
                            <p className="text-xs text-gray-500">
                              Proposition adossée à : <strong className="text-gray-700">{resp.production?.title || "Production réelle"}</strong>
                            </p>
                          )}
                        </div>
                      </div>

                      {/* Statut badge */}
                      <ReceivedProposalBadge response={resp} />
                    </div>

                    {/* Données chiffrées */}
                    {!offer && <p className="text-xs text-gray-600">{DECLINED_WITHOUT_OFFER}</p>}
                    {offer && (
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 p-2.5 rounded-xl bg-gray-50 text-xs">
                      <div>
                        <span className="text-xs text-gray-500 block">Quantité</span>
                        <span className="font-bold text-gray-900">{formatQuantity(resp.proposed_quantity)} {resp.unit || demand.unit}</span>
                      </div>
                      <div>
                        <span className="text-xs text-gray-500 block">Prix unitaire</span>
                        <span className="font-bold text-gray-900">{formatMoney(resp.unit_price, resp.currency)}/{resp.unit || demand.unit}</span>
                      </div>
                      <div className="col-span-2 sm:col-span-1">
                        <span className="text-xs text-gray-500 block">Montant total</span>
                        <span className="font-extrabold text-earth-800">
                          {formatMoney((resp.proposed_quantity || 0) * (resp.unit_price || 0), resp.currency)}
                        </span>
                      </div>
                    </div>
                    )}

                    <p className="text-xs text-gray-500 flex items-center gap-1.5">
                      <Calendar className="w-3.5 h-3.5 text-gray-400" />
                      {offer ? "Proposé le" : "Réponse du"} : <strong>{new Date(resp.created_at).toLocaleDateString("fr-FR")}</strong>
                    </p>

                    {/* MP-1 : date de livraison estimée par la société (facultative) */}
                    {formatEstimatedDeliveryDate(resp.estimated_delivery_date) && (
                      <p className="text-xs text-gray-500 flex items-center gap-1.5">
                        <Calendar className="w-3.5 h-3.5 text-gray-400" />
                        Livraison estimée : <strong>{formatEstimatedDeliveryDate(resp.estimated_delivery_date)}</strong>
                      </p>
                    )}

                    {resp.message && (
                      <p className="text-[11px] text-gray-600 bg-gray-50/80 p-2 rounded-lg border border-gray-100 italic">
                        &ldquo;{resp.message}&rdquo;
                      </p>
                    )}

                    {/* Refus du revendeur : conservé avec sa date et son motif */}
                    {resp.reseller_refused_at && (
                      <div className="p-2.5 rounded-lg bg-rose-50 border border-rose-200 text-xs space-y-0.5">
                        <p className="font-semibold text-rose-800">
                          Refusée le {new Date(resp.reseller_refused_at).toLocaleDateString("fr-FR")}
                        </p>
                        {resp.reseller_refusal_reason && (
                          <p className="text-gray-700 whitespace-pre-line break-words">Motif : {resp.reseller_refusal_reason}</p>
                        )}
                      </div>
                    )}

                    {/* Boutons d'action */}
                    {isProposed && (
                      <div className="pt-2 flex flex-wrap justify-end gap-2">
                        {canRefuse(resp) && (
                          <button
                            type="button"
                            onClick={() => startRefusal(resp.id)}
                            aria-label={`Refuser la proposition de ${companyName}`}
                            className="px-4 py-2 text-xs font-bold text-rose-700 bg-white border border-rose-200 hover:bg-rose-50 active:scale-95 rounded-xl transition-all flex items-center gap-1.5"
                          >
                            <XCircle className="w-3.5 h-3.5" aria-hidden="true" />
                            Refuser
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => handleStartOrder(resp)}
                          className="px-4 py-2 text-xs font-bold text-white bg-emerald-700 hover:bg-emerald-800 active:scale-95 rounded-xl shadow-xs transition-all flex items-center gap-1.5"
                        >
                          <ShoppingBag className="w-3.5 h-3.5" />
                          Accepter et Commander
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
    </Drawer>

    {refusing && (
      <ConfirmDialog
        isOpen
        onClose={() => setRefusingId(null)}
        onConfirm={handleConfirmRefusal}
        title="Refuser cette proposition ?"
        description={`Vous refusez la proposition de ${refusing.company?.name || "la société"}. Elle ne pourra plus être acceptée. La société est informée de votre refus, avec votre motif si vous en donnez un.${
          demand.status === "active"
            ? " Elle pourra vous envoyer une nouvelle proposition, et votre demande reste ouverte aux autres sociétés."
            : ""
        }`}
        confirmText="Refuser la proposition"
        cancelText="Garder la proposition"
        isLoading={isPending}
      >
        <p className="mt-2 text-xs font-semibold text-gray-900">
          Conditions proposées : {formatQuantityWithUnit(refusing.proposed_quantity, refusing.unit || demand.unit)} à{" "}
          {formatMoney(refusing.unit_price, refusing.currency)}/{refusing.unit || demand.unit}
        </p>
        <label htmlFor="proposal-refusal-reason" className="block text-xs font-semibold text-gray-700 mt-3">
          Motif du refus (facultatif)
        </label>
        <textarea
          id="proposal-refusal-reason"
          rows={3}
          maxLength={REFUSAL_REASON_MAX}
          placeholder="Ex: prix trop élevé, livraison trop tardive..."
          value={refusalReason}
          onChange={(e) => setRefusalReason(e.target.value)}
          disabled={isPending}
          aria-describedby="proposal-refusal-help"
          className="mt-1 w-full px-3 py-2 rounded-xl border border-gray-300 text-sm text-gray-900 focus:ring-2 focus:ring-earth-600 focus:border-earth-600"
        />
        <p id="proposal-refusal-help" className="text-xs text-gray-500">
          Il sera lu par la société. Ne donnez pas d&apos;information confidentielle.
        </p>
        {refusalError && (
          <p role="alert" className="mt-2 text-xs text-rose-800 bg-rose-50 border border-rose-200 rounded-xl px-3 py-2">
            {refusalError}
          </p>
        )}
      </ConfirmDialog>
    )}
    </>
  );
}
