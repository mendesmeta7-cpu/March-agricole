# PRÉPARATION DE G3-1 : ÉCRITURES MOBILES DES DEMANDES ET DES CAMPAGNES
*Memory Bank — Radiza V1 — 2026-12-14 (ADR-102, pilotage § 24.16 ; complété le même jour après la création de l'environnement d'essai : § 6.4, § 6.5, § 7, § 8 ; pilotage § 24.17)*

**Objet** : préparer l'étape G3-1 du plan de G3 (pilotage § 24.15.3) sans l'activer.
* Le verrou mobile reste sur la politique G2 (consultation seulement). Aucune écriture mobile n'est ouverte.
* Rien n'a été modifié en production : ni migration, ni donnée, ni configuration.
* Lectures faites hors du poste : vérifications HTTP anonymes du site déployé ; liste des projets et de l'organisation Supabase (lecture seule) ; documentation officielle de Supabase.

---

## 1. Déploiement du lot E (vérifié)

Le porteur du projet a fait la fusion et le déploiement lui-même. L'agent n'a rien envoyé : il a seulement fait `git fetch` (lecture).

| Contrôle | Résultat |
| :--- | :--- |
| Branche `main` sur GitHub | `10b112f`, fusion de la PR n° 6 par le porteur du projet, le 2026-12-14 à 04:55 (UTC+1). Parents : `6b7988e` (W1) et `c9c197c` (« lot E ») |
| Contenu | L'arbre de la fusion est identique à celui de `c9c197c` : 50 fichiers, 3 660 lignes ajoutées, 341 retirées. Sept migrations rangées de `supabase/pending/` vers `supabase/migrations/`. MP-6 et MP-5 y figurent sous leur forme sans DROP, telle qu'appliquée |
| Pages publiques | `/`, `/login`, `/register`, `/privacy`, `/terms`, `/forgot-password` : 200 |
| Liens d'Auth | `/auth/confirm`, avec ou sans `type=signup` : redirection 307 vers `/login?error=invalid_link`, avec `Referrer-Policy: no-referrer` (A-1 toujours corrigée).<br>`/auth/callback` : 307 vers `/login?error=invalid_link` ; `/onboarding` : 307 vers `/login` |
| Espaces protégés | `/dashboard/reseller`, demandes, commandes, `/company` et ses pages, `/admin` : 200 avec `NEXT_REDIRECT` vers `/login`. Redirection côté client : **S-06 reste ouvert**, comme après W1 |
| Divers | Page inconnue : 404. En-têtes de sécurité présents sur chaque réponse. Aucune erreur du serveur. 12 des 13 fichiers JavaScript de W1 inchangés, ce qui est attendu : le lot E ne change que du code serveur |
| Vercel | « tout marche bien » (porteur du projet) |
| Demandes en ligne | Non essayées : aucune donnée créée. La recette de W2 reste prévue au premier usage réel (R-1), journaux lus sur autorisation |

