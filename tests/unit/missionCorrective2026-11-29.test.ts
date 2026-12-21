// Mission corrective transversale Web + Mobile du 2026-11-29 : tests de régression des anomalies
// A1 à A5 et B2 à B5 relevées aux lots M6.1, M6.2 et M6.3 (B1 : tests/unit/unitSeries.test.ts).
// Les règles pures sont testées directement ; l'affichage des composants (sans banc React) est
// vérifié sur leur source, comme tests/unit/lot5bCoherence.test.ts.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync } from "node:fs";
import {
  excludeDemandsRefusedByCompany,
  isDemandRefusedByCompany,
} from "../../src/lib/utils/marketDemands.ts";
import {
  companyMemberRoleLabel,
  formatLocation,
  joinLocation,
  LOCATION_NOT_PROVIDED,
} from "../../src/lib/utils/accountDisplay.ts";
import {
  DEFAULT_MIN_ORDER_QUANTITY,
  MIN_ORDER_QUANTITY_ERRORS,
  parseMinOrderQuantity,
} from "../../src/lib/utils/campaignMinOrder.ts";
import { UNIT_OPTIONS, unitOptionLabel, unitOptionsWithCurrent } from "../../src/lib/utils/units.ts";

const RACINE = new URL("../../", import.meta.url);
const lire = (chemin: string) => readFileSync(new URL(chemin, RACINE), "utf8");

/** Fichiers .ts et .tsx de src/ (chemins relatifs à la racine). */
function sources(dossier = "src"): string[] {
  return readdirSync(new URL(`${dossier}/`, RACINE)).flatMap((nom) => {
    const chemin = `${dossier}/${nom}`;
    if (statSync(new URL(chemin, RACINE)).isDirectory()) return sources(chemin);
    return /\.(ts|tsx)$/.test(nom) ? [chemin] : [];
  });
}

// ─── A1 : date de livraison estimée ─────────────────────────────────────────

test("A1 : la date de proposition ne revient qu'avec sa colonne (MP-1, migration 045, ADR-106)", () => {
  // Code seul : le commentaire qui explique l'historique cite l'ancien libellé.
  const modal = lire("src/components/demands/CompanyDemandProposalModal.tsx")
    .split("\n")
    .filter((ligne) => !ligne.trim().startsWith("//"))
    .join("\n");
  assert.ok(!/Délai estimé de disponibilité/.test(modal), "ancien libellé toujours retiré");
  assert.match(modal, /EstimatedDeliveryDateField/, "champ commun de la date de livraison estimée");
  assert.match(lire("src/components/demands/EstimatedDeliveryDateField.tsx"), /name="estimated_delivery_date"/);
  // Règle de la mission corrective : le champ ne revient qu'avec une migration qui crée la colonne.
  const lireDossier = (dossier: string) =>
    readdirSync(new URL(`${dossier}/`, RACINE))
      .filter((f) => f.endsWith(".sql") && !f.endsWith(".rollback.sql"))
      .map((f) => lire(`${dossier}/${f}`))
      .join("\n");
  const colonne = /ALTER TABLE public\.demand_responses ADD COLUMN IF NOT EXISTS estimated_delivery_date DATE NULL/;
  assert.ok(colonne.test(lireDossier("supabase/migrations")) || colonne.test(lireDossier("supabase/pending")), "colonne créée par une migration");
  assert.match(lire("src/lib/actions/demands.ts"), /estimated_delivery_date: estimatedDeliveryDate/);
});

// ─── A2 : refus d'une demande ───────────────────────────────────────────────

test("A2 : une demande refusée par la société est exclue de sa liste à chaque lecture", () => {
  const demandes = [
    { id: "a", my_response: null },
    { id: "b", my_response: { status: "refused" } },
    { id: "c", my_response: { status: "proposed" } },
    { id: "d" },
    { id: "e", my_response: { status: "cancelled" } },
  ];
  assert.deepEqual(excludeDemandsRefusedByCompany(demandes).map((d) => d.id), ["a", "c", "d", "e"]);
  assert.ok(isDemandRefusedByCompany({ my_response: { status: "refused" } }));
  assert.ok(!isDemandRefusedByCompany({ my_response: { status: "proposed" } }));
  assert.ok(!isDemandRefusedByCompany({}));

  const requete = lire("src/lib/queries/demands.ts");
  assert.match(requete, /return excludeDemandsRefusedByCompany\(demands\);/);
  // Le refus reste écrit par le serveur (aucune persistance simulée côté interface).
  assert.match(lire("src/lib/actions/demands.ts"), /status: "refused"/);
});

// ─── A3 : typologie du revendeur ────────────────────────────────────────────

