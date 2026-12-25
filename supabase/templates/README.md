# Modèles d'e-mail de Supabase Auth — Radiza

*Lot Web 2 (2026-12-18). Fichiers de référence : rien n'est appliqué automatiquement. Les modèles se
collent à la main dans la console Supabase, projet par projet.*

## Pourquoi ces modèles

Les modèles par défaut de Supabase sont en anglais et leur lien (`{{ .ConfirmationURL }}`) est
consommé dès qu'il est ouvert. Les aperçus automatiques des messageries (Telegram, WhatsApp…) et
certains filtres de messagerie ouvrent ces liens avant l'utilisateur : celui-ci tombe alors sur
« lien expiré » (constat N-2 du 2026-12-18).

Ces modèles envoient vers la page Radiza `/auth/confirm`, qui n'utilise pas le lien à l'ouverture :
elle affiche un bouton, et seul le clic vérifie le lien (POST `/auth/confirm/verify`, `verifyOtp`).
C'est la solution que la documentation de Supabase propose pour ce problème (« Email prefetching »,
option 2). Le lien ne dépend plus du navigateur qui a fait la demande : il s'ouvre aussi sur un
autre appareil.

## Correspondance avec la console

Console Supabase → **Authentication** → **Emails** → **Templates**.

| Modèle de la console | Objet à saisir | Fichier à coller dans « Message body » |
| :--- | :--- | :--- |
| Confirm signup | `Confirmez votre adresse e-mail — Radiza` | `confirmation.html` |
| Reset password | `Réinitialisation de votre mot de passe — Radiza` | `recovery.html` |
| Reauthentication | `Votre code de vérification Radiza` | `reauthentication.html` |

Coller le fichier entier, commentaire de tête compris (il n'apparaît pas dans l'e-mail).

Modèles **non fournis**, laissés tels quels :
* **Change email address** : Radiza n'a pas de fonction de changement d'adresse e-mail ;
* **Magic link**, **Invite user** : non employés par Radiza ;
* notifications de sécurité (mot de passe modifié, etc.) : leur activation est une décision à part.

## Réglages liés, dans la même console

| Réglage | Valeur attendue | Où |
| :--- | :--- | :--- |
| Site URL | Adresse du site Web servi pour ce projet : `http://localhost:3000` pour `radiza-essai`, l'adresse de production pour la production | Authentication → URL Configuration |
| Minimum password length | `8` (décision du 2026-12-18), aucune règle de composition | Authentication → Sign In / Providers → Email |

Les liens sont construits avec `{{ .SiteURL }}` : la liste des adresses de redirection autorisées
n'intervient pas pour eux. Elle reste nécessaire pour la connexion Google (`/auth/callback`).

## Ordre à respecter

1. **Le code d'abord.** La page `/auth/confirm` à bouton doit être servie avant que les modèles y
   envoient. Sur `radiza-essai` : `next dev` sur le poste (le lien ne s'ouvre alors que sur ce
   poste, puisque la Site URL est `localhost`). En production : après le déploiement du lot Web 2.
2. **Puis les modèles et la longueur minimale**, par le propriétaire, dans la console du projet.
3. **Puis la recette** : inscription, confirmation, réinitialisation, lien collé dans une
   messagerie, lien ouvert sur un autre appareil, lien expiré.

Un e-mail envoyé avant le changement de modèle garde l'ancien lien (`/auth/v1/verify` puis
`/auth/callback`), qui continue de fonctionner.

## Envoi des e-mails (SMTP)

Le serveur d'envoi intégré de Supabase est limité à quelques e-mails par heure et n'écrit qu'aux
adresses de l'équipe du projet.

Depuis P5.2 et P5.3 (décembre 2026), l'essai et la production envoient par un compte Gmail dédié, à
titre provisoire, et les trois modèles y sont installés. En production, les e-mails arrivent pour
l'instant dans Spam (cause non démontrée, pilotage § 30.10). Un domaine d'envoi et un fournisseur
spécialisé restent à choisir avant l'ouverture au public (S-15).
