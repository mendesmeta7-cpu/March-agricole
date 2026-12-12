# Séance 2 — C1 A + B, 034, 037, 035 (porte G1) : dossier et procédure

*Memory Bank — Plateforme Agricole V1 Expérimentale*
*Préparé le 2026-12-07 après la clôture de G0 (ADR-089). **Rien n'est exécuté.** Chaque étape est présentée et autorisée séparément : une autorisation pour une étape ne vaut pas pour la suivante.*

> **Note d'exécution (2026-12-10).** Séance exécutée du 2026-12-08 au 2026-12-10 et **terminée** : historique de 37 lignes pour 37 fichiers. Le texte ci-dessous est la procédure telle que préparée ; il n'est pas réécrit. Écarts : exécution par `execute_sql` du connecteur sur décision du 2026-12-08, qui amende l'« Exécutant » du § 0 et l'interdit d'exécution de SQL par l'agent (ADR-090) ; 037 et test d'accès de la 035 exécutés par le porteur du projet dans le SQL Editor après refus du connecteur ; C2 du 2026-12-10 ni conforme ni validé (exception accordée) ; au § 0, les notes lisibles par tous sont le constat S-01 de l'audit, et non S-03. Rapport : `docs/seance-2-migrations-production-report.md`.

Interdits permanents : `supabase db push`, `supabase migration up`, `supabase migration repair` et toute commande équivalente ; outil `apply_migration` du connecteur (ADR-040) ; exécution de SQL par l'agent sur la production ; commande Git ; déploiement ; suppression d'un fichier ou d'un volume.

---

## 0. En bref

| | |
| :--- | :--- |
| Objet | Rapprocher l'historique des migrations (C1 A + B), retirer aux visiteurs la lecture des dépôts (034), aligner le dépôt sur la production pour une politique déjà absente (037), rendre privées les notes internes des produits (035) |
| Constats fermés | S-14 (historique), S-02 (dépôts lisibles par `anon`), S-03 (notes lisibles par tous), écart C1 de la politique `products_select_active` |
| Ordre | Sauvegarde et relevé du jour → **C1-A** → **C1-B** → **034** → **037** → **035**, chaque migration suivie de ses contrôles puis de sa ligne d'historique |
| Exécutant | Le propriétaire, dans le SQL Editor du tableau de bord, chaque fichier **d'un seul bloc** (ADR-040) |
| Effet sur le Web déployé | Aucune panne attendue : la 034 ne touche que les visiteurs (aucune page publique ne lit les dépôts) ; après la 035, la version déployée lit des notes vides et ses écritures de notes sont détournées vers la table privée |
| Porte franchie si tout réussit | **G1** (feuille de route § 4.1) : C1, 034, 037, 035 appliquées et contrôlées, lignes d'historique inscrites. G1 débloque le déploiement de W1 (séance 3) |
| Répétition locale | Banc du 2026-12-07 : **35 contrôles conformes sur 35** (§ 6) |
| Durée estimée | 1 h à 1 h 30, sauvegarde et relevé compris |

## 1. Séquence vérifiée

### 1.1 Séquence demandée et séquence du projet

Séquence du message du 2026-12-07 : 034 → 037 → 035 → 038 → MP-6 → MP-2 → MP-5 → MP-3a → MP-4 → MP-3b → 036.

Séquence du projet (pilotage § 16.5 et § 16.6 ; feuille de route § 6.3 et § 19 ; ADR-087), vérifiée contre les fichiers le 2026-12-07 :

