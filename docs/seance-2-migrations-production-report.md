# Séance 2 — Rapport : C1-A, C1-B, 034, 037 et 035 appliquées en production

*Memory Bank — Plateforme Agricole V1 Expérimentale*
*Séance du 2026-12-08 au 2026-12-10, projet Supabase « Marché agricole ». Rapport rédigé le 2026-12-10, après la finalisation de la 035 et la déclaration de fin de séance par le porteur du projet. Décisions : ADR-090. Détail chronologique et preuves : `docs/pilotage-missions-A-B.md` § 21. Procédure préparée : `docs/seance-2-migrations-production-procedure.md`.*

---

## 1. En bref

| | |
| :--- | :--- |
| Résultat | **Séance terminée.** Les cinq opérations prévues sont appliquées, contrôlées et inscrites dans l'historique, chacune sur autorisation écrite et individuelle |
| Historique des migrations | 14 lignes au départ → **37 lignes**, pour **37 fichiers** dans `supabase/migrations/` (même version et même nom des deux côtés) |
| Constats fermés (audit, `docs/supabase-integration-audit.md`) | **S-14** (historique divergent : C1-A, C1-B) ; **S-02** (dépôts lisibles par les visiteurs : 034) ; **S-03** (politique `products_select_active` du dépôt : 037) ; **S-01** (notes internes lisibles hors de la société : 035 pour l'accès ; la colonne héritée, vide et verrouillée, sera supprimée par la 036 après le déploiement de W1) |
| Mode d'exécution | `execute_sql` du connecteur Supabase (décision du 2026-12-08, ADR-090) pour C1-A, C1-B, 034, 035 et les lignes d'historique ; **SQL Editor par le porteur du projet** pour la 037 et pour le test d'accès de la 035, que le connecteur a refusés |
| Security Advisor | **Identique du début à la fin** : 1 erreur, 37 avertissements, 1 information, mêmes objets ; aucune migration n'a ajouté ni retiré d'alerte |
| Web déployé | Vérifié par le porteur du projet après la 034 et après la 035 (comptes de test) : « tout fonctionne correctement » |
| Contrôle C2 du relevé du 2026-12-10 | **Ni conforme ni validé** : arrêté avant la comparaison (§ 5). Exception accordée par le porteur du projet pour cette séance |
| Sauvegardes | Une sauvegarde complète vérifiée avant chaque journée d'écriture (2026-12-08, 2026-12-09, 2026-12-10) ; copie du conteneur sur D: le 2026-12-10, identique (§ 6) |

## 2. Opérations appliquées

| Opération | Date et heure (UTC) | Exécutant | Contrôles | Historique |
| :--- | :--- | :--- | :--- | :--- |
| Préalables | 2026-12-08, refaits le 2026-12-09 et le 2026-12-10 (règle de fraîcheur) | Porteur du projet (mots de passe), agent | Sauvegarde A1 à A4, fiches scellées, A3, relevé C1, comparaison : conformes, différences expliquées | 14 |
| **C1-A** (rapprochement, variante A) | 2026-12-09, vers 06:46 | Agent, `execute_sql` | « C1-A CONFORME » ; comparateur local du texte inscrit : code 0 | 29 |
| **C1-B** (complément, variante B) | 2026-12-09, vers 07:14 | Agent, `execute_sql` | « C1-B CONFORME » ; comparateur local : code 0 | 34 |
| **034** (dépôts fermés aux visiteurs) | 2026-12-09, 07:22 ; ligne d'historique 07:47 | Agent, `execute_sql` | Droits relus avant et après ; test D1 à D5 sans erreur ; API publique **401 / 42501** avec l'ancienne clé `anon` et avec la clé publiable ; Web vérifié par le porteur du projet | 35 |
| **037** (politique périmée) | 2026-12-09, entre 08:05 et 08:18 (heure exacte non relevée) ; ligne d'historique vers 08:19 | **Porteur du projet, SQL Editor**, après deux refus du connecteur et une erreur 502 du relais | Politique absente ; les quatre politiques de `products` identiques à la lecture d'avant | 36 |
| **035** (notes internes privées) | 2026-12-10, vers 00:43 ; ligne d'historique 01:18 | Agent, `execute_sql` ; test d'accès par le **porteur du projet, SQL Editor** | Voir § 3 | 37 |

Mentions inscrites dans l'historique (colonne `created_by`, décision D-S2-1, texte de script absent) : « seance-2 : appliquée par execute_sql et contrôlée » pour la 034 et la 035 ; « seance-2 : appliquée dans le SQL Editor et contrôlée » pour la 037. Chaque mention décrit le mode réel d'application.

## 3. Migration 035 : contrôles

Autorisation du 2026-12-10 limitée aux étapes 1 à 9 (aucune inscription, aucun déplacement, aucun déploiement), puis finalisation autorisée séparément après la recette du Web.

| Étape | Résultat |
| :---: | :--- |
| 1 | Historique : 36 lignes, la dernière 037 |
| 2 | Lecture avant : « PRÊT POUR LA 035 », test d'accès « EXÉCUTABLE » ; aucune contrainte unique `(id, company_id)` préexistante |
| 3 | Fichier exact (`bc294c4b…cc9c`) en un seul appel : `[]`, sans erreur |
| 4 | « 035 CONFORME » : RLS active, aucun droit pour `anon`, une seule politique réservée aux membres de la société, contrainte de vacuité de la colonne héritée, clé composite, fonction de détournement non exécutable par un client |
| 5 | Test fonctionnel (`BEGIN … ROLLBACK`) : sans erreur |
| 6 | Test d'accès A1 à A5 : **refusé par le connecteur** (instructions `DELETE`), puis exécuté par le porteur du projet dans le SQL Editor : « Success. No rows returned ». Membre : écrit, lit, modifie, supprime ; autre société, revendeur, administrateur non membre (D-05), visiteur : aucun accès |
| 7 | Nouveau contrôle : « 035 CONFORME », 0 note privée (rien n'est resté du test) |
| 8 | API publique : catalogue inchangé (200, 12 lignes) ; aucune note visible ; table privée **401 / 42501** |
| 9 | Security Advisor identique, objet par objet |

**Finalisation (les cinq contrôles demandés)** :

| N° | Contrôle | Résultat |
| :---: | :--- | :--- |
| 1 | Inscription avec la mention exacte | « Historique : 37 lignes » ; mention « seance-2 : appliquée par execute_sql et contrôlée » |
| 2 | Historique 36 → 37, 035 enregistrée | 37 entrées, 37 versions distinctes ; `20261124000035` `private_company_product_notes` ; 034 et 037 inchangées |
| 3 | Security Advisor comparé | 1 / 37 / 1, mêmes objets qu'avant la 035 (comparaison par code) |
| 4 | Déplacement sans renommage ni modification | `supabase/migrations/20261124000035_private_company_product_notes.sql`, `bc294c4b…cc9c` avant et après, 11 333 octets |
| 5 | Cohérence fichiers / historique | 37 fichiers, 37 lignes, même liste |

Le fichier de retour arrière de la 035 (`5db963ed…b1d6`) reste dans `supabase/pending/` ; il n'est utilisable qu'avant la 036.

## 4. Limite du connecteur et traitement

`execute_sql` refuse sans exécuter (« SQL execution was declined ») les scripts qu'il classe comme destructifs ; la confirmation qu'il demande n'atteint pas le porteur du projet dans ce client. Constaté pour un `DROP POLICY` (037, deux fois) et pour des `DELETE` placés dans une transaction annulée (test d'accès de la 035). Sont passés : `REVOKE`, `GRANT`, `CREATE TABLE`, `CREATE TABLE AS`, `INSERT`, `UPDATE`, déclencheurs, `SET LOCAL ROLE`, `ALTER TABLE … DISABLE TRIGGER`. Une erreur 502 du relais ne dit pas si l'instruction a atteint la base. Traitement : arrêt immédiat à chaque fois, aucun nouvel essai sans accord ; le porteur du projet exécute le fichier complet dans le SQL Editor ; l'agent fait les lectures, les tests et la ligne d'historique, avec la mention du mode réel.

## 5. Exception C2 (2026-12-10)

Le relevé du jour (`2026-12-10_003112Z`) a été pris par C1 (code 0). **C2 s'est arrêté avant la comparaison** (code 1) : sa référence (`C-releve\reference\depot-2026-12-01`, dans le kit scellé) contient **34 migrations**, le dépôt **36**, à la suite du déplacement volontaire de la 034 et de la 037 vers `supabase/migrations/` (D-S2-4). Décision du porteur du projet : C2 « sans objet » pour cette séance. **C2 n'est donc ni conforme ni validé** pour la séance 2. La reconstruction de la référence et le nouveau sceau du kit seront traités séparément, après la séance et sur décision explicite ; rien n'a été reconstruit. La comparaison du relevé au relevé de la veille (code 3, différences toutes expliquées, aucune différence de structure inattendue) a bien eu lieu.

## 6. Sauvegardes, journal et copie

| Sauvegarde | Lignes | A3 | Sceaux (base, storage, configuration) | Relevé |
| :--- | ---: | :---: | :--- | :--- |
| `2026-12-08_164442Z` | 912 | 0 | `2e7b0df0…`, `6dc35a91…`, `88e724ee…` | `2026-12-08_191057Z` (C1 0, C2 0) |
| `2026-12-09_063028Z` | 919 | 0 | `55058f0f…`, `6311b95d…`, `f241f689…` | `2026-12-09_064010Z` (C1 0, C2 0) |
| `2026-12-10_002438Z` | 951 | 0 (00:30), relancé après la séance : 0 (01:41) | `c4a2dae1…`, `a3d25d67…`, `6078d065…` | `2026-12-10_003112Z` (C1 0, **C2 1**, § 5) |

* La sauvegarde du 2026-12-10 est l'état **juste avant la 035** (historique de 36 lignes). **Aucune sauvegarde n'a encore été faite après la 035.**
* Le 2026-12-10, après la séance : toutes les sauvegardes du conteneur (2026-12-02 à 2026-12-10) et tous les relevés sont conformes à leurs empreintes ; journal des sauvegardes complété (trois sauvegardes, note de séance, décision C2).
* **Copie du conteneur sur D:** (R: éjecté par le porteur du projet, méthode B) : `D:\radiza-chiffre\copies\2026-12-10-seance-2\radiza-sauvegardes.vhdx`, 272 629 760 octets, **H1 = H2 = H3** `a0d73b25f97d80e0addff4bca1e96fbda53a6f064a737be0b47bb9dad73d32af` (deux outils). Copies du 2026-12-03 et du 2026-12-07 conservées. D: est sur le même disque physique que R: et C: : copie supplémentaire, **pas un support indépendant** (E-01, risque accepté, ADR-088).
* Observation : le conteneur mesure 272 629 760 octets, moins que les copies précédentes (339 738 624). Le contenu est intact ; cause non établie (récupération d'espace probable du disque virtuel dynamique). Le conteneur de restauration (S:) était attaché pendant la séance ; il n'a pas été touché.

## 7. Écarts et contradictions

* **Mode d'exécution** : la procédure prévoyait le SQL Editor et interdisait le SQL de l'agent ; remplacé par `execute_sql` sur décision du 2026-12-08 (ADR-090). La procédure n'est pas réécrite : une note en tête renvoie à ce rapport.
* **Libellés des constats** : la procédure (§ 0) attribue « S-03 » aux notes lisibles par tous ; dans l'audit, ce sont S-01 (notes), S-02 (dépôts) et S-03 (politique périmée). Ce rapport suit l'audit.
* **Erreur matérielle corrigée** : en complétant le journal des sauvegardes le 2026-12-10, des chemins ont été altérés par l'échappement du shell ; le bloc a été réécrit et contrôlé octet par octet le jour même (aucune autre ligne touchée).
* **E-02 et E-03** (copie restaurée conservée, fichier d'échange) : réserves maintenues, non résolues ; rien n'a été supprimé.

## 8. Effets et suite

* **Web déployé (version antérieure à W1)** : les notes internes s'affichent vides ; une note saisie est enregistrée dans la table privée sans être réaffichée. Ces deux effets cessent au déploiement de W1.
* **G1** : proposée au pilotage (§ 22), **non déclarée** ; elle demande la validation écrite du porteur du projet.
* **Séance 3** (build, déploiement et recette de W1) : préparée (`docs/seance-3-deploiement-w1-procedure.md`), non commencée.
* Restent ouverts : constats S-04 à S-13 et S-15 (migrations 038 et suivantes, non appliquées) ; reconstruction de la référence C2 (décision séparée) ; sauvegarde après la 035 (à la prochaine séance qui écrit en base).

## 9. Preuves conservées

* Résultats : `D:\radiza-seance-2\resultats\` (contrôles C1-A, C1-B, 034, lecture avant et contrôles de la 035, accès public avant et après, finalisation `2026-12-10_035-finalisation.json` `98a18457…19bf`).
* Sauvegardes, relevés, comparaisons, captures des consoles : `R:\sauvegardes-radiza\` (conteneur chiffré) et sa copie sur D:.
* Journal des copies : `D:\radiza-seance-1\journal-copies-D.txt`.
* Scripts : `D:\radiza-seance-2\sql\`, `D:\radiza-seance-2\sql-marqueur-execute-sql\` ; bancs `D:\radiza-mission-a\`.
