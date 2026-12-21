/**
 * Verrou des écritures du mobile (porte G2 validée par le propriétaire le 2026-12-12 : première
 * connexion contrôlée, comptes et données de test existants, « ne crée pas de nouveaux comptes ni de
 * nouvelles données de production »).
 *
 * Le verrou enveloppe le client Supabase avant qu'il ne soit remis aux services (bootstrap.ts) :
 * - lectures (`select`) et fonctions SQL de lecture de `READ_ONLY_RPCS` : transmises telles quelles ;
 * - écritures directes (`insert`, `update`, `upsert`, `delete`) et toute autre fonction SQL :
 *   refusées sur le téléphone, AVANT tout envoi réseau, sauf si la politique en cours les ouvre ;
 * - Auth : connexion, session, rafraîchissement et déconnexion transmis ; création de compte et
 *   e-mail de réinitialisation refusés tant que la politique ne les ouvre pas.
 *
 * Un refus rend l'erreur `READ_ONLY_CODE`, que `errors.ts` traduit en `NOT_CONNECTED` avec
 * `READ_ONLY_MESSAGE` : les écrans l'affichent déjà comme une action « non envoyée ».
 *
 * Ouvrir une écriture = un lot autorisé par le propriétaire, et la porte correspondante franchie
 * (feuille de route § 4.1 : écritures des demandes et des campagnes après G3) : on modifie
 * `MOBILE_WRITE_POLICY` ET son test (tests/supabase-verrou-ecritures.test.mjs). Ce verrou s'ajoute
 * aux droits de la base (RLS, fonctions) ; il ne les remplace pas.
 *
 * Politique en vigueur : `MOBILE_WRITE_POLICY` = `G2_WRITE_POLICY` (consultation seulement).
 * `G3_1_WRITE_POLICY` est PRÉPARÉE (2026-12-14, pilotage § 24.16), NON BRANCHÉE : l'activer demande
 * l'accord explicite du propriétaire ; ce sera la seule ligne `MOBILE_WRITE_POLICY = …` à changer
 * (avec son test), et le retour à G2 la ligne inverse.
 * `RECETTE_ESSAI_WRITE_POLICY` (2026-12-19) est PRÉPARÉE, NON BRANCHÉE, sur le même principe : toutes
 * les écritures du mobile, pour la recette complète sur radiza-essai. Marquée « essai seulement » :
 * `effectiveWritePolicy` la remplace par G2 dès que l'application vise un autre projet que l'essai.
 */
import type { AuthClientLike, DbClient, DbError, DbQuery, DbResponse, StorageClientLike } from "./client";
import { READ_ONLY_CODE, READ_ONLY_MESSAGE } from "./errors";

/**
 * Fonctions SQL de LECTURE appelées par le mobile, toujours transmises. Vérifié dans leur dernière
 * définition (migrations 016, 030, 032) : aucune instruction d'écriture ; les deux premières sont
 * déclarées STABLE. Toute autre fonction est traitée comme une écriture.
 */
export const READ_ONLY_RPCS = [
  // 045 (MP-1, D-12) : LANGUAGE sql STABLE, un seul SELECT (date du jour de la société) ; lu le 2026-12-19.
  "company_local_today",
  "get_campaigns_available_quantity",
  "get_productions_campaign_availability",
  "lookup_order_for_delivery",
  // AUTH-6 (20261030112554) : LANGUAGE sql STABLE, un seul SELECT EXISTS limité à auth.uid() ; lu le
  // 2026-12-19. Indique si le compte connecté a un mot de passe (changement du mot de passe, ADR-107).
  "auth_user_has_password",
] as const;

export type TableWrite = "insert" | "update" | "upsert" | "delete";
export type StorageWrite = "upload";
export type AuthWrite = "signUp" | "resetPasswordForEmail" | "resend" | "updateUser" | "reauthenticate";

