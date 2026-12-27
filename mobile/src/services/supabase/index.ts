/**
 * Implémentation `supabase` des services (feuille de route § 10.2). Composition progressive : seuls
 * les contrats dont le lot est accepté remplacent l'implémentation « non connectée » ; un contrat
 * non branché répond toujours `NOT_CONNECTED`, et aucun écran ne change.
 *
 * Cette implémentation n'importe jamais `src/preview/` (aperçu de démonstration) : vérifié par test.
 */
import type { Services } from "../contracts";
import { createSupabaseAccountDeletionService } from "./accountDeletion";
import { createSupabaseAuthService, type SupabaseAuthOptions } from "./auth";
import { createSupabaseCampaignService } from "./campaigns";
import { createSupabaseCompanyCampaignService } from "./companyCampaigns";
import { createSupabaseCompanyProductionService, createSupabaseCompanyProductService } from "./companyCatalog";
import { createSupabaseCompanyService } from "./companies";
import { createSupabaseCompanyDashboardService } from "./companyDashboard";
import { createSupabaseCompanyOrderService } from "./companyOrders";
import type { DbClient } from "./client";
import { webAuthRedirects, type SupabasePublicConfig } from "./config";
import { createSupabaseDemandService } from "./demands";
import { createSupabaseFeedService } from "./feed";
import { createSupabaseGeographyService } from "./geography";
import { createSupabaseMarketDemandService } from "./marketDemands";
import { createSupabaseNotificationService } from "./notifications";
import { createSupabaseOnboardingService } from "./onboarding";
import { createSupabaseOrderService } from "./orders";
import { createSupabaseProfileService } from "./profile";
import { createSupabasePushDeviceService } from "./pushDevices";
import { createSupabaseResellerDashboardService } from "./resellerDashboard";

/**
 * Contrats disponibles en implémentation Supabase à ce jour : socle du lot 4.1 (auth, onboarding,
 * géographie), notifications, profil (Revendeur et Société), flux, campagnes, fiches des sociétés et
 * commandes du Revendeur, commandes reçues par la Société ; depuis le 2026-12-06, LECTURES des
 * demandes du Revendeur et, côté Société, du catalogue, des productions, des campagnes et des
 * demandes du marché (leurs écritures répondent NOT_CONNECTED avec la migration ou la décision attendue).
 * Depuis le 2026-12-06 (suite) : tableau de bord de la Société (lectures directes du Web, D-19) ; refus
 * et proposition de la Société (écritures du Web, garde de la 030).
 * Droits vérifiés au relevé de production du 2026-12-03 ; aucune migration requise pour ces lectures
 * et écritures, déjà employées par le Web.
 */
export type SupabaseContract =
  | "auth"
  | "onboarding"
  | "geography"
  | "notifications"
  | "profile"
  | "feed"
  | "campaigns"
  | "companies"
  | "orders"
  | "companyOrders"
  | "companyDashboard"
  | "demands"
  | "companyProducts"
  | "companyProductions"
  | "companyCampaigns"
  | "marketDemands"
  | "accountDeletion"
  | "resellerDashboard"
  | "pushDevices";

/**
 * Contrats branchés sur Supabase quand l'application est configurée (bootstrap.ts). Un contrat n'y
 * entre que si aucune migration en attente ne conditionne son usage par le mobile (pilotage § 4).
 * `onboarding` y entre le 2026-12-19 (phase Mobile) : MP-2 (S-05) est appliquée en production depuis
 * le 2026-12-14 (ADR-098) et sur l'essai ; sa fonction d'écriture reste fermée par le verrou (G2).
 * Tous restent soumis à la porte G2 : aucune configuration n'est livrée avant elle.
 */
export const MOBILE_ENABLED_CONTRACTS: readonly SupabaseContract[] = [
  "auth",
  "onboarding",
  "geography",
  "notifications",
  "profile",
  "feed",
  "campaigns",
  "companies",
  "orders",
  "companyOrders",
  "companyDashboard",
  "demands",
  "companyProducts",
  "companyProductions",
  "companyCampaigns",
  "marketDemands",
  // Phase Mobile (2026-12-19) : demande de suppression de compte (D-23). Lecture de sa propre demande ;
  // écritures par les fonctions de la 051, fermées par le verrou tant qu'aucune politique ne les ouvre.
  "accountDeletion",
  // ADR-110 (2026-12-27) : accueil du Revendeur, lectures seulement, tables et RLS déjà employées.
  "resellerDashboard",
  // ADR-110 : téléphone à prévenir (fonctions de la 055), fermé par le verrou hors de l'essai ; répond
  // NOT_CONNECTED tant que la base ne connaît pas ces fonctions.
  "pushDevices",
];

export interface SupabaseServicesOptions {
  config: SupabasePublicConfig;
  /** Contrats à brancher ; les autres restent « non connectés ». */
  contracts: readonly SupabaseContract[];
  signOutScope?: SupabaseAuthOptions["signOutScope"];
  /** Vérification du PKCE (téléphone : fournisseur natif exigé, `bootstrap.ts`). */
  securePkce?: SupabaseAuthOptions["securePkce"];
  /** Vérification du mot de passe actuel (fournie seulement si la politique ouvre le changement). */
  verifyPassword?: SupabaseAuthOptions["verifyPassword"];
}

export function createSupabaseServices(db: DbClient, options: SupabaseServicesOptions): Partial<Services> {
  const redirects = webAuthRedirects(options.config.webUrl);
  const available: Pick<Services, SupabaseContract> = {
    auth: createSupabaseAuthService(db, {
      signUpRedirectUrl: redirects.signUp,
      passwordResetRedirectUrl: redirects.passwordReset,
      signOutScope: options.signOutScope,
      securePkce: options.securePkce,
      verifyPassword: options.verifyPassword,
    }),
    onboarding: createSupabaseOnboardingService(db),
    geography: createSupabaseGeographyService(db),
    notifications: createSupabaseNotificationService(db),
    profile: createSupabaseProfileService(db),
    feed: createSupabaseFeedService(db),
    campaigns: createSupabaseCampaignService(db),
    companies: createSupabaseCompanyService(db),
    orders: createSupabaseOrderService(db),
    companyOrders: createSupabaseCompanyOrderService(db),
    companyDashboard: createSupabaseCompanyDashboardService(db),
    demands: createSupabaseDemandService(db),
    companyProducts: createSupabaseCompanyProductService(db),
    companyProductions: createSupabaseCompanyProductionService(db),
    companyCampaigns: createSupabaseCompanyCampaignService(db, { webUrl: options.config.webUrl }),
    marketDemands: createSupabaseMarketDemandService(db),
    accountDeletion: createSupabaseAccountDeletionService(db),
    resellerDashboard: createSupabaseResellerDashboardService(db),
    pushDevices: createSupabasePushDeviceService(db),
  };
  const selected: Partial<Services> = {};
  for (const name of options.contracts) Object.assign(selected, { [name]: available[name] });
  return selected;
}

/** Services de l'application : la base « non connectée », remplacée contrat par contrat. */
export function composeServices(base: Services, overrides: Partial<Services>): Services {
  return { ...base, ...overrides };
}

export { readSupabaseConfig, type SupabasePublicConfig, type ConfigReading } from "./config";
export { createChunkedSecureStorage, type SecureStoreLike, type AuthStorage } from "./sessionStorage";
export { attachAutoRefresh, type AppStateLike } from "./sessionLifecycle";
export type { DbClient } from "./client";
