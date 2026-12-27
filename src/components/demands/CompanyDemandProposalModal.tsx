import { useState, useRef, useTransition, useMemo } from "react";
import { Drawer } from "@/components/ui/Drawer";
import { DemandItem, DemandResponseItem } from "@/lib/queries/demands";
import { createDemandProposalAction } from "@/lib/actions/demands";
import { Select } from "@/components/ui/Select";
import { Send, AlertCircle, DollarSign, Scale, FileText, Info, CheckCircle2, Sprout } from "lucide-react";
import { formatMoney, formatQuantityWithUnit } from "@/lib/utils/numberFormat";
import EstimatedDeliveryDateField from "@/components/demands/EstimatedDeliveryDateField";
import { formatLongDate } from "@/components/demands/CompanyResponseCard";

interface CompanyProductionOption {
  id: string;
  title: string;
  expected_quantity: number;
  unit: string;
  status: string;
  product_id: string;
}

interface CompanyDemandProposalModalProps {
  isOpen: boolean;
  onClose: () => void;
  demand: DemandItem | null;
  /** Réponse actuelle de la société : proposition en attente (l'envoi la modifie) ou refusée (il en crée une autre). */
  previousResponse?: DemandResponseItem | null;
  companyProductions: CompanyProductionOption[];
  onSuccess?: (message: string) => void;
  /** MP-1 / D-12 (Z1) : date du jour de la société (fuseau de sa province) ; null → champ de date indisponible. */
  deliveryDateToday?: string | null;
}

/** Ce que l'envoi change quand la société a déjà proposé pour cette demande (054, ADR-112). */
function PreviousProposal({ response, demandUnit }: { response: DemandResponseItem; demandUnit: string }) {
  const unit = response.unit || demandUnit;
  const terms = `${formatQuantityWithUnit(response.proposed_quantity, unit)} à ${formatMoney(response.unit_price, response.currency)}/${unit}`;
  const refusedAt = response.status === "cancelled" ? response.reseller_refused_at : null;
  if (response.status !== "proposed" && !refusedAt) return null;
  return (
    <div className="p-3.5 rounded-xl bg-blue-50 border border-blue-200 text-blue-900 text-xs flex items-start gap-2.5">
      <Info className="w-4 h-4 shrink-0 text-blue-700 mt-0.5" aria-hidden="true" />
      <div className="flex-1 min-w-0 leading-relaxed space-y-1">
        <p className="font-bold">{refusedAt ? "Nouvelle proposition après un refus" : "Vous modifiez votre proposition en attente"}</p>
        <p className="break-words">
          {refusedAt
            ? `Proposition refusée le ${formatLongDate(refusedAt)} : ${terms}. ${
                response.reseller_refusal_reason ? `Motif : « ${response.reseller_refusal_reason} »` : "Aucun motif donné."
              }`
            : `Proposition actuelle : ${terms}. Après l'envoi, le revendeur verra seulement les nouvelles conditions.`}
        </p>
      </div>
    </div>
  );
}

