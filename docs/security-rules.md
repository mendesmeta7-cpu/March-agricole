# RÈGLES DE SÉCURITÉ ET POLITIQUES RLS IMPLÉMENTÉES (docs/security-rules.md)
*Memory Bank — Plateforme Agricole V1 Expérimentale*
*Dernière mise à jour : 2026-12-14 — lot E (ADR-101) : § 3, § 7 et § 10 mis à l'état de la production après la phase 3 (038, MP-6, MP-2, MP-5, MP-3a, MP-4, MP-3b ; ADR-096 à ADR-100), § 11 ajouté (fonctions appelables et signatures) ; mises à jour antérieures : 2026-12-10 (§ 9 et § 10, séance 2, ADR-090) ; 2026-09-09 (Phase 2 Validée et Déployée)*

---

## 1. STATUT DE SÉCURITÉ DE LA BASE DE DONNÉES

Toutes les 17 tables du schéma `public` ont **Row Level Security (RLS) activé sans exception** (`ALTER TABLE ... ENABLE ROW LEVEL SECURITY`).
Les accès anonymes directs aux données privées sont formellement interdits.

---

## 2. FONCTIONS DE SÉCURITÉ HELPER (SECURITY DEFINER)

Pour éliminer les risques de récursion infinie dans les politiques RLS et garantir une évaluation rapide :

```sql
-- Récupération du rôle sans récursion
CREATE OR REPLACE FUNCTION public.current_user_role()
RETURNS VARCHAR AS $$
    SELECT role FROM public.profiles WHERE id = auth.uid();
$$ LANGUAGE sql STABLE SECURITY DEFINER;

-- Vérification de l'appartenance à une entreprise
CREATE OR REPLACE FUNCTION public.is_company_member(p_company_id UUID)
RETURNS BOOLEAN AS $$
    SELECT EXISTS (
        SELECT 1 FROM public.company_members
        WHERE company_id = p_company_id AND user_id = auth.uid()
    );
$$ LANGUAGE sql STABLE SECURITY DEFINER;

-- Vérification des privilèges de gestion d'une entreprise (owner ou admin)
CREATE OR REPLACE FUNCTION public.is_company_admin_or_owner(p_company_id UUID)
RETURNS BOOLEAN AS $$
    SELECT EXISTS (
        SELECT 1 FROM public.company_members
        WHERE company_id = p_company_id 
          AND user_id = auth.uid() 
          AND role IN ('owner', 'admin')
    );
$$ LANGUAGE sql STABLE SECURITY DEFINER;
```

---

## 3. MATRICE COMPLÈTE DES POLITIQUES RLS DÉPLOYÉES

