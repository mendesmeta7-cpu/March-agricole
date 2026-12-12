/**
 * Unités de mesure proposées par les formulaires (mission corrective B3, 2026-11-29).
 *
 * Liste unique de référence, arbitrée par le porteur du projet, pour le référentiel national
 * (AdminProductModal), le catalogue de la société (AddProductDrawer, EditProductDrawer), les
 * productions (ProductionForm) et les demandes (DemandFormModal) : clés du référentiel national
 * semé en base (migration 014 : tonne, kg, sac_50kg) et des formulaires du catalogue, plus
 * « cageot », déjà proposé pour les productions et les demandes. Une production hérite ainsi
 * d'une unité de son produit qui figure dans sa propre liste.
 *
 * Aucune conversion (BR-FIN-04) : une valeur enregistrée hors de cette liste (ancienne saisie
 * comme « sac 50kg », ou unité libre) n'est jamais remplacée ni regroupée avec une autre ; elle
 * reste proposée telle quelle, en tête, dans le formulaire qui l'affiche (`unitOptionsWithCurrent`).
 *
 * Module pur, sans dépendance (importable par les tests node:test, Web et mobile).
 */

export interface UnitOption {
  value: string;
  label: string;
}

export const UNIT_OPTIONS: readonly UnitOption[] = [
  { value: "tonne", label: "Tonne (t)" },
  { value: "sac_100kg", label: "Sac de 100 kg" },
  { value: "sac_50kg", label: "Sac de 50 kg" },
  { value: "sac_25kg", label: "Sac de 25 kg" },
  { value: "kg", label: "Kilogramme (kg)" },
  { value: "carton", label: "Carton" },
  { value: "panier", label: "Panier" },
  { value: "cageot", label: "Cageot" },
];

/** Unité retenue quand aucune n'est indiquée (valeur par défaut des colonnes et des actions). */
export const DEFAULT_UNIT = "tonne";

/** Libellé d'une unité de la liste, sinon la valeur enregistrée telle quelle. */
export function unitOptionLabel(unit: string | null | undefined): string {
  const value = (unit ?? "").trim();
  if (!value) return "";
  return UNIT_OPTIONS.find((o) => o.value === value)?.label ?? value;
}

/**
 * Options d'un formulaire : la liste de référence, précédée de la valeur actuelle si elle n'en
 * fait pas partie (ancienne saisie, unité libre), pour qu'elle reste visible et choisie.
 */
export function unitOptionsWithCurrent(current: string | null | undefined): UnitOption[] {
  const options = UNIT_OPTIONS.map((o) => ({ value: o.value, label: o.label }));
  const value = (current ?? "").trim();
  if (value && !options.some((o) => o.value === value)) options.unshift({ value, label: value });
  return options;
}
