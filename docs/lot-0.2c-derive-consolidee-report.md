# Lot 0.2c (mission 0-II) : rapport de dérive consolidé et première revue des fonctions `SECURITY DEFINER`

*Memory Bank — Plateforme Agricole V1 Expérimentale*
*2026-12-03. Travail hors ligne sur une copie vérifiée du relevé de la production. **Statut : préparé, en attente de validation.** Le lot 0.3 n'est pas commencé.*

Sources :
* relevé : [lot-0.2b-releve-production-report.md](lot-0.2b-releve-production-report.md) ;
* comparaison de la copie restaurée : [mission-0-II-B3-resultats-report.md](mission-0-II-B3-resultats-report.md) ;
* restauration : [mission-0-II-restauration-locale-report.md](mission-0-II-restauration-locale-report.md) ;
* constats : [supabase-integration-audit.md](supabase-integration-audit.md) ;
* méthode : [supabase-integration-roadmap.md](supabase-integration-roadmap.md), § 5.10 et § 5.11.

---

## 1. Synthèse

* **Aucune dérive nouvelle.** La production du 2026-12-03 à 09:47Z a la structure de la cartographie du 2026-11-24 et celle de la sauvegarde du 2026-12-02 à 22:58Z, aux écarts connus et acceptés près. Ces 28 écarts sont listés au § 3.
* **Constats de l'audit** :
  * sur la structure, tous sont toujours présents (§ 4), puisqu'aucune migration n'a été appliquée depuis le 2026-11-24 ;
  * S-09 est désormais **prouvé en production** ;
  * S-13 est en grande partie traité, grâce à la sauvegarde et à la restauration prouvée.
* **Fonctions `SECURITY DEFINER`** : 46 sur 51. Le tableau de la première version est produit. Sept fonctions portent une note « À examiner » ; leur code est **identique en production** au code lu dans le dépôt. Aucun verdict n'est encore donné (§ 6).
* **Le § 5 recense 13 points [V] levés** et les repères [P] à redater au 2026-12-03. Ces modifications de la feuille de route et de l'audit sont **proposées, pas appliquées**.

## 2. Comparaisons consolidées

| Comparaison | Référence | Résultat |
| :--- | :--- | :--- |
| C2 : production et référence du dépôt (34 migrations, `depot-2026-12-01`) | Kit C | À la date du relevé : 23 écarts connus, 5 nouveaux. Le porteur du projet a classé les 5 nouveaux comme écarts connus le 2026-12-03. Total : **28 écarts connus, 0 dérive**. Avec les règles actuelles, C2 donne le code 0, vérifié sur une copie temporaire |
| Production et cartographie du 2026-11-24 (296 empreintes) | Relevé 00 | 7 différences, toutes connues (§ 3, n° 1, 3 à 6) |
| Production et copie restaurée de la sauvegarde (B3) | `S:\r2` | **Identiques** : 0 écart dans les 17 catégories, 771 lignes de chaque côté |
| Contrôles ajoutés par C2 | — | Tous conformes : historique C1 (14 versions, 10 empreintes) ; pas de droit `CREATE` sur `public` pour `anon` ni `authenticated` (R-2) ; déclencheur d'inscription actif ; RLS sur les 24 tables de `public` ; 035 absente ; tâche planifiée sans échec |

**Limites.**
* Le relevé couvre la structure et des nombres de lignes, pas les valeurs : une valeur modifiée sans ajout ni suppression de ligne n'y paraît pas.
* Hors relevé :
  * la configuration Auth et le Security Advisor : fiches 16 et 17, remplies par le porteur du projet et scellées avec la sauvegarde, avec des champs « À relever » ;
  * les fonctions Edge ;
  * les noms des secrets du coffre.

## 3. Écarts connus et acceptés (liste consolidée)

