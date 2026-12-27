/**
 * DONNÉES DE DÉMONSTRATION — aperçu réservé au développement (lot M3, ADR-077).
 *
 * Ces enregistrements n'existent nulle part : aucune société, production, campagne ni commande
 * réelle. Ils servent uniquement à vérifier l'affichage des écrans Revendeur dans Expo Go, et
 * sont signalés partout (« Société de démonstration », numéros « DEMO- », bandeau permanent).
 * Les valeurs normalement calculées par le serveur (éligibilité, disponible, statut effectif,
 * annulation possible) sont écrites telles quelles pour couvrir chaque état d'écran : rien n'est
 * calculé ici. Ce fichier n'est chargé que par demoServices.ts, lui-même chargé seulement en
 * mode développement (services/useServices.ts).
 *
 * Lot M3.1 : bannières « À la une » de démonstration (visuels du Web, public/images/landing, recadrés
 * et allégés dans assets/preview ; textes de la page d'accueil du Web), catégories réellement définies
 * par le projet (migration 022 et catalogue de l'administration), profil du revendeur de démonstration.
 *
 * Lot M5 : demandes de démonstration (une par statut, avec des propositions de chaque statut) et
 * notifications de démonstration (une par type écrit par le serveur, dates relatives pour couvrir
 * chaque groupe). Statuts et propositions sont écrits tels quels : rien n'est calculé ici.
 *
 * Lot M6.1 (ADR-081) : espace Société de démonstration, vu par « Société de démonstration A » :
 * commandes reçues (les commandes de démonstration ci-dessus, vues du côté de la société), tableau
 * de bord, demandes du marché et analyse territoriale, productions pouvant porter une proposition,
 * notifications et profil. Indicateurs et totaux sont écrits tels quels, cohérents avec ces
 * enregistrements ; aucune règle métier n'est reproduite.
 *
 * Lots M6.2 et M6.3 (ADR-082) : catalogue produits, productions détaillées et campagnes de la même
 * société, cohérents avec le tableau de bord (3 produits, 3 productions, 3 campagnes dont une ouverte,
 * celle des commandes de démonstration). Volumes engagés et disponibles écrits tels quels.
 */
import bannerChain from "../../assets/preview/banniere-chaine.jpg";
import bannerRetailers from "../../assets/preview/banniere-detaillants.jpg";
import bannerResellers from "../../assets/preview/banniere-revendeurs.jpg";
import type { CampaignEditContext, CampaignFormContext, CompanyCampaignItem, EligibleProduction } from "@/domain/companyCampaigns";
import type { CatalogReference, CompanyProductItem } from "@/domain/companyCatalog";
import type { CompanyDashboard, CompanyInsights } from "@/domain/companyDashboard";
import type { CompanyOrderDetail, CompanyOrderSummary, DeliveryOrder, ReservationStatus } from "@/domain/companyOrders";
import type {
  CompanyProductionDetail,
  CompanyProductionItem,
  ProductionDemandAnalysis,
  ProductionProductOption,
} from "@/domain/companyProductions";
import type { CompanyProfile as CompanyAccountProfile } from "@/domain/companyProfile";
import type { FeedBanner } from "@/domain/dashboard";
import type { CatalogProduct, ResellerDemand } from "@/domain/demands";
import type { Province } from "@/domain/geography";
import type {
  ClosedMarketDemand,
  CompanyDemandResponse,
  DemandReseller,
  MarketAggregate,
  MarketDemand,
  MarketDemandsOverview,
  ProposalProduction,
} from "@/domain/marketDemands";
import type { ResellerNotification } from "@/domain/notifications";
import type { OrderNews, SeenOrders } from "@/domain/orderChanges";
import type { ResellerProfile } from "@/domain/profile";
import type { ResellerSummary } from "@/domain/resellerDashboard";
import { buildProvinceBreakdownByUnit, lastMonthKeysUntil } from "@/domain/unitSeries";
import type {
  CampaignOffer,
  CompanyProduction,
  CompanyProfile,
  CompanySummary,
  FeedFilterOptions,
  FeedProduction,
  OrderSummary,
  ProductionDetail,
  ResellerCampaign,
  ResellerOrderDetail,
} from "@/domain/reseller";

export const DEMO_RESELLER_PROVINCE = "Kinshasa";

/** Pays de démonstration : la RDC du référentiel (code et nom de la migration 001), identifiant fictif. */
export const DEMO_COUNTRY = { id: "demo-pays-cod", code: "COD", name: "République Démocratique du Congo" } as const;

/** Provinces réelles du référentiel (noms et codes de la migration 001), identifiants fictifs. */
export const DEMO_PROVINCES = [
  { id: "demo-province-kinshasa", code: "KIN", name: "Kinshasa" },
  { id: "demo-province-kongo-central", code: "KOC", name: "Kongo-Central" },
  { id: "demo-province-kwilu", code: "KWL", name: "Kwilu" },
] as const;

const companyA: CompanyProfile = {
  id: "demo-societe-a",
  name: "Société de démonstration A",
  logoUrl: null,
  city: "Kikwit",
  provinceName: "Kwilu",
  countryName: "RD Congo",
  verified: true,
  description: "Fiche de démonstration : aucune société réelle ne correspond à cette présentation.",
  createdAt: "2026-03-02T09:00:00Z",
};

const companyB: CompanyProfile = {
  id: "demo-societe-b",
  name: "Société de démonstration B",
  logoUrl: null,
  city: "Mbanza-Ngungu",
  provinceName: "Kongo-Central",
  countryName: "RD Congo",
  verified: false,
  description: null,
  createdAt: "2026-06-18T09:00:00Z",
};

export const DEMO_COMPANIES: readonly CompanyProfile[] = [companyA, companyB];

const summary = ({ description: _d, createdAt: _c, ...rest }: CompanyProfile): CompanySummary => rest;

const allowed = { isEligible: true, canOrder: true, reason: "ORDER_ALLOWED", message: null } as const;

// ─── Campagnes (une par état d'écran) ─────────────────────────────────────────

const depotsKinshasa = [
  {
    id: "demo-depot-1",
    name: "Dépôt de démonstration Limete",
    commune: "Limete",
    quartier: "Industriel",
    address: "Adresse de démonstration n° 1",
    complement: "Repère de démonstration",
  },
  {
    id: "demo-depot-2",
    name: "Dépôt de démonstration Masina",
    commune: "Masina",
    quartier: null,
    address: "Adresse de démonstration n° 2",
    complement: null,
  },
];

