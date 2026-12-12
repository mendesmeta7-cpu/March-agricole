/**
 * `GeographyService` sur Supabase : mêmes lectures que src/lib/queries/geography.ts du Web
 * (pays actifs, provinces et villes triées par nom ; tables lisibles par tous, RLS). Une lecture en
 * panne renvoie une erreur, jamais une liste vide (ADR-049).
 */
import type { City, Country, Province } from "@/domain/geography";
import { ok, type GeographyService, type Result } from "../contracts";
import type { DbClient, DbQuery } from "./client";
import { failFrom, fromThrown } from "./errors";

type Row = Record<string, unknown>;

function str(row: Row, key: string): string | null {
  const v = row[key];
  return typeof v === "string" && v ? v : null;
}

/** Lignes complètes seulement : une ligne sans identifiant ou sans nom n'est pas affichée. */
function mapRows<T>(rows: unknown, map: (row: Row) => T | null): T[] {
  return (Array.isArray(rows) ? (rows as Row[]) : []).map(map).filter((x): x is T => x !== null);
}

async function list<T>(query: DbQuery, map: (row: Row) => T | null, fallback: string): Promise<Result<T[]>> {
  try {
    const { data, error } = await query;
    if (error) return failFrom(error, fallback);
    return ok(mapRows(data, map));
  } catch (thrown) {
    return failFrom(fromThrown(thrown), fallback);
  }
}

export function createSupabaseGeographyService(db: DbClient): GeographyService {
  return {
    listCountries: () =>
      list<Country>(
        db.from("countries").select("id, code, name").eq("is_active", true).order("name"),
        (r) => {
          const id = str(r, "id"), name = str(r, "name");
          return id && name ? { id, name, code: str(r, "code") ?? "" } : null;
        },
        "Impossible de charger la liste des pays."
      ),
    listProvinces: (countryId) =>
      list<Province>(
        db.from("provinces").select("id, country_id, code, name").eq("country_id", countryId).order("name"),
        (r) => {
          const id = str(r, "id"), name = str(r, "name");
          return id && name ? { id, name, countryId: str(r, "country_id") ?? countryId, code: str(r, "code") ?? "" } : null;
        },
        "Impossible de charger la liste des provinces."
      ),
    listCities: (provinceId) =>
      list<City>(
        db.from("cities").select("id, province_id, name").eq("province_id", provinceId).order("name"),
        (r) => {
          const id = str(r, "id"), name = str(r, "name");
          return id && name ? { id, name, provinceId: str(r, "province_id") ?? provinceId } : null;
        },
        "Impossible de charger la liste des villes."
      ),
  };
}