| Table | SELECT | INSERT | UPDATE | DELETE |
| :--- | :--- | :--- | :--- | :--- |
| **`countries`** | `is_active = TRUE` (Public) | Admin | Admin | Admin |
| **`provinces`** | `TRUE` (Public) | Admin | Admin | Admin |
| **`cities`** | `TRUE` (Public) | Admin | Admin | Admin |
| **`profiles`** | Propriétaire (`auth.uid() = id`) ou Admin | Propriétaire (`auth.uid() = id`) | Propriétaire (`auth.uid() = id`) | Admin |
| **`companies`** | `is_active = TRUE` (Profil public) OU Membres de la compagnie OU Admin | Authentifié avec rôle `company` ou `admin` (`created_by = auth.uid()`) | Owner / Admin de l'entreprise OU Admin plateforme | Owner / Admin de l'entreprise OU Admin plateforme |
| **`company_members`** | Membres de l'entreprise OU Admin | Owner / Admin OU Créateur de l'entreprise OU Admin plateforme | Owner / Admin de l'entreprise OU Admin plateforme | Owner / Admin de l'entreprise OU Admin plateforme |
| **`resellers`** | Revendeur lui-même (`auth.uid() = id`) OU Entreprise ayant une commande avec ce revendeur OU Admin | Revendeur lui-même (`auth.uid() = id`) | Revendeur lui-même (`auth.uid() = id`) | Admin |
| **`products`** | `is_global = TRUE AND is_active = TRUE` (Public) OU Membres de l'entreprise créatrice (`is_company_member(created_by_company_id)`) OU Admin | Entreprise membre (produits privés `is_global = FALSE`) OU Admin (produits globaux) | Admin (produits globaux) OU Entreprise créatrice (produits privés `is_global = FALSE`) | Admin uniquement |
| **`company_products`** | `is_active = TRUE` (Public) OU Membres de l'exploitation liée | Membres de l'entreprise (`is_company_member(company_id)`) | Membres de l'entreprise (dénomination, photo, unité, notes) | Membres de l'entreprise |
| **`productions`** | Fiches publiques actives (`is_public = TRUE` et statut actif) OU Membres de l'entreprise | Membres de l'entreprise | Membres de l'entreprise | Membres de l'entreprise |
| **`demands`** | Revendeur auteur (`reseller_id = auth.uid()`) OU Toutes les demandes `active` (vue macro pour entreprises) OU Admin | **Aucune écriture directe depuis MP-3b** (2026-12-14, ADR-100 : INSERT retiré à `anon` et `authenticated`) ; création par `create_general_demand` et `create_production_demand` (MP-3a, `SECURITY DEFINER`, ADR-099). La politique `demands_insert` reste en place, sans droit de table | **Aucune écriture directe depuis MP-3b** (UPDATE retiré) ; modification et annulation par `update_demand` et `cancel_demand` (MP-3a) ; passage à `converted` par `create_order_from_demand_response`. L'administration perd la modification directe par l'API (aucun écran ne l'employait) | Aucune politique : aucun client ne supprime une demande (annulation par statut) — correction D-28, ADR-087 |
| **`campaigns`** | Offres ouvertes (`status = 'active'`) OU Membres de l'entreprise émettrice OU Admin | Membres de l'entreprise émettrice ; création complète en une transaction par `create_campaign_with_destinations` (MP-4, `SECURITY INVOKER` : mêmes politiques et déclencheurs, ADR-099) ; l'insertion directe reste ouverte (D-26 non tranchée) | Membres de l'entreprise émettrice ; quantité minimale au plus égale à la quantité mise en vente, contrôlée en base (MP-5, garde et contrainte `chk_campaign_min_order_le_marketable`, ADR-098) | Membres de l'entreprise émettrice |
| **`campaign_delivery_zones`** | Depuis MP-6 (2026-12-13, ADR-097) : campagne active OU Membres de l'entreprise OU Admin OU Revendeur ayant commandé (règle de `campaign_destinations_select`) ; auparavant `TRUE` (S-12) | Membres de l'entreprise émettrice | Membres de l'entreprise émettrice | Membres de l'entreprise émettrice |
| **`orders`** | Revendeur acheteur (`reseller_id = auth.uid()`) OU Entreprise vendeuse (`is_company_member(company_id)`) OU Admin | Revendeur acheteur (`reseller_id = auth.uid()`) ou RPC sécurisée | Membres de l'entreprise (statuts) OU Revendeur (annulation pending) | Bloqué (Conservation d'audit) |
| **`order_items`** | Revendeur acheteur de la commande liée OU Membres de l'entreprise liée OU Admin | Lié à la commande de l'acheteur ou RPC | Bloqué | Bloqué |
| **`stock_reservations`** | Membres de l'entreprise liée à la campagne OU Revendeur acheteur lié OU Admin | Géré exclusivement par la fonction RPC `create_order_with_reservation` | Géré par la fonction RPC `cancel_order_and_release_reservation` et `confirm_order_delivery` | Bloqué |
| **`audit_logs`** | Auteur de l'action (`actor_id = auth.uid()`) OU Admin | Tout acteur authentifié réalisant une action tracée | Bloqué | Bloqué |

---

## 4. SÉCURITÉ DE LA LIVRAISON ET ISOLATION DU SCAN QR (PHASE 16)

1. **Jeton Opaque `qr_code_token`** :
   - Le token QR est généré avec 24 octets aléatoires cryptographiques (`encode(gen_random_bytes(24), 'hex')`), soit 48 caractères hexadécimaux (migration 016 ; correction D-28, ADR-087).
   - Il n'expose aucune information temporelle ni séquentielle sur la commande.
