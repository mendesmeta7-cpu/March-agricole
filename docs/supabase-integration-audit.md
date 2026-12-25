# AUDIT DE PRÉPARATION À L'INTÉGRATION SUPABASE — RADIZA WEB + MOBILE (docs/supabase-integration-audit.md)
*Memory Bank — Plateforme Agricole V1 Expérimentale*
*Audit du 2026-11-29 (ADR-084). Lecture seule : aucun fichier source modifié, aucune migration créée ni appliquée, aucune opération Supabase, aucun déploiement, aucune commande Git.*

*Mise à jour du 2026-12-14 (lot E, ADR-101) : état des constats ajouté ci-dessous. Le constat d'origine (§ 0 à § 5) est conservé tel quel, daté du 2026-11-29 ; sa colonne « Statut » décrit l'état de ce jour-là.*

Document compagnon : `docs/supabase-integration-roadmap.md` (architecture cible, phases, lots, statut des lots mobiles, première mission).

---

## ÉTAT DES CONSTATS AU 2026-12-14 (APRÈS LA PHASE 3 ; LOT E, ADR-101)

Sources : relevés en lecture seule de la production pendant les séances et les lots (ADR-089 à ADR-100), relevé des fonctions appelables du 2026-12-14 (`tests/fixtures/rpc-signatures-production.json`), Security Advisor du même jour. Historique des migrations : **44 lignes pour 44 fichiers** ; seule la 036 reste préparée dans `supabase/pending/`.

