"use client";

import { useState } from "react";
import { MonitorSmartphone } from "lucide-react";
import { logoutAllDevicesAction } from "@/lib/actions/auth";
import { ConfirmDialog } from "@/components/ui/Dialog";
import Button from "@/components/ui/Button";

/**
 * « Fermer toutes les sessions » (mission de finalisation du Web, 2026-12-18, ADR-105).
 * La déconnexion normale ne ferme que cet appareil ; cette action distincte ferme toutes les
 * sessions du compte (navigateurs et application mobile), y compris celle-ci.
 */
export default function SignOutEverywhereCard() {
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [isClosing, setIsClosing] = useState(false);

  const handleConfirm = async () => {
    setIsClosing(true);
    try {
      if (typeof window !== "undefined") {
        window.localStorage.clear();
        window.sessionStorage.clear();
      }
      await logoutAllDevicesAction();
    } catch {
      // Redirection Next.js levée par l'action
    } finally {
      if (typeof window !== "undefined") {
        window.location.href = "/login?sessions=closed";
      }
    }
  };

  return (
    <>
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 rounded-2xl bg-white border border-gray-200">
        <div className="space-y-0.5">
          <h3 className="text-sm font-bold text-gray-900 flex items-center gap-2">
            <MonitorSmartphone className="w-4 h-4 text-forest-700" aria-hidden="true" />
            Fermer toutes les sessions
          </h3>
          <p className="text-xs text-gray-500">
            Déconnecte ce compte de tous les appareils : navigateurs et application mobile.
          </p>
        </div>

        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => setIsDialogOpen(true)}
          disabled={isClosing}
          className="w-full sm:w-auto"
        >
          Tout fermer
        </Button>
      </div>

      <ConfirmDialog
        isOpen={isDialogOpen}
        onClose={() => setIsDialogOpen(false)}
        onConfirm={handleConfirm}
        title="Fermer toutes les sessions"
        description="Toutes les sessions de ce compte seront fermées, sur cet appareil comme sur les autres (navigateurs et application mobile). Il faudra vous reconnecter partout."
        confirmText="Oui, tout fermer"
        cancelText="Annuler"
        variant="warning"
        isLoading={isClosing}
      />
    </>
  );
}
