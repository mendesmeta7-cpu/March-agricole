/**
 * Envoi d'une photo de la société dans le compartiment `public-assets` (lot photos du 2026-12-19,
 * ADR-107), comme les actions du Web : contrôle (domain/photo.ts), chemin `{dossier}/{société}/…`
 * (MP-7a, exigé par la base depuis la 052), envoi sans écrasement, adresse publique renvoyée.
 *
 * Comme sur le Web, l'envoi précède l'écriture en base ; si celle-ci échoue ensuite, le fichier
 * reste sans référence (même comportement que le Web, sans effet pour l'utilisateur).
 * Refus du verrou (G2) : NOT_CONNECTED ; réseau et session : leurs messages ; tout autre refus du
 * stockage : le message du formulaire, comme sur le Web.
 */
import { checkPhoto, photoPath, uuidV4FromBytes, type PhotoFile, type PhotoFolder } from "@/domain/photo";
import { fail, ok, type Result } from "../contracts";
import type { DbClient } from "./client";
import { fromThrown, toServiceError } from "./errors";

export const PHOTO_BUCKET = "public-assets";

export interface PhotoUploadRequest {
  folder: PhotoFolder;
  companyId: string;
  photo: PhotoFile;
  /** Message de taille du formulaire concerné (identique au Web). */
  sizeMessage: string;
  /** Message d'échec de l'envoi (identique au Web). */
  failMessage: string;
  kind?: "image" | "logo";
}

/** 16 octets d'aléa natif (expo-crypto posé par bootstrap.ts ; WebCrypto de Node dans les tests). */
function randomBytes16(): Uint8Array {
  const c = (globalThis as { crypto?: { getRandomValues?: (a: Uint8Array) => Uint8Array } }).crypto;
  if (typeof c?.getRandomValues !== "function") throw new Error("Aléa indisponible");
  return c.getRandomValues(new Uint8Array(16));
}

/** Contrôle puis envoie la photo ; renvoie son adresse publique. */
export async function uploadCompanyPhoto(db: DbClient, request: PhotoUploadRequest): Promise<Result<string>> {
  const check = checkPhoto(request.photo, request.sizeMessage, request.kind ?? "image");
  if (!check.ok) return fail("VALIDATION", check.error);
  try {
    const path = photoPath(request.folder, request.companyId, uuidV4FromBytes(randomBytes16()), check.ext);
    const bucket = db.storage.from(PHOTO_BUCKET);
    // ArrayBuffer exactement dimensionné : forme d'envoi recommandée sous React Native.
    const bytes = request.photo.bytes;
    const body = bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer;
    const { error } = await bucket.upload(path, body, { contentType: check.contentType, cacheControl: "3600", upsert: false });
    if (error) {
      const mapped = toServiceError(error, request.failMessage);
      if (mapped.code === "NOT_CONNECTED" || mapped.code === "NETWORK" || mapped.code === "UNAUTHENTICATED") {
        return fail(mapped.code, mapped.message);
      }
      return fail("VALIDATION", request.failMessage);
    }
    return ok(bucket.getPublicUrl(path).data.publicUrl);
  } catch (thrown) {
    const mapped = toServiceError(fromThrown(thrown), request.failMessage);
    return fail(mapped.code === "NETWORK" ? "NETWORK" : "UNKNOWN", mapped.code === "NETWORK" ? mapped.message : request.failMessage);
  }
}
