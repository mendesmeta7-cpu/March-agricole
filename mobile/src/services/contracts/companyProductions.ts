import type {
  AssociateProductInput,
  CatalogReference,
  CompanyProductItem,
  CustomProductInput,
  UpdateCompanyProductInput,
} from "@/domain/companyCatalog";
import type {
  CompanyProductionDetail,
  CompanyProductionList,
  ProductionInput,
  ProductionProductOption,
} from "@/domain/companyProductions";
import type { ProductionStatus } from "@/domain/status";
import type { Result } from "./result";

/** Réponse d'une écriture : message du serveur (toast du Web). */
export interface ServerMessage {
  message: string;
}

/**
 * Catalogue produits de la Société (lot M6.2, S-02 du guide). Modèles côté Web (non modifiés) :
 * src/lib/queries/products.ts (getCatalogProducts, getCompanyProducts) et
 * src/lib/actions/products.ts.
 *
 * Voies de branchement (guide §2.3 S-02, §4) : lectures sous RLS (notes internes jamais lues, ni la
 * colonne héritée, ni la table privée de la migration 035, appliquée le 2026-12-10) ; ajout, ajout personnalisé (RPC
 * create_custom_product_and_associate) et modification en voie C (photo, contrôles) ; archivage,
 * réactivation et retrait en voie B (RLS, contrôle des productions rattachées par le serveur).
 */
export interface CompanyProductService {
  /** Produits configurés par la société, avec le nombre de productions et le volume déclaré par unité. */
  listMine(): Promise<Result<CompanyProductItem[]>>;
  /** Référentiel national actif (produits globaux). */
  getCatalog(): Promise<Result<CatalogReference[]>>;
  /** Association d'un produit du référentiel (réactivation si déjà associé puis archivé). */
  associate(input: AssociateProductInput): Promise<Result<ServerMessage>>;
  /** Création d'un produit personnalisé strictement privé, associé à la société. */
  createCustom(input: CustomProductInput): Promise<Result<ServerMessage>>;
  /** Dénomination, unité et description propres à la société. */
  update(input: UpdateCompanyProductInput): Promise<Result<ServerMessage>>;
  /** Archivage (false) ou réactivation (true). */
  setActive(companyProductId: string, active: boolean): Promise<Result<ServerMessage>>;
  /** Retrait de la société ; refusé par le serveur si des productions y sont rattachées. */
  remove(companyProductId: string): Promise<Result<ServerMessage>>;
}

/**
 * Productions et récoltes de la Société (lot M6.2, S-03 du guide). Modèles côté Web (non
 * modifiés) : src/lib/queries/productions.ts, getProductionDemandsAnalysis
 * (src/lib/queries/demands.ts) et src/lib/actions/productions.ts.
 *
 * Voies de branchement (guide §2.3 S-03, §4) : lectures sous RLS ; création et modification en
 * voie C (photo, contrôles du produit de la société) ; statut, visibilité et archivage en voie B
 * (verrous du trigger guard_production_commitments, migration 32) ; suppression en voie C
 * (contrôle des campagnes, commandes, demandes, propositions et réservations rattachées).
 */
export interface CompanyProductionService {
  /** Productions de la société et produits actifs de son catalogue. */
  listMine(): Promise<Result<CompanyProductionList>>;
  /** Fiche d'une production et analyse des demandes actives qui la visent. */
  getMine(productionId: string): Promise<Result<CompanyProductionDetail>>;
  /** Produits actifs de la société, pour déclarer une production. */
  listProductOptions(): Promise<Result<ProductionProductOption[]>>;
  create(input: ProductionInput): Promise<Result<ServerMessage & { id: string }>>;
  /** Modification (le produit n'est jamais changé après la création). */
  update(productionId: string, input: ProductionInput): Promise<Result<ServerMessage>>;
  setStatus(productionId: string, status: ProductionStatus): Promise<Result<ServerMessage>>;
  setVisibility(productionId: string, isPublic: boolean): Promise<Result<ServerMessage>>;
  /** Statut « annulée » et retrait du flux public, refusé si une campagne active ou suspendue y est rattachée. */
  archive(productionId: string): Promise<Result<ServerMessage>>;
  /** Suppression, refusée par le serveur si un historique commercial y est rattaché. */
  remove(productionId: string): Promise<Result<ServerMessage>>;
}