| Séance | Étapes | Dépendance qui fixe la place |
| :---: | :--- | :--- |
| 2 | **C1-A → C1-B** → 034 → 037 → 035 | C1 exige un historique de 14 lignes exactement et refuse toute version sans fichier (feuille de route § 6.3) : **C1 avant 034** (D-04, ADR-087) |
| 3 | **Déploiement de W1** ; recette ; **G2** | W1 lit `company_product_private_notes` (`src/lib/queries/products.ts`, `src/lib/actions/products.ts`) : **après 035**. Avant la 035, la page Produits de W1 lèverait « Lecture des notes internes des produits impossible » |
| 4 | 038 → MP-6 → MP-2 → **correction des coordonnées** (inventaire, puis V1 ou V2) → MP-5 | 038 avant MP-5 : sinon la borne B5 serait effacée (pilotage § 10.1). MP-2 après W1 (recommandé, § 5.3 n° 2) : la signature de `complete_user_onboarding` est **identique** avant et après MP-2, donc W1 fonctionne des deux côtés. La correction des données suit MP-2 (§ 5.3 n° 3). MP-5 : contrôle préalable D-10 bloquant |
| 5 | MP-3a → MP-4 | Le Web appelle d'abord les fonctions de MP-3a et MP-4, et revient seul au chemin direct si elles sont absentes (tests `w2*` du Web) : aucun déploiement à synchroniser |
| 6 | MP-3b ; 036 après observation de W1 | MP-3b ferme l'écriture directe des demandes : après vérification du chemin MP-3a sur le Web en service. 036 supprime la colonne héritée : après W1 déployé, recetté et observé (D-07) |

### 1.2 Contradictions signalées (aucune n'empêche la séance 2)

| N° | Constat | Conséquence | Proposition |
| :---: | :--- | :--- | :--- |
| C-1 | La séquence du message commence à 034 et omet **C1 A + B** | Appliquer 034 avant C1 ferait échouer C1 (14 lignes attendues) et imposerait de régénérer les scripts C1 (feuille de route § 6.3) | Garder C1 A + B en tête de la séance 2, comme décidé (D-04) |
| C-2 | La séquence omet le **déploiement de W1** entre 035 et 038, et la **correction des coordonnées** après MP-2 | Sans W1 déployé, G2 ne peut pas être franchie et 036 resterait bloquée ; sans correction, les coordonnées recopiées par l'ancien onboarding restent publiques | Garder l'ordre du § 1.1 |
| C-3 | **Inscription de l'historique** : le changelog (AUTH-4.11, 2026-10-12) retire l'`INSERT` manuel au profit de `supabase migration repair`, que vos règles interdisent sans autorisation ; les scripts C1 (ADR-076) et les en-têtes de 035 et 037 inscrivent les lignes par `INSERT` (`statements` NULL, marqueur dans `created_by`) | Il faut choisir une méthode avant la séance | **Décision D-S2-1** (§ 2.2) : `INSERT` manuel, bloc séparé et gardé (`D:\radiza-seance-2\sql\historique-*.sql`), même format que les 15 lignes de C1-A ; aucun `migration repair` |
| C-4 | Le pilotage (§ 16.6) annonce « historique de 34 lignes » après la séance 2 | 34 lignes après C1 A + B ; **37** après l'inscription de 034, 037 et 035 | Corrigé dans ce dossier |
| C-5 | MP-2 porte le numéro 039 et MP-6 le numéro 040, mais MP-6 s'applique avant MP-2 (ADR-087) | Sans effet sur les objets ; un outil qui lit l'historique y verra 040 inscrite avant 039 | À consigner à la séance 4 ; aucune renumérotation sans votre accord |
| C-6 | La feuille de route (§ 19.3) prévoit une répétition « sur la copie restaurée » | La copie `S:\r2` n'est plus ouvrable en SQL (mot de passe local perdu, 2026-12-03) et relève de E-02 | Répétition faite sur la base `prod_imitee` du kit, qui reproduit l'historique et les écarts connus de la production ; le relevé du 2026-12-07 ne montre aucune différence de structure avec celui du 2026-12-03 (§ 6, limite) |

## 2. Préalables

### 2.1 Conditions (toutes requises)

