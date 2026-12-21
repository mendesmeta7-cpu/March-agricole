"use client";

import { useActionState, useState } from "react";
import Link from "next/link";
import { registerCompanyAction } from "@/lib/actions/auth";
import { PASSWORD_MIN_LENGTH } from "@/lib/auth/authErrors";
import SubmitButton from "@/components/SubmitButton";
import PasswordField from "@/components/ui/PasswordField";
import GoogleSignInButton from "@/components/auth/GoogleSignInButton";
import { Building2, AlertCircle, ArrowLeft, ShieldAlert, MailCheck } from "lucide-react";
import SkipLink, { MAIN_CONTENT_ID } from "@/components/ui/SkipLink";

export default function RegisterCompanyPage() {
  const [state, formAction] = useActionState(registerCompanyAction, null);
  // React 19 réinitialise les champs non contrôlés après chaque soumission :
  // champs contrôlés pour conserver la saisie après une erreur (jamais le mot de passe).
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");

  if (state?.emailSent) {
    return (
      <div className="min-h-screen py-12 px-4 sm:px-6 lg:px-8 bg-forest-50/50 flex flex-col justify-center">
        <SkipLink />
        <main id={MAIN_CONTENT_ID} tabIndex={-1} className="max-w-md mx-auto bg-white rounded-2xl shadow-sm border border-forest-100 p-8 text-center focus:outline-none">
          <div className="w-16 h-16 bg-forest-100 text-forest-700 rounded-2xl flex items-center justify-center mx-auto mb-6">
            <MailCheck className="w-8 h-8" />
          </div>
          <h1 className="text-2xl font-bold text-gray-900 mb-2">Vérifiez votre boîte mail</h1>
          <p className="text-gray-600 mb-8 leading-relaxed">
            Nous vous avons envoyé un email contenant un lien pour confirmer la création de votre compte professionnel.
          </p>
          <div className="p-4 bg-gray-50 rounded-xl mb-8">
            <p className="text-xs text-gray-500 font-medium">Plateforme éditée par</p>
            <p className="text-sm font-bold text-slate-800 tracking-wider">Synapta SARL</p>
          </div>
          <Link
            href="/login"
            className="inline-block w-full py-3 px-4 rounded-xl bg-forest-700 hover:bg-forest-800 text-white font-semibold shadow-sm transition-colors"
          >
            Aller à la page de connexion
          </Link>
          <Link
            href="/resend-confirmation"
            className="mt-4 inline-block text-sm font-medium text-forest-700 hover:text-forest-800 hover:underline"
          >
            Rien reçu ? Renvoyer l&apos;e-mail de confirmation
          </Link>
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen py-12 px-4 sm:px-6 lg:px-8 bg-forest-50/50">
      <SkipLink />
      <main id={MAIN_CONTENT_ID} tabIndex={-1} className="max-w-2xl mx-auto focus:outline-none">
        <Link
          href="/register"
          className="inline-flex items-center gap-2 text-sm font-medium text-forest-800 hover:text-forest-950 mb-6 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          Retour au choix du profil
        </Link>

        <div className="bg-white rounded-2xl shadow-sm border border-gray-200 p-6 sm:p-10">
          <div className="flex items-center gap-3 mb-6 pb-6 border-b border-gray-100">
            <div className="w-12 h-12 rounded-xl bg-forest-100 flex items-center justify-center text-forest-700">
              <Building2 className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-gray-900">
                Inscription Entreprise Agricole
              </h1>
              <p className="text-sm text-gray-600">
                Créez le profil de votre ferme, plantation ou coopérative
              </p>
            </div>
          </div>

          <div className="mb-6 p-4 rounded-xl bg-forest-50/60 border border-forest-200/60 text-xs text-forest-900 flex items-start gap-3 leading-relaxed">
            <ShieldAlert className="w-4 h-4 text-forest-700 flex-shrink-0 mt-0.5" />
            <div>
              <strong>Étape 1 sur 2 :</strong> Créez votre accès responsable. La configuration détaillée de votre société (dénomination, localisation et filières) s&apos;effectue lors de l&apos;activation de votre compte.
            </div>
          </div>

          {state?.error && (
            <div role="alert" className="mb-6 rounded-lg bg-red-50 p-4 border border-red-200 flex items-start gap-3 text-red-800 text-sm">
              <AlertCircle className="w-5 h-5 text-red-600 flex-shrink-0 mt-0.5" />
              <div>{state.error}</div>
            </div>
          )}

          {/* Option d'inscription rapide avec Google pour Société */}
          <div className="mb-6">
            <GoogleSignInButton role="company" text="Continuer avec Google" />
            <div className="relative my-6">
              <div className="absolute inset-0 flex items-center">
                <div className="w-full border-t border-gray-200" />
              </div>
              <div className="relative flex justify-center text-xs">
                <span className="bg-white px-3 text-gray-500 font-medium">
                  ou avec votre adresse e-mail
                </span>
              </div>
            </div>
          </div>

          <form action={formAction} className="space-y-5">
            <div>
              <label htmlFor="register-company-fullName" className="block text-sm font-medium text-gray-700 mb-1">
                Nom complet du responsable <span className="text-red-600">*</span>
              </label>
              <input
                id="register-company-fullName"
                type="text"
                name="fullName"
                autoComplete="name"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                required
                placeholder="Ex: Jean Mukendi"
                className="w-full px-3.5 py-2.5 rounded-lg border border-gray-300 bg-white text-gray-900 placeholder:text-gray-500 focus:ring-2 focus:ring-forest-600 focus:border-transparent transition-all outline-none"
              />
            </div>

            <div>
              <label htmlFor="register-company-phone" className="block text-sm font-medium text-gray-700 mb-1">
                Numéro de téléphone
              </label>
              <input
                id="register-company-phone"
                type="tel"
                name="phone"
                autoComplete="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="Ex: +243 990 000 000"
                className="w-full px-3.5 py-2.5 rounded-lg border border-gray-300 bg-white text-gray-900 placeholder:text-gray-500 focus:ring-2 focus:ring-forest-600 focus:border-transparent transition-all outline-none"
              />
            </div>

            <div>
              <label htmlFor="register-company-email" className="block text-sm font-medium text-gray-700 mb-1">
                Adresse email professionnelle <span className="text-red-600">*</span>
              </label>
              <input
                id="register-company-email"
                type="email"
                name="email"
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                placeholder="contact@ferme-agro.cd"
                className="w-full px-3.5 py-2.5 rounded-lg border border-gray-300 bg-white text-gray-900 placeholder:text-gray-500 focus:ring-2 focus:ring-forest-600 focus:border-transparent transition-all outline-none"
              />
            </div>

            <div>
              <label htmlFor="register-company-password" className="block text-sm font-medium text-gray-700 mb-1">
                Mot de passe <span className="text-red-600">*</span>
              </label>
              {/* AUT-01 (Lot UX/UI 5B) : mot de passe affichable */}
              <PasswordField
                id="register-company-password"
                name="password"
                autoComplete="new-password"
                required
                minLength={PASSWORD_MIN_LENGTH}
                placeholder={`Au moins ${PASSWORD_MIN_LENGTH} caractères`}
                className="w-full px-3.5 py-2.5 rounded-lg border border-gray-300 bg-white text-gray-900 placeholder:text-gray-500 focus:ring-2 focus:ring-forest-600 focus:border-transparent transition-all outline-none"
              />
            </div>

            <SubmitButton
              className="w-full py-3 px-4 rounded-lg bg-forest-700 hover:bg-forest-800 text-white shadow-sm hover:shadow"
              loadingText="Création du compte en cours..."
            >
              Créer mon compte Société
            </SubmitButton>
          </form>

          <div className="mt-6 pt-6 border-t border-gray-100 text-center">
            <p className="text-sm text-gray-600">
              Vous possédez déjà un compte ?{" "}
              <Link href="/login" className="font-medium text-forest-700 hover:text-forest-800 underline">
                Connectez-vous ici
              </Link>
            </p>
          </div>
        </div>
      </main>
    </div>
  );
}
