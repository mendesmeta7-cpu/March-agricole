# Radiza Android : notifications sur le téléphone

*Créé le 2026-12-27 (ADR-110), complété le même jour (ADR-111 : essai du son, pastille « Commandes »). Concerne Radiza Essai seulement. Rien n'est prévu ni autorisé pour Radiza (production).*

Ce document dit comment les notifications arrivent sur le téléphone, comment les installer, les essayer, les couper et trouver une panne.

## 1. État au 2026-12-27

| Partie | État |
| :--- | :--- |
| Application : autorisation, enregistrement du téléphone, ouverture de la bonne page | écrite et testée sur l'ordinateur ; **pas encore essayée sur un téléphone** |
| Icône blanche de la barre d'état | prête (`mobile/assets/variants/essai/notification.png`, R-feuille existant) |
| Base : migration 055 | écrite et essayée sur une base locale (36 contrôles sur 36) ; **non appliquée** |
| Serveur : fonction `push-notifications` | écrite et testée avec un réseau imité ; **non déployée** |
| Firebase et clé d'envoi | **à créer par le porteur du projet** |
| Son | trois sons à essayer, préparés pour l'APK ; **aucun choisi, aucun entendu sur un téléphone** (§ 8). Réglage actuel : celui du téléphone |

**Tant que ces étapes ne sont pas faites, l'application fonctionne normalement** : la page des notifications marche, et la proposition « Activer les notifications » n'apparaît pas.

## 2. Ce que l'utilisateur obtient

- Un message dans la barre d'état et sur l'écran, même quand Radiza est en arrière-plan ou fermée.
- Un toucher ouvre directement la page concernée.
- Radiza ouverte : une bannière de l'application à la place du message d'Android, et le compteur se met à jour. Jamais les deux.
- L'autorisation est demandée après une phrase d'explication. Refuser ne bloque rien ; le choix se change dans Mon profil ou dans les réglages d'Android.
- Jusqu'à dix téléphones par compte. Se déconnecter arrête les messages sur ce téléphone.

**La page des notifications reste la référence.** Un message peut arriver en retard ou se perdre : téléphone éteint, sans réseau, économie de batterie. Rien n'est perdu dans Radiza : la page se met à jour au retour du réseau.

### Qui est prévenu, et de quoi

Seulement les notifications que Radiza crée déjà.

