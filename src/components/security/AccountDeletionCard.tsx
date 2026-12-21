"use client";

import { useEffect, useState, useTransition } from "react";
import { UserX } from "lucide-react";
import Button from "@/components/ui/Button";
import { ConfirmDialog } from "@/components/ui/Dialog";
import {
  cancelAccountDeletionRequestAction,
  getMyAccountDeletionStatusAction,
  requestAccountDeletionAction,
  type AccountDeletionStatus,
} from "@/lib/actions/accountDeletion";

const dateFormatter = new Intl.DateTimeFormat("fr-FR", { day: "numeric", month: "long", year: "numeric" });

/**
 * D-23 (ADR-106, 2026-12-18) : demande de suppression du compte, traitée par l'administration.
 * À la suppression, les données personnelles sont anonymisées et la connexion bloquée ;
 * l'historique commercial (commandes, livraisons, propositions) est conservé.
 */
export default function AccountDeletionCard() {
  const [status, setStatus] = useState<AccountDeletionStatus | null>(null);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [reason, setReason] = useState("");
  const [feedback, setFeedback] = useState<{ kind: "success" | "error"; text: string } | null>(null);
  const [isPending, startTransition] = useTransition();

  useEffect(() => {
    let cancelled = false;
    getMyAccountDeletionStatusAction()
      .then((s) => {
        if (!cancelled) setStatus(s);
      })
      .catch(() => {
        if (!cancelled) setStatus({ state: "unavailable" });
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const handleRequest = () => {
    setFeedback(null);
    startTransition(async () => {
      const res = await requestAccountDeletionAction(reason);
      if (res.error) {
        setFeedback({ kind: "error", text: res.error });
        return;
      }
      setIsDialogOpen(false);
      setReason("");
      setFeedback({ kind: "success", text: res.message ?? "Demande transmise." });
      setStatus(await getMyAccountDeletionStatusAction());
    });
  };

  const handleCancel = () => {
    setFeedback(null);
    startTransition(async () => {
      const res = await cancelAccountDeletionRequestAction();
      if (res.error) {
        setFeedback({ kind: "error", text: res.error });
        return;
      }
      setFeedback({ kind: "success", text: res.message ?? "Demande annulée." });
      setStatus(await getMyAccountDeletionStatusAction());
    });
  };

  return (
    <>
      <div className="p-4 rounded-2xl bg-white border border-rose-200 space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-0.5">
            <h3 className="text-sm font-bold text-gray-900 flex items-center gap-2">
              <UserX className="w-4 h-4 text-rose-700" aria-hidden="true" />
              Supprimer mon compte
            </h3>
            <p className="text-xs text-gray-500">
              La demande est traitée par l&apos;administration. Vos données personnelles seront anonymisées
              et la connexion bloquée ; l&apos;historique commercial (commandes, livraisons) est conservé.
            </p>
          </div>

          {status?.state === "pending" ? (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleCancel}
              disabled={isPending}
              className="w-full sm:w-auto"
            >
              {isPending ? "Annulation…" : "Annuler ma demande"}
            </Button>
          ) : (
            <Button
              type="button"
              variant="destructive"
              size="sm"
              onClick={() => {
                setFeedback(null);
                setIsDialogOpen(true);
              }}
              disabled={isPending || status === null || status.state === "unavailable"}
              className="w-full sm:w-auto"
            >
              Demander la suppression
            </Button>
          )}
        </div>

        {status === null && <p className="text-xs text-gray-400">Vérification de l&apos;état de votre compte…</p>}
        {status?.state === "pending" && (
          <p className="text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-xl px-3 py-2">
            Demande envoyée le {dateFormatter.format(new Date(status.requestedAt))}, en attente de traitement par
            l&apos;administration.
          </p>
        )}
        {status?.state === "unavailable" && (
          <p className="text-xs text-gray-600 bg-gray-50 border border-gray-200 rounded-xl px-3 py-2">
            L&apos;état de votre demande n&apos;a pas pu être vérifié. Réessayez plus tard ou contactez l&apos;administration.
          </p>
        )}
        {feedback && (
          <p
            role={feedback.kind === "error" ? "alert" : "status"}
            className={`text-xs rounded-xl px-3 py-2 border ${
              feedback.kind === "error"
                ? "text-rose-800 bg-rose-50 border-rose-200"
                : "text-emerald-800 bg-emerald-50 border-emerald-200"
            }`}
          >
            {feedback.text}
          </p>
        )}
      </div>

      <ConfirmDialog
        isOpen={isDialogOpen}
        onClose={() => {
          if (!isPending) setIsDialogOpen(false);
        }}
        onConfirm={handleRequest}
        title="Demander la suppression de votre compte ?"
        description="L'administration vérifiera qu'aucune commande n'est en cours, puis anonymisera vos données personnelles et bloquera la connexion. Vos commandes et livraisons passées restent conservées pour l'historique de vos partenaires. Vous pourrez annuler la demande tant qu'elle n'est pas traitée."
        confirmText="Envoyer la demande"
        cancelText="Annuler"
        variant="destructive"
        isLoading={isPending}
      >
        <label htmlFor="account-deletion-reason" className="block text-xs font-semibold text-gray-700 mt-3">
          Motif (facultatif)
        </label>
        <textarea
          id="account-deletion-reason"
          rows={3}
          maxLength={1000}
          value={reason}
          onChange={(e) => setReason(e.target.value)}
          className="mt-1 w-full px-3 py-2 rounded-xl border border-gray-200 text-sm text-gray-900 focus:ring-2 focus:ring-rose-600"
        />
      </ConfirmDialog>
    </>
  );
}
