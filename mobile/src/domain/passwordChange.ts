/**
 * Changement du mot de passe (phase Mobile, ADR-107), copie des règles et messages de
 * src/lib/actions/security.ts du Web (changePasswordAction, requestPasswordSetupOtpAction,
 * getUserSecurityStatusAction) et des libellés de SecurityPasswordDrawer.
 *
 * Deux parcours strictement séparés, choisis par le serveur (`auth_user_has_password`, refus si la
 * réponse n'est pas un booléen) :
 * - compte avec mot de passe : mot de passe actuel vérifié sans toucher à la session de l'appareil ;
 * - compte sans mot de passe (Google) : code de réauthentification reçu par e-mail.
 * Après le changement, les autres sessions du compte sont fermées (`scope: "others"`).
 */
import { PASSWORD_MIN_LENGTH } from "./validation/access";

export const PASSWORD_CHANGE_MESSAGES = {
  fieldsRequired: "Veuillez renseigner et confirmer votre nouveau mot de passe.",
  tooShort: `Le nouveau mot de passe doit contenir au moins ${PASSWORD_MIN_LENGTH} caractères.`,
  mismatch: "Les deux nouveaux mots de passe ne correspondent pas.",
  sessionInvalid: "Votre session a expiré ou est invalide. Veuillez vous reconnecter.",
  statusUnverifiable: "Impossible de vérifier l'état de sécurité de votre compte. L'opération est refusée par mesure de protection.",
  currentRequired: "Veuillez renseigner votre mot de passe actuel.",
  sameAsCurrent: "Le nouveau mot de passe doit être différent de l'actuel.",
  currentIncorrect: "Le mot de passe actuel renseigné est incorrect.",
  sessionConflict: "Conflit de session détecté. Veuillez vous reconnecter.",
  otpRequired: "Veuillez renseigner le code de vérification reçu par e-mail pour définir votre mot de passe.",
  otpFormat: "Le format du code de vérification est invalide (au moins 6 caractères attendus).",
  otpInvalid: "Le code de vérification est invalide ou a expiré. Veuillez demander un nouveau code.",
  setupFailed: "La configuration du mot de passe a échoué. Veuillez vérifier votre code et réessayer.",
  changed: "Votre mot de passe a été modifié avec succès et vos autres sessions ont été révoquées.",
  changedNotRevoked:
    "Votre mot de passe a été modifié avec succès. La révocation automatique des autres sessions n'a pas pu être confirmée ; vous pouvez vous déconnecter manuellement de vos autres appareils si nécessaire.",
  defined: "Votre mot de passe Radiza a été défini avec succès. Vous pouvez désormais vous connecter par e-mail ou par Google.",
  definedNotRevoked:
    "Votre mot de passe Radiza a été défini avec succès. Vous pouvez désormais vous connecter par e-mail ou par Google. (La révocation automatique des autres sessions n'a pas pu être confirmée).",
  // Statut et code de vérification (getUserSecurityStatusAction, requestPasswordSetupOtpAction).
  statusSessionInvalid: "Session invalide ou expirée. Veuillez vous reconnecter.",
  statusFailed: "Impossible de vérifier la configuration de sécurité de votre compte.",
  codeStatusFailed: "Impossible de vérifier l'état de sécurité de votre compte. Opération refusée.",
  codeHasPassword: "Ce compte possède déjà un mot de passe. Veuillez utiliser le formulaire de modification avec mot de passe actuel.",
  codeRateLimited: "Trop de tentatives d'envoi. Veuillez patienter avant de demander un nouveau code.",
  codeFailed: "Échec de l'envoi du code de vérification. Veuillez réessayer.",
  codeUnexpected: "Une erreur inattendue est survenue lors de l'envoi du code.",
  codeSent: "Un code de vérification a été envoyé à l'adresse e-mail associée à votre compte.",
} as const;

/** Libellés de SecurityPasswordDrawer (Web). */
export const PASSWORD_CHANGE_TEXTS = {
  title: "Gestion du mot de passe",
  changeTitle: "Modifier mon mot de passe",
  changeIntro: "Mettez à jour les identifiants de sécurité de votre compte professionnel.",
  setupTitle: "Définir un mot de passe Radiza",
  setupIntro: "Ajoutez un mot de passe pour vous connecter directement par e-mail en plus de Google.",
  googleBadge: "Compte associé à Google",
  current: "Mot de passe actuel",
  currentPlaceholder: "Saisissez votre mot de passe actuel",
  next: "Nouveau mot de passe",
  confirm: "Confirmer le nouveau mot de passe",
  confirmPlaceholder: "Répétez le nouveau mot de passe",
  otp: "Code de vérification (OTP)",
  // Sans nombre de chiffres (P6.2) : Supabase en envoie 8, réglable par projet. Le Web annonce encore 6.
  otpHelper: "Saisissez le code reçu dans votre boîte de réception.",
  otpPlaceholder: "Ex: 12345678",
  codeSentTitle: "Code envoyé",
  sendCode: "Envoyer le code de vérification",
  resendCode: "Renvoyer un code",
  submitChange: "Mettre à jour le mot de passe",
  submitSetup: "Définir le mot de passe",
  checking: "Vérification des identifiants de sécurité...",
  matching: "Les mots de passe correspondent parfaitement.",
  notMatching: "Les deux nouveaux mots de passe ne correspondent pas encore.",
  success: "Sécurité mise à jour",
  failed: "Impossible de valider",
  statusFailedTitle: "Vérification de sécurité impossible",
  cancel: "Annuler",
} as const;

export interface PasswordChangeForm {
  hasPassword: boolean;
  currentPassword: string;
  otp: string;
  newPassword: string;
  confirmPassword: string;
}

/** Contrôles de changePasswordAction, dans le même ordre, avant tout appel au serveur. */
export function validatePasswordChange(form: PasswordChangeForm): string | null {
  const M = PASSWORD_CHANGE_MESSAGES;
  if (!form.newPassword || !form.confirmPassword) return M.fieldsRequired;
  if (form.newPassword.length < PASSWORD_MIN_LENGTH) return M.tooShort;
  if (form.newPassword !== form.confirmPassword) return M.mismatch;
  if (form.hasPassword) {
    if (!form.currentPassword) return M.currentRequired;
    if (form.currentPassword === form.newPassword) return M.sameAsCurrent;
    return null;
  }
  const otp = form.otp.trim();
  if (!otp) return M.otpRequired;
  if (otp.length < 6 || !/^[a-zA-Z0-9_-]+$/.test(otp)) return M.otpFormat;
  return null;
}
