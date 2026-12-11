# Lot 0.2b (mission 0-II) : relevé de la production en lecture seule, résultats

*Memory Bank — Plateforme Agricole V1 Expérimentale*
*2026-12-03. Relevé exécuté sur autorisation explicite du porteur du projet, qui a aussi réévalué lui-même le poste comme suffisamment sain. **Statut : relevé complet et scellé ; C2 en code 3 (5 écarts nouveaux à arbitrer) ; en attente de validation.** B3 n'est pas lancé.*

Préparation : [lot-0.2b-preparation-releve-report.md](lot-0.2b-preparation-releve-report.md).

---

## 1. Déroulement

| Heure (UTC) | Étape | Résultat |
| :--- | :--- | :--- |
| 09:13 | Redémarrage du poste : R: et S: démontés (sans action de l'agent) | C1 suspendu |
| 09:45 | R: et S: remontés et déverrouillés par le porteur du projet ; nouveaux contrôles sans connexion | Tous conformes (§ 2) |
| 09:45:57 | Fenêtre du lanceur ouverte (session non élevée) | — |
| 09:46:05 | Étapes 1 à 6 du lanceur | Conformes |
| 09:47:08–09:47:54 | **C1** : 17 relevés, une connexion, mot de passe tapé par le porteur du projet | **Code 0, relevé complet** |
| 09:47:54 | Contrôle de non-divulgation | Code 0 : aucune correspondance |
| 09:47:55 | **C2** (hors ligne) | **Code 3 : 5 écarts nouveaux** |
| 09:47:55 | Mot de passe recherché dans les fichiers et dans l'historique | Absent des 20 fichiers et de l'historique ; historique inchangé |
| 09:47:55 | Scellement du dossier | 20 fichiers scellés |
| 09:49:05 | Fenêtre fermée par le porteur du projet | — |

## 2. Contrôles avant la connexion

* Kit rescellé conforme : 85 fichiers, empreinte d'ensemble `fbb1b542904c3add2fb4efb20be9a657558c74f957a57f5d49eeaca3ca0e6b8a`.
* Programmes PostgreSQL 17.11 : l'archive (SHA-256 `80379b2c…f82f`) et les 1 564 fichiers sont conformes.
* R: et S: montés, BitLocker au code 1, avec 4 042 Mo libres sur R: et 1 628 Mo sur S:. `S:\r1` et `S:\r2` sont présents.
* Paramètres :
  * port 5432 ;
  * `verify-full` ;
  * utilisateur et base `postgres` ;
  * hôte au format attendu ;
  * emplacement `R:\sauvegardes-radiza` accepté par le kit.
* Certificat racine conforme (empreinte DER `807025AD…CAFA`, valide jusqu'au 2031-04-26).
* Aucune politique de journalisation PowerShell. Historique PSReadLine : modifié le 2026-12-01T00:44:13Z, 23 530 octets.
* Lanceur `f1d3c74c…64c3` et détecteur `8d783c99…8fef` : identiques à ceux du rapport de préparation.
* Sceaux de la sauvegarde `2026-12-02_225833Z` : `base` `7f1fc22c…`, `storage` `50f95a28…`, `configuration` `54b4ae86…`.

## 3. Résultat de C1

* **Dossier** : `R:\sauvegardes-radiza\releves\2026-12-03_094708Z`. Les relevés ont été pris de 09:47:10Z à 09:47:52Z, sur un serveur PostgreSQL 17.6.
* 17 relevés sur 17 (00 à 15, puis 18). Tous indiquent `"lecture_seule": "on"` et un `search_path` vide.
* **Relevé 10** :
  * aucun message d'exécution ; les exécutions ne portent que `jobid`, statut, début et fin ;
  * la commande de la tâche n'est pas masquée, car elle ne contient aucun motif sensible ;
  * bilan : 27 exécutions `succeeded`, du 2026-11-07T00:05Z au **2026-12-03T00:05Z**.
* **Relevé 15** : 62 tables comptées, aucune table non comptée.
* Une seule connexion, réussie. Aucune écriture : chaque fichier a tourné dans une transaction `READ ONLY` annulée par `ROLLBACK`.

## 4. Résultat de C2 (code 3)

### 4.1 Catégories et contrôles

* **Catégories** : 23 écarts connus et acceptés, comme attendu (table `_backup_profiles_pre_auth4`, politique `products_select_active` absente, `rls_auto_enable`, corps de `create_custom_product_and_associate` sans commentaires, tâche active, artefacts du manifeste).
* **Aucun écart nouveau** pour : politiques, droits sur les tables et les colonnes, droits `EXECUTE`, fonctions, contraintes (127), colonnes (269), index (104), vues, tâche `pg_cron`, buckets, et la cartographie du 2026-11-24 (296 empreintes).
* **Contrôles conformes** :
  * historique C1 : 14 versions, et 10 empreintes sur 10 ;
  * aucun droit `CREATE` sur `public` pour `anon` ni `authenticated` (R-2) ;
  * déclencheur d'inscription actif sur `auth.users` ;
  * RLS active sur les 24 tables de `public` ;
  * table privée des notes absente (035 non appliquée) ;
  * aucune exécution de la tâche en échec.
* **Pour information** :
  * 17 comptes Auth : admin 1, company 6, reseller 7, unassigned 3 ;
  * notes renseignées dans `company_products` : 0 sur 12 ;
  * campagnes dont le minimum dépasse la quantité (MP-5) : 0 sur 16 ;
  * fuseau horaire de la session : UTC (fichier de configuration).

### 4.2 Les 5 écarts nouveaux

| N° | Objet | Constat de l'agent (lecture seule) |
| :---: | :--- | :--- |
| 1 à 3 | Droits par défaut de `postgres` sur `public`, au profit de `postgres` lui-même, pour les séquences (`S`), les fonctions (`f`) et les tables (`r`) | La référence n'a pas ces 3 entrées, qui ne donnent des droits qu'au créateur lui-même. Les 24 droits par défaut de la production sont **identiques** à ceux de la copie restaurée de la sauvegarde du 2026-12-02 à 22:58. Les droits par défaut d'`anon` et d'`authenticated` sont identiques à la référence. Cette catégorie n'avait jamais été comparée en entier. |
| 4 | Déclencheur `protect_objects_delete` sur `storage.objects` (`BEFORE DELETE`, par instruction, `storage.protect_delete()`) | Absent de la référence, dont la plateforme Storage est imitée. **Identique** dans la copie restaurée. L'empreinte des déclencheurs de `storage.objects` dans la requête de la cartographie (relevé 00) ne montre aucune différence avec le 2026-11-24. |
| 5 | Déclencheur `update_objects_updated_at` sur `storage.objects` (`BEFORE UPDATE`, par ligne, `storage.update_updated_at_column()`) | Mêmes constats que pour le n° 4 |

**Lecture proposée, à arbitrer.** Aucun de ces cinq écarts n'est un changement survenu depuis la sauvegarde : tous figurent à l'identique dans la copie restaurée. Ce sont des éléments de la plateforme Supabase que la référence locale, reconstruite à partir des migrations sur une plateforme imitée, ne reproduit pas. Ils ne donnent aucun droit supplémentaire à `anon` ni à `authenticated`.

Il s'agit pourtant de différences de structure. D'après la grille (§ 6 du rapport de préparation), elles demandent votre arbitrage. **Rien n'a été ajouté à `ecarts-connus.json`** : le kit n'a pas été modifié.

## 5. Empreintes

| Élément | SHA-256 |
| :--- | :--- |
| `SHA256SUMS.txt` du relevé (20 fichiers, revérifiés : 20 conformes) | `dd3ed7fd73d35e28afe51feb0da5bb137dc8d2b6bf73ea29aa87226552e36243` |
| Kit (`EMPREINTES-KIT.txt`) | `fbb1b542904c3add2fb4efb20be9a657558c74f957a57f5d49eeaca3ca0e6b8a` |
| Sauvegarde, après le relevé | `base` `7f1fc22c…`, `storage` `50f95a28…`, `configuration` `54b4ae86…` : inchangés. Fichiers de `base` revérifiés : 0 écart |

## 6. Garanties

* Production : lecture seule uniquement. Aucune migration, aucune écriture SQL, aucune modification de configuration.
* Mot de passe : tapé par le porteur du projet. Il est absent des fichiers et de l'historique PowerShell, et n'a été ni affiché ni enregistré.
* Aucune transcription de la console. Aucun secret ni aucune donnée personnelle dans le relevé (contrôle de non-divulgation : 0).
* R: et S: restent montés. `S:\r1`, `S:\r2`, la sauvegarde et la copie A5 sont conservés. Rien n'a été détruit.

## 7. Suite, sur décision du porteur du projet

1. Arbitrer les 5 écarts nouveaux (colonne « Décision » de `comparaison.md`). Si vous les acceptez, il faudra les ajouter à `ecarts-connus.json`, avec leur source, puis resceller le kit : c'est une modification du kit, à autoriser.
2. Valider le relevé. Ensuite seulement : B3, à autoriser séparément. B3 compare ce relevé à celui de la copie `S:\r2`, avec la grille du § 6 du rapport de préparation.
3. Copier le dossier du relevé sur le second support, avec la sauvegarde (PROCEDURE-C, § 6), selon votre méthode.
4. Mettre à jour `development-status.md` et `changelog.md` après validation.

## 8. Décision du porteur du projet et suite (2026-12-03)

* **Arbitrage** : les 5 écarts sont classés comme différences connues de l'environnement Supabase, à condition que leur origine et leurs caractéristiques soient documentées.
* **`ecarts-connus.json`** : 5 règles ajoutées, ce qui en porte le total de 10 à 15. Chacune énonce son origine et sa source (cette décision, ce relevé, ce rapport) et fige les valeurs exactes :
  * pour les droits par défaut, les droits accordés ;
  * pour les déclencheurs, l'activation et la définition complète.

  Un changement de ces valeurs redeviendrait une dérive nouvelle. Constat tiré de la sauvegarde : `storage.protect_delete()` refuse toute suppression directe en SQL dans `storage.objects` tant que `storage.allow_delete_query` ne vaut pas `'true'`, et `storage.update_updated_at_column()` met `updated_at` à jour. Ces deux fonctions appartiennent à `supabase_storage_admin`.
* **Vérification sur une copie temporaire du relevé**, faite hors de R: et supprimée ensuite :
  * avec les nouvelles règles, C2 donne le code 0 : 28 écarts connus, 0 nouveau ;
  * avec un droit modifié et un déclencheur désactivé, C2 redonne le code 3 : les valeurs figées sont donc bien contrôlées.
* **Essais du kit** : banc reconstruit, 156 sur 156 (A 39, C 42, B 42, D 17, communs 16), puis banc supprimé.
  * Constat sur l'environnement d'essai : la série A suppose que `essais\bancs\tmp` existe ; ce dossier a été créé à la main. Aucun script n'a été modifié.
* **Kit rescellé** : 85 fichiers, empreinte d'ensemble `a135d53897e5e3334f531d89bc91c3a7705fdff3f0b4a5ecd5ef21a15e340575`, conforme. Seul `ecarts-connus.json` a changé (`4f8a17bf…` devient `3fc7d6aa…`).
* **Relevé existant** : intact, 20 fichiers conformes à son `SHA256SUMS.txt` (`dd3ed7fd…6243`). Son `comparaison.md` d'origine (code 3) n'a pas été modifié : il reste la trace du résultat à la date du relevé, et la décision figure ici.
* **Activité** : le porteur du projet confirme que l'application a servi depuis le 2026-12-02 à 22:58 UTC.
* **B3** : préparé, non exécuté ([mission-0-II-B3-preparation-report.md](mission-0-II-B3-preparation-report.md)).
