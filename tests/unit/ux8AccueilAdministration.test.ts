// Lot UX 8 (plan du 2026-11-07, ADR-106) : accueil sans chiffres écrits en dur (LAN-02, LAN-03),
// administration sans mentions techniques (ADM-05), filtres directs (ADM-02), code mort retiré (SYS-06).
// Contrôles sur les sources (sans banc React).
import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";

const RACINE = new URL("../../", import.meta.url);
const lire = (chemin: string) => readFileSync(new URL(chemin, RACINE), "utf8");
const existe = (chemin: string) => existsSync(new URL(chemin, RACINE));
/** Source sans commentaires JSX, de bloc ni de ligne : seul le texte affiché et le code comptent. */
const sansCommentaires = (source: string) =>
  source
    .replace(/\{\/\*[\s\S]*?\*\/\}/g, "")
    .replace(/\/\*[\s\S]*?\*\//g, "")
    .replace(/^\s*\/\/.*$/gm, "");

function sources(dossier: string): string[] {
  return readdirSync(new URL(`${dossier}/`, RACINE)).flatMap((nom) => {
    const chemin = `${dossier}/${nom}`;
    if (statSync(new URL(chemin, RACINE)).isDirectory()) return sources(chemin);
    return /\.(ts|tsx)$/.test(nom) ? [chemin] : [];
  });
}

test("LAN-03 : l'accueil n'affiche plus de graphiques aux chiffres écrits en dur", () => {
  const accueil = sansCommentaires(lire("src/app/page.tsx"));
  for (const nom of ["DemandTrendChart", "DemandGeoChart", "MarketDistributionChart"]) {
    assert.ok(!accueil.includes(nom), `${nom} encore utilisé par l'accueil`);
    assert.ok(!existe(`src/components/landing/${nom}.tsx`), `${nom}.tsx encore présent`);
  }
  const fautifs = sources("src").filter((f) => /Données illustratives/i.test(sansCommentaires(lire(f))));
  assert.deepEqual(fautifs, []);
});

test("ADM-05 : aucune mention « Cloudinary », « V1 » ni « ID : N/A » affichée dans l'administration", () => {
  const fichiers = [...sources("src/components/admin"), ...sources("src/app/dashboard/admin")];
  const fautifs = fichiers.filter((f) => {
    const code = sansCommentaires(lire(f));
    return /Cloudinary/.test(code.replace(/cloudinary_public_id|cloudinaryPublicId|lib\/cloudinary|Cloudinary\w*\(/g, ""))
      || /\bV1\b/.test(code)
      || /ID\s*:\s*["{].*N\/A/.test(code);
  });
  assert.deepEqual(fautifs, []);
});

test("ADM-02 : les listes d'administration filtrent directement (composant client commun)", () => {
  const parts = lire("src/components/admin/AdminListParts.tsx");
  assert.match(parts, /<AdminListFiltersBar\b/);
  const barre = lire("src/components/admin/AdminListFiltersBar.tsx");
  assert.match(barre, /onValueChange=/, "statut appliqué dès le choix");
  assert.match(barre, /SEARCH_DELAY_MS/, "recherche après une pause de saisie");
  assert.ok(!/>\s*Filtrer\s*</.test(barre), "plus de bouton « Filtrer »");
});

test("SYS-06 : les composants importés nulle part ont été retirés", () => {
  for (const chemin of [
    "src/components/campaigns/CampaignFormModal.tsx",
    "src/components/company/EditCompanyProfileModal.tsx",
    "src/components/demands/ResellerDemandSkeleton.tsx",
    "src/components/notifications/NotificationsView.tsx",
    "src/components/notifications/ResellerNotificationSkeleton.tsx",
    "src/components/productions/ProductionFormModal.tsx",
    "src/components/productions/ProductionDrawer.tsx",
    "src/components/products/AddProductModal.tsx",
    "src/components/products/EditProductModal.tsx",
    "src/components/reseller/ResellerAvatarSection.tsx",
    "src/components/reseller/ResellerProfileTerritoryCard.tsx",
    "src/components/reseller/ResellerLocationEditModal.tsx",
  ]) {
    assert.ok(!existe(chemin), `${chemin} encore présent`);
  }
});
