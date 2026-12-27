/**
 * Services de l'aperçu de démonstration (lot M3, ADR-077 ; espace Société au lot M6.1, ADR-081) —
 * chargés seulement en développement.
 *
 * - Lectures : renvoient les données de démonstration de demoData.ts, après un court délai pour
 *   laisser voir les états de chargement. Recherche, filtres et pagination du flux se limitent à
 *   trier ces enregistrements : aucune règle métier n'est reproduite.
 * - Écritures : refusées, avec un avis « aperçu » à la place du résultat. Aucune commande n'est
 *   créée ni modifiée, aucun stock n'est réservé ni libéré, rien n'est envoyé.
 * - Authentification, onboarding : inchangés (non connectés), aucune session.
 * - Chaque espace n'expose que ses propres lectures : le reste demeure « non connecté ».
 * - Lot M3.1 : bannières, nombre de campagnes ouvertes, profil du revendeur de démonstration et
 *   provinces du référentiel pour le formulaire de territoire ; modifications du profil refusées.
 * - Lot M5 : demandes, propositions et notifications de démonstration lues ; listes des formulaires
 *   (catalogue, pays, provinces, sociétés de démonstration). Publier, modifier, annuler une demande,
 *   commander depuis une proposition et marquer une notification comme lue : refusés.
 * - Lot M6.1 : espace Société (tableau de bord, commandes reçues, recherche de livraison, demandes
 *   du marché, notifications, profil). Changer un statut, annuler, confirmer une livraison, refuser
 *   une demande, proposer, modifier le profil et marquer comme lu : refusés.
 * - Lots M6.2 et M6.3 (ADR-082) : catalogue produits, productions et campagnes de démonstration.
 *   Ajouter, modifier, archiver, retirer un produit ; créer, modifier, changer le statut ou la
 *   visibilité, archiver, supprimer une production ; créer, modifier, ouvrir, suspendre, clôturer,
 *   annuler, rouvrir une campagne, reporter une date et partager le lien public : refusés.
 */
import type { MobileSpace } from "@/domain/auth";
import { DELIVERY_NOT_FOUND } from "@/domain/companyOrders";
import { FEED_PAGE_SIZE, type FeedQuery } from "@/domain/reseller";
import type { SeenOrdersMemory } from "@/orders/orderChangesStore";
import { fail, ok, type Result, type Services } from "@/services/contracts";
import { createUnconnectedServices } from "@/services/unconnected";
import {
  DEMO_BANNERS,
  DEMO_CAMPAIGN_FORM_CONTEXT,
  DEMO_CAMPAIGNS,
  DEMO_CATALOG_PRODUCTS,
  DEMO_CLOSED_MARKET_DEMAND,
  DEMO_COMPANIES,
  DEMO_COMPANY_DASHBOARD,
  DEMO_COMPANY_INSIGHTS,
  DEMO_COMPANY_NOTIFICATIONS,
  DEMO_COMPANY_CAMPAIGNS,
  DEMO_COMPANY_ORDERS,
  DEMO_COMPANY_PRODUCTION_ITEMS,
  DEMO_COMPANY_PRODUCTIONS,
  DEMO_COMPANY_PRODUCTS,
  DEMO_COMPANY_PROFILE,
  DEMO_COUNTRY,
  DEMO_DEMANDS,
  DEMO_FILTER_OPTIONS,
  DEMO_MARKET_DEMANDS,
  DEMO_MARKET_OVERVIEW,
  DEMO_NOTIFICATIONS,
  DEMO_ORDER_NEWS,
  DEMO_SEEN_ORDERS,
  DEMO_ORDERS,
  DEMO_PROVINCE_LIST,
  DEMO_PRODUCT_CATALOG,
  DEMO_PRODUCTION_PRODUCT_OPTIONS,
  DEMO_PRODUCTIONS,
  DEMO_RESELLER_PROFILE,
  DEMO_RESELLER_PROVINCE,
  DEMO_RESELLER_SUMMARY,
  companyProductions,
  demoCampaignEditContext,
  demoMarketReseller,
  demoProductionDetail,
  toCompanyOrderSummary,
  toDeliveryOrder,
  toFeedProduction,
  toOrderSummary,
} from "./demoData";

export const PREVIEW_WRITE_MESSAGE =
  "Aperçu de démonstration : rien n'est envoyé, aucune commande n'est enregistrée et aucun stock n'est réservé. L'opération réelle passera par le serveur après le branchement des données.";

const NOT_FOUND_MESSAGE = "Élément de démonstration introuvable.";

/** Délai de lecture simulé : laisse voir squelettes et indicateurs, sans ralentir l'essai. */
const READ_DELAY_MS = 450;

