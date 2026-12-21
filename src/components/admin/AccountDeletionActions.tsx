"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { UserX, XCircle } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { ConfirmDialog } from "@/components/ui/Dialog";
import { useToast } from "@/components/ui/Toast";
import { processAccountDeletionAction } from "@/lib/actions/accountDeletion";

interface AccountDeletionActionsProps {
  requestId: string;
  accountLabel: string;
}

/** D-23 : traitement (anonymisation et blocage) ou refus motivé d'une demande de suppression. */
export default function AccountDeletionActions({ requestId, accountLabel }: AccountDeletionActionsProps) {
  const router = useRouter();
  const { toast } = useToast();
  const [decision, setDecision] = useState<"process" | "reject" | null>(null);
  const [note, setNote] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const close = () => {
    if (isPending) return;
    setDecision(null);
    setNote("");
    setError(null);
  };

  const handleConfirm = () => {
    if (!decision) return;
    setError(null);
    startTransition(async () => {
      try {
        const res = await processAccountDeletionAction(requestId, decision, note);
        if (res.success) {
          toast.success(res.message || "Demande traitée.");
          setDecision(null);
          setNote("");
          router.refresh();
        } else {
          setError(res.error || "Le traitement de la demande a échoué.");
        }
      } catch {
        setError("Une erreur inattendue est survenue. Veuillez réessayer.");
      }
    });
  };

  return (
    <>
      <div className="flex flex-wrap items-center justify-end gap-1.5">
        <Button
          type="button"
          size="xs"
          variant="destructive"
          leftIcon={<UserX className="w-3.5 h-3.5" aria-hidden="true" />}
          disabled={isPending}
          onClick={() => setDecision("process")}
          aria-label={`Supprimer le compte : ${accountLabel}`}
        >
          Supprimer
        </Button>
        <Button
          type="button"
          size="xs"
          variant="outline"
          leftIcon={<XCircle className="w-3.5 h-3.5" aria-hidden="true" />}
          disabled={isPending}
          onClick={() => setDecision("reject")}
          aria-label={`Refuser la demande : ${accountLabel}`}
        >
          Refuser
        </Button>
      </div>

      {decision && (
        <ConfirmDialog
          isOpen
          onClose={close}
          onConfirm={handleConfirm}
          title={decision === "process" ? "Supprimer ce compte ?" : "Refuser cette demande ?"}
          description={
            decision === "process"
              ? `Le compte « ${accountLabel} » sera anonymisé et sa connexion bloquée définitivement. Ses commandes et livraisons restent conservées. La suppression est refusée tant qu'une commande ou une campagne est en cours. L'opération est journalisée.`
              : `La demande de « ${accountLabel} » sera refusée ; le compte reste actif. Le motif est obligatoire et journalisé.`
          }
          confirmText={decision === "process" ? "Supprimer le compte" : "Refuser la demande"}
          variant={decision === "process" ? "destructive" : "warning"}
          isLoading={isPending}
        >
          <label htmlFor={`note-${requestId}`} className="block text-xs font-semibold text-gray-700 mt-3">
            {decision === "reject" ? "Motif du refus (obligatoire)" : "Note interne (facultative)"}
          </label>
          <textarea
            id={`note-${requestId}`}
            rows={3}
            maxLength={1000}
            value={note}
            onChange={(e) => setNote(e.target.value)}
            className="mt-1 w-full px-3 py-2 rounded-xl border border-gray-200 text-sm text-gray-900 focus:ring-2 focus:ring-forest-600"
          />
          {error && (
            <p role="alert" className="mt-2 text-xs text-rose-800 bg-rose-50 border border-rose-200 rounded-xl px-3 py-2">
              {error}
            </p>
          )}
        </ConfirmDialog>
      )}
    </>
  );
}
