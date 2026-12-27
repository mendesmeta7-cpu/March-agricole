# Radiza Android : deux applications, un seul code

*Phase P6 du plan de mise en production. Créé le 2026-12-25 (P6.2). À lire avant toute fabrication.*

État au 2026-12-27 : les deux applications sont installées côte à côte sur un téléphone. Radiza Essai **0.2.0 (3)** : écritures **ouvertes, vers radiza-essai seulement**, recette conforme. Radiza (production) **0.2.0 (1)** : **consultation seulement** (politique G2), recette conforme. Éléments non testés et réserves des deux : pilotage § 30.11. Versions fabriquées : § 10.

**Fabriquer, vérifier, sauvegarder les clés ou reprendre après une panne** : suivre `docs/mobile-android-maintenance.md`.

## 1. Les deux applications

| | Radiza Essai | Radiza |
| :--- | :--- | :--- |
| Rôle | tests et validation, données de test | exploitation réelle |
| Identifiant Android | `cd.synapta.radiza.essai` | `cd.synapta.radiza` |
| Schéma des liens | `radiza-essai` | `radiza` |
| Projet Supabase | radiza-essai | production |
| Profil EAS | `essai` | `production` |
| Environnement EAS | `preview` | `production` |
| Première version | 0.2.0 (1) | 0.2.0 (1) |
| Version en cours | 0.2.0 (3) | 0.2.0 (1) |
| Écritures | ouvertes depuis 0.2.0 (3) | fermées (G2) |

Les identifiants sont différents : Android traite donc Radiza Essai et Radiza comme deux applications sans lien. Elles s'installent côte à côte et chacune a son propre stockage. **Un identifiant ne change plus après la première installation chez un utilisateur.**

Tout est défini dans `mobile/config/appVariants.ts`. Ce fichier sert seulement à la fabrication : l'application ne l'importe jamais, car il contient les adresses des deux projets.

**Valeurs embarquées** (`extra.radiza`) : toujours un texte, vide si la valeur n'existe pas. **Jamais `null`** : Expo le remplace par `{}` dans l'APK, et l'application refuse alors de se connecter. C'est le défaut du premier APK, 0.2.0 (1), corrigé dans 0.2.0 (2). Un test exécute le script d'Expo qui écrit ces valeurs.

## 2. Les quatre barrières

| Barrière | Où | Ce qu'elle refuse |
| :--- | :--- | :--- |
| 1. Fabrication | `mobile/config/appVariants.ts`, appelé par `mobile/app.config.js` | application non nommée ; adresse, clé ou site d'un autre projet ; clé secrète ; valeur manquante ; images manquantes |
| 2. Démarrage | `mobile/src/config/appIdentity.ts`, `mobile/src/services/supabase/connectionGuard.ts` | toute incohérence entre l'identité embarquée et la configuration : l'application reste non connectée. En développement, seul l'essai est admis |
| 3. Requêtes et écritures | `destinationGuard.ts` et `writeGate.ts` (même dossier) | toute requête vers une autre adresse que celle de l'application ; toute écriture non ouverte pour cette application |
| 4. Serveur | RLS et fonctions de chaque projet Supabase | la clé d'un autre projet ; toute ligne non autorisée au compte |

**Les barrières 1 à 3 protègent des erreurs, pas d'un attaquant** : elles s'exécutent dans une application que chacun peut modifier. Seule la barrière 4 protège les données.

**Ouvrir une écriture** demande de changer une ligne de `WRITE_POLICY_BY_APP`, pour une seule application, ainsi que son test, avec l'autorisation écrite du porteur du projet. Ni un profil EAS ni une variable n'ouvre d'écriture. Une politique d'essai branchée par erreur sur la production est remplacée par G2.

**En vigueur depuis le 2026-12-26** : `RECETTE_ESSAI_WRITE_POLICY` pour Radiza Essai, `G2_WRITE_POLICY` pour Radiza. Pour refermer l'essai, remettre `G2_WRITE_POLICY` sur sa ligne et adapter les tests ; il faut ensuite fabriquer et installer un nouvel APK, car un APK déjà installé garde sa politique.

## 3. Fabriquer un APK

**Préalables**
1. **Compte Expo** : connexion avec `synapta_cd`, projet `radiza-mobile` dans l'organisation `synapta-sarl`, commun aux deux applications. Mot de passe unique, validation en deux étapes et codes de secours rangés hors du poste : obligatoires avant de créer une clé de signature.
2. **Variables EAS**, créées le 2026-12-25, chacune dans son seul environnement :

