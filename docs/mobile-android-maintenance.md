# Radiza Android : procédure de maintenance

*Créé le 2026-12-27 (P6.6). Pour toute personne qui doit fabriquer, vérifier ou réparer les applications Radiza Essai et Radiza, y compris sur un autre ordinateur.*

Ce document dit **quoi faire**. Le fonctionnement des deux applications, leurs barrières et le registre des versions sont dans `docs/mobile-android-variantes.md`, appelé ici « le guide ».

## 1. À lire en premier

**Cinq règles sans exception**

1. **Ne jamais créer une nouvelle clé de signature** pour une application déjà installée. Android refuserait toutes ses mises à jour.
2. **Ne jamais mélanger Essai et Production** : ni adresse, ni clé, ni profil, ni APK.
3. **Toujours passer par Radiza Essai** avant de fabriquer Radiza (production).
4. **Ne jamais installer un APK non contrôlé** (§ 6).
5. **Ne jamais écrire un mot de passe ou une clé** dans le dépôt, un message ou un rapport.

Chaque fabrication, chaque ouverture d'écriture et chaque manipulation de clé demande l'autorisation écrite du porteur du projet. Lui seul fait les commits et les envois Git.

**État au 2026-12-27**

| | Radiza Essai | Radiza (production) |
| :--- | :--- | :--- |
| Version installée | 0.2.0 (3) | 0.2.0 (1) |
| Commit | `e8df6ed` | `a831c92` |
| Écritures | ouvertes, vers radiza-essai seulement | fermées : consultation seulement (G2) |
| Prochain numéro Android | 4 | 2 |

## 2. Où se trouve chaque élément

| Élément | Emplacements | Si l'ordinateur est perdu |
| :--- | :--- | :--- |
| Code et documentation | ordinateur ; dépôt GitHub privé, branche `preparation/deploiement-v1` | récupérable, jusqu'au dernier envoi vers GitHub |
| Clés de signature | serveurs d'Expo ; fichier chiffré sur `D:` ; copie sur la carte `I:` | récupérables chez Expo **si elles y sont toujours** ; certificat à vérifier (§ 9.1) |
| Variables de fabrication (publiques) | projet Expo ; fichiers `mobile/.env*.local` | récupérables chez Expo ou dans la console Supabase |
| APK fabriqués | `D:\radiza-mise-en-production\P6\apk` ; Expo, jusqu'à l'expiration de chaque fabrication (ci-dessous) | à fabriquer de nouveau si Expo ne les a plus |
| Scripts de contrôle | `D:\radiza-mise-en-production\P6\outils` | **perdus** ; méthode manuelle aux § 6 et § 9 |
| Comptes et données de Radiza | projets Supabase | non touchés |

**`D:` et `I:` sont dans le même ordinateur.** Un vol ou un incendie emporterait les deux ; il ne resterait que les clés conservées par Expo, si elles y sont toujours. Une troisième copie, rangée ailleurs, reste à faire (§ 10).

**Expiration des APK chez Expo**

| APK | Fabrication | Expiration annoncée par Expo (heure UTC) |
| :--- | :--- | :--- |
| Radiza Essai 0.2.0 (3) | `08a762aa…` | 2027-01-09 à 01:32 |
| Radiza 0.2.0 (1) | `28d85c12…` | 2027-01-09 à 02:27 |

Ces dates ont été lues dans les réponses d'EAS lors des fabrications du 2026-12-26 ; la page du site Expo n'a pas été relue. Elles valent pour ces deux fabrications : **aucune durée générale n'est garantie**. Relire la date à chaque nouvelle fabrication.

## 3. Prérequis et accès

**Comptes**

| Compte | Sert à | Qui |
| :--- | :--- | :--- |
| Expo `synapta_cd`, organisation `synapta-sarl`, projet `radiza-mobile` | fabriquer, conserver les clés | porteur du projet ; validation en deux étapes, codes de secours |
| GitHub, dépôt privé du projet | récupérer et envoyer le code | porteur du projet |
| Supabase, projets d'essai et de production | variables publiques, base et journaux | porteur du projet |

