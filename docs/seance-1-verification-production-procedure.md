# Séance 1 : sauvegarde du jour, relevé en lecture seule et comparaison au 2026-12-03

*Memory Bank — Plateforme Agricole V1 Expérimentale*
*Préparée le 2026-12-07 (mission A, pilotage § 17) ; mise à jour le même jour après les décisions du porteur du projet (ADR-088 ; pilotage § 18). **Non exécutée.** Elle sera lancée séparément, **sur votre autorisation expresse**, séance entière ou étape par étape. Cette procédure ne franchit pas G0.*

**But** : savoir, juste avant la première écriture en base, si la production a changé depuis le relevé de référence du 2026-12-03, et disposer d'une sauvegarde du jour vérifiée. C'est le « relevé du jour comparé » de la porte G0 (feuille de route § 4.1) et l'application de la règle de fraîcheur de D-01 (ADR-088) : « Une sauvegarde du jour doit être réalisée avant toute séance qui écrit en base de données. »

**Ce que la séance ne fait pas** : aucune écriture en base, aucune migration, aucun déploiement, aucune commande Git, aucune suppression de sauvegarde, de relevé, de copie ni de volume (R:, S:, `S:\r1`, `S:\r2`), aucun compte créé. S: n'est pas nécessaire : il n'est ni monté, ni touché.

**Décisions appliquées (ADR-088)** :

| Décision | Application dans la séance |
| :--- | :--- |
| D-01 : sauvegarde du jour avant toute séance qui écrit en base | Étape 1 |
| D-01 : copie supplémentaire sur D: autorisée ; **D: n'est pas un support indépendant** (même disque physique que R: et C:) ; risque résiduel accepté temporairement | Étape 5 |
| D-03 : relevé par la même procédure que C1, lanceur inchangé | Étape 2 |
| D-03 : fiches de configuration remplies le jour même, par vous | Étape 1, point 5 |
| D-06 (a) : comptes et données de test ; aucun utilisateur réel ; aucun compte créé | § 6, contrôle des comptes Auth |

---

## 1. Préparation (vous)

| Contrôle | Attendu | État vérifié par l'agent le 2026-12-07 à 02:15Z (lecture seule) |
| :--- | :--- | :--- |
| Volume R: | Monté et déverrouillé (BitLocker), par vous. Les scripts refusent un R: absent ou non chiffré | Non monté (normal hors séance) |
| Espace libre sur C: | Au moins 2 Go (A2) | 5,08 Go |
| Espace libre sur D: | Au moins 1 Go (copie de l'étape 5 et marge) | 12,5 Go |
| Heure | Hors de **23:45 à 00:20 UTC** (tâche de clôture à 00:05 UTC) : A2 refuse cette plage | — |
| Poste | Votre réévaluation, comme pour C1 (programme suspect du 2026-12-02 confiné ; poste « suffisamment sain » selon vous le 2026-12-03, non certifié) | — |
| Paramètres du kit | `D:\radiza-kits-supabase\config\parametres.psd1` présent (celui du 2026-12-02 et de C1), sans mot de passe | Présent |
| Mot de passe de la base | Tapé au clavier, jamais collé ; une seule tentative par script | — |
| Applications | Les inutiles fermées (mémoire du poste limitée) | — |

Dans une fenêtre **PowerShell sans droits d'administrateur**, préparez le raccourci du kit (LISEZMOI, § 4), puis lancez les deux contrôles sans connexion :

```powershell
$kit = 'D:\radiza-kits-supabase'
function kit { param([string]$script) powershell.exe -NoProfile -ExecutionPolicy Bypass -File "$kit\$script" @args; "Code de sortie : $LASTEXITCODE" }

kit verifier-kit.ps1                                # attendu : « Kit conforme : 85 fichiers », a135d538…0575, code 0
kit outils\preparer-outils.ps1 -ControleSeulement   # attendu : archive et 1 564 fichiers conformes, code 0
```

Vérifiés par l'agent le 2026-12-07 : code 0 pour les deux (empreinte d'ensemble `a135d53897e5e3334f531d89bc91c3a7705fdff3f0b4a5ecd5ef21a15e340575`).

## 2. Étape 1 : sauvegarde du jour (kit A, vous)

Même procédure que la sauvegarde du 2026-12-02 (`D:\radiza-kits-supabase\PROCEDURE-A-sauvegarde.md`, § 3 à § 6) :

```powershell
kit A-sauvegarde\A1-verifier-acces.ps1     # 1. accès, rien n'est sauvegardé ; code 0 attendu
kit A-sauvegarde\A2-sauvegarder.ps1        # 2. sauvegarde ; A3 se lance à la fin ; code 0 attendu
```