| Variable | `preview` (essai) | `production` |
| :--- | :--- | :--- |
| `EXPO_PUBLIC_SUPABASE_URL` | adresse de l'essai | adresse de production |
| `EXPO_PUBLIC_SUPABASE_ANON_KEY` | clé publique de l'essai | clé publique de production |
| `EXPO_PUBLIC_WEB_URL` | aucune, voir § 6 | adresse du site |

   Visibilité « plaintext » : ces valeurs sont publiques et figurent dans l'application. **Aucune clé `service_role` ou `sb_secret_`, jamais.** Les fichiers `.env*.local` du poste ne sont pas envoyés.
3. **Code commité** par le porteur du projet : `eas.json` refuse de fabriquer avec des changements non commités.
4. **Contenu de l'envoi contrôlé** : `eas build:inspect --platform android --stage archive --profile essai --output <dossier hors du dépôt>`. L'envoi doit contenir seulement `mobile/`, sans `.env`, clé ni test. La liste des exclusions est dans `.easignore`, à la racine : EAS n'applique plus aucun `.gitignore` quand ce fichier existe.

**Commandes**, dans PowerShell. La première ligne active Node et EAS, puis ouvre `mobile/` :

```
. D:\radiza-mobile-env\Activer-RadizaMobile.ps1
eas build --platform android --profile essai
eas build --platform android --profile production
```

**Ne pas relancer `eas init`** : il recopie dans `app.json` l'identité d'une seule application. Un test échoue dans ce cas.

**APK ou AAB** : l'APK s'installe directement sur un téléphone. L'AAB est le format demandé par Google Play ; il n'est pas utilisé pendant P6.

**Processeurs** : les APK contiennent seulement `arm64-v8a` et `armeabi-v7a`, les téléphones 64 et 32 bits, grâce à la variable `ORG_GRADLE_PROJECT_reactNativeArchitectures` des profils `essai` et `production` de `eas.json`. La taille est divisée par deux. Ils peuvent ne pas s'installer sur un émulateur `x86`.

**Versions** : augmenter `versionCode` de 1 à chaque APK diffusé, pour l'application concernée seulement. Android refuse une mise à jour dont le numéro est inférieur.

## 4. Contrôler un APK avant de l'installer

Avec les outils déjà présents dans `D:\Android\Sdk\build-tools\36.0.0` :

1. `aapt2 dump badging <fichier.apk>` : identifiant, nom, version et autorisations. `SYSTEM_ALERT_WINDOW` doit être absente.
2. `apksigner verify --print-certs <fichier.apk>` : l'empreinte du certificat doit être la même à chaque version d'une application, et différente entre les deux applications.
3. Recherche des adresses, après avoir **décompressé** une copie de l'APK (c'est une archive ZIP) : la référence du projet de production ne doit figurer dans aucun fichier de Radiza Essai. L'inverse n'est pas attendu : le code commun nomme le projet d'essai, y compris dans Radiza.
4. `certutil -hashfile <fichier.apk> SHA256` : empreinte notée dans le registre des versions (§ 10), avec le commit.
5. **Décision de connexion** : rejouer `readAppIdentity` puis `decideConnection` avec le fichier `assets/app.config` de l'APK et les valeurs publiques de son projet. Le résultat doit être `ready`, et un refus avec les valeurs de l'autre projet. Sans ce point, le premier APK avait été déclaré conforme à tort.

Le script `D:\radiza-mise-en-production\P6\outils\controle-apk.mjs <apk> <essai|production>` fait ces cinq contrôles sans afficher de valeur. Il vérifie aussi les processeurs et la politique d'écriture : ouverte pour l'essai, fermée pour la production, et jamais ouverte vers l'autre projet. Cette politique est lue dans le code du projet : lancer le script sur le commit de l'APK. Il est hors du dépôt.

Le point 1 est indispensable : l'application vérifie l'identifiant inscrit dans sa configuration, pas celui que rapporte Android.

Après installation, le menu « Plus » et l'accueil affichent le nom, la version et le numéro. Radiza Essai porte en permanence la mention « ESSAI ».

## 5. Clés de signature

- EAS crée une clé par application et la conserve sur ses serveurs. Les deux applications ont donc des signatures indépendantes.
- **Perdre une clé** : plus aucune mise à jour possible de l'application installée. Il faudrait la désinstaller et installer une nouvelle version.
- **Se faire voler une clé** : quelqu'un pourrait signer une fausse mise à jour de Radiza.

**Deux copies chiffrées par clé, dès la première fabrication**
1. Télécharger la clé avec `eas credentials` (Android, profil concerné). La commande produit un fichier de clé et `credentials.json`, qui contient ses mots de passe. Tous deux sont ignorés par Git.
2. Copie 1 : volume chiffré du poste.
3. Copie 2 : support chiffré **indépendant de ce poste**, rangé ailleurs. Le mot de passe de chiffrement est conservé séparément.
4. Supprimer les fichiers en clair du projet.
5. Vérifier chaque copie : `keytool -list -v -keystore <fichier>` doit donner la même empreinte SHA-256 que l'APK (§ 4, point 2).

