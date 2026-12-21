/**
 * Forme minimale du client Supabase employée par l'implémentation `supabase` des services
 * (feuille de route d'intégration, § 10.2). Les services ne dépendent que de ces types : ils
 * s'écrivent et se testent sans réseau ni paquet `@supabase/supabase-js`, qui ne sera installé
 * qu'après la décision D-15. Le vrai client (`createClient` de supabase-js) sera adapté à cette
 * forme en un seul point, `src/lib/supabase.ts`, créé au même moment.
 *
 * Règles des lectures (§ 10.3) : colonnes explicites, jamais `select('*')`.
 */

/** Erreur renvoyée par PostgREST, par une fonction SQL ou par Supabase Auth. */
export interface DbError {
  message: string;
  /** SQLSTATE PostgreSQL (`42501`, `P0001`…) ou code PostgREST (`PGRST116`…), ou code Auth. */
  code?: string | null;
  details?: string | null;
  hint?: string | null;
  /** Statut HTTP, quand il est connu (Auth surtout). */
  status?: number | null;
  /** Nom de la classe d'erreur (`AuthApiError`, `AuthRetryableFetchError`, `TypeError`…). */
  name?: string | null;
}

export interface DbResponse<T> {
  data: T | null;
  error: DbError | null;
  count?: number | null;
}

/** Requête PostgREST chaînable ; `await` la résout en `DbResponse`. */
export interface DbQuery<T = unknown> extends PromiseLike<DbResponse<T>> {
  select(columns: string, options?: { count?: "exact"; head?: boolean }): DbQuery<T>;
  insert(values: Record<string, unknown> | Record<string, unknown>[]): DbQuery<T>;
  update(values: Record<string, unknown>): DbQuery<T>;
  /** Insertion ou mise à jour sur conflit (`onConflict` : colonnes de la contrainte unique), comme le Web. */
  upsert(values: Record<string, unknown>, options?: { onConflict?: string }): DbQuery<T>;
  /** Suppression, toujours filtrée ensuite (`eq`), comme le Web (retrait d'un produit, d'une production). */
  delete(): DbQuery<T>;
  eq(column: string, value: unknown): DbQuery<T>;
  neq(column: string, value: unknown): DbQuery<T>;
  is(column: string, value: null | boolean): DbQuery<T>;
  in(column: string, values: readonly unknown[]): DbQuery<T>;
  gte(column: string, value: unknown): DbQuery<T>;
  lte(column: string, value: unknown): DbQuery<T>;
  ilike(column: string, pattern: string): DbQuery<T>;
  /** Filtre OU PostgREST (`a.eq.1,b.ilike.%x%`) : les valeurs doivent être nettoyées avant (injection de filtre). */
  or(filters: string): DbQuery<T>;
  order(column: string, options?: { ascending?: boolean; nullsFirst?: boolean }): DbQuery<T>;
  range(from: number, to: number): DbQuery<T>;
  limit(count: number): DbQuery<T>;
  maybeSingle(): PromiseLike<DbResponse<T>>;
  single(): PromiseLike<DbResponse<T>>;
}

export interface AuthUserLike {
  id: string;
  email?: string | null;
  user_metadata?: Record<string, unknown> | null;
  /** Vide quand l'adresse appartient déjà à un compte confirmé (protection contre l'énumération). */
  identities?: unknown[] | null;
}

export interface AuthSessionLike {
  user: AuthUserLike;
}

export type AuthChangeEvent =
  | "INITIAL_SESSION"
  | "SIGNED_IN"
  | "SIGNED_OUT"
  | "TOKEN_REFRESHED"
  | "USER_UPDATED"
  | "PASSWORD_RECOVERY";

export interface AuthClientLike {
  getSession(): Promise<{ data: { session: AuthSessionLike | null }; error: DbError | null }>;
  getUser(): Promise<{ data: { user: AuthUserLike | null }; error: DbError | null }>;
  signInWithPassword(credentials: {
    email: string;
    password: string;
  }): Promise<{ data: { user: AuthUserLike | null; session: AuthSessionLike | null }; error: DbError | null }>;
  signUp(credentials: {
    email: string;
    password: string;
    options?: { emailRedirectTo?: string; data?: Record<string, unknown> };
  }): Promise<{ data: { user: AuthUserLike | null; session: AuthSessionLike | null }; error: DbError | null }>;
  resetPasswordForEmail(email: string, options?: { redirectTo?: string }): Promise<{ error: DbError | null }>;
  /** Renvoi de l'e-mail de confirmation d'une inscription (même appel que le Web). */
  resend(params: { type: "signup"; email: string; options?: { emailRedirectTo?: string } }): Promise<{ error: DbError | null }>;
  signOut(options?: { scope?: "global" | "local" | "others" }): Promise<{ error: DbError | null }>;
  /** Changement du mot de passe de la session en cours (avec `nonce` : code de réauthentification). */
  updateUser(attributes: { password: string; nonce?: string }): Promise<{ data: { user: AuthUserLike | null }; error: DbError | null }>;
  /** Envoi du code de réauthentification par e-mail (compte sans mot de passe, ex. Google). */
  reauthenticate(): Promise<{ error: DbError | null }>;
  onAuthStateChange(callback: (event: AuthChangeEvent, session: AuthSessionLike | null) => void): {
    data: { subscription: { unsubscribe(): void } };
  };
  startAutoRefresh(): Promise<void>;
  stopAutoRefresh(): Promise<void>;
}

/** Options d'envoi d'un fichier (sous-ensemble de supabase-js Storage). */
export interface StorageUploadOptions {
  contentType: string;
  cacheControl?: string;
  upsert: boolean;
}

/** Compartiment de Storage (sous-ensemble de supabase-js : envoi et adresse publique). */
export interface StorageBucketLike {
  upload(path: string, body: ArrayBuffer | Uint8Array, options: StorageUploadOptions): Promise<{ data: { path: string } | null; error: DbError | null }>;
  /** Calcul local de l'adresse publique : aucun appel réseau. */
  getPublicUrl(path: string): { data: { publicUrl: string } };
}

/** Storage (photos des produits, des productions et logo de la société, lot photos du 2026-12-19). */
export interface StorageClientLike {
  from(bucket: string): StorageBucketLike;
}

export interface DbClient {
  from(table: string): DbQuery;
  rpc(fn: string, args?: Record<string, unknown>): DbQuery;
  auth: AuthClientLike;
  storage: StorageClientLike;
}
