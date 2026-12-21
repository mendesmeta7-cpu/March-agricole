/**
 * Contrôles de saisie des écrans d'accès, avec les messages exacts du Web (src/lib/actions/auth.ts).
 * Ils évitent un aller-retour inutile ; le serveur refait toujours ses propres contrôles.
 *
 * Module sans dépendance d'exécution (seulement des imports de types) : il est testé directement
 * par Node.js (tests/access-validation.test.mjs).
 */
import type { AccountType, OnboardingSubmission, ResellerType } from "../access";

/**
 * Longueur minimale du mot de passe, égale à celle du Web (src/lib/auth/authErrors.ts) et au réglage Auth
 * « Minimum password length » (S-15) : 8 caractères depuis le 2026-12-18 (décision du propriétaire),
 * sans règle de composition imposée. Alignée sur le mobile le 2026-12-19 (phase Mobile).
 */
export const PASSWORD_MIN_LENGTH = 8;

/** Contrôle syntaxique léger repris de `requestPasswordResetAction`. */
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const RESELLER_TYPES: readonly ResellerType[] = ["wholesaler", "semi_wholesaler", "retailer", "processor"];

/**
 * Mission A5 (2026-11-29, ADR-083, BR-RES-04) : plus de type par défaut. Le type est choisi
 * explicitement ; absent ou hors des quatre valeurs, il est refusé avec le message du Web
 * (src/lib/utils/resellerType.ts, comparé par tests/territory-reseller-type.test.mjs).
 */
export const RESELLER_TYPE_PLACEHOLDER = "Sélectionner un type d'activité";

export const RESELLER_TYPE_REQUIRED =
  "Veuillez sélectionner votre type d'activité de distribution (Grossiste, Demi-grossiste, Détaillant ou Transformateur agroalimentaire).";

export function isValidEmail(email: string): boolean {
  return EMAIL_PATTERN.test(email.trim());
}

/** Connexion (`loginAction`). */
export function validateSignIn(input: { email: string; password: string }): string | null {
  if (!input.email.trim() || !input.password) return "Veuillez renseigner votre email et votre mot de passe.";
  return null;
}

/** Inscription Société ou Revendeur (`registerCompanyAction`, `registerResellerAction`). */
export function validateSignUp(
  accountType: AccountType,
  input: { fullName: string; email: string; password: string }
): string | null {
  if (!input.email.trim() || !input.password || !input.fullName.trim()) {
    return accountType === "company"
      ? "Veuillez renseigner votre nom complet, votre adresse email et votre mot de passe."
      : "Veuillez renseigner votre nom et prénom, votre adresse email et votre mot de passe.";
  }
  if (input.password.length < PASSWORD_MIN_LENGTH) {
    return `Le mot de passe doit contenir au moins ${PASSWORD_MIN_LENGTH} caractères.`;
  }
  if (!isValidEmail(input.email)) {
    return "L'adresse email saisie n'est pas valide.";
  }
  return null;
}

/** Mot de passe oublié (`requestPasswordResetAction`). */
export function validatePasswordResetEmail(email: string): string | null {
  if (!email.trim()) return "Veuillez saisir votre adresse e-mail.";
  if (!isValidEmail(email)) return "L'adresse e-mail saisie n'est pas valide.";
  return null;
}

export function isResellerType(value: unknown): value is ResellerType {
  return typeof value === "string" && (RESELLER_TYPES as readonly string[]).includes(value);
}

/** Type reçu d'un formulaire : une des quatre valeurs métier, sinon `null` (aucune valeur par défaut). */
export function parseResellerType(value: string | null | undefined): ResellerType | null {
  const trimmed = (value ?? "").trim();
  return isResellerType(trimmed) ? trimmed : null;
}

/** Saisie brute du formulaire d'onboarding. */
export interface OnboardingFormValues {
  role: string | null;
  phone: string;
  countryId: string;
  provinceId: string;
  city: string;
  companyName: string;
  companyPhone: string;
  companyAddress: string;
  companyDescription: string;
  businessName: string;
  resellerType: string;
  deliveryAddress: string;
}

const orNull = (value: string): string | null => value.trim() || null;

/**
 * Contrôles et mise en forme de l'onboarding, dans l'ordre de `completeOnboardingAction` :
 * type de compte, puis pays et province, puis raison sociale pour une Société ou type d'activité
 * de distribution pour un Revendeur (refusé s'il est absent ou invalide, mission A5).
 */
export function buildOnboardingSubmission(
  values: OnboardingFormValues
): { ok: true; submission: OnboardingSubmission } | { ok: false; message: string } {
  const role = values.role?.trim();
  if (role !== "company" && role !== "reseller") {
    return {
      ok: false,
      message: "Veuillez sélectionner un type d'activité valide (Société agricole ou Revendeur professionnel).",
    };
  }
  const countryId = values.countryId.trim();
  const provinceId = values.provinceId.trim();
  if (!countryId || !provinceId) {
    return { ok: false, message: "Veuillez sélectionner votre pays et votre province d'opération." };
  }

  const common = { role, phone: orNull(values.phone), countryId, provinceId, city: orNull(values.city) } as const;

  if (role === "company") {
    const name = values.companyName.trim();
    if (!name) {
      return { ok: false, message: "La dénomination ou le nom commercial de votre entreprise est obligatoire." };
    }
    return {
      ok: true,
      submission: {
        ...common,
        company: {
          name,
          phone: orNull(values.companyPhone),
          address: orNull(values.companyAddress),
          description: orNull(values.companyDescription),
        },
        reseller: null,
      },
    };
  }

  const type = parseResellerType(values.resellerType);
  if (!type) {
    return { ok: false, message: RESELLER_TYPE_REQUIRED };
  }

  return {
    ok: true,
    submission: {
      ...common,
      company: null,
      reseller: {
        businessName: orNull(values.businessName),
        type,
        deliveryAddress: orNull(values.deliveryAddress),
      },
    },
  };
}