**État au 2026-12-27** : deux clés existent, une par application. Copie 1 de chacune sur le volume BitLocker du poste, relue et conforme à son APK. Copie 2 : fichier chiffré entier recopié sur une carte mémoire, empreintes identiques. Le dossier du 2026-12-26 contient les deux clés ; celui du 2026-12-25, conservé, contient seulement celle de l'essai. Copie 2 ouverte et vérifiée le 2026-12-27 : les deux clés s'ouvrent, correspondent aux APK et peuvent signer. Réserve : cette carte reste dans le lecteur du poste. À faire en P6.6 : une troisième copie de la clé de production, rangée ailleurs.

**Vérifier une copie sans la modifier**
1. L'original doit être fermé : Windows peut confondre les deux fichiers.
2. Dans PowerShell ouvert en tant qu'administrateur : `Mount-DiskImage -ImagePath "<copie>.vhdx" -Access ReadOnly`. La réponse doit afficher le chemin de la copie. Un double-clic ouvrirait le fichier en écriture.
3. Déverrouiller le lecteur avec le mot de passe BitLocker.
4. `node D:\radiza-mise-en-production\P6\outils\verifier-cles.mjs <lettre>` : compare les deux clés aux APK et essaie une signature en mémoire, sans rien écrire ni afficher de secret. Ce script est hors du dépôt.
5. Avant de fermer, lire le chemin exact du fichier ouvert (`docs/mobile-android-maintenance.md`, § 10.1). Puis `Dismount-DiskImage -ImagePath "<copie>.vhdx"`, sans éjecter `I:`, et comparer l'empreinte SHA-256 de la copie à celle notée avant l'ouverture.

L'original, lui, peut changer d'empreinte dès qu'il est ouvert en écriture : ce n'est pas une anomalie.

**Google Play, plus tard** : choisir de fournir notre propre clé lors de l'inscription. Sinon Google signe avec une autre clé, et les APK déjà installés ne pourront pas être mis à jour depuis le Play Store.

## 6. Adresse HTTPS pour les parcours d'authentification de l'essai

**Le problème.** Les e-mails de confirmation et de récupération ouvrent `{{ .SiteURL }}/auth/confirm`. Sur l'essai, la Site URL est `http://localhost:3000` : le lien ne s'ouvre que sur le poste, serveur de développement lancé. Sur un téléphone, il échoue. Radiza Essai refuse par ailleurs toute adresse qui n'est pas en HTTPS.

**Solution prévue : un site d'essai distinct sur Vercel.** Rien n'est fait à ce jour. Chaque étape demande une autorisation.

1. Le porteur crée un second projet Vercel sur le même dépôt, avec **seulement** les variables de l'essai, y compris `NEXT_PUBLIC_APP_URL` égale à sa propre adresse.
2. Vérifier que ce site vise bien radiza-essai avant de continuer.
3. Dans radiza-essai seulement : Site URL égale à la nouvelle adresse ; Redirect URLs `<adresse>/auth/callback` et `http://localhost:3000/auth/callback`.
4. Inscrire l'adresse dans `webOrigin` de l'essai (`mobile/config/appVariants.ts`) et dans la variable `EXPO_PUBLIC_WEB_URL` de l'environnement `preview`.
5. Fabriquer un nouvel APK d'essai et refaire les parcours sur le téléphone.

**Conséquences à connaître**
- Les e-mails de l'essai n'ouvriront plus `localhost`, même pendant le développement sur le poste.
- Le site d'essai sera visible sur Internet. Il faut le protéger ou empêcher son indexation. Une protection par connexion Vercel bloquerait les liens reçus sur le téléphone.
- Ne pas utiliser les déploiements de prévisualisation du projet Vercel actuel : leur adresse change et ils risquent de porter les variables de production.

**En attendant**, les liens de l'essai s'ouvrent sur le poste. La connexion, la consultation et les écritures dans l'APK n'en dépendent pas ; seule l'ouverture des liens reçus par e-mail en dépend.

## 7. Faire évoluer Radiza

1. Développer et tester en local, sur radiza-essai.
2. Fabriquer Radiza Essai, contrôler l'APK (§ 4), faire la recette sur un téléphone.
3. Vérifier la sécurité : tests des barrières, autorisations Android, droits de la base.
4. Appliquer d'abord en production les migrations nécessaires, sauvegarde faite.
5. Obtenir l'autorisation écrite du porteur du projet.
6. Fabriquer Radiza depuis **le même commit** que l'essai validé.
7. Contrôler l'APK, l'archiver avec son empreinte, l'installer.

Une version défectueuse se corrige par une nouvelle version au numéro supérieur : Android n'installe pas une version plus ancienne par-dessus.