export interface WritePolicy {
  /** Porte et étendue, pour les tests et le rapport de lot. */
  phase: string;
  /** Fonctions SQL d'écriture ouvertes. */
  rpc: readonly string[];
  /** Écritures directes ouvertes, table par table. */
  tables: Readonly<Record<string, readonly TableWrite[]>>;
  /** Opérations Auth qui créent un compte ou envoient un e-mail, ouvertes. */
  auth: readonly AuthWrite[];
  /**
   * Facultatif : colonnes qu'un `update` ouvert peut écrire, table par table. Une mise à jour qui
   * transmet une autre colonne est refusée comme une écriture fermée. Sans entrée : aucune limite
   * côté téléphone (la base reste l'autorité).
   */
  updateColumns?: Readonly<Record<string, readonly string[]>>;
  /** Facultatif : envois de fichiers ouverts, compartiment par compartiment (sinon aucun). */
  storage?: Readonly<Record<string, readonly StorageWrite[]>>;
  /**
   * Facultatif : politique réservée à l'environnement d'essai. Hors de `ESSAI_PROJECT_ORIGIN`,
   * `effectiveWritePolicy` la remplace par la consultation seule (G2), quelle que soit la ligne branchée.
   */
  essaiOnly?: true;
}

/**
 * Adresse du projet d'essai (radiza-essai, option A du 2026-12-14). Seule adresse où une politique
 * « essai seulement » s'applique ; comparée à l'adresse normalisée de config.ts (https, sans « / » final).
 */
export const ESSAI_PROJECT_ORIGIN = "https://ptbzpnizrjbsmehwhvby.supabase.co";

/** Porte G2 : consultation seulement. Aucune écriture ouverte. */
export const G2_WRITE_POLICY: WritePolicy = Object.freeze({
  phase: "G2 : première connexion, consultation seulement",
  rpc: Object.freeze([]),
  tables: Object.freeze({}),
  auth: Object.freeze([]),
});

/**
 * Porte G3, étape G3-1 (pilotage § 24.15.3 et § 24.16) — PRÉPARÉE, NON BRANCHÉE.
 * Revendeur : les quatre fonctions des demandes (MP-3a). Société : création de campagne (MP-4),
 * changement de statut (UPDATE direct du seul `status`, filtré sur la société ; déclencheur
 * guard_campaign_business_rules), notification d'ouverture (second appel, comme le Web),
 * réouverture et report de date d'arrivée. Restent fermés : modification de campagne (G3-2),
 * commandes, livraison, propositions, notifications lues, profils, onboarding (G3-3 et suivantes),
 * création de compte et e-mail (G5).
 */
export const G3_1_WRITE_POLICY: WritePolicy = Object.freeze({
  phase: "G3-1 : demandes (Revendeur) et campagnes sans modification (Société)",
  rpc: Object.freeze([
    "create_general_demand",
    "update_demand",
    "create_production_demand",
    "cancel_demand",
    "create_campaign_with_destinations",
    "notify_resellers_on_campaign_opened",
    "reopen_campaign",
    "update_destination_arrival_date",
  ]),
  tables: Object.freeze({ campaigns: Object.freeze(["update"] as const) }),
  auth: Object.freeze([]),
  updateColumns: Object.freeze({ campaigns: Object.freeze(["status"]) }),
});

/**
 * Recette complète du mobile sur radiza-essai (2026-12-19) : PRÉPARÉE, NON BRANCHÉE. Ouvre toutes
 * les écritures que font les services (fonctions et tables relevées dans src/services/supabase,
 * contrôlées par tests/supabase-verrou-recette-essai.test.mjs), y compris la création de compte, le
 * mot de passe oublié et le renvoi de l'e-mail (qui exigent encore un fournisseur PKCE natif).
 * Colonnes limitées là où l'écriture est simple ; catalogue et productions : la base reste juge
 * (RLS *_manage, gardes trg_guard_production_*). Jamais en production : voir `essaiOnly`.
 */
