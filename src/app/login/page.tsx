"use client";

import { useActionState, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense } from "react";
import SkipLink, { MAIN_CONTENT_ID } from "@/components/ui/SkipLink";
import { loginAction } from "@/lib/actions/auth";
import SubmitButton from "@/components/SubmitButton";
import { AlertCircle, CheckCircle2, Lock, Mail } from "lucide-react";
import BrandLogo from "@/components/ui/BrandLogo";
import PasswordField from "@/components/ui/PasswordField";
import GoogleSignInButton from "@/components/auth/GoogleSignInButton";

function getUrlErrorMessage(errorKey: string | null): string {
  switch (errorKey) {
    case "confirmation_expired":
      return "Le lien de confirmation a expiré ou a déjà été utilisé. Si vous pouvez vous connecter, votre compte est déjà actif.";
    case "invalid_link":
    case "Invalid_or_expired_link":
      return "Le lien de confirmation est invalide ou incomplet.";
    case "access_denied":
      return "L'accès a été refusé lors de la vérification de votre compte.";
    case "profile_missing":
      return "Profil introuvable pour ce compte. Veuillez contacter l'administrateur.";
    case "recovery_expired":
      return "Le lien de réinitialisation du mot de passe a expiré ou est invalide. Veuillez faire une nouvelle demande.";
    case "role_unknown":
      return "Votre compte présente une configuration inattendue. Veuillez contacter le support Radiza.";
    case "user_already_exists":
    case "oauth_conflict":
      return "Un compte associé à cette adresse e-mail existe déjà. Veuillez vous connecter avec vos identifiants habituels.";
    default:
      return "Une erreur est survenue lors de l'authentification.";
  }
}