## 8. Images

Chaque application a quatre fichiers PNG de 1024 × 1024 dans `mobile/assets/variants/<essai|production>/`, validés le 2026-12-25 :

| Fichier | Usage | Radiza | Radiza Essai |
| :--- | :--- | :--- | :--- |
| `adaptive-foreground` | icône, Android 8 et suivants | logo crème et or, fond vert `#0F5A14` | logo vert et or, pastille orange « ESSAI », fond crème `#F7F3E8` |
| `adaptive-monochrome` | icône à thème, Android 13 et suivants | logo seul | logo et pastille « ESSAI » |
| `icon` | icône simple (anciens Android, outils Expo) | comme ci-dessus | comme ci-dessus |
| `splash` | écran de démarrage | logo sur fond vert | logo et « ESSAI » sur fond crème |

La fabrication est refusée si un seul fichier manque. **La forme de l'icône (carrée arrondie, ronde) est choisie par le téléphone, pas par l'application** : les images conviennent aux deux. Les maquettes et le script qui les produit à partir du logo officiel sont dans `D:\radiza-mise-en-production\P6\maquettes`.

## 9. Mettre à jour Expo

1. Lister les écarts : `npx expo install --check`, depuis `mobile/`.
2. Cette commande ne regarde que les dépendances directes. Trois modules natifs arrivent par `expo-router` et sont compilés dans l'APK : `react-native-gesture-handler`, `react-native-reanimated` et `react-native-worklets`. Leur version est fixée dans `overrides` de `mobile/package.json`.
3. Après chaque mise à jour d'Expo, recopier ces trois versions depuis `node_modules/expo/bundledNativeModules.json`. Un test échoue tant qu'elles ne correspondent pas.
4. `@react-native/metro-config` suit la version de `react-native` grâce à `$react-native` dans `overrides`. Sans cette ligne, `react-native-worklets` fait installer la dernière version de cet outil : npm 11 (ce poste) l'accepte, mais npm 10, utilisé par Expo, refuse alors le fichier de verrou et la fabrication s'arrête. Un test le contrôle.
5. Contrôler `package-lock.json` avec la version de npm d'Expo, sans rien installer : copier `package.json`, `package-lock.json` et `.npmrc` dans un dossier vide, puis `npx npm@10.9.9 ci --dry-run --ignore-scripts`. La version à utiliser figure dans la documentation d'Expo, page « Infrastructure », image `sdk-58`.
6. Relancer tous les tests et le contrôle des types, puis fabriquer d'abord Radiza Essai.

## 10. Registre des versions

| Application | Version | Date | Commit | Fabrication EAS | SHA-256 de l'APK | État |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| Radiza Essai | 0.2.0 (1) | 2026-12-25 | `a908598` | `26368546-db9e-4de9-adf5-18e310d24563` | `58d5680a8e5425590129442a2c4ec39649dbb0640151d0acfdfcd28537de320a` | **ne pas utiliser** : connexion impossible |
| Radiza Essai | 0.2.0 (2) | 2026-12-25 | `f7b560c` | `7e1990d6-7169-426f-81ea-2ce66e4e6f5a` | `d84746997104056baf6b6762ab5dcee5f6ec5c18ce0c301cadf68b59789774bc` | recette en consultation validée le 2026-12-26 ; remplacée par 0.2.0 (3) |
| Radiza Essai | 0.2.0 (3) | 2026-12-26 | `e8df6ed` | `08a762aa-ebea-4efb-a2cc-79771d7c8370` | `b22587cfef72d4eaf8eb4be1bf3fc5abca1535dee44b5b63a4be7549bff12615` | **en cours** : écritures d'essai ouvertes, recette conforme le 2026-12-26 |
| Radiza | 0.2.0 (1) | 2026-12-26 | `a831c92` | `28d85c12-a5a9-4089-9a5f-8497170a1a9b` | `755bfe09eb3e2cc1da59c8349ac08caf0920065041fc28e5e1025c85aebc0db2` | **en cours** : consultation seulement, recette conforme le 2026-12-27 avec réserves |

Empreintes SHA-256 des certificats, à retrouver à chaque nouvelle version :
- Radiza Essai, identique pour les trois : `fa879bcc4a04321ca8e5f02ed0430e09b6fd7c042fbd557ecc494a9a632d7aeb`
- Radiza : `f245d28ad65cb443887f17f918aa3abe67702436ef553ca39c9c0b62db7272e8`

Copies des APK : `D:\radiza-mise-en-production\P6\apk`. Prochains numéros Android : 4 pour Radiza Essai, 2 pour Radiza.

**Adresse directe d'un APK chez Expo** : elle se télécharge sans connexion, même si la page de fabrication en demande une. Ne pas la partager.