export const DEMO_CAMPAIGNS: readonly ResellerCampaign[] = [
  {
    id: "demo-campagne-1",
    title: "Campagne de démonstration — Maïs blanc",
    description: "Conditions de démonstration : texte d'exemple sans valeur contractuelle.",
    productName: "Maïs blanc",
    category: "Céréales",
    imageUrl: null,
    status: "active",
    company: summary(companyA),
    unitPrice: 450,
    currency: "USD",
    unit: "tonne",
    minOrderQuantity: 2,
    availability: { known: true, quantity: 18 },
    startDate: "2026-11-01",
    endDate: "2026-12-31",
    destinations: [
      {
        id: "demo-destination-1",
        cityName: "Kinshasa",
        provinceName: "Kinshasa",
        expectedArrivalDate: "2026-12-20",
        previousArrivalDate: "2026-12-15",
        orderDeadlineDate: "2026-12-12",
        depots: depotsKinshasa,
      },
    ],
    servedProvinces: ["Kinshasa", "Kwilu"],
    access: allowed,
    assignedDestinationId: "demo-destination-1",
    destinationDeadlineDate: "2026-12-12",
    destinationCityName: "Kinshasa",
  },
  {
    id: "demo-campagne-2",
    title: "Campagne de démonstration — Manioc doux",
    description: null,
    productName: "Manioc doux",
    category: "Tubercules et racines",
    imageUrl: null,
    status: "active",
    company: summary(companyB),
    unitPrice: 180000,
    currency: "CDF",
    unit: "sac",
    minOrderQuantity: 10,
    availability: { known: true, quantity: 0 },
    startDate: "2026-10-15",
    endDate: null,
    destinations: [
      {
        id: "demo-destination-2",
        cityName: "Kinshasa",
        provinceName: "Kinshasa",
        expectedArrivalDate: null,
        previousArrivalDate: null,
        orderDeadlineDate: null,
        depots: [],
      },
    ],
    servedProvinces: ["Kinshasa"],
    access: {
      isEligible: true,
      canOrder: false,
      reason: "OUT_OF_STOCK",
      message: "Le stock de cette campagne est entièrement réservé.",
    },
    assignedDestinationId: "demo-destination-2",
    destinationDeadlineDate: null,
    destinationCityName: "Kinshasa",
  },
  {
    id: "demo-campagne-3",
    title: "Campagne de démonstration — Haricot rouge",
    description: null,
    productName: "Haricot rouge",
    category: "Légumineuses",
    imageUrl: null,
    status: "active",
    company: summary(companyA),
    unitPrice: 920,
    currency: "USD",
    unit: "tonne",
    minOrderQuantity: 1,
    availability: { known: true, quantity: 6.5 },
    startDate: "2026-11-10",
    endDate: "2027-01-31",
    destinations: [
      {
        id: "demo-destination-3",
        cityName: "Kikwit",
        provinceName: "Kwilu",
        expectedArrivalDate: "2027-01-10",
        previousArrivalDate: null,
        orderDeadlineDate: null,
        depots: [],
      },
    ],
    servedProvinces: ["Kwilu"],
    access: {
      isEligible: false,
      canOrder: false,
      reason: "PROVINCE_NOT_SERVED",
      message: "Cette campagne ne dessert pas votre province.",
    },
    assignedDestinationId: null,
    destinationDeadlineDate: null,
    destinationCityName: null,
  },
  {
    id: "demo-campagne-4",
    title: "Campagne de démonstration — Arachide",
    description: null,
    productName: "Arachide décortiquée",
    category: "Oléagineux",
    imageUrl: null,
    status: "active",
    company: summary(companyB),
    unitPrice: 1100,
    currency: "USD",
    unit: "tonne",
    minOrderQuantity: 1,
    availability: { known: false },
    startDate: "2026-11-05",
    endDate: "2026-12-20",
    destinations: [],
    servedProvinces: ["Kinshasa", "Kongo-Central"],
    access: allowed,
    assignedDestinationId: null,
    destinationDeadlineDate: null,
    destinationCityName: null,
  },
  {
    id: "demo-campagne-5",
    title: "Campagne de démonstration — Huile de palme",
    description: null,
    productName: "Huile de palme",
    category: "Oléagineux",
    imageUrl: null,
    status: "active",
    company: summary(companyA),
    unitPrice: 35,
    currency: "USD",
    unit: "bidon",
    minOrderQuantity: 20,
    availability: { known: true, quantity: 340 },
    startDate: "2026-10-01",
    endDate: "2026-12-15",
    destinations: [
      {
        id: "demo-destination-5",
        cityName: "Kinshasa",
        provinceName: "Kinshasa",
        expectedArrivalDate: "2026-11-30",
        previousArrivalDate: null,
        orderDeadlineDate: "2026-11-20",
        depots: [],
      },
    ],
    servedProvinces: ["Kinshasa"],
    access: {
      isEligible: true,
      canOrder: false,
      reason: "DESTINATION_DEADLINE_EXPIRED",
      message:
        "La date limite de commande pour votre destination est dépassée. Vos commandes existantes restent valides.",
    },
    assignedDestinationId: "demo-destination-5",
    destinationDeadlineDate: "2026-11-20",
    destinationCityName: "Kinshasa",
  },
];

function offerOf(campaignId: string): CampaignOffer {
  const c = DEMO_CAMPAIGNS.find((campaign) => campaign.id === campaignId);
  if (!c) throw new Error(`Campagne de démonstration absente : ${campaignId}`);
  return {
    id: c.id,
    title: c.title,
    unitPrice: c.unitPrice,
    currency: c.currency,
    unit: c.unit,
    minOrderQuantity: c.minOrderQuantity,
    availability: c.availability,
    access: c.access,
    endDate: c.endDate,
    destinationDeadlineDate: c.destinationDeadlineDate,
    destinationCityName: c.destinationCityName,
  };
}

// ─── Productions ──────────────────────────────────────────────────────────────

interface DemoProduction {
  provinceId: string;
  detail: ProductionDetail;
}

const production = (
  provinceId: string,
  detail: Omit<ProductionDetail, "description" | "locationName"> & Partial<ProductionDetail>
): DemoProduction => ({
  provinceId,
  detail: { description: null, locationName: null, ...detail },
});

export const DEMO_PRODUCTIONS: readonly DemoProduction[] = [
  production("demo-province-kwilu", {
    id: "demo-production-1",
    title: "Maïs blanc — production de démonstration",
    description: "Présentation de démonstration : aucune production réelle ne correspond à cette fiche.",
    imageUrl: null,
    productName: "Maïs blanc",
    category: "Céréales",
    expectedQuantity: 40,
    unit: "tonne",
    status: "growing",
    locationName: "Site de démonstration",
    season: { plantingStart: 9, plantingEnd: 10, harvestStart: 1, harvestEnd: 2 },
    company: summary(companyA),
    campaign: { state: "open", offer: offerOf("demo-campagne-1") },
    demandAllowed: true,
  }),
  production("demo-province-kongo-central", {
    id: "demo-production-2",
    title: "Manioc doux — production de démonstration",
    imageUrl: null,
    productName: "Manioc doux",
    category: "Tubercules et racines",
    expectedQuantity: 800,
    unit: "sac",
    status: "harvested",
    season: { plantingStart: 3, plantingEnd: 4, harvestStart: 10, harvestEnd: 11 },
    company: summary(companyB),
    campaign: { state: "open", offer: offerOf("demo-campagne-2") },
    demandAllowed: true,
  }),
  production("demo-province-kwilu", {
    id: "demo-production-3",
    title: "Haricot rouge — production de démonstration",
    imageUrl: null,
    productName: "Haricot rouge",
    category: "Légumineuses",
    expectedQuantity: 12,
    unit: "tonne",
    status: "growing",
    season: { plantingStart: 9, plantingEnd: null, harvestStart: 12, harvestEnd: null },
    company: summary(companyA),
    campaign: { state: "open", offer: offerOf("demo-campagne-3") },
    demandAllowed: true,
  }),
  production("demo-province-kongo-central", {
    id: "demo-production-4",
    title: "Arachide — production de démonstration",
    imageUrl: null,
    productName: "Arachide décortiquée",
    category: "Oléagineux",
    expectedQuantity: 9,
    unit: "tonne",
    status: "harvested",
    season: { plantingStart: null, plantingEnd: null, harvestStart: null, harvestEnd: null },
    company: summary(companyB),
    campaign: { state: "open", offer: offerOf("demo-campagne-4") },
    demandAllowed: true,
  }),
  production("demo-province-kwilu", {
    id: "demo-production-5",
    title: "Riz paddy — production de démonstration",
    imageUrl: null,
    productName: "Riz paddy",
    category: "Céréales",
    expectedQuantity: 25,
    unit: "tonne",
    status: "planned",
    season: { plantingStart: 10, plantingEnd: 2, harvestStart: 4, harvestEnd: 5 },
    company: summary(companyA),
    campaign: { state: "none" },
    demandAllowed: false,
  }),
  production("demo-province-kongo-central", {
    id: "demo-production-6",
    title: "Banane plantain — production de démonstration",
    imageUrl: null,
    productName: "Banane plantain",
    category: "Fruits",
    expectedQuantity: 1500,
    unit: "régime",
    status: "growing",
    season: { plantingStart: 1, plantingEnd: 3, harvestStart: 8, harvestEnd: 12 },
    company: summary(companyB),
    campaign: { state: "unavailable" },
    demandAllowed: true,
  }),
];

export function toFeedProduction({ detail }: DemoProduction): FeedProduction {
  return {
    id: detail.id,
    title: detail.title,
    productName: detail.productName,
    category: detail.category,
    imageUrl: detail.imageUrl,
    expectedQuantity: detail.expectedQuantity,
    unit: detail.unit,
    status: detail.status,
    company: detail.company,
    campaign: detail.campaign.state === "open" ? detail.campaign.offer : null,
  };
}

export const DEMO_FILTER_OPTIONS: FeedFilterOptions = {
  // Les neuf catégories créées par la migration 022 (feed_categories), dans leur ordre ; sans image :
  // le flux affiche alors les icônes de repli du Web.
  categories: [
    "Céréales",
    "Tubercules et racines",
    "Légumes",
    "Légumes-feuilles / Produits locaux",
    "Fruits",
    "Légumineuses",
    "Oléagineux",
    "Épices et aromates",
    "Autres productions agricoles",
  ].map((name) => ({ value: name, label: name, imageUrl: null })),
  provinces: DEMO_PROVINCES.map(({ id, name }) => ({ id, name })),
};

export function companyProductions(companyId: string): CompanyProduction[] {
  return DEMO_PRODUCTIONS.filter(({ detail }) => detail.company.id === companyId).map(({ detail }) => ({
    id: detail.id,
    title: detail.title,
    productName: detail.productName,
    category: detail.category,
    imageUrl: detail.imageUrl,
    expectedQuantity: detail.expectedQuantity,
    unit: detail.unit,
    status: detail.status,
    season: detail.season,
  }));
}

// ─── Commandes (une par étape du suivi) ───────────────────────────────────────

const orderBase = {
  companyName: companyA.name,
  campaignTitle: "Campagne de démonstration — Maïs blanc",
  productName: "Maïs blanc",
  unit: "tonne",
  currency: "USD",
  destinationCity: "Kinshasa",
  expectedArrivalDate: "2026-12-20",
} as const;

