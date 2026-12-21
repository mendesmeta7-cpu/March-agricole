"use client";

import { useRef, useState } from "react";
import { Loader2 } from "lucide-react";

type ConfirmLinkFormProps = {
  tokenHash: string;
  type: string;
  next: string | null;
  button: string;
  pending: string;
};

/**
 * Formulaire de la page /auth/confirm (N-2) : envoi classique en POST vers /auth/confirm/verify.
 * Un second clic avant la fin du chargement est ignoré : le premier envoi consomme le jeton, un
 * second afficherait « lien expiré » alors que la confirmation a réussi.
 */
export default function ConfirmLinkForm({ tokenHash, type, next, button, pending }: ConfirmLinkFormProps) {
  const sent = useRef(false);
  const [sending, setSending] = useState(false);

  return (
    <form
      method="post"
      action="/auth/confirm/verify"
      onSubmit={(event) => {
        if (sent.current) {
          event.preventDefault();
          return;
        }
        sent.current = true;
        setSending(true);
      }}
    >
      <input type="hidden" name="token_hash" value={tokenHash} />
      <input type="hidden" name="type" value={type} />
      {next && <input type="hidden" name="next" value={next} />}
      <button
        type="submit"
        disabled={sending}
        aria-busy={sending}
        className="w-full py-3 px-4 rounded-xl bg-forest-700 hover:bg-forest-800 text-white shadow-sm hover:shadow font-semibold text-sm min-h-[44px] inline-flex items-center justify-center gap-2 transition-all disabled:opacity-60 disabled:cursor-not-allowed"
      >
        {sending ? (
          <>
            <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
            <span>{pending}</span>
          </>
        ) : (
          button
        )}
      </button>
    </form>
  );
}
