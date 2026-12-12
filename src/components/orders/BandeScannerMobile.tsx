"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Camera } from "lucide-react";

/**
 * Bande « Scanner » ancrée au-dessus de la barre de navigation basse, page Commandes Société, sous 640 px
 * (ADR-070, option D1 retenue par le porteur du projet le 2026-11-20 ; accessibilité finalisée par l'ADR-071).
 *
 * - Elle n'apparaît que lorsque le bouton « Scanner » de la ligne du titre n'est plus entièrement visible sous
 *   l'en-tête collant : au premier écran, rien ne change (marges NAV-06 conservées).
 * - Bande opaque sur toute la largeur, collée à la barre basse (même calcul : 4rem + bordure de 1 px + zone de
 *   sécurité basse) : la liste défile dessous, comme sous la barre. Une fois affichée, elle ne bouge plus, pour ne
 *   jamais venir recouvrir ce que l'utilisateur lit ; la page réserve sa hauteur en bas de liste (CompanyOrdersView).
 * - Comportement du bouton : légèrement atténué pendant un défilement vers le bas, retour progressif à l'arrêt,
 *   visible immédiatement lors d'un défilement vers le haut ; toujours pleinement visible quand il a le focus
 *   clavier. Seules l'opacité et l'échelle du dessin sont animées (zone tactile de 44 px inchangée) ; aucune
 *   animation si l'utilisateur limite les animations.
 * - Les messages de confirmation (Toast) montent de la hauteur de la bande tant qu'elle est affichée (variable CSS).
 * - Performances : un seul écouteur de défilement, passif, regroupé par image, actif seulement bande affichée ;
 *   l'état ne change qu'au changement de sens ou à l'arrêt (aucun rendu par image de défilement).
 * - Accessibilité (ADR-071) :
 *   - un seul bouton « Scanner » à la fois pour les lecteurs d'écran et la tabulation : celui de la bande quand elle
 *     est affichée (le bouton du titre, alors hors de l'écran, reçoit `aria-hidden` et `tabindex="-1"` par
 *     `onTitreMasque`), celui du titre sinon (la bande retirée est hors de l'arbre et de la tabulation) ;
 *   - le bouton qui détient le focus n'est jamais masqué : il reste exposé tant qu'il a le focus, ou que le focus est
 *     dans le scanner ou la confirmation qu'il a ouverts (le focus y revient à la fermeture) ; la bande dont le bouton
 *     a le focus reste donc affichée, même revenue en haut de page, jusqu'à ce que le focus la quitte ;
 *   - ordre de tabulation : la bande est rendue dans un emplacement placé par la page juste avant la barre basse.
 */

/** Hauteur de la bande (h-14). Réservée en bas de liste et sous la pile des messages de confirmation. */
export const HAUTEUR_BANDE_SCANNER = "3.5rem";
/**
 * Emplacement de la bande dans le document : élément vide placé par la page Commandes après sa liste et ses messages
 * de confirmation, donc juste avant la barre de navigation basse. Au clavier, le bouton de la bande vient ainsi après
 * la liste et avant la barre, comme à l'écran (ADR-071). À défaut d'emplacement, la bande est rendue en fin de page.
 */
export const EMPLACEMENT_BANDE_SCANNER_ID = "emplacement-bande-scanner";
/** Variable CSS lue par la pile des messages de confirmation (Toast) : 0 quand la bande est absente. */
const VARIABLE_BANDE_BASSE = "--radiza-bande-basse";
const PETIT_ECRAN = "(max-width: 639.98px)";
/** Distance minimale (px) pour reconnaître un sens de défilement (ignore les rebonds et micro-mouvements). */
const SEUIL_SENS_PX = 4;
/** Délai sans défilement (ms) au-delà duquel le défilement est considéré comme arrêté. */
const ARRET_MS = 180;
/** Surfaces modales (scanner, confirmation de livraison) : le focus y entre puis revient au bouton qui les a ouvertes. */
const SURFACE_MODALE = '[role="dialog"], [role="alertdialog"]';

type EtatBouton = "visible" | "discret" | "retour" | "immediat";
/** Bouton « Scanner » qui détient le focus, ou qui le retrouvera à la fermeture du scanner ; aucun sinon. */
type Porteur = "titre" | "bande" | null;

