# Séance 3 — Build, publication et recette de W1 : dossier et procédure

*Memory Bank — Plateforme Agricole V1 Expérimentale*
*Préparé le 2026-12-10 après la séance 2 (ADR-090). **Rien n'est exécuté** : ni copie, ni build, ni commande Git, ni déploiement. Chaque étape marquée « autorisation » demande votre accord explicite ; une autorisation ne vaut pas pour l'étape suivante.*

Interdits permanents : commande Git par l'agent (vous seul commitez, poussez et fusionnez) ; déploiement par l'agent ; toute écriture en base de production (aucune migration dans cette séance ; la 036 viendra après l'observation de W1, D-07) ; `apply_migration` ; suppression d'un fichier, d'une copie ou d'une sauvegarde.

---

## 0. En bref

| | |
| :--- | :--- |
| Objet | Mettre en ligne la version locale du Web (W1), qui lit et écrit les notes internes dans la table privée créée par la 035 |
| Pourquoi maintenant | Depuis la 035, le Web en ligne affiche des notes vides et ne réaffiche pas une note saisie (elle est détournée vers la table privée). W1 corrige ces deux effets |
| Débloquée par | **G1** (votre validation écrite, pilotage § 22.1) et **D-08** (acceptation du contenu de W1, § 2) |
| Écriture en base | Aucune par la séance ; la recette crée ou modifie des données d'essai avec les comptes existants (notes, éventuellement une commande) |
| Débloque | G2 (première connexion du mobile), après votre validation explicite de la sécurité |
| Durée estimée | 1 h 30 à 2 h, dont environ 3 min de build quand la mémoire le permet |

## 1. Blocage mémoire du build : constat, causes et corrections

**Constat du 2026-12-10 (01:5x UTC, poste redémarré le 2026-12-09 à 23:46 UTC)** : RAM 3,9 Go (0,63 Go libres) ; limite de validation 9,21 Go ; mémoire validée 7,76 Go ; **marge 1,46 Go**, sous votre seuil de 3 Go pour lancer un build. Fichier d'échange sur C: : 5,4 Go alloués ; C: 5,2 Go libres ; D: 12,0 Go libres.

| Cause | Poids | Correction locale envisageable |
| :--- | :--- | :--- |
| Applications ouvertes en même temps que le build | VS Code (14 processus) 1,9 Go validés ; Chrome 1,4 Go ; Notion 0,8 Go ; Telegram 0,5 Go | **Fermer Chrome, Notion et Telegram** (par vous, ou par l'agent sur votre demande, comme le 2026-11-20) : environ 2,7 Go rendus, marge attendue vers 4 Go. Le 2026-11-20, la même fermeture a permis un build réussi (marge de départ 3,1 Go, minimum 1,9 Go, 147 s) |
| Poste à 3,9 Go de RAM | Structurelle | Aucune correction logicielle ; le build de Vercel, lui, tourne sur les machines de Vercel. Le build local ne sert qu'à vérifier, avant publication, que W1 compile et que ses types sont justes |
| Fichier d'échange sur C:, disque presque plein | Il grossit dès que la marge baisse (jusqu'à 3 Go), ce qui fait tomber C: | Surveillance qui arrête le build sous 1 000 Mo de marge ou de C: libre ; TEMP, TMP et cache npm sur D: ; déplacer le fichier d'échange sur D: demanderait des droits d'administrateur (décision distincte, non proposée ici) |
| Tas de Node fixé à 4 096 Mo par le script officiel (`package.json`) | Supérieur à la RAM ; la surveillance arrête avant que la mémoire ne s'épuise | Garder le script officiel (vérification fidèle). Repli, seulement si le build échoue faute de mémoire avec une marge suffisante : tas de 1 536 Mo dans la copie (réussi sur le banc du 2026-11-20), à décider |
| Trois processus de génération des pages (4 processeurs logiques) | Pic de mémoire en fin de build | Aucune option sans changer la configuration ; ne rien changer tant que la marge suffit |

Ce qui n'est **pas** en cause : le code (aucun signe d'emballement ; le dernier build complet a réussi le 2026-11-20) et le dossier `mobile/` (exclu du contrôle TypeScript du Web par `tsconfig.json`).

**Vérifications avant le build** : marge ≥ 3 Go et C: ≥ 2 500 Mo au lancement ; aucun `next dev` sur le port 3000 (il partage `.next`) ; une seule session de l'agent sur la copie.

## 2. Préalables

