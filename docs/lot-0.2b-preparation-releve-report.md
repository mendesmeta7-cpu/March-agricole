# Lot 0.2b (mission 0-II) : vérification finale du kit C avant le relevé de la production

*Memory Bank — Plateforme Agricole V1 Expérimentale*
*2026-12-03 — Rapport de préparation. **Aucune connexion à Supabase, C1 non lancé, production inchangée.** S: reste monté, copies `S:\r1`, `S:\r2` et sauvegarde conservées.*

---

## 1. Vérifications effectuées

### 1.1 Code lu en entier

* `C-releve\C1-relever.ps1`, `C-releve\Radiza.Releve.psm1` et les fonctions communes qu'ils appellent (`Read-RadizaParametres`, `Assert-RadizaConnexion`, `Assert-RadizaEmplacement`, `Read-RadizaMotDePasse`, `New-RadizaEnvironnement`, `Invoke-RadizaProgramme`, `Write-RadizaTexte`, `Hide-RadizaSecret`).
* Les 18 fichiers SQL : 00 à 15 et 18, exécutés par C1, plus 19, à la demande seulement et jamais par C1. Ils ont été lus en entier, puis passés dans un analyseur statique qui retire les commentaires et les chaînes avant de compter les instructions, les fonctions appelées et les relations lues.

### 1.2 Lecture seule

| Contrôle | Constat |
| :--- | :--- |
| Instructions par fichier | Exactement 4 : `SET TRANSACTION READ ONLY` ; `SET LOCAL search_path = ''` ; `SET LOCAL statement_timeout = '60s'` ; un seul `SELECT jsonb_build_object(...)` |
| Envoi par C1 | Chaque fichier est envoyé à son propre psql, sur l'entrée standard, entre `BEGIN;` et `ROLLBACK;`. Options : `-X` (aucun fichier psqlrc), `--no-password`, `ON_ERROR_STOP=1`. Cela fait 17 sessions, une par fichier |
| Contrôle du résultat | C1 arrête tout si un résultat ne porte pas `lecture_seule = "on"` ou ne correspond pas au fichier |
| Méta-commandes psql | Aucune : 0 barre oblique inverse hors des chaînes |
| Fonctions appelées | Uniquement des fonctions intégrées de PostgreSQL, sans effet de bord : lecture du catalogue (`pg_get_*def`, `has_*_privilege`, `aclexplode`, `format_type`…), formatage, agrégats, `md5`. **Aucune fonction de l'application** (`public.*`, `auth.*`, `storage.*`) |
| Exécution dynamique | Une seule : `query_to_xml` exécute `SELECT count(*) FROM %I.%I` (relevé 15). Les noms viennent du catalogue et sont cités par `format('%I')` |
| Relations lues | Catalogues système, `information_schema.columns`, `auth.users` (nombre), `cron.job`, `cron.job_run_details`, `storage.buckets`, `storage.objects`, `supabase_migrations.schema_migrations`, 7 tables `public` (nombres, relevé 18), `public.profiles` (nombres par rôle) |
| Garde-fou ultime | En transaction `READ ONLY`, PostgreSQL refuse `INSERT`, `UPDATE`, `DELETE`, `COPY FROM`, tout `CREATE`, `ALTER` ou `DROP`, ainsi que `nextval`. Le `ROLLBACK` final annule le reste. Un essai confirme que l'en-tête du relevé bloque une écriture |
| Effets restants | Uniquement physiques ou de journalisation : compteurs de statistiques, bits d'indice (*hint bits*), journaux de connexion de Supabase (nom d'application `radiza-kit`). Le texte SQL peut figurer dans les journaux ; il ne contient aucun secret |

### 1.3 Données collectées

La structure est relevée en entier : politiques, droits, empreintes MD5 des fonctions, déclencheurs, contraintes, colonnes, index, vues, extensions, schémas et rôles. Pour les données, seulement des nombres :

* lignes par table et comptes par rôle (relevé 15) ;
* nombres ciblés et fuseau horaire (relevé 18) ;
* buckets, puis nombre et taille des fichiers par premier dossier, un UUID étant remplacé par « (identifiant ») (relevé 11) ;
* historique des migrations (relevé 12) : version, nom, nombre d'instructions et empreinte. Jamais `created_by` ni le texte des instructions.

**Aucune** valeur de ligne, adresse e-mail, téléphone, nom, valeur de réglage ou `created_by` n'est collectée. Le relevé 14 ne donne que des **noms** de réglages.

