/**
 * État neutre d'un compteur de navigation dont la lecture a échoué (finitions UX du 2026-11-20) :
 * jamais un faux 0, jamais une pastille absente qui se confondrait avec un vrai zéro.
 * - forme « texte » : « Indisponible », pour les menus latéraux et le tiroir « Plus » ;
 * - forme « pastille » : « ? » sur une icône (cloche, onglet), là où le mot ne tient pas.
 * Gris neutre, ni alerte ni couleur de compteur. Le sens complet (`libelle`) est donné aux
 * lecteurs d'écran et au survol ; quand le lien ou le bouton porte un `aria-label`, ce
 * dernier doit aussi mentionner l'indisponibilité.
 */
interface CompteurIndisponibleProps {
  /** Sens complet, ex. « Nombre de notifications non lues indisponible » */
  libelle: string;
  forme?: "texte" | "pastille";
  /** Positionnement (ex. pastille absolue sur une icône) */
  className?: string;
}

export default function CompteurIndisponible({
  libelle,
  forme = "texte",
  className = "",
}: CompteurIndisponibleProps) {
  if (forme === "pastille") {
    return (
      <span
        title={libelle}
        data-compteur-indisponible="pastille"
        className={`min-w-[18px] h-[18px] px-1 rounded-full bg-gray-200 text-gray-700 border border-gray-300 text-[11px] font-extrabold flex items-center justify-center ${className}`}
      >
        <span aria-hidden="true">?</span>
        <span className="sr-only">{libelle}</span>
      </span>
    );
  }

  return (
    <span
      title={libelle}
      data-compteur-indisponible="texte"
      className={`text-[11px] font-semibold px-2 py-0.5 rounded-full bg-gray-100 text-gray-700 border border-gray-200 whitespace-nowrap ${className}`}
    >
      <span aria-hidden="true">Indisponible</span>
      <span className="sr-only">{libelle}</span>
    </span>
  );
}
