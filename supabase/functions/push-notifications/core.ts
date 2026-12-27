/**
 * Notifications sur le téléphone — cœur de la fonction Edge « push-notifications » (ADR-110).
 * ⚠️ NON DÉPLOYÉE : déploiement sur Radiza Essai seulement, après l'accord du propriétaire et la
 * migration 055 (docs/mobile-notifications-android.md).
 *
 * Appelée par la base (déclencheur et tâche de la 055), jamais par un téléphone :
 * - `{ "notification_ids": [...] }` : la base réserve les envois, puis Expo les reçoit ;
 * - `{ "receipts": true }`          : accusés des envois précédents ; jetons périmés supprimés.
 *
 * Garanties :
 * - les destinataires sont choisis par la base (`claim_push_deliveries`) ; l'appelant ne donne que des
 *   identifiants de notifications ;
 * - l'écran verrouillé ne montre ni montant, ni nom, ni produit : les textes sont fixes, écrits ici, et
 *   la base ne transmet ni le titre ni le message de la notification ;
 * - une notification ne part qu'une fois par téléphone (réservation unique en base) ;
 * - aucun secret n'est écrit dans ce fichier ni dans les journaux.
 *
 * Sans dépendance : `fetch` seulement. Exécuté par Deno (index.ts) et par les tests Node
 * (tests/unit/pushNotifications.test.ts).
 */

export interface PushEnvironment {
  /** Adresse du projet Supabase. */
  supabaseUrl: string;
  /** Clé serveur fournie par Supabase à la fonction. */
  serverKey: string;
  /** Secret partagé avec la base (coffre `radiza_push_secret`). */
  sharedSecret: string;
  /** Jeton d'accès Expo, seulement si « enhanced security » est activée sur le projet Expo. */
  expoAccessToken: string | null;
}

const EXPO_SEND_URL = "https://exp.host/--/api/v2/push/send";
const EXPO_RECEIPTS_URL = "https://exp.host/--/api/v2/push/getReceipts";
/** Limites d'Expo : 100 messages par envoi, 1 000 accusés par demande. */
const MESSAGES_PER_REQUEST = 100;
/** Une notification d'il y a plus d'un jour se lit dans la page des notifications, pas en rafale. */
const TIME_TO_LIVE_SECONDS = 86_400;
const RETRY_DELAYS_MS = [1_000, 3_000];

/** Textes de l'écran verrouillé : aucun montant, aucun nom, aucune quantité, aucun produit. */
const TEXTS: Readonly<Record<string, { title: string; body: string }>> = Object.freeze({
  DEMANDE_REPONSE: { title: "Nouvelle proposition", body: "Une société a répondu à l'une de vos demandes." },
  DEMANDE_ACCEPTEE: { title: "Proposition acceptée", body: "Une proposition vient d'être acceptée." },
  DEMANDE_REFUSEE: { title: "Proposition refusée", body: "Une proposition vient d'être refusée." },
  DEMANDE_GENERALE_RECUE: { title: "Nouvelle demande du marché", body: "Un revendeur recherche un produit que vous proposez." },
  DEMANDE_PRODUCTION_RECUE: { title: "Nouvelle demande ciblée", body: "Un revendeur s'intéresse à l'une de vos productions." },
  CAMPAGNE_OUVERTE: { title: "Campagne ouverte", body: "Une campagne répond à l'une de vos demandes." },
  COMMANDE_CREEE: { title: "Nouvelle commande", body: "Une commande vient d'être enregistrée." },
  COMMANDE_LIVREE: { title: "Commande livrée", body: "La livraison de l'une de vos commandes est confirmée." },
  DATE_ARRIVEE_MODIFIEE: { title: "Date d'arrivée modifiée", body: "La date d'arrivée de l'une de vos commandes a changé." },
  DESTINATION_FERMEE: { title: "Offre fermée", body: "Une offre ferme aux commandes. Votre commande reste valide." },
});
const DEFAULT_TEXT = { title: "Radiza", body: "Vous avez une nouvelle notification." } as const;

export function lockScreenText(type: string): { title: string; body: string } {
  return TEXTS[type] ?? DEFAULT_TEXT;
}

/** Envoi réservé par `claim_push_deliveries`. */
export interface ClaimedDelivery {
  delivery_id: string;
  expo_token: string;
  channel_id: string;
  notification_id: string;
  notification_type: string;
  related_entity_type: string | null;
  related_entity_id: string | null;
  action_url: string | null;
}