| N° | Écart | Origine | Acceptation |
| :---: | :--- | :--- | :--- |
| 1 | Politique `products_select_active` absente | Créée par la 008, retirée hors migration ; la 037, non appliquée, aligne le dépôt | Feuille de route § 5.10, ADR-076 |
| 2 | Table `_backup_profiles_pre_auth4`, avec ses droits internes (`postgres`, `service_role`), ses contraintes, ses colonnes et ses index | Sauvegarde de 10 profils, faite pendant la migration Auth | § 5.10. Un droit pour `anon`, `authenticated` ou `PUBLIC` serait une dérive |
| 3 | Fonction `rls_auto_enable()` et déclencheur d'événement `ensure_rls` | Plateforme Supabase (lecture au § 6.4) | § 5.10 |
| 4 | Corps de `create_custom_product_and_associate` sans ses commentaires | Corps de la 014 enregistré sans commentaires | Kit C (mission 0-I), à condition que l'empreinte sans commentaires soit identique, ce qui est le cas |
| 5 | Tâche `radiza_close_expired_campaigns` active | La 033 la crée inactive ; son activation a été autorisée | ADR-076 |
| 6 | Artefacts de la cartographie : droits de `guard_production_status`, que la 032 a supprimée ; déclencheurs de `auth.users`, hors du champ de cette requête | Requête du 2026-11-24 | Kit C. Le relevé 05 contrôle le déclencheur d'inscription |
| 7 | Droits par défaut que `postgres` s'accorde à lui-même dans `public`, sur les séquences, les fonctions et les tables | Plateforme Supabase | Décision du 2026-12-03 (lot 0.2b), avec valeurs figées |
| 8 | Déclencheurs Storage `protect_objects_delete` et `update_objects_updated_at` | Plateforme Supabase | Décision du 2026-12-03 (lot 0.2b), avec définitions figées |

Tout changement des valeurs figées (n° 7 et 8) redeviendrait une dérive nouvelle.

## 4. Constats de l'audit au 2026-12-03

Sauf mention contraire, les états sont prouvés par le relevé (**[P 2026-12-03]**). Aucune migration n'a été appliquée depuis l'audit.

| Constat | État relevé | Évolution |
| :--- | :--- | :--- |
| **S-01** Notes de `company_products` | La politique `company_products_select` (tous rôles) ouvre toute ligne `is_active = true`. `anon` a `SELECT` sur la table, sans restriction de colonne. La table privée de la 035 est absente et la colonne `notes` existe toujours (036 non appliquée). Notes renseignées : 0 sur 12 | **Toujours présent.** Aucune note n'est exposée aujourd'hui, faute de données |
| **S-02** Points de dépôt | `campaign_depots_select` ouvre les dépôts des campagnes actives à tous les rôles ; `anon` garde `SELECT` | **Toujours présent** (034 non appliquée) |
| **S-03** `products_select_active` | Absente de la production | Inchangé : risque latent, réservé aux bases reconstruites depuis le dépôt (037 non appliquée) |
| **S-04** Écritures sur `demands` | `demands_insert` ne contrôle que `reseller_id = auth.uid()` et le rôle. `demands_update` n'a pas de condition d'écriture. Seul déclencheur : `trg_demands_updated_at`, sans aucune garde | **Toujours présent** |
| **S-05** Repli `'wholesaler'` | Valeur par défaut `'wholesaler'` de `resellers.reseller_type`. Code de `complete_user_onboarding` identique au code lu | **Toujours présent** en base. La mission A5 (ADR-083) n'a corrigé que le Web et le mobile |
| **S-06**, **S-07** | Code du Web, hors du champ du relevé | Non relevables ici |
| **S-08** Minimum et quantité | Seules contraintes : minimum > 0 et quantité > 0, sans comparaison entre les deux. MP-5 : 0 campagne sur 16 en écart | **Toujours présent**, sans donnée concernée |
| **S-09** Aides `reseller_has_order_*` | `PUBLIC`, `anon` et `authenticated` ont `EXECUTE` sur les deux fonctions, dont le code est identique au code lu | **Prouvé en production** ([C] → [P]) |
| **S-10** `get_campaign_stock_summary` | `EXECUTE` pour `authenticated` seulement (ni `anon`, ni `PUBLIC`). Code identique, sans contrôle d'appartenance | **Prouvé en production** |
| **S-11** Envois dans `public-assets` | `public_assets_insert_auth` accepte tout utilisateur connecté, dans les dossiers prévus, sans lien avec sa société | **Toujours présent** |
| **S-12** Zones de livraison | `campaign_delivery_zones_select` vaut `true`, et `anon` a `SELECT` | **Toujours présent** |
| **S-13** Sauvegarde | Sauvegarde complète du 2026-12-02 à 22:58Z (A1 à A5). Restauration prouvée : 4 critères de R1 sur 5 ; le critère 5 est reporté par décision | **En grande partie traité.** Reste : copier sur le second support le conteneur qui contient aussi le relevé ([procédure](mission-0-II-second-support-procedure.md)) |
| **S-14** Historique des migrations | 14 versions, 10 empreintes conformes, copie C1 absente | Inchangé : C1 n'a pas été exécuté et ses préconditions restent remplies |
| **S-15** Configuration et avis | La présence réelle des politiques et des droits depuis le 2026-11-24 est confirmée (0 dérive). Auth et Security Advisor sont hors relevé SQL (fiches 16 et 17) | **En partie levé** |
| **OBS-1** à **OBS-3** (kit D, vérifiées sur une base locale) | Code de `guard_campaign_business_rules`, `create_order_from_demand_response` et `demand_response_target_is_valid` identique en production | **Présentes en production** (code). Le comportement n'a pas été essayé en production |
| `lookup_order_for_delivery` (observation du kit D, sans numéro) | Code identique : le jeton du QR est renvoyé à la société vendeuse, ce que le § 5.11 exclut | **Présente.** Numéro **OBS-4** proposé, à valider |

