// Double de test du client Supabase (lot 4.1) : enregistre chaque appel et rend les réponses
// préparées par le test. Aucun réseau. Les valeurs employées par les tests sont des valeurs d'essai
// (identifiants 00000000-…), jamais des données de l'application (Règle 2 : elles ne sortent pas
// des tests).

/** Réponses : { "profiles": [rep1, rep2…], "rpc:complete_user_onboarding": [rep] }, consommées dans l'ordre. */
export function fakeDb({ responses = {}, auth = {} } = {}) {
  const calls = [];
  const queues = Object.fromEntries(Object.entries(responses).map(([k, v]) => [k, [...v]]));
  const next = (key) => {
    const q = queues[key];
    if (!q || q.length === 0) throw new Error(`Aucune réponse préparée pour ${key}`);
    return q.shift();
  };

  function builder(key, first) {
    const ops = [first];
    calls.push({ key, ops });
    const self = {
      then(resolve, reject) {
        try {
          const r = next(key);
          if (r instanceof Error) throw r;
          return Promise.resolve(r).then(resolve, reject);
        } catch (e) {
          return Promise.reject(e).then(resolve, reject);
        }
      },
    };
    for (const name of ["select", "insert", "update", "upsert", "delete", "eq", "neq", "is", "in", "gte", "lte", "ilike", "or", "order", "range", "limit"]) {
      self[name] = (...args) => {
        ops.push([name, ...args]);
        return self;
      };
    }
    self.maybeSingle = () => {
      ops.push(["maybeSingle"]);
      return self;
    };
    self.single = () => {
      ops.push(["single"]);
      return self;
    };
    return self;
  }

  const authCalls = [];
  const listeners = [];
  const authApi = {
    getSession: async () => (authCalls.push(["getSession"]), auth.getSession ?? { data: { session: null }, error: null }),
    getUser: async () => (authCalls.push(["getUser"]), auth.getUser ?? { data: { user: null }, error: null }),
    signInWithPassword: async (c) => (authCalls.push(["signInWithPassword", c]), auth.signInWithPassword),
    signUp: async (c) => (authCalls.push(["signUp", c]), auth.signUp),
    resetPasswordForEmail: async (e, o) => {
      authCalls.push(["resetPasswordForEmail", e, o]);
      if (auth.resetPasswordForEmail instanceof Error) throw auth.resetPasswordForEmail;
      return auth.resetPasswordForEmail ?? { error: null };
    },
    resend: async (p) => (authCalls.push(["resend", p]), auth.resend ?? { error: null }),
    signOut: async (o) => (authCalls.push(["signOut", o]), auth.signOut ?? { error: null }),
    updateUser: async (attrs) => (authCalls.push(["updateUser", attrs]), auth.updateUser ?? { data: { user: null }, error: null }),
    reauthenticate: async () => (authCalls.push(["reauthenticate"]), auth.reauthenticate ?? { error: null }),
    onAuthStateChange: (cb) => {
      listeners.push(cb);
      return { data: { subscription: { unsubscribe: () => listeners.splice(listeners.indexOf(cb), 1) } } };
    },
    startAutoRefresh: async () => void authCalls.push(["startAutoRefresh"]),
    stopAutoRefresh: async () => void authCalls.push(["stopAutoRefresh"]),
  };

  // Storage : chaque envoi est enregistré (clé « storage:<compartiment> ») et consomme une réponse
  // préparée ; l'adresse publique est calculée localement, comme supabase-js.
  const storage = {
    from: (bucket) => ({
      upload: async (path, body, options) => {
        const key = `storage:${bucket}`;
        calls.push({ key, ops: [["upload", path, body?.byteLength ?? null, options]] });
        const r = next(key);
        if (r instanceof Error) throw r;
        return r;
      },
      getPublicUrl: (path) => ({ data: { publicUrl: `https://essai.invalid/storage/v1/object/public/${bucket}/${path}` } }),
    }),
  };

  return {
    client: {
      from: (table) => builder(table, ["from", table]),
      rpc: (fn, args) => builder(`rpc:${fn}`, ["rpc", fn, args]),
      auth: authApi,
      storage,
    },
    calls,
    authCalls,
    emit: (event, session = null) => listeners.slice().forEach((cb) => cb(event, session)),
    listenerCount: () => listeners.length,
  };
}

/** SecureStore en mémoire (forme d'expo-secure-store). */
export function memorySecureStore() {
  const map = new Map();
  return {
    map,
    getItemAsync: async (k) => (map.has(k) ? map.get(k) : null),
    setItemAsync: async (k, v) => void map.set(k, v),
    deleteItemAsync: async (k) => void map.delete(k),
  };
}

const b64url = (obj) => Buffer.from(JSON.stringify(obj)).toString("base64url");
/** Jeton factice au format JWT (non signé) pour éprouver le contrôle du rôle de la clé. */
export const fakeJwt = (payload) => `${b64url({ alg: "HS256", typ: "JWT" })}.${b64url(payload)}.signature-essai`;