const detailBase = {
  company: summary(companyA),
  deliveredAt: null,
  deliveredQuantity: null,
  deliveredBy: null,
  deliveryNotes: null,
  previousArrivalDate: "2026-12-15",
  deliveryProvinceName: "Kinshasa",
  deliveryCity: "Kinshasa",
  notes: null,
  canCancel: false,
} as const;

function line(id: string, quantity: number, subtotal: number) {
  return [
    {
      id,
      productName: "Maïs blanc",
      category: "Céréales",
      imageUrl: null,
      quantity,
      unit: "tonne",
      unitPrice: 450,
      subtotal,
    },
  ];
}

export const DEMO_ORDERS: readonly ResellerOrderDetail[] = [
  {
    ...orderBase,
    ...detailBase,
    id: "demo-commande-1",
    orderNumber: "DEMO-0001",
    status: "pending",
    createdAt: "2026-11-23T10:15:00Z",
    quantity: 4,
    totalAmount: 1800,
    depotName: depotsKinshasa[0]!.name,
    depot: depotsKinshasa[0]!,
    deliveryAddress: "Dépôt de démonstration Limete",
    notes: "Note de démonstration.",
    lines: line("demo-ligne-1", 4, 1800),
    reservedQuantity: 4,
    canCancel: true,
  },
  {
    ...orderBase,
    ...detailBase,
    id: "demo-commande-2",
    orderNumber: "DEMO-0002",
    status: "confirmed",
    createdAt: "2026-11-18T08:40:00Z",
    quantity: 2.5,
    totalAmount: 1125,
    depotName: depotsKinshasa[1]!.name,
    depot: depotsKinshasa[1]!,
    deliveryAddress: "Dépôt de démonstration Masina",
    lines: line("demo-ligne-2", 2.5, 1125),
    reservedQuantity: 2.5,
  },
  {
    ...orderBase,
    ...detailBase,
    id: "demo-commande-3",
    orderNumber: "DEMO-0003",
    status: "ready",
    createdAt: "2026-11-10T14:05:00Z",
    quantity: 6,
    totalAmount: 2700,
    depotName: depotsKinshasa[0]!.name,
    depot: depotsKinshasa[0]!,
    deliveryAddress: "Dépôt de démonstration Limete",
    lines: line("demo-ligne-3", 6, 2700),
    reservedQuantity: 6,
  },
  {
    ...orderBase,
    ...detailBase,
    id: "demo-commande-4",
    orderNumber: "DEMO-0004",
    status: "delivered",
    createdAt: "2026-10-28T09:30:00Z",
    quantity: 3,
    totalAmount: 1350,
    depotName: depotsKinshasa[1]!.name,
    depot: depotsKinshasa[1]!,
    deliveryAddress: "Dépôt de démonstration Masina",
    deliveredAt: "2026-11-08T11:20:00Z",
    deliveredQuantity: 3,
    deliveredBy: "Gestionnaire de démonstration",
    deliveryNotes: "Remarque de livraison de démonstration.",
    lines: line("demo-ligne-4", 3, 1350),
    reservedQuantity: 3,
  },
  {
    ...orderBase,
    ...detailBase,
    id: "demo-commande-5",
    orderNumber: "DEMO-0005",
    status: "cancelled",
    createdAt: "2026-10-20T16:45:00Z",
    quantity: 2,
    totalAmount: 900,
    depotName: null,
    depot: null,
    deliveryAddress: null,
    lines: line("demo-ligne-5", 2, 900),
    reservedQuantity: null,
  },
];

export function toOrderSummary(order: ResellerOrderDetail): OrderSummary {
  return {
    id: order.id,
    orderNumber: order.orderNumber,
    status: order.status,
    createdAt: order.createdAt,
    companyName: order.companyName,
    campaignTitle: order.campaignTitle,
    productName: order.productName,
    quantity: order.quantity,
    unit: order.unit,
    totalAmount: order.totalAmount,
    currency: order.currency,
    destinationCity: order.destinationCity,
    depotName: order.depotName,
    expectedArrivalDate: order.expectedArrivalDate,
  };
}

// ─── Lot M3.1 : bannières et profil ──────────────────────────────────────────

/**
 * Bannières de démonstration : visuels et textes de la page d'accueil du Web (présentation des
 * acteurs de Radiza), aucune campagne ni promotion. Les liens couvrent chaque cas du Web : lien
 * interne, absence de bouton, lien vers une fiche ; la dernière bannière n'a pas d'image.
 */
export const DEMO_BANNERS: FeedBanner[] = [
  {
    id: "demo-banniere-1",
    title: "Bannière de démonstration — Les revendeurs",
    subtitle: "Accédez aux productions, exprimez vos besoins et passez vos commandes.",
    buttonLabel: "Voir les campagnes",
    buttonUrl: "/dashboard/reseller/campaigns",
    image: bannerResellers,
  },
  {
    id: "demo-banniere-2",
    title: "Bannière de démonstration — Les détaillants",
    subtitle: "Découvrez les productions disponibles et préparez vos approvisionnements.",
    buttonLabel: null,
    buttonUrl: null,
    image: bannerRetailers,
  },
  {
    id: "demo-banniere-3",
    title: "Bannière de démonstration — De la production au marché",
    subtitle: "Une même plateforme pour rapprocher les producteurs et les acteurs commerciaux.",
    buttonLabel: "Voir une production",
    buttonUrl: "/dashboard/reseller/productions/demo-production-1",
    image: bannerChain,
  },
  {
    id: "demo-banniere-4",
    title: "Bannière de démonstration — sans image",
    subtitle: "Une bannière dont l'image manque garde le fond vert de Radiza.",
    buttonLabel: null,
    buttonUrl: null,
    image: null,
  },
];

export const DEMO_PROVINCE_LIST: Province[] = DEMO_PROVINCES.map(({ id, code, name }) => ({
  id,
  code,
  name,
  countryId: DEMO_COUNTRY.id,
}));

/**
 * Revendeur de démonstration. Téléphone absent et compteur de demandes illisible : ces deux états
 * restent ainsi visibles (le compteur réel viendra du serveur, jamais du nombre de demandes de
 * démonstration). Adresse e-mail en .invalid (RFC 2606) : elle ne peut appartenir à personne.
 */
export const DEMO_RESELLER_PROFILE: ResellerProfile = {
  userId: "demo-revendeur",
  email: "revendeur@demonstration.invalid",
  fullName: "Titulaire de démonstration",
  phone: null,
  avatarUrl: null,
  createdAt: "2026-11-02T09:30:00Z",
  businessName: "Établissement de démonstration",
  resellerType: "semi_wholesaler",
  countryId: DEMO_COUNTRY.id,
  countryName: DEMO_COUNTRY.name,
  countryCode: DEMO_COUNTRY.code,
  provinceId: "demo-province-kinshasa",
  provinceName: DEMO_RESELLER_PROVINCE,
  provinceCode: "KIN",
  city: "Kinshasa",
  deliveryAddress: "Adresse de démonstration — dépôt habituel",
  ordersCount: DEMO_ORDERS.length,
  demandsCount: null,
};

// ─── Lot M5 : demandes, propositions et notifications ─────────────────────────

/** Produits du catalogue de démonstration : ceux des productions de démonstration, identifiants fictifs. */
export const DEMO_CATALOG_PRODUCTS: readonly CatalogProduct[] = [
  { id: "demo-produit-mais", name: "Maïs blanc", category: "Céréales", defaultUnit: "tonne" },
  { id: "demo-produit-manioc", name: "Manioc doux", category: "Tubercules et racines", defaultUnit: "sac 50kg" },
  { id: "demo-produit-haricot", name: "Haricot rouge", category: "Légumineuses", defaultUnit: "tonne" },
  { id: "demo-produit-arachide", name: "Arachide décortiquée", category: "Oléagineux", defaultUnit: "tonne" },
  { id: "demo-produit-riz", name: "Riz paddy", category: "Céréales", defaultUnit: "tonne" },
];

const demandBase = {
  productImageUrl: null,
  countryId: DEMO_COUNTRY.id,
  countryName: DEMO_COUNTRY.name,
  countryCode: DEMO_COUNTRY.code,
  provinceId: "demo-province-kinshasa",
  provinceName: "Kinshasa",
  city: "Kinshasa",
  targetCompany: null,
  production: null,
} as const;

/**
 * Une demande par statut : active avec propositions (deux sociétés en sont à leur deuxième, l'une en USD,
 * l'autre en CDF ; la première a été refusée par le revendeur ou retirée par la société), active ciblée
 * sans proposition, sur production convertie en commande, annulée, expirée après une réponse sans offre.
 */