**Migrations 034 à 037** : aucune n'est appliquée au 2026-12-03.
* 034 : `anon` garde `SELECT` sur `campaign_depots`.
* 035 : la table privée est absente.
* 036 : la colonne `notes` est présente.
* 037 : sans effet observable, la politique étant déjà absente.
* L'historique ne les mentionne pas.

**Pour information** (relevés 15 et 18) :
* 17 comptes Auth : admin 1, company 6, reseller 7, unassigned 3 ;
* 62 tables, 771 lignes ;
* fuseau de la session : UTC (fichier de configuration) ;
* anciennes unités « sac 50kg » : 10 lignes. Ce sont 3 campagnes, 2 propositions, 1 demande, 3 lignes de commande et 1 production ; aucun produit ni produit de société.

## 5. Repères [P] à redater et points [V] levés

Mise à jour **proposée** de la feuille de route et de l'audit. Elle n'est pas appliquée et attend votre validation.

### 5.1 Repères [P] à dater du 2026-12-03

| Emplacement | Repère actuel | Nouveau repère |
| :--- | :--- | :--- |
| Feuille de route § 2.2, ligne « 034 à 037 » ; audit § 3.1, lignes 034 et 035 | Non appliquées [P au 2026-11-24] ; [V] depuis | Non appliquées [P 2026-12-03] |
| Feuille de route § 5.3 | Serveur 17.6 [P] | 17.6 [P 2026-12-03] |
| Feuille de route § 5.8, déclencheurs d'événement | `ensure_rls` [P 2026-11-24] | [P 2026-12-03], définition lue (§ 6.4) |
| Feuille de route § 6.1 ; S-14 | 14 lignes, 10 empreintes [P] | [P 2026-12-03] |
| Audit § 2.1, S-01 et S-02 | [P] ADR-076 | [P 2026-12-03] |
| Feuille de route § 2.2, ligne « Fonctions » | 50, dont 45 `SECURITY DEFINER` [C] | **51, dont 46** [P 2026-12-03] : 50 fonctions applicatives, dont 45 `SECURITY DEFINER`, plus `rls_auto_enable` (plateforme) |
| Feuille de route § 14.1, `public-assets` | JPEG, PNG, WebP [P] | [P 2026-12-03] |

### 5.2 Points [V] levés par le relevé

