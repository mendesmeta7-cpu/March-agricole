import type { CompanyProfile, UpdateCompanyProfileInput } from "@/domain/companyProfile";
import type {
  ResellerProfile,
  UpdateResellerGeneralInput,
  UpdateResellerLocationInput,
} from "@/domain/profile";
import type { Result } from "./result";

/**
 * Profil du revendeur connecté (lot M3.1). Modèles côté Web : src/app/dashboard/reseller/profile/page.tsx
 * (lectures), src/lib/actions/resellerProfile.ts et src/lib/actions/resellers.ts (modifications, voie B :
 * tables protégées par la RLS, le revendeur ne modifie que sa propre fiche).
 *
 * Profil de la Société connectée (lot M6.1). Modèles côté Web : src/app/dashboard/company/profile/page.tsx
 * (lectures) et src/lib/actions/company.ts (updateCompanyProfileAction : droits du propriétaire, d'un
 * administrateur ou du créateur vérifiés par le serveur, SEC-15). Le logo (envoi de fichier) n'en fait
 * pas partie : voie C, hors lot.
 */
export interface ProfileService {
  /** Profil, fiche revendeur, pays et province, et compteurs d'activité (`null` si illisibles). */
  getResellerProfile(): Promise<Result<ResellerProfile>>;
  /** Nom complet (obligatoire), dénomination, typologie, téléphone. L'e-mail de connexion n'est pas modifiable ici. */
  updateResellerGeneral(input: UpdateResellerGeneralInput): Promise<Result<void>>;
  /** Province (obligatoire), ville, adresse habituelle. Les commandes déjà passées gardent leur destination. */
  updateResellerLocation(input: UpdateResellerLocationInput): Promise<Result<void>>;
  /** Société rattachée, compte connecté et compteurs d'activité (`null` si illisibles). */
  getCompanyProfile(): Promise<Result<CompanyProfile>>;
  /** Raison sociale (obligatoire), présentation, téléphone, e-mail, ville, adresse ; sans le logo. */
  updateCompanyProfile(input: UpdateCompanyProfileInput): Promise<Result<void>>;
}
