/**
 * Référentiel géographique (BR-GEO-01 à 03) : Pays → Province / Région → Ville.
 * Mêmes champs que src/lib/queries/geography.ts du Web. Les valeurs viennent toujours de la base
 * (tables countries, provinces, cities) : aucune liste n'est écrite dans l'application.
 */
export interface Country {
  id: string;
  code: string;
  name: string;
}

export interface Province {
  id: string;
  countryId: string;
  code: string;
  name: string;
}

export interface City {
  id: string;
  provinceId: string;
  name: string;
}