| Emplacement | Point [V] | Constat [P 2026-12-03] |
| :--- | :--- | :--- |
| Feuille de route § 0.1 et audit § 0 | Tout changement postérieur au 2026-11-24 | **Levé pour la structure relevée** : aucun changement. Le reste demeure [V] (§ 2, limites) |
| Feuille de route § 2.2, ligne « Fonctions » | Nombre réel | 51, dont 46 `SECURITY DEFINER` |
| Feuille de route § 5.4 | `private-documents` contient-il des fichiers ? | Non : 0 fichier. Le bucket est privé, limité à 10 Mio, et accepte PDF, JPEG et PNG |
| Feuille de route § 14.1 | Taille maximale de `public-assets` | 5 242 880 octets (5 Mio) |
| Feuille de route § 5.7, extensions restaurées | Extensions du schéma `extensions` | `pgcrypto` 1.3, `uuid-ossp` 1.1, `pg_stat_statements` 1.11 |
| Feuille de route § 5.7, extensions exclues | `pg_cron`, `pg_graphql`, `supabase_vault`, `pg_net`, `pgsodium` | Installées : `pg_cron` 1.6.4 et `supabase_vault` 0.3.1. **Non installées** : `pg_graphql`, `pg_net`, `pgsodium`. Les schémas `graphql` et `graphql_public` existent pourtant sans l'extension |
| Feuille de route § 5.7 | Effet exact de `ensure_rls` | Active la RLS sur toute table créée dans `public` (`CREATE TABLE`, `CREATE TABLE AS`, `SELECT INTO`). Un échec est seulement journalisé, sans erreur : la règle « chaque migration active la RLS explicitement » reste nécessaire |
| Feuille de route § 5.8 | Autres schémas gérés | 13 schémas : `auth`, `cron`, `extensions`, `graphql`, `graphql_public`, `information_schema`, `pg_catalog`, `pgbouncer`, `public`, `realtime`, `storage`, `supabase_migrations`, `vault` |
| Feuille de route § 5.9 | Mode lecture seule de l'outil | Méthode psql (D-03) : chaque fichier tourne dans une transaction `READ ONLY` annulée, et les 17 relevés portent `lecture_seule: on` |
| Feuille de route § 5.11 | Propriétaire attendu | Les 51 fonctions de `public` appartiennent à `postgres`. Reste à confirmer que c'est bien le rôle attendu (proposition : oui, c'est celui des migrations) |
| Feuille de route § 7.2 (S-09) ; audit § 2.1 (S-09) et § 2.2 | Droits réels `has_function_privilege` | Relevés : `PUBLIC`, `anon` et `authenticated` |
| Audit § 2.1, S-15 | Présence réelle des politiques et droits | Confirmée. Auth et Security Advisor restent hors relevé |
| Feuille de route § 8.9 (Z1, Z2) | La province de la société est-elle lisible par l'auteur d'une écriture ? | Oui avec les politiques actuelles : `companies_select_active` couvre les membres, et `provinces_select_all` vaut `true`. La colonne de fuseau n'existe pas encore |

**Restent [V]** :
* configuration Auth : SMTP, URL de redirection (dont `radiza://`), durée des jetons ;
* Security Advisor, pour les champs « À relever » ;
* fonctions Edge et noms des secrets du coffre ;
* en-tête `Prefer: timezone` ;
* répartition des provinces entre fuseaux ;
* pages connectées de la version déployée ;
* procédure officielle de restauration Supabase.

## 6. Revue des fonctions `SECURITY DEFINER` (tableau D1, première version)

### 6.1 Production du tableau

* Le kit D (kit scellé `a135d538…0575`, conforme) a tourné **sans connexion** sur `S:\lot-0.2c\releve-2026-12-03_094708Z`. Ce dossier contient les 17 fichiers JSON du relevé, identiques aux empreintes scellées.
* Le relevé scellé sur R: n'est pas modifié. On a travaillé sur une copie, parce que le bilan du lanceur, présent dans le dossier du relevé, empêche le kit de le lire (§ 7).
* **Code 3**, attendu par la procédure D : une fonction est à lire, `rls_auto_enable()`.
* Fichiers, non scellés tant que les verdicts ne sont pas donnés :

| Fichier | Octets | SHA-256 de la première version |
| :--- | ---: | :--- |
| `revue-security-definer.csv` | 32 416 | `eb967c0cb9c2060eb4adfe852c85aad448b2145d6bab8afb2c8db23e6d3f5029` |
| `revue-security-definer.md` | 53 552 | `4aaecfd24a53fac2914ce5c45cdd992e6273829258d80c311d5fc5b4e1efa0c7` |

### 6.2 Chiffres