interface BandeScannerMobileProps {
  /** Bouton « Scanner » de la ligne du titre : la bande apparaît dès qu'il n'est plus entièrement visible. */
  boutonTitre: HTMLElement | null;
  /** Ouvre le scanner (fonctionnement inchangé, géré par CompanyOrderLookupWidget). */
  onScanner: () => void;
  /**
   * Reçoit `true` quand le bouton du titre doit sortir de l'arbre d'accessibilité et de la tabulation (le bouton de
   * la bande est alors exposé à sa place), `false` quand il doit y revenir.
   */
  onTitreMasque: (masque: boolean) => void;
}

export default function BandeScannerMobile({ boutonTitre, onScanner, onTitreMasque }: BandeScannerMobileProps) {
  const [petitEcran, setPetitEcran] = useState(false);
  const [titreVisible, setTitreVisible] = useState(true);
  const [etat, setEtat] = useState<EtatBouton>("visible");
  const [porteur, setPorteur] = useState<Porteur>(null);
  const [emplacement, setEmplacement] = useState<HTMLElement | null>(null);
  const boutonBande = useRef<HTMLButtonElement>(null);
  // Bande affichée : le bouton du titre n'est plus entièrement visible, ou le bouton de la bande détient le focus
  // (jamais masqué sous le focus).
  const affichee = petitEcran && !!boutonTitre && (!titreVisible || porteur === "bande");
  // Un seul bouton exposé à la fois : celui de la bande quand elle est affichée, sauf si le bouton du titre détient
  // le focus ; celui du titre dans tous les autres cas.
  const bandeExposee = affichee && porteur !== "titre";

  useEffect(() => {
    setEmplacement(document.getElementById(EMPLACEMENT_BANDE_SCANNER_ID) ?? document.body);
  }, []);

  // Sous 640 px seulement : au-delà, le bouton intégré au bloc QR reste seul.
  useEffect(() => {
    const requete = window.matchMedia(PETIT_ECRAN);
    const maj = () => setPetitEcran(requete.matches);
    maj();
    requete.addEventListener("change", maj);
    return () => requete.removeEventListener("change", maj);
  }, []);

  // Apparition : le bouton du titre n'est plus entièrement visible sous l'en-tête collant.
  useEffect(() => {
    if (!petitEcran || !boutonTitre) return;
    const entete = Array.from(document.querySelectorAll("header")).find(
      (h) => getComputedStyle(h).position === "sticky"
    );
    const basEntete = entete ? Math.round(entete.getBoundingClientRect().bottom) : 0;
    // Plusieurs mesures peuvent arriver ensemble (défilement rapide, saut en haut de page) : seule la dernière compte.
    const observateur = new IntersectionObserver(
      (entrees) => setTitreVisible(entrees[entrees.length - 1].intersectionRatio >= 0.99),
      { rootMargin: `-${basEntete}px 0px 0px 0px`, threshold: [0, 0.99, 1] }
    );
    observateur.observe(boutonTitre);
    return () => {
      observateur.disconnect();
      setTitreVisible(true);
    };
  }, [petitEcran, boutonTitre]);

  // Porteur du focus (ADR-071), lu sur l'élément actif à chaque entrée et sortie de focus dans la page.
  useEffect(() => {
    if (!boutonTitre) return;
    let differe: number | undefined;
    const lireFocus = () => {
      const actif = document.activeElement;
      if (actif === boutonTitre) setPorteur("titre");
      else if (actif && actif === boutonBande.current) setPorteur("bande");
      // Focus dans le scanner ou la confirmation : le bouton qui les a ouverts garde son rôle, le focus y reviendra.
      else if (actif && actif !== document.body && actif.closest(SURFACE_MODALE)) return;
      // Fenêtre quittée (autre application) : le focus reviendra au même endroit.
      else if (!document.hasFocus()) return;
      else setPorteur(null);
    };
    // Une sortie de focus est lue après l'éventuelle entrée qui la suit (passage d'un élément à un autre).
    const surSortie = () => {
      window.clearTimeout(differe);
      differe = window.setTimeout(lireFocus, 0);
    };
    lireFocus();
    document.addEventListener("focusin", lireFocus);
    document.addEventListener("focusout", surSortie);
    return () => {
      document.removeEventListener("focusin", lireFocus);
      document.removeEventListener("focusout", surSortie);
      window.clearTimeout(differe);
      setPorteur(null);
    };
  }, [boutonTitre]);

  // Le bouton du titre sort de l'arbre d'accessibilité et de la tabulation exactement quand celui de la bande y entre :
  // effet de mise en page, appliqué avant l'affichage, donc jamais deux boutons exposés ensemble, ni aucun.
  useLayoutEffect(() => {
    onTitreMasque(bandeExposee);
  }, [bandeExposee, onTitreMasque]);

  // Les messages de confirmation montent au-dessus de la bande tant qu'elle est affichée.
  useEffect(() => {
    if (!affichee) return;
    const racine = document.documentElement.style;
    racine.setProperty(VARIABLE_BANDE_BASSE, HAUTEUR_BANDE_SCANNER);
    return () => {
      racine.removeProperty(VARIABLE_BANDE_BASSE);
    };
  }, [affichee]);

  // Atténuation pendant le défilement vers le bas, retour progressif à l'arrêt, visibilité immédiate vers le haut.
  useEffect(() => {
    if (!affichee) return;
    let ancre = window.scrollY;
    let image = 0;
    let minuteur: number | undefined;
    const lire = () => {
      image = 0;
      const y = window.scrollY;
      if (y - ancre > SEUIL_SENS_PX) {
        setEtat("discret");
        ancre = y;
      } else if (ancre - y > SEUIL_SENS_PX) {
        setEtat("immediat");
        ancre = y;
      }
      window.clearTimeout(minuteur);
      minuteur = window.setTimeout(() => {
        ancre = window.scrollY;
        setEtat((courant) => (courant === "discret" ? "retour" : courant));
      }, ARRET_MS);
    };
    const surDefilement = () => {
      if (!image) image = window.requestAnimationFrame(lire);
    };
    window.addEventListener("scroll", surDefilement, { passive: true });
    return () => {
      window.removeEventListener("scroll", surDefilement);
      window.cancelAnimationFrame(image);
      window.clearTimeout(minuteur);
      setEtat("visible");
    };
  }, [affichee]);

  if (!boutonTitre || !emplacement) return null;

  // Apparition : visible dès la première image (seul le glissement est animé), au moment même où le bouton du titre
  // sort de l'arbre. Retrait : la visibilité attend la fin du glissement (200 ms), son bouton étant déjà hors de l'arbre.
  return createPortal(
    <div
      data-bande-scanner=""
      className={`sm:hidden fixed inset-x-0 bottom-[calc(4rem+1px+env(safe-area-inset-bottom))] z-[35] h-14 flex items-center justify-end pl-[max(0.875rem,env(safe-area-inset-left))] pr-[max(0.875rem,env(safe-area-inset-right))] bg-white border-t border-gray-200/90 shadow-[0_-4px_12px_rgba(0,0,0,0.05)] motion-safe:duration-200 motion-safe:ease-out ${
        affichee
          ? "visible translate-y-0 motion-safe:transition-transform"
          : "invisible translate-y-full motion-safe:transition-[transform,visibility]"
      }`}
    >
      {/* Hors de l'arbre d'accessibilité et de la tabulation dès qu'il n'est pas le bouton exposé, y compris pendant
          les 200 ms où la bande se retire (encore visible) : jamais deux boutons « Scanner » exposés ensemble. */}
      <button
        ref={boutonBande}
        type="button"
        onClick={onScanner}
        aria-label="Scanner un QR code"
        aria-hidden={bandeExposee ? undefined : true}
        tabIndex={bandeExposee ? undefined : -1}
        data-etat={etat}
        className="group inline-flex items-center min-h-11 rounded-full focus-visible:outline-none"
      >
        <span className="inline-flex items-center gap-2 h-10 px-4 rounded-full bg-emerald-400 group-hover:bg-emerald-300 text-forest-950 text-sm font-bold border border-emerald-300/80 shadow-sm motion-safe:transition-[opacity,transform] motion-safe:duration-200 motion-safe:ease-out group-data-[etat=retour]:duration-500 group-data-[etat=immediat]:duration-0 group-data-[etat=discret]:opacity-80 motion-safe:group-data-[etat=discret]:scale-95 motion-safe:group-active:scale-95 group-focus-visible:!opacity-100 group-focus-visible:!scale-100 group-focus-visible:ring-2 group-focus-visible:ring-forest-700 group-focus-visible:ring-offset-2">
          <Camera className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>Scanner un QR</span>
        </span>
      </button>
    </div>,
    emplacement
  );
}