Résultats bruts : `D:\radiza-controle-lotE\resultats\2026-12-14_http-production-lotE.json`. Ils sont comparés à la référence de W1 (`D:\radiza-controle-w1\resultats\`).

Observation : le commit `c9c197c` contient un fichier vide, `mobile/Nouveau document texte.txt` (0 octet). Il est sans effet, à retirer lors d'un prochain commit si vous le souhaitez.

---

## 2. Fonctions utilisées par G3-1 : signatures, droits, contrôles

Sources :
* signatures et droits : relevé de production en lecture seule du 2026-12-14 (`tests/fixtures/rpc-signatures-production.json`) ;
* corps des fonctions : dernière définition dans `supabase/migrations/` ;
* comportement : batterie `g3_1_ecritures_mobile_test.sql` (§ 4).

Chaque fonction de ce tableau est exécutable par `authenticated` et jamais par `anon`. Elle existe en une seule version.

| Écriture du mobile | Canal | Sécurité | Contrôles en base (vérifiés au banc) |
| :--- | :--- | :--- | :--- |
| Demande générale | `create_general_demand(p_product_id, p_quantity, p_unit, p_country_id, p_province_id, p_city, p_target_period_start, p_target_period_end, p_notes)` (MP-3a) | `SECURITY DEFINER`, `search_path` vide | Revendeur ou acheteur seulement : la société et l'administration sont refusées.<br>Produit actif et visible, quantité positive, province obligatoire, période cohérente.<br>Notification des sociétés dans la même transaction |
| Modifier une demande | `update_demand(p_demand_id, …)`, mêmes champs | idem | Auteur seulement, demande générale et active seulement. Un autre revendeur reçoit le même message que pour une demande introuvable |
| Demande sur production | `create_production_demand(p_production_id, p_quantity, p_province_id, p_city, p_notes)` | idem | Production publique, en culture ou récoltée.<br>Pays lu sur la société (BR-DEM-05), province obligatoire.<br>Société notifiée |
| Annuler une demande | `cancel_demand(p_demand_id)` | idem | Auteur seulement, demande active ; une seconde annulation est sans effet |
| Créer une campagne | `create_campaign_with_destinations(p_production_id, p_fields, p_province_ids, p_destinations)` (MP-4) | `SECURITY INVOKER`, `search_path` vide | Politiques de la société, déclencheurs des campagnes, MP-5.<br>Revendeurs notifiés dans la transaction si la campagne est ouverte d'emblée. Le mobile ne fait alors pas de second appel |
| Changer le statut | `UPDATE campaigns SET status = … WHERE id = … AND company_id = …` | Politique `campaigns_manage` (membre de la société ou administration) | `guard_campaign_business_rules` (`SECURITY DEFINER`, `search_path` vide) : appartenance, A12 (annulée), ADR-047 (retour au statut d'origine), D2 (production récoltée), D5/D6 (dates), A3 (volume), journal de réouverture.<br>Une autre société, un revendeur ou un visiteur ne modifient **aucune ligne**, même avec une requête forgée |
| Notifier l'ouverture | `notify_resellers_on_campaign_opened(p_campaign_id)` | `SECURITY DEFINER`, `search_path = public, pg_temp` | Membre ou créateur de la société, ou administration. Sans effet si la campagne n'est pas ouverte.<br>Destinataires : revendeurs ayant une demande active sur la production **et** une province desservie. Une seule fois par revendeur et par campagne |
| Rouvrir | `reopen_campaign(p_campaign_id, p_new_end_date, p_destination_deadlines)` (032) | `SECURITY INVOKER`, `search_path` vide | Membre ou créateur de la société ; l'administration est refusée (ADR-047).<br>Campagne non annulée et pas déjà ouverte ; dates limites au moins égales à aujourd'hui ; 200 destinations au plus.<br>Rouvre au statut d'origine ; le résultat doit être effectivement ouvert |
| Reporter une arrivée | `update_destination_arrival_date(p_destination_id, p_new_arrival_date, p_new_order_deadline)` (030) | `SECURITY DEFINER`, `search_path = public, pg_temp` | Membre ou créateur de la société, ou administration.<br>Ancienne date gardée ; commandes en cours mises à jour ; leurs revendeurs notifiés ; journal |

Rien d'autre n'est ouvert par G3-1. Les droits relus confirment l'état de production :
* `demands` : ni INSERT ni UPDATE pour `anon` et `authenticated` (MP-3b) ;
* RLS active sur `campaigns`, `campaign_destinations`, `campaign_delivery_zones`, `demands`, `orders` et `notifications`.

**Constats, sans correction** :
1. `notify_resellers_on_campaign_opened` et `update_destination_arrival_date` gardent `search_path = public, pg_temp` au lieu d'un `search_path` vide. Point déjà connu de la revue R-2 (`docs/security-search-path-review.md`), à clore dans la revue `SECURITY DEFINER` (G5).
2. `update_destination_arrival_date` renvoie « Destination introuvable » ou « Action non autorisee » (sans accent). Ces messages sont distincts, et le mobile affiche un message P0001 tel quel. Une autre société ne les voit que par une requête forgée : le parcours normal n'y mène pas. Aucune correction proposée sans décision.
3. Une fois G3-1 activée, le texte du refus du verrou deviendra inexact : « … la première connexion est ouverte en consultation seulement … » (`READ_ONLY_MESSAGE`). Les commandes, propositions et autres écritures resteront refusées avec ce texte. Le nouveau texte est à décider avec l'activation (D-G3-2).
4. Le texte « modification de campagne : migration MP-5 non appliquée » reste à remplacer à l'étape G3-2 (déjà noté au § 24.15.2).

---

## 3. Déverrouillage préparé, non activé

Fichier : `mobile/src/services/supabase/writeGate.ts`.

| Élément | État |
| :--- | :--- |
| `G2_WRITE_POLICY` | Politique G2, figée : aucune écriture ouverte. Elle reprend à l'identique l'ancienne valeur de `MOBILE_WRITE_POLICY` |
| `MOBILE_WRITE_POLICY` | **`= G2_WRITE_POLICY`** : c'est la politique remise à l'amorçage (`bootstrap.ts`, inchangé) |
| `G3_1_WRITE_POLICY` | Préparée, figée, référencée nulle part ailleurs (un test le vérifie).<br>Fonctions : `create_general_demand`, `update_demand`, `create_production_demand`, `cancel_demand`, `create_campaign_with_destinations`, `notify_resellers_on_campaign_opened`, `reopen_campaign`, `update_destination_arrival_date`.<br>Table : `campaigns`, `update` seulement. Auth : rien |
| `updateColumns` (nouveau, facultatif) | Limite un `update` ouvert à certaines colonnes : G3-1 n'ouvre que `campaigns.status`. Une mise à jour qui transmet une autre colonne, une valeur vide ou non objet est refusée sur le téléphone, avant tout envoi. Sans effet sur G2, qui n'ouvre aucune table |

Restent fermés sous G3-1 :
* modification de campagne (G3-2) ;
* commandes, annulations, livraison, propositions, notifications lues, profils (G3-3) ;
* onboarding, création de compte et e-mail de réinitialisation.

**Activation** (sur votre accord explicite seulement) : une ligne dans `writeGate.ts`, `export const MOBILE_WRITE_POLICY: WritePolicy = G3_1_WRITE_POLICY;`, et la mise à jour des deux tests qui fixent la politique en vigueur. À décider en même temps : le nouveau texte du refus (constat 3).

**Retour à G2** : la ligne inverse (`= G2_WRITE_POLICY`).
* Sur Expo Go, le rechargement de l'application suffit : il est immédiat. Aucune migration n'est en jeu.
* Les écritures déjà faites restent en base : ce sont des données valides, passées par les contrôles de la base. Le retour arrête seulement les nouvelles.
* Pour une version publiée (G5), il faudrait une nouvelle version ou une mise à jour à distance. Ce point est à traiter avant la publication.

Le test « retour à G2 » rejoue les huit parcours de G3-1 avec la politique G2 : tous sont refusés, rien n'est envoyé.

---

## 4. Tests

### 4.1 Tests unitaires (poste)

Nouveau fichier `mobile/tests/supabase-verrou-g3-1.test.mjs`, 7 tests :

| Test | Ce qu'il prouve |
| :--- | :--- |
| En vigueur : G2 | `MOBILE_WRITE_POLICY` est `G2_WRITE_POLICY`. G3-1 n'est référencée qu'à sa définition. `bootstrap.ts` est inchangé |
| Liste figée | Exactement 8 fonctions, `campaigns` en `update` du seul `status`, aucune opération Auth. Politique figée ; aucune fonction de lecture n'y figure |
| Production | Chaque fonction est appelée par `demands.ts` ou `companyCampaigns.ts`.<br>Elle figure au relevé de production, exécutable par `authenticated` et jamais par `anon`.<br>`update_campaign_with_destinations` n'est pas ouverte. Le seul `update` de `companyCampaigns.ts` est `{ status }` |
| Verrou G3-1 | `update({ status })` passe. Sont refusés sans réseau :<br>- autre colonne, valeur vide ou `null` ;<br>- `insert`, `upsert` et `delete` sur `campaigns` ;<br>- toute écriture sur `demands`, `campaign_destinations`, `notifications`, `demand_responses` et `profiles` ;<br>- `update_campaign_with_destinations`, `create_order_with_reservation`, `notify_company_on_demand_received`, `complete_user_onboarding` et toute fonction inconnue ;<br>- création de compte et e-mail |
| Services sous G3-1 | Les huit parcours aboutissent ; exactement dix envois, dans l'ordre attendu ; arguments vérifiés.<br>Une création ouverte d'emblée ne fait pas de second appel de notification |
| Fermés sous G3-1 | Commandes, annulations, livraison, proposition, refus, notifications lues, profils, inscription et mot de passe oublié : refusés avec le message du verrou ; modification de campagne non branchée. Aucun envoi |
| Retour à G2 | Les mêmes huit parcours sont tous refusés ; aucun envoi |

| Suite | Avant | Après |
| :--- | :---: | :---: |
| Mobile (`mobile/tests/*.test.mjs`) | 360 / 360 | **367 / 367** |
| Web (`tests/unit/*.test.ts`) | 203 / 203 | **203 / 203** |
| `tsc --noEmit`, Web et mobile | 0 / 0 | **0 / 0** |

### 4.2 Tests de sécurité en base : batterie G3-1

Nouveau fichier `supabase/tests/g3_1_ecritures_mobile_test.sql`, 39 contrôles, à jouer sur une base locale seulement.
* Il rejoue les écritures de G3-1 avec les arguments exacts du mobile, en notation nommée comme PostgREST.
* Identités : visiteur, revendeur R1 (province desservie), revendeur R2 (non desservie), société A, société B et administration.
* Les lignes d'essai portent les identifiants `00000000-0411-…` et sont toutes annulées par le `ROLLBACK` final.

Couverture :
* **refus** : visiteur (aucune ligne ou 42501, et 42501 sur les trois fonctions) ; revendeur et société B (0 ligne, y compris par requête forgée ; notification, réouverture et report refusés) ; administration (réouverture refusée) ; R2 (annulation de la demande de R1 refusée) ; société A (demande refusée) ;
* **règles** : A12, ADR-047, D2 et seconde réouverture refusées avec les messages exacts des migrations ;
* **effets** :
  * notification d'ouverture : R1 une fois, R2 jamais, deux appels sans doublon ;
  * réouverture au statut d'origine, une ligne de journal ;
  * report : ancienne date gardée, commande mise à jour, R1 notifié ;
  * demandes du mobile : valeur par défaut, modification, annulation, société ciblée notifiée ;
* **droits relus** : 8 fonctions, RLS de 6 tables, `demands` fermée en écriture directe.

### 4.3 Banc local, image de la production

Script `D:\radiza-mission-a\banc-g3-1.ps1`, exécuté le 2026-12-14. Il utilise une instance PostgreSQL 17 jetable, sans aucune connexion à Supabase ; le banc est détruit à la fin. Sorties dans `D:\radiza-mission-a\sorties-g3-1\`.

| Contrôle | Résultat |
| :--- | :--- |
| Base reconstruite depuis les 44 migrations du dépôt | 35 s |
| Relecture du schéma comparée à l'état de la production après MP-3b (20 objets : fonctions, droits, politiques, déclencheurs) | **0 écart** |
| `g3_1_ecritures_mobile_test.sql` | **39 / 39** |
| Batteries existantes, à l'état final | MP-3a 34/34, MP-4 37/37, MP-3b 8/8, MP-5 12/12, MP-2 16/16, 038 19/19, MP-6 9/9, OBS-4 14/14, `mission_b_lectures` 90/90, onboarding 9/9 ; 030, 032, 035 et dépôts : ✅ |
| Contre-essai : batterie rejouée avec une faille simulée (politique `UPDATE` permissive sur `campaigns`, `EXECUTE` de `reopen_campaign` donné au visiteur), annulée par son `ROLLBACK` | Échecs exactement sur **03, 05, 09 et 37** : la batterie détecte ces trous. Faille absente après le contre-essai |
| Anomalies | **0** |

Une première exécution attendait les échecs 03, 05 et 09 seulement. Le contrôle 37, qui relit les droits, a aussi détecté le droit donné au visiteur : c'était le comportement voulu. L'attendu du lanceur a été corrigé, puis le banc relancé (0 anomalie).

### 4.4 Banc sur une copie restaurée (préparé, non exécuté)

Script `D:\radiza-mission-a\banc-g3-1-copie-restauree.ps1`. Il rejoue les mêmes batteries sur les vraies données d'essai de la production, jamais sur Supabase. Étapes :
1. kit B : B1 (instance sur `S:`), puis B2 (restauration de `R:\sauvegardes-radiza\2026-12-14_022501Z`, prise après MP-4 et avant MP-3b). Code 0 exigé ;
2. historique de la copie relu : 43 lignes, MP-3b absente ;
3. MP-3b appliquée **sur la copie**, avec le fichier du dépôt, puis sa ligne d'historique (script de la phase 3) : 44 lignes, comme en production ;
4. relecture du schéma comparée à l'état après MP-3b ;
5. batteries G3-1, MP-3a, MP-4 et MP-3b ;
6. B4 `-Arreter` : la copie reste sur `S:` ; aucune destruction sans votre décision.

Les sorties brutes, qui peuvent citer des données, restent sur `S:`. Seul le bilan (noms, nombres, verdicts) va sur D:.

**Préalables** :
* votre autorisation (D-02) ;
* `R:` ouvert ;
* un volume `S:` dédié et neuf (procédure du kit) ;
* Expo arrêté.

Le banc de l'image (§ 4.3) suffit à prouver les droits et les règles. La copie ajoute la preuve sur les données réelles d'essai.

---

## 5. Recette sur téléphone (Expo Go), dans l'environnement d'essai

Les scénarios supposent :
* l'environnement d'essai séparé (§ 6), avec ses comptes, créés par les parcours de l'application ;
* G3-1 activée **sur ce seul environnement**, sur votre accord.

Expo Go est conservé.

**Comptes d'essai** (créés dans le projet d'essai, jamais en production) :

| Compte | Préparation, par les parcours de l'application |
| :--- | :--- |
| Société A | Via le Web local pointé vers le projet d'essai : un produit, une production récoltée, une production en culture |
| Société B | Une production récoltée |
| Revendeur R1 | Province desservie par les campagnes de A |
| Revendeur R2 | Province non desservie |

Le mobile ne crée ni produit ni production. Une commande nécessaire à un report de date se passe sur le Web local : les commandes relèvent de G3-3.

| N° | Compte | Parcours | Attendu |
| :---: | :--- | :--- | :--- |
| T-1 | R1 | Créer une demande générale | Message de succès ; demande visible dans « Mes demandes ». Les sociétés concernées sont notifiées (Web local) |
| T-2 | R1 | Modifier cette demande (quantité, province) | Message de succès ; valeurs à jour |
| T-3 | R1 | Annuler, puis appuyer une seconde fois | Annulée ; second appui sans erreur |
| T-4 | R1 | Demande sur la production récoltée de A | Succès ; A notifiée |
| T-5 | R1 | Demande sur une production non ouverte aux demandes | Refus, avec le message de la fonction |
| T-6 | A | Créer une campagne en brouillon (destinations, dépôts) | « Campagne enregistrée comme brouillon. » |
| T-7 | A | Ouvrir la campagne | Ouverte. R1 est notifié s'il a une demande active sur la production ; R2 ne l'est pas |
| T-8 | A | Suspendre, réactiver, clôturer | Chaque changement est confirmé ; la liste et la fiche sont à jour |
| T-9 | A | Rouvrir la campagne clôturée | Elle revient à son statut d'origine (message selon le statut) |
| T-10 | A | Reporter la date d'arrivée d'une destination qui a une commande (passée sur le Web local) | Succès ; le revendeur de la commande est notifié |
| T-11 | A | Créer une campagne ouverte d'emblée | R1 notifié une seule fois |
| T-12 | A | Ouvrir une campagne sur la production en culture | Refus D2 (production récoltée exigée) |
| T-13 | B | Chercher les brouillons de A | Invisibles ; aucune action possible |
| T-14 | R1 et A | Commander, proposer, refuser une demande, marquer une notification comme lue, modifier un profil | Refus du verrou (G3-3 non ouverte) ; rien n'est envoyé |
| T-15 | — | Retour à G2 (ligne rétablie), puis rechargement | T-1, T-6 et T-7 sont refusés par le verrou |

Pour chaque scénario, noter le résultat et toute anomalie. En cas d'écart : arrêt et rapport, sans correction non autorisée. Les journaux du projet d'essai peuvent être lus sans risque pour la production : à autoriser avec l'environnement.

---

## 6. Environnement d'essai séparé (R-3) : prérequis exacts

### 6.1 Faits relevés le 2026-12-14

Lecture seule par le connecteur : liste des projets, de l'organisation, et documentation officielle.
* Une organisation, en **offre gratuite**.
* **Deux projets actifs** :
  * `Marché agricole` (production), région `eu-central-1`, PostgreSQL 17.6 ;
  * l'autre projet de l'organisation, hors Radiza, région `eu-north-1`.
* Règle de l'offre gratuite (documentation Supabase, *About billing* et *Billing FAQ*) :
  * deux projets gratuits **actifs** au plus, comptés sur toutes les organisations dont vous êtes propriétaire ou administrateur ;
  * un projet en pause ne compte pas ;
  * un projet gratuit inactif 7 jours est mis en pause ; il se restaure pendant 90 jours ;
  * une pause n'est pas facturée.
* **Conséquence : aucune place gratuite n'est libre aujourd'hui.**
* Offres payantes (même documentation) :
  * Pro : 25 $ par mois et par organisation ;
  * chaque projet : environ 10 $ par mois (instance Micro) ;
  * 10 $ de crédit de calcul par organisation payante ;
  * plafond de dépenses actif par défaut ; carte bancaire exigée ; taxes possibles selon l'adresse de facturation.
* Les branches Supabase exigent une offre payante.
* Une pile Supabase locale (Docker) reste impossible sur ce poste : 3,9 Go de mémoire, pas de WSL.

### 6.2 Options

| Option | Coût | Effet | Avis |
| :--- | :---: | :--- | :--- |
| **A.** Mettre en pause l'autre projet, puis créer `radiza-essai` en offre gratuite | **0 $** | L'autre projet est arrêté pendant la pause, puis restaurable pendant 90 jours.<br>Pour le relancer, il faudra d'abord mettre en pause ou supprimer le projet d'essai | **Recommandée si l'autre projet peut s'arrêter** : vous seul pouvez en juger |
| **B.** Nouvelle organisation Pro ne contenant que `radiza-essai` | **≈ 25 $ par mois**, plus taxes (le crédit de 10 $ couvre l'instance Micro) | La production reste en offre gratuite et inchangée. Le projet d'essai n'est jamais mis en pause | Recommandée si l'option A est impossible |
| C. Passer l'organisation actuelle en Pro (trois projets) | ≈ 45 $ par mois | Change la facturation et le comportement de la production (pas de pause, sauvegardes) : décision plus large | Non recommandée pour ce seul besoin |
| D. Branches Supabase | Offre Pro, plus le temps de calcul | Mise en place plus lourde | Non recommandée maintenant |
| E. Pile locale sur une machine distante (Codespaces…) | Quota gratuit possible | Le téléphone devrait joindre une pile aux clés par défaut, exposée par un tunnel public | Non recommandée |

### 6.3 Prérequis exacts

| N° | Prérequis | Qui | Détail |
| :---: | :--- | :--- | :--- |
| P-1 | Choix A ou B (D-G3-1 / R-3) | Vous | A : confirmer que l'autre projet peut être mis en pause. B : carte bancaire, plafond de dépenses gardé actif |
| P-2 | Création du projet `radiza-essai` | Vous, dans la console, ou l'agent par le connecteur sur autorisation expresse (coût confirmé avant) | Région `eu-central-1`, comme la production. Mot de passe de la base fort, gardé dans un gestionnaire de mots de passe : jamais dans le dépôt ni dans la conversation |
| P-3 | Schéma : les 44 migrations du dépôt, dans l'ordre | À décider : vous, dans le SQL Editor du projet d'**essai**, ou l'agent par `execute_sql` **sur ce seul projet** | Pré-script avant la 014 (`DROP POLICY IF EXISTS "products_admin_manage" ON public.products;`). La 026 et la 027 contiennent leurs propres `BEGIN` / `COMMIT`. La 033 crée `pg_cron` et la tâche de clôture (inactive) : l'activer ou non dans l'essai est à décider (elle est active en production). La 036 n'est pas appliquée, comme en production. Lignes d'historique inscrites comme en production. `apply_migration`, `db push` et `migration repair` restent exclus, sauf décision contraire |
| P-4 | Preuve d'identité avec la production | L'agent, sur autorisation | Relevé du kit C sur le projet d'essai (lecture seule), comparé au relevé de la production. Écarts attendus : données, réglages de la plateforme déjà connus, table `_backup_profiles_pre_auth4` absente, état de la tâche planifiée |
| P-5 | Réglages Auth du projet d'essai | Vous, dans la console | Site URL `http://localhost:3000`, URL de redirection `/auth/callback` et `/auth/confirm`.<br>Le service d'e-mail par défaut n'écrit qu'aux membres de l'équipe : soit vous désactivez la confirmation d'e-mail **sur le projet d'essai seulement**, soit vous utilisez des adresses de l'équipe.<br>Politique de mot de passe identique à la production |
| P-6 | Comptes et données d'essai | Vous, par les parcours de l'application, dans le projet d'essai | Les quatre comptes du § 5, puis produits, productions et commande d'essai sur le Web local (Règles 1 et 2 : rien par script, rien en production) |
| P-7 | Web local branché sur l'essai | Vous | Fichier `.env.development.local` à la racine (prioritaire sur `.env.local` pour `next dev`, ignoré par Git) : URL et clé **publique** du projet d'essai, `NEXT_PUBLIC_APP_URL=http://localhost:3000`. Le `.env.local` du Web n'est pas touché ; le Web déployé reste sur la production |
| P-8 | Mobile branché sur l'essai | Vous | Fichier `mobile/.env.development.local` : `EXPO_PUBLIC_SUPABASE_URL` et `EXPO_PUBLIC_SUPABASE_ANON_KEY` (clé publique) du projet d'essai.<br>Expo le lit avant `mobile/.env.local` : ordre vérifié dans `@expo/env` installé. Il est ignoré par Git (`.env*.local`).<br>Contrôle au démarrage : la ligne « env: load … » d'Expo doit le citer.<br>Retour à la production : supprimer ce fichier. Le mobile refuse déjà toute clé secrète |
| P-9 | Activation de G3-1 sur l'essai seulement | Vous | Une ligne, `MOBILE_WRITE_POLICY = G3_1_WRITE_POLICY`, gardée **hors commit** tant que G3 n'est pas décidée pour la production. Elle est rétablie après la séance |
| P-10 | Règles du connecteur pour le projet d'essai | Vous | Proposition : chaque appel nomme la référence du projet d'essai ; lectures libres ; écritures (schéma, données) autorisées par séance. Les règles de la production restent inchangées |
| P-11 | Poste | — | Le Web local et Expo ensemble chargent un poste de 3,9 Go : préparer d'abord les comptes sur le Web local, l'arrêter, puis lancer Expo |
| P-12 | Fin de séance | Vous | Mettre le projet d'essai en pause (option A : avant de relancer l'autre projet), supprimer `mobile/.env.development.local` et `.env.development.local` |

**Ce qu'il ne faut pas faire** : restaurer la sauvegarde de production dans le projet d'essai. Elle copierait les comptes et leurs adresses. Les essais sur données réelles restent sur la copie locale chiffrée (§ 4.4).

### 6.4 Environnement créé (option A, 2026-12-14)

Détail : pilotage § 24.17 ; ADR-102 (suite).

* CHARIS MINISTRIES est en pause. `radiza-essai` est créé : référence `ptbzpnizrjbsmehwhvby`, `eu-central-1`, PostgreSQL 17.12, offre gratuite, 0 $.
* 44 migrations appliquées par `psql` depuis le poste, de 11:32:08 à 11:38:45 UTC : 44 / 44, historique de 44 lignes, 0 compte.
  * Connexion par le pooler en mode session : le poste n'a pas d'IPv6.
* Empreinte identique à la production, hors écarts connus n° 2, 3 et 4 et tâche de clôture inactive.
* Contrôles G3-1 rejoués sur l'essai : 39 / 39, sans donnée résiduelle (§ 6.5).
* Web local et mobile (Expo Go) branchés sur l'essai par les deux fichiers `.env.development.local`.

| N° | État au 2026-12-14 |
| :---: | :--- |
| P-1 | **Fait** : option A ; pause de CHARIS MINISTRIES confirmée par vous |
| P-2 | **Fait** par l'agent, par le connecteur, sur autorisation. Mot de passe de la base réinitialisé et saisi par vous seulement |
| P-3 | **Fait**, méthode A : `psql`, une transaction par migration, ligne d'historique comme en production.<br>Pré-script de la 014 ; 036 non appliquée ; tâche de clôture laissée inactive (décision) |
| P-4 | **Fait**, par une empreinte de catalogue (15 catégories, droits compris) et des signatures, et non par le relevé complet du kit C. Les réglages Auth et API ne sont pas couverts.<br>Identique hors écarts connus |
| P-5 | **À faire par vous.** Lecture anonyme : e-mail actif, Google non configuré, inscriptions ouvertes, confirmation d'e-mail **active** |
| P-6 | **Non fait**, sur instruction |
| P-7 | **Fait** par l'agent, sur autorisation : `.env.development.local` ; Cloudinary neutralisé.<br>`next dev` vise l'essai, `next build` la production |
| P-8 | **Fait** par l'agent, sur autorisation : `mobile/.env.development.local`, avec `EXPO_PUBLIC_WEB_URL` vide.<br>Cible vérifiée avec le chargeur d'Expo et le lecteur de configuration du mobile. Ligne « env: load » à contrôler au prochain démarrage |
| P-9 | **Non fait** : G3-1 non activée, même sur l'essai |
| P-10 | **À décider.** Pratique suivie : référence de l'essai nommée à chaque appel ; écritures par script, sur autorisation |
| P-11 | Inchangé |
| P-12 | À appliquer en fin de séance. Tant que les deux fichiers existent, `next dev` et Expo Go visent l'essai |

### 6.5 Contrôles de sécurité rejoués sur l'essai

* Batterie du § 4.2, inchangée (SHA-256 `7472f4b6…`), lancée par `D:\radiza-mission-a\essai\controles-g3-1-essai.ps1` : **39 / 39**, code 0, aucune erreur.
* Avant = après : 0 compte, 0 fichier, 0 ligne métier ; 108 lignes de référence venues des migrations.
* Aucune anomalie. Même résultat qu'au banc local (§ 4.3).
* Security Advisor : essai 1 erreur, 38 avertissements, 0 information ; production 1 / 41 / 1.
  * Les écarts viennent d'objets propres à la production : `rls_auto_enable`, table de sauvegarde, réglage Auth.
  * Causes prouvées et hypothèses : pilotage § 24.17.4.

---

## 7. Points bloquants et autorisations nécessaires

Aucun blocage technique : G3-1 est prête à être activée. Restent des décisions :

| N° | Décision ou autorisation | Pour |
| :---: | :--- | :--- |
| 1 | D-G3-1 (R-3) : option A ou B ; si A, la pause de l'autre projet | Environnement d'essai |
| 2 | Création de `radiza-essai` (par vous, ou par l'agent sur autorisation) et méthode d'application des 44 migrations (P-3) ; règles du connecteur (P-10) ; activation ou non de la tâche de clôture | Environnement d'essai |
| 3 | Facultatif : banc sur copie restaurée (R: et un S: neuf ouverts, autorisation D-02) | Preuve sur données réelles d'essai |
| 4 | R-1 : recette de W2 au premier usage réel, et autorisation de lire les journaux (environ 24 h de conservation) | Décision G3 |
| 5 | R-2 : décision G3 | Activation en production |
| 6 | D-G3-2 : activation de G3-1 (environnement d'essai, puis production) et nouveau texte du refus du verrou | Étape G3-1 |
| 7 | Commit des changements locaux de cette préparation, par vous comme pour le lot E, sans ligne `Co-Authored-By` | Conservation dans le dépôt |

**État au 2026-12-14, après l'option A** (pilotage § 24.17) :

| N° | État |
| :---: | :--- |
| 1 | **Rendue** : option A, pause de CHARIS MINISTRIES |
| 2 | **Rendue et faite** : `radiza-essai` créé par l'agent ; méthode A ; tâche de clôture inactive. Reste : règles du connecteur (P-10) |
| 3 | Inchangé (facultatif) |
| 4 | Inchangé |
| 5 | Inchangé |
| 6 | Inchangé : G3-1 non activée, même sur l'essai |
| 7 | Inchangé. Les ajouts de documentation de cette suite attendent aussi votre commit |

Nouveaux points :
* P-5 : réglages Auth de l'essai, par vous ;
* création des quatre comptes d'essai (P-6), après votre accord ;
* facultatif : relecture en lecture seule du Security Advisor de la production (hypothèses H-1 et H-3 du pilotage § 24.17.4) ;
* fin de séance (P-12) et reprise éventuelle de CHARIS MINISTRIES : mettre d'abord `radiza-essai` en pause.

---

## 8. Prochaines étapes

1. Vous : réglages Auth de `radiza-essai` (P-5).
2. Sur votre accord : les quatre comptes d'essai.
   * Créés par vous, par les parcours du Web local branché sur l'essai.
   * Puis leurs produits, leurs productions et la commande d'essai (P-6).
   * Web local arrêté avant de lancer Expo (P-11).
3. Sur votre accord (D-G3-2) : activation de G3-1 sur l'essai seulement, ligne gardée hors commit (P-9).
4. Recette T-1 à T-15 sur Expo Go ; arrêt et rapport au moindre écart.
5. Retour à G2 (T-15), puis fin de séance (P-12).
6. Ensuite : R-1, R-2 et la décision d'activation pour la production.

**Préparation de la recette (2026-12-14)** : fiche `D:\radiza-mission-a\essai\fiche-recette-g3-1-essai.md`.
* Activation proposée, à confirmer : temporaire, dans `bootstrap.ts` et non dans `writeGate.ts`, seulement si l'application vise `radiza-essai`.
* T-5 en deux temps : T-5a, bouton de demande absent sur une production planifiée ; T-5b, facultatif, refus de la fonction.
* Security Advisor de la production relu en lecture seule : H-1 et H-3 confirmées, H-2 ouverte (pilotage § 24.17.8).
* `radiza-essai` est conservé pour les développements futurs.

---

## 9. Recette du 2026-12-15 et procédure renforcée de retour à G2

Détail complet : pilotage § 24.18 ; ADR-102 (suite du 2026-12-15). Rapport hors dépôt : `D:\radiza-mission-a\essai\sorties\rapport-recette-g3-1-2026-12-15.md`.

### 9.1 Résultat de la recette (`radiza-essai` seulement)

| N° | Résultat |
| :--- | :--- |
| T-1 à T-4 | Conformes |
| T-5a | Conforme : pas de bouton de demande sur une production planifiée |
| T-5b | **Reporté** : le Web local et Expo ne pouvaient pas tourner ensemble dans de bonnes conditions (environ 0,5 Go de mémoire libre) |
| T-6 à T-14 | Conformes |
| T-15 | **Non conforme aux deux premières tentatives**, avec des écritures d'essai non prévues ; **conforme à la troisième** (§ 9.2) |

* Les quatre comptes ont été créés par le porteur du projet, par les parcours du Web local branché sur l'essai. Le refus des inscriptions revendeurs du 14/12 venait du quota d'e-mails de la plateforme (429, 2 e-mails par heure avec « Confirm email ») : ni règle métier, ni défaut.
* Écarts aux valeurs du § 5 : T-6 et T-11 à 2 t, pour rester sous le volume de la production ; T-15 avec d'autres tentatives que T-1, T-6 et T-7 (§ 9.2).
* G3-1 a été activée temporairement dans `bootstrap.ts`, limitée à l'URL de l'essai, et jamais dans `writeGate.ts`. Elle n'a jamais été commitée et n'est pas activée en production.

### 9.2 Ce qui s'est passé à T-15

Le fichier a été restauré à l'identique à 16:30:32 UTC, mais **le retour à G2 n'a pas fonctionné dès la première tentative** : le téléphone a continué d'exécuter le code chargé sous G3-1.

| Tentative | Préparation | Résultat | Écritures acceptées sur l'essai |
| :---: | :--- | :--- | :--- |
| 1 | Rechargement par la touche `r` d'Expo demandé, non confirmé | Non conforme | Demande générale de R1 (16:36:26 UTC) ; brouillon de 1 t sur Maïs frais (16:39:55) ; suspension d'ESSAI C-T11 (16:40:15) ; une notification à A |
| 2 | Expo arrêté et relancé avec `--clear` (17:05:42 UTC) ; Expo Go balayé hors des récentes | Non conforme ; arrêt au premier succès | Demande générale de R1 (17:08:49) ; une notification à A |
| 3 | Arrêt forcé d'Expo Go par les paramètres d'Android | Conforme : trois refus du verrou | Aucune |

* Cause la plus probable : le téléphone n'avait pas rechargé le JavaScript. Les services, donc le verrou, sont construits une seule fois, au chargement (`mobile/src/services/index.ts`). Les fichiers et le bundle servi par Metro étaient bien en G2.
* Troisième tentative : demande générale (R1), report de la date d'arrivée de C-T10 au 22/12 (A) et réactivation d'ESSAI C-T11 (A), tous refusés par le verrou. Aucune requête d'écriture depuis 17:09 UTC ; base inchangée.
* Vérifications finales : Expo arrêté ; tests du verrou 18 / 18 ; `bootstrap.ts` identique à l'original (`1dc1a2f6…`) ; `writeGate.ts` en G2 (`0953ab4b…`).

### 9.3 Procédure renforcée de retour à G2

Elle complète la ligne T-15 du § 5 et l'étape 5 du § 8. Chaque étape doit être constatée avant de passer à la suivante.

1. **Restaurer le fichier** depuis sa sauvegarde. Vérifier qu'il est identique octet pour octet et que son empreinte SHA-256 est celle d'origine. Vérifier que `writeGate.ts` est en G2 (`MOBILE_WRITE_POLICY = G2_WRITE_POLICY`).
2. **Arrêter Expo** sur le poste (Ctrl+C), puis le relancer : `npx expo start --clear`. Contrôler la ligne « env: load ».
3. **Arrêter de force Expo Go** sur le téléphone : Paramètres, Applications, Expo Go, « Forcer l'arrêt ». Appuyer sur `r` ou balayer l'application hors des récentes ne suffit pas.
4. **Rouvrir le projet et constater le chargement** : barre de chargement du bundle sur le téléphone **et** ligne « Android Bundled … » dans le terminal d'Expo. Sans ces deux signes, l'ancien code tourne encore : ne rien essayer et reprendre à l'étape 3.
5. **Essayer une écriture par compte**, choisie pour atteindre le verrou : l'écran ne doit pas la refuser avant pour une autre raison (production pleine, refus D2, bouton absent). Par exemple : une demande générale pour un revendeur ; un report de date d'arrivée ou une réactivation de campagne pour une société. Résultat attendu : le message du verrou. **Au premier succès, arrêt immédiat**, consignation, et reprise à l'étape 3.
6. **Vérifier en lecture seule**, dans la base et les journaux de l'API de l'environnement visé : aucune requête d'écriture partie du téléphone depuis le rechargement ; comptes de lignes inchangés.
7. **Arrêter Expo**, puis lancer `supabase-verrou-ecritures` et `supabase-verrou-g3-1` : 18 / 18 attendus.
8. **Consigner** toute écriture acceptée par erreur (heure, compte, effet), sans la corriger sans accord.

Les étapes 2 à 4 s'appliquent aussi à toute **activation** : constater le chargement du nouveau code avant le premier essai.

### 9.4 Données d'essai laissées en place

Sur décision du porteur du projet, aucune donnée n'est modifiée. Restent comme traces :
* deux demandes générales actives de R1 (Maïs, 5 t, Kinshasa ; 16:36:26 et 17:08:49 UTC) ;
* ESSAI C-T11 suspendue ;
* deux notifications « Nouvelle demande générale » à la société A ;
* le brouillon de 1 t : « Campagne Production de Maïs frais », sur « Production de Maïs frais », 1 t à 30 USD, du 15/12/2026 au 14/01/2027, créé à 16:39:55 UTC, sans commande ni réservation.

Ce brouillon porte Maïs frais à 100 t engagées sur 100 : aucune nouvelle campagne n'est possible sur cette production tant qu'il existe. Le Web n'offre pas de suppression : seule l'annulation (« Annuler la campagne », irréversible) le retire du volume engagé. À faire, si vous le souhaitez, depuis le Web local branché sur l'essai, sans SQL.

**Mise à jour du 2026-12-15, 18:03:20 UTC** : vous avez annulé ce brouillon depuis le Web local branché sur l'essai. Vérifié en lecture seule : statut « annulée », enregistrement conservé ; Maïs frais revenu à 99 t engagées sur 100 ; aucune autre écriture.

### 9.5 État des décisions au 2026-12-15

| N° (§ 7) | État |
| :---: | :--- |
| 1 | Rendue (option A) |
| 2 | Rendue et faite |
| 3 | Inchangé (facultatif) |
| 4 | Inchangé (R-1) |
| 5 | Inchangé (R-2) |
| 6 | D-G3-2 : G3-1 activée temporairement sur l'essai seulement pour la recette, puis retirée ; G2 rétabli à la troisième tentative et constaté. Toujours non activée en production |
| 7 | Inchangé : la documentation de la recette attend votre commit |

* P-5 : « Confirm email » maintenu sur l'essai.
* P-6 : quatre comptes et données d'essai créés par vous.
* Prochaines étapes :
  1. facultatif : annuler le brouillon de 1 t depuis le Web local ;
  2. décider des propositions : message explicite du 429 des inscriptions Web, accents des messages du report de date, titre des refus du verrou ;
  3. R-1, R-2, puis D-G3-2 pour la production, avec la procédure du § 9.3 à chaque activation ou retour.