function LoginForm() {
  const [state, formAction] = useActionState(loginAction, null);
  const searchParams = useSearchParams();
  const urlError = searchParams.get("error");
  const urlVerified = searchParams.get("verified") === "true";
  const urlPasswordUpdated = searchParams.get("password_updated") === "true";
  const urlSessionsClosed = searchParams.get("sessions") === "closed";
  // FUN-16 : chemin demandé par le middleware (?redirect=). Transmis tel quel,
  // la Server Action le valide via sanitizeRedirectPath (jamais de confiance côté client).
  const redirectParam = searchParams.get("redirect") ?? "";
  // React 19 réinitialise les champs non contrôlés après chaque soumission :
  // l'email est contrôlé pour être conservé après une erreur (jamais le mot de passe).
  const [email, setEmail] = useState("");

  return (
    <div className="bg-white py-6 px-5 sm:py-8 sm:px-10 shadow-sm border border-gray-200 rounded-2xl">
      {urlVerified && !state?.error && !urlError && !urlPasswordUpdated && (
        <div className="mb-5 rounded-xl bg-forest-50 p-3.5 border border-forest-200 flex items-start gap-2.5 text-forest-900 text-xs sm:text-sm">
          <CheckCircle2 className="w-4 h-4 text-forest-700 flex-shrink-0 mt-0.5" />
          <div>
            Votre adresse email a été confirmée avec succès. Vous pouvez maintenant vous connecter à votre espace.
          </div>
        </div>
      )}

      {urlPasswordUpdated && !state?.error && !urlError && (
        <div className="mb-5 rounded-xl bg-forest-50 p-3.5 border border-forest-200 flex items-start gap-2.5 text-forest-900 text-xs sm:text-sm">
          <CheckCircle2 className="w-4 h-4 text-forest-700 flex-shrink-0 mt-0.5" />
          <div>
            Votre mot de passe a été mis à jour avec succès. Vous pouvez maintenant vous connecter avec votre nouveau mot de passe.
          </div>
        </div>
      )}

      {urlSessionsClosed && !state?.error && !urlError && (
        <div className="mb-5 rounded-xl bg-forest-50 p-3.5 border border-forest-200 flex items-start gap-2.5 text-forest-900 text-xs sm:text-sm">
          <CheckCircle2 className="w-4 h-4 text-forest-700 flex-shrink-0 mt-0.5" />
          <div>
            Toutes vos sessions ont été fermées, sur tous vos appareils. Reconnectez-vous pour continuer.
          </div>
        </div>
      )}

      {(state?.error || urlError) && (
        <div role="alert" className="mb-5 rounded-xl bg-red-50 p-3.5 border border-red-200 flex items-start gap-2.5 text-red-800 text-xs sm:text-sm">
          <AlertCircle className="w-4 h-4 text-red-600 flex-shrink-0 mt-0.5" />
          <div>
            {state?.error || getUrlErrorMessage(urlError)}
            {(urlError === "confirmation_expired" || state?.unconfirmed) && (
              <>
                {" "}
                <Link href="/resend-confirmation" className="font-semibold underline">
                  Recevoir un nouvel e-mail de confirmation
                </Link>
              </>
            )}
          </div>
        </div>
      )}

      {/* Connexion rapide avec Google */}
      <div className="mb-5">
        <GoogleSignInButton text="Continuer avec Google" />
      </div>

      {/* Séparateur visuel */}
      <div className="relative my-5">
        <div className="absolute inset-0 flex items-center">
          <div className="w-full border-t border-gray-200" />
        </div>
        <div className="relative flex justify-center text-xs">
          <span className="bg-white px-3 text-gray-500 font-medium">
            ou par e-mail
          </span>
        </div>
      </div>

      <form action={formAction} className="space-y-4 sm:space-y-5">
        {redirectParam && <input type="hidden" name="redirect" value={redirectParam} />}
        <div>
          <label htmlFor="login-email" className="block text-xs sm:text-sm font-medium text-gray-700 mb-1">
            Adresse email
          </label>
          <div className="relative">
            <div aria-hidden="true" className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-gray-400">
              <Mail className="w-4 h-4" />
            </div>
            <input
              id="login-email"
              type="email"
              name="email"
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              placeholder="nom@domaine.com"
              className="w-full pl-10 pr-3.5 py-2.5 rounded-xl border border-gray-300 bg-white text-gray-900 placeholder:text-gray-500 focus:ring-2 focus:ring-forest-600 focus:border-transparent transition-all outline-none text-sm"
            />
          </div>
        </div>

        <div>
          <label htmlFor="login-password" className="block text-xs sm:text-sm font-medium text-gray-700 mb-1">
            Mot de passe
          </label>
          {/* AUT-01 (Lot UX/UI 5B) : mot de passe affichable */}
          <PasswordField
            id="login-password"
            name="password"
            autoComplete="current-password"
            required
            placeholder="••••••••"
            className="w-full pl-10 pr-3.5 py-2.5 rounded-xl border border-gray-300 bg-white text-gray-900 placeholder:text-gray-500 focus:ring-2 focus:ring-forest-600 focus:border-transparent transition-all outline-none text-sm"
            leftAddon={
              <div aria-hidden="true" className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-gray-400">
                <Lock className="w-4 h-4" />
              </div>
            }
          />
        </div>

        <div className="flex flex-wrap justify-between gap-2 -mt-1 mb-1">
          <Link
            href="/resend-confirmation"
            className="text-xs text-gray-500 hover:text-forest-800 hover:underline transition-colors"
          >
            Renvoyer l&apos;e-mail de confirmation
          </Link>
          <Link
            href="/forgot-password"
            className="text-xs text-forest-700 hover:text-forest-800 hover:underline transition-colors"
          >
            Mot de passe oublié ?
          </Link>
        </div>

        <SubmitButton
          className="w-full py-3 px-4 rounded-xl bg-forest-700 hover:bg-forest-800 text-white shadow-sm hover:shadow font-semibold text-sm min-h-[44px] flex items-center justify-center"
          loadingText="Connexion en cours..."
        >
          Se connecter
        </SubmitButton>
      </form>

      <div className="mt-6 pt-5 border-t border-gray-100 text-center">
        <p className="text-xs text-gray-500 leading-relaxed">
          Plateforme B2B de mise en relation agricole — Vos données et vos transactions sont protégées.
        </p>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <div className="min-h-screen flex flex-col justify-center py-8 sm:py-12 px-4 sm:px-6 lg:px-8 bg-forest-50/50">
      <SkipLink />
      <main id={MAIN_CONTENT_ID} tabIndex={-1} className="focus:outline-none">
      <div className="sm:mx-auto sm:w-full sm:max-w-md text-center">
        <Link
          href="/"
          className="inline-flex items-center mb-3 sm:mb-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-forest-600 rounded-lg"
          aria-label="Accueil Radiza"
        >
          <BrandLogo variant="horizontal" height={42} priority />
        </Link>
        <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-gray-900">
          Connexion à votre espace
        </h1>
        <p className="mt-1.5 text-xs sm:text-sm text-gray-600">
          Ou{" "}
          <Link href="/register" className="font-medium text-forest-700 hover:text-forest-800 underline">
            créer un nouveau compte
          </Link>
        </p>
      </div>

      <div className="mt-6 sm:mt-8 sm:mx-auto sm:w-full sm:max-w-md">
        <Suspense fallback={<div className="h-64 bg-white rounded-2xl animate-pulse" />}>
          <LoginForm />
        </Suspense>
      </div>
      </main>
    </div>
  );
}
