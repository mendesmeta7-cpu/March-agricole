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
 */
import type { AuthClientLike, DbClient, DbError, DbQuery, DbResponse } from "./client";
import { READ_ONLY_CODE, READ_ONLY_MESSAGE } from "./errors";

/**
 * Fonctions SQL de LECTURE appelées par le mobile, toujours transmises. Vérifié dans leur dernière
 * définition (migrations 016, 030, 032) : aucune instruction d'écriture ; les deux premières sont
 * déclarées STABLE. Toute autre fonction est traitée comme une écriture.
 */
export const READ_ONLY_RPCS = [
  "get_campaigns_available_quantity",
  "get_productions_campaign_availability",
  "lookup_order_for_delivery",
] as const;

export type TableWrite = "insert" | "update" | "upsert" | "delete";
export type AuthWrite = "signUp" | "resetPasswordForEmail";

export interface WritePolicy {
  /** Porte et étendue, pour les tests et le rapport de lot. */
  phase: string;
  /** Fonctions SQL d'écriture ouvertes. */
  rpc: readonly string[];
  /** Écritures directes ouvertes, table par table. */
  tables: Readonly<Record<string, readonly TableWrite[]>>;
  /** Opérations Auth qui créent un compte ou envoient un e-mail, ouvertes. */
  auth: readonly AuthWrite[];
}

/** Porte G2 : consultation seulement. Aucune écriture ouverte. */
export const MOBILE_WRITE_POLICY: WritePolicy = Object.freeze({
  phase: "G2 : première connexion, consultation seulement",
  rpc: Object.freeze([]),
  tables: Object.freeze({}),
  auth: Object.freeze([]),
});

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
    signOut: (options) => auth.signOut(options),
    onAuthStateChange: (callback) => auth.onAuthStateChange(callback),
    startAutoRefresh: () => auth.startAutoRefresh(),
    stopAutoRefresh: () => auth.stopAutoRefresh(),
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
    rpc: (fn, args) => (openRpcs.has(fn) ? db.rpc(fn, args) : blockedQuery()),
    from: (table) => {
      const open = new Set(policy.tables[table] ?? []);
      // Le constructeur réel n'est créé qu'au besoin ; il n'envoie rien tant qu'il n'est pas attendu.
      let real: DbQuery | null = null;
      const target = () => (real ??= db.from(table));
      const write =
        (op: TableWrite) =>
        (...args: unknown[]): DbQuery =>
          open.has(op) ? (target() as unknown as Record<TableWrite, (...a: unknown[]) => DbQuery>)[op](...args) : blockedQuery();
      const entry: DbQuery = {
        select: (columns, options) => target().select(columns, options),
        insert: write("insert"),
        update: write("update"),
        upsert: write("upsert"),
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
      // `delete` n'est pas dans DbQuery (aucun service ne supprime) ; refusé aussi, par précaution.
      return Object.assign(entry, { delete: write("delete") });
    },
  };
}
