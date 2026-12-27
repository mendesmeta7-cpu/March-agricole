import { createClient } from "@/lib/supabase/server";
import { isMalformedIdError } from "@/lib/utils/readErrors";
import { buildDemandAnalysisByUnit, type UnitTotal } from "@/lib/utils/unitSeries";
import { excludeDemandsRefusedByCompany } from "@/lib/utils/marketDemands";
import { newestFirst, pendingFirst, shownResponse } from "@/lib/utils/demandResponses";

export type DemandStatus = "active" | "converted" | "cancelled" | "expired";
export type DemandType = "general" | "production";
export type DemandResponseStatus = "proposed" | "refused" | "accepted" | "ordered" | "cancelled";

export interface DemandProduct {
  id: string;
  name: string;
  category: string;
  default_unit: string;
  image_url: string | null;
}

export interface DemandProvince {
  id: string;
  name: string;
  code: string;
}

export interface DemandCountry {
  id: string;
  name: string;
  code: string;
}

export interface DemandTargetCompany {
  id: string;
  name: string;
  logo_url: string | null;
}

export interface DemandProduction {
  id: string;
  title: string;
  main_image_url: string;
  status: string;
  expected_quantity: number;
  unit: string;
  location_name: string;
}

/** Réponse d'une société : une ligne par proposition (054, ADR-112 ; src/lib/utils/demandResponses.ts). */
export interface DemandResponseItem {
  id: string;
  demand_id: string;
  company_id: string;
  production_id: string | null;
  status: DemandResponseStatus;
  proposed_quantity: number;
  unit: string;
  unit_price: number;
  currency: string;
  message: string | null;
  /** MP-1 (A1) : date de livraison estimée, facultative (AAAA-MM-JJ, sans fuseau). */
  estimated_delivery_date: string | null;
  /** Date du refus par le revendeur ; null : non refusée ; absente : base sans la migration 054. */
  reseller_refused_at?: string | null;
  /** Motif facultatif donné par le revendeur. */
  reseller_refusal_reason?: string | null;
  created_at: string;
  updated_at: string;
  company?: {
    id: string;
    name: string;
    logo_url: string | null;
    city: string | null;
    province_id: string;
  };
  production?: {
    id: string;
    title: string;
    main_image_url: string;
    status: string;
    expected_quantity: number;
    unit: string;
  } | null;
}

export interface DemandItem {
  id: string;
  reseller_id: string;
  demand_type: DemandType;
  product_id: string;
  production_id: string | null;
  target_company_id: string | null;
  quantity: number;
  unit: string;
  country_id: string;
  province_id: string;
  city: string | null;
  target_period_start: string | null;
  target_period_end: string | null;
  notes: string | null;
  status: DemandStatus;
  created_at: string;
  updated_at: string;
  product: DemandProduct;
  province: DemandProvince;
  country: DemandCountry;
  target_company?: DemandTargetCompany | null;
  production?: DemandProduction | null;
  responses?: DemandResponseItem[];
  /** Réponse de la société connectée : celle en cours, sinon sa dernière proposition terminée. */
  my_response?: DemandResponseItem | null;
}

export interface ProductionDemandRegionAnalysis {
  province_id: string;
  province_name: string;
  demands_count: number;
  /** Quantités de la province, une entrée par unité (BR-FIN-04 : jamais additionnées entre unités). */
  quantities: UnitTotal[];
  /** Part de la province (%), seulement quand une seule unité est en jeu ; null sinon. */
  percentage: number | null;
}

export interface AggregatedDemandItem {
  product_id: string;
  product_name: string;
  product_category: string;
  country_id: string;
  country_name: string;
  province_id: string;
  province_name: string;
  unit: string;
  total_demands_count: number;
  total_demanded_quantity: number;
}

/**
 * Réponse lue avec sa société et sa production : nombres convertis, relations à plat. Les réponses sont lues
 * avec toutes leurs colonnes (`*`) : celles du refus n'existent qu'avec la migration 054.
 */
function toResponseItem(r: any): DemandResponseItem {
  return {
    ...r,
    proposed_quantity: Number(r.proposed_quantity || 0),
    unit_price: Number(r.unit_price || 0),
    company: Array.isArray(r.company) ? r.company[0] : r.company,
    production: Array.isArray(r.production) ? r.production[0] : r.production,
  };
}

/**
 * Récupère toutes les demandes d'approvisionnement créées par un revendeur donné
 * (Demandes Générales et Demandes sur Production avec leurs réponses)
 */
