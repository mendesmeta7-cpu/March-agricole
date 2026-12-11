# Mission 0-II : procédure de copie sur un second support (conteneur des sauvegardes et relevé de la production)

*Memory Bank — Plateforme Agricole V1 Expérimentale*
*2026-12-03. Préparée à la demande du porteur du projet. **Non exécutée** : aucun fichier n'a été copié, et R: n'a été que lu pour mesurer les tailles.*

> **Mise à jour du 2026-12-07 (ADR-088, D-01 ; correction P-04 autorisée par le porteur du projet)** : le § 1 affirmait à tort que le téléphone portait la copie A5. Le transfert n'a pas été fait (`changelog.md`, lot 0.1b : « sera effectué ultérieurement ») et **aucun support externe indépendant n'est disponible** à ce jour (porteur du projet, 2026-12-07). Décision du même jour : copies supplémentaires autorisées sur D:, **qui n'est pas un support indépendant** (même disque physique que R: et C:) ; risque résiduel accepté temporairement ; le recours à un vrai support indépendant reste une amélioration ultérieure. L'étape 2 ci-dessous (copie sur D:, H1 = H2 = H3) est reprise par la séance 1 (`D:\radiza-seance-1\copier-conteneur-sur-D.ps1`) ; les étapes 3 à 6 attendent un support indépendant.

---

## 1. Objet

La feuille de route (§ 5.6, D-01) exige une copie vérifiée sur un disque physique distinct.

* **Aujourd'hui** (corrigé le 2026-12-07), aucun second support ne porte de copie : la seule copie vérifiée du conteneur est la copie A5, sur D: (`D:\radiza-chiffre\copies\2026-12-03\`), donc sur le même disque physique que l'original. Elle a été faite le 2026-12-03 à 02:29Z (SHA-256 `83ce367c…dbab`, recalculée conforme le 2026-12-07) et contient la sauvegarde du 2026-12-02, **mais pas le relevé de la production**. Celui-ci a été écrit sur R: à 09:47Z, si bien que le conteneur actuel diffère de cette copie. Le transfert vers le téléphone, annoncé pour plus tard dans `changelog.md` (lot 0.1b), n'a pas été fait.
* **Objectif** : placer sur le second support une copie vérifiée du conteneur actuel, qui contient la sauvegarde **et** le relevé. En option (§ 6), on peut y ajouter les sorties de S: qui disparaîtront avec ce volume.

## 2. Fichiers concernés