**Secrets à conserver hors de l'ordinateur et séparément des copies** : mot de passe BitLocker du fichier chiffré, mot de passe et codes de secours du compte Expo, accès GitHub et Supabase.

**Reste à confirmer par le porteur du projet** : le rangement des codes de secours Expo n'est pas confirmé à ce jour, ni celui du mot de passe BitLocker.

**Outils**, versions utilisées et vérifiées

| Outil | Version | Rôle |
| :--- | :--- | :--- |
| Git pour Windows | récente | EAS lit le dernier commit |
| Node.js | 24.22.3 (npm 11.19.1) ; `package.json` admet 22.13 et plus, ou 24.3 et plus | tests, EAS |
| EAS CLI | 28.5.0 | fabrication chez Expo |
| Java | JDK 17 | contrôle des signatures |
| Android SDK Build-Tools | 36.0.0 | contrôle des APK |

La compilation se fait chez Expo : Android Studio n'est pas nécessaire. Compiler sur Windows n'est pas pris en charge par Expo.

**Ouvrir l'environnement sur l'ordinateur actuel**, dans PowerShell, point et espace du début compris :

```
. D:\radiza-mobile-env\Activer-RadizaMobile.ps1
eas whoami
```

La première ligne active Node et EAS, puis ouvre le dossier `mobile`. La seconde doit afficher `synapta_cd`. Elle montre aussi une adresse e-mail : ne pas la recopier.

## 4. Essai et Production : ce qui les distingue

| | Radiza Essai | Radiza |
| :--- | :--- | :--- |
| Identifiant Android | `cd.synapta.radiza.essai` | `cd.synapta.radiza` |
| Profil EAS | `essai` | `production` |
| Environnement Expo | `preview` | `production` |
| Projet Supabase | radiza-essai | production |
| Données | fictives | réelles |
| Aspect | fond crème, pastille « ESSAI » | fond vert, aucune mention |
| Nom des fichiers | `radiza-essai-<version>-<numéro>.apk` | `radiza-<version>-<numéro>.apk` |
| Certificat SHA-256 | `fa879bcc4a04321ca8e5f02ed0430e09b6fd7c042fbd557ecc494a9a632d7aeb` | `f245d28ad65cb443887f17f918aa3abe67702436ef553ca39c9c0b62db7272e8` |

Les certificats sont publics. Ils permettent de vérifier qu'un APK ou une clé appartient bien à la bonne application.

**Avant toute commande, relire le nom du profil.** Une faute entre `essai` et `production` est le risque principal. Les barrières du code refusent une adresse ou une clé de l'autre projet, mais elles ne remplacent pas cette relecture.

## 5. Fabriquer une nouvelle version

### 5.1 Préparer

1. Développer et tester en local, sur radiza-essai seulement.
2. Augmenter `versionCode` de 1, pour l'application concernée seulement, dans `mobile/config/appVariants.ts` (§ 8). Adapter le test qui contrôle ce numéro.
3. Lancer tous les contrôles, depuis `mobile` :

```
npm test
npm run typecheck
```

   Lancer d'abord `npm ci` sur un nouvel ordinateur ou si `package-lock.json` a changé. Attendu : aucun test en échec et aucune erreur de types. Référence : 451 tests pour les APK installés ; 545 au 2026-12-27 pour la version 0.3.0 en préparation.
4. Faire relire les changements, puis commit et envoi vers GitHub par le porteur du projet.

### 5.2 Contrôles de sécurité avant l'envoi

Ne pas fabriquer si une seule case manque.

