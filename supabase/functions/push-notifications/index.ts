/**
 * Fonction Edge « push-notifications » (Supabase, Deno). ⚠️ NON DÉPLOYÉE : voir core.ts.
 *
 * À déployer sans vérification de jeton utilisateur (`verify_jwt = false`) : l'appelant est la base, qui
 * s'annonce par le secret partagé `x-radiza-push-secret`, contrôlé dans core.ts.
 * Secrets à fournir : RADIZA_PUSH_SECRET (obligatoire), EXPO_ACCESS_TOKEN (facultatif).
 * SUPABASE_URL et les clés serveur sont fournies par Supabase.
 */
import { createPushHandler, readEnvironment } from "./core.ts";

/** Partie de Deno employée ici : aucune dépendance de types à installer dans le projet Web. */
declare const Deno: {
  env: { get(name: string): string | undefined };
  serve(handler: (request: Request) => Promise<Response>): unknown;
};

const handle = createPushHandler(
  readEnvironment((name) => Deno.env.get(name)),
  (input, init) => fetch(input, init)
);

Deno.serve((request) => handle(request));
