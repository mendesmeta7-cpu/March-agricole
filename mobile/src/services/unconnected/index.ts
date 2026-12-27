/**
 * Implémentation « non connectée » des services (ADR-067, D-M3 refusée, ADR-072).
 *
 * Elle ne contient AUCUNE donnée et ne fait AUCUN accès réseau. Tant que la connexion aux données
 * réelles n'est pas autorisée, toute opération qui en aurait besoin renvoie NOT_CONNECTED et l'écran
 * l'indique explicitement (jamais une liste vide ni un zéro à la place d'une donnée non lue).
 */
import { fail, ok, type Services } from "../contracts";

export const NOT_CONNECTED_MESSAGE =
  "Les données Radiza ne sont pas encore connectées à l'application mobile. Cette fonction sera disponible après la validation de la sécurité.";

const notConnected = async () => fail("NOT_CONNECTED", NOT_CONNECTED_MESSAGE);

export function createUnconnectedServices(): Services {
  return {
    auth: {
      // Aucune session ne peut exister tant que l'authentification n'est pas branchée : réponse exacte.
      getSession: async () => ok(null),
      signInWithPassword: notConnected,
      signUp: notConnected,
      requestPasswordReset: notConnected,
      resendConfirmation: notConnected,
      signOut: async () => ok(undefined),
      signOutEverywhere: async () => ok(undefined),
      getPasswordStatus: notConnected,
      requestPasswordSetupCode: notConnected,
      changePassword: notConnected,
    },
    onboarding: {
      getContext: notConnected,
      complete: notConnected,
    },
    geography: {
      listCountries: notConnected,
      listProvinces: notConnected,
      listCities: notConnected,
    },
    feed: {
      listProductions: notConnected,
      getFilterOptions: notConnected,
      getProduction: notConnected,
      listBanners: notConnected,
    },
    companies: {
      getProfile: notConnected,
      listProductions: notConnected,
    },
    campaigns: {
      listForReseller: notConnected,
      getForReseller: notConnected,
      getOrderContext: notConnected,
      countOpen: notConnected,
    },
    orders: {
      listMine: notConnected,
      readNews: notConnected,
      getMine: notConnected,
      getPickupPass: notConnected,
      create: notConnected,
      cancel: notConnected,
      createFromProposal: notConnected,
    },
    // ADR-110 : accueil du Revendeur.
    resellerDashboard: {
      getSummary: notConnected,
    },
    profile: {
      getResellerProfile: notConnected,
      updateResellerGeneral: notConnected,
      updateResellerLocation: notConnected,
      // Lot M6.1 : profil de la Société.
      getCompanyProfile: notConnected,
      updateCompanyProfile: notConnected,
    },
    // Lot M5 : demandes, propositions et notifications du revendeur.
    demands: {
      listMine: notConnected,
      getMine: notConnected,
      getMineByProposal: notConnected,
      getFormOptions: notConnected,
      createGeneral: notConnected,
      update: notConnected,
      createOnProduction: notConnected,
      cancel: notConnected,
      refuseProposal: notConnected,
    },
    notifications: {
      listMine: notConnected,
      countUnread: notConnected,
      markRead: notConnected,
      markAllRead: notConnected,
    },
    pushDevices: {
      register: notConnected,
      unregister: notConnected,
    },
    // Lot M4 : espace Société, priorité 1.
    companyOrders: {
      listReceived: notConnected,
      getReceived: notConnected,
      updateStatus: notConnected,
      cancel: notConnected,
      lookupForDelivery: notConnected,
      confirmDelivery: notConnected,
    },
    companyDashboard: {
      getDashboard: notConnected,
      getInsights: notConnected,
    },
    // Lot M6.1 : demandes du marché de la Société.
    marketDemands: {
      getOverview: notConnected,
      getDemand: notConnected,
      refuse: notConnected,
      propose: notConnected,
    },
    // Lot M6.2 : catalogue produits et productions de la Société.
    companyProducts: {
      listMine: notConnected,
      getCatalog: notConnected,
      associate: notConnected,
      createCustom: notConnected,
      update: notConnected,
      setActive: notConnected,
      remove: notConnected,
    },
    companyProductions: {
      listMine: notConnected,
      getMine: notConnected,
      listProductOptions: notConnected,
      create: notConnected,
      update: notConnected,
      setStatus: notConnected,
      setVisibility: notConnected,
      archive: notConnected,
      remove: notConnected,
    },
    // Phase Mobile (D-23) : demande de suppression de compte.
    accountDeletion: {
      getStatus: notConnected,
      request: notConnected,
      cancel: notConnected,
    },
    // Lot M6.3 : campagnes de la Société.
    companyCampaigns: {
      listMine: notConnected,
      getMine: notConnected,
      getFormContext: notConnected,
      getEditContext: notConnected,
      create: notConnected,
      update: notConnected,
      setStatus: notConnected,
      reopen: notConnected,
      postponeDestination: notConnected,
      publicLink: notConnected,
    },
  };
}