| N° | Préalable | État au 2026-12-10 |
| :---: | :--- | :--- |
| 1 | **G1** déclarée par vous | Proposée (pilotage § 22.1), non déclarée |
| 2 | **D-08** : accepter le contenu de W1. W1 = tout le Web local non publié : lots UX/UI en attente de validation finale, mission corrective M6 et mission A5 (côté Web), notes privées (lecture `getCompanyProducts`, écriture `saveCompanyProductPrivateNote`), route `/auth/confirm`, actions des demandes et des campagnes « fonction d'abord, chemin direct si absente » (fonctionnent avant et après MP-3a et MP-4), adresse publique de la Société | Attendue (pilotage § 5.3 n° 9) |
| 3 | Noms des variables dans Vercel : `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `NEXT_PUBLIC_APP_URL` (ou `NEXT_PUBLIC_SITE_URL`), `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`. **Aucune variable nouvelle** pour W1 ; aucune clé `service_role` dans le code | À vérifier par vous (Vercel inaccessible à l'agent) |
| 4 | Tests unitaires du Web | 190 / 190 le 2026-12-07 ; code Web inchangé depuis ; relancés au début de la séance |
| 5 | Sauvegarde après la 035 | Aucune. La séance n'écrit pas en base : la règle de fraîcheur ne l'impose pas. Recommandée avant la publication, pour garder l'état « 035 sans W1 » (décision) |

## 3. Déroulé et points d'arrêt

| Ordre | Opération | Exécutant | Autorisation |
| :---: | :--- | :--- | :--- |
| 1 | Contrôles du poste (marge, C:, D:, port 3000) ; fermeture de Chrome, Notion, Telegram | Vous, ou l'agent sur votre demande | « Séance 3 : contrôles » |
| 2 | Copie neuve du projet sur D: : `D:\radiza-build-w1\Marché agricole`, sans `.git`, `.next` ni `mobile` ; empreintes de tous les fichiers comparées à l'original (outils `D:\radiza-build-officiel\_controle` : `empreintes.mjs`, `comparer.mjs`). La copie du 2026-11-20 reste en place, intacte | Agent | « Copie W1 » |
| 3 | Tests unitaires du Web (`npm run test:unit`) dans la copie | Agent | Comprise dans 2 |
| 4 | **Build** : `npm run build` (script officiel) depuis la copie, sous `surveillance.mjs` (arrêt si marge < 1 000 Mo ou C: < 1 000 Mo) ; TEMP, TMP et cache npm sur D: ; `NEXT_TELEMETRY_DISABLED=1`. Attendu : code 0, `BUILD_ID`, aucune erreur de type ; liste des routes comparée aux dossiers de `src/app` (la référence du 2026-11-19, 53 routes, est antérieure à `/auth/confirm`) | Agent | « Build W1 » |
| 5 | Facultatif : essai local `next start` dans la copie, en lecture (connexion d'un compte Société d'essai, page Produits) | Agent puis vous | Décision séparée (lit la production) |
| 6 | Publication : commit, push et fusion selon votre processus (branche `preparation/deploiement-v1`), puis déploiement Vercel. L'agent vous présente la liste des fichiers concernés, sans commande Git | **Vous** | Votre décision |
| 7 | Recette en ligne avec les comptes d'essai (§ 4) | Vous | — |
| 8 | Contrôles après, en lecture : API publique (table privée toujours 401, aucune note visible dans le catalogue) ; `controle-035.sql` (aucune note héritée) ; Security Advisor | Agent (`execute_sql` en lecture, clé `anon`) | « Contrôles après W1 » |
| 9 | Rapport ; G2 proposée (non déclarée) | Agent | Votre validation explicite de la sécurité |

Arrêt immédiat, sans nouvel essai : surveillance déclenchée ; erreur de build ou de type ; échec d'un test ; page en panne pendant la recette ; contrôle après non conforme.

## 4. Recette en ligne (comptes d'essai existants, aucun compte créé)

| Espace | Parcours | Attendu |
| :--- | :--- | :--- |
| Société | Produits : écrire une note interne, recharger, la modifier, la vider | Note réaffichée ; une note vide supprime la note ; aucune erreur « Lecture des notes internes des produits impossible » |
| Société | Productions, campagnes (création, statut, report), dépôts, commandes reçues | Inchangé par rapport à la version actuelle |
| Revendeur | Flux, campagnes, commande avec choix du dépôt, demandes (création, modification, annulation) | Inchangé ; les demandes passent par le chemin direct tant que MP-3a n'est pas appliquée |
| Société et Revendeur | Profil, adresse publique de la Société | Affichage attendu |
| Sans rôle | Ne pas terminer l'onboarding d'un compte `unassigned` : cela attribuerait un rôle définitif à un compte d'essai | Ouverture de l'écran seulement |
| Visiteur | Pages publiques, catalogue | Aucune note visible |

## 5. Retour arrière

W1 ne change pas la base. En cas de panne : redéploiement de la version précédente dans Vercel (par vous). La version précédente fonctionne avec la 035 (vérifié les 2026-12-09 et 2026-12-10), avec les deux effets connus sur les notes.

## 6. Risques

* **Build de Vercel différent du build local** (version de Node, variables) : comparer la version de Node de Vercel à celle de la copie avant la publication ; vérifier les noms des variables (préalable 3).
* **Contenu de W1 volumineux** (nombreux fichiers non commités, Web, mobile et documentation) : D-08 doit être rendue en connaissance de cause ; `mobile/` est dans le dépôt mais hors du build du Web.
* **Middleware non détecté** (S-06, `middleware.ts` à la racine alors que l'application est dans `src/app`) : comportement inchangé par W1 ; la protection repose sur les layouts et la RLS ; correction prévue avant la publication (G5).
* **036 à ne pas appliquer avant l'observation de W1** : elle casserait la version actuelle, qui lit encore la colonne héritée.

## 7. Ce que la séance 3 ne fait pas

Aucune migration (036, 038 et suivantes) ; aucune connexion du mobile (G2) ; aucune modification de configuration Auth ou SMTP ; aucune reconstruction de la référence C2.
