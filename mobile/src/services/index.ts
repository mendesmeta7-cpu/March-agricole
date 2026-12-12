/**
 * Point d'accès unique aux services. Les écrans passent par les hooks et ce module,
 * jamais par une implémentation directement : remplacer l'implémentation ne touche aucun écran.
 *
 * Sans configuration Supabase (cas du dépôt), tous les contrats restent « non connectés ». Avec une
 * configuration publique valide, les contrats autorisés passent sur Supabase (supabase/bootstrap.ts).
 */
import type { Services } from "./contracts";
import { createAppServices } from "./supabase/bootstrap";
import { createUnconnectedServices } from "./unconnected";

// Variables lues une à une : Expo n'intègre au paquet que `process.env.EXPO_PUBLIC_…` écrit en entier.
const app = createAppServices(
  {
    EXPO_PUBLIC_SUPABASE_URL: process.env.EXPO_PUBLIC_SUPABASE_URL,
    EXPO_PUBLIC_SUPABASE_ANON_KEY: process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY,
    EXPO_PUBLIC_WEB_URL: process.env.EXPO_PUBLIC_WEB_URL,
  },
  createUnconnectedServices()
);

export const services: Services = app.services;
/** État de la configuration Supabase lue au démarrage (`absent` dans le dépôt). */
export const supabaseConfigStatus = app.config;

export type { Services } from "./contracts";
export type { Result, ServerMessage, ServiceError, ServiceErrorCode } from "./contracts";
export type { SignInInput, SignUpInput, SignUpOutcome } from "./contracts";
export { NOT_CONNECTED_MESSAGE } from "./unconnected";
