# Mission 0-II : préparation de B3 (comparaison de la copie restaurée au relevé de la production)

*Memory Bank — Plateforme Agricole V1 Expérimentale*
*2026-12-03 — Préparation seulement. **B3 n'est pas exécuté** : il attend une validation séparée du porteur du projet.*

Contexte : sauvegarde `2026-12-02_225833Z`, restauration R1 validée (`S:\r2`, lot 0.1c), relevé de la production `R:\sauvegardes-radiza\releves\2026-12-03_094708Z` (lot 0.2b). **Le porteur du projet a confirmé que l'application a servi depuis le 2026-12-02 à 22:58 UTC.** Les différences de nombres de lignes ne seront donc pas considérées automatiquement comme des anomalies.

---

## 1. Ce que fait B3

`B-restauration\B3-comparer.ps1 -Racine S:\r2 -Releve <relevé>` lance, **sans aucune connexion**, le comparateur du kit (`C-releve\comparer-releve.cjs`) en mode « restauration » :

* **côté copie** : `S:\r2\sorties\rapport\releve-copie`, soit 14 fichiers produits par B2 le 2026-12-03 entre 02:25:16Z et 02:25:20Z, sur PostgreSQL 17.11 local, avec les mêmes requêtes que le kit actuel ;
* **côté production** : le relevé du 2026-12-03, pris entre 09:47:10Z et 09:47:52Z, sur PostgreSQL 17.6 ;
* **résultat** : `S:\r2\sorties\rapport\comparaison-structure\comparaison.md` et `comparaison.csv`.

B3 lit seulement le marqueur de l'instance (`instance-radiza.json`). Il ne démarre pas l'instance locale et ne lit ni `base.dump` ni aucune ligne de données.

## 2. Données comparées

Seulement de la structure et des nombres, jamais une valeur de ligne.