| Réf. | Statut au 2026-12-14 | Correction et preuve |
| :--- | :--- | :--- |
| S-01 | **Fermé** (2026-12-21) | 035 appliquée le 2026-12-10 (ADR-090) ; tests d'accès A1 à A5 réussis en production. La 036 (suppression de la colonne héritée) était préparée, non appliquée ; condition de G5. **2026-12-21 (P2, ADR-108)** : 036 appliquée en production ; aucune note en production (0 héritée, 0 privée) ; le code de W3 et de W4 ne lit pas la colonne. Réserve acceptée : la recette en ligne des notes privées n'a pas été faite |
| S-02 | **Fermé** | 034 appliquée le 2026-12-09 (ADR-090) ; API publique 401 / 42501 |
| S-03 | **Fermé** | 037 appliquée le 2026-12-09 (SQL Editor, par le propriétaire) |
| S-04 | **Fermé** | MP-3a le 2026-12-14 à 02:32:23 UTC (ADR-099), puis MP-3b à 02:54:53 UTC (ADR-100) : INSERT et UPDATE retirés à `anon` et `authenticated` ; seules les 5 fonctions `SECURITY DEFINER` écrivent dans `demands`. Web : chemin direct retiré au lot E (local, non déployé). Mobile : mêmes fonctions, écritures verrouillées jusqu'à G3 |
| S-05 | **Fermé** | MP-2 le 2026-12-14 (ADR-098) : revendeur sans type valide refusé ; coordonnées publiques plus recopiées ; copies existantes retirées (correction V2). Le `DEFAULT 'wholesaler'` de la colonne reste (facultatif) |
| S-06 | **Ouvert** ; corrigé le 2026-12-15 (ADR-103), déployé le 2026-12-18 (W3) | Option A décidée (ADR-092). Lot réalisé en local : middleware déplacé dans `src/`, compilé et essayé en visiteur sur `radiza-essai` ; règles testées. Recette connectée sur l'essai conforme et lot validé le 2026-12-18 (pilotage § 25.8). Déployé le même jour (W3, PR n° 8) ; renvoi du middleware constaté en production par requête anonyme. Se ferme après la recette en ligne, reportée aux recettes finales (pilotage § 25.9) |
| S-07 | **Fermé en partie** | MP-4 le 2026-12-14 (ADR-099), `SECURITY INVOKER` ; le Web l'emploie. L'insertion directe dans `campaigns` reste permise aux membres de la société (D-26 non tranchée) ; le Web garde son chemin direct seulement si la fonction manque **2026-12-18 (ADR-106)** : migration 047 préparée (insertion directe refusée hors MP-4, ouverture et notification atomiques), essayée sur banc, non appliquée. Appliquée sur l'essai le 2026-12-18 (insertion directe refusée, contrôlé). |
| S-08 | **Fermé** | MP-5 le 2026-12-14 (ADR-098) : contrôle dans `guard_campaign_business_rules` et contrainte `chk_campaign_min_order_le_marketable` validée |
| S-09 | **Fermé** | 038 le 2026-12-13 (ADR-096) : réponse pour l'appelant seulement. EXECUTE de `anon` conservé (aides des politiques) ; la fonction répond faux pour un visiteur |
| S-10 | **Fermé** | 038 : `get_campaign_stock_summary` réservée aux membres de la société et à l'administration |
| S-11 | **Fermé** (2026-12-21) | MP-7 (7a Web, 7b politique), attend D-14 ; condition de G4. **2026-12-18 (ADR-105)** : MP-7a faite dans le code local (format recommandé `{dossier}/{société}/{uuid}`) ; MP-7b (politique d'insertion) à préparer et à autoriser **2026-12-18 (ADR-106)** : MP-7b préparée (migration 052), essayée sur banc, non appliquée ; à appliquer seulement après le déploiement du Web avec MP-7a. Appliquée sur l'essai le 2026-12-18. **2026-12-21 (P4, ADR-108 suite)** : 052 appliquée en production après le déploiement de W4 (MP-7a) ; envoi d'une photo depuis W4 contrôlé (fichier dans le dossier de la société, propriétaire membre de la société) ; 18 anciens fichiers hors dossier conservés et lisibles ; G4 franchie |
| S-12 | **Fermé** | MP-6 le 2026-12-13 (ADR-097) |
| S-13 | **Fermé pour le processus**, risque résiduel accepté | Sauvegardes complètes scellées sur R: (dernière : `2026-12-14_022501Z`) ; restauration prouvée (R1, B3). Aucun support indépendant (E-01, ADR-088) |
| S-14 | **Fermé** | C1-A et C1-B le 2026-12-09 ; état figé par `tests/unit/c1MigrationHistory.test.ts` |
| S-15 | **Ouvert en partie** | Security Advisor relevé : 1 erreur (vue `v_market_demands_aggregated`), 41 avertissements, 1 information. Réglages Auth « À relever » ; protection contre les mots de passe divulgués désactivée ; SMTP de production obligatoire avant la publication. **2026-12-15 (ADR-103)** : part du code faite en local (messages des refus d'Auth, longueur minimale unique) ; fiche des réglages Auth et SMTP au pilotage § 25.4, aucun réglage modifié ; constat N-1 (limites par adresse IP partagées par le Web). **2026-12-18** : constat N-2 pendant la recette (liens à usage unique consommés par les aperçus des messageries), à traiter avec les modèles d'e-mail (pilotage § 25.8). **2026-12-18 (ADR-104)** : N-2 corrigé dans le code local (page à bouton, vérification en POST) ; modèles d'e-mail en français dans `supabase/templates/` ; longueur minimale du mot de passe portée à 8 dans le code. Réglages de la console et SMTP toujours à faire (pilotage § 26). **2026-12-24 (P5.3)** : SMTP Gmail provisoire, plafond de 15 e-mails par heure, trois modèles français et longueur minimale à 8 en service en production ; restent ouverts : classement en spam (constaté, cause non démontrée), CAPTCHA, domaine d'envoi (pilotage § 30.10) |

**Contrôles ajoutés au lot E** :
* `tests/unit/rpcSignatures.test.ts` confronte les 50 appels nommés du Web et du mobile (25 fonctions) aux 41 signatures réelles. Il échoue si une fonction est absente, non exécutable par `authenticated`, appelée avec un paramètre inconnu ou sans un paramètre obligatoire. Il vérifie aussi que les migrations du dépôt définissent les 41 fonctions avec les mêmes paramètres, et que les lectures ouvertes par le verrou mobile n'écrivent rien.
* Résultat au 2026-12-14 : **aucun écart** entre le code, le dépôt et la production.

**Points relevés, sans correction (décisions ou migrations à autoriser)** :
* 7 fonctions `SECURITY DEFINER` restent exécutables par `anon` (aides des politiques RLS, jamais appelées par les clients) ; le Security Advisor en compte 8 avec `rls_auto_enable`. À trancher dans la revue `SECURITY DEFINER` (G5).
* `notify_company_on_demand_received` n'est plus appelée par le Web après le lot E. Elle reste exécutable par `authenticated` et appelée en interne par les fonctions de MP-3a. Retrait du droit possible par une migration (G5).
* `lookup_order_for_delivery` est VOLATILE par défaut, mais ne fait que lire.
* `get_campaigns_available_quantity` est fermée au visiteur (038) : disponibilité inconnue sur les pages publiques.
* En-têtes des migrations rangées dans `supabase/migrations/` : ils portent encore la mention « MIGRATION NON APPLIQUÉE ». Les fichiers sont gardés à l'octet près, tels qu'appliqués (empreintes figées par le test d'historique) ; l'état réel est celui de l'historique et de ce tableau.

---

## 0. PÉRIMÈTRE, SOURCES ET NIVEAUX DE PREUVE

**Sources examinées** : les 34 fichiers de `supabase/migrations/` (analyse statique complète : tables, RLS, politiques finales, fonctions, droits), `supabase/pending/` (034 à 037), `supabase/operations/` (rapprochement C1), `supabase/tests/` (25 scripts SQL), le code Web (`src/lib/actions`, `src/lib/queries`, `src/lib/supabase`, `src/app`, `middleware.ts`), le code mobile (`mobile/src/services`, `mobile/src/domain`, `mobile/src/preview`, `mobile/app`), la Memory Bank (`docs/*.md`, ADR-040, ADR-067 à ADR-083).

**Niveaux de preuve utilisés dans tout le document** :

| Repère | Signification |
| :--- | :--- |
| **[P]** | Prouvé sur la production en lecture seule le 2026-11-24 (cartographie de 296 empreintes, ADR-076). **Non revérifié depuis.** |
| **[C]** | Confirmé dans le code ou les migrations du dépôt local (ce que la base *devrait* contenir si l'historique est fidèle). |
| **[D]** | Documenté seulement (Memory Bank), sans preuve technique relevée ici. |
| **[V]** | **À vérifier sur Supabase** : aucune preuve disponible depuis le poste. |

Règle : un fichier de migration présent dans le dépôt ne prouve jamais son application. Le seul relevé de l'état réel de la base date du 2026-11-24 ; tout ce qui a pu changer depuis dans le tableau de bord Supabase est **[V]**.

---

## 1. ÉTAT GÉNÉRAL

* **Base de données** : 23 tables, toutes sous RLS [C] ; 59 politiques finales dans le dépôt [C], dont une (`products_select_active`) absente de la production [P] ; 50 fonctions, dont 45 en `SECURITY DEFINER` selon l'analyse statique [C] ; écritures sensibles (commandes, réservations, livraisons, audit, notifications) fermées aux clients et réservées aux RPC depuis la migration 030 [C][P].
* **Web** : Next.js 15, Supabase SSR avec la seule clé `anon` [C] ; 21 RPC appelées ; 12 fichiers d'actions serveur écrivent directement dans des tables [C] ; une seule route (`src/app/auth/callback/route.ts`) [C]. Le dépôt local contient des modifications non commitées et non déployées (ADR-076 C2, ADR-083, mission A5) [D].
* **Mobile** : Expo SDK 58 ; 16 interfaces de services réparties dans 11 fichiers de contrats ; deux implémentations seulement : `unconnected` (toute fonction répond `NOT_CONNECTED`) et l'aperçu de démonstration réservé au développement (lectures sur des données de démonstration, **toutes les écritures refusées**) [C]. Aucune bibliothèque Supabase installée, aucune variable d'environnement [C]. **Aucune fonctionnalité mobile n'utilise encore les vraies données.**
* **Sauvegarde complète** : jamais réalisée ; plan gratuit sans sauvegarde restaurable [D] (ADR-076). Seules existent des sauvegardes partielles du 2026-11-24 dans `D:\radiza-securite-p0\sauvegardes\2026-11-24` : métadonnées de l'historique, droits et politiques de `company_products` et `campaign_depots`, copie intégrale de `company_products`, tâche planifiée ; SHA-256 consignés [C]. Elles ne permettent pas de restaurer la base.
* **Historique des migrations** : 14 lignes pour 34 fichiers ; rapprochement C1 préparé, non exécuté [P].

**Verdict** : les fondations RPC et RLS sont solides pour les commandes, le stock et la livraison. L'intégration réelle n'est **pas encore possible sans risque** :
1. pas de sauvegarde ;
2. corrections 034 et 035 non appliquées ;
3. plusieurs règles métier ne vivent que dans les actions serveur du Web (demandes, création de campagne, quantité minimale, pays des demandes sur production, type de revendeur) et seraient contournables par un client mobile qui écrit directement.

---

## 2. AUDIT DE SÉCURITÉ

### 2.1 Synthèse des constats

*Colonne « Statut » : état au 2026-11-29. État en vigueur : section « État des constats au 2026-12-14 », en tête du document.*

| Réf. | Gravité | Constat | Preuve | Statut |
| :--- | :--- | :--- | :--- | :--- |
| S-01 | **Élevée** | Notes internes `company_products.notes` lisibles par `anon` et par les autres sociétés | [P] ADR-076 C2 ; [C] `company_products_select` (021) | Correctif 035/036 préparé, non appliqué |
| S-02 | Moyenne | Points de dépôt (`campaign_depots` : nom, commune, adresse) lisibles par `anon` | [P] ADR-076 C4 ; [C] `campaign_depots_select` (018) | Correctif 034 préparé, non appliqué |
| S-03 | Moyenne (latente) | `products_select_active` (008) présente dans le dépôt, absente de la production | [P] ; [C] | Correctif 037 préparé, non appliqué |
| S-04 | **Élevée** | Écritures des revendeurs sur `demands` non encadrées : statut, type, production, société ciblée, pays et province modifiables directement par l'API | [C] `demands_insert`, `demands_update` (008), aucun déclencheur | **Nouveau**, rien de préparé |
| S-05 | Moyenne | Repli `'wholesaler'` dans `complete_user_onboarding` et valeur par défaut de `resellers.reseller_type` | [C] migration 027 l. 135 et 254-257 ; 002 l. 70 | Proposition SQL (§2.3), non préparée |
| S-06 | Moyenne | Middleware Next.js jamais compilé (`middleware.ts` à la racine, application dans `src/app`) : pas de rafraîchissement de session côté serveur, redirections absentes | [C] `src/middleware.ts` absent ; constat du build du 2026-11-20 | Non corrigé, arbitrage requis |
| S-07 | Moyenne | Création de campagne non atomique : quatre insertions successives (`campaigns`, `campaign_delivery_zones`, `campaign_destinations`, `campaign_depots`) sans transaction | [C] `createCampaignAction` (`src/lib/actions/campaigns.ts`) | Nouveau |
| S-08 | Moyenne | Quantité minimale ≤ quantité mise en vente (B5) contrôlée seulement par l'action Web ; la RPC `update_campaign_with_destinations` écrit la valeur reçue | [C] migration 032 l. 930 et suivantes ; base : seulement `CHECK (min_order_quantity > 0)` | Nouveau |
| S-09 | Faible | Fonctions d'aide `reseller_has_order_on_company_product(uuid, uuid)` et `reseller_has_order_or_demand_on_production(uuid, uuid)` exécutables par `anon`, avec un identifiant de revendeur arbitraire : elles permettent de tester l'activité d'un autre revendeur | [C] 021 ; non révoquées par la 030 (aides de politiques) | Nouveau, [V] droits réels |
| S-10 | Faible | `get_campaign_stock_summary(uuid)` renvoie le stock de n'importe quelle campagne à tout utilisateur connecté, sans contrôle d'appartenance ni de statut | [C] 031 | Nouveau |
| S-11 | Faible | Storage `public-assets` : tout utilisateur connecté, revendeur compris, peut envoyer un fichier dans `logos/`, `productions/` ou `company-products/` sans lien avec sa société (modification limitée au propriétaire du fichier) | [C] `public_assets_insert_auth` (030) | Nouveau |
| S-12 | Faible | `campaign_delivery_zones_select` = `TRUE` : zones de toutes les campagnes, brouillons compris, lisibles par `anon` | [C] 008 | Nouveau |
| S-13 | **Élevée (processus)** | Aucune sauvegarde complète ; plan gratuit sans sauvegarde restaurable ; seulement des extraits partiels du 2026-11-24 | [D] ADR-076 ; [C] dossier des extraits | Action du propriétaire |
| S-14 | Moyenne (processus) | Historique des migrations divergent ; `db push` rejouerait 011, 012, 013, 020 et 025 et remplacerait des fonctions actuelles par d'anciennes versions | [P] ADR-076 C1 | Rapprochement préparé, décision A ou A+B attendue |
| S-15 | Information | Configuration Auth (confirmation de l'e-mail, URL de redirection, Google, politique de mot de passe, limites), avis du Security Advisor, présence réelle des politiques et droits depuis le 2026-11-24 | — | **[V]** |

**Points vérifiés sans anomalie** [C] :
* aucune clé `service_role` ni aucun secret Supabase dans `src/`, `mobile/src` ou `mobile/app` ;
* le secret Cloudinary n'est lu que côté serveur (`src/lib/cloudinary.ts`) ;
* `.env*.local` est ignoré par Git ;
* commandes, lignes, réservations et audit : aucune écriture client, RPC seulement (030) ;
* RPC applicatives révoquées pour `PUBLIC` et `anon` (030, 031, 032) ;
* `profiles` : écriture limitée à 5 colonnes, plus un déclencheur anti-escalade du rôle ;
* `companies` : `anon` limité aux colonnes publiques ; écriture limitée aux colonnes de profil ;
* `notifications` : seule `read_at` est modifiable ;
* propositions (`demand_responses`) : gardées par `trg_guard_demand_response_write` ;
* productions et campagnes : gardées par les déclencheurs des migrations 030 à 032 ;
* RPC vérifiées : `notify_*`, `create_order_with_reservation`, `update_campaign_with_destinations`, `admin_set_company_verification` contrôlent l'appelant (`auth.uid()`, appartenance, rôle).

### 2.2 Détail des constats et corrections proposées

**S-01 — Notes internes des produits** (ADR-076 C2)
* Risque réel : toute note saisie par une société serait publique. Au 2026-11-24 : 12 lignes, 0 note [P] ; à revérifier avant application.
* Correction : `supabase/pending/20261124000035_private_company_product_notes.sql` (table privée `company_product_private_notes`, transfert, colonne vidée, déclencheur de détournement, `CHECK (notes IS NULL)`), puis déploiement du Web local, qui lit déjà la table privée, puis `..._036_drop_legacy_company_product_notes.sql`.
* Dépendances : **le Web local ne doit pas être déployé avant la 035** (la page Produits afficherait une erreur de lecture des notes). Décision attendue : accès de l'administration aux notes (non accordé à ce jour).
* Vérifications avant application : sauvegarde complète ; test `supabase/tests/company_product_private_notes_035_test.sql` ; requête anonyme PostgREST sur `company_products?select=notes` après application (valeur nulle) ; banc PGlite 49/49 déjà passé.

**S-02 — Dépôts lisibles par `anon`** (ADR-076 C4)
* Correction : `supabase/pending/20261118000034_revoke_anon_select_campaign_depots.sql` (`REVOKE SELECT ON public.campaign_depots FROM anon;`).
* Dépendances : aucune lecture anonyme des dépôts dans le code Web [C]. Pages connectées de la version déployée non vérifiées [V].
* Vérifications : `supabase/tests/campaign_depots_anon_test.sql` ; page publique `/campaigns/[id]` et parcours revendeur connectés après application.

**S-03 — Politique `products_select_active` du dépôt**
* Risque réel : nul en production [P]. En revanche, **toute base reconstruite depuis le dépôt** (projet de test, banc local) exposerait les produits privés actifs. À appliquer **avant** de construire un environnement de test à partir des migrations.
* Correction : `supabase/pending/20261124000037_drop_stale_products_select_active.sql`.

**S-04 — Écritures directes des revendeurs sur `demands`** (nouveau)
* Preuve [C] :
  - `demands_insert` vérifie seulement `auth.uid() = reseller_id` et le rôle ;
  - `demands_update` vérifie seulement la propriété, et son `WITH CHECK` implicite reprend le `USING` ;
  - aucun déclencheur sur `demands` (seulement `updated_at`).
* Risque réel : un revendeur connecté peut, avec sa propre session et la clé publique, appeler l'API REST pour :
  - passer sa demande à `converted` ou `expired` ;
  - changer `demand_type`, `production_id`, `target_company_id` ou `product_id` ;
  - enregistrer un pays et une province incohérents, ou un autre pays que celui de la société pour une demande sur production (contournement de BR-DEM-05).
  Le risque existe **dès aujourd'hui** pour le Web (le jeton de session suffit) ; il deviendrait le chemin normal si le mobile écrivait directement dans la table.
* Correction proposée (migration à préparer, banc puis test) : création, modification et annulation par des RPC `create_general_demand`, `create_production_demand`, `update_demand`, `cancel_demand`, qui reprennent les contrôles de `src/lib/actions/demands.ts` (dont BR-DEM-05) et appellent les `notify_*` dans la même transaction ; puis `REVOKE INSERT, UPDATE ON public.demands FROM authenticated`, comme la 030 l'a fait pour `orders`.
  - Variante plus légère : un déclencheur `guard_demand_write` qui fige les colonnes structurantes et n'autorise au revendeur que `active → cancelled`.
  - `converted` reste posé par `create_order_from_demand_response` (`SECURITY DEFINER`, non affecté).
* Dépendances : bascule simultanée du Web (`createDemandAction`, `updateDemandAction`, `createProductionDemandAction`, annulation) vers les RPC, avant le `REVOKE`.

**S-05 — Repli `'wholesaler'` en base** (BR-RES-04, mission A5)
* Preuve [C] :
  - `p_reseller_type character varying DEFAULT 'wholesaler'` ;
  - `COALESCE(NULLIF(TRIM(p_reseller_type), ''), 'wholesaler')` ;
  - une valeur invalide est ramenée à `'wholesaler'` (migration 027, l. 135, 254-257) ;
  - colonne : `NOT NULL DEFAULT 'wholesaler'` (002, l. 70).
* La fonction est `SECURITY DEFINER` et exécutable par `authenticated` : un appel direct, hors application, enregistre encore « Grossiste » sans choix.
* Correction proposée (§2.3). Elle ne modifie aucun profil existant.

**S-06 — Middleware non compilé**
* Preuve [C] : `middleware.ts` est à la racine du projet, alors que Next 15 le cherche dans `src/` (dossier parent de `app`).
* Conséquences : pas de rafraîchissement persistant des cookies de session, pas de redirection `/dashboard` → `/login` ou `/onboarding`, pas de lien `?redirect=`.
* L'accès reste protégé par les layouts (`getUser` puis `redirect`) et par RLS.
* Correction : déplacer le fichier dans `src/middleware.ts`, dans un lot dédié avec tests, car cela active des redirections jusqu'ici inactives.

**S-07 — Création de campagne non atomique**
* Une panne entre deux insertions laisse une campagne sans destinations ni dépôts.
* Correction proposée : RPC transactionnelle `create_campaign_with_destinations` (`SECURITY INVOKER` comme `update_campaign_with_destinations`, pour garder RLS et les déclencheurs), partagée par le Web et le mobile ; notification d'ouverture dans la même transaction.

**S-08 — Borne haute de la quantité minimale (B5)**
* Correction proposée :
  ```sql
  ALTER TABLE public.campaigns
    ADD CONSTRAINT chk_campaign_min_order_le_marketable
    CHECK (min_order_quantity IS NULL OR min_order_quantity <= marketable_quantity) NOT VALID;
  ```
  Ajouter `NOT VALID` d'abord, inventorier les lignes en défaut, puis lancer `VALIDATE CONSTRAINT`. Autre possibilité : un contrôle dans `guard_campaign_business_rules`.

**S-09 — Fonctions d'aide interrogeables**
* Correction : garder la signature (les politiques l'utilisent), mais ignorer le paramètre et utiliser `auth.uid()`, ou retourner `false` si `p_reseller_id <> auth.uid()`.
* À vérifier au préalable : droits réels (`has_function_privilege('anon', …)`) [V].

**S-10, S-11, S-12 — Durcissements faibles**
* S-10 : contrôler l'appartenance à la société, ou limiter aux campagnes actives et aux revendeurs ayant commandé.
* S-11 : préfixer les chemins par l'identifiant de société et vérifier l'appartenance. Cela change les chemins d'envoi du Web : à faire avec le lot Photos.
* S-12 : aligner la visibilité des zones sur celle de `campaigns`.

### 2.3 Proposition SQL pour S-05 (non créée dans `supabase/`, non exécutée)

PostgreSQL refuse qu'un `CREATE OR REPLACE FUNCTION` **retire** la valeur par défaut d'un paramètre, mais accepte d'en changer la valeur. On garde donc la signature et les droits, et on remplace le repli par une erreur :

```sql
-- Dans la redéfinition complète de public.complete_user_onboarding (copie de la 027) :
--   p_reseller_type character varying DEFAULT NULL::character varying,   -- au lieu de 'wholesaler'
-- et, dans la branche revendeur, à la place du COALESCE et du remplacement d'une valeur invalide :
v_reseller_type := NULLIF(TRIM(p_reseller_type), '');
IF v_reseller_type IS NULL
   OR v_reseller_type NOT IN ('wholesaler', 'semi_wholesaler', 'retailer', 'processor') THEN
    RAISE EXCEPTION 'Veuillez sélectionner votre type d''activité de distribution (Grossiste, Demi-grossiste, Détaillant ou Transformateur agroalimentaire).';
END IF;

-- Facultatif (la contrainte NOT NULL et le CHECK des quatre valeurs restent ; aucune ligne modifiée) :
ALTER TABLE public.resellers ALTER COLUMN reseller_type DROP DEFAULT;
```

Avant toute préparation, à vérifier :
* aucun autre chemin n'insère dans `resellers` sans type (`handle_new_user_registration`, scripts) ;
* le Web transmet toujours `p_reseller_type` pour un revendeur, ce qui est le cas depuis la mission A5 ;
* le banc confirme le maintien des droits (`REVOKE … FROM PUBLIC, anon`, `GRANT … TO authenticated`).

### 2.4 Secrets et variables d'environnement

| Élément | Où | Constat |
| :--- | :--- | :--- |
| `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Web (client et serveur) | Clé publique seulement [C] |
| `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` | Web, serveur seulement | Correct [C]. Le mobile ne pourra pas signer d'envoi Cloudinary : une route serveur sera nécessaire (avatar Revendeur) |
| `RADIZA_SCRIPT_*` | Scripts de maintenance, terminal seulement | Documenté dans `.env.example` [C] |
| Mobile | `app.json` statique | Aucune variable aujourd'hui. Plus tard : `EXPO_PUBLIC_SUPABASE_URL`, `EXPO_PUBLIC_SUPABASE_ANON_KEY`, `EXPO_PUBLIC_API_BASE_URL` (guide mobile §5.8). **Tout `EXPO_PUBLIC_*` est public** : jamais de secret |
| `service_role` | — | Absente du code [C]. À n'utiliser que dans des outils d'administration hors application, jamais dans une route appelée par le mobile |

---

## 3. ÉTAT DES MIGRATIONS ET DE L'HISTORIQUE

### 3.1 Tableau des migrations

Légende de l'historique (`supabase_migrations.schema_migrations`, constat [P] du 2026-11-24) :
* « horodatage API » : ligne inscrite sous l'horodatage d'application, non sous le numéro du fichier ;
* « numéro » : ligne inscrite sous le numéro du fichier ;
* « absente » : aucune ligne.

| Migration | Objet | État documenté | État réel vérifié ? | Risque ou dépendance |
| :--- | :--- | :--- | :--- | :--- |
| 001 | Extensions, géographie | Appliquée | Oui [P] (empreintes) ; historique : horodatage API | Ligne COD créée par `gen_random_uuid()` : identifiants différents d'une base à l'autre |
| 002 | Profils, sociétés, membres, revendeurs | Appliquée | Oui [P] ; horodatage API | Défaut `reseller_type = 'wholesaler'` (S-05) |
| 003 | Produits, productions | Appliquée | Oui [P] ; horodatage API | — |
| 004 | Demandes, vue d'analyse | Appliquée | Oui [P] ; horodatage API | Vue sans `security_invoker` (choix documenté en 030) |
| 005 | Campagnes, zones | Appliquée | Oui [P] ; horodatage API | — |
| 006 | Commandes, réservations, audit | Appliquée | Oui [P] ; horodatage API | — |
| 007 | RPC de réservation | Appliquée | Oui [P] (script enregistré) ; horodatage API | Remplacée par 013, 018, 019, 031, 032 |
| 008 | Politiques RLS | Appliquée | Oui [P] **sauf** `products_select_active`, absente de la production | 037 ; `demands_*` (S-04) ; zones (S-12) |
| 009 | Buckets Storage | Appliquée | Oui [P] ; horodatage API | — |
| 010 | Rôles, inscription, anti-escalade | Appliquée | Oui [P] ; absente de l'historique | — |
| 011 | Gestion des produits de société | Indéterminée | **Non** : effets remplacés | Ne doit jamais être rejouée (C1) |
| 012 | RLS et agrégation des demandes | Indéterminée | **Non** : effets remplacés | Idem |
| 013 | RPC commandes améliorées | Indéterminée | **Non** : effets remplacés | Idem |
| 014 | Catalogue global, produits personnalisés | Appliquée | Oui [P] ; absente | — |
| 015 | Propositions, notifications | Appliquée | Oui [P] ; absente | A1 : colonne de date absente |
| 016 | QR et livraison | Appliquée | Oui [P] ; absente | — |
| 017 | Stabilisation, instantanés historiques | Appliquée | Oui [P] ; absente | — |
| 018 | Destinations, dépôts, cycle de vie | Appliquée | Oui [P] ; absente | S-02 (034) |
| 019 | Éligibilité régionale du revendeur | Fortement étayée | Partiellement [P] | Inscription prévue par la variante A |
| 020 | Lien notifications et détail des demandes | Indéterminée | **Non** : effets remplacés | Ne doit jamais être rejouée |
| 021 | Correction de la récursion RLS | Appliquée | Oui [P] ; absente | S-01, S-09 |
| 022 | Catégories, bannières, avatar | Appliquée | Oui [P] ; absente | — |
| 023 | Mois saisonniers des productions | Appliquée | Oui [P] ; absente | — |
| 024 | Date limite de commande par destination | Appliquée | Oui [P] ; horodatage API | — |
| 025 | Expiration des campagnes et destinations | Indéterminée | **Non** : effets remplacés | Ne doit jamais être rejouée |
| 026 | Onboarding, rôle provisoire | Appliquée | Oui [P] ; historique : numéro | — |
| 027 | Verrouillage du rôle prévu, `complete_user_onboarding` | Appliquée | Oui [P] ; numéro | S-05 |
| 028 | Rôle prévu OAuth | Appliquée | Oui [P] ; numéro | — |
| 20261030112554 | `auth_user_has_password` | Appliquée | Oui [P] ; numéro | — |
| 029 | Rattrapage de la protection des images | Appliquée | Oui [P] ; absente | Date et auteur non consignés |
| 030 | Durcissement de sécurité | Appliquée | Oui [P] ; absente | Base de la matrice actuelle |
| 031 | Règles A3 à A13 | Appliquée | Oui [P] ; absente | S-10 |
| 032 | Règles D1 à D7, stock | Appliquée | Oui [P] ; absente | S-08 |
| 033 | Clôture planifiée (`pg_cron`) | Appliquée | Oui [P] (tâche identique, 18/18 exécutions) ; absente | Tâche autorisée par le propriétaire : ne pas la modifier |
| 034 (attente) | `REVOKE SELECT` des dépôts pour `anon` | Préparée | Non appliquée [P au 2026-11-24] ; [V] depuis | Phase 1 |
| 035 (attente) | Notes privées + retour arrière | Préparée, banc 49/49 | Non appliquée [P au 2026-11-24] ; [V] depuis | Avant le déploiement du Web local |
| 036 (attente) | Suppression de la colonne `notes` | Préparée | Non appliquée | **Seulement après** le déploiement du Web |
| 037 (attente) | Suppression de `products_select_active` | Préparée, banc 3/3 | Sans effet en production | Avant toute base reconstruite depuis le dépôt |
| C1-A (opération) | Rapprochement : 15 inscriptions prouvées, renumérotation | Préparée, banc 20/20 | Non exécutée | Sauvegarde, puis décision |
| C1-B (opération) | Inscription des 5 indéterminées, marquées | Préparée | Non exécutée | **Décision du propriétaire** ; sans B, un `db push --include-all` rejouerait 011, 012, 013, 020 et 025 |
| C1-retour | Retour arrière du rapprochement | Préparé | — | — |

**Migrations proposées par cet audit, non écrites** (numérotation à fixer à la préparation) :

| Proposition | Objet | Bloquante pour |
| :--- | :--- | :--- |
| MP-1 | `demand_responses.estimated_delivery_date DATE NULL` + contrôle « date non passée » dans `guard_demand_response_write` (une contrainte CHECK ne peut pas utiliser la date du jour) | A1 Web et mobile |
| MP-2 | `complete_user_onboarding` sans repli `'wholesaler'` (+ `DROP DEFAULT` facultatif) | Onboarding mobile |
| MP-3 | RPC des demandes + `REVOKE INSERT, UPDATE ON demands FROM authenticated` (ou déclencheur de garde) | Demandes mobiles |
| MP-4 | RPC `create_campaign_with_destinations` | Création de campagne mobile |
| MP-5 | Borne de la quantité minimale (S-08) | Campagnes mobiles |
| MP-6 | Durcissements faibles S-09, S-10, S-12 | Aucune (recommandé avant la publication) |
| MP-7 | Chemins Storage par société (S-11) | Envoi de photos mobile |

### 3.2 Procédure sécurisée (à suivre pour toute application)

1. **Sauvegarde complète** (propriétaire du projet, mot de passe de la base requis) :
   - `pg_dump` (client PostgreSQL 17, comme la production 17.6), format personnalisé et format SQL, pour les schémas applicatifs et `auth`, `storage` (métadonnées), `cron` et `supabase_migrations` ;
   - copie des fichiers du bucket `public-assets` ;
   - empreintes SHA-256 et stockage sur D: ou hors poste ;
   - test de lecture de la sauvegarde (`pg_restore --list`).
   Aucune application sans cette étape.
2. **Relevé de la structure réelle**, en lecture seule :
   - `pg_policies`, `information_schema.role_table_grants` et `role_column_grants` ;
   - `has_function_privilege` pour `anon` et `authenticated` sur chaque fonction ;
   - empreinte `md5(pg_get_functiondef(oid))` des fonctions ;
   - `pg_trigger`, contraintes (`pg_constraint`), valeurs par défaut des colonnes ;
   - `cron.job`, `storage.buckets` ;
   - `supabase_migrations.schema_migrations` (sans afficher `created_by`) ;
   - réglages Auth (tableau de bord) ;
   - Security Advisor.
3. **Comparaison avec le dépôt** :
   - mêmes empreintes que la cartographie du 2026-11-24 ;
   - y ajouter ce qu'elle n'avait pas comparé : types et valeurs par défaut des colonnes, définitions des contraintes CHECK et FK et des index, moment des déclencheurs, rôles des politiques.
   Toute dérive est consignée et arbitrée avant la suite.
4. **Rapprochement de l'historique** : variante A, ou A + B selon la décision du propriétaire, exécutée dans le SQL Editor (ADR-040), avec retour arrière prêt. **Aucun `migration repair`, `db push` ni `migration up`.**
5. **Validation de chaque migration** : relecture ; banc PGlite (PostgreSQL 17.5) ; test SQL dans `supabase/tests/` ; vérification des droits ; script de retour arrière ; accord explicite du propriétaire, migration par migration.
6. **Ordre de déploiement** : sauvegarde → 034 → 037 → 035 → déploiement du Web local (notes privées, ADR-083, A5) → contrôles → 036 → migrations proposées (MP-2 à MP-5), chacune avec la version du Web qui l'utilise. Une migration qui retire un droit utilisé par le Web déployé (MP-3) passe **après** le déploiement du Web qui ne l'utilise plus.
7. **Contrôles après application** :
   - requêtes anonymes et connectées sur les tables concernées ;
   - parcours Web (comptes de test Société et Revendeur) ;
   - Security Advisor ;
   - ligne d'historique selon ADR-040 ;
   - ADR, `changelog.md` et `development-status.md`.

---

## 4. ANOMALIES ET ÉVOLUTIONS À PRÉSERVER LORS DE L'INTÉGRATION

| Point | Protection actuelle | Risque de réintroduction à l'intégration | Garde à prévoir |
| :--- | :--- | :--- | :--- |
| A1 Date de livraison estimée | Champ retiré du Web ; colonne absente | Rétablir le champ sans colonne, ou oublier le mobile | MP-1, puis Web et mobile ensemble (guide §4.1), tests de lecture et d'écriture |
| A2 Demande refusée exclue après rechargement | Filtre en lecture : `excludeDemandsRefusedByCompany` (Web), `visibleMarketDemands` (mobile) | Service mobile qui lit `demands` sans appliquer le filtre | Le service mobile réutilise le module de domaine et un test vérifie l'exclusion. À terme : exclusion dans une requête serveur commune |
| A3 Pas de « Grossiste » supposé | Affichage : libellé neutre | Correspondance de données qui remplace `null` par une valeur | Conserver `null` jusqu'à l'affichage ; test de correspondance |
| A4 Rôle réel du titulaire | Lu dans `company_members.role` (Web) ; non affiché sur le mobile | Affichage mobile d'un rôle écrit en dur | Lire `company_members` si le rôle est ajouté |
| A5 / BR-GEO-04 Pas de territoire supposé | Formulaires neutres Web et mobile ; affichage `formatLocation` | Service mobile qui complète un pays ou une province | Correspondances sans valeur par défaut ; tests de parité existants |
| BR-DEM-05 Pays de la demande sur production | **Action Web seulement** | Écriture mobile directe dans `demands` | MP-3 (RPC) |
| BR-RES-04 Type de revendeur explicite | Web et mobile ; **repli en base** | Appel direct de la RPC | MP-2 |
| B1 Analyse par unité | Modules purs Web et mobile | Agrégat SQL qui additionne des unités différentes | Toute agrégation groupée par unité ; test de parité |
| B2 Archivage | Bouton + `archiveProductionAction` (statut `cancelled`) + déclencheurs `trg_guard_production_status` et `trg_guard_production_commitments` | Faible : la base refuse | Afficher le message de la base tel quel |
| B3 Unités harmonisées | Listes Web `units.ts` et mobile `domain/units.ts` (comparées par test) ; texte libre en base | Saisie mobile hors liste | Listes partagées ; contrainte en base facultative, après inventaire et accord |
| B4 Ouvrir ≠ Réactiver | Interface (Web et mobile) ; même statut `active` ; gardes en base | Faible | Conserver `openingAction` |
| B5 Quantité minimale | Base : `> 0` ; borne haute : action Web seulement | RPC de modification appelée par le mobile | MP-5 |

---

## 5. CARTOGRAPHIE DES FONCTIONNALITÉS, TABLES, RPC ET API

Les écrans Web et mobiles écran par écran sont décrits dans le guide mobile (§2, colonne « Voie »). Ce tableau donne, par fonctionnalité, ce qu'il faut pour brancher le mobile.

État mobile :
* **Démo** : lecture disponible dans l'aperçu de démonstration (développement seulement) ;
* **NC** : non connecté ;
* **Refusé** : écriture refusée dans l'aperçu.

Canaux :
* **R** : lecture directe sous RLS ;
* **RPC** : fonction existante ;
* **RPC+** : fonction à créer ;
* **E** : écriture directe sous RLS et déclencheurs ;
* **API** : route Web `/api/mobile/v1` à créer.

| Fonctionnalité | Web | Mobile | Tables | Canal mobile | RLS / règle à garantir | Dépendances | Tests à prévoir | État mobile |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| Connexion, session, déconnexion | `/login`, `actions/auth.ts` | `(auth)/login` | Auth, `profiles` | Supabase Auth | Session sécurisée sur l'appareil ; rôle lu dans `profiles` | Socle mobile | Connexion, jeton expiré, déconnexion | NC |
| Inscription, e-mail à confirmer, mot de passe oublié | `/register/*`, `auth/callback` | `(auth)/register/*`, `forgot-password` | Auth, `profiles` (déclencheur) | Supabase Auth + liens profonds | URL de redirection `radiza://` à déclarer [V] | Configuration Auth | Lien d'e-mail ouvert sur le téléphone | NC |
| Google | `auth/callback` + `set_user_intended_role` | — | Auth | Plus tard | Redirection OAuth vers l'application | Configuration Auth | — | Non développé |
| Onboarding | `/onboarding`, `completeOnboardingAction` | `(auth)/onboarding` | `companies`, `company_members`, `resellers`, `profiles` | RPC `complete_user_onboarding` | BR-RES-04, BR-GEO-04 | **MP-2** | Type absent, invalide ou valide ; pays et province | NC |
| Géographie | Sélecteurs | `GeographyFields` | `countries`, `provinces`, `cities` | R | Lecture publique | — | Listes, panne | NC (provinces en démo) |
| Flux, catégories, bannières | `/dashboard/reseller` | `reseller/(tabs)/index` | `productions`, `company_products`, `products`, `companies`, `feed_*` | R | `productions_select` ; colonnes publiques | — | Pagination, filtres, état vide | Démo |
| Fiche production, fiche société | `/dashboard/reseller/productions/[id]`, `/companies/[id]` | `reseller/productions/[id]`, `reseller/companies/[id]` | Idem + `demands` (analyse) | R | Localisation sans pays supposé (A5) | — | Fiche absente, panne | Démo |
| Campagnes revendeur, éligibilité, disponible | `/dashboard/reseller/campaigns` | `reseller/(tabs)/campaigns`, `campaigns/[id]` | `campaigns`, `campaign_destinations`, `campaign_depots` | R + RPC `get_campaigns_available_quantity` | Dépôts réservés aux comptes connectés (034) | 034 | Éligibilité régionale, campagne close | Démo |
| Commander sur une campagne | `OrderFormModal`, `actions/orders.ts` | `reseller/orders/new/[campaignId]` | `orders`, `order_items`, `stock_reservations` | RPC `create_order_with_reservation` | Transaction, stock, éligibilité (serveur) | Socle | Stock insuffisant, double envoi, province manquante | Refusé |
| Mes commandes, annulation, QR de retrait | `/dashboard/reseller/orders` | `reseller/(tabs)/orders`, `orders/[id]`, `orders/pickup/[id]` | `orders` (`qr_code_token`) | R + RPC `cancel_order_and_release_reservation` | Lecture par l'acheteur seulement | Rendu du QR (dépendance à accepter) | Annulation autorisée ou refusée | Démo / refusé |
| Demandes revendeur | `/dashboard/reseller/demands`, `actions/demands.ts` | `reseller/demands/*` | `demands` | R + **RPC+** (MP-3) | BR-DEM-05, BR-GEO-04, statuts | **MP-3** | Création, modification, annulation ; pays manquant ; contournement direct refusé | Démo / refusé |
| Propositions reçues, commande depuis une proposition | `DemandResponsesModal` | `reseller/demands/proposals/[id]`, `accept/...` | `demand_responses`, `orders` | R + RPC `create_order_from_demand_response` | Prix vérifié par le serveur | MP-1 (date) | Prix modifié, stock | Démo / refusé |
| Notifications | `/dashboard/*/notifications` | `reseller/notifications`, `company/notifications` | `notifications` | R + E (`read_at`) | Destinataire seulement | — | Lu, tout lu | Démo / refusé |
| Profil revendeur, territoire | `/dashboard/reseller/profile` | `reseller/profile/*` | `profiles`, `resellers` | E | Colonnes autorisées ; BR-RES-04 | — | Type vide refusé, province | Démo / refusé |
| Photo de profil revendeur | `resellerProfile.ts` (Cloudinary) | — | `profiles.avatar_*` | **API** (signature) | Secret côté serveur | `expo-image-picker` | Taille, format | Non développé |
| Tableau de bord Société | `/dashboard/company` | `company/(tabs)/index` | Plusieurs | R ; agrégats à décider | Pas de faux zéro | — | Lecture partielle en panne | Démo |
| Commandes reçues, statuts, annulation | `/dashboard/company/orders` | `company/(tabs)/orders`, `orders/[id]` | `orders` | R + RPC `update_order_status`, `cancel_order_and_release_reservation` | Transitions serveur | — | Transition interdite | Démo / refusé |
| Recherche et confirmation de livraison | Widget de livraison | `company/orders/delivery` | `orders` | RPC `lookup_order_for_delivery`, `confirm_order_delivery` | Pas de fuite d'une autre société | `expo-camera` (plus tard) | Code d'une autre société | Démo / refusé |
| Demandes du marché, refus, proposition | `/dashboard/company/demands` | `company/demands/*` | `demands`, `v_market_demands_aggregated`, `demand_responses` | R + E (garde) + RPC `notify_reseller_of_demand_response` | A2 ; garde des propositions | MP-1 | Refus conservé après rechargement | Démo / refusé |
| Profil Société | `/dashboard/company/profile` | `company/profile/*` | `companies`, `company_members` | E (colonnes autorisées) | A4 ; logo par Storage | `expo-image-picker` (logo) | Champs autorisés seulement | Démo / refusé |
| Catalogue de la société, produit personnalisé, notes | `/dashboard/company/products` | `company/products/*` | `company_products`, `products`, `company_product_private_notes` | E + RPC `create_custom_product_and_associate` | **035** ; B3 | 035, 036 | Notes invisibles pour un tiers | Démo / refusé |
| Productions | `/dashboard/company/productions/*` | `company/productions/*` | `productions` | E + déclencheurs | Gardes 031 et 032 ; B2 | Photos : MP-7 | Statut verrouillé, archivage | Démo / refusé |
| Campagnes Société | `/dashboard/company/campaigns/*` | `company/campaigns/*` | `campaigns`, destinations, dépôts, zones | **RPC+** (MP-4), RPC `update_campaign_with_destinations`, `reopen_campaign`, `update_destination_*`, `notify_resellers_on_campaign_opened` | B4, B5 ; règles 031 et 032 | **MP-4, MP-5** | Création atomique ; quantité minimale | Démo / refusé |
| Lien public de campagne | `/campaigns/[id]` | `publicLink` | `campaigns` | Construction d'URL | Campagne active seulement | Liens d'application (plus tard) | Lien d'une campagne close | NC |
| Administration | `/dashboard/admin/*` | — (hors mobile) | Toutes | — | Rôle `admin` | — | — | Hors périmètre mobile |