interface PushResult {
  delivery_id: string;
  status: "sent" | "accepted" | "failed";
  ticket_id: string | null;
  error: string | null;
}

export function toExpoMessage(delivery: ClaimedDelivery) {
  return {
    to: delivery.expo_token,
    ...lockScreenText(delivery.notification_type),
    channelId: delivery.channel_id,
    priority: "high",
    ttl: TIME_TO_LIVE_SECONDS,
    // Même notification reçue deux fois : elle se remplace au lieu de s'ajouter.
    tag: delivery.notification_id,
    // Lu par l'application pour ouvrir la bonne page (mobile/src/domain/push.ts).
    data: {
      notificationId: delivery.notification_id,
      type: delivery.notification_type,
      relatedEntityType: delivery.related_entity_type,
      relatedEntityId: delivery.related_entity_id,
      actionUrl: delivery.action_url,
    },
  };
}

type Fetch = (input: string, init?: RequestInit) => Promise<Response>;
type Wait = (milliseconds: number) => Promise<void>;

const wait: Wait = (milliseconds) => new Promise((resolve) => setTimeout(resolve, milliseconds));

/** Comparaison en temps constant : la durée ne révèle rien du secret. */
export async function sameSecret(received: string, expected: string): Promise<boolean> {
  if (!expected) return false;
  const encoder = new TextEncoder();
  const [a, b] = await Promise.all(
    [received, expected].map(async (value) => new Uint8Array(await crypto.subtle.digest("SHA-256", encoder.encode(value))))
  );
  if (!a || !b) return false;
  let difference = 0;
  for (let i = 0; i < a.length; i += 1) difference |= (a[i] ?? 0) ^ (b[i] ?? 0);
  return difference === 0;
}

/** Clé serveur : nouvelle clé secrète du projet si elle existe, sinon ancienne clé `service_role`. */
export function readEnvironment(read: (name: string) => string | undefined): PushEnvironment | null {
  let secretKey = "";
  try {
    const keys: unknown = JSON.parse(read("SUPABASE_SECRET_KEYS") ?? "null");
    if (keys && typeof keys === "object" && "default" in keys && typeof keys.default === "string") secretKey = keys.default;
  } catch {
    // Valeur illisible : l'ancienne clé prend le relais.
  }
  const supabaseUrl = (read("SUPABASE_URL") ?? "").replace(/\/$/, "");
  const serverKey = secretKey || (read("SUPABASE_SERVICE_ROLE_KEY") ?? "");
  const sharedSecret = read("RADIZA_PUSH_SECRET") ?? "";
  if (!supabaseUrl || !serverKey || !sharedSecret) return null;
  return { supabaseUrl, serverKey, sharedSecret, expoAccessToken: read("EXPO_ACCESS_TOKEN") || null };
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function answer(status: number, body: Record<string, unknown>): Response {
  return new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });
}

