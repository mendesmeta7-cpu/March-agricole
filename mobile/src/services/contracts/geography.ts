import type { City, Country, Province } from "@/domain/geography";
import type { Result } from "./result";

/** Référentiel géographique lu dans la base (tables countries, provinces, cities ; BR-GEO-01 à 03). */
export interface GeographyService {
  listCountries(): Promise<Result<Country[]>>;
  listProvinces(countryId: string): Promise<Result<Province[]>>;
  listCities(provinceId: string): Promise<Result<City[]>>;
}