function later<T>(result: Result<T>): Promise<Result<T>> {
  return new Promise((resolve) => setTimeout(() => resolve(result), READ_DELAY_MS));
}

function found<T>(value: T | undefined): Promise<Result<T>> {
  return later(value === undefined ? fail("NOT_FOUND", NOT_FOUND_MESSAGE) : ok(value));
}

const refuseWrite = () => later(fail("NOT_CONNECTED", PREVIEW_WRITE_MESSAGE));

export const PREVIEW_PROFILE_WRITE_MESSAGE =
  "Aperçu de démonstration : rien n'est envoyé et aucun profil n'est modifié. L'opération réelle passera par le serveur après le branchement des données.";

const refuseProfileWrite = () => later(fail("NOT_CONNECTED", PREVIEW_PROFILE_WRITE_MESSAGE));

export const PREVIEW_DEMAND_WRITE_MESSAGE =
  "Aperçu de démonstration : rien n'est envoyé, aucune demande n'est publiée, modifiée ni annulée. L'opération réelle passera par le serveur après le branchement des données.";

const refuseDemandWrite = () => later(fail("NOT_CONNECTED", PREVIEW_DEMAND_WRITE_MESSAGE));

export const PREVIEW_NOTIFICATION_WRITE_MESSAGE =
  "Aperçu de démonstration : rien n'est envoyé et aucune notification n'est marquée comme lue. L'opération réelle passera par le serveur après le branchement des données.";

const refuseNotificationWrite = () => later(fail("NOT_CONNECTED", PREVIEW_NOTIFICATION_WRITE_MESSAGE));

export const PREVIEW_ORDER_UPDATE_MESSAGE =
  "Aperçu de démonstration : rien n'est envoyé, aucun statut de commande n'est modifié, aucune livraison n'est confirmée et aucun stock n'est libéré. L'opération réelle passera par le serveur après le branchement des données.";

const refuseOrderUpdate = () => later(fail("NOT_CONNECTED", PREVIEW_ORDER_UPDATE_MESSAGE));

export const PREVIEW_MARKET_WRITE_MESSAGE =
  "Aperçu de démonstration : rien n'est envoyé, aucune proposition n'est transmise et aucune demande n'est refusée. L'opération réelle passera par le serveur après le branchement des données.";

const refuseMarketWrite = () => later(fail("NOT_CONNECTED", PREVIEW_MARKET_WRITE_MESSAGE));

export const PREVIEW_CATALOG_WRITE_MESSAGE =
  "Aperçu de démonstration : rien n'est envoyé, aucun produit n'est ajouté, modifié, archivé, réactivé ni retiré. L'opération réelle passera par le serveur après le branchement des données.";
const refuseCatalogWrite = () => later(fail("NOT_CONNECTED", PREVIEW_CATALOG_WRITE_MESSAGE));

export const PREVIEW_PRODUCTION_WRITE_MESSAGE =
  "Aperçu de démonstration : rien n'est envoyé, aucune production n'est créée, modifiée, archivée ni supprimée, et aucun statut ni visibilité n'est changé. L'opération réelle passera par le serveur après le branchement des données.";
const refuseProductionWrite = () => later(fail("NOT_CONNECTED", PREVIEW_PRODUCTION_WRITE_MESSAGE));

export const PREVIEW_CAMPAIGN_WRITE_MESSAGE =
  "Aperçu de démonstration : rien n'est envoyé, aucune campagne n'est créée, modifiée, ouverte, suspendue, clôturée, annulée ni rouverte, aucune date n'est reportée et aucun revendeur n'est notifié. L'opération réelle passera par le serveur après le branchement des données.";
const refuseCampaignWrite = () => later(fail("NOT_CONNECTED", PREVIEW_CAMPAIGN_WRITE_MESSAGE));

export const PREVIEW_SHARE_MESSAGE =
  "Aperçu de démonstration : une campagne de démonstration n'a pas de page publique, aucun lien n'est partagé. Le partage passera par l'adresse réelle du site après le branchement des données.";
const refuseShare = () => later(fail("NOT_CONNECTED", PREVIEW_SHARE_MESSAGE));

function matchesFeed(query: FeedQuery, entry: (typeof DEMO_PRODUCTIONS)[number]): boolean {
  const { detail } = entry;
  const q = query.search.trim().toLocaleLowerCase("fr-FR");
  const text = [detail.title, detail.productName, detail.company.name].join(" ").toLocaleLowerCase("fr-FR");
  return (
    (!q || text.includes(q)) &&
    (query.category === "all" || detail.category === query.category) &&
    (query.cycle === "all" || detail.status === query.cycle) &&
    (query.provinceId === "all" || entry.provinceId === query.provinceId)
  );
}