1. **A1** : code 0 → A2. Code 2 ou 1 : arrêt, procédure A (§ 3 et § 8).
2. **A2** crée un dossier neuf `R:\sauvegardes-radiza\<AAAA-MM-JJ_HHMMSSZ>\base\` ; **A3** recalcule les empreintes et lit l'archive en entier. Code 0 attendu. Notez le nom exact du dossier.
3. **A4**, fichiers Storage :

   ```powershell
   $s = 'R:\sauvegardes-radiza\<AAAA-MM-JJ_HHMMSSZ>'          # le dossier créé par A2
   kit A-sauvegarde\A4-copier-storage.ps1 -Dossier $s           # nombre de fichiers par bucket, sans connexion
   kit A-sauvegarde\A4-copier-storage.ps1 -Dossier $s -Telecharger
   ```

   Si `private-documents` contient des fichiers (il était vide le 2026-12-02) : téléchargement depuis le tableau de bord, puis `kit A-sauvegarde\A4-copier-storage.ps1 -Dossier $s -Comparer` (procédure A, § 5).
4. **Fiches de configuration, le jour même, par vous** (décision D-03, ADR-088 ; celles du 2026-12-02 ne sont pas reprises) :

   ```powershell
   New-Item -ItemType Directory "$s\configuration"
   Copy-Item "$kit\gabarits\inventaire-configuration.md", "$kit\gabarits\16-parametres-auth.md", "$kit\gabarits\17-security-advisor.md" "$s\configuration\"
   ```

   Remplissez-les depuis le tableau de bord de Supabase, **sans modifier aucun réglage** ; pour un secret, son nom, jamais sa valeur (procédure A, § 6). L'agent ne les remplit pas.
5. **Scellement et vérification des empreintes** :

   ```powershell
   kit sceller-dossier.ps1 -Dossier "$s\configuration"
   kit A-sauvegarde\A3-verifier.ps1 -Dossier $s                  # code 0 attendu : base, storage et configuration conformes
   Get-FileHash "$s\base\SHA256SUMS.txt", "$s\storage\SHA256SUMS.txt", "$s\configuration\SHA256SUMS.txt" -Algorithm SHA256 | Format-Table Hash, Path -AutoSize
   ```

   Les trois empreintes affichées (les sceaux de la sauvegarde du jour) sont recopiées dans le rapport de séance. Une fiche corrigée après coup : suppression de `configuration\SHA256SUMS.txt`, nouveau scellement, A3 de nouveau (procédure A, § 6).
6. **La sauvegarde du 2026-12-02 est intacte** (lecture seule, aucun fichier écrit) :

   ```powershell
   $ref = 'R:\sauvegardes-radiza\2026-12-02_225833Z'
   $attendu = [ordered]@{ base = '7f1fc22cb91edfdf2f4ba3a1c73ca92a287e79abf71dc659716d81528d85bed5'; storage = '50f95a2888b2b5640686ab4559a8b16b1e70448e4bb4916b2978392445d95b6a'; configuration = '54b4ae863cd85091a9729f7349ba4618f1dccaf4d44d8dc46d880e57d867f3ec' }
   foreach ($k in $attendu.Keys) { $h = (Get-FileHash "$ref\$k\SHA256SUMS.txt" -Algorithm SHA256).Hash.ToLower(); '{0,-14} {1}' -f $k, $(if ($h -eq $attendu[$k]) { 'conforme' } else { "ÉCART : $h" }) }
   ```

## 3. Étape 2 : relevé en lecture seule (kit C, vous)

Même lanceur que C1 (relevé du 2026-12-03), **inchangé** (`f1d3c74c2508c9dd47975ed4d16671bfa464feff9598bc03c0c4d3912d3f64c3`, empreinte recalculée le 2026-12-07), comme le consigne D-03 :

```powershell
(Get-FileHash 'D:\radiza-mission-0-II\lancer-C1.ps1' -Algorithm SHA256).Hash   # doit commencer par F1D3C74C et finir par 3F64C3
Start-Process powershell.exe -ArgumentList '-NoProfile','-ExecutionPolicy','Bypass','-File','D:\radiza-mission-0-II\lancer-C1.ps1'
```

* 12 étapes ; les six premières sans connexion (kit, programmes PostgreSQL, R: chiffré, certificat, journalisation, historique) ; une seule tentative de connexion ; 17 relevés, chacun dans une transaction `READ ONLY` annulée à la fin.
* Écriture : un dossier neuf `R:\sauvegardes-radiza\releves\<AAAA-MM-JJ_HHMMSSZ>`, contrôlé (non-divulgation), comparé à la base reconstruite (C2, avec les écarts connus) et scellé. Notez le nom exact du dossier et le code.
* Codes : 0 = complet, aucun écart nouveau ; 3 = écart nouveau ou contrôle à examiner ; 2 = incomplet ; 1 = arrêt. Code 1 : ne relancez pas sans en parler (une seule tentative de connexion).
* Arrêt possible avant la connexion : le lanceur contrôle l'empreinte du certificat de l'autorité de Supabase (`807025AD…CAFA`, valide jusqu'au 2031-04-26) ; si elle a changé, il s'arrête et le contrôle est revu avec vous, sans rien contourner.

## 4. Étape 3 : comparaison au relevé du 2026-12-03 (sans connexion ; vous, ou l'agent sur votre autorisation)

Script préparé et répété le 2026-12-07 : `D:\radiza-seance-1\comparer-au-releve-de-reference.ps1` (`eb1790526921cd2a4e276aaf43daaf2f5525ad3d0dba1c641a46508e1f5cfe7f`, empreinte recalculée le 2026-12-07).

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File D:\radiza-seance-1\comparer-au-releve-de-reference.ps1 -Releve 'R:\sauvegardes-radiza\releves\<AAAA-MM-JJ_HHMMSSZ>'
```