| Mesure | Nombre |
| :--- | ---: |
| Fonctions de `public`, dont `SECURITY DEFINER` | 51, dont 46 |
| Priorité 1 : exécutable sans compte | 8 |
| Priorité 2 : exécutable par tout utilisateur connecté | 20 |
| Priorité 3 : non exécutable par un client | 18 |
| Code identique au code lu | 45 |
| Code à lire | 1 (`rls_auto_enable`) |
| `search_path` à `public, pg_temp` | 33 |
| `search_path` vide (`''`) | 12 |
| `search_path` à `pg_catalog` | 1 (`rls_auto_enable`) |
| `search_path` absent | 0 |
| Droit `EXECUTE` attendu | 38 |
| Droit `EXECUTE` cohérent (aides de politiques ouvertes à `PUBLIC`) | 7 |
| Droit `EXECUTE` à examiner | 1 (`rls_auto_enable`) |
| Note « À examiner » | 7 |
| Verdicts donnés | **0** |

`public, pg_temp` est acceptable, puisque `anon` et `authenticated` ne peuvent rien créer dans `public` (R-2, relevé 13). Aligner sur `''` reste une option (D-11).

### 6.3 Les 7 fonctions « À examiner »

| Priorité | Fonction | Observation | Constat |
| :---: | :--- | :--- | :--- |
| 1 | `reseller_has_order_on_company_product(uuid, uuid)` | Permet de tester, même sans compte, les commandes d'un autre revendeur dont on connaît les identifiants | S-09 |
| 1 | `reseller_has_order_or_demand_on_production(uuid, uuid)` | Même chose pour les commandes et les demandes | S-09 |
| 2 | `get_campaign_stock_summary(uuid)` | Tout utilisateur connecté lit les volumes de n'importe quelle campagne | S-10 |
| 2 | `create_order_from_demand_response(…)` | Le message d'erreur révèle le statut et le prix d'une proposition à un revendeur étranger à la demande | OBS-2 |
| 2 | `demand_response_target_is_valid(uuid, uuid, uuid)` | Aucun contrôle de l'appelant. Retirer le droit bloquerait les propositions (`guard_demand_response_write`) | OBS-3 |
| 2 | `lookup_order_for_delivery(text)` | Jeton du QR renvoyé à la société vendeuse. Aucune donnée d'une autre société | OBS-4 proposé |
| 3 | `guard_campaign_business_rules()` | Le message d'erreur révèle le volume d'une production d'une autre société, même privée | OBS-1 |

Il faut connaître l'identifiant (UUID) de l'objet visé, difficile à deviner mais parfois visible dans l'application. S-05 est aussi rattaché à `complete_user_onboarding` (priorité 2), sans note « À examiner ».

### 6.4 Lecture de `rls_auto_enable()`

La lecture a été faite le 2026-12-03 sur `base.sql` de la sauvegarde, en lecture seule. B3 a montré que la copie restaurée de cette sauvegarde avait, pour cette fonction, la même empreinte que la production. Il n'a donc fallu ni relevé 19 ni connexion.

| Contrôle | Constat |
| :--- | :--- |
| Nature | Fonction de déclencheur d'événement (`RETURNS event_trigger`), en `plpgsql`, `SECURITY DEFINER`, propriétaire `postgres`, appelée par `ensure_rls` (`ddl_command_end`, activé) |
| `search_path` | `pg_catalog` |
| Effet | Pour chaque `CREATE TABLE`, `CREATE TABLE AS` ou `SELECT INTO` d'une table de `public` : `alter table if exists … enable row level security`. Un échec est journalisé (`RAISE LOG`) et n'arrête pas la commande |
| SQL dynamique | `format('… %s …', cmd.object_identity)` : l'identifiant vient de `pg_event_trigger_ddl_commands()`, et PostgreSQL le fournit déjà qualifié et cité. Aucune entrée d'un client |
| Droits `EXECUTE` | `PUBLIC`, `anon`, `authenticated`, `service_role`. **Sans effet** : PostgreSQL refuse d'appeler directement une fonction de déclencheur |
| Données renvoyées | Aucune |

**Lecture proposée** (le verdict vous revient) :
* c'est une fonction de la plateforme, à ne pas modifier (feuille de route § 5.8, procédure D) ;
* verdict suggéré : « à justifier », accepté comme élément de la plateforme.

