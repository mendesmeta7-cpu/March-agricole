import { createClient } from "@/lib/supabase/server";
import { groupQuantitiesByUnit, type UnitTotal } from "@/lib/utils/unitSeries";

export interface CatalogProduct {
  id: string;
  name: string;
  category: string;
  description: string | null;
  default_unit: string;
  image_url: string | null;
  is_active: boolean;
  is_global: boolean;
  created_by_company_id?: string | null;
}

export interface CompanyProductItem {
  id: string;
  company_id: string;
  product_id: string;
  custom_name: string | null;
  description: string | null;
  image_url: string | null;
  unit: string | null;
  /**
   * C2 (ADR-076) : notes internes lues dans la table privée company_product_private_notes
   * (membres de la société uniquement), jamais dans company_products. Vaut null si la page
   * ne les a pas demandées (includeNotes) ou si le produit n'en a pas.
   */
  notes: string | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
  product: CatalogProduct;
  productions_count?: number;
  /**
   * C-5 : volume déclaré des productions, ventilé par unité de CHAQUE production
   * (productions.unit). Jamais additionné entre unités différentes ni converti.
   */
  declared_volume_by_unit?: UnitTotal[];
}

/**
 * Récupère l'intégralité du catalogue officiel des produits actifs (is_global = true)
 */
export async function getCatalogProducts(): Promise<CatalogProduct[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("products")
    .select("id, name, category, description, default_unit, image_url, is_active, is_global, created_by_company_id")
    .eq("is_global", true)
    .eq("is_active", true)
    .order("name", { ascending: true });

  if (error) {
    console.error("Erreur récupération catalogue produits:", error);
    throw new Error("Lecture du catalogue impossible");
  }

  return (data || []).map((item: any) => ({
    ...item,
    is_global: item.is_global ?? true,
  })) as CatalogProduct[];
}

/**
 * Récupère l'ensemble du catalogue officiel pour la supervision Administrateur (actifs et inactifs)
 */
export async function getAdminCatalogProducts(): Promise<CatalogProduct[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("products")
    .select("id, name, category, description, default_unit, image_url, is_active, is_global, created_by_company_id")
    .eq("is_global", true)
    .order("category", { ascending: true })
    .order("name", { ascending: true });

  if (error) {
    console.error("Erreur récupération catalogue admin:", error);
    throw new Error("Lecture du catalogue d'administration impossible");
  }

  return (data || []).map((item: any) => ({
    ...item,
    is_global: item.is_global ?? true,
  })) as CatalogProduct[];
}

/**
 * Récupère tous les produits associés à une entreprise agricole donnée
 * ainsi que le décompte et le volume total déclaré des productions rattachées.
 *
 * C2 (ADR-076) : la colonne héritée company_products.notes n'est plus lue. Avec
 * `includeNotes`, les notes internes sont lues dans la table privée ; un échec de cette
 * lecture lève une erreur (jamais de notes vides affichées à tort : un enregistrement
 * depuis le formulaire effacerait alors la note).
 */
export async function getCompanyProducts(
  companyId: string,
  options: { includeNotes?: boolean } = {}
): Promise<CompanyProductItem[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("company_products")
    .select(`
      id,
      company_id,
      product_id,
      custom_name,
      description,
      image_url,
      unit,
      is_active,
      created_at,
      updated_at,
      product:products (
        id,
        name,
        category,
        description,
        default_unit,
        image_url,
        is_active,
        is_global,
        created_by_company_id
      ),
      productions:productions (
        id,
        expected_quantity,
        unit,
        status
      )
    `)
    .eq("company_id", companyId)
    .order("created_at", { ascending: false });

  if (error) {
    console.error("Erreur récupération produits entreprise:", error);
    throw new Error("Lecture des produits de la société impossible");
  }

  const notesByProduct = new Map<string, string>();
  const productIds = (data || []).map((item: any) => item.id as string);
  if (options.includeNotes && productIds.length > 0) {
    const { data: notesRows, error: notesError } = await supabase
      .from("company_product_private_notes")
      .select("company_product_id, notes")
      .in("company_product_id", productIds);

    if (notesError) {
      console.error("Erreur récupération notes internes:", notesError);
      throw new Error("Lecture des notes internes des produits impossible");
    }
    for (const row of notesRows || []) {
      notesByProduct.set(row.company_product_id, row.notes);
    }
  }

  // Normalisation du type retourné par Supabase
  return (data || []).map((item: any) => {
    const rawProd = Array.isArray(item.product) ? item.product[0] : item.product;
    const prods = Array.isArray(item.productions) ? item.productions : [];
    const productionsCount = prods.length;
    // C-5 : une ligne par unité de production (tonne, caisse…), aucune addition entre unités
    const declaredVolumeByUnit = groupQuantitiesByUnit(
      prods,
      (p: any) => p.expected_quantity,
      (p: any) => p.unit
    );

    return {
      ...item,
      notes: notesByProduct.get(item.id) ?? null,
      product: {
        ...rawProd,
        is_global: rawProd?.is_global ?? true,
      },
      productions_count: productionsCount,
      declared_volume_by_unit: declaredVolumeByUnit,
    };
  }) as CompanyProductItem[];
}