/** Services de l'aperçu de l'espace choisi. */
export function createPreviewServices(space: MobileSpace): Services {
  const unconnected = createUnconnectedServices();
  return space === "company" ? companyPreview(unconnected) : resellerPreview(unconnected);
}

/** Commandes « déjà vues » de l'aperçu (ADR-111) : au départ, deux ont changé. Oubliées à la fermeture. */
export function createPreviewSeenOrders(): SeenOrdersMemory {
  let value = JSON.stringify(DEMO_SEEN_ORDERS);
  return { load: async () => value, save: async (next) => void (value = next) };
}

function resellerPreview(unconnected: Services): Services {
  return {
    ...unconnected,
    // Provinces du référentiel, pour le formulaire de territoire de l'aperçu ; pays et villes restent non connectés.
    geography: {
      ...unconnected.geography,
      listProvinces: () => later(ok(DEMO_PROVINCE_LIST)),
    },
    feed: {
      listProductions: (query) => {
        const all = DEMO_PRODUCTIONS.filter((entry) => matchesFeed(query, entry));
        const page = Math.max(1, query.page);
        const items = all.slice((page - 1) * FEED_PAGE_SIZE, page * FEED_PAGE_SIZE).map(toFeedProduction);
        return later(ok({ items, totalCount: all.length, page, pageSize: FEED_PAGE_SIZE }));
      },
      getFilterOptions: () => later(ok(DEMO_FILTER_OPTIONS)),
      getProduction: (id) => found(DEMO_PRODUCTIONS.find(({ detail }) => detail.id === id)?.detail),
      listBanners: () => later(ok(DEMO_BANNERS)),
    },
    companies: {
      getProfile: (id) => found(DEMO_COMPANIES.find((company) => company.id === id)),
      listProductions: (id) => later(ok(companyProductions(id))),
    },
    campaigns: {
      listForReseller: () =>
        later(ok({ campaigns: [...DEMO_CAMPAIGNS], resellerProvinceName: DEMO_RESELLER_PROVINCE })),
      getForReseller: (id) => found(DEMO_CAMPAIGNS.find((campaign) => campaign.id === id)),
      getOrderContext: (id) => {
        const campaign = DEMO_CAMPAIGNS.find((c) => c.id === id);
        return found(
          campaign
            ? { campaign, resellerProvinceName: DEMO_RESELLER_PROVINCE, defaultCity: "Kinshasa", defaultAddress: null }
            : undefined
        );
      },
      countOpen: () => later(ok(DEMO_CAMPAIGNS.length)),
    },
    orders: {
      listMine: () => later(ok(DEMO_ORDERS.map(toOrderSummary))),
      readNews: () => later(ok(DEMO_ORDER_NEWS)),
      getMine: (id) => found(DEMO_ORDERS.find((order) => order.id === id)),
      getPickupPass: (id) => {
        const order = DEMO_ORDERS.find((o) => o.id === id);
        return found(
          order
            ? {
                orderNumber: order.orderNumber,
                // Jeton de démonstration : jamais affiché ni accepté par un serveur.
                qrToken: "DEMONSTRATION",
                companyName: order.companyName,
                productName: order.productName,
                quantity: order.quantity,
                unit: order.unit,
              }
            : undefined
        );
      },
      create: refuseWrite,
      cancel: refuseWrite,
      createFromProposal: refuseWrite,
    },
    resellerDashboard: {
      getSummary: () => later(ok(DEMO_RESELLER_SUMMARY)),
    },
    profile: {
      ...unconnected.profile,
      getResellerProfile: () => later(ok(DEMO_RESELLER_PROFILE)),
      updateResellerGeneral: refuseProfileWrite,
      updateResellerLocation: refuseProfileWrite,
    },
    demands: {
      listMine: () => later(ok([...DEMO_DEMANDS])),
      getMine: (id) => found(DEMO_DEMANDS.find((demand) => demand.id === id)),
      getMineByProposal: (id) => found(DEMO_DEMANDS.find((demand) => demand.proposals.some((p) => p.id === id))),
      getFormOptions: () =>
        later(
          ok({
            products: [...DEMO_CATALOG_PRODUCTS],
            countries: [{ id: DEMO_COUNTRY.id, code: DEMO_COUNTRY.code, name: DEMO_COUNTRY.name }],
            provinces: DEMO_PROVINCE_LIST.map(({ id, countryId, name }) => ({ id, countryId, name })),
            companies: DEMO_COMPANIES.map(({ id, name }) => ({ id, name })),
            resellerCountryId: DEMO_RESELLER_PROFILE.countryId,
            resellerProvinceId: DEMO_RESELLER_PROFILE.provinceId,
          })
        ),
      createGeneral: refuseDemandWrite,
      update: refuseDemandWrite,
      createOnProduction: refuseDemandWrite,
      cancel: refuseDemandWrite,
      refuseProposal: refuseDemandWrite,
    },
    notifications: {
      listMine: () => later(ok([...DEMO_NOTIFICATIONS])),
      countUnread: () => later(ok(DEMO_NOTIFICATIONS.filter((n) => !n.readAt).length)),
      markRead: refuseNotificationWrite,
      markAllRead: refuseNotificationWrite,
    },
  };
}

