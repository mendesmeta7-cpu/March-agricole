/**
 * Copie de getOptimizedCloudinaryUrl du Web (src/lib/cloudinaryUrl.ts) pour une adresse Cloudinary
 * complète : format et qualité automatiques, dimensions demandées. Toute autre adresse est rendue
 * telle quelle. Un identifiant Cloudinary brut l'est aussi : le nom du compte Cloudinary n'est pas
 * dans l'application (comme le Web sans variable de compte), le serveur fournit des adresses complètes.
 */
export interface ImageUrlOptions {
  width?: number;
  height?: number;
  crop?: "fill" | "limit" | "fit" | "thumb" | "scale";
}

export function optimizedImageUrl(urlOrPublicId: string | null | undefined, options?: ImageUrlOptions): string {
  if (!urlOrPublicId) return "";
  if (!urlOrPublicId.includes("res.cloudinary.com")) return urlOrPublicId;

  const parts = urlOrPublicId.split("/upload/");
  if (parts.length !== 2) return urlOrPublicId;

  const params: string[] = ["f_auto", "q_auto"];
  if (options?.width) params.push(`w_${options.width}`);
  if (options?.height) params.push(`h_${options.height}`);
  if (options?.crop) params.push(`c_${options.crop}`);
  return `${parts[0]}/upload/${params.join(",")}/${parts[1]}`;
}
