"use client";

import { useEffect, useId, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { RotateCcw, Search } from "lucide-react";
import Select from "@/components/ui/Select";
import { buildAdminListHref, type AdminFilterOption } from "./adminListHref";

interface AdminListFiltersBarProps {
  basePath: string;
  q: string;
  status: string | null;
  searchLabel: string;
  searchPlaceholder: string;
  statusLabel: string;
  statusOptions?: AdminFilterOption[];
  allStatusesLabel: string;
}

const SEARCH_DELAY_MS = 450;

/**
 * Lot UX 8 (ADM-02, ADR-106) : filtres directs comme dans les autres espaces — le statut s'applique
 * dès qu'il est choisi (composant Select commun), la recherche après une courte pause ou avec
 * Entrée. Les paramètres restent ?q=&status= et la liste revient à la page 1.
 */
export default function AdminListFiltersBar({
  basePath,
  q,
  status,
  searchLabel,
  searchPlaceholder,
  statusLabel,
  statusOptions,
  allStatusesLabel,
}: AdminListFiltersBarProps) {
  const router = useRouter();
  const searchId = useId();
  const statusLabelId = useId();
  const [query, setQuery] = useState(q);
  const [isPending, startTransition] = useTransition();
  const lastApplied = useRef(q);

  const apply = (nextQ: string, nextStatus: string | null) => {
    const trimmed = nextQ.trim();
    lastApplied.current = trimmed;
    startTransition(() => {
      router.push(buildAdminListHref(basePath, { q: trimmed, status: nextStatus, page: 1 }));
    });
  };

  // L'adresse fait foi : retour arrière du navigateur, lien de pagination ou de réinitialisation.
  useEffect(() => {
    lastApplied.current = q;
    setQuery(q);
  }, [q]);

  // Recherche appliquée après une pause de saisie (jamais à chaque frappe).
  useEffect(() => {
    if (query.trim() === lastApplied.current) return;
    const timer = window.setTimeout(() => apply(query, status), SEARCH_DELAY_MS);
    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [query]);

  const hasFilters = Boolean(q || status);

  return (
    <form
      role="search"
      aria-busy={isPending}
      onSubmit={(e) => {
        e.preventDefault();
        apply(query, status);
      }}
      className="bg-white p-4 sm:p-5 rounded-2xl border border-gray-200/90 shadow-2xs"
    >
      <div className="flex flex-col md:flex-row gap-3 md:items-end">
        <div className="flex-1 w-full">
          <label htmlFor={searchId} className="block text-xs font-semibold text-gray-600 mb-1">
            {searchLabel}
          </label>
          <div className="relative">
            <Search
              className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              id={searchId}
              type="search"
              name="q"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              maxLength={100}
              placeholder={searchPlaceholder}
              className="w-full pl-10 pr-4 py-2 rounded-xl border border-gray-300 text-sm focus:ring-2 focus:ring-forest-600 focus:border-transparent outline-none transition-all"
            />
          </div>
        </div>

        {statusOptions && statusOptions.length > 0 && (
          <div className="w-full md:w-60">
            <span id={statusLabelId} className="block text-xs font-semibold text-gray-600 mb-1">
              {statusLabel}
            </span>
            <Select
              aria-labelledby={statusLabelId}
              name="status"
              value={status ?? ""}
              onValueChange={(value) => apply(query, value || null)}
              options={[{ value: "", label: allStatusesLabel }, ...statusOptions]}
            />
          </div>
        )}

        {hasFilters && (
          <button
            type="button"
            onClick={() => {
              setQuery("");
              apply("", null);
            }}
            className="w-full md:w-auto px-4 py-2 rounded-xl border border-gray-300 text-gray-700 font-medium text-sm hover:bg-gray-50 transition-all inline-flex items-center justify-center gap-1.5"
          >
            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            Réinitialiser
          </button>
        )}
      </div>
    </form>
  );
}