export async function getResellerDemands(resellerId: string): Promise<DemandItem[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("demands")
    .select(`
      id,
      reseller_id,
      demand_type,
      product_id,
      production_id,
      target_company_id,
      quantity,
      unit,
      country_id,
      province_id,
      city,
      target_period_start,
      target_period_end,
      notes,
      status,
      created_at,
      updated_at,
      product:products (
        id,
        name,
        category,
        default_unit,
        image_url
      ),
      province:provinces (
        id,
        name,
        code
      ),
      country:countries (
        id,
        name,
        code
      ),
      target_company:companies (
        id,
        name,
        logo_url
      ),
      production:productions (
        id,
        title,
        main_image_url,
        status,
        expected_quantity,
        unit,
        location_name
      ),
      responses:demand_responses (
        *,
        company:companies (
          id,
          name,
          logo_url,
          city,
          province_id
        ),
        production:productions (
          id,
          title,
          main_image_url,
          status,
          expected_quantity,
          unit
        )
      )
    `)
    .eq("reseller_id", resellerId)
    .order("created_at", { ascending: false });

  if (error) {
    console.error("Erreur récupération demandes revendeur:", error);
    throw new Error("Lecture des demandes du revendeur impossible");
  }

  return (data || []).map((item: any) => ({
    ...item,
    quantity: Number(item.quantity),
    demand_type: (item.demand_type || "general") as DemandType,
    product: Array.isArray(item.product) ? item.product[0] : item.product,
    province: Array.isArray(item.province) ? item.province[0] : item.province,
    country: Array.isArray(item.country) ? item.country[0] : item.country,
    target_company: Array.isArray(item.target_company) ? item.target_company[0] : item.target_company,
    production: Array.isArray(item.production) ? item.production[0] : item.production,
    responses: pendingFirst(item.responses || []).map(toResponseItem),
  })) as DemandItem[];
}

/**
 * Récupère les demandes générales du marché pour une entreprise agricole
 * avec l'état de réponse de l'entreprise (en attente, refusée, proposée)
 */
export async function getCompanyGeneralDemands(companyId: string): Promise<DemandItem[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("demands")
    .select(`
      id,
      reseller_id,
      demand_type,
      product_id,
      production_id,
      target_company_id,
      quantity,
      unit,
      country_id,
      province_id,
      city,
      target_period_start,
      target_period_end,
      notes,
      status,
      created_at,
      updated_at,
      product:products (
        id,
        name,
        category,
        default_unit,
        image_url
      ),
      province:provinces (
        id,
        name,
        code
      ),
      country:countries (
        id,
        name,
        code
      ),
      responses:demand_responses (
        *,
        production:productions (
          id,
          title,
          main_image_url,
          status,
          expected_quantity,
          unit
        )
      )
    `)
    .or(`demand_type.eq.general,target_company_id.eq.${companyId}`)
    .eq("status", "active")
    .order("created_at", { ascending: false });

  if (error) {
    console.error("Erreur récupération demandes générales entreprise:", error);
    throw new Error("Lecture des demandes générales impossible");
  }

  // Mission corrective A2 (2026-11-29) : une demande refusée par la société (réponse « refused »
  // enregistrée dans demand_responses) est retirée de ses demandes du marché, comme l'annonce la
  // confirmation du refus ; elle ne réapparaît plus au rechargement. La fiche reste consultable.
  // Refusée par le revendeur, une proposition laisse la demande dans la liste : la société peut en
  // envoyer une autre (054, ADR-112).
  const demands = (data || []).map((item: any) => {
    const mine = shownResponse<any>((item.responses || []).filter((r: any) => r.company_id === companyId));
    const myResponse = mine ? toResponseItem(mine) : null;

    return {
      ...item,
      quantity: Number(item.quantity),
      demand_type: (item.demand_type || "general") as DemandType,
      product: Array.isArray(item.product) ? item.product[0] : item.product,
      province: Array.isArray(item.province) ? item.province[0] : item.province,
      country: Array.isArray(item.country) ? item.country[0] : item.country,
      my_response: myResponse,
    };
  }) as DemandItem[];

  return excludeDemandsRefusedByCompany(demands);
}

/**
 * Analyse territoriale des demandes exprimées spécifiquement sur une production
 */
export async function getProductionDemandsAnalysis(
  productionId: string
): Promise<{
  totalDemandsCount: number;
  /** Volume demandé par unité (BR-FIN-04 : jamais un total unique entre unités différentes). */
  quantitiesByUnit: UnitTotal[];
  regions: ProductionDemandRegionAnalysis[];
  demandsList: DemandItem[];
}> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("demands")
    .select(`
      id,
      reseller_id,
      demand_type,
      product_id,
      production_id,
      quantity,
      unit,
      country_id,
      province_id,
      city,
      target_period_start,
      target_period_end,
      notes,
      status,
      created_at,
      updated_at,
      province:provinces (
        id,
        name,
        code
      )
    `)
    .eq("production_id", productionId)
    .eq("status", "active")
    .order("created_at", { ascending: false });

  // Lot 2C : une panne n'est jamais affichée comme « 0 demande » (lecture isolée par la page)
  if (error) {
    console.error("Erreur analyse demandes production:", error);
    throw new Error("Lecture de l'analyse des demandes impossible");
  }

  const demandsList = (data || []).map((d: any) => ({
    ...d,
    quantity: Number(d.quantity),
    province: Array.isArray(d.province) ? d.province[0] : d.province,
  })) as unknown as DemandItem[];

  // Mission corrective B1 (2026-11-29) : les quantités de demandes exprimées dans des unités
  // différentes ne sont plus additionnées (BR-FIN-04) ; total et provinces sont ventilés par unité.
  const analysis = buildDemandAnalysisByUnit(
    demandsList.map((d) => ({
      provinceId: d.province_id,
      provinceName: d.province?.name,
      quantity: d.quantity,
      unit: d.unit,
    }))
  );

  const regions: ProductionDemandRegionAnalysis[] = analysis.regions.map((region) => ({
    province_id: region.provinceId,
    province_name: region.provinceName,
    demands_count: region.demandsCount,
    quantities: region.quantities,
    percentage: region.percentage,
  }));

  return {
    totalDemandsCount: analysis.totalDemands,
    quantitiesByUnit: analysis.quantities,
    regions,
    demandsList,
  };
}