Le tableau affiche toujours « À LIRE » pour cette fonction. Pour y consigner la lecture, il y a deux voies :
* la remplir dans les colonnes « Verdict » et « Justification » du CSV, solution recommandée ;
* l'ajouter à `D-security-definer\lectures.json`, ce qui modifie le kit : autorisation, essais et rescellement.

## 7. Kit D : état de préparation

* Le kit D est prêt et inchangé : D1 fonctionne hors ligne sur le relevé, et le lot 0.2c n'a exigé aucune modification du kit.
* **Constat de méthode** :
  * le bilan du lanceur C1 (`lanceur-C1-bilan.txt`), écrit dans le dossier du relevé, rend ce dossier illisible pour C2, B3 et D1 ;
  * B3 et D1 ont donc tourné sur des copies vérifiées des 17 fichiers JSON ;
  * correction proposée pour un prochain relevé : écrire le bilan à côté du dossier. Le lanceur est hors du kit, donc il n'y aurait rien à resceller. Non appliquée.
* Le piège du banc d'essai (`essais\bancs\tmp`, à créer à la main pour la série A) est consigné au lot 0.2b. Il n'est pas corrigé.

## 8. Garanties

* Aucune connexion, aucun programme PostgreSQL, aucune écriture en production.
* R: n'a été que lu : définition de `rls_auto_enable` dans `base.sql`, mesure des tailles, empreintes. Le relevé et la sauvegarde ont été vérifiés intacts à la fin du travail (§ 10).
* Écritures uniquement dans `S:\lot-0.2c\` : la copie vérifiée du relevé et le tableau D1.
* B4 n'est pas lancé. `S:\r1` et `S:\r2` sont conservés, R: et S: restent montés. La copie A5 est intacte : SHA-256 recalculé, `83ce367c…dbab`.
* L'agent n'a donné aucun verdict.

## 9. Décisions attendues

1. Valider ce rapport : 0 dérive nouvelle, 28 écarts connus.
2. Valider la mise à jour des repères [P] et des points [V] levés (§ 5) dans la feuille de route et l'audit.
3. Numéroter OBS-4 l'observation sur `lookup_order_for_delivery`.
4. Statuer sur `rls_auto_enable()` (§ 6.4) et choisir la voie pour consigner sa lecture.
5. Organiser les verdicts des 46 fonctions : par qui (vous, ou des propositions de l'agent à valider) et quand. Chaque « à durcir » sera rattaché à MP-6 ou à une MP-8 et suivantes. La clôture est prévue avant la publication (lot 8.1).
6. Conserver le tableau D1 et les sorties de B3 avant la destruction de S: (option au § 6 de la [procédure du second support](mission-0-II-second-support-procedure.md)).
7. Reste en suspens : l'explication de l'écart « application utilisée, aucune ligne modifiée » (B3, § 3).
8. Ensuite : le lot 0.3 (décisions D-01 à D-06 et D-28 dans un ADR), puis la porte G0.

## 10. Vérification finale (2026-12-03)

Contrôles en lecture seule, faits après la rédaction, avec deux outils indépendants : le module du kit et `sha256sum -c`.

| Élément | Résultat |
| :--- | :--- |
| Kit (`verifier-kit.ps1`) | Conforme : 85 fichiers, `a135d538…0575` |
| Sauvegarde `2026-12-02_225833Z` : `base` (7 fichiers), `storage` (20), `configuration` (3) | 0 écart. `SHA256SUMS.txt` : `7f1fc22c…`, `50f95a28…`, `54b4ae86…` |
| Relevé `2026-12-03_094708Z` (20 fichiers) | 0 écart, `dd3ed7fd…` |
| Résultat de B3 (`comparaison-structure`, 2 fichiers) | 0 écart, `0b7f456b…` |
| Copie de travail `S:\lot-0.2c` | 17 fichiers JSON sur 17 identiques au relevé scellé |
| Tableau D1 | Inchangé depuis sa production (`eb967c0c…`, `4aaecfd2…`) |
| Copie A5 | `83ce367c…dbab`, inchangée |
| `S:\r1`, `S:\r2` | Présents |
