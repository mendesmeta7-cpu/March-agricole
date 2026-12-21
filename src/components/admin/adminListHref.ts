// Briques partagées des listes d'administration, utilisables côté serveur comme côté client
// (Lot UX 8, ADM-02 : les filtres directs sont un composant client).

export interface AdminFilterOption {
  value: string;
  label: string;
}

export function buildAdminListHref(
  basePath: string,
  params: { q?: string; status?: string | null; page?: number }
): string {
  const search = new URLSearchParams();
  if (params.q) search.set("q", params.q);
  if (params.status) search.set("status", params.status);
  if (params.page && params.page > 1) search.set("page", String(params.page));
  const query = search.toString();
  return query ? `${basePath}?${query}` : basePath;
}