export const RECETTE_ESSAI_WRITE_POLICY: WritePolicy = Object.freeze({
  phase: "Recette complète du mobile sur radiza-essai (essai seulement)",
  essaiOnly: true,
  rpc: Object.freeze([
    "cancel_account_deletion_request",
    "cancel_demand",
    "cancel_order_and_release_reservation",
    "complete_user_onboarding",
    "confirm_order_delivery",
    "create_campaign_with_destinations",
    "create_custom_product_and_associate",
    "create_general_demand",
    "create_order_from_demand_response",
    "create_order_with_reservation",
    "create_production_demand",
    "notify_reseller_of_demand_response",
    "notify_resellers_on_campaign_opened",
    "reopen_campaign",
    "request_account_deletion",
    "update_campaign_with_destinations",
    "update_demand",
    "update_destination_arrival_date",
    "update_order_status",
  ]),
  tables: Object.freeze({
    campaigns: Object.freeze(["update"] as const),
    companies: Object.freeze(["update"] as const),
    company_products: Object.freeze(["insert", "update", "delete"] as const),
    demand_responses: Object.freeze(["upsert"] as const),
    notifications: Object.freeze(["update"] as const),
    productions: Object.freeze(["insert", "update", "delete"] as const),
    profiles: Object.freeze(["update"] as const),
    resellers: Object.freeze(["update"] as const),
  }),
  // Changement du mot de passe (ADR-107) : mise à jour et code de réauthentification (compte Google).
  auth: Object.freeze(["signUp", "resetPasswordForEmail", "resend", "updateUser", "reauthenticate"] as const),
  // Photos (produits, productions, logo) : chemins {dossier}/{société}/…, contrôlés par la base (052).
  storage: Object.freeze({ "public-assets": Object.freeze(["upload"] as const) }),
  updateColumns: Object.freeze({
    campaigns: Object.freeze(["status"]),
    companies: Object.freeze(["name", "description", "address", "phone", "email", "city", "logo_url", "updated_at"]),
    notifications: Object.freeze(["read_at"]),
    profiles: Object.freeze(["full_name", "phone", "updated_at"]),
    resellers: Object.freeze(["business_name", "reseller_type", "province_id", "city", "delivery_address", "updated_at"]),
  }),
});

/**
 * Politique réellement appliquée pour le projet visé : une politique « essai seulement » ne vaut que
 * pour `ESSAI_PROJECT_ORIGIN` ; partout ailleurs (production comprise), consultation seule (G2).
 */
export function effectiveWritePolicy(policy: WritePolicy, projectUrl: string): WritePolicy {
  if (policy.essaiOnly !== true) return policy;
  return projectUrl === ESSAI_PROJECT_ORIGIN ? policy : G2_WRITE_POLICY;
}

/** Politique remise à l'amorçage (bootstrap.ts). EN VIGUEUR : G2. */
export const MOBILE_WRITE_POLICY: WritePolicy = G2_WRITE_POLICY;

function readOnlyError(): DbError {
  return { code: READ_ONLY_CODE, message: READ_ONLY_MESSAGE, details: null, hint: null, status: null, name: "RadizaReadOnly" };
}

/** Requête refusée : chaînable comme une vraie, elle se résout sans réseau en une erreur `READ_ONLY_CODE`. */
function blockedQuery<T = unknown>(): DbQuery<T> {
  const response: DbResponse<T> = { data: null, error: readOnlyError(), count: null };
  const self: DbQuery<T> = {
    select: () => self,
    insert: () => self,
    update: () => self,
    upsert: () => self,
    delete: () => self,
    eq: () => self,
    neq: () => self,
    is: () => self,
    in: () => self,
    gte: () => self,
    lte: () => self,
    ilike: () => self,
    or: () => self,
    order: () => self,
    range: () => self,
    limit: () => self,
    maybeSingle: () => self,
    single: () => self,
    then: (onFulfilled, onRejected) => Promise.resolve(response).then(onFulfilled, onRejected),
  };
  return self;
}