/**
 * Récupère le détail d'une demande spécifique
 */
export async function getDemandById(
  demandId: string,
  resellerId?: string
): Promise<DemandItem | null> {
  const supabase = await createClient();
  let query = supabase
    .from("demands")
    .select(`
      id,
      reseller_id,
      demand_type,
      product_id,
      production_id,
      target_company_id,
      quantity,
      unit,
      country_id,
      province_id,
      city,
      target_period_start,
      target_period_end,
      notes,
      status,
      created_at,
      updated_at,
      product:products (
        id,
        name,
        category,
        default_unit,
        image_url
      ),
      province:provinces (
        id,
        name,
        code
      ),
      country:countries (
        id,
        name,
        code
      ),
      target_company:companies (
        id,
        name,
        logo_url
      ),
      production:productions (
        id,
        title,
        main_image_url,
        status,
        expected_quantity,
        unit,
        location_name
      ),
      responses:demand_responses (
        *,
        company:companies (
          id,
          name,
          logo_url,
          city,
          province_id
        ),
        production:productions (
          id,
          title,
          main_image_url,
          status,
          expected_quantity,
          unit
        )
      )
    `)
    .eq("id", demandId);

  if (resellerId) {
    query = query.eq("reseller_id", resellerId);
  }

  const { data, error } = await query.maybeSingle();

  // Lot 2C : panne ≠ « introuvable » (identifiant mal formé = absence réelle)
  if (error && !isMalformedIdError(error)) {
    console.error("Erreur récupération demande par ID:", error);
    throw new Error("Lecture du détail de la demande impossible");
  }
  if (!data) return null;

  return {
    ...data,
    quantity: Number(data.quantity),
    demand_type: (data.demand_type || "general") as DemandType,
    product: Array.isArray(data.product) ? data.product[0] : data.product,
    province: Array.isArray(data.province) ? data.province[0] : data.province,
    country: Array.isArray(data.country) ? data.country[0] : data.country,
    target_company: Array.isArray(data.target_company) ? data.target_company[0] : data.target_company,
    production: Array.isArray(data.production) ? data.production[0] : data.production,
    responses: pendingFirst(data.responses || []).map(toResponseItem),
  } as DemandItem;
}

/**
 * Toutes les réponses d'une société à une demande : la réponse actuelle et l'historique (ADR-112), de la plus
 * récente à la plus ancienne. Elles restent lisibles quand la demande, terminée, ne l'est plus.
 */
export async function getCompanyDemandResponses(
  demandId: string,
  companyId: string
): Promise<DemandResponseItem[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("demand_responses")
    .select(`
      *,
      production:productions (
        id,
        title,
        main_image_url,
        status,
        expected_quantity,
        unit
      )
    `)
    .eq("demand_id", demandId)
    .eq("company_id", companyId);

  // Lot 2C : panne ≠ absence (identifiant mal formé = absence réelle)
  if (error && !isMalformedIdError(error)) {
    console.error("Erreur récupération des propositions de la société:", error);
    throw new Error("Lecture des propositions de la société impossible");
  }

  return newestFirst(data || []).map(toResponseItem);
}

/**
 * Récupère les agrégats de demandes du marché via la vue SQL sécurisée v_market_demands_aggregated
 */
export async function getAggregatedMarketDemands(filters?: {
  productId?: string;
  provinceId?: string;
  countryId?: string;
}): Promise<AggregatedDemandItem[]> {
  const supabase = await createClient();
  let query = supabase
    .from("v_market_demands_aggregated")
    .select("*")
    .order("total_demanded_quantity", { ascending: false });

  if (filters?.productId && filters.productId !== "all") {
    query = query.eq("product_id", filters.productId);
  }

  if (filters?.provinceId && filters.provinceId !== "all") {
    query = query.eq("province_id", filters.provinceId);
  }

  if (filters?.countryId && filters.countryId !== "all") {
    query = query.eq("country_id", filters.countryId);
  }

  const { data, error } = await query;

  if (error) {
    console.error("Erreur récupération agrégats du marché:", error);
    throw new Error("Lecture des agrégats du marché impossible");
  }

  return (data || []).map((row: any) => ({
    ...row,
    total_demands_count: Number(row.total_demands_count),
    total_demanded_quantity: Number(row.total_demanded_quantity),
  })) as AggregatedDemandItem[];
}