| Relevé | Ce qui est comparé (clé) |
| :--- | :--- |
| 01 | RLS par table (`public`, `storage`) ; politiques (table, nom, rôles, expressions) |
| 02 | Droits sur les relations, sur les colonnes et droits par défaut (tous les créateurs, y compris `supabase_admin`) |
| 03 | Droits `EXECUTE` sur les fonctions de `public` |
| 04 | Fonctions de `public` : empreintes, `SECURITY DEFINER`, `search_path`, propriétaire |
| 05 | Déclencheurs de `auth`, `public` et `storage` |
| 06, 07, 08, 09 | Contraintes, colonnes et valeurs par défaut, index, vues |
| 11 | Buckets, puis nombre et taille des fichiers par bucket et par premier dossier |
| 12 | Historique des migrations (version, nom, nombre d'instructions, empreinte) |
| 13 | Droits sur le schéma `public` |
| 15 | Nombre de lignes de chacune des 62 tables (`public`, `auth`, `storage`, `supabase_migrations`) |

**Non comparés** : `pg_cron`, déclencheurs d'événement, extensions, schémas et rôles. Ils sont exclus ou simulés par la restauration R1, et ont déjà été contrôlés par C2.

## 3. Contrôles effectués

1. **Avant** : kit conforme ; R: et S: montés et chiffrés ; dossier de sortie absent (rien n'est remplacé). Le relevé scellé doit correspondre à son `SHA256SUMS.txt`, et les empreintes de la copie restaurée ainsi que les sceaux de la sauvegarde sont relevés.
2. **Copie vérifiée du relevé** : les 17 fichiers JSON sont copiés dans `S:\r2\sorties\rapport\releve-production-2026-12-03_094708Z`, et chacun est comparé à l'empreinte scellée (voir le § 4.1).
3. **B3** : chaque catégorie du § 2. Comme toujours en mode « restauration », toute différence est listée « à expliquer » (code 3), sans classement automatique. Les règles d'`ecarts-connus.json` ne s'appliquent pas ici.
4. **Contrôles du comparateur sur la copie** :
   * historique C1 (14 versions, 10 empreintes, pas de copie) ;
   * R-2 ;
   * déclencheur d'inscription ;
   * RLS sur toutes les tables de `public` ;
   * table privée des notes absente ;
   * comptes et rôles, pour information.
5. **Après** :
   * entrées de B3 inchangées, c'est-à-dire relevé de la copie et copie du relevé, revérifiés par empreinte ;
   * relevé scellé inchangé ;
   * sceaux de la sauvegarde inchangés ;
   * contrôle de non-divulgation du résultat ;
   * scellement de `comparaison-structure`.
6. **Lecture des écarts** par l'agent, avec la grille du rapport de préparation du lot 0.2b (§ 6) :
   * A. changements métier normaux ;
   * B. changements techniques normaux ;
   * C. à expliquer ;
   * D. véritables anomalies.

   Chaque écart est rapporté avec sa catégorie proposée, puis arbitré par le porteur du projet.

## 4. Limites de la comparaison

1. **Le relevé scellé contient `lanceur-C1-bilan.txt`.** Le comparateur lit tous les fichiers `.json`, `.csv` et `.txt` d'un relevé, sauf `SHA256SUMS.txt`. Donné tel quel à B3, ce bilan rendrait la référence illisible et arrêterait B3 (constaté sur une copie temporaire avec C2 : « Illisible : lanceur-C1-bilan.txt »). D'où la copie des seuls 17 fichiers JSON, vérifiée octet pour octet. Pour les relevés à venir, le lanceur devra écrire son bilan hors du dossier du relevé. C'est une proposition, non appliquée.
2. **Écart de temps** : environ 10 h 49 entre la sauvegarde (22:58:33Z) et le relevé (09:47Z), pendant lesquelles l'application a servi et la tâche de clôture a tourné (00:05Z). Les nombres de lignes (relevé 15) et de fichiers (relevé 11) différeront donc probablement. **Un code 3 est attendu** et ne signifie pas, à lui seul, une anomalie.
3. **Aucune comparaison des valeurs** : B3 ne dit pas quelles lignes ont changé, seulement combien il y en a par table. Le contenu de la copie a été contrôlé contre l'archive par B2 (771 lignes identiques).
4. **Versions différentes de PostgreSQL** : 17.11 pour la copie, 17.6 en production. Le texte des définitions (`pg_get_*def`) est normalement stable au sein de la version 17, et la seule variante connue (forme des listes `varchar`) est neutralisée. Toute autre différence de forme sera listée et examinée.
5. **Restauration R1 sans superutilisateur, avec des rôles de la plateforme simulés.** Des différences de droits ou de propriétaires propres à la restauration sont possibles (relevés 02, 03, 04, 13) ; chacune sera expliquée et non ignorée. Les schémas `cron`, `realtime` et `vault`, exclus de la restauration, sont hors du champ des relevés comparés.
6. **Contrôles sur la copie** : les contrôles intégrés au comparateur portent sur la copie. Ceux de la production ont été faits par C2 (lot 0.2b, tous conformes).
7. **Fichiers Storage** : seuls leurs nombres et leurs tailles par dossier sont comparés. Les fichiers eux-mêmes ont été vérifiés par A3 et A4.

## 5. Fichiers créés (tous sur S:, volume chiffré)

| Emplacement | Contenu |
| :--- | :--- |
| `S:\r2\sorties\rapport\releve-production-2026-12-03_094708Z\` | Copie des 17 fichiers JSON du relevé, identiques au relevé scellé |
| `S:\r2\sorties\rapport\comparaison-structure\` | `comparaison.md`, `comparaison.csv` et `SHA256SUMS.txt` (scellement) |

**Rien d'autre** : aucune écriture sur R:, dans la production, dans la sauvegarde, dans le relevé scellé, dans `S:\r2\sorties\rapport\releve-copie` ou dans le dépôt, hormis les rapports.

## 6. Garanties

* **Production** : B3 ne se connecte à rien. Le comparateur ne lit que des fichiers locaux ; aucun mot de passe n'est demandé et aucun programme PostgreSQL n'est lancé.
* **Sauvegarde et restauration** :
  * B3 lit le relevé de la copie et la copie du relevé, sans les modifier, ce que les empreintes vérifient avant et après ;
  * la sauvegarde sur R: n'est pas lue par B3, et ses sceaux sont revérifiés après ;
  * le relevé scellé n'est que lu, pour en faire la copie, et il est revérifié après.
* **Rien n'est détruit** : R: et S: restent montés.

## 7. Commande, après validation

Exécutée par l'agent, sans fenêtre ni mot de passe :

```powershell
powershell.exe -NoProfile -ExecutionPolicy Bypass -File 'D:\radiza-mission-0-II\executer-B3.ps1'
```

Le script (`executer-B3.ps1`, non exécuté) enchaîne les contrôles du § 3. Il s'arrête au moindre écart sur les préconditions, et ne remplace jamais un dossier existant.