export const DEMO_DEMANDS: readonly ResellerDemand[] = [
  {
    ...demandBase,
    id: "demo-demande-1",
    type: "general",
    status: "active",
    productId: "demo-produit-mais",
    productName: "Maïs blanc",
    productCategory: "Céréales",
    quantity: 20,
    unit: "tonne",
    periodStart: "2026-12-15",
    periodEnd: "2027-01-31",
    notes: "Spécifications de démonstration : grain sec, sacs de 50 kg.",
    createdAt: "2026-11-20T09:10:00Z",
    proposals: [
      {
        id: "demo-proposition-2",
        status: "proposed",
        proposalNumber: 2,
        companyName: companyB.name,
        productionTitle: null,
        proposedQuantity: 5,
        unit: "tonne",
        unitPrice: 1150000,
        currency: "CDF",
        message: null,
        createdAt: "2026-11-23T08:05:00Z",
        updatedAt: "2026-11-23T08:05:00Z",
        refusedAt: null,
      },
      {
        id: "demo-proposition-1",
        status: "proposed",
        proposalNumber: 2,
        companyName: companyA.name,
        productionTitle: "Maïs blanc — production de démonstration",
        proposedQuantity: 15,
        unit: "tonne",
        unitPrice: 430,
        currency: "USD",
        message: "Message de démonstration : aucune société réelle n'a envoyé cette proposition.",
        createdAt: "2026-11-22T14:30:00Z",
        updatedAt: "2026-11-22T14:30:00Z",
        refusedAt: null,
      },
      {
        id: "demo-proposition-5",
        status: "cancelled",
        proposalNumber: 1,
        companyName: companyA.name,
        productionTitle: null,
        proposedQuantity: 8,
        unit: "tonne",
        unitPrice: 520,
        currency: "USD",
        message: null,
        createdAt: "2026-11-21T15:00:00Z",
        updatedAt: "2026-11-22T09:20:00Z",
        refusedAt: "2026-11-22T09:20:00Z",
        refusalReason: "Motif de démonstration : prix trop élevé.",
      },
      {
        id: "demo-proposition-3",
        status: "refused",
        proposalNumber: 1,
        companyName: companyB.name,
        productionTitle: null,
        proposedQuantity: 20,
        unit: "tonne",
        unitPrice: 470,
        currency: "USD",
        message: null,
        createdAt: "2026-11-21T10:00:00Z",
        updatedAt: "2026-11-22T16:00:00Z",
        refusedAt: null,
      },
    ],
  },
  {
    ...demandBase,
    id: "demo-demande-2",
    type: "general",
    status: "active",
    productId: "demo-produit-manioc",
    productName: "Manioc doux",
    productCategory: "Tubercules et racines",
    quantity: 200,
    unit: "sac 50kg",
    city: null,
    periodStart: null,
    periodEnd: "2027-02-28",
    notes: null,
    createdAt: "2026-11-24T16:45:00Z",
    targetCompany: { id: companyB.id, name: companyB.name },
    proposals: [],
  },
  {
    ...demandBase,
    id: "demo-demande-3",
    type: "production",
    status: "converted",
    productId: "demo-produit-haricot",
    productName: "Haricot rouge",
    productCategory: "Légumineuses",
    quantity: 5,
    unit: "tonne",
    periodStart: null,
    periodEnd: null,
    notes: null,
    createdAt: "2026-11-05T11:20:00Z",
    targetCompany: { id: companyA.id, name: companyA.name },
    production: {
      id: "demo-production-3",
      title: "Haricot rouge — production de démonstration",
      imageUrl: null,
      expectedQuantity: 12,
      unit: "tonne",
      locationName: "Site de démonstration",
    },
    proposals: [
      {
        id: "demo-proposition-4",
        status: "ordered",
        companyName: companyA.name,
        productionTitle: "Haricot rouge — production de démonstration",
        proposedQuantity: 5,
        unit: "tonne",
        unitPrice: 1100,
        currency: "USD",
        message: null,
        createdAt: "2026-11-07T09:00:00Z",
      },
    ],
  },
  {
    ...demandBase,
    id: "demo-demande-4",
    type: "general",
    status: "cancelled",
    productId: "demo-produit-arachide",
    productName: "Arachide décortiquée",
    productCategory: "Oléagineux",
    quantity: 3,
    unit: "tonne",
    periodStart: null,
    periodEnd: null,
    notes: null,
    createdAt: "2026-10-30T08:00:00Z",
    proposals: [],
  },
  {
    ...demandBase,
    id: "demo-demande-5",
    type: "general",
    status: "expired",
    productId: "demo-produit-riz",
    productName: "Riz paddy",
    productCategory: "Céréales",
    quantity: 10,
    unit: "tonne",
    periodStart: "2026-09-01",
    periodEnd: "2026-10-31",
    notes: null,
    createdAt: "2026-08-25T13:00:00Z",
    proposals: [
      {
        id: "demo-proposition-6",
        status: "refused",
        companyName: companyB.name,
        productionTitle: null,
        proposedQuantity: 0,
        unit: null,
        unitPrice: 0,
        currency: "CDF",
        message: null,
        createdAt: "2026-08-27T09:00:00Z",
        refusedAt: null,
      },
    ],
  },
];

/** Dates relatives : chaque groupe de l'écran (aujourd'hui, hier, cette semaine, plus ancien) est couvert. */
const hoursAgo = (hours: number) => new Date(Date.now() - hours * 3_600_000).toISOString();

/** Une notification par type écrit par le serveur ; adresses du Web telles que le serveur les écrit. */
export const DEMO_NOTIFICATIONS: readonly ResellerNotification[] = [
  {
    id: "demo-notification-1",
    type: "DEMANDE_REPONSE",
    title: "Nouvelle proposition — démonstration",
    message: "Société de démonstration B propose 5 tonnes sur votre demande de Maïs blanc (notification de démonstration).",
    relatedEntityType: "demand_response",
    relatedEntityId: "demo-proposition-2",
    actionUrl: "/dashboard/reseller/demands",
    readAt: null,
    createdAt: hoursAgo(1),
  },
  {
    id: "demo-notification-2",
    type: "CAMPAGNE_OUVERTE",
    title: "Nouvelle offre de démonstration dans votre région",
    message: "Une campagne de démonstration dessert votre province. Découvrez les volumes disponibles.",
    relatedEntityType: "campaign",
    relatedEntityId: "demo-campagne-1",
    actionUrl: "/dashboard/reseller/campaigns",
    readAt: null,
    createdAt: hoursAgo(3),
  },
  {
    id: "demo-notification-3",
    type: "DATE_ARRIVEE_MODIFIEE",
    title: "Arrivée modifiée — démonstration",
    message: "La date prévue d'arrivée de votre commande DEMO-0002 à Kinshasa a été reportée (notification de démonstration).",
    relatedEntityType: "order",
    relatedEntityId: "demo-commande-2",
    actionUrl: "/dashboard/reseller/orders/demo-commande-2",
    readAt: null,
    createdAt: hoursAgo(28),
  },
  {
    id: "demo-notification-4",
    type: "DEMANDE_REFUSEE",
    title: "Offre refusée — démonstration",
    message: "La proposition de démonstration sur votre demande de Maïs blanc est refusée.",
    relatedEntityType: "demand",
    relatedEntityId: "demo-demande-1",
    actionUrl: null,
    readAt: hoursAgo(60),
    createdAt: hoursAgo(80),
  },
  {
    id: "demo-notification-5",
    type: "COMMANDE_CREEE",
    title: "Commande confirmée — démonstration",
    message: "Votre commande de démonstration DEMO-0001 est enregistrée.",
    relatedEntityType: "order",
    relatedEntityId: "demo-commande-1",
    // Adresse de l'espace Société : ramenée à l'espace Revendeur, comme sur le Web.
    actionUrl: "/dashboard/company/orders/demo-commande-1",
    readAt: hoursAgo(90),
    createdAt: hoursAgo(100),
  },
  {
    id: "demo-notification-6",
    type: "CAMPAGNE_OUVERTE",
    title: "Campagne ouverte pour votre demande — démonstration",
    message: "Une offre de démonstration correspondant à votre demande est ouverte aux commandes.",
    relatedEntityType: "campaign",
    relatedEntityId: "demo-campagne-3",
    actionUrl: "/dashboard/reseller/campaigns",
    readAt: hoursAgo(300),
    createdAt: hoursAgo(320),
  },
];

/** Pastille de l'onglet « Commandes » (ADR-111) : les mêmes commandes et notifications, en lecture légère. */
export const DEMO_ORDER_NEWS: OrderNews = {
  orders: DEMO_ORDERS.map(({ id, status, createdAt }) => ({ id, status, createdAt })),
  notices: DEMO_NOTIFICATIONS.flatMap(({ id, type, relatedEntityType, relatedEntityId, readAt }) =>
    relatedEntityType === "order" && relatedEntityId ? [{ id, type, orderId: relatedEntityId, read: readAt !== null }] : []
  ),
};

/** Déjà vues dans l'aperçu ; depuis, la société de démonstration a confirmé la 2 et préparé la 3. */
export const DEMO_SEEN_ORDERS: SeenOrders = {
  until: "2026-11-23T10:15:00Z",
  status: { "demo-commande-1": "pending", "demo-commande-2": "pending", "demo-commande-3": "preparing" },
  notices: [],
};

// ─── Lot M6.1 : espace Société de démonstration (« Société de démonstration A ») ─

const DEMO_COMPANY_RESELLER = "Établissement de démonstration";