test("A3 : aucune typologie « Grossiste » supposée à l'affichage", () => {
  const fiche = lire("src/components/demands/CompanyDemandDetailView.tsx");
  assert.ok(!/reseller_type \|\| "wholesaler"/.test(fiche));
  assert.match(fiche, /resellerTypeLabels\[resellerInfo\?\.reseller_type \?\? ""\] \?\? "Revendeur"/);
  const profil = lire("src/components/reseller/ResellerProfileView.tsx");
  assert.ok(!/reseller_type \|\| "wholesaler"/.test(profil));
  assert.match(profil, /"Non renseignée"/);
});

// ─── A4 : rôle du compte ────────────────────────────────────────────────────

test("A4 : rôle lu dans company_members, jamais écrit en dur", () => {
  assert.equal(companyMemberRoleLabel("owner"), "Propriétaire du compte");
  assert.equal(companyMemberRoleLabel("admin"), "Administrateur de la société");
  assert.equal(companyMemberRoleLabel("member"), "Membre de la société");
  assert.equal(companyMemberRoleLabel(null), "Non renseigné");
  assert.equal(companyMemberRoleLabel("  "), "Non renseigné");
  assert.equal(companyMemberRoleLabel("owner", true), "Indisponible");
  assert.equal(companyMemberRoleLabel("gerant"), "gerant", "valeur inconnue affichée telle quelle");

  const vue = lire("src/components/company/profile/CompanyProfileView.tsx");
  assert.ok(!/Propriétaire du compte/.test(vue), "plus de rôle écrit en dur dans la vue");
  assert.match(vue, /\{roleLabel\}/);
  const page = lire("src/app/dashboard/company/profile/page.tsx");
  assert.match(page, /\.from\("company_members"\)\s*\.select\("role"\)/);
  assert.match(page, /memberRole=\{memberRole\}/);
});

// ─── A5 : pays et localisation ──────────────────────────────────────────────

test("A5 : localisation composée des seules parties renseignées", () => {
  assert.equal(joinLocation("Kikwit", "Kwilu"), "Kikwit, Kwilu");
  assert.equal(joinLocation(null, " Kwilu ", undefined), "Kwilu");
  assert.equal(joinLocation(null, "", "  "), null);
  assert.equal(formatLocation(null, undefined), LOCATION_NOT_PROVIDED);
  assert.equal(formatLocation("Matadi", null), "Matadi");
});

test("A5 : aucun pays ni province supposés « RDC » dans l'affichage du Web", () => {
  const motifs = [
    /\|\| "RDC"/,
    /\|\| 'RDC'/,
    /\|\| "République Démocratique du Congo"/,
    /\|\| "COD"/,
  ];
  // Exception documentée : objet interne non affiché du tableau de bord (le composant non monté
  // ResellerProfileTerritoryCard a été retiré au Lot UX 8, SYS-06).
  const exceptions = new Set(["src/app/dashboard/company/page.tsx"]);
  const fautifs = sources()
    .filter((f) => !exceptions.has(f))
    .filter((f) => motifs.some((m) => m.test(lire(f))));
  assert.deepEqual(fautifs, []);
});

// ─── B2 : archiver depuis la carte de production ────────────────────────────