export function createPushHandler(environment: PushEnvironment | null, fetchFn: Fetch, waitFn: Wait = wait) {
  async function callDatabase<T>(name: string, args: Record<string, unknown>): Promise<T> {
    if (!environment) throw new Error("environnement absent");
    const headers: Record<string, string> = { "Content-Type": "application/json", apikey: environment.serverKey };
    // Une nouvelle clé (sb_secret_…) ne voyage que dans `apikey` ; l'ancienne est un jeton JWT.
    if (!environment.serverKey.startsWith("sb_")) headers.Authorization = `Bearer ${environment.serverKey}`;
    const response = await fetchFn(`${environment.supabaseUrl}/rest/v1/rpc/${name}`, {
      method: "POST",
      headers,
      body: JSON.stringify(args),
    });
    if (!response.ok) throw new Error(`${name} : réponse ${response.status}`);
    const text = await response.text();
    return (text ? JSON.parse(text) : null) as T;
  }

  /** Deux nouveaux essais espacés si Expo est saturé ou injoignable ; ensuite, l'envoi est noté en échec. */
  async function callExpo(url: string, payload: unknown): Promise<{ data: unknown } | { error: string }> {
    const headers: Record<string, string> = { "Content-Type": "application/json", Accept: "application/json" };
    if (environment?.expoAccessToken) headers.Authorization = `Bearer ${environment.expoAccessToken}`;
    let error = "ExpoUnreachable";
    for (let attempt = 0; attempt <= RETRY_DELAYS_MS.length; attempt += 1) {
      if (attempt > 0) await waitFn(RETRY_DELAYS_MS[attempt - 1] ?? 0);
      try {
        const response = await fetchFn(url, { method: "POST", headers, body: JSON.stringify(payload) });
        if (response.ok) return { data: ((await response.json()) as { data?: unknown }).data };
        error = `ExpoHttp${response.status}`;
        if (response.status !== 429 && response.status < 500) break;
      } catch {
        error = "ExpoUnreachable";
      }
    }
    return { error };
  }

  const record = (results: PushResult[]) =>
    results.length > 0 ? callDatabase<null>("record_push_results", { p_results: results }) : Promise.resolve(null);

  async function send(notificationIds: string[]) {
    const deliveries = (await callDatabase<ClaimedDelivery[] | null>("claim_push_deliveries", { p_notification_ids: notificationIds })) ?? [];
    let sent = 0;
    for (let start = 0; start < deliveries.length; start += MESSAGES_PER_REQUEST) {
      const batch = deliveries.slice(start, start + MESSAGES_PER_REQUEST);
      const outcome = await callExpo(EXPO_SEND_URL, batch.map(toExpoMessage));
      const tickets: unknown[] = "data" in outcome && Array.isArray(outcome.data) ? outcome.data : [];
      const results = batch.map((delivery, index): PushResult => {
        const ticket = tickets[index] as { status?: string; id?: string; details?: { error?: string } } | undefined;
        if (ticket?.status === "ok" && ticket.id) {
          return { delivery_id: delivery.delivery_id, status: "sent", ticket_id: ticket.id, error: null };
        }
        const error = "error" in outcome ? outcome.error : (ticket?.details?.error ?? "ExpoRefused");
        return { delivery_id: delivery.delivery_id, status: "failed", ticket_id: null, error };
      });
      sent += results.filter((result) => result.status === "sent").length;
      await record(results);
    }
    return { reserved: deliveries.length, sent };
  }

  async function readReceipts() {
    const pending = (await callDatabase<{ delivery_id: string; ticket_id: string }[] | null>("pending_push_receipts", {})) ?? [];
    if (pending.length === 0) return { checked: 0 };
    const outcome = await callExpo(EXPO_RECEIPTS_URL, { ids: pending.map((delivery) => delivery.ticket_id) });
    if ("error" in outcome || !outcome.data || typeof outcome.data !== "object") return { checked: 0 };
    const receipts = outcome.data as Record<string, { status?: string; details?: { error?: string } } | undefined>;
    const results = pending.flatMap((delivery): PushResult[] => {
      const receipt = receipts[delivery.ticket_id];
      if (!receipt) return []; // pas encore disponible : redemandé au passage suivant
      const accepted = receipt.status === "ok";
      return [{
        delivery_id: delivery.delivery_id,
        status: accepted ? "accepted" : "failed",
        ticket_id: null,
        error: accepted ? null : (receipt.details?.error ?? "ExpoRefused"),
      }];
    });
    await record(results);
    return { checked: results.length };
  }

  return async function handle(request: Request): Promise<Response> {
    if (request.method !== "POST") return answer(405, { error: "méthode refusée" });
    if (!environment) return answer(503, { error: "fonction non configurée" });
    if (!(await sameSecret(request.headers.get("x-radiza-push-secret") ?? "", environment.sharedSecret))) {
      return answer(401, { error: "appel refusé" });
    }
    let body: { notification_ids?: unknown; receipts?: unknown } | null;
    try {
      body = (await request.json()) as typeof body;
    } catch {
      return answer(400, { error: "demande illisible" });
    }
    try {
      if (body?.receipts === true) return answer(200, await readReceipts());
      const ids = Array.isArray(body?.notification_ids)
        ? body.notification_ids.filter((id): id is string => typeof id === "string" && UUID.test(id)).slice(0, 1_000)
        : [];
      if (ids.length === 0) return answer(400, { error: "aucune notification" });
      return answer(200, await send(ids));
    } catch (thrown) {
      // Journal technique : jamais de jeton, de clé, ni de contenu.
      console.error("push-notifications :", thrown instanceof Error ? thrown.message : "erreur inconnue");
      return answer(500, { error: "envoi interrompu" });
    }
  };
}