| Fichier | Contenu | Taille | Sensibilité |
| :--- | :--- | ---: | :--- |
| **`D:\radiza-chiffre\radiza-sauvegardes.vhdx`** (conteneur BitLocker, volume R:, 4 Go en taille dynamique) | Le volume R: entier, voir ci-dessous | **339 738 624 octets** (324 Mio) | Chiffré |
| ↳ `R:\sauvegardes-radiza\2026-12-02_225833Z\` | Sauvegarde : `base` (dump, SQL, rôles), `storage` (18 fichiers), `configuration` (3 fiches), avec leurs sceaux | 35 fichiers, 15 457 898 octets | **Très sensible** : toutes les données de production, comptes Auth compris |
| ↳ `R:\sauvegardes-radiza\releves\2026-12-03_094708Z\` | 17 relevés, comparaison C2, bilan du lanceur, `SHA256SUMS.txt` (`dd3ed7fd…6243`) | 21 fichiers, 220 624 octets | Sensible : la structure et la sécurité de la base, mais aucune valeur de ligne |
| ↳ `R:\sauvegardes-radiza\verifications\` | Consoles d'A1 et d'A2, périmètre | 5 fichiers | Technique |

* **Le relevé n'est pas copié à part, en clair** : il voyage dans le conteneur chiffré. Seul le conteneur quitte D:.
* **Hors de cette copie** :
  * `D:\radiza-chiffre\radiza-restauration.vhdx` (S:) : copie temporaire des données, destinée à être détruite (D-02) ;
  * la copie A5 (`D:\radiza-chiffre\copies\2026-12-03\`, recalculée intacte le 2026-12-03) : elle est conservée jusqu'à la vérification de la nouvelle copie.

## 3. Volumes nécessaires

| Emplacement | Besoin | Disponible le 2026-12-03 |
| :--- | :--- | :--- |
| D: : copie intermédiaire, sur le même disque que l'original (c'est une étape, pas le second support) | 340 Mo, plus une marge | 12 885 Mo libres |
| Second support | 340 Mo par copie. Comptez 680 Mo si la copie A5 y reste jusqu'à la vérification | Téléphone de 256 Go : espace libre à vérifier par vous |
| R: | Aucune écriture (sauf l'option du § 6) | 4 042 Mo libres |
| C: | Non utilisé | 6 236 Mo libres |

## 4. Indépendance physique

* Disque 0 (SSD SATA de 128 Go) : C: et D:. R: et S: sont des fichiers VHDX posés sur D:, donc **sur le même disque physique**.
* Disque 1 : lecteur de cartes, carte I:. **Exclu** (incident du ver).
* Aucun autre disque n'est branché.
* Candidat : le téléphone prévu pour A5 (aucune copie n'y a été transférée ; corrigé le 2026-12-07), ou un autre support que vous choisirez. Au 2026-12-07, aucun support indépendant n'est disponible (porteur du projet).
* Le script A5 du kit ne peut pas servir. Il refuse une copie de D: vers D:, et un téléphone n'a pas de lettre de lecteur. La procédure reprend donc la méthode du 2026-12-03 : une copie manuelle, relue et contrôlée par empreinte.
* Après le transfert, le support est débranché et rangé à l'écart de l'ordinateur, si possible dans un autre lieu.

## 5. Procédure proposée (non exécutée)

### Étape 0 : contrôles préalables (agent, lecture seule, sans connexion)

* R: et S: montés ; kit conforme (`verifier-kit.ps1`).
* Sceaux de la sauvegarde (`base`, `storage`, `configuration`) conformes. Relevé : 20 fichiers conformes à son `SHA256SUMS.txt`.
* Empreinte de la copie A5 inchangée.
* Ensuite, **plus aucun accès à R:**, ni par l'agent ni par vous (fermez les fenêtres de l'Explorateur ouvertes sur R:). Une simple lecture peut mettre à jour des métadonnées, donc modifier le fichier VHDX.

### Étape 1 : choisir la méthode de copie (votre décision)

| Option | Déroulement | Preuve | Limite |
| :--- | :--- | :--- | :--- |
| **A. R: monté** (méthode A5 du 2026-12-03) | Copie du fichier VHDX en lecture partagée, sans démontage | Empreintes égales : l'original avant (H1), la copie (H2) et l'original après (H3) | Prouve qu'aucune écriture n'a eu lieu pendant la copie, mais pas que tout avait été vidé sur le disque. Le dernier écrit (le relevé) date de 09:47Z : le risque est faible, et l'étape 5 le lève |
| **B. R: éjecté** (méthode 1 du kit, recommandée par la procédure du volume chiffré) | Vous éjectez R:, l'agent copie le conteneur fermé, puis vous remontez et déverrouillez R: | H1 = H2 = H3, sur un conteneur fermé proprement | Il faut retaper le mot de passe BitLocker. S: n'est pas touché |

**Recommandation : B.** Le conteneur est alors dans un état cohérent garanti. De plus, l'essai d'ouverture de l'étape 5 se fait dans la même séance, sans risque de conflit avec R:.

### Étape 2 : copie intermédiaire (agent, sur autorisation)

1. Créer un dossier neuf, `D:\radiza-chiffre\copies\2026-12-03-releve\`. Si ce dossier existe, la procédure s'arrête : aucune copie n'est jamais remplacée.
2. Calculer H1, l'empreinte SHA-256 de l'original.
3. Copier le fichier sous le nom `radiza-sauvegardes_2026-12-03_releve.vhdx`.
4. Calculer H2 (la copie), puis H3 (l'original), avec deux outils indépendants, comme pour A5 : `Get-FileHash` et `sha256sum`.
5. **Condition : H1 = H2 = H3.** Sinon, la copie n'est pas utilisée et la séance s'arrête ; sa suppression attend votre décision.
6. Consigner la date, les tailles et les empreintes, sans aucun secret, dans `D:\radiza-mission-0-II\journal-second-support.txt`. Ce fichier n'est ni sur R: ni dans le dépôt.

### Étape 3 : transfert vers le second support (vous, selon votre méthode, comme pour A5)

* Gardez le nom daté. La copie A5 déjà présente n'est ni remplacée ni supprimée.
* Pas de réseau, pas de messagerie, pas d'e-mail, pas de stockage en ligne.

### Étape 4 : contrôle de la copie transférée

* L'empreinte SHA-256 de la copie présente sur le second support doit être égale à H2. Deux moyens possibles :
  * une application de calcul d'empreinte sur le support ;
  * une copie de retour dans un dossier neuf sur D:, dont l'agent calcule l'empreinte. Cette copie de retour est ensuite supprimée sur votre décision.
* Sans ce contrôle, la copie reste « transférée, non vérifiée ».

### Étape 5 : essai d'ouverture (facultatif, recommandé)

But : prouver que le conteneur copié s'ouvre et que son contenu est intact.

1. R: doit être éjecté (option B). Deux copies du même disque virtuel ne peuvent pas être montées en même temps.
2. Montez la copie intermédiaire **en lecture seule** : `Mount-DiskImage -ImagePath '…\radiza-sauvegardes_2026-12-03_releve.vhdx' -Access ReadOnly`, dans une session d'administrateur. Déverrouillez-la ensuite avec le mot de passe de R:. [V] Le déverrouillage BitLocker d'un disque monté en lecture seule reste à confirmer à ce moment-là.
3. L'agent vérifie en lecture seule :
   * les `SHA256SUMS.txt` de `base`, `storage` et `configuration` ;
   * celui du relevé (20 fichiers).
4. Vous éjectez la copie, puis vous remontez et déverrouillez l'original R:.

Un montage en lecture et écriture (double-clic) modifierait le fichier, dont l'empreinte ne serait plus H2. Ne le faites jamais sur la copie du second support.

### Étape 6 : clôture

* Débranchez le support et rangez-le.
* Mise à jour de `development-status.md` et du `changelog.md`, sur validation.
* Décisions sur :
  * la copie intermédiaire : la garder sur D: (pratique, mais sur le même disque que l'original) ou la supprimer ;
  * la copie A5, sur D: (aucune copie sur le téléphone, corrigé le 2026-12-07) : la garder, ou la remplacer une fois la nouvelle copie vérifiée.

## 6. Option : conserver les sorties de S: avant sa destruction

* À la destruction de S: (B4, puis suppression du VHDX, sur décision), ces fichiers disparaîtraient :
  * le résultat de B3 (`S:\r2\sorties\rapport\comparaison-structure\`, scellé `0b7f456b…`) ;
  * le relevé de la copie restaurée (`releve-copie\`), nécessaire pour refaire B3 ;
  * le journal et les listes de la restauration ;
  * le tableau D1 (`S:\lot-0.2c\…\revue-security-definer\`).
* Par construction, ces sorties ne contiennent aucune valeur de ligne : ce sont les sorties « rapport » du kit B, avec un contrôle de non-divulgation à 0. Elles décrivent cependant les points faibles de la base.
* **Proposition** : avant l'étape 2, copier ces sorties, avec vérification par empreinte, dans un dossier neuf `R:\sauvegardes-radiza\rapports-mission-0-II\`. Il ne s'agit ni de la sauvegarde ni du relevé : c'est une écriture sur R:, qui demande **une autorisation distincte**. Volume : environ 0,8 Mo.
* La copie du conteneur les emporterait alors sur le second support. Sans cette option, le second support ne porte que la sauvegarde et le relevé, conformément à votre demande.

## 7. Précautions

* **Chiffrement** : seul le conteneur chiffré quitte D:. Le dossier de la sauvegarde ne sort jamais en clair, et le relevé jamais en clair sur le téléphone.
* **Mot de passe BitLocker** : jamais sur le support, dans le téléphone, dans un fichier voisin de la copie, dans le dépôt ni dans la conversation. Sans lui, la copie est inutilisable : conservez-le à part, comme pour A5. La clé de récupération de R: suit la procédure du volume chiffré (§ 3, point 7).
* **Ver USB** :
  * I: reste exclu ;
  * n'ouvrez sur le poste aucun fichier venu du support ;
  * après le transfert, vérifiez que le dossier de destination ne contient que le fichier attendu ;
  * le poste est jugé suffisamment sain, mais il n'est pas certifié (assainissement suspendu).
* **Synchronisation automatique** : vérifiez que le dossier de destination du téléphone n'est sauvegardé vers aucun service en ligne. La copie y est chiffrée, mais elle sortirait de votre contrôle.
* **Aucun remplacement** : noms datés ; la copie A5 est gardée jusqu'à la vérification de la nouvelle.
* **Aucun accès à R: pendant la copie** : les empreintes avant et après le prouvent.
* **Aucune écriture sur R:** (ni journal des copies, ni journal des sauvegardes), sauf l'option du § 6 si vous l'autorisez.
* **S:** n'est ni copié, ni verrouillé, ni démonté.

## 8. Répartition

| Qui | Quoi |
| :--- | :--- |
| Agent, sur autorisation | Étapes 0 et 2. Calcul de l'empreinte de la copie de retour (étape 4). Contrôles en lecture seule de l'étape 5. Journal sur D:. Option du § 6 si elle est autorisée |
| Vous | Choix du support et de l'option. Éjection et remontage de R:. Transfert physique et rangement. Montage en lecture seule et déverrouillage (étape 5) |
| Personne | Écrire sur R: hors du § 6, toucher à I:, manipuler le mot de passe, modifier la sauvegarde ou le relevé |

## 9. Décisions attendues

1. Le support de destination : le téléphone prévu pour A5, ou un autre (au 2026-12-07, aucun support indépendant n'est disponible ; copies supplémentaires sur D: autorisées, ADR-088).
2. L'option de copie : A ou B (B recommandée).
3. L'option du § 6 : copier les sorties de S: sur R: avant la copie du conteneur.
4. L'essai d'ouverture de l'étape 5 : oui ou non.
5. Après la vérification : le sort de la copie intermédiaire et de la copie A5.
6. L'autorisation d'exécuter les étapes 0 et 2 (et le § 6 s'il est retenu).
