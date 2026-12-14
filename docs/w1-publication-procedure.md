# Publication de W1 : procédure préparée

*Préparée le 2026-12-11 par l'agent, à la demande du porteur du projet. **Rien n'est exécuté** : aucune commande Git, aucun push, aucun déploiement, aucune modification de configuration. Les commandes Git ci-dessous sont à lancer par le porteur du projet, après relecture.*

Sources : dépôt local (fichiers et dates seulement), `docs/mobile-development-guide.md` § 7.2 (enquête Git du 2026-11-20), pilotage § 20.3 et § 22.5 à 22.7, documentation officielle de Vercel consultée le 2026-12-11 (liens au § 8).

## 0. En bref

*Mise à jour du 2026-12-12 (ADR-094) : **W1 est publiée**. Le porteur du projet a fait le commit W1 `eb97573`, puis la PR n° 5, fusionnée dans `main` le 2026-12-12 à 00:40 UTC (`6b7988e`). Cette procédure sert désormais d'archive. Les valeurs fondées sur des références locales périmées sont corrigées aux § 0, 3, 9, 10 et 11.*

| Point | Réponse |
| :--- | :--- |
| Version de Node sur Vercel | **24.x**, retenue le 2026-12-11 (§ 1). Réglée par vous : le déploiement « Current » tourne en Node.js 24.x (confirmé le 2026-12-12) |
| Branche | `preparation/deploiement-v1`, puis fusion dans `main`, branche de production de Vercel par défaut (§ 2) |
| Commit de la production | **Depuis le 2026-12-12 : `6b7988e`**, fusion de W1 ; « Current » confirmé par vous. Avant W1 : probablement `0bff73a`, fusion de la PR n° 4 du 2026-11-20 ; c'est le point de retour arrière, à relever dans Vercel. ~~Attendu `473d45b` (tête de `main`)~~ : valeur tirée de références locales périmées (§ 3, § 9) |
| Fichiers du prochain commit | **Vérifiés avec Git le 2026-12-11 : 408 entrées** (96 modifiées, 311 ajoutées, 1 renommée) ; liste validée de 409 chemins (§ 9). Les estimations du § 4 sont remplacées par le § 9. Le commit W1 `eb97573` publié contient exactement ces 408 entrées |
| Commandes et fusion | § 10 (commandes exactes) et § 11 (Pull Request, prévisualisation, fusion) : **exécutés par vous**, W1 publiée le 2026-12-12 |
| À ne pas publier | Rien à exclure à la main : les fichiers sensibles sont déjà ignorés, `.claude/scheduled_tasks.lock` compris (§ 9). **Dépôt rendu privé par le porteur du projet le 2026-12-11** (option A du § 5) : `pending/` et l'audit peuvent rester |
| Déploiement automatique | Push sur une autre branche que `main` : déploiement de **prévisualisation**. Push ou fusion sur `main` : déploiement de **production**, sauf réglage contraire dans Vercel (§ 6) |

## 1. Node.js

**Constat.** Le dépôt ne fixe aucune version : ni champ `engines` dans `package.json`, ni `.nvmrc`, ni `vercel.json`. Vercel applique donc le réglage du projet (Settings › Build and Deployment › Node.js Version), que l'agent ne peut pas lire. Versions proposées par Vercel : **26.x (par défaut pour les nouveaux projets), 24.x, 22.x** ; les versions impaires, comme 25.x, ne le sont pas. Next.js 15.5.28 demande Node `>= 20`. Les deux builds locaux de W1 ont été faits avec Node 25.2.1 : **ils ne reproduisent donc pas exactement le build de Vercel**.

**Recommandation : 24.x** (retenue par le porteur du projet le 2026-12-11, ADR-093 ; build de vérification avec Node 24 : pilotage § 22.9).

* Version LTS, maintenue jusqu'en avril 2028 ; 22.x arrive en fin de maintenance en avril 2027.
* Déjà présente sur le poste, en version portable : `D:\radiza-mobile-env\node-v24.22.3-win-x64`, utilisée pour le mobile. Un build de vérification de W1 avec cette version est possible sans rien installer.
* 26.x est la version par défaut des nouveaux projets Vercel, mais elle est plus récente, absente du poste, et son usage avec Next.js 15.5 est moins éprouvé. Elle pourra être adoptée plus tard, avec une mise à jour de Next.js.

**Application (non faite, à votre décision).** Deux manières :

| Manière | Effet | Changement dans le dépôt |
| :--- | :--- | :--- |
| Réglage du projet dans Vercel : Node.js Version = 24.x | S'applique au déploiement suivant | Aucun |
| `"engines": { "node": "24.x" }` dans `package.json` | Prime sur le réglage du projet ; décision versionnée | Oui (nouveau fichier modifié, sans effet sur le build) |

Avant tout, relevez la version actuellement réglée dans Vercel. Si c'est 20.x (retirée des versions proposées), le prochain déploiement ne pourrait pas l'utiliser : le changement serait alors obligatoire.

**Conséquences d'un changement de version locale.**