/** Réservation de stock de chaque commande, écrite telle quelle (aucune n'est calculée ici). */
const DEMO_RESERVATIONS: Record<string, { status: ReservationStatus; quantity: number } | null> = {
  "demo-commande-1": { status: "active", quantity: 4 },
  "demo-commande-2": { status: "active", quantity: 2.5 },
  "demo-commande-3": { status: "active", quantity: 6 },
  "demo-commande-4": { status: "confirmed", quantity: 3 },
  "demo-commande-5": null,
};

/** Les commandes de démonstration du revendeur, vues par la société qui les reçoit. */
export const DEMO_COMPANY_ORDERS: readonly CompanyOrderDetail[] = DEMO_ORDERS.map((order) => ({
  id: order.id,
  orderNumber: order.orderNumber,
  status: order.status,
  createdAt: order.createdAt,
  resellerName: DEMO_COMPANY_RESELLER,
  resellerCity: "Kinshasa",
  resellerProvince: "Kinshasa",
  productName: order.productName,
  productNames: order.lines.map((l) => l.productName),
  campaignId: "demo-campagne-1",
  campaignTitle: order.campaignTitle,
  quantity: order.quantity,
  unit: order.unit,
  unitPrice: order.lines[0]?.unitPrice ?? null,
  totalAmount: order.totalAmount,
  currency: order.currency,
  destinationCity: order.destinationCity,
  expectedArrivalDate: order.expectedArrivalDate,
  depotName: order.depotName,
  deliveryProvinceName: order.deliveryProvinceName,
  deliveryCity: order.deliveryCity,
  lines: order.lines.map(({ id, productName, quantity, unit, unitPrice, subtotal }) => ({
    id,
    productName,
    quantity,
    unit,
    unitPrice,
    subtotal,
  })),
  resellerAddress: "Adresse de démonstration — dépôt habituel",
  depot: order.depot,
  deliveryAddress: order.deliveryAddress,
  notes: order.notes,
  deliveredAt: order.deliveredAt,
  deliveredQuantity: order.deliveredQuantity,
  deliveryNotes: order.deliveryNotes,
  reservation: DEMO_RESERVATIONS[order.id] ?? null,
}));

export function toCompanyOrderSummary({
  lines: _l,
  resellerAddress: _a,
  depot: _d,
  deliveryAddress: _da,
  notes: _n,
  deliveredAt: _dt,
  deliveredQuantity: _dq,
  deliveryNotes: _dn,
  reservation: _r,
  ...summary
}: CompanyOrderDetail): CompanyOrderSummary {
  return summary;
}

/** Commande retrouvée pour la livraison (jamais de jeton de QR, BR-ORD-07). */
export function toDeliveryOrder(order: CompanyOrderDetail): DeliveryOrder {
  return {
    orderId: order.id,
    orderNumber: order.orderNumber,
    status: order.status,
    totalAmount: order.totalAmount,
    currency: order.currency,
    createdAt: order.createdAt,
    deliveredAt: order.deliveredAt,
    deliveredQuantity: order.deliveredQuantity,
    deliveryNotes: order.deliveryNotes,
    deliveryProvinceName: order.deliveryProvinceName,
    deliveryCity: order.deliveryCity,
    deliveryAddress: order.deliveryAddress,
    resellerName: order.resellerName,
    campaignTitle: order.campaignTitle,
    productionTitle: null,
    totalOrderedQuantity: order.quantity,
    unit: order.unit,
    items: order.lines.map(({ productName, quantity, unit, unitPrice, subtotal }) => ({
      productName,
      quantity,
      unit,
      unitPrice,
      subtotal,
    })),
  };
}

/** Date AAAA-MM-JJ relative : l'alerte « campagne qui se termine » reste visible quel que soit le jour de l'essai. */
const daysFromNow = (days: number) => new Date(Date.now() + days * 86_400_000).toISOString().slice(0, 10);

/** Productions de la société de démonstration pouvant porter une proposition (`growing`, `harvested`). */
export const DEMO_COMPANY_PRODUCTIONS: readonly ProposalProduction[] = [
  {
    id: "demo-production-societe-1",
    title: "Maïs blanc de démonstration — récolte 2026",
    expectedQuantity: 40,
    unit: "tonne",
    status: "harvested",
    productId: "demo-produit-mais",
  },
  {
    id: "demo-production-societe-2",
    title: "Maïs blanc de démonstration — parcelle B",
    expectedQuantity: 25,
    unit: "tonne",
    status: "growing",
    productId: "demo-produit-mais",
  },
  {
    id: "demo-production-societe-3",
    title: "Haricot rouge de démonstration",
    expectedQuantity: 12,
    unit: "tonne",
    status: "growing",
    productId: "demo-produit-haricot",
  },
];

const marketBase = {
  type: "general",
  status: "active",
  productImageUrl: null,
  countryName: DEMO_COUNTRY.name,
  periodStart: null,
  periodEnd: null,
  notes: null,
  targetCompanyName: null,
  myResponse: null,
  earlierResponses: [] as CompanyDemandResponse[],
} as const;

/**
 * Demandes du marché vues par la société : sans réponse (dont une ciblant la société), avec une deuxième
 * proposition en attente après un refus, déclinée par la société, ou dont la seule proposition vient d'être
 * refusée par le revendeur (054). Le serveur ne renvoie que des demandes actives.
 */
export const DEMO_MARKET_DEMANDS: readonly MarketDemand[] = [
  {
    ...marketBase,
    id: "demo-marche-1",
    productId: "demo-produit-mais",
    productName: "Maïs blanc",
    productCategory: "Céréales",
    quantity: 10,
    unit: "tonne",
    provinceId: "demo-province-kinshasa",
    provinceName: "Kinshasa",
    city: "Kinshasa",
    periodStart: "2026-12-01",
    periodEnd: "2027-01-31",
    notes: "Note de démonstration : livraison souhaitée en sacs de 50 kg.",
    createdAt: hoursAgo(5),
  },
  {
    ...marketBase,
    id: "demo-marche-2",
    productId: "demo-produit-haricot",
    productName: "Haricot rouge",
    productCategory: "Légumineuses",
    quantity: 8,
    unit: "tonne",
    provinceId: "demo-province-kongo-central",
    provinceName: "Kongo-Central",
    city: "Matadi",
    periodStart: "2027-01-15",
    targetCompanyName: companyA.name,
    createdAt: hoursAgo(26),
  },
  {
    ...marketBase,
    id: "demo-marche-3",
    productId: "demo-produit-mais",
    productName: "Maïs blanc",
    productCategory: "Céréales",
    quantity: 5,
    unit: "tonne",
    provinceId: "demo-province-kwilu",
    provinceName: "Kwilu",
    city: "Kikwit",
    periodEnd: "2027-02-28",
    createdAt: hoursAgo(75),
    myResponse: {
      id: "demo-reponse-1",
      status: "proposed",
      proposedQuantity: 5,
      unit: "tonne",
      unitPrice: 430,
      currency: "USD",
      message: "Message de démonstration : disponible au dépôt sous 7 jours.",
      productionTitle: "Maïs blanc de démonstration — récolte 2026",
      createdAt: hoursAgo(50),
      updatedAt: hoursAgo(50),
      proposalNumber: 2,
      refusedAt: null,
    },
    earlierResponses: [
      {
        id: "demo-reponse-4",
        status: "cancelled",
        proposedQuantity: 5,
        unit: "tonne",
        unitPrice: 480,
        currency: "USD",
        message: null,
        productionTitle: "Maïs blanc de démonstration — parcelle B",
        createdAt: hoursAgo(72),
        updatedAt: hoursAgo(60),
        proposalNumber: 1,
        refusedAt: hoursAgo(60),
        refusalReason: "Motif de démonstration : prix trop élevé.",
      },
    ],
  },
  {
    ...marketBase,
    id: "demo-marche-4",
    productId: "demo-produit-manioc",
    productName: "Manioc doux",
    productCategory: "Tubercules et racines",
    quantity: 120,
    unit: "sac 50kg",
    provinceId: "demo-province-kinshasa",
    provinceName: "Kinshasa",
    city: null,
    createdAt: hoursAgo(220),
    myResponse: {
      id: "demo-reponse-2",
      status: "refused",
      proposedQuantity: 0,
      unit: null,
      unitPrice: 0,
      currency: "CDF",
      message: null,
      productionTitle: null,
      createdAt: hoursAgo(200),
    },
  },
  {
    ...marketBase,
    id: "demo-marche-5",
    productId: "demo-produit-mais",
    productName: "Maïs blanc",
    productCategory: "Céréales",
    quantity: 12,
    unit: "tonne",
    provinceId: "demo-province-kinshasa",
    provinceName: "Kinshasa",
    city: "Matete",
    createdAt: hoursAgo(120),
    myResponse: {
      id: "demo-reponse-3",
      status: "cancelled",
      proposedQuantity: 12,
      unit: "tonne",
      unitPrice: 455,
      currency: "USD",
      message: null,
      productionTitle: "Maïs blanc de démonstration — récolte 2026",
      createdAt: hoursAgo(96),
      updatedAt: hoursAgo(30),
      refusedAt: hoursAgo(30),
      refusalReason: "Motif de démonstration : livraison trop tardive.",
    },
  },
];

