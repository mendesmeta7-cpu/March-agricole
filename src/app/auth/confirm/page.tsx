import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { cookies } from "next/headers";
import { Info, ShieldCheck } from "lucide-react";
import SkipLink, { MAIN_CONTENT_ID } from "@/components/ui/SkipLink";
import BrandLogo from "@/components/ui/BrandLogo";
import {
  confirmPageCopy,
  pickConfirmParams,
  planConfirmation,
  priorSessionCookieNames,
} from "@/lib/auth/confirmLink";
import ConfirmLinkForm from "./ConfirmLinkForm";

/**
 * /auth/confirm — page d'arrivée des liens d'e-mail (D-16, architecture W ; N-2, lot Web 2).
 *
 * Lien attendu : /auth/confirm?token_hash=…&type=signup|email|email_change|recovery[&next=/reset-password]
 * Cette page ne vérifie RIEN : l'aperçu automatique d'une messagerie qui l'ouvre ne consomme pas
 * le jeton. Elle contrôle seulement la forme du lien puis affiche un bouton ; la vérification a
 * lieu à l'envoi du formulaire (POST /auth/confirm/verify).
 * En-tête `Referrer-Policy: no-referrer` posé par next.config.mjs (A-1) : l'adresse porte le jeton.
 */
export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Confirmation — Radiza",
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};

type PageProps = { searchParams: Promise<Record<string, string | string[] | undefined>> };

export default async function ConfirmPage({ searchParams }: PageProps) {
  const query = await searchParams;
  const plan = planConfirmation(pickConfirmParams((key) => query[key]));
  if (plan.kind === "invalid") {
    redirect("/login?error=invalid_link");
  }

  const copy = confirmPageCopy(plan.type);
  // N-3 : simple présence de cookies de session ; l'identité du compte connecté n'est jamais lue.
  const cookieStore = await cookies();
  const sessionOpen = priorSessionCookieNames(cookieStore.getAll().map((cookie) => cookie.name)).length > 0;

  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-gray-50 px-4 py-10">
      <SkipLink />
      <main id={MAIN_CONTENT_ID} tabIndex={-1} className="w-full max-w-md focus:outline-none">
        <div className="flex justify-center mb-6">
          <Link href="/" aria-label="Retour à l'accueil Radiza">
            <BrandLogo variant="horizontal" className="h-9 w-auto" />
          </Link>
        </div>

        <div className="text-center mb-6">
          <h1 className="text-2xl font-extrabold text-gray-900 tracking-tight mb-1">{copy.title}</h1>
        </div>

        <div className="bg-white py-6 px-5 sm:py-8 sm:px-10 shadow-sm border border-gray-200 rounded-2xl">
          <p className="text-sm text-gray-600 mb-5 leading-relaxed">{copy.text}</p>

          {sessionOpen && (
            <p
              role="note"
              className="mb-5 flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2.5 text-xs text-amber-900 leading-relaxed"
            >
              <Info className="w-4 h-4 flex-shrink-0 mt-px" aria-hidden="true" />
              <span>
                Une session Radiza est ouverte dans ce navigateur. Elle sera fermée lorsque vous cliquerez sur le
                bouton : aucun autre compte ne restera connecté.
              </span>
            </p>
          )}

          <ConfirmLinkForm
            tokenHash={plan.tokenHash}
            type={plan.type}
            next={plan.intent === "recovery" ? plan.recoveryTarget : null}
            button={copy.button}
            pending={copy.pending}
          />

          <p className="mt-5 flex items-start gap-2 text-xs text-gray-500 leading-relaxed">
            <ShieldCheck className="w-4 h-4 flex-shrink-0 text-forest-700" aria-hidden="true" />
            <span>
              Ce lien ne sert qu&apos;une fois et n&apos;est utilisé qu&apos;au moment où vous cliquez sur le
              bouton. S&apos;il a expiré, refaites simplement la demande.
            </span>
          </p>
        </div>
      </main>
    </div>
  );
}
