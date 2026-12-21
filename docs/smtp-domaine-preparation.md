# Envoi des e-mails (SMTP) et domaine personnalisé — préparation

*Memory Bank — Plateforme Agricole V1 Expérimentale*
*Créé le 2026-12-18 (mission de finalisation du Web, ADR-105). Fiche de préparation : rien n'est
réglé. Chaque étape marquée **Porteur du projet** demande son intervention (compte, achat, console).*

---

## 1. Pourquoi

Le serveur d'envoi intégré de Supabase n'écrit qu'aux adresses de l'équipe du projet et refuse
au-delà de quelques e-mails par heure (refus 429 constatés sur l'essai les 14 et 16/12). Sans SMTP,
aucun utilisateur réel ne peut confirmer son inscription ni réinitialiser son mot de passe (S-15).

Radiza n'envoie aucun e-mail par lui-même : tous partent de Supabase Auth (confirmation, renvoi de
la confirmation, réinitialisation, code de vérification). Le code du Web n'a donc **rien à changer**
pour le SMTP ; seule la console de chaque projet Supabase est concernée.

## 2. Ce que le code fournit déjà

| Élément | Où |
| :--- | :--- |
| Modèles d'e-mail en français (confirmation, réinitialisation, code) | `supabase/templates/` et son `README.md` |
| Page à bouton qui protège les liens contre les aperçus des messageries (N-2) | `/auth/confirm`, `/auth/confirm/verify` |
| Renvoi de l'e-mail de confirmation | `/resend-confirmation` (liens depuis la connexion et les inscriptions) |
| Messages des refus d'envoi (429) sans révéler l'existence d'un compte | `src/lib/auth/authErrors.ts`, actions de `src/lib/actions/auth.ts` |
| Adresse du site lue dans l'environnement, jamais écrite en dur | `NEXT_PUBLIC_APP_URL` (Web), `EXPO_PUBLIC_WEB_URL` (mobile) |

## 3. Choix à faire — **Porteur du projet**

1. **Domaine d'envoi** : un nom de domaine dont vous gérez la zone DNS (par exemple le domaine de
   Radiza, s'il est acheté). L'adresse d'expédition proposée : `no-reply@<domaine>`, nom affiché
   « Radiza ».
2. **Fournisseur SMTP transactionnel** qui accepte ce domaine et publie des réglages SMTP (hôte,
   port, identifiant, mot de passe). Critères : envoi transactionnel, authentification SPF et DKIM,
   volume gratuit ou prix adapté à la V1, journal des envois consultable. Aucun fournisseur n'est
   imposé ici.

## 4. Étapes, dans l'ordre

| N° | Étape | Qui |
| :---: | :--- | :--- |
| 1 | Créer le compte chez le fournisseur et déclarer le domaine d'envoi | Porteur du projet |
| 2 | Publier dans la zone DNS les enregistrements donnés par le fournisseur : **SPF** (TXT), **DKIM** (TXT ou CNAME), puis **DMARC** (`_dmarc`, TXT, en commençant par `p=none`) ; attendre la validation du domaine chez le fournisseur | Porteur du projet |
| 3 | Console Supabase de **l'essai** → Authentication → Emails → **SMTP Settings** : activer « Custom SMTP », saisir hôte, port (587 en général), identifiant, mot de passe, adresse d'expédition, nom « Radiza » | Porteur du projet (le mot de passe SMTP ne doit jamais passer par l'agent ni par un fichier du dépôt) |
| 4 | Même console → **Rate Limits** : régler « emails per hour » selon le volume attendu | Porteur du projet |
| 5 | Coller les modèles (`supabase/templates/README.md`) et régler « Minimum password length » à 8 | Porteur du projet |
| 6 | Recette sur l'essai : inscription, confirmation, renvoi, réinitialisation, lien collé dans une messagerie, en-têtes de l'e-mail reçu (SPF et DKIM « pass ») | Porteur du projet et agent (journaux de l'essai en lecture seule) |
| 7 | Production : mêmes réglages (n° 3 à 5) après le déploiement du code, avec l'accord écrit du porteur du projet | Porteur du projet |

## 5. Domaine personnalisé pour le site Web (facultatif)

Si le site doit quitter l'adresse fournie par Vercel :

| Étape | Où | Qui |
| :--- | :--- | :--- |
| Ajouter le domaine au projet Vercel et publier les enregistrements DNS demandés | Vercel → Settings → Domains | Porteur du projet |
| `NEXT_PUBLIC_APP_URL` = nouvelle adresse (environnement de production), puis redéployer | Vercel → Settings → Environment Variables | Porteur du projet |
| Site URL et liste des Redirect URLs (`<adresse>/auth/callback**`) | Supabase → Authentication → URL Configuration | Porteur du projet |
| « Authorized JavaScript origins » de la connexion Google, si la console Google la demande | Console Google Cloud | Porteur du projet |
| `EXPO_PUBLIC_WEB_URL` du mobile, au build de l'application | Variables de build Expo | Porteur du projet (phase Mobile) |

Aucune adresse du site n'est écrite en dur dans le code du Web ni du mobile (vérifié le 2026-12-18).

## 6. Points de vigilance

* Les e-mails envoyés avant un changement de modèle gardent leur ancien lien, qui reste valable.
* Sur l'essai, la Site URL est `http://localhost:3000` : un lien d'e-mail ne s'ouvre que sur le poste
  qui fait tourner `next dev`.
* Le CAPTCHA de Supabase ne doit pas être activé : l'application n'envoie aucun jeton CAPTCHA.
