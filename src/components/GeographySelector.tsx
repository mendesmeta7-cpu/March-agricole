"use client";

import { useEffect, useState } from "react";
import { fetchCountries, fetchProvinces, fetchCities, Country, Province, City } from "@/lib/queries/geography";
import { Select } from "@/components/ui/Select";
import { COUNTRY_PLACEHOLDER, PROVINCE_PLACEHOLDER } from "@/lib/utils/territorySelection";

interface GeographySelectorProps {
  required?: boolean;
  defaultProvinceName?: string;
  showCityInput?: boolean;
}

/**
 * Pays → Province → Ville de l'onboarding. Mission A5 (BR-GEO-04) : état initial neutre, aucun
 * pays (plus de « COD ») ni aucune province (plus de la première de la liste) présélectionnés ;
 * l'utilisateur choisit explicitement, et le formulaire comme le serveur refusent l'envoi sans choix.
 */
export default function GeographySelector({
  required = true,
  showCityInput = true,
}: GeographySelectorProps) {
  const [countries, setCountries] = useState<Country[]>([]);
  const [provinces, setProvinces] = useState<Province[]>([]);
  const [cities, setCities] = useState<City[]>([]);

  const [selectedCountryId, setSelectedCountryId] = useState<string>("");
  const [selectedProvinceId, setSelectedProvinceId] = useState<string>("");
  const [selectedCity, setSelectedCity] = useState<string>("");

  const [loadingCountries, setLoadingCountries] = useState(true);
  const [loadingProvinces, setLoadingProvinces] = useState(false);

  // Charger les pays réels au montage
  useEffect(() => {
    async function loadCountries() {
      setLoadingCountries(true);
      const data = await fetchCountries();
      setCountries(data);
      setLoadingCountries(false);
    }
    loadCountries();
  }, []);

  // Charger les provinces réelles lors de la sélection du pays
  useEffect(() => {
    if (!selectedCountryId) {
      setProvinces([]);
      setSelectedProvinceId("");
      return;
    }
    async function loadProvinces() {
      setLoadingProvinces(true);
      const data = await fetchProvinces(selectedCountryId);
      setProvinces(data);
      setSelectedProvinceId("");
      setLoadingProvinces(false);
    }
    loadProvinces();
  }, [selectedCountryId]);

  // Charger les villes pour la province sélectionnée
  useEffect(() => {
    if (!selectedProvinceId) {
      setCities([]);
      return;
    }
    async function loadCities() {
      const data = await fetchCities(selectedProvinceId);
      setCities(data);
    }
    loadCities();
  }, [selectedProvinceId]);

  return (
    <div className="space-y-4">
      {/* Sélecteur de Pays */}
      <div>
        <label className="block text-xs sm:text-sm font-medium text-forest-900 mb-1">
          Pays {required && <span className="text-red-500">*</span>}
        </label>
        {loadingCountries ? (
          <div className="h-11 w-full animate-pulse bg-gray-100 rounded-xl border border-gray-200" />
        ) : (
          <Select
            name="countryId"
            value={selectedCountryId}
            onChange={(e) => setSelectedCountryId(e.target.value)}
            required={required}
            placeholder={COUNTRY_PLACEHOLDER}
            options={countries.map((country) => ({
              value: country.id,
              label: `${country.name} (${country.code})`,
            }))}
            searchable={countries.length > 5}
            searchPlaceholder="Rechercher un pays..."
          />
        )}
      </div>

      {/* Sélecteur de Province */}
      <div>
        <label className="block text-xs sm:text-sm font-medium text-forest-900 mb-1">
          Province / Région {required && <span className="text-red-500">*</span>}
        </label>
        {loadingProvinces ? (
          <div className="h-11 w-full animate-pulse bg-gray-100 rounded-xl border border-gray-200" />
        ) : (
          <Select
            name="provinceId"
            value={selectedProvinceId}
            onChange={(e) => setSelectedProvinceId(e.target.value)}
            required={required}
            disabled={provinces.length === 0}
            placeholder={
              selectedCountryId && provinces.length === 0
                ? "Aucune province disponible"
                : PROVINCE_PLACEHOLDER
            }
            options={provinces.map((prov) => ({
              value: prov.id,
              label: `${prov.name} (${prov.code})`,
            }))}
            searchable={provinces.length > 5}
            searchPlaceholder="Rechercher une province..."
          />
        )}
      </div>

      {/* Ville */}
      {showCityInput && (
        <div>
          <label className="block text-xs sm:text-sm font-medium text-forest-900 mb-1">
            Ville / Territoire
          </label>
          {cities.length > 0 ? (
            <Select
              name="city"
              value={selectedCity}
              onChange={(e) => setSelectedCity(e.target.value)}
              placeholder="Sélectionnez une ville..."
              options={[
                { value: "", label: "Sélectionnez une ville..." },
                ...cities.map((city) => ({
                  value: city.name,
                  label: city.name,
                })),
              ]}
            />
          ) : (
            <input
              type="text"
              name="city"
              placeholder="Ex: Tshikapa, Kananga, Matadi..."
              className="w-full px-3.5 py-2.5 rounded-xl border border-gray-300 bg-white text-gray-900 placeholder:text-gray-400 focus:ring-2 focus:ring-forest-600 focus:border-transparent transition-all outline-none min-h-[44px] text-sm"
            />
          )}
        </div>
      )}
    </div>
  );
}