1. **G0 franchie** : fait le 2026-12-07 (ADR-089).
2. **Votre autorisation explicite de la séance 2**, puis de **chaque étape** (§ 4).
3. **Sauvegarde du jour même** (règle de fraîcheur, D-01) : kit A complet, A1, A2 et A3 (code 0), A4, fiches de configuration du jour scellées, A3 (code 0), copie du conteneur sur D: après la séance. Même méthode que la séance 1 (`docs/seance-1-verification-production-procedure.md`, § 2 et § 5).
4. **Relevé du jour et comparaison au relevé du 2026-12-07** (kit C, lanceur inchangé `f1d3c74c…64c3` ; comparateur, dans un nouvel essai, contre `2026-12-07_030603Z`). Code 0, ou différences toutes expliquées ; **toute différence de structure arrête la séance**. Les préconditions de C1 arrêteraient de toute façon le script sans dommage en cas de dérive de l'historique.
5. Heure : hors de **23:45 à 00:20 UTC** (tâche de clôture à 00:05 UTC) ; poste jugé suffisamment fiable par vous ; C: d'au moins 2 Go libres.
6. Web déployé en service, à vérifier avant (page d'accueil, connexion d'un compte de test Société et d'un compte de test Revendeur existants ; **aucun compte créé**).

### 2.2 Décisions à rendre avant la séance

| N° | Décision | Recommandation |
| :---: | :--- | :--- |
| D-S2-1 | Méthode d'inscription de l'historique (C-3) et marqueur `created_by` | `INSERT` gardé, bloc séparé après les contrôles réussis ; marqueur « seance-2 : appliquée dans le SQL Editor et contrôlée » |
| D-S2-2 | Contrôles par l'API publique (034 : lecture des dépôts refusée sans session ; 035 : table privée refusée, `notes` vide) : par vous (navigateur ou `curl`), ou par l'agent avec la seule clé publique `anon`, en lecture, sur autorisation | Par l'agent sur autorisation, lecture seule, deux requêtes ; ou par vous si vous préférez |
| D-S2-3 | Fiches de configuration de la sauvegarde du jour : remplies de nouveau (comme la séance 1 : connecteur en lecture, puis votre validation) | Oui, remplies de nouveau le jour même |
| D-S2-4 | Après chaque succès, déplacement du fichier appliqué de `supabase/pending/` vers `supabase/migrations/` sans le renommer (opération de fichier locale, sans Git) | Oui, par l'agent, après votre constat du succès ; jamais avant |

## 3. Fiches d'exécution

Pour chaque étape : vous copiez **le fichier entier** dans un nouvel onglet du SQL Editor et vous l'exécutez une fois. Un fichier en erreur n'a rien modifié (une seule transaction ; préconditions en tête). Arrêt au premier écart : rien n'est rejoué, ni réparé, ni contourné.

### Étape 2.1 — C1-A (rapprochement, variante A)

| | |
| :--- | :--- |
| Fichier | `supabase/operations/2026-11-24_c1_rapprochement_historique_A.sql` (`bf3b1c2c…0a34`) |
| Préconditions (vérifiées dans le script) | Aucune copie de l'historique ; exactement 14 lignes ; les 14 versions attendues ; texte enregistré inchangé pour 10 lignes (empreintes md5 du 2026-11-24). **État au 2026-12-07** (contrôles C2 de la séance 1) : 14 lignes, 14 versions, 10 empreintes sur 10, aucune copie |
| Données concernées | `supabase_migrations.schema_migrations` seulement (aucun objet applicatif, aucune donnée métier) |
| Résultat attendu | Notice « C1 : rapprochement variante A terminé (29 lignes). » ; copie `schema_migrations_avant_rapprochement_20261124` créée, fermée aux clients |
| Contrôles après | `SELECT count(*) FROM supabase_migrations.schema_migrations;` → 29 ; contrôle complet en lecture seule (ajouté le 2026-12-08, essayé sur banc 6/6) : `D:\radiza-seance-2\sql\controle-C1-A.sql` (`dd0a76f4…3f60`) → « C1-A CONFORME » |
| Retour arrière | `supabase/operations/2026-11-24_c1_rapprochement_historique_retour_arriere.sql` (`42bbe099…9478`) : restaure les 14 lignes depuis la copie, qui reste en place |
| Risques | Aucun sur l'application. Échec possible si l'historique a changé depuis le 2026-12-07 : rien n'est modifié, et les scripts sont à régénérer |
| Répétition | 2026-11-24 : 20/20 (PGlite) ; 2026-12-07 : conforme (§ 6) |

### Étape 2.2 — C1-B (complément, variante B)

| | |
| :--- | :--- |
| Fichier | `supabase/operations/2026-11-24_c1_rapprochement_historique_B.sql` (`50e2d6bb…df10`) |
| Préconditions | 29 lignes et copie présente (C1-A faite) |
| Effet | Inscrit 011, 012, 013, 020 et 025 avec le marqueur « remplacée, application non prouvée » : elles ne doivent plus jamais être appliquées |
| Résultat attendu | Notice « C1-B : historique complet (34 lignes, dont 5 marquées non prouvées). » |
| Contrôles après | 34 lignes ; aucune version sans fichier dans `supabase/migrations/`. Contrôle complet en lecture seule (ajouté le 2026-12-09) : `D:\radiza-seance-2\sql\controle-C1-B.sql` (`8edaa1ee…3c4d`) → « C1-B CONFORME » 34 / 14 / 0 / 0 / 0 / 10 / 4 / 15 / 5 / false ; comparateur local `D:\radiza-seance-2\comparer-historique-C1-B.ps1` (`014739f5…26eb`) → code 0 (les 29 lignes relues après C1-A inchangées, plus les 5 inscriptions lues dans les octets du fichier C1-B). Banc `D:\radiza-mission-a\banc-controle-C1-B.ps1` : 14 sur 14 |
| Retour arrière | B seule : `DELETE FROM supabase_migrations.schema_migrations WHERE created_by = 'rapprochement-2026-11-24 : remplacée, application non prouvée';` ; A + B : script de retour de C1 |
| Risques | Lecture trompeuse de l'historique si le marqueur est ignoré ; aucun effet sur les objets |

### Étape 2.3 — 034 (dépôts fermés aux visiteurs)

| | |
| :--- | :--- |
| Fichier | `supabase/pending/20261118000034_revoke_anon_select_campaign_depots.sql` (`1add1a6c…cb0a`) |
| Effet | `REVOKE SELECT ON public.campaign_depots FROM anon;` Inchangés : politiques RLS, droits de `authenticated`, fonctions de commande |
| Préconditions | Aucune dans le script. À lire avant : requête R1 de l'en-tête (droits de `campaign_depots`), résultat conservé |
| Données concernées | Aucune donnée modifiée ; les visiteurs ne lisent plus nom, commune, quartier, adresse et repère des dépôts |
| Résultat attendu | Exécution sans erreur |
| Contrôles après | R1 : aucune ligne SELECT pour `anon`, `authenticated` conserve SELECT ; `supabase/tests/campaign_depots_anon_test.sql` (`4b26e16a…45ee`, tout en `BEGIN … ROLLBACK`) → « ✅ PROTECTION DES DÉPÔTS VALIDÉE » ; API publique sans session : lecture refusée (D-S2-2) ; **Web déployé** : page publique d'une campagne sans connexion, puis fiche de campagne et commande d'un revendeur de test connecté (dépôts visibles) |
| Ligne d'historique | `D:\radiza-seance-2\sql\historique-034.sql` (`b4f27864…337c`) : refuse si la 034 n'est pas effective, si elle est déjà inscrite ou si l'historique n'a pas 34 lignes → 35 lignes |
| Retour arrière | `retour-historique-034.sql` (`d1a36875…667c`), puis `retour-034.sql` (`11b36dc3…4709`, `GRANT SELECT … TO anon`) : rétablit l'exposition, en cas de panne bloquante seulement |
| Risques | Une page publique qui lirait les dépôts sans session afficherait une liste vide. Code local : aucune (la page publique construit sa forme par liste blanche, sans dépôts ; seule la fiche du revendeur connecté les lit). Version déployée : vérifiée par le contrôle visuel ci-dessus |

### Étape 2.4 — 037 (politique périmée)

| | |
| :--- | :--- |
| Fichier | `supabase/pending/20261124000037_drop_stale_products_select_active.sql` (`338f253d…b431`) |
| Effet en production | **Aucun** : `DROP POLICY IF EXISTS` sur une politique absente (constat C1 du 2026-11-24, confirmé par les relevés du 2026-12-03 et du 2026-12-07 : écart connu « politique absente »). Aligne le dépôt : une base reconstruite ne la recréera plus |
| Contrôles après | `SELECT count(*) FROM pg_policies WHERE schemaname = 'public' AND policyname = 'products_select_active';` → 0 |
| Ligne d'historique | `historique-037.sql` (`584442a1…4d24`) → 36 lignes |
| Retour arrière | Sans objet en production ; retrait de la ligne : `retour-historique-037.sql` (`70947539…a3af`) |
| Risques | Aucun |

### Étape 2.5 — 035 (notes internes privées)

| | |
| :--- | :--- |
| Fichier | `supabase/pending/20261124000035_private_company_product_notes.sql` (`bc294c4b…cc9c`) |
| Effet | Table `company_product_private_notes` (RLS, membres de la société seulement, aucun droit pour `anon`) ; transfert des notes ; colonne héritée vidée ; déclencheur de détournement des écritures de la version déployée ; contrainte `notes IS NULL` ; aucun accès de l'administration (D-05) |
| Préconditions (dans le script) | Table privée absente ; colonne `company_products.notes` présente |
| Données concernées | `company_products` : **12 lignes, 0 note** au 2026-12-07 (contrôle C2 de la séance 1) : aucun transfert attendu. `updated_at` des produits conservé |
| Résultat attendu | Notice « 035 : 0 note(s) transférée(s) vers la table privée. » ; postconditions passées |
| Contrôles après | Requête R1 de l'en-tête : `notes_heritees` = 0, table présente, aucune ligne pour `anon`, `authenticated` : SELECT, INSERT, UPDATE, DELETE (INSERT et UPDATE sur 3 colonnes) ; `supabase/tests/company_product_private_notes_035_test.sql` (`70188215…2cca`, tout en `BEGIN … ROLLBACK` ; il écrit une note d'essai sur un produit existant puis l'annule) → « ✅ TOUS LES TESTS DE LA MIGRATION 035 SONT PASSÉS » ; API publique : table privée refusée, `notes` vide (D-S2-2) ; **Web déployé** : page Produits d'une société de test (notes vides, aucune erreur) |
| Ligne d'historique | `historique-035.sql` (`1901c1dd…3363`) → 37 lignes |
| Retour arrière | `retour-historique-035.sql` (`30df6b7e…928f`), puis `supabase/pending/20261124000035_private_company_product_notes.rollback.sql` (`5db963ed…b1d6`) : **rétablit la fuite** (notes recopiées dans la colonne lisible) ; seulement en cas de panne bloquante et **jamais après la 036** |
| Risques | Version déployée : une note saisie est conservée dans la table privée mais ne s'affiche plus jusqu'au déploiement de W1 ; une valeur vide n'efface pas la note privée. Verrou bref sur `company_products` (12 lignes ; `lock_timeout` de 5 s). Une note faite seulement d'espaces n'est pas transférée et elle est vidée (banc : comportement voulu ; aucune en production) |

**Après la 035 : W1 doit être déployé (séance 3) avant la 036, qui reste interdite jusqu'à W1 recetté et observé (D-07).**

## 4. Déroulé et points d'arrêt

| Ordre | Opération | Exécutant | Autorisation à demander |
| :---: | :--- | :--- | :--- |
| 1 | Contrôles préalables (kit, programmes, scripts, empreintes de ce dossier) | Agent, sans connexion | Comprise dans l'autorisation de la séance |
| 2 | Sauvegarde du jour (A1 à A4, fiches, scellement, A3) | Vous (mots de passe), agent pour les contrôles | Comprise dans l'autorisation de la séance |
| 3 | Relevé du jour et comparaison au 2026-12-07 | Vous (mot de passe), agent pour la comparaison | Comprise dans l'autorisation de la séance |
| 4 | **C1-A**, contrôle (29 lignes) | Vous, SQL Editor | « J'autorise C1-A » |
| 5 | **C1-B**, contrôle (34 lignes) | Vous | « J'autorise C1-B » |
| 6 | **034**, contrôles, ligne d'historique | Vous ; agent pour l'API publique si D-S2-2 | « J'autorise la 034 » |
| 7 | **037**, contrôle, ligne d'historique | Vous | « J'autorise la 037 » |
| 8 | **035**, contrôles, ligne d'historique | Vous | « J'autorise la 035 » |
| 9 | Déplacement des fichiers appliqués vers `supabase/migrations/` (D-S2-4) | Agent | Comprise dans D-S2-4 |
| 10 | R: éjecté, copie du conteneur sur D: (H1 = H2 = H3) | Vous, puis agent | Comprise dans l'autorisation de la séance |
| 11 | Rapport de séance ; ADR d'application ; G1 proposée (non déclarée) | Agent | Votre validation écrite de G1 |

Arrêt immédiat, sans nouvel essai : code ou message inattendu ; contrôle après non conforme ; différence de structure au relevé ; panne du Web déployé. Le retour arrière d'une étape n'est exécuté que sur votre décision explicite.

## 5. Après la séance

* **G1** proposée si : historique de 37 lignes (34 après C1, plus 034, 037 et 035) ; `anon` refusé sur les dépôts ; politique absente ; notes illisibles pour `anon` et pour une autre société ; Web déployé toujours fonctionnel. Validation écrite par vous.
* Consignation : ADR d'application ; `changelog.md`, `development-status.md`, `security-rules.md` § 9 (mise à jour centralisée, pilotage § 12).
* Suite : séance 3 (build et déploiement de W1, recette, G2), sur autorisation séparée.

## 6. Répétition locale du 2026-12-07 (aucune connexion à Supabase)

Script `D:\radiza-mission-a\banc-seance-2.ps1` (`5a08d144…bd42`) ; bilan `D:\radiza-mission-a\sorties-seance-2\00-bilan.txt` (`7da5b449…cc23`) ; empreinte de schéma `D:\radiza-mission-a\seance-2\empreinte-seance-2.sql` (`9fc3e4ee…3e61`, droits triés) ; données d'essai du banc `seance-2\donnees-banc.sql` (`ce8d9b27…ccde`). Banc PostgreSQL 17 du kit, base `prod_imitee`, détruit à la fin.

| Contrôle | Résultat |
| :--- | :--- |
| C1-A (copie de banc : seules les 10 empreintes de texte remplacées), C1-B | Codes 0 ; 14 → 29 → 34 lignes ; aucune version sans fichier ; copie fermée aux clients ; schéma public inchangé |
| C1-A rejouée | Refusée (« la copie de sauvegarde existe déjà ») ; rien modifié |
| 034 + ligne d'historique | `anon` sans SELECT, `authenticated` avec ; « ✅ PROTECTION DES DÉPÔTS VALIDÉE » ; seuls les droits de table et l'historique changent ; ligne rejouée refusée |
| 037 + ligne | Politique absente ; seul l'historique change |
| 035 + ligne | 1 note transférée, 0 restante dans la colonne ; « ✅ TOUS LES TESTS DE LA MIGRATION 035 SONT PASSÉS » ; dépôts, 030 et 032 toujours valides ; 035 rejouée refusée, rien modifié |
| Retours arrière 035 → 037 → 034 → C1 | Chaque état identique à l'état précédent l'étape, sauf la note d'espaces vidée par la 035 (données d'essai) ; historique revenu à 14 lignes identiques ; copie de l'historique conservée (par conception) |
| Non-régression 030 et 032 | Mêmes verdicts au début et à la fin |
| **Bilan** | **35 conformes, 0 écart** (69 s) |

Limite : la base `prod_imitee` reproduit la structure et les écarts connus de la production, pas ses données ; l'historique imité a les vraies versions mais des textes d'essai. Les données de production concernées sont connues par nombres (12 produits, 0 note ; historique 14 lignes et 10 empreintes au 2026-12-07).

## 7. Ce que la séance 2 ne fait pas

Aucune autre migration (038, MP-6, MP-2, MP-5, MP-3a, MP-4, MP-3b, 036) ; aucun déploiement ; aucune commande Git ; aucun compte créé ; aucune donnée métier modifiée hors du transfert de notes de la 035 ; aucune suppression (la copie de l'historique reste en place) ; `S:\r1`, `S:\r2` et le fichier d'échange intacts (E-02, E-03).