Ce qu'il fait, dans l'ordre :

1. vérifie le kit, le chiffrement de R:, puis chaque relevé contre son `SHA256SUMS.txt` ;
2. vérifie que le `SHA256SUMS.txt` de la référence `2026-12-03_094708Z` a toujours l'empreinte du rapport du lot 0.2b (`dd3ed7fd73d35e28afe51feb0da5bb137dc8d2b6bf73ea29aa87226552e36243`) ;
3. copie les 17 fichiers JSON de chaque relevé, en vérifiant chaque copie (le bilan texte du lanceur serait lu à tort comme un relevé : méthode de B3) ;
4. compare les deux relevés avec le comparateur du kit, **non modifié**, en mode « relevé contre relevé » : politiques, droits des tables et des fonctions, fonctions, déclencheurs, contraintes, colonnes, index, vues, Storage, historique des migrations, schéma public, nombres de lignes ;
5. vérifie que relevés et copies n'ont pas changé, contrôle le résultat (non-divulgation), écrit un bilan et scelle le tout.

Écriture : un seul dossier neuf, `R:\sauvegardes-radiza\releves\comparaisons\<relevé du jour>__contre__2026-12-03_094708Z`. Le titre du rapport produit reste celui du kit (« copie restaurée ») : la « copie » y est le relevé du jour.

**Répétition locale (2026-12-07, banc jetable, aucune connexion)** : `D:\radiza-seance-1\repetition-locale.ps1`, bilan `D:\radiza-seance-1\essai\00-bilan.txt` (`d2e0116734a06de704145a8b69273cdd6f1ac4c312d71b8225a30e423ba80387`).

| Essai | Attendu | Obtenu |
| :--- | :---: | :---: |
| Deux relevés du banc sans changement | code 0 | code 0 |
| MP-4 appliquée sur le banc entre les deux relevés | code 3, différences limitées à la fonction ajoutée | code 3 ; 2 différences : `create_campaign_with_destinations` en trop (fonctions, droits) ; 0 autre |
| Comparaison déjà faite, relancée | refus (code 1), rien remplacé | code 1 ; sceau inchangé |
| Empreinte de la référence inattendue | refus avant toute copie (code 1) | code 1 ; aucun dossier créé |
| Non-divulgation du résultat | 0 | 0 |

## 5. Étape 4 : journal, puis copie supplémentaire sur D: (D-01)

1. **Journal des sauvegardes** (procédure A, § 7 ; par vous, sans mot de passe ni donnée) :

   ```powershell
   $j = 'R:\sauvegardes-radiza\journal-des-sauvegardes.md'
   if (-not (Test-Path $j)) { Copy-Item "$kit\gabarits\journal-des-sauvegardes.md" $j }   # jamais d'écrasement
   notepad $j
   ```

   Une ligne pour la sauvegarde du jour (codes A2 et A3, Storage, configuration scellée, relevé associé) ; colonne « Support 2 » : « aucun support indépendant ; copie sur D:, même disque physique (risque accepté, ADR-088) ». La sauvegarde du 2026-12-02 n'a jamais eu de ligne : vous pouvez l'ajouter (`changelog.md`, lot 0.1b).