| Événement | Destinataire |
| :--- | :--- |
| Nouvelle proposition | Revendeur |
| Campagne ouverte pour l'une de ses demandes | Revendeur |
| Date d'arrivée modifiée | Revendeur |
| Offre fermée aux commandes | Revendeur |
| Commande livrée | Revendeur |
| Nouvelle demande du marché, ou demande ciblée | Société |
| Nouvelle commande (c'est aussi ce qui annonce une proposition acceptée) | Société |
| Proposition refusée par le revendeur | Société, après la migration 054 |

**Aucune notification n'existe aujourd'hui** pour l'annulation d'une commande, son passage en préparation et ses autres changements de statut, ni pour une demande déclinée par une société. Les ajouter est une décision métier, pas un réglage.

Dans l'application, l'onglet « Commandes » du revendeur porte une pastille qui suit aussi ces changements de statut : elle lit l'état des commandes (ADR-111). Elle se voit application ouverte ; elle n'envoie rien au téléphone.

### Ce que montre l'écran verrouillé

Des textes fixes : ni montant, ni nom, ni produit, ni quantité. Exemple : « Nouvelle proposition — Une société a répondu à l'une de vos demandes. » Expo et Google reçoivent ce texte, l'adresse d'envoi du téléphone et des identifiants techniques, rien d'autre.

## 3. Comment cela marche

```
Radiza crée une notification (comme aujourd'hui)
   → la base prévient la fonction « push-notifications » (Supabase)
      → la fonction demande à la base quels téléphones prévenir
         → service d'envoi d'Expo → Google → téléphone
```

| Élément | Fichier |
| :--- | :--- |
| Tables, fonctions et déclencheur | `supabase/pending/20261227000055_notifications_push.sql` (retour arrière à côté) |
| Essai de la migration, base locale seulement | `supabase/tests/notifications_push_055_test.sql` |
| Fonction du serveur et textes de l'écran verrouillé | `supabase/functions/push-notifications/` |
| Application : règles et textes | `mobile/src/domain/push.ts` |
| Application : enregistrement du téléphone | `mobile/src/notifications/` |
| Configuration Android de Radiza Essai | `mobile/config/appVariants.ts` |

**Protections**

- Le serveur choisit le destinataire d'après la notification elle-même. Un utilisateur ne peut pas recevoir les messages d'un autre.
- Un téléphone est lié à la session qui l'a enregistré. Session fermée, mot de passe changé ou compte supprimé : plus aucun envoi.
- Un même message ne part qu'une fois par téléphone.
- Un envoi en échec n'annule jamais une commande ni une demande.
- Aucune clé secrète dans l'application ni dans Git.

## 4. Installer sur Radiza Essai

Faire les étapes dans cet ordre. **Chacune demande l'accord du porteur du projet.** Les libellés des sites peuvent changer légèrement.

### Étape 1 — Firebase (porteur du projet, gratuit)

1. Ouvrir `console.firebase.google.com` avec le compte Google de l'entreprise et créer un projet, par exemple « Radiza Essai ». Google Analytics n'est pas nécessaire.
2. Ajouter une application **Android**. Nom du package, exactement : `cd.synapta.radiza.essai`.
3. Télécharger `google-services.json`. Ne pas suivre les étapes de code proposées ensuite : Expo s'en charge.
4. Paramètres du projet > Comptes de service > **Générer une nouvelle clé privée**. Un second fichier JSON est téléchargé.

| Fichier | Nature | Où le mettre |
| :--- | :--- | :--- |
| `google-services.json` | identifie l'application ; se retrouve dans l'APK | Expo, étape 2 |
| clé du compte de service (`…firebase-adminsdk….json`) | **secrète** : permet d'envoyer des messages | Expo, étape 2 ; une copie dans le fichier chiffré des sauvegardes ; jamais dans le projet, un message ou Git |

### Étape 2 — Expo (porteur du projet)

1. **Clé d'envoi.** Sur `expo.dev`, projet `radiza-mobile` > réglages du projet > Credentials > Android > **`cd.synapta.radiza.essai`** > « FCM V1 service account key » > ajouter la clé du compte de service. **Vérifier l'identifiant affiché** : il doit finir par `.essai`. Ne toucher à rien d'autre, surtout pas au « Keystore ».
2. **Fichier de l'application.** Réglages du projet > Environment variables > ajouter :

| Champ | Valeur |
| :--- | :--- |
| Nom | `GOOGLE_SERVICES_JSON` |
| Type | fichier : `google-services.json` |
| Environnement | `preview` seulement |
| Visibilité | Secret |

   La même chose en commande, depuis `mobile` (adapter le chemin) :

```
eas env:set preview --name GOOGLE_SERVICES_JSON --type file --visibility secret --value <chemin de google-services.json>
```

3. Supprimer ensuite les deux fichiers du dossier de téléchargement.

### Étape 3 — Base de données (sur autorisation écrite)

1. Appliquer la migration 055. La 054 (refus d'une proposition) l'est déjà sur l'essai, depuis le 2026-12-27.
2. La 055 active l'extension `pg_net` de Supabase, qui permet à la base d'appeler une adresse Web.
3. Aucune donnée existante n'est modifiée : deux tables techniques et un déclencheur s'ajoutent.

### Étape 4 — Fonction du serveur (sur autorisation écrite)

Déployer `push-notifications` (`index.ts` et `core.ts`) sur Radiza Essai, **sans vérification de jeton** (`verify_jwt = false`) : l'appelant est la base, reconnue par un secret partagé que la fonction contrôle elle-même.

### Étape 5 — Secret partagé

Le secret est fabriqué dans la base ; il ne passe ni par un message ni par Git.

1. Dans le SQL Editor de **radiza-essai** :

```sql
SELECT vault.create_secret(encode(extensions.gen_random_bytes(32), 'hex'), 'radiza_push_secret',
       'Secret partagé avec la fonction push-notifications');
```

2. Ouvrir Integrations > Vault, afficher `radiza_push_secret` et le copier.
3. Ouvrir Edge Functions > Secrets et ajouter `RADIZA_PUSH_SECRET` avec cette valeur.
4. **Mettre en marche** en dernier :

```sql
SELECT vault.create_secret('https://ptbzpnizrjbsmehwhvby.supabase.co/functions/v1/push-notifications', 'radiza_push_url',
       'Adresse de la fonction push-notifications : la retirer coupe tous les envois');
```

### Étape 6 — Nouvel APK

Les notifications demandent une nouvelle fabrication : **Radiza Essai 0.3.0 (4)**. Suivre `docs/mobile-android-maintenance.md`, § 5 à 7. Le son se choisit ensuite, sur le téléphone (§ 8).

**Faire les étapes 1 et 2 avant de fabriquer.** Sans la variable `GOOGLE_SERVICES_JSON`, l'APK se fabrique quand même et permet l'essai du son, mais il ne propose pas les notifications : il faudrait alors un second APK. Le vérifier avant d'installer, après le contrôle habituel :

```
node D:\radiza-mise-en-production\P6\outils\controle-notifications-apk.mjs <chemin de l'APK>
```

Résultat attendu : « Aucun écart ». L'outil vérifie l'autorisation Android, l'icône, les trois sons, les valeurs Firebase, et l'absence de clé secrète dans l'APK. Essayé sur l'APK 0.2.0 (3), il signale 12 écarts : c'est normal, cet APK date d'avant les notifications.

## 5. Essayer sur le téléphone

Deux comptes d'essai : une société et un revendeur. Un seul téléphone suffit : préparer l'événement avec l'autre compte sur le Web d'essai.

- [ ] **Autorisation** : tableau de bord > « Activer les notifications » > Android pose sa question > « Activées sur ce téléphone » dans Mon profil.
- [ ] **Application en arrière-plan** : créer l'événement avec l'autre compte ; le message arrive, avec la feuille Radiza blanche.
- [ ] **Application fermée** (retirée des applications récentes) : même résultat.
- [ ] **Écran verrouillé** : ni montant, ni nom, ni produit.
- [ ] **Toucher le message** : la bonne page s'ouvre, application ouverte puis fermée.
- [ ] **Application ouverte** : bannière Radiza seule ; le compteur augmente.
- [ ] **Lecture** : ouvrir la notification dans Radiza la retire de la barre d'état.
- [ ] **Son** : celui choisi dans Mon profil (§ 8). **Mode silencieux** : aucun son.
- [ ] **Refus** : bloquer dans les réglages d'Android ; Radiza continue de marcher et propose « Ouvrir les paramètres ».
- [ ] **Déconnexion** : plus aucun message sur ce téléphone.
- [ ] **Autre compte sur le même téléphone** : seuls les messages du nouveau compte arrivent.
- [ ] **Hors connexion** : couper le réseau, créer l'événement, rétablir ; la page des notifications est à jour.

Chaque essai se vérifie aussi dans la base (§ 7).

**« Forcer l'arrêt » dans les réglages d'Android bloque tous les messages** jusqu'à la prochaine ouverture de l'application. C'est une règle d'Android. Certains téléphones ferment aussi les applications pour économiser la batterie : autoriser Radiza Essai à fonctionner en arrière-plan. Un téléphone sans les services Google ne reçoit aucun message.

**Expo Go ne reçoit pas ces messages sur Android.** Il affiche une explication dans Mon profil ; tout le reste s'y essaie normalement.

## 6. Couper ou annuler

| Besoin | Action | Effet |
| :--- | :--- | :--- |
| **Arrêt immédiat** | `DELETE FROM vault.secrets WHERE name = 'radiza_push_url';` ou suppression dans Integrations > Vault | plus aucun envoi ; Radiza et sa page de notifications ne changent pas |
| Remettre en marche | refaire le point 4 de l'étape 5 | les nouvelles notifications repartent ; les anciennes ne sont pas renvoyées |
| Changer le secret | `vault.update_secret(…)`, puis `RADIZA_PUSH_SECRET` | entre les deux, les envois sont refusés, sans autre effet |
| Tout retirer | arrêt immédiat, puis fichier de retour arrière de la 055 | les téléphones devront s'enregistrer de nouveau |

## 7. Trouver une panne

Lectures seules, dans le SQL Editor de **radiza-essai**. Ne jamais copier un jeton (`expo_token`) dans un message.

```sql
-- Téléphones enregistrés
SELECT p.role, d.channel_id, d.created_at, d.last_seen_at
FROM public.push_devices d JOIN public.profiles p ON p.id = d.user_id;

-- Derniers envois
SELECT n.type, x.status, x.error_code, x.created_at, x.updated_at
FROM public.push_deliveries x JOIN public.notifications n ON n.id = x.notification_id
ORDER BY x.created_at DESC LIMIT 20;

-- Dernières réponses de la fonction (conservées quelques heures)
SELECT status_code, error_msg, content, created FROM net._http_response ORDER BY created DESC LIMIT 10;
```

| Constat | Cause probable |
| :--- | :--- |
| Aucun téléphone enregistré | autorisation non donnée, APK sans `GOOGLE_SERVICES_JSON`, ou 055 non appliquée |
| Aucun envoi pour une notification | envois coupés (§ 6), session fermée, ou notification déjà lue |
| Réponse 404 | fonction non déployée, ou mauvaise adresse dans `radiza_push_url` |
| Réponse 401 | le secret de la base et celui de la fonction diffèrent |
| Réponse 503 | `RADIZA_PUSH_SECRET` absent |
| `failed`, `InvalidCredentials` | clé d'envoi absente ou fausse chez Expo (étape 2) |
| `failed`, `MismatchSenderId` | `google-services.json` et clé d'envoi de deux projets Firebase différents |
| `failed`, `DeviceNotRegistered` | application désinstallée ; le téléphone est retiré tout seul |
| `accepted`, mais rien à l'écran | catégorie « Activité Radiza » coupée dans Android, économie de batterie, « Forcer l'arrêt » |

`sent` veut dire reçu par Expo ; `accepted`, remis à Google. Les accusés sont relus toutes les 30 minutes : `sent` reste donc affiché un moment.

## 8. Le son

**Aucun son n'est choisi, et aucun n'a encore été entendu sur un téléphone.** Radiza Essai contiendra trois sons à comparer. Expo Go ne peut pas les jouer : cette recette demande l'APK.

| Choix dans l'application | Fichier | Durée | Catégorie Android |
| :--- | :--- | :--- | :--- |
| Son du téléphone (réglage actuel) | aucun | — | `radiza-activite-1` |
| Likembe : trois notes qui montent | `radiza_1_likembe.wav` | 1,1 s | `radiza-son-likembe-1` |
| Marimba : deux notes de bois | `radiza_2_marimba.wav` | 0,75 s | `radiza-son-marimba-1` |
| Clochette : une note claire | `radiza_3_clochette.wav` | 0,9 s | `radiza-son-clochette-1` |

Ces sons sont calculés par `generer-sons.mjs` (`D:\radiza-mission-mobile-054-055\sons`) : aucun enregistrement repris, aucun droit d'auteur.

### 8.1 Recette sur le téléphone

Elle ne demande ni Firebase, ni migration, ni réseau : le téléphone programme lui-même la notification.

1. Mon profil > « Essai du son » : choisir un son, puis « Écouter dans 5 secondes ». La première fois, accepter la question d'Android.
2. Verrouiller le téléphone. La notification « Essai du son » arrive avec le son choisi.
3. Recommencer avec les autres sons, en laissant deux minutes entre deux essais.

- [ ] Chaque son s'entend, écran verrouillé, puis application ouverte.
- [ ] Il reste clair au volume habituel, et dans un lieu bruyant.
- [ ] Mode silencieux : aucun son. Vibreur : une vibration seule. « Ne pas déranger » : aucun son.
- [ ] Volume des notifications à zéro : aucun son.
- [ ] Application fermée puis rouverte : le son choisi est toujours affiché.
- [ ] Une notification venue de Radiza arrive avec le même son (après les étapes 1 à 5 du § 4).

Le son choisi vaut pour ce téléphone, y compris pour les notifications venues du serveur. Un second APK n'est pas nécessaire pour comparer.

### 8.2 Ce qu'Android impose

| Règle d'Android | Conséquence pour Radiza |
| :--- | :--- |
| Le son et l'importance d'une catégorie sont figés à sa création. Ensuite, seul l'utilisateur les change, dans les réglages | une catégorie par son ; jamais de changement sur une catégorie existante |
| Une catégorie supprimée, puis recréée sous le même nom technique, retrouve ses anciens réglages | un fichier son modifié demande un nouveau nom technique (numéro suivant) |
| Un son doit se trouver dans l'APK | choisir entre les trois : même APK ; en ajouter ou en remplacer un : nouvel APK |
| Une notification envoyée sur une catégorie absente du téléphone ne s'affiche pas | le téléphone crée la catégorie, puis annonce son nom au serveur, qui envoie sur celle-là |
| Les réglages de l'utilisateur l'emportent | l'application les lit et le dit : « Android a coupé le son de cette catégorie » |
| Des notifications rapprochées peuvent être adoucies pendant deux minutes (Android récents) | attendre entre deux essais |
| Désinstaller l'application, ou effacer ses données, remet les catégories à zéro | seul moyen de recommencer depuis le début ; le compte est alors déconnecté |

Les réglages d'Android affichent une catégorie par son déjà essayé : c'est normal.

Sources : [canaux de notification](https://developer.android.com/develop/ui/compose/notifications/channels) et [NotificationManager](https://developer.android.com/reference/android/app/NotificationManager) (Android), [notifications](https://docs.expo.dev/versions/latest/sdk/notifications/) (Expo), [notifications rapprochées](https://androidauthority.com/android-16-notification-cooldown-3501276) (Android Authority).

### 8.3 Une fois le son choisi

Le retenir pour tous les téléphones se fera dans la version suivante, sur décision du porteur du projet :

1. dans `mobile/src/domain/push.ts`, donner à `PUSH_CHANNEL` un nouvel identifiant (`radiza-activite-2`) et le son retenu, puis ranger l'ancien et les trois catégories d'essai dans `RETIRED_PUSH_CHANNELS` ;
2. retirer la carte `SoundTrialCard`, `mobile/src/domain/soundTrial.ts` et les sons non retenus (`mobile/assets/variants/essai/sons`, `mobile/config/appVariants.ts`) ;
3. fabriquer un nouvel APK.

## 9. À savoir pour la production

Rien n'est fait pour Radiza (production). Une ouverture future demanderait une décision séparée, avec : une application Firebase et une clé propres à `cd.synapta.radiza`, la sauvegarde puis la 055 en production, la fonction et son secret, l'ouverture de la configuration et des écritures concernées, un nouvel APK.

Un point à connaître dès maintenant : `expo-notifications` et `expo-network` font partie du code commun. Un futur APK de production contiendrait donc leurs autorisations Android (afficher des notifications, démarrage du téléphone, état du réseau), même sans utiliser les notifications.

Supabase annonce la fin des anciennes clés `anon` et `service_role` pour le début de 2027. La fonction accepte déjà les nouvelles clés. Les applications et le site restent à vérifier avant cette échéance.
