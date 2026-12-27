import type { AccountDeletionService } from "./account";
import type { AuthService } from "./auth";
import type { CompanyDashboardService, CompanyOrderService } from "./company";
import type { CompanyCampaignService } from "./companyCampaigns";
import type { CompanyProductionService, CompanyProductService } from "./companyProductions";
import type { DemandService } from "./demands";
import type { GeographyService } from "./geography";
import type { MarketDemandService } from "./marketDemands";
import type { NotificationService } from "./notifications";
import type { OnboardingService } from "./onboarding";
import type { ProfileService } from "./profile";
import type { PushDeviceService } from "./pushDevices";
import type { CampaignService, CompanyService, FeedService, OrderService, ResellerDashboardService } from "./reseller";

export type { AccountDeletionService, AccountDeletionStatus } from "./account";
export type { AuthService, ChangePasswordInput, ChangePasswordOutcome, SignInInput, SignUpInput, SignUpOutcome } from "./auth";
export type { CompanyDashboardService, CompanyOrderService } from "./company";
export type { CompanyCampaignService } from "./companyCampaigns";
export type { CompanyProductionService, CompanyProductService, ServerMessage } from "./companyProductions";
export type { DemandService } from "./demands";
export type { GeographyService } from "./geography";
export type { MarketDemandService } from "./marketDemands";
export type { NotificationService } from "./notifications";
export type { OnboardingService } from "./onboarding";
export type { ProfileService } from "./profile";
export type { PushDeviceService } from "./pushDevices";
export type { CampaignService, CompanyService, FeedService, OrderService, ResellerDashboardService } from "./reseller";
export type { Result, ServiceError, ServiceErrorCode } from "./result";
export { ok, fail } from "./result";

export interface Services {
  auth: AuthService;
  onboarding: OnboardingService;
  geography: GeographyService;
  feed: FeedService;
  companies: CompanyService;
  campaigns: CampaignService;
  orders: OrderService;
  resellerDashboard: ResellerDashboardService;
  profile: ProfileService;
  /** Espace Revendeur, priorité 2 (lot M5) : demandes, propositions (commande : `orders`) et notifications. */
  demands: DemandService;
  notifications: NotificationService;
  /** Notifications affichées par le téléphone (ADR-110, migration 055) : enregistrement de l'appareil. */
  pushDevices: PushDeviceService;
  /** Espace Société, priorité 1 (lot M4). */
  companyOrders: CompanyOrderService;
  companyDashboard: CompanyDashboardService;
  /**
   * Espace Société, lot M6.1 : demandes du marché (refus, propositions). Les notifications de la
   * Société passent par `notifications` et son profil par `profile`.
   */
  marketDemands: MarketDemandService;
  /** Espace Société, lot M6.2 : catalogue produits et productions. */
  companyProducts: CompanyProductService;
  companyProductions: CompanyProductionService;
  /** Espace Société, lot M6.3 : campagnes. */
  companyCampaigns: CompanyCampaignService;
  /** Société et Revendeur (phase Mobile, D-23) : demande de suppression du compte. */
  accountDeletion: AccountDeletionService;
}