- [ ] Autorisation écrite pour cette application et ce numéro.
- [ ] `git status --short` n'affiche rien, et le commit est sur GitHub.
- [ ] Tests et types sans erreur sur ce commit.
- [ ] **Écritures** : dans `mobile/src/services/supabase/writeGate.ts`, la ligne `production` de `WRITE_POLICY_BY_APP` vaut `G2_WRITE_POLICY`, sauf autorisation distincte d'ouvrir les écritures de production.
- [ ] **Variables Expo** : l'environnement `preview` contient deux variables, celles de l'essai, et une troisième, `GOOGLE_SERVICES_JSON`, si les notifications sont installées ; `production` en contient trois, celles de la production. Aucune clé `service_role` ou `sb_secret_`.
- [ ] **Clé présente chez Expo**, avec le certificat attendu (§ 9.1).
- [ ] **Archive contrôlée** (ci-dessous).
- [ ] Pour la production : version validée dans Radiza Essai, même code, et migrations nécessaires déjà appliquées après sauvegarde.

**Contrôler l'archive**, sans rien envoyer. Choisir un dossier vide hors du projet :

```
eas build:inspect --platform android --profile essai --stage archive --output D:\radiza-build-tmp\archive
```

Elle doit contenir seulement `mobile/`, sans fichier `.env` rempli, `credentials.json`, `.jks`, test ni APK. Référence pour les APK installés : 275 fichiers ; il y en aura davantage à partir de 0.3.0. Supprimer ce dossier après le contrôle.

### 5.3 Lancer

**Radiza Essai :**

```
eas build --platform android --profile essai
```

**Radiza (production), seulement après validation de l'essai :**

```
eas build --platform android --profile production
```

- **Si EAS propose de créer une clé (« Generate a new Android Keystore »), répondre non et s'arrêter.** La clé existante n'a pas été trouvée : voir § 9.
- **Ne pas ajouter `--non-interactive` sans avoir vérifié la clé juste avant** : dans ce mode, EAS crée une nouvelle clé sans poser de question s'il n'en trouve aucune.
- Ne pas utiliser `--auto-submit` : rien n'est publié sur Google Play.
- Durées observées : 10 à 20 minutes, plus la file d'attente de l'offre gratuite.

### 5.4 Conserver

1. Télécharger l'APK depuis la page de la fabrication, le nommer comme au § 4 et le ranger dans `D:\radiza-mise-en-production\P6\apk`.
2. Le contrôler (§ 6) **avant** toute installation.
3. Noter la date d'expiration affichée par Expo pour cette fabrication. Ne pas compter sur Expo pour conserver l'APK.
4. Inscrire la version dans le registre du guide (§ 10) : date, commit, identifiant de fabrication, empreinte et état.

L'adresse directe d'un APK chez Expo se télécharge sans connexion : ne pas la partager.

## 6. Contrôler un APK

**Avec le script**, sur le commit qui a servi à la fabrication :

```
node D:\radiza-mise-en-production\P6\outils\controle-apk.mjs <fichier.apk> <essai|production>
```

Attendu : « Aucun écart ». Le script contrôle l'identité, la signature, les processeurs, l'absence de secret, la décision de connexion et la politique d'écriture.

**Radiza Essai, à partir de 0.3.0 (4)** : contrôler aussi la partie « notifications » et les sons à essayer, avec `controle-notifications-apk.mjs` (même dossier). Voir `docs/mobile-notifications-android.md`, § 4, étape 6.

**Sans le script**, sur n'importe quel ordinateur. Adapter les chemins :

```
& "D:\Android\Sdk\build-tools\36.0.0\aapt2.exe" dump badging <fichier.apk>
& "D:\Java\jdk-17\bin\java.exe" -jar "D:\Android\Sdk\build-tools\36.0.0\lib\apksigner.jar" verify --print-certs <fichier.apk>
Get-FileHash <fichier.apk> -Algorithm SHA256
```

| À vérifier | Attendu |
| :--- | :--- |
| `package: name` | l'identifiant du § 4 |
| `versionName`, `versionCode` | la version prévue |
| `application-label` | « Radiza Essai » ou « Radiza » |
| `native-code` | `arm64-v8a` et `armeabi-v7a` |
| Autorisations | ni `SYSTEM_ALERT_WINDOW`, ni `RECORD_AUDIO`. À partir de 0.3.0 s'ajoutent, normalement : notifications, démarrage du téléphone, état du réseau et du Wi-Fi, compteur sur l'icône |
| Certificat SHA-256 | exactement celui du § 4 |
| Empreinte du fichier | notée dans le registre, puis identique sur chaque copie |

