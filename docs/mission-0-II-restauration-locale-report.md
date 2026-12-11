# Mission 0-II : restauration locale et preuve d'intégrité (kit B)

*Rapport du 2026-12-03, rédigé par Claude Code. Heures en UTC.*
*Verdict : **réussite**, **validée par le porteur du projet le 2026-12-03** pour le volet restauration locale R1 (lot 0.1c). Les critères 2 et 3 de R1 restent à vérifier par le relevé de la production (lot 0.2b) et B3. Voir le § 15.*

Ce rapport ne contient ni mot de passe, ni clé, ni jeton, ni valeur de ligne : seulement des noms d'objets, des nombres, des empreintes et des réglages.

---

## 1. Résumé exécutif

* La sauvegarde `2026-12-02_225833Z` a été restaurée **en entier** (variante complète, décision D-02, sans `-AuthSansDonnees`) avec les scripts du kit B, sur une instance PostgreSQL 17.11 isolée (`127.0.0.1:54330`), installée sur le volume chiffré `S:`.
* `pg_restore` a tourné en **une seule transaction** : 903 entrées retenues sur 1 091, **0 erreur, 0 avertissement**, 4 secondes.
* **Données** : 62 tables et 771 lignes, **identiques à l'archive** table par table (nombre de lignes et empreinte du contenu) ; la séquence est identique. Les 62 tables ont aussi le même nombre de lignes que le rapport A3.
* **Structure** : 16 contrôles par nom, faits entre la copie et la liste restaurée, sont **tous conformes** (79 fonctions, 58 politiques RLS, 82 clés étrangères, 87 clés primaires et contraintes d'unicité, 158 index, 39 déclencheurs, 50 tables sous RLS, etc.).
* **Exclusions** : 188 entrées, toutes dans les cinq catégories prévues ; **aucune entrée non prévue**. Cinq tables ne sont pas restaurées (125 lignes : `pg_cron`, Realtime, Vault), comme prévu.
* **Aucune connexion à Supabase. La sauvegarde sur `R:` n'a pas changé** : elle a été contrôlée avant et après la restauration.
* Un premier essai (`S:\r1`) s'est arrêté à l'étape B1. Cause : un caractère invisible (BOM) ajouté par la console de mon lancement. Aucune donnée de la sauvegarde n'avait encore été restaurée. J'ai corrigé mon script de lancement sans toucher au kit, et le second essai (`S:\r2`) a réussi.
* **Hors de cette mission** : le relevé de la production (kit C) et la comparaison B3. Les critères 2 (seconde moitié) et 3 de R1 restent donc à évaluer. La destruction de la copie attend aussi votre décision.

---

## 2. Prérequis vérifiés

| Élément | Constat |
| :--- | :--- |
| Session Windows | Normale, sans droits d'administrateur (B1 refuse une session administrateur) |
| Intégrité du kit | `verifier-kit.ps1` : 84 fichiers conformes ; empreinte d'ensemble `56cdf1f9014cba45f20097f34b6baf2c2dc24e5371a2dbced33bed6caec0dd25` |
| Outils PostgreSQL | `preparer-outils.ps1 -ControleSeulement` : archive conforme (SHA-256 `80379b2c04d51c30225532e0ae04509899141e9957ed096fe749d7fd9df8f82f`), 1 564 fichiers, 134 Mo, programmes 17.x ; `pgcrypto` et `uuid-ossp` fournis, `pg_cron` absent (prévu) |
| Compatibilité des versions | Production en 17.6, copie en 17.11 : même version majeure, archive logique produite par `pg_dump` 17.11. Compatibles |
| Espace disque | C: 4 848 Mo libres au départ (après le nettoyage du cache npm que vous avez autorisé) ; S: 2 016 Mo libres (B1 en demande 600) |
| Port | 54330 libre (les ports 5432 et 6543 sont refusés par le kit) |
| Sauvegarde | `R:` monté ; état identique à l'instantané pris avant la mission (voir § 11) |
| Node.js | Présent (comparaisons du kit) |

---

## 3. Configuration PostgreSQL locale

| Paramètre | Valeur | Rôle |
| :--- | :--- | :--- |
| Emplacement | `S:\r2` : binaires (134 Mo), données (69 Mo), journaux, sorties | Tout reste sur le volume chiffré |
| Création | 2026-12-03T02:24:48Z, usage `restauration` | Marqueur `instance-radiza.json` écrit par le kit |
| `listen_addresses` | `127.0.0.1` | Aucune écoute réseau extérieure |
| `port` | 54330 | Port non standard, distinct de la production |
| `pg_hba.conf` | Une seule règle : `host all all 127.0.0.1/32 scram-sha-256` | Aucune règle `trust` |
| `password_encryption` | `scram-sha-256` | |
| `ssl` | `off` | Boucle locale seulement |
| Superutilisateur local | `admin_r1` | Nom qui n'existe pas chez Supabase |
| Mot de passe local | 28 caractères tirés au hasard en mémoire (option a), jamais affichés ni écrits, masqués dans les journaux du kit | Perdu à la fin du processus : la copie ne peut plus être ouverte en SQL (voir § 9) |
| `log_statement` / `log_min_error_statement` | `none` / `panic` | Aucune requête, donc aucune valeur, dans les journaux du serveur |
| `fsync`, `synchronous_commit`, `full_page_writes` | `off` | Copie jetable, sans exigence de durabilité |
| `wal_level` / `max_wal_senders` / `max_wal_size` | `minimal` / 0 / 256 Mo | Aucune réplication possible |
| Service Windows | Aucun | Démarrage par B1, arrêt par B4 |

Contrôles faits pendant que l'instance tournait :

* `SHOW listen_addresses` = `127.0.0.1`, `SHOW port` = 54330, `pg_hba_file_rules` : une seule règle, sans erreur ;
* `pg_stat_activity` : un seul client, `127.0.0.1` (le contrôle lui-même) ;
* 6 processus `postgres` lancés depuis `S:\r2`, aucun autre processus `postgres` sur le poste ;
* une seule connexion TCP pour ces processus : l'écoute sur `127.0.0.1:54330` ; aucun point UDP ; **0 connexion hors de 127.0.0.1**.

---

## 4. Volume S: et chiffrement

| Élément | État |
| :--- | :--- |
| Fichier | `D:\radiza-chiffre\radiza-restauration.vhdx`, dynamique, 2 Go au plus (608 174 080 octets sur D: en fin de séance) |
| Volume | NTFS, nom `RADIZA-RESTAURATION`, 2 032 Mo |
| Chiffrement | BitLocker XTS-AES 128, entièrement chiffré, protection active ; un seul protecteur, le mot de passe (pas de clé de récupération, par votre choix) |
| Indexation Windows | Désactivée |
| Création | Par vous, dans une fenêtre administrateur, avec le script contrôlé de la phase B |
| Contrôle à chaque essai | `BitLockerProtection` = 1 (chiffré et protégé) ; B1 a constaté de son côté « volume S: chiffré par BitLocker » |
| Espace libre | 2 016 Mo avant, 1 628 Mo après |
| État en fin de mission | Monté et déverrouillé. Je ne l'ai ni verrouillé ni démonté, faute d'instruction (voir § 14) |

Contenu de `S:` en fin de mission :

| Dossier | Fichiers | Taille | Contenu |
| :--- | ---: | ---: | :--- |
| `r1` | 2 533 | 173,4 Mo | Premier essai arrêté en B1 : binaires et instance vide, sans mot de passe posé, **sans aucune donnée de la sauvegarde** |
| `r1-controles` | 1 | < 0,1 Mo | Journal de console du premier essai |
| `r2` | 3 274 | 204,0 Mo | Copie restaurée (instance arrêtée) : `donnees` 69,3 Mo, `pgsql` 134,3 Mo, `journaux` (2 fichiers), `sorties` (21 fichiers) |
| `r2-controles` | 3 | 0,1 Mo | Journal de console, relevé du catalogue de la copie, résultat des contrôles complémentaires |

---

## 5. Fichiers sources utilisés (lecture seule)

| Fichier dans `R:\sauvegardes-radiza\2026-12-02_225833Z\` | Usage | Contrôle |
| :--- | :--- | :--- |
| `base\base.dump` | Archive restaurée | SHA-256 `62fc417f78229d033fc15bd50a0a55eaddd42e7e7a7198ca7e1bcc427c4d6ba2`, conforme à `SHA256SUMS.txt` (vérifié par B2) |
| `base\roles.sql` | Rôles simulés : 15 rôles, 21 appartenances | Inclus dans le sceau du dossier `base` |
| `base\perimetre.json` | Périmètre attendu et fuseau de la sauvegarde | Idem |
| `base\verifications\verification-2026-12-03_005513.json` | Référence A3 (nombre de lignes de l'archive par table) | Idem |

Non utilisés par la restauration : `base.sql` (déjà comparé à l'archive par A3), les fichiers Storage (vérifiés seulement par leurs empreintes, voir § 11) et les fiches de configuration scellées (ni ouvertes en écriture ni modifiées).

---

## 6. Étapes exécutées

Le script d'orchestration appelle les scripts du kit dans un seul processus PowerShell. Il ne fait rien d'autre que ces appels et des lectures. Le kit, lui, n'a pas été modifié : son empreinte d'ensemble a été contrôlée au début de chaque essai.

| Heure (UTC) | Étape | Résultat |
| :--- | :--- | :--- |
| 02:21:51 | Essai 1 : contrôles préalables, kit, outils, état de `R:` | Conformes |
| 02:22:06 | Essai 1 : B1 dans `S:\r1` | **Arrêt** au moment de poser le mot de passe local (BOM, voir § 9) |
| 02:22:25 | Essai 1 : B4 `-Arreter`, puis contrôle de `R:` | Serveur déjà arrêté ; `R:` identique |
| 02:24:32 | Essai 2 : entrée standard réglée en UTF-8 sans BOM ; contrôles préalables, kit, outils, état de `R:` | Conformes |
| 02:24:47 → 02:25:05 | B1 dans `S:\r2` | Code 0 : instance prête sur 127.0.0.1:54330 |
| 02:25:05 | B2 : empreintes de la sauvegarde | Conformes |
| 02:25:07 | B2 : filtrage de la table des matières, puis rôles simulés | 903 entrées retenues, 0 non prévue ; 15 rôles, 21 appartenances |
| 02:25:15 | B2 : `pg_restore` (`--single-transaction --exit-on-error`) | Réussi en 4 s |
| 02:25:16 | B2 : comparaison des données avec l'archive | 62 tables, 771 lignes, 1 séquence : identiques |
| 02:25:16 → 02:25:20 | B2 : relevé de la structure de la **copie** (14 relevés) | Complet. Code B2 : 0 |
| 02:25:20 → 02:25:22 | Contrôles complémentaires (lecture seule) | Tous conformes |
| 02:25:22 → 02:25:26 | B4 `-Arreter` | Code 0 : serveur arrêté, port 54330 libre |
| 02:25:26 | Contrôle de `R:` après la restauration | Identique ; 0 écart dans les trois dossiers |

---

## 7. Résultats détaillés

### 7.1 Filtrage de l'archive

| Catégorie d'exclusion (établie d'avance par le kit) | Entrées |
| :--- | ---: |
| Extension absente de PostgreSQL pour Windows (`pg_cron`, `supabase_vault`) | 4 |
| Schéma hors périmètre (`graphql`, `graphql_public`, `pgbouncer`, `realtime`, `vault`, contenu de `cron`) | 106 |
| Objet ou droit de la plateforme dans le schéma `extensions` | 70 |
| Publication Realtime | 1 |
| Déclencheurs d'événement de la plateforme (dont `ensure_rls`) | 7 |
| **Total exclu** | **188** |
| Entrées non prévues | **0** |

La liste filtrée réelle est identique, octet pour octet, à celle de l'essai à blanc de la phase C (même SHA-256). La variante réduite n'a pas été utilisée.

### 7.2 Rôles simulés

* 15 rôles repris de `roles.sql`, plus le superutilisateur local `admin_r1` ; 21 appartenances.
* Aucun rôle simulé ne peut se connecter, et aucun n'est superutilisateur : contrôlé par B2 (« 0/15 »), puis par le relevé complémentaire. `admin_r1` est le seul rôle qui peut se connecter et le seul superutilisateur.
* Le droit de superutilisateur de `supabase_admin` a été retiré, comme prévu par le kit.
* Attribut `BYPASSRLS` conservé, tel que relevé dans la sauvegarde : `postgres`, `service_role`, `supabase_admin`, `supabase_etl_admin`, `supabase_read_only_user`.
* 15 réglages de rôle n'ont pas été repris, par conception (rôles simulés sans réglages) : `statement_timeout` (`anon`, `authenticated`, `authenticator`), `lock_timeout` et `session_preload_libraries` (`authenticator`), `search_path` (`postgres`, `supabase_admin`, `supabase_auth_admin`, `supabase_realtime_admin`, `supabase_storage_admin`), `log_statement` (`supabase_admin`, `supabase_auth_admin`, `supabase_storage_admin`), `idle_in_transaction_session_timeout` (`supabase_auth_admin`), `default_transaction_read_only` (`supabase_read_only_user`).

### 7.3 Restauration

* `pg_restore` 17.11 avec `--single-transaction --exit-on-error` : à la première erreur, tout aurait été annulé. Elle a abouti, donc chacune des 903 entrées a été exécutée sans erreur, droits compris (147 entrées ACL, 12 privilèges par défaut).
* Journal de `pg_restore` : 904 lignes, 0 erreur, 0 avertissement, données chargées pour 62 tables. Le journal complet reste dans `S:\r2\journaux` : il n'a pas été transmis.
* Les clés étrangères sont ajoutées après le chargement des données, puis validées. Leur réussite prouve donc l'intégrité référentielle des données restaurées.

### 7.4 Structure : copie contre liste restaurée

| Contrôle (par nom) | Liste | Copie | Résultat |
| :--- | ---: | ---: | :--- |
| Schémas (`auth`, `extensions`, `public`, `storage`, `supabase_migrations`) | 5 | 5 | Conforme |
| Extensions (`pg_stat_statements` 1.11, `pgcrypto` 1.3, `uuid-ossp` 1.1, `plpgsql`) | 4 | 4 | Conforme |
| Tables (`auth` 27, `public` 24, `storage` 10, `supabase_migrations` 1) | 62 | 62 | Conforme |
| Vues (`public.v_market_demands_aggregated`) | 1 | 1 | Conforme |
| Vues matérialisées | 0 | 0 | Conforme |
| Séquences (`auth.refresh_tokens_id_seq`) | 1 | 1 | Conforme |
| Fonctions (`auth` 4, `public` 51, `storage` 24 ; dont 49 `SECURITY DEFINER`) | 79 | 79 | Conforme |
| Types (10 énumérations) | 10 | 10 | Conforme |
| Index autonomes | 158 | 158 | Conforme |
| Clés primaires, contraintes d'unicité et d'exclusion | 87 | 87 | Conforme |
| Contraintes CHECK écrites à part (présence) | 4 | 4 | Conforme |
| Clés étrangères | 82 | 82 | Conforme |
| Déclencheurs (`auth` 1, `public` 27, `storage` 11 ; aucun désactivé) | 39 | 39 | Conforme |
| Politiques RLS (`public` 50, `storage` 8) | 58 | 58 | Conforme |
| Tables avec RLS activée | 50 | 50 | Conforme |
| Privilèges par défaut | 12 | 12 | Conforme |

Objets exclus bien absents de la copie : 0 déclencheur d'événement, 0 publication, 0 abonnement, 0 serveur ou wrapper de données externes, 0 correspondance d'utilisateur. Aucune extension réseau (`dblink`, `postgres_fdw`, `http`, `pg_net`) ni `pg_cron` ou `supabase_vault`.

### 7.5 Données

* Comparaison du kit (B2), table par table, entre l'archive et la copie : nombre de lignes, nombre de colonnes et empreinte du contenu. Résultat : **62 tables identiques sur 62** ; séquence `auth.refresh_tokens_id_seq` identique ; `identique = true`.
* Comparaison complémentaire avec le rapport A3 : **62 tables sur 62 au même nombre de lignes**, 771 lignes de part et d'autre.

### 7.6 Intégrité relationnelle, Auth et Storage

| Contrôle | Résultat |
| :--- | :--- |
| Tables témoins | `auth.users` 17, `public.profiles` 17, `public.companies` 6, `storage.objects` 18, `storage.buckets` 2, `supabase_migrations.schema_migrations` 14 : conformes à A3 |
| Contrainte `profiles_id_fkey` (`public.profiles` → `auth.users`) | Présente et validée (variante complète) |
| Profils sans utilisateur `auth` | 0 |
| Objets Storage sans compartiment | 0 |
| Objets par compartiment | `public-assets` 18, `private-documents` 0 : cohérent avec A4 (18 fichiers sur 18, `private-documents` vide) |
| Contraintes non validées | Les 4 CHECK écrites à part (`campaigns.chk_campaigns_currency`, `demand_responses.chk_demand_responses_currency`, `notifications.chk_notifications_action_url_internal`, `orders.chk_orders_currency`). Elles sont `NOT VALID` dans l'archive elle-même, d'où leur écriture séparée par `pg_dump` : conforme à la sauvegarde |

### 7.7 Droits : cohérence avec la fiche 17 (Security Advisor)

| Point de la fiche 17 | Copie restaurée |
| :--- | :--- |
| 8 fonctions `SECURITY DEFINER` de `public` exécutables par `anon` | 8 |
| 28 fonctions `SECURITY DEFINER` de `public` exécutables par `authenticated` | 28 |
| Vue `v_market_demands_aggregated` sans `security_invoker` (erreur) | Aucune option sur la vue : identique |
| RLS active sans politique : `public._backup_profiles_pre_auth4` (information) | Seule table de `public` dans ce cas : identique |

Entrées de droits sur les tables, vues et vues matérialisées de `public`, par bénéficiaire : `postgres` 200, `service_role` 200, `authenticated` 101, `anon` 46. Ces nombres sont donnés à titre d'information, car la référence de comparaison sera le relevé de la production (B3).

### 7.8 Relevé de la structure de la copie

B2 a fait le relevé de la **copie locale** avec les requêtes du kit C : 14 relevés (01 à 09 et 11 à 15 ; les relevés 00, 10 et 18, qui ne servent pas ici, sont exclus par le kit), dans `S:\r2\sorties\rapport\releve-copie`. **Ce n'est pas un relevé de la production** : aucune connexion à Supabase. Ces fichiers serviront à B3, qui compare des fichiers sans se connecter.

---

## 8. Comparaison avec A2 et A3

A2 a produit l'archive `base.dump`, à laquelle B2 compare directement la copie (§ 7.5). A3 a relevé 67 tables et 896 lignes dans l'archive :

| Schéma | Tables A3 | Lignes A3 | Tables restaurées | Lignes dans la copie | Résultat |
| :--- | ---: | ---: | ---: | ---: | :--- |
| `auth` | 27 | 190 | 27 | 190 | Identique |
| `public` | 24 | 465 | 24 | 465 | Identique |
| `storage` | 10 | 102 | 10 | 102 | Identique |
| `supabase_migrations` | 1 | 14 | 1 | 14 | Identique |
| `cron` | 2 | 27 | 0 | — | Exclu par conception (`pg_cron` absent de PostgreSQL pour Windows) |
| `realtime` | 2 | 98 | 0 | — | Exclu par conception (schéma hors périmètre) |
| `vault` | 1 | 0 | 0 | — | Exclu par conception (`supabase_vault` absent ; table vide) |
| **Total** | **67** | **896** | **62** | **771** | **771 sur 771 lignes restaurables** |

Tables non restaurées : `cron.job` (1 ligne), `cron.job_run_details` (26), `realtime.schema_migrations` (98), `realtime.subscription` (0), `vault.secrets` (0), soit 125 lignes. Elles restent dans l'archive : la tâche planifiée de `cron.job` y est conservée et pourra être recréée sur décision lors d'une vraie restauration Supabase.

---

## 9. Anomalies, écarts expliqués et réserves

**Classement.**

| Classe | Éléments |
| :--- | :--- |
| Réussi | Restauration de toute la liste filtrée ; données identiques ; structure conforme ; intégrité relationnelle ; isolement réseau ; sauvegarde inchangée |
| Partiel | Aucun |
| Non restaurable par conception (exclusions prévues) | 5 tables et 125 lignes (§ 8) ; 5 schémas de la plateforme ; 7 déclencheurs d'événement dont `ensure_rls` ; 1 publication Realtime ; 70 objets de la plateforme dans `extensions` ; extensions `pg_cron` et `supabase_vault` ; 15 réglages de rôle ; superutilisateur retiré à `supabase_admin` |
| Expliqué | 4 contraintes CHECK `NOT VALID`, comme dans l'archive ; baisse de C: de 4 848 à 3 825 Mo pendant la séance, alors qu'aucun fichier de la restauration n'est sur C: (fichier d'échange à 6 871 Mo alloués en fin de séance, cause probable, non prouvée) |
| Bloquant | Aucun |

**Incidents.**

1. **Premier essai arrêté en B1 (`S:\r1`).** PostgreSQL a refusé la commande qui pose le mot de passe local (« syntax error at or near "ALTER" », précédé d'un caractère invisible). La console du processus que j'avais lancé était en page de code 65001. Dans ce cas, .NET Framework écrit une marque d'ordre des octets (BOM) au début de l'entrée standard de tout programme lancé, avant même les octets envoyés par le kit, qui sont, eux, sans BOM. J'ai confirmé la cause par un essai inoffensif : sans réglage, le programme recevait `EF BB BF` avant `ALTER` ; avec le réglage, il recevait directement `ALTER`. J'ai corrigé **mon script de lancement** (entrée standard en UTF-8 sans BOM), **sans modifier le kit**, puis relancé dans un dossier neuf, `S:\r2`. Le mot de passe de l'essai 1 n'a jamais été posé ni affiché : le kit masque les secrets dans les messages d'erreur, et l'instance de `S:\r1` n'a reçu aucune donnée. Ce dossier reste en place, car je ne supprime rien sans autorisation.
2. **Ligne de commentaire exécutée (essai 2).** En retirant le caractère invisible de mon script, j'ai aussi retiré le `#` de sa première ligne. Cette ligne a été lue comme une commande : elle a seulement affiché « B1 n'est pas reconnu », sans aucun effet, avant toute opération. Le `#` a été rétabli après l'exécution.

**Réserves.**

* **Critères 2 (seconde moitié) et 3 de R1 non évalués.** La comparaison des nombres de lignes, des fonctions, des politiques, des contraintes, des déclencheurs et des droits avec le relevé de la production demande le kit C (exclu de cette mission), puis B3. Les contrôles par nom faits ici (§ 7.4) prouvent que tout ce que contient l'archive a été restauré. Ils ne prouvent pas que l'archive est identique à la production d'aujourd'hui.
* **Copie non détruite.** La feuille de route (§ 5.7) prévoit la destruction de la copie en fin de séance, sauf exception décidée au titre de D-02. Vous m'avez demandé de ne supprimer aucune base ni aucun volume de test : la copie reste donc sur `S:`, instance arrêtée. La décision vous revient (§ 14).
* **Volume `S:` encore déverrouillé.** La feuille de route demande qu'il ne soit monté que pendant la séance.
* **Mot de passe local perdu.** La copie ne peut plus être ouverte en SQL (B4 `-Demarrer` relancerait le serveur, mais aucune connexion ne serait possible). Cela n'empêche pas B3, qui compare des fichiers. Une répétition de migrations demandera une restauration neuve, ce qui est la règle de la feuille de route.
* **Fichier d'échange.** Des pages de mémoire de la séance peuvent avoir été écrites dans `C:\pagefile.sys` (risque résiduel 8 de la feuille de route, § 5.7). Faire effacer ce fichier à l'arrêt est un réglage de Windows, sur votre décision.
* **Limites de R1.** R1 ne vérifie que la base. Elle ne reproduit pas le service Auth (connexions, jetons, courriels), le service Storage (fichiers, envois), PostgREST, la planification `pg_cron`, Realtime, Vault, les fonctions Edge, les clés ni les réglages du projet.
* **Valeurs citées.** Les seules valeurs de ligne citées dans ce rapport sont les identifiants des deux compartiments Storage (`public-assets`, `private-documents`). Ce sont des noms de configuration, qui figurent déjà dans les migrations du dépôt et dans le compte rendu du lot 0.1b.

---

## 10. Confirmation : Supabase n'a pas été modifié

* Aucun outil du connecteur Supabase n'a été appelé pendant la mission 0-II, et aucune migration n'a été exécutée.
* Le kit ne donne à ses programmes que des paramètres de connexion locaux (`127.0.0.1`, port 54330, SSL désactivé). Il retire toutes les variables `PG*` héritées et neutralise le fichier de mots de passe (`PGPASSFILE=NUL`).
* Aucun mot de passe de la production n'a été utilisé : le seul mot de passe de la séance était local et aléatoire.
* Côté instance : écoute sur `127.0.0.1` seulement, une seule règle d'accès locale, client unique `127.0.0.1`, aucune connexion TCP ni UDP hors de la boucle locale, aucune extension réseau ni aucun serveur externe dans la copie.

---

## 11. Confirmation : les sauvegardes n'ont pas été modifiées

| Contrôle | Avant (instantané de la phase A) | Après la restauration |
| :--- | :--- | :--- |
| Fichiers de `R:\sauvegardes-radiza` | 40 fichiers, 15 467 870 octets | Identique |
| Empreinte de la liste (nom, taille, date de modification) | `fd464272c199c5a83e5cb2178ab2b240e66170d2948240340cc77efde3cf0eb1` | Identique |
| Sceau `base\SHA256SUMS.txt` | `7f1fc22cb91edfdf2f4ba3a1c73ca92a287e79abf71dc659716d81528d85bed5` | Identique ; 0 écart entre les fichiers et le sceau |
| Sceau `configuration\SHA256SUMS.txt` (fiches scellées) | `54b4ae863cd85091a9729f7349ba4618f1dccaf4d44d8dc46d880e57d867f3ec` | Identique ; 0 écart |
| Sceau `storage\SHA256SUMS.txt` | `50f95a2888b2b5640686ab4559a8b16b1e70448e4bb4916b2978392445d95b6a` | Identique ; 0 écart |
| `base\base.dump` | `62fc417f78229d033fc15bd50a0a55eaddd42e7e7a7198ca7e1bcc427c4d6ba2` | Identique |

`R:` n'a été ni verrouillé ni démonté, et aucune écriture n'y a été faite (le journal des restaurations n'est écrit que par B4 `-Detruire`, qui n'a pas été lancé). La copie A5 sur D: et la carte SD `I:` n'ont pas été touchées. Aucune analyse générale de sécurité de Windows n'a été relancée.

---

## 12. Verdict

**Réussite (proposée).** La sauvegarde `2026-12-02_225833Z` est **prouvée restaurable en entier** dans le périmètre de R1 :

* aucune erreur sur la liste filtrée ;
* toutes les exclusions relèvent des catégories établies d'avance ;
* données identiques à l'archive et à A3 ;
* structure conforme ;
* intégrité référentielle vérifiée ;
* aucune valeur de ligne sortie du volume ;
* Supabase et les sauvegardes intacts.

Ce verdict ne vaut pas la porte G0 : celle-ci demande en plus le relevé de la production et la comparaison B3 (critères 2 et 3 de R1), puis les décisions consignées dans un ADR.

---

## 13. État exact de la mission 0-II

| Élément | État |
| :--- | :--- |
| Restauration locale R1 (lot 0.1c) | Faite le 2026-12-03, codes B1 0 et B2 0 ; **en attente de votre validation** |
| Instance `S:\r2` | Arrêtée (B4 `-Arreter`), copie conservée sur `S:` |
| Premier essai `S:\r1` | Arrêté en B1, sans données de la sauvegarde, conservé |
| Volume `S:` | Monté et déverrouillé |
| Kit C, relevé de la production (lot 0.2b) | Non lancé |
| B3, comparaison avec le relevé de la production | Non lancé (relevé de la copie prêt) |
| Rapport de dérive, mémo de décisions, ADR (lots 0.2c et 0.3) | Non commencés |
| Supabase, sauvegardes, fiches scellées | Inchangés |
| Suppressions | Aucune |
| Memory Bank | Seul ce rapport a été ajouté. `development-status.md` et `changelog.md` seront mis à jour après votre validation |

---

## 14. Étape suivante

Décisions attendues de votre part :

1. **Valider ou non ce rapport** (mission 0-II, volet restauration locale).
2. **Volume `S:` entre les séances** : le verrouiller ou le démonter (manipulation de votre côté, ou par moi sur autorisation).
3. **Sort des copies** : conserver `S:\r2` jusqu'à B3 (exception D-02, au plus jusqu'à la fin de la phase 0), puis détruire `S:\r1` et `S:\r2` avec B4 `-Detruire`. Cette commande ajoute une ligne, sans aucune donnée, à `journal-des-restaurations.txt` sur `R:`, ce qui demande votre accord pour cette écriture. Il resterait ensuite à démonter le volume et à supprimer le fichier VHDX.
4. **Effacement du fichier d'échange à l'arrêt** de Windows : à décider (risque résiduel 8).