test("B2 : la carte de production affiche « Archiver » quand l'action est fournie", () => {
  const carte = lire("src/components/productions/ProductionCard.tsx");
  assert.match(carte, /\{onArchive && !isArchived && \(/);
  assert.match(carte, /onClick=\{\(\) => onArchive\(production\)\}/);
  assert.match(carte, /<span>Archiver<\/span>/);
  assert.match(carte, /PRODUCTION_LOCK_MESSAGES\.status/, "verrou expliqué si la production est engagée");
  // La restriction reste appliquée par la vue parente et par le serveur.
  const vue = lire("src/components/productions/CompanyProductionsView.tsx");
  assert.match(vue, /if \(prod\.has_engaging_campaign\) \{\s*toast\.error\("Archivage impossible"/);
  assert.match(lire("src/lib/actions/productions.ts"), /export async function archiveProductionAction[\s\S]*?productionLockMessage/);
});

// ─── B3 : liste d'unités unique ─────────────────────────────────────────────

test("B3 : une seule liste d'unités, sans doublon, clés du référentiel national", () => {
  const valeurs = UNIT_OPTIONS.map((o) => o.value);
  assert.deepEqual(valeurs, ["tonne", "sac_100kg", "sac_50kg", "sac_25kg", "kg", "carton", "panier", "cageot"]);
  assert.equal(new Set(valeurs).size, valeurs.length);
  assert.equal(new Set(UNIT_OPTIONS.map((o) => o.label)).size, valeurs.length);
  // Les unités semées par la migration 014 figurent dans la liste.
  const seed = lire("supabase/migrations/20260921000014_catalogue_global_and_custom_products.sql");
  const semees = new Set([...seed.matchAll(/'([a-z0-9_]+)', TRUE, TRUE\)/g)].map((m) => m[1]));
  for (const unite of semees) assert.ok(valeurs.includes(unite), unite);
});

test("B3 : une unité enregistrée hors liste reste proposée, jamais convertie", () => {
  assert.equal(unitOptionsWithCurrent("kg").length, UNIT_OPTIONS.length);
  const ancienne = unitOptionsWithCurrent("sac 50kg");
  assert.deepEqual(ancienne[0], { value: "sac 50kg", label: "sac 50kg" });
  assert.equal(ancienne.length, UNIT_OPTIONS.length + 1);
  assert.equal(unitOptionsWithCurrent(null).length, UNIT_OPTIONS.length);
  assert.equal(unitOptionLabel("sac_50kg"), "Sac de 50 kg");
  assert.equal(unitOptionLabel("régime"), "régime");
});

test("B3 : catalogue, productions et demandes utilisent la liste partagée", () => {
  for (const f of [
    "src/components/products/AddProductDrawer.tsx",
    "src/components/products/EditProductDrawer.tsx",
    "src/components/admin/AdminProductModal.tsx",
    "src/components/productions/ProductionForm.tsx",
    "src/components/demands/DemandFormModal.tsx",
  ]) {
    const texte = lire(f);
    assert.match(texte, /from "@\/lib\/utils\/units"/, f);
    assert.ok(!/value: "sac[ _]\d+kg"/.test(texte), `${f} : plus de liste locale`);
  }
});

// ─── B4 : ouvrir un brouillon ≠ réactiver ───────────────────────────────────

test("B4 : « Ouvrir » un brouillon a sa propre confirmation", () => {
  const tiroir = lire("src/components/campaigns/CompanyCampaignDetailDrawer.tsx");
  assert.match(tiroir, /open: \{\s*title: "Ouvrir la campagne \?"/);
  assert.match(tiroir, /activate: \{\s*title: "Réactiver la campagne \?"/);
  assert.match(
    tiroir,
    /campaign\.status === "draft"\s*\? \{ type: "open", label: "Ouvrir" \}\s*: \{ type: "activate", label: "Réactiver" \}/
  );
  // Même action métier : passage au statut « active », contrôlé par le serveur.
  assert.match(tiroir, /confirmAction\.type === "activate" \|\| confirmAction\.type === "open"\s*\? "active"/);
});

// ─── B5 : quantité minimale de commande ─────────────────────────────────────

test("B5 : quantité minimale optionnelle, > 0 et ≤ quantité mise en vente", () => {
  assert.deepEqual(parseMinOrderQuantity(""), { ok: true, value: DEFAULT_MIN_ORDER_QUANTITY });
  assert.deepEqual(parseMinOrderQuantity(null, 30), { ok: true, value: 1 });
  assert.deepEqual(parseMinOrderQuantity("2,5", 30), { ok: true, value: 2.5 });
  assert.deepEqual(parseMinOrderQuantity(30, 30), { ok: true, value: 30 });
  assert.deepEqual(parseMinOrderQuantity("0", 30), { ok: false, error: MIN_ORDER_QUANTITY_ERRORS.notPositive });
  assert.deepEqual(parseMinOrderQuantity(-1), { ok: false, error: MIN_ORDER_QUANTITY_ERRORS.notPositive });
  assert.deepEqual(parseMinOrderQuantity("abc"), { ok: false, error: MIN_ORDER_QUANTITY_ERRORS.notPositive });
  assert.deepEqual(parseMinOrderQuantity(Number.NaN), { ok: false, error: MIN_ORDER_QUANTITY_ERRORS.notPositive });
  assert.deepEqual(parseMinOrderQuantity("31", 30), { ok: false, error: MIN_ORDER_QUANTITY_ERRORS.aboveMarketable });
  // Quantité mise en vente inconnue : seul le contrôle de signe s'applique.
  assert.deepEqual(parseMinOrderQuantity("31", null), { ok: true, value: 31 });
});

test("B5 : champ présent dans l'assistant et contrôlé à la création comme à la modification", () => {
  const formulaire = lire("src/components/campaigns/CampaignForm.tsx");
  assert.match(formulaire, /id="campaign-min-order-quantity"/);
  assert.match(formulaire, /Quantité minimale par commande/);
  assert.ok(!/\(minOrderQuantity \|\| 1\)/.test(formulaire), "0 n'est plus remplacé par 1 en silence");
  const actions = lire("src/lib/actions/campaigns.ts");
  assert.equal(actions.match(/parseMinOrderQuantity\(minOrderQuantityStr, marketableQuantity\)/g)?.length, 2);
  assert.ok(!/parseFloat\(minOrderQuantityStr\) \|\| 1/.test(actions));
});