Ces commandes manuelles ne vérifient ni les secrets, ni la connexion, ni les écritures. Sans le script, suivre aussi les points 3 et 5 du § 4 du guide.

**Ne pas confondre les deux empreintes.** Celle du **certificat** identifie la clé et ne change jamais pour une application. Celle du **fichier** change à chaque fabrication, même à partir du même code.

## 7. Installer et tester

### 7.1 Installer

1. Copier l'APK par câble USB dans le dossier **Download** du téléphone. Comparer la taille.
2. Toucher le fichier et vérifier le nom affiché. Android doit proposer une **mise à jour** si l'application est déjà installée.
3. Accepter l'analyse Play Protect. **Ne jamais désactiver Play Protect.**
4. Retirer ensuite l'autorisation d'installer donnée au gestionnaire de fichiers.

**Ne pas désinstaller pour contourner un refus** : c'est le signe d'une mauvaise clé ou d'un mauvais numéro (§ 11).

### 7.2 Tester

**Les deux applications**

- [ ] Icône, écran de démarrage et mention « ESSAI » conformes au § 4.
- [ ] Version et numéro exacts en bas de l'accueil.
- [ ] Message « Connexion désactivée » absent.
- [ ] Connexion Revendeur, puis Société ; session conservée après fermeture.
- [ ] Chaque onglet s'ouvre et une fiche s'affiche dans chaque liste.
- [ ] L'autre application s'ouvre toujours normalement.

**Radiza Essai** : tester chaque écriture modifiée, avec des données fictives. Retrouver ensuite chaque action dans la base d'essai ou ses journaux. Un geste n'est noté conforme qu'après ce contrôle.

**Radiza (production), tant que les écritures sont fermées** : seulement deux refus sans conséquence, « Tout marquer comme lu » et « Mot de passe oublié ». Si une modification réussit, arrêter tout et prévenir le porteur du projet. Ne jamais utiliser « Fermer toutes les sessions » pour un essai : ce bouton agit vraiment.

La lecture des journaux de production demande une autorisation. Lire seulement l'heure, le type de requête, le chemin et le code de réponse.

## 8. Versions et numéro Android

- `version` (0.2.0) est lisible par l'utilisateur. `versionCode` est le numéro lu par Android.
- **`versionCode` augmente de 1 à chaque APK diffusé**, et ne redescend jamais. Les deux applications ont chacune leur suite.
- Android refuse un APK dont le numéro est inférieur à celui installé.
- **Revenir en arrière** : reprendre le code de l'ancienne version, lui donner un numéro **supérieur**, puis fabriquer, contrôler et tester.
- **Un APK installé garde son comportement**, y compris sa politique d'écriture. Changer le code ne suffit pas : il faut fabriquer et installer une nouvelle version.
- Limite de Google Play : 2 100 000 000.

## 9. Clés de signature

### 9.1 Vérifier la clé chez Expo, sans la modifier

```
eas credentials --platform android
```

1. Choisir le profil. **Vérifier l'identifiant Android affiché.**
2. Comparer « SHA256 Fingerprint » au certificat du § 4.
3. Choisir **Exit**.

**Ne jamais choisir** « Set up a new keystore », « Change default keystore » ni « Delete your keystore ».

### 9.2 Vérifier une copie de secours, sans la modifier

Le fichier chiffré contient `cles-signature\radiza-essai` et `cles-signature\radiza-production`. Chaque dossier contient la clé (`.jks`) et `credentials.json`, où figurent ses mots de passe. Le fichier contient aussi des sauvegardes de la base de production.