function gatedAuth(auth: AuthClientLike, open: ReadonlySet<AuthWrite>): AuthClientLike {
  return {
    getSession: () => auth.getSession(),
    getUser: () => auth.getUser(),
    signInWithPassword: (credentials) => auth.signInWithPassword(credentials),
    signUp: (credentials) =>
      open.has("signUp") ? auth.signUp(credentials) : Promise.resolve({ data: { user: null, session: null }, error: readOnlyError() }),
    resetPasswordForEmail: (email, options) =>
      open.has("resetPasswordForEmail") ? auth.resetPasswordForEmail(email, options) : Promise.resolve({ error: readOnlyError() }),
    resend: (params) => (open.has("resend") ? auth.resend(params) : Promise.resolve({ error: readOnlyError() })),
    updateUser: (attributes) =>
      open.has("updateUser") ? auth.updateUser(attributes) : Promise.resolve({ data: { user: null }, error: readOnlyError() }),
    reauthenticate: () => (open.has("reauthenticate") ? auth.reauthenticate() : Promise.resolve({ error: readOnlyError() })),
    signOut: (options) => auth.signOut(options),
    onAuthStateChange: (callback) => auth.onAuthStateChange(callback),
    startAutoRefresh: () => auth.startAutoRefresh(),
    stopAutoRefresh: () => auth.stopAutoRefresh(),
  };
}

/** Storage verrouillé : l'adresse publique (calcul local) reste lisible, l'envoi suit la politique. */
function gatedStorage(storage: StorageClientLike, policy: WritePolicy): StorageClientLike {
  return {
    from: (bucket) => {
      const open = (policy.storage?.[bucket] ?? []).includes("upload");
      return {
        upload: (path, body, options) =>
          open ? storage.from(bucket).upload(path, body, options) : Promise.resolve({ data: null, error: readOnlyError() }),
        getPublicUrl: (path) => storage.from(bucket).getPublicUrl(path),
      };
    },
  };
}

/**
 * Client remis aux services : mêmes lectures, écritures refusées hors de la politique. Le client
 * d'origine reste celui de la session (stockage, rafraîchissement) ; il n'est jamais exposé aux services.
 */
export function createWriteGatedClient(db: DbClient, policy: WritePolicy): DbClient {
  const openRpcs = new Set<string>([...READ_ONLY_RPCS, ...policy.rpc]);
  return {
    auth: gatedAuth(db.auth, new Set(policy.auth)),
    storage: gatedStorage(db.storage, policy),
    rpc: (fn, args) => (openRpcs.has(fn) ? db.rpc(fn, args) : blockedQuery()),
    from: (table) => {
      const open = new Set(policy.tables[table] ?? []);
      const columns = policy.updateColumns?.[table];
      // `update` limité à certaines colonnes : la valeur doit être un objet simple qui n'en transmet pas d'autre.
      const allowed = (op: TableWrite, args: unknown[]) => {
        if (!open.has(op)) return false;
        if (op !== "update" || !columns) return true;
        const values = args[0];
        if (values === null || typeof values !== "object" || Array.isArray(values)) return false;
        const keys = Object.keys(values);
        return keys.length > 0 && keys.every((k) => columns.includes(k));
      };
      // Le constructeur réel n'est créé qu'au besoin ; il n'envoie rien tant qu'il n'est pas attendu.
      let real: DbQuery | null = null;
      const target = () => (real ??= db.from(table));
      const write =
        (op: TableWrite) =>
        (...args: unknown[]): DbQuery =>
          allowed(op, args) ? (target() as unknown as Record<TableWrite, (...a: unknown[]) => DbQuery>)[op](...args) : blockedQuery();
      const entry: DbQuery = {
        select: (columns, options) => target().select(columns, options),
        insert: write("insert"),
        update: write("update"),
        upsert: write("upsert"),
        delete: write("delete"),
        eq: (column, value) => target().eq(column, value),
        neq: (column, value) => target().neq(column, value),
        is: (column, value) => target().is(column, value),
        in: (column, values) => target().in(column, values),
        gte: (column, value) => target().gte(column, value),
        lte: (column, value) => target().lte(column, value),
        ilike: (column, pattern) => target().ilike(column, pattern),
        or: (filters) => target().or(filters),
        order: (column, options) => target().order(column, options),
        range: (from, to) => target().range(from, to),
        limit: (count) => target().limit(count),
        maybeSingle: () => target().maybeSingle(),
        single: () => target().single(),
        then: (onFulfilled, onRejected) => target().then(onFulfilled, onRejected),
      };
      return entry;
    },
  };
}
