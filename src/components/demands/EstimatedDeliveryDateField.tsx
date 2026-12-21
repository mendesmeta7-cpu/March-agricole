"use client";

import { CalendarClock } from "lucide-react";

interface EstimatedDeliveryDateFieldProps {
  value: string;
  onChange: (value: string) => void;
  /**
   * MP-1 / D-12 (Z1) : date du jour de la société dans le fuseau de sa province
   * (company_local_today). Null : fuseau non renseigné ou illisible → champ indisponible,
   * la proposition reste possible sans date.
   */
  companyToday: string | null;
  id?: string;
  disabled?: boolean;
}

/** Champ facultatif « date de livraison estimée » des formulaires de proposition. */
export default function EstimatedDeliveryDateField({
  value,
  onChange,
  companyToday,
  id = "estimated_delivery_date",
  disabled = false,
}: EstimatedDeliveryDateFieldProps) {
  const unavailable = !companyToday;
  return (
    <div className="space-y-1.5">
      <label htmlFor={id} className="font-semibold text-gray-700 flex items-center gap-1.5">
        <CalendarClock className="w-3.5 h-3.5 text-forest-700" aria-hidden="true" />
        Date de livraison estimée <span className="font-normal text-gray-500">(facultative)</span>
      </label>
      <input
        id={id}
        type="date"
        name="estimated_delivery_date"
        value={unavailable ? "" : value}
        min={companyToday ?? undefined}
        onChange={(e) => onChange(e.target.value)}
        disabled={disabled || unavailable}
        aria-describedby={`${id}-aide`}
        className="w-full px-3 py-2 rounded-xl border border-gray-200 text-gray-900 focus:ring-2 focus:ring-forest-600 disabled:bg-gray-50 disabled:text-gray-400"
      />
      <p id={`${id}-aide`} className="text-[11px] text-gray-500 leading-relaxed">
        {unavailable
          ? "Indisponible : le fuseau horaire de la province de votre société n'est pas renseigné ou n'a pas pu être lu. Vous pouvez envoyer la proposition sans date."
          : "À partir d'aujourd'hui, selon la date locale de votre société."}
      </p>
    </div>
  );
}