1. Vérifier que l'original et la copie sont tous deux fermés (§ 10.1) : Windows peut les confondre.
2. Noter l'empreinte de la copie : `Get-FileHash "<copie>.vhdx" -Algorithm SHA256`.
3. Dans PowerShell ouvert en tant qu'administrateur :

```
Mount-DiskImage -ImagePath "<copie>.vhdx" -Access ReadOnly
```

   La réponse doit afficher le chemin de la **copie**. Un double-clic ouvrirait le fichier en écriture.
4. Déverrouiller le lecteur avec le mot de passe BitLocker. Identifier ensuite le fichier ouvert (§ 10.1) : `Location` doit être le chemin de la copie et `IsReadOnly` doit valoir `True`. Sinon, s'arrêter.
5. `node D:\radiza-mise-en-production\P6\outils\verifier-cles.mjs <lettre>`. Attendu : « Aucun écart ». Sans le script, vérifier **les deux clés**, l'une après l'autre. Remplacer `R` si la lettre est différente.

   Radiza Essai :

```
& "D:\Java\jdk-17\bin\keytool.exe" -list -v -keystore R:\cles-signature\radiza-essai\radiza-essai.jks
```

   Radiza (production) :

```
& "D:\Java\jdk-17\bin\keytool.exe" -list -v -keystore R:\cles-signature\radiza-production\radiza-production.jks
```

   `keytool` demande un mot de passe : c'est `keystorePassword`, dans le `credentials.json` **du même dossier**. Chaque clé a le sien. Ne pas l'écrire dans la commande. Comparer « SHA256 » au certificat de la même application (§ 4).
6. Refermer la copie par son chemin exact, selon le § 10.1, puis comparer son empreinte à celle du point 2. `I:` reste en place.

### 9.3 Remettre une clé chez Expo

À faire seulement si Expo n'a plus la bonne clé. **Cette opération n'a jamais été essayée.** Une application à la fois :

1. Ouvrir une copie en lecture seule (§ 9.2).
2. Copier `credentials.json` et le fichier `.jks` de **la bonne application** directement dans `mobile`. Git et EAS ignorent ces deux fichiers.
3. `eas credentials --platform android`, choisir le profil et vérifier l'identifiant Android.
4. Choisir « credentials.json: Upload/Download credentials… », puis « Upload credentials from credentials.json to EAS ».
5. Vérifier que « SHA256 Fingerprint » est celui du § 4. Sinon, s'arrêter sans fabriquer.
6. **Supprimer aussitôt les deux fichiers de `mobile`** avec Maj + Suppr, puis refermer la copie par son chemin exact (§ 10.1).

### 9.4 Clé perdue ou volée

| Situation | Conséquence | Conduite |
| :--- | :--- | :--- |
| Expo a encore la clé, copies perdues | aucune pour les utilisateurs | la télécharger et refaire les copies (§ 10) |
| Expo ne l'a plus, une copie existe | aucune après restauration | § 9.3 |
| **Plus aucune clé** | plus aucune mise à jour possible | nouvelle clé ; chaque utilisateur doit désinstaller puis réinstaller. Les données restent dans Supabase |
| **Clé volée** | quelqu'un peut signer une fausse mise à jour | changer les mots de passe du compte Expo, fermer ses sessions, ne plus diffuser d'APK et décider de la suite avec le porteur du projet |

## 10. Sauvegardes

