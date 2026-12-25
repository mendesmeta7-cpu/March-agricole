/**
 * Barrière 3 (écriture et lecture) — contrôle de la destination de CHAQUE requête (P6.2).
 *
 * Dernier point avant le réseau : le client Supabase reçoit ce `fetch` à la place de celui du
 * téléphone. Une requête vers une autre adresse que le projet de l'application est rejetée sans être
 * envoyée, quelle que soit la couche qui l'a formée. S'ajoute au verrou des écritures (writeGate.ts),
 * qui décide, lui, quelles écritures sont ouvertes.
 */
export const DESTINATION_REFUSED = "Requête refusée : destination étrangère à cette application.";

function requestAddress(input: unknown): string {
  if (typeof input === "string") return input;
  if (input !== null && typeof input === "object") {
    const { href, url } = input as { href?: unknown; url?: unknown };
    if (typeof href === "string") return href; // URL
    if (typeof url === "string") return url; // Request
  }
  return "";
}

/** @param origin adresse admise, sans « / » final (AppIdentity.supabaseOrigin). */
export function createDestinationGuardedFetch(origin: string, base?: typeof fetch): typeof fetch {
  const send: typeof fetch = base ?? ((input, init) => fetch(input, init));
  return (input, init) => {
    // Le « / » exigé après l'adresse écarte « https://projet.supabase.co.autre » et « …co@autre ».
    if (!origin || !requestAddress(input).startsWith(`${origin}/`)) return Promise.reject(new Error(DESTINATION_REFUSED));
    return send(input, init);
  };
}