2. **Isolation Stricte Multi-Sociétés dans `lookup_order_for_delivery`** :
   - Fonction `SECURITY DEFINER` vérifiant que l'utilisateur appelant `auth.uid()` est membre ou créateur de l'exploitation vendeuse, ou administrateur (migration 030, `is_company_member_or_creator` ; correction D-28, ADR-087).
   - Si une entreprise B scanne ou saisit le numéro de commande d'une entreprise A, la fonction renvoie un ensemble vide (`RETURN;`) sans générer d'erreur révélatrice ni exposer le moindre champ (zéro fuite d'information).
3. **Verrouillage Pessimiste & Anti-Double Livraison dans `confirm_order_delivery`** :
   - Verrouille la ligne de commande avec `FOR UPDATE`.
   - Lève une exception immédiate si la commande est déjà en statut `delivered`.
   - Confirme de manière synchrone la réservation de stock liée (`confirmed`).
   - Trace l'identité de l'agent effectuant la remise (`delivered_by`).

Deux buckets ont été créés et configurés dans `storage.buckets` avec politiques RLS associées :

### Bucket `public-assets`
* **Visibilité** : `public = TRUE`
* **Taille maximale par fichier** : 5 MB
* **Types MIME autorisés** : `image/jpeg`, `image/png`, `image/webp` (le SVG est refusé depuis la migration 030 ; correction D-28, ADR-087)
* **Règles RLS** :
  - `SELECT` : Tout public (`bucket_id = 'public-assets'`)
  - `INSERT` : Utilisateurs authentifiés (`auth.role() = 'authenticated'`)
  - `UPDATE` / `DELETE` : Propriétaire du fichier (`auth.uid() = owner`) ou Administrateur

### Bucket `private-documents`
* **Visibilité** : `public = FALSE`
* **Taille maximale par fichier** : 10 MB
* **Types MIME autorisés** : `image/jpeg`, `image/png`, `application/pdf`
* **Règles RLS** :
  - `SELECT` : Propriétaire du document (`auth.uid() = owner`) ou Administrateur plateforme
  - `INSERT` : Utilisateurs authentifiés (`auth.role() = 'authenticated'`)
  - `UPDATE` / `DELETE` : Propriétaire du document (`auth.uid() = owner`) ou Administrateur

---

## 5. CONTRÔLES ANTI-ESCALADE ET INTÉGRITÉ DES RÔLES (MIGRATION 10)

1. **Interdiction de l'auto-attribution admin** :
   Le trigger `check_profile_creation_role` empêche formellement l'insertion de `role = 'admin'` par un utilisateur public lors du signup. Seul un administrateur existant ou un script avec privilège `service_role` peut attribuer ce rôle.
2. **Protection contre l'escalade de privilèges** :
   Le trigger `prevent_profile_role_escalation` lève une exception (`Action interdite : modification non autorisée du rôle utilisateur`) si un utilisateur non-admin tente un `UPDATE` modifiant la colonne `role` dans `public.profiles`.
3. **Assignation automatique du rôle Owner** :
   Le trigger `handle_new_company_created` associe immédiatement le créateur de l'entreprise comme `owner` dans `public.company_members`, éliminant tout blocage RLS d'initialisation et assurant la conformité avec BR-COMP-05.

---

## 6. CRÉATION DES COMPTES ADMINISTRATEURS ET SECRETS (2026-11-01 — ADR-043)

* **Aucun compte administrateur n'est créé par migration.** Le bloc de provisionnement de la migration 14 (mot de passe écrit en clair) est neutralisé.
* **Procédure** : (1) créer le compte dans la console Supabase (Authentication > Users) avec un mot de passe fort et unique ; (2) attribuer le rôle `admin` dans `public.profiles` par un opérateur habilité, depuis le SQL Editor, hors de tout fichier versionné ; (3) consigner l'opération (date, opérateur) hors du dépôt.
* **Secrets** : aucun identifiant (mot de passe, clé, e-mail réel) dans le code, les scripts, les migrations ou la documentation. Les scripts de `scripts/` lisent leur configuration depuis l'environnement du terminal (`scripts/_supabase-env.mjs`) ; ceux qui écrivent refusent le projet de production.
* **Retirer un secret du code ne le révoque pas** : tout secret ayant figuré dans l'historique Git doit être changé à la source.

## 7. MATRICE DES ÉCRITURES APRÈS MIGRATION 30 (ADR-043)

| Table | Écriture directe client | Canal autorisé |
| :--- | :--- | :--- |
| `orders`, `order_items`, `stock_reservations` | ❌ aucune | `create_order_with_reservation`, `create_order_from_demand_response`, `update_order_status`, `cancel_order_and_release_reservation`, `confirm_order_delivery` |
| `audit_logs` | ❌ aucune | fonctions serveur uniquement |
| `notifications` | ❌ création ; ✅ `read_at` seulement | `notify_*`, fonctions métier |
| `demand_responses` | ✅ entreprise propriétaire (`proposed`/`refused`), ❌ revendeur | trigger `guard_demand_response_write` |
| `companies` | ✅ champs de profil seulement ; ❌ création | `complete_user_onboarding`, `admin_set_company_verification` |
| `demands` (depuis MP-3b, 2026-12-14) | ❌ aucune (INSERT et UPDATE retirés à `anon` et `authenticated`) | `create_general_demand`, `create_production_demand`, `update_demand`, `cancel_demand` (MP-3a, notification de la société incluse) ; `create_order_from_demand_response` |
| `campaigns`, zones, destinations, dépôts | ✅ membres de la société (D-26 non tranchée) | création en une transaction par `create_campaign_with_destinations` (MP-4) ; modification par `update_campaign_with_destinations` (032) ; réouverture par `reopen_campaign` ; reports par `update_destination_arrival_date` et `update_destination_order_deadline` |
| Toutes tables | ❌ aucune écriture ni TRUNCATE pour `anon` | — |

Après MP-2 (2026-12-14, ADR-098), `complete_user_onboarding` refuse un revendeur sans type valide (plus de repli `'wholesaler'`) et ne recopie plus l'adresse de connexion ni le numéro privé du compte dans les coordonnées publiques de la société ; les copies existantes ont été retirées par la correction V2 (5 adresses, 5 numéros, 6 sociétés ; 0 copie restante ; ADR-098). Le `DEFAULT 'wholesaler'` de la colonne `resellers.reseller_type` reste en place (hors MP-2, facultatif).

## 8. RÉOUVERTURE, CLÔTURE ET OPÉRATIONS TECHNIQUES (ADR-047 — MIGRATIONS 32 ET 33 APPLIQUÉES EN PRODUCTION, CONSTAT DU 2026-11-24, ADR-076)

* **Clôture** : `check_and_close_expired_campaigns` n'est exécutable ni par `anon`, ni par `authenticated`, ni par `service_role` : seuls le propriétaire et la tâche planifiée la lancent. La 030 est appliquée en production (constat du 2026-11-24, ADR-076) : ces restrictions de droits sont en vigueur. La tâche planifiée est active depuis le 2026-11-07 ; son activation a été autorisée par le propriétaire du projet.
* **Opération technique** : session directe à la base (`session_user` = `postgres` ou `supabase_admin`) avec un motif dans `radiza.technical_reason`. PostgREST se connecte en `authenticator` : une requête API, même avec `service_role`, ne remplit jamais la condition, car elle ne peut pas changer `session_user`. Ce refus reste à vérifier par un véritable appel à l'API.
* **Journal** : `audit_logs.actor_id` référence `profiles` ; une opération système a donc un acteur vide et son identité dans `details` (`actor_type`, `system_actor`, `reason`, `application_name`).
* **Risque ouvert — droits de l'administrateur (BR-ADM-02)** : la supervision est prévue en lecture seule, mais `campaigns_manage`, `campaign_delivery_zones_manage`, `campaign_destinations_all_owner` et `campaign_depots_all_owner` autorisent l'administrateur en écriture. Avec sa session, il peut, par appel direct à l'API, modifier titre, prix, quantité, dates et statut d'une campagne, ainsi que ses zones, destinations et dépôts. Aucun écran ne l'offre, les triggers métier s'appliquent, les prix des commandes restent figés et la réouverture lui est interdite. **Risque non corrigé, hors périmètre de la décision ADR-047.**
* **Mot de passe administrateur** : le mot de passe exposé dans l'historique Git a été changé, testé et confirmé, et la clé temporaire a été révoquée (2026-11-06). L'ancienne valeur reste dans l'historique : ne pas publier cet historique.

---

## 9. NOTES INTERNES DES PRODUITS, DÉPÔTS ET HISTORIQUE (ADR-076 — CORRECTIONS APPLIQUÉES EN PRODUCTION LES 2026-12-09 ET 2026-12-10, ADR-090)

* **État en vigueur (2026-12-10, séance 2)** : historique des migrations rapproché (C1-A, C1-B) : **37 lignes pour 37 fichiers** (S-14 fermé) ; **034 appliquée** : `anon` n'a plus aucun droit sur `campaign_depots` (API publique 401 / 42501), `authenticated` inchangé (S-02 fermé) ; **037 appliquée** : `products_select_active` absente de la production et du dépôt reconstruit (S-03 fermé) ; **035 appliquée** : notes dans `company_product_private_notes`, lisibles et modifiables par les seuls membres de la société ; administrateur, autres sociétés, revendeurs et visiteurs sans accès (tests A1 à A5 réussis en production) ; colonne héritée `company_products.notes` vide et verrouillée (S-01 fermé pour l'accès). **036 non appliquée** : elle supprimera la colonne héritée après le déploiement et l'observation de W1 (D-07). Le texte ci-dessous décrit l'exposition d'origine et les corrections telles que préparées.
* **Notes internes (`company_products.notes`) — exposées jusqu'à la 035 (2026-12-10)** : `anon` a SELECT sur `company_products` et la politique `company_products_select` ouvre les produits actifs ; la colonne est donc lisible par tout visiteur et par les autres sociétés. 0 note au 2026-11-24.
* **Correction préparée (migration 035)** : table `company_product_private_notes` ; RLS avec une seule politique, `is_company_member(company_id)` en lecture et en écriture ; aucun droit pour `anon` ; `authenticated` limité à SELECT, DELETE, INSERT et UPDATE de `company_product_id`, `company_id` et `notes` ; clé composite vers `company_products (id, company_id)` (une note appartient toujours à la société de son produit). La colonne héritée est vidée, puis verrouillée par un déclencheur de détournement (droits de l'appelant) et par `CHECK (notes IS NULL)`. La migration 036 la supprime après le déploiement du Web.
* **Administrateur** : aucun accès aux notes internes. **Décision D-05 rendue** (« aucun accès », ADR-087, 2026-12-06), vérifiée en production le 2026-12-10 (test A4).
* **Dépôts (migration 034)** : retire SELECT à `anon` sur `campaign_depots` ; `authenticated` inchangé. Aucune page publique de la version déployée ne lit les dépôts (visites anonymes réelles du 2026-11-24).
* **Politique `products_select_active` (migration 037)** : absente de la production mais recréée par la 008 sur toute base reconstruite depuis le dépôt, où elle exposerait les produits privés actifs. La 037 la supprime (sans effet en production).
* **Privilèges par défaut du schéma `public`** : toute nouvelle table créée par `postgres` reçoit SELECT pour `anon` ; chaque nouvelle migration doit retirer explicitement les droits inutiles (exemple : 035).

---

## 10. AUDIT D'INTÉGRATION SUPABASE (ADR-084 — CONSTATS DU 2026-11-29 ; ÉTAT AU 2026-12-14, ADR-101)

Détail, preuves et corrections : `docs/supabase-integration-audit.md` (état des constats en tête du document, puis le constat d'origine du 2026-11-29, inchangé). Les sections 3 et 7 décrivent l'état en vigueur après la phase 3.

* **Fermés en production** :
  * **S-01** pour l'accès (035, 2026-12-10) ; la colonne héritée sera supprimée par la 036 ;
  * **S-02** (034) et **S-03** (037), 2026-12-09 ; **S-14** (C1-A, C1-B, 2026-12-09 ; historique 44 lignes pour 44 fichiers au 2026-12-14) ;
  * **S-09** et **S-10** (038, 2026-12-13, ADR-096) : les aides `reseller_has_order_*` ne répondent que pour l'appelant, qu'elles restent exécutables par `anon` ou non ; `get_campaign_stock_summary` est réservée aux membres de la société et à l'administration ;
  * **S-12** (MP-6, 2026-12-13, ADR-097) ;
  * **S-05** (MP-2, 2026-12-14, ADR-098) et **S-08** (MP-5, même jour) ;
  * **S-04** (MP-3a, ADR-099, puis MP-3b, ADR-100, 2026-12-14) : une demande ne s'écrit plus que par les fonctions ; droits de table relevés : `anon` SELECT et MAINTAIN, `authenticated` SELECT, DELETE et MAINTAIN (aucune politique DELETE : aucune ligne supprimable).
* **Fermé en partie** : **S-07** (MP-4, 2026-12-14) : la création transactionnelle existe et le Web l'emploie ; l'insertion directe dans `campaigns` reste permise aux membres de la société (D-26 non tranchée) ; le Web garde son chemin direct seulement si la fonction manque.
* **Fermé pour le processus, avec risque résiduel accepté** : **S-13** : sauvegardes complètes scellées sur R: (dernière : `2026-12-14_022501Z`), restauration prouvée (R1, B3) ; aucun support indépendant (E-01, ADR-088).
* **Ouverts** :
  * **S-06** (middleware non compilé ; option A décidée, lot dédié avant G5, ADR-092 ; **corrigé le 2026-12-15, ADR-103** ; recette connectée sur l'essai conforme et lot validé le 2026-12-18 ; **déployé le 2026-12-18 (W3)** ; fermé après la recette en ligne, reportée aux recettes finales) ;
  * **S-11** (envois Storage `public-assets` non rattachés à la société ; MP-7, attend D-14) ;
  * **S-15** (réglages Auth « À relever », SMTP de production, protection contre les mots de passe divulgués désactivée) ;
  * revue `SECURITY DEFINER` à clore (G5), dont les 7 fonctions exécutables par `anon` (§ 11) ;
  * vue `v_market_demands_aggregated`, seule erreur du Security Advisor (décision § 5.3 n° 4 et n° 10 du pilotage) ;
  * droits d'écriture de l'administrateur sur les campagnes (§ 8, risque non corrigé).
* **Security Advisor** (2026-12-14, après MP-3b) : 1 erreur, 41 avertissements, 1 information. Les 4 avertissements ajoutés par MP-3a sont voulus (fonctions `SECURITY DEFINER` exécutables par `authenticated` seulement).
* **Session Web** : middleware non compilé (S-06) ; protection assurée par les layouts et par RLS. Correction du 2026-12-15 (ADR-103), déployée le 2026-12-18 (W3) : `src/middleware.ts` rafraîchit la session à chaque requête et aiguille les espaces (`src/lib/auth/routeGuard.ts`). Les layouts, les contrôles des actions serveur et la RLS restent les protections de fond ; les actions serveur ne sont jamais redirigées par le middleware.
* **Règle pour le mobile** : clé publique seulement ; aucune route serveur appelée par le mobile n'utilise `service_role` ; toute route `/api/mobile/v1` crée son client Supabase avec le jeton de l'utilisateur, pour que RLS s'applique. Les écritures du mobile restent refusées sur le téléphone par le verrou `mobile/src/services/supabase/writeGate.ts` (G2 : consultation seulement) ; ce verrou s'ajoute aux droits de la base sans les remplacer, et un risque n'est jamais considéré comme résolu parce que le mobile est verrouillé.

---

## 11. FONCTIONS APPELABLES ET SIGNATURES (LOT E, 2026-12-14, ADR-101)

* **Référence** : `tests/fixtures/rpc-signatures-production.json`, relevé en lecture seule de `pg_proc` en production le 2026-12-14 après MP-3b : 41 fonctions appelables du schéma `public`, une seule version par nom (aucune surcharge). Pour chacune : paramètres dans l'ordre, nombre de paramètres avec défaut, mode (`SECURITY DEFINER` ou `INVOKER`), droit EXECUTE de `anon` et de `authenticated`, volatilité.
* **Contrôle permanent** : `tests/unit/rpcSignatures.test.ts` lit le code du Web et du mobile (50 appels nommés, 25 fonctions distinctes au 2026-12-14) et vérifie que chaque fonction appelée existe, est exécutable par `authenticated`, ne reçoit aucun paramètre inconnu et reçoit tous ses paramètres sans défaut ; que les migrations du dépôt définissent les 41 fonctions avec les mêmes paramètres ; que les lectures ouvertes par le verrou mobile (`READ_ONLY_RPCS`) n'écrivent rien. Seules deux enveloppes génériques du mobile (`db.rpc(fn, args)` de `demands.ts` et de `writeGate.ts`) n'ont pas de nom écrit ; leurs appelants sont vérifiés.
* **Exécutables par `anon`** (7, aides des politiques RLS, jamais appelées par les clients) : `can_company_view_demand`, `current_user_role`, `is_company_admin_or_owner`, `is_company_member`, `is_company_member_or_creator`, `reseller_has_order_on_company_product`, `reseller_has_order_or_demand_on_production`. Le Security Advisor compte aussi `rls_auto_enable` (fonction de déclencheur d'événement, verdict « justifié », revue § 4.7). Leur maintien ou leur fermeture relève de la revue `SECURITY DEFINER` (G5).
* **Fermées aux deux rôles** : `authorize_campaign_reopening`, `check_and_close_expired_campaigns` (tâche planifiée), `get_campaign_consumed_quantity`, `get_production_committed_quantity`, `get_production_reserved_quantity`, `technical_operation_identity` ; aucune n'est appelée par le Web ou le mobile (vérifié par le test).
* **Fermée au visiteur** : `get_campaigns_available_quantity` (038) : une page visiteur affiche la disponibilité comme inconnue, jamais 0.
* **`lookup_order_for_delivery`** : marquée VOLATILE (valeur par défaut, jamais déclarée) mais ne fait que lire ; le verrou mobile la traite comme une lecture.
* **`notify_company_on_demand_received`** : plus appelée par le Web depuis le lot E (la notification est faite dans les fonctions de MP-3a) ; reste exécutable par `authenticated`. Elle est encore appelée en interne par les fonctions de MP-3a (propriétaire `postgres`) : retirer le droit de `authenticated` ne les gênerait pas. Candidate de la revue `SECURITY DEFINER` (G5), par une migration à autoriser.

---

## 12. CONTRÔLES PRÉPARÉS PAR LES MIGRATIONS 045 À 052 (2026-12-18 — APPLIQUÉS SUR L'ESSAI, PAS EN PRODUCTION, ADR-106)

| Objet | Contrôle | Qui |
| :--- | :--- | :--- |
| `demand_responses.estimated_delivery_date` (045) | Refus d'une date antérieure à la date locale du jour de la société ; fuseau inconnu → refus | Appels clients (`anon`, `authenticated`) ; aucun droit nouveau |
| Insertion dans `campaigns` (047) | Refus hors de la fonction MP-4 (réglage local de transaction posé par MP-4 seulement) | Appels clients ; fonctions serveur non concernées |
| Ouverture d'une campagne (047) | Notification dans la même transaction ; échec → ouverture annulée | Tout appel avec un utilisateur |
| `company_demand_trend` (050) | `SECURITY DEFINER`, `search_path` vide ; compte Société membre ou créateur de la société ; sinon 42501 ; `anon` sans droit d'exécution ; totaux seulement, aucun identifiant | `authenticated` |
| `account_deletion_requests` (051) | RLS : lecture par l'auteur et par l'administration ; aucune écriture directe | Fonctions seulement |
| `request_account_deletion`, `cancel_account_deletion_request` (051) | Utilisateur connecté (Société ou Revendeur), sur son propre compte | `authenticated` |
| `process_account_deletion` (051) | Administration seulement ; note obligatoire pour un refus ; exécution refusée pendant une activité commerciale en cours | `authenticated` (rôle admin vérifié) |
| `process_account_deletion` (053, **préparée, non appliquée**) | Mêmes droits ; efface en plus le téléphone, l'e-mail et l'adresse de la société dont l'utilisateur était le dernier membre, et l'adresse de livraison et la note du revendeur dans ses commandes passées | `authenticated` (rôle admin vérifié) |
| `public_assets_insert_auth` (052) | Dossiers `logos`, `productions`, `company-products` : deuxième segment = société de l'appelant ; `catalog` : administration | `authenticated` |

**Constat à décider (ADR-106)** : la politique `demands_select` laisse une société lire une demande générale adressée à une autre société (`demand_type = 'general'` avec `target_company_id` renseigné). Aucun cas réel connu (MP-3a écrit toujours `target_company_id` nul pour une demande générale). La tendance 4B exclut ces demandes.

**Revue des fonctions `SECURITY DEFINER` (2026-12-18)** : aucune migration ; les fonctions d'aide appelées par les politiques de lecture publique doivent rester exécutables par `anon`.

## 13. LIENS D'E-MAIL ET SESSION DÉJÀ OUVERTE (N-3, 2026-12-19 — CODE LOCAL, NON DÉPLOYÉ)

Cas : un lien de confirmation ou de récupération est ouvert dans un navigateur où **un autre compte** est déjà connecté (navigateur partagé, lien transféré). Exigence du porteur du projet (2026-12-19) : aucune session existante n'est utilisée à tort, et aucun espace ni aucune donnée d'un autre compte n'est accessible à la personne qui suit le lien.

| Étape | Contrôle |
| :--- | :--- |
| Page `/auth/confirm` (N-2) | Ne vérifie rien ; si un cookie de session est présent, elle avertit qu'une session ouverte sera fermée, **sans lire ni afficher l'identité** du compte connecté |
| Route `/auth/confirm/verify` (N-2) | Ferme la session déjà ouverte (`signOut({ scope: "local" })` et purge des cookies) **avant** `verifyOtp` ; un échec renvoie vers `/login?error=…` sans aucune session ; une confirmation d'inscription réussie ferme aussi la nouvelle session (connexion explicite) ; une récupération réussie n'ouvre que la session du compte qui a suivi le lien |
| Middleware, `/login?error=confirmation_expired \| recovery_expired \| invalid_link \| access_denied` | Si une session est ouverte : effacement de ses cookies et affichage de la page de connexion avec son message, **jamais de renvoi vers l'espace** du compte connecté (couvre aussi l'ancienne route `/auth/callback` des modèles d'e-mail d'origine) |

Effet voulu : la personne qui suit le lien dans un navigateur partagé déconnecte le compte qui y était ouvert. Tests : `tests/unit/routeGuard.test.ts` et `tests/unit/authConfirm.test.ts`. Essai réel avec une session ouverte : pendant la recette N-2.

## 14. REFUS D'UNE PROPOSITION ET TÉLÉPHONES ENREGISTRÉS (2026-12-27 — 054 SUR L'ESSAI SEULEMENT, 055 NON APPLIQUÉE)

**Aucune politique RLS existante n'est modifiée.** Le tableau du § 7 reste exact : le revendeur n'écrit pas dans `demand_responses`.

| Objet | Règle | Accès |
| :--- | :--- | :--- |
| `refuse_demand_response` (054) | `SECURITY DEFINER`, `search_path` vide ; rôle revendeur et auteur de la demande ; proposition étrangère = « introuvable » ; ligne verrouillée ; trace dans `audit_logs` | `authenticated` |
| Colonnes du refus (054) | Écriture directe refusée, société et administration comprises | Fonction seulement |
| Propositions terminées (054) | Refusée, annulée, retirée ou commandée : aucune modification depuis un compte connecté, administration comprise ; aucune suppression. La proposition suivante est une autre ligne (ADR-112) | Déclencheur `guard_demand_response_write` ; aucun droit `DELETE` |
| Une seule réponse en cours (054) | Deux envois simultanés d'une même société ne créent jamais deux propositions en attente | Index unique partiel `uq_demand_responses_current` |
| Dates d'une proposition (054) | Écrites par le serveur ; celles d'un client sont ignorées | Déclencheur `guard_demand_response_write` |
| `push_devices`, `push_deliveries` (055) | RLS activée **sans politique**, droits retirés : aucune lecture ni écriture directe | Fonctions seulement |
| `register_push_device`, `unregister_push_device` (055) | Son propre téléphone seulement ; dix par compte au plus ; lié à la session en cours | `authenticated` |
| `claim_push_deliveries`, `record_push_results`, `pending_push_receipts` (055) | Destinataire lu dans `notifications.user_id`, jamais fourni par l'appelant | `service_role` (fonction du serveur) |
| Fonction `push-notifications` | Sans vérification de jeton : l'appelant est la base, reconnue par un secret partagé que la fonction contrôle elle-même | Secret dans Vault et dans les secrets de la fonction, jamais dans Git |

**Lectures inchangées** : la société lit ses seules propositions, le revendeur celles de ses demandes. Une société ne lit pas les propositions d'une autre.

**Mobile, Radiza Essai seulement** : ces écritures sont ouvertes dans `RECETTE_ESSAI_WRITE_POLICY`, et fermées dans `G2_WRITE_POLICY` (production). **Web** : « Refuser » appelle la même fonction et n'apparaît que si la base a la 054.