/** Demande générale terminée : la société n'en lit plus que ses propres propositions (054, ADR-112). */
export const DEMO_CLOSED_MARKET_DEMAND: ClosedMarketDemand = {
  closedDemandId: "demo-marche-terminee",
  responses: [
    {
      id: "demo-reponse-6",
      status: "refused",
      proposedQuantity: 9,
      unit: "tonne",
      unitPrice: 1050,
      currency: "USD",
      message: null,
      productionTitle: "Haricot rouge de démonstration",
      createdAt: hoursAgo(410),
      updatedAt: hoursAgo(405),
      proposalNumber: 2,
      refusedAt: null,
    },
    {
      id: "demo-reponse-5",
      status: "cancelled",
      proposedQuantity: 9,
      unit: "tonne",
      unitPrice: 1200,
      currency: "USD",
      message: null,
      productionTitle: "Haricot rouge de démonstration",
      createdAt: hoursAgo(450),
      updatedAt: hoursAgo(420),
      proposalNumber: 1,
      refusedAt: hoursAgo(420),
      refusalReason: null,
    },
  ],
};

/** Revendeurs auteurs des demandes ; le second n'a ni dénomination, ni typologie, ni ville (libellés de repli). */
const DEMO_MARKET_RESELLERS: Record<string, DemandReseller | null> = {
  "demo-marche-1": { businessName: DEMO_COMPANY_RESELLER, resellerType: "semi_wholesaler", city: "Kinshasa" },
  "demo-marche-2": { businessName: null, resellerType: null, city: null },
  "demo-marche-3": { businessName: "Revendeur de démonstration Kikwit", resellerType: "retailer", city: "Kikwit" },
  "demo-marche-4": { businessName: "Grossiste de démonstration", resellerType: "wholesaler", city: "Kinshasa" },
};

export const demoMarketReseller = (demandId: string): DemandReseller | null => DEMO_MARKET_RESELLERS[demandId] ?? null;

/** Analyse territoriale de démonstration (anonymisée), triée par volume décroissant comme la vue du Web. */
export const DEMO_MARKET_AGGREGATES: readonly MarketAggregate[] = [
  {
    productId: "demo-produit-manioc",
    productName: "Manioc doux",
    productCategory: "Tubercules et racines",
    provinceId: "demo-province-kinshasa",
    provinceName: "Kinshasa",
    unit: "sac 50kg",
    demandsCount: 1,
    totalQuantity: 120,
  },
  {
    productId: "demo-produit-mais",
    productName: "Maïs blanc",
    productCategory: "Céréales",
    provinceId: "demo-province-kinshasa",
    provinceName: "Kinshasa",
    unit: "tonne",
    demandsCount: 2,
    totalQuantity: 16,
  },
  {
    productId: "demo-produit-haricot",
    productName: "Haricot rouge",
    productCategory: "Légumineuses",
    provinceId: "demo-province-kongo-central",
    provinceName: "Kongo-Central",
    unit: "tonne",
    demandsCount: 1,
    totalQuantity: 8,
  },
  {
    productId: "demo-produit-mais",
    productName: "Maïs blanc",
    productCategory: "Céréales",
    provinceId: "demo-province-kwilu",
    provinceName: "Kwilu",
    unit: "tonne",
    demandsCount: 1,
    totalQuantity: 5,
  },
  {
    productId: "demo-produit-riz",
    productName: "Riz paddy",
    productCategory: "Céréales",
    provinceId: "demo-province-kinshasa",
    provinceName: "Kinshasa",
    unit: "tonne",
    demandsCount: 1,
    totalQuantity: 3,
  },
];

export const DEMO_MARKET_OVERVIEW: MarketDemandsOverview = {
  companyName: companyA.name,
  demands: [...DEMO_MARKET_DEMANDS],
  aggregates: [...DEMO_MARKET_AGGREGATES],
  catalog: DEMO_CATALOG_PRODUCTS.map(({ id, name }) => ({ id, name })),
  provinces: DEMO_PROVINCES.map(({ id, name }) => ({ id, name })),
  productions: [...DEMO_COMPANY_PRODUCTIONS],
};

/** Tableau de bord de démonstration : chaque bloc lu, chiffres écrits tels quels, cohérents avec les enregistrements ci-dessus. */
export const DEMO_COMPANY_DASHBOARD: CompanyDashboard = {
  company: {
    name: companyA.name,
    logoUrl: null,
    userName: "Responsable de démonstration",
    verificationStatus: "verified",
    location: "Kikwit, Kwilu",
  },
  productsCount: { ok: true, data: 3 },
  productions: { ok: true, data: { total: 3, growing: 2, harvested: 1 } },
  campaigns: {
    ok: true,
    data: {
      activeCount: 1,
      totalCount: 3,
      // Réservations actives et confirmées (isConsumingReservation du Web) : 4 + 2,5 + 6 + 3 livrées.
      reservedByUnit: { tonne: 15.5 },
      availableByUnit: { tonne: 14.5 },
      active: [
        {
          id: "demo-campagne-1",
          title: "Campagne de démonstration — Maïs blanc",
          endDate: daysFromNow(5),
          destinations: [{ id: "demo-destination-1", cityName: "Kinshasa", orderDeadlineDate: daysFromNow(3) }],
        },
      ],
    },
  },
  // Mission corrective A2 : la demande refusée (sac 50kg) n'est plus comptée, comme sur le Web.
  demands: { ok: true, data: { totalActive: 3, needingResponse: 2, demandedByUnit: { tonne: 23 } } },
  orders: {
    ok: true,
    data: { total: 5, toProcess: 2, delivered: 1, revenueByCurrency: { CDF: 0, USD: 6975 }, pendingCount: 1 },
  },
  pendingDemands: {
    ok: true,
    data: [
      {
        id: "demo-marche-1",
        productName: "Maïs blanc",
        quantity: 10,
        unit: "tonne",
        provinceName: "Kinshasa",
        createdAt: hoursAgo(5),
      },
      {
        id: "demo-marche-2",
        productName: "Haricot rouge",
        quantity: 8,
        unit: "tonne",
        provinceName: "Kongo-Central",
        createdAt: hoursAgo(26),
      },
    ],
  },
  recentDemands: {
    ok: true,
    data: DEMO_MARKET_DEMANDS.slice(0, 4).map((d) => ({
      id: d.id,
      productName: d.productName,
      quantity: d.quantity,
      unit: d.unit,
      provinceName: d.provinceName,
      createdAt: d.createdAt,
    })),
  },
  ordersToProcess: {
    ok: true,
    data: DEMO_COMPANY_ORDERS.filter((o) => o.id === "demo-commande-1" || o.id === "demo-commande-2").map((o) => ({
      id: o.id,
      orderNumber: o.orderNumber,
      resellerName: o.resellerName,
      totalAmount: o.totalAmount,
      currency: o.currency,
      status: o.status,
      createdAt: o.createdAt,
    })),
  },
  financialOrders: {
    ok: true,
    data: DEMO_COMPANY_ORDERS.map(({ status, totalAmount, currency, createdAt, deliveredAt }) => ({
      status,
      totalAmount,
      currency,
      createdAt,
      deliveredAt,
    })),
  },
};

/** Tendance, régions et dernières commandes de l'aperçu, tirées des demandes et commandes de démonstration. */
const DEMO_MONTHS = lastMonthKeysUntil(daysFromNow(0), 6);
const demoTrend = DEMO_MARKET_DEMANDS.map((d, i) => ({
  monthKey: DEMO_MONTHS[DEMO_MONTHS.length - 1 - (i % 3)] ?? "",
  quantity: d.quantity,
  count: 1,
  unit: d.unit,
  productId: d.productId,
  productName: d.productName,
}));
const demoBreakdown = buildProvinceBreakdownByUnit(DEMO_MARKET_DEMANDS);

export const DEMO_COMPANY_INSIGHTS: CompanyInsights = {
  trend: { ok: true, data: { monthKeys: DEMO_MONTHS, actives: demoTrend, historique: demoTrend } },
  regions: {
    ok: true,
    data: {
      unitTotals: demoBreakdown.unitTotals,
      provinces: demoBreakdown.provinces.map((p) => ({
        ...p,
        demands: DEMO_MARKET_DEMANDS.filter((d) => d.provinceId === p.provinceId).map((d) => ({
          id: d.id,
          productName: d.productName,
          productCategory: d.productCategory,
          quantity: d.quantity,
          unit: d.unit,
          createdAt: d.createdAt,
        })),
      })),
    },
  },
  recentOrders: {
    ok: true,
    data: DEMO_COMPANY_ORDERS.slice(0, 4).map((o) => ({
      id: o.id,
      orderNumber: o.orderNumber,
      resellerName: o.resellerName,
      totalAmount: o.totalAmount,
      currency: o.currency,
      status: o.status,
      createdAt: o.createdAt,
    })),
  },
};