2. **Fermeture de R:** : toutes les fenêtres ouvertes sur R: fermées, puis **vous éjectez R:** (option B, recommandée : conteneur fermé proprement, sans nouveau mot de passe puisque la séance se termine).
3. **Copie supplémentaire sur D:** (vous, ou l'agent sur votre autorisation ; aucune connexion) : `D:\radiza-seance-1\copier-conteneur-sur-D.ps1` (`556eaece269817403dbcf936a86b7e01503833720ba96af4bad3241d386f6240`), méthode de la procédure du second support (étape 2) et de la copie A5 du 2026-12-03 :

   ```powershell
   powershell -NoProfile -ExecutionPolicy Bypass -File D:\radiza-seance-1\copier-conteneur-sur-D.ps1 -Destination 'D:\radiza-chiffre\copies\<AAAA-MM-JJ>-seance-1' -ConteneurEjecte
   ```

   * Il refuse un dossier de destination existant (aucune copie n'est jamais remplacée), un R: encore présent avec `-ConteneurEjecte`, un manque de place.
   * H1 (original avant), H2 (copie), H3 (original après), chacune avec deux outils (`Get-FileHash` et `certutil`). **Code 0 seulement si H1 = H2 = H3.** Code 2 : copie à ne pas utiliser ; rien n'est supprimé sans votre décision.
   * Ligne ajoutée à `D:\radiza-seance-1\journal-copies-D.txt` (hors de R: et du dépôt ; aucun secret).
   * Essai local du 2026-12-07 sur un fichier fictif (aucun conteneur réel touché) : copie neuve → code 0, H1 = H2 = H3 ; destination existante, R: déclaré éjecté mais présent, original absent, dossier parent absent → code 1, aucun dossier créé. La branche « empreintes différentes » (code 2) n'a pas pu être provoquée sur un petit fichier.
   * La copie A5 du 2026-12-03 reste en place. Cette copie supplémentaire contient tout le volume R: : les sauvegardes du 2026-12-02 et du jour, le relevé du 2026-12-03, celui du jour et la comparaison.
   * **Limite consignée (ADR-088, E-01)** : D: est sur le même disque physique que R: et C:. Cette copie protège contre l'altération du conteneur, **pas contre la panne, la perte ou le vol du disque**.

## 6. Lecture des résultats et suite

| Résultat | Signification | Suite |
| :--- | :--- | :--- |
| Code 0 aux deux comparaisons (C2 et relevé contre relevé) | Production identique à la référence (structure et nombres de lignes) | Dérive nulle : G0 peut être franchie si les conditions du pilotage (§ 17.4 et § 18.4) sont remplies, dont votre validation écrite |
| Code 3, nombres de lignes seulement | Activité normale (Web en service, comptes de test) | Chaque table listée est expliquée ; aucune donnée lue ni affichée, seulement des nombres |
| Code 3, structure (politique, droit, fonction, colonne…) | Changement non prévu depuis le 2026-12-03 | **Arrêt** : rien n'est appliqué ; votre arbitrage ; les scripts des séances suivantes sont revérifiés contre le nouveau relevé |
| Code 2 | Relevé incomplet | Relevé à refaire ; aucune écriture |
| Code 1 | Arrêt d'un script (contrôle préalable) | Rien n'a été écrit en base ; cause examinée avec vous |

**Comptes Auth (D-06 a, ADR-088)** : le rapport C2 du relevé du jour affiche, **pour information seulement** (le comparateur ne le compare pas), le nombre de comptes Auth et la répartition des profils par rôle (contrôle « Comptes Auth et profils », relevé `15-volumetrie`). Vous le comparez à la référence du 2026-12-03 : 17 comptes ; admin 1, company 6, reseller 7, unassigned 3. Toute variation est expliquée par vous avant G0. Aucun compte n'est créé pour la séance : les comptes et les données présents sont des comptes et des données de test, et aucun utilisateur réel n'est onboardé (votre déclaration du 2026-12-07).

## 7. Preuves conservées (aucune n'est supprimée)

| Preuve | Emplacement |
| :--- | :--- |
| Sauvegarde du jour, ses trois `SHA256SUMS.txt`, le rapport d'A3 | `R:\sauvegardes-radiza\<AAAA-MM-JJ_HHMMSSZ>\` |
| Relevé du jour, sa comparaison C2, le bilan du lanceur, son `SHA256SUMS.txt` | `R:\sauvegardes-radiza\releves\<AAAA-MM-JJ_HHMMSSZ>\` |
| Comparaison au 2026-12-03, scellée | `R:\sauvegardes-radiza\releves\comparaisons\…` |
| Journal des sauvegardes | `R:\sauvegardes-radiza\journal-des-sauvegardes.md` |
| Copie supplémentaire et journal des copies | `D:\radiza-chiffre\copies\<AAAA-MM-JJ>-seance-1\` ; `D:\radiza-seance-1\journal-copies-D.txt` |
| Rapport de séance | Pilotage (§ 17 et § 18) : codes, noms des dossiers, empreintes des sceaux, H1 = H2 = H3, nombre de comptes Auth ; aucune valeur de donnée |

La sauvegarde du 2026-12-02, le relevé du 2026-12-03, la copie A5 et la copie restaurée (S:) restent en place.

## 8. Interdits pendant la séance

Aucune requête autre que celles du kit ; aucune connexion par le connecteur claude.ai (non retenu, D-03) ; aucun copier-coller du mot de passe ; aucune destruction ni démontage de S: ; aucune autre séance enchaînée sans nouvelle autorisation ; aucune écriture en base.