| Option | Conséquences |
| :--- | :--- |
| **A (recommandée)** : garder Node 25.2.1 sur le poste ; refaire seulement un build de vérification dans `D:\radiza-build-w1` avec Node 24.22.3 portable | Aucune installation, aucun changement de `PATH` ni du dépôt. `node_modules` reste valable : les binaires de Next.js (SWC) ne dépendent pas de la version de Node. Ne pas lancer `npm install` avec cette version : son npm pourrait réécrire `package-lock.json`. Coût : environ 3 minutes de build, une marge de mémoire de 2,5 Go (fermer Chrome, Notion, Telegram) et un court essai `next start` |
| B : remplacer Node 25 par Node 24 sur tout le poste | Installation avec droits d'administrateur ; touche tous les projets, les terminaux de VS Code, votre `next dev`, les paquets npm globaux et les scripts de contrôle qui appellent `C:\Program Files\nodejs` ; réversible. Les tests unitaires (`node --test` sur des fichiers `.ts`) fonctionnent avec Node 24 |
| C : ne rien changer localement | Écart de version accepté entre le poste (25) et Vercel (24 ou 26). Risque faible (aucune dépendance native liée à la version de Node), mais non vérifié |

## 2. Branche et enchaînement

* **Branche de travail** : `preparation/deploiement-v1`. Au début de la session du 2026-12-11, le dernier commit local était `c0b4889` (« nouveau depot »), poussé le 2026-11-20 à 00:59.
* **Branche de production de Vercel** : `main` par défaut ; à confirmer dans Vercel (Settings › Environments › Production › Branch Tracking).
* **Divergence possible** : le 2026-11-20, `main` local a été avancé à `473d45b` par `pull origin main`. Ce commit ne figure pas parmi les 5 derniers commits de la branche de préparation. `main` peut donc contenir des commits absents de la branche de préparation. À vérifier par vous avant la fusion :

```
git fetch origin
git log --oneline origin/main..HEAD      # commits à publier
git log --oneline HEAD..origin/main      # commits de main absents de la branche : s'il y en a, la fusion peut demander un arbitrage
```

**Enchaînement recommandé** : commit sur `preparation/deploiement-v1`, push, déploiement de prévisualisation automatique et lecture de son journal de build, demande de fusion vers `main`, fusion, déploiement de production automatique, recette en ligne. Un push direct sur `main` est déconseillé : il publie sans étape de prévisualisation.

## 3. Commit de référence de la version en production

L'agent ne peut pas l'établir : l'état de GitHub et de Vercel n'a pas été consulté, et les références locales peuvent être en retard (constat du 2026-11-07 : `main` local `a8cd7cf`, GitHub `3937b1c`). Faits connus : `main` = `473d45b` localement depuis le 2026-11-20 ; branche de préparation = `c0b4889`.

**À relever par vous avant tout commit** : Vercel › Deployments › déploiement de production marqué « Current » : branche et SHA du commit. Notez-le. C'est la version de retour arrière (« Instant Rollback » ou promotion du déploiement précédent), compatible avec la base actuelle (vérifié les 2026-12-09 et 2026-12-10, procédure de la séance 3 § 5).

**Corrigé le 2026-12-12 (§ 9, ADR-094).** Le contrôle après W1 a lu GitHub, avec `ls-remote` et un clone jetable hors du dépôt.
* Depuis le 2026-11-20, `main` valait `0bff73a` : la fusion de la PR n° 4, qui apportait `c0b4889`. Les « faits connus » ci-dessus reposaient sur des références locales périmées.
* Avant W1, la production servait donc probablement `0bff73a`. Ce déploiement est le point de retour arrière de W1 : déploiement de production qui précède « Current » dans Vercel › Deployments, à relever par vous.
* Depuis le 2026-12-12, la production sert `6b7988e` (« Current », confirmé par vous).
* W1 n'a appliqué aucune migration : un retour arrière ne demanderait aucune opération en base.

## 4. Fichiers du prochain commit

**Estimation sans Git**, d'après les dates de modification postérieures aux retours de branche du 2026-11-20 (02:04:14) et en excluant les chemins ignorés. Liste complète : `D:\radiza-build-w1\_controle\fichiers-depuis-c0b4889.tsv` (hors dépôt). Elle concorde avec l'état Git affiché au début de la session. Votre `git status` fait foi.

