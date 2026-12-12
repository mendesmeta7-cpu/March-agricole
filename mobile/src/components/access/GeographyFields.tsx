import { useCallback, useEffect, useRef, useState } from "react";
import { StyleSheet, View } from "react-native";

import { AppText, SelectField, Skeleton, StatusNotice, TextField } from "@/components/ui";
import { type City, type Country, type Province } from "@/domain/geography";
import { COUNTRY_PLACEHOLDER, PROVINCE_PLACEHOLDER } from "@/domain/territorySelection";
import { services, type ServiceError } from "@/services";
import { spacing } from "@/theme";

export interface GeographyValue {
  countryId: string;
  provinceId: string;
  city: string;
}

export interface GeographyFieldsProps {
  value: GeographyValue;
  onChange: (value: GeographyValue) => void;
  disabled?: boolean;
}

type Load<T> = { status: "loading" } | { status: "error"; error: ServiceError } | { status: "ready"; data: T[] };

/**
 * Pays → Province / Région → Ville, comme GeographySelector du Web (BR-GEO-01 à 03, BR-RES-01).
 * Les listes viennent toujours du service : aucune valeur n'est écrite dans l'application. Une liste
 * non lue est signalée comme indisponible, jamais présentée comme vide (ADR-049, ADR-054).
 * Mission A5 (BR-GEO-04) : état initial neutre, ni pays ni province présélectionnés.
 */
export function GeographyFields({ value, onChange, disabled }: GeographyFieldsProps) {
  const [countries, setCountries] = useState<Load<Country>>({ status: "loading" });
  const [provinces, setProvinces] = useState<Load<Province> | null>(null);
  const [cities, setCities] = useState<Load<City> | null>(null);

  // Valeur courante, lue par les chargements asynchrones sans les relancer.
  const valueRef = useRef(value);
  valueRef.current = value;

  const loadCountries = useCallback(async () => {
    setCountries({ status: "loading" });
    const result = await services.geography.listCountries();
    if (!result.ok) {
      setCountries({ status: "error", error: result.error });
      return;
    }
    setCountries({ status: "ready", data: result.data });
  }, []);

  const loadProvinces = useCallback(async (countryId: string) => {
    setProvinces({ status: "loading" });
    const result = await services.geography.listProvinces(countryId);
    if (valueRef.current.countryId !== countryId) return; // pays changé entre-temps
    if (!result.ok) {
      setProvinces({ status: "error", error: result.error });
      return;
    }
    setProvinces({ status: "ready", data: result.data });
  }, []);

  const loadCities = useCallback(async (provinceId: string) => {
    setCities({ status: "loading" });
    const result = await services.geography.listCities(provinceId);
    if (valueRef.current.provinceId !== provinceId) return; // province changée entre-temps
    setCities(result.ok ? { status: "ready", data: result.data } : { status: "error", error: result.error });
  }, []);

  useEffect(() => {
    void loadCountries();
  }, [loadCountries]);

  useEffect(() => {
    if (!value.countryId) {
      setProvinces(null);
      return;
    }
    void loadProvinces(value.countryId);
  }, [value.countryId, loadProvinces]);

  useEffect(() => {
    if (!value.provinceId) {
      setCities(null);
      return;
    }
    void loadCities(value.provinceId);
  }, [value.provinceId, loadCities]);

  if (countries.status === "loading") return <FieldSkeletons labels={["Pays", "Province / Région", "Ville / Territoire"]} />;
  if (countries.status === "error") {
    return (
      <StatusNotice
        variant={countries.error.code === "NOT_CONNECTED" ? "notConnected" : "error"}
        title="Territoire indisponible"
        description={
          countries.error.code === "NOT_CONNECTED"
            ? countries.error.message
            : "La liste des pays n'a pas pu être chargée. Vérifiez votre connexion puis réessayez."
        }
        onRetry={() => void loadCountries()}
      />
    );
  }

  const provinceList = provinces?.status === "ready" ? provinces.data : [];
  const cityList = cities?.status === "ready" ? cities.data : [];

  return (
    <View style={styles.wrapper}>
      <SelectField
        label="Pays"
        required
        options={countries.data.map((c) => ({ value: c.id, label: `${c.name} (${c.code})` }))}
        value={value.countryId}
        onChange={(countryId) => onChange({ countryId, provinceId: "", city: "" })}
        disabled={disabled}
        placeholder={countries.data.length === 0 ? "Aucun pays disponible" : COUNTRY_PLACEHOLDER}
        searchable={countries.data.length > 5}
        searchPlaceholder="Rechercher un pays..."
      />

      {provinces?.status === "loading" || (provinces === null && value.countryId) ? (
        <FieldSkeletons labels={["Province / Région"]} />
      ) : provinces?.status === "error" ? (
        <StatusNotice
          variant={provinces.error.code === "NOT_CONNECTED" ? "notConnected" : "error"}
          title="Provinces indisponibles"
          description={
            provinces.error.code === "NOT_CONNECTED"
              ? provinces.error.message
              : "La liste des provinces n'a pas pu être chargée. Vérifiez votre connexion puis réessayez."
          }
          onRetry={() => void loadProvinces(value.countryId)}
        />
      ) : (
        <SelectField
          label="Province / Région"
          required
          options={provinceList.map((p) => ({ value: p.id, label: `${p.name} (${p.code})` }))}
          value={value.provinceId}
          onChange={(provinceId) => onChange({ ...value, provinceId, city: "" })}
          disabled={disabled || provinceList.length === 0}
          placeholder={provinceList.length === 0 ? "Aucune province disponible" : PROVINCE_PLACEHOLDER}
          searchable={provinceList.length > 5}
          searchPlaceholder="Rechercher une province..."
        />
      )}

      {cityList.length > 0 ? (
        <SelectField
          label="Ville / Territoire"
          options={[
            { value: "", label: "Sélectionnez une ville..." },
            ...cityList.map((c) => ({ value: c.name, label: c.name })),
          ]}
          value={value.city}
          onChange={(city) => onChange({ ...value, city })}
          disabled={disabled}
          placeholder="Sélectionnez une ville..."
          searchable={cityList.length > 5}
        />
      ) : (
        // Pas de liste de villes pour cette province : saisie libre, comme sur le Web (BR-RES-01).
        <TextField
          label="Ville / Territoire"
          value={value.city}
          onChangeText={(city) => onChange({ ...value, city })}
          placeholder="Ex: Tshikapa, Kananga, Matadi..."
          helper={cities?.status === "error" ? "Liste des villes indisponible : saisissez la ville." : undefined}
          autoComplete="off"
          editable={!disabled}
        />
      )}
    </View>
  );
}

function FieldSkeletons({ labels }: { labels: readonly string[] }) {
  return (
    <View style={styles.wrapper} accessible accessibilityLabel="Chargement du territoire">
      {labels.map((label) => (
        <View key={label} style={styles.skeleton}>
          <AppText variant="label" tone="secondary">
            {label}
          </AppText>
          <Skeleton height={48} />
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: { gap: spacing.lg },
  skeleton: { gap: spacing.xs + 2 },
});
