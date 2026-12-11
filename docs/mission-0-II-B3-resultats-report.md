# Mission 0-II : résultats de B3 (copie restaurée comparée au relevé de la production)

*Memory Bank — Plateforme Agricole V1 Expérimentale*
*2026-12-03 — B3 exécuté sur validation séparée du porteur du projet. **Résultat : copie identique à la référence (code 0).** Validé par le porteur du projet le 2026-12-03 (§ 7).*

Préparation : [mission-0-II-B3-preparation-report.md](mission-0-II-B3-preparation-report.md).

---

## 1. Déroulement (2026-12-03, sans connexion)

| Heure (UTC) | Étape | Résultat |
| :--- | :--- | :--- |
| 10:49:08 | Kit (`a135d538…0575`, 85 fichiers), R: et S: chiffrés, relevé scellé | Conformes |
| 10:49:10 | Copie des 17 fichiers JSON du relevé dans `S:\r2\sorties\rapport\releve-production-2026-12-03_094708Z` | 17/17 identiques aux empreintes scellées |
| 10:49:15 | **B3** (`B3-comparer.ps1 -Racine S:\r2`) | **Code 0 : copie identique à la référence** |
| 10:49:17 | Entrées de B3, relevé scellé, sceaux de la sauvegarde | Inchangés |
| 10:49:17 | Contrôle de non-divulgation du résultat | 0 correspondance |
| 10:49:17 | Scellement de `comparaison-structure` | 2 fichiers, `SHA256SUMS.txt` `0b7f456b00f91b8a7f062600cd03358318c3f22420505b4ef74f2f3efa9c1af8` |

## 2. Résultat par catégorie

Côté copie, le relevé de la restauration a été pris le 2026-12-03 à 02:25Z (PostgreSQL 17.11) et reflète la sauvegarde du 2026-12-02 à 22:58:33Z. Côté production, le relevé a été pris le 2026-12-03 à 09:47Z (PostgreSQL 17.6).

| Catégorie | Comparés | Écarts | Remarque |
| :--- | ---: | ---: | :--- |
| RLS par table | 26 | 0 | |
| Politiques | 58 | 0 | 2 listes `varchar` de forme équivalente (restauration) |
| Droits sur les relations | 109 | 0 | |
| Droits sur les colonnes | 27 | 0 | |
| Droits par défaut (tous créateurs) | 24 | 0 | |
| Droits `EXECUTE` | 51 | 0 | |
| Fonctions (empreintes, `SECURITY DEFINER`, `search_path`, propriétaire) | 51 | 0 | |
| Déclencheurs | 30 | 0 | |
| Contraintes | 127 | 0 | 20 listes `varchar` de forme équivalente (restauration) |
| Colonnes et valeurs par défaut | 269 | 0 | |
| Index | 104 | 0 | |
| Vues | 1 | 0 | |
| Buckets | 2 | 0 | |
| Fichiers Storage par dossier (nombre, taille) | 5 | 0 | |
| Historique des migrations | 14 | 0 | |
| Droits sur le schéma `public` | 6 | 0 | |
| **Nombre de lignes par table** | **62** | **0** | 771 lignes de chaque côté |

Les formes équivalentes sont la seule variante connue de l'écriture après une restauration, neutralisée par le comparateur. Elles ne changent pas le sens.

## 3. Lecture de l'agent

* **Structure** : identique à la production pour tout ce que couvrent les relevés. La copie reflète donc fidèlement la production ; il n'y a aucun artefact de la restauration (rôles simulés, absence de superutilisateur, version 17.11).
* **Nombres de lignes** : identiques dans les 62 tables, vérifié séparément table par table. Cela vaut aussi pour les tables d'authentification (17 comptes, 11 sessions, 16 jetons de rafraîchissement) et pour les fichiers Storage (18).
  * Autrement dit, **aucune ligne n'a été ajoutée ni supprimée en production entre la sauvegarde (2026-12-02 à 22:58:33Z) et le relevé (2026-12-03 à 09:47Z)**.
  * La tâche de clôture a tourné à 00:05Z sans changer de nombre de lignes.
* **À expliquer** (catégorie C de la grille, et non une anomalie) : le porteur du projet indique que l'application a servi depuis la sauvegarde, mais la production ne montre aucune écriture. Une utilisation en lecture seule ne change aucun nombre. Une connexion ou un rafraîchissement de session en ajouterait normalement (sessions, jetons), et rien de tel n'apparaît. Il est donc probable que l'utilisation ait été en lecture, sur une session déjà ouverte, ou sur un environnement qui n'écrit pas dans ce projet, par exemple l'aperçu de démonstration de l'application mobile, qui ne lit aucune donnée réelle. **À confirmer par le porteur du projet.** Le relevé ne compare que des nombres de lignes : une modification de valeurs sans ajout ni suppression de ligne n'y serait pas visible.

## 4. Critères de R1 (feuille de route § 5.7)

| Critère | État |
| :--- | :--- |
| 1. Aucune erreur, exclusions établies d'avance | Rempli (lot 0.1c) |
| 2. Nombres de lignes identiques à l'archive, **puis au relevé** | **Rempli** : à l'archive (lot 0.1c) et au relevé (B3, 62 tables) |
| 3. Empreintes des fonctions, définitions des politiques, contraintes, déclencheurs et droits **identiques au relevé** | **Rempli** (B3, code 0) |
| 4. Aucune valeur de ligne sortie du volume | Rempli : seules la structure et des nombres sont relevés ; contrôles de non-divulgation à 0 |
| 5. Copie détruite selon la procédure | **Reporté par décision du porteur du projet** : `S:\r1` et `S:\r2` conservés jusqu'à la fin de B3, destruction non autorisée à ce stade |

## 5. Garanties

* Aucune connexion, aucun mot de passe, aucun programme PostgreSQL lancé. Production inchangée.
* Écritures uniquement sur S: : la copie vérifiée du relevé et `comparaison-structure`. Rien sur R:, rien dans la sauvegarde, rien dans le relevé scellé, rien dans `releve-copie`, ce que les empreintes avant et après vérifient.
* R: et S: restent montés. `S:\r1`, `S:\r2`, la sauvegarde et la copie A5 sont conservés.

## 6. Décisions attendues

1. Valider le résultat de B3, puis la mise à jour de `development-status.md`, du `changelog.md` et de l'état de la phase 0 dans la feuille de route.
2. B3 étant terminé, choisir le sort des éléments temporaires : copies `S:\r1` et `S:\r2`, volume S:, `B4 -Detruire`, journal des restaurations sur R:, fichier d'échange. Rien ne sera fait sans décision écrite.
3. Copier le relevé de la production sur le second support, avec la sauvegarde.
4. Suite de la phase 0 : le lot 0.2c (rapport de dérive consolidé, et tableau des fonctions `SECURITY DEFINER` du kit D à partir de ce relevé), puis le lot 0.3 (vos décisions D-01 à D-06 et D-28, dans un ADR), et enfin la porte G0.

## 7. Validation (2026-12-03)

* **Résultat accepté** par le porteur du projet. Les critères 2 et 3 de R1 sont validés : quatre critères sur cinq sont remplis.
* **Éléments temporaires** : B4 n'est pas lancé ; `S:\r1` et `S:\r2` ne sont pas détruits ; `S:` n'est ni verrouillé ni démonté ; la sauvegarde sur R: n'est pas modifiée. Leur sort sera décidé après le lot 0.2c et la vérification des éléments nécessaires à G0.
* **Suite autorisée** : documentation, préparation du lot 0.2c, procédure du second support (transfert non réalisé).