function companyPreview(unconnected: Services): Services {
  return {
    ...unconnected,
    companyDashboard: {
      getDashboard: () => later(ok(DEMO_COMPANY_DASHBOARD)),
      getInsights: () => later(ok(DEMO_COMPANY_INSIGHTS)),
    },
    companyOrders: {
      listReceived: () => later(ok(DEMO_COMPANY_ORDERS.map(toCompanyOrderSummary))),
      getReceived: (id) => found(DEMO_COMPANY_ORDERS.find((order) => order.id === id)),
      updateStatus: refuseOrderUpdate,
      cancel: refuseOrderUpdate,
      // Numéro de commande de démonstration seulement (DEMO-0001…) ; réponse neutre sinon (BR-ORD-08).
      lookupForDelivery: (identifier) => {
        const wanted = identifier.trim().toUpperCase();
        const order = DEMO_COMPANY_ORDERS.find((o) => o.orderNumber.toUpperCase() === wanted);
        return later(order ? ok(toDeliveryOrder(order)) : fail("NOT_FOUND", DELIVERY_NOT_FOUND));
      },
      confirmDelivery: refuseOrderUpdate,
    },
    marketDemands: {
      getOverview: () => later(ok(DEMO_MARKET_OVERVIEW)),
      getDemand: (id) => {
        if (id === DEMO_CLOSED_MARKET_DEMAND.closedDemandId) return later(ok(DEMO_CLOSED_MARKET_DEMAND));
        const demand = DEMO_MARKET_DEMANDS.find((d) => d.id === id);
        return found(
          demand
            ? {
                companyName: DEMO_MARKET_OVERVIEW.companyName,
                demand,
                reseller: demoMarketReseller(id),
                productions: [...DEMO_COMPANY_PRODUCTIONS],
                proposalUnavailable: false,
              }
            : undefined
        );
      },
      refuse: refuseMarketWrite,
      propose: refuseMarketWrite,
    },
    profile: {
      ...unconnected.profile,
      getCompanyProfile: () => later(ok(DEMO_COMPANY_PROFILE)),
      updateCompanyProfile: refuseProfileWrite,
    },
    notifications: {
      listMine: () => later(ok([...DEMO_COMPANY_NOTIFICATIONS])),
      countUnread: () => later(ok(DEMO_COMPANY_NOTIFICATIONS.filter((n) => !n.readAt).length)),
      markRead: refuseNotificationWrite,
      markAllRead: refuseNotificationWrite,
    },
    // Lot M6.2 : catalogue produits et productions.
    companyProducts: {
      listMine: () => later(ok([...DEMO_COMPANY_PRODUCTS])),
      getCatalog: () => later(ok([...DEMO_PRODUCT_CATALOG])),
      associate: refuseCatalogWrite,
      createCustom: refuseCatalogWrite,
      update: refuseCatalogWrite,
      setActive: refuseCatalogWrite,
      remove: refuseCatalogWrite,
    },
    companyProductions: {
      listMine: () =>
        later(ok({ productions: [...DEMO_COMPANY_PRODUCTION_ITEMS], products: [...DEMO_PRODUCTION_PRODUCT_OPTIONS] })),
      getMine: (id) => found(demoProductionDetail(id)),
      listProductOptions: () => later(ok([...DEMO_PRODUCTION_PRODUCT_OPTIONS])),
      create: refuseProductionWrite,
      update: refuseProductionWrite,
      setStatus: refuseProductionWrite,
      setVisibility: refuseProductionWrite,
      archive: refuseProductionWrite,
      remove: refuseProductionWrite,
    },
    // Lot M6.3 : campagnes.
    companyCampaigns: {
      listMine: () => later(ok([...DEMO_COMPANY_CAMPAIGNS])),
      getMine: (id) => found(DEMO_COMPANY_CAMPAIGNS.find((c) => c.id === id)),
      getFormContext: () => later(ok(DEMO_CAMPAIGN_FORM_CONTEXT)),
      getEditContext: (id) => found(demoCampaignEditContext(id)),
      create: refuseCampaignWrite,
      update: refuseCampaignWrite,
      setStatus: refuseCampaignWrite,
      reopen: refuseCampaignWrite,
      postponeDestination: refuseCampaignWrite,
      publicLink: refuseShare,
    },
  };
}