| Zone | Fichiers | Contenu |
| :--- | ---: | :--- |
| `src/app` | 7 | Layouts Société et Revendeur, profil, produits, tableau de bord Revendeur (A-2), fiche de production, `/auth/confirm` (nouvelle) |
| `src/components` | 40 | Lots UX/UI, mission corrective M6, A5 Web, notes privées, adresse publique |
| `src/lib` | 17 | Actions (demandes, campagnes, produits, connexion), lecture des notes privées, `confirmLink`, utilitaires |
| `next.config.mjs` | 1 | A-1 |
| `tests/unit` | 10 | Plusieurs nouveaux fichiers (dont `authConfirm`, `w1EssaiLocalAnomalies`, `w2CampagnesRpc`, `w2DemandesRpc`) : `git status` les marquera `??` |
| `supabase/migrations` | 3 | 034 (`20261118000034_revoke_anon_select_campaign_depots.sql`, déplacée sans modification : **absente de l'estimation**), 035, 037 : appliquées en production (37 fichiers = 37 lignes d'historique) |
| `supabase/pending` | 18 | Migrations préparées, non appliquées (036, 038 à 044, retours arrière, inventaire et correction des contacts). **Retraits** : 034, 035 et 037, déplacées vers `migrations/` (non visibles par les dates) |
| `supabase/operations`, `supabase/tests` | 3 + 12 | Scripts C1, tests SQL de banc |
| `docs` | 25 | Memory Bank, rapports, procédures (dont ce document, à ajouter) |
| Racine | 1 | `AGENTS.md` |
| `mobile/` | 279 | Radiza Mobile ; hors du build du Web |
| `.claude/` | 1 | **À exclure** (§ 5) |

Fichiers sans changement : `package.json` et `package-lock.json`. Les dépendances du Web sont donc les mêmes que celles de la production actuelle.

## 5. Ce qui ne doit pas être publié

| Élément | État | Action |
| :--- | :--- | :--- |
| `.claude/scheduled_tasks.lock` | Fichier de verrou de Claude Code. **Correction du 2026-12-11 (§ 9)** : il est déjà ignoré par `.git/info/exclude`, une règle locale | Aucune action. Il n'est pas dans la liste validée |
| `supabase/.temp/` | Fichier de la CLI Supabase (version seulement), non ignoré, ancien | S'il apparaît dans `git status`, ne pas l'ajouter |
| `.env.local`, `mobile/.env`, `.next/`, `node_modules/`, `*.tsbuildinfo`, `next-env.d.ts`, `.vercel` | Ignorés par les `.gitignore` | Vérifier qu'ils n'apparaissent pas dans `git status` |
| Sauvegardes, relevés, copies (R:, S:, `D:\radiza-*`) | Hors du dépôt | Aucune |

