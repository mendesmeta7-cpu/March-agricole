# REGISTRE DES DÉCISIONS D'ARCHITECTURE ET MÉTIER (docs/decisions-log.md)
*Memory Bank — Plateforme Agricole V1 Expérimentale*
*Dernière mise à jour : 2026-09-09 — Phase 2 Validée et Déployée*

---

## CONTEXTE ET FORMAT DU REGISTRE

Ce document recense l'intégralité des décisions d'architecture, de conception métier, d'arbitrage fonctionnel et de délimitation de périmètre prises pour la **Plateforme Agricole V1**. Chaque décision est consignée avec son contexte, son statut et ses justifications techniques ou stratégiques.

---

## 1. DÉCISIONS DE CADRAGE STRATÉGIQUE

### ADR-001 : Cahier des Charges Principal comme Référence Cible Pluriannuelle
* **Date** : 2026-09-09 | **Statut** : Validé
* **Décision** : Le document est retenu comme boussole stratégique globale, mais ne doit pas être interprété comme une commande de développement simultané de toutes ses briques.

### ADR-002 : Délimitation Stricte du Périmètre de la V1 Expérimentale
* **Date** : 2026-09-09 | **Statut** : Validé
* **Décision** : La V1 se concentre exclusivement sur : Inscription/Profils $\rightarrow$ Offre agricole (Productions) + Demande marché $\rightarrow$ Campagnes géographiquement ciblées $\rightarrow$ Commandes fermes avec réservation transactionnelle.

### ADR-003 : Développement Progressif avec Validation par Jalons
* **Date** : 2026-09-09 | **Statut** : Validé
* **Décision** : Le développement est séquencé en 12 phases strictement délimitées (Phase 0 à Phase 11).

---

## 2. DÉCISIONS DE CONCEPTION MÉTIER ET MODÈLE DE DONNÉES

### ADR-004 : Séparation Inscription / Production (Règle d'Or 1)
* **Date** : 2026-09-09 | **Statut** : Validé
* **Décision** : L'inscription d'une entreprise se limite à son identité, son profil, sa localisation et son logo. La configuration des produits et la création des fiches de production s'effectuent depuis le tableau de bord après authentification.

### ADR-005 : Interdiction Absolue des Données Fictives ("No Mock Data" — Règle d'Or 2)
* **Date** : 2026-09-09 | **Statut** : Validé
* **Décision** : Aucune donnée simulée dans le code source ou la base de données. Base vide au démarrage (hors référentiel géographique pays/provinces indispensable aux clés étrangères).

### ADR-006 : Étanchéité Absolue des 5 Entités Métier (Règle d'Or 3)
* **Date** : 2026-09-09 | **Statut** : Validé
* **Décision** : Maintien strict de la séparation : $\text{Produit} \neq \text{Production} \neq \text{Demande} \neq \text{Campagne} \neq \text{Commande} \neq \text{Stock Réservé}$.

### ADR-007 : Décloisonnement de l'Analyse Territoriale de la Demande
* **Date** : 2026-09-09 | **Statut** : Validé
* **Décision** : L'entreprise agricole peut observer l'intégralité des demandes agrégées du territoire national via la vue SQL `v_market_demands_aggregated`, sans restriction sur ses propres zones de livraison actuelles.

### ADR-008 : Éligibilité à la Commande par Correspondance Territoriale
* **Date** : 2026-09-09 | **Statut** : Validé
* **Décision** : Contrôle strict en base de données : un revendeur ne peut commander que si sa province de rattachement fait partie des zones déclarées dans `campaign_delivery_zones`.

### ADR-009 : Réservation de Stock Atomique et Anti-Surréservation
* **Date** : 2026-09-09 | **Statut** : Validé
* **Décision** : Verrouillage pessimiste (`SELECT ... FOR UPDATE`) dans la procédure RPC `create_order_with_reservation`, garantissant qu'aucune double réservation ou dépassement de stock ne soit possible même sous forte concurrence.

### ADR-010 : Stack Technologique V1
* **Date** : 2026-09-09 | **Statut** : Validé
* **Décision** : Next.js 14+ / Supabase (PostgreSQL 17) / Tailwind CSS / TypeScript.

---

## 3. DÉCISIONS TECHNIQUES DE LA PHASE 1 (DATABASE)

### ADR-011 : Découpage Modulaire des Migrations SQL (9 Migrations)
* **Date** : 2026-09-09 | **Statut** : Validé et Appliqué
* **Contexte** : Éviter une migration monolithique fragile et illisible.
* **Décision** : Découpage en 9 migrations logiques ordonnées.

### ADR-012 : Procédures RPC Sécurisées pour les Réservations et Annulations
* **Date** : 2026-09-09 | **Statut** : Validé et Appliqué
* **Décision** : Encapsulation des mutations dans `stock_reservations` via fonctions `SECURITY DEFINER`.

### ADR-013 : Configuration Native des Buckets Supabase Storage
* **Date** : 2026-09-09 | **Statut** : Validé et Appliqué
* **Décision** : Création de deux buckets `public-assets` (public) et `private-documents` (privé) avec politiques RLS strictes sur `storage.objects`.

---

## 4. DÉCISIONS TECHNIQUES DE LA PHASE 2 (AUTHENTIFICATION ET RÔLES)

### ADR-014 : Protection Anti-Escalade de Rôle et Interdiction de l'Auto-Attribution Admin
* **Date** : 2026-09-09 | **Statut** : Validé et Appliqué
* **Contexte** : Un utilisateur malveillant pourrait tenter de modifier son rôle en `admin` via l'API client Supabase.
* **Décision** : Mise en place de deux triggers PostgreSQL en `SECURITY DEFINER` :
  1. `check_profile_creation_role` : interdit formellement d'insérer un profil avec `role = 'admin'` sans être administrateur ou `service_role`.
  2. `prevent_profile_role_escalation` : interdit formellement de modifier le champ `role` sur la table `profiles` pour tout utilisateur non-administrateur.
* **Justification** : Sécurité absolue au niveau de la base de données, indépendamment des contrôles frontend.

### ADR-015 : Synchronisation Atomique Post-Signup via Trigger Database
* **Date** : 2026-09-09 | **Statut** : Validé et Appliqué
* **Contexte** : Assurer l'intégrité de l'inscription utilisateur, profil et entité morale sans dépendre d'appels frontend successifs vulnérables aux pannes réseau.
* **Décision** : Trigger `handle_new_user_registration` sur `auth.users` et trigger `handle_new_company_created` sur `companies` (créateur assigné immédiatement comme `owner` dans `company_members` pour respecter BR-COMP-05).
* **Justification** : Opération 100% transactionnelle ACID, zéro état corrompu ou profil orphelin.

### ADR-016 : Contrôle d'Accès Hybride Middleware RBAC et Server Components
* **Date** : 2026-09-09 | **Statut** : Validé et Appliqué
* **Contexte** : Protéger les routes sensibles `/dashboard/company`, `/dashboard/reseller`, `/dashboard/admin`.
* **Décision** : 
  1. Le middleware racine Next.js rafraîchit la session JWT Supabase et intercepte les accès transversaux non autorisés pour rediriger vers le dashboard légitime de l'acteur.
  2. Chaque layout/page serveur vérifie à nouveau le rôle réel en base via `createServerClient` avant le rendu HTML.
* **Justification** : Défense en profondeur, performance et expérience utilisateur fluide.

---

## 5. DÉCISIONS TECHNIQUES DE LA PHASE 3 (INTERFACES ET ESPACES V1)

### ADR-017 : Architecture Modulaire des Dashboards, Navigation Filtrée et Gestion des États Vides
* **Date** : 2026-09-09 | **Statut** : Validé et Appliqué
* **Contexte** : Fournir une ergonomie professionnelle et responsive pour les 3 espaces d'utilisateurs (`/dashboard/company`, `/dashboard/reseller`, `/dashboard/admin`) tout en préparant les sous-modules métier des phases 4 à 10 sans rupture de structure ni injection de fausses données ("No Mock Data").
* **Décision** :
  1. **Composants d'UI génériques** : Création de briques visuelles isolées (`Badge`, `Card`, `EmptyState`, `PageHeader`, `StatCard`) respectant la charte chromatique (`forest` pour les entreprises agricoles, `earth` pour les acheteurs professionnels/revendeurs, `slate` pour l'administration système).
  2. **DashboardLayout unifié avec Drawer Mobile** : Une navigation latérale (`AppSidebar`) et supérieure (`AppHeader`) réactive, pliable sur mobile via drawer coulissant et fixe sur grand écran.
  3. **Sous-pages d'architecture jalonnées** : Déploiement de routes réservées pour chaque module futur (`products`, `productions`, `demands`, `campaigns`, `orders`) affichant un composant `EmptyState` explicite indiquant le numéro de phase d'activation, empêchant toute confusion ou sentiment d'inachèvement chez l'utilisateur.
  4. **Comptabilisation PostgreSQL directe** : Tous les compteurs de tableaux de bord proviennent de vraies requêtes `{ count: 'exact', head: true }` sur Supabase. Lorsque la base est neuve, les compteurs affichent rigoureusement `0` accompagnés d'états vides contextualisés.
* **Justification** : Conformité absolue avec les Règles d'Or 2 et 3, pérennité de l'arborescence Next.js App Router et séparation étanche des rôles.

---

## 6. DÉCISIONS TECHNIQUES DE LA PHASE 4 (GESTION DES PRODUITS V1)

### ADR-018 : Référentiel National `products`, Associations d'Exploitation `company_products`, Détection Anti-Doublons et Contribution Décentralisée
* **Date** : 2026-09-10 | **Statut** : Validé et Appliqué
* **Contexte** : Permettre aux entreprises agricoles d'exploiter un catalogue de denrées centralisé tout en autorisant l'ajout de nouvelles variétés locales absentes, sans dégrader la qualité du catalogue national par des doublons synonymes ou des fautes de casse/espaces.
* **Décision** :
  1. **Séparation Référentiel vs Exploitation** : Maintien strict de l'indépendance de `products` (donnée de référence partagée : nom officiel, catégorie, unité par défaut) et de `company_products` (donnée privée de l'exploitation : personnalisation locale, archivage doux `is_active`).
  2. **Procédure Atomique en Base (`create_custom_product_and_associate`)** :
     - Exécutée en `SECURITY DEFINER` avec contrôle d'authentification (`auth.uid() IS NOT NULL`) et vérification d'appartenance (`is_company_member`).
     - Normalisation du libellé (`TRIM` et remplacement des espaces multiples par un espace unique).
     - Détection insensible à la casse (`LOWER(name) = LOWER(v_clean_name)`).
     - Si la denrée existe déjà, réutilisation immédiate de son `id` sans générer de duplicata dans `products`.
     - Si la denrée est absente, insertion dans `products` puis association immédiate dans `company_products`.
  3. **Archivage Doux Sans Perte d'Historique** : Désactivation via le drapeau `is_active` sur `company_products` plutôt qu'une suppression physique (`DELETE`), préservant l'intégrité relationnelle pour les futures productions (Phase 5).
  4. **Stockage Public Dédié** : Téléversement direct des illustrations de produits dans le bucket Supabase Storage `public-assets/products/*`.
* **Justification** : Conformité aux Règles d'Or 2 et 3, intégrité transactionnelle ACID, zéro pollution du catalogue national et résilience opérationnelle.

---

## 7. DÉCISIONS TECHNIQUES DE LA PHASE 5 (GESTION DES PRODUCTIONS V1)

### ADR-019 : Indépendance Absolue de la Production, Rattachement Obligatoire aux Produits d'Exploitation et Visibilité Découplée
* **Date** : 2026-09-10 | **Statut** : Validé et Appliqué
* **Contexte** : Assurer la gestion des cycles culturaux agricoles (`productions`) en garantissant qu'une production ne soit jamais confondue avec un stock, une récolte certifiée ou une campagne commerciale, et que seules les denrées que l'entreprise a déclarées cultiver (`company_products`) puissent faire l'objet d'un cycle.
* **Décision** :
  1. **Découplage Strict des Concepts Métier** :
     - La quantité saisie est enregistrée comme une **quantité planifiée** (`expected_quantity`).
     - Elle n'engendre aucune écriture dans les stocks (`stock_reservations` ou lots futurs).
     - Elle ne crée aucune campagne commerciale (`campaigns`).
  2. **Contrôle d'Appartenance Produit** :
     - Une production doit obligatoirement être rattachée à un `company_product_id` actif appartenant à l'entreprise connectée.
     - L'accès direct à un produit du catalogue non configuré par l'entreprise est rejeté côté serveur.
  3. **Stockage et Médias Réels** :
     - Stockage des photographies réelles de champs/cultures dans le bucket Supabase Storage `public-assets/productions/{uuid}.{ext}`.
     - Fallback automatisé sur l'image du produit catalogue si aucune photographie spécifique n'est fournie, afin de satisfaire la contrainte d'intégrité `main_image_url NOT NULL`.
  4. **Gestion de la Visibilité et RLS** :
     - Le drapeau `is_public` permet d'anticiper le feed de découverte revendeurs (Phase 7) sans créer d'offre marchande.
     - Seules les productions avec `is_public = TRUE` et un statut actif (`planned`, `growing`, `harvested`) sont lisibles publiquement. Les productions `draft` et `cancelled` restent strictement privées à l'entreprise.
* **Justification** : Respect fondamental de la Règle d'Or 3, intégrité relationnelle, zéro ambiguïté sur la disponibilité physique des denrées.

---

## 8. DÉCISIONS TECHNIQUES DE LA PHASE 6 (DEMANDES ET ANALYSE TERRITORIALE V1)

### ADR-020 : Sécurisation RLS des Demandes, Anonymat Total et Vue Décloisonnée v_market_demands_aggregated
* **Date** : 2026-09-11 | **Statut** : Validé et Appliqué
* **Contexte** : Assurer la collecte et l'agrégation territoriale des besoins formulés par les revendeurs tout en protégeant leur identité commerciale, en interdisant toute fuite de coordonnées directes vers les producteurs concurrents et en respectant le découplage territorial complet.
* **Décision** :
  1. **Protection RLS Stricte sur la Table Brute `demands`** :
     - Suppression de la politique générale `status = 'active'` qui ouvrait la lecture des demandes brutes.
     - Un revendeur ne peut requêter (`SELECT`) que ses propres enregistrements (`auth.uid() = reseller_id`).
     - Les entreprises agricoles n'ont **aucun droit d'accès direct** à l'endpoint `/rest/v1/demands`.
  2. **Anonymat Garanti via la Vue `v_market_demands_aggregated`** :
     - Les entreprises consultent les besoins du marché exclusivement via la vue PostgreSQL consolidée.
     - La vue agrège les volumes actifs par quadruplet `(product_id, country_id, province_id, unit)`.
     - Aucune information nominative, identifiant revendeur (`reseller_id`), numéro de téléphone ou note privée n'est exposée.
  3. **Découplage Territorial et Indépendance Métier** :
     - Les revendeurs sont libres d'exprimer une demande sur n'importe quel territoire (pays, province, ville), indépendamment des zones de chalandise actuelles des entreprises.
     - Une demande ne déclenche aucune réservation de stock, ne génère aucun lot physique et ne crée aucune commande ni campagne.
* **Justification** : Conformité stricte aux Règles d'Or 2 et 3, protection de la vie privée des revendeurs, prévention du contournement de la plateforme et intégrité relationnelle.

---

## 9. DÉCISIONS TECHNIQUES DE LA PHASE 7 (FEED REVENDEUR V1)

### ADR-021 : Architecture du Feed Revendeur, Visibilité Publique et Découplage des Offres Commerciales
* **Date** : 2026-09-12 | **Statut** : Validé et Appliqué
* **Contexte** : Fournir aux revendeurs connectés un flux dynamique de découverte des productions agricoles réelles publiées par les exploitations, tout en garantissant l'étanchéité des données privées des producteurs et la non-confusion avec les campagnes et stocks.
* **Décision** :
  1. **Découplage Strict Production / Offre Commerciale** :
     - Les publications du feed reflètent fidèlement les **productions déclarées** (`is_public = TRUE` et statut parmi `planned`, `growing`, `harvested`).
     - Les tonnages affichés sont qualifiés de **"Production prévue"** et ne confèrent aucun droit de réservation immédiat ni engagement ferme de stock.
     - Aucun prix de vente ni bouton "Commander" n'est présent dans le feed (réservés aux campagnes commerciales en Phase 9 et commandes en Phase 10).
  2. **Filtrage Multicritères Réactif & Exploration Décloisonnée** :
     - Le feed n'est pas restreint arbitrairement à la province d'inscription du revendeur, lui permettant d'explorer librement les opportunités nationales.
     - Prise en charge des filtres par recherche textuelle (culture, exploitation), par catégorie de produit et par province/pays.
  3. **Protection des Données Privées & Sécurité RLS** :
     - Les productions `draft`, `cancelled` et `is_public = FALSE` sont strictement inaccessibles aux revendeurs.
     - Les documents légaux (RCCM), coordonnées privées et identités des membres d'exploitation ne sont pas inclus dans les jointures publiques du feed.
* **Justification** : Conformité aux Règles d'Or 2 et 3, protection de la vie privée des exploitants et cohérence architecturale.

---

## 10. DÉCISIONS TECHNIQUES DE LA PHASE 8 (DÉTAIL PRODUCTION ET PROFIL PUBLIC ENTREPRISE V1)

### ADR-022 : Profil Public Entreprise et Découplage de l'Espace Privé
* **Date** : 2026-09-15 | **Statut** : Validé et Appliqué
* **Contexte** : Permettre aux revendeurs et visiteurs de consulter la fiche détaillée d'une production déclarée et le profil public d'une exploitation agricole, tout en interdisant formellement l'accès à l'espace d'administration privé de l'entreprise et en maintenant l'absence de tout prix, commande ou stock prématuré.
* **Décision** :
  1. **Séparation Stricte Profil Public vs Dashboard Privé** :
     - Le dashboard privé (`/dashboard/company`) conserve l'exclusivité de la gestion interne (catalogue, parcelles, productions privées/brouillons, demandes, documents administratifs et membres).
     - Le profil public (`/dashboard/reseller/companies/[id]` et `/companies/[id]`) est servi par une requête dédiée `getPublicCompanyProfile` qui n'extrait que les informations institutionnelles publiques (raison sociale, logo, description, localisation géographique, statut de vérification, date d'inscription).
     - Les téléphones privés, emails internes, documents RCCM et identités des membres ne sont jamais transmis.
  2. **Filtrage Étanche des Productions Publiques de l'Exploitation** :
     - La fonction `getCompanyPublicProductions` n'expose que les productions actives (`is_public = TRUE` et statuts `planned`, `growing`, `harvested`).
     - Les brouillons (`draft`), productions privées (`is_public = FALSE`) et annulations (`cancelled`) sont rigoureusement invisibles pour les acheteurs et visiteurs.
  3. **Étiquetage Strict "Quantité planifiée" & Respect des Invariants** :
     - Tout volume prévisionnel d'une culture déclarée est explicitement qualifié de **"Quantité planifiée"** (jamais *"Stock disponible"* ni *"Quantité disponible"*).
     - Aucun prix de vente commercial, aucune campagne, aucune commande et aucune réservation de stock ne sont créés ou affichés dans ces fiches d'information.
  4. **Navigation Fluide et Bidirectionnelle** :
     - Feed Revendeur $\rightarrow$ Fiche Détail Production $\rightarrow$ Profil Public Entreprise $\rightarrow$ Détail Production $\rightarrow$ Retour au Feed.
* **Justification** : Respect absolu des Règles d'Or 1, 2 et 3, protection de la vie privée des producteurs, sécurité RLS et absence de promesses de stock infondées.

---

## 11. DÉCISIONS TECHNIQUES DE LA PHASE 9 (CAMPAGNES COMMERCIALES V1)

### ADR-023 : Campagnes Commerciales, Fixation des Prix et Territoires de Chalandise
* **Date** : 2026-09-15 | **Statut** : Validé et Appliqué
* **Contexte** : Permettre aux entreprises agricoles de formuler des offres commerciales fermes sur la base de leurs productions existantes, en fixant des volumes dédiés, des prix unitaires fermes, des calendriers de vente et des territoires géographiques de livraison, tout en permettant aux revendeurs de découvrir ces opportunités avec calcul d'éligibilité sans créer prématurément de commandes ou de réservations.
* **Décision** :
  1. **Adossement Obligatoire à une Production Existante** :
     - Une campagne (`campaigns`) ne peut pas exister de manière autonome sans faire référence à une production (`productions`) de l'exploitation.
     - Le volume commercialisable (`marketable_quantity`) est borné ($> 0$ et $\le \text{expected\_quantity}$ de la production).
  2. **Indépendance Absolue Demande / Campagne (Scénario 30)** :
     - La création d'une offre commerciale par une entreprise ne lie pas automatiquement les demandes de marché existantes.
     - Les demandes de revendeurs restent intactes, actives et autonomes ; aucun stock n'est décrémenté et aucune commande n'est créée sans accord explicite ultérieur.
  3. **Territoires de Desserte Explicites (`campaign_delivery_zones`)** :
     - Chaque campagne spécifie au moins une province de desserte. L'interface revendeur calcule dynamiquement la compatibilité avec sa province déclarée à l'inscription (*"Votre province est desservie"* / *"Non desservie"*).
  4. **Cycle de Vie et Visibilité RLS** :
     - Seules les campagnes avec le statut `active` sont lisibles par les revendeurs.
     - Les brouillons (`draft`), mises en pause (`paused`), achevées (`completed`) et annulées (`cancelled`) restent privées pour l'exploitation propriétaire.
  5. **Découplage Temporel Commande / Réservation (Phase 10)** :
     - Les cartes d'exploration revendeur affichent les conditions commerciales complètes et indiquent expressément l'ouverture prochaine du module de commande ferme en Phase 10.
* **Justification** : Conformité aux Règles d'Or 2 et 3, intégrité transactionnelle, respect des invariants et préparation de la boucle de réservation atomique de la Phase 10.

---

## 12. DÉCISIONS TECHNIQUES DE LA PHASE 10 (COMMANDES ET RÉSERVATION V1)

### ADR-024 : Commandes Fermes, Réservation Atomique et Protection Anti-Surbooking
* **Date** : 2026-09-15 | **Statut** : Validé et Appliqué
* **Contexte** : Permettre à un revendeur authentifié et éligible territorialement de passer commande ferme sur une campagne commerciale ouverte, d'isoler la réservation atomique de stock sous forte concurrence (protection anti-surbooking), de figer le prix contractuel et de gérer le cycle de vie des commandes jusqu'à la libération des stocks en cas d'annulation.
* **Décision** :
  1. **Contrôle d'Éligibilité Territoriale Strict** :
     - Vérification obligatoire que la province de livraison (`delivery_province_id`) est présente dans les zones desservies de la campagne (`campaign_delivery_zones`). Rejet d'erreur côté PostgreSQL et côté Server Action si inéligible.
  2. **Verrouillage Pessimiste et Anti-Surbooking Atomique (`create_order_with_reservation` RPC)** :
     - La procédure SQL applique un `SELECT ... FOR UPDATE` sur la ligne de campagne.
     - Calcul du stock disponible en temps réel : $\text{Stock Disponible} = \text{marketable\_quantity} - \sum(\text{stock\_reservations actives})$.
     - Si $\text{quantité commandée} > \text{Stock Disponible}$, la transaction est immédiatement levée en exception sans création de commande partielle ou fantôme.
  3. **Immuabilité Contractuelle du Snapshot de Prix** :
     - Le prix unitaire (`unit_price`) et le montant total (`total_amount`) sont figés au moment exact de la passation de commande dans `order_items` et `orders`.
     - Toute modification ultérieure de prix sur la campagne mère n'altère en rien les commandes déjà émises.
  4. **Cycle de Statuts et Libération Automatique de Réservation** :
     - Statuts de commande supportés : `pending` (en attente), `confirmed` (confirmée), `preparing` (en préparation), `ready` (prête pour livraison), `delivered` (livrée), `cancelled` (annulée).
     - Lors d'une annulation (`cancel_order_and_release_reservation` RPC), la réservation passe à `released` et restitue instantanément le stock disponible à la campagne.
  5. **Isolation RLS Multi-Tenant & Absence Totale de Mock Data** :
     - Un revendeur ne peut consulter que ses propres commandes.
     - Une entreprise ne peut consulter et mettre à jour que les commandes rattachées à ses campagnes.
     - Les calculs de stock reposent exclusivement sur les enregistrements de la base de données PostgreSQL.
* **Justification** : Conformité absolue aux Règles d'Or 1, 2 et 3, intégrité transactionnelle ACID, zéro surbooking possible et sécurité multi-tenant.

---

## 13. DÉCISIONS TECHNIQUES DE LA PHASE 11 (TESTS, SÉCURITÉ ET VALIDATION FINALE V1)

### ADR-025 : Homologation Globale de la V1 Expérimentale, Audit RLS et Recette Finale
* **Date** : 2026-09-16 | **Statut** : Validé et Appliqué
* **Contexte** : Réaliser l'audit final de sécurité, d'architecture, d'intégrité relationnelle, de concurrence et de performance de la V1 Expérimentale avant homologation technique.
* **Décision** :
  1. **Audit de Sécurité RLS et Secrets Client** :
     - Confirmation de l'absence totale de fuite de la clé `service_role` ou de secrets d'administration dans les bundles Next.js publics (seules `NEXT_PUBLIC_SUPABASE_URL` et `NEXT_PUBLIC_SUPABASE_ANON_KEY` sont autorisées côté navigateur).
     - RLS activé sur 100% des 17 tables du schéma public avec fonctions d'aide `SECURITY DEFINER` évitant toute récursion.
     - Triggers PostgreSQL de protection anti-escalade (`role = 'admin'` interdit à l'inscription et au runtime pour les non-admins).
  2. **Recette Transactionnelle Complète (`phase11_final_validation_test.sql`)** :
     - 11 suites de tests automatisés validées à 100% sur Supabase : Auth anti-escalade, catalogue vs company_products, cycle cultural des productions et isolation des brouillons, demandes revendeurs décloisonnées avec anonymat RLS, création de campagnes sans effets de bord, rejet strict hors territoires desservis, passation de commande avec snapshot contractuel de prix immuable, anti-surbooking et saturation exacte sous verrouillage pessimiste `FOR UPDATE`, annulation et libération instantanée du stock dans le disponible, étanchéité multi-tenant absolue, et intégrité référentielle `RESTRICT`.
  3. **Vérification "Zéro Donnée Fictive" (Règle d'Or 2)** :
     - Certification que toutes les interfaces reposent exclusivement sur des requêtes réelles Supabase et restituent des états vides informatifs et soignés lorsqu'aucun enregistrement n'existe.
  4. **Validation de Build et de Typage** :
     - 0 erreur TypeScript (`tsc --noEmit`).
     - Build de production Next.js 14+ (`npm run build`) validé avec succès sur les 30 routes applicatives.
  5. **Cadrage et Périmètre V1 Respecté** :
     - Exclusion confirmée de toutes les fonctionnalités futures (pawaPay, abonnements payants, quotas bloquants, QR codes, Flutter natif, IA prédictive).
* **Justification** : Conformité irréprochable aux Règles d'Or 1 à 4, sécurité et intégrité technique garanties pour le déploiement de la V1 Expérimentale.

---

## 14. DÉCISIONS TECHNIQUES DE LA PHASE 12 (STABILISATION ET CORRECTIONS POST-VALIDATION V1)

### ADR-026 : Harmonisation Multi-Tenant et Durcissement Post-Audit
* **Date** : 2026-09-16 | **Statut** : Validé et Appliqué
* **Contexte** : Corriger les anomalies mineures identifiées lors de l'audit de la Phase 11 sans étendre le périmètre fonctionnel ni introduire de nouvelles fonctionnalités futures.
* **Décision** :
  1. **Harmonisation de la Résolution `company_id` (`getCompanyIdForUser`)** :
     - Uniformisation dans tous les Server Actions (`products.ts`, `productions.ts`, `campaigns.ts`, `company.ts`) pour résoudre l'identifiant d'entreprise via `company_members` (collaborateurs, délégués et owners) avec repli systématique sur `companies.created_by`.
  2. **Interception et Convivialité des Exceptions RPC (`orders.ts`)** :
     - Traduction des messages techniques PostgreSQL en formulations métier explicites à destination de l'utilisateur final.
  3. **Vérification de Non-Régression** :
     - Maintien du zéro mock data, certification du typage TypeScript (`tsc --noEmit`), et validation intégrale du build de production Next.js 14+ (30 routes générées).
  4. **Classification Officielle** :
     - Homologation du système en **Classe A — STABLE** pour son exploitation en V1 Expérimentale.
* **Justification** : Conformité aux 4 Règles d'Or et stabilité opérationnelle garantie.

---

## 15. DÉCISIONS TECHNIQUES DE LA PHASE 13 (CORRECTIONS ADMIN ET UX V1)

### ADR-026 : Espace Admin MVP, Skeleton Screens et Optimisation du Rendu
* **Date** : 2026-09-17 | **Statut** : Validé et Appliqué
* **Contexte** : Assurer l'accessibilité de l'espace administration système prévu dans le MVP et éliminer les ressentis de lenteur lors des navigations entre sections des dashboards.
* **Décision** :
  1. Implémentation des skeleton screens sur toutes les transitions des sections des dashboards.
  2. Sécurisation et fiabilisation des routes `/dashboard/admin`.
* **Justification** : Ergonomie et conformité MVP.

---

## 16. DÉCISIONS TECHNIQUES DE LA PHASE 14 (CATALOGUE GLOBAL, PRODUITS SOCIÉTÉ ET FLUX REVENDEUR)

### ADR-027 : Découplage Strict Catalogue Global vs Configuration Société, Indépendance des Visuels et Flux Revendeur Direct
* **Date** : 2026-09-21 | **Statut** : Validé et Appliqué
* **Contexte** : Correction d'une erreur de conception où les ajouts de produits par des sociétés polluaient le catalogue global et où les photos se contaminaient mutuellement.
* **Décision** :
  1. **Découplage Structurel** :
     - Les produits de référence sont strictement globaux (`is_global = TRUE`, `created_by_company_id = NULL`), gérés exclusivement par l'Admin via `/dashboard/admin/products`.
     - Les produits hors catalogue créés exceptionnellement par une entreprise sont strictement privés (`is_global = FALSE`, `created_by_company_id = company_id`).
     - Les personnalisations d'exploitation résident dans `company_products` (`custom_name`, `unit`, `notes`, `image_url`).
  2. **Indépendance des Photos et Guardrails de Sécurité** :
     - La photo d'exploitation est isolée dans `company_products.image_url`. Elle n'écrase jamais `products.image_url`.
     - Déploiement du trigger `trg_protect_global_product_images` et verrouillage RLS empêchant tout écrasement des visuels officiels.
  3. **Parcours en 2 Étapes** :
     - Étape 1 : Recherche dans le catalogue global officiel (avec proposition de création privée si absent).
     - Étape 2 : Configuration d'exploitation avec prévisualisation du visuel officiel par défaut et téléversement optionnel.
  4. **Compte Administrateur Dédié** :
     - Création de `admin@marcheagricole.cd` (role: `admin`).
     - Connexion via la route standard `/login` avec redirection automatique vers `/dashboard/admin`. Pas de lien d'administration sur la page d'accueil publique.
  5. **Flux Revendeur Direct** :
     - La page `/dashboard/reseller` affiche directement le flux des productions (`FeedView`) avec recherche textuelle instantanée, sélection des catégories par « pills » horizontaux scrollables sur mobile, et filtres par province et statut.
* **Justification** : Qualité des données, étanchéité multi-tenant, zéro contamination de visuels et clarté du flux revendeur.

---

## 17. DÉCISIONS TECHNIQUES DE LA PHASE 18 (STABILISATION, INTÉGRITÉ HISTORIQUE ET COHÉRENCE DES WORKFLOWS)

### ADR-028 : Préservation Absolue de l'Historique Commercial, Snapshots Immuables et Cohérence Transversale des Flux
* **Date** : 2026-09-22 | **Statut** : Validé et Appliqué
* **Contexte** : Constat de disparitions de commandes dans l'historique lors de modifications/désactivations de productions ou campagnes parentes, échec de scan QR lié au non-sélection de `qr_code_token`, erreur 404 sur `/dashboard/company/campaigns/new`, déconnexion entre le feed revendeur et les campagnes actives, et absence de notification société lors de l'expression de demandes.
* **Décision** :
  1. **Snapshots Immuables & Autonomie des Commandes** :
     - Ajout des colonnes de dénormalisation figées : `orders.company_name_snapshot`, `orders.campaign_title_snapshot`, `orders.production_title_snapshot`, et `order_items.product_name_snapshot`.
     - Déploiement de triggers PostgreSQL automatiques (`trg_orders_snapshots`, `trg_order_items_snapshots`) garantissant le remplissage à la création.
     - Remplacement des `INNER JOIN` par des `LEFT JOIN` sur les requêtes de commandes avec affichage prioritaire de la donnée liée et repli systématique sur le snapshot en cas d'altération de l'entité parente.
  2. **Garde-fous de Suppression et Archivage Doux** :
     - Interdiction stricte de supprimer physiquement une production (`deleteProductionAction`) ou un produit configuré d'exploitation (`deleteCompanyProductAction`) s'il existe des commandes, campagnes, demandes ou réservations actives.
     - Introduction de l'archivage/désactivation douce (`archiveProductionAction`, `is_active = FALSE`). Le catalogue global `products` reste inviolable et ne peut en aucun cas être affecté.
  3. **Ajustement des Politiques RLS de Lecture Historique** :
     - Élargissement des politiques de lecture sur `campaigns`, `productions` et `company_products` pour autoriser les revendeurs à consulter les entités liées à leurs commandes ou demandes passées, même si l'entité devient inactive ou non publique.
  4. **Résolution de l'Erreur 404 de Campagne** :
     - Création de la page `/dashboard/company/campaigns/new` avec préchargement des données d'exploitation et ouverture automatique de `CampaignFormModal` avec la production parente présélectionnée.
  5. **Bascule Dynamique du Feed et Fiches Revendeurs en Campagne Active** :
     - Les productions adossées à une campagne active affichent le badge `CAMPAGNE EN COURS`, les conditions tarifaires et de volume, et substituent le bouton de demande par `[ 🛒 Commander ]` reliant directement au flux de commande ferme.
  6. **Centre de Notifications & Ciblage Précis** :
     - Émission automatique de notifications `DEMANDE_GENERALE_RECUE` et `DEMANDE_PRODUCTION_RECUE` vers les exploitants ciblés via la RPC `notify_company_on_demand_received`.
     - Rectification du broadcast d'ouverture de campagne : notification strictement restreinte aux revendeurs ayant formulé une demande préalable sur la production concernée.
  7. **Unification et Robustesse du QR Code de Livraison** :
     - Sélection systématique de `qr_code_token` dans les requêtes de commandes.
     - Procédure RPC `lookup_order_for_delivery` et widget `CompanyOrderLookupWidget` unifiés pour résoudre identiquement le jeton opaque, le numéro de commande lisible (`CMD-...`), l'UUID ou une URL scannée.
* **Justification** : Intégrité comptable et commerciale absolue, zéro perte de données, fluidité du cycle cultural vers la vente, et respect strict des règles d'or V1.

---

## 18. DÉCISIONS TECHNIQUES DE LA PHASE 19 (ISOLATION DES SESSIONS, DÉTERMINISME SSR ET MULTI-TENANCY STRICT)

### ADR-029 : Isolation Déterministe des Sessions SSR, Propagation des Cookies de Redirection et Cloisonnement Absolu des Espaces Rôles
* **Date** : 2026-09-23 | **Statut** : Validé et Appliqué
* **Contexte** : Lors d'un test sous un compte revendeur, le clic sur « Notifications » a redirigé vers l'espace d'une société agricole précédemment connectée sur le même navigateur. L'audit a révélé : (1) perte des cookies de session rafraîchis lors de chaque `NextResponse.redirect` dans le middleware Next.js, (2) rétention des pages dans le Router Cache client (RAM) lors de la déconnexion sans hard-reload, (3) liens de redirection inter-rôles hardcodés dans `NotificationsView.tsx`, (4) absence de route déterministe pour `/dashboard` et `/dashboard/notifications`.
* **Décision** :
  1. **Propagation Obligatoire des Cookies de Session en Middleware** :
     - Tout appel à `NextResponse.redirect` dans `src/lib/supabase/middleware.ts` doit obligatoirement transférer la totalité des cookies de la réponse Supabase (helper `redirectWithCookies`).
  2. **Contrôle d'Accès par Rôle (RBAC) Imperméable et Cloisonnement de Route** :
     - Le middleware interdit formellement l'accès croisé aux sous-arborescences `/dashboard/company/*`, `/dashboard/reseller/*`, `/dashboard/admin/*`. Tout utilisateur tentant d'accéder au dashboard d'un autre rôle est immédiatement redirigé vers `/unauthorized`.
  3. **Passerelles Universelles Déterministes** :
     - Implémentation des routes de redirection déterministes `/dashboard` et `/dashboard/notifications` qui résolvent le rôle du profil (`auth.uid() -> profiles.role`) et réacheminent immédiatement l'utilisateur vers son espace dédié (`/dashboard/company/notifications`, `/dashboard/reseller/notifications` ou `/dashboard/admin/notifications`).
  4. **Purge Atomique de Session et Invalidation de Cache** :
     - Server Action `logoutAction` : appel de `supabase.auth.signOut({ scope: 'global' })`, suppression explicite de tous les cookies de chunks (`sb-*`, `auth-token`), et invalidation totale du cache Next.js via `revalidatePath('/', 'layout')`.
     - Client `AppHeader.tsx` : purge intégrale de `localStorage` et `sessionStorage`, `signOut()` client et hard reload impératif (`window.location.href = '/login'`) pour vider instantanément le Router Cache de la mémoire vive du navigateur.
  5. **Sanitisation des Cibles de Liens de Notification** :
     - `NotificationsView.tsx` : filtrage et adaptation stricte des cibles d'URL selon le rôle actif de l'utilisateur connecté (`userRole === 'reseller'` ne peut jamais générer ou suivre une URL vers `/dashboard/company/*`).
  6. **Désactivation du Cache Statique sur les Tableaux de Bord** :
     - Injection de `export const dynamic = "force-dynamic"` et `export const revalidate = 0` sur tous les layouts de dashboards (`reseller`, `company`, `admin`).
* **Justification** : Conformité absolue aux règles d'or (séparation stricte, étanchéité multi-tenant, zéro fuite de données inter-comptes, principe du moindre privilège).

---

## 19. DÉCISIONS DE REPORT FONCTIONNEL (FONCTIONNALITÉS FUTURES)

| Réf. | Fonctionnalité Reportée | Motif du Report / Échéance |
| :--- | :--- | :--- |
| **FUT-01** | **Paiement pawaPay / Mobile Money** | Période d'essai gratuit de lancement ; transactions agricoles physiques réglées directement entre acteurs. |
| **FUT-02** | **Gestion des abonnements payants** | Activation prévue post-pilote. |
| **FUT-03** | **Quotas stricts d'utilisation** | Non requis pour valider les premières boucles réelles. |
| **FUT-04** | **QR Codes de sécurisation** | Remplacé en V1 par mise à jour manuelle des statuts logistiques. |
| **FUT-05** | **Suivi logistique multi-livraisons** | V1 traite la commande comme une unité livrée globalement. |
| **FUT-06** | **Système de réputation et score (0-100)** | Exige un volume préalable d'historique transactionnel réel. |
| **FUT-07** | **IA prédictive de la demande** | Exige 6 à 24 mois de données historiques réelles. |
| **FUT-08** | **PostGIS complexe (polygones)** | Le modèle relationnel Pays/Province/Ville suffit en V1. |
| **FUT-09** | **Notifications WhatsApp Cloud API** | Reporté post-pilote ; V1 intègre le centre interne et emails. |
| **FUT-10** | **Application Mobile Flutter** | L'application web responsive Next.js couvre les cas d'usage mobiles initiaux. |

---

## 20. DÉCISIONS DU PARCOURS D'AUTHENTIFICATION & ONBOARDING (PHASES AUTH)

### ADR-030 : Séquencement Officiel de la Feuille de Route d'Authentification Post AUTH-3
* **Date** : 2026-10-11 | **Statut** : Validé (Cadrage documentaire)
* **Contexte** : Suite à la clôture et validation en production des phases AUTH-2 (confirmation d'e-mail) et AUTH-3 (mot de passe oublié et réinitialisation), la feuille de route d'authentification devait être formellement structurée pour intégrer l'organisation de l'inscription et l'accueil ultérieur des fournisseurs sociaux (Google et Apple).
* **Décision** :
  1. **Ordonnancement strict des phases** :
     $$\text{AUTH-4 (Refonte Inscription \& Onboarding Découplé)} \longrightarrow \text{AUTH-5 (Connexion Google)} \longrightarrow \text{AUTH-6 (Connexion Apple)}$$
  2. **Statut de Google et Apple** : Google (AUTH-5) et Apple (AUTH-6) demeurent des **phases ultérieures distinctes** et ne doivent faire l'objet d'aucune implémentation avant la clôture complète d'AUTH-4.
  3. **Découpage interne d'AUTH-4 en 4 sous-étapes opérationnelles** :
     - **AUTH-4.1** : Schéma SQL, migration des comptes existants et mécanisme sécurisé de complétion (RPC `SECURITY DEFINER`).
     - **AUTH-4.2** : Middleware SSR et protection hermétique des accès dashboards.
     - **AUTH-4.3** : Interfaces UI/UX (`/onboarding` et refonte épurée de `/register`).
     - **AUTH-4.4** : Recette intégrale, tests de non-régression et validation manuelle en production.
  4. **Interdiction de démarrage prématuré** : La sous-étape **AUTH-4.1 n'est pas encore autorisée à démarrer** et requiert une autorisation explicite de l'utilisateur.
* **Justification** : Dépendance structurelle absolue : les connexions sociales Google et Apple ne fournissent aucune métadonnée métier agricole ni de localisation provinciale. L'onboarding est le socle préalable indispensable à toute authentification moderne.

### ADR-031 : Modèle d'Inscription et d'Onboarding Découplé (Option B) et Garde-fous Techniques
* **Date** : 2026-10-11 | **Statut** : Validé (Cadrage documentaire — Aucune implémentation)
* **Contexte** : Les formulaires d'inscription initiaux (`/register/company` et `/register/reseller`) sont monolithiques et tentent d'enregistrer l'intégralité des identités et du territoire au moment du `signUp()`. Ce modèle est incompatible avec les retours OAuth et augmente les frictions d'inscription.
* **Décision** :
  1. **Parcours cible retenu (Option B)** :
     - Étape 1 : Création du compte avec identifiants minimaux (e-mail + mot de passe + nom complet).
     - Étape 2 : Confirmation de l'adresse e-mail selon le protocole AUTH-2 validé (déconnexion temporaire $\rightarrow$ `/login?verified=true`).
     - Étape 3 : Connexion explicite par identifiants sur `/login`.
     - Étape 4 : Détection de profil incomplet et redirection obligatoire vers `/onboarding` (accès aux dashboards bloqué par le middleware).
     - Étape 5 : Sur `/onboarding` : choix du type de compte (Entreprise agricole vs Revendeur) et saisie des données métier obligatoires (pays, province, ville, raison sociale, etc.).
     - Étape 6 : Validation serveur, création atomique de l'entité (`companies` ou `resellers`) et redirection vers le dashboard métier respectif.
     - Étape 7 : Les connexions futures d'un compte complété accèdent directement au dashboard sans repasser par `/onboarding`.
  2. **Réserves techniques et garde-fous stricts** :
     - ⚠️ **Stratégie de rôle provisoire** : Le simple ajout d'un indicateur `is_onboarded` n'est pas suffisant tant que la stratégie de rôle initial (gestion du `CHECK` sur `profiles.role` et trigger `handle_new_user_registration`) n'est pas techniquement formalisée. Aucune attribution silencieuse par défaut du rôle `reseller` ne doit être utilisée pour masquer un profil non complété.
     - ⚠️ **Maintien inviolable du trigger anti-escalade** : Le trigger `prevent_profile_role_escalation` ne doit en aucun cas être affaibli ou désactivé.
     - ⚠️ **Vérification d'identité dans la RPC privilégiée** : Toute future fonction RPC de complétion (`SECURITY DEFINER`) devra impérativement vérifier l'identité de l'appelant (`auth.uid()`), refuser formellement l'attribution du rôle `admin`, et valider l'intégrité des clés étrangères territoriales (`country_id`, `province_id`).
     - ⚠️ **Préservation intégrale des comptes existants et Admin** : Les comptes existants déjà opérationnels et le compte Admin (`admin@marcheagricole.cd`) doivent être préservés sans aucune régression ni interruption de service.
     - ⚠️ **Règle d'or 1 respectée** : L'inscription et l'onboarding ne doivent **jamais** permettre la création d'une production agricole, d'un produit d'exploitation ou d'une campagne.
     - ⚠️ **Non-régression absolue** : Préservation intégrale des garanties de validation d'AUTH-2 (confirmation e-mail et protection des dashboards) et d'AUTH-3 (mot de passe oublié et réinitialisation).

### ADR-032 : Spécification Technique de la Migration SQL 26, Privilèges de Colonnes et Validation Structurelle de l'Onboarding (AUTH-4.1)
* **Date** : 2026-10-11 | **Statut** : Validé et Implémenté Localement (Scripts SQL corrigés et durcis — Non exécuté en production)
* **Contexte** : Dans le cadre de la sous-étape AUTH-4.1, la mise en place du rôle transitoire `unassigned` et du statut `onboarding_status` nécessitait d'empêcher formellement tout contournement par requête directe client, de neutraliser le trigger d'inscription automatique au signup et de garantir l'étanchéité absolue de la RPC privilégiée suite à l'audit de sécurité final.
* **Décision & Corrections de Sécurité Appliquées** :
  1. **Privilèges de Colonnes Strictes (`REVOKE UPDATE global` + `GRANT UPDATE sélectif`)** :
     - Révocation formelle du privilège `UPDATE` sur l'ensemble de la table `profiles` pour `authenticated`, `anon` et `PUBLIC`.
     - Réattribution chirurgicale du privilège `UPDATE` à `authenticated` uniquement sur les colonnes applicatives autorisées : `full_name`, `phone`, `avatar_url`, `avatar_cloudinary_public_id`, `updated_at`.
     - Garantie physique PostgreSQL : aucune requête directe client PostgREST ne peut modifier `role` ou `onboarding_status` sans lever une erreur `42501` (permission denied).
  2. **Contrôle d'Intégrité Bi-dimensionnel dans le Trigger Anti-Escalade** :
     - Le trigger `prevent_profile_role_escalation` surveille simultanément toute variation de `role` OU de `onboarding_status` : `(NEW.role IS DISTINCT FROM OLD.role) OR (NEW.onboarding_status IS DISTINCT FROM OLD.onboarding_status)`.
     - Bloque toute tentative de modifier isolément `onboarding_status` sans respecter la transition légitime d'onboarding.
     - Valide la transition unique et légitime : `OLD.role = 'unassigned' AND OLD.onboarding_status = 'pending' AND NEW.role IN ('company', 'reseller') AND NEW.onboarding_status = 'completed'` en vérifiant la présence effective et matérielle de l'entité liée en base (`companies` avec `created_by = NEW.id` ou `resellers` avec `id = NEW.id`).
     - Interdiction absolue et inconditionnelle de toute transition vers le rôle `admin`.
  3. **RPC `complete_user_onboarding` (`SECURITY DEFINER`) et Anti-Écrasement** :
     - Fige `search_path = public, pg_temp` pour prévenir toute injection de schéma.
     - Privilège d'exécution restreint à `authenticated` (`REVOKE FROM PUBLIC`).
     - Verrouillage pessimiste immédiat (`SELECT ... FOR UPDATE`) sur le profil appelant pour éliminer les doubles clics et attaques concurrentes.
     - Rejet formel si `p_role = 'admin'` ou si le profil est déjà complété (`onboarding_status = 'completed'`).
     - Validation relationnelle stricte : vérification que `p_province_id` appartient formellement à `p_country_id`.
     - Protection anti-écrasement sans `ON CONFLICT DO UPDATE` aveugle : vérification préalable de non-existence d'entité en conflit et levée d'exception explicite si une entité existe déjà.
     - Génération déterministe du slug d'entreprise et insertion atomique.
  4. **Neutralisation du Trigger d'Inscription `handle_new_user_registration`** :
     - Suppression de toute création automatique dans `companies` ou `resellers` lors du `signUp()`.
     - Ignorance explicite de toute valeur de rôle ou de données métier transmise dans `raw_user_meta_data`.
     - Initialisation systématique de tout nouvel utilisateur avec `role = 'unassigned'` et `onboarding_status = 'pending'`.
  5. **Garantie Rétrocompatible et Règle d'Or 1** :
     - 100% des comptes existants (Société, Revendeur, Admin) sont préservés avec `onboarding_status = 'completed'`.
     - Zéro création de production agricole lors de l'onboarding.
* **Fichiers livrés** :
  - [`supabase/migrations/20261011000026_auth_onboarding_and_provisional_role.sql`](file:///d:/Marché%20agricole/supabase/migrations/20261011000026_auth_onboarding_and_provisional_role.sql)
  - [`supabase/tests/phase_auth4_1_onboarding_db_test.sql`](file:///d:/Marché%20agricole/supabase/tests/phase_auth4_1_onboarding_db_test.sql) (9 scénarios de test d'homologation)

### ADR-033 : Validation Locale, Homologation et Traitement des Erreurs de l'Interface d'Onboarding et de la Server Action (AUTH-4.3 & AUTH-4.4)
* **Date** : 2026-10-12 | **Statut** : Validé et Recetté Localement (Suite de 28 tests validée à 100%, TypeScript 0 erreur, Build ✓ 41/41 routes — Non exécuté en production)
* **Contexte** : Dans le cadre d'AUTH-4.3 et de la recette AUTH-4.4, l'implémentation de la page `/onboarding` et de sa Server Action `completeOnboardingAction` devait garantir la cohérence contractuelle parfaite avec la RPC `complete_user_onboarding`, l'absence de régression sur les parcours existants (AUTH-2, AUTH-3, dashboards), et l'étanchéité absolue face aux erreurs et doubles soumissions.
* **Décisions & Garanties Validées** :
  1. **Contrat d'Appel Strict & Alignement 1:1 des Paramètres** :
     - Les 11 paramètres attendus par la RPC PostgreSQL (`p_role`, `p_country_id`, `p_province_id`, `p_city`, `p_company_name`, `p_company_description`, `p_company_address`, `p_company_phone`, `p_business_name`, `p_reseller_type`, `p_delivery_address`) sont extraits, validés et transmis fidèlement par `completeOnboardingAction`.
     - Les champs non pertinents pour un rôle donné sont formellement transmis à `null` pour prévenir toute pollution croisée.
  2. **Défense en Profondeur sur l'Attribution des Rôles** :
     - Barrière 1 (Client) : Cartes interactives restreintes exclusivement à `company` et `reseller`.
     - Barrière 2 (Server Action) : Rejet immédiat de toute valeur de rôle différente de `'company'` ou `'reseller'` (rejet explicite de `'admin'`).
     - Barrière 3 (RPC `complete_user_onboarding`) : Exception levée si `p_role = 'admin'` ou `p_role NOT IN ('company', 'reseller')`.
     - Barrière 4 (Trigger `prevent_profile_role_escalation`) : Blocage inconditionnel si `NEW.role` n'est pas dans `('company', 'reseller')`.
  3. **Protection Anti-Double Soumission & Idempotence** :
     - Au niveau client, le composant `SubmitButton` (`useFormStatus`) désactive physiquement le bouton et affiche un indicateur de chargement dès le premier clic.
     - Au niveau base de données, la RPC effectue un verrou pessimiste `SELECT ... FOR UPDATE` sur le profil et rejette toute soumission répétée (`onboarding_status = 'completed'`).
     - Au niveau Server Action, la détection d'un profil déjà complété déclenche une redirection gracieuse vers le tableau de bord sans écran d'erreur bloquant.
  4. **Isolation et Non-Régression** :
     - Redirection hermétique des comptes `unassigned/pending` vers `/onboarding` depuis toute route `/dashboard/*`.
     - Préservation intégrale des comptes existants (`company`, `reseller`, `admin`), confirmée par les suites de tests de session (`test-session-isolation.mjs` : 20/20 validés).
     - Maintien des flux AUTH-2 (e-mail confirmation $\rightarrow$ `/login?verified=true`) et AUTH-3 (recovery $\rightarrow$ `/reset-password` $\rightarrow$ `/login?password_updated=true`), confirmés par `test-auth2-redirects.mjs` (10/10 validés).
  5. **Condition Préalable Impérative d'Homologation en Production** :
     - ⚠️ La migration SQL 26 doit être appliquée en base Supabase **AVANT** le déploiement du code Next.js contenant la relecture de `onboarding_status`. Dans le cas contraire, l'absence de la colonne `onboarding_status` provoquerait le rejet des profils vers `/login?error=profile_missing`.
* **Fichiers livrés** :
  - [`src/lib/actions/auth.ts`](file:///d:/Marché%20agricole/src/lib/actions/auth.ts) (`completeOnboardingAction`)
  - [`src/components/onboarding/OnboardingForm.tsx`](file:///d:/Marché%20agricole/src/components/onboarding/OnboardingForm.tsx)
  - [`src/app/onboarding/page.tsx`](file:///d:/Marché%20agricole/src/app/onboarding/page.tsx)
  - [`scripts/test-auth4-onboarding-matrix.mjs`](file:///d:/Marché%20agricole/scripts/test-auth4-onboarding-matrix.mjs) (28 tests unitaires/intégration)

### ADR-034 : Protocole d'Exécution Sécurisée et Fiche Opérationnelle de la Migration 26 (AUTH-4.13)
* **Date** : 2026-10-12 | **Statut** : Validé (En attente d'autorisation humaine d'application)
* **Contexte** : Avant toute modification sur la base de production `gonerlgkdnbdewjbebvq`, un audit d'outillage approfondi a démontré une incompatibilité formelle de l'outil MCP `apply_migration` avec les scripts enveloppés dans `BEGIN; ... COMMIT;` (conflit de transactions imbriquées sous PostgreSQL). Il a été requis d'établir une procédure d'application rigoureuse, vérifiable, sans ambiguïté et zéro risque pour les 10 comptes existants.
* **Décisions & Garanties Validées** :
  1. **Mode d'Exécution Unique Retenu** :
     - Utilisation exclusive du **SQL Editor du Dashboard Supabase** pour l'application directe de `20261011000026_auth_onboarding_and_provisional_role.sql`.
     - L'éditeur web transmettant directement le flux au moteur PostgreSQL, l'atomicité transactionnelle native `BEGIN ... COMMIT` est respectée.
  2. **Contrôles Post-Migration et Zéro Perte de Données** :
     - 6 requêtes en lecture seule strictes sont définies avec critères d'arrêt stricts pour vérifier les colonnes, contraintes, RPC, triggers, privilèges colonnes et la parité 1:1 exacte avec la table de sauvegarde `public._backup_profiles_pre_auth4`.
  3. **Innocuité de la Suite de 9 Tests SQL** :
     - La suite `supabase/tests/phase_auth4_1_onboarding_db_test.sql` est certifiée sans effet de bord : tests 1 à 8 sur catalogues système, test 9 appelant la RPC hors session et rejeté immédiatement dès la vérification `auth.uid() IS NULL` sans aucune écriture persistée.
  4. **Ordonnancement Strict et Séparation des Autorisations** :
     - Découpage étanche en 9 étapes : précontrôles $\rightarrow$ autorisation migration $\rightarrow$ exécution SQL Editor $\rightarrow$ contrôles post-migration $\rightarrow$ tests SQL $\rightarrow$ rapport de validation $\rightarrow$ autorisation distincte CLI repair $\rightarrow$ autorisation déploiement Vercel $\rightarrow$ recette fonctionnelle.
     - Aucune synchronisation anticipée ni déploiement automatique.
* **Fichiers associés** :
  - [`supabase/migrations/20261011000026_auth_onboarding_and_provisional_role.sql`](file:///d:/Marché%20agricole/supabase/migrations/20261011000026_auth_onboarding_and_provisional_role.sql)
  - [`supabase/tests/phase_auth4_1_onboarding_db_test.sql`](file:///d:/Marché%20agricole/supabase/tests/phase_auth4_1_onboarding_db_test.sql)

### ADR-035 : Levée des Réserves Techniques, Privilèges Colonnes et Cohérence Chirurgicale des Profils (AUTH-4.14)
* **Date** : 2026-10-12 | **Statut** : Validé (En attente d'autorisation humaine d'application)
* **Contexte** : Avant le passage en production, un réexamen approfondi a été mené pour éliminer toute affirmation abusive (« atomicité garantie »), clarifier la matrice des privilèges PostgreSQL sur `public.profiles`, verrouiller le contrôle de non-régression des 10 profils historiques et expliciter les impacts de la fenêtre de transition sur les utilisateurs.
* **Décisions & Garanties Validées** :
  1. **Réserve Explicite sur l'Atomicité du SQL Editor** :
     - Confirmation : PostgreSQL garantit l'atomicité transactionnelle au niveau moteur si le bloc `BEGIN ... COMMIT` lui parvient intact.
     - Réserve : Supabase Studio (interface web) n'offre pas de SLA contractuel sur le transport HTTP de scripts multi-instructions volumineux. L'affirmation d'atomicité inconditionnelle est remplacée par une réserve documentée recommandant l'absence de coupure réseau lors du clic « Run ».
  2. **Matrice Précise des Privilèges de Colonnes** :
     - La révocation `REVOKE UPDATE ON public.profiles` fait passer `has_table_privilege` à `FALSE` pour `authenticated`.
     - L'accès n'est rouvert qu'au niveau colonne via `GRANT UPDATE (...)` sur `full_name`, `phone`, `avatar_url`, `avatar_cloudinary_public_id`, `updated_at`.
     - Les colonnes structurelles (`id`, `role`, `onboarding_status`, `created_at`) restent strictement interdites aux utilisateurs directs.
  3. **Contrôle Chirurgical de Parité des Profils Historiques** :
     - Le contrôle post-migration C6 est renforcé pour effectuer une vérification croisée entre `_backup_profiles_pre_auth4` et `profiles`, garantissant 0 perte d'identifiant, 0 altération de rôle, 100% de passage à `completed` et 0 doublon.
  4. **Gestion Déterministe de la Fenêtre de Transition** :
     - Les profils historiques conservent leur accès au dashboard sans régression (leurs rôles sont préservés et les Server Actions de profil respectent la liste des colonnes autorisées).
     - Tout nouvel utilisateur inscrit durant la fenêtre reçoit le rôle provisoire `unassigned` et doit patienter jusqu'au déploiement Vercel (où le middleware le dirigera vers `/onboarding`). Aucune modification manuelle de rôle n'est permise.

### ADR-036 : Validation des Critères Bloquants et Durcissement Strict du Test 9 (AUTH-4.15)
* **Date** : 2026-10-12 | **Statut** : Validé (En attente d'autorisation humaine d'application)
* **Contexte** : Dans le cadre de l'audit final avant autorisation humaine de migration, validation absolue des requêtes de non-régression, vérification formelle de l'innocuité des tests SQL et durcissement de la chaîne de rejet d'authentification du Test 9.
* **Décisions & Garanties Validées** :
  1. **Enrichissement du Contrôle 6** : Ajout de la métrique `new_unassigned_accounts` pour différencier immédiatement tout nouveau compte créé pendant la fenêtre de transition des 10 profils historiques sauvegardés.
  2. **Durcissement Matériel du Test 9** : Remplacement du matching partiel par l'égalité stricte du message d'erreur (`SQLERRM = 'Non authentifié : session utilisateur requise pour finaliser l''onboarding.'`). Confirmation mathématique qu'aucune exception d'échec ne peut être absorbée par le test.
  3. **Isolation et Règle d'Innocuité** : Aucune écriture résiduelle n'est générée par la suite de tests SQL.
* **Fichiers associés** :
  - [`supabase/tests/phase_auth4_1_onboarding_db_test.sql`](file:///d:/Marché%20agricole/supabase/tests/phase_auth4_1_onboarding_db_test.sql) (durcissement appliqué localement)

### ADR-037 : Clôture de l'Audit, Validation du Précontrôle Transactionnel et Délimitation des Risques (AUTH-4.16)
* **Date** : 2026-10-12 | **Statut** : Validé (En attente d'autorisation humaine d'application)
* **Contexte** : Avant de clôturer l'audit préalable à l'autorisation humaine de migration, analyse approfondie du mécanisme de précontrôle transactionnel face au pooler de Supabase Studio, confirmation de l'inviolabilité du fichier de tests et cadrage exhaustif des responsabilités et garanties système.
* **Décisions & Garanties Validées** :
  1. **Analyse du Précontrôle Transactionnel & Mode Pooler** :
     - Les tables temporaires (`TEMP TABLE`) étant isolées à la session PostgreSQL active, toute vérification dans une requête SQL Editor ultérieure présente un risque d'ambiguïté si le pooler (Supavisor) alloue un backend différent.
     - Recommandation d'un précontrôle mono-requête autonome par bloc PL/pgSQL ou vérification immédiate du code d'erreur `22012` renvoyé lors de la tentative.
  2. **Sanctuarisation des Profils Provisoires** :
     - Règle d'or : tout utilisateur s'inscrivant entre l'application de la migration et le déploiement Vercel conserve obligatoirement son statut `unassigned/pending`. Aucune altération manuelle n'est tolérée.
  3. **Cartographie des 4 Niveaux de Responsabilité Technique** :
     - (a) Moteur PostgreSQL : atomicité native DDL prouvée ; (b) Supabase Studio : absence de SLA sur les coupures HTTP proxy ; (c) Fenêtre Vercel : redirection temporaire 404 sur `/dashboard/unassigned` nécessitant une fenêtre minimale ; (d) Sauvegarde `_backup_profiles_pre_auth4` : couverture limitée à la table `profiles` locale.

### ADR-038 : Contrôle Final Pré-Migration et Alignement Strict du Test 9 (AUTH-4.17)
* **Date** : 2026-10-12 | **Statut** : Validé (En attente d'autorisation humaine d'application)
* **Contexte** : Contrôle technique ultime avant autorisation humaine d'application de la migration 26 sur Supabase Production.
* **Décisions & Garanties Validées** :
  1. **Validation DDL Intégrale de la Migration 26** :
     - 300 lignes inspectées, compatibilité transactionnelle PostgreSQL complète, contraintes, RPC `SECURITY DEFINER` avec `SET search_path = public, pg_temp`, triggers d'inscription et anti-escalade opérationnels.
  2. **Correction et Alignement 1:1 du Test 9** :
     - Détection d'une discordance textuelle entre la ligne 168 de la migration (`'Non authentifié : une session active est requise.'`) et l'assertion du test 9.
     - Correction locale appliquée dans `phase_auth4_1_onboarding_db_test.sql` pour assurer la stricte égalité 1:1 et éliminer tout risque de faux échec lors de la recette.
  3. **Séquencement Opératoire Strict** :
     - Ordonnancement étanche en 9 étapes maintenant une barrière stricte entre la migration, les tests, le repair CLI éventuel et le déploiement Vercel.
* **Fichiers associés** :
  - [`supabase/migrations/20261011000026_auth_onboarding_and_provisional_role.sql`](file:///d:/Marché%20agricole/supabase/migrations/20261011000026_auth_onboarding_and_provisional_role.sql)
  - [`supabase/tests/phase_auth4_1_onboarding_db_test.sql`](file:///d:/Marché%20agricole/supabase/tests/phase_auth4_1_onboarding_db_test.sql) (SHA256: `01e84cc5becfea92f1c476ed596a27f4a568021b6efc61f2f4149b4a66ff56e3`)

### ADR-039 : Validation Opérationnelle Finale et Protocole en 10 Étapes (AUTH-4.18)
* **Date** : 2026-10-12 | **Statut** : Validé (En attente d'autorisation humaine d'application)
* **Contexte** : Validation matérielle ultime sur disque des fichiers de migration et de test avant soumission pour décision humaine d'application.
* **Décisions & Garanties Validées** :
  1. **Certification des Empreintes sur Disque** :
     - Migration 26 : 299 lignes, 12 818 octets, SHA256: `f4a47871c64c088c578439e68f5ff5482129bff6c9091e6e87026ccc405adf8f`.
     - Tests SQL : 201 lignes, 10 030 octets, SHA256: `01e84cc5becfea92f1c476ed596a27f4a568021b6efc61f2f4149b4a66ff56e3`.
     - Correspondance stricte 1:1 du message d'erreur d'authentification entre la RPC et le Test 9 (`'Non authentifié : une session active est requise.'`).
  2. **Protocole Opérationnel en 10 Étapes** :
     - Établissement d'une séquence rigoureuse pour l'intervention : préconditions $\rightarrow$ fenêtre d'atténuation $\rightarrow$ application SQL Editor $\rightarrow$ arrêt strict sur anomalie $\rightarrow$ 6 contrôles lecture seule $\rightarrow$ 9 tests SQL $\rightarrow$ rapport complet $\rightarrow$ autorisation distincte migration repair $\rightarrow$ autorisation distincte Vercel $\rightarrow$ recette post-déploiement.
  3. **Principe de Préservation Inconditionnelle** :
     - En cas d'erreur ou d'incident, interdiction absolue de suppression de compte utilisateur, de modification manuelle de rôle ou de rollback improvisé.

### ADR-040 : Incompatibilité Démontrée du MCP apply_migration et Verrouillage SQL Editor (AUTH-4.20)
* **Date** : 2026-10-13 | **Statut** : Validé (Verdict C — MCP Incompatible)
* **Contexte** : Audit technique approfondi de l'outil `apply_migration` du MCP Supabase pour déterminer s'il peut appliquer la migration 26 sans intervention manuelle dans le SQL Editor.
* **Preuves et Décisions Validées** :
  1. **Conflit d'Encapsulation Transactionnelle (`BEGIN;` / `COMMIT;`)** :
     - L'outil MCP relaie la requête à l'API Management Supabase (`POST /v1/projects/{ref}/database/migrations`), qui encapsule déjà le script dans une transaction backend.
     - Les instructions explicites `BEGIN;` (L. 7) et `COMMIT;` (L. 299) provoquent un avertissement à l'ouverture et une clôture prématurée de la transaction PostgreSQL. Cela brise l'atomicité gérée par l'API, rend impossible le rollback automatique et expose le driver à des erreurs de protocole transactionnel.
  2. **Désalignement Matériel de Version dans `schema_migrations`** :
     - Constat en base : la table `supabase_migrations.schema_migrations` stocke un timestamp dynamique généré à la volée par l'API (ex. `20260929212306` pour la migration 24) au lieu du préfixe numérique du fichier local (`20261011000026`).
     - L'appel via MCP briserait l'alignement avec les outils de CLI standard (`supabase migration list`, `supabase migration repair`).
  3. **Verdict Officiel** :
     - **C — MCP INCOMPATIBLE**.
     - Maintien exclusif de l'exécution manuelle dans le SQL Editor Dashboard pour garantir l'atomicité native du bloc transactionnel complet (300 lignes de `BEGIN;` à `COMMIT;`).

### ADR-041 : Audit Final et Certification Pré-Déploiement GitHub / Vercel (AUTH-4.29)
* **Date** : 2026-10-13 | **Statut** : Validé (Prêt pour publication par l'utilisateur)
* **Contexte** : Audit complet du périmètre Git, validation de l'absence de fuite de secrets, certification de la chaîne de compilation et non-régression avant push GitHub et déploiement Vercel.
* **Preuves et Décisions Validées** :
  1. **Étanchéité Git & Absence de Secrets** : Aucun fichier .env* avec secrets n'est inclus dans le suivi Git. .env.local est strictement ignoré via .gitignore. 0 secret en dur détecté dans les modifications.
  2. **Certification Compilation & Typage** : npx tsc --noEmit validé avec 0 erreur (code 0). npm run build certifié avec 41/41 routes compilées sans erreur (code 0), incluant la route SSR dynamique /onboarding (8.05 kB).
  3. **Couverture de Tests** : 28/28 tests de la matrice d'onboarding réussis (100%), 10/10 tests de non-régression AUTH-2 réussis (100%), 20/20 tests d'isolation de session réussis (100%).
  4. **Périmètre Délimité & Immuable** : Seuls les fichiers spécifiques à AUTH-4 sont inclus. Aucun push Git ni modification Supabase n'est exécuté sans action directe de l'utilisateur.

### ADR-042 : Double Verrouillage du Rejet Google OAuth /login et Préservation de la Liaison d'Identités Vérifiées (AUTH-5.16)
* **Date** : 2026-10-26 | **Statut** : Validé et Appliqué Localement
* **Contexte** : L'audit AUTH-5.15 a identifié qu'un utilisateur sans compte Radiza utilisant le bouton Google de `/login` parvenait à accéder à `/onboarding` et à choisir son rôle, contournant la séparation stricte Inscription / Connexion. L'analyse a démontré : (1) sur la branche `!effectiveIntendedRole` de `/auth/callback`, la recopie brute de `cookieStore.getAll()` réémettait les cookies de session actifs sur la réponse au lieu de les expirer ; (2) le middleware interceptait la redirection vers `/register` pour cet utilisateur avec rôle `unassigned` et le déviait automatiquement vers `/onboarding`. Par ailleurs, les comptes créés avec mot de passe se connectant avec Google avec la même adresse vérifiée bénéficient de la liaison automatique Supabase GoTrue sans duplication de profil.
* **Décisions & Garanties Validées** :
  1. **Purge Exhaustive des Cookies de Session dans le Route Handler Callback** :
     - Sur la branche `!effectiveIntendedRole` de `src/app/auth/callback/route.ts`, appel de `supabase.auth.signOut({ scope: "local" })` avec journalisation des erreurs.
     - Invalidation inviolable de tous les cookies de session Supabase (`sb-*`, `auth-token`, `supabase`) et du cookie de rôle éphémère (`radiza_oauth_role`) avec `maxAge = 0`, `expires = new Date(0)` et suppression du `cookieStore` local.
     - Interdiction absolue de réémettre les valeurs positives des cookies de session sur la réponse `noRoleResponse`.
  2. **Double Verrouillage Défensif dans le Middleware SSR (`middleware.ts`)** :
     - Exception formelle dans `updateSession` : si la route est `/register` avec le paramètre `error=no_account_google`, toute redirection vers `/onboarding` est **strictement prohibée**, même en présence d'un profil `unassigned` ou de cookies résiduels.
     - Purge défensive additionnelle de tous les cookies de session sur la réponse `supabaseResponse`.
  3. **Préservation de la Liaison Native d'Identités Google pour Comptes Existants (Scénario D)** :
     - Supabase GoTrue lie nativement les identités Google vérifiées aux comptes e-mail existants sous le même `user_id`.
     - Inspection directe en lecture seule : 0 compte dupliqué, 0 profil dupliqué. Le profil existant et complété (`onboarding_status = 'completed'`) est immédiatement dirigé vers son tableau de bord respectif sans mot de passe redondant.
  4. **Garantie de Reprise d'Inscription Normale (Scénario B)** :
     - Tout compte Auth incomplet créé lors d'une tentative `/login` rejetée peut reprendre son inscription via `/register/company` ou `/register/reseller`. Le rôle choisi est verrouillé par `set_user_intended_role` sans conflit d'identité ni duplication de profil.
* **Fichiers modifiés** :
  - [`src/app/auth/callback/route.ts`](file:///d:/Marché%20agricole/src/app/auth/callback/route.ts)
  - [`src/lib/supabase/middleware.ts`](file:///d:/Marché%20agricole/src/lib/supabase/middleware.ts)
  - [`scripts/test-auth5-google-oauth.mjs`](file:///d:/Marché%20agricole/scripts/test-auth5-google-oauth.mjs)


---

### ADR-043 : Durcissement de Sécurité Post-Audit — Migration 30 (Non Appliquée)
* **Date** : 2026-11-01 | **Statut** : Préparé localement — **NON appliqué en production** — en attente d'un environnement isolé et de validation humaine
* **Contexte** : L'audit global du 2026-11-01 (dossier `audit-radiza`) a confirmé en production, en lecture seule, plusieurs contournements des règles métier directement via l'API REST publique (clé `anon`) : RPC `SECURITY DEFINER` dont le contrôle est sauté pour un appelant anonyme (`IF auth.uid() IS NOT NULL AND …`), commandes modifiables directement (statut, montant, entreprise), prix des propositions réécrivables par le revendeur, notifications et journaux d'audit falsifiables, auto-attribution du badge « vérifiée », absence de contrôle du stock des productions, fuite de commande via `lookup_order_for_delivery` pour un anonyme.
* **Décisions** :
  1. Toute écriture sur `orders`, `order_items`, `stock_reservations`, `audit_logs` et toute création de `notifications` passe exclusivement par des fonctions serveur `SECURITY DEFINER` (plus aucun privilège d'écriture directe pour `anon`/`authenticated`).
  2. Les RPC applicatives ne sont plus exécutables par `anon` ; toute RPC exige `auth.uid()` ; les helpers RLS restent exécutables par `anon` (politiques publiques).
  3. Changement de statut des commandes via la RPC `update_order_status` : progression vers l'avant uniquement (pending → confirmed → preparing → ready), entreprise vendeuse uniquement. *Interprétation de BR-ORD-05 à confirmer par le métier.*
  4. Le prix d'une commande issue d'une proposition provient exclusivement de `demand_responses`, désormais non modifiable par le revendeur ; la commande est refusée si le prix a changé depuis l'affichage (`p_expected_unit_price`).
  5. **Contrôle physique du stock des productions** : aucune commande (campagne ou proposition) ne peut faire dépasser la quantité de la production, en comptant les réservations actives ET livrées. Le calcul du stock de CAMPAGNE reste celui de BR-STK-01 (réservations actives) en attendant l'arbitrage A11.
  6. `verification_status`, `created_by`, `is_active` des entreprises : modifiables par l'administrateur uniquement (RPC `admin_set_company_verification`). Coordonnées privées (téléphone, e-mail, adresse) non lisibles anonymement.
  7. Les administrateurs ne sont plus créés par migration (bloc de la migration 14 neutralisé : mot de passe en clair).
* **Points volontairement NON tranchés (arbitrages métier en attente)** : A3 (plafond cumulé des campagnes), A4 (statut d'une production avec campagnes actives), A5 (statut minimum de livraison, annulation revendeur en `confirmed`), A6 (écrans admin), A7 (multi-entreprises, changement de province), A11 (une commande livrée libère-t-elle du stock de campagne ?).
* **Fichiers** : `supabase/migrations/20261101000030_security_hardening.sql`, `supabase/tests/security_hardening_030_test.sql`.

### ADR-044 : Montée de Version Next.js 15.5.28 / React 19 (Correctifs de Sécurité)
* **Date** : 2026-11-01 | **Statut** : Appliqué localement (build et TypeScript validés) — non déployé
* **Contexte** : Next.js 14.2.35 est concerné par 26 avis de sécurité (dont RCE critiques sur l'Image Optimization API et l'hébergement Windows) sans correctif en 14.x.
* **Décision** : passage à `next@15.5.28` (étiquette officielle « backport », plus basse version corrigeant tous les avis jusqu'à 15.5.27), React/React DOM 19.3.1. Next 16 écarté (migration d'architecture inutile). `@supabase/ssr` conservé en 0.5.2 (compatible avec `cookies()` asynchrone).
* **Conséquences** : `createClient()` serveur asynchrone ; `params`/`searchParams` asynchrones ; `useFormState` → `useActionState`. Optimiseur d'images restreint au projet Supabase et au compte Cloudinary configurés ; en-têtes HTTP de sécurité ajoutés.
* **Résidu** : `npm audit` signale encore `postcss` 8.4.31 embarqué par Next 15.5.28 (outil de build, CSS interne uniquement) ; correction uniquement via Next 16 ou un `overrides` non supporté officiellement — décision laissée au porteur du projet.

### ADR-045 : Décisions Métier Validées A3, A4, A5, A6, A11, A12, A13
* **Date** : 2026-11-02 | **Statut** : Validé par le porteur du projet — intégré localement (migration 31 NON appliquée)
* **Décisions** :
  - **A3** — Une campagne engage la totalité de son volume ; le volume engagé d'une production (campagnes ouvertes `draft`/`active`/`paused` + réservations et livraisons hors de ces campagnes) ne dépasse jamais sa quantité (BR-CMP-03-bis).
  - **A4** — Une production `harvested` ne change pas de statut tant qu'une campagne `active` ou `paused` en dépend (BR-PRD-04-bis).
  - **A5** — Livraison uniquement depuis `ready` ; annulation : revendeur en `pending` seulement, entreprise en `pending` ou `confirmed` (BR-ORD-05-ter).
  - **A6** — Administrateur : vérification des entreprises via `admin_set_company_verification` + listes en lecture seule (BR-ADM-01/02).
  - **A11** — Une commande livrée reste consommée sur la campagne ; seule l'annulation libère du volume (BR-STK-01).
  - **A12** — Campagne annulée jamais réactivée ; campagne terminée rouverte seulement avec une date de fin prolongée (BR-CMP-05-bis).
  - **A13** — Progression des statuts de commande vers l'avant uniquement (déjà en place, migration 30 ; BR-ORD-05-bis).
* **Précisions d'implémentation retenues** : un brouillon de campagne engage aussi son volume (A3) ; une campagne `paused` compte comme rattachée (A4) ; la réouverture d'une campagne terminée exige une nouvelle date de fin renseignée, postérieure à l'ancienne et ≥ aujourd'hui (A12).
* **Implémentation** : `supabase/migrations/20261102000031_business_rules_a3_a13.sql` (fonctions de la migration 30 reprises par extraction contrôlée), `supabase/tests/business_rules_031_test.sql` (tests comportementaux R0–R7), `src/lib/utils/{stockRules,orderRules}.ts`, tests unitaires `tests/unit/businessRules.test.ts`.

### ADR-046 : Campagnes Expirées, Protection des Productions, Réouverture et Stock Revendeur (Migration 32)
* **Date** : 2026-11-03 | **Statut** : Décisions validées par le porteur du projet — implémentation locale, migration 32 **NON appliquée**
* **Décisions** : C1 (clôture automatique des campagnes `active` et `paused` expirées), C2 (une campagne effectivement expirée n'engage plus de volume), C3 (réouverture par report d'au moins une destination sans prolonger une date générale encore valide), A4/D1 (produit et unité figés), D2 (production récoltée exigée, même pour un brouillon et à toute activation), D3 (ni passage public → non public ni archivage), D5 (règles de date générale), A12-bis (report d'au moins une destination si toutes sont expirées), stock agrégé revendeur, une série par unité dans les graphiques.
* **Précisions d'implémentation** :
  - la nouvelle date générale n'est **exigée** que si l'expiration vient de la date générale ; quand une date est fournie, D5 s'applique toujours ;
  - la réouverture par simple report d'une destination (campagne restée au statut ouvert) revérifie D2 et A3 (trigger sur `campaign_destinations`), car C2 a pu libérer puis réengager son volume ;
  - commande refusée sur une campagne non effectivement ouverte, y compris pour un revendeur desservi par une zone de livraison sans destination propre (trou constaté dans la 031) ;
  - nouvelles fonctions : `search_path = ''` et noms qualifiés ; `create_order_with_reservation` aussi depuis la revue (R-1) ;
  - clôture : `FOR UPDATE SKIP LOCKED` (une campagne verrouillée par une commande en cours est traitée au passage suivant) ; une ligne `audit_logs` par campagne, `actor_id` vide (colonne nullable, migration 006).
* **Corrections de la revue ciblée (2026-11-03, intégrées dans la 032 non appliquée)** :
  - **C-2** : une destination ne peut plus être déplacée vers une autre campagne ;
  - **C-3 / R-4** (décision validée) : seul le report d'une destination existante rouvre une campagne fermée par ses destinations ; ajout et suppression ne la rouvrent jamais ; l'ouverture est évaluée avant / après l'opération, sans tenir compte du statut (une campagne `completed` n'est pas rendue rouvrable autrement que par un report) ; la suppression en cascade d'une campagne est ignorée (`pg_trigger_depth() > 1`, et campagne déjà absente) ;
  - **C-4** : unité de campagne = unité de production (`guard_campaign_consistency` redéfinie, trigger étendu à `unit`) ; unité de production figée par campagne non annulée, réservation active ou proposition ouverte ;
  - **C-5** : volumes déclarés par unité dans le catalogue produits ;
  - **C-6** : synchronisation des destinations ordonnée (suppressions anticipées pour conflit de ville → mises à jour qui restent ouvertes → ajouts, ouvertes d'abord → mises à jour qui ferment → suppressions) ; un ajout portant la ville d'une destination retirée reprend cette destination ; refus explicite, avant toute écriture, d'une modification qui rouvrirait la campagne sans report. La synchronisation reste une suite d'appels (non atomique, limitation préexistante) ; une fonction serveur unique est l'évolution proposée si elle ne suffit pas ;
  - **R-1** : `create_order_with_reservation` passe en `search_path = ''` (qualification vérifiée) ; **R-2** : fonctions 030 / 031 documentées dans `docs/security-search-path-review.md`, non modifiées.
* **Finalisation locale (2026-11-03, intégrée dans la 032 non appliquée ; 029–031 inchangées, aucune migration 033)** :
  - **C-3 / R-4 complété** : une campagne expirée par sa **date générale** n'est plus exemptée du contrôle des destinations ; sinon, si toutes ses destinations étaient aussi expirées, ajouter une destination ouverte ou supprimer la dernière destination expirée permettait ensuite de la rouvrir par une simple nouvelle date, sans report (contraire à BR-CMP-09). Le report sur une telle campagne ne déclenche pas D2 / A3 dans le trigger de destination : ils sont contrôlés au §5 avec la nouvelle date ;
  - **D2 à toute réouverture** : le trigger de campagne revérifie la production récoltée aussi quand une campagne au statut ouvert mais expirée redevient ouverte sans changement de statut (ex. nouvelle date générale) — cas non couvert jusque-là (BR-CMP-09) ;
  - **C-6 atomique** : `update_campaign_with_destinations` (SECURITY INVOKER, `search_path = ''`, verrou de la campagne) écrit campagne, zones, destinations et dépôts dans une seule transaction, dans l'ordre du plan `destinationSync.ts` ; la protection des destinations et dépôts commandés y est revérifiée. Remplace la suite d'appels de `updateCampaignAction` (plus d'état « campagne incomplète » en modification). La création (`createCampaignAction`) n'est pas concernée ;
  - **`create_order_with_reservation`** : la 030 retire déjà `EXECUTE` à `PUBLIC` et `anon` (conservé par `CREATE OR REPLACE` en 031 / 032) et la fonction refuse tout appel sans `auth.uid()` ; la 032 réaffirme les droits à l'identique (défense en profondeur). Seul appelant applicatif : `createOrderAction`, client de session (clé anon + JWT utilisateur), `p_reseller_id` = utilisateur authentifié.
* **Arbitrage C3 (2026-11-04, décision du porteur du projet, intégrée dans la 032 non appliquée)** : une destination ne peut servir à rouvrir une campagne expirée que si elle existait avant l'expiration de son propre délai de commande ; une destination créée après son expiration ne peut pas être prolongée pour contourner C3.
  - **Données** : `campaign_destinations.created_at` (migration 018, NOT NULL) comparé à la date limite courante (`created_at::date ≤ order_deadline_date`, dates dans le fuseau de la base comme `CURRENT_DATE`). L'historique des dates limites n'étant pas conservé, la date limite **courante** fait foi.
  - **Fiabilité** : `created_at` était modifiable par l'API ; le trigger de destination le fixe désormais à `now()` à l'insertion et le rend immuable (trigger étendu à `created_at`). Côté application, toute date limite saisie est ≥ aujourd'hui (création, modification, réouverture) : une destination créée par l'application satisfait toujours la règle. Seule l'action serveur `updateDestinationOrderDeadlineAction` (sans interface) permet une date passée.
  - **Ordre** : `reopen_campaign` et `update_campaign_with_destinations` traitent d'abord les destinations éligibles, le résultat ne dépend pas de l'ordre transmis.
* **Effet sur le test 031** : le scénario R5 (« terminée non rouverte sans prolongation ») est assoupli par C3 quand la date générale est valide ; le test 031 s'exécute **avant** l'application de la 032.
* **Fichiers** : `supabase/migrations/20261103000032_business_rules_d1_d7_stock.sql`, `supabase/tests/business_rules_032_test.sql`, `src/lib/utils/{productionRules,campaignReopenRules}.ts`, `tests/unit/rules032.test.ts`.

### ADR-047 : Réouverture, Clôture et Opérations Techniques des Campagnes (Migrations 32 et 33)
* **Date** : 2026-11-06 | **Statut** : Décisions validées par le porteur du projet — implémentation locale, migrations 32 et 33 **NON appliquées**
* **Décisions** :
  - **Modèle B encadré** : une campagne fermée par ses destinations se rouvre par le report d'une destination créée avant l'expiration de sa propre date limite ; ni ajout ni suppression ne la rouvrent ;
  - **la date générale prévaut sur les destinations** (BR-CMP-06) : BR-CMP-08 et le commentaire de la 032, qui affirmaient qu'une campagne ayant une destination ouverte n'est jamais close, sont corrigés ;
  - **statut d'origine conservé** par `campaigns.status_before_completion` : une campagne `paused` reste `paused` après réouverture ; `draft` suit les mêmes règles ; `cancelled` n'est jamais rouverte ;
  - **aucun administrateur humain ne rouvre**, quel que soit le canal ;
  - **opérations techniques** : admises seulement en session directe avec motif, identifiées dans `audit_logs` ; une requête `service_role` n'est pas légitime d'office ;
  - **réouvertures journalisées** dans les triggers, une ligne par réouverture, tous canaux ;
  - **planification** : tâche quotidienne de 00 h 05 UTC, créée inactive (migration 33), activée sur autorisation distincte ;
  - **dates en UTC** partout.
* **Choix d'implémentation** :
  - `session_user` sert de preuve : il ne dépend ni de `SET ROLE` ni de `SECURITY DEFINER`, et un client API ne peut pas le changer. Le motif seul ne prouve rien ;
  - liste autorisée (`postgres`, `supabase_admin`) plutôt que liste refusée ;
  - la clôture perd le droit `service_role`, accordé par la 030 : aucun code n'utilise cette clé et la tâche tourne avec le rôle propriétaire ;
  - `audit_logs.actor_id` référence `profiles` : l'identité système va dans `details` ;
  - `cron.schedule_in_database(..., active := false)` crée la tâche inactive en un seul appel ; une tâche existante n'est jamais modifiée.
* **Données de production prises en compte (2026-11-06)** : Tomates de Kananga, Riz de Bandundu et Maïs de Matadi, campagnes `active` à date générale dépassée, passeront à `completed` lors de la première clôture autorisée, sans effet sur leurs commandes, réservations et productions.
* **Risque préexistant non traité** : droits d'écriture de l'administrateur sur les campagnes, voir `docs/security-rules.md` §8.
* **Rotation du mot de passe administrateur (2026-11-06)** : effectuée, testée et confirmée par le porteur du projet ; clé temporaire révoquée.
* **Fichiers** : migrations 32 et 33, `supabase/tests/{security_hardening_030,business_rules_032,schedule_033}_test.sql`, `src/components/feed/ResellerProductionDetailActions.tsx`.

### ADR-048 : Barre Mobile Revendeur et Libellés Visibles (Lot 1 UX/UI)
* **Date** : 2026-11-07 | **Statut** : Décisions validées par le porteur du projet — implémentation locale, non commitée
* **Décisions** :
  - **barre mobile revendeur** à cinq entrées : Tableau de bord, Campagnes, Demandes, Commandes, Plus. Notifications et Mon profil passent dans Plus, avec badge. L'ancienne consigne de code « aucun raccourcissement » n'avait pas d'ADR et est retirée ;
  - **actions des cartes de demande** sur deux lignes, sans menu supplémentaire ;
  - **libellés** : Région pivot devient Région principale ; Territoire Pivot devient Territoire principal ; Territoire d'Opération Pivot devient Territoire principal d'intervention ; Province Pivot devient Province principale ; Identifiant Unique (UUID) devient Identifiant du compte ; Snapshot devient Prix au moment de la commande ; Copier le slug devient Copier l'identifiant ; Identifiant Slug Public devient Identifiant public ;
  - **statuts techniques** présentés en français : réservation Active, Libérée, Confirmée ; demande Convertie en commande, Annulée, Expirée.
* **Réserves vérifiées avant décision** :
  - **« Vérifié SSR »** : texte fixe affiché à tout revendeur, lié à aucune donnée et absent de la documentation. Il n'apporte aucune information : la mention est supprimée, sans remplacement ;
  - **« Prêt pour S4 »** : S4 désigne la phase de développement « Productions & Récoltes Société », sans sens métier. La mention devient « Prêt pour une production », affichée pour les seuls produits actifs, car un produit archivé ne peut pas recevoir de production.
* **Fichiers** : `src/components/reseller/ResellerBottomNav.tsx`, `src/components/demands/ResellerDemandCard.tsx`, `src/components/reseller/ResellerProfileView.tsx`, `src/components/reseller/ResellerProfileTerritoryCard.tsx`, `src/components/reseller/ResellerEditLocationDrawer.tsx`, `src/components/products/CompanyProductCard.tsx`, `src/components/orders/CompanyOrderDetailView.tsx`, `src/components/demands/CompanyDemandDetailView.tsx`.

### ADR-049 : Pannes de Lecture et Faux Vides (Lot 2A UX/UI)
* **Date** : 2026-11-09 | **Statut** : Périmètre validé par le porteur du projet — implémentation locale, non commitée
* **Décisions** :
  - **une panne n'est jamais une liste vide** : les lectures de listes lèvent une erreur au lieu de renvoyer `[]` ;
  - **lecture principale en échec** : la frontière `error.tsx` existante affiche l'indisponibilité et « Réessayer » ;
  - **lecture secondaire en échec** (formulaire, analyse, bloc du tableau de bord) : elle est isolée par `settleRead` et signalée par `DataUnavailableNotice`, la page reste utilisable ;
  - **« Réessayer »** enchaîne `router.refresh()` et `reset()`, car `reset()` seul ne relit pas les composants serveur ;
  - **aucune politique RLS modifiée**, aucune migration.
* **Laissé en l'état** : `getUnreadNotificationCount` renvoie 0 en cas d'erreur, car le lever ferait tomber tout le layout pour un simple badge.

### ADR-050 : Accessibilité Clavier des Modales (Lot 5A UX/UI)
* **Date** : 2026-11-09 | **Statut** : Périmètre validé par le porteur du projet — implémentation locale, non commitée
* **Décisions** :
  - **modales existantes conservées** : le comportement clavier est ajouté avec `useFocusTrap`, sans migration vers `Dialog` ou `Drawer` ni changement d'apparence ; la migration reste au Lot 5B ;
  - **Échap suit la logique de la modale** : bloqué pendant un envoi, comme le bouton Annuler ;
  - **formulaires d'administration** : l'envoi est signalé sur l'événement `submit`, car React diffère les mises à jour d'état effectuées dans une action de formulaire ;
  - **liste déroulante ouverte** : Échap la ferme seule, la modale reste ouverte ; règle appliquée dans `useFocusTrap`, donc aussi à `Dialog` et `Drawer`.
* **Non traité** : `EditCompanyProfileModal`, non importé. `ResellerLocationEditModal` est corrigé mais n'est atteignable depuis aucun écran.

### ADR-051 : Présentation des Graphiques du Tableau de Bord Société (Lot 4A UX/UI)
* **Date** : 2026-11-10 | **Statut** : Périmètre et décisions validés par le porteur du projet — implémentation locale, non commitée
* **Décisions** :
  - **une unité à la fois** : un sélecteur affiche une seule unité avec sa propre échelle, sans conversion (BR-FIN-04). Remplace les courbes superposées issues d'ADR-046, dont le principe « une série par unité » reste respecté ; « Nb demandes » reste la seule vue toutes unités ;
  - **classement des régions** : par quantité dans l'unité sélectionnée, puis nombre de demandes, puis nom ;
  - **« Voir tout »** : au-delà de 5 régions, un bouton déplie la liste dans la carte, sans nouvelle route ;
  - **unités distinctes** : seules la casse et les espaces sont normalisés, comme avant ; « tonne » et « tonnes » restent deux unités ;
  - **survol réservé à la souris** : le `mouseleave` émis après un toucher refermerait l'infobulle ; le toucher et le clavier passent par le clic et le focus.
* **Inchangé** : requêtes, RLS, migrations et dépendances npm ; badge « Données réelles », sens de la courbe et limite de 500 demandes (Lot 4B) ; graphiques de la page d'accueil.

### ADR-052 : Retours d'Action (Lot 2B UX/UI)
* **Date** : 2026-11-10 | **Statut** : Périmètre et décisions validés par le porteur du projet — implémentation locale, non commitée
* **Décisions** :
  - **messages d'erreur** : une exception n'affiche jamais son texte brut, seulement son message de repli ; le détail reste dans les journaux. Les erreurs métier (`P0001` et traductions existantes) restent affichées telles quelles ;
  - **photos** : compression dans le navigateur, 900 Ko au plus, limitée à `ProductionDrawer` et `AddProductDrawer`. `next.config` n'est pas modifié : Next limite par défaut les actions serveur à 1 Mo ;
  - **pas de pourcentage d'envoi** : la photo part avec le formulaire, aucune progression n'est disponible ; l'interface indique « Envoi de la photo… » ;
  - **échec de compression** : message sous le champ photo, pas de notification, car elle recouvrirait le bouton d'envoi du tiroir ;
  - **confirmation de commande** : notification puis encadré sur le détail ; le paramètre d'URL `commande=enregistree` est retiré à l'arrivée ;
  - **fil revendeur** : le squelette ne s'affiche que s'il n'y a aucune carte à conserver.
* **Non traité** : les cinq extensions du Lot 2C ; les autres formulaires photo (`EditProductDrawer`, profils, administration) ; `EditCompanyProfileModal`, non importé.

### ADR-053 : Envoi des Photos des Formulaires (Lot 2D UX/UI)
* **Date** : 2026-11-12 | **Statut** : Terminé techniquement, validé par le porteur du projet le 2026-11-12
* **Décisions** :
  - **taille envoyée** : 900 Ko au plus, sans modifier `next.config`, dont la limite par défaut des actions serveur est de 1 Mo ;
  - **taille de l'image choisie** : inchangée, 8 Mo pour une bannière, 5 Mo ailleurs, désormais aussi contrôlée dans le navigateur ; les limites serveur restent en défense ;
  - **formats** : JPEG, PNG et WebP ; tout autre format est refusé avant l'envoi ;
  - **transparence** : conservée pour le logo, la catégorie et le produit du catalogue, en WebP, ou en PNG réduit si le navigateur ne produit pas de WebP ; désactivée ailleurs ;
  - **logique commune** : `usePhotoForUpload` et `PhotoUploadFeedback` ; `AddProductDrawer` passe sur ce hook pour ses deux champs ;
  - **photo du revendeur** : envoyée dès le choix, notification existante conservée ;
  - **échec d'envoi** : intercepté dans les trois modales d'administration et `ProductionDrawer`, avec message de repli et fenêtre débloquée.
* **Inchangé** : actions serveur, règles métier, destinations de stockage, `next.config`, migrations.
* **Non traité** : `ResellerAvatarSection`, `EditCompanyProfileModal` et `EditProductModal`, non importés (Lot 8) ; d'après le code, les champs fichier masqués des modales d'administration et du logo ne sont pas atteignables au clavier (Lot 5B).
* **Validation (2026-11-12)** : typecheck sans erreur ; 80/80 tests unitaires ; 270/270 tests des formulaires ; 243/243 contrôles de composants et 49/49 contrôles serveur du Lot 2B ; 18/18 tests de coupure des actions serveur ; build réussi (48 routes, 10 pages statiques).
* **Réserves maintenues, non résolues** : envois réels vers Cloudinary et Supabase non testés ; erreur métier préexistante à l'enregistrement du logo dans la base simulée, indépendante de la photo ; Safari sur iPhone et lecteur d'écran non testés ; champs photo masqués à corriger au Lot 5B ; performances sur téléphones modestes avec des images source de 8 Mo à vérifier.

### ADR-054 : Pannes de Lecture des Détails, de la Société Courante et des Formulaires (Lot 2C UX/UI)
* **Date** : 2026-11-12 | **Statut** : Périmètre validé par le porteur du projet — implémentation locale, non commitée, en attente de validation
* **Principe** (prolonge ADR-049) : une erreur de lecture n'est jamais présentée comme une absence (« introuvable », liste vide, zéro, « aucune campagne », « aucune proposition »). Une absence réelle garde son affichage d'origine.
* **Décisions** :
  - **pages de détail** : `getProductionById`, `getDemandById`, `getResellerOrderById`, `getCompanyOrderById`, `getPublicProductionDetail` et `getPublicCompanyProfile` lèvent une erreur en cas de panne, ce qui affiche l'écran d'erreur existant avec « Réessayer ». `null`, donc « Page introuvable », est réservé à la ligne absente ou à un identifiant d'URL mal formé (code PostgreSQL `22P02`) ;
  - **société courante** (`getCurrentCompanyId`) : une panne lève une erreur au lieu d'afficher « Aucune exploitation n'est rattachée à votre compte ». Le code `PGRST116` (« plusieurs lignes ») n'est pas une panne : postgrest-js 2.x le crée lui-même après une réponse reçue sans erreur. Il garde le repli existant à l'identique (société créée par l'utilisateur, sinon `null`). Aucune règle de choix entre plusieurs sociétés n'est ajoutée ;
  - **lectures secondaires** isolées par `settleRead` et signalées par `DataUnavailableNotice`, la page restant utilisable : analyse des demandes d'une production, productions publiques d'une société, campagne active sur la fiche production revendeur, listes des formulaires (provinces, pays, exploitations, productions de la société) ;
  - **campagne active illisible** : encadré « Offre commerciale non vérifiée », sans « Expression de besoin directe » ni offre inventée ; la demande reste possible, comme lorsqu'une campagne existe ;
  - **proposition existante illisible** (lecture `demand_responses` du détail de demande) : formulaire de nouvelle proposition remplacé par un message, pour éviter un doublon. La contrainte `uq_demand_company_response` garantit au plus une ligne : toute erreur à cet endroit est une panne ;
  - **productions illisibles dans les demandes Société** : « Productions non vérifiées » sur chaque carte et bouton « Répondre » désactivé, sans modifier `CompanyDemandProposalModal` (Lot 5B) ;
  - **administration** : les listes de bannières et de catégories sont les lectures principales de leur page, une panne affiche donc l'écran d'erreur. Si le comptage des produits par catégorie est illisible, aucun nombre n'est affiché ;
  - **utilitaire commun** `src/lib/utils/readErrors.ts` : `isMultipleRowsError`, `isMalformedIdError`, `readRows`, `readOptionalRow`.
* **Inchangé** : actions serveur, requêtes SQL (mêmes requêtes, seul le traitement de l'erreur change), RLS, migrations, configuration, règles métier, dépendances npm.
* **Laissé en l'état** (décisions du Lot 2A ou autres lots) : badge des commandes en attente, bannières et catégories du fil, `GeographySelector` (Lot 5B), `getCompanyCampaignById` non utilisée (Lot 8), compteurs de vérification de l'administration.
* **Constaté, hors périmètre, non corrigé** : `getCurrentProfile` renvoie `null` en cas de panne, et le layout Société redirige alors vers `/unauthorized` ; la lecture du profil revendeur sur la fiche production ignore une panne (éligibilité calculée sans province) ; le nom de la société sur les détails Société et les informations de l'acheteur sur le détail de demande retombent sur « Exploitation agricole » et « Acheteur professionnel ».

### ADR-055 : Vocabulaire des Menus, des Titres et des Repères de Navigation (Lot 6A-1 UX/UI)
* **Date** : 2026-11-14 | **Statut** : Terminé techniquement, validé par le porteur du projet le 2026-11-14 (périmètre strict 178/178 ; 5 contrôles différés au Lot 6A-2, conservés) — implémentation locale, non commitée
* **Contexte** : fiches NAV-03 (vocabulaire instable) et TXT-03 (casse) de l'audit UX/UI. Le Lot 6A est découpé en 6A-1 (menus et repères, 38 fichiers) et 6A-2 (textes des écrans, environ 120 fichiers, non commencé).
* **Lexique de référence** : Société, Revendeur, Campagne, Demande, Produit, Tableau de bord, Vérifiée, Proposition.
* **Principe** : une rubrique porte le même nom dans tous les menus actifs, dans le titre (`h1`) de sa page, dans les fils d'Ariane et liens de retour qui y mènent, et dans les raccourcis ou cartes servant de liens. Une forme courte reste admise dans la barre mobile si elle garde le même nom (« Commandes » pour « Commandes reçues »). Seuls les textes affichés changent : routes, identifiants de navigation, destinations, valeurs, statuts et comportements sont inchangés.
* **Décisions** :
  - **D1, menus** : Revendeur « Flux des Productions », « Offres Commerciales », « Mes Demandes d'Achat », « Mes Commandes », « Mon Profil » → « Tableau de bord », « Campagnes », « Mes demandes », « Mes commandes », « Mon profil ». Société « Dashboard », « Catalogue Produits », « Productions & Récoltes », « Demande du marché », « Campagne de vente », « Profil entreprise » → « Tableau de bord », « Catalogue produits », « Productions & récoltes », « Demandes du marché », « Campagnes », « Profil de la société ». Administration « Vue Générale », « Entreprises Agricoles », « Catalogue Produits », « Catégories du Flux », « Bannières du Flux », « Demandes Marché » → « Tableau de bord », « Sociétés », « Catalogue produits », « Catégories du tableau de bord revendeur », « Bannières du tableau de bord revendeur », « Demandes » ; en-tête « Administration Système » → « Administration », ligne « Supervision Centrale » retirée, rôle affiché « Supervision Admin » → « Administrateur » ;
  - **identité des espaces** : « Espace Entreprise » et « Espace Entreprise Agricole » → « Espace Société » ; « Mon Entreprise » → « Ma société » ; « Producteur Agricole » → « Société » ; « Revendeur Agréé » et « Revendeur / Distributeur » → « Revendeur » ; « Mon Compte » → « Mon compte » ; « espace Entreprise » → « espace Société » dans les confirmations de déconnexion ;
  - **titres et sur-titres** : chaque titre de page reprend le nom de son menu (par exemple « Supervision des Entreprises Agricoles » → « Sociétés », « Mes Commandes d'Achat » → « Mes commandes », « Notifications Commerciales & Événements » → « Notifications ») ; le sur-titre n'indique plus que l'espace (« Espace Société — Commandes Reçues » → « Espace Société », « Approvisionnement B2B Décentralisé » → « Espace Revendeur ») ;
  - **liens de retour** : « Retour au flux », « Retour au flux des productions », « Retour à l'accueil revendeur » et « Retour à la vue générale » → « Retour au tableau de bord » ; « Retour aux opportunités & demandes » → « Retour aux demandes du marché » ;
  - **décisions complémentaires du 2026-11-14** : fils d'Ariane « Flux des Productions » → « Tableau de bord » (`ResellerDemandsView`, `ResellerNotificationsView`), « Mes Commandes » → « Mes commandes » (`ResellerOrderDetailView`), « Productions & Récoltes » → « Productions & récoltes » (`ProductionDetailView`) ; raccourcis du profil revendeur « Mes Commandes », « Mes Demandes d'Achat », « Offres Commerciales » → « Mes commandes », « Mes demandes », « Campagnes » ; cartes-liens du profil Société « Productions Enregistrées », « Campagnes de Vente », « Commandes Reçues » → « Productions & récoltes », « Campagnes », « Commandes reçues » ; cartes-liens du tableau de bord d'administration « Supervision des Entreprises », « Supervision des Revendeurs » → « Sociétés », « Revendeurs ». Intitulés seulement : descriptions des cartes, destinations et comportements inchangés ;
  - **D2, badge de vérification** (fiche production revendeur, `reseller/productions/[id]/page.tsx`) : « Producteur vérifié sur la plateforme » était affiché sans condition. « Société vérifiée » s'affiche désormais seulement si `verification_status === "verified"` ; tout autre cas (`pending`, `rejected`, champ absent, valeur inconnue) affiche le libellé neutre « Société inscrite sur la plateforme ». Valeurs vérifiées : `pending`, `verified`, `rejected` (contrainte de la table `companies`, fonction `admin_set_company_verification`, BR-ADM-01). Le champ est ajouté à la seule lecture `getPublicProductionDetail` (`src/lib/queries/feed.ts`, type `verification_status?: string | null`), sans changement de RLS ; `campaigns.ts` lisait déjà ce champ avec la même session revendeur ;
  - **textes du Lot 2C** : « Offre commerciale non vérifiée » → « Campagne non vérifiée » (avec « campagne » au lieu de « campagne de vente » et « l'offre »), badge « Offre commerciale » → « Campagne », « d'exploitations » → « de sociétés », « cette exploitation » et « votre exploitation » → « cette société » et « votre société » ;
  - **seule modification hors texte** : dans la barre mobile Société, « Tableau de bord » (67 px, 72 px en gras, pour 64 px disponibles) passe sur deux lignes (`line-clamp-2`, même réglage que la barre Revendeur du Lot 1) au lieu d'être tronqué.
* **Exceptions conservées** : « commande ferme », « Prix unitaire ferme », « Réservation ferme », « En culture » (statut d'une production), « Proposition », « flux » au sens de flux de données (pages légales), « besoin » dans une phrase qui explique ce qu'est une demande.
* **Inchangé** : routes, identifiants de navigation, requêtes (sauf le champ D2), RLS, migrations, actions serveur, configuration, règles métier, dépendances npm.
* **Exclu** : textes des écrans et messages des actions serveur (Lot 6A-2) ; textes SQL (D3, sous-lot avec migration) ; pages légales (D4) ; accueil public et code mort, dont les sections Société et Revendeur d'`AppSidebar` (Lot 8) ; titres d'onglet du navigateur et navigations mobiles (Lot 6B) ; profils et rôles (Lot 7) ; classes CSS (Lot 3).
* **Reporté** :
  - **Lot 6B** : à 320 px, « Commandes » dans la barre basse Revendeur (`ResellerBottomNav`, inchangé depuis le Lot 1) dépasse sa case de 1,8 px (59,8 px de texte pour 58 px, police Segoe UI du poste de test), sans coupure visible sur capture ; chaque page a deux `h1`, celui de l'en-tête et celui de la page (modèle d'en-tête NAV-02) ;
  - **Lot 6A-2** : anciens termes encore affichés dans des textes d'écran : « Dernières Commandes Reçues » (`CompanyRecentActivity`), filtres et étiquettes « Commandes Reçues » et « Demandes Marché » (`CompanyNotificationsView`), phrase « module Productions & Récoltes » (`CompanyProfileView`), indicateurs non cliquables « Entreprises Agricoles » et « Catalogue Produits » (`admin/page.tsx`), sous-titres « Bannières du Flux » et « Catégories du Flux » et descriptions « Flux revendeur » (administration), badge « Supervision Admin » (page Sociétés), titre « Accès Rapides », descriptions des cartes-liens, liens d'action (« Mes demandes d'achat », « Explorer le flux des productions », « Découvrir les offres commerciales », « Consulter mes campagnes de vente », « Voir les offres », « Explorer les offres ») et titre de tiroir « Filtres des Offres Commerciales ». Cinq de ces textes font échouer un contrôle du banc 6A-1 (tableau de bord, notifications et profil Société ; deux indicateurs de l'administration) : ces contrôles sont classés « différés 6A-2 », avec leur exigence inchangée, et non comptés comme échecs du Lot 6A-1 (résultat brut 178/183, périmètre strict 178/178).

### ADR-056 : Vocabulaire des Textes d'Écran (Lot 6A-2 UX/UI)
* **Date** : 2026-11-15 | **Statut** : Terminé techniquement et vérifié localement le 2026-11-15 (cartographie, arbitrages C1 à C11, F1 à F10 et arbitrages de clôture validés par le porteur du projet ; build officiel réussi) — implémentation locale, non commitée, en attente de validation finale
* **Contexte** : suite du Lot 6A (NAV-03, TXT-03). Le Lot 6A-1 (ADR-055) a traité menus, titres et repères ; le Lot 6A-2 traite les textes affichés dans les écrans, y compris `aria-label`, `title`, `placeholder` et `alt`, en deux missions : contrôles différés et espace Société (35 fichiers, 192 remplacements), puis espace Revendeur, fiches publiques, inscription et administration restante (42 fichiers examinés, 41 modifiés, 187 remplacements), plus un complément C7 de 2 remplacements dans `CompanyDemandDetailView` (fichier compté dans la mission 1). Total des deux missions : 381 remplacements, 386 textes modifiés, 76 fichiers de code distincts. Un complément de clôture, décrit plus bas, a suivi.
* **Règles appliquées** (lexique : Société, Revendeur, Campagne, Demande, Produit, Tableau de bord, Vérifiée, Proposition) :
  - « exploitation », « entreprise », « producteur » → « société » ; « acheteur », « acheteur professionnel » → « revendeur » ; accords repris (par exemple « la société a été notifiée », « Toutes les sociétés ») ;
  - « offre commerciale », « campagne de vente », « offre de vente » → « campagne » ; « offre ferme » → « campagne » ou « proposition » selon le contexte (C9) ;
  - réponse à une demande : « devis », « offres » → « proposition(s) » (C7) ;
  - « expression de besoin », « besoin » désignant une demande, « opportunité » → « demande » ; « besoin » conservé dans les phrases qui expliquent ce qu'est une demande ;
  - « denrée » → « produit » ; « culture » → « produit » ou « production » selon le sens (C8) ; « En culture » et les usages agronomiques conservés ;
  - « flux » → « tableau de bord » pour l'espace revendeur, « activité » pour les indicateurs (C10) ;
  - casse corrigée seulement dans les textes modifiés et les titres de section désignant une rubrique (C4).
* **Contrôles différés du Lot 6A-1** : « Dernières commandes reçues », « Commandes reçues » (notifications Société), phrase « rubrique Productions & récoltes » (profil Société), indicateurs « Catalogue produits » et « Sociétés » (tableau de bord d'administration). Groupe « différés 6A-2 » du banc 6A-1 : 5/5.
* **Arbitrages F1 à F10** :
  - **F1** (demandes du marché, onglet « Analyse territoriale ») : colonnes « Statut » et « Demandes » au lieu de « Opportunité » et « Acheteurs » ; badge « Demandes actives » au lieu de « Bassin solvable » (la vue `v_market_demands_aggregated` ne compte que les demandes `active`) ; « Total : n demande(s) » et « n demande(s) » (détail de production) au lieu d'« acheteur(s) » ;
  - **F2** : repli « Production : non précisée » au lieu de « Stock certifié », « Société » au lieu d'« Entreprise agricole » ;
  - **F3** : « Réservation du stock et retrait », réservation décrite sans promesse absolue, « QR code unique associé à votre commande », « à présenter lors du retrait de la commande » ;
  - **F4** : « prix affichés, volumes disponibles » ;
  - **F5** : « Stock réservé », « Réservation du stock », « Volume réservé » au lieu des formulations « garanti » ; « commande ferme » n'est employée dans aucun texte modifié ;
  - **F6** : pour tout statut autre que `verified`, libellé neutre « Société inscrite sur la plateforme » (tableau de bord, profil et fiche publique), sans « vérification en cours » ni « audit » ; texte neutre du profil sans affirmation d'examen en cours ; aucune valeur ni règle de statut modifiée ;
  - **F7** : « Statut de vérification », « Société vérifiée », « Votre société a été vérifiée par l'administration Radiza : le badge « Société vérifiée » apparaît sur votre fiche publique et sur vos productions. » ;
  - **F8** : « Une campagne met en vente tout ou partie d'une production, à un prix et dans des conditions fixés. » ;
  - **F9** : « Privé (masqué aux revendeurs) » ;
  - **F10** : « Inscription sur Radiza • Fournissez des informations exactes » ; « — Inscription sécurisée » remplacé par « — Inscription sur Radiza » sur la page de choix de profil.
* **Affirmations corrigées (C6)** : repli « Acheteur vérifié » → « Revendeur » ; « Accès au flux de récoltes réelles vérifiées » → « Accès aux productions publiées par les sociétés » ; « intérêt solvable » → « intérêt » ; « campagnes de vente sécurisées » → « campagnes » ; « QR Code sécurisé » → « QR code unique associé à votre commande ».
* **Inchangé** : routes, identifiants, valeurs de statut, règles métier, requêtes, actions serveur, RLS, migrations, configuration, classes CSS, structures de formulaires, dépendances npm. Une garde « texte seul » (arbre syntaxique TypeScript comparé avant et après) prouve, fichier par fichier, que seuls des textes affichés ont changé.
* **Exclu, conformément aux arbitrages** : messages issus de `src/lib` (actions serveur, requêtes, services, `currentCompany`) (C1) ; motifs d'annulation enregistrés en base ; composant `CompanyAccountMissing` (son texte vient de `src/lib`) ; libellés de rôle et de responsabilité (« Société / Producteur », « Inscription Entreprise Agricole », « Revendeur (Acheteur Pro) », « Titulaire légal habilité à engager l'exploitation », « Owner (Fondateur de l'exploitation) ») (C2, C3, Lot 7) ; accueil public et code non importé (Lot 8) ; pages légales ; textes SQL.
* **Exceptions conservées** : « En culture » et usages agronomiques de « culture » ; « ferme » comme type de société (« ferme, plantation ou coopérative ») et dans « réservation ferme », « engagement ferme », « Prix unitaire ferme » ; « besoin » dans les phrases explicatives ; exemples de contenu saisi par l'utilisateur ; « ni une récolte certifiée » (négation).
* **Complément de clôture** (2026-11-15, arbitrages après vérification ciblée) : 64 remplacements, 64 textes, 31 fichiers dont 2 nouveaux (`CompanyCampaignDetailDrawer`, `FeedProductionCard`) ; garde « texte seul » 31/31.
  - **« commande ferme »** : les 8 textes affichés sont reformulés (« Passer une commande », « Confirmer la commande », « Lignes de commande », « Commandes », « ne constitue pas une commande », « transformer votre proposition en commande », « Aucune commande ni réservation directe de stock n'est possible sans campagne active », « Vous n'avez pas encore passé de commande »). L'expression ne subsiste que dans les pages légales et dans deux messages de `src/lib/actions/orders.ts` (C1).
  - **« SYNAPTA Identity »** (écran « Vérifiez votre boîte mail » des inscriptions Société et Revendeur) : « Sécurité propulsée par » / « SYNAPTA Identity » → « Plateforme éditée par » / « Synapta SARL » (éditeur mentionné dans les CGU) ; aucun service d'identité n'est annoncé, la confirmation par e-mail relevant de Supabase Auth.
  - **« offre » au sens de campagne** : 42 occurrences → « campagne », accords repris (par exemple « Cette campagne n'est pas ouverte… », « campagne(s) livrable(s) », « Campagne fermée », « Les campagnes sont accessibles selon les zones de livraison… ») ; la statistique « Offres ouvertes » des notifications revendeur, qui compte les notifications d'ouverture, devient « Campagnes annoncées ». Valeur par défaut du bouton des bannières : « Voir les offres » → « Voir les campagnes », pour les nouvelles bannières seulement (les libellés déjà enregistrés en base ne changent pas).
  - **Conservés** : « calibrer son offre » (sens économique de ce que la société mettra en vente) ; carte de rôle « Gestion des offres et des campagnes » (Lot 7) ; `NotificationsView`, code non importé (Lot 8).
* **Flux de refus (constats sur le code, sans changement de logique)** :
  - **Flux A, refus d'une demande par une société** : `refuseDemandAction` (bouton de `MarketDemandsAnalysisView`) enregistre une ligne `demand_responses` au statut `refused`, sans production ; une société ne peut poser que `proposed` ou `refused` (déclencheur de sécurité). Aucune notification n'est créée : `notify_reseller_of_demand_response` ne notifie que le statut `proposed`, et aucun code n'insère `DEMANDE_REFUSEE`. Sens confirmé par le code, libellés harmonisés : côté Société, « Écarter cette demande » → « Refuser cette demande », fenêtre « Refuser cette demande ? », « Vous allez refuser la demande… », « Confirmer le refus », notification toast « Demande refusée », détail « Demande refusée » / « Vous avez refusé cette demande » ; côté revendeur, badge « Refusée » → « Demande refusée » dans la liste des réponses (`DemandResponsesModal`).
  - **Flux B, refus d'une proposition par un revendeur** : non implémenté. Aucune action, aucun RPC ni aucun bouton ne permet au revendeur de refuser une proposition ; il peut seulement « Accepter et Commander » (statut `ordered`). Aucun libellé « Proposition rejetée » ne correspond donc à un événement existant.
  - **Notifications `DEMANDE_ACCEPTEE` et `DEMANDE_REFUSEE`** : autorisées par la contrainte de la table, jamais créées. Leurs libellés, contradictoires d'un écran à l'autre (revendeur « Demande acceptée » / « Offre refusée » ; Société « Proposition Acceptée » / « Proposition Rejetée »), sont conservés : le code n'établit pas l'événement qu'elles représenteront.
* **Points non résolus, qui demandent une décision ou un changement de logique** :
  - libellés des notifications `DEMANDE_ACCEPTEE` et `DEMANDE_REFUSEE`, à fixer avec la règle qui les créera (SQL, hors périmètre) ;
  - le revendeur n'est pas notifié d'un refus de sa demande : il ne le voit que dans la liste des réponses ;
  - côté revendeur, un refus est compté avec les propositions (« Propositions (n) », « n proposition(s) », « Avec propositions (n) », « Propositions reçues (n) ») et affiché avec « Proposition adossée à : Production réelle », repli d'une production vide ; corriger demande un filtre par statut ou une condition d'affichage, situation antérieure au lot (les compteurs s'appelaient « Offres ») ;
  - flux B à concevoir s'il est souhaité.
* **Vérification finale** (2026-11-15) :
  - **chiffres de clôture**, missions et complément réunis : 445 remplacements (192 + 187 + 2 + 64) ; 450 modifications de textes (198 + 186 + 2 + 64), portant sur 447 textes distincts, 3 textes ayant été modifiés lors de deux phases (dans `ResellerCampaignsView`, `CompanyPublicProfileView` et `ResellerEditLocationDrawer`) ; 78 fichiers de code distincts ;
  - **build officiel** : relancé après redémarrage du poste (une première tentative avait été arrêtée par la garde disque pendant la vérification des types), code de sortie 0, `BUILD_ID` présent, 48 routes générées dont 10 statiques et 38 dynamiques, aucun avertissement ni erreur, 3 013 Mo libres sur C: après le build ;
  - **limites** : vérifications sur base simulée, sans vraie base Supabase, compte réel, téléphone réel ni lecteur d'écran ; bancs serveur non rejoués après le complément de clôture, qui ne modifie que des textes (garde 31/31).

### ADR-057 : Réactivation du Socle Visuel (Lot 3A UX/UI)
* **Date** : 2026-11-15 (réalisation), 2026-11-16 (vérification) | **Statut** : Terminé techniquement et vérifié localement le 2026-11-16, validé par le porteur du projet le 2026-11-16 — implémentation locale, non commitée
* **Contexte** : le Lot 3 de l'audit UX/UI (socle visuel) est découpé en 3A (réactivation : SYS-01, SYS-03, RET-08, LAN-04), 3B (lisibilité : A11-02, A11-03) et 3C (valeurs de base et formats : SYS-04, SYS-05), validés séparément. Le projet est en Tailwind 3 (3.4) alors qu'une partie du code emploie la syntaxe de Tailwind 4 ou d'une extension d'animation jamais installée : ces classes sont ignorées en silence. Un détecteur fondé sur le moteur Tailwind du projet en a recensé environ 590 usages avant le lot (ombres, animations, flous, `outline-hidden`, `font-display`, point de rupture `xs`, proportions, dégradés, valeurs inexistantes).
* **Décisions du 2026-11-15 appliquées au Lot 3A** : police système conservée ; point de rupture `xs` à 480 px, points de rupture Tailwind préservés ; copyright visible dès 320 px ; aucune dépendance npm ; composants `Dialog`, `Drawer` et `Toast` non modifiés (Lot 5B), dépendances des animations cartographiées et changements compatibles proposés ; composants inutilisés (Lot 8) et structures des modales maison (Lot 5B) exclus.
* **Configuration (`tailwind.config.ts`)** :
  - `screens` : `xs` à 480 px déclaré avant `sm` 640, `md` 768, `lg` 1024, `xl` 1280 et `2xl` 1536, inchangés ;
  - valeurs reprises de Tailwind 4 : `boxShadow` `2xs` (`0 1px rgb(0 0 0 / 0.05)`) et `xs` (`0 1px 2px 0 rgb(0 0 0 / 0.05)`), `dropShadow` `xs`, `blur` `xs` (4 px, utilisé aussi par `backdrop-blur-xs`) ;
  - `fontFamily.display` = police système du texte courant : aucun changement visible, point d'ancrage si une police de marque est choisie ;
  - greffon local d'animations d'entrée, écrit dans la configuration (aucune dépendance) : `animate-in`, `fade-in`, `zoom-in`, `slide-in-from-top|bottom|left|right` ; une seule animation (`radiza-enter`) qui part de l'opacité, de l'échelle et du décalage demandés vers l'état normal, au moyen des propriétés `translate` et `scale` individuelles (la transformation propre de l'élément est conservée, et elles restent à `none` quand rien n'est demandé) ; durée lue sur la classe `duration-*` du même élément (150 ms par défaut), par une variable limitée aux valeurs du thème pour ne pas rendre ambiguës les durées arbitraires (`duration-[180ms]`) ; `zoom-in` sans valeur part de 0,95 ; courbe `cubic-bezier(0.16, 1, 0.3, 1)` de `globals.css` ; `prefers-reduced-motion` neutralise déjà les animations dans `globals.css` ;
  - palette `forest` et `earth` inchangée.
* **Remplacements de classes** : 85 remplacements dans 36 fichiers, classes seulement, appliqués par paires dont le nombre d'occurrences est contrôlé, fins de ligne conservées :
  - `outline-hidden` → `outline-none` (44) : 39 champs ont déjà un anneau de focus ; les 5 champs des dépôts de la modale de campagne reçoivent l'anneau de leurs voisins (`focus:ring-2 focus:ring-forest-500`) pour ne pas perdre leur repère de focus ;
  - proportions des photos (4) : `aspect-16/10 sm:aspect-16/9` → `aspect-[16/10] sm:aspect-[16/9]` (détail de production revendeur, fiche publique), `aspect-21/9` → `aspect-[21/9]` (bannières d'administration) ;
  - `bg-linear-to-*` → `bg-gradient-to-*` (4) ; `scrollbar-none`, `scrollbar-hide` → `no-scrollbar` de `globals.css` (3) ;
  - valeurs inexistantes remplacées par la plus proche (27) : `py-0.2` → `py-px` (8) ; `active:scale-98`, `active:scale-97`, `group-hover:scale-103` → `active:scale-[0.98]`, `active:scale-[0.97]`, `group-hover:scale-[1.03]` (11) ; `duration-180`, `duration-250`, `duration-400` → valeurs arbitraires (4) ; `sm:p-4.5` → `sm:p-[18px]`, `sm:h-13` → `sm:h-[52px]`, `backdrop-blur-2xs` → `backdrop-blur-[2px]`, `decoration-current/40` → `decoration-[color:color-mix(in_srgb,currentColor_40%,transparent)]` (4) ;
  - `bg-sand-50/40` retiré de la fiche publique (couleur absente de la charte, sans effet : rendu inchangé) (1) ;
  - LAN-04 : `hidden xs:inline` retiré des deux éléments du pied de page d'accueil (2) : « © 2026 Radiza » est visible dès 320 px, sur la même ligne que la signature.
* **Contrôle automatique** : test `tests/unit/tailwindClasses.test.ts` (5 tests). Il interroge le moteur Tailwind du projet, avec sa configuration, pour chaque classe écrite dans `src` : aucune classe sans effet n'est admise hors des 9 composants inutilisés (Lot 8) et des exceptions justifiées ; les exceptions doivent rester présentes et sans effet (sinon, les retirer de la liste) ; points de rupture, valeurs réactivées et palette sont vérifiés. Une copie du code où trois classes sans effet ont été réintroduites fait échouer le test sur les trois.
* **Exceptions conservées et documentées** (décision du 2026-11-16) :
  - `sm:animate-slide-in-down` dans `Toast` : variante `sm:` d'une animation déclarée hors `@layer` dans `globals.css`, sans effet ; `Toast` est réservé au Lot 5B ;
  - `prose prose-sm` dans `CompanyProfileView` (extension `@tailwindcss/typography` non installée) et `preserve-3d` dans `src/app/page.tsx` (classe inexistante en Tailwind 3, sur un élément sans transformation 3D) : trouvées par le contrôle automatique, hors liste de l'audit, conservées sans correction ;
  - `backdrop-blur-2xs` dans `ResellerAvatarSection`, composant inutilisé exclu (Lot 8).
* **Animations, dépendances** : le greffon rend effectives, sans modifier leurs fichiers pour cela, les animations des 15 modales maison (structures réservées au Lot 5B), du menu mobile (`DashboardLayout`), de la liste `Select` et d'une dizaine d'encadrés et de messages ; la pastille de `ResellerBottomNav` (Lot 6B) en profite aussi. `Dialog`, `Drawer` et `Toast` sont inchangés (`modalPop` 320 ms, `slideInRight` 360 ms mesuré identique avant et après).
* **Propositions compatibles pour le Lot 5B** : à la migration d'une modale maison vers `Dialog` ou `Drawer`, retirer ses classes `animate-in` (l'animation du composant partagé prend le relais) ; rendre `sm:animate-slide-in-down` effectif dans `Toast` en déclarant les animations de `globals.css` dans `@layer utilities`, puis retirer l'exception du test ; aligner, si souhaité, les durées sur l'audit (`Dialog` 200 ms, `Drawer` 240 ms).
* **Effets visibles** : ombres légères des cartes et des boutons ; flou de 4 px derrière les modales maison et le menu mobile ; apparitions de 150 à 200 ms ; un seul repère de focus, l'anneau, au lieu du contour natif doublé ; photos dans un cadre de proportion fixe (une photo verticale est recadrée) ; copyright du pied de page ; dégradés du catalogue ; pastilles de statut plus hautes de 2 px ; marge de 18 px des cartes de campagne revendeur à partir de 640 px ; entre 480 et 639 px, en-têtes un peu plus grands (titre Société 14 px, lieu 11 px sur 190 px au plus).
* **Inchangé** : textes, routes, requêtes, actions serveur, RLS, migrations, règles métier, palette, `globals.css`, `Dialog`, `Drawer`, `Toast`, structures des modales, dépendances npm.
* **Exclu** : contrastes et tailles de texte (Lot 3B), valeurs de base et formats de nombres (Lot 3C), barres de navigation (Lot 6B), composants inutilisés (Lot 8).
* **Vérification** (2026-11-15 et 2026-11-16) :
  - garde « classes seules » : chaque fichier modifié est exactement sa sauvegarde avec les paires approuvées, chaque paire ne retire que des classes sans effet (ou les retraits prévus) et n'ajoute que des classes qui produisent du CSS ; 36/36, aucun autre fichier de `src` modifié ;
  - typecheck sans erreur ; 95/95 tests unitaires (90 + 5) ;
  - feuille CSS complète : 1 725 règles avant, 1 773 après ; aucune supprimée ; 6 règles `duration-*` reçoivent seulement la variable de durée ; 48 ajoutées ; 149,8 Ko → 155,6 Ko (non minifié) ;
  - banc 3A sur vrai serveur Next avec base simulée, mesures avant et après (113) : 100/100, réactivation 35/35, non-régression 65/65 (aucun débordement horizontal nouveau sur 11 pages à 320, 390 et 768 px, animations du tiroir partagé identiques, « Commandes » de la barre revendeur à 320 px pas plus débordant qu'avant) ; une première passe à 94/100 venait du banc lui-même (sélecteur des cadres photo ignorant l'écriture `aspect-[…]`), corrigé et conservé ;
  - rejeux identiques à la référence relevée avant le lot, avec les mêmes contrôles en échec : 6A-1 183/183 (original et copie), 6A-2 359/359, 2C 154/160 et copie 160/160, 2A 180/186, variante titre 4A 182/186 et copie 186/186, 2B 49/49, 2D 18/18, 5A 178/182 et copie 198/198, composants 520/521, 2B 243/243 et 2D 270/270 (copies), originaux 2B et 2D arrêtés sur le bouton renommé au Lot 6A-2 ; les échecs des bancs originaux portent sur des textes déjà changés par les lots précédents ;
  - build officiel réussi le 2026-11-16 : 48 routes dont 10 statiques, 15 pages générées, aucun avertissement, au moins 3 015 Mo libres sur C: pendant le build ; le 2026-11-15, deux builds de la copie isolée avaient été arrêtés par la garde disque (C: à 944 puis 363 Mo), réussis après redémarrage du poste.
* **Observé hors périmètre** : l'en-tête de l'espace Société reste au-dessus du voile de la modale de campagne, avant comme après le lot (Lot 5B) ; « Commandes » dépasse de sa case à 320 px dans la barre basse revendeur, sans aggravation (Lot 6B).
* **Limites** : base simulée, sans vraie base Supabase ni compte réel ; Chrome seul (Safari, Firefox et vrais téléphones non testés ; un navigateur sans propriétés `translate` et `scale` individuelles, antérieur à Chrome 104 ou Safari 14.1, n'affiche que le fondu) ; coût du flou sur un téléphone d'entrée de gamme non mesuré ; lecteur d'écran non testé.

### ADR-058 : Préparation du Lot 5B — Présentation des Formulaires et Défilement (UX/UI)
* **Date** : 2026-11-16 (demande et cartographie), 2026-11-17 (décisions) | **Statut** : Décisions de préparation validées par le porteur du projet le 2026-11-17 ; développement réalisé localement les 2026-11-17 et 2026-11-18 dans le Lot 5B, vérifié localement et validé le 2026-11-19, voir ADR-061 (points ouverts tranchés ou documentés dans l'ADR-061)
* **Contexte** : le Lot 5B (modales et formulaires) couvre déjà les fiches SYS-02 (composants partagés contournés), MOB-08 (liste déroulante ouverte sous le pied d'une modale), MOB-09 (validation de commande hors écran), MOB-12 (montants coupés), A11-05 (libellés non reliés), A11-06 (erreurs non reliées), A11-10 (éléments interactifs imbriqués), RET-07 (confirmations natives `confirm()`) et AUT-01 (mot de passe non affichable). Le 2026-11-16, le porteur du projet y ajoute la réévaluation du mode de présentation des formulaires, jugés trop longs pour des fenêtres, et la correction du défilement de la page arrière.
* **Constats mesurés** (2026-11-16, lecture seule, copie isolée avec base simulée, vrai Chrome, 390, 768 et 1 280 px ; doigt simulé par de vrais événements tactiles à 390 et 768 px, molette à 1 280 px) :
  - aucune des 14 modales maison ne verrouille le défilement : une fois le formulaire au bout, la page arrière défile (par exemple 4 235 px à 390 px et 3 488 px à 1 280 px pour la proposition de la société, 3 446 px pour la demande générale, 2 050 px pour la campagne) ;
  - `Dialog` et `Drawer` partagés verrouillent (`overflow: hidden` sur `body`, aucune fuite mesurée), mais sans compteur : une fenêtre imbriquée qui se ferme libère la page alors que la fenêtre parente reste ouverte (confirmation « Réactiver la campagne ? » dans le tiroir de détail de campagne : 1 561 px à 390 px, 481 px à 768 px, 129 px à 1 280 px) ;
  - aucune zone de défilement ne porte `overscroll-behavior: contain` ;
  - longueurs, en écrans à 390 / 768 / 1 280 px : campagne 2,3 / 1,1 / 1,3 à l'ouverture et 8,9 / 4,1 / 4,6 avec toutes les destinations (67 champs, 7 sections) ; production 2,5 / 1,5 / 1,7 (20 champs) ; commande 1,6 / 1,0 / 1,1 ; demande générale 1,7 / 0,9 / 1,0 ; proposition 1,1 / 0,7 / 0,8 ; demande sur production 1,1 / 0,7 / 0,8 ; bannière et produit du catalogue 1,0 / 0,6 / 0,7 ; catégorie 0,7 ; statuts de commande 0,4 ; confirmation de livraison 0,9 ; bouton d'envoi hors écran à 390 px pour la campagne, la commande, la demande générale, la demande sur production, la proposition, la bannière et le produit du catalogue.
* **Décisions du 2026-11-17** :
  1. **pages dédiées** : création et modification de campagne ; création et modification de production ;
  2. **grands `Drawer`** : commande (plein écran sur mobile, total et bouton de validation dans un pied de page fixe) ; demande générale ; proposition de la société ; demande sur production ; propositions reçues puis commande ; bannière et produit du catalogue (administration) ;
  3. **`Dialog` classiques** conservés pour les formulaires courts, les confirmations, les changements de statut, le QR code et les autres interactions ponctuelles : catégorie (administration), statuts de commande (liste et détail), confirmation de livraison, QR code et scanner (plein écran sur mobile), report de date dans le détail de campagne, réouverture de campagne, annulation de commande, `ConfirmDialog` ;
  4. **protection des saisies** : sur une page dédiée modifiée, confirmation avant de quitter sans enregistrer ; aucune confirmation si rien n'a été modifié ; en cas d'échec, saisie, validations et messages d'erreur conservés ;
  5. **défilement** : verrouillage global corrigé, y compris pour un `Dialog` ouvert au-dessus d'un `Drawer` ; la fermeture d'un élément imbriqué ne libère pas la page tant qu'une fenêtre reste ouverte ; défilement interne maîtrisé par `overscroll-behavior: contain`, sans dégrader le comportement tactile ;
  6. **responsive** : vérification à 320, 360, 390, 768 et 1 280 px ; le pied de page fixe ne masque aucun champ, message d'erreur ni bouton ;
  7. **clavier et focus** vérifiés pour chaque mode de présentation.
* **Routes, après vérification de l'architecture (2026-11-17)** :
  - **campagnes** : `/dashboard/company/campaigns` (liste ; le détail s'ouvre dans un tiroir) et `/dashboard/company/campaigns/new` existent. `/new` affiche aujourd'hui la liste avec le formulaire ouvert en modale ; `?production_id=` pré-remplit la production ; les liens « Lancer une campagne » (carte de production) et « Créer une campagne commerciale » (détail de production) y mènent. Il n'existe aucune route `/campaigns/[id]`. La modification s'ouvre depuis la carte et depuis le bouton « Modifier » du tiroir de détail. La lecture `getCompanyCampaignById` existe, sans usage actuel. Proposé : `/campaigns/new` affiche le formulaire en page, à la même adresse, liens et paramètre conservés ; nouvelle route `/dashboard/company/campaigns/[id]/edit`, alimentée par `getCompanyCampaignById` ;
  - **productions** : `/dashboard/company/productions` (liste, `getCompanyProductions` et `getCompanyProducts`) et `/dashboard/company/productions/[id]` (détail, `getProductionById`) existent. Le formulaire s'ouvre depuis « Nouvelle production », « Déclarer une production » (liste vide) et « Modifier » (liste et détail). Chemins proposés : `/dashboard/company/productions/new` (segment fixe, prioritaire sur `[id]`) et `/dashboard/company/productions/[id]/edit` ; données `getCompanyProducts` et `getProductionById` ; règles de protection des productions engagées conservées ;
  - **sécurité et rafraîchissement** : le middleware réserve tout le préfixe `/dashboard/company` au rôle Société, nouvelles routes comprises ; les `revalidatePath` existants couvrent `/dashboard/company/campaigns`, `/dashboard/company/productions` et `/dashboard/company/productions/[id]`.
* **Décisions complémentaires du 2026-11-17 (campagnes)**, qui précisent la décision 1 et les routes ci-dessus :
  - **page de consultation `/campaigns/[id]`** : nouvelle route, hors de `/dashboard`, sur le modèle de la page publique `/companies/[id]`. C'est la page de consultation d'une campagne pour les revendeurs et pour la consultation publique. Une société peut en partager directement le lien (WhatsApp, Facebook, autres réseaux). Elle n'affiche que les informations autorisées à la consultation publique et respecte strictement les règles de visibilité, les statuts et les conditions d'éligibilité existants. Une campagne privée, non publiée ou non autorisée n'y devient jamais accessible par la seule connaissance de son adresse : la lecture filtre explicitement le statut, sans s'en remettre aux droits plus larges de la société propriétaire, de l'administration ou d'un revendeur qui y a commandé ;
  - **espace privé de la société conservé** (`/dashboard/company/campaigns`, liste et tiroir de détail) pour consulter et gérer ses propres campagnes ;
  - **modification** sur page dédiée (`/dashboard/company/campaigns/[id]/edit`) ;
  - **création** sur page dédiée (`/dashboard/company/campaigns/new`), sous forme d'assistant en plusieurs étapes construit à partir des champs et des règles métier existants : aucun champ, aucune validation ni aucune fonctionnalité supprimés ; contrôles d'accès, actions serveur, pré-remplissage `?production_id=`, enregistrement (statut initial brouillon ou publiée) et notifications préservés ;
  - **exigence majeure de non-régression** : routes existantes, liens de l'application, propositions et commandes liées aux campagnes, permissions et mécanismes de publication intacts ; composants et logique existants réutilisés autant que possible.
* **Présentation actuelle d'une campagne, vérifiée le 2026-11-17** :
  - **revendeur** : liste `/dashboard/reseller/campaigns`, alimentée par `getResellerCampaigns` (campagnes `active` seulement ; éligibilité calculée selon la province du revendeur : `is_eligible`, `can_order`, `eligibility_message`). Le détail s'ouvre dans `ResellerCampaignDetailDrawer`, en 7 blocs : visuel de la production, société, prix et volumes, description, calendrier, villes et dépôts, provinces couvertes ; le bouton « Commander » n'apparaît que si le revendeur est éligible, et la commande passe par `OrderFormModal`. La fiche production revendeur (`ResellerProductionDetailActions`) présente aussi la campagne active. Les notifications de campagne mènent à `/dashboard/reseller/campaigns`, adresse écrite dans les fonctions SQL ;
  - **société** : liste `/dashboard/company/campaigns`, détail dans `CompanyCampaignDetailDrawer` (actions de statut, destinations, report de date, réouverture, « Modifier ») ;
  - aucune page de campagne n'existe hors de ces tiroirs. Le précédent le plus proche est la paire `/companies/[id]` (profil public, hors middleware) et `/dashboard/reseller/companies/[id]`.
* **Règles existantes relevées pour la page de consultation** :
  - RLS `campaigns_select` : lecture ouverte à tous pour `status = 'active'` ; sinon réservée aux membres de la société, à l'administration et aux revendeurs qui y ont commandé. `campaign_destinations` et `campaign_depots` sont lisibles quand la campagne est active. Aucune colonne de visibilité propre aux campagnes : seul le statut fait foi (`draft`, `active`, `paused`, `completed`, `cancelled`) ;
  - le stock disponible (`get_campaigns_available_quantity`) n'est calculable que pour un utilisateur connecté ; un visiteur non connecté ne peut pas le voir ;
  - une production n'est lisible publiquement que si elle est publique (`is_public`) et dans un statut actif ; les détails d'une production privée ne s'affichent donc pas sur la page d'une campagne qui s'y adosse ;
  - le middleware ne protège que `/dashboard` ; `metadataBase` est défini dans `src/app/layout.tsx` à partir de `NEXT_PUBLIC_APP_URL`, base des aperçus de lien ;
  - afficher une campagne active ne demande aucune migration ni aucun changement de RLS ; en revanche, la protection des adresses précises des dépôts en demande un (voir « Vérification de sécurité des dépôts » ci-dessous), soumis à autorisation explicite.
* **Décisions validées le 2026-11-17 (page de consultation, modification, partage, assistant)** :
  1. **accès** : `/campaigns/[id]` est consultable sans connexion ; seules les campagnes au statut `active` y sont accessibles ; pour toute autre campagne, la page affiche « Campagne indisponible » ; la commande reste réservée aux revendeurs connectés et éligibles ;
  2. **informations publiques** : prix, devise, unité et quantité proposée sont visibles publiquement ; la quantité affichée est celle de l'offre (`marketable_quantity`), jamais le stock restant ; les zones géographiques générales sont visibles (provinces, villes de destination et dates) ; les adresses précises des dépôts (rue, quartier, repères et coordonnées précises) n'apparaissent pas sur la page publique ;
  3. **modification** : page dédiée à sections navigables ; validations, actions serveur et données existantes conservées ; aucune saisie perdue en changeant de section ; modifications non enregistrées protégées ;
  4. **ancienne route Société** : `/dashboard/company/campaigns/[id]` redirige vers la liste `/dashboard/company/campaigns`, tiroir de la campagne concernée ouvert ;
  5. **partage** : bouton « Partager » qui utilise le partage natif de l'appareil, avec « Copier le lien » en solution de repli ; aucun branchement WhatsApp spécifique ;
  6. **aperçu et indexation** : aperçu du lien avec titre, description et image publique de la production, logo Radiza en image de remplacement ; `noindex` sur les pages de campagne au lancement, sans empêcher leur consultation ni leur partage ;
  7. **assistant de création** : les cinq étapes ci-dessous sont validées, avec navigation entre les étapes, progression visible, conservation intégrale des saisies et validations exigées avant le passage à l'étape suivante ; en cas d'erreur serveur, retour à l'étape concernée sans perte des autres saisies ; aucun enregistrement automatique intermédiaire, mécanisme d'envoi final existant conservé ;
  8. **consignes de réalisation** : aucun champ ni aucune fonctionnalité supprimés ; permissions, éligibilité, statuts et parcours actuels préservés ; aucune migration, aucun changement RLS, aucune opération Supabase ou Vercel, Git, commit, push ou déploiement sans autorisation explicite ; développement après la fin des Lots 3B et 3C.
* **Vérification de sécurité des dépôts (2026-11-17, d'après les migrations du dépôt)** :
  - **colonnes** : `campaign_depots` contient `id`, `campaign_destination_id`, `campaign_id`, `name`, `commune`, `quartier`, `address` (rue, avenue ou marché), `complement` (repère), `created_at` et `updated_at` ; aucune colonne de coordonnées GPS. `campaign_destinations` contient la province, la ville (`city_name`) et les dates (arrivée, arrivée précédente, date limite de commande) ;
  - **droits** : la migration 030 (`security_hardening`) retire au rôle `anon` les droits d'écriture sur toutes les tables (`REVOKE INSERT, UPDATE, DELETE, TRUNCATE, REFERENCES, TRIGGER ... FROM anon`), mais pas `SELECT`. Aucune migration ne retire `SELECT` à `anon` sur `campaign_depots` : le rôle conserve la lecture accordée par défaut par Supabase ;
  - **RLS** : `campaign_depots_select` autorise la lecture des dépôts de toute campagne `active`, sans condition de rôle ;
  - **risque, existant avant le Lot 5B** : un visiteur non connecté peut lire, par l'API PostgREST et avec la clé `anon` publique présente dans l'application, toutes les colonnes des dépôts des campagnes actives, adresses précises comprises. Aucune page publique actuelle ne les interroge, mais masquer ces données dans l'interface ne les protégerait pas. Les colonnes de `campaigns` lisibles de la même façon ne contiennent que des données d'offre, déclarées publiques par la décision 2 ;
  - **limite** : constat établi d'après les migrations du dépôt ; les droits réels de la base n'ont pas été lus (aucun accès à Supabase autorisé). Une lecture seule de `information_schema.role_table_grants` sur la base réelle confirmerait le constat, avec autorisation.
* **Solution proposée, non appliquée (migration soumise à autorisation explicite)** :
  - **option A, recommandée** : retirer au seul rôle `anon` la lecture de `campaign_depots` (`REVOKE SELECT ON public.campaign_depots FROM anon;`). Les utilisateurs connectés gardent l'accès prévu par la RLS : les revendeurs voient les dépôts dans leur espace et dans la commande, la société et l'administration les gèrent. Même méthode que la migration 030 pour `companies` (lecture `anon` retirée, colonnes publiques accordées une à une). La page publique n'interroge pas les dépôts ; elle affiche provinces, villes et dates ;
  - **option B** : retirer `SELECT` à `anon`, puis lui accorder seulement `id`, `campaign_id`, `campaign_destination_id` et `commune`, si la commune est retenue comme zone générale et doit apparaître publiquement ; nom, quartier, adresse et complément restent protégés ;
  - **dans les deux cas** : aucune modification des politiques RLS, ni des droits `authenticated`, ni des parcours de commande ; test SQL de non-régression : lecture des dépôts refusée à `anon` et accordée à un revendeur connecté pour une campagne active ;
  - **page de consultation** : quel que soit le visiteur, elle n'affiche aucune adresse précise de dépôt ; un revendeur connecté retrouve les dépôts dans le tiroir de son espace et dans la commande.
* **Assistant de création (étapes validées le 2026-11-17)** : 1. production et offre (production de référence, titre, quantité avec contrôle de disponibilité, prix et devise) ; 2. calendrier et présentation (date d'ouverture, date de clôture, précision de disponibilité, description) ; 3. destinations (sélection des territoires, avec les demandes du marché, « Tout sélectionner » et « Effacer ») ; 4. configuration par destination (date d'arrivée, date limite de commande, dépôts avec nom, commune, quartier, rue et repère) ; 5. vérification et publication (récapitulatif, statut initial, message d'erreur près du bouton, envoi unique). Les validations sont reprises étape par étape, la validation serveur est inchangée et une erreur serveur ramène à l'étape concernée ; rien n'est enregistré entre les étapes.
* **Propositions du Lot 3A reprises** : retirer les classes `animate-in` des modales migrées ; rendre effectif `sm:animate-slide-in-down` dans `Toast` puis retirer l'exception du test `tailwindClasses.test.ts` ; aligner éventuellement les durées de `Dialog` (200 ms) et `Drawer` (240 ms).
* **Recouvrements** : profils et mot de passe restent en `Drawer`, leur restructuration relève du Lot 7 ; `ResellerLocationEditModal`, accessible seulement depuis une carte inutilisée, `EditCompanyProfileModal` et les enveloppes `ProductionFormModal`, `AddProductModal` et `EditProductModal` relèvent du Lot 8 ; l'en-tête Société au-dessus du voile de la modale de campagne disparaît avec la migration.
* **Dépendances** : Lot 3 (3A terminé ; 3B lisibilité et 3C valeurs de base et formats à faire avant le 5B) ; Lot 5A (accessibilité clavier des modales, terminé) ; Lot 6A (vocabulaire, terminé).
* **Vérifications prévues** : le script de mesure de la préparation, `mesure-formulaires.cjs`, servira de banc de non-régression (aucune fuite de défilement, cas imbriqués compris) ; banc clavier du Lot 5A adapté (piège du focus, Échap, retour du focus, focus sur le titre à l'arrivée sur une page dédiée) ; parcours de saisie et d'échec pour la conservation des données ; largeurs 320, 360, 390, 768 et 1 280 px.
* **Points ouverts** : page de retour après enregistrement d'une page dédiée ; vérification sur Safari et iPhone, impossible sur le poste de développement ; autorisation de la migration de protection des dépôts (option A ou B) et lecture des droits réels de la base ; confirmation que la page de consultation n'affiche aucune adresse de dépôt, y compris pour un revendeur connecté.
* **Limites de la cartographie** : non mesurés, faute de déclencheur sur la base simulée ou dans la vue par défaut : trois boutons « Filtres » (mobile seulement), réouverture de campagne, mot de passe (onglet) et propositions reçues à 1 280 px ; ces cas sont classés d'après le code.

### ADR-059 : Lisibilité — Contrastes et Tailles de Texte (Lot 3B UX/UI)
* **Date** : 2026-11-17 | **Statut** : Terminé techniquement et vérifié localement le 2026-11-17 (mission 3B et 3C autorisée par le porteur du projet le 2026-11-17), validé par le porteur du projet le 2026-11-17 — implémentation locale, non commitée
* **Contexte** : fiches A11-02 (contrastes insuffisants) et A11-03 (texte trop petit) de l'audit UX/UI. Décisions du 2026-11-15 appliquées : mesurer les ratios réels selon WCAG avant et après, sans remplacement global aveugle (décision 6) ; 12 px minimum pour le texte courant, 11 px pour les badges et compteurs, avec exceptions justifiées, barres de navigation laissées au Lot 6B (décision 7) ; composants inutilisés (Lot 8) exclus (décision 10).
* **Méthode de mesure** : copie isolée instrumentée (chaque élément reçoit l'emplacement de sa balise dans le code ; dépôt jamais instrumenté), vrai Chrome, base simulée, 40 pages et 16 fenêtres (15 ouvertes à 390 px, 14 à 1 280 px), à 390 et 1 280 px. Pour chaque texte : couleur effective (opacités comprises), fond effectif (calques semi-transparents composés, dégradés évalués au pire cas de leurs couleurs), seuil WCAG 1.4.3 (4,5:1, ou 3:1 pour le grand texte). Éléments désactivés et d'opacité nulle exclus ; texte d'exemple des champs mesuré à part.
* **Contrastes (A11-02)** :
  - **avant** : 9 307 textes mesurés, 965 échecs (10,4 %) sur 194 emplacements ; **après** : 122 échecs (1,3 %) sur 17 emplacements, tous exemptés ou non mesurables (ci-dessous) ;
  - **corrections fondées sur la mesure** : pour chaque échec, le jeton de couleur fautif est remplacé dans la balise exacte par la teinte la plus proche de la même couleur qui atteint le seuil sur le fond mesuré, avec une marge de 0,1 (118 remplacements dans 49 fichiers, par exemple `text-gray-400` → `text-gray-500`, `text-gray-500` → `text-gray-600` sur fond gris, `text-rose-500` → `text-rose-600`, `text-red-500` → `text-red-600`, opacités relevées) ; texte blanc sur fond coloré : fond assombri (`bg-emerald-600` → `bg-emerald-700`, `bg-amber-500` → `bg-amber-700`) ;
  - **corrections manuelles**, mesurées ou calculées sur la même palette (25 remplacements dans 17 fichiers ; dans `ResellerBottomNav`, seule la couleur d'une pastille est corrigée, la taille de ses textes restant au Lot 6B) : couleur héritée d'un parent (`gray-400` → `gray-500`) ; variantes `success` et `earth` de `Button` (`emerald-700`, `earth-700`, survol en 800) ; pastilles, badges et boutons blancs sur `emerald-500/600`, `earth-600` et `amber-600` passés en 700 ; fiche de produit archivé (opacité 80 %) en `gray-700` et pastille « Archivé » en `amber-800` ; anciennes classes `placeholder-gray-400` ;
  - **défaut préexistant corrigé** : les boutons « En préparation » (`CompanyOrderDetailView`, `CompanyOrderDetailDrawer`) affichaient du texte blanc sur fond `slate-100` (1,1:1), la variante `secondary` l'emportant sur la couleur passée en `className` (`cn` ne fusionne pas les classes) ; couleurs rendues prioritaires (`!bg-indigo-700 hover:!bg-indigo-800 !text-white`), sans toucher au composant `Button` ;
  - **texte d'exemple par défaut** : règle de base dans `globals.css` (`input::placeholder, textarea::placeholder` en `gray-500`, 4,8:1) au lieu du `gray-400` de Tailwind (2,5:1, mesuré sur 70 champs) ; une classe `placeholder:*` posée sur un champ reste prioritaire ;
  - **exemptés et documentés** : séparateurs décoratifs d'un seul caractère (`·`, `•`, `/`, `|`, `↓`… : décoration pure au sens de WCAG 1.4.3 ; l'astérisque des champs obligatoires, qui porte une information, est corrigé) ; emoji ; éléments désactivés ;
  - **non mesurables** : textes posés sur une photo ou une bannière avec voile (cartes de production, bannière du fil, pastille « Photo propre ») : le fond réel dépend de l'image.
* **Tailles (A11-03)** : chaque occurrence de `text-[8px]` à `text-[11px]` est classée d'après l'ensemble des classes de son attribut `className` : texte courant → `text-xs` (12 px) ; badge, pastille ou compteur (arrondi, rembourrage, fond ou bordure) et étiquette en capitales (`uppercase`, exception justifiée par la hauteur des capitales) → `text-[11px]`. 316 occurrences passent à 12 px, 127 à 11 px, 101 badges déjà à 11 px restent inchangés, dans 85 fichiers. Barres de navigation (barres basses et latérales `CompanyBottomNav`, `ResellerBottomNav`, `CompanySidebar`, `ResellerSidebar`, `AppSidebar`) laissées au Lot 6B ; graphiques SVG du Lot 4A inchangés (taille en attribut, déjà au moins 11 px). Mesure à 390 px : part des caractères sous 12 px de 27,8 % à 8,9 % (objectif de l'audit : moins de 10 %), sous 11 px de 8,4 % à 0,7 % (barres de navigation).
* **Inchangé** : textes, routes, requêtes, actions serveur, RLS, migrations, règles métier, palette, structures des modales (Lot 5B), dépendances npm ; bordures des champs (`gray-300`, 1,5:1, critère 1.4.11 des composants) laissées en l'état : un relèvement à 3:1 demanderait `gray-500` et alourdirait l'identité visuelle, à décider séparément.
* **Vérification** : voir ADR-060 (vérification combinée des Lots 3B et 3C).

### ADR-060 : Valeurs de Base et Formats des Nombres (Lot 3C UX/UI)
* **Date** : 2026-11-17 | **Statut** : Terminé techniquement et vérifié localement le 2026-11-17, validé par le porteur du projet le 2026-11-17 — implémentation locale, non commitée
* **Contexte** : fiches SYS-04 (valeurs de base dispersées) et SYS-05 (formats de nombres incohérents). Décisions du 2026-11-15 appliquées : montants avec deux décimales et code devise après le montant (CDF ou USD), quantités sans perte de précision réelle (décision 8) ; échelle des rayons et des graisses tirée des composants réellement utilisés, sans uniformisation arbitraire (décision 9) ; SYS-04 limité aux composants partagés (plan du 2026-11-07).
* **Échelle constatée et retenue (composants partagés `src/components/ui`)** : rayons — petits contrôles `rounded-lg` (bouton `xs`, case à cocher `rounded-md`), contrôles `rounded-xl` (boutons `sm` et `md`, champs, listes), cartes et grands boutons `rounded-2xl` (`Card`, `StatCard`, `EmptyState`, `Alert`, `Toast`, bouton `lg`), fenêtres `rounded-3xl` (`Dialog`), pastilles `rounded-full` ; graisses — titres `font-bold`, sous-titres et libellés `font-semibold`, texte `font-medium` ou normal, aucun `font-black` ni `font-extrabold` utile dans les composants partagés. Les composants respectaient déjà cette échelle : aucune uniformisation imposée. Seul écart corrigé : un seul gris neutre, `gray` au lieu de `slate` dans la variante `neutral` de `Badge` et la variante `secondary` de `Button`. Écrans hors composants partagés, `Dialog`, `Drawer` et `Toast` (Lot 5B) inchangés.
* **Formats (SYS-05)** : nouveau module pur `src/lib/utils/numberFormat.ts` :
  - `formatAmount` (deux décimales, séparateurs français) et `formatMoney` (montant et code devise après, séparés par une espace insécable) : « 2 400 000,00 USD », « 8 400 000,00 CDF » ; plus de « $US » (`Intl` en style monétaire retiré à 2 endroits) ; le CDF passe de 0 à 2 décimales comme l'exige la décision 8 ;
  - `formatQuantity` (au plus deux décimales) : les quantités sont stockées en `NUMERIC(12,2)` (montants en `NUMERIC(14,2)`), donc aucune précision réelle n'est perdue, seul le bruit des calculs flottants est retiré ;
  - `unitLabel` et `formatQuantityWithUnit` : libellé d'unité d'origine, jamais converti (BR-FIN-04), pluriel à partir de 2 selon l'usage français pour une liste fermée d'unités connues (tonne, sac, caisse, cageot, carton, panier, litre, pièce, régime, botte, bidon, unité, kilogramme, gramme) ; abréviations (kg, t) et unités inconnues inchangées ; prix « par unité » au singulier (« USD/tonne ») ; le pluriel s'applique quand l'unité suit directement la quantité ; une unité affichée comme légende séparée ou comme libellé (« Unité : tonne ») garde son libellé d'origine ;
  - valeur absente ou illisible affichée « — » au lieu de « NaN » ;
  - **application** : 110 appels remplacés (94 formes simples par un outil à motifs prudents, 13 cas manuels, 3 prix affichés sans aucun format, dont « 450000 CDF » sur la fiche production revendeur), dans les écrans Société, Revendeur et administration ; `adminFormat` délègue aux formats communs ;
  - **inchangés** : compteurs et pagination (entiers), messages des actions serveur (`src/lib/actions`, cohérent avec l'exclusion C1 du Lot 6A-2), graphiques du Lot 4A (`unitSeries`, même précision, libellés d'unité d'origine).
* **Vérification combinée des Lots 3B et 3C (2026-11-17)** :
  - garde de catégories : 101 fichiers de `src` modifiés (496 lignes de classes, 105 lignes de formats, 31 imports du module de formats, 4 fichiers à modification manuelle documentée : `globals.css`, `CompanyFinancialMetrics`, `CompanyRecentActivity`, `adminFormat`) et 2 fichiers créés (`src/lib/utils/numberFormat.ts`, `tests/unit/numberFormat.test.ts`) ; aucune autre modification ;
  - typecheck sans erreur ; 101/101 tests unitaires (95 + 6 tests de formats) ; contrôle automatique des classes Tailwind (Lot 3A) conforme ;
  - mesures de lisibilité sur la copie isolée : voir ADR-059 ;
  - banc 3A rejoué : 100/100 (aucun débordement horizontal nouveau à 320, 390 et 768 px malgré des textes plus grands et des montants plus longs) ; 12 rejeux serveur identiques à la référence, avec les mêmes contrôles en échec dans les bancs originaux (6A-1 183/183, 6A-2 359/359, 2C 154/160 et copie 160/160, 2A 180/186, 182/186 et copie 186/186, 2B 49/49, 2D 18/18, 5A 178/182 et copie 198/198) ; bancs de composants identiques (520/521, 243/243, 270/270 ; originaux 2B et 2D arrêtés sur le bouton renommé au Lot 6A-2) ;
  - build officiel réussi le 2026-11-17 : 48 routes dont 10 statiques, 15 pages générées, aucun avertissement, au moins 1 934 Mo libres sur C: pendant le build ;
  - sauvegardes et preuves : `D:\radiza-build-tmp\bench3bc` (sauvegarde intégrale de `src` avant le lot, plans de correction, mesures avant et après, journaux).
* **Limites** : base simulée et Chrome seul (Safari, Firefox, vrais téléphones et lecteur d'écran non testés) ; textes posés sur des photos non mesurables ; états non affichés par la base simulée non mesurés (les règles de correction ont été appliquées aux balises effectivement rendues) ; bordures des champs non relevées (voir ADR-059).

### ADR-061 : Formulaires, Fenêtres, Défilement et Page Publique des Campagnes (Lot 5B UX/UI)
* **Date** : 2026-11-17 au 2026-11-19 | **Statut** : Terminé techniquement et vérifié localement le 2026-11-19 (mission complète autorisée par le porteur du projet le 2026-11-17 ; vérification finale et build officiel exécutés le 2026-11-19 après une première interruption par la garde disque, voir « Vérification »), validé par le porteur du projet le 2026-11-19 — implémentation locale, non commitée ; migration de protection des dépôts préparée, NON appliquée ni vérifiée en production
* **Contexte** : décisions de l'ADR-058 (pages dédiées, grands `Drawer`, `Dialog`, protection des saisies, défilement, page publique `/campaigns/[id]`, partage, aperçu, `noindex`, assistant en cinq étapes, option A des dépôts) et fiches SYS-02, MOB-08, MOB-09, MOB-12, A11-05, A11-06, A11-10, RET-07 et AUT-01 de l'audit.
* **Composants partagés** :
  - verrou de défilement compté (`src/components/ui/scrollLock.ts`, `useScrollLock.ts`) utilisé par `Dialog`, `Drawer` et le menu mobile de `DashboardLayout` : la page reste verrouillée tant qu'une surface est ouverte, la fermeture d'une fenêtre imbriquée ne la libère plus, styles d'origine restaurés, barre de défilement compensée ; `overscroll-behavior: contain` sur les zones défilantes des fenêtres et tiroirs ;
  - `Dialog` : option `fullScreenOnMobile` (scanner QR) ;
  - protection des saisies (`unsavedChanges.ts`, `useUnsavedChangesGuard.tsx`) : confirmation « Quitter sans enregistrer ? » sur un lien de l'application quand une page dédiée a été modifiée, alerte native du navigateur à la fermeture ou au rechargement ; rien si rien n'a changé ; désarmée après un enregistrement réussi ;
  - `Toast` : animations de `globals.css` déclarées dans `@layer utilities`, `sm:animate-slide-in-down` effectif, exception retirée du test des classes (proposition du Lot 3A).
* **Migrations de présentation** (aucun champ, aucune validation ni action serveur modifiés) :
  - grands `Drawer` : commande (`OrderFormModal`, total et validation dans le pied fixe, MOB-09), demande générale, proposition de la société, demande sur production, propositions reçues puis commande, bannière et produit du catalogue (administration ; boutons laissés dans le formulaire, `SubmitButton` reposant sur `useFormStatus`) ;
  - `Dialog` : catégorie (administration), QR code, scanner (plein écran sur mobile), confirmation de livraison, statuts de commande (liste et détail), report de date dans le tiroir de campagne ;
  - les 14 modales maison et leurs pièges de focus propres sont remplacés par les surfaces partagées ; leurs classes d'entrée `animate-in` disparaissent avec elles (proposition du Lot 3A ; restent celles qui animent un changement d'état à l'intérieur d'une fenêtre ouverte).
* **Pages dédiées** :
  - campagne : `/dashboard/company/campaigns/new` (assistant en cinq étapes : production et offre ; calendrier et présentation ; destinations ; configuration par destination ; vérification et publication), `/dashboard/company/campaigns/[id]/edit` (sections navigables) ; formulaire unique `CampaignForm` issu de `CampaignFormModal` (16 contrôles d'origine regroupés par étape, envoi final unique, erreur serveur ramenée à l'étape concernée, saisies conservées entre étapes, `?production_id=` conservé) ; après enregistrement : liste des campagnes ;
  - production : `/dashboard/company/productions/new` et `/dashboard/company/productions/[id]/edit` ; formulaire `ProductionForm` issu de `ProductionDrawer` (mêmes champs, photo, verrous des productions engagées, actions) ; après enregistrement : liste (création) ou fiche (modification) ;
  - focus sur le titre à l'arrivée ; dans l'assistant, focus sur le titre de l'étape à chaque changement ; barre d'actions fixe au-dessus de la barre basse mobile ;
  - redirections : `/dashboard/company/campaigns/[id]` → liste avec le tiroir de la campagne ouvert ; `?new=true` et `?production_id=` de la liste → page de création ;
  - la fiche production ne lit plus la liste des produits (la modification la lit elle-même) ;
  - `CampaignFormModal` et `ProductionDrawer` ne sont plus importés : conservés, à retirer au Lot 8.
* **Page publique `/campaigns/[id]`** :
  - lecture `getPublicCampaign` : filtres explicites et indépendants du visiteur (statut `active`, règle 6 de clôture par date, société active, produit du catalogue public, production publique en cycle actif), jointures internes, colonnes de la société limitées à celles accordées à `anon` ; la table des dépôts n'est jamais interrogée ; forme publique construite champ par champ (`src/lib/utils/publicCampaign.ts`) ; toute autre campagne, identifiant inconnu ou mal formé : « Campagne indisponible », sans dire pourquoi ; panne de lecture : écran d'erreur, jamais « indisponible » ;
  - contenu : offre (prix, devise, unité, quantité proposée, minimum), société (lien vers son profil public), description, période, villes de destination et dates, provinces desservies ; mention « Les points de retrait sont communiqués aux revendeurs connectés au moment de la commande » ;
  - zone « Commander » selon le visiteur : visiteur → « Se connecter pour commander » (retour à la campagne après connexion) et « Créer un compte revendeur » ; revendeur → mêmes règles que son espace (`getResellerCampaignById` : éligibilité territoriale, date limite, stock), commande par le même formulaire ; société qui publie la campagne → « Gérer cette campagne » ; autres → commande réservée aux revendeurs ;
  - aperçu (`generateMetadata`) : titre, description, image publique de la production (sinon image du produit, même règle que les tiroirs), logo Radiza `public/brand/radiza-og.png` (1 200 × 630) à défaut ; `noindex, nofollow` posé sur tout le segment `/campaigns`, écran « indisponible » compris ;
  - partage (`CampaignShareActions`) : « Partager » (partage natif de l'appareil, affiché seulement s'il existe) et « Copier le lien » (repli, copie de secours par sélection, message « Lien copié ») ; dans la page, dans le tiroir Société (campagnes ouvertes seulement, avec « Voir la page publique ») et dans le tiroir Revendeur ;
  - connexion : `/campaigns` ajouté à la liste blanche des redirections (`sanitizeRedirectPath`) et retour autorisé vers `/campaigns/…` quel que soit le rôle (page publique commune), en plus de l'espace du rôle (FUN-16).
* **Corrections de l'audit** : MOB-08 (`Select` ouvert vers le haut quand la place manque dans la zone visible, liste réduite au besoin) ; MOB-09 (validation de commande dans le pied fixe) ; MOB-12 (totaux et montants d'un seul tenant, libellé et montant empilés sur mobile dans les fiches de commande) ; A11-05 (libellés reliés dans la demande, la proposition et la campagne, groupe des destinations nommé, devise nommée, champs de recherche nommés) ; A11-06 (`FormField` relie automatiquement erreur et aide au champ : `aria-invalid`, `aria-describedby` ; `Select` nommé par son libellé) ; A11-10 (aucun lien contenant un bouton : `buttonClassName` sur les liens) ; RET-07 (`ConfirmDialog` au lieu de `confirm()` dans les listes de bannières et de catégories) ; AUT-01 (`PasswordField` : afficher ou masquer le mot de passe, cible de 44 px, sur la connexion et les deux inscriptions).
* **Sécurité des dépôts (option A, autorisation limitée du 2026-11-17)** : migration `supabase/pending/20261118000034_revoke_anon_select_campaign_depots.sql` préparée, NON appliquée, rangée hors de `supabase/migrations` pour qu'aucune commande d'application ne la prenne ; une seule instruction, `REVOKE SELECT ON public.campaign_depots FROM anon;` ; test `supabase/tests/campaign_depots_anon_test.sql` (droits de table et de colonne, RLS et politiques en place, refus réel au rôle `anon`, lecture conservée par un revendeur connecté) ; cohérence vérifiée par `tests/unit/lot5bCoherence.test.ts`. **Tant que cette migration n'est pas appliquée et vérifiée en production, les adresses des dépôts des campagnes actives restent lisibles par l'API avec la clé publique** : la page publique ne les interroge ni ne les affiche, mais cela ne les protège pas.
* **Procédure d'application et de vérification en production (sur autorisation)** : (1) lecture seule des droits réels (`information_schema.role_table_grants` et `column_privileges`, requête R1 dans l'en-tête du fichier), résultat conservé ; (2) déplacer le fichier dans `supabase/migrations/` sans le renommer et l'appliquer par la procédure habituelle ; (3) relire R1 : aucune ligne `SELECT` pour `anon`, `authenticated` conservé ; (4) exécuter le test SQL sur l'environnement de test ; (5) appel réel à l'API REST `campaign_depots` avec la clé `anon` sans session : refus attendu (erreur de permission) ; (6) avec un compte revendeur réel : dépôts visibles dans le tiroir de campagne et dans la commande, commande possible ; (7) retour arrière si nécessaire : `GRANT SELECT ON public.campaign_depots TO anon;`.
* **Décisions prises pendant la mission (dans le cadre de l'ADR-058, sans règle métier nouvelle)** :
  - page de retour après enregistrement (point ouvert de l'ADR-058) : liste des campagnes ; liste des productions après une création, fiche de la production après une modification ;
  - la page publique n'affiche une campagne que si un visiteur non connecté pourrait la lire entièrement : ses filtres reproduisent les politiques RLS publiques (`campaigns_select`, `companies_select_active`, `products_select_policy`, `productions_select`) ; une campagne sur un produit propre à une société (hors catalogue public) n'y apparaît donc pas, comme elle n'apparaît déjà pas dans la liste des revendeurs ;
  - revendeur connecté : la charge utile de la page contient les dépôts nécessaires au formulaire de commande (même lecture que sa fiche production et son tiroir de campagne, autorisée par la RLS) ; ils ne sont affichés que dans le formulaire de commande, jamais sur la page ; visiteur, société et administration : aucune donnée de dépôt, ni affichée ni transmise ;
  - formulaires d'administration (bannière, catégorie, produit) : boutons laissés dans le formulaire, sans pied fixe, car `SubmitButton` repose sur `useFormStatus` ;
  - protection des saisies : le bouton « Précédent » du navigateur n'est pas intercepté (aucune API fiable de l'App Router) ; seules l'alerte native (fermeture, rechargement, adresse saisie) et la confirmation sur les liens de l'application s'appliquent ; comportement mesuré le 2026-11-19 (voir « Vérification ») : écart à la décision 4 de l'ADR-058 limité à ce geste ; limite acceptée provisoirement par le porteur du projet le 2026-11-19, conservée comme point connu, à traiter ultérieurement avec des tests dédiés (piste : entrée d'historique de garde, à éprouver aussi sur Safari et sur le geste de retour des téléphones) ;
  - durées de `Dialog` (200 ms) et `Drawer` (240 ms) non alignées (proposition facultative du 3A), pour garder la référence d'animation du tiroir partagé vérifiée depuis le 3A ;
  - `animate-in` restants : seulement des changements d'état à l'intérieur d'une fenêtre déjà ouverte (succès d'une livraison, passage des propositions à la commande), conservés ;
  - `confirm()` restant dans `ResellerAvatarSection`, composant inutilisé (Lot 8) ;
  - harmonisation des fins de ligne : `CompanyOrdersView.tsx` et `CompanyOrderDetailView.tsx` étaient mixtes (3 lignes en LF) et sont entièrement en CRLF ; aucun autre fichier n'a changé de fins de ligne ;
  - code mort laissé pour le Lot 8 : `CampaignFormModal.tsx` et `ProductionDrawer.tsx` (plus importés).
* **Limites** : base simulée (enregistrements réels de campagne, de production et de commande non exécutés ; erreurs serveur réelles non provoquées) ; Chrome seul (Safari et iPhone non testables sur le poste : propriétés `translate`/`scale` individuelles, `env(safe-area-inset-bottom)`, partage natif iOS) ; partage natif simulé dans Chrome ; aperçus réels de WhatsApp et Facebook non vérifiés (l'adresse doit être publique) ; lecteur d'écran non testé ; Firefox et téléphone réel non testés ; bouton « Précédent » du navigateur (et geste de retour des téléphones, non testé) : après une arrivée par navigation interne, la page modifiée est quittée sans confirmation et la saisie est perdue ; « Modifier la configuration du produit » (`EditProductDrawer`, hors ADR-058) : bouton d'envoi hors écran à l'ouverture, atteignable en faisant défiler le tiroir ; protection des dépôts non garantie en production tant que la migration préparée n'est pas appliquée et vérifiée.
* **Correctif trouvé pendant la vérification** : en panne de lecture, le titre de la page publique annonçait « Campagne indisponible » ; il est désormais neutre (« Campagne — Radiza »), l'écran d'erreur s'affiche. `getCompanyCampaignById` (sans usage avant le lot, réutilisée par la page de modification) transformait une panne en « page introuvable » : elle lève désormais une erreur (règle du Lot 2C), un identifiant mal formé restant une absence.
* **Vérification** :
  - typecheck sans erreur ; 128/128 tests unitaires (101 + 27 nouveaux : `scrollLock`, `unsavedChanges`, `publicCampaign`, `selectPlacement`, `lot5bCoherence`, cas `/campaigns` de `url`) ; rejoués sur l'état final le 2026-11-19 : 0 erreur, 128/128 ;
  - banc 5B (`D:\radiza-build-tmp\bench5b\e2e5b.cjs`, vrai serveur Next, base simulée étendue, vrai Chrome) : 232/232 sur l'état final le 2026-11-19, après 224/224 sur la version précédant le correctif de `getCompanyCampaignById` ; pannes 8/8 : demande du marché en panne (liste des campagnes intacte, création et modification avec panne signalée, formulaire conservé et « Réessayer »), provinces en panne (écran d'erreur, jamais de formulaire inutilisable), produits en panne (fiche production intacte ; création et modification de production : écran d'erreur, jamais de faux « aucun produit »), campagnes en panne sur la page de modification (écran d'erreur, jamais « introuvable », vérification du correctif) ; autres groupes : assistant 29/29 (étapes, validations, saisies conservées, focus, confirmation de départ, alerte native, `?production_id=`), modification 11/11, routes et redirections 5/5, productions 10/10, page publique 38/38 (visiteur, revendeur, société, administration, campagnes suspendue, terminée, brouillon, inexistante, mal formée, production privée, société inactive, produit hors catalogue public, panne ; aucune donnée de dépôt dans le HTML ni la charge utile pour le visiteur, la société et l'administration ; aperçu, image de repli, `noindex`), partage 10/10 (copie réelle du lien, partage natif simulé, annulation, repli), défilement 13/13 (Dialog dans Drawer à 390 et 1 280 px, page immobile au doigt et à la molette), commande et MOB-08 15/15 (320, 390, 768 px), accessibilité 18/18 (AUT-01, RET-07, recherches nommées, clavier), largeurs 75/75 (7 pages × 320, 360, 390, 768, 1 280 px : aucun débordement, barre d'actions sans masquer de champ) ; les passes précédentes ont trouvé le correctif du titre et des défauts du banc lui-même (corrigés dans le banc) ;
  - mesure des fenêtres (copie adaptée de la mesure de préparation, 22 fenêtres × 3 largeurs) : 66 mesures, 0 fuite de défilement de la page arrière (jusqu'à 4 235 px avant), page verrouillée dans 66 cas sur 66, 6 cas imbriqués où la page reste verrouillée après la fermeture de la fenêtre intérieure ; bouton d'envoi hors écran : 20 mesures avant, 3 après, toutes sur « Modifier la configuration du produit » (`EditProductDrawer`, tiroir partagé non classé par l'ADR-058, inchangé) ; 12 déclenchements impossibles, les mêmes qu'à la préparation ;
  - examen de ces 3 cas le 2026-11-19 (`sonde-produit.cjs`, 15/15) : mêmes mesures qu'à la préparation (aucune régression) ; à 390, 768 et 1 280 px, « Enregistrer » est sous le bas de l'écran à l'ouverture, puis atteint en faisant défiler le tiroir (molette sur le panneau), visible, non masqué, joignable au clavier, page arrière immobile ; non modifié (hors ADR-058, dont les recouvrements placent l'enveloppe `EditProductModal` au Lot 8) ; amélioration possible dans un lot ultérieur : actions dans le pied du tiroir, comme la commande ;
  - bouton « Précédent » du navigateur, examiné le 2026-11-19 (`sonde-precedent.cjs`, création de production et assistant de campagne, 390 px, vraie frappe au clavier) : arrivée par un bouton de l'application puis Précédent → retour à la liste sans confirmation ni alerte, saisie perdue, « Suivant » rouvre un formulaire vierge (pré-rempli par défaut) ; arrivée par chargement complet puis Précédent → alerte native ; refusée, la page et la saisie restent ; acceptée, retour à la liste. Limite documentée confirmée, non corrigée ;
  - rejeux identiques à la référence : 6A-1 original 183/183 (périmètre 178/178, différés 6A-2 5/5) et copie 183/183, 6A-2 359/359, 2C 154/160 (mêmes échecs) et copie 160/160, 2D rejet 18/18, composants 6A-1 520/521 (même point du Lot 6B), composants 2D copie 270/270 (référence 270/270), composants 2D original arrêté au même point qu'avant ; banc 3A adapté (`e2e3a-5b-adapte.cjs`) 100/100 ; banc clavier 5A adapté 198/198 (l'échec isolé de la passe précédente ne se reproduit pas) ;
  - écarts attendus, dus aux décisions du lot : 2A original 175/186 (référence 180), titre 177/186 (182), copie 181/186 (186), les 5 mêmes contrôles dans les trois cas : `/new` affiche l'assistant et non plus la liste, la demande du marché n'est plus lue par la liste (elle l'est par les pages de formulaire) et les produits ne sont plus lus par la fiche production (ils le sont par la page de modification) ; contrôles équivalents écrits dans le groupe « pannes » du banc 5B ; 2B serveur 48/49 : seul « tiroir ouvert » échoue, la production étant une page, et sur cette page la photo de 2,1 Mo est préparée puis acceptée par la vraie action serveur, sans rechargement ; 3A non adapté 93/100 : ses 7 échecs visent la modale de campagne, le tiroir de production et l'ancienne modale de commande (copie adaptée `e2e3a-5b-adapte.cjs` écrite) ; composants 2B original et copie arrêtés à l'ouverture du tiroir de production depuis la liste (référence : 243/243 pour la copie) ; banc clavier 5A original 163/170 (référence 178/182) : ses 4 échecs de référence (vocabulaire du Lot 6A-2, raison de la copie) et 3 échecs visant la modale de campagne et la liste ouverte depuis « Nouvelle production », devenues des pages, 12 contrôles de moins car ces fenêtres n'existent plus ; banc 5A copie 183/186 (référence 198/198) : les 3 mêmes échecs ; la copie adaptée au 5B les remplace (report de date dans le tiroir de campagne, liste ouverte dans le tiroir de demande) et passe 198/198 ;
  - vérification finale : interrompue une première fois le 2026-11-19 par la garde disque (C: descendu à 750 Mo pendant la reconstruction de la copie isolée), puis exécutée entièrement le même jour après redémarrage du poste (C: 4,5 Go libres au départ, garde à 1 000 Mo jamais déclenchée) : reconstruction de la copie, banc 5B complet, 3A adapté, 6A-1 original, 5A original, copie et adapté, composants 2D copie (résultats ci-dessus) ;
  - build officiel `npm run build` réussi le 2026-11-19 : compilation et types valides, aucun avertissement, 53 routes (48 au build du Lot 3C), dont `/campaigns/[id]` et les pages de création et de modification de campagne et de production, 10 pages statiques, `BUILD_ID` présent ; C: au plus bas à 1 459 Mo ;
  - preuves : `D:\radiza-build-tmp\bench5b` (sauvegardes `avant-5b`, `avant-docs-5b`, `avant-docs-5b-final` et `avant-docs-5b-validation`, outils de transformation, bancs et journaux `passe-*`, `rejeux`, `final` dont `build-officiel.log`, sondes `sonde-precedent.cjs` et `sonde-produit.cjs`, mesures `formulaires`, base simulée d'avant le lot `banc-avant`).
* **Validation (2026-11-19)** : lot validé techniquement et vérifié localement par le porteur du projet, sur la base des résultats finaux du 2026-11-19. Décisions associées :
  - bouton « Précédent » du navigateur : limite acceptée provisoirement, conservée comme point connu, à traiter ultérieurement avec des tests dédiés ;
  - `EditProductDrawer` : aucune modification dans ce lot ;
  - migration de protection des dépôts : toujours en attente ; aucune intervention sur Supabase sans autorisation distincte et vérification préalable des privilèges PostgreSQL, des politiques RLS et des accès légitimes ;
  - aucun commit, push ni merge ; aucun déploiement Vercel ; le code du Lot 5B n'est plus modifié.
* **Hors périmètre, constaté le 2026-11-19** : la réserve 4 du Lot 2D (ADR-053, « champs photo masqués à corriger au Lot 5B ») ne figurait pas dans les décisions de l'ADR-058 et n'a pas été traitée par ce lot. D'après le code, le champ fichier reste masqué (`display: none`) et son déclencheur est un `label` non focalisable, donc inatteignable au clavier : bannière (`AdminBannerModal`) et catégorie (`AdminCategoryModal`) de l'administration, logo de la société (`CompanyEditProfileDrawer`), photo du revendeur (`ResellerProfileView`). Le formulaire de production (`ProductionForm`) utilise un vrai bouton. Point à rattacher à un lot ultérieur.

### ADR-062 : Accessibilité des Quatre Contrôles de Téléversement Photo (Sous-lot P UX/UI)
* **Date** : 2026-11-19 | **Statut** : Terminé techniquement et vérifié localement le 2026-11-19 (mission commune P + 6B + 7 autorisée par le porteur du projet le 2026-11-19), en attente de validation finale — implémentation locale, non commitée, aucun déploiement.
* **Contexte** : réserve 4 du Lot 2D (ADR-053), constatée hors périmètre du Lot 5B (ADR-061, « Hors périmètre ») : quatre champs photo s'ouvraient par un `label` non focalisable, donc inatteignable au clavier.
* **Corrections** (aucune règle de préparation ou d'envoi des photos modifiée ; même champ masqué, même `usePhotoForUpload`, mêmes actions serveur) :
  - bannière (`AdminBannerModal`), catégorie (`AdminCategoryModal`), logo de la société (`CompanyEditProfileDrawer`) : le `label` devient un vrai `Button` (variante `outline`, 44 px de haut) qui ouvre le champ masqué ; libellés inchangés (« Sélectionner une photo », « Choisir une image », « Sélectionner une image » ou « Remplacer / Changer l'image ») ; message d'erreur ou de préparation relié par `aria-describedby` quand il est affiché ;
  - photo du revendeur (`ResellerProfileView`) : vrai `button` nommé « Changer la photo de profil », zone de 44 × 44 px autour de la pastille visible, qui garde sa taille ; désactivé pendant un envoi ou une suppression ; effets de survol limités à `motion-safe`.
* **Vérification (2026-11-19)** : typecheck sans erreur ; 128/128 tests unitaires ; banc des formulaires du Lot 2D (copie adaptée 6A-2) 270/270 ; copie isolée reconstruite (`next build`) ; banc P 126/126 sur vrai serveur Next (base simulée) et vrai Chrome, à 390 et 1 280 px, pour chacun des quatre contrôles : plus aucun `label` relié au champ masqué, vrai bouton `type=button`, zone tactile, nom accessible et rôle, centre non recouvert, atteinte par Tab, anneau de focus visible, ouverture du sélecteur de fichiers natif par Entrée, Espace et toucher (preuve : événement `Page.fileChooserOpened` du protocole de débogage, sélecteur intercepté), sélecteur du bon champ (type, formats), fichier choisi, Entrée n'envoie aucun formulaire ; formulaires : fenêtre restée ouverte et aucun envoi avant validation ; photo du revendeur (envoyée dès le choix) : retour affiché après l'envoi. Le sélecteur natif lui-même n'est pas affiché (intercepté par le banc) : son usage réel reste à vérifier sur appareil.
* **Hors périmètre** : `ProductionForm` utilisait déjà un vrai bouton ; aucune autre zone photo modifiée.
* **Rejeu après les Lots 6B et 7 (2026-11-19, contrôle final n° 2)** : banc P 126/126 sur la copie reconstruite avec l'état cumulé P + 6B + 7 ; banc des formulaires du Lot 2D 270/270 ; build officiel (`next build` du script `build`, dans le dossier du projet, sous garde disque) réussi le 2026-11-19 après le contrôle final n° 2 : compilation et types valides, aucun avertissement, 53 routes dont 10 pages statiques (même liste qu'au build du Lot 5B), `BUILD_ID` présent ; C: au plus bas à 1 435 Mo.

### ADR-063 : Navigation, En-têtes, Repères et Cibles Tactiles des Espaces Connectés (Lot 6B UX/UI)
* **Date** : 2026-11-19 | **Statut** : Terminé techniquement et vérifié localement le 2026-11-19 (mission commune P + 6B + 7 autorisée par le porteur du projet le 2026-11-19, décisions D1 à D5 et D9), en attente de validation finale — implémentation locale, non commitée, aucun déploiement. Un écart reste à arbitrer : NAV-06, premier élément des listes à 390 px (voir « Écart restant »).
* **Contexte** : le Lot 6 de l'audit du 2026-11-07 contient des fiches que le Lot 6A (vocabulaire, ADR-055 et ADR-056) n'a pas traitées : NAV-01, NAV-02, NAV-04 à NAV-08, MOB-06, MOB-07, MOB-10, MOB-11, A11-04, A11-07, A11-08, A11-09 et TXT-04. S'y ajoutent deux reports : les tailles de texte des barres de navigation (Lot 3B) et « Commandes », qui dépassait de 1,8 px à 320 px dans la barre basse Revendeur (Lot 6A-1). Le travail des Lots 1 et 6A n'a pas été refait.
* **Décisions appliquées** :
  - **D1 (NAV-01)** : sous 768 px, le bouton du menu tiroir est retiré des espaces Société et Revendeur. Avant le retrait, on a vérifié que la barre basse et sa feuille « Plus » mènent à toutes les destinations du menu latéral. De 768 à 1 023 px, le bouton reste. L'administration, qui n'a pas de barre basse, garde son menu tiroir et n'est pas modifiée.
  - **D2 (NAV-05, NAV-07)** : nouveau bloc « Premiers pas » au tableau de bord Société (`CompanyFirstSteps`). Il compte trois étapes (un produit du catalogue, une production, une campagne), calculées à partir de lectures réelles. Une lecture en échec donne « indisponible », jamais « à faire » ni « fait », et le bloc disparaît quand les trois étapes sont faites. « Tout est à jour » ne s'affiche plus s'il reste une étape ou si une source n'a pas pu être lue. Un graphique n'est masqué que si sa lecture a réussi sans donnée ; s'il reste un seul graphique, il prend toute la largeur. Le tableau de bord suit un nouvel ordre : bandeau compact (NAV-07, sous 640 px), premiers pas, actions urgentes, compteurs, statistiques, graphiques, puis activité récente.
  - **D3 (A11-09)** : les alertes du bandeau du tableau de bord ne tournent plus. Elles forment une liste statique, avec trois alertes visibles et les autres derrière un bouton. Il n'y a plus ni minuterie ni animation. La bannière du fil Revendeur (`FeedHighlightBanner`) s'arrête au survol, au focus clavier et sur demande (bouton pause), et ne défile pas quand le système demande de réduire les animations.
  - **D4 (A11-07)** :
    - lien « Aller au contenu principal » en premier arrêt de tabulation, avec un `<main id="contenu-principal" tabIndex={-1}>` (`SkipLink`) ;
    - pages couvertes : les six pages publiques ou d'authentification (accueil, connexion, inscriptions Société et Revendeur, mot de passe oublié, réinitialisation), la page de choix du profil et les trois espaces connectés ;
    - les onglets de `LandingStorytelling` ne sont pas touchés (Lot 8).
  - **D5 (PRO-04)** : aucune modification. Les fiches F6 et F7 sont conservées, PRO-04 est couvert par le 6A-2, et `rejected` s'affiche déjà « Société inscrite sur la plateforme » (libellé neutre), jamais comme une validation. Aucune action n'est ajoutée.
  - **D9 (MOB-06)** : sous 640 px, `Button`, `Input`, `Select`, les liens et boutons des en-têtes, le lien du logo et les fils d'Ariane font au moins 44 px. Les dimensions ne changent pas à partir de 640 px.
* **Autres corrections** :
  - **En-têtes et titres** :
    - NAV-02 : en-tête commun `PageHeader`, avec un fil d'Ariane `Breadcrumb` dont la racine porte le libellé du menu, sur les listes Société et Revendeur ;
    - A11-04 : un seul `h1` par page (celui de la page ; l'en-tête n'en porte plus) ;
    - NAV-08 : dès 1 024 px, l'en-tête affiche la rubrique ouverte (`sectionTitles.ts`, libellés des menus du 6A-1), car le menu latéral affiche déjà le nom de l'entité.
  - **Titres d'onglet du navigateur (NAV-04)** : un titre par page, selon le modèle « … — Radiza ». Pour les pages client, un `layout.tsx` porte les métadonnées.
  - **Navigation** :
    - texte à 12 px et pastilles à 11 px dans les barres basses et les menus latéraux (report du 3B), focus visible ;
    - « Commandes » entier à 320 px : les cases ont la largeur de leur contenu ;
    - tiroir du menu (MOB-10) à la bonne largeur, sans marge parasite : `cn` ne fusionne pas les classes, le modificateur `!` est donc appliqué à l'appel, sans toucher `Drawer`.
  - **Contenu et lecture mobile** :
    - NAV-06 : les compteurs du bandeau sombre qui doublaient les cartes sont supprimés (campagnes et commandes Société) ;
    - TXT-04 et NAV-06 : les explications générales sont repliées par défaut (`InfoRepliable`) sur sept écrans, avec un texte inchangé ;
    - MOB-07 : les compteurs « Mes demandes » ne sont plus tronqués ; à 320 px, l'icône passe au-dessus du libellé et la disposition est inchangée dès 360 px ; « Total exprimé » est affiché en entier ;
    - MOB-11 : les étapes du suivi de commande Revendeur sont empilées sous 400 px.
  - **Onglets (A11-08)** : le composant `Tabs` (+ `TabPanel`) est accessible : rôles, `aria-selected`, flèches, Début et Fin, un seul onglet atteignable par Tab. Le profil Société l'utilise. La variante `ghost` garde 40 px sur ordinateur.
* **Correctifs trouvés par les contrôles** :
  - lien du logo des en-têtes : 36 px de large, porté à 44 px sous 640 px ;
  - « Converties en commande » coupé sur trois lignes à 320 px ;
  - encadré d'explication des commandes Revendeur resté déplié, désormais replié ;
  - onglets du profil passés de 40 à 36 px sur ordinateur, ramenés à 40 px.
* **Fichiers** : 75 fichiers modifiés, dont 4 retouchés ensuite par le Lot 7, et 9 créés :
  - `CompanyFirstSteps.tsx`, `sectionTitles.ts`, `InfoRepliable.tsx`, `SkipLink.tsx` ;
  - cinq `layout.tsx` de titre (connexion, mot de passe oublié, réinitialisation, inscriptions Société et Revendeur).

  Sauvegarde intégrale de `src` avant le lot : `D:\radiza-build-tmp\bench6b7\avant-6b`. Sauvegarde avant les correctifs : `avant-correctifs-6b`.
* **Vérification (2026-11-19, état cumulé P + 6B + 7, contrôle final n° 2)** :
  - typecheck sans erreur ; 128/128 tests unitaires ; copie isolée reconstruite (`next build`) ;
  - banc 6B (`D:\radiza-build-tmp\bench6b7\e2e6b.cjs`, vrai serveur Next, base simulée, vrai Chrome) à 320, 360, 390, 768, 1 024 et 1 280 px : 930/939. Détail :
    - structure à 1 280 et à 390 px 296/296 chacune : 45 pages (11 publiques, 15 Société, 9 Revendeur, 10 d'administration), avec un seul `h1` placé dans un seul `<main>`, un lien d'évitement en premier élément focalisable, un titre d'onglet propre et aucun débordement ; la fiche publique d'une société et les pages légales sont seulement relevées ;
    - titres d'onglet uniques 4/4 ; lien d'évitement 40/40 ;
    - navigation 21/21 (D1 et destinations de « Plus ») ; tiroir 12/12 ;
    - largeurs 320, 360 et 768 px 31/31 chacune ; 1 024 px 21/21 ;
    - polices des menus latéraux 3/3 ; cibles tactiles 6/6 ;
    - tableau de bord 32/32 (D2 : premiers pas, faux « Tout est à jour », graphiques en panne ou vides) ;
    - listes 64/73 ; étapes 10/10 ; carrousel et mouvement réduit 16/16 ; onglets au clavier 16/16 ;
  - sondes de mise en page avant et après, 45 pages à 390 et 1 280 px : à 390 px, cibles de moins de 44 px de 551 à 397 et `h1` de 2 à 1 sur toutes les pages des espaces connectés ; à 1 280 px, seule différence la hauteur des onglets du profil, corrigée.
* **Écart restant, à arbitrer** :
  - Fiche NAV-06, contrôle « premier élément de la liste dans le premier écran » à 390 px (écran de 740 px, barre basse à 675 px) : 9 échecs.
  - Position du premier élément, en px depuis le haut de l'écran :

    | Page | Position |
    | :--- | ---: |
    | Catalogue Société | 986 |
    | Productions | 966 |
    | Campagnes Société | 691 |
    | Commandes Société | 1 014 |
    | Demandes du marché | 922 |
    | Notifications Société | 806 |
    | Campagnes Revendeur | 743 |
    | Demandes Revendeur | 709 |
    | Commandes Revendeur | 821 (952 avant le correctif) |

  - Le critère n'a pas été assoupli.
  - Pistes, toutes hors des décisions validées :
    - compteurs compacts sur mobile ;
    - recherche et lecture QR des commandes repliées ou déplacées ;
    - cartes avec photo au-dessus ;
    - filtres dans une feuille.
* **Défauts du banc corrigés pendant la vérification**, sans changer d'exigence (v1 à v4 conservées : `e2e6b-v1.cjs` à `e2e6b-v3.cjs`) :
  - la v1 lisait la mauvaise barre de navigation ;
  - la v1 mesurait l'enveloppe plein écran au lieu du panneau du tiroir ;
  - la v1 comptait comme cibles les listes natives masquées de 1 px ;
  - la v1 lisait « TOTAL » en capitales CSS au lieu du texte source ;
  - la v1 exigeait une durée nulle, là où la règle globale de mouvement réduit fixe 0,01 ms ;
  - la v4 suit les libellés du Lot 7.
* **Écarts attendus des bancs de référence** : ils sont dus aux décisions validées, et des copies adaptées ont été écrites (les originaux sont inchangés) :
  - 6A-1 composants original : le tiroir sous 768 px (D1) et « Espace Société » dans l'en-tête dès 1 024 px (NAV-08) ;
  - 6A-1 serveur original : le lien « Retour au tableau de bord » des campagnes Revendeur est remplacé par le fil d'Ariane, et les raccourcis du profil Revendeur sont dans l'onglet « Activité » (Lot 7) ;
  - 3A copie du 5B : le titre de l'en-tête n'est plus un `h1`.

  Résultats des copies : voir « Rejeux ».
* **Rejeux (contrôle final n° 2, état cumulé P + 6B + 7)** :
  - **6A-1 serveur** :
    - original 169/183, dont le périmètre 6A-1 164/178 et les différés 6A-2 5/5. Les 14 échecs viennent tous des décisions validées : 1 du fil d'Ariane (NAV-02), 6 des raccourcis Revendeur désormais dans l'onglet « Activité » (D6) et 7 de l'onglet Société renommé « Activité » (D6) ;
    - copie adaptée 184/184 ;
  - **6A-1 composants** :
    - original 448 réussis et 5 échecs (D1 sous 768 px, et « Espace Société » dans l'en-tête dès 1 024 px, NAV-08) ;
    - copie adaptée 642/642 ;
  - **3A** : copie du 5B 95/100 (le titre de l'en-tête n'est plus un `h1`) ; copie adaptée 100/100 ;
  - **5B** 232/232 ; **5A** adapté 198/198 ;
  - **2D composants** : 270/270 ;
  - **Build officiel (`next build` du script `build`, dans le dossier du projet, sous garde disque) réussi le 2026-11-19 après le contrôle final n° 2 : compilation et types valides, aucun avertissement, 53 routes dont 10 pages statiques (même liste qu'au build du Lot 5B), `BUILD_ID` présent ; C: au plus bas à 1 435 Mo**.

  Défauts des outils corrigés avant ce contrôle :
  - la feuille CSS des bancs de composants n'était pas régénérée ; celle en place datait d'avant le 6B, si bien que le bouton du tiroir restait invisible à 768 px dans le banc seulement ;
  - la copie adaptée appliquait D1 à l'administration, qui n'a pas de barre basse (v1 conservée : `run6a-6b7-v1.mjs`).
* **Hors périmètre, constaté** :
  - `/companies/[id]` n'a pas de `<main>` ;
  - le `h1` de `/terms` et `/privacy` est dans l'en-tête.
* **Complément du 2026-11-19 (NAV-06)** : l'écart restant est traité et vérifié par l'ADR-066 : 27/27 positions conformes à 320, 360 et 390 px, banc 6B v5 959/959. Le présent ADR n'est pas réécrit.

### ADR-064 : Profils Société et Revendeur sur un Modèle Commun, Vocabulaire des Rôles (Lot 7 UX/UI)
* **Date** : 2026-11-19 | **Statut** : Terminé techniquement et vérifié localement le 2026-11-19 (mission commune P + 6B + 7 autorisée par le porteur du projet le 2026-11-19, décisions D6 et D7), en attente de validation finale — implémentation locale, non commitée, aucun déploiement.
* **Contexte** : fiches PRO-02, PRO-03, PRO-05 et PRO-06 de l'audit du 2026-11-07. PRO-04 est couvert par le Lot 6A-2 et la décision D5. Le profil Société cachait la sécurité hors écran sur mobile, et les deux profils suivaient deux modèles différents. Un compte y était présenté comme une information juridique, et les actions étaient mal ordonnées.
* **Décisions appliquées** :
  - **D6 (PRO-02, PRO-03)** : les deux profils suivent le même modèle en quatre sections, « Identité », « Coordonnées », « Activité » et « Sécurité et session », sur le composant `Tabs` du 6B. La nouvelle disposition `layout="grid"` place les onglets sur 2 colonnes et 2 lignes sous 640 px, si bien qu'aucun n'est caché ni coupé. Ils passent sur une ligne au-delà, si la place le permet. L'ancien onglet « Gouvernance & Sécurité », hors écran sur mobile, devient « Sécurité et session », visible dès l'arrivée.
  - **D7 (vocabulaire)** : les formulations validées sont employées là où leur contexte s'y prête :
    - « Inscrite sur Radiza depuis le » (PRO-05, à la place de « Date d'immatriculation ») ;
    - « Informations de la société » (à la place de « Renseignements Juridiques & Système », PRO-05) ;
    - « Responsable du compte » (à la place de « Gérant », « Titulaire » et « Responsable de Compte », en-têtes et cartes) ;
    - « Rôle » (à la place de « Rôle de gouvernance attribué » et « Rôle système attribué ») ;
    - « Propriétaire du compte » (à la place de « Owner (Fondateur de l'exploitation) ») ;
    - « Revendeur » (à la place de « Revendeur (Acheteur Pro) » et « Revendeur Professionnel ») ;
    - « Société » (à la place de « Société / Producteur Agricole ») ;
    - « Gestion des productions et des campagnes » (choix du profil à l'inscription).

    Libellés de champ alignés sur PRO-05 (« aucune information de compte présentée comme juridique ») :
    - « Nom de la société » (à la place de « Raison Sociale Officielle ») ;
    - « Nom complet » ;
    - « Téléphone personnel » ;
    - sous-titre « Titulaire légal habilité à engager l'exploitation » retiré.

    Ces mots ne changent ni les rôles réels (`company`, `reseller`), ni les droits, ni les règles d'inscription. Les adresses `/register/company` et `/register/reseller` sont inchangées.
  - **Profil Société** :
    - « Modifier le profil » passe avant « Copier l'identifiant » (PRO-06 ; la copie reste dans l'en-tête, selon la consigne du lot) ;
    - carte « Règle d'or Radiza » retirée (PRO-06) ;
    - fil d'Ariane commun « Tableau de bord › Profil de la société ».
  - **Profil Revendeur** :
    - la longue page passe en quatre sections. « Identité » contient l'établissement : dénomination, typologie, responsable du compte. « Coordonnées » contient l'e-mail, le téléphone et la carte « Territoire » inchangée. « Activité » regroupe les trois raccourcis « Accès rapides » avec leurs nombres. « Sécurité et session » contient la carte « Compte Utilisateur » (rôle, création du compte, identifiant et copie, « Gérer le mot de passe ») et la déconnexion ;
    - le mot de passe reste dans « Compte Utilisateur » ;
    - le bandeau de chiffres (commandes, demandes, région) est remplacé par la barre d'onglets. Ses valeurs restent affichées dans « Accès rapides » et dans la carte « Territoire » ;
    - fil d'Ariane commun « Tableau de bord › Mon profil » ;
    - « Modifier le profil » passe avant « Territoire » ;
    - cibles de 44 px sous 640 px (boutons « Modifier », copie de l'identifiant).
  - **Commun** : le fil d'Ariane de `PageHeader` est exporté (`Breadcrumb`), car les deux profils gardent leur en-tête propre.
* **Correctif trouvé par les contrôles** : l'onglet « Activité » du profil Revendeur portait un compteur égal à la somme des commandes et des demandes. Or, quand une lecture échoue, la page reçoit 0 pour le nombre manquant (règle préexistante `count || 0`). La somme mêlait donc une valeur réelle et une valeur indisponible, par exemple « 9 » au lieu de 21 quand les commandes ne sont pas lues. Le compteur est retiré. Les deux nombres restent affichés séparément dans « Accès rapides », comme avant le lot.
* **Non modifiés** :
  - règles d'authentification, rôles, droits, actions serveur ;
  - tiroirs de modification : profil, territoire, logo, mot de passe ;
  - fenêtre de déconnexion ;
  - contenu de la carte « Territoire ».
* **Fichiers** : 6 modifiés :
  - `CompanyProfileView.tsx`, `ResellerProfileView.tsx` ;
  - `PageHeader.tsx`, `Tabs.tsx` ;
  - `register/page.tsx`, `OnboardingForm.tsx`.

  Sauvegardes :
  - `D:\radiza-build-tmp\bench6b7\avant-7`, état d'avant le lot ;
  - `avant-correctif-7`, avant le retrait du compteur.
* **Vérification (2026-11-19, contrôle final n° 2)** :
  - typecheck sans erreur ; 128/128 tests unitaires ; copie isolée reconstruite ;
  - banc 7 (`D:\radiza-build-tmp\bench6b7\e2e7.cjs`, vrai serveur Next, base simulée, vrai Chrome, vrais clics et vraies touches) : 374/374. Détail par groupe :
    - **onglets 156/156**, profils Société et Revendeur à 320, 390, 768 et 1 280 px : les 4 onglets nommés, dans l'ordre et visibles en entier ; « Identité » ouverte à l'arrivée ; 2 lignes et 44 × 44 px au moins sous 640 px ; aucun défilement horizontal ; contenu, liens et boutons de chaque section ; mot de passe dans « Compte Utilisateur » ;
    - **clavier 20/20** : flèches, Début, Fin, bouclage, puis Tab vers le panneau, à 390 et 1 280 px ;
    - **terminologie 44/44** : formulations D7 présentes, anciens libellés ciblés absents (toutes sections ouvertes), valeurs du rôle, date d'inscription, en-tête « Responsable du compte : <nom> », espace inchangé ;
    - **ordre 8/8** : « Modifier le profil » en premier dans le code et à l'écran, aux 4 largeurs ;
    - **statuts 20/20** : `verified`, `pending` et `rejected` à 390 et 1 280 px, ainsi qu'un statut absent et un statut inconnu. Seul `verified` affiche « Vérifiée » ; les autres ont le libellé neutre « Société inscrite sur la plateforme », sans mention de rejet ni action ajoutée ;
    - **modifications et sécurité 48/48** : 16 ouvertures (4 actions par profil : modifier le profil, logo ou territoire, mot de passe, déconnexion, à 390 et 1 280 px), chacune comparée au relevé fait avant le lot sur la copie du 6B : mêmes titres, mêmes champs et valeurs, mêmes boutons. « Rester connecté » et Échap ferment sans quitter le profil ;
    - **indisponibilité 66/66** : 21 scénarios (13 Société, 8 Revendeur) comparés au relevé d'avant le lot : normal, base vide, pannes de lecture du profil, de la société ou du revendeur, des provinces, des productions, des campagnes, des commandes, des demandes et des comptages, et cinq statuts de vérification. On y retrouve la même adresse finale, la même erreur générale et aucune donnée ni aucun message perdus. Seules exceptions : les 28 libellés renommés ou retirés par le lot, justifiés un à un dans `pertes-admises-7.json` et tous réellement constatés ;
    - **inscription 12/12** : cartes « Société » et « Revendeur », « Gestion des productions et des campagnes », description de la page, parcours inchangés et formulaire de première connexion ;
  - relevé « après » 37/37 ;
  - build officiel (`next build` du script `build`, dans le dossier du projet, sous garde disque) réussi le 2026-11-19 après le contrôle final n° 2 : compilation et types valides, aucun avertissement, 53 routes dont 10 pages statiques (même liste qu'au build du Lot 5B), `BUILD_ID` présent ; C: au plus bas à 1 435 Mo.
* **Défauts du banc corrigés pendant la vérification**, sans changer d'exigence (versions précédentes conservées, `e2e7-v1.cjs` et `e2e7-v2.cjs`) :
  - en-tête « Responsable du compte : » non trouvé, à cause du `<strong>` du nom ;
  - nom du responsable Revendeur lu alors que « Sécurité et session » était ouverte ;
  - heure des dates de la base simulée, calculée depuis le démarrage du serveur : elle est masquée sur ces seules lignes, le même jour étant exigé ;
  - liste des pertes admises : désormais justifiée ligne par ligne.
* **Limite du banc** : le texte de page enregistré pour les scénarios sans `<main>` (redirection vers `/unauthorized`) perd ses lettres « s ». En effet, `\s` devient `s` dans une chaîne modèle JavaScript (`releve7.cjs`, `e2e7.cjs`). La comparaison reste valable, car la même transformation s'applique avant et après et l'adresse finale est aussi comparée. La page elle-même est correcte (« Accès Non Autorisé »). Le relevé d'avant le lot ne peut pas être refait, car la copie a été reconstruite depuis.
* **Hors périmètre, constaté** : sur le profil Société, le compteur de l'onglet « Activité » additionne les productions, les campagnes et les commandes. Chacun de ces nombres vaut 0 quand sa lecture échoue (`count || 0` dans `dashboard/company/profile/page.tsx`). Ce comportement est antérieur au lot et n'a pas été modifié. Même règle `count || 0` pour les deux nombres du profil Revendeur (`dashboard/reseller/profile/page.tsx`). Point relevant des pannes de lecture (règle des Lots 2A et 2C), à rattacher à un lot ultérieur.
* **Complément du 2026-11-19 (faux zéros)** : sur autorisation du porteur du projet, ce point est corrigé et vérifié par l'ADR-066. Un compteur en panne affiche « Indisponible » avec « Réessayer », jamais 0. Le badge « Activité » n'apparaît que si les trois comptes sont connus. Une panne de lecture de la société n'affiche plus « Exploitation introuvable ». Banc 7 v4 393/393.

### ADR-065 : Régularisation Documentaire des Statuts des Lots UX/UI Antérieurs (Décision D8)
* **Date** : 2026-11-19 | **Statut** : Régularisation documentaire autorisée par le porteur du projet le 2026-11-19 (décision D8 de la mission commune P + 6B + 7) — documentation seule, aucun code, aucune opération Git.
* **Contexte** : plusieurs statuts des docs ne suivaient plus l'état réel. Les lignes des Lots 1 et 2A disaient « non commité » alors que ces lots ont été commités localement. Les Lots 4A, 2B, 6A-2, 5A et 2C avaient été validés sans que les docs le disent.
* **Règle appliquée** : on ajoute, on ne réécrit pas. Les ADR d'origine (048 à 056) et les entrées du changelog restent tels quels. Seule la cellule « Statut » du tableau de `development-status.md` change, car ce tableau décrit l'état courant. Chaque nouveau statut renvoie au présent ADR.
* **Constats** :
  - **Lot 1 (ADR-048)** : validé le 2026-11-09 ; commit local `d51639f` (« UX/UI Lot 1 : lisibilité mobile et libellés »).
  - **Lot 2A (ADR-049)** : validé le 2026-11-09 ; commit local `7031bc7` (« UX/UI Lot 2A : ne plus confondre panne et liste vide »).
  - **Lots 4A (ADR-051) et 2B (ADR-052)** : validés par le porteur du projet le 2026-11-10, d'après le suivi des sessions de ce jour.
  - **Lot 6A-2 (ADR-056)** : validé définitivement le 2026-11-15 ; statut voulu : « validé localement, non commité ».
  - **Lots 5A (ADR-050) et 2C (ADR-054)** : validés le 2026-11-14. Ces validations n'avaient pas été retrouvées dans les docs ni dans le suivi des sessions consulté ; le porteur du projet a confirmé le 2026-11-19 qu'elles avaient bien été prononcées à cette date. Leur état de commit reste non vérifié.
  - **Commit local `439c262`** : il figure dans l'historique local affiché par l'environnement, sous le message « 10 Nov ». Son contenu n'a pas été examiné, faute d'autorisation de lancer une commande Git, même en lecture. Aucun lot ne lui est donc attribué, et l'état de commit des Lots 4A, 2B et 5A reste non vérifié.
  - **Dépôt distant** : la présence de ces commits sur le dépôt distant n'a pas été vérifiée. Rien ne permet de l'affirmer.
* **Complément du 2026-11-19 (Lots 5A et 2C)** : à la demande du porteur du projet, les statuts des Lots 5A et 2C passent de « en attente de validation » à « validé le 2026-11-14 ». Documentation seule : aucun code modifié, aucune opération Git. Le commit `439c262` n'est toujours pas examiné ; aucun lot ne lui est attribué.
* **Complément du 2026-11-19 (en-tête du Lot 6A-2)** : à la demande du porteur du projet, la phrase d'en-tête de `development-status.md` disait encore « Lot 6A-2… en attente de validation finale » ; elle est alignée sur la ligne du tableau : validé le 2026-11-15, local et non commité. Documentation seule.

### ADR-066 : Premier Élément des Listes dans le Premier Écran (NAV-06), Faux Zéros des Profils et Hooks Conditionnels (Suite des Lots 6B et 7)
* **Date** : 2026-11-19 | **Statut** : Terminé techniquement et vérifié localement le 2026-11-19, en attente de validation finale — implémentation locale, non commitée, aucun déploiement. Build officiel réussi le 2026-11-20 dans une copie vérifiée sur D: (complément en fin d'ADR). Autorisations du porteur du projet, toutes du 2026-11-19 : arbitrages NAV-06 A à I, puis suite « NAV-06 + corrections ciblées Lot 7 » (légendes, faux zéros, lecture de `companies`, hooks, reconstruction à parallélisme limité), puis deux leviers supplémentaires hors arbitrages A à F, choisis après simulation.
* **Contexte** :
  - l'ADR-063 laissait un écart à arbitrer, NAV-06 : à 390 px, le premier élément de 9 listes était sous le premier écran ;
  - l'ADR-064 relevait hors périmètre la règle `count || 0` des deux pages de profil, qui affiche 0 quand une lecture de compteur échoue ;
  - un `useMemo` était appelé dans un bloc conditionnel de `ResellerDemandsView`.
* **Critère NAV-06 (arbitrage G, non assoupli)** :
  - le bas de la première ligne du premier élément de la liste, plus 16 px, ne dépasse pas le haut de la barre basse ;
  - limite : 675 px, sauf 661 px sur les pages Revendeur à 320 px ;
  - écran de 740 px de haut, mesuré à 320, 360 et 390 px ;
  - aucune donnée ni fonction masquée pour réussir.
* **Décisions appliquées (NAV-06)** :
  - **A, compteurs en double retirés** (même nombre toujours visible dans un filtre ou un onglet) :
    - Notifications Société : 4 cartes ; la puce « Non lues » affiche désormais son nombre même à 0 ;
    - Productions : 4 cartes ;
    - Catalogue produits : « Total Références » et « Produits actifs » ;
    - Commandes Société : « Total », « À valider » et « Livrées » ; « En cours » reste, faute d'onglet équivalent ;
    - Demandes du marché : « Demandes actives ».
  - **Sens des légendes retirées conservé** (décision de la suite), sans renommer les rubriques (principe de l'ADR-055) :
    - puce « Demandes du marché » complétée par « exprimées par les revendeurs » ;
    - puce « Commandes reçues » complétée par « passées par les revendeurs ». Cette formulation reprend le sens de l'ancienne légende « Engagements fermes » (une commande, pas une demande), sans suggérer de garantie commerciale ;
    - catalogue produits : « Actifs : utilisables pour déclarer une production », sous le filtre de statut et relié au bouton « Actifs » (`aria-describedby`). Cette phrase reprend « Prêtes pour déclaration de récoltes ». Elle est conforme au code : `createProductionAction` refuse un produit inactif.
  - **B, compteurs compacts sous 640 px** (nom et valeur gardés ; présentation d'ordinateur inchangée) :
    - cartes plus basses sur le catalogue produits, les campagnes Société, les demandes du marché, les demandes et les commandes Revendeur ;
    - « En cours » des commandes Société : libellé et légende sur une ligne, marge de 10 px, hauteur de ligne de la valeur 24 px ;
    - demandes du marché : « Provinces en demande » et « Produits ciblés » avec libellé et valeur sur une ligne ;
    - commandes Revendeur : seules les légendes qui répétaient la valeur sont retirées (« n commande(s) passée(s) », « n lot(s) réceptionné(s) ») ; les deux autres restent.
  - **C, filtres** :
    - recherche et accès aux filtres sur une ligne : productions, catalogue produits (catégorie), commandes Société, demandes du marché, campagnes Revendeur ; barre de filtres sans cadre sous 640 px sur les demandes Revendeur ;
    - les critères choisis restent visibles et retirables d'un geste : nouveau composant `ui/FiltresActifs.tsx`, une puce « libellé : valeur » par critère, nom accessible « Retirer le filtre … », 44 px sous 640 px ;
    - Commandes Revendeur : pas de regroupement, il nuisait à la lisibilité à 320 px (décision de la suite).
  - **D, explications repliées placées après la liste**, contenu inchangé et toujours consultable :
    - Campagnes Société, Demandes du marché, Campagnes Revendeur, Demandes Revendeur ;
    - Commandes Revendeur, la cinquième page (« Réservation du stock et retrait par QR code »).
  - **E, bloc QR des commandes Société** (`CompanyOrderLookupWidget`) :
    - titre et bouton « Aide » sur une ligne ;
    - le bouton ouvre le texte d'aide, replié par défaut, au mot près (`aria-expanded`, `aria-controls`, 44 px sous 640 px) ;
    - scanner (bouton flottant sous 640 px, bouton intégré au-delà) et saisie du numéro inchangés.
  - **F, catalogue produits** : le titre de la carte passe avant la photo ; informations et actions inchangées.
  - **Leviers supplémentaires**, hors A à F, chiffrés d'abord par simulation dans le navigateur puis autorisés :
    - cartes de demande de Demandes du marché sans double marge intérieure : `Card padding="none"`, la marge `p-4 sm:p-5` interne seule ; la bande colorée revient au bord supérieur ;
    - Commandes Revendeur : 16 px entre les sections sous 640 px, 24 px au-delà.
* **Faux zéros des profils (Lot 7)** :
  - `dashboard/company/profile/page.tsx` et `dashboard/reseller/profile/page.tsx` transmettent `res.error ? null : (res.count ?? 0)` ;
  - 0 n'est affiché que si une lecture réussie le confirme ; les requêtes sont inchangées ;
  - `CompanyProfileView` (productions, campagnes, commandes) et `ResellerProfileView` (commandes, demandes) affichent « Indisponible » à la place du nombre ;
  - `DataUnavailableNotice` en tête de la section « Activité » : « Chiffres d'activité indisponibles » ou « Compteurs indisponibles ». Son bouton « Réessayer » relit le serveur (`router.refresh()`) sans recharger la page ni fermer la section ;
  - profil Société : le badge de l'onglet « Activité » n'apparaît que si les trois comptes sont connus ; il n'affiche plus de somme partielle.
* **Lecture de `companies` (profil Société)** :
  - une panne de lecture affiche l'écran d'erreur de l'espace Société, avec « Réessayer », comme le tableau de bord ;
  - elle n'affiche plus le faux message « Exploitation introuvable » ;
  - le message d'absence reste affiché quand aucune société n'est réellement rattachée.
* **Hooks conditionnels** :
  - `ResellerDemandsView` : les options du filtre Produit sont calculées une fois au niveau du composant (`productOptions`), au lieu de deux `useMemo` dont l'un était dans `{demands.length > 0 && …}` ; plus aucun hook n'est appelé après le `return` ;
  - `MarketDemandsAnalysisView`, trouvé pendant NAV-06 : deux `useMemo` étaient dans le panneau conditionnel des filtres. Ouvrir « Filtres » faisait tomber la page, à 390 comme à 1 280 px (sonde : 0/2 avant). Ils sont sortis du panneau (`productOptions`, `provinceOptions`) ;
  - recherche dans `src` : plus aucun hook passé en attribut JSX.
* **Non modifiés** :
  - requêtes métier, règles métier, RLS, droits, authentification, routes, actions serveur ;
  - libellés des rubriques ;
  - compteurs des gabarits Société, qui renvoient toujours 0 en cas d'échec (voir « Hors périmètre »).
* **Fichiers** : 15 modifiés, 1 créé.
  - NAV-06 et hooks :
    - `CompanyNotificationsView`, `CompanyProductionsView`, `CompanyProductsView`, `CompanyProductCard` ;
    - `CompanyCampaignsView`, `CompanyOrdersView`, `CompanyOrderLookupWidget` ;
    - `MarketDemandsAnalysisView`, `ResellerCampaignsView`, `ResellerDemandsView`, `ResellerOrdersView` ;
    - nouveau composant `ui/FiltresActifs.tsx`.
  - Lot 7 : les deux pages de profil, `CompanyProfileView`, `ResellerProfileView`.

  Sauvegardes : `D:\radiza-build-tmp\bench6b7\avant-nav06` (avant le correctif) et `avant-suite-nav06` (avant la suite).
* **Vérification (2026-11-19, copie isolée reconstruite avec le code final, base simulée, vrai serveur Next, vrai Chrome)** :
  - typecheck sans erreur ; 128/128 tests unitaires ;
  - reconstruction de la copie à parallélisme limité, autorisée (`experimental.cpus` = 1 par la variable `BANC_CPUS`, dans la configuration de la copie seulement ; garde et seuil de 1 000 Mo inchangés) : 4 builds complets, C: au plus bas à 2 553 Mo, garde jamais déclenchée ;
  - **positions réelles, avant puis après**, bas de la 1re ligne en px depuis le haut de l'écran, marge entre parenthèses (`nav06-mesure.cjs`, captures dans `bench6b7\nav06\avant` et `nav06\final`) :

    | Liste | 320 px | 360 px | 390 px |
    | :--- | :--- | :--- | :--- |
    | Catalogue produits | 1 047 (−372) → 644 (31) | 1 024 (−349) → 628 (47) | 1 007 (−332) → 608 (67) |
    | Productions | 1 006 (−331) → 632 (43) | 965 (−290) → 607 (68) | 984 (−309) → 626 (49) |
    | Campagnes Société | 751 (−76) → 621 (54) | 731 (−56) → 601 (74) | 709 (−34) → 579 (96) |
    | Commandes Société | 1 046 (−371) → 658 (17) | 1 029 (−354) → 658 (17) | 1 029 (−354) → 629 (46) |
    | Demandes du marché | 1 023 (−348) → 651 (24) | 1 003 (−328) → 632 (43) | 941 (−266) → 624 (51) |
    | Notifications Société | 829 (−154) → 535 (140) | 825 (−150) → 531 (144) | 825 (−150) → 531 (144) |
    | Campagnes Revendeur | 769 (−108) → 633 (28) | 769 (−94) → 633 (42) | 765 (−90) → 633 (42) |
    | Demandes Revendeur | 855 (−194) → 626 (35) | 746 (−71) → 590 (85) | 731 (−56) → 588 (87) |
    | Commandes Revendeur | 860 (−199) → 642 (19) | 836 (−161) → 618 (57) | 836 (−161) → 602 (73) |

    27/27 conformes, marge la plus faible 17 px (Commandes Société, 320 et 360 px). Étapes : 21/27 après les arbitrages A à F, 24/27 après les compléments B, 27/27 après les deux leviers supplémentaires ;
  - simulation des leviers supplémentaires avant décision (`nav06-leviers.cjs`, présentée comme simulation) : 24, 43 et 51 px projetés pour Demandes du marché, 19 px pour Commandes Revendeur à 320 px. Les mesures réelles sont identiques ;
  - **banc 6B v5** (`e2e6b.cjs`, contrôle NAV-06 durci à 320, 360 et 390 px, v4 conservée) : 959/959, dont NAV-06 30/30 (9 listes et notifications Revendeur) ;
  - **sonde « suite »** (`sonde-suite.cjs`) : 69/69 :
    - bouton Aide 20/20 à 320, 390 et 1 280 px : aide repliée au départ, ouverte au toucher ou au clic avec le texte d'origine au mot près, 44 px sous 640 px, scanner toujours ouvert par « Scanner un QR », recherche par numéro qui obtient une réponse du serveur (la base simulée répond « numéro non valide »), second appui qui replie ;
    - légendes 12/12 ;
    - profil Société 10/10 : nombres réels et badge 23, panne des commandes, des campagnes ou des trois comptes avec « Indisponible » et sans badge, « Réessayer » pendant la panne (rien ne devient 0) puis après rétablissement (relecture sans rechargement, onglet conservé), zéro réel affiché 0 ;
    - lecture de `companies` 6/6 : écran d'erreur, « Réessayer » qui affiche ensuite le profil, témoin sans société qui garde « Exploitation introuvable » ;
    - profil Revendeur 7/7 ;
    - « Mes demandes » 14/14 à 390 et 1 280 px : liste vide, puis non vide, puis vide, puis non vide, sans rechargement complet (relecture du serveur par le routeur, même mécanisme que `router.refresh()`), filtre Produit utilisable, aucune erreur de hooks ;
  - **sonde des filtres de Demandes du marché** : 2/2, panneau ouvert à 390 et 1 280 px avec ses deux listes, sans panne ;
  - **banc 7 v4** : 393/393, dont indisponibilité 85/85 ;
  - sondes du Lot 7 45/45 et 45/45 ; relevé 37/37 ;
  - **rejeux** :
    - 6A-1 serveur : original 169/183, mêmes 14 échecs qu'au contrôle final n° 2 ; copie adaptée 184/184 ;
    - 6A-1 composants : original 448 + 5 échecs attendus ; copie adaptée 642/642 ;
    - 3A : copie du 5B 95/100, comme la référence ; copie adaptée 100/100 ;
    - 5B 232/232 ; 5A adapté 198/198 ; 2D 270/270 ; P 126/126.
* **Défauts des outils corrigés**, sans changer d'exigence (versions précédentes conservées) :
  - banc 7 v3 (`e2e7-v3.cjs`) : 354/374. Ses 20 échecs se répartissent ainsi :
    - 11 viennent du décalage de jour des dates de la base simulée, datées depuis le démarrage du serveur (« 3 mai 2026 » devenu « 4 mai 2026 » en soirée) ;
    - 9 viennent des changements autorisés : faux 0 et sommes partielles « 17 », « 18 », « 11 » disparus, écran d'erreur à la place d'« Exploitation introuvable ».
  - Corrections de la v4 :
    - le jour seul est masqué sur ces dates ;
    - les pertes autorisées sont admises par scénario (`pertes-admises-7-faux-zeros.json`, chaque entrée justifiée et réellement constatée) ;
    - nouveaux contrôles positifs : « Indisponible » et l'avis présents, aucun « Indisponible » quand les comptes sont lus.
  - Sonde des filtres v1 (`sonde-filtres-demandes-v1.cjs`) : elle cherchait « Province de livraison » sans tenir compte des capitales CSS. La v2 lit le libellé sans casse, et exige en plus le panneau visible, `aria-expanded` et les deux listes.
* **Non vérifié** :
  - build officiel (`next build` dans le dossier du projet) non lancé à la fin de la suite. C: n'avait plus que 2 282 Mo libres, alors que ce build en a consommé jusqu'à 3 Go auparavant. Son parallélisme ne peut pas être limité sans modifier la configuration du projet. Un arrêt par la garde aurait laissé le `.next` du projet incomplet. Le code compile en build de production dans la copie isolée (mêmes sources, 4 builds complets), et le typecheck du projet est sans erreur. **Levé le 2026-11-20** : build officiel exécuté et réussi dans une copie vérifiée du projet (complément ci-dessous) ;
  - la panne de `ResellerDemandsView` d'avant la correction n'a pas été reproduite sur un build. Elle est déduite de la règle des hooks ; seul le comportement corrigé est vérifié ;
  - vraie base et volumes réels : des noms plus longs peuvent changer les marges, la plus faible étant de 17 px ;
  - téléphone réel, Safari et iPhone, polices des appareils, lecteur d'écran.
* **Hors périmètre, constaté, non modifié** :
  - le gabarit Société affiche toujours 0 en cas d'échec pour les commandes en attente et les notifications non lues (`getCompanyPendingOrdersCount`, `getUnreadNotificationCount`) ;
  - la description de « Commandes reçues » dit « Suivez les engagements fermes de vos revendeurs » (exception « engagement ferme » conservée au Lot 6A-2) ;
  - le bouton flottant « Scanner un QR » recouvre le côté droit de la première commande entre 320 et 390 px ; la première ligne reste visible.
* **Complément du 2026-11-20 (build officiel)** : sur autorisation du porteur du projet, le build officiel a été exécuté dans une copie indépendante du projet, sans toucher au dossier d'origine.
  - Copie : `D:\radiza-build-officiel\Marché agricole`, faite par robocopy le 2026-11-20 (15:26 à 15:27) en excluant seulement `.git`, `.next` et `mobile`, désignés par leur chemin complet ; 17 202 fichiers et 1 413 dossiers (411 Mo), `node_modules` et `.env.local` compris.
  - Intégrité : empreintes SHA-256 de la copie identiques à celles de l'original (18 615 entrées) ; original identique avant et après la copie ; `node_modules` conforme à `package-lock.json` (183 paquets du verrou à la bonne version, 18 dépendances directes présentes ; seuls 32 paquets optionnels destinés à d'autres plateformes sont absents).
  - Exécution : `npm run build` une seule fois par essai, script officiel inchangé (`node --max-old-space-size=4096 ./node_modules/next/dist/bin/next build`), Node v25.2.1, Next.js 15.5.28, sous un script de surveillance des ressources (arrêt si C: passe sous 1 000 Mo, la marge mémoire sous 1 000 Mo ou D: sous 2 000 Mo). Variables limitées au processus : TEMP/TMP et cache npm sur D:, `NEXT_TELEMETRY_DISABLED=1`, `npm_config_update_notifier=false` ; `NODE_COMPILE_CACHE` non défini.
  - Premier essai (15:59) arrêté par la surveillance au bout de 16 s, la marge mémoire étant tombée à 940 Mo, avant toute compilation. Second essai (16:18), après fermeture d'applications (marge 3 078 Mo) : **réussi** en 147 s. Compilation en 55 s, types valides, **15/15 pages statiques** générées, **53 routes** (10 statiques, 43 dynamiques), **BUILD_ID présent**, **aucune erreur ni avertissement**. Pendant ce build, la marge mémoire est descendue au plus bas à 1 892 Mo et C: est resté stable (3 934 Mo).
  - Projet original non modifié par le build : aucune écriture dans son dossier, et le `.next` de la copie n'y a pas été recopié. Aucune opération Git, Supabase ou Vercel ; aucun déploiement.
  - Limites : ESLint n'est pas configuré, seuls les types sont contrôlés ; le build de Vercel (version de Node et variables propres) n'est pas reproduit ; un build ne vérifie pas le comportement à l'exécution.
  - Constat hors périmètre, non corrigé : aucun middleware n'est compilé (`.next/server/middleware-manifest.json` vide, pas de ligne « Middleware » dans la sortie). `middleware.ts` est à la racine du projet, alors que Next.js le cherche dans le dossier parent de `src/app`, donc dans `src/`. Diagnostic en lecture seule remis le 2026-11-20.
* **Complément du 2026-11-20 (finitions UX, ADR-068)** : deux des trois points « Hors périmètre » sont traités et vérifiés par l'ADR-068, en attente de validation. Les pastilles des gabarits Société et Revendeur affichent un état neutre « Indisponible » en cas de panne, jamais 0. Le bouton flottant du scanner passe à 48 px (option B, l'option A ne gardant pas la marge NAV-06 à 320 px) ; il couvre encore la moitié droite de la pastille de statut de la première commande au premier écran. Le libellé « engagements fermes » reste hors périmètre. Rejoués après ces finitions : NAV-06 27/27, positions identiques ; banc 6B v5 959/959 ; sonde « suite » 69/69 ; banc 7 v4 393/393. Le présent ADR n'est pas réécrit.

### ADR-067 : Lancement de Radiza Mobile — Expo, React Native et TypeScript (Orientation Remplaçant FUT-10) et Décisions Préparatoires D-M1 à D-M8
* **Date** : 2026-11-20 (décisions du porteur du projet sur le rapport du 2026-11-19) | **Statut** : Décidé le 2026-11-20 ; socle vérifié et **validé par le porteur du projet le 2026-11-23** (ADR-072) — 46 fichiers de `mobile/` inclus dans le commit `c0b4889` poussé par le porteur du projet le 2026-11-20 à 00:59 ; ajouts postérieurs non commités ; aucun déploiement lancé par l'agent
* **Contexte** :
  - FUT-10 (§19) reportait une application mobile **Flutter**, au motif que le Web responsive couvrait les besoins initiaux. `AGENTS.md` §3.5 interdisait de l'anticiper.
  - Le 2026-11-19, le porteur du projet a lancé Radiza Mobile. Lot 0 (cartographie des API, lecture seule), puis étapes A (mémoire et cartographie du Web) et B (environnement) : `docs/mobile-development-guide.md`.
  - Rapport du 2026-11-19 : deux blocages techniques (Node 25.2.1 exclu par `expo@58` et `react-native@0.88` ; `tsconfig.json` racine qui inclut tout `**/*.ts(x)`) et deux contradictions avec la mémoire (FUT-10, Règle 2).
* **Décisions** :
  - **D-M4 — Technologie (approuvée)** : Radiza Mobile est développée avec **Expo, React Native et TypeScript**, dans `mobile/`, projet indépendant du Web. FUT-10 n'est ni supprimée ni réécrite : elle reste la trace de l'orientation initiale, que la présente décision remplace.
  - **Périmètre** : espaces Société et Revendeur ; l'administration reste exclusivement sur le Web.
  - **D-M3 — Données fictives (refusée)** : la Règle 2 d'`AGENTS.md` s'applique au mobile sans dérogation. Aucun compte, production, commande ni autre jeu de données fictives dans le code client. Interfaces, composants, formulaires, états de chargement, états vides et navigation sont construits sans données fictives.
  - **Données réelles** : la connexion aux vrais comptes et aux données existantes n'intervient qu'après la validation de la sécurité Supabase par le porteur du projet. D'ici là, aucune requête vers Supabase, Vercel ou la production.
  - **D-M1 — Node.js (approuvée)** : Node.js 24 LTS en version portable sur D:, exclusivement pour le projet mobile. L'installation Node.js du Web (v25.2.1) n'est pas modifiée.
  - **D-M2 — `tsconfig.json` racine (approuvée sous condition)** : modification minimale excluant `mobile/` de la vérification TypeScript du Web, après vérification de ses conséquences et de l'absence de problème masqué ; aucune autre configuration modifiée.
  - **D-M5 — Cache npm (approuvée)** : hors de C: pour les installations du mobile.
  - **D-M6 — Dépendances (approuvée sous contrôle)** : seulement celles nécessaires à l'architecture retenue, compatibles avec les versions d'Expo et de React Native retenues ; pas d'installation superflue.
  - **D-M7 — Appareil de test (approuvée)** : un téléphone Android réel avec Expo Go, dont la version doit correspondre au SDK choisi.
  - **D-M8 — Priorité des écrans (approuvée)** : écrans prioritaires du guide (§3), en respectant les parcours existants du Web, après le rapport sur le socle.
* **Règles complémentaires** : consulter la mémoire avant chaque intervention ; documenter les décisions dans les ADR et documents concernés ; ne pas modifier les règles métier sans validation ; ne toucher ni à Supabase, ni aux migrations SQL, ni à Vercel, ni aux données de production ; aucun commit, push ou déploiement ; en cas de blocage technique, s'arrêter et l'expliquer plutôt que contourner une règle.
* **Conséquences** :
  - `PROJECT_CONTEXT.md` §9 (ligne « Application Mobile Flutter ») et `AGENTS.md` §3.5 restent inchangés ; pour le mobile, cet ADR fait foi.
  - Le mobile ne recopie pas les règles métier : ses écrans afficheront les valeurs calculées par le serveur (statut effectif, disponible, éligibilité, totaux par devise).
  - Tant que les données réelles ne sont pas branchées, chaque service mobile répond « non connecté » et l'écran l'indique ; il n'affiche jamais de liste vide à la place d'une donnée non lue (ADR-049, ADR-054).
* **Mise en œuvre (2026-11-20 — en attente de validation ; part commitée : voir le statut)** :
  - **Environnement** : Node.js 24.22.3 LTS portable dans `D:\radiza-mobile-env` (archive officielle contrôlée par SHA-256), cache npm et dossier temporaire sur D:, scripts d'activation valables pour une fenêtre. Node.js du Web (v25.2.1), PATH système et configuration npm globale inchangés.
  - **Web** : seule modification, `"exclude": ["node_modules", "mobile"]` dans `tsconfig.json`.
  - **Socle `mobile/`** : créé à la main depuis le gabarit officiel `expo-template-blank-typescript` 58.0.35, sans `create-expo-app` (qui lance `git init` et un commit). Expo SDK 58.0.26, React Native 0.88.1, React 19.3.0, Expo Router 58.0.32, TypeScript 6.0.3. Dépendances et raisons : guide §5.7 ; `react-dom` fixé à 19.3.0 (version du SDK) pour lever un conflit qui faisait échouer `npm ci`.
  - **Contenu** : aiguillage à l'ouverture (session, rôle, onboarding ; administration renvoyée au Web) ; écran de connexion aux textes du Web (Google reporté) ; onglets Société et Revendeur aux libellés et icônes du Web ; menu « Plus » avec déconnexion confirmée ; rubriques « Écran en préparation » sans aucune donnée ; thème forest/earth ; composants de base (texte, bouton, champ, squelette, avis d'état, état vide, écran, logo) ; contrat `Result`, `AuthService` et implémentation `unconnected` (aucune donnée, aucun accès réseau).
  - **Contrôles** (guide §7.1) : Web : liste des fichiers vérifiés par TypeScript identique hors `.next/types/`, sans aucun fichier de `mobile/` ; typecheck sans erreur ; 128/128 tests unitaires ; **build non exécuté**, C: n'ayant que 2,1 Go libres pour 2,5 à 3 Go nécessaires. Mobile : `tsc` sans erreur ; `expo install --check` à jour ; export Android réussi avec `--max-workers 1`.
  - **Expo Go** : le SDK 58 correspond à Expo Go Android 58.0.5 ; version installée sur le téléphone de test à relever.
  - **Incident Git** (opérations hors mission ; guide §7.2, corrigé le 2026-11-20 après une enquête en lecture seule) : commit `c0b4889` à 00:58:04 et push à 00:59:22 sur `preparation/deploiement-v1` ; checkout vers `main` à 01:22:24 et pull à 01:22:30 ; indexation de `mobile/node_modules` entre 01:22 et 01:35 ; reset à 01:35:54, qui a vidé `mobile/node_modules` (déduit par recoupement) ; retour sur la branche à 02:04:12–13, avec réécriture des fichiers en CRLF (`core.autocrlf=true`). Aucun stash ni rebase ; aucune perte de contenu des fichiers suivis identifiée ; origine exacte de l'indexation et du reset inconnue. L'hypothèse initiale de l'agent (`git stash -u` puis `pop`) était fausse. `mobile/node_modules` réinstallé par l'agent.

### ADR-068 : Finitions UX — Pastilles de Navigation sans Faux Zéro et Bouton Scanner QR de 48 px (Option B)
* **Date** : 2026-11-20 | **Statut** : Terminé techniquement et vérifié localement le 2026-11-20, en attente de validation — implémentation locale, non commitée, aucun déploiement. Build officiel non relancé, sur consigne du porteur du projet. Autorisation du porteur du projet du 2026-11-20 (mission « finitions UX Radiza — compteurs et scanner QR »).
* **Contexte** : deux anomalies relevées hors périmètre par l'ADR-066 et par la consolidation du 2026-11-20 :
  - les pastilles de l'espace Société (commandes en attente, notifications non lues) et de l'espace Revendeur (notifications non lues) disparaissaient en cas de panne de lecture, comme pour un vrai zéro : `getUnreadNotificationCount` (`src/lib/queries/notifications.ts`) et `getCompanyPendingOrdersCount` (`src/lib/queries/orders.ts`) renvoyaient 0 sur erreur ;
  - sous 640 px, le bouton flottant « Scanner un QR » (`CompanyOrderLookupWidget`, 141 × 42 px, seul accès au scanner sur téléphone) recouvrait le côté droit de la première commande entre 320 et 390 px.
* **Consignes de la mission** : afficher un état neutre « Indisponible » au lieu de 0 ; garder le vrai zéro quand la lecture réussit ; garder les mécanismes de nouvelle tentative et les protections ; pour le scanner, option A privilégiée (bouton compact « Scanner » à côté de « Aide » dans le bloc QR, bouton flottant supprimé), option B (bouton flottant de 48 px avec nom accessible) si A ne garde pas la marge de 16 px au-dessus de la barre basse et la lisibilité à 320, 360 et 390 px. Middleware, règles métier, libellé « engagements fermes » et Lots 4B et 8 hors périmètre.
* **Pastilles sans faux zéro** :
  - les deux lectures renvoient `null` en cas d'erreur et `count ?? 0` sinon, comme les profils (ADR-066). Requêtes inchangées ; leurs seuls appelants sont les gabarits `dashboard/company/layout.tsx` et `dashboard/reseller/layout.tsx`, eux-mêmes inchangés. Sans société rattachée, le compte des commandes en attente reste 0, comme avant ;
  - le type `number | null` traverse `CompanyDashboardLayout` et `ResellerDashboardLayout` jusqu'aux six composants de navigation : en-têtes (cloche), menus latéraux, barres basses (onglet Commandes Société, bouton « Plus ») et tiroirs « Plus » ;
  - nouveau composant `ui/CompteurIndisponible.tsx`, gris neutre, ni alerte ni couleur de compteur :
    - forme « texte » : « Indisponible », dans les menus latéraux et les tiroirs « Plus » ;
    - forme « pastille » : « ? » sur la cloche, l'onglet Commandes et le bouton « Plus », où le mot ne tient pas (pastille de 18 px). Le point d'interrogation dit « nombre inconnu », là où un tiret pourrait se lire comme zéro ;
    - sens complet pour les lecteurs d'écran (`sr-only`) et au survol (`title`), par exemple « Nombre de notifications non lues indisponible » ;
  - noms accessibles en cas de panne : cloche « Voir les notifications, nombre de non lues indisponible » ; bouton « Plus » « Plus d'options de navigation, nombre de notifications non lues indisponible ». Ils sont inchangés quand la lecture réussit ;
  - vrai zéro : lecture réussie à 0, aucune pastille, comme avant ;
  - nouvelle tentative : aucun mécanisme ajouté ni retiré. Le « Réessayer » des écrans d'erreur et des avis d'indisponibilité (`router.refresh()`) relit aussi le gabarit, donc les pastilles.
* **Scanner QR — option A simulée puis écartée** (`fin-sim-scanner.cjs` : DOM modifié dans le navigateur seulement, page Commandes Société, écran de 740 px de haut ; marge de la première ligne de la première commande au-dessus de la barre basse, 16 px exigés) :

  | Variante | 320 px | 360 px | 390 px |
  | :--- | :--- | :--- | :--- |
  | Avant (bouton flottant large) | 17 | 17 | 46 |
  | A1 : « Scanner » (icône et texte) à côté de « Aide » | −40 | −20 | 17 |
  | A2 : boutons sur une ligne propre sous le titre | −10 | −10 | −10 |
  | A3 : icône seule de 44 px à côté de « Aide » | −20 | 17 | 17 |

  À 320 px, même l'icône seule réduit le titre « Retrouver une commande reçue » à 111 px de large : titre et sur-titre passent sur 3 lignes (le titre sur 4 avec le texte « Scanner »), le bloc QR grandit de 37 px (icône seule) ou de 57 px (icône et texte) et la première commande passe sous la limite. L'option A ne garde ni la marge ni la lisibilité du titre ; l'option B s'applique.
* **Scanner QR — option B appliquée** (`CompanyOrderLookupWidget`) :
  - bouton rond de 48 × 48 px, icône seule (caméra de 20 px), nom accessible inchangé « Scanner un QR code » (les bancs 5A, 5B et « suite » le désignent par ce nom) ;
  - 16 px du bord droit et 16 px au-dessus de la barre basse : `bottom: calc(5rem + 1px + env(safe-area-inset-bottom))`, la barre faisant 4 rem plus 1 px de bordure plus la zone sûre ; il était à 3 px de la barre ;
  - toujours rendu dans `document.body`, sous les fenêtres (`z-30`), masqué pendant le scan ; anneau de focus clavier de 4 px (`focus-visible`) ; effet d'appui coupé si l'utilisateur limite les animations ;
  - inchangés : bouton intégré « Scanner un QR » dès 640 px, bouton « Aide » et texte d'aide, saisie du numéro, fenêtres du scanner et de confirmation de livraison ;
  - `CompanyOrdersView` : 24 px de marge basse sous 640 px (`max-sm:pb-6`). Relevé de 13 px, le bouton aurait sinon recouvert de 17 px le pied de la dernière commande en fin de liste.
* **Recouvrement restant au premier écran** (simulation `fin-sim-scanner-b.cjs`, confirmé par la sonde) : à 320, 360 et 390 px, le bouton de 48 px recouvre encore la moitié droite de la pastille de statut de la première commande (« En attente »). L'ancien bouton de 141 px recouvrait toute la partie droite de la carte. Le numéro de commande reste dégagé. Aucune position du bouton n'évite cette pastille, placée au bord droit de la carte, sans qu'il recouvre un autre contenu. Ce recouvrement disparaît dès que la liste défile.
* **Fichiers** : 12 modifiés, 1 créé.
  - lectures : `src/lib/queries/notifications.ts`, `src/lib/queries/orders.ts` ;
  - Société : `CompanyDashboardLayout`, `CompanyHeader`, `CompanySidebar`, `CompanyBottomNav` ;
  - Revendeur : `ResellerDashboardLayout`, `ResellerHeader`, `ResellerSidebar`, `ResellerBottomNav` ;
  - scanner : `CompanyOrderLookupWidget`, `CompanyOrdersView` ;
  - créé : `src/components/ui/CompteurIndisponible.tsx`.

  Fins de ligne CRLF conservées. Sauvegardes : `D:\radiza-build-tmp\bench6b7\finitions\avant-finitions`.
* **Vérification (2026-11-20, copie isolée `bench2b-next` reconstruite avec ces sources, base simulée, vrai serveur Next, vrai Chrome)** :
  - typecheck sans erreur ; 128/128 tests unitaires ;
  - sources : à fins de ligne près, `src` ne diffère de l'instantané validé de 15:26 (copie du build officiel, lue sans modification) que par les 13 fichiers de la mission. La synchronisation de la copie de banc a recopié 239 fichiers : les autres ne diffèrent que par leurs fins de ligne (réécriture CRLF de l'incident Git du 2026-11-20). Copie reconstruite à parallélisme limité (`BANC_CPUS=1`) : build complet, 16/16 pages, C: au plus bas à 2 502 Mo, garde jamais déclenchée ;
  - **sonde de la mission** (`fin-sonde.cjs`) : 282/282 :
    - compteurs 227/227 : Société (lecture réussie, 3 commandes en attente et 3 non lues ; panne des notifications, des commandes, des deux ; vrai zéro) et Revendeur (lecture réussie, panne, vrai zéro), à 1 280, 390, 360 et 320 px. Contrôles : cloche, menu latéral, onglet Commandes, bouton et tiroir « Plus », noms accessibles, jamais de « 0 », pastille entière dans l'écran, aucun débordement horizontal. La panne d'un compteur laisse l'autre intact ;
    - relance 12/12 : panne sur Notifications Société, Commandes Société et Notifications Revendeur à 390 px. Pastille neutre pendant la panne et « Réessayer » présent ; après rétablissement, « Réessayer » rend le vrai nombre (3), sans rechargement complet ;
    - scanner 43/43. À 320, 360 et 390 px : 48 × 48 px, 16 px du bord droit et de la barre basse, icône seule (plus de bouton large), nom accessible « Scanner un QR code » et rôle bouton, numéro de la première commande dégagé, ouverture au toucher, bouton masqué pendant le scan puis rétabli, focus clavier visible, Entrée ouvre le scanner, fin de liste sans action ni texte sous le bouton, aucun débordement. À 640 et 1 280 px : pas de bouton flottant, le bouton intégré « Scanner un QR » ouvre le scanner ;
    - défaut d'outil corrigé, exigence inchangée (v1 conservée : `fin-sonde-v1.cjs`, 280/282) : l'état de repos de l'anneau de focus était lu juste après `blur()`, pendant la transition. La v2 le lit avant le focus, après stabilisation ;
  - **NAV-06** (`nav06-mesure.cjs`) : 27/27, marge la plus faible 17 px ; les 27 positions sont identiques au pixel près à celles du 2026-11-19 ;
  - **banc 6B v5** 959/959 ; **sonde « suite »** 69/69 (bouton Aide et scanner 20/20) ; **banc 7 v4** 393/393 (indisponibilité 85/85). Résultats identiques aux références du 2026-11-19 ;
  - non relancés, car ils ne passent pas par ces changements : bancs 5A (scanner ouvert à 1 366 px, par le bouton intégré inchangé), 5B, 2D, P, 3A et 6A-1.
  - Outils et preuves dans `D:\radiza-build-tmp\bench6b7` : `fin-sim-scanner.cjs`, `fin-sim-scanner-b.cjs` (captures `finitions\sim-b`), `fin-sonde.cjs`, `finitions\run-rejeux.sh`, journaux et rapports dans `finitions`, mesures `nav06\mesures-finitions.json` et captures `nav06\finitions`.
* **Non vérifié** :
  - vraie base et compte réel (aucun compte de test) ; panne réelle de Supabase ;
  - téléphone réel, Safari et iPhone (zone sûre réelle), lecteur d'écran réel ;
  - compréhension du « ? » par les utilisateurs ;
  - build officiel du projet, non relancé sur consigne.
* **Points en attente** :
  - recouvrement restant de la pastille de statut de la première commande au premier écran : à accepter ou à arbitrer ;
  - hors périmètre, inchangés : « engagements fermes » (exception du Lot 6A-2), middleware non compilé (diagnostic du 2026-11-20), Lots 4B et 8.
* **Complément du 2026-11-20 (troisième emplacement, ADR-069)** : à la demande du porteur du projet, le bouton flottant de 48 px est remplacé par un bouton « Scanner » placé dans la ligne du titre de la page, sous 640 px. La marge basse `max-sm:pb-6`, ajoutée pour le bouton flottant, est retirée. Le recouvrement de la pastille de statut est donc levé : plus aucun élément n'est recouvert (vérifié en haut, au milieu et en bas de la page). La partie « pastilles sans faux zéro » du présent ADR est inchangée. Le présent ADR n'est pas réécrit.

### ADR-069 : Troisième Emplacement du Bouton Scanner — Ligne du Titre de la Page Commandes Société (Remplace le Bouton Flottant de l'ADR-068)
* **Date** : 2026-11-20 | **Statut** : Terminé techniquement et vérifié localement le 2026-11-20, en attente de validation — implémentation locale, non commitée, aucun déploiement, build officiel non relancé (consigne). Mission du porteur du projet du 2026-11-20 : « solution A, rechercher un troisième emplacement pour le bouton Scanner, sans masquer aucune information et en préservant les marges de navigation ».
* **Contexte** : le bouton flottant de 48 px de l'ADR-068 (option B) couvrait encore la moitié droite de la pastille de statut « En attente » de la première commande au premier écran, à 320, 360 et 390 px.
* **Exigences** : bouton visible, identifiable et facile d'accès ; aucun texte, badge, bouton, montant ou statut masqué ; marges de navigation conservées (NAV-06 : 17 px à 320 et 360 px pour 16 exigés, donc aucune hauteur ajoutée au-dessus de la première commande) ; défilement et commandes non gênés ; identité visuelle de Radiza ; cibles de 44 px sous 640 px (D9, ADR-063) ; comportement du scanner inchangé.
* **Emplacements étudiés** (simulation `fin-sim-emplacements.cjs` : DOM modifié dans le navigateur seulement, bouton flottant retiré, mêmes mesures à 320, 360 et 390 px) :

  | Emplacement | Marge NAV-06 | Conséquence | Décision |
  | :--- | :--- | :--- | :--- |
  | C1 : en-tête collant, à côté de la cloche | inchangée | nom de la société 48 px plus tronqué | écarté |
  | C2 : ligne de saisie du bloc QR, à côté de « Rechercher » | inchangée | indication « N° de commande (ex: CMD-...) » plus tronquée à 320 et 360 px, tronquée à 390 px alors qu'elle est entière aujourd'hui (même en libérant la réserve du bouton « × ») | écarté |
  | C3 : ligne du titre de la page, à côté de « Commandes reçues » | inchangée | aucun texte recouvert ni tronqué, aucune zone tactile chevauchée, ligne de même hauteur | **retenu** |
  | C4 : barre recherche + Filtres de la liste | inchangée | indication de la recherche réduite de 67 à 15 px visibles à 320 px ; zone consacrée au filtrage de la liste | écarté |

  Les options de l'ADR-068 restent écartées : bouton « Scanner » à côté de « Aide » (marge de −40 à −10 px à 320 px) et bouton flottant (recouvrement du statut).
* **Décision appliquée (C3)** :
  - sous 640 px, le bouton « Scanner » est dans la ligne du titre de la page (`PageHeader`), à droite de « Commandes reçues ». Cette zone porte les actions de la page ; le bouton est visible dès l'ouverture, au-dessus du bloc QR ;
  - pastille émeraude de 26 px de haut (icône caméra et texte « Scanner »), aux couleurs du bouton intégré du bloc QR (émeraude 400, texte forêt 950). Sa zone tactile de 44 px tient dans la hauteur de la ligne du titre grâce à des marges négatives, comme les liens du fil d'Ariane (ADR-063) : la ligne garde la hauteur du titre (28 px) ;
  - nom accessible inchangé, « Scanner un QR code », qui commence par le texte visible ; anneau de focus clavier sur la pastille ; effet d'appui coupé si l'utilisateur limite les animations ;
  - mise en œuvre : `CompanyOrdersView` place un emplacement vide (`span` en `display: contents`, identifiant `emplacement-scanner-mobile`) dans le badge du `PageHeader`. `CompanyOrderLookupWidget` y rend son bouton par un portail : état, fenêtre du scanner, saisie du numéro et confirmation de livraison inchangés ;
  - le bouton reste en place pendant le scan, au lieu d'être retiré comme le bouton flottant : à la fermeture, le focus lui revient ;
  - bouton flottant supprimé, ainsi que la marge basse `max-sm:pb-6` ajoutée pour lui dans `CompanyOrdersView` (ADR-068) ; à partir de 640 px, rien ne change : le bouton intégré « Scanner un QR » du bloc QR reste seul.
* **Conséquences** :
  - le bouton défile avec la page : en bas de liste, il faut remonter en haut de page, comme pour la saisie du numéro du bloc QR ;
  - à 320 px, la ligne du titre garde 20 px de réserve (60 px à 360 px, 90 px à 390 px). Une police d'appareil plus large d'environ 10 % ferait passer la pastille à la ligne : la ligne grandirait et la marge NAV-06 de 17 px serait perdue. À vérifier sur appareil réel.
* **Fichiers** : 2 modifiés, `src/components/orders/CompanyOrderLookupWidget.tsx` et `src/components/orders/CompanyOrdersView.tsx`. Fins de ligne CRLF conservées. Sauvegardes : `D:\radiza-build-tmp\bench6b7\finitions\avant-emplacement3`.
* **Vérification (2026-11-20, copie de banc reconstruite, 2 fichiers synchronisés, base simulée, vrai serveur Next, vrai Chrome)** :
  - typecheck sans erreur ; 128/128 tests unitaires ;
  - **sonde de l'emplacement** (`fin-sonde-emp3.cjs` v2) : 52/52. Contrôles à 320, 360 et 390 px :
    - bouton dans la ligne du titre, non flottant, plus aucun bouton flottant ; texte « Scanner », zone tactile d'au moins 44 × 44 px ; ligne de la hauteur du titre ; nom accessible et rôle ;
    - marge NAV-06 inchangée (17, 17 et 46 px) ;
    - aucun texte ni contrôle recouvert, en haut, au milieu et en bas de la page : chaque texte et chaque contrôle visibles sont l'élément touché en leur centre (`elementFromPoint`) ;
    - pastille « En attente » de la première commande au premier plan en ses 4 coins et en son centre ;
    - « Détail » de la première commande au premier plan, qui ouvre le détail au toucher ;
    - scanner ouvert au toucher et par Entrée, focus clavier visible, focus rendu au bouton à la fermeture, aucun débordement ;
    - à 640 et 1 280 px : bouton de la ligne du titre masqué, bouton intégré visible, qui ouvre le scanner ;
  - défauts de la v1 de la sonde (`fin-sonde-emp3-v1.cjs`, 40/52), corrigés sans changer d'exigence :
    - deux conteneurs de toasts fixes, vides, transparents et sans interaction (`pointer-events: none`), étaient comptés comme éléments fixes. La v2 ne retient que les éléments qui peignent quelque chose sur le contenu ;
    - l'état de repos de l'anneau était lu alors que le focus venait de revenir sur le bouton. La v2 le lit bouton défocalisé ;
  - **NAV-06** : 27/27, marge la plus faible 17 px, les 27 positions identiques au pixel près à la référence du 2026-11-19 ;
  - **banc 6B v5** : 959/959 ;
  - **sonde « suite »** : d'origine 67/69, copie adaptée 69/69. Les 2 écarts de l'originale, à 320 et 390 px, viennent du seul contrôle qui exige un bouton fixe sous 640 px : le scanner et la saisie y restent accessibles. La copie adaptée (`sonde-suite-emp3.cjs`) n'attend plus de bouton fixe, à aucune largeur.
* **Non vérifié** : téléphone réel et polices des appareils (réserve de 20 px à 320 px), Safari et iPhone, lecteur d'écran réel, vraie base.
* **Complément du 2026-11-20 (bande basse, ADR-070)** : vérifié sur le téléphone du porteur du projet, ce bouton disparaît quand la ligne du titre sort de l'écran pendant le défilement. Il reste en place au premier écran ; dès qu'il n'est plus entièrement visible, une bande « Scanner » fixe ancrée au-dessus de la barre basse prend le relais (option D1, ADR-070).

### ADR-070 : Bande « Scanner » Ancrée au-dessus de la Barre de Navigation Basse — Page Commandes Société, sous 640 px (Option D1, Complète l'ADR-069)
* **Date** : 2026-11-20 | **Statut** : Terminé techniquement et vérifié localement le 2026-11-20, en attente de validation — implémentation locale, non commitée, aucun déploiement, build officiel non relancé (consigne). Option D1 choisie par le porteur du projet le 2026-11-20 après l'étude ci-dessous.
* **Contexte** : sur le téléphone du porteur du projet, le bouton « Scanner » de la ligne du titre (ADR-069) disparaît dès que cette ligne sort de l'écran. Demande : un bouton fixe à l'écran, entièrement visible au repos, légèrement atténué pendant un défilement vers le bas sans disparaître brutalement, de retour progressivement à l'arrêt, visible immédiatement vers le haut, accessible au toucher et au clavier ; aucun chevauchement des commandes, statuts, informations ou contrôles ; marges de navigation, barre basse et zones de sécurité respectées ; scanner inchangé ; identité Radiza ; performances préservées sur petits téléphones.
* **Étude préalable, sans modification du code** (`fin-sim-fixe.cjs`, 34/34 : 12 commandes, défilement complet par pas de 4 px, chaque position comptée comme un arrêt possible, chevauchement compté au-delà de 2 px de profondeur, forme réelle du bouton, recouvrements confirmés dans la page par `elementFromPoint`) :

  | Bouton fixe flottant | Positions sans chevauchement | Statut recouvert | « Détail » sous la zone tactile |
  | :--- | :--- | :--- | :--- |
  | rond de 48 px en bas à droite (ADR-068) | 23 à 35 % | 13 à 14 % | 19 à 20 % |
  | pastille « Scanner » en bas à droite | 38 à 40 % | 8 à 8,5 % | 18 à 19 % |
  | rond au bord droit, à mi-hauteur | 32 à 37 % | 11 à 12 % | 21 à 22 % |
  | pastille centrée en bas | 26 à 32 % | ≈ 0 % (n° de commande 8 %) | 9 à 10 % |

  Raison géométrique : sous 640 px, les cartes occupent toute la largeur (14 px de marge latérale, 16 px entre deux cartes) ; aucun espace libre n'accueille une cible de 44 px. Un bouton atténué pendant le défilement redevient entièrement visible à l'arrêt, là où il se trouve. Alternatives présentées : D1 (bande posée sur la barre basse, recommandée), D2 (bande sous l'en-tête avec titre compact), bouton flottant malgré les chevauchements (déconseillé).
* **Décision appliquée (D1)** :
  - **bande** opaque (blanche, bordure et ombre légères vers le haut), pleine largeur, de 56 px, collée à la barre basse : son bas suit exactement le calcul de la barre (`4rem` + bordure de 1 px + `env(safe-area-inset-bottom)`) ; placée sous la barre (z 35 contre 40) et sous les fenêtres (z 50) ;
  - **apparition** : dès que le bouton de la ligne du titre n'est plus entièrement visible sous l'en-tête collant (`IntersectionObserver`), la bande glisse depuis l'arrière de la barre (200 ms) ; elle se retire quand le titre revient. Absente au premier écran (marges NAV-06 inchangées) et à partir de 640 px (le bouton intégré au bloc QR reste seul) ;
  - **bouton** « Scanner un QR » à droite (pastille émeraude 400, texte forêt 950, icône caméra, comme le bouton intégré sur ordinateur ; 40 px dessinés, cible de 44 px), à 14 px du bord ou au-delà des encarts latéraux (`max(0.875rem, env(safe-area-inset-left|right))`) ; nom accessible inchangé « Scanner un QR code » ; même scanner, même saisie, même confirmation de livraison ;
  - **comportement** : défilement vers le bas → atténuation légère et progressive (opacité 0,8, échelle 0,95, 200 ms) ; arrêt (180 ms sans défilement) → retour progressif (500 ms) ; défilement vers le haut → visibilité immédiate (sans transition) ; focus clavier → toujours pleinement visible, anneau de focus ; seul le dessin est animé, la cible garde 44 px ; la bande elle-même ne bouge plus une fois affichée, pour ne jamais venir recouvrir ce que l'utilisateur lit ; si l'utilisateur limite les animations : aucune animation, seule l'opacité baisse ;
  - **réserve** : la page Commandes réserve la hauteur de la bande en bas de liste (`max-sm:pb-14`) : en fin de liste, la dernière commande garde au-dessus de la bande la même marge qu'au-dessus de la barre sans bande ;
  - **messages de confirmation** : la pile (Toast) monte de la hauteur de la bande tant qu'elle est affichée (variable CSS `--radiza-bande-basse`, posée par la bande, absente sinon) : 15 px au-dessus de la bande, comme au-dessus de la barre ; elle redescend à sa place d'origine quand la bande se retire. Rien ne change sur les autres pages ni à partir de 640 px ;
  - **message d'erreur de recherche** : un scan lancé depuis la bande (page défilée) affiche son éventuel message d'erreur dans le bloc QR, en haut de page, hors de vue. Pour conserver le fonctionnement du scanner, ce message est ramené à l'écran (`scrollIntoView` au plus près, avec marges de défilement pour l'en-tête, la barre et la bande) ; s'il est déjà visible, la page ne bouge pas ;
  - **performances** : un seul écouteur de défilement, passif, regroupé par image (`requestAnimationFrame`), ajouté seulement bande affichée ; l'état ne change qu'au changement de sens ou à l'arrêt (aucun rendu par image) ; transitions sur l'opacité et la transformation seulement.
* **Fichiers** : 1 créé, `src/components/orders/BandeScannerMobile.tsx` ; 3 modifiés, `CompanyOrderLookupWidget.tsx` (référence du bouton du titre, ouverture du scanner pour la bande, message d'erreur ramené à l'écran), `CompanyOrdersView.tsx` (réserve basse), `ui/Toast.tsx` (pile relevée par la variable). Fins de ligne CRLF. Sauvegardes : `D:\radiza-build-tmp\bench6b7\finitions\avant-d1`.
* **Conséquences** :
  - bande affichée, la hauteur de lecture de la liste passe de 610 à 554 px (écran de 740 px) ; le contenu défile sous la bande comme sous la barre, et chaque texte et contrôle peut toujours être vu en entier ;
  - bande affichée, deux boutons « Scanner un QR code » existent pour les lecteurs d'écran : celui du titre, hors de l'écran, et celui de la bande. Un seul est visible à la fois ; tant que la bande est retirée, son bouton est hors de l'arbre d'accessibilité et de la tabulation ;
  - le bouton de la bande vient en dernier dans l'ordre de tabulation (bande rendue en fin de document), après la barre basse.
* **Vérification (2026-11-20, copie de banc reconstruite, 4 fichiers synchronisés, base simulée, vrai serveur Next, vrai Chrome)** :
  - typecheck sans erreur ; 128/128 tests unitaires ; sources testées identiques au dépôt ;
  - **sonde de la bande** (`fin-sonde-d1.cjs` v2) : 102/102. À 320, 360 et 390 px :
    - premier écran : bande absente, bouton du titre visible, marges NAV-06 inchangées (17, 17 et 46 px) ; la bande apparaît dès que le bouton du titre n'est plus entièrement visible, pas avant ;
    - bande collée à la barre (son bas est le haut de la barre), pleine largeur, 56 px, opaque, sous la barre ; bouton « Scanner un QR » aux couleurs Radiza, cible de 44 × 44 px, nom accessible « Scanner un QR code » ;
    - défilement programmé image par image : atténuation 20 à 30 ms après le début du défilement vers le bas (opacité minimale 0,8, échelle 0,95, 8 images intermédiaires) ; retour 180 à 200 ms après l'arrêt, en 467 ms (21 images intermédiaires) ; vers le haut, pleine visibilité en 28 à 32 ms ; bande immobile sur toutes les images ;
    - vrai glisser tactile (`Input.dispatchTouchEvent`, élan compris) : atténué pendant le glissement (345 à 384 px), pleinement visible à l'arrêt ; vers le haut, pleine visibilité en 2 à 5 ms ;
    - à l'arrêt, en haut, au quart, au milieu, aux trois quarts et en fin de page : aucun texte ni contrôle recouvert (`elementFromPoint`), aucun autre élément fixe sur le contenu ; chacun des 370 à 377 textes et contrôles peut être vu en entier à au moins une position ; en fin de liste, même marge qu'au-dessus de la barre sans bande, mesurée dans la même page (carte 47 px, boutons 60 px) ;
    - messages de confirmation : pile 15 px au-dessus de la bande affichée, message au premier plan ; bande retirée en haut de page : pile revenue à sa place d'origine, 15 px au-dessus de la barre ;
    - clavier : Tab atteint le bouton, anneau visible, pleinement visible même pendant un défilement vers le bas, Entrée ouvre le scanner, Échap le referme, focus rendu au bouton ; toucher : ouvre le scanner ;
    - erreur de recherche lancée page défilée : message ramené à l'écran ; déjà visible : page immobile ; aucun débordement horizontal ;
    - contraste du texte du bouton : 8,90 au repos, 5,28 atténué ; animations réduites : aucune transition, pas d'échelle, seule l'opacité baisse ;
    - zones de sécurité simulées (encart bas de 34 px ; encarts latéraux de 44 px et bas de 21 px) : bande collée à la barre, bouton hors des encarts, pile des messages 15 px au-dessus de la bande ;
    - 640 et 1 280 px : aucune bande, variable non posée, bouton intégré visible ;
    - performances : écouteur de défilement présent seulement bande affichée (0, puis 1, puis 0) ; 2 changements d'état pour 40 images de défilement suivies de l'arrêt ; processeur ralenti ×4 : aucune tâche longue, images à 17 ms ;
  - **défaut du produit trouvé par la sonde et corrigé** : quand l'observateur livrait deux mesures ensemble (saut en haut de page puis redescente rapide), seule la plus ancienne était lue et la bande restait masquée à y ≈ 600. La dernière mesure est désormais lue ; un contrôle dédié a été ajouté et passe aux trois largeurs ;
  - **défauts de la v1 de la sonde** (`fin-sonde-d1-v1.cjs`), corrigés sans changer d'exigence :
    - état de repos lu avant la fin du retour progressif ;
    - geste tactile synthétique (`synthesizeScrollGesture`) sans effet dans ce Chrome, remplacé par un vrai glisser ;
    - marge de fin de liste comparée à une référence prise sur les boutons au lieu de la carte ; elle est désormais mesurée sans bande dans la même page ;
    - pile des messages mesurée par sa carte (10 px d'écart entre les deux régions d'annonce) au lieu de son bas ;
    - durée de transition attendue à 0 s, alors que la feuille globale impose déjà 0,01 ms en animations réduites ;
  - **sonde du bouton du titre** : copie adaptée à la bande (`fin-sonde-emp3-d1.cjs`, zone utile arrêtée au haut de la bande affichée) 52/52 ; d'origine 46/52, les 6 écarts étant les contrôles « milieu » et « fin de liste » aux trois largeurs, où la bande affichée est comptée comme élément fixe sur le contenu ;
  - **NAV-06** : 27/27, marge minimale 17 px, les 27 positions identiques à la référence ;
  - **banc 6B v5** : 959/959 ;
  - **sonde « suite »** : copie adaptée 69/69 ; d'origine 67/69, mêmes 2 écarts qu'à l'ADR-069 (elle exige un bouton lui-même fixe ; celui de la bande est dans un conteneur fixe) ;
  - compilation de la copie de banc : la garde (C: ≥ 1 000 Mo) l'a arrêtée deux fois, le fichier d'échange gonflant sur C: ; réussie avec un tas principal de 1 536 Mo au lieu de 2 048 (`build-copie-tas.sh`), C: restée à 2,5 Go libres.
  - captures : `D:\radiza-build-tmp\bench6b7\finitions\captures-d1`.
* **Non vérifié** : téléphone réel (élan réel, détection de l'arrêt, barre d'outils de Safari qui se replie pendant le défilement, clavier à l'écran) ; zones de sécurité réelles (la page ne demande pas `viewport-fit=cover` : sur iPhone, `env()` vaut 0 et le navigateur garde la page dans la zone sûre ; la bande suit la barre dans tous les cas) ; lecteur d'écran réel ; vraie base ; polices d'appareils (réserve de 20 px de la ligne du titre à 320 px, ADR-069).
* **Complément du 2026-11-20 (accessibilité, ADR-071)** : les deux conséquences d'accessibilité ci-dessus sont levées, à la demande du porteur du projet. Il n'y a plus qu'un seul bouton « Scanner » exposé à la fois aux lecteurs d'écran et à la tabulation, sans jamais masquer l'élément qui a le focus. La bande est désormais rendue juste avant la barre basse : au clavier, elle vient après la liste et avant la barre.

### ADR-071 : Accessibilité de la Bande « Scanner » — Un Seul Bouton Exposé et Ordre de Tabulation (Complète l'ADR-070)
* **Date** : 2026-11-20
* **Statut** : 🟡 Appliquée localement, vérifiée sur la copie de banc, en attente de validation du porteur du projet (non commitée). Aucun lecteur d'écran réel utilisé.
* **Contexte** : l'ADR-070 laissait deux points d'accessibilité, que le porteur du projet a demandé de corriger :
  - bande affichée, les lecteurs d'écran trouvaient deux boutons « Scanner un QR code » : celui de la ligne du titre, hors de l'écran, et celui de la bande ;
  - le bouton de la bande, rendu en fin de document, arrivait au clavier après la barre de navigation basse, alors qu'il est affiché au-dessus d'elle.
* **Décision appliquée** :
  - **un seul bouton exposé à la fois** (arbre d'accessibilité et tabulation) : celui de la bande quand elle est affichée, celui du titre sinon. Le bouton non exposé reçoit `aria-hidden="true"` et `tabindex="-1"`. Il reste cliquable : la partie encore visible du bouton du titre, juste sous l'en-tête, continue d'ouvrir le scanner ;
  - **jamais sous le focus** : le bouton qui détient le focus reste exposé, et le reste tant que le focus est dans le scanner ou la confirmation qu'il a ouverts, puisque le focus y revient à la fermeture. Si le focus est sur le bouton du titre et que la page défile, la bande s'affiche sans être exposée, jusqu'à ce que le focus quitte ce bouton. Si le focus est sur le bouton de la bande et que l'on remonte en haut de page, la bande reste affichée jusqu'à ce que le focus la quitte (Tab, toucher d'une zone neutre…), puis elle se retire et le bouton du titre redevient exposé ;
  - **sans trou ni doublon d'une image à l'autre** : le masquage du bouton du titre est appliqué avant l'affichage (`useLayoutEffect`), dans le même passage que l'exposition de la bande. La bande devient visible dès la première image de son apparition (seul le glissement est animé). À son retrait, elle reste visible le temps du glissement (200 ms), mais son bouton est déjà hors de l'arbre et de la tabulation. Le bouton du titre redevient exposé dès qu'il reçoit le focus ;
  - **ordre de tabulation** : la bande est rendue dans un emplacement vide (`#emplacement-bande-scanner`, `display: contents`) placé par la page Commandes après sa liste et la pile des messages de confirmation, donc juste avant la barre basse. Ordre obtenu : liste, messages, bande, barre. La bande est désormais dans le repère principal (`main`). L'ordre interne de la barre est inchangé. Sa position fixe, son plan (z 35) et ses dimensions sont inchangés ;
  - à partir de 640 px : rien ne change (seul le bouton intégré au bloc QR existe).
* **Fichiers** : 3 modifiés (fins de ligne CRLF conservées ; sauvegardes : `D:\radiza-build-tmp\bench6b7\finitions\avant-a11y`) :
  - `src/components/orders/BandeScannerMobile.tsx` : porteur du focus, bouton exposé, emplacement de rendu, visibilité immédiate à l'apparition ;
  - `src/components/orders/CompanyOrderLookupWidget.tsx` : `aria-hidden` et `tabindex` du bouton du titre ;
  - `src/components/orders/CompanyOrdersView.tsx` : emplacement de la bande.
* **Vérification (2026-11-20, copie de banc reconstruite, base simulée, vrai serveur Next, vrai Chrome sans fenêtre)** :
  - typecheck sans erreur ;
  - **sonde d'accessibilité** (`fin-sonde-a11y.cjs`, nouvelle) : 70/70. Elle lit l'arbre d'accessibilité réel calculé par Chrome (`Accessibility.getFullAXTree`) et frappe de vraies touches (Tab, Maj+Tab, Entrée, Échap, Page suivante). À 320, 360 et 390 px :
    - bande masquée : un seul bouton « Scanner » exposé, celui du titre ; la bande est absente de l'arbre et de la tabulation (dernier élément de la liste, puis directement la barre basse) ; Tab et Maj+Tab : « Tableau de bord », bouton du titre, « Aide », bouton du titre, « Tableau de bord » ; Entrée ouvre le scanner, Échap le referme, le focus revient au bouton du titre ;
    - bande affichée : un seul bouton exposé, celui de la bande ; le bouton du titre est ignoré (`aria-hidden`) avec `tabindex -1`. Tab et Maj+Tab : « Détail » (dernière commande), bande, premier élément de la barre, bande, « Détail », avec l'anneau de focus visible. Depuis la bande, la barre est parcourue dans son ordre inchangé (5 éléments). Le bouton masqué du titre est sauté dans les deux sens. Entrée ouvre le scanner (bande maintenue pendant qu'il est ouvert), Échap le referme, le focus revient au bouton de la bande ;
    - message de confirmation affiché : « Détail », message, bande, barre ;
    - focus protégé :
      - bande focalisée puis retour en haut de page : la bande est maintenue, le focus est conservé, la bande est seule exposée ; Entrée puis Échap ramènent le focus sur la bande ; dès que le focus la quitte, elle se retire et le bouton du titre redevient seul exposé ;
      - bouton du titre focalisé, puis page défilée au clavier : la bande s'affiche sans être exposée, le titre reste focalisé et seul exposé ;
      - toucher : le bouton de la bande touché garde le focus après le scanner (Chrome donne le focus au bouton touché) ; un toucher sur une zone neutre retire la bande ;
    - transitions : un seul bouton exposé à chacun des 9 ou 10 relevés de l'arbre en 500 ms, à l'apparition comme au retrait ; image par image (330 images, 6 sauts puis défilement continu), exactement un bouton exposé à chaque image ;
    - garde posée dans la page : aucun masquage de l'élément focalisé, aucun élément focalisé masqué, aucune perte de focus par l'un des deux boutons ;
    - 640 et 1 280 px : un seul bouton exposé, celui du bloc QR.
  - **défaut trouvé par la sonde et corrigé** : à l'apparition de la bande, un relevé de l'arbre (à 320 px) n'a trouvé aucun bouton exposé. Le bouton du titre était déjà masqué alors que la bande était encore invisible au premier instant de sa transition de visibilité. La bande est désormais visible dès la première image ;
  - défaut de la sonde, corrigé : la première version du contrôle image par image ne relevait aucune image (lecture évaluée une seule fois) ;
  - **non-régression** :
    - sonde de la bande (ADR-070) : 102/102 en copie adaptée (`fin-sonde-d1-a11y.cjs`) ; 99/102 dans sa version d'origine. Les 3 écarts sont dus à l'outil, aux trois largeurs. Le bouton de la bande est désormais précédé, au clavier, par « Détail » de la dernière commande, et non plus par le dernier bouton de la barre, qui est fixe. Focaliser « Détail » amène la page tout en bas, et le défilement vers le bas que la sonde fait ensuite devient impossible. L'état « défilement vers le bas » n'est donc pas atteint, mais le bouton reste focalisé et pleinement visible (opacité 1, échelle 1). La copie adaptée ramène d'abord la page au milieu ; l'exigence est inchangée ;
    - sonde du bouton du titre (copie adaptée à la bande, ADR-070) : 52/52 ;
    - NAV-06 : 27/27, marge minimale 17 px, les 27 positions identiques à la référence ;
    - banc 6B v5 : 959/959 ;
  - sources du dépôt identiques à la copie testée ; compilation de la copie de banc avec un tas principal de 1 536 Mo, sous garde (C: ≥ 1 000 Mo), sans arrêt.
* **Conséquences** :
  - les deux limites d'accessibilité de l'ADR-070 (doublon dans l'arbre, bande après la barre au clavier) sont levées ;
  - après un toucher sur le bouton de la bande sous Chrome (qui lui donne le focus), la bande reste affichée en haut de page jusqu'au toucher suivant ailleurs. Les deux boutons sont alors visibles, un seul est exposé ;
  - au clavier, tant que la bande est affichée, le bouton du titre est sauté ; le bouton « Scanner » se trouve alors dans la bande, juste avant la barre.
* **Non vérifié** : lecteur d'écran réel (TalkBack, VoiceOver, NVDA) ; téléphone réel ; Safari (qui ne donne pas le focus à un bouton touché : la bande s'y retire normalement en haut de page) ; vraie base.

### ADR-072 : Radiza Mobile — Validation du Socle et Ordre de Développement M1 à M6 (Conditions du Porteur du Projet)
* **Date** : 2026-11-23 | **Statut** : Décidé le 2026-11-23 par le porteur du projet ; lot M1 autorisé et réalisé le même jour (ADR-073), validé après un essai sur téléphone ; lot M2 autorisé et réalisé le même jour (ADR-074), complété par les retours haptiques (ADR-075), validé le 2026-11-24 après un essai sur téléphone ; lot M3 réalisé le 2026-11-24 (ADR-077) avec un aperçu de démonstration réservé au mode développement, **sans session**, soumis à la validation du porteur du projet au regard de la condition 1 ; **lot M3 validé le 2026-11-25** après un essai sur téléphone, aperçu de démonstration conservé à la demande du porteur du projet ; lot M3.1 (tableau de bord enrichi et profil Revendeur) réalisé le 2026-11-25 (ADR-078) ; **lots M3 et M3.1 validés le 2026-11-26** après essais sur téléphone ; lot M4 (Société, priorité 1) réalisé le 2026-11-26, en attente de validation (ADR-079)
* **Contexte** :
  - Le socle de l'ADR-067 était en attente de validation. Le 2026-11-23, il a été vérifié dans une copie isolée sur D:, sans modifier `mobile/` (guide mobile §7.3) : dépendances conformes au SDK 58, `npm ls` sans erreur, `tsc` sans erreur, configuration Expo conforme, export Android réussi, aucun accès réseau ni donnée fictive.
  - Le rapport proposait un ordre de développement en six lots, M1 à M6, conforme à D-M8 et au guide §3.
* **Décisions** :
  - **Socle validé.** Expo Go 58.0.5 est installé sur le téléphone Android de test (D-M7).
  - **Ordre validé** : M1 Accès et onboarding ; M2 composants métier communs ; M3 Revendeur priorité 1 ; M4 Société priorité 1 ; M5 Revendeur priorité 2 ; M6 Société priorité 2 (guide §7.4).
  - **Conditions** :
    1. aucune donnée fictive, aucun compte simulé, aucune session artificielle ;
    2. les interfaces peuvent être construites visuellement avant le branchement à Supabase, sans présenter une fonction non connectée comme opérationnelle ;
    3. connexion à Supabase reportée jusqu'à une validation distincte de la sécurité ;
    4. identité visuelle de Radiza Web conservée ;
    5. chaque lot est développé et testé avant le suivant ;
    6. aucune modification du projet Web, de Supabase, de Vercel ni des déploiements.
* **Conséquences** :
  - La condition 1 exclut tout mode d'aperçu des espaces Société et Revendeur fondé sur une session simulée : tant que l'authentification n'est pas branchée, seuls les écrans d'accès sont visibles sur téléphone. Les écrans qui exigent une session (onboarding, espaces) sont vérifiés par TypeScript, l'export Android et les tests de leur logique.
  - Chaque nouvelle dépendance reste soumise à l'accord du porteur du projet au moment du lot qui en a besoin (D-M6).
  - Aucune commande Git, aucun commit, push ni déploiement par l'agent.

### ADR-073 : Radiza Mobile — Lot M1 : Écrans d'Accès et d'Onboarding sans Connexion à Supabase
* **Date** : 2026-11-23 | **Statut** : Réalisé le 2026-11-23, vérifié localement par TypeScript et les tests (export Android arrêté par la surveillance de l'espace sur C:, non relancé à la demande du porteur du projet) ; **validé par le porteur du projet le 2026-11-23** après un essai réel sur téléphone Android avec Expo Go 58.0.5 (accueil, identité visuelle, navigation et écrans testés conformes ; amélioration des animations demandée, traitée par l'ADR-074) ; non commité
* **Contexte** :
  - Lot M1 autorisé le 2026-11-23 (ADR-072) : interfaces d'accès et d'onboarding construites avant le branchement à Supabase, aux conditions 1 à 6 de l'ADR-072.
* **Décisions** :
  - **Écrans** : accueil, connexion, choix du compte, inscriptions Société et Revendeur avec l'écran « Vérifiez votre boîte mail », mot de passe oublié, onboarding Société et Revendeur ; textes repris mot pour mot des pages Web correspondantes (guide mobile §7.5).
  - **Ouverture sans session** : l'aiguillage mène à l'accueil (équivalent de la page d'accueil du Web), et non plus directement à la connexion.
  - **Contrats de services** : `AuthService` complété (`signUp`, `requestPasswordReset`) ; nouveaux `OnboardingService` (`getContext`, `complete`) et `GeographyService` (`listCountries`, `listProvinces`, `listCities`). L'implémentation `unconnected` répond `NOT_CONNECTED` à chacun (sauf `getSession` : aucune session, et `signOut`), sans donnée ni réseau.
  - **Contrôles de saisie** dans `src/domain/validation/access.ts`, avec les messages et l'ordre des contrôles des actions serveur du Web ; le serveur garde ses propres contrôles et reste seul juge du type de compte (BR-AUTH-01 à 04). L'onboarding ne crée jamais de production (BR-COMP-01 à 03).
  - **Écarts assumés** avec le Web : pas de bouton Google (dépendance soumise à D-M6 et connexion requise) ; titre « Bienvenue » fixe, sans les sections et graphiques de la page d'accueil ; type d'activité de distribution en liste de choix visible plutôt qu'en liste déroulante ; messages d'erreur placés juste au-dessus du bouton d'envoi ; liste de villes illisible signalée sous le champ de saisie libre.
* **Conséquences** :
  - Sans connexion, chaque envoi affiche un avis « indisponible » explicite ; aucun écran de confirmation n'est montré sans réponse positive du service.
  - L'onboarding n'est pas atteignable sur téléphone tant que l'authentification n'est pas branchée (aucune session simulée) : il est vérifié par TypeScript et les tests de sa logique ; l'export Android reste à relancer.
  - Aucune nouvelle dépendance ; aucun changement du Web, de Supabase, de Vercel ni des déploiements ; aucune commande Git.

### ADR-074 : Radiza Mobile — Lot M2 : Composants Communs et Langage d'Animation
* **Date** : 2026-11-23 | **Statut** : Réalisé le 2026-11-23, vérifié localement par TypeScript et les tests (44/44), en attente de validation et d'essai sur téléphone ; non commité. Complété le même jour par l'ADR-075 (retours haptiques, `expo-haptics` autorisé par le porteur du projet). **Validé par le porteur du projet le 2026-11-24** après un essai réel sur téléphone Android avec Expo Go : animations, transitions et interactions conformes
* **Contexte** :
  - Lot M1 validé le 2026-11-23 après un essai sur téléphone Android avec Expo Go (ADR-073). Amélioration demandée par le porteur du projet : des animations et des retours visuels des boutons et des autres interactions particulièrement fluides, élégants et cohérents.
  - Lot M2 autorisé le même jour (ordre de l'ADR-072, guide mobile §7.4), avec une exigence ajoutée : retours tactiles et visuels sur les boutons, transitions cohérentes entre les écrans, apparitions discrètes, états de chargement et de désactivation soignés, animations performantes sur un téléphone Android aux ressources modestes, préférence de réduction des animations respectée ; aucune dépendance sans accord préalable.
* **Décisions** :
  - **Moteur** : `Animated` de React Native avec le pilote natif, sans bibliothèque ajoutée (ni `react-native-reanimated`, ni bibliothèque de gestes) : seules l'opacité et les transformations sont animées, ce que le pilote natif exécute sans calcul JavaScript à chaque image.
  - **Langage d'animation unique**, aligné sur l'ADR-057 du Web (jetons `motion`, guide mobile §7.6) : appui en 100 ms et relâchement en 150 ms à 98 % ; entrées de 200 ms avec 8 dp de montée ; onglets en 150 ms ; feuilles basses avec fond en 300 ms et montée en 360 ms ; sorties en 220 ms ; courbe `cubic-bezier(0.16, 1, 0.3, 1)`.
  - **Transitions** centralisées dans `src/navigation/transitions.ts` : fondu entre les espaces, glissement natif depuis la droite pour un écran ouvert depuis un autre, fondu enchaîné entre les onglets.
  - **Réduction des animations** : plus aucun mouvement (enfoncement, glissement, montée) ; les changements d'écran restent signalés par un fondu, comme le fait iOS ; les apparitions sont directes ; les squelettes sont immobiles.
  - **États de lecture** : un seul modèle (`src/lib/resource.ts`, `useResource`) qui distingue chargement, panne, service non connecté, liste vide et actualisation en échec (données conservées), conformément aux ADR-049 et ADR-054.
  - **Composants communs** (guide mobile §7.6) : carte, ligne d'information, feuille basse, feuille et groupes de filtres, filtres actifs, recherche, liste avec actualisation, badge de statut ; formats fr-FR copiés du Web (ADR-060) ; statuts et libellés des badges du Web, vérifiés par un test qui lit les fichiers du Web.
  - **Reports** : cartes propres à chaque entité avec leurs écrans (M3 à M6) ; statuts des réponses aux demandes (M5, M6) ; message bref après une action (M3) ; retour haptique soumis à l'accord du porteur du projet (`expo-haptics`, non installé) ; glisser pour fermer une feuille basse, à évaluer après essai.
* **Conséquences** :
  - Les composants communs ne sont encore employés par aucun écran : ils seront visibles sur téléphone à partir du lot M3. Les retours d'appui, l'anneau de focus, les avis en fondu et les transitions sont visibles dès maintenant sur les écrans d'accès.
  - Toute nouvelle animation passe par les jetons `motion` et le pilote natif, et suit la préférence de réduction : règles vérifiées par `tests/motion.test.mjs`.
  - Aucune nouvelle dépendance ; aucun changement du Web, de Supabase, de Vercel ni des déploiements ; aucune commande Git.

### ADR-075 : Radiza Mobile — Retours Haptiques (`expo-haptics`), Complément du Lot M2
* **Date** : 2026-11-23 | **Statut** : Dépendance autorisée par le porteur du projet le 2026-11-23 ; intégrée et vérifiée localement par TypeScript et les tests (61/61), en attente de validation et d'essai sur téléphone Android ; non commité. **Validé par le porteur du projet le 2026-11-24** après un essai réel sur téléphone Android avec Expo Go : retours haptiques conformes
* **Contexte** :
  - Le rapport du lot M2 (ADR-074) proposait `expo-haptics` sans l'installer (D-M6 : toute dépendance soumise à accord). Le porteur du projet l'a autorisé le 2026-11-23, sans autre dépendance, avec ces exigences : abstraction centralisée ; quatre retours sémantiques (léger, succès, avertissement, erreur) ; aucune vibration à chaque navigation ou interaction ; retours discrets et professionnels ; jamais bloquants ; aucun retour si le téléphone ne le permet pas ; pas de répétition excessive ; réglages du téléphone respectés autant que possible ; Radiza utilisable sans haptique.
* **Installation** :
  - `expo-haptics` ~58.0.8 (version de la liste officielle du SDK 58, `expo/bundledNativeModules.json`), installé par `npx expo install expo-haptics`, méthode recommandée par Expo, sous surveillance des ressources : 26 s ; C: au plus bas à 874 Mo (inchangé) ; marge mémoire au plus bas à 1 791 Mo.
  - `package.json` : une ligne ajoutée. `package-lock.json` : seul `node_modules/expo-haptics` ajouté. Aucune autre dépendance ; pas de module de configuration (`app.plugin.js`) ; `app.json` inchangé ; `expo install --check` (hors ligne) : à jour. Sauvegarde préalable des deux fichiers : `D:\radiza-mobile-verif\_controle\avant-haptics-2026-11-23`.
  - Le module déclare la permission Android `VIBRATE` (fusionnée lors d'une compilation native ; sans effet dans Expo Go).
  - npm signale 3 vulnérabilités « modérées » dans l'arbre des dépendances. `expo-haptics` n'a aucune dépendance : elles concernent des paquets déjà présents. Non traitées (`npm audit fix --force` changerait d'autres paquets) ; à examiner séparément.
* **Décisions** :
  - **Architecture** : `src/haptics/core.ts`, sans dépendance native et testé sur le poste (correspondance, anti-rafale, échecs) ; `src/haptics/index.ts`, seul fichier qui importe `expo-haptics`, exporte `haptics` avec `light()`, `success()`, `warning()`, `error()`, `setEnabled()` et `isActive()`.
  - **Android** : uniquement `performAndroidHapticsAsync` (retour haptique du système, qui respecte le réglage du téléphone et ne demande aucune permission). Les fonctions `notificationAsync`, `impactAsync` et `selectionAsync` utilisent directement le moteur de vibration sur Android, sans tenir compte de ce réglage : elles ne servent que sur iOS.
  - **Correspondance** (guide mobile §7.6) : léger → tic d'horloge (`clock-tick`) ; succès → `confirm` ; avertissement → `long-press` (Android n'a pas de retour « avertissement ») ; erreur → `reject`. Sur Android 10 et moins, CONFIRM et REJECT n'existent pas : `virtual-key` pour le succès, `long-press` pour l'erreur. Sur iOS : `selectionAsync` et `notificationAsync` (succès, avertissement, erreur).
  - **Discrétion** : retour léger ignoré moins de 100 ms après un autre retour ; 300 ms au moins entre deux notifications ; même notification non répétée avant 1 s.
  - **Jamais bloquant** : appel non attendu, erreurs absorbées, aucun retour si le module manque, coupure pour la session après 3 échecs consécutifs ; coupure possible par l'application (`setEnabled`).
  - **Emplois** : résultat d'envoi des formulaires d'accès et d'onboarding (avertissement : saisie à corriger ; erreur : envoi échoué ou refusé ; succès : envoi réussi) ; retour léger au changement de sélection (`ChoiceList`, `FilterGroup`, `SelectField`, type de compte de l'onboarding). Jamais à la navigation, aux onglets, au retour, à l'ouverture d'un écran ou d'une feuille, à l'appui sur un bouton, à l'actualisation, ni dans un effet d'affichage.
* **Conséquences** :
  - Les futurs écrans (M3 à M6) passent par `haptics` ; `tests/haptics.test.mjs` vérifie que seul `src/haptics/index.ts` importe `expo-haptics`, que la navigation et les éléments d'appui génériques n'en déclenchent aucun, et que chaque nouvel emploi est ajouté à la liste prévue.
  - Sans session réelle, seuls l'avertissement et l'erreur peuvent être ressentis sur téléphone (écrans d'accès) ; le succès attend la connexion des services, le retour léger l'onboarding ou le lot M3.
  - Aucun export ni build Android ; aucun changement du Web, de Supabase, de Vercel ni des déploiements ; aucune commande Git.

### ADR-076 : Sécurisation de Supabase avant le Lot M3 — Projet Unique, Historique des Migrations (C1), Notes Internes Privées (C2), Dépôts (C4), Tâche de Clôture (C5)
* **Date** : 2026-11-24 | **Statut** : Vérifications faites en lecture seule sur la production ; corrections préparées et vérifiées localement (banc PostgreSQL 17.5 en mémoire hors dépôt, tests unitaires, TypeScript). **Rien n'est appliqué en production** : chaque application demande une autorisation explicite. Local, non commité.
* **Décisions du porteur du projet** :
  - Le projet Supabase actuel (`gonerlgkdnbdewjbebvq`) ne contient que des comptes et données créés pour les essais. Il est conservé, ses comptes et données d'essai restent utilisés, aucun second projet n'est créé pour le moment, et le branchement du mobile se fera sur ce projet après les vérifications et corrections de sécurité. Cette décision n'autorise aucune modification libre de la base.
  - L'activation de la tâche `radiza_close_expired_campaigns` a été autorisée par le propriétaire du projet : elle est volontaire et ne doit être ni désactivée ni modifiée.
* **C1 — Historique des migrations** :
  - `supabase_migrations.schema_migrations` : 14 lignes pour 34 fichiers. 001 à 009 et 024 sont inscrites sous l'horodatage de leur application (`apply_migration`) ; 026, 027, 028 et `20261030112554` sous leur numéro ; les 20 autres ne sont pas inscrites. Clé primaire `version`, `idempotency_key` unique, aucun déclencheur.
  - Cartographie (296 empreintes : corps des fonctions, politiques, déclencheurs, tables et colonnes, index, contraintes nommées, vue, extensions, buckets, droits sur fonctions et tables) : production conforme au dépôt, sauf `products_select_active` (008), absente de la production alors que le script de la 008 enregistré dans l'historique la contient et qu'aucune migration ne la supprime (retrait hors migration), et `rls_auto_enable`, fonction de la plateforme (déclencheur d'événement `ensure_rls`). Non comparés : types et valeurs par défaut des colonnes, définitions des contraintes CHECK et FK et des index, moment des déclencheurs, configuration des fonctions, rôles des politiques.
  - Classement : **prouvées (28)** : 001 à 010, 014 à 018, 021 à 024, 026 à 033 et `20261030112554` (007 par le script enregistré ; 033 par la tâche, identique) ; **fortement étayée (1)** : 019 ; **impossibles à déterminer (5)**, effets entièrement remplacés par des migrations ultérieures : 011, 012, 013, 020, 025 ; **non appliquée** : aucune des 34. Les migrations 029 à 033 sont donc appliquées en production (date et auteur non consignés).
  - Préparé dans `supabase/operations/` : `2026-11-24_c1_rapprochement_historique_A.sql` (copie intégrale de l'historique dans la base, renumérotation des 10 lignes vers le numéro de fichier, inscription des 15 migrations prouvées ou fortement étayées, marquées dans `created_by`), `..._B.sql` (inscription des 5 migrations non prouvées, marquées « remplacée, application non prouvée » ; **décision du porteur du projet requise**), `..._retour_arriere.sql`. Préconditions remplies en production le 2026-11-24 (lecture seule : 14 lignes, 10 empreintes conformes, aucune cible présente). Banc : 20/20.
  - `supabase/pending/20261124000037_drop_stale_products_select_active.sql` : sans effet en production ; sans elle, une base reconstruite depuis le dépôt exposerait à tous les produits privés actifs. Banc : 3/3.
  - Interdits maintenus : `supabase db push`, `migration up`, `migration repair`. Avec la seule variante A, un `db push --include-all` rejouerait 011, 012, 013, 020 et 025 et remplacerait des fonctions actuelles par des versions anciennes.
* **C2 — Notes internes des produits** :
  - Constat : `company_products.notes` est lisible par tout visiteur (`anon` a SELECT sur la table, `company_products_select` ouvre les produits actifs) et par les autres sociétés. Au 2026-11-24 : 12 lignes, 0 note : rien n'a été exposé.
  - Préparé : migration 035 (`supabase/pending/20261124000035_private_company_product_notes.sql`) : table `company_product_private_notes` (RLS ; une politique, membres de la société seulement ; aucun droit pour `anon` ; `authenticated` : SELECT, DELETE, INSERT et UPDATE limités à trois colonnes ; clé composite différée vers `company_products (id, company_id)`, suppression et changement de société en cascade) ; transfert des notes puis colonne héritée vidée (`updated_at` conservé) ; déclencheur `trg_company_products_divert_legacy_notes` (SECURITY INVOKER) qui détourne toute note écrite dans la colonne héritée ; contrainte `CHECK (notes IS NULL)`. Retour arrière (il rétablit l'exposition) et migration 036 (suppression de la colonne, seulement après le déploiement du Web).
  - Protection effective dès la 035, sans casser la version Web déployée : ses lectures de `notes` renvoient NULL, ses écritures sont détournées. Limite transitoire : jusqu'au déploiement du nouveau Web, une note saisie n'est plus affichée et ne peut être effacée depuis l'ancienne interface (NULL = pas de changement).
  - Web : `getCompanyProducts(companyId, { includeNotes })` ne lit plus la colonne héritée ; la page Produits lit les notes dans la table privée, et une panne de cette lecture affiche une erreur (des notes vides seraient effacées à l'enregistrement suivant) ; les trois écritures (ajout, réactivation, modification) passent par `saveCompanyProductPrivateNote`, avec un message explicite si la note n'est pas enregistrée.
  - **Accès de l'administration aux notes : à préciser.** Aucune règle métier ne le prévoit et la matrice documentée réserve `company_products` aux membres : il n'est pas accordé. S'il est décidé, une politique SELECT dédiée suffit.
  - Ordre : 035 → tests (`supabase/tests/company_product_private_notes_035_test.sql`) et API publique → déploiement du Web → 036.
* **C4 — Dépôts (034)** : `anon` a SELECT sur `campaign_depots` et `campaign_depots_select` ouvre les dépôts des campagnes actives. Version déployée : visites anonymes réelles de https://march-agricole.vercel.app le 2026-11-24, requêtes anonymes vers `campaigns`, `companies` et `productions` seulement ; 23 scripts publics, aucune mention de `campaign_depots`. Dans le code, toutes les lectures des dépôts se font en session (société, revendeur). Non vérifié : pages connectées de la version déployée (aucun compte d'essai fourni). Banc : la 034 refuse `anon` et conserve `authenticated`. Prête, non appliquée (procédure : ADR-061).
* **C5 — Tâche de clôture** : tâche 1 active, `5 0 * * *` UTC, commande identique à la 033 ; 18 exécutions réussies sur 18 du 2026-11-07 au 2026-11-24 (0,24 s au plus). 5 clôtures journalisées : les 3 campagnes prévues par l'ADR-047 le 2026-11-07, puis 2 le lendemain de leur date de fin (2026-11-16, 2026-11-19) ; statut d'origine conservé ; aucune réouverture. 0 campagne active ou suspendue qui ne soit plus effectivement ouverte, 0 campagne terminée encore ouverte par ses dates, 0 destination dont la date limite dépasse la date de fin. Commandes et réservations des campagnes closes intactes et aucune modifiée pendant les exécutions. Conforme à BR-CMP-06, 07 et 08. Améliorations possibles, non appliquées : nombre de clôtures absent du message de la tâche (« DO ») ; purge de `cron.job_run_details` ; clôture à 01 h 05 à Kinshasa et 02 h 05 à Lubumbashi (date du jour en UTC).
* **Sauvegardes** : au plan gratuit, aucune sauvegarde quotidienne restaurable (documentation Supabase). Sauvegardes de métadonnées et copie intégrale de `company_products` dans `D:\radiza-securite-p0\sauvegardes\2026-11-24` (SHA-256 vérifiés ; l'empreinte de la copie égale celle calculée par la base). Sauvegarde complète non faite : ni `pg_dump` ni CLI Supabase sur le poste, et le mot de passe de la base est nécessaire.
* **Conséquences** :
  - Le lot M3 peut commencer sans connexion à Supabase (conditions de l'ADR-072). Le branchement du mobile attend l'application et la vérification de la 034, de la 035 et du Web correspondant, puis le rapprochement C1.
  - Documentation corrigée : migrations 029 à 033 appliquées, tâche active depuis le 2026-11-07, divergence X4 du guide mobile tranchée (`public-assets` : JPEG, PNG, WebP).
  - Aucune écriture en production, aucun changement d'Auth, de Vercel ni des déploiements, aucune commande Git.

### ADR-077 : Radiza Mobile — Lot M3 : Espace Revendeur (Priorité 1) sans Connexion, et Aperçu de Démonstration Réservé au Développement
* **Date** : 2026-11-24 | **Statut** : Réalisé le 2026-11-24, vérifié localement par TypeScript et les tests (89/89) ; **validé le 2026-11-25** : testé par le porteur du projet sur téléphone Android avec Expo Go, parcours conformes ; **aperçu de démonstration conservé** à sa demande (consigne du lot M3.1, ADR-078) ; non commité
* **Contexte** :
  - Lot M3 lancé par le porteur du projet le 2026-11-24, après l'ADR-076 : flux et navigation du Revendeur, détail production, sociétés, campagnes et détail, passer commande, mes commandes et détail, suivi, QR de retrait.
  - Limites fixées au démarrage : aucune connexion à Supabase, aucun client Supabase mobile, aucune donnée de production, aucune fausse donnée métier présentée comme réelle, aucun changement du Web, aucune migration, aucun changement de Vercel ni d'Auth, aucune commande Git ; « uniquement des états locaux et des données de présentation clairement identifiées comme données de démonstration, lorsque cela est indispensable pour vérifier l'interface » ; aucune fausse logique métier ; les opérations réelles devront respecter les règles de sécurité et les fonctions serveur du projet.
  - Sans session, la garde d'espace n'ouvre pas l'espace Revendeur : ses écrans ne pouvaient pas être vus dans Expo Go (cadrage M3 du 2026-11-24). L'ADR-072 (condition 1, conséquences) excluait un aperçu fondé sur une session simulée.
* **Décisions** :
  - **Écrans** : neuf écrans (guide mobile §7.7), textes repris du Web ; les détails, tiroirs sur le Web, deviennent des écrans empilés.
  - **Contrats** : `FeedService`, `CompanyService`, `CampaignService`, `OrderService` ; `unconnected` répond `NOT_CONNECTED` à chaque méthode. Les écrans passent par des hooks et par `useServices()`, jamais par une implémentation (vérifié par un test).
  - **Aucune règle métier recalculée** : éligibilité et motif, disponible, statut effectif, destination assignée, possibilité d'annuler sont attendus du serveur. Le client se limite à l'affichage : bouton « Commander » actif seulement si le serveur autorise **et** si le disponible est connu (disponible inconnu ≠ 0, ADR-054) ; contrôles de saisie du formulaire du Web, la fonction `create_order_with_reservation` restant seule juge (BR-ORD, §3 d'`AGENTS.md`).
  - **Aperçu de démonstration** (`src/preview/`), retenu comme lecture de la consigne du lot :
    1. présent seulement en mode développement (`__DEV__`) : absent d'une version de production ;
    2. **aucune session** : la garde ouvre l'espace Revendeur à l'aperçu, l'espace Société reste fermé ; l'authentification n'est pas touchée ;
    3. données réunies dans un seul fichier, chargé par un seul chemin (`useServices`, branche `__DEV__`) ; chaque société, production, campagne et commande est nommée « … de démonstration » ou numérotée `DEMO-` ; aucune image ni adresse réseau (lot M3.1 : trois visuels locaux du Web recadrés pour les bannières de démonstration, aucune adresse réseau, ADR-078) ;
    4. bandeau « Aperçu de démonstration » sur chaque écran du lot ; compteur du flux en « productions de démonstration » ; note de transparence des données réelles masquée ;
    5. **aucune écriture** : commander et annuler sont refusés avec un avis (« rien n'est envoyé, aucune commande n'est enregistrée et aucun stock n'est réservé ») ;
    6. lectures simulées par un simple tri des enregistrements de démonstration, sans règle métier ; délai de 450 ms pour montrer les états de chargement ;
    7. sortie par « Quitter » (bandeau) ou « Se déconnecter » (menu « Plus »).
  - **Dépendances** : aucune ajoutée. Proposées, soumises à accord (D-M6) : rendu du QR code, `expo-clipboard`, `expo-brightness` (guide mobile §5.7). En attendant : emplacement du QR signalé et numéro de commande en grand, sélectionnable.
  - **Retours haptiques** (ADR-075) : avertissement pour une saisie à corriger ; erreur pour une commande ou une annulation refusée ou échouée, « non connecté » et aperçu compris ; succès en cas de réussite.
* **Conséquences** :
  - **À valider par le porteur du projet** : l'aperçu de démonstration. S'il est refusé, il se retire sans toucher aux écrans : dossier `src/preview/`, bouton de l'écran d'accueil, une condition dans `SpaceGuard`, une ligne dans `MoreMenu`, branche de `useServices`, bandeau dans les neuf écrans.
  - Branchement réel après la validation de la sécurité (ADR-076) : session Revendeur, lectures sous RLS, `create_order_with_reservation`, `cancel_order_and_release_reservation`, jeton du QR.
  - Restent hors lot : demandes d'approvisionnement (M5), bannières et carrousel du flux (faits au lot M3.1, ADR-078), compte à rebours des jours restants, partage de la page publique d'une campagne, photos et logos réels, message bref commun après une action.
  - Aucun export ni build Android ; aucun changement du Web, de Supabase, d'Auth, de Vercel ni des déploiements ; aucune commande Git.

### ADR-078 : Radiza Mobile — Lot M3.1 : Tableau de Bord Revendeur Enrichi (Bannières, Catégories, Accès aux Campagnes) et Profil Revendeur
* **Date** : 2026-11-25 | **Statut** : Réalisé le 2026-11-25, vérifié localement par TypeScript et les tests (106/106) ; **validé le 2026-11-26** par le porteur du projet après essais physiques sur Expo Go (tous les parcours testés fonctionnent) ; non commité
* **Contexte** :
  - Demandé par le porteur du projet le 2026-11-25, après la validation du lot M3 sur téléphone : retrouver sur mobile la bannière et les catégories du tableau de bord Web, réorganiser le tableau de bord (bannière, catégories, productions, accès aux campagnes, autres informations) et construire un véritable écran Profil Revendeur (compte, informations personnelles, structure, coordonnées, réglages pertinents, déconnexion).
  - Consignes : réutiliser les ressources existantes, ne pas inventer de visuels présentés comme des campagnes ou promotions réelles ; réutiliser les catégories réellement définies ; ne pas inventer de champs ni de possibilités de modification ; conserver l'aperçu de démonstration (ADR-077) ; aucune connexion à Supabase, aucun changement du Web, d'Auth ni de Vercel, aucune migration, aucune commande Git, aucun export Android ; ne pas réécrire les fonctions M3 validées.
* **Décisions** :
  - **Bannières** : même source que le Web (`feed_banners`, administrées) et mêmes règles (`FeedHighlightBanner`) : rotation de 5 s, pastille « À la une », aucun bouton sans libellé, lien externe hors de l'application, lien interne converti en écran mobile ou masqué s'il n'a pas d'équivalent, bannière de repli verte (aucune bannière, lecture en échec ou non connectée) avec le nombre de campagnes ouvertes lu par le serveur, texte neutre s'il est inconnu. Adaptation Android : balayage avec arrêt par bannière, points de position animés par le pilote natif, pause, défilement automatique coupé si les animations sont réduites, si un lecteur d'écran est actif, pendant un balayage et hors de l'écran ; bannières masquées pour le lecteur d'écran sauf celle affichée.
  - **Écart assumé** : le Web masque la bannière dès qu'un filtre est actif ; le mobile la garde quand seule une catégorie est choisie, la rangée de catégories étant placée juste en dessous (sinon elle sauterait à chaque choix). Recherche, filtre Province ou Cycle : masquée, comme sur le Web.
  - **Catégories** : `feed_categories` (mêmes choix que la feuille de filtres), image de l'administration ou icône de repli du Web (même ordre de reconnaissance des noms, mêmes couleurs, ajoutées au thème) ; un appui filtre les productions par le filtre existant. Aucune catégorie créée.
  - **Accès aux campagnes** : carte vers l'onglet Campagnes, titre selon le nombre lu (`CampaignService.countOpen`), jamais un nombre inventé.
  - **Profil** : contenu de la page « Mon profil » du Web, rien d'ajouté ; modifications limitées à celles du Web (`updateResellerGeneralProfileAction` : nom complet, dénomination, typologie, téléphone ; `updateResellerLocationAction` : province, ville, adresse, avec confirmation obligatoire) ; e-mail non modifiable ; compteurs `null` → « Indisponible » ; déconnexion confirmée commune avec le menu « Plus » (`useSignOut`). Les replis du Web affichant une valeur supposée (pays « RDC », typologie « Grossiste » sur la page) ne sont pas repris : « Non renseigné(e) ».
  - **Reportés, signalés à l'écran** : mot de passe (code à usage unique, Auth) et photo de profil (sélection d'image, envoi Cloudinary) : « à gérer depuis Radiza Web pour le moment » ; copie de l'identifiant (`expo-clipboard` non installé : texte sélectionnable).
  - **Contrats** : `FeedService.listBanners`, `CampaignService.countOpen`, nouveau `ProfileService` (`getResellerProfile`, `updateResellerGeneral`, `updateResellerLocation`) ; `unconnected` répond `NOT_CONNECTED` à chacun (vérifié par un test).
  - **Ressources visuelles** : aucune bannière réelle dans le code (contenu administré). Pour l'aperçu seulement, trois visuels de la page d'accueil du Web (`public/images/landing/`) recadrés en 960 × 480 et allégés dans `mobile/assets/preview/`, chargés par `src/preview/demoData.ts` seul (exclus d'une version de production, vérifié par un test) ; bannières titrées « Bannière de démonstration — … », sans prix ni promotion ; une bannière de démonstration sans image montre le repli. Catégories de l'aperçu : les neuf de la migration 022, sans image. Profil de démonstration nommé « … de démonstration », e-mail en `.invalid` ; modifications refusées avec un avis.
  - **Dépendances** : aucune ajoutée (dégradés avec `react-native-svg`, déjà installé).
  - **Retours haptiques** (ADR-075) : retour léger quand la catégorie choisie change ; avertissement, erreur ou succès pour les deux formulaires du profil. Trois fichiers ajoutés à la liste du test.
* **Conséquences** :
  - Le profil Revendeur, prévu au lot M5 (ADR-072), est avancé au lot M3.1 ; M5 garde les demandes, propositions et notifications.
  - Branchement réel après la validation de la sécurité (ADR-076) : bannières, catégories, nombre de campagnes, profil et modifications sous RLS.
  - À décider plus tard : `expo-clipboard` (copie du numéro de commande et de l'identifiant), `expo-image-picker` (photo), parcours du mot de passe.
  - Aucun export ni build Android ; aucun changement du Web, de Supabase, d'Auth, de Vercel ni des déploiements ; aucune commande Git.

### ADR-079 : Radiza Mobile — Lot M4 : Espace Société (Priorité 1) sans Connexion et sans Aperçu de Démonstration
* **Date** : 2026-11-26 | **Statut** : Réalisé le 2026-11-26, vérifié par les tests (134/134) ; TypeScript d'abord arrêté faute d'espace sur C:, puis, après redémarrage, **0 erreur** une fois corrigé l'import du module du Web dans `tests/financials.test.mjs` (guide §7.9) ; **validé techniquement par le porteur du projet le 2026-11-27** (TypeScript sans erreur, 134/134) ; essai physique en attente d'une vraie connexion ; non commité ; **décision « Pas d'aperçu de démonstration pour la Société » modifiée le 2026-11-27 par l'ADR-081**, avec l'accord du porteur du projet
* **Contexte** :
  - Lots M3 et M3.1 validés le 2026-11-26 après essais physiques sur Expo Go. Le porteur du projet demande d'identifier le lot suivant dans la documentation et de le réaliser directement s'il est assez défini, sans données ni comptes fictifs, sans dépendance non nécessaire, sans changement du Web ni de Supabase, sans Git ni export Android.
  - Lot suivant d'après l'ordre validé (ADR-072, guide §7.4) : **M4, Société priorité 1** — tableau de bord, commandes reçues et détail, recherche et scan de livraison, confirmation de livraison. Périmètre détaillé dans le guide (§2.3, S-01 et S-06) et dans les fichiers du Web ; règles BR-ORD-05-bis, BR-ORD-05-ter, BR-ORD-07 à 10, BR-FIN-10 à 12, BR-FIN-14.
* **Décisions** :
  - **Écrans** : tableau de bord (`app/company/(tabs)/index.tsx`), commandes reçues (`(tabs)/orders.tsx`), fiche (`orders/[id].tsx`), recherche et confirmation de livraison (`orders/delivery.tsx`), textes du Web repris mot pour mot (guide §7.9).
  - **Le serveur reste seul juge** : le mobile ne propose que les actions permises par les règles du Web (`domain/companyOrders.ts`, copie de `orderRules.ts` comparée au module du Web par les tests) ; chaque transition, annulation, recherche et livraison passera par les fonctions SQL existantes (`update_order_status`, `cancel_order_and_release_reservation`, `lookup_order_for_delivery`, `confirm_order_delivery`), qui refusent ce qui n'est pas permis. Aucune règle sensible n'est garantie par le seul mobile.
  - **Contrats** : `CompanyOrderService` (`listReceived`, `getReceived`, `updateStatus`, `cancel`, `lookupForDelivery`, `confirmDelivery`) et `CompanyDashboardService` (`getDashboard`, agrégats calculés par le serveur, une disponibilité par bloc). `unconnected` répond `NOT_CONNECTED` à chacun (vérifié par un test).
  - **Statistiques financières** : calculées sur le téléphone à partir des commandes réduites aux champs financiers, par `domain/financials.ts`, copie de `realizedSales.ts` du Web ; résultats identiques vérifiés par les tests pour chaque période. CDF et USD jamais additionnés.
  - **Aucun faux zéro** : compteurs affichés après une lecture réussie seulement ; chaque bloc du tableau de bord signale sa propre panne ; « Tout est à jour » seulement si tout a été lu et que les premiers pas sont faits.
  - **BR-ORD-07** : aucun jeton de QR dans les types ni les contrats Société (vérifié par un test) ; numéro affiché comme « Réf. ».
  - **Pas d'aperçu de démonstration pour la Société** : l'ADR-077 reste limitée au Revendeur ; aucune donnée Société de démonstration (vérifié par un test). *Modifié le 2026-11-27 par l'ADR-081 : aperçu étendu à l'espace Société, mêmes garde-fous.*
  - **Scan du QR** : `expo-camera` nécessaire, **non installé** (D-M6) ; bouton désactivé et expliqué ; la saisie du numéro fonctionne.
  - **Retours haptiques** (ADR-075) : léger au changement d'onglet ou de période ; succès, avertissement ou erreur après une action ; jamais dans un effet. Cinq fichiers ajoutés à la liste du test.
  - **`OrderTracker`** (lot M3) : étapes en option ; celles du Revendeur par défaut, comportement inchangé.
  - **Reportés** (lot M4.1 proposé) : graphiques des demandes (par région, tendance), activité récente, période « Personnalisé » (sélecteur de dates à décider).
* **Conséquences** :
  - Les écrans M4 ne sont pas visibles sur téléphone tant que l'authentification n'est pas branchée (la garde d'espace ferme l'espace Société sans session réelle, et aucun aperçu ne la contourne). Leur essai physique attend une session réelle, ou une décision explicite du porteur du projet.
  - À créer au branchement : lecture calculée du tableau de bord (route `/api/mobile/v1`, voie C/D) ; liaison des quatre fonctions SQL des commandes (voie A) ; codes `NOT_FOUND` et `CONFLICT` attendus par les écrans.
  - À décider : `expo-camera` (scan), lot M4.1, sélecteur de dates.
  - Aucun export ni build Android ; aucun changement du Web, de Supabase, d'Auth, de Vercel ni des déploiements ; aucune dépendance ajoutée ; aucune commande Git.

### ADR-080 : Radiza Mobile — Lot M5 : Demandes, Propositions et Notifications du Revendeur (Priorité 2) sans Connexion
* **Date** : 2026-11-27 | **Statut** : Réalisé le 2026-11-27, vérifié par les tests (161/161) et TypeScript (0 erreur) ; **essayé sur Expo Go par le porteur du projet le 2026-11-27 (aperçu de démonstration) : « tout fonctionne »**, passage au lot suivant demandé ; essai avec une vraie connexion en attente du branchement ; non commité
* **Contexte** :
  - Lots M3 et M3.1 validés physiquement sur Expo Go ; lot M4 validé techniquement le 2026-11-27, essai physique en attente d'une vraie connexion. Le porteur du projet demande de réaliser directement le lot M5 si son périmètre est assez défini, sans fausse commande, demande, proposition ni notification présentée comme réelle, sans simuler de sauvegarde, sans changement du Web ni de Supabase, sans Git, sans export Android, sans dépendance non justifiée.
  - Lot suivant d'après l'ordre validé (ADR-072, guide §7.4) : **M5, Revendeur priorité 2** — demandes, propositions, notifications (profil avancé au lot M3.1, ADR-078). Périmètre détaillé dans le guide (§2.4, R-02, R-04, R-06, R-08) et dans les fichiers du Web ; règles BR-DEM-01 à 04, BR-ORD-02.
* **Décisions** :
  - **Écrans** : mes demandes (onglet), fiche d'une demande, exprimer et modifier une demande générale, propositions reçues, commande depuis une proposition, demande sur production, notifications ; points d'entrée sur les fiches production (si le serveur autorise la demande) et campagne (hors zone, BR-ORD-02). Textes du Web repris mot pour mot, vérifiés par les tests (guide §7.10).
  - **Séparation des entités (Règle 3, BR-DEM-03)** : demande, proposition, commande et notification gardent leurs types, contrats et écrans. Une commande n'est créée que par le serveur depuis une proposition (`create_order_from_demand_response`), avec réservation du stock ; le mobile renvoie le prix affiché et affiche le numéro et le montant renvoyés, jamais recalculés.
  - **Contrats** : `DemandService` (`listMine`, `getMine`, `getFormOptions`, `createGeneral`, `update`, `createOnProduction`, `cancel`), `NotificationService` (`listMine`, `markRead`, `markAllRead`), `OrderService.createFromProposal`. `unconnected` répond `NOT_CONNECTED` à chacun (vérifié par un test). Voies : création des demandes C, modification et retrait B, commande depuis une proposition et notifications A.
  - **Contrôles de saisie** (`domain/validation/demand.ts`) avec les messages exacts des actions du Web ; le serveur refait tous les contrôles et ses messages sont affichés tels quels.
  - **Dates** : saisies au clavier (JJ/MM/AAAA), envoyées au format du Web ; `@react-native-community/datetimepicker` proposé, **non installé** (D-M6).
  - **Aucun faux zéro** : compteurs, onglets et pastilles après une lecture réussie seulement ; liste de formulaire illisible signalée, jamais présentée comme vide ; notification marquée lue seulement après la réponse du serveur.
  - **Aperçu de démonstration (ADR-077) étendu** : cinq demandes, six notifications et listes de formulaire marquées « démonstration » ; toutes les écritures refusées avec un avis ; compteur de demandes du profil toujours « Indisponible ». Hors aperçu : `NOT_CONNECTED`.
  - **Retours haptiques** (ADR-075) : succès, avertissement ou erreur après une action ; erreur seulement pour « Marquer lu » ; jamais dans un effet. Cinq fichiers ajoutés à la liste du test.
* **Anomalies du Web relevées** (non corrigées, arbitrage requis avant le branchement) :
  - « Société ciblée » envoyée par le formulaire mais jamais enregistrée (`createGeneralDemandAction` : `target_company_id: null` ; ignorée par `updateDemandAction`).
  - « Période de livraison souhaitée » d'une demande sur production non enregistrée par `createProductionDemandAction`.
  - Propositions refusées comptées dans « Propositions reçues » (comportement reproduit sur le mobile) ; repli du nom de production différent selon l'écran.
* **Conséquences** :
  - Les écrans M5 s'essaient sur Expo Go par l'aperçu de démonstration ; avec une vraie connexion, après le branchement seulement.
  - À créer au branchement (après la validation de la sécurité, ADR-076) : route `/api/mobile/v1` pour la création des demandes ; lectures et écritures sous RLS des tables `demands` et `notifications` ; liaison de `create_order_from_demand_response`.
  - À décider : traitement des anomalies du Web ci-dessus ; calendrier natif ; notifications push (hors V1 mobile).
  - Aucun export ni build Android ; aucun changement du Web, de Supabase, d'Auth, de Vercel ni des déploiements ; aucune dépendance ajoutée ; aucune commande Git.

### ADR-081 : Radiza Mobile — Lot M6.1 : Demandes du Marché, Notifications et Profil de la Société, Aperçu de Démonstration Étendu à l'Espace Société
* **Date** : 2026-11-27 | **Statut** : Réalisé le 2026-11-27, vérifié par les tests (185/185) et TypeScript (0 erreur) ; **essayé sur Expo Go par le porteur du projet le 2026-11-28 (aperçu de démonstration) : « Tous les parcours essayés fonctionnent correctement »**, réalisation de M6.2 et M6.3 demandée (ADR-082) ; essai avec une vraie connexion en attente du branchement ; non commité ; aperçu Société complété par l'ADR-082 (catalogue, productions, campagnes ; chiffres du tableau de bord de démonstration corrigés)
* **Contexte** :
  - Lot M5 essayé sur Expo Go par le porteur du projet le 2026-11-27 (« tout fonctionne »). Il demande d'identifier le lot suivant, de vérifier son périmètre, ses dépendances et l'existant, puis de le réaliser directement dans `mobile/` ; ce qu'une dépendance du serveur ou une décision de sécurité bloque doit être documenté, pas simulé. Restrictions : aucun changement du Web ni de Supabase, aucune migration, modification de données ni déploiement, aucune opération Git, aucune fausse donnée présentée comme réelle, aucune dépendance sans justification, aucun build ni export Android, Node portable de D: et surveillance des ressources.
  - Lot suivant d'après l'ordre validé (ADR-072, guide §7.4) : **M6, Société priorité 2** (productions, campagnes, catalogue, demandes du marché, notifications, profil), trop large pour un seul lot (formulaires longs, photos et voie C pour les productions, campagnes et produits). Les écrans Société n'étaient pas essayables sur téléphone (ADR-079 : pas d'aperçu Société, aucune session réelle).
  - Deux questions posées au porteur du projet le 2026-11-27, réponses : « Oui, étendre » l'aperçu de démonstration à l'espace Société ; première partie de M6 : « Demandes, notifications, profil ».
* **Décisions** :
  - **Périmètre M6.1** : demandes du marché et analyse territoriale, fiche d'une demande, proposition, refus (guide §2.3 S-04) ; notifications de la Société (S-07) ; profil de la société et sa modification, hors logo et mot de passe (S-08). Productions, campagnes et catalogue : suite de M6. Textes du Web repris mot pour mot, vérifiés par les tests (guide §7.11).
  - **Aperçu de démonstration étendu à l'espace Société** (modifie l'ADR-079) : second bouton de l'accueil « Aperçu de l'espace Société (démonstration) » ; l'interrupteur retient l'espace choisi et la garde d'espace n'ouvre que celui-là ; chaque espace n'expose que ses propres lectures. Mêmes garde-fous que l'ADR-077 : `__DEV__` seulement, aucune session, aucun réseau, aucune écriture (statut, annulation, livraison, refus, proposition, profil, marquage : refusés avec un avis), données marquées « démonstration » ou `DEMO-`, bandeau sur chaque écran Société (lot M4 compris). Hors aperçu : `NOT_CONNECTED`.
  - **Séparation des entités (Règle 3, BR-DEM-03)** : demande, proposition (réponse de la société), commande et notification gardent leurs types, contrats et écrans ; une proposition lie la demande à une production réelle de la société, sans réserver de stock.
  - **Contrats** : `MarketDemandService` (`getOverview`, `getDemand`, `refuse`, `propose`) ; `ProfileService.getCompanyProfile` et `updateCompanyProfile` ; notifications par le `NotificationService` du lot M5 (aucun contrat ajouté). `unconnected` répond `NOT_CONNECTED` à chacun (vérifié par un test). Voies : refus B, proposition C (notification par le serveur), modification du profil à arbitrer, logo et mot de passe C (hors lot).
  - **Contrôles de saisie** avec les messages exacts de `createDemandProposalAction` et de `CompanyEditProfileDrawer` ; le serveur refait tous les contrôles (droits de modification du profil : SEC-15) et ses messages sont affichés tels quels.
  - **Volumes par unité** (BR-FIN-04) : copie testée de `groupQuantitiesByUnit` du Web ; aucune addition entre unités.
  - **Aucun faux zéro** : indicateurs, onglets, compteurs et activité du profil après une lecture réussie seulement ; chaque lecture secondaire illisible signalée.
  - **Retours haptiques** (ADR-075) : quatre fichiers ajoutés à la liste du test ; jamais dans un effet.
  - **Aucune dépendance ajoutée** : logo (`expo-image-picker`) et copie de l'identifiant (`expo-clipboard`) reportés ; identifiants sélectionnables par appui long.
* **Anomalies du Web relevées** (non corrigées, arbitrage requis avant le branchement) :
  - Date de livraison estimée demandée par le formulaire de proposition, jamais enregistrée par `createDemandProposalAction`.
  - Demande refusée retirée de l'affichage, mais non exclue par `getCompanyGeneralDemands` : elle revient au rechargement.
  - « Grossiste » affiché quand la typologie du revendeur manque ; « Propriétaire du compte » écrit en dur dans le profil ; pays de repli (« RDC », « République Démocratique du Congo ») affiché quand il manque.
* **Conséquences** :
  - Les écrans Société des lots M4 et M6.1 s'essaient sur Expo Go par l'aperçu de démonstration ; avec une vraie connexion, après le branchement seulement.
  - À créer au branchement (après la validation de la sécurité, ADR-076) : lectures des demandes du marché (générales et ciblées, avec la réponse de la société), de la vue `v_market_demands_aggregated` et du profil ; liaison du refus (voie B), de la proposition (voie C) et de la modification du profil.
  - À décider : traitement des anomalies du Web ci-dessus ; voie de la modification du profil ; logo et mot de passe ; suite de M6 (productions, campagnes, catalogue).
  - Aucun export ni build Android ; aucun changement du Web, de Supabase, d'Auth, de Vercel ni des déploiements ; aucune dépendance ajoutée ; aucune commande Git.

### ADR-082 : Radiza Mobile — Lots M6.2 et M6.3 : Catalogue Produits, Productions et Campagnes de la Société sans Connexion
* **Date** : 2026-11-28 | **Statut** : Réalisé le 2026-11-28, vérifié par les tests (215/215) et TypeScript (0 erreur) ; **en attente de validation** par le porteur du projet et d'essai sur Expo Go ; non commité
* **Contexte** :
  - Lot M6.1 essayé sur Expo Go par le porteur du projet le 2026-11-28 : « Tous les parcours essayés fonctionnent correctement ». Il demande de livrer **ensemble** M6.2 (catalogue et productions) et M6.3 (campagnes), sans s'arrêter entre les deux, puis de vérifier la cohérence entre catalogue, productions et campagnes et la non-régression des lots M4, M5 et M6.1.
  - Périmètre : guide §2.3 S-02 (catalogue produits), S-03 (productions et récoltes) et S-05 (campagnes) ; règles BR-PROD-01 à 05, BR-PRD-01 à 07, BR-CMP-01 à 15. Restrictions : le serveur reste l'autorité ; aucun contournement d'une protection ; aucun changement du Web ni de Supabase (migrations, RPC, RLS, données distantes) ; aucun déploiement, aucune opération Git, aucune suppression de fichiers, caches ou sauvegardes ; aucune dépendance sans nécessité démontrée ; aucun build ni export Android ; Node portable de D: et surveillance du disque et de la mémoire ; aucune opération simulée comme réelle ; aperçu Société en mode développement seulement, données identifiées, toute écriture refusée, aucune fausse donnée dans Supabase.
* **Décisions** :
  - **Écrans M6.2** : catalogue produits (liste, ajout en deux étapes avec produit personnalisé privé, modification), productions (onglet, fiche, déclaration, modification ; statut, visibilité, archivage, suppression ; analyse des demandes de la production). **Écrans M6.3** : campagnes (onglet, fiche, assistant de création en cinq étapes, modification, ouverture, suspension, clôture, annulation, réouverture, report des dates d'une destination, partage du lien public, accès aux commandes de la campagne). Textes du Web repris mot pour mot, vérifiés par les tests ; textes propres au mobile listés dans les tests (guide §7.12 à §7.14).
  - **Séparation des entités (Règle 3)** : produit, production, campagne et commande gardent leurs types, contrats et écrans ; une production se déclare depuis l'espace Société (Règle 1) ; une campagne naît d'une production récoltée seulement (BR-CMP-10).
  - **Contrats** : `CompanyProductService` (`listMine`, `getCatalog`, `associate`, `createCustom`, `update`, `setActive`, `remove`), `CompanyProductionService` (`listMine`, `getMine`, `listProductOptions`, `create`, `update`, `setStatus`, `setVisibility`, `archive`, `remove`), `CompanyCampaignService` (`listMine`, `getMine`, `getFormContext`, `getEditContext`, `create`, `update`, `setStatus`, `reopen`, `postponeDestination`, `publicLink`). `unconnected` répond `NOT_CONNECTED` à chacun (vérifié par un test). Voies : catalogue B et C ; productions B (statut, visibilité, archivage) et C (création, modification, suppression) ; campagnes C (création, statut avec notification) et A (`update_campaign_with_destinations`, `reopen_campaign`, `update_destination_arrival_date`) ; disponibilité par `get_productions_campaign_availability`.
  - **Règles reprises du Web, comparées par test, jamais substituées au serveur** : verrous d'une production (`getProductionChangeBlocker`, BR-PRD-04-bis, BR-PRD-06, BR-PRD-07) ; statut effectif d'une campagne (`getEffectiveCampaignStatus`, BR-CMP-06) pour l'affichage, actions selon le statut enregistré ; réouverture (`campaignReopenRules.ts`, BR-CMP-05-bis, BR-CMP-09) ; contrôles des étapes de l'assistant (`CampaignForm.tsx`). Le volume disponible et les drapeaux d'engagement sont lus du serveur, jamais calculés sur le téléphone (BR-CMP-03-bis, BR-CMP-11) ; unité de la campagne = celle de la production (BR-CMP-13).
  - **Aperçu de démonstration (ADR-077, ADR-081) complété** : catalogue (trois produits dont un privé archivé), trois productions détaillées, trois campagnes de la production récoltée (ouverte, brouillon, clôturée), contextes de création et de modification, tous marqués « démonstration » ; chiffres cohérents entre catalogue, productions, campagnes, commandes de démonstration et tableau de bord (réservé 15,5 t et disponible 14,5 t, corrigés au tableau de bord). Toute écriture refusée avec un avis, partage compris (pas de page publique pour une campagne de démonstration). Hors aperçu : `NOT_CONNECTED`. Aucune donnée créée dans Supabase.
  - **Aucune dépendance ajoutée** : photos (`expo-image-picker`) laissées sur le Web, signalées sans bouton factice ; dates au clavier (JJ/MM/AAAA) ; partage par `Share` de React Native ; « Copier le lien » (`expo-clipboard`) non repris.
  - **Tests** : aide `tests/helpers/aliases.mjs` (alias `@/` et imports sans extension par `registerHooks` de `node:module`, sans dépendance) pour charger les modules de `src/domain/` sous Node ; 30 tests ajoutés (catalogue 6, productions 12, campagnes 12) ; listes de routes, de retours haptiques et d'aperçu mises à jour.
  - **Notifications (lot M6.1)** : inchangées ; une notification de campagne ou de production ouvre la liste, pas la fiche (comportement validé et verrouillé par un test).
* **Anomalies du Web relevées** (non corrigées, arbitrage requis avant le branchement ; traitées le 2026-11-29 par l'ADR-083) :
  - `getProductionDemandsAnalysis` additionne les quantités de demandes d'unités différentes (BR-FIN-04) ; le mobile présente l'analyse par unité.
  - `ProductionCard.tsx` reçoit `onArchive` sans afficher de bouton « Archiver ».
  - Unités différentes entre le catalogue produits et les productions.
  - Confirmation « Réactiver la campagne ? » affichée aussi pour ouvrir un brouillon.
  - Quantité minimale de commande enregistrée par les actions, sans champ dans `CampaignForm.tsx`.
* **Conséquences** :
  - Les écrans M6.2 et M6.3 s'essaient sur Expo Go par l'aperçu de démonstration ; avec une vraie connexion, après le branchement seulement.
  - À créer au branchement (après la validation de la sécurité, ADR-076) : lectures sous RLS du catalogue, des productions, des campagnes et de l'analyse ; liaison des voies A, B et C ci-dessus ; adresse publique des campagnes ; notes internes après la migration 035.
  - À décider : anomalies du Web ci-dessus ; liens des notifications de campagne et de production vers les fiches ; photos et calendrier natif (dépendances) ; écarts assumés (guide §7.12 et §7.13).
  - Aucun export ni build Android ; aucun changement du Web, de Supabase, d'Auth, de Vercel ni des déploiements ; aucune dépendance ajoutée ; aucune commande Git.

### ADR-083 : Mission Corrective Transversale Web + Mobile — Anomalies A1 à A5 et B1 à B5 des Lots M6.1, M6.2 et M6.3
* **Date** : 2026-11-29 | **Statut** : Réalisé le 2026-11-29 ; tests Web 156/156, tests mobiles 218/218, TypeScript mobile 0 erreur ; **essais physiques réussis le 2026-11-29 (Web avec les comptes de test, Expo Go) : fonctionnement confirmé par le porteur du projet** ; TypeScript Web complet relancé à la vérification finale : 0 erreur ; A1 partiellement corrigée (migration non exécutée) ; points A5 tranchés et appliqués au code Web et mobile le 2026-11-29 (section « Mission A5 — finalisation »), tests Web 172/172, mobiles 228/228, TypeScript Web et mobile 0 erreur, **en attente de validation et d'essai physique** ; repli « wholesaler » encore présent dans la base (intervention Supabase proposée, non exécutée) ; non commité, non déployé
* **Contexte** :
  - Dix anomalies relevées aux lots M6.1 (ADR-081), M6.2 et M6.3 (ADR-082) : A1 date de livraison estimée d'une proposition non enregistrée ; A2 demande refusée réapparaissant après rechargement ; A3 « Grossiste » affiché quand la typologie du revendeur manque ; A4 « Propriétaire du compte » écrit en dur dans le profil ; A5 pays supposé (« RDC ») quand il manque ; B1 analyse des demandes d'une production additionnant des unités différentes (prioritaire) ; B2 « Archiver » absent de la carte de production ; B3 listes d'unités différentes entre catalogue et productions ; B4 « Ouvrir » un brouillon de campagne confirmé par « Réactiver la campagne ? » ; B5 quantité minimale de commande sans champ de saisie.
  - Restrictions de la mission : corrections du code local Web et mobile seulement ; aucune migration, aucun changement du schéma, des politiques RLS, des fonctions, RPC, triggers, données ou paramètres Supabase ; aucune clé ni variable sensible touchée ; aucun déploiement ; aucune opération Git ; aucune suppression ; aucune fausse donnée ; aucun build ni export Android ; Expo Go non lancé automatiquement.
* **Arbitrages du porteur du projet (2026-11-29)** :
  - **A1** : retirer le champ du formulaire du Web plutôt que d'afficher une saisie jamais enregistrée ; migration proposée, non appliquée.
  - **B3** : une seule liste d'unités pour le catalogue, les productions et les demandes, Web et mobile : `tonne`, `sac_100kg`, `sac_50kg`, `sac_25kg`, `kg`, `carton`, `panier`, `cageot` (clés du référentiel national semé par la migration 014, plus « cageot »). Les anciennes valeurs (« sac 50kg », « sac 100kg ») restent affichées et proposées telles quelles, jamais converties (BR-FIN-04).
  - **B5** : quantité minimale de commande optionnelle, 1 par défaut, strictement positive et au plus égale à la quantité mise en vente (business-rules.md §12, tranché).
  - **A5** : correction de tout l'affichage du Web (espaces Société et Revendeur, commandes, page publique), pas seulement des écrans signalés.
* **Causes et corrections** :
  - **A1 — partiellement corrigée (persistance bloquée)** : `demand_responses` n'a aucune colonne de date ; `createDemandProposalAction` ne lisait pas le champ. Champ retiré de `CompanyDemandProposalModal.tsx`. Le mobile n'a jamais eu ce champ.
  - **A2 — corrigée** : le refus est bien enregistré (statut `refused`, autorisé par `guard_demand_response_write`, lisible sous RLS) mais `getCompanyGeneralDemands` ne l'excluait pas ; le Web ne filtrait que l'état local. Exclusion à chaque lecture (`excludeDemandsRefusedByCompany`, `src/lib/utils/marketDemands.ts`), donc aussi dans les compteurs du tableau de bord (« retirée de votre tableau de bord », comme l'annonce la confirmation). Mobile : `visibleMarketDemands` (même règle) dans l'écran Demandes du marché ; chiffres de démonstration du tableau de bord alignés (3 demandes actives, 23 t).
  - **A3 — corrigée** : repli `|| "wholesaler"` dans `CompanyDemandDetailView.tsx` et `ResellerProfileView.tsx` ; libellé neutre « Revendeur », ou « Non renseignée » dans le profil. Mobile déjà neutre.
  - **A4 — corrigée** : rôle lu dans `company_members.role` (page profil Société) et affiché par `companyMemberRoleLabel` (`src/lib/utils/accountDisplay.ts`) : propriétaire, administrateur, membre, « Non renseigné » ou « Indisponible » si la lecture échoue. Mobile : aucun rôle affiché (inchangé).
  - **A5 — corrigée pour l'affichage** : replis « RDC » / « COD » remplacés par les seules parties renseignées (`joinLocation`, `formatLocation`, « Localisation non renseignée ») dans les en-têtes des espaces, les profils Société et Revendeur, les fiches de demande, les commandes (cartes, tiroirs, fiches), le tiroir de campagne revendeur, la fiche production revendeur et la page publique. Mobile : `resellerLocationLabel` aligné sur `formatLocation`.
  - **B1 — corrigée** : `getProductionDemandsAnalysis` additionnait toutes les quantités et les affichait dans l'unité de la production. Nouvelle fonction pure `buildDemandAnalysisByUnit` (`unitSeries.ts`) : totaux par unité, parts par province seulement si une seule unité est en jeu, tri identique au mobile ; `ProductionDetailView.tsx` affiche les totaux par unité. Mobile : tri aligné (comparaison insensible à la casse) et test de parité avec le Web.
  - **B2 — corrigée** : `ProductionCard.tsx` recevait `onArchive` sans bouton. Bouton « Archiver » affiché sauf pour une production déjà archivée ; production engagée : bouton annoncé verrouillé (message `PRODUCTION_LOCK_MESSAGES.status`), refus maintenu par la vue et par `archiveProductionAction`.
  - **B3 — corrigée** : liste partagée `src/lib/utils/units.ts` (Web) et `mobile/src/domain/units.ts` (copie comparée par test), utilisée par `AddProductDrawer`, `EditProductDrawer`, `AdminProductModal`, `ProductionForm`, `DemandFormModal` et par les listes mobiles du catalogue, des productions et des demandes. Une production héritant de l'unité de son produit (ex. `sac_25kg`) la retrouve dans sa propre liste.
  - **B4 — corrigée** : confirmation dédiée « Ouvrir la campagne ? » pour un brouillon (Web et mobile, `openingAction`) ; « Réactiver la campagne ? » réservée à une campagne suspendue ; même statut visé (`active`).
  - **B5 — corrigée** : champ « Quantité minimale par commande » à l'étape 1 de l'assistant (Web `CampaignForm.tsx`, mobile `CampaignWizard.tsx`), récapitulatif à l'étape 5, valeur reprise en modification. Contrôle `parseMinOrderQuantity` (`src/lib/utils/campaignMinOrder.ts`, copie mobile comparée par test) dans le formulaire et dans `createCampaignAction` et `updateCampaignAction` (la modification n'avait aucun contrôle ; une saisie à 0 devenait 1 sans avertissement).
* **Laissé en l'état, documenté** :
  - `createProductionDemandAction` (`src/lib/actions/demands.ts`) écrit un identifiant de pays fixe quand la société n'a pas de pays : écriture de données, hors périmètre de la mission (A5 limitée à l'affichage).
  - Valeurs par défaut de formulaires (pays COD présélectionné par `GeographySelector` et `DemandFormModal`, typologie « wholesaler » à l'inscription et dans `ResellerEditProfileDrawer`, conforme au défaut de la colonne) : choix de saisie modifiables, pas des affichages supposés. *Retirées le 2026-11-29 par la mission A5 (section « Mission A5 — finalisation »).*
  - Objet interne `{ name: "RDC" }` de `src/app/dashboard/company/page.tsx` (non affiché) et composants non montés `ResellerProfileTerritoryCard`, `CampaignFormModal`, `ProductionFormModal`, `ProductionDrawer`.
  - Anciennes unités « sac 50kg » / « sac 100kg » éventuellement enregistrées : affichées et proposées telles quelles, jamais regroupées avec `sac_50kg` / `sac_100kg`.
* **Interventions Supabase proposées (non exécutées, validation requise)** :
  - **A1** : migration `ALTER TABLE public.demand_responses ADD COLUMN estimated_delivery_date DATE NULL;` (avec contrôle facultatif « date non passée » à la création), puis lecture et écriture dans `createDemandProposalAction`, les requêtes des propositions, `CompanyDemandProposalModal.tsx`, l'affichage côté revendeur et le contrat mobile. Le champ ne revient qu'après application.
  - **B3 (facultatif)** : après inventaire, harmonisation des anciennes valeurs « sac 50kg » / « sac 100kg » vers `sac_50kg` / `sac_100kg` par une migration documentée, seulement si le porteur du projet l'approuve (aucune conversion automatique sans accord).
  - **A5 (facultatif)** : retirer l'identifiant de pays fixe de `createProductionDemandAction` (refuser l'envoi ou demander le pays), décision métier à prendre. *Tranché et appliqué dans le code le 2026-11-29 (refus si le pays manque, section « Mission A5 — finalisation ») : aucune intervention Supabase nécessaire pour ce point.*
* **Vérifications** :
  - Tests Web `npm run test:unit` : 156/156 (16 ajoutés : 3 pour B1 dans `unitSeries.test.ts`, 13 dans `missionCorrective2026-11-29.test.ts`).
  - Tests mobiles `npm test` (Node 24 portable, `--test-concurrency=1`) : 218/218 (3 ajoutés : A2, B1, B5 ; tests d'unités, de commandes et de campagnes mis à jour, dont celui qui verrouillait la confirmation commune de B4).
  - TypeScript mobile : 0 erreur. TypeScript Web, projet complet : 2 erreurs dans `src/app/dashboard/reseller/productions/[id]/page.tsx` (variables retirées par la correction A5 encore utilisées), corrigées ; nouvelle vérification ciblée de cette page et de ses 593 fichiers importés avec la configuration du projet : 0 erreur. Projet complet non relancé : C: est tombé à 535 Mo libres pendant la première passe (fichier d'échange agrandi à 6,3 Go), puis 979 Mo.
  - Aucun essai sur le Web avec de vrais comptes ni sur Expo Go dans cette mission : tests automatisés ≠ validation physique.
* **Conséquences** :
  - Les anomalies relevées par l'ADR-082 sont traitées, sauf la persistance de A1 (migration en attente).
  - Aucune migration, aucun changement Supabase, aucun déploiement, aucune dépendance ajoutée, aucune commande Git.
* **Vérification finale et clôture (2026-11-29)** :
  - **Essais physiques** : réalisés par le porteur du projet sur le Web (comptes de test) et sur Expo Go ; fonctionnement confirmé. Tests déjà réussis non relancés (Web 156/156, mobile 218/218, TypeScript mobile 0 erreur).
  - **TypeScript Web complet** : commande officielle du projet (`tsc --noEmit -p tsconfig.json`, celle de `npm run typecheck`) relancée une fois, sous surveillance (arrêt si C: < 450 Mo ou mémoire virtuelle < 250 Mo, tas 1 536 Mo) : **code 0, aucune erreur**, 11 s, C: inchangé (1 045 Mo), mémoire virtuelle libre au plus bas 1 640 Mo. La configuration du projet est incrémentale (`incremental: true`) : les fichiers inchangés depuis la passe complète de 03:30 ont repris leurs diagnostics en cache, les fichiers modifiés depuis ont été revérifiés. Cache réécrit par ce passage : 970 fichiers au programme (384 du projet, page corrigée comprise), aucun fichier en attente de vérification, aucun diagnostic enregistré.
  - **A1, date de livraison estimée** : fonctionnalité **conservée, non abandonnée**. Champ retiré temporairement du formulaire du Web ; colonne `estimated_delivery_date DATE NULL` proposée pour `public.demand_responses` (data-model.md) ; migration **non exécutée**. Réintroduction inscrite au plan d'intégration Supabase (guide mobile §4.1) : migration d'abord, puis Web **et** mobile, avec enregistrement, lecture et affichage de la date (Société et Revendeur), tests et essai physique.
  - **A5, inspection statique (aucune modification)** :
    - `createProductionDemandAction` (`src/lib/actions/demands.ts:207`) : **attribution réelle de données, invisible pour l'utilisateur**. `demands.country_id` (NOT NULL, clé étrangère) reçoit le pays de la société productrice, sinon l'identifiant fixe `c719f958-b43c-4eff-97ec-b8aca0eae4a5`. Cet identifiant ne figure dans aucune migration : la ligne « COD » est créée par `gen_random_uuid()` (migration 001), donc l'identifiant dépend de la base ; sa correspondance avec la base de production n'a pas été vérifiée (aucune lecture de Supabase). Le repli ne sert que si la société n'est pas lue (`companies.country_id` est NOT NULL ; la politique `companies_select_active` ne laisse lire que les sociétés actives, ou la sienne) ; ailleurs, l'insertion serait refusée par la clé étrangère. Le pays vient de la société, la province du revendeur.
    - `src/lib/actions/auth.ts:443-447` (fin d'onboarding) : **attribution réelle et silencieuse** : une typologie absente ou invalide devient « wholesaler », alors que `updateResellerProfileAction` (`resellerProfile.ts:206`) refuse une typologie invalide. Le mobile reproduit ce comportement (`normalizeResellerType`, `validation/access.ts:57`). Défaut de la colonne `resellers.reseller_type` : `'wholesaler'` (schéma, inchangé).
    - **Valeurs techniques de formulaire, visibles et modifiables** : pays « COD » présélectionné par `GeographySelector` (onboarding ; la première province est aussi présélectionnée) et `DemandFormModal` (pays du revendeur d'abord, sinon COD, sinon le premier) ; mobile `GeographyFields` et `DemandForm` ; typologie « wholesaler » présélectionnée par `OnboardingForm` (Web l.54, mobile l.40) et par `ResellerEditProfileDrawer` ou l'écran mobile `profile/edit` seulement si la typologie actuelle n'a pas pu être lue. Elles deviennent des données si l'utilisateur valide sans changer le choix.
    - **Sans effet** : objet interne `{ name: "RDC" }` du tableau de bord Société (`page.tsx:466`), jamais affiché (`CompanyDemandGeoChart` n'affiche ni le pays ni la province de ces demandes) ; valeurs par défaut de `ResellerProfileTerritoryCard`, composant non monté.
  - **Arbitrages métier encore nécessaires** :
    1. Identifiant de pays fixe de `createProductionDemandAction` : le garder, déduire le pays de la province de livraison (`provinces.country_id`), le chercher par code côté serveur, ou refuser l'envoi quand le pays est inconnu.
    2. Typologie absente ou invalide à l'onboarding : garder « wholesaler » ou refuser avec un message (comme la modification du profil), Web et mobile.
    3. Présélections visibles (pays COD, première province, « wholesaler ») : les garder pour la V1, limitée à la RDC, ou imposer un choix explicite.
  - **Périmètre confirmé** : aucune opération sur Supabase (schéma, données, RLS, RPC, fonctions, paramètres ; aucun outil Supabase appelé), aucune migration créée, modifiée ni exécutée (aucun fichier de `supabase/` modifié depuis le 2026-11-28), aucune commande Git, aucun déploiement Vercel. Seul effet de la vérification : le cache `tsconfig.tsbuildinfo` (ignoré par Git) réécrit par `tsc`.
* **Mission A5 — finalisation des règles de pays et de type de revendeur (2026-11-29)** :
  - **Décisions du porteur du projet** (tranchent les trois arbitrages ci-dessus) : (1) demandes sur production : plus d'identifiant de pays fixe, seul le pays réellement enregistré pour la société est utilisé, sinon refus avec un message demandant de compléter le profil, sans pays inventé ni déduit ; (2) type de revendeur : plus de « wholesaler » attribué en silence, choix explicite exigé avec un message, valeurs autorisées inchangées, profils existants non modifiés ; (3) pays et province : plus de présélection enregistrable sans action de l'utilisateur, état neutre « Sélectionner un pays » / « Sélectionner une province », choix explicite exigé, une valeur déjà enregistrée peut être proposée en indiquant sa provenance, jamais de COD ni de province attribués automatiquement. Règles : business-rules.md **BR-DEM-05**, **BR-RES-04**, **BR-GEO-04**.
  - **(1) Pays des demandes sur production — corrigé** : `createProductionDemandAction` prend le pays par `productionDemandCountry(production.company)` (`src/lib/utils/territorySelection.ts`) et refuse avant toute écriture s'il manque (message `PRODUCTION_DEMAND_COUNTRY_MISSING`) ; l'identifiant `c719f958-…` n'existe plus dans le code. La province de livraison est celle du formulaire : la reprise silencieuse de la province du profil quand le formulaire n'en transmet aucune est retirée (refus « Veuillez spécifier votre province de livraison. »). Mobile : `ProductionDemandInput` n'envoie aucun pays, la règle serveur s'applique (commentaire du contrat).
  - **(2) Type de revendeur — corrigé dans l'application** : `parseResellerType` (`src/lib/utils/resellerType.ts`) dans `completeOnboardingAction`, avant l'appel à `complete_user_onboarding` ; `OnboardingForm` sans type présélectionné (état « Sélectionner un type d'activité ») ; `ResellerEditProfileDrawer` reprend le type enregistré, sinon état neutre et refus à l'envoi. Mobile : `DEFAULT_RESELLER_TYPE` et `normalizeResellerType` retirés de `validation/access.ts`, remplacés par `parseResellerType` (refus avec le même message) ; `OnboardingForm` sans choix coché ; `profile/edit` et `validateGeneralProfile` acceptent l'état vide et exigent un choix. Profils existants : aucun type modifié ni réattribué.
  - **(3) Pays et province — corrigé** : Web `GeographySelector` (prop `defaultCountryCode` retirée, plus de COD ni de première province), `DemandFormModal` (pays et province du profil seulement s'ils figurent dans les listes, provinces filtrées par pays, province vidée au changement de pays, indication « Prérempli avec le territoire enregistré dans votre profil »), `ProductionDemandModal` (province du profil ou vide), `DemandResponsesModal` (province de la demande ou vide, indication de provenance). Mobile : `GeographyFields`, `DemandForm`, écran de demande sur production, écran d'acceptation d'une proposition ; constante `DEFAULT_COUNTRY_CODE` retirée de `domain/geography.ts` ; textes partagés dans `mobile/src/domain/territorySelection.ts` (comparés au Web par test). Inchangés : `ResellerEditLocationDrawer` (province enregistrée, déjà sans repli) ; commandes de campagne (province du profil exigée par la règle d'éligibilité régionale, donnée réelle et non présélection) ; destinations de campagne (vides à la création) ; composant non monté `ResellerProfileTerritoryCard` (valeurs par défaut « RDC » / « COD » sans effet, non modifié).
  - **Blocage de schéma** : aucun pour (1) : la demande est refusée au lieu d'être insérée sans pays (`demands.country_id` et `companies.country_id` sont NOT NULL). Limite connue : une société non lisible par le revendeur (politique `companies_select_active` : société inactive) donne le même refus que si le pays manquait.
  - **Reste côté base (non modifié, mission sans intervention Supabase)** : la fonction `complete_user_onboarding` (dernière définition : migration 20261013000027, `SECURITY DEFINER`, exécutable par `authenticated`) garde `p_reseller_type … DEFAULT 'wholesaler'`, `COALESCE(NULLIF(TRIM(p_reseller_type), ''), 'wholesaler')` et le remplacement d'une valeur invalide par `'wholesaler'` ; la colonne `resellers.reseller_type` garde `DEFAULT 'wholesaler'`. Un appel direct à la fonction, hors application, peut donc encore enregistrer « wholesaler » sans choix.
  - **Interventions Supabase proposées (non exécutées, validation requise)** : migration redéfinissant `complete_user_onboarding` sans valeur par défaut pour `p_reseller_type` et levant une erreur (`RAISE EXCEPTION`) pour un revendeur dont le type est absent ou hors des quatre valeurs, au lieu du repli ; facultatif : `ALTER TABLE public.resellers ALTER COLUMN reseller_type DROP DEFAULT;` (la contrainte NOT NULL et le CHECK des quatre valeurs restent). Aucune donnée existante à modifier. Essai sur banc local avant toute application.
  - **Vérifications** : tests Web `npm run test:unit` **172/172** (16 ajoutés dans `tests/unit/missionA5PaysTypeRevendeur.test.ts` : cas absent, invalide et renseigné des trois décisions, contrôle de l'ordre refus/écriture dans les actions, absence de l'identifiant fixe et des présélections) ; tests mobiles **228/228** (9 ajoutés dans `tests/territory-reseller-type.test.mjs`, parité des textes et des verdicts avec le Web ; `access-validation.test.mjs` : test du repli remplacé par des tests de refus, 1 ajouté) ; TypeScript Web complet (commande officielle, sous surveillance) : code 0, aucune erreur, 19 s, C: au plus bas 1 040 Mo ; TypeScript mobile : code 0. Aucun build Android, Expo Go non lancé, aucun essai physique dans cette mission.

### ADR-084 : Audit Complet et Préparation de l'Intégration Supabase de Radiza (Web + Mobile)
* **Date** : 2026-11-29 | **Statut** : Audit réalisé en lecture seule ; recommandations proposées, **aucune appliquée** ; décisions du porteur du projet attendues
* **Contexte** : avant de brancher Radiza Mobile sur Supabase, le porteur du projet demande un audit complet (sécurité, migrations, architecture Web et mobile, plan d'intégration, feuille de route) sans modification du code, sans migration, sans opération Supabase, sans déploiement et sans commande Git.
* **Sources** : les 34 migrations du dépôt (analyse statique complète), `supabase/pending/` (034 à 037), `supabase/operations/` (C1), 25 tests SQL, code Web (`src/lib/actions`, `src/lib/queries`, `src/app`, `middleware.ts`) et mobile (`mobile/src/services`, `domain`, `preview`, `app`), Memory Bank. Seul relevé de l'état réel de la base : 2026-11-24 (ADR-076), **non revérifié** ; tout écart postérieur est « à vérifier sur Supabase ».
* **Documents créés** :
  - `docs/supabase-integration-audit.md` : état général, constats S-01 à S-15 avec niveaux de preuve, tableau des migrations (état documenté et état réel), procédure sécurisée en sept étapes, anomalies à préserver, cartographie des fonctionnalités, tables, RPC et canaux.
  - `docs/supabase-integration-roadmap.md` : architecture cible, 9 phases et 34 lots, statut des lots M1 à M6.3, fonctionnalités reportées, estimation de 28 à 42 missions, décisions attendues, première mission.
* **Constats principaux** :
  - Fondations RLS et RPC solides pour les commandes, le stock et la livraison (migrations 030 à 032).
  - Connus, préparés, non appliqués : S-01 notes internes lisibles (035/036), S-02 dépôts lisibles par `anon` (034), S-03 `products_select_active` du dépôt (037), S-14 historique divergent (C1).
  - **Nouveaux** : S-04 (gravité élevée) écritures directes des revendeurs sur `demands` non encadrées (statut, type, production, société ciblée, pays et province modifiables par l'API ; BR-DEM-05 contournable) ; S-07 création de campagne non atomique ; S-08 borne haute de la quantité minimale (B5) contrôlée seulement par le Web ; S-09 fonctions d'aide interrogeables avec un identifiant arbitraire ; S-10 stock de toute campagne lisible par tout utilisateur connecté ; S-11 chemins Storage non rattachés à la société ; S-12 zones de livraison lisibles par `anon`, brouillons compris.
  - Toujours ouverts : S-05 repli `'wholesaler'` en base ; S-06 middleware non compilé ; S-13 aucune sauvegarde complète.
  - Le Web local ne peut pas être déployé avant la 035 (il lit `company_product_private_notes`).
  - Mobile : aucune bibliothèque Supabase ni variable d'environnement ; aucune fonctionnalité sur données réelles.
* **Recommandations (proposées, non appliquées)** :
  - Descendre en base les règles qui ne vivent que dans les actions serveur du Web, pour qu'elles valent aussi pour le mobile : MP-2 (onboarding sans repli), MP-3 (RPC des demandes puis `REVOKE INSERT, UPDATE ON demands FROM authenticated`), MP-4 (RPC de création de campagne), MP-5 (borne de la quantité minimale) ; puis MP-6 (durcissements faibles), MP-7 (chemins Storage), MP-1 (date de livraison estimée, A1).
  - Canaux du mobile : lecture directe sous RLS ; RPC pour toute écriture multi-table, transactionnelle ou porteuse de règle ; écriture directe seulement sur une table protégée par colonnes autorisées et déclencheurs ; route `/api/mobile/v1` seulement pour un secret serveur (signature Cloudinary), avec le jeton de l'utilisateur et jamais `service_role`. La voie C du guide mobile (§4) se réduit en conséquence.
  - Ordre : sauvegarde → relevé de l'état réel → décisions → 034 → 037 → 035 → déploiement du Web local → 036 → MP-2 à MP-5 → socle mobile → espaces Revendeur et Société → fonctionnalités reportées → recette et publication.
* **Décisions attendues du porteur du projet** : sauvegarde complète ; autorisation et outil du relevé en lecture seule ; rapprochement A ou A + B ; accès de l'administration aux notes ; environnement d'essai (projet unique ou second projet) ; application de 034, 035, 037 puis 036 ; priorité de MP-1 à MP-7 ; déplacement du middleware ; photo du revendeur (Cloudinary ou Storage) ; dépendances mobiles (D-M6) ; URL de redirection `radiza://` ; validation formelle de M4, M6.2 et M6.3.
* **Première mission recommandée** : sauvegarde complète et relevé de l'état réel en lecture seule (lots 0.1 et 0.2 de la feuille de route), sans aucune écriture.
* **Périmètre respecté** : aucun fichier source Web ou mobile modifié ; aucune migration créée, modifiée ni appliquée (propositions SQL dans la documentation seulement) ; aucun outil Supabase appelé ; aucun déploiement ; aucune commande Git ; aucune suppression. Scripts d'analyse statique dans le dossier temporaire de la session seulement.

### ADR-085 : Mission 0-I — Kits de Sauvegarde, de Restauration, de Relevé et de Revue ; Usage du Projet Supabase Actuel
* **Date** : 2026-12-01 | **Statut** : Kits préparés et essayés en local ; **validée par le porteur du projet le 2026-12-03** (lots A1 à A5 réalisés et validés, restauration prouvée par le lot 0.1c) ; à la date de l'ADR, rien n'avait été exécuté sur Supabase
* **Décisions du porteur du projet** (texte de la mission) :
  - Le projet Supabase actuel contient **uniquement des comptes et des données de test créés par le porteur du projet** ; il n'y a aucun utilisateur métier réel (déclaration du porteur du projet, non vérifiée par un relevé).
  - Ce projet **peut continuer à servir aux développements et aux essais** ; aucune restriction artificielle de cet usage pour les prochaines missions. Cela répond à la partie (a) de D-06.
  - Le changement d'environnement sera réexaminé **quand le porteur du projet signalera l'arrivée de vrais utilisateurs ou de vraies données métier**. D-06 (b) reste à décider avant la mise en service.
  - Lecture retenue pour la feuille de route, non réécrite sur consigne : ce signal déclenche la limite du §12.3, point 3. La confirmation avant chaque séance (§12.4, n° 9) n'est pas une condition pour utiliser le projet. Les autres protections (sauvegarde avant une migration, portes, autorisations) ne changent pas.
  - Téléchargement de PostgreSQL 17.11-5 pour Windows (archive EDB, 382 Mo) sur D: autorisé pour préparer et essayer les kits ; extraction simple, sans installation, service ni droits d'administrateur. Cela ne vaut pas autorisation d'une restauration réelle ni d'un relevé.
* **Livrables** (hors dépôt) : `D:\radiza-kits-supabase\` (commencer par `00-LISEZMOI.md`) : kit A (sauvegarde aux formats personnalisé et SQL, SHA-256, Storage, second support sur un autre disque physique), kit B (restauration locale R1), kit C (18 fichiers SQL en lecture seule, comparaison au 2026-11-24), kit D (tableau des 45 fonctions `SECURITY DEFINER`, sans verdict), procédures et gabarits.
* **Essais** : 156 sur 156, sur une base locale jetable supprimée depuis (A 39, B 42, C 42, D 17, scripts communs 16). Non essayés : connexion à Supabase, restauration de la vraie archive, vrai SQL Editor et vrai Storage, copie réelle sur un second support, chiffrement BitLocker, saisie au clavier (`essais\RESULTATS.md`).
* **Constats** (aucune correction ; présence en production à confirmer par le relevé) :
  - `base.dump` contient les réglages de la base et des rôles, même si `pg_restore --list` ne les montre pas : il faut la traiter comme un fichier secret. La copie restaurée ne les reprend pas.
  - **OBS-1** (essai local) : `guard_campaign_business_rules` passe avant `guard_campaign_consistency` et avant le contrôle RLS en écriture ; son message d'erreur montre à une société les volumes total et engagé d'une production d'une autre société, même privée.
  - **OBS-2** (essai local pour le prix, lecture pour le statut) : `create_order_from_demand_response` contrôle le statut et le prix avant le propriétaire de la demande ; son message d'erreur les montre à un revendeur étranger à la demande.
  - **OBS-3** (essai local) : `demand_response_target_is_valid`, exécutable par tout utilisateur connecté, ne contrôle pas l'appelant. Le déclencheur `guard_demand_response_write` (`INVOKER`) a besoin de ce droit : un simple `REVOKE` bloquerait les propositions.
  - OBS-1 à OBS-3 exigent de connaître l'identifiant (UUID) de l'objet. Ils complètent S-09 et S-10 sans modifier l'audit (ADR-084) ; leur traitement (MP-6, ou MP-8 et suivantes) est à décider après le relevé.
  - `lookup_order_for_delivery` renvoie le jeton du QR à la société vendeuse, contrairement au §5.11 (lecture du code) : à examiner pendant la revue.
* **Décisions encore attendues** : D-01 (volume chiffré et second support), D-02 (restauration), D-03 (méthode du relevé).
* **Suite** : lot 0.1b, par le porteur du projet (sauvegarde), puis mission 0-II, avec deux autorisations distinctes (restauration locale, lecture de la production).
* **Suivi du 2026-12-03** : mission validée par le porteur du projet. Kit C corrigé à sa demande pendant la préparation du lot 0.2b : le relevé 10 ne lit plus aucun message d'exécution `pg_cron` (statut et horaires seulement) et remplace une commande contenant un motif sensible par son empreinte. Le banc d'essai crée désormais la base `prod_imitee`, que l'en-tête de `preparer-banc.ps1` annonçait sans la créer. Kit rescellé ; C1 non lancé.
* **Périmètre respecté** : aucune connexion à Supabase, aucune migration créée ou appliquée, aucun code Web ou mobile modifié, aucune configuration changée, aucune commande Git, aucun déploiement, aucun secret demandé.

---

### ADR-086 : Décisions du Propriétaire du 2026-12-03 sur les Missions A et B (D-15, D-16, 038, OBS-4, 0.2c, Lot 0.3, Second Support, Adresse Publique de la Société)
* **Date** : 2026-12-03 | **Statut** : Décisions rendues par le porteur du projet ; travaux qui en découlent faits en local et en attente de validation. Aucune migration appliquée, aucune donnée de production modifiée, aucun déploiement, aucune commande Git. Pilotage : `docs/pilotage-missions-A-B.md`.
* **Décisions du porteur du projet** (message du 2026-12-03) :
  1. **D-15** : installation de `@supabase/supabase-js` et `expo-secure-store` autorisée après contrôle de compatibilité avec Expo SDK 58 ; socle réel du mobile (client, session, stockage sécurisé) à préparer et à tester.
  2. **D-16** : aucune option choisie (W, L ou O) ; comparaison de leurs conséquences sur le Web, le mobile, Supabase et les liens d'inscription et de réinitialisation demandée, avec une architecture unique.
  3. **Migration 038** : préparation technique et résultats des essais locaux validés ; **application en production non validée**. Placement « après G1, avec MP-6 » conservé, dépendances et ordre à vérifier. Volet du jeton du QR présenté à part (comportement actuel, risque, effet sur la livraison, comportement proposé). **Aucune suppression de cette fonctionnalité sans validation.**
  4. **Revue `SECURITY DEFINER`** : consolidation des 46 fonctions et verdicts justifiés à poursuivre ; **OBS-4 reste ouvert** jusqu'à ce que le rôle exact du jeton du QR et les conséquences de son exposition à la Société soient compris.
  5. **Lot 0.2c** : accepté comme résultat d'analyse, en gardant la distinction entre constats vérifiés et propositions ; mises à jour documentaires à préparer avec traçabilité.
  6. **Lot 0.3** : préparation autorisée (D-01 à D-06, D-28), sans bloquer le travail applicatif.
  7. **Second support** : transfert reporté ; aucun démontage, aucune destruction, aucune copie supplémentaire.
  8. **Adresse publique de la Société** : séparée de l'adresse privée du compte ; champ distinct, renseigné et contrôlé par la Société ; l'adresse de connexion n'y est jamais copiée automatiquement.
  9. **Mission B** : priorité au service de profil, au flux et aux campagnes du Revendeur, branchés sur les données réelles quand le socle le permet ; dépendances à l'authentification et aux migrations à identifier.
  10. Interdits maintenus : aucune connexion de modification à la production, aucune migration appliquée, aucune modification des données de production, aucun déploiement sans autorisation explicite.
* **Mise en œuvre locale** (détail : pilotage § 8) :
  - D-15 : `@supabase/supabase-js` 2.120.0 et `expo-secure-store` 58.0.3 installés ; vrai client câblé, flux PKCE ; sans configuration, le mobile garde l'implémentation non connectée. 271 tests mobiles réussis, `tsc` sans erreur.
  - Services Supabase du mobile : profil, flux et campagnes du Revendeur (en plus de l'authentification, de la géographie et des notifications) ; règles copiées du Web avec tests de parité.
  - Décision 8 : Web (`CompanyProfileView`) et mobile (`companyContactEmail`) n'affichent plus l'adresse du compte à la place de l'adresse publique ; MP-2 préparée (`supabase/pending/20261203000039_mp2_onboarding_type_explicite.sql`) : `complete_user_onboarding` n'alimente plus `companies.email` et refuse un type de revendeur absent ou invalide (S-05) ; banc local 8/15 → 15/15 → 8/15 après retour arrière. Adresses déjà copiées en production : décision distincte.
  - 038 : ordre vérifié ; elle redéfinit `guard_campaign_business_rules`, que MP-5 modifie aussi : bloc « 038 puis MP-6 » proposé après G1 et avant MP-5 (pilotage § 10.1).
  - OBS-4 : en V1, le jeton identifie la commande au retrait sans prouver la remise (FUT-04) ; recommandation A (rôle d'identification conservé), décision attendue (pilotage § 10.2).
  - D-16 : architecture proposée « liens https du Web vérifiés par `token_hash` » (pilotage § 9).
  - Lot 0.3 : fiche de décision préparée (pilotage § 11).
* **Décisions encore attendues** : D-16 ; rôle du jeton du QR ; ordre « 038 puis MP-6 avant MP-5 » ; verdicts des 46 fonctions ; D-01 à D-06 et D-28 ; acceptation de MP-2 ; adresses déjà copiées dans `companies.email` ; repli du téléphone de la société ; consignation de `rls_auto_enable` ; second support.

---

### ADR-087 : Décisions de Référence du Propriétaire du 2026-12-06 (OBS-4, Ordre 038 → MP-6 → MP-5, D-04, D-05, D-28, D-10, `rls_auto_enable`) et Travaux Locaux qui en Découlent
* **Date** : 2026-12-06 | **Statut** : Décisions rendues par le porteur du projet **pour la préparation locale** ; elles **ne constituent pas une autorisation d'application en production**. Travaux faits en local, en attente de validation. Aucune connexion à Supabase, aucune migration appliquée, aucune donnée de production modifiée, aucun déploiement, aucune commande Git, volumes R: et S: et sauvegardes non touchés, aucune destruction. Pilotage : `docs/pilotage-missions-A-B.md` § 5.2, § 5.3 et § 15.
* **Décisions du porteur du projet** (message du 2026-12-06) :
  1. **OBS-4** : clos dans la revue `SECURITY DEFINER`, **pour les vérifications locales** (option A, banc 14/14 dans les sept états) ; la clôture ne dit pas qu'une correction est appliquée en production.
  2. **Ordre 038 → MP-6 → MP-5** : conservé comme ordre technique proposé.
  3. **D-04** : variante **A + B** du rapprochement de l'historique (34 lignes, une par fichier).
  4. **D-05** : **aucun accès** de l'administration aux notes privées des produits (035 telle qu'écrite).
  5. **D-28** : les six corrections documentaires sont autorisées.
  6. **D-10** : contrôle principal (garde) **et** filet en base (contrainte) ; contrôle préalable des données existantes obligatoire ; migration bloquée si des lignes sont invalides.
  7. **`rls_auto_enable()`** : verdict et justifications consignés dans la revue `SECURITY DEFINER`, avec les preuves conservées.
  8. **PKCE** : installation d'`expo-crypto` **non validée** ; vérification complète demandée (version d'Auth, génération du vérificateur, calcul du défi, comportement sans WebCrypto, suffisance d'`expo-crypto` ou besoin d'un polyfill, garantie d'un aléa sûr et d'un S256 sans repli) ; dépendances inchangées.
  9. **Coordonnées recopiées** : inventaire en lecture seule, sans afficher de valeurs (e-mail recopié, téléphone recopié, sociétés modifiées ou non, chevauchements) ; requête de correction présentée avec son périmètre et ses garanties ; aucune correction lancée ; V1 ou V2 choisie après examen de l'inventaire.
  10. **Ordre de MP-2** : conséquences des deux ordres à expliquer avant de le fixer.
  11. **Mission B** en local : lectures de la Société, lectures des demandes du Revendeur, page `/auth/confirm`, tests des parcours ; permissions réelles, accès refusés et erreurs métier vérifiés.
* **Mise en œuvre locale** (détail : pilotage § 15) :
  - Revue `SECURITY DEFINER` : OBS-4 clos pour les vérifications locales (§ 4.5, rejeu sur la production prévu à G1) ; verdict « justifié » de `rls_auto_enable` consigné avec cinq justifications et ses preuves (§ 4.7).
  - D-28 : six corrections appliquées (`test-environment-setup.md` § 6, `security-rules.md`, `mobile-development-guide.md` § 5.8), chacune marquée « correction D-28, ADR-087 ».
  - D-10 : contrôle préalable ajouté en tête de MP-5 (blocage `check_violation`, aucune modification) ; validation de la contrainte inconditionnelle ; banc combiné inchangé aux sept états et phase « blocage » prouvée (empreinte du schéma identique).
  - PKCE : faits établis dans auth-js 2.120.0 ; `expo-crypto` ~58.0.8 nécessaire mais pas suffisant tel quel (pas de `crypto.subtle`) ; adaptateur local `installWebCrypto` ; aucun polyfill tiers ; garde renforcée (fournisseur natif exigé sur le téléphone, vecteur RFC 7636, contrôle de l'aléa) ; tests unitaires faits, essais Expo Go et build de production définis (pilotage § 15.1).
  - MP-2 : ancien Web vérifié (type présélectionné, téléphone public prérempli avec le numéro du compte) ; les quatre combinaisons Web × base fonctionnent ; recommandation **W1 → MP-2 → correction des données** ; incohérence du rapport du 2026-12-03 reconnue (pilotage § 15.2).
  - Coordonnées : inventaire en seize lignes de nombres et correction à nombres attendus obligatoires (mode aperçu, une seule instruction, `ROLLBACK`) ; banc de sept sociétés exact, refus en cas d'écart prouvé (pilotage § 15.3).
  - Mission B : cinq contrats de lecture du mobile écrits et activés (catalogue, productions, campagnes de la Société, demandes du marché, demandes du Revendeur) ; banc des permissions réelles 90/90 avant et après 038 → MP-6 → MP-5 ; Web : route `/auth/confirm` (non déployée).
  - Tests : mobile 304/304, `tsc` 0 ; Web 180/180, `tsc` 0.
* **Décisions encore attendues** : `expo-crypto` ; confirmation de l'ordre de MP-2 ; exécution de l'inventaire puis V1 ou V2 ; lecture de l'analyse agrégée des demandes par les revendeurs (BR-MKT-01) ; § 5 facultatif de la 038 ; build de production pour le diagnostic PKCE ; second support ; G0 et suivantes.

---

### ADR-088 : Consignation des Décisions de la Porte G0 (D-01 Sauvegarde, D-02 Restauration, D-03 Relevé, D-06 Projet Unique et Données de Test) et Préparation de la Séance 1
* **Date** : 2026-12-07 | **Statut** : **Décisions du porteur du projet du 2026-12-07 consignées** (deux messages du même jour : indications pour D-01, D-02, D-03 et D-06 a, puis décisions sur D-01 et D-06 et autorisation des corrections documentaires). **D-01, D-03 et D-06 (a) rendues ; D-02 rendue pour la restauration, avec deux écarts ouverts (E-02, E-03) et deux propositions non décidées (P-02a, P-02b).** **Cet ADR ne franchit pas G0 et n'autorise pas la séance 1**, qui reste soumise à l'autorisation expresse du porteur du projet. Mission documentaire et locale : aucune connexion à Supabase, aucune sauvegarde ni aucun relevé de production, aucune migration, aucune donnée modifiée, aucun déploiement, aucune commande Git ; rien supprimé, déplacé, démonté ni verrouillé (R:, S:, `S:\r1`, `S:\r2`, sauvegardes, copies, fichier d'échange). Pilotage : `docs/pilotage-missions-A-B.md` § 11, § 17.4 et § 18 (propositions P-01 à P-04 au § 18.3).
* **Contexte** : G0 (feuille de route § 4.1) demande une sauvegarde complète vérifiée (intégrité et restauration, ou risque accepté par écrit, D-02), le relevé du jour comparé, les dérives arbitrées et les décisions D-01 à D-05 et D-06 (a) rendues. D-04 et D-05 sont rendues (ADR-087). Cet ADR consigne D-01, D-02, D-03 et D-06.
* **Statuts employés** : *confirmé* = fait établi par un rapport validé ou par un contrôle refait ; *décidé* = décision du porteur du projet ; *consigné* = fait déclaré par le porteur du projet, inscrit ici ; *proposé* = proposition de l'agent, non approuvée.

* **D-01 — Sauvegarde**
  - **Décision** :
    1. sauvegarde par le kit A, exécutée par le porteur du projet (mot de passe tapé par lui), avec PostgreSQL 17.11 portable sur D:, dans le volume chiffré R: (BitLocker) — *confirmé* (pratique du lot 0.1b) ;
    2. **règle de fraîcheur : « Une sauvegarde du jour doit être réalisée avant toute séance qui écrit en base de données. »** — *décidé* (2026-12-07) ;
    3. **supports** : **aucun support externe indépendant n'est disponible** à ce jour ; **l'utilisation de D: est autorisée pour conserver une copie supplémentaire des sauvegardes** ; **D: n'est pas un support indépendant** : il est sur le même disque physique que R: et C: (disque 0), si bien que cette copie ne protège ni contre la panne, ni contre la perte, ni contre le vol du disque ; **le risque résiduel est accepté temporairement** par le porteur du projet pour permettre la poursuite du projet ; le recours à un véritable support indépendant reste une amélioration à réaliser ultérieurement (aucune échéance fixée) ; aucune copie existante n'est supprimée — *décidé* (2026-12-07).
  - **Faits et preuves** :
    - sauvegarde complète `R:\sauvegardes-radiza\2026-12-02_225833Z` : A1 à A4 le 2026-12-02 (67 tables, 896 lignes, 18 fichiers Storage ; A3 code 0) ; configuration remplie, validée, scellée et A3 relancé conforme le 2026-12-03 (`changelog.md`, lot 0.1b). Sceaux : `base` `7f1fc22c…bed5`, `configuration` `54b4ae86…f3ec`, `storage` `50f95a28…6b6a` ; `base.dump` `62fc417f…6ba2` (`docs/mission-0-II-restauration-locale-report.md` § 11) — *confirmé* ;
    - copie A5 du conteneur chiffré : `D:\radiza-chiffre\copies\2026-12-03\radiza-sauvegardes.vhdx`, SHA-256 identique à l'original le 2026-12-03 (`83ce367c…dbab`, `changelog.md`). **Empreinte recalculée le 2026-12-07 par l'agent, en lecture seule : `83ce367c778d254bc5b2c33ee1b1f016ecacf7a30ee6e66d182873f12a37dbab`, conforme** — *confirmé*. Cette copie contient la sauvegarde du 2026-12-02, pas le relevé du 2026-12-03, écrit ensuite sur R:.
  - **Réserves et écarts** :
    - **E-01 : aucun support indépendant** (critère « une copie vérifiée (A5) se trouve sur un autre disque physique, rangé ailleurs » de la procédure A, § 9, non rempli). **Risque accepté temporairement par le porteur du projet le 2026-12-07** : l'écart reste ouvert, il n'est pas résolu.
    - **Incohérence documentaire corrigée** (P-04, autorisée et appliquée le 2026-12-07) : `docs/mission-0-II-second-support-procedure.md` (§ 1, § 4, § 5 étape 6, § 9) laissait croire que le téléphone portait la copie A5, alors que `changelog.md` (lot 0.1b) indique que le transfert « sera effectué ultérieurement ». Aucune copie hors du poste n'a jamais été faite ni vérifiée ; la procédure est corrigée en ce sens.
  - **Actions restantes** : sauvegarde du jour à la séance 1 (règle de fraîcheur) ; copie supplémentaire du conteneur sur D: à la fin de la séance 1 (script `D:\radiza-seance-1\copier-conteneur-sur-D.ps1`, H1 = H2 = H3) ; support indépendant : amélioration ultérieure.
  - **Statut** : **rendue** ; E-01 *ouvert, risque accepté temporairement*.

* **D-02 — Restauration**
  - **Décision** : restauration R1 complète (`auth` compris) de la sauvegarde du 2026-12-02 sur un volume chiffré dédié, S: (BitLocker), avec des sorties limitées aux nombres, empreintes et définitions — *confirmé* (lot 0.1c et B3 validés le 2026-12-03). **Conservation de la copie et fichier d'échange : non tranchés** ; les écarts restent ouverts (porteur du projet, 2026-12-07).
  - **Faits et preuves** :
    - restauration réalisée et contrôlée : 62 tables et 771 lignes identiques à l'archive, 0 erreur ni avertissement de `pg_restore` (`docs/mission-0-II-restauration-locale-report.md`) — *confirmé* ;
    - B3 : **code 0**, copie identique au relevé de la production (structure, 62 tables, 771 lignes) ; résultat scellé `0b7f456b00f91b8a7f062600cd03358318c3f22420505b4ef74f2f3efa9c1af8` (`docs/mission-0-II-B3-resultats-report.md`) — *confirmé* ;
    - critères 1 à 4 de R1 remplis et validés ; critère 5 (destruction de la copie) reporté par le porteur du projet (feuille de route § 19.2).
  - **Réserves et écarts ouverts** :
    - **E-02 : la copie restaurée est toujours conservée**, contrairement à la règle « copie détruite à la fin de chaque séance » (feuille de route § 5.7) : `S:\r1` (premier essai, arrêté en B1, sans données de la sauvegarde) et `S:\r2` (copie complète, instance arrêtée), dans le conteneur chiffré `D:\radiza-chiffre\radiza-restauration.vhdx`. Constat de l'agent le 2026-12-07 : R: et S: ne sont pas montés ; les trois conteneurs sont présents sur D:. La copie contient les données de `auth` et des données personnelles ; le chiffrement du conteneur reste sa protection.
    - **E-03 : le fichier d'échange n'a pas été effacé** : des pages de mémoire des séances de restauration et de relevé ont pu être écrites dans `C:\pagefile.sys` (risque résiduel 8, feuille de route § 5.7).
  - **Propositions (non décidées)** :
    - **P-02a, condition de destruction de la copie restaurée** : `B4 -Detruire`, puis suppression du conteneur S:, sur autorisation explicite et séparée, quand la sauvegarde du jour de la séance 1 est vérifiée (A2 et A3 code 0, configuration scellée) **et** que G0 est validée ; borne de la feuille de route (§ 5.7 : conservation « jamais au-delà de la sauvegarde suivante »). Avant : option du § 6 de la procédure du second support (conserver les sorties de S:).
    - **P-02b, fichier d'échange** : (A) activer son effacement à l'arrêt de Windows (droits d'administrateur), avant la destruction de S:, puis redémarrer ; ou (B) accepter le risque par écrit.
  - **Actions restantes** : décider P-02a et P-02b, ou maintenir E-02 et E-03 comme écarts acceptés par écrit, au plus tard à la validation de G0 (G0 demande D-02 rendue) — *proposé*. Rien n'est supprimé sans autorisation.
  - **Statut** : restauration et B3 *confirmés* ; E-02 et E-03 *ouverts* ; P-02a et P-02b *non décidées*. **Rien n'est supprimé par cet ADR.**

* **D-03 — Relevé**
  - **Décision** :
    1. voie du relevé : psql avec le kit C, chaque relevé dans une transaction `READ ONLY` annulée à la fin, lancement par le porteur du projet sur autorisation explicite ; connecteur claude.ai non retenu (lecture seule non vérifiée) — *confirmé* (C1) ;
    2. **séance 1 : même procédure de relevé que C1, sans modifier son lanceur** (`D:\radiza-mission-0-II\lancer-C1.ps1`, `f1d3c74c2508c9dd47975ed4d16671bfa464feff9598bc03c0c4d3912d3f64c3`, empreinte recalculée le 2026-12-07) — *décidé* ;
    3. **fiches de configuration** (inventaire, paramètres Auth, Security Advisor) **remplies de nouveau le jour même de la séance 1, par le porteur du projet**, et non reprises depuis le 2026-12-02 — *décidé* (P-03 tranchée). La procédure A (§ 6) prévoit leur remplissage depuis le tableau de bord, sans modifier aucun réglage ; l'agent ne les remplit pas.
  - **Faits et preuves** :
    - relevé C1 du 2026-12-03 (09:47:10Z à 09:47:52Z, PostgreSQL 17.6) : **17 relevés sur 17**, tous `"lecture_seule": "on"` et `search_path` vide ; une seule connexion ; chaque fichier dans une transaction `READ ONLY` annulée ; non-divulgation 0 ; dossier `R:\sauvegardes-radiza\releves\2026-12-03_094708Z`, `SHA256SUMS.txt` `dd3ed7fd73d35e28afe51feb0da5bb137dc8d2b6bf73ea29aa87226552e36243` (`docs/lot-0.2b-releve-production-report.md`) — *confirmé* ;
    - C2 en code 3 (5 écarts de la plateforme Supabase), arbitrés « connus » par le porteur du projet le 2026-12-03 ; kit rescellé `a135d53897e5e3334f531d89bc91c3a7705fdff3f0b4a5ecd5ef21a15e340575` — *confirmé* ;
    - **le 2026-12-07** : `verifier-kit.ps1` « Kit conforme : 85 fichiers » (code 0) ; `preparer-outils.ps1 -ControleSeulement` code 0 (archive PostgreSQL et 1 564 fichiers conformes) — *confirmé*.
  - **Réserves** : le relevé de référence n'est pas relu tant que R: n'est pas monté (son empreinte est contrôlée par le script de comparaison avant toute copie) ; le lanceur s'arrête avant la connexion si l'empreinte du certificat de l'autorité de Supabase a changé (`807025AD…CAFA`, valide jusqu'au 2031-04-26). Le 2026-12-03, les fiches avaient été remplies en partie à l'aide des fonctions de lecture du connecteur Supabase (`changelog.md`, lot 0.1b) : ce mode n'est pas repris.
  - **Statut** : **rendue**.

* **D-06 — Projet unique, comptes et données de test**
  - **Décision** : (a) le projet Supabase actuel reste utilisable pour les développements et les essais (ADR-085) — *confirmé*. **Déclaration du porteur du projet du 2026-12-07** — *consigné* :
    1. les comptes présents dans Supabase sont **ses comptes de test** (ceux des essais de Radiza Web) ;
    2. **les données présentes sont également des données de test** ;
    3. **aucun utilisateur réel n'a encore été onboardé** ;
    4. **aucun nouveau compte de test ne doit être créé**.
    Comptes de test et utilisateurs réels sont distincts. La condition d'ADR-085 (ni utilisateur réel, ni donnée métier réelle) est remplie selon cette déclaration.
  - **Faits et preuves** : la déclaration du porteur du projet. Le relevé du 2026-12-03 ne donne que des nombres : 17 comptes Auth (administration 1, société 6, revendeur 7, non attribué 3), aucune identité ni valeur lue (`docs/lot-0.2b-releve-production-report.md` § 4.1). **Il ne prouve pas à lui seul la nature des comptes ni celle des données** : elle repose sur la déclaration du porteur du projet.
  - **(b)** : cette confirmation fait l'état des lieux des données de test ; elle ne choisit pas l'environnement d'essai durable, qui reste à décider avant la mise en service (feuille de route § 21, au plus tard G5), avec le traitement des données d'essai (D-22).
  - **Actions restantes** : à la séance 1, le nombre de comptes Auth et la répartition des profils par rôle (relevé `15-volumetrie`, affichés pour information par le rapport C2) sont comparés à ceux du 2026-12-03 ; toute variation est expliquée par le porteur du projet avant G0. Signal du porteur du projet dès le premier utilisateur réel ou la première donnée réelle (fin de D-06 a).
  - **Statut** : (a) **rendue** ; déclaration *consignée* ; (b) *à décider avant la mise en service*.

* **Propositions de l'agent : statut au 2026-12-07** :

| N° | Proposition | Statut |
| :---: | :--- | :--- |
| P-01 | Second support indépendant avant la séance 2, ou acceptation écrite du risque | **Tranchée** : aucun support indépendant disponible ; copies supplémentaires sur D: autorisées ; risque résiduel accepté temporairement ; support indépendant reporté (amélioration ultérieure, sans échéance) |
| P-02a | Condition de destruction de la copie restaurée | **Non décidée** ; E-02 ouvert ; rien supprimé |
| P-02b | Fichier d'échange : effacement à l'arrêt ou risque accepté | **Non décidée** ; E-03 ouvert |
| P-03 | Fiches remplies depuis le tableau de bord par le porteur du projet | **Tranchée** : remplissage le jour même par le porteur du projet (procédure A § 6 : tableau de bord, sans modifier aucun réglage) |
| P-04 | Corriger la procédure du second support | **Autorisée et appliquée** le 2026-12-07 |

* **Préparation de la séance 1 (non exécutée)** : `docs/seance-1-verification-production-procedure.md` réécrite le 2026-12-07 : préparation et contrôles ; sauvegarde du jour (A1, A2 et A3, A4, fiches du jour, scellement, A3, empreintes des trois sceaux) ; contrôle de la sauvegarde du 2026-12-02 ; relevé par le lanceur inchangé ; comparaison au 2026-12-03 (`comparer-au-releve-de-reference.ps1`, `eb179052…fe7f`) ; journal des sauvegardes ; copie supplémentaire sur D: (`copier-conteneur-sur-D.ps1`, `556eaece…6240`, créé et essayé le 2026-12-07 sur un fichier fictif : 5 cas sur 5 conformes ; branche « empreintes différentes » non provoquée) ; lecture des résultats ; comptes Auth ; preuves conservées.
* **État de G0 après cet ADR** : **non franchie**. Restent : l'autorisation expresse de la séance 1 ; la séance 1 (sauvegarde du jour vérifiée, fiches du jour scellées, relevé, comparaison, comptes Auth, copie sur D:) ; l'arbitrage des différences éventuelles ; la décision sur P-02a et P-02b ou le maintien écrit de E-02 et E-03 ; la validation écrite de G0 par le porteur du projet.
* **Documentation mise à jour** : `docs/decisions-log.md` (cet ADR) ; `docs/pilotage-missions-A-B.md` (en-tête, règles, § 2, § 5.1 n° 7, § 5.3 n° 7 et n° 14, § 11, § 16.1, § 16.5, § 17.4, § 17.5, § 18 dont § 18.5 nouveau) ; `docs/seance-1-verification-production-procedure.md` (réécrite) ; hors dépôt, `D:\radiza-seance-1\copier-conteneur-sur-D.ps1` (nouveau) ; `docs/mission-0-II-second-support-procedure.md` (en-tête, § 1, § 4, § 5 étape 6, § 9 : correction P-04). Feuille de route, audit, `development-status.md` et `changelog.md` non modifiés (mise à jour centralisée, pilotage § 12).
* **Suivi** : texte préparé le 2026-12-07 à partir des indications du porteur du projet, puis complété le même jour avec ses décisions sur D-01 et D-06 et les corrections qu'il a autorisées.

### ADR-089 : Clôture de la Porte G0 après la Séance 1, Réserves E-02 et E-03 Acceptées, et Préparation de la Séance 2
* **Date** : 2026-12-07 | **Statut** : Validé (G0 franchie sur validation écrite du porteur du projet)
* **Contexte** : séance 1 exécutée le 2026-12-07 (pilotage § 19). Message du porteur du projet du même jour, « Reprise du pilotage Radiza — clôture G0, séance 2 et poursuite des missions A et B » : « Nous validons la fin de la séance 1 » ; consigner la clôture de G0 ; conserver E-02 (copies restaurées `S:\r1` et `S:\r2`) et E-03 (fichier d'échange) comme réserves acceptées pour le moment, sans rien supprimer et sans les présenter comme résolues ; conserver la trace des différences Auth expliquées ; ne refaire ni la séance 1 ni les contrôles validés ; préparer la séance 2 sans appliquer aucune migration.
* **Conditions de G0 (feuille de route § 4.1 ; pilotage § 17.4) et preuves** :

| Condition | Preuve | État |
| :--- | :--- | :--- |
| Sauvegarde complète vérifiée | `2026-12-07_024252Z` : A2 et A3 code 0, A4 18/18, configuration scellée (sceaux base `bf9064a8…478d`, storage `4612bd3d…4a5b`, configuration `39247ecc…eea2`) ; restauration prouvée sur la sauvegarde du 2026-12-02 avec le même kit (B3 code 0, ADR-088) ; copie sur D: identique (H1 = H2 = H3 `917376fc…d0f2`) | Remplie. Nuance consignée : la sauvegarde du 2026-12-07 est vérifiée en intégrité, elle n'a pas été restaurée |
| Relevé du jour comparé | `2026-12-07_030603Z` : C1 0, C2 0 ; comparaison au 2026-12-03 : code 3, nombres de lignes seulement, aucune différence de structure | Remplie |
| Dérives arbitrées | `auth.sessions` +2, `auth.mfa_amr_claims` +2, `auth.refresh_tokens` +3 : connexions de test au Web (explication du porteur du projet, validée avec la fin de la séance 1) ; `cron.job_run_details` +5 : exécutions quotidiennes de la tâche de clôture (confirmé par le relevé 10) ; comptes Auth inchangés (17) | Remplie |
| Décisions D-01 à D-05 et D-06 (a) | D-01, D-03, D-06 (a) : ADR-088 ; D-02 : rendue pour la restauration, **E-02 et E-03 maintenus par écrit** (présent ADR) ; D-04, D-05 : ADR-087 | Remplie |
| Validation écrite du porteur du projet | Message du 2026-12-07 cité ci-dessus | Remplie |

* **Décision** : **G0 est franchie le 2026-12-07.**
* **Réserves acceptées, non résolues** :
  1. **E-01** : aucun support indépendant ; copies sur D:, même disque physique ; risque résiduel accepté temporairement (ADR-088, inchangé).
  2. **E-02** : copie restaurée conservée (`S:\r1`, `S:\r2`, dans `D:\radiza-chiffre\radiza-restauration.vhdx`). Elle dépasse désormais la borne de la feuille de route (§ 5.7 : copie détruite à la fin de chaque séance, « jamais au-delà de la sauvegarde suivante ») : la sauvegarde du 2026-12-07 est la suivante. P-02a reste non décidée ; rien n'est supprimé ; B4 non autorisé.
  3. **E-03** : fichier d'échange non effacé ; P-02b reste non décidée.
  4. **S-15** (hors conditions de G0) : configuration Auth « À relever » dans les fiches du 2026-12-07, remplies par l'agent sur instruction du porteur du projet et validées par lui ; protection contre les mots de passe divulgués désactivée.
* **Écarts à la procédure de la séance 1, validés avec elle** : fiches de configuration remplies par l'agent avec les seules fonctions de lecture du connecteur (P-03 et D-03 prévoyaient le porteur du projet) ; journal des sauvegardes écrit par l'agent avec son accord.
* **Portée** : G0 lève le verrou « aucune écriture en base » de la feuille de route ; **elle n'autorise aucune opération**. Chaque migration demande l'autorisation explicite de son étape, présentée au préalable ; une autorisation ne vaut pas pour l'étape suivante. Règle de fraîcheur : une sauvegarde du jour avant toute séance qui écrit en base. Interdits maintenus : `db push`, `migration up`, `migration repair` et équivalents, `apply_migration` du connecteur (ADR-040), SQL de l'agent sur la production, Git, déploiement, suppression.
* **Préparation de la séance 2 (non exécutée)** : dossier `docs/seance-2-migrations-production-procedure.md` (C1-A, C1-B, 034, 037, 035 ; fiches d'exécution ; lignes d'historique gardées dans `D:\radiza-seance-2\sql\`) ; répétition sur le banc du kit (base `prod_imitee`), **35 contrôles conformes sur 35**, retours arrière compris (`D:\radiza-mission-a\banc-seance-2.ps1`). Contradictions signalées : C1 absent de la séquence du message (C1 avant 034, D-04) ; déploiement de W1 et correction des coordonnées absents de la séquence ; méthode d'inscription de l'historique (AUTH-4.11 contre ADR-076) ; « 34 lignes » au lieu de 37 dans le pilotage ; numérotation 039/040 ; répétition sur `prod_imitee` au lieu de la copie restaurée. Décisions attendues : D-S2-1 à D-S2-4.
* **Documentation mise à jour** : `docs/decisions-log.md` (cet ADR) ; `docs/pilotage-missions-A-B.md` (en-tête, § 5.3 n° 14, § 16.5, § 20) ; `docs/seance-2-migrations-production-procedure.md` (nouveau). `development-status.md` et `changelog.md` : mise à jour centralisée (pilotage § 12).

### ADR-090 : Séance 2 — C1-A, C1-B, 034, 037 et 035 Appliquées en Production ; Exécution par `execute_sql` ; Refus du Connecteur pour `DROP` et `DELETE` ; Exception C2
* **Date** : 2026-12-10 (séance du 2026-12-08 au 2026-12-10) | **Statut** : Validé (chaque migration et chaque finalisation autorisées par écrit par le porteur du projet ; séance déclarée terminée par lui le 2026-12-10)
* **Contexte** : G0 franchie (ADR-089). Le dossier `docs/seance-2-migrations-production-procedure.md` prévoyait l'exécution par le porteur du projet dans le SQL Editor (ADR-040) et interdisait l'exécution de SQL par l'agent. Rapport : `docs/seance-2-migrations-production-report.md` ; chronologie et preuves : pilotage § 21.
* **Décision 1 — Exécution par `execute_sql` (porteur du projet, 2026-12-08)** : l'agent peut exécuter une opération de production avec `execute_sql` du connecteur Supabase, au lieu d'un copier-coller dans le SQL Editor. Cadre : autorisation explicite et individuelle de chaque opération ; script complet, objet, effets attendus et risques présentés avant ; sauvegarde et préconditions vérifiées ; script autorisé exécuté sans modification, en un seul appel ; contrôles après et résultats exacts communiqués ; arrêt immédiat au moindre écart. Preuve préalable : sonde du 2026-12-08 (un appel = une transaction). **Amende** ADR-040 pour `execute_sql` seulement et la procédure de la séance 2 (§ 0 « Exécutant », interdit « exécution de SQL par l'agent »). Restent interdits : `apply_migration` du connecteur (ADR-040), `db push`, `migration up`, `migration repair` et équivalents, Git, déploiement, suppression non autorisée.
* **Décision 2 — Refus du connecteur et repli** : `execute_sql` refuse sans exécuter (« SQL execution was declined ») les scripts qu'il classe comme destructifs ; sa demande de confirmation n'atteint pas le porteur du projet dans ce client. Constaté pour `DROP POLICY` (037, 2026-12-09, deux fois) et pour des `DELETE` dans une transaction annulée (test d'accès de la 035, 2026-12-10). Une erreur 502 du relais (037) laisse inconnu l'effet de l'appel. Règle : arrêt immédiat, aucun nouvel essai sans accord ; le porteur du projet exécute le fichier complet dans le SQL Editor ; l'agent fait les lectures, les tests et la ligne d'historique, dont la mention décrit le mode réel.
* **Décision 3 — Lignes d'historique (D-S2-1)** : `INSERT` gardé, dans un bloc séparé, après les contrôles ; texte du script absent ; mentions « seance-2 : appliquée par execute_sql et contrôlée » (034, 035) et « seance-2 : appliquée dans le SQL Editor et contrôlée » (037). Fichiers déplacés vers `supabase/migrations/` après chaque finalisation (D-S2-4).
* **Décision 4 — Exception C2 (porteur du projet, 2026-12-10)** : C2 s'est arrêté **avant la comparaison** ; sa référence contient 34 migrations, le dépôt 36, à la suite du déplacement volontaire de la 034 et de la 037. C2 est « sans objet » pour la séance 2 et n'est donc **ni conforme ni validé**. La reconstruction de la référence et le nouveau sceau du kit seront traités séparément, après la séance, sur décision explicite.
* **Résultats** :

| Opération | Date (UTC) | Mode | Contrôles | Historique |
| :--- | :--- | :--- | :--- | :--- |
| C1-A | 2026-12-09, vers 06:46 | `execute_sql` | « C1-A CONFORME », comparateur local code 0 | 29 |
| C1-B | 2026-12-09, vers 07:14 | `execute_sql` | « C1-B CONFORME », comparateur local code 0 | 34 |
| 034 | 2026-12-09, 07:22 (ligne 07:47) | `execute_sql` | Droits relus, test D1 à D5, API publique 401 / 42501, Web vérifié par le porteur du projet | 35 |
| 037 | 2026-12-09 (ligne vers 08:19) | SQL Editor (porteur du projet) | Politique absente, politiques de `products` inchangées | 36 |
| 035 | 2026-12-10, vers 00:43 (ligne 01:18) | `execute_sql` ; test d'accès dans le SQL Editor | « 035 CONFORME » avant et après les tests ; test fonctionnel ; accès A1 à A5 ; API publique 401 / 42501 ; recette du Web par le porteur du projet | 37 |

* **Cinq contrôles de la finalisation de la 035** : inscription avec la mention exacte (« Historique : 37 lignes ») ; 37 entrées et 37 versions distinctes ; Security Advisor identique ; fichier déplacé sans renommage ni modification (`bc294c4b…cc9c`, 11 333 octets) ; 37 fichiers pour 37 lignes, même liste.
* **Security Advisor** : 1 erreur, 37 avertissements, 1 information à chaque lecture de la séance, mêmes objets (dernière lecture : 2026-12-10, 01:18:50 UTC) ; aucune alerte ajoutée ni retirée. Les alertes connues restent à traiter (S-05, S-09, S-10, OBS-2 à OBS-4, vue `v_market_demands_aggregated`, S-15).
* **Constats fermés** : S-14, S-02, S-03 ; S-01 pour l'accès (la colonne héritée, vide et verrouillée, sera supprimée par la 036 après le déploiement de W1, D-07).
* **Sauvegardes et copie** : sauvegardes `2026-12-08_164442Z`, `2026-12-09_063028Z`, `2026-12-10_002438Z` (A3 code 0, configuration scellée), journal des sauvegardes complété ; copie du conteneur sur D: le 2026-12-10, R: éjecté, H1 = H2 = H3 `a0d73b25…32af` (E-01 inchangé : D: n'est pas un support indépendant). Aucune sauvegarde postérieure à la 035.
* **Contradiction signalée** : la procédure de la séance 2 (§ 0) appelle « S-03 » les notes lisibles par tous ; l'audit les numérote S-01. Le rapport suit l'audit.
* **Portée** : G1 proposée au pilotage (§ 22), **non déclarée** ; elle demande la validation écrite du porteur du projet. Le déploiement de W1 (séance 3) reste soumis à une autorisation séparée. Réserves E-01, E-02, E-03 inchangées.
* **Documentation mise à jour** : `docs/decisions-log.md` (cet ADR) ; `docs/seance-2-migrations-production-report.md` (nouveau) ; `docs/seance-2-migrations-production-procedure.md` (note d'exécution en tête) ; `docs/changelog.md` ; `docs/development-status.md` ; `docs/security-rules.md` § 9 et § 10 ; `docs/pilotage-missions-A-B.md` § 21.24, § 22 ; journal des sauvegardes sur R:.

### ADR-091 : Porte G1 Franchie, Décision D-08 Rendue (Contenu de W1 Accepté) et Ouverture de la Séance 3
* **Date** : 2026-12-10 | **Statut** : Validé (validation écrite du porteur du projet)
* **Contexte** : séance 2 terminée (ADR-090). Proposition de G1 et dossier de la séance 3 présentés le 2026-12-10 (pilotage § 22.1 et § 22.2 ; `docs/seance-3-deploiement-w1-procedure.md`). Question posée : « Validez-vous par écrit la porte G1 et acceptez-vous le contenu de W1 (D-08) ? » Réponse du porteur du projet, le même jour : « oui , j'accepte , tu peut commencer ».
* **Décision 1 — G1 franchie le 2026-12-10.** Conditions (feuille de route § 4.1 et § 19.3), toutes remplies sur preuves (pilotage § 22.1) : C1, 034, 037, 035 appliquées et contrôlées ; 37 lignes d'historique pour 37 fichiers ; `anon` refusé sur les dépôts ; politique `products_select_active` absente ; notes illisibles pour `anon`, pour une autre société, pour un revendeur et pour l'administration (D-05) ; Web déployé fonctionnel.
* **Décision 2 — D-08 rendue : contenu de W1 accepté.** W1 = tout le Web local non publié : lots UX/UI en attente de validation finale, mission corrective M6 et mission A5 côté Web, notes privées (`getCompanyProducts`, `saveCompanyProductPrivateNote`), route `/auth/confirm`, actions des demandes et des campagnes « fonction d'abord, chemin direct si absente » (MP-3a, MP-4), adresse publique de la Société.
* **Portée** : G1 débloque le **déploiement de W1** (séance 3), rien d'autre. « Tu peux commencer » est lu comme l'ouverture de la séance 3 pour ses étapes locales (contrôles, copie neuve sur D:, tests, build quand la marge de mémoire atteint 3 Go). La fermeture d'applications du poste et la publication (commit, push, fusion, déploiement Vercel) restent à vous. Aucune migration ; la 036 attend l'observation de W1 (D-07) ; G2 demande votre validation explicite de la sécurité.
* **Réserves inchangées** : C2 du 2026-12-10 ni conforme ni validé (exception d'ADR-090) ; E-01, E-02, E-03 ; aucune sauvegarde après la 035 (recommandée avant la publication).
* **Documentation mise à jour** : `docs/decisions-log.md` (cet ADR) ; `docs/pilotage-missions-A-B.md` (§ 5.3 n° 9, § 22.5, liste de suivi, en-tête) ; `docs/development-status.md` ; `docs/changelog.md` ; `docs/supabase-integration-roadmap.md` § 19.3.

### ADR-092 : S-06 et Lots de W1 — Option A Retenue ; Corrections A-1 et A-2 de l'Essai Local
* **Date** : 2026-12-11 | **Statut** : Validé (décision écrite du porteur du projet) ; corrections faites en local, non publiées
* **Contexte** : rapport du 2026-12-11 (pilotage § 22.6) : diagnostic S-06 (`docs/s06-middleware-diagnostic.md` § 7), inventaire de W1 (`docs/w1-inventaire-lots.md` § 7), anomalies A-1 et A-2 de l'essai local du build. Réponse du porteur du projet, le même jour : « Option A pour s-06 et les lots , corrige A-1 et A-2 ».
* **Décision 1 — S-06, option A** : W1 est publiée sans corriger S-06. S-06 sera corrigé dans un lot dédié, après l'observation de W1 et avant G5. Le contenu proposé (§ 6 du diagnostic) reste à autoriser, en particulier la lecture préalable des profils par `execute_sql`.
* **Décision 2 — Lots de W1, option A** : W1 est publiée comme D-08 l'a acceptée (ADR-091). Les 5 lots en attente de validation (P, 6B, 7, finitions ADR-068 à 071, A5 Web) seront validés un à un pendant la recette en ligne ; les points « Non vérifié » ou « Reste » de l'inventaire s'ajoutent à la liste de recette. Aucun lot n'est retiré.
* **Décision 3 — A-1 et A-2 corrigées** (code modifié sur cette autorisation) :
  * **A-1** : `next.config.mjs`, règle d'en-têtes propre à `/auth/confirm` (`Referrer-Policy: no-referrer`), placée après la règle générale, car Next.js retient la dernière règle qui définit une même clé. Les autres en-têtes de sécurité restent posés sur cette route ; la règle générale est inchangée ailleurs.
  * **A-2** : `src/app/dashboard/reseller/page.tsx`, `if (!user) redirect("/login?redirect=/dashboard/reseller")` avant la lecture du revendeur, comme dans les autres pages de l'espace ; `user!.id` devient `user.id`.
  * **Test** : `tests/unit/w1EssaiLocalAnomalies.test.ts` (6 tests, avec la correspondance de chemins de Next.js lui-même ; aucune page de `src/app/dashboard` avec `user!.`).
  * **Contrôles** : 14/14 (nouveau test et test de `/auth/confirm`) ; vérification de types ciblée, code 0 (585 fichiers) ; report dans `D:\radiza-build-w1` avec les documents modifiés (copie identique à l'original, 18 689 entrées) ; 196/196 dans la copie.
* **Conséquence** : le build du 2026-12-10 (`btEoN_iZQ8AjrfcT_nfiK`) ne correspond plus au code à publier. Un nouveau build et un essai local ciblé des deux corrections sont à faire avant la publication (procédure de la séance 3, étapes 4 et 5). Non lancés le 2026-12-11 à 12:19 UTC : marge de mémoire 1 935 Mo, sous le seuil de l'option B (2 500 Mo), avec Chrome, Notion et Telegram ouverts. **Faits le même jour** sur demande du porteur du projet (« arrete les toi meme et lance le build ») : applications arrêtées par l'agent (marge 2 566 Mo) ; nouveau build code 0, `BUILD_ID` `rU95gk-jKMsPeJW1U0T0_`, 54 routes, aucun secret serveur dans `.next/static` ; essai local (`next start -H 127.0.0.1`) : A-1 et A-2 conformes, aucune erreur serveur (pilotage § 22.7). L'ancien build est conservé sous un autre nom.
* **Hors décision** : `src/app/campaigns/[id]/page.tsx:168` contient aussi `user!.id` ; la fonction n'y est appelée que pour un profil revendeur, donc avec une session. Non corrigé, car hors des anomalies présentées.
* **Inchangé** : publication soumise à une autorisation distincte ; aucune commande Git ou Vercel ; aucune écriture en production.
* **Documentation mise à jour** : `docs/decisions-log.md` (cet ADR) ; `docs/pilotage-missions-A-B.md` § 22.7 ; `docs/development-status.md` ; `docs/changelog.md` ; `docs/s06-middleware-diagnostic.md` § 7 ; `docs/w1-inventaire-lots.md` § 7.

### ADR-093 : Node.js 24.x Retenu pour Vercel ; Build de Vérification avec Node 24 ; Dépôt GitHub Public
* **Date** : 2026-12-11 | **Statut** : Décision 1 validée (porteur du projet) ; décision sur la visibilité du dépôt attendue
* **Contexte** : procédure de publication préparée (`docs/w1-publication-procedure.md`, pilotage § 22.8). Vercel propose 26.x (par défaut pour les nouveaux projets), 24.x et 22.x, pas 25.x ; le dépôt ne fixe aucune version et les builds locaux de W1 ont été faits avec Node 25.2.1. Questions posées : « Retenez-vous Node 24.x sur Vercel, et voulez-vous que je fasse le build de vérification avec le Node 24 portable (option A) ? » et « Le dépôt GitHub est-il privé ou public ? ». Réponse du porteur du projet : « oui et le depot est public ».
* **Décision 1 — Node.js 24.x pour Vercel.** Réglage à faire par le porteur du projet dans Vercel (Settings › Build and Deployment › Node.js Version), sans modification du dépôt ; un champ `engines` dans `package.json` reste possible sur décision séparée. Le poste garde Node 25.2.1 ; les vérifications de W1 avec Node 24 utilisent la version portable `D:\radiza-mobile-env\node-v24.22.3-win-x64` (option A de la procédure, § 1).
* **Build de vérification avec Node 24** : réussi le 2026-12-11 (16:39:59–16:43:48 UTC), dans `D:\radiza-build-w1`, après arrêt de Chrome, Notion et Telegram par l’agent sur demande du porteur du projet (marge 3 424 Mo). Tous les processus `node` du build étaient ceux de Node 24.22.3 portable (npm 11.19.1, script officiel `npm run build`). Code 0, 229 s, marge minimale 2 083 Mo ; `BUILD_ID` `a_PcpPeAcAUSIRz9HjLmS` ; 54 routes, identiques au build Node 25 et à `src/app` ; règle `no-referrer` de `/auth/confirm` présente ; aucun secret serveur dans `.next/static` ; `package-lock.json` inchangé. Essai local avec Node 24 (`next start -H 127.0.0.1`) : 31 requêtes, aucun écart avec l’essai du build Node 25, aucune erreur serveur. Une première tentative s’était arrêtée avant de démarrer (chemin de script mal converti, sans effet). Les builds Node 25 (`rU95gk-jKMsPeJW1U0T0_`) et du 2026-12-10 (`btEoN_iZQ8AjrfcT_nfiK`) sont conservés sous d’autres noms.
* **Fait 2 — Le dépôt GitHub est public.** Le prochain commit publierait les corrections de sécurité préparées et non appliquées (`supabase/pending/` : 038, MP-6, MP-3b, MP-5 ; tests SQL associés), dont les en-têtes décrivent les fuites encore ouvertes en production (S-04, S-09, S-10, S-12, OBS-1 à OBS-4), ainsi que l'audit de sécurité et les rapports. Options présentées (procédure § 5) : A, rendre le dépôt privé avant le push (recommandée ; Vercel Hobby n'accepte un dépôt privé que s'il appartient au compte personnel, et l'identité Git locale affichée est « Votre Nom ») ; B, commit partiel sans ces fichiers ; C, tout publier (déconseillée). **Décision attendue.**
* **Inchangé** : aucune commande Git ni opération Vercel par l'agent ; publication soumise à autorisation distincte ; aucune écriture en production.
* **Documentation mise à jour** : `docs/decisions-log.md` (cet ADR) ; `docs/w1-publication-procedure.md` (§ 0, § 1, § 5) ; `docs/pilotage-missions-A-B.md` § 22.9 ; `docs/development-status.md` ; `docs/changelog.md`.

### ADR-094 : W1 Publiée et Contrôlée ; G2 Autorisée pour une Première Connexion Mobile en Consultation ; Verrou des Écritures ; D-21 Validée
* **Date** : 2026-12-12 | **Statut** : Validé (décisions écrites du porteur du projet, 2026-12-12). G2 est préparée côté code et attend les essais réels (état 2) ; la recette fonctionnelle du mobile **n'est pas terminée**.
* **Contexte** :
  * W1 a été publiée par le porteur du projet : commit W1 `eb97573`, fusionné dans `main` par la PR n° 5 (commit de fusion `6b7988e`), le 2026-12-12 à 00:40 UTC.
  * Le même jour : contrôle après W1 en lecture seule, recette Web du porteur du projet, analyse des risques avant G2 (pilotage § 23.1 à § 23.3).
  * Réponse du porteur du projet : « Je valide G2, dans le cadre d'une première connexion mobile contrôlée à Supabase, avec les comptes et données de test existants ».
  * Après le rapport du lot G2, il a validé D-21 et autorisé la mise à jour des documents et la création de `mobile/.env.local`.
* **Fait 1 — W1 publiée et conforme.**
  * `main` sur GitHub vaut `6b7988e`, dont le contenu est strictement identique au commit W1 `eb97573`. Celui-ci contient 408 entrées : exactement la liste validée (409 chemins, empreinte `7837e66a…`).
  * Comparaison avec la copie compilée avec Node 24 : 582 fichiers sur 589 identiques. Les 7 écarts sont des documents modifiés après la copie.
  * Le site de production renvoie `Referrer-Policy: no-referrer` sur `/auth/confirm` : c'est la correction A-1, qui n'existe que dans W1.
  * Le porteur du projet a confirmé dans Vercel : déploiement « Current » sur `6b7988e`, Node.js 24.x.
  * Contrôles en visiteur :
    * table des notes privées refusée (401) ; 0 note dans l'ancienne colonne `notes` ; dépôts refusés ;
    * aucune ligne de commande, de revendeur, de profil, de demande ou de notification visible ;
    * pages protégées renvoyées vers `/login`.
  * Security Advisor identique au 2026-12-11 (1 erreur, 37 avertissements, 1 information) ; historique de 37 migrations ; la 036 n'est pas appliquée. `controle-035.sql` n'a pas été exécuté (facultatif).
* **Correction — `c0b4889` était déjà fusionné le 2026-11-20** (PR n° 4, commit de fusion `0bff73a`).
  * La procédure de publication (§ 9) et le pilotage (§ 22.10) affirmaient le contraire, d'après des références locales périmées (`main` local : `473d45b`).
  * Conséquence : le point de retour arrière de W1 est le déploiement de production précédent, **probablement `0bff73a`** et non `473d45b`. À relever dans Vercel.
  * Corrigé dans la procédure (§ 9) et le pilotage (§ 23.1).
* **Fait 2 — Recette Web de W1 par le porteur du projet** (déclarations du 2026-12-12).
  * Validés :
    * création de campagne ;
    * création et gestion des commandes ;
    * confirmation de livraison par QR ;
    * annulation ;
    * connexions et accès aux espaces Société et Revendeur ;
    * notes privées : création, conservation après rechargement, modification, suppression du contenu ;
    * demandes des revendeurs : création, modification, annulation.
  * Confirmés dans les journaux Supabase lus jusqu'à 01:16 UTC :
    * connexions ;
    * 2 commandes et 3 changements de statut ;
    * création de campagne : 404 attendu sur `create_campaign_with_destinations`, puis repli direct du Web ;
    * ouverture de la campagne, avec notification.
  * Restent :
    * profil et adresse publique de la Société, **en réserve** (décision 4) ;
    * validation un à un des lots P, 6B, 7, finitions et A5 (option A, ADR-092), non encore donnée.
* **Décision 1 — G2 autorisée le 2026-12-12** : c'est la validation de la sécurité par le porteur du projet (condition 3 de l'ADR-072).
  * Portée : première connexion mobile contrôlée, avec les comptes et les données d'essai existants.
  * Aucun compte ni aucune donnée de production à créer. Expo Go est conservé.
  * G2 n'autorise rien au titre de G3 ou de G5.
* **Décision 2 — Verrou des écritures pendant toute la première séance.**
  * Autorisés : lectures ; connexion et déconnexion ; gestion et rafraîchissement de la session ; 3 fonctions de lecture (`get_campaigns_available_quantity`, `get_productions_campaign_availability`, `lookup_order_for_delivery`).
  * Toute autre écriture est bloquée avant l'envoi réseau.
  * Le verrou n'est ni désactivé ni contourné.
* **Décision 3 — D-21 validée.** Comportement et tests conservés :
  * l'aperçu de démonstration se ferme automatiquement dès qu'une session réelle existe ;
  * il reste accessible sans session ;
  * le bouton retour d'Android ne permet pas à un utilisateur connecté de revenir à l'aperçu.
* **Décision 4 — Profil et adresse publique de la Société** : essais gardés en réserve, sans retarder la première séance G2 ; comportement existant inchangé.
* **Décision 5 — `mobile/.env.local` créé par l'agent** à partir de `D:\Marché agricole\.env.local`, le 2026-12-12.
  * Correspondances : `NEXT_PUBLIC_SUPABASE_URL` → `EXPO_PUBLIC_SUPABASE_URL` ; `NEXT_PUBLIC_SUPABASE_ANON_KEY` → `EXPO_PUBLIC_SUPABASE_ANON_KEY` ; ajout de `EXPO_PUBLIC_WEB_URL=https://march-agricole.vercel.app`.
  * Exigences tenues :
    * valeurs jamais affichées ;
    * aucune variable Cloudinary ni secret serveur ;
    * fichier du Web inchangé (octets et date) ;
    * exactement trois variables, sans doublon ; fins de ligne LF.
  * Vérificateur : aucune alerte. La clé est publique (`anon`), du projet attendu, identique à celle du site de production.
  * Exclusion Git :
    * motifs `.env*.local` dans `mobile/.gitignore` (ligne 34) et dans `.gitignore` (ligne 26), aucune négation ;
    * une seule commande Git, en lecture seule et sur demande explicite : `git check-ignore -v --no-index mobile/.env.local`. Elle confirme la règle `mobile/.gitignore:34`.
* **Réalisation (code mobile, lot G2 ; détail au guide mobile § 7.17)** :
  * `writeGate.ts` (nouveau), branché dans `bootstrap.ts` ;
  * `errors.ts` (`READ_ONLY_CODE`, `READ_ONLY_MESSAGE`, `UNMASKED_CODES`) ;
  * `auth.ts`, `orders.ts`, `companyOrders.ts`, `marketDemands.ts` : le refus remonte tel quel, et le mot de passe oublié n'affiche plus de faux « e-mail envoyé » ;
  * D-21 : `preview/store.ts`, `SessionProvider.tsx`, `SpaceGuard.tsx`, `app/(auth)/welcome.tsx` ;
  * tests `supabase-verrou-ecritures.test.mjs` (11) et `apercu-session-reelle.test.mjs` (4) : suite 360/360, TypeScript 0 erreur ;
  * audit statique du schéma de production :
    * 110 appels conformes ;
    * 46 relations embarquées sans ambiguïté ;
    * 5 fonctions absentes, comme attendu (les 4 de MP-3a, 1 de MP-4). Elles répondent « pas encore disponible » **sans chemin direct** ; le guide § 7.17 disait le contraire, c'est corrigé.
* **États de G2** (distinction demandée le 2026-12-12) :
  * (1) préparée côté code : **atteint** ;
  * (2) en attente de la configuration locale et des essais réels : **état actuel**, configuration faite le 2026-12-12, essais non faits ;
  * (3) validée après la séance d'essai et l'analyse des journaux Supabase : non atteint.

  La recette fonctionnelle n'est pas déclarée terminée.
* **Risques acceptés temporairement, non résolus** :
  * S-04 : écriture directe des demandes ;
  * S-06 : middleware Web non compilé ;
  * S-09 et S-10 : fonctions `SECURITY DEFINER` ;
  * S-12 : zones de livraison lisibles par tous ;
  * vue agrégée des demandes ;
  * protection des mots de passe ;
  * SMTP intégré ;
  * projet unique avec données d'essai.

  Le verrou du mobile ne résout aucun de ces risques. Ils restent suivis jusqu'à leurs lots (038, MP-6, MP-3a, W2, MP-3b, lot S-06) et conditionnent G3 et G5 (pilotage § 23.3).
* **Suite** :
  * séance d'essai par le porteur du projet (fiche du guide § 7.17, essais 1 à 9 et A à D) ;
  * analyse des journaux de la fenêtre et rapport de recette G2 par l'agent ;
  * préparation de la phase 3, sans application : 038 → MP-6 → MP-2 → MP-5 → MP-3a → MP-4 → W2 → MP-3b.
* **Inchangé** :
  * aucune migration (036 et 038 à 044 restent dans `supabase/pending/`, non appliquées) ;
  * aucun SQL ; aucune modification de la configuration Supabase ;
  * aucun commit, push, fusion ni déploiement par l'agent ;
  * Expo et la séance d'essai non lancés par l'agent ;
  * aucun compte ni aucune donnée créés.
* **Documentation mise à jour** : `docs/decisions-log.md` (cet ADR) ; `docs/mobile-development-guide.md` (§ 7.17 et journal) ; `docs/pilotage-missions-A-B.md` (§ 23 et en-tête) ; `docs/w1-publication-procedure.md` § 9 ; `docs/development-status.md` ; `docs/changelog.md`.
* **Complément du 2026-12-12 (seconde autorisation du porteur du projet)** : `docs/supabase-integration-roadmap.md` (§ 10.5, ligne D-21 du § 17, journal) ; `docs/pilotage-missions-A-B.md` § 22.10, annoté en place ; `docs/w1-publication-procedure.md` § 0, 3, 10 et 11, corrigés en place. G2 reste à l'état 2 sur 3.
* **Suite du 2026-12-12** : séance d'essai faite, journaux analysés, G2 validée (ADR-095).

### ADR-095 : G2 Validée après la Séance d'Essai Mobile et l'Analyse des Journaux Supabase ; Ouverture de l'Exécution de la Phase 3
* **Date** : 2026-12-12 | **Statut** : Validé. G2 passe à l'**état 3 sur 3**, sur l'instruction écrite du porteur du projet donnée avant l'analyse : « Si cette vérification ne révèle aucune anomalie bloquante, considère G2 comme validée ». La condition est remplie.
* **Contexte** :
  * Séance d'essai sur le téléphone faite par le porteur du projet seul, avec Expo Go.
  * Sa déclaration : connexions Société et Revendeur réussies ; tous les écrans parcourus ; « Tout fonctionne comme prévu » ; aucune écriture n'est passée, la consultation seule a été respectée.
  * Autorisation donnée ensuite : analyser les journaux Supabase de la séance, vérifier que seules des lectures et les trois fonctions autorisées ont été exécutées, et confirmer l'absence de toute écriture non autorisée.
* **Analyse des journaux** (agent, `query_logs` en lecture seule) :
  * Fenêtre : 2026-12-12, de 03:30 à 22:25 UTC. Sources : API (`edge_logs`), Auth, PostgreSQL.
  * Garde-fou Expo actif de 03:45 à 04:03 UTC.
  * Rapport complet : pilotage § 24.1.
* **Fait 1 — Le mobile n'a fait que lire.** 144 requêtes du client mobile (`supabase-js/2.120.0`, React Native), toutes en 200 ou 204 :
  * 115 `GET` et 6 `HEAD` (comptages) sur des tables et une vue ;
  * 3 connexions par mot de passe (`POST /auth/v1/token`) ;
  * 2 déconnexions (`POST /auth/v1/logout`, portée locale) ;
  * 18 appels de fonctions, tous autorisés : `get_campaigns_available_quantity` (17) et `get_productions_campaign_availability` (1). `lookup_order_for_delivery` n'a pas été appelée.
* **Fait 2 — Aucune écriture.** Aucune de ces opérations n'apparaît dans la fenêtre :
  * écriture de table (`POST`, `PATCH`, `PUT` ou `DELETE` sur `/rest/v1/`) ;
  * autre fonction ;
  * écriture dans le stockage ;
  * inscription, récupération de mot de passe ou modification de compte ;
  * erreur 4xx ou 5xx venant du mobile ;
  * erreur PostgreSQL.

  Les 16 requêtes Android sans en-tête client sont des lectures d'images publiques du stockage (`GET`, 200). Les tentatives d'écriture bloquées par le verrou ne quittent pas le téléphone : elles ne peuvent donc pas apparaître dans les journaux. Cette absence concorde avec la déclaration du porteur du projet.
* **Fait 3 — Deux comptes, trois sessions.** Les identifiants n'ont été ni affichés ni consignés.
  * 03:52 à 03:56 UTC : compte Revendeur, suivi d'une déconnexion.
  * 03:57 à 04:03 UTC : compte Société, suivi d'une déconnexion.
  * 19:46 à 19:53 UTC : compte Revendeur à nouveau, sans déconnexion. Cette session est hors de la fenêtre du garde-fou et ne contient que des lectures.
* **Fait 4 — Base inchangée.**
  * Security Advisor identique : 1 erreur, 37 avertissements, 1 information.
  * Historique : 37 migrations, la dernière étant la 037.
  * Aucune migration ni aucun SQL exécutés pour G2.
* **Observations non bloquantes** (pilotage § 24.1) :
  * O-1 : la session du soir est sans garde-fou et sans déconnexion. **Confirmée le 2026-12-13 par le porteur du projet** : c'était bien lui.
  * O-2 : `lookup_order_for_delivery` n'a pas été exercée en réel ; elle sera à essayer lors d'une prochaine séance.
  * O-3 : un refus `refresh_token_not_found` à 19:43 UTC vient du **Web** (`supabase-ssr`), pas du mobile. Il est compatible avec S-06, sans le prouver ; il est déjà suivi.
  * O-4 : les notifications restent non lues, ce qui est l'effet voulu du verrou.
* **Décision — G2 validée le 2026-12-12 (état 3 sur 3).**
  * Recette de consultation du mobile : terminée et validée (déclaration du porteur du projet, confirmée par les journaux).
  * Recette des écritures du mobile : non commencée. Le verrou des écritures (`writeGate.ts`) reste en place jusqu'à un lot d'écriture autorisé.
  * G2 n'autorise rien au titre de G3 ou de G5 :
    * les risques S-04, S-06, S-09, S-10, S-12, la vue agrégée, les mots de passe, le SMTP et le projet unique restent ouverts ;
    * le verrou du mobile n'en résout aucun.
* **Suite autorisée le même jour : exécution de la phase 3**, dans l'ordre 038 → MP-6 → MP-2 → MP-5 → MP-3a → MP-4 → W2 → MP-3b.
  * Le travail local (banc, contrôles, corrections, tests) commence par la 038.
  * Chaque application en production, chaque SQL modificateur et chaque lecture par `execute_sql` demandent une autorisation explicite et distincte.
  * Chaque migration est vérifiée contre le schéma réel avant d'être déclarée prête.
* **Inchangé** :
  * aucun compte ni aucune donnée créés ;
  * aucune modification de la configuration Supabase ;
  * aucun commit, push, fusion ni déploiement par l'agent ;
  * Expo Go conservé.
* **Documentation mise à jour** :
  * `docs/decisions-log.md` (cet ADR) ;
  * `docs/pilotage-missions-A-B.md` (§ 23.5, § 24 et en-tête) ;
  * `docs/development-status.md` ;
  * `docs/mobile-development-guide.md` (§ 7.17, journal) ;
  * `docs/changelog.md`.

### ADR-096 : Migration 038 Appliquée en Production (S-09, S-10, OBS-1 à OBS-4) ; Exception à D-01 ; Premier Lot de la Phase 3
* **Date** : 2026-12-13 | **Statut** : Validé. Application autorisée par le porteur du projet (« j'autorise la 038 »), avec une exception écrite à D-01.
* **Préalables** :
  * Relecture du schéma réel, faite le 2026-12-13 vers 00:40 UTC sur autorisation, lecture seule : 0 écart sur 13 fonctions ; le point de départ de toute la chaîne est prouvé.
  * Test d'accès « avant » : fuites S-09 et S-10 confirmées en production.
  * Banc complet de la chaîne, vers 01:30 UTC : conforme, 7 retours arrière d'empreinte identique (pilotage § 24.2).
* **Exception à D-01** :
  * Le porteur du projet a déclaré la sauvegarde faite, mais l'agent n'a trouvé aucune sauvegarde datée du 2026-12-13 : dernière sauvegarde sur R: `2026-12-11_114757Z`, rien d'écrit depuis 6 heures, aucun fichier de sauvegarde ailleurs.
  * Question posée ; réponse du porteur du projet : « une exception à la règle D-01 pour appliquer la 038 sans sauvegarde datée d'aujourd'hui ».
  * Appuis :
    * la sauvegarde du 2026-12-11, après la 035 ;
    * le fichier de retour arrière, qui rétablit exactement l'état précédent (banc) ;
    * la 038 ne modifie aucune donnée, seulement 7 définitions de fonctions.
  * L'exception vaut pour la 038 seulement. D-01 s'applique de nouveau aux migrations suivantes.
* **Application** : le 2026-12-13 vers 01:45 UTC, par `execute_sql`, le fichier entier en un seul appel. Exécution sans erreur.
* **Contrôles après (tous conformes)** :
  * relecture : les 7 empreintes « après 038 » ; attributs, droits, politiques, déclencheurs et autres fonctions inchangés ; historique à 37 lignes avant l'inscription ;
  * test d'accès : S-09 faux pour un visiteur (2 fonctions) ; S-10 refusé à un revendeur hors de la société ; le revendeur garde sa propre réponse ; le membre lit ses volumes ; aucune écriture ;
  * Security Advisor inchangé (1 erreur, 37 avertissements, 1 information) : la 038 corrige les corps, pas les droits d'exécution ;
  * aucune erreur PostgreSQL entre 01:30 et 01:50 UTC.
* **Historique** : `historique-038.sql`, gardé par les 7 empreintes → **38 lignes**, marqueur « phase-3 : appliquée par execute_sql et contrôlée ». Fichier déplacé de `supabase/pending/` vers `supabase/migrations/` sans renommage, empreinte identique : **38 fichiers pour 38 lignes**. Le fichier de retour arrière reste dans `supabase/pending/`.
* **Constats fermés en production** :
  * S-09 : `reseller_has_order_*` ne révèlent plus rien sur un autre revendeur ni à un visiteur ;
  * S-10 : `get_campaign_stock_summary` est réservée aux membres et à l'administration ;
  * OBS-1 à OBS-4.

  Les droits d'exécution sont conservés, et l'alerte « fonction `SECURITY DEFINER` exécutable » du Security Advisor demeure : sa revue reste une condition de G5.
* **Validation fonctionnelle (2026-12-13)** : le porteur du projet a fait trois contrôles Web (D-P3-3), tous conformes :
  * consultation des fiches de production côté Revendeur ;
  * consultation d'une proposition côté Société ;
  * recherche d'une commande par son numéro.

  Ses mots : « Tout fonctionne correctement. Tu peux donc consigner cette validation fonctionnelle de la 038 et poursuivre la phase 3. »

  Deux contrôles de la liste D-P3-3 n'ont pas été faits, car ils écrivent en production : la commande depuis une proposition et la création de campagne. Ils touchent `create_order_from_demand_response` et `guard_campaign_business_rules`, deux fonctions redéfinies par la 038. Ces deux chemins ne sont couverts que par le banc (19/19). Ils seront à observer à leur premier usage réel.
* **Reste à faire** : mise à jour centralisée de `security-rules.md` et de l'audit (S-09, S-10).
* **Retour arrière, sur décision seulement** : `retour-historique-038.sql` (SQL Editor, `DELETE` refusé par le connecteur), puis le fichier de retour arrière de la 038.
* **Suite de la phase 3** : MP-6 → MP-2 → MP-5 → MP-3a → MP-4 → W2 → MP-3b ; chaque application sur autorisation distincte, avec la sauvegarde du jour (D-01). D-P3-4 (correction des coordonnées) reste ouverte.
* **Documentation** :
  * `docs/decisions-log.md` (cet ADR) ;
  * `docs/pilotage-missions-A-B.md` (§ 24.3) ;
  * `docs/development-status.md` ;
  * `docs/changelog.md`.

### ADR-097 : MP-6 Appliquée en Production (S-12, Zones de Livraison) ; Sauvegarde du Jour Faite par l'Agent ; D-P3-5 Rendue
* **Date** : 2026-12-13 | **Statut** : Validé.
  * Application autorisée par le porteur du projet, en six étapes ordonnées (pilotage § 24.7).
  * Sauvegarde et configuration confiées à l'agent : « Fait toi-même la sauvegarde, remplie et scelle la configuration toi-même ».
* **Objet** : S-12 seulement.
  * Depuis la 008, la politique `campaign_delivery_zones_select` valait `TRUE` : toutes les zones de livraison, brouillons et campagnes closes compris, étaient lisibles sans compte.
  * MP-6 lui donne la règle de `campaign_destinations_select` : campagne active, ou membre de la société, ou administrateur, ou revendeur ayant commandé sur la campagne.
* **Forme** : `ALTER POLICY ... USING (...)`, sans `DROP`, que le connecteur refuse (037).
  * L'équivalence avec la forme d'origine `DROP` / `CREATE` est prouvée au banc v2 : empreinte identique.
  * Retour arrière : `ALTER POLICY ... USING (TRUE)`.
* **Sauvegarde du jour (D-01)** : `R:\sauvegardes-radiza\2026-12-13_024406Z`, faite par l'agent avec le kit A. Le porteur du projet a saisi lui-même le mot de passe dans les fenêtres du kit ; l'agent ne l'a jamais vu.
  * Contrôle du kit : code 0 (sceau `a135d538…0575`) ; outils : code 0.
  * A1 : code 0 (serveur 17.6, SSL `verify-full`, aucun objet illisible).
  * A2 et A3 : code 0.
    * `base.dump` : 796 252 octets (`bf3ef970…f573`).
    * Contenu : 69 tables et 986 lignes, dont un historique de 38 lignes.
  * A4 : 18 / 18 fichiers Storage conformes.
  * Configuration remplie par l'agent avec les lectures du connecteur (méthode D-S2-3).
    * Les clés ne sont pas écrites ; les champs non exposés sont marqués « À relever ».
    * Un nombre de la fiche d'inventaire a été corrigé avant le scellement : le schéma `cron` compte 38 lignes, et non 36.
    * Scellée (`4bfe4287…d93a`) ; A3 relancé : code 0.
  * Journal des sauvegardes complété sur R:.
* **Contrôles préalables (lecture seule, tous conformes)** :
  * relecture du schéma : 0 écart avec l'état « après 038 » ; historique de 38 lignes ;
  * garde de l'historique : 38 lignes, aucune inconnue, 38 fichiers rangés, aucune ligne de la phase 3 ;
  * test d'accès « avant », sans aucune écriture :
    * 22 zones, dont 3 de campagnes actives ;
    * visibles : visiteur 22, revendeur 22 (attendu 3), membre 22 (attendu 16) ;
    * **fuite S-12 confirmée en production**.
* **Application** : le 2026-12-13 à 02:49:54 UTC, par `execute_sql`, le fichier entier en un seul appel. Son empreinte (`5a94a323…56c5`) a été vérifiée avant. Exécution sans erreur.
* **Contrôles après (tous conformes)** :
  * relecture : 0 écart avec l'état attendu « après MP-6 ». Seule la condition de `_select` change. Son empreinte vaut `3a7d9b5446d9a66f7240aa95f9639358`, celle prévue par le banc ;
  * test d'accès « après », sans aucune écriture :
    * visiteur 3, soit les zones actives ;
    * revendeur 3, comme attendu ;
    * membre 16, comme attendu ;
    * **S-12 fermé** ;
  * Security Advisor inchangé à 02:51 UTC (1 erreur, 37 avertissements, 1 information) ;
  * journaux PostgreSQL de 02:40 à 03:00 UTC : deux points de contrôle ordinaires et l'instruction MP-6, aucune erreur.
* **Historique** : inscrit par `historique-040.sql` (`b18a8723…132c`) → **39 lignes**, marqueur « phase-3 : appliquée par execute_sql et contrôlée ».
  * Gardes du script : aucune ligne inconnue ; les 38 lignes rangées sont présentes ; la 038 est inscrite ; MP-6 est effective.
  * Le fichier est déplacé vers `supabase/migrations/` sans renommage, empreinte identique : **39 fichiers pour 39 lignes**.
  * Le fichier de retour arrière reste dans `supabase/pending/`.
* **Tests** : Web 196 / 196 ; mobile 360 / 360.
  * Le test d'état `tests/unit/c1MigrationHistory.test.ts` attendait encore 37 fichiers : il n'avait pas été mis à jour lors du rangement de la 038 et 2 tests échouaient.
  * Il vérifie désormais les 39 fichiers, les empreintes de la 038 et de MP-6, et la présence de leurs retours arrière.
* **D-P3-5 rendue : option 2**. Relecture du code et observation de l'usage réel, sans aucune demande créée en production. Plan d'observation : pilotage § 24.7.
* **Effet sur l'application** : aucun parcours légitime touché.
  * La page publique ne lit que les zones des campagnes actives.
  * La Société garde toutes ses zones.
  * Le revendeur garde les zones des campagnes où il a commandé.

  Un contrôle Web, en consultation seulement, est suggéré au porteur du projet.
* **Reste à faire** : mise à jour centralisée de `security-rules.md` et de l'audit (S-09, S-10, S-12).
* **Retour arrière, sur décision seulement** : `retour-historique-040.sql` (SQL Editor, `DELETE` refusé par le connecteur), puis le fichier de retour arrière de MP-6.
* **Suite de la phase 3** : lot B, soit MP-2, la correction des coordonnées (D-P3-4) et MP-5. Chaque migration sur autorisation distincte, avec la sauvegarde du jour (D-01).
* **Documentation** :
  * `docs/decisions-log.md` (cet ADR) ;
  * `docs/pilotage-missions-A-B.md` (§ 24.8 et en-tête) ;
  * `docs/development-status.md` ;
  * `docs/changelog.md`.

### ADR-098 : MP-2 et MP-5 Appliquées en Production ; D-P3-4 Rendue (V2) ; Correction V2 des Coordonnées Appliquée ; Lot B Terminé
* **Date** : 2026-12-14 | **Statut** : Exécuté (MP-2, MP-5, puis correction V2 sur autorisation du porteur du projet : « fait le toi-même »).
* **Décisions du porteur du projet** (message du 2026-12-14) :
  * **D-P3-4 : variante V2**, pour retirer toutes les coordonnées privées recopiées depuis les comptes des créateurs ;
  * **MP-2 autorisée** en six étapes : sauvegarde du jour, mot de passe saisi par le porteur du projet, intégrité sur R:, contrôles préalables, application, contrôle et historique ;
  * **MP-5 autorisée** dans la même séance, par une autorisation distincte, avec ses propres contrôles ;
  * **correction V2 non autorisée** : relecture de l'inventaire corrigé, présentation des nombres, puis attente.
* **Sauvegarde du jour (D-01)** : `R:\sauvegardes-radiza\2026-12-14_014651Z`, faite par l'agent. Le porteur du projet a tapé le mot de passe dans les fenêtres A1 et A2.
  * A1 : code 0. A2 et A3 : code 0. `base.dump` : 796 776 octets (`3d1f4a87…e3e2`).
  * 69 tables, 989 lignes, historique de 39 lignes. A4 : 18 / 18.
  * Configuration remplie par le connecteur et scellée (`2b18e37f…3bc1`) ; A3 relancé : code 0.
  * Erreur consignée au journal : la fiche scellée du 2026-12-13 indique une « Sauvegarde associée » erronée (`2026-12-11_114757Z`). Elle n'est pas modifiée ; corrigé dans la fiche du 2026-12-14.
* **MP-2 (20261203000039)** :
  * contrôles préalables conformes : 0 écart avec « après MP-6 », garde de 39 lignes ;
  * appliquée par `execute_sql` à **01:58:23 UTC**, le fichier entier (`1f8632ae…7d61`), sans erreur ;
  * contrôles après conformes : 0 écart avec « après MP-2 » ; Security Advisor inchangé (1 / 37 / 1) ; journaux sans erreur ;
  * `historique-039.sql` → **40 lignes** ; fichier rangé sans modification.
* **MP-5 (20261203000041)**, sous sa **forme sans DROP** :
  * `CREATE OR REPLACE TRIGGER` et `ADD CONSTRAINT` seul ; équivalence avec la forme d'origine prouvée au banc du lot B (empreinte identique) ; original conservé hors du dépôt ;
  * contrôles préalables conformes : 0 écart avec « après MP-2 », D-10 : 0 sur 18, contrainte absente, garde de 40 lignes ;
  * appliquée à **02:00:53 UTC** (`51e8b08d…b474`), sans erreur ;
  * contrôles après conformes : 0 écart avec « après MP-5 » ; contrainte présente et validée ; Security Advisor inchangé ; journaux sans erreur ;
  * `historique-041.sql` → **41 lignes** ; fichier rangé : **41 fichiers pour 41 lignes**.
  * Le retour arrière garde ses `DROP` : SQL Editor, sur décision seulement.
* **Tests** : Web 196 / 196, avec le test d'état de l'historique mis à jour pour 41 fichiers ; mobile 360 / 360.
* **Inventaire corrigé relu en production**, en lecture seule et en comptages seulement :
  * 6 sociétés ; 5 e-mails et 5 téléphones recopiés ; 6 sociétés touchées ;
  * cohérent dans toutes ses lignes ;
  * seules les lignes 6 et 13 diffèrent de la lecture du 2026-12-13, comme prévu après la correction du défaut ;
  * aperçu V2 en lecture seule : 5 / 5 / 6.
* **Correction V2 préparée, non exécutée** : `correction-V2-5-5-6-execute-sql.sql` (`f33af71a…ef7f`), dérivée du script du dépôt inchangé.
  * Une instruction, deux colonnes ; tout est annulé au moindre écart avec 5 / 5 / 6.
  * Valeurs d'avant : sauvegarde `2026-12-14_014651Z` (données de `companies` inchangées depuis).
  * Autorisée ensuite par le porteur du projet (« fait le toi-même ») et appliquée : voir ci-dessous.
* **Lots C et D, préparation locale** :
  * MP-3a, MP-4 et MP-3b sans `DROP` ;
  * banc sur l'image exacte de la production après MP-5 : **0 anomalie** (MP-3a 34/34, MP-4 37/37, MP-3b 8/8, batterie complète, trois retours arrière exacts) ;
  * contrôle des déclencheurs d'événements préparé.
  * Aucune autorisation demandée ni reçue pour ces lots.
* **Effet sur l'application** :
  * un onboarding revendeur sans type valide est refusé (S-05) ;
  * un nouvel onboarding de société ne recopie plus l'adresse de connexion ni le numéro du compte ;
  * la base refuse un minimum de commande supérieur à la quantité mise en vente (S-08).
  * Le Web déployé transmet déjà le type et vérifie déjà le minimum. Aucun parcours légitime n'est touché.
* **Correction V2 appliquée** le 2026-12-14 vers **02:15 UTC**, par execute_sql. Préalables : sauvegarde 2026-12-14_014651Z revérifiée sur R: (`base\base.dump` d'empreinte inchangée) ; empreinte du script vérifiée. Le corps du script a été envoyé à l'identique, avec un en-tête de commentaires abrégé.
  * Bilan du script : « CORRECTION V2 conforme à l'inventaire : 5 adresse(s), 5 numéro(s), 6 société(s) ».
  * Inventaire relu après, en lecture seule :
    * copies : **0** (ligne 8) ; 6 sociétés sans aucune copie ;
    * coordonnées propres intactes : 1 e-mail, 1 téléphone (lignes 12 et 13) ;
    * e-mails vides : 5 ; téléphones vides : 5.
    * Les 6 fiches comptent désormais comme modifiées : updated_at a été rafraîchi par `trg_companies_updated_at`, comme prévu.
  * Journaux PostgreSQL sans erreur. Le connecteur a accepté l'UPDATE.
  * **Effet** : plus aucune coordonnée privée de créateur n'est lisible par les autres utilisateurs connectés à travers companies. Les sociétés concernées voient « Non renseigné » et peuvent ressaisir leurs coordonnées publiques depuis leur profil.
  * Retour arrière : aucun automatique ; valeurs d'avant dans la sauvegarde 2026-12-14_014651Z.
* **Lot B terminé.**
* **Reste à faire** : mise à jour centralisée de `security-rules.md` et de l'audit (S-05, S-08, S-09, S-10, S-12, coordonnées recopiées) ; lots C puis D.
* **Documentation** : `docs/decisions-log.md` (cet ADR) ; `docs/pilotage-missions-A-B.md` (§ 24.10, § 24.11 et en-tête) ; `docs/development-status.md` ; `docs/changelog.md`.

### ADR-099 : Lot C Exécuté : MP-3a et MP-4 Appliquées en Production
* **Date** : 2026-12-14 | **Statut** : Exécuté (autorisation du porteur du projet : « lance le lot C, fait la sauvegarde toi-même »).
* **Autorisation** : lot C, soit MP-3a puis MP-4, chacune avec ses contrôles préalables et ses contrôles après ; nouvelle sauvegarde faite par l'agent, le mot de passe étant saisi par le porteur du projet dans les fenêtres du kit.
* **Sauvegarde (D-01)** : `R:\sauvegardes-radiza\2026-12-14_022501Z`, nécessaire parce que la correction V2 avait changé les données de `companies` :
  * vérification du kit : code 0 (sceau `a135d538…0575`, 85 fichiers) ;
  * A1 : code 0. A2 et A3 : code 0. `base.dump` : 798 115 octets (`28e5bc7a…247b`) ;
  * 69 tables, 991 lignes, historique de 41 lignes, 6 sociétés. A4 : 18 / 18 ;
  * configuration remplie par le connecteur à 02:28 UTC (Security Advisor 1 / 37 / 1), aucun motif sensible, scellée (`44b79e46…effe`) ; A3 relancé : code 0 ; aucun fichier `.partiel` ;
  * journal des sauvegardes complété.
* **Contrôles préalables du lot** (02:30 UTC), en lecture seule :
  * 0 écart avec « après MP-5 » ;
  * garde de l'historique : 41 lignes, 0 inconnue, 38 fichiers rangés, 039, 040 et 041 inscrites ;
  * `pgrst_ddl_watch` présent et actif (rechargement du cache de l'API) ;
  * les cinq fonctions du lot absentes.
* **MP-3a (20261206000042)** :
  * appliquée par `execute_sql` à **02:32:23 UTC**, le fichier entier (`b31a8193…6d9f`), sans erreur ;
  * contrôles après : 0 écart avec « après MP-3a » ; les quatre fonctions de demande sont `SECURITY DEFINER`, `search_path` vide, exécutables par `authenticated` seulement, empreintes attendues ;
  * Security Advisor : **1 / 41 / 1**. L'avertissement « authenticated » passe de 28 à 32 fonctions : les quatre nouvelles, comme prévu (pilotage § 24.11) ;
  * journaux PostgreSQL : niveau LOG seulement ;
  * `historique-042.sql` → **42 lignes** ; fichier rangé sans modification ; retour arrière conservé dans `supabase/pending`.
* **MP-4 (20261207000044)** :
  * contrôles préalables : 0 écart avec « après MP-3a » ; garde de 42 lignes ; préconditions du bloc 0 présentes (5 fonctions sur 5, 3 déclencheurs sur 3) ; fonction absente ;
  * appliquée à **02:36:53 UTC** (`afc2ed99…e1bf`), sans erreur ;
  * contrôles après : 0 écart avec « après MP-4 » ; `create_campaign_with_destinations` en `SECURITY INVOKER`, `search_path` vide, `authenticated` seulement, empreinte `9611350d…b890` ; Security Advisor inchangé (1 / 41 / 1) ; journaux : LOG seulement ;
  * `historique-044.sql` → **43 lignes** ; fichier rangé : **43 fichiers pour 43 lignes**.
* **Messages nouveaux** : l'autorisation « lance le lot C » a été lue comme valant validation des messages annoncés « à valider avec l'autorisation d'application » (pilotage § 5.3, décisions n° 8 et n° 11) :
  * MP-3a : « Seules les demandes générales peuvent être modifiées. » et « Seules les demandes actives peuvent être annulées. » ;
  * MP-4 : « Statut initial invalide : une campagne est créée en brouillon ou ouverte (active). »
  * Une autre formulation reste possible : elle demanderait une nouvelle définition de la fonction, à autoriser comme une migration.
* **Effet sur l'application** :
  * aucun droit n'est retiré : l'écriture directe dans `demands` reste ouverte jusqu'à MP-3b ;
  * le Web déployé (W1) appelait déjà ces fonctions et ne revenait au chemin direct que si elles manquaient : il passe désormais par elles, sans nouveau déploiement ;
  * la création, la modification et l'annulation d'une demande, ainsi que la création d'une campagne avec ses zones, destinations et dépôts, se font chacune en une seule transaction, avec les contrôles plus stricts annoncés dans les en-têtes des migrations ;
  * le mobile garde son verrou des écritures (G2).
* **Tests** : Web 196 / 196, avec le test d'état de l'historique mis à jour pour 43 fichiers ; mobile 360 / 360.
* **Commentaires devenus inexacts**, non modifiés : `src/lib/utils/demandRpc.ts` (ligne 2) et `mobile/src/services/supabase/demands.ts` (ligne 12) décrivent encore MP-3a comme non appliquée, dans `supabase/pending`. À corriger avec le prochain lot Web, comme `publicCampaign.ts`.
* **Correction d'écriture dans l'ADR-098** : deux mots abîmés à l'écriture (`base\base.dump` et `trg_companies_updated_at`) ont été rétablis ; aucun fait n'est modifié.
* **Reste à faire** :
  * lot D (option 2 de D-P3-5) : observation de W2 dans les journaux de l'API, sur autorisation de chaque lecture ; validation du critère « W2 vérifié » (pilotage § 24.7) ; puis MP-3b, sur autorisation distincte ;
  * mise à jour centralisée de `security-rules.md` et de l'audit.
* **Documentation** : `docs/decisions-log.md` (cet ADR) ; `docs/pilotage-missions-A-B.md` (§ 24.13 et en-tête) ; `docs/development-status.md` ; `docs/changelog.md`.

### ADR-100 : Lot D Exécuté : W2 Vérifié, MP-3b Appliquée en Production
* **Date** : 2026-12-14 | **Statut** : Exécuté (porteur du projet : « garde les messages, lance le lot D »).
* **Décisions du porteur du projet** :
  * les trois messages nouveaux de MP-3a et de MP-4 sont **gardés** tels quels (ADR-099) ;
  * **lot D lancé**, lu comme valant, selon le plan des § 24.7 et § 24.11 du pilotage : autorisation des lectures des journaux, adoption du critère « W2 vérifié » proposé, puis MP-3b si le critère est rempli et les contrôles conformes.
  * Le premier envoi de MP-3b a été retenu par le garde-fou d'exécution du poste ; le porteur du projet a autorisé explicitement cet appel exact, qui a ensuite été exécuté une seule fois.
* **Observation de W2** (option 2 de D-P3-5), en lecture seule, comptages seulement, sans aucune donnée personnelle :
  * journaux de l'API sur 24 heures : 36 requêtes, toutes `GET /storage` en 200, faites par les sauvegardes du jour ; **aucune requête `/rest/v1`** : ni écriture directe dans `demands`, ni appel aux fonctions, faute d'usage réel ;
  * la fenêtre précédente est vide : les journaux ne sont gardés qu'environ un jour (offre gratuite) ;
  * journaux de PostgREST : cache rechargé seul à 02:32:24 UTC (42 fonctions, +4 de MP-3a) et à 02:36:54 UTC (43, +1 de MP-4). Le Web trouve donc les fonctions et ne prend jamais son chemin direct.
* **Audit du code** :
  * Web : les quatre écritures directes de `src/lib/actions/demands.ts` ne servent que si la fonction est absente (`isMissingRpcFunction`) ;
  * les noms de paramètres correspondent exactement aux signatures réelles, ce que vérifie aussi `w2DemandesRpc.test.ts` ;
  * `src/` n'a aucune modification locale depuis W1 ;
  * mobile : lectures seulement, et écritures verrouillées ; administration : aucune écriture.
* **Écrivains de `demands` en base** (lecture seule) : `cancel_demand`, `create_general_demand`, `create_order_from_demand_response`, `create_production_demand`, `update_demand`, tous `SECURITY DEFINER` ; aucune fonction `SECURITY INVOKER` ni aucun déclencheur n'y écrit. MP-3b ne les touche pas.
* **Critère « W2 vérifié » rempli** :
  1. MP-3a appliquée et contrôlée ;
  2. audit du code déployé confirmé ;
  3. aucune écriture directe dans `demands` depuis MP-3a ;
  4. sans usage réel, sans objet : la preuve repose sur l'audit et sur le banc (34 / 34).
* **MP-3b (20261206000043)** :
  * contrôles préalables : sauvegarde `2026-12-14_022501Z` revérifiée sur R: (`base\base.dump`, 798 115 octets, empreinte inchangée) ; 0 écart avec « après MP-4 » ; garde de 43 lignes ; les quatre fonctions de MP-3a présentes ; droits `INSERT` et `UPDATE` encore ouverts à `authenticated`, comme attendu ;
  * appliquée par `execute_sql` à **02:54:53 UTC**, le fichier entier (`bedb95b8…6939`), sans erreur ; son contrôle intégré n'a trouvé aucun droit restant ;
  * contrôles après : 0 écart avec « après MP-3b » ; droits de `demands` : `anon=rm`, `authenticated=rdm` ; Security Advisor inchangé (1 / 41 / 1) ; journaux : LOG seulement ;
  * `historique-043.sql` → **44 lignes** ; fichier rangé : **44 fichiers pour 44 lignes**. Le retour arrière (un `GRANT INSERT, UPDATE … TO authenticated`) reste dans `supabase/pending`.
* **Effet sur l'application** :
  * une demande ne se crée, ne se modifie et ne s'annule plus que par les fonctions de MP-3a. Un revendeur connecté ne peut plus contourner les contrôles en écrivant directement par l'API (constat S-04) ;
  * la lecture et les politiques ne changent pas ; la suppression reste régie par les politiques ;
  * le chemin direct du Web n'est plus utilisable : s'il était atteint, il échouerait par un refus de droit. Il pourra être retiré dans un prochain lot Web ;
  * effet de bord connu et accepté par la migration : l'administration perd la modification directe des demandes par l'API ; aucun écran ne l'emploie.
* **Tests** : Web 196 / 196, avec le test d'état de l'historique mis à jour pour 44 fichiers (seule la 036 reste préparée) ; mobile 360 / 360.
* **Porte G3** : toutes ses migrations sont appliquées (MP-2, MP-5, MP-3a, MP-4, MP-3b) et W2 est déployée et vérifiée. Il reste la **recette de W2**, qui se fera au premier usage réel puisqu'aucune donnée d'essai n'est créée en production (option 2), puis la décision du porteur du projet. G3 n'est pas déclarée franchie.
* **Reste à faire** :
  * recette de W2 au premier usage réel : appels aux fonctions en 200, dans les journaux de l'API, lus sur autorisation ;
  * décision sur G3, puis, séparément, sur l'ouverture des écritures mobiles ;
  * prochain lot Web : commentaires devenus inexacts (`demandRpc.ts`, `demands.ts` mobile, `publicCampaign.ts`) et chemin direct devenu inutile ;
  * mise à jour centralisée de `security-rules.md` et de l'audit (S-04, S-05, S-07, S-08, S-09, S-10, S-12, coordonnées recopiées).
* **Documentation** : `docs/decisions-log.md` (cet ADR) ; `docs/pilotage-missions-A-B.md` (§ 24.14 et en-tête) ; `docs/development-status.md` ; `docs/changelog.md`.

### ADR-101 : Lot E (Nettoyage Web et Mobile, Signatures, Documents de Sécurité) ; Plan d'Exécution de G3
* **Date** : 2026-12-14 | **Statut** : Réalisé en local ; en attente de validation. Rien en production, aucun déploiement, aucune commande Git.
* **Autorisation du porteur du projet** : lot E « en local uniquement » (chemins directs des demandes, commentaires, signatures, `security-rules.md` et audit, revue des tests) ; préparation de G3 en parallèle.
  * Le verrou `writeGate` reste en place ; aucune écriture mobile n'est réactivée.
  * Recette de W2 au premier usage réel, avec lecture des journaux sur autorisation.
  * Aucune migration, aucune donnée ni configuration de production, aucun commit, push, merge ni déploiement.
* **Décisions de l'agent, dans ce périmètre** :
  * retrait des seuls chemins directs des **demandes** : MP-3b les a rendus inutilisables. Le chemin direct de la **création de campagne** est gardé, car l'insertion directe reste permise (D-26 non tranchée) ;
  * `isMissingRpcFunction` est gardé (campagnes du Web, mobile) ;
  * `productionDemandCountry` est gardé comme référence de BR-DEM-05, comparée à la fonction par les tests ;
  * les textes du mobile qui parlent d'une migration « non appliquée » ne changent pas : ils sont fixés par des tests et les écritures restent verrouillées. Ils sont repris dans le plan G3 ;
  * les en-têtes des migrations rangées ne changent pas : fichiers gardés à l'octet près, tels qu'appliqués.
* **Réalisé** :
  * `src/lib/actions/demands.ts` : les quatre actions passent **seulement** par les fonctions de MP-3a. En cas d'échec : message de la fonction ou repli, rien d'écrit. Plus d'écriture directe dans `demands`, plus d'appel séparé à `notify_company_on_demand_received`. Province exigée avant l'appel pour une demande sur production ;
  * commentaires mis à l'état réel dans 12 fichiers Web et mobile, sans changement de code exécuté ni de texte affiché ;
  * `tests/fixtures/rpc-signatures-production.json` : 41 signatures, relevé en lecture seule du 2026-12-14 ;
  * `tests/unit/rpcSignatures.test.ts` : 6 tests ; 50 appels nommés (25 fonctions), **aucun écart** avec la production ni avec les migrations du dépôt ; le test échoue bien sur une référence faussée ;
  * `docs/security-rules.md` : § 3, § 7, § 10 mis à jour, § 11 ajouté. `docs/supabase-integration-audit.md` : état des constats au 2026-12-14 en tête, constat d'origine conservé. Renvoi dans la feuille de route ;
  * tests réécrits : `w2DemandesRpc.test.ts` (2) ; `missionA5PaysTypeRevendeur.test.ts` (1 remplacé par 2, BR-DEM-05 vérifiée dans `create_production_demand`).
* **Tests** : Web **203 / 203** (196 avant) ; mobile **360 / 360** ; `tsc` Web et mobile : 0 erreur. ESLint non lancé (aucune configuration dans le projet).
* **Effet** : aucun en production tant que le lot E n'est pas déployé.
  * Une fois déployé, aucun changement d'usage tant que les fonctions existent : la version en ligne les emploie déjà.
  * Après ce déploiement, un retour arrière de MP-3a devrait s'accompagner du redéploiement de la version précédente du Web.
* **Constats sans correction** (pilotage § 24.15.2) :
  * `notify_company_on_demand_received` n'est plus appelée par le Web ; elle reste exécutable par `authenticated` ;
  * 7 fonctions `SECURITY DEFINER` restent exécutables par `anon` (aides RLS) ;
  * `lookup_order_for_delivery` est VOLATILE mais ne fait que lire ;
  * trois textes du mobile disent « non appliquée » ;
  * les en-têtes des migrations rangées disent « NON APPLIQUÉE » ;
  * écart connu de MP-3a pour l'administrateur.
* **Plan d'exécution de G3** (pilotage § 24.15.3) :
  * préalables : R-1 recette de W2 au premier usage réel (journaux sur autorisation) ; R-2 décision G3 ; R-3 **D-G3-1** (environnement d'essai séparé recommandé, puis premier usage réel ; à défaut, premier usage réel seul) ; R-4 déploiement facultatif du lot E ;
  * G3-1 : demandes (4 fonctions de MP-3a) et campagnes déjà branchées (création MP-4, statut, réouverture, report) ;
  * G3-2 : modification de campagne à brancher sur `update_campaign_with_destinations` ;
  * G3-3 : autres écritures déjà en place (commandes, livraison, propositions, notifications, profils) ;
  * hors G3 : onboarding et inscription (D-16, `expo-crypto`, SMTP), catalogue et productions (voie B, G4), date estimée (MP-1) ;
  * pour chaque étape : contrôles avant en lecture seule (signatures comparées à la référence, droits et politiques, Security Advisor), politique exacte et test du verrou, banc `mission_b_ecritures` proposé, parcours Expo Go selon D-G3-1, journaux après le premier usage. Retour arrière : remise de la politique G2.
* **Décisions attendues** : validation du lot E ; autorisation de lire les journaux après le premier usage réel (R-1) ; décision G3 ; D-G3-1 ; déploiement du lot E (facultatif) ; garder ou retirer `productionDemandCountry`.
* **Documentation** : `docs/decisions-log.md` (cet ADR) ; `docs/pilotage-missions-A-B.md` (§ 24.15 et en-tête) ; `docs/development-status.md` ; `docs/changelog.md` ; `docs/security-rules.md` ; `docs/supabase-integration-audit.md` ; `docs/supabase-integration-roadmap.md`.

### ADR-102 : Lot E Déployé ; Préparation de G3-1 (Écritures Mobiles des Demandes et des Campagnes), sans Activation ; Étude de l'Environnement d'Essai
* **Date** : 2026-12-14 | **Statut** : Déploiement du lot E fait par le porteur du projet et vérifié. Préparation de G3-1 réalisée en local, en attente de validation. G3-1 **non activée**. Rien en production.
* **Décisions et consignes du porteur du projet** :
  * lot E validé ;
  * déploiement fait par lui-même (« je veux le faire seul »), confirmé : « déploiement fait, vercel tout marche bien » ;
  * préparation de G3-1 demandée : fonctions, signatures, droits et RLS ; déverrouillage limité ; tests ; scénarios sur téléphone ; retour à G2 ; banc sur copie restaurée ;
  * environnement d'essai séparé privilégié pour R-3, à étudier sans créer de projet, engager de frais ni modifier de configuration ;
  * aucune activation des écritures mobiles sans accord explicite.
* **Déploiement du lot E** :
  * `main` = `10b112f` (PR n° 6), arbre identique à celui de `c9c197c` ;
  * contrôles HTTP anonymes conformes et comparés à W1 (S-06 toujours ouvert) ;
  * demandes non essayées en ligne : R-1 inchangé ;
  * fichier vide `mobile/Nouveau document texte.txt` inclus dans le commit.
* **Réalisé** :
  * `mobile/src/services/supabase/writeGate.ts` :
    * `G2_WRITE_POLICY` reprend la politique en vigueur, et `MOBILE_WRITE_POLICY = G2_WRITE_POLICY` : comportement inchangé ;
    * `G3_1_WRITE_POLICY` préparée et non branchée : `create_general_demand`, `update_demand`, `create_production_demand`, `cancel_demand`, `create_campaign_with_destinations`, `notify_resellers_on_campaign_opened`, `reopen_campaign`, `update_destination_arrival_date`, et `campaigns` en `update` ;
    * limite facultative `updateColumns` : G3-1 n'ouvre que `campaigns.status` ;
  * `mobile/tests/supabase-verrou-g3-1.test.mjs` : 7 tests. Ils couvrent la politique en vigueur (G2), la liste figée, la présence en production avec `authenticated` seulement, le verrou, les parcours, les écritures restées fermées et le retour à G2 ;
  * `supabase/tests/g3_1_ecritures_mobile_test.sql` : 39 contrôles, sur base locale seulement ;
  * `D:\radiza-mission-a\banc-g3-1.ps1` exécuté :
    * relecture du schéma sans écart avec la production après MP-3b ;
    * G3-1 39 / 39 ; toutes les batteries existantes vertes ;
    * contre-essai avec faille simulée détectée (03, 05, 09, 37) ;
    * 0 anomalie ;
  * `D:\radiza-mission-a\banc-g3-1-copie-restauree.ps1` préparé, non exécuté (R:, S: neuf, autorisation D-02) ;
  * `docs/g3-1-preparation.md` : déploiement, fonctions, déverrouillage, tests, 15 scénarios Expo Go, environnement d'essai, décisions.
* **Tests** : mobile **367 / 367** (360 avant) ; Web **203 / 203** ; `tsc` Web et mobile : 0 erreur.
* **Constats, sans correction** :
  * `notify_resellers_on_campaign_opened` et `update_destination_arrival_date` en `search_path = public, pg_temp` (revue R-2, G5) ;
  * messages distincts, sans accent, de `update_destination_arrival_date` ;
  * texte du refus du verrou à revoir à l'activation ;
  * texte « MP-5 non appliquée » (G3-2).
* **Environnement d'essai (R-3)** :
  * relevé en lecture seule : offre gratuite, deux projets actifs, aucune place gratuite libre ;
  * règle officielle : deux projets gratuits actifs par propriétaire ou administrateur ; un projet en pause ne compte pas ;
  * options :
    * A, mettre en pause l'autre projet : 0 $ ;
    * B, nouvelle organisation Pro pour le seul projet d'essai : environ 25 $ par mois ;
    * C (environ 45 $), D et E non recommandées ;
  * prérequis P-1 à P-12 : création, 44 migrations, preuve d'identité par le kit C, réglages Auth, comptes par les parcours, `.env.development.local` pour le Web local et le mobile (ordre d'Expo vérifié), activation locale de G3-1 hors commit, règles du connecteur, fin de séance ;
  * pas de restauration de la sauvegarde de production dans le projet d'essai.
* **Décisions attendues** :
  * D-G3-1 (A ou B) ;
  * création du projet d'essai et méthode d'application des migrations ;
  * banc sur copie restaurée (facultatif) ;
  * R-1, R-2 ;
  * D-G3-2 (activation de G3-1, texte du refus) ;
  * commit par le porteur du projet.
* **Documentation** : `docs/g3-1-preparation.md` (nouveau) ; `docs/decisions-log.md` (cet ADR) ; `docs/pilotage-missions-A-B.md` (§ 24.16 et en-tête) ; `docs/development-status.md` ; `docs/changelog.md`.
* **Suite du 2026-12-14 : environnement d'essai `radiza-essai` (option A)**. Statut : environnement créé, schéma appliqué, contrôles G3-1 conformes ; G3-1 **toujours non activée**, même sur l'essai. Rien en production.
  * **Décisions et consignes du porteur du projet** :
    * option A ; pause du projet CHARIS MINISTRIES confirmée « sans conséquence importante » ;
    * création de `radiza-essai` en `eu-central-1`, offre gratuite ; écart de version de PostgreSQL et mot de passe généré acceptés ;
    * méthode A : `psql` depuis le poste, une migration à la fois, après un passage `-Verifier` sans écriture ; mot de passe saisi par le porteur du projet ;
    * tâche de clôture laissée inactive ; aucune clé Cloudinary réelle pendant les essais ;
    * lecture strictement seule de l'empreinte du schéma de production, sans données personnelles ;
    * puis : configuration locale (Web et mobile vers l'essai), contrôles G3-1 sur l'essai, documentation ;
    * limites : pas encore les quatre comptes d'essai, pas de recette sur téléphone, pas d'activation de G3-1 même sur l'essai, production et son verrou intouchés ; aucun commit, push, fusion ni déploiement.
  * **Projets** :
    * production `gonerlgkdnbdewjbebvq` : ACTIVE_HEALTHY tout du long, aucune modification ;
    * CHARIS MINISTRIES `jxpbcbqpqyhyqqpktljm` : en pause, restaurable 90 jours ; pour la relancer, mettre d'abord `radiza-essai` en pause ;
    * `radiza-essai` `ptbzpnizrjbsmehwhvby` : PostgreSQL 17.12, offre gratuite, créé vide (0 compte, 0 objet dans `public`).
  * **Connexion** :
    * le poste n'a pas d'IPv6 : l'hôte direct de la base (IPv6 seulement) est injoignable ;
    * passage par le pooler en mode session (`aws-1-eu-central-1.pooler.supabase.com:5432`), certificat vérifié (`verify-full`) ;
    * scripts hors dépôt (`D:\radiza-mission-a\essai\`) : 6 cibles interdites refusées sur 6, pour chacun des deux scripts, avant toute demande de mot de passe.
  * **Application** : 44 migrations de 11:32:08 à 11:38:45 UTC, code 0.
    * Une transaction et une ligne d'historique par migration ; pré-script de la 014 ; 036 non appliquée, comme en production.
    * État final : 24 tables, toutes sous RLS ; 56 fonctions ; 51 politiques de `public` ; historique de 44 lignes (dernière `20261207000044`) ; 0 compte.
  * **Empreinte comparée à la production** (lecture seule des deux côtés) : 15 catégories et signatures des 41 fonctions appelables identiques, hors écarts connus du lot 0.2c :
    * n° 2 : `_backup_profiles_pre_auth4`, production seulement ;
    * n° 3 : `rls_auto_enable` et `ensure_rls`, option de la plateforme ;
    * n° 4 : `create_custom_product_and_associate`, seuls les commentaires du corps diffèrent ;
    * tâche de clôture : inactive par décision.
  * **Configuration locale** :
    * `.env.development.local` (Web) et `mobile/.env.development.local` créés, ignorés par Git, avec la seule clé publique `anon` de l'essai ;
    * Cloudinary neutralisé (trois variables vides) ; `EXPO_PUBLIC_WEB_URL` vide ; `.env.local` non modifiés ;
    * cibles vérifiées sans afficher les clés : `next dev` et Expo (développement) visent l'essai, `next build` la production.
  * **Contrôles de sécurité G3-1 sur l'essai** (11:56:58 à 11:57:28 UTC) :
    * batterie du dépôt inchangée (SHA-256 `7472f4b6…`) : **39 / 39**, aucune erreur ;
    * état après identique à l'état avant : aucune donnée résiduelle (0 compte ; 108 lignes de référence venues des migrations ; 0 fichier) ;
    * aucune anomalie.
  * **Security Advisor** : essai 1 / 38 / 0 (11:40 et 12:02 UTC) ; production 1 / 41 / 1 (dernier relevé documenté, lot D). Causes prouvées et hypothèses : pilotage § 24.17.4.
  * **Constat** : le kit de sauvegarde vise l'hôte direct de la production. Sans IPv6, la prochaine sauvegarde pourrait échouer ; le pooler en mode session est prévu par la procédure du kit (changement de configuration à autoriser). Rien n'est modifié.
  * **Décisions attendues** :
    * réglages Auth de l'essai, par le porteur du projet (P-5) ;
    * règles du connecteur pour l'essai (P-10) ;
    * création des quatre comptes d'essai ;
    * D-G3-2 (activation de G3-1 sur l'essai seulement) ;
    * facultatif : relecture en lecture seule du Security Advisor de la production.
* **Documentation (suite)** : `docs/decisions-log.md` (cette suite) ; `docs/pilotage-missions-A-B.md` (§ 24.17 et en-tête) ; `docs/g3-1-preparation.md` (§ 6.4, § 6.5, § 7, § 8). `docs/development-status.md` et `docs/changelog.md` ne sont pas mis à jour.
* **Relecture du Security Advisor de la production** (2026-12-14, 12:24 UTC, lecture seule, autorisée) : 1 / 41 / 1, inchangé ; `rls_auto_enable` figure dans les listes `anon` et `authenticated` : H-1 et H-3 confirmées, H-2 ouverte (pilotage § 24.17.8). Fiche de recette G3-1 préparée hors dépôt. Puis, à la demande du porteur du projet, `docs/development-status.md` et `docs/changelog.md` mis à jour. `radiza-essai` est conservé pour les développements futurs : il ne doit pas être supprimé.
* **Suite du 2026-12-15 : recette G3-1 sur Expo Go dans `radiza-essai`**. Statut : recette terminée sur l'essai seulement. T-1 à T-4, T-5a et T-6 à T-14 conformes ; T-5b reporté. Retour à G2 (T-15) **non conforme aux deux premières tentatives**, avec des écritures d'essai non prévues, puis **conforme à la troisième**. G3-1 non activée en production. Rien en production.
  * **Décisions et consignes du porteur du projet** :
    * diagnostic du refus des inscriptions revendeurs avant tout scénario, sans contournement, sans création de compte en base, sans modification de la production ;
    * « Confirm email » maintenu sur l'essai ; inscriptions retentées le 15/12, après retour du quota ;
    * lectures SQL en lecture seule sur l'essai ;
    * activation temporaire de G3-1 dans `bootstrap.ts`, pas dans `writeGate.ts`, seulement si l'application vise exactement `ptbzpnizrjbsmehwhvby` ; sauvegarde et empreinte avant ; restauration exacte à T-15 ;
    * T-6 et T-11 à 2 t ; T-5b seulement si la mémoire du poste le permet ;
    * arrêt immédiat en cas d'écriture inattendue ou de comportement non conforme ;
    * données créées par erreur conservées comme traces ; aucune donnée modifiée ;
    * consignation dans la documentation par ajouts seulement.
  * **Refus des inscriptions revendeurs** : 429 `over_email_send_rate_limit` (14/12, 13:24 à 13:33 UTC), dû à « Confirm email » et au service d'e-mails intégré, limité à 2 e-mails par heure. Réglage Auth et limite de la plateforme ; ni règle métier, ni défaut propre aux revendeurs. Le Web affiche un message générique pour ce cas : correction proposée, non appliquée. R1 et R2 créés le 15/12 sans erreur.
  * **Activation** :
    * `bootstrap.ts` sauvegardé (`1dc1a2f6…`) ; deux lignes modifiées vers 13:05 UTC : G3-1 seulement si l'URL est celle de l'essai, sinon G2 ;
    * `writeGate.ts` jamais modifié (G2, `0953ab4b…`) ;
    * cible prouvée par la connexion de R1 dans les journaux Auth de l'essai (13:13:18 UTC) ;
    * jamais commitée.
  * **Scénarios T-1 à T-14** (contrôles en lecture seule et journaux de l'API de l'essai après chaque bloc) :
    * demandes : création, modification, annulation (un seul appel malgré un double appui), demande sur production ; notifications aux seules sociétés concernées ;
    * bouton de demande absent sur une production planifiée (T-5a) ;
    * campagnes : brouillon, ouverture, suspension, réactivation, clôture, réouverture, report de date, création ouverte ; volume engagé recontrôlé à chaque étape ; R1 notifié une seule fois par campagne, R2 jamais ;
    * refus D2 sur une production en culture (T-12) ;
    * brouillons de A invisibles pour B, à l'écran et sous les droits de B en base (T-13) ;
    * actions de G3-3 refusées par le verrou pour A et R1 (T-14) ; rien en base ;
    * T-5b reporté : Web local et Expo ensemble impossibles faute de mémoire (environ 0,5 Go libres) ;
    * aucune écriture inattendue de T-1 à T-14.
  * **T-15, retour à G2** : `bootstrap.ts` restauré à 16:30:32 UTC, identique octet pour octet (`1dc1a2f6…`). Le retour n'a pas fonctionné dès la première tentative :
    * 1re tentative (rechargement par la touche `r` demandé, non confirmé) : **non conforme**. Écritures acceptées sur l'essai : demande générale de R1 (16:36:26 UTC), brouillon de 1 t sur Maïs frais (16:39:55), suspension d'ESSAI C-T11 (16:40:15), et une notification à A ;
    * 2e tentative (Expo relancé à 17:05:42 UTC) : **non conforme**. Demande générale de R1 acceptée (17:08:49), avec une notification à A ; arrêt immédiat par le porteur du projet ;
    * diagnostic : fichiers et bundle servi par Metro en G2 ; verrou construit une seule fois au chargement du JavaScript ; cause la plus probable : le téléphone n'avait pas rechargé le code ;
    * 3e tentative, après arrêt forcé d'Expo Go par les paramètres d'Android : **conforme**. Demande générale, report de date sur C-T10 et réactivation d'ESSAI C-T11 refusés par le verrou ; aucune requête d'écriture depuis 17:09 UTC ; base inchangée.
  * **Vérifications finales** : Expo arrêté ; tests du verrou 18 / 18 (code 0) ; `bootstrap.ts` `1dc1a2f6…` (original) ; `writeGate.ts` `0953ab4b…` (G2). Production non concernée : G3-1 n'a existé que dans la copie locale, limitée à l'URL de l'essai, jamais commitée.
  * **Données d'essai laissées en place** : deux demandes générales de R1, ESSAI C-T11 suspendue, deux notifications à A, et le brouillon de 1 t (« Campagne Production de Maïs frais », 30 USD, créé à 16:39:55 UTC), qui porte Maïs frais à 100 t engagées sur 100. Le Web n'offre que l'annulation (irréversible) ; à faire éventuellement par le porteur du projet, sans SQL.
  * **Mise à jour du 2026-12-15, 18:03:20 UTC** : le porteur du projet a annulé le brouillon de 1 t depuis le Web local branché sur l'essai (« Annuler la campagne »), sans SQL. Vérifié en lecture seule : statut « annulée », enregistrement conservé ; Maïs frais revenu à 99 t engagées sur 100 ; une seule requête d'écriture, aucune notification ni entrée d'audit nouvelle. Les autres traces restent en place.
  * **Propositions, aucune appliquée** : message explicite pour le 429 des inscriptions Web ; accents dans les messages de `update_destination_arrival_date` (migration séparée) ; titre « … non envoyée » au lieu de « Erreur » pour les refus du verrou ; procédure renforcée de retour à G2 (consignée, sans changement de code) ; SMTP de production avant la publication (S-15).
  * **Leçon retenue** : restaurer le fichier ne suffit pas. Tout retour à G2, comme toute activation, exige un arrêt forcé d'Expo Go, un chargement du bundle constaté, une écriture refusée vérifiée en base et les tests du verrou (`docs/g3-1-preparation.md` § 9.3).
* **Documentation (suite du 2026-12-15)** : `docs/decisions-log.md` (cette suite) ; `docs/pilotage-missions-A-B.md` (§ 24.18) ; `docs/development-status.md` ; `docs/changelog.md` ; `docs/g3-1-preparation.md` (§ 9). Ajouts seulement, autorisés par le porteur du projet ; en-têtes et contenus existants non modifiés. Rapport complet hors dépôt : `D:\radiza-mission-a\essai\sorties\rapport-recette-g3-1-2026-12-15.md`.

### ADR-103 : Finalisation du Web, Lot 1 : S-06 Corrigé (Middleware Compilé), Messages des Refus de Supabase Auth (429), Part du Code de S-15 ; Local, Non Déployé
* **Date** : 2026-12-15 | **Statut** : Réalisé en local et vérifié sur `radiza-essai`. En attente de la validation du porteur du projet, de sa recette connectée sur l'essai (pilotage § 25.5), puis du commit et du déploiement (W3), qu'il fait lui-même. **Mise à jour du 2026-12-18** : recette connectée conforme (S1 à S9) et **lot validé par le porteur du projet** ; commit `2cefb63` et déploiement (W3, PR n° 8) faits le même jour par le porteur du projet ; recette en ligne reportée aux recettes finales (suites ci-dessous).
* **Contexte** :
  * Mission du porteur du projet (2026-12-15) : finaliser le Web avant le mobile.
    * Corrections locales autorisées sans validation de chaque correction.
    * Tout développement et tout essai sur `radiza-essai`.
    * Interdits : migration, SQL modificateur, nettoyage de données, commit, push, fusion, déploiement, configuration de production. Production intacte.
  * Diagnostic S-06 du 2026-12-11 et option A (ADR-092). Audit global du 2026-12-15 : S-06 et S-15 en P0, message du refus 429 en P2. Proposition 1 de la recette G3-1 (ADR-102, suite).
* **Décision 1 — S-06 : le middleware est compilé.**
  * `middleware.ts` est déplacé de la racine vers `src/middleware.ts`, contenu inchangé (un commentaire ajouté). Next 15 ne le cherche que dans `src/`, parent de `src/app`.
  * Les règles d'aiguillage sont extraites, sans changement de fond, dans `src/lib/auth/routeGuard.ts` (logique pure, testée). `src/lib/supabase/middleware.ts` lit la session, puis le profil seulement quand la décision en dépend, et applique la décision.
  * Trois changements de comportement, voulus :
    * les URL de redirection ne reprennent aucun paramètre de la requête d'origine ;
    * `?redirect=` garde la page demandée avec sa requête (FUN-16). La connexion la revérifie (`sanitizeRedirectPath` et espace du rôle) ;
    * les appels d'actions serveur (en-tête `next-action`) ne sont jamais redirigés. La session est rafraîchie, mais aucune redirection n'est faite : le client Next aurait rejoué le POST sur `/login`, d'où un écran d'erreur au lieu du message de l'action. Chaque action vérifie elle-même la session.
  * Préalable du diagnostic (§ 6, point 2), établi **sans accès à la production** :
    * sauvegarde scellée `2026-12-14_022501Z` lue sur R:, comptages seulement : admin 1, company 6, reseller 7, tous `completed` ; 3 comptes `unassigned` / `pending` ;
    * essai, en lecture seule : 4 profils, tous `completed` ;
    * aucun compte doté d'un rôle n'est donc renvoyé vers `/onboarding`.
  * auth-js 2.116.0 (une seule copie installée) : sans session, `getUser()` n'efface rien. Le vérificateur PKCE attendu par `/auth/callback` (Google) est donc préservé.
  * Retour arrière : remettre le fichier à la racine (ou retirer `src/middleware.ts`) et redéployer.
* **Décision 2 — messages des refus de Supabase Auth.**
  * `src/lib/auth/authErrors.ts` (logique pure, testée) lit le code d'erreur, puis le statut HTTP, puis le texte. Il sert à la connexion, aux deux inscriptions, au nouveau mot de passe (`/reset-password`) et au changement de mot de passe (espace Sécurité).
  * Refus 429 : plus jamais « mot de passe incorrect » ni « vérifiez vos informations ». À l'inscription : « Votre compte n'a pas été créé… Veuillez réessayer un peu plus tard. » Constat sur l'essai : les inscriptions refusées le 14/12 n'ont laissé aucun compte (4 comptes Auth = 4 profils).
  * Autres cas traités : service injoignable ou en panne ; mot de passe trop faible (longueur lue dans la réponse, composition, mot de passe divulgué) ; mot de passe identique ; réauthentification exigée ; adresse refusée par le service d'e-mail intégré ; CAPTCHA ; inscriptions fermées.
  * Demande de réinitialisation : réponse toujours identique (anti-énumération, AUTH-3). Un refus n'y est pas affiché : Supabase n'envoie, et ne limite, que pour une adresse connue, si bien que l'afficher révélerait l'existence du compte. Il est journalisé (code et statut seulement). La page de confirmation prévient que les envois sont limités.
  * Journal des inscriptions refusées : code et statut seulement, au lieu de l'objet d'erreur entier.
  * Longueur minimale du mot de passe : constante unique `PASSWORD_MIN_LENGTH = 6` (actions, formulaires, espace Sécurité). Elle est égale au réglage relevé sur l'essai (« Password should be at least 6 characters »).
* **Décision 3 — S-15 : la part du code est faite ; les réglages reviennent au porteur du projet.** Fiche des réglages Auth et SMTP au pilotage § 25.4. Aucun réglage n'a été modifié, ni sur l'essai, ni en production.
* **Vérifications** :
  * tests unitaires du Web : 229 / 229 (203 + 26 nouveaux). Tests mobiles non concernés : aucun fichier mobile modifié ;
  * vérification de types ciblée (`tsc`, 587 fichiers, tsconfig temporaire hors dépôt) : code 0 ;
  * anciens scripts hors ligne : `test-auth4-38` et `test-auth5-google-oauth` adaptés au nouvel emplacement des règles. Résultats identiques à ceux d'avant le lot : 13/14, 27/28, 39/39, 15/15. Les 2 échecs restants sont antérieurs et sans lien (attentes périmées) ;
  * `next dev` temporaire (127.0.0.1:3005, `radiza-essai`, sous garde de C: et de la mémoire, arrêté ensuite) :
    * middleware compilé pour Edge (172 modules), sans avertissement ;
    * espaces : 307 vers `/login?redirect=<page et requête>` ; `/onboarding` : 307 vers `/login` ;
    * pages publiques, `/login` et `/register?error=no_account_google` : 200 ;
    * cookie de session invalide : redirection propre, aucune erreur ;
    * action serveur sans session : pas de redirection ;
  * formes réelles des erreurs sur l'essai, avec une adresse du domaine réservé `example.com` : `invalid_credentials` 400 ; `weak_password` 422, raison `length`, minimum 6. Aucun compte créé (vérifié en lecture seule).
* **Non fait, et pourquoi** :
  * `next build` complet : la marge de mémoire n'était que de 1,3 à 2,2 Go (VS Code, Notion et Chrome ouverts). Il reste à faire, au déploiement de W3 (Vercel) ou en local avec une marge suffisante. Critère : ligne « Middleware » dans le tableau des routes et `middleware-manifest.json` non vide.
  * Parcours connectés (session de plus d'une heure, lien profond après connexion, cloisonnement, réinitialisation, espace Sécurité) : l'agent ne dispose pas des comptes de l'essai. Liste d'essai au pilotage § 25.5.
* **Conséquences** :
  * W3 = ce lot. Déploiement par le porteur du projet, puis recette en ligne (y compris R-1 si les demandes ont un usage réel).
  * S-06 ne sera fermé qu'après W3 et sa recette en ligne.
  * Constat nouveau N-1 (pilotage § 25.4) : les appels d'Auth du Web partent des serveurs de Vercel, donc les limites par adresse IP de Supabase s'appliquent à l'ensemble des utilisateurs du Web. Décision à prendre avant un trafic réel.
  * Incidents de l'agent, sans conséquence : `sed -i` a retiré les fins de ligne CRLF de trois pages, rétablies aussitôt (Node) ; une commande `git diff --stat` en lecture seule a été lancée sans autorisation.
* **Documentation** : ce registre ; `docs/changelog.md` ; `docs/development-status.md` ; `docs/pilotage-missions-A-B.md` (§ 25) ; `docs/supabase-integration-audit.md` (S-06, S-15) ; `docs/security-rules.md` (S-06, session Web) ; `docs/s06-middleware-diagnostic.md` (§ 8).
* **Suite du 2026-12-18 : recette connectée sur `radiza-essai` et validation du lot**. Statut : recette conforme ; lot 1 validé par le porteur du projet le 2026-12-18 ; W3 non fait. Rien en production.
  * **Déroulement** : du 2026-12-16 au 2026-12-18, le porteur du projet a exécuté pas à pas la procédure remise par l'agent (scénarios S1 à S9, qui développent le pilotage § 25.5), avec `next dev` branché sur l'essai (cookie `sb-ptbzpnizrjbsmehwhvby-auth-token` vérifié). L'agent a contrôlé chaque résultat en lecture seule : base de l'essai (comptes, sessions, jetons de rafraîchissement, notifications) et journaux de l'essai (Auth, API, identifiant de session des requêtes). Aucun appel à la production.
  * **Résultats** : S1 à S9 conformes (tableau au pilotage § 25.8). Preuves principales :
    * S5a : session de R1 renouvelée par le middleware 16 minutes après l'expiration du jeton, onglet fermé ; rotation propre, aucune erreur de réutilisation ;
    * S5b : formulaire « Marquer comme lue » envoyé avec un jeton de A expiré depuis environ 21 h 45 : renouvellement par le middleware, puis écriture, dans la même seconde, sans page chargée avant ;
    * S6 : échange PKCE réussi à travers le middleware ; après le changement du mot de passe, toutes les sessions du compte sont fermées ;
    * S7 : refus 429 de l'inscription affiché « Votre compte n'a pas été créé… » ; aucun compte créé ;
    * S8 : après la déconnexion de A dans une autre fenêtre, renouvellement refusé, action refusée par « Utilisateur non authentifié. », renvoi vers `/login?redirect=…`, retour à la page après reconnexion ;
    * S9 : session effacée sur `/register?error=no_account_google`.
  * **Écarts de déroulement, sans défaut du code** :
    * 1re tentative de S6 perdue : le lien collé dans Telegram a été consommé par son aperçu automatique ;
    * 1re annonce de S5b faite dans la fenêtre de R2 ; refaite dans la bonne fenêtre ;
    * une demande de réinitialisation pour une adresse sans compte : réponse 200 sans envoi, attendue.
  * **Écritures de test, acceptées à l'avance** : une notification de A marquée comme lue ; mot de passe de R2 changé ; trois e-mails de réinitialisation à R2 ; sessions fermées, dont celle de A sur le téléphone (15/12). Aucun compte créé. État final : aucune session, 4 comptes, A 5 non lues sur 6.
  * **Constats** :
    * **N-2 (nouveau)** : un lien à usage unique (réinitialisation, confirmation) collé dans une messagerie est ouvert et consommé par l'aperçu automatique ; l'utilisateur voit ensuite « lien expiré ». Piste à décider avec les modèles d'e-mail de S-15 : un lien vers une page Radiza qui n'utilise le code qu'après un clic. Non corrigé ;
    * **portée de « Se déconnecter »** : `supabase.auth.signOut()` dans le navigateur, de portée globale par défaut, ferme toutes les sessions du compte, mobile compris. Décision de produit du porteur du projet.
  * **Non essayé** : espace administrateur (aucun compte sur l'essai), connexion Google (non configurée sur l'essai), refus 429 à la connexion (tests unitaires), version en ligne (après W3).
  * **Conséquences** : S-06 reste ouvert jusqu'au déploiement de W3 et à sa recette en ligne. Prochaine étape : commit et W3 par le porteur du projet.
* **Documentation (suite du 2026-12-18)** : `docs/decisions-log.md` (cette suite) ; `docs/pilotage-missions-A-B.md` (en-tête, § 25.5 à § 25.8) ; `docs/development-status.md` ; `docs/changelog.md` ; `docs/s06-middleware-diagnostic.md` (§ 8.1) ; `docs/supabase-integration-audit.md` (S-06, S-15) ; `docs/security-rules.md` (S-06).
* **Suite du 2026-12-18 (W3) : déploiement, vérifications en lecture seule, recette en ligne reportée**. Statut : W3 en production ; S-06 toujours ouvert.
  * **Commit et déploiement, par le porteur du projet** : commit `2cefb63` sur `preparation/deploiement-v1`, PR n° 8 fusionnée dans `main` (`b182ae0`, 01:06 UTC), déploiement Vercel.
  * **Vérifications de l'agent, autorisées par le porteur du projet** :
    * Git en lecture seule : le commit contient les 23 éléments prévus et aucune ligne `Co-Authored-By` ; l'arbre de `main` est identique à celui du commit et de la copie locale (`ec8d0e6e…`) ; `src/middleware.ts` est présent et `middleware.ts` a quitté la racine. Lecture faite dans le clone jetable hors du dépôt, sans `fetch` dans la copie de travail ;
    * trois requêtes anonymes vers la production : `/dashboard/company/orders` répond 307 vers `/login?redirect=%2Fdashboard%2Fcompany%2Forders`, ce que seul le middleware produit ; `/login` et `/` répondent 200.
  * **Non vérifié** : statut « Current » dans Vercel, ligne `ƒ Middleware` du journal de build, journaux de production.
  * **Décision du porteur du projet** : recette en ligne reportée aux recettes finales, après la finalisation du Web, puis du mobile, puis la préparation de la mise en production. Aucune autre opération en production d'ici là.
  * **Restant pour fermer S-06** : étape 0 et L1 à L6 (pilotage § 25.9). La lecture des journaux de production pendant L5 sera à reconfirmer.
* **Documentation (suite du 2026-12-18, W3)** : `docs/decisions-log.md` (cette suite et le statut) ; `docs/pilotage-missions-A-B.md` (en-tête, § 25.6, § 25.7, § 25.9) ; `docs/development-status.md` ; `docs/changelog.md` ; `docs/s06-middleware-diagnostic.md` (§ 8.2) ; `docs/supabase-integration-audit.md` (S-06) ; `docs/security-rules.md` (S-06, session Web).

### ADR-104 : Finalisation du Web, Lot 2 (Partie Code) : Liens d'E-mail Confirmés en Deux Temps (N-2), Modèles d'E-mail en Français, Mot de Passe de 8 Caractères ; Local, Non Déployé
* **Date** : 2026-12-18 | **Statut** : Partie code réalisée en local et vérifiée sur `radiza-essai` (page et route seulement, sans e-mail réel). En attente : choix du SMTP et du domaine, réglages de la console de l'essai par le porteur du projet, recette connectée, validation, puis commit et déploiement par le porteur du projet.
* **Contexte** :
  * Lot Web 2 proposé le 2026-12-18 (authentification et e-mails prêts pour de vrais utilisateurs). Décisions du porteur du projet du même jour : « Commence la partie code, mot de passe 8 caractères, déconnexion globale ». Le SMTP attend sa décision.
  * Constat N-2 (recette du lot 1, pilotage § 25.8) : l'aperçu automatique de Telegram a ouvert un lien de réinitialisation avant le porteur du projet et l'a rendu inutilisable.
  * La route `/auth/confirm` écrite le 2026-12-06 (architecture W, D-16) vérifiait le lien dès son ouverture (GET) : elle aurait eu le même défaut une fois les modèles branchés.
* **Décision 1 — Confirmation en deux temps (N-2).**
  * `/auth/confirm` devient une page (`src/app/auth/confirm/page.tsx`) : elle contrôle la forme du lien et affiche un bouton. Elle n'appelle jamais Supabase.
  * La vérification (`verifyOtp`) passe dans `src/app/auth/confirm/verify/route.ts`, appelée seulement en POST par le formulaire de la page. Logique d'issue inchangée (inscription : session fermée, `/login?verified=true` ; récupération : preuve de récupération, `/reset-password`). Redirections 303.
  * Envoi venu d'un autre site refusé : `Sec-Fetch-Site` doit valoir `same-origin` ; à défaut, `Origin` doit désigner Radiza ; `Origin` absent ou `null` admis, car la page est servie en `no-referrer` et les navigateurs envoient alors `Origin: null`. Un GET direct sur la route renvoie à `/login?error=invalid_link`.
  * Un second clic avant la fin du chargement est ignoré (le premier envoi consomme le lien).
  * `Referrer-Policy: no-referrer` étendu à `/auth/confirm/verify` dans `next.config.mjs` : la règle générale remplaçait celui de la route (mécanisme d'A-1).
  * C'est l'option 2 de la documentation de Supabase (« Email prefetching »).
* **Décision 2 — Modèles d'e-mail en français, dans le dépôt** (`supabase/templates/`) : « Confirm signup » (`type=email`), « Reset password » (`type=recovery&next=/reset-password`), « Reauthentication » (code seulement), avec leurs objets et la procédure (`README.md`). Liens construits avec `{{ .SiteURL }}` : le lien ne dépend plus du navigateur qui a fait la demande. Pas de modèle « Change email address » : Radiza n'a pas de fonction de changement d'adresse. Rien n'est appliqué : collage dans la console par le porteur du projet, l'essai d'abord, la production après le déploiement du code.
* **Décision 3 — Mot de passe : 8 caractères minimum, sans règle de composition** (décision du porteur du projet). `PASSWORD_MIN_LENGTH` passe de 6 à 8 ; le texte du tiroir « Mot de passe du compte » présente le mélange de caractères comme un conseil. Le réglage « Minimum password length » de chaque projet doit passer à 8 en même temps (essai : maintenant ; production : avec le déploiement). Le mobile garde 6 jusqu'à la phase Mobile.
* **Décision 4 — « Se déconnecter » reste global** (décision du porteur du projet) : toutes les sessions du compte sont fermées, mobile compris. Aucun changement de code.
* **Décision 5 — Anciens scripts** : attentes périmées de TEST-4.38-02 (libellé « Revendeur ») et SCENARIO-15 (message traduit de MP-2) mises à jour ; ce qu'elles contrôlent ne change pas.
* **Vérifications** :
  * tests unitaires du Web : **234 / 234** (229 + 5) ;
  * `tsc` ciblé : code 0 (592 fichiers, tsconfig temporaire hors dépôt) ;
  * anciens scripts hors ligne : 14/14, 28/28, 39/39, 15/15 (plus 41/41 et 10/10 pour deux autres) ;
  * `next dev` sur l'essai (127.0.0.1:3005, sous garde, arrêté ensuite) : page 200 avec le bouton, `no-referrer`, `noindex` ; `next` hors de `/reset-password` ramené à `/reset-password` ; lien incomplet ou d'un autre type : `/login?error=invalid_link` ; POST venu d'un autre site, GET direct et type refusé : 303 vers `/login?error=invalid_link` sans appel à Auth ; jeton fictif : 303 vers `confirmation_expired` ou `recovery_expired` ;
  * journaux de l'essai (lecture seule) : exactement deux appels à `/auth/v1/verify` (les deux jetons fictifs, refusés en 403), aucun pendant l'affichage de la page.
* **Non essayé** : e-mail réel, lien collé dans une messagerie, lien ouvert sur un autre appareil. Ils demandent les modèles dans la console de l'essai et la recette connectée.
* **Constat nouveau** : aucune fonction « renvoyer l'e-mail de confirmation » dans le Web. Un compte dont le lien a expiré n'a pas de moyen explicite d'en recevoir un autre. Décision du porteur du projet.
* **Production** : aucune opération.
* **Documentation** : `docs/decisions-log.md` (cet ADR) ; `docs/pilotage-missions-A-B.md` (en-tête, § 25.4, § 25.6, § 26) ; `docs/development-status.md` ; `docs/changelog.md` ; `docs/supabase-integration-audit.md` (S-15) ; `supabase/templates/README.md`.

### ADR-105 : Mission de Finalisation Web puis Mobile ; Lot Web 3a (Code sans Migration) : Déconnexion de l'Appareil Seul, « Fermer Toutes les Sessions », Renvoi de l'E-mail de Confirmation, Repli des Campagnes Retiré (D-26), Chemins des Photos (MP-7a) ; Local, Non Déployé
* **Date** : 2026-12-18 | **Statut** : Réalisé en local et vérifié par les tests. Non déployé. Recette connectée à faire sur `radiza-essai`.
* **Contexte** : mission globale du porteur du projet du 2026-12-18 : terminer le Web (lots 2, 3, 4), puis le mobile, en autonomie pour les corrections locales ; sur `radiza-essai` seulement ; aucune migration, requête modificatrice, configuration Auth ou opération sur les données sans présentation et autorisation ; aucun commit ni déploiement sans accord.
* **Décision 1 — Déconnexion (correction du porteur du projet, qui remplace la décision 4 de l'ADR-104).**
  * « Se déconnecter » ne ferme que la session de l'appareil en cours : `logoutAction` → `signOut({ scope: "local" })` ; les cinq composants qui appelaient `signOut()` côté navigateur (portée globale par défaut) passent `{ scope: "local" }`.
  * Action distincte « Fermer toutes les sessions » (`logoutAllDevicesAction`, portée globale), proposée dans l'onglet « Sécurité et session » des profils Société et Revendeur, après confirmation ; retour sur `/login?sessions=closed` avec un message.
  * Inchangé : la réinitialisation du mot de passe ferme toujours toutes les sessions (SEC-10) ; le changement de mot de passe ferme les autres sessions.
* **Décision 2 — Renvoi de l'e-mail de confirmation** (demande du porteur du projet) : page publique `/resend-confirmation` (`supabase.auth.resend`, type `signup`) ; même réponse que l'adresse corresponde ou non à un compte en attente (même règle que la réinitialisation, ADR-103) ; liens depuis la page de connexion, depuis l'écran « Vérifiez votre boîte mail » des deux inscriptions, et dans le message d'une connexion refusée pour adresse non confirmée ou d'un lien de confirmation expiré.
* **Décision 3 — D-26, partie code** : le chemin direct (W1) de `createCampaignAction` est retiré. MP-4 est appliquée en production (ADR-099) et sur l'essai : la fonction est la seule voie de création, comme pour les demandes (lot E). La fermeture de l'insertion directe en base et la notification atomique à l'ouverture d'un brouillon restent des migrations à autoriser.
* **Décision 4 — MP-7a (D-14, format recommandé par la feuille de route)** : les six envois de photos d'une société utilisent `{dossier}/{identifiant de la société}/{uuid}.{ext}` (logos, productions, produits). Admis par la politique actuelle (030), qui ne contrôle que le premier dossier ; prépare MP-7b. Fichiers existants inchangés.
* **Décision 5 — SMTP et domaine** : fiche de préparation `docs/smtp-domaine-preparation.md` (aucun changement de code nécessaire ; aucune adresse du site écrite en dur, vérifié).
* **Vérifications** : tests unitaires du Web **243 / 243** (234 + 7 sur les sessions et le renvoi + 2 sur les chemins des photos ; le test du repli W1 est remplacé par celui de son absence) ; `tsc` ciblé code 0 (33 fichiers racines et leurs dépendances).
* **Non essayé** : parcours connectés (déconnexion d'un appareil avec une seconde session ouverte, « Fermer toutes les sessions », renvoi d'un e-mail, création de campagne, envoi de photo) : recette connectée sur l'essai.
* **Production** : aucune opération.
* **Documentation** : `docs/decisions-log.md` (cet ADR) ; `docs/pilotage-missions-A-B.md` (en-tête, § 25.6, § 27) ; `docs/development-status.md` ; `docs/changelog.md` ; `docs/supabase-integration-audit.md` (S-11) ; `docs/smtp-domaine-preparation.md` (nouveau).

### ADR-106 : Lots Web 3b, 3c et 4 : Migrations 045 à 052 Préparées et Essayées sur Banc Local (Non Appliquées), Date de Livraison Estimée (MP-1, D-12), Campagnes (D-26), Tendance des Demandes (UX 4B), Suppression de Compte (D-23), Lot UX 8, Périmètre V1 ; Local, Non Déployé
* **Date** : 2026-12-18 | **Statut** : code réalisé en local et vérifié par les tests ; migrations préparées dans `supabase/pending/` et essayées sur banc local. **Aucune migration appliquée, ni sur l'essai ni en production.** Non déployé. Recette connectée à faire sur `radiza-essai` après l'application autorisée des migrations.
* **Contexte** : mission de finalisation (ADR-105). Décisions du porteur du projet du 2026-12-18 sur dix points (D-12, D-23, D-26, UX 4B, UX 8, présentation groupée des migrations, comptes d'essai, SMTP reporté, documents de référence, points secondaires).
* **Décision 1 — D-12, option Z1 (règle BR-DATE-01)** : « aujourd'hui » pour une société est la date locale du fuseau de la province de la société, jamais la date UTC. Colonne `provinces.timezone` (IANA, contrôlée par un déclencheur), fonctions `local_date_at` et `company_local_today` (045). Répartition des 26 provinces **proposée, à valider** (046) : ouest `Africa/Kinshasa` (Kinshasa, Kongo-Central, Kwango, Kwilu, Maï-Ndombe, Équateur, Mongala, Nord-Ubangi, Sud-Ubangi, Tshuapa), est `Africa/Lubumbashi` (les seize autres). Fuseau inconnu : aucun fuseau supposé, refus avec message. Les contrôles de dates déjà en service (MP-4, 032, 033) restent en UTC : leur conversion est une décision séparée.
* **Décision 2 — MP-1, date de livraison estimée (045 ; règle BR-DEM-06)** : colonne `demand_responses.estimated_delivery_date` facultative ; la garde `guard_demand_response_write` refuse une date antérieure à la date locale du jour (appels clients seulement). Web : champ « Date de livraison estimée » (minimum = date du jour de la société, désactivé et expliqué si le fuseau manque) dans la fiche de demande et la fenêtre de proposition ; contrôle dans `submitDemandResponseAction` ; affichage au revendeur et à la société.
* **Décision 3 — D-26 (047 ; règle BR-CMP-16)** : déclencheur `trg_campaign_insert_path_guard` : une insertion de campagne par un client n'est admise que depuis MP-4, qui pose un réglage local de transaction. Déclencheur de contrainte différé `trg_notify_on_campaign_activation` : toute ouverture aux commandes notifie les revendeurs dans la même transaction (si la notification échoue, l'ouverture est annulée). Un `REVOKE INSERT` aurait cassé MP-4, qui est `SECURITY INVOKER`.
* **Décision 4 — Corrections de base** : 048 rétablit les accents des messages de report de date des destinations (défaut T-10 de la recette G3-1) ; 049 retire la valeur par défaut `'wholesaler'` de `resellers.reseller_type` (seul chemin d'insertion : `complete_user_onboarding`, qui fournit toujours le type).
* **Décision 5 — UX 4B (050 ; règle BR-DEM-07)** : fonction `company_demand_trend` (`SECURITY DEFINER`, `search_path` vide) : compte Société membre ou créateur de la société seulement (revendeur, administration, autre société : refus 42501 ; anon : aucun droit) ; totaux par périmètre (« actives », « historique »), mois local, produit et unité ; aucun identifiant. D3 : les demandes générales adressées à une autre société sont exclues (plan du 07/11). Fuseau absent : mois en UTC pour ce seul affichage (à confirmer). Web : le tableau de bord lit la fonction (plus de lecture de 500 demandes), bascule « Demandes actives / Historique », badge « Marché et votre société », état « indisponible » en cas d'erreur (aucun faux zéro).
  * *Constat consigné* : la politique `demands_select` et la requête du Web `.or(demand_type.eq.general,target_company_id.eq.X)` laissent une société lire une demande générale adressée à une autre société. MP-3a insère toujours `target_company_id` nul pour une demande générale : aucun cas réel connu. Correction à décider séparément (politique et requête).
* **Décision 6 — D-23, suppression de compte (051 ; règle BR-ACC-01)** : table `account_deletion_requests` (RLS : lecture par l'auteur et l'administration ; écriture par fonctions seulement) ; `request_account_deletion`, `cancel_account_deletion_request`, `process_account_deletion` (administration : refus motivé ou exécution ; exécution refusée pendant une activité commerciale en cours ; anonymisation des données personnelles, blocage de la connexion, sessions supprimées, adresse e-mail remplacée ; société désactivée si l'utilisateur en était le seul membre ; historique commercial conservé). Web : carte « Supprimer mon compte » dans l'onglet « Sécurité et session » des deux profils ; page d'administration `/dashboard/admin/account-deletions` et entrée de menu. Trois points à confirmer avant application (coordonnées de la société désactivée conservées ; blocage pendant une activité en cours ; adresse e-mail d'origine libérée). Limite : les fichiers (avatar, logo) ne sont pas effacés en SQL.
* **Décision 7 — MP-7b (052)** : la politique d'envoi de `public-assets` exige que le deuxième segment du chemin soit une société de l'appelant. **À appliquer seulement après le déploiement du Web qui range les photos sous `{dossier}/{société}/…`** (MP-7a, ADR-105), sinon tous les envois de photos du Web en service échoueraient.
* **Décision 8 — 036** : prérequis tenus dans le code (le Web en service depuis W1 lit la table privée ; le mobile ne sélectionne pas `company_products.notes`). Prête à être présentée avec le lot ; retour arrière textuel seulement (colonne recréée vide, §§ 4 et 5 de la 035 rejoués).
* **Décision 9 — Revue des fonctions `SECURITY DEFINER`** : aucune migration. Les fonctions d'aide appelées par les politiques de lecture publique doivent rester exécutables par `anon` ; un `REVOKE` casserait le catalogue public.
* **Décision 10 — Lot UX 8 (plan du 2026-11-07)** : ADM-01 (administration dans la charte forêt, badge « Administrateur » conservé) ; ADM-02 (filtres directs : statut appliqué dès le choix, recherche après une pause, bouton « Réinitialiser » ; `AdminListFiltersBar`, `adminListHref`) ; ADM-04 (file « À traiter » en tête, chiffres sur 2 colonnes) ; ADM-05 (mentions « V1 », « Cloudinary » et « ID : N/A » retirées) ; LAN-05 (fond des pages longues) ; SYS-06 : douze composants importés nulle part retirés après vérification de toutes leurs références (dont `ProductionDrawer` et `ResellerLocationEditModal`, utilisés seulement par des composants morts), copie conservée dans `D:\radiza-mission-web-lot3b\sys06-sauvegarde`. **LAN-02 et LAN-03 attendent l'arbitrage du porteur du projet** (chiffres illustratifs écrits en dur dans trois graphiques de l'accueil : règle d'or 2).
* **Décision 11 — Points secondaires** : `productionDemandCountry` retirée (appelée par aucun code depuis le lot E ; la règle est tenue par `create_production_demand`) ; alertes par e-mail applicatives classées futures.
* **Décision 12 — Documents de référence** : `PROJECT_CONTEXT.md` (§ 2 et matrice § 9) et `AGENTS.md` (§ 3.5) : le QR code de commande avec son scanner de livraison et l'application mobile Expo entrent dans la V1 ; Flutter abandonné ; `docs/business-rules.md` § 17 (BR-DATE-01, BR-DEM-06, BR-DEM-07, BR-CMP-16, BR-ACC-01).
* **Ordre de déploiement imposé** :
  1. 045 **avant** le déploiement de ce Web : l'enregistrement d'une proposition écrit la nouvelle colonne et échouerait sans elle.
  2. 046 dès la répartition des fuseaux validée (sans elle, le champ de date reste désactivé, avec explication).
  3. 047, 048, 049 : compatibles avec le Web en service et avec ce Web.
  4. 050 et 051 avant ce Web, de préférence (sinon la tendance et la suppression de compte s'affichent « indisponibles », sans erreur).
  5. 052 seulement **après** le déploiement de ce Web (MP-7a).
  6. 036 à tout moment après vérification qu'aucun autre lecteur n'existe.
* **Vérifications** :
  * banc local jetable (`D:\radiza-mission-web-lot3b`, quatrième passage) : les 44 migrations du dépôt, puis 045 à 052, puis leurs retours arrière dans l'ordre inverse : codes 0 ; test du lot `web_lot3b_test.sql` **60 / 60** ; batterie existante identique avant, après et après retour arrière (mp4 37/37, mp5 12/12, mp6 9/9, mp3 34/34, mp3b 8/8, 038 19/19, obs4 14/14, mission_b 90/90, mp2 16/16, g3_1 39/39, 035, 030 et 032 conformes) ; empreinte du schéma après retour arrière identique à celle de départ ;
  * tests unitaires du Web **260 / 260** ; `tsc` ciblé (80 fichiers racines et leurs dépendances) : 0 erreur.
* **Non essayé** : tous les parcours connectés (date de livraison, tendance, suppression de compte, administration) : recette sur l'essai après application des migrations.
* **Production** : aucune opération. **Essai** : lectures seules.
* **Documentation** : cet ADR ; `docs/pilotage-missions-A-B.md` § 28 ; `docs/business-rules.md` § 17 ; `docs/data-model.md` § 6 ; `docs/security-rules.md` § 12 ; `docs/supabase-integration-audit.md` (S-07, S-11) ; `docs/development-status.md` ; `docs/changelog.md` ; `PROJECT_CONTEXT.md` ; `AGENTS.md`.
* **Suite du 2026-12-18 — décisions et application sur l'essai** :
  * **Décisions du porteur du projet** : « J'autorise les migrations sur radiza-essai, fuseaux validés, retire les graphiques. » La répartition des fuseaux (046) est validée. Restent à confirmer : les trois points de D-23 et le repli UTC de la tendance 4B.
  * **Application sur `radiza-essai` seulement** (aucune opération en production), une migration par appel `execute_sql` : `BEGIN` + contenu exact du fichier + ligne d'historique (`created_by` : « radiza-essai : appliquée par execute_sql depuis supabase/pending (2026-12-18, ADR-106) ») + `COMMIT`. Ordre : 045, 046, 047, 048, 049, 050, 051, 052, 036. Historique de l'essai : **53 lignes** (44 + 9). Les fichiers restent dans `supabase/pending/` tant qu'ils ne sont pas appliqués en production.
  * **Fidélité de la recopie prouvée** : l'empreinte md5 du corps (`prosrc`) des 13 fonctions créées ou redéfinies est identique à celle calculée sur les fichiers du dépôt.
  * **Contrôles** : 045 (colonnes, déclencheur, `anon` sans droit, date locale juste : 23:30 UTC = lendemain à Kinshasa) ; 046 (10 provinces à l'ouest, 16 à l'est ; date du jour des deux sociétés de l'essai calculée) ; 047 (insertion directe simulée sous le rôle client refusée en 42501, sans écriture ; déclencheur de notification différé) ; 048 (droits inchangés) ; 049 (défaut retiré, NOT NULL et contrainte conservés) ; 050 (société A : 5 demandes / 23, égal au comptage direct ; société B, revendeur et appel sans utilisateur refusés en 42501 ; `anon` sans droit) ; 051 (RLS, une politique de lecture, aucune écriture directe, aucun droit `anon`) ; 052 (nouvelle politique, 5 fichiers déposés intacts) ; 036 (colonne vide avant, absente après, aucune vue dépendante). Données inchangées (4 comptes, 6 produits de société, 5 campagnes, 5 demandes).
  * **Security Advisor de l'essai** (lecture) : 1 erreur et 43 avertissements. Nouveautés attendues : les 4 fonctions de la 050 et de la 051 dans la liste générique « appelable par un utilisateur connecté » (elles vérifient elles-mêmes le rôle). Déjà connus : vue `v_market_demands_aggregated` (erreur), fonctions d'aide appelables par `anon` (décision 9), protection contre les mots de passe compromis désactivée (réglage Auth, S-15).
  * **LAN-02 et LAN-03** : les trois sections de graphiques de l'accueil (« La demande évolue », « Où se trouve la demande ? », « Comprendre le marché ») sont retirées et leurs composants supprimés (`DemandTrendChart`, `DemandGeoChart`, `MarketDistributionChart`, importés par l'accueil seulement ; copie dans `D:\radiza-mission-web-lot3b\lan03-sauvegarde`). L'accueil n'affiche plus aucun chiffre écrit en dur. Longueur à 390 px à vérifier pendant la recette.
  * **Tests** : nouveau `tests/unit/ux8AccueilAdministration.test.ts` (LAN-03, ADM-05, ADM-02, SYS-06) ; tests unitaires du Web **264 / 264** ; `tsc` ciblé 0 erreur (82 fichiers).
  * **Reste** : recette connectée complète sur l'essai ; compte administrateur d'essai (création dans la console par le porteur du projet, puis requête autorisée) ; confirmations D-23 et repli UTC ; SMTP et réglages de console.
* **Suite du 2026-12-19 — recette complète du Web sur l'essai** :
  * **Compte administrateur d'essai** : créé par le porteur du projet dans la console ; rôle attribué par la requête autorisée, appliquée seulement parce qu'un seul compte remplissait les conditions.
  * **Recette** (8 blocs, 7 écritures autorisées, toutes par l'application) : **conforme**, chaque opération vérifiée dans les journaux et la base de l'essai (`docs/pilotage-missions-A-B.md` § 28.6). Points clés : notification d'ouverture créée dans la transaction d'ouverture (D-26) ; logo rangé dans le dossier de la société (MP-7b) ; suppression de compte avec anonymisation et historique conservé (D-23) ; déconnexion limitée à l'appareil et fermeture de toutes les sessions (lot 3a).
  * **Constat N-3** : lien de confirmation (flux PKCE du modèle d'origine) ouvert dans un autre navigateur : adresse confirmée, message de lien expiré, remplacé par l'espace d'un autre compte si celui-ci est connecté. Réglé par N-2 dès les réglages de console ; aucun changement de code.
  * **Ordre de mise en production complété** : l'appel de `notify_resellers_on_campaign_opened` par le Web reste nécessaire tant que la 047 n'est pas en production.
  * **Production** : aucune opération.
* **Suite du 2026-12-19 — décisions D-23 et UX 4B, correction de N-3, migration 053** :
  * **Décisions du porteur du projet** :
    * recette des 8 blocs validée ;
    * Web validé **sous condition** des réglages de la console de l'essai et de la recette N-2 ;
    * finalisation du Mobile ouverte sans attendre le SMTP ni le domaine.
  * **D-23** : minimisation des coordonnées d'une société désactivée ; refus pendant une commande ou une campagne en cours qui nécessite une intervention ; adresse e-mail libérée après l'anonymisation effective, références historiques préservées.
  * **UX 4B** : repli UTC validé quand le fuseau d'une société est absent.
  * **N-3** : N-2 ne suffisait pas en cas d'échec du lien, car la session d'un autre compte restait ouverte et le middleware renvoyait vers son espace.
    * Corrigé en local, sur trois niveaux : la vérification ferme la session avant d'agir ; le middleware efface la session sur `/login?error=…` d'un lien d'e-mail ; la page avertit sans identité.
    * Tests du Web 268/268.
  * **Migration 053** : préparée et conforme sur banc (14/14). **Non appliquée** : autorisation attendue, avec trois points à confirmer (liste des données conservées, compte rendu de livraison, obligations légales).
  * Aucune écriture sur l'essai ni en production.

### ADR-107 : Phase Mobile : Lots M7 (Accès et Compte, Parité avec le Web) et M8 (Écritures de la Société, Date de Livraison Estimée), Politique de Recette « Essai Seulement » Préparée ; N-3 Vérifié et Suppression Effective des Cookies
* **Date** : 2026-12-19 | **Statut** : code réalisé en local et vérifié par les tests. **Non essayé sur Expo Go** : les écritures restent verrouillées en G2. Aucune migration. Sur l'essai : lectures seulement. Aucune opération en production. Non commité.
* **Contexte** : décision du porteur du projet du 2026-12-19. La finalisation du Mobile est ouverte selon la feuille de route existante, avec les mêmes règles de sécurité et de séparation entre l'essai et la production. Les corrections locales se font sans approbation de chaque petite modification ; aucune migration, configuration, opération sur les données ni intervention en production sans autorisation explicite.
* **Décision 1 — Lot M7, accès et compte (parité avec le Web, ADR-104 et ADR-105)** :
  * mot de passe de 8 caractères au moins (`PASSWORD_MIN_LENGTH`), avec les messages du Web ;
  * refus de Supabase Auth traduits comme sur le Web (`mobile/src/domain/authErrors.ts`, test de parité sur 19 formes d'erreur dans 3 contextes) : un refus 429 n'est jamais présenté comme un mot de passe incorrect ;
  * « Renvoyer l'e-mail de confirmation » : écran `app/(auth)/resend-confirmation.tsx`, accessible depuis la connexion et depuis l'écran « e-mail envoyé » ;
  * « Se déconnecter » ferme la session de l'appareil seul (`scope: local`) ; l'action distincte « Fermer toutes les sessions » utilise `scope: global` ;
  * onglet « Sécurité et session » dans les deux profils (`AccountSecuritySection`) : fermeture de toutes les sessions, demande de suppression de compte et annulation (fonctions de la 051, D-23) ;
  * contrat `onboarding` branché sur Supabase (MP-2 en production depuis le 2026-12-14) ; son écriture reste verrouillée par G2.
* **Décision 2 — Lot M8, écritures de la Société par les mêmes chemins que le Web** :
  * modification de campagne par `update_campaign_with_destinations` (MP-5). Les contrôles du Web sont repris dans le même ordre : volume disponible hors de la campagne modifiée, plan des destinations (copie de `destinationSync.ts`), refus avant écriture si une destination ou un dépôt retiré porte des commandes ;
  * catalogue (association, produit personnalisé, modification, archivage, suppression) et productions (création, modification, statut, visibilité, archivage, suppression), **sans photo** : l'image existante est conservée, ou reprise de celle du produit ; refus si aucune image n'existe. Verrous de modification copiés du Web (`getProductionChangeBlocker`). Les notes privées ne sont jamais lues ni écrites par le mobile ;
  * `delete()` ajouté au client mobile et au verrou, qui le refuse hors politique.
* **Décision 3 — MP-1 et D-12 sur le mobile** : champ facultatif « Date de livraison estimée » dans la proposition. « Aujourd'hui » est la date du jour de la société (`company_local_today`, 045), jamais celle du téléphone. Le champ est indisponible si le fuseau est inconnu. La date s'affiche (« Livraison estimée ») côté Société et côté Revendeur. `company_local_today` rejoint les fonctions de lecture transmises par le verrou (`LANGUAGE sql STABLE`, un seul `SELECT`, définition vérifiée).
* **Décision 4 — Politique de recette « essai seulement », préparée et non branchée** :
  * `RECETTE_ESSAI_WRITE_POLICY` ouvre exactement les écritures des services : 19 fonctions, 8 tables, la création de compte, le mot de passe oublié et le renvoi de l'e-mail. Les colonnes sont limitées pour les campagnes, les sociétés, les notifications, les profils et les revendeurs ;
  * garde-fou `effectiveWritePolicy`, branché dans `bootstrap.ts` : une politique marquée « essai seulement » est remplacée par la consultation seule (G2) dès que l'adresse du projet n'est pas exactement celle de radiza-essai ;
  * `MOBILE_WRITE_POLICY` reste G2. L'activation temporaire, pour la recette sur Expo Go, demande l'autorisation du porteur du projet.
* **Décision 5 — N-3, vérification précise demandée le 2026-12-19** :
  * analyse des cinq chemins (confirmation réussie, récupération réussie, échec, erreur imprévue, affichage de la page) et essai HTTP sur le serveur local avec un cookie de session factice ;
  * résultat : la session déjà ouverte est fermée avant la vérification ; l'identité du compte connecté n'est jamais lue ; un échec renvoie vers `/login` sans session ; une récupération réussie n'ouvre que la session du compte qui a suivi le lien ;
  * **défaut trouvé et corrigé** : en fusionnant les cookies de la réponse avec ceux de `cookies()`, Next.js 15.5.28 écarte `Max-Age=0` (valeur nulle). Les cookies étaient seulement vidés, pas supprimés ; une valeur vide ne donne aucune session, mais le résultat n'était pas propre. `/auth/confirm/verify` pose désormais aussi une date d'expiration passée ; contre-essai : cookies supprimés ;
  * `/auth/callback` et les actions d'authentification emploient encore `Max-Age=0` seul : il reste au pire des cookies vides, sans session. Non modifiés, ces chemins ayant été validés ;
  * reste l'essai réel avec la session d'un autre compte, dans la recette N-2.
* **Dépendance de déploiement** : le mobile lit `demand_responses.estimated_delivery_date` et appelle `company_local_today`. **Aucune version du mobile visant la production avant l'application de la 045 en production** ; sinon, la lecture des propositions échoue côté Revendeur. Même dépendance que le Web W4.
* **Vérifications** : suite mobile **399 / 399** ; TypeScript du mobile 0 erreur ; tests unitaires du Web **268 / 268** ; `tsc` ciblé du Web 0 erreur ; fins de ligne conservées (fichiers mobiles en LF).
* **Reste** :
  * dépendances à autoriser (D-M6) : rendu du QR, caméra (scanner de livraison), photos, fournisseur PKCE natif (`expo-crypto`, nécessaire à l'inscription, au mot de passe oublié et au renvoi de l'e-mail sur le mobile) ;
  * activation temporaire de la politique de recette, puis recette complète sur Expo Go ;
  * recette N-2 après les réglages de la console de l'essai.
* **Documentation** : cet ADR ; `docs/pilotage-missions-A-B.md` § 29 ; `docs/mobile-development-guide.md` § 7.18 ; `docs/changelog.md` ; `docs/development-status.md` ; `docs/supabase-integration-roadmap.md` § 11.5.
* **Suite du 2026-12-19 (le porteur du projet accorde les quatre autorisations demandées)** :
  * **053 appliquée sur l'essai** (D-23, minimisation des données) par `execute_sql` : fichier exact et ligne d'historique en une transaction ; empreinte de la fonction identique au fichier, `SECURITY DEFINER`, `search_path` vide, aucun droit pour `anon` ; historique 54 ; données inchangées. Pas en production.
  * **Dépendances installées** une par une (`npx expo install`) : `react-native-qrcode-svg` ^6.3.59, `expo-camera` ~58.0.15, `expo-image-picker` ~58.0.10, `expo-crypto` ~58.0.9 ; plugins `expo-camera` et `expo-image-picker` dans `app.json` (textes d'autorisation en français, micro désactivé) ; `npm audit` : 11 alertes dans des outils de développement déjà présents, aucune correction lancée.
  * **PKCE natif** : `expo-crypto` posé au démarrage avant la porte PKCE (`nativeCrypto.ts`).
  * **QR de retrait** dessiné et **scanner de livraison** (`QrScannerModal`, aucune image enregistrée).
  * **Photos, parité avec le Web** : produit (ajout, produit personnalisé, modification, retrait), production (création, modification) et logo de la société. Contrôles et messages du Web, chemin MP-7a exigé par la 052, envoi sans écrasement dans `public-assets`, envoi après les contrôles de doublon et les verrous. Storage ajouté au client et au verrou : G2 refuse l'envoi sans réseau ; la politique de recette n'ouvre que `public-assets`.
  * **Changement du mot de passe** (S-08, S-12) : copie de `changePasswordAction`. `auth_user_has_password` (lecture `STABLE`, un `SELECT` limité à `auth.uid()`, ajoutée aux fonctions transmises par le verrou) choisit le parcours ; mot de passe actuel vérifié sur un client temporaire sans session persistée et refermé aussitôt (la session de l'appareil n'est jamais remplacée) ; même compte revérifié ; `updateUser` ; autres sessions fermées. Compte Google : code de réauthentification. Sous G2 : vérificateur non créé, `updateUser` et `reauthenticate` refusés sans réseau ; la politique de recette les ouvre.
  * **Hors parité, assumé** : photo de profil du Revendeur (Cloudinary côté serveur sur le Web) et notes internes du catalogue restent sur le Web.
  * **Vérifications** : suite mobile **425 / 425** ; TypeScript du mobile 0 erreur ; tests unitaires du Web **268 / 268** (liste des lectures du verrou mise à jour) ; fins de ligne conservées.
  * **Reste** : acceptation des écritures de test (pilotage § 29.9), branchement temporaire de la politique de recette, recette Expo Go, retour à G2 ; recette N-2 du Web ; SMTP et domaine reportés.
* **Recette Expo Go (2026-12-19 au 2026-12-20, pilotage § 29.10)** : écritures W1 à W16 acceptées par le porteur du projet ; politique de recette branchée le temps de la recette, puis G2 rétablie (fichier identique à la copie, 425 / 425). W1 à W15 prouvées dans l'essai : demandes, acceptation d'une proposition, commande avec réservation, statuts, livraison par le scan du QR avec l'appareil photo, cinq photos, proposition avec date, campagne créée, modifiée et ouverte (notification dans la même transaction), changement du mot de passe (autres sessions fermées, Web compris), suppression demandée puis annulée, fermeture de toutes les sessions, inscription depuis le téléphone (PKCE natif). Non prouvés sur le téléphone : renvoi réussi (W16 refusé, 429 des 60 secondes) et fin d'inscription (faite sur le Web). Constats M-R1 à M-R4 ; quelques écritures hors liste sur l'essai, gardées comme traces.
* **Validation (2026-12-20)** : recette du mobile validée par le porteur du projet ; séance R5 refusée, réserves M-R1 acceptées. M-R4 expliqué : tâche de clôture désactivée sur l'essai. Plan de préparation de la mise en production proposé (pilotage § 30, lots P0 à P8), en attente de validation.

### ADR-108 : Mise en Production, Lot P2 : Migrations 045 à 051, 053 et 036 Appliquées en Production (Historique 53) ; Dépôt Rangé
* **Date** : 2026-12-21.
* **Contexte** : plan P0 à P8 validé par le porteur du projet (pilotage § 30). P0 et P1 terminés le même jour : réserves du Web sur l'essai levées (modèles d'e-mail et SMTP reportés à P5) ; commit `3781f59` vérifié ; sauvegarde complète de la production `2026-12-21_005642Z` conforme et copiée sur D:.
* **Décision** : appliquer en production les neuf migrations préparées et éprouvées sur l'essai, une par une, chacune après une autorisation explicite du porteur du projet, dans l'ordre 045, 046, 047, 048, 049, 050, 051, 053, 036. La 052 attend W4 (P4).
* **Méthode** : pour chaque migration, préalables en lecture seule ; application du contenu exact du fichier en une transaction (`execute_sql`) ; contrôles en lecture seule (empreintes des fonctions comparées à celles de l'essai) ; ligne d'historique par un bloc séparé qui refuse d'écrire si la migration n'est pas effective. Arrêt au premier écart. `apply_migration` n'est pas employé.
* **Écart rencontré** : empreinte de `guard_demand_response_write` différente aux préalables de la 045. Cause : fins de ligne Windows conservées dans le corps des fonctions appliquées autrefois depuis l'éditeur SQL (30 des 57 fonctions de `public`) ; corps identique une fois les retours chariot retirés. Reprise confirmée par le porteur du projet ; les préalables suivants comparent sans les retours chariot.
* **Réserve acceptée (036)** : la recette en ligne des notes privées n'a jamais été faite ; aucune note en production (0 héritée, 0 privée), et le code de W3 et de W4 ne lit pas la colonne.
* **Résultat** : historique 53 ; aucune donnée d'utilisateur modifiée (seuls les 26 fuseaux de la table de référence des provinces ont été écrits) ; Advisor 1/45/1 (4 avertissements attendus pour les fonctions de suppression de compte et de tendance).
* **Dépôt** : les 9 fichiers rangés sans modification dans `supabase/migrations` (53 fichiers) ; retours arrière conservés dans `supabase/pending` ; référence des signatures relevée de nouveau (47 fonctions) ; tests adaptés ; Web 268/268, mobile 425/425, TypeScript 0. Dépendance « aucune version visant la production avant la 045 » levée.
* **Suite** : P3, déploiement de W4 par le porteur du projet (commit, envoi, fusion sur GitHub), puis contrôles en ligne ; P4, 052 et photos.
* **Documentation** : pilotage § 30.7 ; `docs/development-status.md` ; `docs/changelog.md`.
* **Suite (P3, 2026-12-21)** : W4 déployé en production par le porteur du projet (commit, envoi, fusion dans `main`, Vercel « Ready »), sans changement de variables d'environnement ni de réglages Auth. Contrôles anonymes de l'agent conformes (pages publiques, espaces réservés, données invisibles aux visiteurs, une seule clé publique dans le code du navigateur) ; essai connecté d'un compte Société par le porteur du projet, sans écriture, conforme. Erreur de l'Advisor (`v_market_demands_aggregated`) antérieure et sans rapport avec W4 : non corrigée, correction proposée pour P8, décisions attendues (réserver l'analyse aux sociétés ; totaux d'une seule demande). Pilotage § 30.8.
* **Suite (P4, 2026-12-21)** : 052 (MP-7b) appliquée en production par `execute_sql`, sur autorisation explicite du porteur du projet, selon la même méthode (préalables, contenu exact du fichier en une transaction, contrôles, ligne d'historique gardée) : règle d'insertion de `public-assets` identique à celle de l'essai, 7 autres règles inchangées, 18 fichiers existants inchangés ; historique 54 ; Advisor 1/45/1. Envoi d'une photo de produit depuis W4 par le porteur du projet (compte Société de test), contrôlé en lecture seule par l'agent : fichier dans `company-products/<société>/`, propriétaire membre de la société, JPEG de 61 555 octets, produit relié, accès public 200. 052 rangée sans modification dans `supabase/migrations` (54 fichiers) ; plus aucune migration préparée dans `supabase/pending`. S-11 fermé ; G4 franchie avec la validation de P4 (MP-7a déployée et vérifiée, MP-7b appliquée, D-14 rendue par l'ADR-105 et l'ADR-107) ; les envois de photos du mobile en production restent fermés jusqu'à la politique d'écriture de production (P6). Pilotage § 30.9.
* **Suite (P5.0, 2026-12-22)** : P5 ouvert. Décisions du porteur du projet : envoi des e-mails d'authentification par un compte Gmail dédié à Radiza, à titre provisoire, puis par un domaine professionnel ; un seul compte, avec deux mots de passe d'application distincts (« Supabase essai », « Supabase production »), révocables séparément ; plafonds volontaires de 15 e-mails par heure en production et de 5 en essai, qui ne sont imposés ni par Gmail ni par Supabase ; déroulement P5.0 à P5.5 validé, chaque étape sensible restant autorisée séparément. P5.0 fait en lecture seule (aucune modification, aucun envoi) : écarts relevés (longueur minimale 6 en production, barre oblique finale de la Site URL de production, Redirect URLs de production sans utilité selon la règle du même hôte, vérifiée dans le code source de Supabase Auth) ; passage à 8 sans effet sur la connexion des comptes existants. Proposition, non décidée : Site URL sans barre finale et une seule Redirect URL `https://march-agricole.vercel.app/auth/callback**` en production. Observations O-P5-1 (Secure password change) et O-P5-2 (limites par adresse IP, serveur Vercel) reportées à P8. Pilotage § 30.10.
* **Suite (P5.1 et P5.2, 2026-12-24)** : compte Gmail dédié créé (P5.1) ; SMTP personnalisé, plafond de 5 e-mails par heure et modèles français en service sur radiza-essai (P5.2). Récupération du mot de passe et confirmation d'inscription validées par le porteur du projet. Décision du porteur du projet : P5.2 clos sans répéter le retour arrière SMTP, étape facultative, pour ne pas perturber une configuration d'essai qui fonctionne. Réserves consignées : retour arrière SMTP non testé ; modèle Reauthentication non testé ; délivrabilité à surveiller, un premier message ayant été classé en spam. P5.3 limité pour l'instant à la lecture : aucune autorisation de modifier la production. Pilotage § 30.10.
* **Suite (P5.3, 2026-12-24)** : SMTP Gmail en service en production, configuré par le porteur du projet, avec un plafond volontaire de 15 e-mails par heure, une longueur minimale du mot de passe à 8 et les trois modèles français ; Site URL conservée avec sa barre finale. Récupération et confirmation d'inscription validées, liens ouverts depuis Gmail. P5.3 n'est pas clos. Fait constaté : les e-mails sont classés en spam, alors qu'ils arrivaient en boîte principale à la même adresse avant le SMTP Gmail ; cause non démontrée, l'échec d'authentification étant écarté (SPF, DKIM et DMARC PASS). Non testés : parcours Reauthentication, lien depuis WhatsApp ou Telegram, Magic Link, retour arrière SMTP. CAPTCHA désactivé ; texte « 6 chiffres » à corriger. Diagnostic à mener sans désactiver le SMTP de production, chaque envoi étant autorisé séparément. Gmail reste une solution provisoire. Pilotage § 30.10.

### ADR-109 : Radiza Android, Deux Applications Distinctes (Radiza Essai et Radiza), Séparées par Quatre Barrières
* **Date** : 2026-12-25.
* **Contexte** : lot P6 du plan de mise en production. Une seule application aurait obligé à changer d'environnement par configuration, avec un risque d'écrire en production pendant un essai. Constat de P6.1 : brancher la politique G3-1 aurait ouvert des écritures quel que soit le projet visé.
* **Décision** : deux applications installables ensemble, issues d'un seul code et d'un seul projet Expo : « Radiza Essai » (`cd.synapta.radiza.essai`, radiza-essai) et « Radiza » (`cd.synapta.radiza`, production). Version initiale 0.2.0, numéro 1. Ces identifiants ne changent plus après la première installation.
* **Séparation** : contrôles à la fabrication, au démarrage et à chaque requête, puis RLS côté serveur. Les trois premiers protègent des erreurs ; seule la RLS protège les données d'un attaquant.
* **Écritures** : une politique par application, G2 pour les deux. Ouvrir une écriture demande une modification du code, de son test et une autorisation explicite. Ni un profil de fabrication ni une variable ne le permettent.
* **Fabrication et distribution** : EAS dans le cloud, compte Expo au nom de SYNAPTA, code commité obligatoire ; APK installés directement. Google Play et iOS font l'objet de décisions ultérieures.
* **Signature** : une clé par application, deux copies chiffrées de chacune, dont une indépendante du poste.
* **Dépendances** : versions prévues par Expo, y compris pour les modules natifs indirects, fixés par `overrides`.
* **Conséquences** : un site d'essai en HTTPS reste à créer pour ouvrir sur un téléphone les liens des e-mails de l'essai.
* **Documentation** : `docs/mobile-android-variantes.md` ; pilotage § 30.11.
* **Suite (P6.3, 2026-12-25)** : le projet Expo appartient à l'organisation `synapta-sarl`, et non au compte personnel `synapta_cd` qui sert à s'y connecter : choix du porteur du projet, pour que le projet et ses clés restent à l'entreprise. Un seul projet, `radiza-mobile`, pour les deux applications. Variables publiques séparées par environnement EAS (`preview` pour l'essai, `production` pour la production). Archive contrôlée avant tout envoi. Conditions posées avant P6.4 : validation en deux étapes du compte Expo confirmée, accès aux liens d'installation décidé, autorisation explicite de fabriquer.
* **Suite (P6.4, 2026-12-26)** : recette de Radiza Essai **0.2.0 (2)** validée par le porteur du projet, **en consultation seulement**, avec les éléments non testés et les réserves du pilotage § 30.11.
  * **Défaut corrigé entre 0.2.0 (1) et 0.2.0 (2)** : Expo remplace `null` par `{}` dans la configuration embarquée ; l'application ne reconnaissait plus son identité et refusait de se connecter. La barrière 2 s'est donc fermée à tort, sans rien envoyer.
  * **Règles retenues** : une valeur de `extra.radiza` est toujours un texte, vide si elle n'existe pas ; les tests lisent la configuration telle qu'Expo l'écrit ; tout APK est contrôlé en rejouant sa décision de connexion avant d'être installé.
  * **Signature** : clé créée pour Radiza Essai seulement, deux copies chiffrées. La carte mémoire qui porte la seconde reste dans le lecteur du poste, par choix du porteur du projet : l'exigence d'une copie rangée ailleurs n'est pas encore remplie.
  * **Ordre retenu** : l'ouverture des écritures dans Radiza Essai est un jalon distinct, soumis à une nouvelle autorisation et à une revue de sécurité. G2 reste en vigueur dans les deux applications.
* **Suite (écritures de l'essai, 2026-12-26)** : le porteur du projet autorise l'ouverture des écritures **dans Radiza Essai uniquement**, après une revue en lecture seule des protections de radiza-essai, jugées suffisantes sans migration ni modification de RLS.
  * **Décision technique** : `WRITE_POLICY_BY_APP.essai` vaut `RECETTE_ESSAI_WRITE_POLICY`, politique déjà éprouvée sur Expo Go (ADR-107) ; `production` reste `G2_WRITE_POLICY`. `effectiveWritePolicy` ramène toujours à G2 si l'application ou l'adresse n'est pas celle de l'essai. Contrairement aux recettes précédentes, l'ouverture est commitée et durable : Radiza Essai est l'application de test permanente.
  * **APK d'essai** limité aux processeurs `arm64-v8a` et `armeabi-v7a`. Le profil de production est inchangé ; l'y appliquer sera proposé en P6.5.
  * **Résultat** : recette de 0.2.0 (3) conforme, chaque écriture étant retrouvée dans la base d'essai ou ses journaux. Règle retenue : un geste déclaré conforme n'est consigné comme tel qu'après ce contrôle.
  * **À décider** : notifier ou non la société quand un revendeur annule sa commande.
  * **Production** : ni politique d'écriture, ni APK, ni clé. P6.5 est proposé d'abord en consultation seulement ; les écritures de production demanderont une politique propre, la porte G3 et une autorisation distincte.
* **Suite (P6.5, 2026-12-26 et 2026-12-27)** : sur autorisation du porteur du projet, premier APK Radiza (production), 0.2.0 (1), fabriqué, contrôlé et installé **en consultation seulement**.
  * **Écritures** : `WRITE_POLICY_BY_APP.production` reste `G2_WRITE_POLICY`. Aucune politique d'écriture de production n'existe. En ouvrir une demandera une politique propre, la porte G3, une vérification du serveur de production et une autorisation distincte.
  * **Processeurs** : le profil de production reçoit la même limite que l'essai (`arm64-v8a` et `armeabi-v7a`).
  * **Clé de signature** : créée par Expo, propre à Radiza et indépendante de celle de l'essai. Deux copies chiffrées ; une troisième, rangée hors du poste, est recommandée en P6.6.
  * **Résultat** : installation, connexion et consultation déclarées conformes. Journaux de production lus sur autorisation : aucune écriture reçue de l'application. Les écrans Demandes et Notifications du Revendeur n'y ont pas de trace et ne sont donc pas consignés comme prouvés avec cet APK. **Complément du 2026-12-27** : ces deux écrans ont ensuite été ouverts ; leurs données ont été lues sans erreur, mais leur affichage n'a pas été décrit.
  * **Copie de secours des clés** : ouverte en lecture seule le 2026-12-27, sur autorisation ; les deux clés s'ouvrent, correspondent aux APK et peuvent signer.
  * **Suite** : P6.6 (clôture) ; la troisième copie et la procédure de maintenance restent soumises à autorisation.

### ADR-110 : Modernisation de Radiza Mobile : Thème Unique, Refus d'une Proposition, Notifications Android et Deux Bibliothèques Ajoutées
* **Date** : 2026-12-27 | **Statut** : code réalisé en local, vérifié par les tests et vu dans un navigateur avec les données de démonstration. **Pas encore essayé sur un téléphone.** Migrations 054 et 055 **non appliquées**, fonction du serveur **non déployée**, aucun APK. Aucune opération en production. Non commité.
* **Contexte** : le porteur du projet demande un ensemble d'améliorations de Radiza Mobile, sur Radiza Essai seulement : interface, tableaux de bord, profils, saisie des dates, filtres, refus d'une proposition et notifications du téléphone. L'identité Radiza, les règles métier (hors refus), la sécurité et la production ne changent pas.
* **Décision 1 — Thème unique** : les valeurs existantes sont relevées et réunies dans `mobile/src/theme`. Toute couleur, taille, ombre ou durée en vient. Un test refuse une valeur écrite ailleurs et compare la palette au Web. Règles dans `CLAUDE.md`.
* **Décision 2 — Refus d'une proposition (migration 054)** :
  * une migration est indispensable : le revendeur n'a aucun droit d'écriture sur `demand_responses`, et lui en donner exposerait le prix et les quantités de la société. Une fonction du serveur fait ce seul refus. **Aucune politique RLS ne change** ;
  * aucun statut nouveau : `refused` garde son sens (la société a décliné) ; `cancelled`, prévu depuis la 015 et jamais utilisé, avec une date de refus, signifie « refusée par le revendeur ». Motif facultatif ;
  * seul l'auteur de la demande peut refuser, une seule fois, une proposition encore en attente sur une demande active (condition sur la demande retirée par l'ADR-112). La demande reste ouverte aux autres sociétés ;
  * la société est prévenue par le type `DEMANDE_REFUSEE`, prévu depuis la 015 ;
  * **le refus est définitif** : une société ne peut faire qu'une proposition par demande (contrainte existante). L'application le dit avant la confirmation. **Règle retirée le même jour par l'ADR-112**, avant toute application : la société peut proposer de nouveau.
* **Décision 3 — Notifications du téléphone (migration 055, fonction `push-notifications`)** :
  * seules les notifications que Radiza crée déjà sont annoncées ; la page des notifications reste la référence ;
  * l'envoi part du serveur : déclencheur, `pg_net`, fonction Edge, service d'Expo, Google. Une panne d'envoi n'annule jamais une opération ;
  * le destinataire est lu dans la notification par le serveur. Un téléphone est lié à la session qui l'a enregistré : session fermée, plus d'envoi ;
  * texte de l'écran verrouillé fixe : ni montant, ni nom, ni produit, ni quantité ;
  * Radiza Essai seulement. La configuration de Radiza (production) ne les contient pas ;
  * interrupteur dans le coffre de Supabase (Vault) : retirer `radiza_push_url` coupe tous les envois.
* **Décision 4 — Bibliothèques** : deux ajouts seulement, `expo-notifications` et `expo-network`. Écartées, car le besoin est déjà couvert par le code du projet : `@gorhom/bottom-sheet` et `@expo/ui`, `sonner-native`, `react-hook-form`, `zod`, `react-native-keyboard-controller`, `@shopify/flash-list`, `react-native-reanimated` en usage direct. Expo n'est pas mis à niveau.
* **Conséquence à connaître** : `package.json` est commun aux deux applications. Un futur APK de production contiendrait les modules et les autorisations Android des deux ajouts, sans utiliser les notifications.
* **Écart assumé avec le Web** : unités accordées et lisibles sur le mobile (« 40 sacs de 50 kg »), encore brutes sur le Web (« 40 sac_50kg »).
* **À décider par le porteur du projet** : application de la 054 et de la 055 sur l'essai ; déploiement de la fonction et secret partagé ; Firebase ; son ; fabrication de l'APK 0.3.0 (4) ; bouton « Refuser » sur le Web (écrit, ADR-112) ; notifications qui n'existent pas aujourd'hui (annulation d'une commande, préparation et autres changements de statut, demande déclinée par une société).
* **Vérifications** : mobile 521/521 ; Web 278/278 ; TypeScript 0 des deux côtés ; banc local 054 (23/23) et 055 (36/36), sans régression sur les essais précédents ; retours arrière exécutés ; verrou de paquets accepté par npm 10.9.9 (version d'Expo) ; versions conformes au SDK 58.
* **Documentation** : guide mobile § 7.20 ; `docs/mobile-notifications-android.md` ; `docs/mobile-android-maintenance.md` ; `docs/data-model.md` § 7 ; `docs/business-rules.md` § 18 ; `docs/security-rules.md` § 14 ; `docs/changelog.md` ; `docs/development-status.md` ; pilotage § 30.12.

### ADR-111 : Ajustements après l'Essai sur Expo Go : Accueil Revendeur Allégé, Pastille sur « Commandes », Essai du Son sur APK
* **Date** : 2026-12-27 | **Statut** : code réalisé en local, vérifié par les tests et vu dans un navigateur avec les données de démonstration. **Pas encore essayés sur un téléphone : le retrait du bloc « À suivre » et le son.** Aucune migration, aucun déploiement, aucun APK, aucune opération en production. Non commité.
* **Contexte** : le porteur du projet déclare terminés ses essais de la modernisation (ADR-110) sur Expo Go ; le résultat général lui convient. Avant les migrations 054 et 055, il demande trois ajustements, sans toucher au reste.
* **Décision 1 — Accueil Revendeur** : les raccourcis ajoutés par l'ADR-110 sont retirés, ainsi que le nombre posé sur la cloche. La cloche reste : elle ouvre la page des notifications. Le nombre de non lues reste dans « Plus » et sur cette page. Photo, salutation, avantages et présentation des productions ne changent pas. L'accueil de la Société non plus.
  * **Suite, le même jour** : après son essai sur Expo Go, le porteur du projet fait aussi retirer le bloc « À suivre » (propositions sans réponse, commandes en cours). Ses lectures partent avec lui : l'accueil ne lit plus que son en-tête et le flux des productions (filtres, bannières, nombre de campagnes). Les propositions restent dans « Demandes » et dans les notifications ; les commandes, dans « Commandes », avec sa pastille.
* **Décision 2 — Pastille sur l'onglet « Commandes » du revendeur** :
  * constat, lu sur radiza-essai : chaque changement d'état est enregistré dans la commande (`orders.status`), mais le revendeur ne reçoit une notification que pour la livraison, une date d'arrivée modifiée et une offre fermée. Rien pour la confirmation, la préparation, la mise à disposition et l'annulation ;
  * règle : une commande compte quand son statut enregistré est plus avancé que le dernier vu sur ce téléphone, ou quand l'une de ses notifications n'est pas lue. Une commande compte une fois. Les deux faits viennent du serveur ;
  * la liste nomme le changement (« Nouveau : Confirmée par la société »). Ouvrir la commande, ou « Tout marquer comme vu », éteint la pastille. La page des notifications garde son fonctionnement et ses « non lues » ;
  * rien n'est écrit dans la base. Le dernier statut vu est gardé dans le stockage protégé du téléphone, pour chaque compte ;
  * écarté : ne suivre que les notifications existantes. La pastille aurait ignoré la confirmation, la préparation, la mise à disposition et l'annulation.
* **Limites de la pastille** : chaque téléphone a sa propre mémoire ; à la première ouverture, l'état présent sert de départ et les anciens changements ne sont pas annoncés ; elle suit le serveur avec une minute de retard au plus, application ouverte.
* **Décision 3 — Essai du son sur APK** :
  * **aucun son n'est choisi** ; celui du téléphone reste le réglage ;
  * Radiza Essai contiendra les trois sons proposés et une carte « Essai du son » dans Mon profil. Le téléphone programme lui-même une vraie notification d'Android : ni Firebase, ni serveur, ni réseau ;
  * un canal Android par son, car Android fige le son d'un canal à sa création. Le son choisi sert aussi aux notifications reçues sur ce téléphone, sans second APK ;
  * rien de cela dans Expo Go, qui ne peut pas contenir ces sons, ni dans Radiza (production) ;
  * la recette du son ne sera validée que sur un téléphone, avec l'APK (`docs/mobile-notifications-android.md`, § 8).
* **À décider par le porteur du projet** : application de la 054, puis de la 055 et de la fonction du serveur ; Firebase ; fabrication de l'APK 0.3.0 (4) ; son, après la recette ; création de vraies notifications pour la confirmation, la préparation, la mise à disposition et l'annulation (nouvelle migration) ; bouton « Refuser » sur le Web (écrit, ADR-112).
* **Vérifications** : mobile 545/545 ; Web 278/278 ; TypeScript 0 des deux côtés ; écrans vus dans un navigateur en 360 × 640 et 320 × 568 ; copie des trois sons par `expo-notifications` essayée dans un dossier vide.
* **Documentation** : `CLAUDE.md` ; guide mobile § 7.20 ; `docs/mobile-notifications-android.md` ; `docs/mobile-android-maintenance.md` § 5.1 ; `docs/business-rules.md` § 18 ; `docs/changelog.md` ; `docs/development-status.md` ; pilotage § 30.13.

### ADR-112 : Propositions Successives pour une Même Demande : Migration 054 Corrigée, Refus Conservés, « Refuser » aussi sur le Web
* **Date** : 2026-12-27 | **Statut** : corrections écrites et testées en local. Migration 054 **appliquée sur radiza-essai le 2026-12-27**, sur accord du porteur du projet pour l'essai uniquement ; **pas en production**. Aucun déploiement, aucun APK, aucune opération en production. Non commité. **Pas encore essayé sur un téléphone.**
* **Contexte** : la première 054 (ADR-110) gardait « une ligne par société et par demande » et annonçait un refus définitif. Le porteur du projet corrige : après un refus, la société peut proposer de nouveau pour la même demande ; chaque proposition a son statut et son historique ; un ancien refus n'est jamais écrasé.
* **Décision 1 — Une ligne par proposition** : l'index unique partiel `uq_demand_responses_current` remplace `uq_demand_company_response`. Au plus **une réponse en cours** par société et par demande (proposition en attente ou commandée, ou demande déclinée sans offre), et autant de propositions terminées que nécessaire. Tant que le revendeur n'a pas répondu, la société modifie sa proposition en attente, comme avant.
* **Décision 2 — Une proposition terminée est figée** : refusée par le revendeur, retirée par la société ou commandée, elle ne change plus depuis un compte connecté, administration comprise. Retirer une proposition n'efface plus ses conditions. Les dates sont celles du serveur.
* **Décision 3 — Refus** : l'auteur de la demande peut refuser toute proposition en attente, même si la demande n'est plus active, comme il peut l'accepter. L'application envoie la version affichée : si la société vient de la modifier, rien n'est écrit et les nouvelles conditions s'affichent. Un second envoi est sans effet.
* **Décision 4 — Écrans, Web et mobile** :
  * société : date, motif et conditions du refus, puis « Nouvelle proposition » ; propositions numérotées, précédentes sous l'actuelle. La demande reste dans sa liste ;
  * demande générale terminée : la société ne la lit plus (politique RLS existante, inchangée). La page montre alors ses seules propositions ;
  * revendeur : propositions en attente d'abord ; les refusées restent, avec leur date et leur motif. « Refuser » est ajouté au Web, et n'apparaît que si la base a la 054.
* **Décision 5 — Écriture sans « upsert »** : l'application lit la réponse en cours, puis la met à jour ou crée une ligne. Le même code sert avant et après la 054. Les règles sont dans un module au texte identique sur le Web et le mobile (`demandResponses.ts`), comparé par un test.
* **Écarté** : réécrire la même ligne et copier l'ancienne dans une table d'historique. Un même identifiant désignerait plusieurs offres, alors que les commandes et le journal d'audit s'y rattachent.
* **Conséquences à connaître** :
  * un client qui écrit encore par « upsert » est refusé après la 054, sans rien écrire. **En production, ce Web doit être en ligne avant la migration.** Sur l'essai, l'APK 0.2.0 (3) ne pourra plus proposer ni décliner avant l'APK 0.3.0 (4) ; Expo Go fonctionne avec le code actuel ;
  * le retour arrière s'arrête s'il existe un refus, ou plusieurs lignes d'une société pour une demande : il ne supprime jamais d'historique ;
  * une proposition terminée garde sa production. La règle existante s'applique donc aussi à elle : une production citée dans une proposition ne se supprime pas, elle s'archive ;
  * tableau de bord Société, inchangé : une demande déjà répondue n'est pas recomptée « en attente de réponse » après un refus. La notification et la liste des demandes signalent le refus.
* **À décider par le porteur du projet** : application de la 054 en production, après l'essai sur téléphone et la mise en ligne du Web ; nombre maximal de propositions, s'il en faut un ; effacement du motif quand un revendeur supprime son compte (la 053 ne le prévoit pas).
* **Vérifications** : banc local sans Supabase : 054 46/46, 055 36/36, neuf autres suites sans régression, retour arrière identique à l'état de départ, cinq cas d'actions simultanées avec deux sessions ; mobile 563/563 ; Web 289/289 ; TypeScript 0 des deux côtés ; écrans Web et mobile vus dans un navigateur, avec des données d'essai.
* **Documentation** : `docs/business-rules.md` § 18 (BR-DEM-08, BR-DEM-09) ; `docs/data-model.md` § 7 ; `docs/security-rules.md` § 14 ; guide mobile § 7.20 ; `docs/changelog.md` ; `docs/development-status.md` ; pilotage § 30.14.