| Fichier | Contenu utile ici | Empreinte SHA-256 |
| :--- | :--- | :--- |
| `D:\radiza-chiffre\radiza-sauvegardes.vhdx` (original) | les deux clés | change après chaque ouverture en écriture : ce n'est pas une anomalie |
| `I:\radiza-copies\2026-12-26\radiza-sauvegardes.vhdx` | **les deux clés** ; ouverte et vérifiée le 2026-12-27 | `235efe1efc02e7e8b444e1fe8866357f1523744b5ffd6f86b8d49f22a937ab97` |
| `I:\radiza-copies\2026-12-25\radiza-sauvegardes.vhdx` | clé de Radiza Essai seulement | `d3ea524fb526a252b760face91f5d1f7ddd4e1b0af9b57b589a3c62ec4fbf2fa` |
| `D:\radiza-chiffre\copies\…` (jusqu'au 2026-12-21) | **aucune clé** : elles datent d'avant leur création | sans objet |

**Règles**

- Ne jamais modifier, déplacer, renommer ni supprimer une copie. **`I:` reste toujours en place** : ce lecteur sert aussi à d'autres opérations. Ne jamais l'éjecter.
- La copie `I:\radiza-copies\2026-12-26` est la référence actuelle : elle ne s'ouvre qu'en lecture seule.
- Nouvelle copie à faire après chaque nouvelle clé ou nouvelle sauvegarde de la base, dans un **nouveau dossier daté**.
- Le mot de passe BitLocker n'est jamais rangé avec une copie. Sans lui, aucune copie ne s'ouvre.

### 10.1 Identifier le fichier ouvert, avant toute fermeture

**La lettre `R:` ne dit pas quel fichier est ouvert.** L'original de `D:` et la copie de `I:` peuvent tous deux apparaître sous `R:` ; c'est arrivé le 2026-12-27. Ne jamais éjecter ni démonter `R:` avant d'avoir lu le chemin exact :

```
Get-Disk -Number (Get-Partition -DriveLetter R).DiskNumber | Select-Object IsReadOnly, Location
```

Remplacer `R` si la lettre est différente. `Location` donne le chemin du fichier ouvert.

| `Location` | Ce qui est ouvert | Conduite |
| :--- | :--- | :--- |
| `D:\radiza-chiffre\radiza-sauvegardes.vhdx` | l'original | le fermer par son chemin (ci-dessous) |
| un chemin en `I:\radiza-copies\…`, avec `IsReadOnly` = `True` | une copie, en lecture seule | terminer la vérification du § 9.2, puis la fermer par **ce** chemin |
| un chemin en `I:\radiza-copies\…`, avec `IsReadOnly` = `False` | **une copie, ouverte en écriture par erreur** | ne rien écrire ni supprimer ; s'arrêter et prévenir le porteur du projet |
| un autre chemin, ou une erreur | inconnu | ne rien fermer ; s'arrêter |

**Fermer**, dans PowerShell ouvert en tant qu'administrateur, en recopiant le chemin lu dans `Location` :

```
Dismount-DiskImage -ImagePath "<chemin exact lu dans Location>"
```

Cette commande ferme le fichier chiffré. Elle ne retire pas `I:` et ne supprime rien. Ne pas utiliser « Éjecter » dans l'Explorateur : la fenêtre ne montre pas quel fichier est concerné.

**Vérifier que tout est fermé** : `Attached` doit valoir `False` pour les deux.

```
Get-DiskImage -ImagePath "D:\radiza-chiffre\radiza-sauvegardes.vhdx" | Select-Object Attached, ImagePath
Get-DiskImage -ImagePath "I:\radiza-copies\2026-12-26\radiza-sauvegardes.vhdx" | Select-Object Attached, ImagePath
```

### 10.2 Faire une nouvelle copie

1. Vérifier que l'original et la copie de `I:` sont fermés (§ 10.1).
2. Copier l'original, `D:\radiza-chiffre\radiza-sauvegardes.vhdx`, dans un **nouveau** dossier daté du support choisi. Si le dossier existe déjà, s'arrêter : aucune copie n'est remplacée.
3. Comparer les empreintes de l'original et de la nouvelle copie avec `Get-FileHash`. Elles doivent être identiques.
4. Vérifier que l'empreinte de la copie `I:\radiza-copies\2026-12-26` est toujours celle du tableau.
5. Noter la date, le support et l'empreinte dans le tableau.
6. Une fois par an, et après tout incident, vérifier une copie selon le § 9.2.

**Reste à faire** : une troisième copie contenant la clé de production, rangée hors du lieu où se trouve l'ordinateur.

## 11. Erreurs fréquentes

| Symptôme | Cause probable | Solution |
| :--- | :--- | :--- |
| `eas` ou `node` non reconnu | environnement non activé | § 3, première commande avec le point et l'espace |
| npm refuse la version de Node | Node hors des versions admises | utiliser Node 24.22.3 |
| EAS refuse de fabriquer et parle de changements non commités | dépôt modifié | commit par le porteur du projet |
| « [Radiza] Fabrication refusée : … » | mauvaise application, adresse, clé, variable ou image | lire la règle citée et corriger la cause ; ne jamais retirer le contrôle |
| Échec dès l'installation des paquets chez Expo | `package-lock.json` refusé par le npm d'Expo, plus ancien | guide, § 9, points 4 et 5 |
| EAS propose une nouvelle clé | mauvais compte, projet ou identifiant, ou clé supprimée | répondre non, puis § 9.1 |
| `app.json` contient l'identité d'une seule application | `eas init` a été relancé | ne pas commiter ; revenir à la version précédente du fichier |
| « Connexion désactivée : configuration non conforme… » dans l'application | identité embarquée incorrecte. Déjà arrivé avec l'essai 0.2.0 (1) : une valeur `null` | guide, § 1 ; corriger, puis nouvel APK |
| « Appli non installée » ou conflit de package | autre clé, ou numéro inférieur | contrôler certificat et numéro (§ 6) ; ne pas désinstaller |
| Avertissement Play Protect | application hors du Play Store | normal pour une appli inconnue ; s'arrêter si elle est dite « dangereuse » |
| « Action pas encore disponible dans l'application… » | écritures fermées | normal pour Radiza (production) aujourd'hui |
| Le lien d'un e-mail d'essai ne s'ouvre pas sur le téléphone | il vise `localhost` | connu ; guide, § 6 |
| La mauvaise sauvegarde s'est ouverte | double-clic, ou mauvais chemin | ne rien écrire ; identifier le fichier et le fermer par son chemin exact (§ 10.1), puis § 9.2 |

## 12. Reprise après un incident

### 12.1 Ordinateur en panne, perdu ou volé

Les applications installées continuent de fonctionner.

**Fabriquer de nouveau depuis le compte Expo n'est possible que si les deux clés y sont toujours.** Expo les a utilisées pour la dernière fois le 2026-12-26 ; leur présence future n'est pas garantie. **Ne rien fabriquer avant d'avoir comparé le certificat de chaque clé à celui du § 4.** Si une clé manque, une copie de secours devient indispensable.

Cette reprise n'a jamais été essayée.

1. **En cas de vol** : changer d'abord les mots de passe d'Expo, de GitHub, de Supabase et de Gmail, et fermer leurs sessions ouvertes. Révoquer aussi les mots de passe d'application Gmail, puis en créer de nouveaux : les e-mails de Radiza s'arrêtent entre-temps.
2. Installer les outils du § 3 sur le nouvel ordinateur.
3. Récupérer le dépôt depuis GitHub, branche **`preparation/deploiement-v1`**. Ne pas partir de `main` sans vérifier qu'elle contient le code mobile à jour.
4. Dans `mobile` : `npm ci`, `npm test`, `npm run typecheck`.
5. Se connecter : `npx eas-cli@28.5.0 login`, avec `synapta_cd` et la validation en deux étapes. Remplacer ensuite `eas` par `npx eas-cli@28.5.0` dans toutes les commandes.
6. **Vérifier les deux clés chez Expo (§ 9.1), obligatoire avant toute fabrication** : chaque clé est présente et son certificat est celui du § 4. Si une clé manque ou si un certificat diffère, ne pas fabriquer et refuser toute nouvelle clé : restaurer la bonne depuis une copie (§ 9.3). Sans copie valable, voir § 9.4.
7. Fabriquer **Radiza Essai** avec le numéro suivant, la contrôler, puis l'installer en mise à jour. Si elle s'installe, la chaîne est rétablie.
8. Refaire aussitôt les copies des clés sur deux supports (§ 10).

Les fichiers `mobile/.env*.local` servent seulement au développement et à certains contrôles. Les recréer à partir de `mobile/.env.example`, avec l'adresse et la clé **publique** lues dans la console Supabase. `.env.development.local` doit viser radiza-essai.

### 12.2 Compte Expo inaccessible

**Jamais testé à ce jour : ni la récupération du compte, ni la restauration des clés.** Les étapes ci-dessous sont une marche à suivre prévue, pas une procédure éprouvée. Avancer une étape à la fois et s'arrêter au premier écart.

1. Utiliser un code de secours, puis la récupération de compte d'Expo (**jamais testé**).
2. Si le compte est définitivement perdu : nouvelle organisation et nouveau projet Expo, puis changement de `owner` et `projectId` dans `mobile/app.json`, avec autorisation et commit. Ne pas utiliser `eas init`.
3. Recréer les cinq variables (guide, § 3).
4. Remettre les deux clés (§ 9.3, **jamais testé**). **Une copie de secours est alors indispensable.**
5. Vérifier le certificat de chaque clé (§ 9.1) avant toute fabrication.
6. Fabriquer Radiza Essai et vérifier que la mise à jour s'installe.

### 12.3 Version défectueuse déjà installée

1. Arrêter la diffusion de l'APK et noter le problème dans le registre.
2. Corriger, ou reprendre l'ancien code, avec un numéro **supérieur** (§ 8).
3. Passer par Radiza Essai, puis fabriquer Radiza.
4. Si des écritures doivent cesser tout de suite, l'application ne peut pas être fermée à distance : agir côté serveur, sur autorisation.

## 13. Ce qui a été vérifié, et ce qui ne l'a pas été

| Point | État |
| :--- | :--- |
| Fabrication, contrôle, installation et mise à jour depuis l'ordinateur actuel | fait, les 25 et 26 décembre 2026 |
| Ouverture de la copie de `I:` ; les deux clés s'ouvrent, correspondent aux APK et peuvent signer | fait, le 27 décembre 2026 |
| Commandes manuelles du § 6 | essayées sur l'APK de production, le 27 décembre 2026 |
| Menus d'`eas credentials` | lus dans le code d'EAS CLI 28.5.0, **non parcourus** |
| Identification du fichier ouvert (§ 10.1) | commande utilisée avec succès le 27 décembre 2026 |
| Commandes `keytool` manuelles du § 9.2 | **non essayées à la main** ; le script fait le même contrôle avec le même outil |
| Dates d'expiration des APK (§ 2) | lues dans les réponses d'EAS ; page du site Expo non relue |
| Remise d'une clé chez Expo (§ 9.3) | **jamais essayée** |
| Fabrication depuis un autre ordinateur (§ 12.1) | **jamais essayée** |
| Ouverture du fichier chiffré sur un autre ordinateur | **jamais essayée** |
| Récupération du compte Expo avec un code de secours | **jamais essayée** ; rangement des codes non confirmé |
| Troisième copie, hors de l'ordinateur | **à faire** |

## 14. Fiche à recopier pour chaque version

| Étape | Valeur ou date |
| :--- | :--- |
| Application, version et numéro | |
| Autorisation du porteur du projet | |
| Commit, présent sur GitHub | |
| Tests et types | |
| Clé chez Expo vérifiée (§ 9.1) | |
| Archive contrôlée (§ 5.2) | |
| Identifiant de fabrication, et expiration affichée par Expo | |
| Certificat conforme au § 4 | |
| SHA-256 de l'APK | |
| Installation : mise à jour proposée | |
| Recette sur téléphone, et preuves en base ou dans les journaux | |
| Registre du guide complété | |

**Sources** : [versions Android](https://developer.android.com/studio/publish/versioning), [apksigner](https://developer.android.com/tools/apksigner), [clés gérées par Expo](https://docs.expo.dev/app-signing/app-credentials/), [clés locales](https://docs.expo.dev/app-signing/local-credentials/), [fabrication locale](https://docs.expo.dev/build-reference/local-builds/).