**Recherche de secrets** dans les fichiers candidats et les deux `.env.example` (valeurs jamais affichées) : aucun jeton JWT, aucune clé `sb_secret_`, aucune adresse PostgreSQL avec mot de passe, aucune clé privée. Les numéros de téléphone sont des exemples (`+243 81 234 5678`) ou des valeurs de test. Les adresses e-mail sont fictives (`*.invalid`, `example.com`, domaines d'exemple), sauf l'identifiant du compte administrateur `admin@marcheagricole.cd`, déjà cité dans d'anciennes entrées de la documentation.

**Confidentialité : le dépôt GitHub est public** (réponse du porteur du projet, 2026-12-11). Ce qui deviendrait public avec ce commit, en plus du code :

| Contenu | Pourquoi c'est sensible |
| :--- | :--- |
| `supabase/pending/` : 038 (S-09, S-10, OBS-1 à OBS-4), MP-6 (S-12), MP-3b (S-04), MP-5, avec leurs tests dans `supabase/tests/` | Ces corrections ne sont **pas appliquées**. Leurs en-têtes décrivent les fuites encore ouvertes en production, fonction par fonction, et les tests montrent comment les constater. Exemple : zones de livraison de toutes les campagnes lisibles sans compte ; écriture directe des demandes ; fonctions qui renseignent un tiers sur des commandes |
| `docs/supabase-integration-audit.md`, `docs/revue-security-definer-propositions.md`, `docs/security-rules.md`, rapports de lots et de séances | Constats S-01 à S-15 avec leur état, dont ceux encore ouverts |
| `docs/pilotage-missions-A-B.md`, procédures de séance | Méthodes d'exploitation de la base, identifiant du projet, empreintes ; peu exploitable seul |
| Adresse du compte administrateur | Déjà citée dans d'anciennes entrées publiques ; facilite seulement le ciblage de ce compte |

L'URL du projet Supabase et la clé `anon` sont publiques de toute façon (fichiers du navigateur) : la protection repose sur la RLS. C'est précisément le détail de ses lacunes actuelles que ces fichiers publieraient. Rendre le dépôt privé ne retire pas ce qui a déjà été publié (copies, clones, historique). Les fichiers listés ici sont postérieurs au dernier push connu (2026-11-20), à confirmer par `git status`.

| Option | Effet | Conséquences |
| :--- | :--- | :--- |
| **A (recommandée)** | Rendre le dépôt **privé** avant le push (GitHub › Settings › Danger Zone › Change visibility), puis publier tout | Vercel (offre Hobby) déploie depuis un dépôt privé **s'il appartient à votre compte personnel** ; un dépôt d'organisation GitHub demande l'offre Pro. Pour un dépôt privé, Vercel Hobby peut refuser un déploiement dont l'auteur du commit n'est pas le propriétaire du compte. Or l'identité Git locale affichée est « Votre Nom » : vérifiez `git config user.name` et `user.email` (adresse liée à votre compte GitHub) avant le commit |
| B | Garder le dépôt public ; ne publier que le code de W1 et les documents non sensibles ; laisser hors du commit `supabase/pending/`, les tests SQL de vulnérabilité et les documents de sécurité, jusqu'à l'application des corrections | Commit partiel délicat (fichiers de `docs/` déjà suivis et modifiés), Memory Bank en partie hors de Git, risque d'ajout par erreur plus tard ; un `.gitignore` adapté serait une modification à autoriser |
| C | Garder le dépôt public et tout publier | **Déconseillé** : publie le mode d'emploi des fuites ouvertes avant leur correction |

## 6. Configuration Vercel et déploiement automatique

* **Configuration** : aucun `vercel.json` ni dossier `.vercel` ; tout est dans les réglages du projet. Next.js est détecté automatiquement. Commande de build : `npm run build` (script du dépôt, tas de 4 096 Mo). Installation par npm à partir de `package-lock.json`, inchangé. Version de Node : celle du réglage du projet (§ 1).
* **Variables d'environnement** (noms seulement) : `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `NEXT_PUBLIC_APP_URL`, `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`, `NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME`. **Aucune nouvelle pour W1.** En production, `NEXT_PUBLIC_APP_URL` doit valoir l'adresse publique du site : `/auth/confirm` s'en sert pour ses redirections. Les déploiements de prévisualisation utilisent les variables de l'environnement « Preview » : vérifiez qu'elles existent, sinon le build de prévisualisation échouera ou pointera ailleurs.
* **Après un push** : sur `preparation/deploiement-v1`, Vercel crée automatiquement un déploiement de **prévisualisation** (adresse distincte ; protégée par défaut par Vercel Authentication sur les projets récents, sauf réglage d'équipe différent) ; la production n'est pas touchée. Sur `main` (push ou fusion), Vercel crée automatiquement un déploiement de **production**, qui remplace le site public dès qu'il est prêt. Ce comportement peut avoir été modifié dans Settings › Git (étape de build ignorée, déploiements désactivés) : à vérifier, l'agent n'y a pas accès.
* **`mobile/`** : présent dans le dépôt, absent de la copie de build locale. Vercel ne le compile pas : Tailwind ne lit que `src/`, `tsconfig.json` exclut `mobile`, et ce dossier n'est pas un espace de travail npm. Le déploiement de prévisualisation de `c0b4889`, s'il existe dans Vercel, contenait déjà `mobile/` : son résultat le confirme.
* **Supabase** : un push n'applique aucune migration. Les branches Supabase et leur intégration GitHub exigent une offre payante (`docs/test-environment-setup.md`). Les modèles d'e-mail de Supabase restent dirigés vers l'ancien chemin jusqu'à la recette de `/auth/confirm` (décision du 2026-12-03).

## 7. Déroulé proposé (chaque étape sur votre décision)

| N° | Opération | Exécutant |
| :---: | :--- | :--- |
| 0 | Relever dans Vercel le commit de la production actuelle (§ 3), la branche de production, la version de Node, les variables Production et Preview, les réglages Git | Vous |
| 1 | Décider de la version de Node (§ 1) ; si option A, build de vérification avec Node 24 portable et court essai local | Vous, puis l'agent sur autorisation |
| 2 | `git status` ; relecture ; exclusions du § 5 ; vérifier la divergence avec `main` (§ 2) | Vous |
| 3 | Commit sur `preparation/deploiement-v1`, puis push | Vous |
| 4 | Lecture du journal du déploiement de prévisualisation : version de Node, build réussi, 54 routes | Vous (l'agent peut relire un journal que vous lui transmettez) |
| 5 | Demande de fusion vers `main`, fusion, déploiement de production | Vous |
| 6 | Recette en ligne (procédure de la séance 3, § 4), avec la validation des lots P, 6B, 7, finitions et A5 (option A, ADR-092) | Vous |
| 7 | Contrôles en lecture après la publication (API publique, `controle-035.sql`, Security Advisor) | L'agent, sur l'autorisation « Contrôles après W1 » |
| 8 | En cas de panne : retour arrière vers le déploiement noté à l'étape 0 | Vous |

## 8. Sources

* Versions de Node.js sur Vercel : https://vercel.com/docs/functions/runtimes/node-js/node-js-versions
* Déploiements depuis Git : https://vercel.com/docs/git
* Environnements, variables et protection des déploiements : https://vercel.com/docs/deployments/environments

## 9. Vérification Git du 2026-12-11 (lecture seule)

*Sur demande du porteur du projet. Commandes Git **en lecture seule** uniquement (`status`, `diff`, `log`, `ls-tree`, `rev-parse`, `hash-object` sans écriture, `check-ignore`, `ls-files`), lancées avec `GIT_OPTIONAL_LOCKS=0` pour que Git ne réécrive même pas son index. Aucun `add`, `commit`, `fetch`, `push`, `merge`, `reset` ni `checkout`. Le dépôt distant n'a pas été lu : il est privé, `gh` est absent, et le gestionnaire d'identifiants n'a pas d'accès enregistré utilisable sans fenêtre de connexion. Résultats bruts : `D:\radiza-build-w1\_controle\git-*.tsv` et `w1-*.txt` (hors dépôt).*

**Correction du 2026-12-12, après la publication (ADR-094, pilotage § 23.1).** Ce relevé reposait sur les références locales de `main`, périmées depuis le 2026-11-20. L'historique réel a été lu sur GitHub le 2026-12-12, avec `ls-remote` et un clone jetable sans contenu de fichiers, hors du dépôt :

| Commit | Parents | Date (Git, +01:00) | Objet |
| :--- | :--- | :--- | :--- |
| `6b7988e` | `0bff73a`, `eb97573` | 2026-12-12 01:40 (00:40 UTC) | Fusion de la PR n° 5 (W1) ; arbre identique à celui de `eb97573` |
| `eb97573` | `c0b4889` | 2026-12-11 20:06 | Commit W1 : 408 entrées, exactement la liste validée |
| `0bff73a` | `473d45b`, `c0b4889` | 2026-11-20 01:52 | Fusion de la PR n° 4, qui apportait `c0b4889` |
| `c0b4889` | `439c262` | 2026-11-20 00:58 | « nouveau depot » |

Conséquences :
* **`c0b4889` avait déjà été fusionné dans `main` le 2026-11-20** (PR n° 4). Les lignes « Commits de la branche absents de `main` » et « Écart avec la production » du tableau ci-dessous étaient donc fausses. La PR n° 5 ne portait que le commit W1.
* **Point de retour arrière de W1** : le déploiement de production précédent, probablement `0bff73a` et non `473d45b`. À relever dans Vercel.
* **Production depuis le 2026-12-12** : `6b7988e`. Le porteur du projet a confirmé le déploiement « Current » sur ce commit, avec Node.js 24.x.
* **Autres sections** : les mêmes valeurs périmées figuraient au § 0 (commit de la production), au § 3, au § 10 (valeurs attendues de l'étape 1 : `473d45b`, « 3 1 ») et au § 11 (2 commits, environ 597 fichiers, retour arrière vers `473d45b`). Elles ont été corrigées en place le même jour, sur la seconde autorisation du porteur du projet. W1 étant publiée, la procédure sert d'archive.

| Vérification | Résultat |
| :--- | :--- |
| Branche active | `preparation/deploiement-v1`, `HEAD` = `c0b4889` (« nouveau depot »), suivie par `origin/preparation/deploiement-v1` = `c0b4889` (références locales) |
| `main` | `473d45b` = fusion de la PR n° 3, suivie par `origin/main` = `473d45b` (références locales, dernier `fetch` le 2026-11-20). **Périmé** : sur GitHub, `main` valait `0bff73a` depuis le 2026-11-20 (PR n° 4) ; il vaut `6b7988e` depuis le 2026-12-12 (PR n° 5) |
| Commits de `main` absents de la branche | 3 commits de fusion (`3937b1c`, `ef13baf`, `473d45b`, PR n° 1 à 3) ; **leur contenu est identique** à `439c262` (`git diff 439c262 473d45b` vide) : ils n'apportent aucun changement. **Incomplet** : `0bff73a` (PR n° 4) manquait aussi, faute de `fetch` |
| Commits de la branche absents de `main` | ~~`c0b4889` (269 fichiers : 171 modifiés, 98 ajoutés), poussé le 2026-11-20, **jamais fusionné**~~ **Corrigé le 2026-12-12** : `c0b4889` (269 fichiers : 171 modifiés, 98 ajoutés) avait été fusionné le 2026-11-20 par la PR n° 4 (`0bff73a`). Avant le commit W1, aucun commit de la branche n'était absent de `main` |
| Conflits à la fusion | **Aucun possible** si `origin/main` est toujours `473d45b` : base commune `439c262`, et `main` n'a aucun changement propre depuis. À confirmer après votre `git fetch` (§ 10, étape 1). **Constat du 2026-12-12** : fusion de W1 faite (PR n° 5) ; l'arbre du commit de fusion `6b7988e` est identique à celui du commit W1 `eb97573` |
| Commit en production | ~~Attendu : `473d45b` (tête de `main`, branche de production)~~ **Corrigé le 2026-12-12** : avant W1, probablement `0bff73a`, à relever dans Vercel (point de retour arrière) ; depuis le 2026-12-12, `6b7988e` (« Current », confirmé par le porteur du projet) |
| Écart avec la production | ~~La PR montrera environ **597 fichiers** : `c0b4889` (déjà poussé, non fusionné) + le commit W1~~ **Corrigé le 2026-12-12** : `c0b4889` étant déjà dans `main`, la PR n° 5 ne portait que le commit W1. Seule route nouvelle : `/auth/confirm` |
| État de la copie de travail | 418 entrées dans `git status` : 105 « modifiés », 1 supprimé, 312 non suivis. 9 « modifiés » n'ont **aucun changement de contenu** (même empreinte que dans Git ; date changée lors de leur réécriture en LF le 2026-11-20) : `git add` ne les retiendra pas |
| Déplacement | `supabase/pending/20261118000034_revoke_anon_select_campaign_depots.sql` → `supabase/migrations/`, contenu identique (blob `abffab1d…`) : **renommage R100**. La 035 et la 037 de `pending/` n'avaient jamais été commitées : simples ajouts dans `migrations/` |
| Fins de ligne | `core.autocrlf=true` : Git enregistre en LF. Les avertissements « LF will be replaced by CRLF » ne concernent que le disque local, pas le contenu publié |
| Fichiers ignorés | `.env.local`, `.next/`, `node_modules/`, `mobile/node_modules/`, `tsconfig.tsbuildinfo`, `next-env.d.ts`, `scripts/tmp-reset-admin-password.mjs` (règles du `.gitignore`) ; **`.claude/scheduled_tasks.lock`, ignoré par `.git/info/exclude`** (règle locale, non versionnée). Aucun chemin de la liste validée n'est ignoré |
| Migrations et historique | 37 fichiers dans `supabase/migrations/` = **37 lignes de l'historique de production, mêmes versions et mêmes noms** (`list_migrations`, lecture seule, 2026-12-11) |
| `supabase/pending/` | 18 fichiers, chacun avec un avertissement en tête (« MIGRATION NON APPLIQUÉE » ou « RETOUR ARRIÈRE… NE PAS EXÉCUTER ») ; scripts de contacts en lecture et comptages seulement. Ni `db push` ni `migration up` ne lisent ce dossier ; aucune intégration GitHub de Supabase |
| Secrets dans les 408 fichiers | Aucun jeton JWT, aucune clé `sb_secret_`, aucune adresse PostgreSQL avec mot de passe, aucune clé privée. `mobile/.env.example` sans valeur ; `mobile/app.json` sans clé. Téléphones : exemples ou valeurs de test ; e-mails fictifs, sauf l'identifiant du compte administrateur. Aucun fichier de plus de 1 Mo. Binaires : 3 bannières de l'aperçu mobile, recadrées depuis la page d'accueil du Web |
| Secrets dans l'historique déjà poussé (public jusqu'au 2026-12-11) | 20 jetons JWT, **tous `anon`** (clé publique par nature), retirés par `6b5e24c`. Mots de passe littéraux : celui du compte administrateur (`3108150`), **changé le 2026-11-06** (`docs/security-rules.md`) ; une suite de tests AUTH-6 sur simulateur, avec des comptes fictifs `@radiza.test` ; et **2 valeurs non identifiées** dans `0a66d81` (`scripts/test-phase2.mjs`, septembre) |
| Contrôles automatiques GitHub | Aucun workflow (`.github/` absent) : seul le contrôle de Vercel apparaîtra sur la PR |
| Identité Git locale | **`Votre Nom` avec une adresse `@exemple.com`** (modèle jamais rempli), auteur de tous les commits locaux ; les fusions faites sur GitHub sont signées « Mendes Meta ». Risque pour un dépôt privé sur l'offre Hobby de Vercel : déploiement de prévisualisation bloqué si l'auteur du commit n'est pas reconnu. À régler avant le commit (§ 10, étape 2). **Constat du 2026-12-12** : le commit W1 `eb97573` porte encore l'auteur « Votre Nom » ; la fusion `6b7988e` est signée « Mendes Meta », et le déploiement de production a eu lieu |

**Contenu exact du commit W1** (408 entrées : 96 modifiés, 311 ajoutés, 1 renommé ; liste : `D:\radiza-build-w1\_controle\w1-liste-validee.txt`, 409 chemins en comptant l'ancien emplacement de la 034, SHA-256 `7837e66a975cc366…`) :

| Catégorie | Modifiés | Ajoutés | Total |
| :--- | ---: | ---: | ---: |
| Code Web (`src/`) | 53 | 11 | 64 |
| Configuration Web (`next.config.mjs`) | 1 | 0 | 1 |
| Tests unitaires Web (`tests/unit/`) | 2 | 8 | 10 |
| Migrations Supabase (`supabase/migrations/`) | 0 | 2 + 1 renommé | 3 |
| Supabase `pending/` (non appliquées) | 0 | 18 | 18 |
| Tests SQL (`supabase/tests/`) | 1 | 11 | 12 |
| Opérations C1 (`supabase/operations/`) | 0 | 3 | 3 |
| Documentation et Memory Bank (`docs/`, `AGENTS.md`) | 9 | 18 | 27 |
| Mobile (`mobile/`) | 30 | 240 | 270 |
| **Total** | **96** | **311 + 1** | **408** |

`package.json` et `package-lock.json` (Web) sont inchangés.

## 10. Commandes à exécuter par vous (PowerShell, dans `D:\Marché agricole`), dans cet ordre

*Note du 2026-12-12 (ADR-094) : ces commandes ont été exécutées par vous, et W1 est publiée (commit `eb97573`, fusion `6b7988e`). Les valeurs attendues fondées sur `473d45b` étaient périmées (voir la note de l'étape 1 et le § 9). Section conservée comme archive.*

**Avant tout, dans Vercel** : Settings › Build and Deployment › Node.js Version = **24.x** (ADR-093) ; variables de l'environnement Preview présentes (§ 6) ; commit de la production « Current » relevé (attendu `473d45b` ; **en réalité probablement `0bff73a`**, § 3 et § 9).

**Étape 1 — Branche et état du distant**

```powershell
cd "D:\Marché agricole"
git branch --show-current
#   attendu : preparation/deploiement-v1
git fetch origin
git status -sb | Select-Object -First 1
#   attendu : ## preparation/deploiement-v1...origin/preparation/deploiement-v1   (sans [ahead] ni [behind])
git rev-parse --short origin/main
#   attendu : 473d45b   (périmé : 0bff73a sur GitHub, voir la note ci-dessous)
git rev-parse --short origin/preparation/deploiement-v1
#   attendu : c0b4889
git rev-list --left-right --count origin/main...HEAD
#   attendu : 3   1   (périmé, voir la note ci-dessous)
git diff --quiet 439c262 origin/main; if ($LASTEXITCODE -eq 0) { "main sans changement propre : aucun conflit possible" } else { "ARRET : main a changé" }
```

Si une valeur diffère, **arrêtez-vous** et transmettez-moi la sortie.

**Note du 2026-12-12.** Ces valeurs attendues reposaient sur des références locales périmées. Sur GitHub, `origin/main` valait `0bff73a`, fusion de la PR n° 4, qui contenait déjà `c0b4889`. L'étape 1 aurait donc affiché :
* `0bff73a` au lieu de `473d45b` ;
* un autre décompte que « 3 1 » ;
* le message « ARRET ». En effet, le contenu de `main` différait de `439c262` parce qu'il contenait déjà `c0b4889`, et non à cause d'un changement propre à `main`.

Aucun conflit n'était possible : la fusion de W1 a donné un arbre identique à celui du commit W1 (§ 9).

**Étape 2 — Identité de l'auteur (décision à vous ; modifie seulement `.git/config` de ce dépôt)**

```powershell
git config user.name
git config user.email
#   actuellement : Votre Nom / adresse @exemple.com
git config user.name "Mendes Meta"
git config user.email "<adresse de votre compte GitHub>"
#   celle de vos fusions de PR, ou l'adresse « noreply » indiquée dans GitHub › Settings › Emails
```

**Étape 3 — Fichiers qui seront ajoutés**

```powershell
$liste = Get-Content "D:/radiza-build-w1/_controle/w1-liste-validee.txt"
$liste.Count
#   attendu : 409
$avant = git -c core.quotepath=false status --porcelain -uall | ForEach-Object { $_.Substring(3) }
$avant.Count
#   attendu : 409 (418 si les 9 fichiers mobiles sans changement de contenu apparaissent encore ;
#   en général, le « git status » de l'étape 1 les a déjà fait disparaître)
Compare-Object $liste $avant
#   attendu : aucune sortie. Seule exception admise : les 9 fichiers mobiles sans changement de contenu
#   (mobile/.npmrc, mobile/tsconfig.json, AppText, BrandLogo, EmptyState, auth.ts, sections.ts,
#   tabBarOptions.ts, result.ts), s'ils apparaissent encore
git status --porcelain -uall | Select-String -Pattern 'scheduled_tasks|\.env\.local|\.next/|node_modules|\.tsbuildinfo|next-env\.d\.ts'
#   attendu : aucune sortie
```

**Étape 4 — Ajout des seuls fichiers validés, puis contrôle de l'index**

```powershell
git --literal-pathspecs add --pathspec-from-file="D:/radiza-build-w1/_controle/w1-liste-validee.txt"
(git diff --cached --name-status -M | Measure-Object).Count
#   attendu : 408
git diff --cached --name-status -M | Select-String '^R'
#   attendu : R100  supabase/pending/20261118000034_revoke_anon_select_campaign_depots.sql  supabase/migrations/20261118000034_revoke_anon_select_campaign_depots.sql
$indexe = git -c core.quotepath=false diff --cached --name-only --no-renames
Compare-Object $liste $indexe
#   attendu : aucune sortie
git status --porcelain -uall | Where-Object { $_.Substring(1,1) -ne ' ' }
#   attendu : aucune sortie (aucun fichier non ajouté ni modifié après l'ajout ; les 408 lignes
#   « M  », « A  », « R  » sont les fichiers ajoutés)
```

`--literal-pathspecs` est nécessaire : 22 chemins contiennent `[id]`, que Git lirait sinon comme un motif. Avant le commit, `git restore --staged .` annule l'ajout sans toucher aux fichiers.

**Étape 5 — Commit W1**

```powershell
git commit -F "D:/radiza-build-w1/_controle/w1-message-commit.txt"
git log -1 --format="%h | %an <%ae> | %s"
#   attendu : <nouveau sha> | Mendes Meta <votre adresse> | W1 : publication du Web local (séances 1 à 3, ADR-084 à ADR-093)
git show --stat --format= HEAD | Select-Object -Last 1
#   attendu : 408 files changed, …
git status -sb | Select-Object -First 1
#   attendu : ## preparation/deploiement-v1...origin/preparation/deploiement-v1 [ahead 1]
```

Avant le push, `git reset --soft HEAD~1` annule le commit en gardant les fichiers ajoutés.

*Constat du 2026-12-12 : le commit W1 publié, `eb97573`, contient exactement les 408 entrées de la liste validée. Il porte le message « commit ven.11 déc » et l'auteur « Votre Nom », et non le message préparé.*

**Étape 6 — Push de la branche (pas de `main`, jamais `--force`)**

```powershell
git push origin preparation/deploiement-v1
#   attendu : c0b4889..<nouveau sha>  preparation/deploiement-v1 -> preparation/deploiement-v1
```

Si le push est refusé, **ne forcez pas** : transmettez-moi le message. Ce push déclenche seulement un déploiement de **prévisualisation** ; la production n'est pas touchée.

## 11. Pull Request et fusion sur GitHub (par vous)

*Note du 2026-12-12 (ADR-094) : étapes réalisées par vous. PR n° 5 fusionnée le 2026-12-12 à 00:40 UTC (`6b7988e`) ; « Current » et Node.js 24.x confirmés. Les points 2, 6, 7 et 8 sont corrigés ci-dessous.*

1. **Créer la PR** : sur la page du dépôt, bouton « Compare & pull request », ou Pull requests › New pull request. **base : `main`**, **compare : `preparation/deploiement-v1`**. Titre : « W1 : publication du Web local ». Description : coller le message du commit (sans la dernière ligne si vous le souhaitez) et ajouter « Ne pas fusionner avant la validation de la prévisualisation ». Créer la PR **sans la fusionner**.
2. **Vérifier les changements** :
   * ~~l'onglet Commits montre **2 commits** (`c0b4889`, puis W1)~~ **Corrigé le 2026-12-12** : `c0b4889` étant déjà dans `main` (PR n° 4), la PR ne montrait que le commit W1 ;
   * ~~l'onglet Files changed montre environ **597 fichiers**~~ **Corrigé** : les fichiers du seul commit W1, soit les 408 entrées de la liste validée ;
   * à contrôler en priorité : `next.config.mjs`, `src/app/auth/confirm/route.ts`, `src/app/dashboard/reseller/page.tsx`, `src/lib/actions/demands.ts`, `src/lib/actions/campaigns.ts`, `src/lib/actions/products.ts`, `src/lib/queries/products.ts`, `supabase/migrations/` (3 fichiers ajoutés, dont la 034 renommée) ;
   * aucun `.env.local`, `.next/`, `node_modules/` ni `.claude/`.
3. **Conflits et contrôles** : l'encadré du bas doit indiquer « This branch has no conflicts with the base branch ». Seul contrôle attendu : celui de Vercel (pas de workflow GitHub). En cas de conflit ou de « Deployment Blocked », **arrêtez-vous**.
4. **Déploiement de prévisualisation Vercel** : attendre « Ready » dans le commentaire du bot Vercel ou dans Vercel › Deployments (branche `preparation/deploiement-v1`), puis contrôler :
   * **journal de build** : Node.js 24.x ; `npm run build` réussi ; tableau « Route (app) » avec **54 routes**, dont `/auth/confirm` ; aucune ligne « Middleware » (S-06, attendu) ; aucune erreur ;
   * **site de prévisualisation**, en visiteur, protégé par votre connexion Vercel : l'accueil, `/login`, `/privacy` et `/terms` s'affichent ; `/dashboard/reseller` renvoie vers `/login?redirect=/dashboard/reseller` ; `/auth/confirm` renvoie vers `/login?error=invalid_link`, avec l'en-tête `Referrer-Policy: no-referrer` (outils de développement, onglet Réseau) ;
   * la prévisualisation lit la **base de production** (environnement unique) : n'y faites **aucune écriture** ; la recette avec écritures se fait en production après la fusion.
5. **Attendre votre validation** : vous me transmettez le résultat ; nous décidons ensemble de la fusion.
6. **Fusion (par vous)** : « **Create a merge commit** », comme pour les PR n° 1 à 4, puis Confirm merge. Ne supprimez pas la branche `preparation/deploiement-v1`. La fusion déclenche le **déploiement de production**.
7. **Après la fusion, dans Vercel** :
   * le déploiement de production passe à « Ready », sur le commit de fusion « Merge pull request #… » ;
   * le domaine de production répond ; `/auth/confirm` renvoie `Referrer-Policy: no-referrer`, preuve que W1 est en ligne ;
   * recette en ligne (procédure de la séance 3, § 4), avec la validation des lots P, 6B, 7, finitions et A5 (option A, ADR-092) ;
   * contrôles en lecture par l'agent, sur votre autorisation « Contrôles après W1 » : **faits le 2026-12-12, conformes** (pilotage § 23.1).
8. **Retour arrière** : Vercel › Deployments › déploiement de production précédent ~~(`473d45b`)~~ (**probablement `0bff73a`**, à vérifier dans Vercel ; § 3 et § 9) › Instant Rollback, ou « Promote to Production ». Base inchangée par W1.