export default function CompanyDemandProposalModal({
  isOpen,
  onClose,
  demand,
  previousResponse = null,
  companyProductions,
  onSuccess,
  deliveryDateToday = null,
}: CompanyDemandProposalModalProps) {
  const formRef = useRef<HTMLFormElement>(null);
  const [isPending, startTransition] = useTransition();
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  // Filtrer les productions de l'entreprise correspondant au produit demandé
  const eligibleProductions = companyProductions.filter(
    (p) => !demand || p.product_id === demand.product_id
  );

  const [selectedProductionId, setSelectedProductionId] = useState(
    eligibleProductions[0]?.id || ""
  );
  const [quantity, setQuantity] = useState(demand ? String(demand.quantity) : "");
  const [unitPrice, setUnitPrice] = useState("");
  const [currency, setCurrency] = useState("USD");
  // MP-1 (A1, ADR-106) : la date de livraison estimée revient avec la colonne
  // demand_responses.estimated_delivery_date (migration 045), contrôlée par la base (D-12, Z1).
  const [estimatedDeliveryDate, setEstimatedDeliveryDate] = useState("");
  const [message, setMessage] = useState("");

  const productionOptions = useMemo(() => {
    return eligibleProductions.map((p) => ({
      value: p.id,
      label: p.title,
      badge: p.status === "harvested" ? "Récoltée" : "En culture",
      description: `${p.expected_quantity} ${p.unit} disponibles`,
    }));
  }, [eligibleProductions]);


  if (!isOpen || !demand) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setSuccessMessage(null);

    const formData = new FormData(formRef.current || undefined);
    formData.set("demand_id", demand.id);
    // Proposition en attente affichée ci-dessus, que cet envoi modifie ; sinon, nouvelle proposition (ADR-112).
    if (previousResponse?.status === "proposed") formData.set("proposal_id", previousResponse.id);

    startTransition(async () => {
      const res = await createDemandProposalAction(formData);

      if (res.error) {
        setErrorMessage(res.error);
      } else {
        setSuccessMessage("Votre proposition commerciale a été envoyée au revendeur avec succès !");
        onSuccess?.(res.message || "Proposition envoyée avec succès !");
        setTimeout(() => {
          onClose();
        }, 1200);
      }
    });
  };

  const selectedProduction = eligibleProductions.find((p) => p.id === selectedProductionId);
  const unitOfSale = selectedProduction?.unit || demand.unit;

  const numQuantity = Number(quantity);
  const numUnitPrice = Number(unitPrice);
  const isValidCalc = !isNaN(numQuantity) && numQuantity > 0 && !isNaN(numUnitPrice) && numUnitPrice > 0;
  const calculatedTotal = isValidCalc ? Math.round(numQuantity * numUnitPrice * 100) / 100 : 0;

  // Lot UX/UI 5B : surface partagée Drawer (focus, Échap, verrouillage compté du défilement).
  return (
    <Drawer
      isOpen={isOpen}
      onClose={onClose}
      size="lg"
      isDismissable={!isPending}
      showCloseButton={!isPending}
      icon={<Send className="w-5 h-5" />}
      title={"Formuler une proposition commerciale"}
      description={"Répondez à la demande du revendeur avec vos volumes et conditions tarifaires."}
      footer={
        <>
          <button
            type="button"
            onClick={onClose}
            disabled={isPending}
            className="px-4 py-2 text-xs font-semibold text-gray-600 hover:text-gray-800 rounded-xl hover:bg-gray-100 transition-all"
          >
            Annuler
          </button>
          <button
            type="submit"
            form="proposal-form"
            disabled={isPending || successMessage !== null || eligibleProductions.length === 0 || !quantity || !unitPrice}
            className="px-5 py-2 text-xs font-bold text-white bg-earth-800 hover:bg-earth-900 active:scale-95 disabled:opacity-50 disabled:pointer-events-none rounded-xl shadow-sm transition-all flex items-center gap-1.5"
          >
            {isPending ? (
              <>
                <span className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                Envoi...
              </>
            ) : (
              <>
                <Send className="w-3.5 h-3.5" />
                Transmettre ma proposition
              </>
            )}
          </button>
        </>
      }
    >
        {/* Détails de la demande revendeur */}
        <div className="px-4 py-3.5 rounded-2xl bg-earth-50/50 border border-earth-100 flex flex-col gap-1.5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-earth-950">
              {demand.product?.name || "Produit recherché"}
            </span>
            <span className="text-xs font-extrabold text-earth-700 bg-white px-2.5 py-0.5 rounded-full border border-earth-200 shadow-2xs">
              Demande : {formatQuantityWithUnit(demand.quantity, demand.unit)}
            </span>
          </div>
          <p className="text-xs text-gray-600 flex items-center gap-2">
            <span>📍 Destination : {demand.province?.name || "Province"} {demand.city ? `(${demand.city})` : ""}</span>
          </p>
          {demand.notes && (
            <p className="text-[11px] text-gray-500 italic bg-white/70 p-2 rounded-lg border border-gray-100 mt-1">
              &ldquo;{demand.notes}&rdquo;
            </p>
          )}
        </div>

        {previousResponse && !successMessage && <PreviousProposal response={previousResponse} demandUnit={demand.unit} />}

        {/* Form Body */}
        <form id="proposal-form" ref={formRef} onSubmit={handleSubmit} className="space-y-4">
          {errorMessage && (
            <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-start gap-2.5">
              <AlertCircle className="w-4 h-4 shrink-0 text-rose-600 mt-0.5" />
              <div className="flex-1 leading-relaxed">{errorMessage}</div>
            </div>
          )}

          {successMessage && (
            <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs flex items-start gap-2.5">
              <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600 mt-0.5" />
              <div className="flex-1 leading-relaxed font-semibold">{successMessage}</div>
            </div>
          )}

          {/* Choix de la production réelle de l'exploitation */}
          <div className="space-y-1.5">
            <label id="proposal-production-label" className="block text-xs font-semibold text-gray-800">
              Associer à l&apos;une de vos productions réelles <span className="text-rose-600">*</span>
            </label>
            {eligibleProductions.length === 0 ? (
              <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-xs flex items-start gap-2">
                <Info className="w-4 h-4 shrink-0 text-amber-700 mt-0.5" />
                <div>
                  Vous n&apos;avez aucune production active de {demand.product?.name || "ce produit"} déclarée dans votre société. Vous devez d&apos;abord créer ou déclarer cette production.
                </div>
              </div>
            ) : (
              <Select aria-labelledby="proposal-production-label"
                name="production_id"
                required
                value={selectedProductionId}
                onChange={(e) => setSelectedProductionId(e.target.value)}
                options={productionOptions}
                searchable={eligibleProductions.length > 4}
                searchPlaceholder="Rechercher une production..."
                leftIcon={<Sprout className="w-4 h-4 text-earth-600" />}
              />
            )}
          </div>

          {/* Quantité & Prix unitaire */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <label htmlFor="proposal-quantity" className="block text-xs font-semibold text-gray-800">
                Quantité proposée ({unitOfSale}) <span className="text-rose-600">*</span>
              </label>
              <div className="relative">
                <input id="proposal-quantity"
                  type="number"
                  name="proposed_quantity"
                  required
                  min="0.001"
                  step="any"
                  placeholder="Ex: 20"
                  value={quantity}
                  onChange={(e) => setQuantity(e.target.value)}
                  className="w-full pl-9 pr-16 py-2.5 text-sm rounded-xl border border-gray-300 focus:ring-2 focus:ring-earth-600 focus:border-earth-600 font-semibold"
                />
                <Scale className="w-4 h-4 text-gray-400 absolute left-3 top-3" />
                <span className="absolute right-3 top-2 text-xs font-bold text-gray-600 bg-gray-100 px-2 py-0.5 rounded-md truncate max-w-[5rem]">
                  {unitOfSale}
                </span>
              </div>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="proposal-unit-price" className="block text-xs font-semibold text-gray-800">
                Prix unitaire ({currency}/{unitOfSale}) <span className="text-rose-600">*</span>
              </label>
              <div className="flex gap-2">
                <div className="relative flex-1">
                  <input id="proposal-unit-price"
                    type="number"
                    name="unit_price"
                    required
                    min="0.01"
                    step="any"
                    placeholder="Ex: 1000000"
                    value={unitPrice}
                    onChange={(e) => setUnitPrice(e.target.value)}
                    className="w-full pl-9 pr-3.5 py-2.5 text-sm rounded-xl border border-gray-300 focus:ring-2 focus:ring-earth-600/20 focus:border-earth-600 outline-none font-bold text-earth-900 transition-all"
                  />
                  <DollarSign className="w-4 h-4 text-earth-700 absolute left-3 top-3.5 pointer-events-none" />
                </div>
                <div className="w-28 shrink-0">
                  <Select
                    aria-label="Devise"
                    name="currency"
                    value={currency}
                    onChange={(e) => setCurrency(e.target.value)}
                    options={[
                      { value: "CDF", label: "CDF" },
                      { value: "USD", label: "USD" },
                    ]}
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Calcul du montant total prévisionnel */}
          {isValidCalc ? (
            <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 space-y-1 text-xs">
              <div className="flex items-center justify-between">
                <span className="text-emerald-900 font-semibold">Montant total de votre proposition :</span>
                <span className="text-base font-extrabold text-emerald-800">
                  {formatMoney(calculatedTotal, currency)}
                </span>
              </div>
              <p className="text-xs text-emerald-700 font-medium">
                Détail : {formatQuantityWithUnit(numQuantity, unitOfSale)} × {formatMoney(numUnitPrice, currency)}/{unitOfSale}
              </p>
            </div>
          ) : (
            <div className="p-3 rounded-xl bg-gray-50 border border-gray-200 text-xs text-gray-500 text-center">
              Renseignez une quantité et un prix unitaire valides pour calculer le montant total.
            </div>
          )}

          {/* MP-1 : date de livraison estimée (facultative ; champ désactivé → non transmis) */}
          <EstimatedDeliveryDateField
            id="proposal-estimated-delivery-date"
            value={estimatedDeliveryDate}
            onChange={setEstimatedDeliveryDate}
            companyToday={deliveryDateToday}
            disabled={isPending}
          />

          {/* Message ou conditions */}
          <div className="space-y-1.5">
            <label htmlFor="proposal-message" className="block text-xs font-semibold text-gray-800">
              Message et conditions logistiques pour le revendeur (optionnel)
            </label>
            <div className="relative">
              <textarea id="proposal-message"
                name="message"
                rows={3}
                placeholder="Ex: Marchandise conditionnée en sacs de 50 kg, disponible au dépôt de Kolwezi ou livrable sous 48h..."
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                className="w-full pl-9 pr-3.5 py-2.5 text-xs rounded-xl border border-gray-300 focus:ring-2 focus:ring-earth-600 focus:border-earth-600 resize-none"
              />
              <FileText className="w-4 h-4 text-gray-400 absolute left-3 top-3 pointer-events-none" />
            </div>
          </div>
        </form>
    </Drawer>
  );
}
