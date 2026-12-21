/**
 * Photos envoyées depuis le téléphone (produits, productions, logo de la société ; lot photos du
 * 2026-12-19, ADR-107). Règles copiées du Web (src/lib/actions/products.ts, productions.ts et
 * company.ts, FUN-20 / SEC-31) : JPEG, PNG ou WebP seulement, 5 Mo au plus, type confronté à la
 * signature binaire du fichier, extension dérivée du type reconnu, jamais du nom du fichier ;
 * chemin `{dossier}/{société}/{identifiant aléatoire}.{extension}` (MP-7a), exigé par la base (052).
 *
 * Écart assumé avec le Web : quand le téléphone ne déclare aucun type (certains Android), le type
 * reconnu par la signature fait foi ; un type déclaré différent de la signature reste refusé.
 * Module sans dépendance native : testé sous Node (tests/photos.test.mjs).
 */

/** Fichier choisi sur le téléphone : aperçu (uri), contenu et type déclaré par le sélecteur. */
export interface PhotoFile {
  uri: string;
  bytes: Uint8Array;
  mimeType: string | null;
}

export const MAX_IMAGE_BYTES = 5 * 1024 * 1024;

export const IMAGE_MIME_EXTENSIONS: Readonly<Record<string, string>> = Object.freeze({
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
});

/** Dossiers du compartiment `public-assets`, comme sur le Web. */
export type PhotoFolder = "company-products" | "productions" | "logos";

export const PHOTO_MESSAGES = {
  unsupported: "Format d'image non supporté (utilisez JPG, PNG ou WebP).",
  invalid: "Le fichier transmis n'est pas une image JPG, PNG ou WebP valide.",
  logoUnsupported: "Format de logo non supporté (utilisez JPG, PNG ou WebP).",
  logoTooLarge: "Le logo ne doit pas dépasser 5 Mo.",
  customPhotoTooLarge: "La photo personnalisée ne doit pas dépasser 5 Mo.",
  productImageTooLarge: "L'image du produit ne doit pas dépasser 5 Mo.",
  productionPhotoTooLarge: "La photo de la production ne doit pas dépasser 5 Mo.",
  productionPhotoEditTooLarge: "La photo ne doit pas dépasser 5 Mo.",
  uploadFailed: "Le téléchargement de la photo a échoué. Vérifiez le format (JPG, PNG, WebP) et la taille du fichier.",
  productionUploadFailed:
    "Le téléchargement de la photo a échoué. Vérifiez le format (JPG, PNG, WebP) et la taille du fichier (max. 5 Mo).",
  customProductUploadFailed:
    "Le téléchargement de l'image du produit a échoué. Le produit n'a pas été enregistré. Vérifiez le format (JPG, PNG, WebP) et la taille du fichier (max. 5 Mo), puis réessayez.",
  logoUploadFailed: "Le téléchargement du logo a échoué. Vérifiez le format et la taille du fichier (JPG, PNG, WebP ≤ 5 Mo).",
  /** Propre au mobile : la galerie ou l'appareil photo n'a pas pu s'ouvrir. */
  pickFailed: "Impossible d'ouvrir les photos du téléphone. Veuillez réessayer.",
} as const;

/** Signature binaire → type (copie de detectImageMime du Web). */
export function detectImageMime(bytes: Uint8Array): string | null {
  if (bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
    return "image/jpeg";
  }
  if (
    bytes.length >= 8 &&
    bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47 &&
    bytes[4] === 0x0d && bytes[5] === 0x0a && bytes[6] === 0x1a && bytes[7] === 0x0a
  ) {
    return "image/png";
  }
  if (
    bytes.length >= 12 &&
    bytes[0] === 0x52 && bytes[1] === 0x49 && bytes[2] === 0x46 && bytes[3] === 0x46 &&
    bytes[8] === 0x57 && bytes[9] === 0x45 && bytes[10] === 0x42 && bytes[11] === 0x50
  ) {
    return "image/webp";
  }
  return null;
}

/** Type déclaré normalisé (minuscules ; « image/jpg » non standard → « image/jpeg ») ou null. */
function declaredType(mimeType: string | null): string | null {
  const t = (mimeType ?? "").trim().toLowerCase();
  if (!t) return null;
  return t === "image/jpg" ? "image/jpeg" : t;
}

export type PhotoCheck = { ok: true; ext: string; contentType: string } | { ok: false; error: string };

/**
 * Contrôle d'une photo (validateImageUpload du Web) : taille, type déclaré admis, signature
 * conforme. `sizeMessage` : message du formulaire concerné. Pour le logo, messages du logo.
 */
export function checkPhoto(photo: PhotoFile, sizeMessage: string, kind: "image" | "logo" = "image"): PhotoCheck {
  if (photo.bytes.byteLength > MAX_IMAGE_BYTES) return { ok: false, error: sizeMessage };
  const declared = declaredType(photo.mimeType);
  if (declared && !IMAGE_MIME_EXTENSIONS[declared]) {
    return { ok: false, error: kind === "logo" ? PHOTO_MESSAGES.logoUnsupported : PHOTO_MESSAGES.unsupported };
  }
  const detected = detectImageMime(photo.bytes.subarray(0, 12));
  const ext = detected ? IMAGE_MIME_EXTENSIONS[detected] : undefined;
  if (!detected || !ext || (declared && detected !== declared)) return { ok: false, error: PHOTO_MESSAGES.invalid };
  return { ok: true, ext, contentType: detected };
}

/** Identifiant aléatoire au format UUID v4, à partir de 16 octets d'aléa (source native fournie). */
export function uuidV4FromBytes(random: Uint8Array): string {
  if (random.byteLength < 16) throw new Error("Aléa insuffisant pour un identifiant");
  const b = Array.from(random.subarray(0, 16));
  b[6] = ((b[6] ?? 0) & 0x0f) | 0x40;
  b[8] = ((b[8] ?? 0) & 0x3f) | 0x80;
  const hex = b.map((x) => x.toString(16).padStart(2, "0")).join("");
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}

/** Chemin de rangement (MP-7a) : `{dossier}/{société}/{uuid}.{extension}`. */
export function photoPath(folder: PhotoFolder, companyId: string, uuid: string, ext: string): string {
  return `${folder}/${companyId}/${uuid}.${ext}`;
}

const B64 = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";

/** Décodage base64 (contenu renvoyé par le sélecteur d'images), sans dépendance. Null si invalide. */
export function base64ToBytes(base64: string): Uint8Array | null {
  const clean = base64.replace(/^data:[^,]*,/, "").replace(/\s+/g, "");
  if (clean.length % 4 === 1 || /[^A-Za-z0-9+/=]/.test(clean)) return null;
  const body = clean.replace(/=+$/, "");
  if (body.includes("=")) return null;
  const out = new Uint8Array(Math.floor((body.length * 3) / 4));
  let buffer = 0;
  let bits = 0;
  let index = 0;
  for (const char of body) {
    buffer = (buffer << 6) | B64.indexOf(char);
    bits += 6;
    if (bits >= 8) {
      bits -= 8;
      out[index++] = (buffer >> bits) & 0xff;
    }
  }
  return out.subarray(0, index);
}