Puis, selon la feuille de route (phase 0) :

5. **Lot 0.2b : relevé de la production avec le kit C**, en lecture seule. Il demande la seconde autorisation distincte (D-03) et votre saisie du mot de passe de lecture.
6. **B3** : comparaison du relevé de la copie avec celui de la production, sans connexion. Elle évaluera les critères 2 et 3 de R1.
7. **Lot 0.2c**, puis **0.3** : rapport de dérive, mémo de décisions et ADR, puis porte G0.

Rappels déjà notés : révoquer l'accès du connecteur Supabase de claude.ai quand il ne sert plus ; renouveler le mot de passe de la base utilisé pendant le lot 0.1b.

---

## 15. Validation et décisions du porteur du projet (2026-12-03)

* **Volet restauration locale R1 (lot 0.1c) validé** : 62 tables restaurées sur 62, 771 lignes identiques à la sauvegarde, 16 contrôles structurels conformes, aucune erreur de restauration, sauvegarde originale intacte, aucune modification de Supabase.
* Les critères 2 et 3 de R1 restent à vérifier par le relevé de la production (lot 0.2b, kit C), puis par B3.
* Le volume `S:` reste monté et déverrouillé jusqu'à la réalisation de B3.
* Les dossiers `S:\r1` et `S:\r2` sont conservés jusqu'à la fin de la comparaison B3.
* Ne sont pas autorisés à ce stade : B4 `-Detruire`, la suppression du VHDX, l'écriture dans le journal des restaurations sur `R:`.
* L'effacement du fichier d'échange de Windows n'est pas autorisé.
* Suite : préparation du lot 0.2b (kit C), présentée au porteur du projet avant toute connexion à Supabase.