/** En-tête de l'accueil du revendeur de démonstration, tiré de son profil. */
export const DEMO_RESELLER_SUMMARY: ResellerSummary = {
  fullName: DEMO_RESELLER_PROFILE.fullName,
  businessName: DEMO_RESELLER_PROFILE.businessName,
  avatarUrl: null,
  location: [DEMO_RESELLER_PROVINCE, DEMO_COUNTRY.name].join(", "),
};

/** Une notification par type reçu par une société ; adresses du Web telles que le serveur les écrit. */
export const DEMO_COMPANY_NOTIFICATIONS: readonly ResellerNotification[] = [
  {
    id: "demo-notification-societe-1",
    type: "COMMANDE_CREEE",
    title: "Nouvelle commande reçue — démonstration",
    message: "Établissement de démonstration a passé la commande DEMO-0001 sur votre campagne (notification de démonstration).",
    relatedEntityType: "order",
    relatedEntityId: "demo-commande-1",
    actionUrl: "/dashboard/company/orders/demo-commande-1",
    readAt: null,
    createdAt: hoursAgo(2),
  },
  {
    id: "demo-notification-societe-2",
    type: "DEMANDE_GENERALE_RECUE",
    title: "Nouvelle demande du marché — démonstration",
    message: "Un revendeur recherche 10 tonnes de Maïs blanc livrables à Kinshasa (notification de démonstration).",
    relatedEntityType: "demand",
    relatedEntityId: "demo-marche-1",
    actionUrl: "/dashboard/company/demands/demo-marche-1",
    readAt: null,
    createdAt: hoursAgo(5),
  },
  {
    id: "demo-notification-societe-3",
    type: "DEMANDE_PRODUCTION_RECUE",
    title: "Demande ciblant votre société — démonstration",
    message: "Un revendeur vous adresse une demande de 8 tonnes de Haricot rouge (notification de démonstration).",
    relatedEntityType: "demand",
    relatedEntityId: "demo-marche-2",
    actionUrl: "/dashboard/company/demands",
    readAt: null,
    createdAt: hoursAgo(26),
  },
  {
    id: "demo-notification-societe-7",
    type: "DEMANDE_REFUSEE",
    title: "Proposition refusée par le revendeur — démonstration",
    message:
      "Le revendeur a refusé votre proposition pour « Maïs blanc ». Vous pouvez lui envoyer une nouvelle proposition. Motif : Motif de démonstration : livraison trop tardive.",
    relatedEntityType: "demand",
    relatedEntityId: "demo-marche-5",
    actionUrl: "/dashboard/company/demands/demo-marche-5",
    readAt: hoursAgo(28),
    createdAt: hoursAgo(30),
  },
  {
    id: "demo-notification-societe-4",
    type: "DEMANDE_ACCEPTEE",
    title: "Proposition consultée — démonstration",
    message: "Votre proposition de démonstration sur la demande de Maïs blanc (Kwilu) a été retenue par le revendeur.",
    relatedEntityType: "demand",
    relatedEntityId: "demo-marche-3",
    // Sans adresse : page de repli du type, comme sur le Web.
    actionUrl: null,
    readAt: hoursAgo(60),
    createdAt: hoursAgo(72),
  },
  {
    id: "demo-notification-societe-5",
    type: "COMMANDE_CREEE",
    title: "Commande enregistrée — démonstration",
    message: "La commande de démonstration DEMO-0002 a été enregistrée par le revendeur.",
    relatedEntityType: "order",
    relatedEntityId: "demo-commande-2",
    // Adresse de l'espace Revendeur : ramenée à l'espace Société, comme sur le Web.
    actionUrl: "/dashboard/reseller/orders/demo-commande-2",
    readAt: hoursAgo(190),
    createdAt: hoursAgo(200),
  },
  {
    id: "demo-notification-societe-6",
    type: "DEMANDE_REFUSEE",
    title: "Proposition refusée par le revendeur — démonstration",
    message: "Le revendeur a refusé votre proposition pour « Haricot rouge » (notification de démonstration).",
    relatedEntityType: "demand",
    relatedEntityId: "demo-marche-terminee",
    actionUrl: "/dashboard/company/demands/demo-marche-terminee",
    readAt: hoursAgo(415),
    createdAt: hoursAgo(420),
  },
];

/**
 * Profil de la société de démonstration. Téléphone et e-mail de la société absents : « Non renseigné »
 * s'affiche (aucun repli sur le numéro personnel ni sur l'e-mail de connexion) ; compteur de campagnes
 * illisible pour montrer « Indisponible ». E-mail en .invalid (RFC 2606) : il ne peut appartenir à personne.
 */
export const DEMO_COMPANY_PROFILE: CompanyAccountProfile = {
  companyId: companyA.id,
  userId: "demo-compte-societe",
  accountEmail: "societe@demonstration.invalid",
  fullName: "Gérant de démonstration",
  personalPhone: null,
  name: companyA.name,
  slug: "societe-de-demonstration-a",
  description: companyA.description,
  phone: null,
  email: null,
  city: companyA.city,
  address: null,
  logoUrl: null,
  verificationStatus: "verified",
  createdAt: companyA.createdAt,
  countryName: DEMO_COUNTRY.name,
  countryCode: DEMO_COUNTRY.code,
  provinceName: companyA.provinceName,
  productionsCount: DEMO_COMPANY_PRODUCTIONS.length,
  campaignsCount: null,
  ordersCount: DEMO_COMPANY_ORDERS.length,
};

// ─── Lot M6.2 : catalogue produits et productions de la société de démonstration ───

/** Référentiel national de démonstration (mêmes références que le formulaire de demande). */
export const DEMO_PRODUCT_CATALOG: readonly CatalogReference[] = DEMO_CATALOG_PRODUCTS.map((p) => ({
  id: p.id,
  name: p.name,
  category: p.category ?? "Autres productions agricoles",
  description: null,
  defaultUnit: p.defaultUnit ?? "tonne",
  imageUrl: null,
}));

/** Produits de « Société de démonstration A » : deux actifs, un produit privé archivé. */
export const DEMO_COMPANY_PRODUCTS: readonly CompanyProductItem[] = [
  {
    id: "demo-produit-societe-mais",
    productId: "demo-produit-mais",
    customName: "Maïs blanc de démonstration",
    description: "Description de démonstration : texte d'exemple sans valeur contractuelle.",
    imageUrl: null,
    unit: "tonne",
    isActive: true,
    product: { id: "demo-produit-mais", name: "Maïs blanc", category: "Céréales", defaultUnit: "tonne", imageUrl: null, isGlobal: true },
    productionsCount: 2,
    declaredVolumeByUnit: [{ unitKey: "tonne", unitLabel: "tonne", total: 65, count: 2 }],
  },
  {
    id: "demo-produit-societe-haricot",
    productId: "demo-produit-haricot",
    customName: null,
    description: null,
    imageUrl: null,
    unit: "tonne",
    isActive: true,
    product: { id: "demo-produit-haricot", name: "Haricot rouge", category: "Légumineuses", defaultUnit: "tonne", imageUrl: null, isGlobal: true },
    productionsCount: 1,
    declaredVolumeByUnit: [{ unitKey: "tonne", unitLabel: "tonne", total: 12, count: 1 }],
  },
  {
    id: "demo-produit-societe-arachide",
    productId: "demo-produit-prive-arachide",
    customName: null,
    description: null,
    imageUrl: null,
    unit: "sac_50kg",
    isActive: false,
    product: {
      id: "demo-produit-prive-arachide",
      name: "Arachide rouge de démonstration",
      category: "Oléagineux",
      defaultUnit: "sac_50kg",
      imageUrl: null,
      isGlobal: false,
    },
    productionsCount: 0,
    declaredVolumeByUnit: [],
  },
];

const productionBase = {
  description: null,
  imageUrl: null,
  createdAt: "2026-09-02T08:00:00.000Z",
  hasActiveCampaign: false,
  hasEngagingCampaign: false,
  hasUnitCommitments: false,
  campaignsCount: 0,
  demandsCount: 0,
} as const;

