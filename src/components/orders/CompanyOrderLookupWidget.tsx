"use client";

import { useState, useEffect, useRef, useTransition } from "react";
import { createPortal } from "react-dom";
import { lookupOrderForDeliveryAction, LookupDeliveryOrderResult } from "@/lib/actions/orders";
import dynamic from "next/dynamic";
import DeliveryConfirmationModal from "./DeliveryConfirmationModal";
import BandeScannerMobile from "./BandeScannerMobile";
import { Camera, Search, AlertCircle, QrCode, Sparkles, HelpCircle, ChevronDown } from "lucide-react";

// PERF-03 : html5-qrcode n'est chargé qu'à l'ouverture du scanner (jamais côté serveur).
const QRScannerModal = dynamic(() => import("./QRScannerModal"), { ssr: false });

/**
 * Emplacement du bouton « Scanner » sous 640 px : élément vide placé par la page dans la ligne de son titre
 * (`PageHeader`, à côté de « Commandes reçues »). Le widget y rend son bouton par un portail : état et
 * comportement du scanner restent ici, inchangés (troisième emplacement, 2026-11-20).
 */
export const EMPLACEMENT_SCANNER_MOBILE_ID = "emplacement-scanner-mobile";

interface CompanyOrderLookupWidgetProps {
  /** Appelé avec le numéro de la commande dont la livraison vient d'être confirmée. */
  onDeliveryUpdated?: (orderNumber: string) => void;
}

