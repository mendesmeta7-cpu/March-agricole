# Revue des 46 fonctions `SECURITY DEFINER` : propositions de verdicts et corrections préparées

*Memory Bank — Plateforme Agricole V1 Expérimentale*
*2026-12-03, mission A (directive « Accélération parallèle »). **Statut : verdicts consolidés le 2026-12-03 après les décisions du propriétaire (OBS-4 maintenu ouvert ; adresse publique de la société séparée de l'adresse de connexion). Le 2026-12-03 (second message), les 46 verdicts sont **acceptés comme propositions techniques de travail**, preuves et justifications conservées ; ce n'est pas une autorisation de modifier la production ; aucun verdict enregistré. Le 2026-12-06 : OBS-4 **clos pour les vérifications locales** (§ 4.5) ; verdict de `rls_auto_enable` **consigné dans ce document** (§ 4.7). Aucune correction n'est appliquée en production.** Le tableau D1 (`S:\lot-0.2c\releve-2026-12-03_094708Z\revue-security-definer\revue-security-definer.csv`, `eb967c0c…`) n'est pas modifié ; ses colonnes « Verdict » et « Justification » restent vides jusqu'à votre décision.*

Sources : tableau D1 du lot 0.2c (copie vérifiée du relevé du 2026-12-03 à 09:47Z) ; relevés 01 (politiques) et 02 (droits) de la même copie ; définitions des migrations du dépôt, dont le code est identique en production (0.2c, § 6.2 : 45 sur 45) ; code du Web (`src/lib/actions/orders.ts`, `src/lib/queries/orders.ts`, `src/components/orders/`). Aucune connexion à Supabase.

---

## 1. Synthèse

| Verdict proposé | Nombre | Fonctions |
| :--- | :---: | :--- |
| **À durcir** | 7 | `reseller_has_order_on_company_product`, `reseller_has_order_or_demand_on_production` (S-09) ; `get_campaign_stock_summary` (S-10) ; `create_order_from_demand_response` (OBS-2) ; `demand_response_target_is_valid` (OBS-3) ; `guard_campaign_business_rules` (OBS-1) ; `complete_user_onboarding` (S-05 et adresse publique : MP-2) |
| **Justifié** (consigné le 2026-12-06, § 4.7) | 1 | `rls_auto_enable` (plateforme Supabase) |
| **Clos pour les vérifications locales** (décision du propriétaire du 2026-12-06) | 1 | `lookup_order_for_delivery` (OBS-4) : option A (le jeton identifie la commande, il ne prouve pas la remise) ; preuve 14/14 sur banc (`docs/pilotage-missions-A-B.md` § 10.2, point 5). La clôture porte sur les essais locaux : elle ne dit pas que la 038 ou une autre correction est appliquée en production |
| **Conforme** | 37 | les autres, dont 13 avec un risque faible accepté (messages « introuvable » / « non autorisé » qui distinguent l'existence d'un identifiant UUID) |

* Les six fonctions « à durcir » hors `complete_user_onboarding` sont corrigées par une seule migration préparée, **`supabase/pending/20261203000038_security_definer_hardening.sql`**, avec son retour arrière et un test SQL de banc. `complete_user_onboarding` l'est par **`supabase/pending/20261203000039_mp2_onboarding_type_explicite.sql`** (MP-2, banc 8/15 → 15/15 → 8/15). Rien n'est appliqué.
* La place de la 038 dans l'ordre est vérifiée au § 5 : elle redéfinit `guard_campaign_business_rules`, que MP-5 doit aussi modifier.
* Trois points que le tableau D1 laissait « à confirmer » sont levés par le relevé (§ 3, n° 32, 43, 45).
* Aucune correction ne demande de modifier le Web ni le mobile.

## 2. Verdicts proposés (46 fonctions)

Priorité 1 : exécutable sans compte. Priorité 2 : par tout utilisateur connecté. Priorité 3 : par aucun client.

| N° | P. | Fonction | Verdict proposé | Justification ou correction |
| :---: | :---: | :--- | :--- | :--- |
| 1 | 1 | `can_company_view_demand` | Conforme | Aide de politique ; vrai seulement si l'appelant est membre de la société |
| 2 | 1 | `current_user_role` | Conforme | Ne lit que le profil de l'appelant |
| 3 | 1 | `is_company_admin_or_owner` | Conforme | `user_id = auth.uid()` |
| 4 | 1 | `is_company_member` | Conforme | `user_id = auth.uid()` |
| 5 | 1 | `is_company_member_or_creator` | Conforme | Refus si `auth.uid()` est nul |
| 6 | 1 | `reseller_has_order_on_company_product` | **À durcir** (S-09) | 038 § 1 : faux si `p_reseller_id ≠ auth.uid()` ; signature et droits conservés (la politique `company_products_select` l'appelle avec `auth.uid()`, relevé 01) |
| 7 | 1 | `reseller_has_order_or_demand_on_production` | **À durcir** (S-09) | 038 § 1 : idem, politique `productions_select` |
| 8 | 1 | `rls_auto_enable` | **Justifié** (consigné le 2026-12-06) | Fonction de la plateforme (§ 4.7) ; ne pas la modifier |
| 9 | 2 | `admin_set_company_verification` | Conforme | Réservée à l'administration par contrôle interne |
| 10 | 2 | `auth_user_has_password` | Conforme | Ne lit que le compte de l'appelant |
| 11 | 2 | `cancel_order_and_release_reservation` | Conforme, risque faible accepté | Messages distincts « introuvable » / « non autorisé » pour un UUID connu |
| 12 | 2 | `complete_user_onboarding` | **À durcir** (S-05 ; adresse publique) | MP-2 préparée et répétée (`20261203000039`) : type de revendeur explicite et valide obligatoire ; `companies.email` n'est plus alimentée avec l'adresse de connexion (décision du propriétaire du 2026-12-03 : adresse publique distincte, saisie par la Société). Elle est lisible par tout utilisateur connecté (`companies_select_active`), d'où la correction. Hors MP-2 : adresses déjà copiées en production (correction de données, décision distincte) ; repli du téléphone de la société sur celui du compte (non décidé) |
| 13 | 2 | `confirm_order_delivery` | Conforme, risque faible accepté | idem n° 11 |
| 14 | 2 | `create_custom_product_and_associate` | Conforme | Appartenance à la société (`is_company_member`) ou administration vérifiée avant toute écriture ; produit créé privé à cette société (`is_global = FALSE`) |
| 15 | 2 | `create_order_from_demand_response` | **À durcir** (OBS-2) | 038 § 3 |
| 16 | 2 | `create_order_with_reservation` | Conforme, risque faible accepté | Le statut révélé est celui d'une campagne dont l'UUID est connu ; les campagnes actives sont déjà publiques |
| 17 | 2 | `demand_response_target_is_valid` | **À durcir** (OBS-3) | 038 § 4 |
| 18 | 2 | `get_campaign_stock_summary` | **À durcir** (S-10) | 038 § 2 ; aucun appel actif (Web : `getCampaignAvailableStock` sans appelant ; mobile : jamais) |
| 19 | 2 | `get_campaigns_available_quantity` | Conforme | Session exigée ; campagnes `active` et effectivement ouvertes seulement ; revendeurs, administration et membres de la société ; seule la quantité disponible agrégée est renvoyée (déjà affichée dans le flux), les autres campagnes sont omises ; 200 identifiants au plus |
| 20 | 2 | `get_productions_campaign_availability` | Conforme | Session exigée ; productions de la société de l'appelant (ou administration) seulement, les autres omises ; 200 identifiants au plus |
| 21 | 2 | `lookup_order_for_delivery` | **Clos (vérifications locales, 2026-12-06)** | § 4.5 ; option A ; preuve 14/14 : `docs/pilotage-missions-A-B.md` § 10.2, point 5 ; 038 § 5 facultatif, non tranché ; jeton conservé ; FUT-04 non lancé ; rien d'appliqué en production |
| 22 | 2 | `notify_company_on_demand_received` | Conforme, risque faible accepté | idem n° 11 |
| 23 | 2 | `notify_reseller_of_demand_response` | Conforme, risque faible accepté | idem n° 11 |
| 24 | 2 | `notify_resellers_on_campaign_opened` | Conforme, risque faible accepté | idem n° 11 |
| 25 | 2 | `set_user_intended_role` | Conforme | Ne modifie que le profil de l'appelant |
| 26 | 2 | `update_destination_arrival_date` | Conforme, risque faible accepté | idem n° 11 |
| 27 | 2 | `update_destination_order_deadline` | Conforme, risque faible accepté | idem n° 11 |
| 28 | 2 | `update_order_status` | Conforme, risque faible accepté | idem n° 11 |
| 29 | 3 | `authorize_campaign_reopening` | Conforme | Aucun client ne peut l'exécuter |
| 30 | 3 | `check_and_close_expired_campaigns` | Conforme | Opération technique identifiée exigée |
| 31 | 3 | `check_global_product_image_protection` | Conforme | Déclencheur |
| 32 | 3 | `check_profile_creation_role` | Conforme (point levé) | Relevé 02 : `anon` n'a pas `INSERT` sur `profiles` ; `authenticated` est limité par `profiles_insert_own` (`auth.uid() = id`) |
| 33 | 3 | `fn_populate_order_item_snapshots` | Conforme | Relevé 02 : aucun client n'a `INSERT` sur `order_items` (lecture seule) |
| 34 | 3 | `fn_populate_order_snapshots` | Conforme | Relevé 02 : aucun client n'a `INSERT` sur `orders` |
| 35 | 3 | `get_campaign_consumed_quantity` | Conforme | `service_role` seulement |
| 36 | 3 | `get_production_committed_quantity` | Conforme | `service_role` seulement |
| 37 | 3 | `get_production_reserved_quantity` | Conforme | `service_role` seulement |
| 38 | 3 | `guard_campaign_business_rules` | **À durcir** (OBS-1) | 038 § 6 |
| 39 | 3 | `guard_campaign_consistency` | Conforme | Après 038, l'appartenance est vérifiée avant lui par n° 38 |
| 40 | 3 | `guard_campaign_destination_reopening` | Conforme, risque faible accepté | Un refus peut indiquer qu'une campagne a expiré |
| 41 | 3 | `guard_production_commitments` | Conforme | Déclencheur `BEFORE UPDATE` (032) ; `EXECUTE` retiré à `PUBLIC`, `anon` et `authenticated` ; ne s'exécute que sur une ligne que la clause `USING` de la politique de mise à jour de `productions` laisse modifier : à la différence d'OBS-1 (insertion), aucun message ne parvient à une autre société |
| 42 | 3 | `guard_production_quantity` | Conforme | Déclencheur de mise à jour (031, lit `OLD`) : même raisonnement que n° 41 |
| 43 | 3 | `handle_new_company_created` | Conforme (point levé) | Relevé 02 : `authenticated` n'a pas `INSERT` sur `companies` ; une société n'est créée que par `complete_user_onboarding` |
| 44 | 3 | `handle_new_user_registration` | Conforme | N'écrit que le profil du nouveau compte |
| 45 | 3 | `prevent_profile_role_escalation` | Conforme (point levé) | Relevé 02 : `UPDATE` de `profiles` limité aux colonnes `avatar_url`, `avatar_cloudinary_public_id`, `full_name`, `phone`, `updated_at` ; `role` et `onboarding_status` ne sont pas modifiables par un client ; `anon` n'a pas `UPDATE` |
| 46 | 3 | `technical_operation_identity` | Conforme | Renvoie NULL pour une session cliente |

## 3. `search_path`

33 fonctions ont `public, pg_temp`, 12 ont `''`, `rls_auto_enable` a `pg_catalog`. `public, pg_temp` est acceptable tant qu'`anon` et `authenticated` ne peuvent rien créer dans `public` (relevé 13, R-2 : confirmé). L'alignement sur `''` reste l'option D-11 ; la 038 ne change le `search_path` d'aucune fonction (`guard_campaign_business_rules` garde `''`, toutes ses références sont qualifiées).

## 4. Analyse des fonctions « À examiner »

### 4.1 S-09 — `reseller_has_order_on_company_product`, `reseller_has_order_or_demand_on_production`
* **Constat** : `EXECUTE` pour `PUBLIC`, `anon` et `authenticated` [P 2026-12-03]. Le revendeur est un paramètre : n'importe qui, même sans compte, peut tester si un revendeur dont il connaît l'identifiant a commandé ou demandé sur une production.
* **Pourquoi pas un `REVOKE`** : les politiques `company_products_select` et `productions_select` (tous rôles) appellent ces fonctions ; sans droit d'exécution, la lecture du flux échouerait pour `anon`.
* **Correction (038 § 1)** : `COALESCE(p_reseller_id = auth.uid(), false) AND …`. Réponse strictement fausse pour un autre revendeur et pour `anon` (une première écriture renvoyait NULL sans session ; le banc l'a relevé, § 5.1). Les deux politiques passent `auth.uid()` (relevé 01) : leur résultat ne change pas.

### 4.2 S-10 — `get_campaign_stock_summary`
* **Constat** : tout utilisateur connecté lit volume commercialisable, réservé et disponible de n'importe quelle campagne, brouillons compris.
* **Correction (038 § 2)** : membres de la société de la campagne et administration ; même message qu'une campagne inexistante. Aucun appel actif : rien ne change pour le Web ni pour le mobile, qui lit la disponibilité par `get_campaigns_available_quantity`.

### 4.3 OBS-2 — `create_order_from_demand_response`
* **Constat** (kit D, reproduit en local) : un revendeur étranger à la demande, qui connaît l'identifiant d'une proposition, apprend son statut (« Statut : proposed ») et son prix (« … (987.65 au lieu de 1) ») avant d'être refusé.
* **Correction (038 § 3)** : le contrôle « cette proposition correspond à votre demande » passe juste après la lecture de la proposition, avant les contrôles de statut et de prix. Le revendeur propriétaire garde exactement les mêmes messages.

### 4.4 OBS-3 — `demand_response_target_is_valid`
* **Constat** : aucune vérification de l'appelant ; tout utilisateur connecté peut savoir si une production appartient à une société, si une demande est ouverte, si les produits correspondent et à qui une demande est adressée.
* **Pourquoi pas un `REVOKE`** : le déclencheur `guard_demand_response_write` est `SECURITY INVOKER` ; il exécute la fonction avec les droits de la société qui propose.
* **Correction (038 § 4)** : hors de la société (membre ou créateur) et de l'administration, la fonction répond toujours la même première phrase, quels que soient les identifiants. Le déclencheur n'est pas concerné : la politique d'insertion des propositions exige déjà l'appartenance.

### 4.5 OBS-4 — `lookup_order_for_delivery` et le jeton du QR
* **Constat** : la fonction renvoie `qr_code_token` à la société vendeuse, alors que la feuille de route (§ 5.11, § 10.3) exclut le jeton côté Société.
* **Ce que le jeton permet** : rien de plus que ce que la société peut déjà faire. `confirm_order_delivery(p_order_id, p_notes)` ne demande que l'identifiant de la commande ; la société retrouve une commande aussi par son numéro ; et la politique `orders_select` lui ouvre déjà la ligne entière, jeton compris (le Web le lit dans `getCompanyOrders` et `getCompanyOrderById`, sans l'afficher : `DeliveryConfirmationModal` ne l'utilise pas). Le jeton ne sert qu'à identifier la commande au scan.
* **Lecture de BR-ORD-07** : règle d'interface (« n'affiche jamais le QR »), respectée par le Web et par le mobile.
* **Statut (décision du propriétaire du 2026-12-03)** : **ouvert**, jusqu'à ce que le rôle exact du jeton et les conséquences de son exposition à la Société soient arrêtés. Comportement actuel, risque, effet sur la livraison et comportement proposé après correction : `docs/pilotage-missions-A-B.md` § 10.2. Le jeton et le QR sont conservés : aucune suppression sans validation. Le § 5 de la 038 (jeton renvoyé à NULL par la recherche) reste facultatif et non tranché ; le mobile ne lit jamais ce jeton côté Société (test de la couche Supabase).
* **Second message du 2026-12-03** : **option A retenue** (moyen d'identification, pas preuve de remise) ; FUT-04 n'est pas lancé. **Preuve demandée, faite** : `supabase/tests/obs4_qr_token_isolation_test.sql`, une société B munie du jeton, du numéro et de l'identifiant d'une commande de A ne trouve, ne lit, ne modifie, ne confirme ni n'annule rien ; la commande de A reste intacte ; l'acheteur et la société A gardent leur usage. **14/14** dans les sept états de l'essai combiné (avant la 038, après 038, MP-6, MP-5, après chaque retour arrière). Le critère posé est rempli ; la clôture reste votre décision.
* **Clôture (décision du propriétaire du 2026-12-06)** : OBS-4 est **clos pour les vérifications locales**. Cette clôture ne signifie pas que des corrections sont appliquées en production : la 038 (dont le § 5 facultatif, non tranché) reste préparée et non appliquée ; à rejouer sur la production, après application, avec le même test (`obs4_qr_token_isolation_test.sql`) au moment de G1.

### 4.6 OBS-1 — `guard_campaign_business_rules`
* **Constat** (kit D) : ce déclencheur passe avant `trg_guard_campaign_consistency` (ordre alphabétique) et avant le contrôle RLS `WITH CHECK`. Une société B qui crée une campagne sur la production privée de A, ou au nom de A, reçoit un message qui révèle le statut ou le volume de la production de A.
* **Correction (038 § 6)** : au début du déclencheur, l'appelant doit être membre de la société de la campagne (ou administrateur ; sans utilisateur, contrôle sans objet), puis la production doit appartenir à cette société ; les deux contrôles passent avant toute lecture. Messages : « Vous ne pouvez gérer que les campagnes de votre exploitation. » (SQLSTATE 42501, `FORBIDDEN` sur le mobile) et le message déjà employé par `guard_campaign_consistency`.

### 4.7 `rls_auto_enable()` (analyse close)
* Fonction de déclencheur d'événement de la plateforme (`ensure_rls`, `ddl_command_end`), `search_path = pg_catalog`, aucune donnée renvoyée, aucune entrée cliente dans son SQL dynamique (§ 6.4 du rapport 0.2c).
* Les droits `EXECUTE` sont sans effet : PostgreSQL refuse l'appel direct d'une fonction de déclencheur.
* **Verdict proposé** : « à justifier », accepté comme élément de la plateforme ; ne pas la modifier. Voie recommandée pour le consigner : colonnes « Verdict » et « Justification » du CSV (sans toucher au kit).
* À retenir : son échec n'est que journalisé ; la règle « chaque migration active la RLS explicitement » reste nécessaire.
* **Verdict consigné (décision du propriétaire du 2026-12-06)** : **justifié — fonction de la plateforme Supabase, conservée sans modification.** Justifications : (1) fonction de déclencheur d'événement (`RETURNS event_trigger`, appelée par `ensure_rls` sur `ddl_command_end`) : les droits `EXECUTE` de `PUBLIC`, `anon`, `authenticated` sont sans effet, PostgreSQL refusant l'appel direct d'une fonction de déclencheur ; (2) `search_path = pg_catalog` ; (3) son SQL dynamique ne reçoit que l'identifiant fourni, déjà qualifié et cité, par `pg_event_trigger_ddl_commands()` : aucune entrée d'un client ; (4) aucune donnée renvoyée ; (5) son seul effet est d'activer la RLS sur les tables créées dans `public`, ce qui va dans le sens de la sécurité. Réserve : un échec n'est que journalisé, d'où la règle maintenue « chaque migration active la RLS explicitement ».
* **Preuves conservées, non modifiées** : lecture de la définition dans `base.sql` de la sauvegarde `2026-12-02_225833Z` (volume R:, lecture seule) ; empreinte identique à la production établie par B3 sur la copie restaurée (volume S:) ; tableau D1 du relevé scellé `S:\lot-0.2c\releve-2026-12-03_094708Z\revue-security-definer\revue-security-definer.csv` (`eb967c0c…`) ; constats détaillés : `docs/lot-0.2c-derive-consolidee-report.md` § 6.4. Le CSV n'est pas modifié (aucune écriture sur S:) : le verdict est consigné ici, ce qui était la voie demandée.

## 5. Migration 038 préparée

* Fichiers : `supabase/pending/20261203000038_security_definer_hardening.sql`, `….rollback.sql`, `supabase/tests/security_definer_hardening_038_test.sql`.
* Construction : chaque fonction est reprise de sa dernière migration (021, 030, 031, 032), puis seules des lignes marquées « 038 » sont ajoutées ou déplacées (générateur à remplacements uniques). Signatures, types de retour, propriétaire et droits sont conservés (`CREATE OR REPLACE`).
* Place dans l'ordre : après G1, avec MP-6 (placement conservé par le propriétaire le 2026-12-03). La vérification des dépendances (`docs/pilotage-missions-A-B.md` § 10.1) impose une précision : la 038 doit passer **avant MP-5** (n° 10), qui modifie la même fonction `guard_campaign_business_rules`, et avant l'option R-2 de MP-6. Indépendante de W1, W2 et du mobile. MP-6 garde S-12 (zones de livraison), non traité ici.
* Répétition sur banc : § 5.1.

### 5.1 Résultats du banc

Banc jetable du kit (PostgreSQL 17.11 local, base `depot` = les 34 migrations du dépôt), construit et détruit par `D:\radiza-mission-a\banc-038.ps1` (hors dépôt, kit inchangé), le 2026-12-03 ; aucune connexion à Supabase. Sorties : `D:\radiza-mission-a\sorties\` (premier passage rangé dans `passage-1\`).

| Étape | Résultat |
| :--- | :--- |
| Test 038 avant la migration | **10/19** : les 9 fuites sont reproduites (S-09 ×3, S-10, OBS-1 ×2, OBS-2, OBS-3, OBS-4) ; les 10 contrôles de non-régression passent |
| Application de la 038 (une transaction, rôle `postgres`) | code 0 |
| Test 038 après la migration | **19/19** |
| Suite `security_hardening_030_test.sql` avant / après | 9 contrôles OK ; sorties **identiques** |
| Suite `business_rules_032_test.sql` (rôle `postgres`, comme son en-tête l'exige) avant / après | S0 à S33 OK (34 sections, dont les campagnes D1 à D7 que touche OBS-1) ; sorties **identiques** |
| Retour arrière (une transaction) | code 0 |
| Test 038 après le retour arrière | **10/19**, mêmes 9 échecs qu'avant : définitions d'origine rétablies |
| Banc | détruit, aucun reste |

* **Premier passage** (même jour) : 18/19 après la migration. L'expression S-09 renvoyait NULL au lieu de faux pour un visiteur sans compte (aucune fuite : une politique traite NULL comme un refus). Corrigée en `COALESCE(…, false)`, migration régénérée, puis second passage ci-dessus.
* La suite 032 s'arrêtait en S6 au premier passage parce que le banc la lançait avec `admin_banc` ; elle exige une session `postgres` (opération technique identifiée).
* **`phase16_qr_and_delivery_test.sql` n'est plus lancée** : elle est périmée depuis la migration 030, car elle crée une commande sans identité (ligne 121, « Authentification requise pour passer commande. ») et s'arrête avant tout code touché par la 038, à l'identique avant et après. Son seul contrôle de `lookup_order_for_delivery` (code inconnu, aucune ligne) est couvert par « NR OBS-4 » du test 038. Sa remise à jour est hors de cette mission.

## 6. Mises à jour proposées de l'audit et de la feuille de route (non appliquées)

En plus des repères [P] et [V] du rapport 0.2c (§ 5), à appliquer en une fois après validation :
1. Audit § 2.1 : S-09 et S-10 « correction préparée (038) » ; ajouter OBS-1 à OBS-4 avec leur verdict.
2. Feuille de route § 8.6 (MP-6) : S-09 et S-10 traités par la 038 ; MP-6 se réduit à S-12 et aux options D-11.
3. Feuille de route § 2.2 : « 51 fonctions, dont 46 `SECURITY DEFINER` » [P 2026-12-03].
4. Feuille de route § 5.11 : la revue passe de « première version » à « verdicts proposés » ; clôture à la validation.
5. Feuille de route § 9.3 : insérer la 038 et MP-6 comme un seul bloc après G1 et avant MP-5 (`docs/pilotage-missions-A-B.md` § 10.1) ; précondition de MP-5 et de MP-4 : « garde réelle = 032 + 038 § 6 ».
6. Feuille de route § 10.3 : la règle « jamais `qr_code_token` côté Société » est vérifiée par les tests de la couche Supabase du mobile.
7. Feuille de route § 8.2 (MP-2) : préparée et répétée ; ajoute l'adresse publique de la société (décision du 2026-12-03).

Décisions rendues le 2026-12-03 : OBS-4 maintenu **ouvert** (n° 21) ; adresse publique de la société séparée de l'adresse de connexion (n° 12, MP-2). Second message du même jour : verdicts acceptés comme propositions de travail ; OBS-4 en option A, ouvert jusqu'à preuve (faite : 14/14) ; ordre 038 → MP-6 → MP-5 préféré sous réserve d'un essai combiné (fait : `docs/pilotage-missions-A-B.md` § 10.1, MP-5 et MP-6 écrites, retours arrière identiques). Décisions du 2026-12-06 : OBS-4 clos pour les vérifications locales ; ordre technique proposé 038 → MP-6 → MP-5 conservé ; `rls_auto_enable` consigné ici (§ 4.7). Aucune de ces décisions n'autorise une application en production. Reste ouvert : le § 5 facultatif de la 038 (jeton renvoyé à NULL par la recherche de livraison).