/** Productions de la société de démonstration (celles du lot M6.1, détaillées). */
export const DEMO_COMPANY_PRODUCTION_ITEMS: readonly CompanyProductionItem[] = [
  {
    ...productionBase,
    id: "demo-production-societe-1",
    title: "Maïs blanc de démonstration — récolte 2026",
    description: "Conditions de démonstration : variété et mode de culture d'exemple.",
    locationName: "Site de démonstration, Kikwit",
    expectedQuantity: 40,
    unit: "tonne",
    plantingStartMonth: 9,
    plantingEndMonth: 10,
    harvestStartMonth: 1,
    harvestEndMonth: 2,
    status: "harvested",
    isPublic: true,
    productId: "demo-produit-mais",
    productName: "Maïs blanc",
    category: "Céréales",
    companyProductId: "demo-produit-societe-mais",
    companyProductName: "Maïs blanc de démonstration",
    hasActiveCampaign: true,
    hasEngagingCampaign: true,
    hasUnitCommitments: true,
    campaignsCount: 3,
    demandsCount: 2,
  },
  {
    ...productionBase,
    id: "demo-production-societe-2",
    title: "Maïs blanc de démonstration — parcelle B",
    locationName: "Parcelle de démonstration B, Kikwit",
    expectedQuantity: 25,
    unit: "tonne",
    plantingStartMonth: 10,
    plantingEndMonth: 11,
    harvestStartMonth: 2,
    harvestEndMonth: 3,
    status: "growing",
    isPublic: true,
    productId: "demo-produit-mais",
    productName: "Maïs blanc",
    category: "Céréales",
    companyProductId: "demo-produit-societe-mais",
    companyProductName: "Maïs blanc de démonstration",
  },
  {
    ...productionBase,
    id: "demo-production-societe-3",
    title: "Haricot rouge de démonstration",
    locationName: "Site de démonstration, Bulungu",
    expectedQuantity: 12,
    unit: "tonne",
    plantingStartMonth: null,
    plantingEndMonth: null,
    harvestStartMonth: null,
    harvestEndMonth: null,
    status: "growing",
    isPublic: false,
    productId: "demo-produit-haricot",
    productName: "Haricot rouge",
    category: "Légumineuses",
    companyProductId: "demo-produit-societe-haricot",
    companyProductName: null,
  },
];

/** Produits actifs proposés à la déclaration d'une production. */
export const DEMO_PRODUCTION_PRODUCT_OPTIONS: readonly ProductionProductOption[] = DEMO_COMPANY_PRODUCTS.filter(
  (p) => p.isActive
).map((p) => ({
  id: p.id,
  productId: p.productId,
  name: p.product.name,
  customName: p.customName,
  category: p.product.category,
  unit: p.unit,
  defaultUnit: p.product.defaultUnit,
  imageUrl: p.imageUrl ?? p.product.imageUrl,
}));

/** Analyse des demandes de démonstration, écrite telle quelle (deux demandes sur la production récoltée). */
const DEMO_PRODUCTION_ANALYSIS: Record<string, ProductionDemandAnalysis> = {
  "demo-production-societe-1": {
    totalDemands: 2,
    quantities: [{ unitKey: "tonne", unitLabel: "tonne", total: 15, count: 2 }],
    regions: [
      {
        provinceId: "demo-province-kinshasa",
        provinceName: "Kinshasa",
        demandsCount: 1,
        quantities: [{ unitKey: "tonne", unitLabel: "tonne", total: 10, count: 1 }],
      },
      {
        provinceId: "demo-province-kongo-central",
        provinceName: "Kongo-Central",
        demandsCount: 1,
        quantities: [{ unitKey: "tonne", unitLabel: "tonne", total: 5, count: 1 }],
      },
    ],
  },
};

/** Fiche d'une production de démonstration (analyse vide hors production récoltée). */
export function demoProductionDetail(id: string): CompanyProductionDetail | undefined {
  const production = DEMO_COMPANY_PRODUCTION_ITEMS.find((p) => p.id === id);
  if (!production) return undefined;
  return {
    production,
    demandAnalysis: DEMO_PRODUCTION_ANALYSIS[id] ?? { totalDemands: 0, quantities: [], regions: [] },
  };
}

// ─── Lot M6.3 : campagnes de la société de démonstration ──────────────────────

const campaignBase = {
  productionId: "demo-production-societe-1",
  productionTitle: "Maïs blanc de démonstration — récolte 2026",
  productionStatus: "harvested",
  productionExpectedQuantity: 40,
  productionUnit: "tonne",
  productName: "Maïs blanc",
  category: "Céréales",
  imageUrl: null,
  unit: "tonne",
  currency: "USD",
} as const;

/**
 * Une campagne par état d'écran : ouverte (celle des commandes de démonstration, dates relatives
 * comme au tableau de bord), brouillon, clôturée (réouverture). Volumes écrits tels quels.
 */
export const DEMO_COMPANY_CAMPAIGNS: readonly CompanyCampaignItem[] = [
  {
    ...campaignBase,
    zones: [],
    id: "demo-campagne-1",
    title: "Campagne de démonstration — Maïs blanc",
    description: "Conditions de démonstration : texte d'exemple sans valeur contractuelle.",
    marketableQuantity: 30,
    // Réservations actives et confirmées des commandes de démonstration (4 + 2,5 + 6 + 3 livrées).
    reservedQuantity: 15.5,
    availableQuantity: 14.5,
    unitPrice: 450,
    minOrderQuantity: 2,
    startDate: daysFromNow(-20),
    endDate: daysFromNow(5),
    availabilityPeriod: "Enlèvement de démonstration sous 48 h",
    status: "active",
    destinations: [
      {
        id: "demo-destination-1",
        provinceId: "demo-province-kinshasa",
        provinceName: "Kinshasa",
        cityName: "Kinshasa",
        expectedArrivalDate: daysFromNow(10),
        previousArrivalDate: null,
        orderDeadlineDate: daysFromNow(3),
        depots: depotsKinshasa,
      },
    ],
  },
  {
    ...campaignBase,
    zones: [],
    id: "demo-campagne-societe-2",
    title: "Campagne de démonstration — Maïs blanc, Kwilu (brouillon)",
    description: null,
    marketableQuantity: 8,
    reservedQuantity: 0,
    availableQuantity: 8,
    unitPrice: 420,
    minOrderQuantity: 1,
    startDate: daysFromNow(7),
    endDate: null,
    availabilityPeriod: null,
    status: "draft",
    destinations: [
      {
        id: "demo-destination-societe-2",
        provinceId: "demo-province-kwilu",
        provinceName: "Kwilu",
        cityName: "Kwilu",
        expectedArrivalDate: daysFromNow(20),
        previousArrivalDate: null,
        orderDeadlineDate: null,
        depots: [
          {
            id: "demo-depot-societe-3",
            name: "Dépôt de démonstration Kikwit",
            commune: "Kikwit",
            quartier: null,
            address: "Adresse de démonstration n° 3",
            complement: null,
          },
        ],
      },
    ],
  },
  {
    ...campaignBase,
    zones: [],
    id: "demo-campagne-societe-3",
    title: "Campagne de démonstration — Maïs blanc, saison précédente",
    description: null,
    marketableQuantity: 10,
    // Aucune réservation en cours : la campagne clôturée n'engage plus de volume (règle A3).
    reservedQuantity: 0,
    availableQuantity: 10,
    unitPrice: 400,
    minOrderQuantity: 1,
    startDate: daysFromNow(-120),
    endDate: daysFromNow(-60),
    availabilityPeriod: null,
    status: "completed",
    destinations: [
      {
        id: "demo-destination-societe-3",
        provinceId: "demo-province-kinshasa",
        provinceName: "Kinshasa",
        cityName: "Kinshasa",
        expectedArrivalDate: daysFromNow(-55),
        previousArrivalDate: null,
        orderDeadlineDate: daysFromNow(-65),
        depots: depotsKinshasa,
      },
    ],
  },
];

/** Production récoltée de démonstration : volume engagé et disponible écrits tels quels. */
const DEMO_ELIGIBLE_PRODUCTION: EligibleProduction = {
  id: "demo-production-societe-1",
  title: "Maïs blanc de démonstration — récolte 2026",
  productId: "demo-produit-mais",
  productName: "Maïs blanc",
  expectedQuantity: 40,
  unit: "tonne",
  committedQuantity: 38,
  availableQuantity: 2,
};

export const DEMO_CAMPAIGN_FORM_CONTEXT: CampaignFormContext = {
  productions: [DEMO_ELIGIBLE_PRODUCTION],
  provinces: DEMO_PROVINCE_LIST.map(({ id, name }) => ({ id, name })),
  demands: DEMO_MARKET_AGGREGATES.map((a) => ({
    productId: a.productId,
    provinceId: a.provinceId,
    totalQuantity: a.totalQuantity,
    unit: a.unit,
  })),
};

/**
 * Contexte de modification : une campagne ouverte (brouillon, active, suspendue) est retirée du
 * volume engagé, comme get_production_committed_quantity(production, campagne) (règle A3).
 */
export function demoCampaignEditContext(id: string): CampaignEditContext | undefined {
  const campaign = DEMO_COMPANY_CAMPAIGNS.find((c) => c.id === id);
  if (!campaign) return undefined;
  const open = campaign.status === "draft" || campaign.status === "active" || campaign.status === "paused";
  const committed = (DEMO_ELIGIBLE_PRODUCTION.committedQuantity ?? 0) - (open ? campaign.marketableQuantity : 0);
  return {
    ...DEMO_CAMPAIGN_FORM_CONTEXT,
    campaign,
    availability: {
      available: DEMO_ELIGIBLE_PRODUCTION.expectedQuantity - committed,
      committed,
      expected: DEMO_ELIGIBLE_PRODUCTION.expectedQuantity,
      unit: DEMO_ELIGIBLE_PRODUCTION.unit,
      error: null,
    },
  };
}