export default function CompanyOrderLookupWidget({
  onDeliveryUpdated,
}: CompanyOrderLookupWidgetProps) {
  const [searchNumber, setSearchNumber] = useState("");
  const [isScannerOpen, setIsScannerOpen] = useState(false);
  const [foundOrder, setFoundOrder] = useState<LookupDeliveryOrderResult | null>(null);
  const [isConfirmationOpen, setIsConfirmationOpen] = useState(false);
  const [lookupError, setLookupError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  const [emplacementMobile, setEmplacementMobile] = useState<HTMLElement | null>(null);
  const [aideOuverte, setAideOuverte] = useState(false);
  // Bouton « Scanner » de la ligne du titre : la bande basse (ADR-070) apparaît quand il sort de l'écran.
  const [boutonTitre, setBoutonTitre] = useState<HTMLButtonElement | null>(null);
  // ADR-071 : bande affichée, le bouton du titre (hors de l'écran) sort de l'arbre d'accessibilité et de la
  // tabulation ; un seul bouton « Scanner » exposé à la fois. Décidé par BandeScannerMobile, jamais sous le focus.
  const [titreMasque, setTitreMasque] = useState(false);
  const erreurRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setEmplacementMobile(document.getElementById(EMPLACEMENT_SCANNER_MOBILE_ID));
  }, []);

  // ADR-070 : un scan lancé depuis la bande basse (page défilée) affiche son éventuel message d'erreur dans ce bloc,
  // en haut de page. Le message est ramené à l'écran s'il n'y est pas déjà (marges de défilement : en-tête collant en
  // haut, barre basse et bande en bas) ; s'il est déjà visible, la page ne bouge pas.
  useEffect(() => {
    if (!lookupError || !erreurRef.current) return;
    const animer = !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    erreurRef.current.scrollIntoView({ block: "nearest", behavior: animer ? "smooth" : "auto" });
  }, [lookupError]);

  const ouvrirScanner = () => {
    setLookupError(null);
    setIsScannerOpen(true);
  };

  const handlePerformLookup = (identifier: string) => {
    let clean = identifier.trim();
    if (!clean) return;

    // Si une URL a été scannée (ex: https://.../orders/CMD-1234), extraire le token ou numéro
    if (clean.includes("/") || clean.includes("?")) {
      try {
        const urlObj = new URL(clean);
        const pathSegments = urlObj.pathname.split("/").filter(Boolean);
        if (pathSegments.length > 0) {
          clean = pathSegments[pathSegments.length - 1];
        }
      } catch {
        const parts = clean.split("?")[0].split("/").filter(Boolean);
        if (parts.length > 0) {
          clean = parts[parts.length - 1];
        }
      }
    }

    setLookupError(null);

    startTransition(async () => {
      const res = await lookupOrderForDeliveryAction(clean);

      if (!res.success || !res.data) {
        setLookupError(res.error || "Commande introuvable.");
        return;
      }

      setFoundOrder(res.data);
      setIsConfirmationOpen(true);
      setSearchNumber("");
    });
  };

  const handleManualSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    handlePerformLookup(searchNumber);
  };

  const handleScanSuccess = (decodedText: string) => {
    setIsScannerOpen(false);
    handlePerformLookup(decodedText);
  };

  return (
    <>
      <div className="bg-gradient-to-br from-forest-900 via-forest-950 to-forest-900 rounded-3xl p-3.5 sm:p-5 text-white shadow-xl relative overflow-hidden border border-forest-800/60">
        {/* Décoration d'arrière-plan */}
        <div className="absolute top-0 right-0 w-64 h-64 bg-emerald-500/10 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute -bottom-10 -left-10 w-48 h-48 bg-forest-400/10 rounded-full blur-2xl pointer-events-none" />

        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-2.5 md:gap-5">
          {/* Titre et bouton d'aide sur une ligne ; texte d'aide replié, au contenu inchangé
              (Lot 6B, correctif NAV-06, arbitrage E). Scanner et saisie du numéro inchangés. */}
          <div className="flex items-center justify-between gap-3 min-w-0 md:max-w-md">
            <div className="min-w-0">
              <div className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-forest-200">
                <QrCode className="w-3 h-3" aria-hidden="true" />
                Récupération Rapide & Retrait
              </div>
              <h3 className="text-sm sm:text-lg font-black text-white tracking-tight">
                Retrouver une commande reçue
              </h3>
            </div>
            <button
              type="button"
              onClick={() => setAideOuverte((v) => !v)}
              aria-expanded={aideOuverte}
              aria-controls="aide-recuperation-commande"
              className="inline-flex items-center gap-1 min-h-11 sm:min-h-9 px-3 rounded-xl text-xs font-semibold text-forest-100 bg-forest-800/70 border border-forest-700/60 hover:bg-forest-800 transition-colors shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400"
            >
              <HelpCircle className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Aide</span>
              <ChevronDown
                className={`w-3.5 h-3.5 motion-safe:transition-transform ${aideOuverte ? "rotate-180" : ""}`}
                aria-hidden="true"
              />
            </button>
          </div>

          {/* Actions : Bouton Scanner Desktop + Saisie Manuelle */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 w-full md:w-auto">
            {/* Bouton Caméra Desktop (intégré dans la bannière sur écrans >= sm) */}
            <button
              type="button"
              onClick={() => {
                setLookupError(null);
                setIsScannerOpen(true);
              }}
              aria-label="Scanner un QR code"
              className="hidden sm:flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-bold text-forest-950 bg-emerald-400 hover:bg-emerald-300 active:scale-[0.98] rounded-2xl transition-all shadow-md shrink-0 border border-transparent focus:outline-none focus:ring-2 focus:ring-emerald-400"
            >
              <Camera className="w-4 h-4 text-forest-950 group-hover:rotate-6 transition-transform shrink-0" />
              <span className="font-bold">Scanner un QR</span>
            </button>

            <span className="hidden sm:inline text-xs text-forest-300/80 text-center font-medium sm:px-1">ou</span>

            {/* Champ de recherche par numéro */}
            <form onSubmit={handleManualSubmit} className="flex items-center gap-1.5 w-full sm:w-72">
              <div className="relative flex-1">
                <input
                  type="text"
                  value={searchNumber}
                  onChange={(e) => {
                    setSearchNumber(e.target.value);
                    if (lookupError) setLookupError(null);
                  }}
                  placeholder="N° de commande (ex: CMD-...)"
                  className="w-full pl-3.5 pr-8 py-2.5 text-xs rounded-2xl bg-forest-800/90 border border-forest-700 text-white placeholder:text-forest-300 focus:outline-none focus:ring-2 focus:ring-emerald-400/80 font-mono"
                />
                {searchNumber && (
                  <button
                    type="button"
                    onClick={() => setSearchNumber("")}
                    aria-label="Effacer le numéro saisi"
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-forest-400 hover:text-white text-xs"
                  >
                    ×
                  </button>
                )}
              </div>

              <button
                type="submit"
                disabled={isPending || !searchNumber.trim()}
                className="px-3.5 py-2.5 text-xs font-bold text-white bg-forest-800 hover:bg-forest-700 disabled:opacity-40 rounded-2xl border border-forest-600/80 transition-all shadow-xs flex items-center justify-center shrink-0"
                title="Rechercher la commande"
                aria-label="Rechercher la commande"
              >
                {isPending ? (
                  <span className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                ) : (
                  <Search className="w-4 h-4" />
                )}
              </button>
            </form>
          </div>
        </div>

        {/* Texte d'aide, replié par défaut (contenu inchangé) */}
        <p
          id="aide-recuperation-commande"
          hidden={!aideOuverte}
          className="relative z-10 mt-2.5 text-xs text-forest-200/80 leading-relaxed max-w-2xl"
        >
          Scannez le QR code présenté par le revendeur ou saisissez le numéro de commande pour vérifier et confirmer la livraison.
        </p>

        {/* Message d'erreur neutre si introuvable */}
        {lookupError && (
          <div
            ref={erreurRef}
            className="mt-3.5 p-3 rounded-2xl bg-rose-500/20 border border-rose-400/40 text-rose-200 text-xs flex items-center gap-2 animate-in fade-in duration-150 scroll-mt-20 scroll-mb-[calc(8.5rem+env(safe-area-inset-bottom))]"
          >
            <AlertCircle className="w-4 h-4 shrink-0 text-rose-300" />
            <span>{lookupError}</span>
          </div>
        )}
      </div>

      {/* Modal Scanner Caméra */}
      {isScannerOpen && (
      <QRScannerModal
        isOpen={isScannerOpen}
        onClose={() => setIsScannerOpen(false)}
        onScanSuccess={handleScanSuccess}
        onSwitchToManual={() => {
          setIsScannerOpen(false);
          const inputEl = document.querySelector<HTMLInputElement>("input[placeholder*='CMD-']");
          inputEl?.focus();
        }}
      />
      )}

      {/* Modal Détails & Confirmation de Livraison */}
      <DeliveryConfirmationModal
        order={foundOrder}
        isOpen={isConfirmationOpen}
        onClose={() => {
          setIsConfirmationOpen(false);
          setFoundOrder(null);
        }}
        onDeliveryConfirmed={(orderNumber) => {
          setFoundOrder((prev) =>
            prev ? { ...prev, status: "delivered", delivered_at: new Date().toISOString() } : prev
          );
          onDeliveryUpdated?.(orderNumber);
        }}
      />

      {/* Bouton « Scanner » sous 640 px — troisième emplacement (2026-11-20) : dans la ligne du titre de la page, à côté
          de « Commandes reçues », et non plus flottant (le bouton flottant recouvrait le statut de la 1re commande).
          Pastille de 26 px de haut, zone tactile de 44 px par marges négatives (même technique que le fil d'Ariane) :
          la ligne garde la hauteur du titre, donc la marge NAV-06 est inchangée. Nom accessible inchangé, il commence
          par le texte visible. Dès 640 px, le bouton intégré au bloc ci-dessus prend le relais. */}
      {emplacementMobile &&
        createPortal(
          <button
            ref={setBoutonTitre}
            type="button"
            onClick={() => {
              setLookupError(null);
              setIsScannerOpen(true);
            }}
            aria-label="Scanner un QR code"
            aria-hidden={titreMasque ? true : undefined}
            tabIndex={titreMasque ? -1 : undefined}
            // Focus reçu (toucher ou clic sur sa partie encore visible, retour du scanner) : aussitôt exposé.
            onFocus={() => setTitreMasque(false)}
            className="sm:hidden group inline-flex items-center min-h-11 -my-[9px] shrink-0 rounded-full focus-visible:outline-none"
          >
            <span className="inline-flex items-center gap-1.5 h-[26px] px-3 rounded-full bg-emerald-400 group-hover:bg-emerald-300 text-forest-950 text-xs font-bold border border-emerald-300/80 shadow-2xs transition-all group-active:scale-95 motion-reduce:transform-none group-focus-visible:ring-2 group-focus-visible:ring-forest-700 group-focus-visible:ring-offset-2">
              <Camera className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>Scanner</span>
            </span>
          </button>,
          emplacementMobile
        )}

      {/* Bande « Scanner » ancrée au-dessus de la barre basse (ADR-070, option D1) : prend le relais du bouton
          du titre dès qu'il sort de l'écran, sous 640 px ; ouvre le même scanner. Un seul des deux boutons est exposé
          aux lecteurs d'écran et à la tabulation (ADR-071). */}
      <BandeScannerMobile boutonTitre={boutonTitre} onScanner={ouvrirScanner} onTitreMasque={setTitreMasque} />
    </>
  );
}