### 1.4 `pg_cron`

* **Messages d'exécution : retirés entièrement** (correction n° 1). Il reste :
  * le bilan par statut : nombre d'exécutions, première, dernière, durée maximale ;
  * les 20 dernières exécutions : `jobid`, statut, début et fin.
* **Commandes** : une commande qui contient un motif sensible (adresse web, `bearer`, `authorization`, clé, `service_role`, mot de passe, `secret`, `token`, JWT) est remplacée par `(commande masquee : motif sensible ; md5 …)`.
* **Commande en place**, lue dans la sauvegarde du 2026-12-02 et non en production :
  * une seule tâche, `radiza_close_expired_campaigns`, planifiée `5 0 * * *`, active ;
  * sa commande de 158 caractères ne contient aucun motif sensible : elle fixe la raison technique `campaign_closure_job` puis appelle `public.check_and_close_expired_campaigns()` ;
  * elle ne serait pas masquée. C'est du code, sans donnée.

### 1.5 Secrets et données personnelles dans les sorties

* `Write-RadizaTexte` masque toute occurrence du mot de passe dans les fichiers, et les messages d'erreur de psql sont masqués aussi.
* **Console** : nom de chaque relevé et sa taille en octets, puis le dossier de sortie. En cas d'erreur, seule la première ligne du message (masquée) est affichée.
* Le lanceur n'utilise **pas** `Start-Transcript`, qui inscrirait le nom du compte Windows et celui de la machine.
* **Détecteur de non-divulgation**, nouveau et hors kit (`D:\radiza-mission-0-II\controle-divulgation.cjs`). Il cherche neuf catégories : e-mail, téléphone (+243), JWT, clé Supabase secrète, chaîne de connexion, mot de passe, `Bearer`, empreinte bcrypt, jeton opaque. Il n'affiche jamais de valeur, seulement des nombres. Résultats :
  * 9 cas inventés sur 9 détectés ;
  * 0 faux positif sur les contre-exemples (MD5, SHA-256, noms d'objets) ;
  * 0 correspondance sur le relevé de la copie restaurée (`S:\r2`, 14 fichiers) ;
  * 0 sur le relevé du banc, dont la base contient des pièges : faux e-mails, jetons, secrets du coffre, réglage JWT.

### 1.6 Mot de passe

* **Saisie** : `Read-Host -AsSecureString` (sans écho). Il ne passe pas par PSReadLine, donc il est absent de `ConsoleHost_history.txt`. Il n'est jamais saisi à l'invite ni passé en argument : `Invoke-RadizaProgramme` refuse de lancer un programme dont les arguments contiennent un secret.
* **Où il existe** : `PGPASSFILE=NUL`. Le mot de passe n'existe que dans la variable `PGPASSWORD` de l'environnement de chaque psql enfant, et en clair dans la mémoire du processus PowerShell jusqu'à sa fermeture.
* **Journalisation et historique** :
  * aucune politique `ScriptBlockLogging`, `ModuleLogging` ou `Transcription` (HKLM, HKCU, HKLM 32 bits), vérifié le 2026-12-03 et revérifié par le lanceur ;
  * historique PSReadLine : modifié le 2026-12-01T00:44:13Z, 23 530 octets. Le lanceur compare son état avant et après.
* **Contrôle direct** : avant de fermer, le lanceur cherche le mot de passe dans chaque fichier produit et dans l'historique. Il répond oui ou non, sans rien afficher d'autre.
* **Presse-papiers** : l'historique du presse-papiers Windows est **activé**. Le mot de passe doit être **tapé**, jamais collé.

## 2. Corrections apportées

1. **Relevé 10** (`essais\construction\generer-releve.cjs`, puis régénération de `C-releve\sql\10-pg-cron.sql`) :
   * colonne `message` (80 premiers caractères de `return_message`) supprimée ;
   * bilan par statut ajouté ;
   * commande masquée si elle contient un motif sensible ;
   * texte de remplacement en ASCII seulement, compatible avec tous les clients.

   Les 17 autres fichiers SQL sont identiques, octet pour octet, à la copie faite avant la correction (`scratchpad\mission-0-II\avant-correction-kit-c\`). Les champs de `taches` ne changent pas, donc C2 ne voit pas de faux écart.
2. **`PROCEDURE-C-releve.md`** : la ligne 10 du tableau décrit le nouveau contenu.
3. **Banc d'essai** : `essais\banc\preparer-banc.ps1` crée désormais la base `prod_imitee` (copie de `depot`, puis `02-prod-imitee.sql`). Son en-tête annonçait cette étape, mais le script ne la faisait pas, ce qui empêchait de refaire les essais en suivant `RESULTATS.md`.
4. **Essais refaits** sur un banc reconstruit de zéro, dans l'ordre documenté : 156 sur 156 (§ 2 bis).
5. **Kit rescellé** : 85 fichiers, `fbb1b542…6b8a`, conforme (§ 2 bis).

Rien d'autre n'a changé dans le kit : ni C1, ni les modules, ni les autres scripts, ni la référence de C2, ni `ecarts-connus.json`.

### 2 bis. Résultats des essais et scellement

* **Banc reconstruit de zéro** avec le script corrigé : 34 migrations rejouées dans `depot`, puis `prod_imitee` créée.
* **Essais : 156 sur 156** (A 39, C 42, B 42, D 17, communs 16), dans l'ordre documenté. Le premier passage de la série C avait échoué, pour deux raisons :
  * la base `prod_imitee` était absente (correction n° 3) ;
  * un accent dans le texte de remplacement cassait l'essai qui imite le SQL Editor en un bloc, car `psql -c` lit en ANSI. D'où le texte en ASCII de la correction n° 1. C1, qui envoie le SQL en UTF-8, n'était pas touché.
* **Ce que la série C vérifie** :
  * 17 relevés `"lecture_seule": "on"` avec `search_path` vide ;
  * une écriture bloquée par l'en-tête ;
  * 18 dérives volontaires détectées ;
  * l'échec d'une tâche signalé sans le détail du message ;
  * aucun marqueur secret dans les relevés ni dans les comparaisons.
* **Documents** : `verifier-docs.cjs` a contrôlé 11 documents et 74 liens, sans aucun écart.
* **Kit rescellé** (`sceller-kit.cjs`) : 85 fichiers, empreinte d'ensemble `fbb1b542904c3add2fb4efb20be9a657558c74f957a57f5d49eeaca3ca0e6b8a`. `verifier-kit.ps1` le déclare conforme. Par rapport au sceau du 2026-12-01 (84 fichiers, `56cdf1f9…dd25`) :
  * `10-pg-cron.sql` et `PROCEDURE-C-releve.md` sont modifiés ;
  * le certificat `config/prod-ca-2021.crt`, déposé pendant le lot 0.1b, est désormais scellé (empreinte du fichier PEM `700723…f3b7`). Un certificat remplacé serait donc détecté.
* **Banc arrêté puis supprimé**, comme à la fin de la mission 0-I. Le port 54329 est libre et `essais\bancs` est effacé (données inventées et mot de passe du banc). Les scripts d'essai sont conservés.

## 3. Risques restants

| Risque | Niveau | Mesure |
| :--- | :--- | :--- |
| **Poste non certifié sain** (ver USB du 2026-12-02 : assainissement suspendu, analyse complète hors ligne et vérifications après redémarrage non faites) | **Élevé** : un programme qui lit la mémoire ou le clavier pourrait capter le mot de passe | **Condition préalable n° 1** (§ 7). Aucune mesure du kit ne compense ce risque |
| Mauvais mot de passe | Moyen : deux refus le 2026-12-02 ; risque de blocage temporaire de l'adresse IP | Une seule tentative par lancement (code 2 de psql = arrêt immédiat) ; ne pas relancer sans en parler |
| Historique du presse-papiers activé | Moyen si le mot de passe est collé | Taper, ne pas coller |
| Mot de passe en clair en mémoire et dans l'environnement de psql | Faible, local | Processus fermé à la fin ; fichier d'échange sur C: (son effacement n'est pas autorisé) |
| Connexion directe en IPv6 seulement | Faible | Un échec réseau arrête C1 sans tentative d'authentification ; même chemin que A1 le 2026-12-02 |
| C2 en code 3 (écart nouveau) | Possible | Arrêt, aucune écriture, arbitrage selon la grille du § 6 |
| Activité depuis la sauvegarde | Certaine pour la tâche planifiée ; possible pour le reste | Grille du § 6 ; le porteur du projet indique s'il y a eu des essais depuis le 2026-12-02 à 22:58 UTC |
| Lanceur non essayé de bout en bout | Faible | Les étapes 1 à 7 s'arrêtent avant toute connexion. La seule étape connectée est C1, essayé. Les étapes suivantes se font hors ligne et ont été essayées une par une (détecteur, C2, scellement) |
| Le connecteur Supabase de claude.ai reste connecté avec des droits d'écriture sur tout le compte | Hors kit | Non utilisé ; à décider par le porteur du projet |

## 4. Commandes exactes

À lancer par le porteur du projet, depuis une fenêtre PowerShell **non élevée** :

```powershell
Start-Process powershell.exe -ArgumentList '-NoProfile','-ExecutionPolicy','Bypass','-File','D:\radiza-mission-0-II\lancer-C1.ps1'
```

Le lanceur enchaîne dans une nouvelle fenêtre les étapes ci-dessous. Les étapes 1 à 7 se font sans connexion et s'arrêtent au moindre écart.

| N° | Étape | Commande |
| :---: | :--- | :--- |
| 1 | Intégrité du kit | `D:\radiza-kits-supabase\verifier-kit.ps1` |
| 2 | Programmes PostgreSQL | `D:\radiza-kits-supabase\outils\preparer-outils.ps1 -ControleSeulement` |
| 3 | BitLocker sur R: (code 1) | `Get-RadizaChiffrement 'R:\'` |
| 4 | Certificat racine : empreinte SHA-256 DER `807025AD…CAFA` et date de validité | lecture de `config\prod-ca-2021.crt` |
| 5 | Aucune politique de journalisation PowerShell | lecture du registre |
| 6 | État de l'historique PSReadLine | lecture de la date et de la taille |
| 7 | Confirmation `RELEVER`, puis mot de passe **tapé** | `Read-Host` ; `Read-Host -AsSecureString` |
| 8 | **Relevé, seule étape connectée** | `D:\radiza-kits-supabase\C-releve\C1-relever.ps1 -MotDePasse <SecureString>` |
| 9 | Non-divulgation | `node D:\radiza-mission-0-II\controle-divulgation.cjs <dossier>` |
| 10 | Comparaison hors ligne | `D:\radiza-kits-supabase\C-releve\C2-comparer.ps1 -Releve <dossier>` |
| 11 | Mot de passe absent des fichiers et de l'historique | recherche en mémoire ; réponse oui ou non |
| 12 | Bilan et scellement | `D:\radiza-kits-supabase\sceller-dossier.ps1 -Dossier <dossier>` |

**Paramètres de connexion** (`config\parametres.psd1`, lus par C1) :

* hôte `db.<projet>.supabase.co`, port 5432 (connexion directe, IPv6) ;
* utilisateur et base `postgres` ;
* `sslmode=verify-full` avec `prod-ca-2021.crt` ;
* `PGCONNECT_TIMEOUT=20`, `PGAPPNAME=radiza-kit`.

**Droits nécessaires** : ceux du rôle `postgres` (non superutilisateur, contourne la RLS). Créer un rôle dédié en lecture seule serait une écriture en production, donc exclu avant G0.

**Après le relevé** (sans connexion, sur autorisation séparée) : B3, qui compare ce relevé au relevé de la copie `S:\r2` et écrit dans `S:\r2\sorties\rapport\comparaison-structure`.

## 5. Fichiers créés

| Emplacement | Contenu |
| :--- | :--- |
| `R:\sauvegardes-radiza\releves\AAAA-MM-JJ_HHMMSSZ\` (nouveau dossier sur le volume chiffré) | 17 fichiers `NN-*.json` (00 à 15, 18), `comparaison\comparaison.md`, `comparaison\comparaison.csv`, `lanceur-C1-bilan.txt` et `SHA256SUMS.txt` |
| Ailleurs | Rien. Aucun fichier sur C:, dans le dépôt ou sur la carte I: ; aucune transcription ; aucune écriture en production |

Préparés le 2026-12-03, hors kit et hors dépôt, dans `D:\radiza-mission-0-II\` : `lancer-C1.ps1` et `controle-divulgation.cjs`. Ce dossier survit à un redémarrage, contrairement au dossier temporaire de la session.

## 6. Grille de lecture : changements normaux ou anomalies

Elle sert pour B3 (copie du 2026-12-02 à 22:58 UTC comparée au relevé) et pour les écarts de C2. **On ne présume pas que la base est restée inchangée.**

### A. Changements métier normaux : à consigner

* Nombres de lignes en hausse ou en baisse dans les tables métier (`companies`, `company_members`, `company_products`, `productions`, `campaigns` et ses tables de zones, dépôts et destinations, `demands`, `demand_responses`, `orders`, `order_items`, `stock_reservations`, `notifications`, `audit_logs`, `resellers`, `feed_banners`, `feed_categories`). Ces changements doivent correspondre aux essais du porteur du projet depuis le 2026-12-02 à 22:58 UTC, et la **structure doit être inchangée**.
* Hausse de `auth.users`, avec la même hausse de `public.profiles` (une inscription crée les deux).
* Fichiers Storage en plus ou en moins dans les dossiers déjà connus (logos, productions, documents), sans changement des réglages des buckets.

### B. Changements techniques normaux : à consigner

* `pg_cron` : une exécution de plus par jour, vers 00:05 UTC, au statut `succeeded`. Au moins une est attendue (le 2026-12-03 à 00:05 UTC).
* Mêmes réglages et même commande pour la tâche, l'écart connu sur `active` restant accepté.
* Fermeture automatique de campagnes échues par cette tâche : statuts et notifications, sans changement de structure.
* Tables internes d'Auth : `sessions`, `refresh_tokens`, `audit_log_entries`, `flow_state`, `one_time_tokens`, `mfa_*`. Leurs nombres varient avec chaque connexion, y compris celles des essais.

### C. À expliquer : question au porteur du projet, sans conclure à une anomalie

* Des nombres changés alors que le porteur du projet déclare n'avoir fait aucune activité.
* Une baisse dans une table dont les flux ne prévoient pas de suppression. Il faut le vérifier dans `docs/business-rules.md` : la grille n'invente aucune règle.
* `auth.users` et `public.profiles` qui ne bougent pas ensemble, ou une répartition par rôle qui change sans nouveau compte.
* Une exécution `pg_cron` en échec : seul le statut est connu, puisque les messages ne sont plus relevés.
* Une table de plus dans `non_comptees` du relevé 15 (droit de lecture différent pour `postgres`).

### D. Véritables anomalies : arrêt, aucune écriture, arbitrage du porteur du projet

* **Toute différence de structure** :
  * politiques RLS, RLS désactivée, droits sur les tables, colonnes ou fonctions, droits par défaut ;
  * empreinte, `SECURITY DEFINER`, `search_path` ou propriétaire d'une fonction ;
  * déclencheurs (y compris sur `auth.users`) et déclencheurs d'événement ;
  * contraintes, colonnes et valeurs par défaut, index, vues ;
  * droits sur le schéma `public` (contrôle R-2) ;
  * extensions, schémas, rôles (nouveau rôle, rôle de connexion, superutilisateur).
* **Historique des migrations** : une ligne en plus, en moins, ou une empreinte changée (contrôle C1 : 14 versions).
* **`pg_cron`** : une tâche ajoutée ou supprimée, ou une planification, une commande ou une base changée.
* **Storage** : un bucket créé ou supprimé, son caractère public ou ses limites changés, ou une politique Storage changée.
* **`_backup_profiles_pre_auth4`** : un nombre de lignes changé (cette table ne doit plus bouger).
* Une table métier disparue, ou vidée sans explication.

## 7. Conditions avant d'autoriser C1

1. **Réévaluation explicite du risque du poste par le porteur du projet** : l'assainissement est suspendu, et l'analyse complète hors ligne ainsi que les vérifications après redémarrage restent à faire. Les analyses générales de Windows ne sont pas relancées sans son autorisation. Si le poste reste douteux, le porteur peut aussi choisir la méthode SQL Editor (PROCEDURE-C, § 3) : aucun mot de passe de base n'est alors saisi sur le poste.
2. **Décision D-03** : méthode psql avec C1.
3. **Autorisation écrite** de créer `R:\sauvegardes-radiza\releves\` et d'y écrire le relevé.
4. **Mot de passe** : le porteur du projet le tape lui-même. Pas de réinitialisation.
5. **Activité** : le porteur du projet indique s'il a utilisé l'application depuis le 2026-12-02 à 22:58 UTC.
6. **Conditions techniques** : R: monté et déverrouillé, avec BitLocker en code 1 ; kit conforme (étape 1) ; aucune autre fenêtre PowerShell utilisée pendant le relevé.

**Ensuite seulement** : C1 par le lanceur, puis compte rendu (code final, nom du dossier, bilan). B3, 0.2c et 0.3 demandent chacun une autorisation distincte.
