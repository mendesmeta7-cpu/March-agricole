# S-06 — Middleware non compilé : diagnostic et recommandation

*Memory Bank — Plateforme Agricole V1 Expérimentale*
*Établi le 2026-12-11, à la demande du propriétaire, après le build de W1 (pilotage § 22.5) et l'essai local `next start`. **Rien n'a été modifié** : ni code, ni configuration, ni production.*

Niveaux de preuve : **[C]** code lu ; **[B]** constaté sur le build ou l'essai local du 2026-12-10/11 ; **[J]** journaux de production lus ; **[S]** fonctionnement documenté de Supabase, réglage réel non relevé ; **[D]** déduction.

---

## 0. En bref

| | |
| :--- | :--- |
| Constat | Le middleware de session n'est pas compilé : il ne s'exécute jamais, ni en local ni, très probablement, en production [B][D] |
| Cause | `middleware.ts` est à la racine du projet, alors que Next 15 le cherche dans `src/`, dossier parent de `src/app` [C] |
| Sécurité des données | **Pas de faille ouverte** : l'accès est contrôlé par les layouts et les pages côté serveur, et par la RLS en base [C][B] |
| Effet sur l'usage | Session non rafraîchie de façon durable (risque de déconnexions inattendues, déduit, non observé) ; quelques redirections de confort absentes |
| Risque pour W1 | **Aucun risque nouveau** : W1 ne touche ni au middleware ni au client navigateur ; le comportement reste celui de la production actuelle |
| Recommandation | **Publier W1 sans corriger S-06**, puis corriger S-06 dans un lot dédié, testé à part, avant les vrais utilisateurs (G5, qui l'exige déjà) |

## 1. Constat et preuves

1. **Build de W1 du 2026-12-10** : `.next/server/middleware-manifest.json` contient `"middleware": {}` et le tableau des routes n'a pas de ligne « Middleware » [B]. Même constat au build du 2026-11-20.
2. **Cause** : Next 15.5.28 cherche le fichier dans le dossier parent de `app`, donc dans `src/`. Or `src/middleware.ts` n'existe pas ; le fichier est `middleware.ts` à la racine, depuis le 2026-09-09 [C].
3. **Essai local du 2026-12-11** (visiteur sans session, `next start`) [B] :
   * les 11 pages protégées essayées sous `/dashboard` répondent 200, puis redirigent vers `/login` par la page elle-même (instruction `NEXT_REDIRECT` et balise de rafraîchissement). Un middleware aurait répondu par une redirection 307 avant tout rendu ;
   * la cible est celle du layout, pas la page demandée : `/dashboard/company/products` mène à `/login?redirect=/dashboard/company` ;
   * `/onboarding` répond 307 vers `/login` : c'est la page qui redirige ;
   * aucune donnée dans ces réponses (0 identifiant, 0 adresse e-mail, aucun libellé d'espace connecté) ;
   * **effet de bord constaté** : le journal du serveur montre une erreur `TypeError: Cannot read properties of null (reading 'id')` sur `/dashboard/reseller`. Le layout redirige bien, mais la page, rendue en parallèle, lit `user!.id` sans vérifier qu'un utilisateur est connecté (`src/app/dashboard/reseller/page.tsx`, ligne 25 ; même code dans la copie du 2026-11-20). La réponse reste une redirection vers `/login`, sans donnée. Chaque visite sans session sur cette page produit cependant une erreur serveur dans les journaux. Un middleware actif arrêterait la requête avant la page. La correction locale tient en une ligne (`if (!user) redirect("/login?redirect=/dashboard/reseller")`, comme dans les autres pages). **Proposée, non appliquée.**
4. **Production** : Vercel compile la même arborescence, donc le défaut y est très probablement le même [D]. À confirmer, si vous le souhaitez, dans le journal de build de Vercel (absence de ligne « Middleware »).

## 2. Ce que le middleware devait faire, et ce qui le remplace

Le middleware (`src/lib/supabase/middleware.ts`, fonction `updateSession`) devait s'exécuter à chaque requête [C].

| N° | Rôle prévu | Remplacé aujourd'hui par | Conséquence concrète |
| :---: | :--- | :--- | :--- |
| 1 | Rafraîchir la session et réécrire les cookies à chaque requête | Rien de durable pendant la navigation (§ 3) | Risque de déconnexion environ une heure après la connexion, pour qui navigue sans enregistrer [D][S] |
| 2 | `/dashboard/*` sans session : `/login?redirect=<page demandée>` | Layouts et pages : `/login?redirect=<espace>` ou `/login` [C][B] | Accès refusé correctement. Le lien profond est perdu : après connexion, retour à l'accueil de l'espace |
| 3 | Profil illisible : `/login?error=profile_missing` | Layouts : `/unauthorized` [C] | Message différent ; aucune faille |
| 4 | Compte sans rôle ou onboarding non terminé sur `/dashboard/*` : `/onboarding` | Layouts : `/unauthorized` ; page `/dashboard` : `/unauthorized` [C] | Un compte `unassigned` voit « Accès non autorisé » au lieu d'être guidé vers l'onboarding. Rôle et statut changent ensemble (`complete_user_onboarding` et le déclencheur `prevent_profile_role_escalation`) : un compte au rôle attribué a fini son onboarding |
| 5 | Cloisonnement par rôle (Société, Revendeur, Administration) | Layouts `company`, `reseller`, `admin` (rôle lu côté serveur) et RLS [C] | Maintenu. Seule différence : un administrateur envoyé vers `/dashboard/company` voit `/unauthorized` au lieu d'être renvoyé vers `/dashboard/admin` |
| 6 | Aiguillage de `/dashboard` et `/dashboard/notifications` | Les deux pages font le même aiguillage [C] | Aucune |
| 7 | `/onboarding` : visiteur vers `/login`, compte terminé vers son espace | La page fait les deux [C][B] | Aucune |
| 8 | Utilisateur connecté sur `/login` ou `/register` : vers son espace | Rien [C] | Le formulaire de connexion s'affiche à un utilisateur déjà connecté. Gêne mineure |
| 9 | `/register?error=no_account_google` : purge des cookies résiduels | `/auth/callback` ferme déjà la session et purge les cookies avant cette redirection (AUTH-5.16) [C] | Seconde barrière absente, première en place |

## 3. Rafraîchissement de la session (point n° 1)

* **Côté serveur** [C] : `src/lib/supabase/server.ts` ignore l'écriture des cookies dans les composants serveur (`setAll` dans un `try … catch` vide). À chaque page, la session est rafraîchie en mémoire si le jeton d'accès a expiré, mais les nouveaux cookies ne sont pas renvoyés au navigateur. Ils ne le sont que lors d'une action serveur (un formulaire envoyé) ou d'une route (`/auth/callback`, `/auth/confirm`).
* **Côté navigateur** [C] : le client Supabase n'est créé qu'à la déconnexion, au bouton Google et dans le sélecteur de géographie. Aucun composant ne rafraîchit la session en continu pendant la navigation.
* **Conséquence probable** [S][D] : passé la durée du jeton d'accès (une heure par défaut), chaque page rendue tente un rafraîchissement avec le même jeton de rafraîchissement, déjà échangé par la page précédente. Supabase fait tourner ces jetons. Au-delà du délai de réutilisation (10 secondes par défaut), la réutilisation d'un jeton déjà échangé est refusée, et la session entière est révoquée si la détection est active (réglage par défaut). L'utilisateur est alors renvoyé vers `/login`. Enregistrer un formulaire, en revanche, réécrit les cookies et prolonge la session.
* **Limites de la preuve** : ces réglages ne sont pas relevés (fiche 16 de la sauvegarde du 2026-12-10 : « À relever »). Les journaux Auth de production ne couvrent qu'environ 24 heures : au 2026-12-11, 3 rafraîchissements, tous réussis, et aucun refus [J]. **Rien ne prouve ni n'exclut** des déconnexions réelles. Votre expérience des comptes d'essai est l'indice le plus direct : avez-vous déjà été renvoyé vers la page de connexion sans l'avoir demandé, après une longue navigation ?

## 4. Ce qui protège réellement aujourd'hui

1. **Layouts des espaces** : `getUser()` côté serveur (jeton vérifié auprès de Supabase), puis lecture du rôle ; redirection vers `/login` ou `/unauthorized` [C]. Vérifié en visiteur sur 11 pages protégées et `/onboarding` [B].
2. **Contrôles dans les pages** : la plupart des pages des espaces revérifient l'utilisateur (`redirect("/login?redirect=…")`) [C]. Cela compte lors d'une navigation interne, où le layout n'est pas réexécuté.
3. **Actions serveur** : dans `src/lib/actions/`, chaque action exportée des espaces relit l'utilisateur (campagnes 7/7, demandes 6/6, commandes 6/6, productions 6/6, produits 5/5, etc.) ; celles de `auth.ts` (connexion, inscription), par nature, non. Les écritures passent par la RLS ou par des fonctions qui contrôlent l'appelant [C].
4. **RLS** sur les tables de l'application : sans session valide, aucune donnée privée n'est lisible, quel que soit le chemin.

Dans cette architecture, le middleware n'est pas une barrière de sécurité : son absence n'ouvre aucun accès aux données.

## 5. Risques pour W1

* **W1 ne modifie pas le mécanisme** : `middleware.ts` (2026-09-09), `src/lib/supabase/middleware.ts` (2026-10-26) et `src/lib/supabase/client.ts` (2026-09-09) sont antérieurs à la mise en ligne du 6 novembre. W1 modifie en revanche des layouts (`company`, `reseller`, `admin`) et `server.ts`, qui portent la protection. L'essai local confirme qu'ils refusent l'accès aux visiteurs [B]. La recette en ligne avec les comptes d'essai couvrira les espaces connectés.
* **`/auth/confirm`**, nouvelle dans W1, écrit et purge ses cookies elle-même : elle ne dépend pas du middleware. Essai local : liens incomplets ou d'un autre type refusés, faux jetons refusés par Supabase, destination extérieure ignorée, réponses `no-store` [B].
* **W1 ne crée ni n'aggrave S-06** : le comportement de session est celui de la production actuelle.
* **Corriger S-06 dans W1 serait plus risqué que le reporter** : activer le middleware change le comportement de chaque requête (redirections, lecture du profil à chaque page des espaces, rafraîchissement de session). Mêlé à W1, un défaut serait plus difficile à attribuer, et un retour arrière annulerait les deux. Cela imposerait aussi un nouveau build et un nouvel essai.

## 6. Recommandation

**Publier W1 sans corriger S-06**, puis corriger S-06 dans un **lot dédié**, juste après l'observation de W1 et avant tout utilisateur réel. La feuille de route place déjà S-06 parmi les conditions de G5. Le niveau de priorité monte si vous avez déjà constaté des déconnexions inattendues.

Contenu proposé pour ce lot (**non réalisé**, à autoriser) :

1. Faire compiler le middleware : fichier `src/middleware.ts` (déplacé ou réexportant `updateSession`), filtre de chemins inchangé.
2. Contrôle préalable en lecture (`execute_sql`, autorisation séparée) : nombre de profils dont le rôle est `company`, `reseller` ou `admin` mais dont `onboarding_status` n'est pas `completed`. Le middleware les enverrait vers `/onboarding` : ce nombre doit être nul.
3. Vérifier les parcours qui passent par le middleware : `/auth/callback`, `/auth/confirm`, récupération du mot de passe jusqu'à `/reset-password`, connexion Google sans compte, compte `unassigned`, administrateur.
4. Tests unitaires des décisions de redirection ; build ; essai local `next start` ; recette en ligne.
5. Coût attendu : une lecture du profil à chaque page des espaces, exécutée en périphérie par Vercel.
6. Retour arrière : retirer `src/middleware.ts` et redéployer.

## 7. Décision attendue

| Option | Effet |
| :--- | :--- |
| **A (recommandée)** | Publier W1 tel quel ; lot S-06 dédié ensuite, avant G5 |
| B | Corriger S-06 avant de publier W1 : nouveau lot, nouveau build, nouvel essai ; W1 retardée |
| C | Reporter S-06 jusqu'à la préparation de G5, sans lot intermédiaire |

**Décision rendue le 2026-12-11 : option A** (« Option A pour s-06 et les lots », ADR-092). Le lot S-06 dédié (§ 6) reste à autoriser, ainsi que sa lecture préalable par `execute_sql`.

## 8. Résultat du lot S-06 (2026-12-15, ADR-103 ; local, non déployé)

Réalisé dans la mission « finalisation du Web » (pilotage § 25), en local et sur `radiza-essai` seulement.

| Point du § 6 | Résultat |
| :--- | :--- |
| 1. Faire compiler le middleware | **Fait** : `middleware.ts` déplacé vers `src/middleware.ts`, filtre de chemins inchangé. Règles extraites dans `src/lib/auth/routeGuard.ts` (logique pure) |
| 2. Contrôle préalable des profils | **Fait sans accès à la production** : sauvegarde scellée `2026-12-14_022501Z` (comptages) : 14 comptes dotés d'un rôle, tous `completed` ; 3 `unassigned` / `pending`. Essai : 4 profils, tous `completed` |
| 3. Parcours qui passent par le middleware | En visiteur : vérifiés (`next dev`, essai). Connectés : à faire par le porteur du projet (pilotage § 25.5) |
| 4. Tests, build, essai, recette | Tests unitaires des décisions : 14 tests. `tsc` ciblé : code 0. Middleware compilé pour Edge par `next dev`. **`next build` non lancé** (mémoire) ; recette en ligne après W3 |
| 5. Coût | Une lecture du profil par page des espaces, de `/onboarding`, `/login` et `/register` pour un utilisateur connecté ; aucune pour les pages publiques ni pour les actions serveur |
| 6. Retour arrière | Remettre le fichier à la racine (ou retirer `src/middleware.ts`) et redéployer |

Écarts avec le § 2, voulus :
* `?redirect=` porte la page demandée avec sa requête (n° 2) ;
* profil illisible : `/login?error=profile_missing` ; compte sans rôle : `/onboarding` (n° 3 et n° 4, comme prévu à l'origine) ;
* appels d'actions serveur (en-tête `next-action`) jamais redirigés : le client Next rejouerait le POST sur la page cible. La session est tout de même rafraîchie.

S-06 sera fermé après le déploiement de W3 et sa recette en ligne. Critères : ligne « Middleware » dans le journal de build de Vercel, et une session de plus d'une heure sans déconnexion.

### 8.1 Recette connectée sur l'essai (2026-12-16 au 2026-12-18)

Point 3 du tableau ci-dessus : fait. Le porteur du projet a mené les parcours connectés sur `radiza-essai` ; l'agent a vérifié chaque résultat dans la base et les journaux de l'essai (pilotage § 25.8, ADR-103 suite).

* Session reprise par le middleware après l'expiration du jeton, onglet fermé (agent « Next.js Middleware », rotation propre). Reprise aussi après environ 22 heures d'inactivité.
* Action serveur envoyée avec un jeton expiré depuis environ 21 h 45 : session renouvelée par le middleware, puis action exécutée, sans redirection.
* Session révoquée : renouvellement refusé, action refusée par son propre message, page suivante renvoyée vers `/login?redirect=…`, retour à la page après reconnexion.
* Réinitialisation du mot de passe : vérificateur PKCE préservé à travers le middleware.
* Lot 1 validé par le porteur du projet le 2026-12-18.

Restent les critères de fermeture du § 8 : ligne « Middleware » dans le journal de build de Vercel au déploiement de W3, puis recette en ligne.

### 8.2 Déploiement W3 (2026-12-18)

* Déployé par le porteur du projet : commit `2cefb63`, PR n° 8, `main` = `b182ae0` ; contenu vérifié en lecture seule (pilotage § 25.9).
* En production, une requête anonyme sur `/dashboard/company/orders` reçoit un 307 vers `/login?redirect=%2Fdashboard%2Fcompany%2Forders` : le middleware s'exécute.
* Critères de fermeture du § 8 encore à prouver, reportés aux recettes finales par décision du porteur du projet : ligne « Middleware » du journal de build de Vercel ; session de plus d'une heure sans déconnexion en production (L5).
