# GUIDE DE DÉVELOPPEMENT RADIZA MOBILE (docs/mobile-development-guide.md)
*Memory Bank — Radiza Mobile (Expo, React Native, TypeScript)*
*Créé le 2026-11-19, mis à jour le 2026-11-30 — Étapes A et B réalisées le 2026-11-19. Décisions D-M1 à D-M8 rendues le 2026-11-20 (ADR-067). Étapes 1 (prérequis) et 2 (socle) réalisées le 2026-11-20 ; build du Web réussi le 2026-11-20 dans une copie vérifiée. Socle vérifié et validé par le porteur du projet le 2026-11-23, ordre de développement M1 à M6 validé le même jour (ADR-072) : §7.3 et §7.4. Lot M1 (accès et onboarding) réalisé le 2026-11-23 (ADR-073, §7.5), validé le même jour après un essai sur téléphone Android avec Expo Go. Lot M2 (composants communs et qualité des interactions) réalisé le 2026-11-23, en attente de validation (ADR-074, §7.6) ; retours haptiques (`expo-haptics` 58.0.8) ajoutés le même jour avec l'accord du porteur du projet (ADR-075). **Lot M2 validé le 2026-11-24** après un essai réel sur téléphone Android avec Expo Go (§7.6). Lot M3 (espace Revendeur, priorité 1) réalisé le 2026-11-24 sans connexion à Supabase, avec un aperçu de démonstration réservé au mode développement (ADR-077, §7.7) ; **lot M3 testé sur téléphone Android avec Expo Go, parcours conformes, validé par le porteur du projet le 2026-11-25**, aperçu de démonstration conservé à sa demande. Lot M3.1 (tableau de bord enrichi : bannières, catégories, accès aux campagnes ; profil Revendeur réel) réalisé le 2026-11-25 sans connexion à Supabase (ADR-078, §7.8) ; **lots M3 et M3.1 validés par le porteur du projet le 2026-11-26** après essais physiques sur Expo Go. Lot M4 (espace Société, priorité 1 : tableau de bord, commandes reçues, fiche, recherche et confirmation de livraison) réalisé le 2026-11-26 sans connexion à Supabase et sans donnée de démonstration (ADR-079, §7.9), **validé techniquement le 2026-11-27**. Lot M5 (espace Revendeur, priorité 2 : demandes, propositions, notifications) réalisé le 2026-11-27 (ADR-080, §7.10), **essayé sur Expo Go et jugé conforme par le porteur du projet le 2026-11-27**. Lot M6.1 (espace Société, priorité 2, première partie : demandes du marché, notifications, profil) réalisé le 2026-11-27 sans connexion à Supabase, avec l'aperçu de démonstration étendu à l'espace Société (ADR-081, §7.11), **essayé sur Expo Go par le porteur du projet le 2026-11-28 : « Tous les parcours essayés fonctionnent correctement »**. Lots M6.2 (catalogue produits et productions) et M6.3 (campagnes) réalisés ensemble le 2026-11-28 sans connexion à Supabase (ADR-082, §7.12 à §7.14), en attente de validation.*

Légende : ✅ vérifié dans le code ou sur le poste · 🔎 déduit · ❓ à confirmer · ⏸ en attente de décision

---

## 0. RÔLE DU DOCUMENT

* Ce document centralise progressivement les décisions, parcours, services, dépendances et étapes de Radiza Mobile.
* Il complète la mémoire existante sans la remplacer : `AGENTS.md`, `PROJECT_CONTEXT.md`, `docs/business-rules.md`, `docs/security-rules.md`, `docs/data-model.md`, `docs/decisions-log.md`, `docs/development-status.md`, `docs/test-environment-setup.md`. Les règles métier et de sécurité restent celles de ces documents ; le mobile ne les redéfinit pas.
* Après chaque modification du projet mobile : mettre à jour ce guide, puis `docs/changelog.md`, `docs/development-status.md` et, pour une décision, `docs/decisions-log.md`. Les entrées historiques ne sont pas réécrites.
* La cartographie de l'interface web (§2) et la cartographie des API (rapport du Lot 0, 2026-11-19) servent de référence : toute fonctionnalité mobile part d'une fonctionnalité web identifiée ici.

---

## 1. CADRE ET DÉCISIONS

### 1.1 Périmètre
* Espaces **Société** (`company`) et **Revendeur** (`reseller`) uniquement. **L'administration reste exclusivement sur le Web.**
* Projet indépendant dans `mobile/`, sans modification du fonctionnement du Web.
* Première phase : interfaces, navigation et états **sans aucune donnée fictive** (Règle 2, D-M3 refusée, ADR-067). Aucune connexion à Supabase, à Vercel ni à la production avant la validation de la sécurité Supabase par le porteur du projet.
* Remplacement ultérieur des services fictifs par : Supabase Auth, requêtes et RPC Supabase autorisées (RLS), Supabase Storage, routes HTTP Vercel nécessaires (à créer, voir rapport du Lot 0). Jamais de clé `service_role` ni de secret dans l'application.

### 1.2 Contradictions relevées entre la mémoire, le code et la mission mobile
Aucune n'a été tranchée ni corrigée : elles sont signalées pour décision.

| Réf. | Constat | Sources | Effet sur le mobile |
| :--- | :--- | :--- | :--- |
| X1 | L'application mobile est classée **reportée** et prévue en **Flutter** (FUT-10) ; la mission lance une application **Expo / React Native**. | `PROJECT_CONTEXT.md` §9 (l.254) ; `docs/decisions-log.md` §19 FUT-10 ; `AGENTS.md` §3.5 (l.66) | ✅ Tranché (D-M4, ADR-067) : Expo, React Native et TypeScript ; FUT-10 conservée telle quelle. |
| X2 | **Règle 2 « aucune donnée fictive »** (interdiction formelle, y compris dans le code client) ; la mission demandait des données fictives locales pour la première phase. | `AGENTS.md` §2 Règle 2 ; `docs/business-rules.md` BR-ORD-14, BR-FIN-12 | ✅ Tranché (D-M3 refusée, ADR-067) : la Règle 2 s'applique au mobile, sans dérogation. |
| X3 | Les QR codes sont classés reportés (FUT-04, §9 « QR Codes de retrait et livraison ») alors qu'ils sont implémentés (Phase 16, BR-ORD-06 à BR-ORD-11). | `PROJECT_CONTEXT.md` l.248 ; `docs/decisions-log.md` FUT-04 ; `docs/business-rules.md` §9.3 | Écart antérieur au mobile. Le mobile suit le code (QR revendeur, scan société). |
| X4 | `docs/security-rules.md` §4 admet `image/svg+xml` dans `public-assets` ; la migration 030 restreint à JPEG, PNG et WebP. | `security-rules.md` l.91 ; `supabase/migrations/20260909000009_create_storage_buckets.sql:12` ; `20261101000030_security_hardening.sql:1459` | Le mobile n'enverra que JPEG, PNG, WebP. ✅ Constaté le 2026-11-24 (lecture seule, ADR-076) : la 030 est appliquée ; `public-assets` n'accepte que JPEG, PNG et WebP. |
| X5 | BR-FIN-13 : la société vient de `companies.created_by = user.id` ; le code lit d'abord `company_members`, puis `companies.created_by` en repli. | `business-rules.md` BR-FIN-13 ; `src/lib/auth/currentCompany.ts:54-87` | Le mobile suivra le code (membre, puis créateur). |

### 1.3 Décisions préparatoires (rendues le 2026-11-20, ADR-067)

| Réf. | Sujet | Décision | Mise en œuvre |
| :--- | :--- | :--- | :--- |
| D-M1 | Node.js | ✅ Approuvée : Node 24 LTS portable sur D:, seulement pour le mobile ; Node du Web inchangé | §6.1 |
| D-M2 | `tsconfig.json` racine | ✅ Approuvée sous condition : exclusion minimale de `mobile/`, conséquences vérifiées, aucune autre configuration modifiée | §6.2 |
| D-M3 | Données fictives | ❌ **Refusée** : Règle 2 respectée, aucune donnée fictive dans le code client | §5.4 |
| D-M4 | Expo à la place de Flutter | ✅ Approuvée : Expo, React Native, TypeScript ; FUT-10 conservée | ADR-067 |
| D-M5 | Cache npm | ✅ Approuvée : hors de C: | §6.1 |
| D-M6 | Dépendances | ✅ Approuvée sous contrôle : nécessaires seulement, compatibles avec les versions retenues | §5.7 |
| D-M7 | Appareil de test | ✅ Approuvée : téléphone Android réel, version d'Expo Go compatible avec le SDK | §6.3 |
| D-M8 | Priorité des écrans | ✅ Approuvée : écrans prioritaires du §3, parcours du Web respectés | §7 |

Les données réelles ne seront branchées qu'après la validation de la sécurité Supabase par le porteur du projet.

---

## 2. CARTOGRAPHIE DES ESPACES SOCIÉTÉ ET REVENDEUR DU WEB (2026-11-19)

Relevé ✅ dans `src/app/dashboard/{company,reseller}`, `src/components/**` et `src/lib/{actions,queries}`. Les routes sont des pages serveur minces : elles lisent les données (fonctions `src/lib/queries/*` ou lectures `.from()` directes) puis délèguent l'affichage à un composant « View ». Les écritures passent par des Server Actions (`src/lib/actions/*`), inutilisables par le mobile (voir rapport du Lot 0).

Colonne **Voie** (classement du Lot 0) : **A** API Supabase réutilisable directement (RLS, RPC) · **B** API existante à adapter · **C** logique enfermée dans une Server Action ou une lecture serveur : service partagé + route `/api/mobile/v1` à créer · **D** fonctionnalité inexistante.

### 2.1 Navigation et gardes
| Élément | Web (fichiers) | Contenu | Mobile |
| :--- | :--- | :--- | :--- |
| Aiguillage | `app/dashboard/page.tsx`, `app/dashboard/notifications/page.tsx`, `middleware.ts` → `lib/supabase/middleware.ts:53-140` | Redirection selon `profiles.role` et `onboarding_status` ; `/onboarding` si incomplet ; `/unauthorized` si rôle étranger | Garde de navigation à l'ouverture (session, rôle, onboarding). La sécurité reste en base (RLS). |
| Menu Société | `components/company/CompanySidebar.tsx:63-108`, `CompanyBottomNav.tsx:48-114`, `CompanyHeader.tsx` | 8 entrées : Tableau de bord, Catalogue produits, Productions & récoltes, Demandes du marché, Campagnes, Commandes reçues (pastille commandes en attente), Notifications (pastille non lues), Profil de la société. Barre basse : 4 onglets + « Plus ». Déconnexion avec confirmation | Onglets : Tableau de bord, Productions, Campagnes, Commandes, Plus (Catalogue, Demandes, Notifications, Profil). Mêmes libellés (ADR-055, ADR-056). |
| Menu Revendeur | `components/reseller/ResellerSidebar.tsx:58-90`, `ResellerBottomNav.tsx:119-160`, `ResellerHeader.tsx` | 6 entrées : Tableau de bord (flux), Campagnes, Mes demandes, Mes commandes, Notifications (pastille), Mon profil. Barre basse : 4 onglets + « Plus » | Onglets : Tableau de bord, Campagnes, Demandes, Commandes, Plus (Notifications, Mon profil). |
| Gabarits | `app/dashboard/company/layout.tsx` (rôle, société, compteurs non lues et commandes en attente) ; `app/dashboard/reseller/layout.tsx` (rôle, revendeur, non lues) | Compteurs des pastilles | Compteurs lus par le service de notifications et de commandes. |

### 2.2 Authentification et onboarding (communs)
| Écran web | Fichiers | Champs et actions | Voie | Adaptation mobile |
| :--- | :--- | :--- | :--- | :--- |
| Connexion `/login` | `app/login/page.tsx`, `lib/actions/auth.ts:16`, `components/auth/GoogleSignInButton.tsx` | E-mail, mot de passe, redirection ; bouton Google | A (e-mail) / B (Google) | Session stockée sur l'appareil ; Google reporté (D-M à prendre au moment des données réelles). |
| Choix du compte `/register` | `app/register/page.tsx` | Société ou Revendeur | — | Écran de choix. |
| Inscription `/register/company`, `/register/reseller` | `app/register/*/page.tsx`, `auth.ts:95`, `auth.ts:165` | Nom complet, e-mail, téléphone, mot de passe ; Google | B | `signUp` avec `emailRedirectTo` explicite ; écran « vérifiez votre e-mail ». |
| Mot de passe oublié `/forgot-password` | `app/forgot-password/page.tsx`, `auth.ts:273` | E-mail | B | Demande depuis l'application ; la réinitialisation se termine sur le Web (preuve par cookie, `route.ts:203-216`). |
| Réinitialisation `/reset-password` | `app/reset-password/page.tsx`, `auth.ts:311` | Nouveau mot de passe, confirmation | C | Reste sur le Web en V1 mobile. |
| Onboarding `/onboarding` | `app/onboarding/page.tsx`, `components/onboarding/OnboardingForm.tsx`, `auth.ts:403` | Téléphone ; pays, province, ville ; Société : raison sociale, téléphone pro, adresse, description ; Revendeur : nom commercial, type (Grossiste, Demi-grossiste, Détaillant, Transformateur agroalimentaire), adresse de livraison. Rôle verrouillé (BR-AUTH-01 à 04) | A (RPC `complete_user_onboarding`) | Formulaire en étapes ; mêmes contrôles côté serveur. |
| Déconnexion | `auth.ts:233` (portée globale, l.236) | Confirmation | A | Déconnexion locale à l'appareil (à décider, Lot 0 §6). |

### 2.3 Espace Société

**S-01 — Tableau de bord** `/dashboard/company`
* Fichiers : `app/dashboard/company/page.tsx` (592 l.), `components/company/dashboard/*`, `loading.tsx` (squelette complet).
* Contenu (ordre ADR-063 D2) : bandeau compact (moins de 640 px), « Premiers pas » (produit, production, campagne ; « indisponible » si lecture en échec), alertes (`DashboardAlertCard`, liste statique, 3 visibles), actions à traiter (`CompanyPendingActions`), compteurs (`CompanyOverviewMetrics` : Productions — en culture, récoltées ; Demandes reçues — sans proposition, volume exprimé ; Campagnes actives — réservé, encore disponible ; Commandes reçues — à traiter, livrées), statistiques financières (`CompanyFinancialMetrics` : Aujourd'hui, Cette semaine, Ce mois, Historique complet, Personnalisé ; CDF et USD séparés, BR-FIN-10 à 12), graphiques (`CompanyDemandTrendChart` par produit, `CompanyDemandGeoChart` par province, une série par unité, BR-FIN-14), activité récente (`CompanyRecentActivity`).
* Données : 5 lectures directes dans la page (`productions`, `campaigns`, `demands` ×2, `company_products`), `getCompanyOrders`, `getCompanyOrdersForFinancials` (pagination par 1 000), `getCompanyGeneralDemands` ; calculs `sumByCurrency`, `sumByUnit`, `getEffectiveCampaignStatus`, `isConsumingReservation`, `buildProvinceBreakdownByUnit`. Chaque bloc gère sa panne (`settleRead`, `DataUnavailableNotice`).
* Voie **C/D** : agrégats calculés dans la page. Mobile : un service « tableau de bord » renvoyant les agrégats déjà calculés (route de lecture à créer). Écran vertical, graphiques simplifiés, périodes en sélecteur.

**S-02 — Catalogue produits** `/dashboard/company/products`
* Fichiers : `CompanyProductsView.tsx`, `CompanyProductCard.tsx`, `AddProductDrawer.tsx`, `EditProductDrawer.tsx`.
* Liste : « Volume total déclaré par unité », recherche (produit, variété, catégorie, unité, notes), filtre de catégorie, segment Tous / Actifs / Inactifs ; carte : modifier, archiver ou réactiver, supprimer (« Retirer ce produit de votre société ? ») ; vide : « Votre société n'a configuré aucun produit ».
* Ajout en 2 étapes (BR-PROD-05) : recherche dans le catalogue → configuration (dénomination, unité obligatoire : Tonne, Sac de 100, 50 ou 25 kg, Kilogramme, Carton, Panier ; description ; notes internes ; photo). Notes internes : table privée `company_product_private_notes` dès la migration 035 (ADR-076) ; le mobile ne lit ni n'écrit jamais `company_products.notes`. Ou produit personnalisé privé : nom, catégorie et unité obligatoires, dénomination, description, photo.
* Actions : `associateCatalogProductAction` (`products.ts:99`), `createAndAssociateProductAction` (`:219`, RPC `create_custom_product_and_associate`), `updateCompanyProductAction` (`:314`), `toggleCompanyProductStatusAction` (`:399`), `deleteCompanyProductAction` (`:444`). Lectures `getCatalogProducts`, `getCompanyProducts`.
* Voie : **C** (photo, contrôles), **B** (archivage). Mobile : assistant en 2 écrans, photo par l'appareil photo ou la galerie, compression avant envoi.

**S-03 — Productions & récoltes** `/dashboard/company/productions`, `/new`, `/[id]`, `/[id]/edit`
* Fichiers : `CompanyProductionsView.tsx`, `ProductionCard.tsx`, `ProductionForm.tsx` (page, ADR-058/061), `ProductionDetailView.tsx`, `ProductionStatusBadge.tsx`.
* Liste : recherche (titre, produit, variété, localisation), filtres statut (Tous, En culture, Récoltée, Planifiée, Brouillon, Annulée) et produit ; carte : modifier, lancer une campagne, supprimer (si aucun historique), archiver ; vides : « Configurez d'abord votre catalogue produits », « Aucune production enregistrée pour le moment. ».
* Formulaire : produit cultivé, intitulé, site de culture, volume prévisionnel, unité (Tonne(s), Sac(s) de 50 ou 100 kg, Kilogramme(s), Cageot(s), Carton(s)), statut, visibilité publique, conditions culturales, mois de plantation et de récolte (1 à 12), photo (JPEG, PNG, WebP ; 5 Mo au plus côté serveur, compression à 900 Ko côté client).
* Détail : changement de statut, visibilité, suppression, analyse des demandes de la production (`getProductionDemandsAnalysis`).
* Actions : `createProductionAction` (`productions.ts:229`), `updateProductionAction` (`:405`), `updateProductionStatusAction` (`:570`), `toggleProductionVisibilityAction` (`:631`), `deleteProductionAction` (`:691`), `archiveProductionAction` (`:802`). Règles en base : BR-PRD-04-bis, BR-PRD-06, BR-PRD-07.
* Voie : **C** (création et modification avec photo, suppression), **B** (statut, visibilité, archivage).

**S-04 — Demandes du marché** `/dashboard/company/demands`, `/[id]`
* Fichiers : `MarketDemandsAnalysisView.tsx`, `CompanyDemandProposalModal.tsx`, `CompanyDemandDetailView.tsx`.
* Onglets « Demandes générales » et « Analyse territoriale » ; indicateurs (volume total recherché, provinces en demande, produits ciblés) ; filtres produit et province ; recherche ; refuser (confirmation) ; proposer (production, quantité, prix unitaire, devise CDF ou USD, message) ; détail avec productions compatibles et proposition existante.
* Données : `getCompanyGeneralDemands`, `getAggregatedMarketDemands` (vue `v_market_demands_aggregated`), `getCatalogProducts`, provinces, productions ; détail : `getDemandById`, `demand_responses`, `resellers`.
* Actions : `refuseDemandAction` (`demands.ts:273`), `createDemandProposalAction` (`:312`, puis notification).
* Voie : **C** (proposition avec notification), **B** (refus). Mobile : analyse en liste par province, sans tableau large.

**S-05 — Campagnes** `/dashboard/company/campaigns` (`?campagne=<id>` ouvre le détail ; `/[id]` redirige), `/new`, `/[id]/edit`
* Fichiers : `CompanyCampaignsView.tsx`, `CompanyCampaignCard.tsx`, `CompanyCampaignDetailDrawer.tsx`, `ReopenCampaignDialog.tsx`, `CampaignShareActions.tsx`, `CampaignForm.tsx` (1 347 l.).
* Liste : onglets Toutes, Actives, Brouillons, Suspendues, Clôturées, Annulées (statut effectif) ; recherche (titre, produit, production).
* Détail : stock réservé et disponible, destinations par état ; Ouvrir, Suspendre, Clôturer, Annuler (confirmation) ; reporter la date d'arrivée ; rouvrir (nouvelle date de fin, dates limites) ; partager le lien public `/campaigns/[id]` ; modifier.
* Formulaire en 5 étapes (`CampaignForm.tsx:669-673`) : production et offre (production récoltée, titre, quantité ≤ volume disponible, prix, devise, quantité minimale) ; calendrier et présentation (ouverture, clôture, période de disponibilité, description) ; destinations (provinces) ; configuration par destination (ville, date d'arrivée, date limite de commande, dépôts : nom, commune, quartier, adresse, complément) ; vérification et publication. Contrôles côté client : `CampaignForm.tsx:479-519`.
* Actions : `createCampaignAction` (`campaigns.ts:285`), `updateCampaignAction` (`:589`), `getProductionAvailabilityAction` (`:96`), `updateCampaignStatusAction` (`:888`), `reopenCampaignAction` (`:1060`), `updateDestinationArrivalDateAction` (`:1209`).
* Voie : création **C** (non atomique), modification **A** (RPC), statut **C** (notification), réouverture **A** + notification, dates **A**. Mobile : assistant plein écran, une étape par écran, brouillon conservé pendant la saisie.

**S-06 — Commandes reçues** `/dashboard/company/orders`, `/[id]`
* Fichiers : `CompanyOrdersView.tsx`, `CompanyOrderCard.tsx`, `CompanyOrderDetailDrawer.tsx`, `CompanyOrderDetailView.tsx`, `CompanyOrderLookupWidget.tsx`, `QRScannerModal.tsx` (chargé à la demande, `html5-qrcode`), `DeliveryConfirmationModal.tsx`.
* Liste : onglets En attente, Confirmées, En préparation, Prêtes, Livrées, Annulées ; filtre de campagne ; recherche ; vue cartes ou tableau ; changement de statut vers l'avant seulement (Confirmer, Préparer, Marquer prête — BR-ORD-05-bis) ; annulation (`pending`, `confirmed`) ; suivi en 5 étapes.
* Livraison : saisie du numéro ou scan du QR → fiche de la commande → confirmation (seulement `ready`). La société ne voit jamais le QR (BR-ORD-07).
* Actions : `updateOrderStatusAction` (`orders.ts:203`), `cancelOrderAction` (`:154`), `lookupOrderForDeliveryAction` (`:485`), `confirmOrderDeliveryAction` (`:750`). Lectures `getCompanyOrders`, `getCompanyOrderById`.
* Voie **A** (RPC). Mobile : scan par la caméra native, retour haptique, confirmation en bas d'écran.

**S-07 — Notifications** `/dashboard/company/notifications`
* Fichier : `CompanyNotificationsView.tsx`. Recherche ; onglets Toutes, Non lues, Demandes, Commandes, Campagnes ; groupes Aujourd'hui, Hier, Cette semaine, Plus anciennes ; marquer comme lue ; tout marquer comme lu ; lien vers l'élément (seules les adresses `/dashboard/company…` sont suivies, l.230-238).
* Types affichés 🔎 : `CAMPAGNE_OUVERTE`, `COMMANDE_CREEE`, `DATE_ARRIVEE_MODIFIEE`, `DEMANDE_ACCEPTEE`, `DEMANDE_GENERALE_RECUE`, `DEMANDE_PRODUCTION_RECUE`, `DEMANDE_REFUSEE`, `DEMANDE_REPONSE`.
* Actions : `markNotificationAsReadAction`, `markAllNotificationsAsReadAction`. Voie **A**. Mobile : correspondance adresse web → écran mobile.

**S-08 — Profil de la société** `/dashboard/company/profile`
* Fichiers : `CompanyProfileView.tsx`, `CompanyEditProfileDrawer.tsx`, `security/SecurityPasswordDrawer.tsx`.
* Onglets Identité, Coordonnées, Activité (productions, campagnes, commandes), Sécurité et session ; modifier le logo ; copier l'identifiant ; modification (raison sociale obligatoire, présentation, téléphone, e-mail, ville, adresse, logo, retrait du logo ; propriétaire ou administrateur de la société) ; mot de passe (actuel, code reçu par e-mail, nouveau et confirmation) ; déconnexion.
* Actions : `updateCompanyProfileAction` (`company.ts:19`), `changePasswordAction`, `getUserSecurityStatusAction`, `requestPasswordSetupOtpAction` (`security.ts`), `logoutAction`. Voie : **C** (logo, mot de passe).

### 2.4 Espace Revendeur

**R-01 — Tableau de bord (flux des productions)** `/dashboard/reseller` (`/feed` redirige)
* Fichiers : `FeedView.tsx`, `FeedHighlightBanner.tsx` (bannières, pause), `CategoryScroller.tsx` (pastilles), `FeedSearchBar.tsx`, `FeedFilters.tsx` (province ; cycle : en cours de culture, récoltée, planifiée), `FeedProductionCard.tsx`, `FeedSkeleton.tsx`.
* « Charger plus » : 12 productions par page (`lib/queries/feed.ts:119`) par `loadResellerFeedPageAction` (`app/dashboard/reseller/feedActions.ts:25`) ; actualiser ; panne : « Impossible de charger les productions ».
* Données : `getPublicFeedProductions`, `getActiveFeedCategories`, `getActiveFeedBanners`, provinces, campagnes actives.
* Voie **C** (lecture avec calculs serveur) ; bannières et catégories **A**. Mobile : liste continue, tirer pour actualiser, filtres en feuille basse.

**R-02 — Détail d'une production** `/dashboard/reseller/productions/[id]`
* Fichiers : page (373 l.), `ResellerProductionDetailActions.tsx`.
* Fiche (photo, statut, saisons, quantité), société, campagne active (`getActiveCampaignByProductionId`). « Commander sur cette production » si éligible ; sinon message (date limite dépassée, volume entièrement réservé, autre destination) ; « Faire une demande sur cette production » si le statut le permet.
* Voie : lecture **C**, commande **A**, demande **C**.

**R-03 — Fiche d'une société** `/dashboard/reseller/companies/[id]`
* Fichiers : `CompanyPublicProfileView.tsx`, `CompanyPublicHeader.tsx`, `CompanyPublicProductionsList.tsx` ; `getPublicCompanyProfile`, `getCompanyPublicProductions`. Voie **B** (colonnes publiques).

**R-04 — Campagnes** `/dashboard/reseller/campaigns`
* Fichiers : `ResellerCampaignsView.tsx`, `ResellerCampaignCard.tsx`, `ResellerCampaignDetailDrawer.tsx`, `ResellerCampaignSkeleton.tsx`.
* Recherche (produit, variété, société), filtre de catégorie, filtres en tiroir, réinitialisation ; carte avec éligibilité et disponible agrégé (BR-FED-04) ; détail : prix, stock restant, période, arrivages et dépôts, « Commander » ou invitation à formuler une demande hors zone ; partage.
* Données : `getResellerCampaigns` (éligibilité `lib/services/campaignEligibility.ts`, RPC `get_campaigns_available_quantity`). Voie **C** (lecture).

**R-05 — Passer une commande** (`OrderFormModal.tsx`)
* Quantité (minimum de la campagne, unité de la campagne), destination imposée par le territoire, dépôt de retrait (obligatoire s'il en existe), adresse ou entrepôt de livraison, notes. Succès : « Commande enregistrée ».
* Action `createOrderAction` (`orders.ts:27`) → RPC `create_order_with_reservation`. Voie **A**.

**R-06 — Mes demandes** `/dashboard/reseller/demands`
* Fichiers : `ResellerDemandsView.tsx`, `ResellerDemandCard.tsx`, `ResellerDemandDetailDrawer.tsx`, `DemandFormModal.tsx`, `ProductionDemandModal.tsx`, `DemandResponsesModal.tsx`.
* Compteurs ; recherche (produit, province, ville, notes) ; filtres type (générales, sur production), statut (Active, Convertie en commande, Annulée, Expirée), produit ; vide : « Vous n'avez encore exprimé aucune demande d'achat. ».
* Formulaire : produit, quantité, unité, pays, province, ville, période (début, fin), société ciblée ou « Toutes les sociétés (ouvert au marché) », notes. Demande sur production : quantité, province, ville, notes.
* Propositions reçues : « Accepter et Commander » → province, ville, adresse, notes → commande.
* Actions : `createDemandAction` (alias de `createGeneralDemandAction`, `demands.ts:149`), `updateDemandAction` (`:440`), `cancelDemandAction` (`:523`), `createProductionDemandAction` (`:154`), `createOrderFromDemandResponseAction` (`orders.ts:304`).
* Voie : création **C** (notification), modification et retrait **B**, commande depuis une proposition **A**.

**R-07 — Mes commandes** `/dashboard/reseller/orders`, `/[id]`
* Fichiers : `ResellerOrdersView.tsx`, `ResellerOrderCard.tsx`, `ResellerOrderDetailDrawer.tsx`, `ResellerOrderDetailView.tsx`, `QRCodeModal.tsx`, `ResellerOrderSkeleton.tsx`.
* Compteurs ; recherche multi-champs ; filtres de statut ; suivi Passée → Confirmée → Préparation → Prête → Livrée ; copier le numéro ; QR de retrait (jeton opaque) ; annulation si `pending` (BR-ORD-05-ter).
* Action `cancelOrderAction`. Voie **A**. Mobile : QR plein écran, luminosité, numéro lisible.

**R-08 — Notifications** `/dashboard/reseller/notifications`
* `ResellerNotificationsView.tsx` : Toutes, Non lues, Demandes, Offres, Commandes ; groupes par date ; marquer comme lue ; tout marquer ; liens limités à `/dashboard/reseller…` (l.242-250). Voie **A**.

**R-09 — Mon profil** `/dashboard/reseller/profile`
* Fichiers : `ResellerProfileView.tsx`, `ResellerEditProfileDrawer.tsx`, `ResellerEditLocationDrawer.tsx`, `SecurityPasswordDrawer.tsx`, `ResellerLogoutButton.tsx`.
* Onglets Identité, Coordonnées, Activité (commandes, demandes), Sécurité et session ; photo (changer, supprimer) ; profil (nom complet obligatoire, dénomination, typologie : Grossiste, Demi-grossiste, Détaillant, Transformateur agroalimentaire, téléphone) ; territoire (province obligatoire, ville, adresse ou dépôt habituel ; il détermine l'éligibilité aux commandes) ; mot de passe ; déconnexion.
* Actions : `updateResellerAvatarAction` (Cloudinary, `resellerProfile.ts:20`), `deleteResellerAvatarAction` (`:114`), `updateResellerGeneralProfileAction` (`:178`), `updateResellerLocationAction` (`resellers.ts:22`).
* Voie : photo **C** (secret Cloudinary, route obligatoire), profil et territoire **B**.

### 2.5 Pages publiques liées
`/campaigns/[id]` (`PublicCampaignView.tsx`, `PublicCampaignOrderAction.tsx` : lien de partage d'une campagne), `/companies/[id]`, `/privacy`, `/terms`, `/unauthorized`. Le mobile ouvrira les pages légales et les liens partagés sur le Web.

### 2.6 États transverses (à reproduire)
* Chargement : un `loading.tsx` par route (squelettes, `components/ui/Skeleton.tsx`), `NavigationProgress`.
* Pannes : `error.tsx` par espace (`RouteErrorView`) ; `DataUnavailableNotice` — une lecture en échec n'est jamais présentée comme une liste vide (ADR-049, ADR-054) ; `CompanyAccountMissing` (aucune société rattachée).
* Retours d'action : `Toast` / `useToast` (ADR-052) ; `ConfirmDialog` avant les actions destructives ; `PhotoUploadFeedback` ; `useUnsavedChangesGuard` (formulaires).
* Vides : `EmptyState` avec action proposée.

### 2.7 Éléments à ne pas transposer
* Composants non importés ✅ : `CampaignFormModal`, `EditCompanyProfileModal`, `ResellerAvatarSection`, `AddProductModal`, `EditProductModal`, `ProductionFormModal` (et `ProductionDrawer`, utilisé seulement par lui), `NotificationsView`, `ResellerProfileTerritoryCard` (et `ResellerLocationEditModal`).
* Actions sans appel depuis l'interface ✅ : `updateDestinationOrderDeadlineAction`, `setupPasswordWithOtpAction`.

---

## 3. ÉCRANS MOBILES À CONSTRUIRE

| Groupe | Écrans | Priorité proposée |
| :--- | :--- | :--- |
| Accès | Accueil, Connexion, Choix du compte, Inscription Société, Inscription Revendeur, E-mail à confirmer, Mot de passe oublié, Onboarding (2 variantes) | 1 |
| Revendeur | Flux (accueil), Détail production, Fiche société, Campagnes, Détail campagne, Passer commande, Mes commandes, Détail commande, QR de retrait | 1 |
| Revendeur | Mes demandes, Détail demande, Nouvelle / modifier une demande, Demande sur production, Propositions reçues → commander, Notifications, Mon profil, Modifier le profil, Modifier le territoire, Photo de profil | 2 |
| Société | Tableau de bord, Commandes reçues, Détail commande, Recherche et scan de livraison, Confirmation de livraison | 1 |
| Société | Productions (liste, détail, formulaire), Campagnes (liste, détail, assistant de création, modification, réouverture), Catalogue produits (liste, ajout en 2 étapes, modification), Demandes du marché (liste, analyse, détail, proposition), Notifications, Profil de la société, Modifier le profil et le logo | 2 |
| Commun | Sécurité (mot de passe : redirection vers le Web en V1 mobile ⏸), Déconnexion, Pages légales (Web) | 2 |

---

## 4. CORRESPONDANCE AVEC LES API (rappel du Lot 0)
* **A — directement réutilisable** : connexion, onboarding, géographie, bannières et catégories, notifications, commande sur campagne, annulation, commande depuis une proposition, statuts, recherche et confirmation de livraison, modification et réouverture de campagne, dates de destination, disponibilité, stock.
* **B — à adapter** : session, inscription, mot de passe oublié, Google, envoi de photos Storage, écritures simples (statut et visibilité des productions, produits, demandes, profils).
* **C — services partagés et routes `/api/mobile/v1` à créer** : création de campagne, productions et produits avec photo, demandes et propositions avec notification, profil Société avec logo, photo de profil Revendeur (Cloudinary), lectures calculées (flux, campagnes revendeur, commandes, tableau de bord, analyses).
* **D — à créer** : authentification Bearer des routes, suppression de compte, notifications push, retour OAuth vers l'application, version minimale de l'application, agrégats du tableau de bord.

### 4.1 Plan d'intégration Supabase : fonctionnalités et décisions en attente (2026-11-29, ADR-083)
À reprendre au branchement, après la validation de la sécurité (ADR-076) ; rien n'est appliqué.
* **Plan complet (2026-11-29, ADR-084 ; feuille de route révisée et consolidée le 2026-11-30)** : audit `docs/supabase-integration-audit.md` et feuille de route `docs/supabase-integration-roadmap.md` (architecture cible, portes G0 à G5, ordre de déploiement, phases 0 à 8, branchement des lots M1 à M6.3 et garde-fous A1 à A5 et B1 à B5 au §11, authentification et liens profonds au §13, décisions attendues au §17). Première connexion du mobile : porte G2 de la feuille de route ; chaque écriture mobile attend la migration qui porte sa règle (feuille de route §4.2 et §9.4). Le classement « voie C » ci-dessus est revu : la plupart de ces cas deviennent des RPC partagées par le Web et le mobile (demandes MP-3, création de campagne MP-4) ; une route `/api/mobile/v1` n'est prévue que pour un secret serveur (signature Cloudinary).
* **Date de livraison estimée d'une proposition (A1)** : fonctionnalité **conservée**, retirée temporairement du formulaire du Web faute de colonne. Ordre de reprise :
  1. Migration, après validation : `ALTER TABLE public.demand_responses ADD COLUMN estimated_delivery_date DATE NULL;` (contrôle « date non passée » à décider ; fuseau de référence, règle de la garde et place de la migration avant ou après le déploiement W2 du Web : feuille de route §8.9 et §9.5, décision D-12) ; non exécutée.
  2. Web : enregistrement par `createDemandProposalAction` ; lecture dans les requêtes des propositions (`src/lib/queries/demands.ts`, `src/app/dashboard/company/demands/[id]/page.tsx`) ; champ rétabli dans `CompanyDemandProposalModal.tsx` ; affichage côté Société (`CompanyDemandDetailView.tsx`) et côté Revendeur (`DemandResponsesModal.tsx`, `ResellerDemandDetailDrawer.tsx`).
  3. Mobile : champ du formulaire de proposition (`app/company/demands/propose/[id].tsx`, `src/domain/validation/proposal.ts`), contrat `MarketDemandService` (voie C), lecture dans `CompanyDemandResponse` (`src/domain/marketDemands.ts`) et dans les propositions reçues par le revendeur (`src/domain/demands.ts`, `app/reseller/demands/[id].tsx`, `app/reseller/demands/proposals/[id].tsx`), affichage sur ces fiches.
  4. Tests Web et mobile (enregistrement, lecture, affichage), puis essai physique sur les deux plateformes.
* **Arbitrages A5 — rendus et appliqués au code Web et mobile le 2026-11-29** (ADR-083, « Mission A5 — finalisation » ; business-rules.md BR-DEM-05, BR-RES-04, BR-GEO-04 ; §7.16) : demande sur production refusée si le pays de la société manque, type de revendeur choisi explicitement, aucun pays ni province présélectionné. Reste au branchement : migration proposée (non exécutée) retirant le repli `'wholesaler'` de la fonction `complete_user_onboarding` (et, au choix, la valeur par défaut de `resellers.reseller_type`) ; le service mobile d'onboarding transmet le type choisi tel quel et le service de demande sur production n'envoie aucun pays.
* **Facultatif, après inventaire et accord** : harmonisation des anciennes unités « sac 50kg » / « sac 100kg » (ADR-083).

---

## 5. ARCHITECTURE MOBILE (D-M4 et D-M6 validées le 2026-11-20 ; socle en place, voir §7)

### 5.1 Indépendance vis-à-vis du Web
* `mobile/` a son propre `package.json`, son `node_modules`, son `tsconfig.json`, son `.gitignore` et ses variables `EXPO_PUBLIC_*`. Aucun import de `src/` du Web en phase 1.
* Préalable : exclusion de `mobile` dans le `tsconfig.json` racine (D-M2). Vérification sans réécrire `tsconfig.tsbuildinfo` : `tsc --noEmit --incremental false --listFilesOnly` ne doit lister aucun fichier de `mobile/` 🔎.
* Les règles métier ne sont pas recopiées : les écrans affichent des valeurs déjà calculées par le serveur (statut effectif, disponible, éligibilité, totaux par devise).

### 5.2 Arborescence (✅ socle du 2026-11-20 ; « plus tard » = non créé)
```
mobile/
├── app/                          # Expo Router : un fichier = un écran
│   ├── _layout.tsx               # zones sûres, session, pile racine
│   ├── index.tsx                 # aiguillage : sans session → accueil ; rôle, onboarding (modèle : lib/supabase/middleware.ts du Web)
│   ├── (auth)/                   # lot M1 : welcome, login, register (choix), register/company, register/reseller, forgot-password, onboarding
│   ├── company/                  # garde de rôle Société
│   │   ├── (tabs)/               # index (Tableau de bord, lot M4), productions (lot M6.2), campaigns (lot M6.3), orders (Commandes reçues, lot M4 ; filtre de campagne présélectionnable, lot M6.3), more (« Plus »)
│   │   ├── orders/[id], orders/delivery   # lot M4 : fiche d'une commande reçue ; recherche et confirmation de livraison
│   │   ├── demands, demands/[id], demands/propose/[id]   # lot M6.1 : demandes du marché et analyse territoriale, fiche d'une demande, proposition
│   │   ├── notifications, profile, profile/edit   # lot M6.1 : notifications de la Société, profil, modification du profil
│   │   ├── products, products/add, products/edit/[id]   # lot M6.2 : catalogue produits (ouvert depuis « Plus »), ajout en deux étapes, modification
│   │   ├── productions/[id], productions/new, productions/edit/[id]   # lot M6.2 : fiche d'une production, déclaration, modification
│   │   └── campaigns/[id], campaigns/new, campaigns/edit/[id], campaigns/reopen/[id], campaigns/dates/[id]   # lot M6.3 : fiche, assistant de création, modification, réouverture, report des dates d'une destination
│   └── reseller/                 # garde de rôle Revendeur
│       ├── (tabs)/               # index (Tableau de bord), campaigns, demands, orders, more (« Plus »)
│       ├── productions/[id], companies/[id], campaigns/[id]   # lot M3 : fiches production, société, campagne
│       ├── orders/[id], orders/new/[campaignId], orders/pickup/[id]   # lot M3 : détail et suivi, formulaire de commande, QR de retrait
│       ├── profile, profile/edit, profile/territory   # lot M3.1 : profil Revendeur, modification du profil, territoire principal
│       ├── demands/[id], demands/new, demands/edit/[id]   # lot M5 : fiche d'une demande, exprimer et modifier une demande générale
│       ├── demands/proposals/[id], demands/accept/[demandId]/[responseId]   # lot M5 : propositions reçues, commande depuis une proposition
│       ├── demands/production/[productionId]   # lot M5 : demande sur une production
│       └── notifications             # lot M5 : notifications du revendeur
├── src/
│   ├── domain/                   # types (auth.ts, access.ts, geography.ts ; reseller.ts : types et règles d'affichage de l'espace Revendeur ; dashboard.ts et profile.ts, lot M3.1 : bannières, catégories, accès aux campagnes, profil ; companyOrders.ts, companyDashboard.ts et financials.ts, lot M4 : commandes reçues et livraison, tableau de bord Société, statistiques financières ; demands.ts et notifications.ts, lot M5 : demandes, propositions, notifications ; marketDemands.ts, companyNotifications.ts et companyProfile.ts, lot M6.1 : demandes du marché, notifications et profil de la Société ; companyCatalog.ts et companyProductions.ts, lot M6.2 : catalogue produits, productions, verrous et cycle de vie ; companyCampaigns.ts, lot M6.3 : statut effectif, actions par statut, assistant, réouverture et report des dates) ; status.ts : statuts et libellés des badges du Web ; validation/access.ts, validation/order.ts, validation/profile.ts, validation/demand.ts (lot M5), validation/proposal.ts et validation/companyProfile.ts (lot M6.1) : contrôles de saisie du Web
│   ├── services/
│   │   ├── contracts/            # Result, ServiceError, AuthService, OnboardingService, GeographyService ; reseller.ts (lot M3) : FeedService, CompanyService, CampaignService, OrderService ; profile.ts (lot M3.1) : ProfileService ; company.ts (lot M4) : CompanyOrderService, CompanyDashboardService ; demands.ts et notifications.ts (lot M5) : DemandService, NotificationService ; marketDemands.ts (lot M6.1) : MarketDemandService ; companyProductions.ts (lot M6.2) : CompanyProductService, CompanyProductionService ; companyCampaigns.ts (lot M6.3) : CompanyCampaignService
│   │   ├── unconnected/          # implémentation actuelle : « non connecté », sans aucune donnée ni réseau (§5.4)
│   │   ├── supabase/, http/      # plus tard (après la validation de la sécurité Supabase)
│   │   ├── index.ts              # choix de l'implémentation
│   │   └── useServices.ts        # services des écrans : implémentation choisie, ou aperçu de démonstration de l'espace choisi en développement (ADR-077, ADR-081)
│   ├── session/                  # SessionProvider (état : chargement, prêt, panne) ; useSignOut.ts (lot M3.1) : déconnexion confirmée, commune au menu « Plus » et au profil
│   ├── navigation/               # rubriques et icônes du Web, garde d'espace, menu « Plus », options des onglets, transitions entre écrans (transitions.ts), adresses des espaces Revendeur (resellerRoutes.ts) et Société (companyRoutes.ts, lot M4)
│   ├── hooks/                    # useReducedMotion, useAnimatedToggle, useResource (lecture et actualisation) ; reseller.ts (lot M3) : lectures de l'espace Revendeur, flux paginé, recherche différée, bannières et nombre de campagnes ouvertes (lot M3.1) ; profile.ts (lot M3.1) : profil et provinces ; company.ts (lot M4) : tableau de bord, commandes reçues, fiche ; demandes du marché, fiche d'une demande et profil de la Société (lot M6.1) ; catalogue, référentiel, productions, fiche et produits proposables (lot M6.2) ; campagnes, fiche, contextes de création et de modification (lot M6.3) ; demands.ts (lot M5) : demandes, listes du formulaire, notifications (communes aux deux espaces)
│   ├── haptics/                  # retours haptiques (ADR-075) : core.ts (correspondance et règles, testé), index.ts (seul import d'expo-haptics)
│   ├── components/ui/            # AppText, Button, PressableScale, FadeIn, TextField, SearchField, SelectField, ChoiceList, BackLink, Card, InfoRow, BottomSheet, FilterSheet, ActiveFilters, DataList, Skeleton, StatusNotice, EmptyState, Screen, BrandLogo, SectionInPreparation ; CheckboxField et GradientFill (lot M3.1)
│   ├── components/access/        # lot M1 : cartes Société / Revendeur, formulaires d'inscription et d'onboarding, territoire, encadrés
│   ├── components/business/      # StatusBadge (lot M2)
│   ├── components/reseller/      # lot M3 : cartes production, campagne, commande ; image, société, pastille, section, suivi de commande, états d'une fiche ; lot M3.1 : carrousel de bannières, catégories, accès aux campagnes, avatar du profil ; lot M5 : carte de demande, carte de proposition, formulaire de demande générale
│   ├── components/company/       # lot M4 : carte de commande reçue, onglets en pastilles, feuilles de statut et d'annulation, changement de statut (useStatusUpdate), blocs du tableau de bord (bandeau et alertes, premiers pas, actions à traiter, vue d'ensemble, statistiques financières) ; lot M6.1 : carte d'une demande du marché, légende des onglets en pastilles ; lot M6.2 : cartes d'un produit et d'une production, formulaire de production (ProductionFormView) ; lot M6.3 : carte d'une campagne, assistant en cinq étapes (CampaignWizard)
│   ├── preview/                  # lot M3, mode développement seulement (ADR-077) : interrupteur, bandeau, données et services de démonstration (bannières et profil ajoutés au lot M3.1 ; demandes, propositions et notifications au lot M5 ; espace Société au lot M6.1, ADR-081 : l'interrupteur retient l'espace choisi ; catalogue, productions et campagnes aux lots M6.2 et M6.3, ADR-082)
│   ├── theme/                    # colors.ts (forest, earth, gris, couleurs des statuts), tokens.ts (espacements, rayons, tailles, animations)
│   ├── lib/                      # format.ts (montants, quantités, unités et dates fr-FR du Web), resource.ts (états d'une lecture), season.ts (période saisonnière du Web), imageUrl.ts (adresses Cloudinary optimisées comme le Web, lot M3.1)
│   └── types/                    # assets.d.ts (import des images SVG, PNG et JPG)
├── tests/                        # tests Node (node --test) : contrôles de saisie, arborescence des routes, formats, statuts, états de lecture, règles d'animation, retours haptiques, règles d'affichage Revendeur, saisie de commande, saisons, aperçu de démonstration, tableau de bord et profil (lot M3.1) ; commandes reçues et livraison, statistiques financières, tableau de bord Société (lot M4, parité avec orderRules.ts et realizedSales.ts du Web) ; demandes, saisie des demandes et notifications (lot M5, textes et messages comparés aux fichiers du Web) ; demandes du marché, proposition, notifications et profil de la Société (lot M6.1, parité avec unitSeries.ts du Web) ; catalogue, productions et campagnes (lots M6.2 et M6.3, parité avec productionRules.ts, seasonalMonths.ts, campaignStatus.ts et campaignReopenRules.ts du Web) ; helpers/aliases.mjs (lots M6.2 et M6.3) : résolution de l'alias `@/` et des imports sans extension, pour charger les modules de `src/domain/` sous Node
├── assets/                       # icônes du gabarit Expo ; brand/ : copies exactes des logos SVG de public/brand ; preview/ (lot M3.1) : trois visuels de la page d'accueil du Web recadrés, employés par l'aperçu de démonstration seulement
├── app.json, package.json, package-lock.json, tsconfig.json
├── .npmrc                        # engine-strict=true : refuse Node 25
└── .gitignore                    # repris du gabarit Expo (node_modules/, .expo/, dist/, /android, /ios, .env*.local…)
```
* Espaces en dossiers `company/` et `reseller/` plutôt qu'en groupes `(company)` et `(reseller)` : un groupe entre parenthèses n'ajoute pas de segment d'adresse, et les deux espaces ont des écrans de même nom (`index`, `campaigns`, `orders`). Les adresses suivent celles du Web (`/dashboard/company`, `/dashboard/reseller`).
* Configuration en `app.json` (statique) : aucune variable d'environnement n'est encore nécessaire. Passage à `app.config.ts` au moment des données réelles (§5.8).

### 5.3 Couche de services
* Les écrans n'importent que des hooks et des types ; jamais une implémentation directement.
* Contrat commun, aligné sur le format proposé pour `/api/mobile/v1` :
```ts
export type ServiceError = { code: string; message: string };
export type Result<T> = { ok: true; data: T } | { ok: false; error: ServiceError };

export interface OrderService {
  listResellerOrders(filter: ResellerOrderFilter): Promise<Result<Page<ResellerOrder>>>;
  createOrder(input: CreateOrderInput): Promise<Result<{ orderId: string; orderNumber: string }>>;
  cancelOrder(orderId: string, reason?: string): Promise<Result<void>>;
}
```
* Services prévus : `AuthService`, `ProfileService`, `GeographyService`, `FeedService`, `CatalogService`, `ProductionService`, `CampaignService`, `DemandService`, `OrderService`, `NotificationService`, `MediaService`, `DashboardService`.
* `services/index.ts` choisit l'implémentation. Seule `unconnected` existe tant que les données réelles ne sont pas autorisées.
* Contrats en place après le lot M1 : `AuthService` (`getSession`, `signInWithPassword`, `signUp`, `requestPasswordReset`, `signOut`), `OnboardingService` (`getContext`, `complete`), `GeographyService` (`listCountries`, `listProvinces`, `listCities`).
* Contrats ajoutés au lot M3 (`contracts/reseller.ts`) : `FeedService` (`listProductions`, `getFilterOptions`, `getProduction`), `CompanyService` (`getProfile`, `listProductions`), `CampaignService` (`listForReseller`, `getForReseller`, `getOrderContext`), `OrderService` (`listMine`, `getMine`, `getPickupPass`, `create`, `cancel`). L'implémentation `unconnected` répond `NOT_CONNECTED` à chacun. Les écrans obtiennent les services par `useServices()` (`src/services/useServices.ts`). Une fois branchés, `create` passera par la fonction `create_order_with_reservation` et `cancel` par `cancel_order_and_release_reservation`, comme le Web ; l'éligibilité, le disponible, la destination assignée et la possibilité d'annuler resteront calculés par le serveur.
* Ajouts du lot M3.1 : `FeedService.listBanners` (bannières actives de `feed_banners`, dans l'ordre de l'administration) et `CampaignService.countOpen` (nombre de campagnes ouvertes, comme la bannière de repli du Web) ; nouveau contrat `ProfileService` (`contracts/profile.ts`) : `getResellerProfile`, `updateResellerGeneral` (nom complet, dénomination, typologie, téléphone ; l'e-mail n'est pas modifiable), `updateResellerLocation` (province, ville, adresse habituelle). `unconnected` répond `NOT_CONNECTED` à chacun. Une fois branchés, les modifications suivront `updateResellerGeneralProfileAction` et `updateResellerLocationAction` du Web (RLS : le revendeur ne modifie que sa propre fiche) ; les compteurs du profil resteront `null` si leur lecture échoue (« Indisponible », jamais un faux zéro).
* Ajouts du lot M4 (`contracts/company.ts`) : `CompanyOrderService` (`listReceived`, `getReceived`, `updateStatus`, `cancel`, `lookupForDelivery`, `confirmDelivery`) et `CompanyDashboardService` (`getDashboard`). `unconnected` répond `NOT_CONNECTED` à chacun. Une fois branchés (voie A, guide §2.3 S-06) : `updateStatus` par `update_order_status` (vers l'avant seulement, BR-ORD-05-bis), `cancel` par `cancel_order_and_release_reservation` avec le motif du Web « Annulation demandée par l'exploitation agricole » (`pending` ou `confirmed`, BR-ORD-05-ter), `lookupForDelivery` par `lookup_order_for_delivery` (réponse neutre BR-ORD-08, jamais de jeton de QR renvoyé, BR-ORD-07), `confirmDelivery` par `confirm_order_delivery` (`ready` seulement, une seule fois, BR-ORD-09 et 10) ; codes attendus : `NOT_FOUND` pour une commande introuvable ou d'une autre société, `CONFLICT` pour une livraison déjà confirmée. `getDashboard` (voie C/D, lecture calculée à créer) renvoie les agrégats de la société connectée **bloc par bloc** (`DashboardBlock` : données ou indisponible) : nombre de produits, productions, campagnes (dont les campagnes actives et leurs dates limites pour les alertes), demandes, commandes (dont le nombre en attente), trois demandes sans réponse et trois commandes à traiter au plus, commandes réduites aux champs financiers (comme `getCompanyOrdersForFinancials`). Les statistiques par période sont calculées sur le téléphone par `domain/financials.ts`, copie testée de `realizedSales.ts` du Web.
* Ajouts du lot M5 : `DemandService` (`contracts/demands.ts` : `listMine`, `getMine`, `getFormOptions`, `createGeneral`, `update`, `createOnProduction`, `cancel`), `NotificationService` (`contracts/notifications.ts` : `listMine`, `markRead`, `markAllRead`) et `OrderService.createFromProposal`. `unconnected` répond `NOT_CONNECTED` à chacun. Une fois branchés (guide §2.4 R-06 et R-08) : création des demandes en voie C (route `/api/mobile/v1`, notification des sociétés par le serveur), modification et retrait en voie B (table `demands` sous RLS), `createFromProposal` en voie A par `create_order_from_demand_response`, avec le prix affiché renvoyé (`expectedUnitPrice`) : le serveur refuse la commande si le prix a changé, crée la commande et réserve le stock ; notifications en voie A (table `notifications` sous RLS, écrites par le serveur seulement). `getFormOptions` rend chaque liste (catalogue, pays, provinces, sociétés) à `null` si sa lecture échoue, jamais une liste vide inventée. Les messages du serveur sont affichés tels quels.
* Ajouts du lot M6.1 : `MarketDemandService` (`contracts/marketDemands.ts` : `getOverview`, `getDemand`, `refuse`, `propose`) et `ProfileService.getCompanyProfile` / `updateCompanyProfile`. Les notifications de la Société passent par le `NotificationService` du lot M5 (même table, lue et marquée par son destinataire) : aucun contrat ajouté. `unconnected` répond `NOT_CONNECTED` à chacun. `getOverview` suit la page du Web : les demandes (générales, ou ciblant la société, avec la réponse déjà enregistrée par la société) sont la lecture principale ; l'analyse territoriale (vue `v_market_demands_aggregated`), le catalogue, les provinces et les productions (`growing`, `harvested`) valent chacun `null` si leur lecture échoue (Lot 2C du Web), jamais une liste vide. `getDemand` renvoie la demande, le revendeur (dénomination, typologie, ville), les productions et `proposalUnavailable` (réponse existante non vérifiable : proposition bloquée, comme le Web). Une fois branchés (guide §2.3 S-04 et S-08) : `refuse` en voie B (`refuseDemandAction`), `propose` en voie C (`createDemandProposalAction` : contrôles du serveur, notification du revendeur), `updateCompanyProfile` selon `updateCompanyProfileAction` (raison sociale, présentation, téléphone, e-mail, ville, adresse ; droits vérifiés par le serveur, SEC-15), voie à arbitrer au branchement ; logo et mot de passe restent en voie C, hors lot. Les compteurs du profil (productions, campagnes, commandes) valent `null` si leur lecture échoue (« Indisponible », Lot 7 du Web).
* Ajouts des lots M6.2 et M6.3 (`contracts/companyProductions.ts`, `contracts/companyCampaigns.ts`) : `CompanyProductService` (`listMine`, `getCatalog`, `associate`, `createCustom`, `update`, `setActive`, `remove`), `CompanyProductionService` (`listMine`, `getMine`, `listProductOptions`, `create`, `update`, `setStatus`, `setVisibility`, `archive`, `remove`) et `CompanyCampaignService` (`listMine`, `getMine`, `getFormContext`, `getEditContext`, `create`, `update`, `setStatus`, `reopen`, `postponeDestination`, `publicLink`). Chaque écriture renvoie le message du serveur (`ServerMessage`), affiché tel quel ; une création renvoie aussi l'identifiant créé. `unconnected` répond `NOT_CONNECTED` à chacun. Une fois branchés (guide §2.3 S-02, S-03, S-05) : catalogue — lectures sous RLS (notes internes exclues tant que la migration 035 n'est pas appliquée), association, produit personnalisé (`create_custom_product_and_associate`) et modification en voie C, archivage, réactivation et retrait en voie B (le serveur refuse le retrait si des productions y sont rattachées) ; productions — lectures sous RLS et analyse des demandes (`getProductionDemandsAnalysis`), création et modification en voie C (photo), statut, visibilité et archivage en voie B (verrous du déclencheur `guard_production_commitments`, migration 032), suppression en voie C ; campagnes — lectures sous RLS et disponibilité par `get_productions_campaign_availability`, création en voie C (non atomique côté Web, notification des revendeurs), modification par `update_campaign_with_destinations` (A), statut en voie C (notification à l'ouverture), réouverture par `reopen_campaign` (A) puis notification, report des dates par `update_destination_arrival_date` (A). Les listes secondaires (produits proposables, provinces, demandes observées, analyse d'une production) valent `null` si leur lecture échoue, jamais une liste vide. Le statut **affiché** d'une campagne est calculé sur le téléphone (`effectiveCampaignStatus`, copie testée de `campaignStatus.ts`) à partir du statut enregistré et des dates, comme le Web ; les actions proposées suivent le statut **enregistré**, comme le Web ; le serveur refait tous les contrôles (production récoltée, volume disponible, destinations liées à des commandes, dates).

### 5.4 Aucune donnée fictive (D-M3 refusée, Règle 2)
1. Aucun compte, société, production, campagne, demande, commande, notification, stock ni chiffre fictif dans le code, y compris pour « remplir » un écran.
2. L'implémentation `unconnected` ne contient aucune donnée : chaque appel renvoie l'erreur `NOT_CONNECTED` (« Les données Radiza ne sont pas encore connectées à l'application mobile »). Elle ne fait aucun accès réseau.
3. Les écrans affichent alors un état « non connecté » explicite, jamais une liste vide ni un zéro (ADR-049, ADR-054).
4. Squelettes, états vides, états de panne et formulaires sont construits comme composants. Leur contenu réel viendra des services réels.
5. Les textes d'interface (libellés, titres, messages d'état vide) ne sont pas des données : ils reprennent le vocabulaire du Web (ADR-055, ADR-056).
6. **Exception de développement (ADR-077), conservée à la demande du porteur du projet le 2026-11-25 (lot M3.1)** : aperçu de démonstration de l'espace Revendeur, présent seulement en mode développement (`__DEV__`), pour essayer les écrans du lot M3 dans Expo Go sans session. Données réunies dans `src/preview/demoData.ts`, chaque nom, titre et numéro marqué « démonstration » ou `DEMO-` ; bandeau « Aperçu de démonstration » sur chaque écran ; aucune session, aucun réseau, aucune écriture (commander et annuler sont refusés avec un avis). Hors aperçu, rien ne change : `NOT_CONNECTED` (§7.7). Lot M3.1 : bannières titrées « Bannière de démonstration — … » (visuels du Web recadrés dans `mobile/assets/preview/`, chargés par `demoData.ts` seul, donc absents d'une version de production) et profil « Titulaire de démonstration » / « Établissement de démonstration » (e-mail en `.invalid`) ; les modifications du profil sont refusées avec un avis (§7.8). Lot M5 : cinq demandes de démonstration (une par statut ; propositions en attente en USD et en CDF, refusée, commandée), six notifications de démonstration (titres marqués « démonstration », dates relatives, adresses du Web telles que le serveur les écrit) et listes du formulaire (catalogue des produits des productions de démonstration, pays, provinces, sociétés de démonstration) ; publier, modifier, retirer une demande, commander depuis une proposition et marquer une notification comme lue sont refusés avec un avis (§7.10). Le compteur de demandes du profil reste « Indisponible » dans l'aperçu.
7. **Espace Société** : au lot M4, aucune donnée de démonstration ; l'aperçu de l'ADR-077 n'ouvrait que l'espace Revendeur, et les écrans M4 n'étaient pas visibles sur téléphone sans session (§7.9). **Lot M6.1 (ADR-081, accord du porteur du projet le 2026-11-27, modifie l'ADR-079)** : l'aperçu s'étend à l'espace Société, par un second bouton de l'accueil « Aperçu de l'espace Société (démonstration) ». Mêmes garde-fous que l'ADR-077 : mode développement seulement, aucune session, aucun réseau, aucune écriture ; l'interrupteur retient l'espace choisi et la garde n'ouvre que celui-là (jamais l'autre espace) ; chaque espace n'expose que ses propres lectures. Données de l'aperçu Société, toutes marquées « démonstration » : « Société de démonstration A » ; commandes reçues = commandes de démonstration du Revendeur vues côté Société (`DEMO-…`) ; tableau de bord ; trois productions ; quatre demandes du marché (dont une ciblée, une avec proposition en attente, une refusée) et leur analyse territoriale ; six notifications ; profil (e-mail en `.invalid`, téléphone et e-mail de la société absents pour montrer les replis, compteur des campagnes « Indisponible »). Changer un statut, annuler, confirmer une livraison, refuser une demande, proposer, modifier le profil et marquer comme lu sont refusés avec un avis. Les écrans M4 affichent désormais le bandeau et s'essaient dans Expo Go (§7.11). Vérifié par `tests/preview.test.mjs`.
8. **Lots M6.2 et M6.3 (ADR-082)** : l'aperçu Société s'étend au catalogue, aux productions et aux campagnes de « Société de démonstration A », avec les mêmes garde-fous. Données, toutes marquées « démonstration » : référentiel national repris des produits de démonstration ; trois produits de la société (maïs blanc et haricot rouge du référentiel, actifs ; « Arachide rouge de démonstration », produit privé archivé) ; trois productions détaillées (maïs blanc récolté, public, porteur des campagnes ; maïs blanc en culture ; haricot rouge en culture, privé) avec l'analyse des demandes ; trois campagnes de la production récoltée (ouverte, celle des commandes de démonstration ; brouillon ; clôturée) et les contextes de création et de modification. Les chiffres sont écrits tels quels, mais cohérents entre eux : nombre de productions et volume par produit, campagnes et volume engagé par production, réservé et disponible par campagne (= commandes de démonstration non annulées), totaux du tableau de bord (corrigés au passage : 15,5 t réservées et 14,5 t disponibles, comme les commandes). Toute écriture est refusée avec un avis : ajouter, modifier, archiver, réactiver, retirer un produit ; créer, modifier, changer le statut ou la visibilité, archiver, supprimer une production ; créer, modifier, ouvrir, suspendre, clôturer, annuler, rouvrir une campagne, reporter une date ; le partage refuse aussi de produire un lien (une campagne de démonstration n'a pas de page publique). Aucune donnée n'est créée dans Supabase. Vérifié par `tests/preview.test.mjs`.

### 5.5 Navigation et expérience
* Onglets en bas (4 + « Plus »), écrans de détail empilés, filtres en feuille basse, assistant plein écran pour les formulaires longs, bouton principal fixé en bas.
* Squelettes au premier chargement, tirer pour actualiser, listes continues, retours visuels (message bref et retour haptique) après chaque action, confirmation avant toute action destructive, protection des saisies non enregistrées (bouton retour Android compris).
* Formulaires : clavier adapté (numérique, e-mail, téléphone), champ suivant à la validation, erreurs sous le champ, saisie conservée après une erreur.
* Animations et micro-interactions : langage unique défini au lot M2 (§7.6, ADR-074). Retours haptiques : `expo-haptics` (ADR-075), appelé uniquement par `src/haptics`, réservé aux résultats d'action et aux changements de sélection (§7.6).

### 5.6 Identité visuelle (reprise du Web)
* Couleurs `forest` et `earth` de `tailwind.config.ts:87-112` (50 à 950) ; police système (`fontFamily.display` = police courante, décision du 2026-11-15).
* Animations : courbe `cubic-bezier(0.16, 1, 0.3, 1)`, entrées de 150 à 200 ms, fenêtres 320 ms, tiroirs 360 ms (ADR-057) ; réduction des animations respectée.
* Cibles tactiles d'au moins 44 px (ADR-063 D9), 48 dp recommandés sur Android.
* Logos `public/brand/radiza-horizontal.svg` et `radiza-compact.svg`, sans modification de couleurs ni de proportions (`PROJECT_CONTEXT.md` §10).
* Vocabulaire des menus et des écrans : ADR-055, ADR-056, ADR-064. Nombres en `fr-FR` ; CDF et USD jamais additionnés.

### 5.7 Dépendances (D-M6 approuvée sous contrôle le 2026-11-20)
Installées le 2026-11-20 (✅ `mobile/package.json`). Les versions des modules natifs sont celles de la liste officielle du SDK 58 (`expo/bundledNativeModules.json`), choisies par `npx expo install` :

| Paquet | Version | Raison |
| :--- | :--- | :--- |
| `expo` | ~58.0.26 | SDK retenu |
| `react`, `react-dom` | 19.3.0, 19.3.0 | Versions du SDK 58. `react-dom` est fixé explicitement : `expo-router` le demande (onglets de sa version Web) et, sans cela, npm prenait 19.3.1, incompatible avec `react` 19.3.0 (`npm ci` refusé) |
| `react-native` | 0.88.1 | SDK 58 |
| `expo-router` | ~58.0.32 | Navigation par fichiers |
| `react-native-screens`, `react-native-safe-area-context`, `expo-linking`, `expo-constants`, `@expo/metro-runtime`, `@expo/log-box` | ~4.30.1, ~5.11.1, ~58.0.17, ~58.0.16, ~58.0.17, ^58.0.15 | Dépendances obligatoires d'`expo-router` 58 |
| `expo-status-bar` | ~58.0.5 | Gabarit Expo |
| `expo-image` | ~58.0.18 | Logos SVG du Web ; photos et logos plus tard |
| `react-native-svg`, `lucide-react-native` | 15.16.0, ^1.76.0 | Icônes de la même famille que `lucide-react` du Web |
| `typescript`, `@types/react` (dév.) | ~6.0.3, ~19.3.0 | Gabarit Expo |
| `expo-haptics` | ~58.0.8 (58.0.8 installé) | Retours haptiques ; ajouté le 2026-11-23 avec l'accord du porteur du projet (ADR-075), par `npx expo install` |

Non installées tant qu'aucun écran n'en a besoin (pas d'installation superflue) : `react-native-reanimated`, `react-native-gesture-handler` (animations avancées, feuilles basses), `@tanstack/react-query` (cache des lectures). Les animations utilisent l'API `Animated` de React Native (lot M2, ADR-074). `expo-haptics`, d'abord laissé de côté, a été installé le 2026-11-23 (ADR-075).

Plus tard, avec les données réelles : `@supabase/supabase-js`, `expo-secure-store`, `expo-image-picker`, `expo-image-manipulator`, `expo-camera`, `react-native-qrcode-svg` ❓, `expo-web-browser`, `expo-notifications`.

Proposées au lot M3, **non installées** (accord du porteur du projet requis, D-M6) : rendu du QR code de retrait (`react-native-qrcode-svg`, ou `qrcode` dessiné avec `react-native-svg`, déjà installé), `expo-clipboard` (copie du numéro de commande, comme le Web), `expo-brightness` (luminosité pendant la présentation du QR, §2.4). Sans elles : emplacement du QR signalé, numéro en grand, sélectionnable par appui long.

Lot M3.1 : **aucune dépendance ajoutée**. Dégradés dessinés avec `react-native-svg` (déjà installé, pas d'`expo-linear-gradient`) ; carrousel avec `Animated.ScrollView` (pilote natif). `expo-clipboard` servirait aussi à copier l'identifiant du compte (sélectionnable par appui long en attendant) ; `expo-image-picker` (déjà prévu « plus tard ») servira au changement de la photo de profil.

Lot M4 : **aucune dépendance ajoutée**. Le scan du QR de retrait par la caméra (guide §2.3 S-06 : « scan par la caméra native ») demande `expo-camera` (lecture des codes-barres intégrée, version du SDK 58 à installer par `npx expo install expo-camera`, permission caméra à déclarer dans `app.json`) : **proposé, non installé**, accord du porteur du projet requis (D-M6). En attendant, la recherche se fait par le numéro de commande saisi ; le bouton « Scanner un QR » est affiché désactivé avec une explication.

Lot M5 : **aucune dépendance ajoutée**. Les dates des demandes (période souhaitée) se saisissent au clavier au format JJ/MM/AAAA, contrôlées et envoyées au format AAAA-MM-JJ du Web. Un calendrier natif demanderait `@react-native-community/datetimepicker` (version du SDK 58 par `npx expo install`) : **proposé, non installé**, accord du porteur du projet requis (D-M6) ; il servirait aussi à la période « Personnalisé » du lot M4.1.

Lot M6.1 : **aucune dépendance ajoutée**. Le logo de la société (envoi d'une image, voie C) demandera `expo-image-picker` (déjà prévu « plus tard ») : non installé, logo laissé sur le Web et signalé sans bouton factice. « Copier l'identifiant » du Web demanderait `expo-clipboard` (déjà proposé au lot M3) : identifiant public et identifiant du compte sélectionnables par appui long en attendant.

Lots M6.2 et M6.3 : **aucune dépendance ajoutée**. Photos d'un produit et d'une production : `expo-image-picker` (et la compression, `expo-image-manipulator`, déjà prévus « plus tard ») ; non installés, photos laissées sur le Web, signalées sans bouton factice (une photo existante est conservée lors d'une modification). Dates des campagnes (ouverture, clôture, arrivée, date limite, réouverture, report) saisies au clavier au format JJ/MM/AAAA, comme au lot M5 (calendrier natif toujours proposé, non installé). Partage du lien public d'une campagne : feuille de partage du système par `Share` de React Native (aucune dépendance) ; « Copier le lien » du Web demanderait `expo-clipboard` (déjà proposé au lot M3).

### 5.8 Configuration
* Variables publiques seulement (`EXPO_PUBLIC_*`) ; Expo ne lit pas les variables de Vercel. Plus tard : `EXPO_PUBLIC_SUPABASE_URL`, `EXPO_PUBLIC_SUPABASE_ANON_KEY`, `EXPO_PUBLIC_API_BASE_URL`, par profil (développement, prévisualisation, production). Projet unique pendant l'intégration (D-06 a, ADR-085), tant qu'il ne contient ni utilisateur réel ni donnée métier réelle ; environnement d'essai durable décidé avant la mise en service (D-06 b) ; aucune valeur de configuration avant G2 (correction D-28, ADR-087).
* **Arbitré (D-06 a, ADR-085 ; texte corrigé par D-28, ADR-087)** — historique : la règle écrite le 2026-11-20 contredisait l'ADR-076 (2026-11-24 : projet Supabase unique, données d'essai seulement, mobile branché dessus après les corrections de sécurité). Recommandation de la feuille de route (§12, décision D-06) : projet unique pendant l'intégration, sous conditions, et seulement tant qu'il ne contient ni utilisateur réel ni donnée métier réelle. Dès le premier utilisateur réel ou la première donnée métier réelle, plus aucun essai mobile qui écrit en base n'est mené dans ce projet partagé ; l'environnement d'essai durable est décidé avant la mise en service (feuille de route §12.3, point 3). Aucune valeur de configuration n'est fournie au mobile avant la porte G2.

---

## 6. ENVIRONNEMENT DE DÉVELOPPEMENT (vérifications du 2026-11-19, lecture seule)

| Vérification | Constat | Conséquence |
| :--- | :--- | :--- |
| Node.js | v25.2.1 ✅ | ❌ hors des plages de `expo@58.0.26` et `react-native@0.88.1` (registre npm public, 2026-11-19). D-M1. |
| npm | 11.6.2 ✅ | — |
| Cache npm | sur C: ✅ | D-M5. |
| Paquets globaux | préfixe `D:\npm-global`, seul `@anthropic-ai/claude-code` ✅ | Ni `expo` ni `eas-cli` installés (normal : `npx expo`). |
| Disque C: | 2,3 Go libres sur 62 (97 %) ✅ | Risque déjà connu (fichier d'échange). |
| Disque D: | 18 Go libres ✅ | Suffisant pour `mobile/node_modules` (🔎 0,5 Go environ). |
| Disque M: | 459 Go libres ✅ | Possible pour Node portable et cache npm. |
| Mémoire | 3,9 Go ; 0,55 Go libres ; 1,6 Go de mémoire engagée libre ✅ | Metro possible mais serré 🔎 ; émulateur Android non viable 🔎. |
| SDK Android | `D:\Android\Sdk` : build-tools 35 et 36, plateformes 35 et 36, image système android-36 (Play Store, x86_64), émulateur, NDK, AVD `Medium_Phone_API_36` ; `adb` présent ✅ | Builds natifs locaux non prévus (mémoire). |
| JDK | 17.0.19, `JAVA_HOME` défini ✅ | Utile seulement pour un build natif local. |
| Chemins longs | `LongPathsEnabled = 1` ✅ | — |
| Chemin du projet | contient une espace et « é » ✅ | ❓ risque pour un build natif local (Gradle, CMake) ; sans effet attendu pour Expo Go et les builds EAS dans le nuage. |
| Dossier `mobile/` | absent ✅ | — |
| Ports 3000 et 8081 | libres ✅ | — |
| `tsconfig.json` racine | `include` `**/*.ts`, `**/*.tsx` ; `exclude` `node_modules` ✅ | D-M2. |
| `.gitignore` racine | `/node_modules` (racine seulement), `.env*.local` partout ✅ | Le `.gitignore` propre à `mobile/` couvrira `node_modules` et `.expo`. |
| Tailwind | `content` limité à `src/` ✅ | Aucun effet. |
| Version d'Expo | `expo@58.0.26` (latest), `expo-router@58.0.32`, `create-expo-app@5.0.0` ✅ (registre npm) | Expo Go doit correspondre au SDK 58 ❓. |
| Téléphone Android avec Expo Go | ❓ | D-M7. |
| Pare-feu Windows (port 8081) | ❓ | D-M7 ; sinon mode tunnel (service externe). |

### 6.1 Node.js 24 portable et cache npm (D-M1, D-M5 — ✅ 2026-11-20)
* `D:\radiza-mobile-env\node-v24.22.3-win-x64` : Node.js 24.22.3 LTS « Krypton » (mise à jour de sécurité du 2026-11-10), npm 11.19.1. Archive officielle `node-v24.22.3-win-x64.zip` contrôlée contre `SHASUMS256.txt` (sha256 `e612af99…c5f7d9f`, conforme).
* Le Node.js global du Web (v25.2.1, `C:\Program Files\nodejs`) n'est pas modifié ; le PATH système non plus.
* Activation, valable pour la fenêtre en cours seulement :
  - PowerShell : `. D:\radiza-mobile-env\Activer-RadizaMobile.ps1` (Node 24 en tête du PATH, cache npm et dossier temporaire sur D:, télémétrie Expo coupée, déplacement dans `mobile\`) ;
  - Git Bash : `source /d/radiza-mobile-env/env-mobile.sh`.
* Cache npm : `D:\radiza-mobile-env\npm-cache` ; `TEMP` et `TMP` : `D:\radiza-mobile-env\tmp` (Metro y place son cache). La configuration npm globale n'est pas modifiée.
* `mobile/.npmrc` contient `engine-strict=true` : une installation lancée par erreur avec Node 25 est refusée.
* Toujours vérifier que le dossier courant est `mobile/` avant une commande npm : npm remonte sinon au `package.json` du Web.

### 6.2 Exclusion de `mobile/` dans le `tsconfig.json` racine (D-M2 — ✅ 2026-11-20)
* Seule modification du Web : `"exclude": ["node_modules", "mobile"]`. Aucune autre configuration modifiée.
* `exclude` ne retire que des fichiers trouvés par `include` ; un fichier du Web qui importerait `mobile/` serait encore vérifié. Aucun fichier de `src/`, `tests/` ni `scripts/` n'importe `mobile/`.
* Preuves : §7.1 (liste des fichiers vérifiés identique hors fichiers générés par Next.js, typecheck, tests unitaires).

### 6.3 Expo Go et téléphone Android (D-M7)
* SDK 58 ↔ Expo Go Android **58.0.5** (iOS 58.0.7), React Native 0.88.1 : ✅ API publique des versions d'Expo (`exp.host/--/api/v2/versions`, 2026-11-20).
* Expo Go n'ouvre qu'un seul SDK à la fois : le téléphone doit avoir l'Expo Go du SDK 58 (version 58.0.x, visible dans les réglages de l'application). ✅ Version installée sur le téléphone Android de test : **58.0.5**, confirmée par le porteur du projet le 2026-11-23.
* Le téléphone et le poste doivent être sur le même réseau Wi-Fi ; port 8081 à autoriser dans le pare-feu Windows ❓.
* Premier essai sur téléphone le 2026-11-23 : écrans du lot M1 avec Expo Go 58.0.5 (`npx expo start`, sans export ni compilation Android). Écran d'accueil, identité visuelle, navigation et écrans testés conformes selon le porteur du projet ✅.
* Essai du lot M2, confirmé par le porteur du projet le 2026-11-24 : animations, transitions, interactions et retours haptiques conformes sur le téléphone Android de test, avec Expo Go ✅ (§7.6).

---

## 7. ÉTAPES DE DÉVELOPPEMENT

| Étape | Contenu | État |
| :--- | :--- | :--- |
| A | Lecture de la mémoire, cartographie du Web (§2) | ✅ 2026-11-19 |
| B | Vérification de l'environnement (§6) | ✅ 2026-11-19 ; blocages levés par D-M1 et D-M2 le 2026-11-20 |
| 0 | Décisions D-M1 à D-M8 | ✅ 2026-11-20 (ADR-067 ; D-M3 refusée) |
| 1 | Prérequis : Node 24 portable, cache npm hors de C:, exclusion `mobile` du `tsconfig.json` racine, contrôle du typecheck, des tests et du build du Web | ✅ 2026-11-20. Build du Web non exécuté pendant la mission (espace insuffisant sur C:, voir ci-dessous), puis réussi le 2026-11-20 dans une copie vérifiée sur D: (53 routes, BUILD_ID présent, aucune erreur ; changelog `[UXUI-BUILD-OFFICIEL]`) |
| 2 | Socle : projet Expo TypeScript dans `mobile/`, aiguillage, navigation (accès, Société, Revendeur), thème, composants de base, contrats de services, implémentation « non connectée », écran de connexion ; rubriques « en préparation » sans aucune donnée | ✅ 2026-11-20 — vérifié le 2026-11-23 (§7.3), **validé par le porteur du projet le 2026-11-23** ; essayé sur téléphone le 2026-11-23 avec les écrans du lot M1 |
| 2 bis | Écrans prioritaires (§3, priorité 1), sans données fictives, en suivant les parcours du Web | Lots M1 à M4 (§7.4) ; M1 réalisé et validé le 2026-11-23 après essai sur téléphone (§7.5) ; M2 réalisé le 2026-11-23, validé le 2026-11-24 après essai sur téléphone (§7.6) ; M3 réalisé le 2026-11-24, validé le 2026-11-25 après essai sur téléphone (§7.7) ; M3.1 réalisé le 2026-11-25, validé le 2026-11-26 après essais sur téléphone (§7.8) ; M4 réalisé le 2026-11-26, en attente de validation (§7.9) |
| 3 | Écrans restants Revendeur, puis Société (§3, priorité 2) | Lots M5 et M6 (§7.4) ; M5 essayé sur Expo Go le 2026-11-27 (§7.10) ; M6.1 essayé sur Expo Go le 2026-11-28 (§7.11) ; M6.2 et M6.3 réalisés le 2026-11-28, en attente de validation (§7.12 à §7.14) |
| 4 | Bascule vers les données réelles, après la validation de la sécurité Supabase et les décisions du Lot 0 (environnement de test isolé, routes `/api/mobile/v1`, services partagés) | — |
| 5 | Builds de test (EAS), puis publication | — |

### 7.1 Contrôles des étapes 1 et 2 (2026-11-20)
**Web** (Node 25.2.1 du Web, après création de `mobile/`) :
* Liste des fichiers vérifiés par TypeScript (`tsc --noEmit --incremental false --listFilesOnly`) : aucun fichier de `mobile/` ✅. Hors `.next/types/`, 945 fichiers, identiques à la liste relevée avant `mobile/` ✅. Seuls diffèrent des fichiers générés dans `.next/types/` (967 contre 965), régénérés par un `next dev` lancé entre 00:42 et 00:54, sans lien avec le mobile.
* Typecheck (`tsc --noEmit --incremental false`) : 0 erreur ✅ ; `tsconfig.tsbuildinfo` non réécrit.
* Tests unitaires (`npm run test:unit`) : 128/128 ✅.
* Build (`next build`) : ❌ **non exécuté**. C: n'a que 2,1 Go libres, alors que le build en demande 2,5 à 3 Go (fichier d'échange sur C:), et la garde arrête toute commande sous 1 000 Mo. À faire après un redémarrage ou une libération d'espace, dans une copie sur D: pour ne pas laisser un `.next` incomplet. Absence d'effet attendue 🔎 : Next.js ne compile que ce que `src/app` importe (aucun import de `mobile/`) ; sa vérification TypeScript suit le même `tsconfig.json` (liste identique ci-dessus) ; Tailwind ne lit que `src/`.

**Mobile** (Node 24.22.3 portable) :
* `npm install` puis `npx expo install` ; `npx expo install --check` en ligne : « Dependencies are up to date » ✅. `npm ls --all` : aucune dépendance invalide ; seules manquent des dépendances facultatives non utilisées (`react-native-web`, `@expo/ui`, `expo-symbols`, `@testing-library/react-native`, `@types/react-dom`).
* `tsc --noEmit` (TypeScript 6.0.3 du mobile) : 0 erreur sur les 52 fichiers de `app/` et `src/` ✅.
* `npx expo config --type public` : SDK 58.0.0, schéma `radiza`, extensions `expo-router` et `expo-image` ✅.
* `expo export --platform android` (hors ligne, sortie dans `D:\radiza-mobile-env\export-check`) : 3 406 modules, bytecode Hermes de 5,2 Mo, 28 ressources dont les deux logos SVG ✅. Premier essai arrêté par la garde (C: à 665 Mo, Metro lançant plusieurs processus) ; réussi avec `--max-workers 1` (C: jamais sous 2 064 Mo). Sur ce poste, toujours utiliser `--max-workers 1`.
* Recherche dans `app/` et `src/` : aucun accès réseau, aucune donnée fictive, aucun fichier `.env`, aucune variable d'environnement, aucun import du Web ✅.
* ❓ Non vérifié : affichage sur téléphone (Expo Go), rendu des logos SVG par `expo-image` sur Android, lecteur d'écran, animations, clavier.

### 7.2 Incident Git du 2026-11-20 (opérations hors mission)
*Corrigé le 2026-11-20 après une enquête Git en lecture seule autorisée par le porteur du projet. L'hypothèse notée d'abord par l'agent (« `git stash -u` puis `git stash pop` ») était fausse : aucun stash n'a eu lieu.*

**Faits vérifiés** (reflog, objets Git, dates des fichiers) :
* **00:58:04** — commit `c0b4889` « nouveau depot » sur `preparation/deploiement-v1` : 269 fichiers, dont 46 fichiers de `mobile/` (sans `node_modules`).
* **00:59:22** — push vers `origin/preparation/deploiement-v1`. Aucun autre push n'est enregistré ce jour-là dans le dépôt local.
* **01:22:24** — checkout vers `main`. `main` ne contient pas `mobile/`, donc pas non plus `mobile/.gitignore` : sur `main`, `mobile/node_modules` n'est pas ignoré.
* **01:22:30** — `pull origin main` en avance rapide (`473d45b`).
* **Entre 01:22 et 01:35** — indexation de `mobile/node_modules` : un arbre Git orphelin, référencé par aucun commit, contient le contenu de `main` plus les 43 669 fichiers de `mobile/node_modules`. Un second arbre orphelin contient `main` avant le pull (`a8cd7cf`) plus 41 fichiers alors non suivis (`.agents/…`, `skills-lock.json`), aujourd'hui inclus dans `c0b4889` et présents sur le disque.
* **01:35:54** — `reset: moving to HEAD` dans le reflog, `ORIG_HEAD` écrit à la même seconde. Les dossiers de `mobile/node_modules` portent ensuite les heures 01:36:36 à 01:37:02 ; à 02:06, il n'y restait qu'un fichier `*.tsbuildinfo`, ignoré sur `main` et absent de l'arbre indexé.
* **01:48:32 et 01:49:53** — checkout vers la branche de préparation, puis de nouveau vers `main`.
* **02:04:12–13** — retour sur `preparation/deploiement-v1`. Les fichiers qui diffèrent entre les deux branches ont été réécrits par Git en CRLF (`core.autocrlf=true`) : Git les stocke en LF, le disque les a en CRLF (368 fichiers suivis en CRLF et 177 en LF au moment de l'enquête). Le contenu, pour Git, est inchangé.
* Aucun stash (ni `refs/stash`, ni journal de stash, ni commit orphelin) ; aucun rebase dans le reflog.
* Aucune perte de contenu des fichiers suivis identifiée : les arbres orphelins ne contiennent aucune modification non commitée d'un fichier suivi ; le code Web sur le disque a le contenu de `c0b4889` ; les autres écarts sont les modifications faites par l'agent après 02:04.
* Réinstallation de `mobile/node_modules` par l'agent (02:08–02:20) : `npm ci` refusé (conflit de `react-dom`), puis `npm install` avec `react-dom` fixé à 19.3.0. Fichiers de `mobile/` remis en LF par l'agent. Les fichiers du Web et les docs restent en CRLF sur le disque : à décider par le porteur du projet.
* La branche locale et `origin/preparation/deploiement-v1` telle que connue localement pointent toutes deux sur `c0b4889`. L'état actuel de GitHub n'a pas été consulté (aucun accès réseau).
* Pendant l'enquête, `.git/index` a été réécrit à 10:18:47 alors que l'agent n'utilisait que des commandes Git sans écriture (`--no-optional-locks`) ; origine non déterminée.

**Déduction** (non prouvée directement) : le reset de 01:35:54 a vidé `mobile/node_modules`. C'est établi par recoupement (heures des dossiers, seul fichier survivant ignoré sur `main`) ; le mode du reset n'est pas enregistré par Git, il est déduit de son effet (suppression des fichiers indexés absents de HEAD).

**Inconnu** : l'outil ou la commande à l'origine de l'indexation et du reset.

**Précaution** (recommandation) : tant que `mobile/node_modules` existe, éviter sur `main` d'indexer tout le dossier ou de lancer un reset complet, puisque ce dossier n'y est pas ignoré.

### 7.3 Vérification du socle (2026-11-23) et validation
*Vérification réalisée dans une copie isolée (`D:\radiza-mobile-verif\mobile`), sans aucune modification de `mobile/` ; Node.js 24.22.3 portable, Expo hors ligne, Git hors du PATH.*
* Copie identique à l'original : empreintes SHA-256 de 48 797 entrées (43 736 fichiers, dont `node_modules`) ✅.
* Dépendances : les 15 dépendances installées correspondent à `package.json` et à la liste officielle du SDK 58 (`expo/bundledNativeModules.json`) ✅. `npm ls --all` : code 0 ; seules manquent 41 dépendances facultatives (binaires d'autres systèmes, compléments non utilisés comme `react-native-web`, `@expo/ui`, `expo-symbols`). `noxcturnal` (dépendance d'`@expo/metro-config`, dépôt `github.com/expo/noxcturnal`, sans script d'installation) est légitime ✅.
* `tsc --noEmit` : 0 erreur sur les 53 fichiers de `app/` et `src/`, aucun fichier du Web chargé ✅.
* `expo config --type public` : SDK 58.0.0, schéma `radiza`, portrait, thème clair, extensions `expo-router` et `expo-image` ✅.
* `expo install --check` (hors ligne, contre la liste embarquée du SDK) : « Dependencies are up to date » ✅.
* `expo export --platform android --max-workers 1` : 3 406 modules, bytecode Hermes de 5,2 Mo, 28 ressources dont les deux logos, en 256 s ✅. Pendant l'export, l'espace libre de C: est passé de 3,2 à 1,7 Go (fichier d'échange).
* Code : aucun accès réseau, aucune donnée fictive, aucune variable d'environnement, aucun import du Web ; logos identiques à `public/brand` (SHA-256) ; couleurs `forest` et `earth` identiques à `tailwind.config.ts` ✅.
* Projet original inchangé (tailles et dates de tous les fichiers, empreintes des fichiers hors `node_modules`) ✅.
* Constats : `android.package` absent de `app.json` (inutile pour Expo Go et l'export, nécessaire avant un build installable, étape 5) ; sans session réelle, la garde d'espace renvoie à l'accès, donc seuls les écrans d'accès sont visibles sur téléphone.
* **Validation** : socle validé par le porteur du projet le 2026-11-23. Expo Go 58.0.5 confirmé sur le téléphone Android de test (§6.3).

### 7.4 Ordre de développement validé (M1 à M6, 2026-11-23, ADR-072)
| Lot | Contenu | Correspondance |
| :--- | :--- | :--- |
| M1 | Accès : accueil, choix du compte, inscriptions Société et Revendeur, e-mail à confirmer, mot de passe oublié, onboarding Société et Revendeur | §3 Accès, priorité 1 |
| M2 | Composants métier communs : cartes, badges de statut, formats `fr-FR`, feuille de filtres, listes avec actualisation | Préalable de M3 à M6 |
| M3 | Revendeur, priorité 1 : flux, détail production, fiche société, campagnes et détail, passer commande, mes commandes et détail, QR de retrait | §3 Revendeur, priorité 1 |
| M4 | Société, priorité 1 : tableau de bord, commandes reçues et détail, recherche et scan de livraison, confirmation de livraison | §3 Société, priorité 1 |
| M5 | Revendeur, priorité 2 : demandes, propositions, notifications, profil (profil avancé au lot M3.1 à la demande du porteur du projet, §7.8) | §3 Revendeur, priorité 2 |
| M6 | Société, priorité 2 : productions, campagnes, catalogue, demandes du marché, notifications, profil (première partie retenue le 2026-11-27 : M6.1, demandes du marché, notifications et profil, §7.11 ; puis, ensemble le 2026-11-28 : M6.2, catalogue et productions, §7.12, et M6.3, campagnes, §7.13) | §3 Société, priorité 2 |

Conditions fixées par le porteur du projet le 2026-11-23 :
1. Aucune donnée fictive, aucun compte simulé, aucune session artificielle.
2. Les interfaces peuvent être construites visuellement avant le branchement à Supabase ; une fonction non connectée n'est jamais présentée comme opérationnelle.
3. La connexion à Supabase reste reportée jusqu'à une validation distincte de la sécurité.
4. L'identité visuelle de Radiza Web est conservée.
5. Chaque lot est développé et testé avant de passer au suivant.
6. Aucune modification du projet Web, de Supabase, de Vercel ni des déploiements.

Chaque nouvelle dépendance est soumise à l'accord du porteur du projet au moment du lot qui en a besoin (D-M6).

### 7.5 Lot M1 — Accès et onboarding (2026-11-23, ADR-073, validé le 2026-11-23)
Réalisé sans connexion à Supabase, aux conditions de l'ADR-072. Textes repris mot pour mot du Web.

| Écran | Fichier (`mobile/app/(auth)/`) | Source Web | Comportement tant que les données ne sont pas connectées |
| :--- | :--- | :--- | :--- |
| Accueil | `welcome.tsx` | `app/page.tsx` (haut de page) | Navigation vers la connexion et la création de compte ; écran d'ouverture sans session |
| Connexion | `login.tsx` (socle, complété) | `app/login/page.tsx` | Contrôle de saisie ; avis « Connexion indisponible » à l'envoi |
| Choix du compte | `register.tsx` | `app/register/page.tsx` | Cartes Société (forest) et Revendeur (earth) vers les formulaires |
| Inscription Société, Revendeur | `register/company.tsx`, `register/reseller.tsx` | `app/register/*/page.tsx` | Contrôles de saisie ; avis « Inscription indisponible » à l'envoi. « Vérifiez votre boîte mail » n'apparaît qu'après une réponse positive du service |
| Mot de passe oublié | `forgot-password.tsx` | `app/forgot-password/page.tsx` | Contrôles de saisie ; avis « Envoi indisponible ». Le nouveau mot de passe se saisit sur le Web (§2) |
| Onboarding Société, Revendeur | `onboarding.tsx` | `app/onboarding/page.tsx`, `OnboardingForm.tsx` | Sans session réelle : renvoi à la connexion, comme le Web. Avec session : profil lu sur le serveur, type verrouillé en bandeau ou choix entre les deux cartes (BR-AUTH-03), territoire lu en base (avis « Territoire indisponible » sinon) |

* **Composants** : `src/components/access/` (cartes de type de compte, formulaires d'inscription et d'onboarding, territoire, encadrés) ; `SelectField`, `ChoiceList` et `BackLink` dans `components/ui/` ; variantes de bouton `accent` (Revendeur) et `brandOutline` ; teintes `spaceColors` (forest et earth) dans le thème.
* **Logique** : `src/domain/validation/access.ts` reprend les messages et l'ordre des contrôles des actions serveur du Web. L'onboarding ne crée jamais de production (BR-COMP-01 à 03) ; le serveur reste seul juge du type de compte (BR-AUTH-01 à 04).
* **Écarts assumés avec le Web** (ADR-073) : pas de bouton Google ; titre « Bienvenue » fixe, sans les sections et graphiques de la page d'accueil ; type d'activité de distribution en liste de choix visible ; erreurs affichées au-dessus du bouton d'envoi ; liste de villes illisible signalée sous la saisie libre.
* **Tests (2026-11-23)** :
  - `tsc --noEmit` : 0 erreur, dans le projet puis dans la copie de vérification `D:\radiza-mobile-verif\mobile` (sources M1 identiques à l'original ; sources du socle conservées dans `D:\radiza-mobile-verif\socle-2026-11-23`) ;
  - `npm test` (`node --test`) : 14 tests réussis sur 14 (10 sur les contrôles de saisie, 4 sur l'arborescence des routes d'Expo Router : routes d'accès présentes, sans conflit, noms de `(auth)/_layout.tsx` identiques aux écrans) ;
  - contrôle statique : aucun accès réseau, aucune clé, aucune variable d'environnement, aucune donnée fictive dans `app/` et `src/` ;
  - export Android : **arrêté par la surveillance** après 99 s, en fin de traitement, quand l'espace libre sur C: est tombé de 1 647 à 628 Mo (agrandissement du fichier d'échange ; seuil 1 000 Mo). Aucun export produit ; à relancer avec l'accord du porteur du projet ;
  - non vérifié : affichage sur le téléphone avec Expo Go, lecteur d'écran.
* **Reste à connecter** (après la validation de la sécurité Supabase) : Supabase Auth (connexion, inscription avec `preferred_role`, nom et téléphone, lien de réinitialisation vers la page Web, lecture et fin de session, stockage de la session sur l'appareil) ; lecture du profil pour l'onboarding et RPC `complete_user_onboarding` ; tables `countries`, `provinces`, `cities` ; destination des liens de confirmation d'e-mail (Web ou application) ; connexion Google (dépendance à approuver, D-M6).
* **Validation** (2026-11-23) : essai réel sur téléphone Android avec Expo Go 58.0.5. Écran d'accueil, identité visuelle Radiza, navigation et écrans testés conformes ; rendu général satisfaisant. Amélioration demandée : animations et retours visuels des boutons et des autres interactions particulièrement fluides, élégants et cohérents, traitée au lot M2 (§7.6). Export Android non relancé, à la demande du porteur du projet (espace sur C:).

### 7.6 Lot M2 — Composants communs et qualité des interactions (2026-11-23, ADR-074 et ADR-075, validé le 2026-11-24)
Réalisé sans connexion à Supabase, aux conditions de l'ADR-072, avec l'exigence ajoutée par le porteur du projet à la validation du lot M1 : retours tactiles et visuels fluides, transitions cohérentes, apparitions discrètes, chargement et désactivation soignés, animations performantes sur un téléphone Android modeste, préférence « réduire les animations » respectée, sans effet excessif. **Aucune dépendance pour les animations** ; `expo-haptics` ajouté ensuite, avec l'accord du porteur du projet, pour les retours haptiques (ADR-075, ci-dessous).

**Langage d'animation** (jetons `motion` de `src/theme/tokens.ts` ; durées et courbe `cubic-bezier(0.16, 1, 0.3, 1)` du Web, ADR-057) :

| Interaction | Effet | Durée | Si moins d'animations est demandé |
| :--- | :--- | :--- | :--- |
| Appui sur un bouton, une carte, une option | Enfoncement à 98 % (99 % pour les éléments larges) et couleur « appuyée » | 100 ms à l'appui, 150 ms au relâchement | Couleur seule |
| Appui sur un lien ou une icône | Atténuation à 60 % | Idem | Idem (aucun mouvement) |
| Élément désactivé ou occupé | Atténuation à 50 % en fondu (`disabled:opacity-50`) | 150 ms | Immédiat |
| Focus d'un champ | Bordure forest-600 et anneau de 2 dp en fondu, sans décalage du texte (`focus:ring-2`, forest-600 à 20 %) | 150 ms | Immédiat |
| Avis, confirmation ou état vide qui arrive après coup | Fondu et montée de 8 dp | 200 ms | Affichage direct |
| Premiers éléments d'une liste lue | Même entrée, décalée de 40 ms par élément (6 au plus) ; rien au défilement ni à l'actualisation | 200 ms + décalage | Affichage direct |
| Écran ouvert depuis un autre | Glissement natif depuis la droite ; retour par geste ou bouton | Système | Fondu |
| Changement d'espace (accès → Société ou Revendeur) | Fondu | Système | Fondu |
| Changement d'onglet | Fondu enchaîné, sans glissement | 150 ms | 100 ms |
| Feuille basse | Fond assombri (300 ms) et montée depuis la hauteur réelle de la feuille (360 ms) ; fermeture en 220 ms | 300 à 360 ms | Fondu de 150 ms |
| Chargement | Pulsation unique, commune à tous les squelettes (`animate-pulse` : 1 → 0,5 → 1) | 2 s | Immobile |

Principes : seules l'opacité et les transformations sont animées, toujours par le pilote natif (aucun calcul JavaScript à chaque image) ; une seule animation pour tous les squelettes ; listes rendues par lots ; aucune animation à l'ouverture d'un écran en plus de la transition de navigation ; sorties plus courtes que les entrées.

**Composants** (`src/components/ui/`, sauf mention) :
* Interactions : `PressableScale` (retour d'appui), `FadeIn` (apparition) ; `useAnimatedToggle` et `useReducedMotion` (préférence lue une fois au démarrage puis suivie) dans `src/hooks/` ; transitions dans `src/navigation/transitions.ts`. Passés à ce retour d'appui : `Button`, `ChoiceList`, `BackLink`, `SelectField` (champ et fermeture ; fenêtre en fondu si moins d'animations), `TextField` (anneau de focus, bouton d'affichage du mot de passe), cartes de type de compte, liens « Retour à la connexion » et « Changer de compte ». `StatusNotice` : apparition en fondu, variante `unavailable` (lecture en échec, ton avertissement du Web), état « Nouvelle tentative... » du bouton « Réessayer ». Confirmations « Vérifiez votre boîte mail » en fondu.
* Communs : `Card` (statique ou appuyable), `InfoRow` (« libellé : valeur », « — » si absente) ; `BottomSheet` (« Fermer le panneau », appui sur le fond, bouton Retour d'Android ; 92 % de l'écran au plus) ; `FilterSheet` avec `FilterTrigger` (nombre de filtres actifs) et `FilterGroup` (choix unique appliqué immédiatement ; nombres affichés seulement s'ils sont fournis par l'écran à partir des données lues), « Réinitialiser les filtres », « Voir les résultats » ; `ActiveFilters` (« Filtres actifs », « Retirer le filtre … : … ») ; `SearchField` (« Effacer la recherche ») ; `DataList` et `ListSkeleton`.
* Métier : `src/components/business/StatusBadge.tsx` (production, campagne, demande, commande ; libellé complet ou court) ; statuts dans `src/domain/status.ts`.
* Logique : `src/lib/format.ts` ; `src/lib/resource.ts` et `src/hooks/useResource.ts` (seule la réponse la plus récente est retenue, aucune après la fermeture de l'écran).

**Règles reprises du Web** :
* Formats (ADR-060) : copie de `src/lib/utils/numberFormat.ts` (montant à 2 décimales, quantité jusqu'à 2, code devise après le montant, « — » pour une valeur absente, pluriel des unités) ; dates `Intl` fr-FR des écrans du Web ; une date seule (AAAA-MM-JJ) est lue en UTC et n'a jamais d'heure inventée.
* Une lecture en échec n'est jamais une liste vide (ADR-049, ADR-054) : chargement, panne (« … indisponibles » ; « Elles n'ont pas pu être chargées. Cela ne signifie pas qu'il n'y en a aucune. » ; « Réessayer »), service non connecté, liste vide et actualisation en échec (données conservées, échec signalé au-dessus) restent distincts.
* Statuts : libellés, couleurs et icônes des badges du Web ; chaque entité garde ses propres statuts (Règle 3) ; une valeur inconnue prend le statut de repli du Web.
* Filtres : appliqués immédiatement ; critères actifs rappelés et retirables un par un (NAV-06).

**Écarts et reports** (ADR-074) :
* Cartes propres à chaque entité (production, campagne, commande, demande) : construites avec leurs écrans (M3 à M6) à partir de `Card`, `InfoRow`, `StatusBadge` et des formats, car leurs champs dépendent des données de chaque écran.
* Statuts des réponses aux demandes (proposée, refusée, acceptée…) : libellés propres à chaque écran du Web, repris aux lots M5 et M6.
* Message bref après une action (« toast ») : avec les premières actions, au lot M3.
* Retour haptique : proposé dans le rapport du lot M2, autorisé et ajouté le 2026-11-23 (ADR-075, ci-dessous).
* Glisser pour fermer une feuille basse : non fait (aucune dépendance de gestes) ; à évaluer après essai.
* Option choisie dans les filtres : toujours en forest (le Web colore certaines options selon le statut).
* Marges intérieures des cartes : celles du Web sur téléphone (12, 16 ou 24 dp).

**Tests (2026-11-23)** :
* `tsc --noEmit` : 0 erreur.
* `npm test` : **44 tests réussis sur 44** (14 du lot M1 et 30 nouveaux) :
  - formats : cas du test Web `tests/unit/numberFormat.test.ts`, dates, date seule dans quatre fuseaux (de UTC−8 à UTC+14), date et heure ;
  - statuts : libellés comparés aux badges du Web et listes de statuts comparées aux types du Web, lus directement dans leurs fichiers ;
  - états de lecture : panne ≠ liste vide, données conservées si l'actualisation échoue ;
  - règles d'animation, sur le code source : pilote natif pour toutes les animations, préférence de réduction suivie dans chaque fichier qui anime, durées et courbes issues des jetons, transitions toutes issues de `transitions.ts`, aucune bibliothèque d'animation (le test excluait aussi `expo-haptics` jusqu'à l'ADR-075).
* Contrôle statique : aucun accès réseau, aucune clé, aucune donnée fictive ; dépendances inchangées à ce stade ; fichiers mobiles en LF.
* **Non vérifié** : rendu et fluidité sur le téléphone (Expo Go) ; formats `Intl` du moteur Hermes sur Android ; lecteur d'écran ; composants communs encore employés par aucun écran (premier emploi au lot M3), donc invisibles sur téléphone pour l'instant ; export Android non relancé (consigne du porteur du projet).
* Visible sur téléphone dès maintenant (écrans d'accès) : retours d'appui des boutons, cartes, options et liens ; anneau de focus des champs ; avis et confirmations en fondu ; transitions entre écrans ; fenêtre de choix des listes déroulantes.

**Retours haptiques** (complément du 2026-11-23, autorisé par le porteur du projet, ADR-075) :
* **Dépendance** : `expo-haptics` ~58.0.8 (version du SDK 58), installé par `npx expo install expo-haptics` ; aucune autre dépendance, aucune configuration modifiée (`app.json` inchangé, pas de module de configuration).
* **Architecture** : `src/haptics/core.ts`, sans dépendance native (correspondance, anti-rafale, gestion des échecs, testé sur le poste) ; `src/haptics/index.ts`, seul fichier qui importe `expo-haptics`, exporte l'objet `haptics`. Les écrans n'appellent jamais `expo-haptics` directement (vérifié par un test).
* **Correspondance** :

| Retour | Usage | iOS | Android 11 et plus | Android 10 et moins |
| :--- | :--- | :--- | :--- | :--- |
| `haptics.light()` | Changement de sélection dans une liste de choix | `selectionAsync()` | `performAndroidHapticsAsync("clock-tick")` | Idem |
| `haptics.success()` | Action importante réussie | `notificationAsync("success")` | `performAndroidHapticsAsync("confirm")` | `"virtual-key"` |
| `haptics.warning()` | Saisie à corriger, situation qui demande l'attention | `notificationAsync("warning")` | `performAndroidHapticsAsync("long-press")` (Android n'a pas de retour « avertissement » : une impulsion, plus discrète que le refus) | Idem |
| `haptics.error()` | Opération échouée ou refusée | `notificationAsync("error")` | `performAndroidHapticsAsync("reject")` | `"long-press"` |

* **Réglages du téléphone** : sur Android, tous les retours passent par le retour haptique du système (`View.performHapticFeedback`). Il respecte le réglage « retour haptique / vibrations au toucher » et ne demande aucune permission. Les fonctions `notificationAsync`, `impactAsync` et `selectionAsync` font vibrer directement le moteur de vibration sur Android, sans tenir compte de ce réglage : elles ne servent que sur iOS, où elles suivent le réglage « Retours haptiques du système ». CONFIRM et REJECT n'existent qu'à partir d'Android 11 : en dessous, des types disponibles partout les remplacent (sinon l'appel échouerait).
* **Discrétion** : un retour léger est ignoré s'il suit un autre retour de moins de 100 ms ; deux notifications (succès, avertissement, erreur) sont séparées d'au moins 300 ms ; la même notification n'est pas répétée avant 1 s.
* **Jamais bloquant** : le retour est lancé sans être attendu ; une erreur ou une promesse rejetée est absorbée ; module absent : aucun retour ; après 3 échecs consécutifs, les retours sont coupés pour la session. `haptics.setEnabled(false)` les coupe (préférence de l'application, si elle est demandée plus tard). Radiza fonctionne à l'identique sans retour haptique.
* **Emplois** :
  - résultat de l'envoi des formulaires : avertissement si la saisie est à corriger, erreur si l'envoi échoue ou est refusé (y compris « non connecté »), succès s'il réussit ; connexion, inscriptions Société et Revendeur, mot de passe oublié, onboarding ;
  - retour léger quand la sélection change : `ChoiceList`, `FilterGroup`, `SelectField`, choix du type de compte de l'onboarding ; rien si l'option touchée est déjà choisie ;
  - jamais : navigation, onglets, retour, ouverture d'écran ou de feuille, appui sur un bouton, actualisation, effets d'affichage.
* **Tests** : `tsc --noEmit` : 0 erreur ; `npm test` : **61 tests réussis sur 61** (44 précédents et 17 nouveaux dans `tests/haptics.test.mjs`) :
  - correspondance de chaque retour avec l'appel Expo, sur iOS, Android 11 et plus, Android 10 et moins, et sur une autre plateforme (aucun retour) ;
  - valeurs employées présentes dans le paquet installé (énumérations `AndroidHaptics` et `NotificationFeedbackType`) et niveaux d'API lus dans son code natif Android ; version installée égale à celle du SDK ;
  - déclenchement : aucun retour à la création du service, anti-rafale ;
  - indisponibilité : module absent, appel qui lève une erreur, promesse rejetée, coupure après 3 échecs et remise à zéro après un succès, coupure par l'application ;
  - emploi dans le code : seul `src/haptics/index.ts` importe `expo-haptics` ; aucun retour dans les fichiers de navigation ni dans les éléments d'appui génériques ; emplois limités aux fichiers prévus, jamais dans un effet, retour léger seulement quand la sélection change.
  `expo install --check` (hors ligne) : dépendances à jour.
* **Non vérifié** : essai physique sur Android. Le ressenti dépend du téléphone : certains fabricants rendent différemment, ou pas du tout, certains types de retour système. Aucun retour si le retour haptique est désactivé dans les réglages (voulu). Sur les écrans visibles sans session, on peut ressentir l'avertissement (saisie incomplète) et l'erreur (envoi « non connecté ») ; le succès n'est pas atteignable tant que les services ne sont pas connectés ; le retour léger ne sera ressenti qu'avec l'onboarding (session réelle) ou les écrans du lot M3 (filtres).

**Validation** (2026-11-24) : essai réel du lot M2 sur le téléphone Android de test avec Expo Go, jugé satisfaisant par le porteur du projet : animations, transitions, interactions et retours haptiques fonctionnent comme prévu. Lot M2 clos (ADR-074, ADR-075).
* Restent à vérifier au fil des lots suivants, faute d'écran ou de session qui les emploie aujourd'hui (sans réserve sur la validation) : composants communs (`Card`, `InfoRow`, `BottomSheet`, `FilterSheet`, `ActiveFilters`, `SearchField`, `DataList`, `StatusBadge`), d'abord employés au lot M3 ; formats `Intl` du moteur Hermes sur Android, avec les premières données affichées ; retour haptique de succès et retour léger, avec une session réelle ou les filtres du lot M3 ; lecteur d'écran.
* Export Android non relancé (consigne du porteur du projet).

### 7.7 Lot M3 — Espace Revendeur, priorité 1 (2026-11-24, ADR-077, validé le 2026-11-25)
**Validation** : le porteur du projet a testé le lot sur téléphone Android avec Expo Go ; les parcours fonctionnent correctement (constat transmis au lancement du lot M3.1, 2026-11-25). Il a demandé de conserver l'aperçu de démonstration.

Réalisé sans connexion à Supabase, aux conditions de l'ADR-072 et aux limites fixées par le porteur du projet au démarrage du lot : aucun client Supabase, aucune donnée de production, aucune migration, aucun changement du Web, d'Auth ni de Vercel, aucune commande Git ; données de démonstration permises seulement si elles sont indispensables pour vérifier l'interface et clairement signalées comme telles.

**Écrans** (textes repris du Web ; valeurs métier affichées telles que le serveur les fournira, jamais recalculées) :

| Écran | Fichier (`mobile/app/reseller/`) | Source Web | Contenu |
| :--- | :--- | :--- | :--- |
| Tableau de bord (flux) | `(tabs)/index.tsx` | `FeedView`, `FeedProductionCard` | Recherche (attente de 350 ms), filtres Catégorie, Province, Cycle de culture en feuille basse, filtres actifs retirables, cartes, « Charger plus de productions » par 12, note de transparence (masquée en aperçu), états vides avec ou sans filtres |
| Détail de la production | `productions/[id].tsx` | page production du Revendeur | Présentation, données prévisionnelles, société ; encadré de campagne : ouverte (prix, minimum, disponible, bouton « Commander sur cette production » ou motif de refus), aucune campagne (déclaration de production), vérification impossible (« Campagne non vérifiée ») |
| Fiche de la société | `companies/[id].tsx` | `CompanyPublicProfileView` | Identité et implantation ; productions publiques en lecture séparée (une panne n'efface pas la fiche) ; cadre informatif |
| Campagnes | `(tabs)/campaigns.tsx` | `ResellerCampaignsView`, `ResellerCampaignCard` | Pastilles « N campagnes ouvertes » et « N dans ma région » (après lecture réussie seulement), recherche, filtres Catégorie et Éligibilité régionale |
| Détail de la campagne | `campaigns/[id].tsx` | `ResellerCampaignDetailDrawer` | Conditions, période, provinces desservies, villes d'arrivée et dépôts, société ; bouton fixé en bas « Commander maintenant » ou libellé du refus |
| Passer une commande | `orders/new/[campaignId].tsx` | `OrderFormModal` | Destination assignée au territoire, dépôt, quantité, ville, adresse, notes ; récapitulatif estimé ; contrôles de saisie ; protection de la saisie au retour (en-tête, geste, bouton Retour d'Android, « Annuler ») |
| Mes commandes | `(tabs)/orders.tsx` | `ResellerOrdersView` | Compteurs (après lecture réussie seulement), recherche multi-champs, filtre de statut (« annulées » seulement s'il y en a) |
| Détail de la commande | `orders/[id].tsx` | `ResellerOrderDetailView` | Suivi Passée → Confirmée → Préparation → Prête → Livrée, lignes, arrivée et dépôt, société, territoire, instructions ; avis « Commande enregistrée » après création ; annulation si le serveur l'autorise (feuille basse, motif, confirmation) ; accès au QR |
| QR code de retrait | `orders/pickup/[id].tsx` | `QRCodeModal` | Plein écran sur fond blanc, numéro de commande en grand, sélectionnable ; emplacement du QR signalé (bibliothèque de rendu non installée) |

**Architecture** :
* Contrats `FeedService`, `CompanyService`, `CampaignService`, `OrderService` (§5.3) ; `unconnected` répond `NOT_CONNECTED` à chaque méthode. Les écrans passent par les hooks de `src/hooks/reseller.ts` et par `useServices()`, jamais par une implémentation.
* `src/domain/reseller.ts` : types de l'espace et règles d'affichage seulement. Disponible connu ou inconnu (inconnu ≠ 0 : « Disponibilité momentanément indisponible », commande bloquée) ; accès à la commande fourni par le serveur avec son motif (`ORDER_ALLOWED`, `REGION_NOT_ELIGIBLE`, `COUNTRY_NOT_ELIGIBLE`, `PROVINCE_NOT_SERVED`, `CAMPAIGN_NOT_OPEN`, `DESTINATION_DEADLINE_EXPIRED`, `OUT_OF_STOCK`, `UNAUTHENTICATED`, `PROFILE_INCOMPLETE`, ceux du Web) ; bouton « Commander » actif seulement si le serveur l'autorise **et** si le disponible est connu ; libellés des refus du Web ; filtres et recherche des commandes ; étapes du suivi.
* `src/domain/validation/order.ts` : contrôles de saisie du formulaire du Web (quantité valide, minimum, disponible, dépôt requis) ; la fonction serveur reste seule juge.
* Composants `src/components/reseller/` : `ProductionCard`, `CampaignCard`, `OrderCard`, `OrderTracker`, `MediaImage` (repli « Visuel en cours »), `CompanyLine`, `Chip`, `DetailSection`, `DetailState` (chargement, non connecté, introuvable ou accès refusé, panne avec « Réessayer »).
* Adresses dans `src/navigation/resellerRoutes.ts` ; six écrans empilés déclarés dans `app/reseller/_layout.tsx`.

**Composants M1 et M2 réutilisés** : `AppText`, `Button`, `Card`, `InfoRow`, `TextField`, `SelectField`, `SearchField`, `FilterSheet`, `FilterTrigger`, `FilterGroup`, `ActiveFilters`, `BottomSheet`, `DataList`, `StatusNotice`, `Screen`, `Skeleton`, `PressableScale`, `StatusBadge`, formats fr-FR, `useResource`, `useReducedMotion`, jetons `motion`, `haptics`.

**Retours haptiques** (règles de l'ADR-075) : avertissement si la saisie de la commande est à corriger ; erreur si la commande ou l'annulation est refusée ou échoue (« non connecté » et aperçu compris) ; succès si elles réussissent (pas atteignable sans connexion) ; retour léger aux changements de filtre (`FilterGroup`). Deux fichiers ajoutés à la liste du test.

**Aperçu de démonstration** (développement seulement, ADR-077, **à valider**) :
* Accès : bouton « Aperçu de l'espace Revendeur (démonstration) » sur l'écran d'accueil, avec la mention « Mode développement uniquement : données fictives, aucune connexion ni session. ». Absent d'une version de production (`__DEV__`).
* Aucune session : la garde de l'espace Revendeur laisse entrer l'aperçu, l'espace Société reste fermé ; « Se déconnecter » et « Quitter » du bandeau ferment l'aperçu.
* Données : `src/preview/demoData.ts` seul ; 2 sociétés, 6 productions, 5 campagnes et 5 commandes, toutes nommées « … de démonstration » ou numérotées `DEMO-0001` à `DEMO-0005` ; aucune image ni adresse réseau. Cas couverts : campagne commandable avec deux dépôts, stock épuisé, province non desservie, disponible non vérifié, délai dépassé ; production sans campagne et production dont la campagne n'a pas pu être vérifiée ; commandes en attente (annulable), confirmée, prête, livrée, annulée.
* Lectures après 450 ms (états de chargement visibles) ; recherche, filtres et pagination limités au tri de ces enregistrements, sans règle métier.
* Écritures refusées : « Commander » et « Annuler la commande » affichent l'avis « Aperçu de démonstration : rien n'est envoyé, aucune commande n'est enregistrée et aucun stock n'est réservé. L'opération réelle passera par le serveur après le branchement des données. »
* Bandeau ambre « Aperçu de démonstration » sur chacun des neuf écrans du lot ; compteur du flux « productions de démonstration ».

**Tests (2026-11-24)** :
* `tsc --noEmit` : 0 erreur (lancé sous surveillance de l'espace sur C:, 961 Mo au plus bas).
* `npm test` : **89 tests réussis sur 89** (61 précédents et 28 nouveaux) :
  - `tests/reseller.test.mjs` (8) : accès à la commande, libellés des refus, disponible inconnu, filtres, compteurs et recherche des commandes, étapes du suivi, recherche des campagnes ;
  - `tests/order-validation.test.mjs` (8) : quantité (virgule ou point, deux décimales), minimum, disponible, dépôt, disponible inconnu, total estimé arrondi au centime ;
  - `tests/season.test.mjs` (2) : période saisonnière identique au Web ;
  - `tests/preview.test.mjs` (8) : aperçu limité au développement, chargé par un seul chemin, espace Revendeur seul, sans session ni réseau ni écriture, données signalées, chaque méthode « non connectée » hors aperçu, bandeau sur les neuf écrans, aucun écran ne touche une implémentation ;
  - `tests/routes.test.mjs` (2 ajoutés) : écrans empilés de l'espace Revendeur et onglets, noms identiques aux fichiers ;
  - `tests/motion.test.mjs` et `tests/haptics.test.mjs` : règles d'animation et de retour haptique respectées par les nouveaux fichiers.
* Fichiers mobiles en LF ; aucun fichier du Web modifié ; aucune dépendance ajoutée.
* **Non vérifié** : affichage et fluidité sur le téléphone (Expo Go) ; lecteur d'écran ; formats `Intl` de Hermes ; aucun export ni build Android (consigne).

**Écarts assumés** : les tiroirs de détail du Web deviennent des écrans empilés ; le message bref prévu au lot M2 (§7.6) est remplacé, après une commande, par l'avis « Commande enregistrée » en tête du détail (le seul résultat d'action atteignable sans connexion est un refus, affiché dans le formulaire) ; un message bref commun reste à construire avec les actions réelles.

**Restent à faire** :
* Branchement réel, après la validation de la sécurité (ADR-076) : session Revendeur, lectures avec RLS, `create_order_with_reservation`, `cancel_order_and_release_reservation`, jeton du QR.
* Dépendances proposées, non installées (§5.7) : rendu du QR code, copie du numéro, luminosité pendant la présentation du QR.
* Hors lot ou reporté : demandes d'approvisionnement (M5 ; message d'attente sur la fiche production) ; bannières et carrousel de catégories du flux (faits au lot M3.1, §7.8) ; compte à rebours des jours restants ; partage de la page publique d'une campagne ; photos réelles des productions et logos des sociétés.

### 7.8 Lot M3.1 — Tableau de bord enrichi et profil Revendeur (2026-11-25, ADR-078, validé le 2026-11-26)
Demandé par le porteur du projet le 2026-11-25, après la validation du lot M3 sur téléphone. Mêmes limites que M3 : aperçu de démonstration conservé (ADR-077) ; aucune connexion à Supabase ; aucun changement du Web, d'Auth ni de Vercel ; aucune migration ; aucune commande Git ; aucun export ni build Android ; les neuf écrans M3 gardent leurs fonctions.

**Tableau de bord** (`app/reseller/(tabs)/index.tsx`), dans l'ordre demandé : en-tête (titre, bouton rond « Mon profil » de 48 dp, recherche, filtres) → **bannière** → **catégories** → **productions disponibles** → « Charger plus » → **accès aux campagnes** → note de transparence. Recherche, feuille de filtres, filtres actifs, pagination, animations et retours haptiques du lot M3 inchangés ; « tirer pour actualiser » recharge aussi les bannières, le nombre de campagnes et, s'ils étaient en panne, les filtres.

| Élément | Fichier | Source Web | Comportement |
| :--- | :--- | :--- | :--- |
| Bannière « À la une » | `src/components/reseller/BannerCarousel.tsx` | `FeedHighlightBanner` | Bannières actives de `feed_banners` (ordre de l'administration). Défilement automatique toutes les 5 s (`ROTATION_DELAY_MS` du Web) ; balayage manuel avec arrêt sur chaque bannière ; points de position animés par le pilote natif (appui = aller à la bannière) ; bouton pause/lecture. Défilement automatique coupé si l'utilisateur réduit les animations, si un lecteur d'écran est actif, pendant un balayage ou quand l'écran n'est plus affiché. Image Cloudinary optimisée comme le Web, voile vert dégradé, pastille « À la une », titre, sous-titre, bouton : aucun bouton sans libellé, lien `http(s)` ouvert hors de l'application, lien interne converti en écran mobile (sans équivalent : pas de bouton). Image absente ou illisible : fond vert de Radiza. Hauteur minimale de 190 dp qui grandit avec le texte (petits écrans, grands caractères). Masquée, comme sur le Web, pendant une recherche ou un filtre Province ou Cycle ; un choix de catégorie la laisse visible (écart assumé : la catégorie se choisit juste en dessous). |
| Bannière de repli | même fichier | `FeedHighlightBanner` (repli) | Affichée s'il n'y a aucune bannière, si leur lecture échoue ou si les services ne sont pas connectés : dégradé vert, « Récoltes & Disponibilités réelles », titre selon le nombre de campagnes ouvertes lu par le serveur (« Productions & récoltes » s'il est inconnu, jamais un nombre inventé), bouton « Voir les campagnes ». |
| Catégories | `src/components/reseller/CategoryScroller.tsx` | `CategoryScroller` | Catégories actives de `feed_categories` (mêmes choix que la feuille de filtres), défilement horizontal, « Toutes » puis chaque catégorie : image de l'administration, sinon icône de repli du Web (même ordre de reconnaissance des noms, mêmes couleurs). Un appui filtre les productions (même filtre que la feuille, retour léger si le choix change) ; « tout voir » retire le filtre. Chargement : tuiles squelettes ; panne : avis et « Réessayer » ; non connecté : avis neutre ; liste vide : section masquée. Cibles de 56 dp, choix annoncé (`selected`). |
| Accès aux campagnes | `src/components/reseller/CampaignsShortcut.tsx` | carte campagnes du flux | Carte vers l'onglet Campagnes : « N campagne(s) active(s) », « Aucune campagne ouverte pour le moment », ou « Campagnes ouvertes » si le nombre est inconnu. |

**Profil Revendeur** (`app/reseller/profile.tsx`, ouvert depuis le bouton du tableau de bord ou « Plus » → « Mon profil »), contenu de `ResellerProfileView` du Web, rien d'ajouté :
* En-tête : photo ou initiales, nom affiché (dénomination, sinon titulaire), « Compte actif », responsable du compte, pastilles typologie, territoire (province et code du pays) et « Membre depuis » (omise sans date) ; boutons « Modifier le profil » et « Territoire ».
* Sections « Établissement commercial » (dénomination, typologie et sa description, responsable), « Coordonnées de contact » (e-mail et téléphone, ouverts dans l'application de messagerie ou de téléphone), « Territoire principal d'intervention » (règle territoriale du Web, pays, province, ville, adresse ou dépôt habituel), « Accès rapides » (mes commandes et mes demandes avec leur nombre, ou « Indisponible » et l'avis « Compteurs indisponibles » si la lecture a échoué ; campagnes), « Compte utilisateur » (rôle, création du compte, identifiant sélectionnable).
* Déconnexion : bouton « Se déconnecter » avec confirmation, toujours présent, même si le profil n'a pas pu être lu ; même logique que le menu « Plus » (`src/session/useSignOut.ts`). En aperçu, il ferme l'aperçu.
* Chargement, non connecté, introuvable, panne avec « Réessayer » : `DetailState` du lot M3. Relecture au retour sur l'écran (après une modification).

**Modifier mon profil** (`app/reseller/profile/edit.tsx`, `ResellerEditProfileDrawer` du Web) : nom complet du titulaire (obligatoire, 2 caractères au moins), dénomination commerciale, typologie (quatre choix du Web), téléphone (clavier téléphonique) ; e-mail de connexion affiché « Non modifiable ». **Modifier le territoire** (`app/reseller/profile/territory.tsx`, `ResellerEditLocationDrawer`) : province (obligatoire, liste du pays du compte avec recherche), ville, adresse ou dépôt habituel ; avertissement « Règle d'intégrité historique et d'éligibilité » (les commandes passées gardent leur destination) ; case de confirmation obligatoire, décochée à chaque changement de province. Les deux : messages d'erreur du Web, protection de la saisie au retour, bouton fixé en bas, retour haptique d'avertissement (saisie à corriger), d'erreur (envoi refusé, « non connecté » compris) ou de succès (retour au profil). Le serveur reste seul juge.

**Non repris, signalés à l'écran** : mot de passe (parcours par code à usage unique, Auth) et photo de profil (sélection d'image et envoi Cloudinary) : « à gérer depuis Radiza Web pour le moment » ; copie de l'identifiant en un appui (`expo-clipboard` non installé : sélection par appui long). Les replis du Web qui affichent une valeur supposée (pays « RDC », typologie « Grossiste » sur la page) ne sont pas repris : « Non renseigné(e) ». Le formulaire, comme celui du Web, propose « Grossiste » si aucune typologie n'est enregistrée.

**Ressources visuelles** : aucune bannière réelle n'existe dans le code (elles sont administrées en base, images Cloudinary). Pour l'aperçu seulement, trois visuels éditoriaux de la page d'accueil du Web (`public/images/landing/`) ont été recadrés en 960 × 480 et allégés (82 à 113 Ko) dans `mobile/assets/preview/` ; leurs bannières sont titrées « Bannière de démonstration — … », sans prix, promotion ni campagne présentée comme réelle ; une quatrième bannière de démonstration sans image montre le repli. Catégories : les neuf de la migration 022, sans image (aucune n'est fournie par le projet) : icônes de repli du Web. Aucune image n'a été créée ni téléchargée.

**Thème** : `amber-500`, `orange-500`, `yellow-600` ajoutés (couleurs des icônes de catégorie du Web) ; pastille `earth` (typologie). Nouveaux composants communs : `CheckboxField` (case de 48 dp, rôle `checkbox`), `GradientFill` (dégradé décoratif en SVG).

**Tests (2026-11-25)** :
* `tsc --noEmit` : 0 erreur (sous surveillance de l'espace sur C:, 1 142 Mo au plus bas).
* `npm test` : **106 tests réussis sur 106** (89 précédents conservés, 17 ajoutés ou étendus) :
  - `tests/dashboard.test.mjs` (8) : délai, pastilles et lien par défaut identiques au Web ; textes de la bannière de repli et de l'accès aux campagnes sans nombre inventé ; règles du bouton de bannière ; conversion des adresses du Web en écrans ; catégories de l'aperçu identiques à la migration 022 ; icônes de repli dans le même ordre que le Web ; adresses Cloudinary identiques à `getOptimizedCloudinaryUrl` du Web ;
  - `tests/profile.test.mjs` (8) : libellés et descriptions des typologies, choix du formulaire, textes de la page et de l'avertissement, messages de contrôle comparés aux fichiers du Web ; nom affiché, initiales, territoire ; contrôles du profil et du territoire ;
  - `tests/preview.test.mjs` (1 ajouté, 3 étendus) : visuels de démonstration chargés par les seules données de démonstration ; modifications du profil refusées dans l'aperçu ; méthodes Profil « non connectées » ; bandeau sur les trois écrans du profil ;
  - `tests/routes.test.mjs` : `profile/edit` et `profile/territory` déclarés ; `tests/haptics.test.mjs` : trois fichiers ajoutés à la liste, retour léger seulement si la catégorie change ; `tests/motion.test.mjs` : pilote natif et réduction des animations respectés par les nouveaux fichiers.
* Fichiers mobiles en LF ; aucun fichier du Web modifié ; aucune dépendance ajoutée.
* **Non vérifié** : affichage et fluidité sur le téléphone (Expo Go) ; lecteur d'écran (TalkBack) ; ouverture de l'application de messagerie et de téléphone ; aucun export ni build Android (consigne).

**Restent à faire** : branchement réel (`feed_banners`, `feed_categories`, nombre de campagnes, profil et modifications sous RLS) après la validation de la sécurité (ADR-076) ; mot de passe et photo de profil ; copie de l'identifiant (dépendance à accepter).

**Validation** (2026-11-26) : lots M3 et M3.1 testés sur téléphone Android avec Expo Go ; tous les parcours testés fonctionnent correctement ; validés par le porteur du projet, qui demande d'enchaîner sur le lot suivant.

### 7.9 Lot M4 — Espace Société, priorité 1 (2026-11-26, ADR-079, validé techniquement le 2026-11-27 ; essai physique en attente d'une connexion réelle)
Lot suivant dans l'ordre validé (§7.4, ADR-072) : « Société, priorité 1 : tableau de bord, commandes reçues et détail, recherche et scan de livraison, confirmation de livraison » (§3 ; périmètre détaillé en §2.3, S-01 et S-06). Mêmes conditions que les lots précédents : aucune connexion à Supabase, aucune donnée fictive, **aucun aperçu de démonstration pour la Société** (l'ADR-077 ne vise que le Revendeur), aucun changement du Web, de Supabase, d'Auth ni de Vercel, aucune migration, aucune commande Git, aucun export ni build Android, aucune dépendance ajoutée. Textes repris mot pour mot des fichiers du Web.

| Écran | Fichier (`mobile/app/company/`) | Source Web | Contenu |
| :--- | :--- | :--- | :--- |
| Tableau de bord | `(tabs)/index.tsx` | `app/dashboard/company/page.tsx`, `components/company/dashboard/*` | Dans l'ordre de l'ADR-063 (D2) : bandeau compact (« Espace Société », salutation selon l'heure, nom, « Société vérifiée » ou « Société inscrite sur la plateforme », localisation, alertes dont 3 visibles puis « Afficher… », boutons Productions et Campagnes) ; « Premiers pas sur Radiza » (fait, à faire ou « État indisponible », masqué quand tout est fait) ; « Actions Requérant une Attention » (3 demandes sans réponse et 3 commandes à traiter au plus, ou « Aucune action urgente en attente ») ; « Vue d'ensemble » (Productions, Demandes reçues, Campagnes actives, Commandes reçues ; volumes par unité et montants par devise jamais additionnés) ; « Statistiques Financières & Commandes » (Aujourd'hui, Cette semaine, Ce mois par défaut, Historique complet ; Valeur des Commandes et Ventes Livrées, CDF et USD séparés). Tirer pour actualiser. |
| Commandes reçues | `(tabs)/orders.tsx` | `CompanyOrdersView.tsx`, `CompanyOrderCard.tsx` | Indicateur « En Cours » ; carte « Retrouver une commande reçue » vers la livraison ; onglets Toutes, En attente, Confirmées, En préparation, Prêtes, Livrées, Annulées avec leur nombre ; recherche (numéro, revendeur, campagne, ville, produits) ; filtre de campagne en feuille basse ; cartes (« Réf. » discrète, revendeur et territoire, produit, campagne, quantité et prix, destination et dépôt, montant, bandeau de livraison) avec action rapide Confirmer, Préparer ou Marquer prête ; états vides du Web. |
| Fiche d'une commande | `orders/[id].tsx` | `CompanyOrderDetailView.tsx` | Revendeur, statut, « Reçue le … • Réf. … » ; actions selon le statut : Confirmer livraison (prête), action rapide, « Changer le statut » (feuille « Actualiser l'état logistique », statuts suivants seulement), « Annuler » (`pending`, `confirmed` ; feuille « Annuler cette commande ? ») ; « Progression logistique de la commande » en 5 étapes ou avis d'annulation ; livraison confirmée ; lignes et montant total ; stock réservé et son statut ; revendeur ; arrivée et dépôt ; lieu de livraison ; instructions du revendeur. |
| Livraison | `orders/delivery.tsx` | `CompanyOrderLookupWidget.tsx`, `DeliveryConfirmationModal.tsx` | Numéro saisi (adresse lue ramenée à son dernier segment, comme le Web) → commande vérifiée par le serveur → fiche de vérification (statut, revendeur, produits, origine, destination, date) → notes facultatives → « CONFIRMER LA LIVRAISON » → feuille de confirmation « Oui, confirmer la livraison » → « Livraison confirmée avec succès ! ». Commande non prête ou annulée : message du Web, aucun bouton. Déjà livrée : date, volume remis, notes. Ouvert aussi depuis la fiche avec le numéro déjà saisi. |

**Règles et garde-fous** :
* Le serveur décide de chaque transition ; le mobile ne fait que proposer les actions permises (`domain/companyOrders.ts`, copie de `orderRules.ts` du Web, testée par comparaison directe). Un refus du serveur s'affiche tel quel, avec un retour haptique d'erreur.
* La Société ne voit jamais le QR ni son jeton (BR-ORD-07) : aucun champ de jeton dans les types ni les contrats (vérifié par test) ; le numéro de commande n'apparaît que comme « Réf. ».
* Recherche neutre : « Ce QR code ou numéro de commande n'est pas valide pour votre société. » (BR-ORD-08), sans indiquer si la commande existe ailleurs.
* Aucun faux zéro : les compteurs de la liste n'apparaissent qu'après une lecture réussie ; chaque bloc du tableau de bord a sa propre indisponibilité (« Données temporairement indisponibles. Aucun chiffre approximatif n'est affiché. ») ; « Tout est à jour » n'est affiché que si tout a été lu et que les premiers pas sont faits (règle du Web).
* Retours haptiques (ADR-075) : léger quand l'onglet ou la période change ; succès, avertissement (numéro vide) ou erreur (envoi refusé, « non connecté » compris) après une action ; aucun dans un effet (la recherche lancée depuis la fiche n'en produit pas).
* `OrderTracker` (lot M3) reçoit des étapes en option : celles du Revendeur par défaut (inchangé), celles de la Société sur sa fiche (« Livrée »).

**Écarts assumés et reports** (à valider) :
* **Scan du QR** : `expo-camera` non installé (§5.7, D-M6) ; bouton « Scanner un QR » désactivé et expliqué ; saisie du numéro opérationnelle.
* **Reportés au lot M4.1** (proposé) : graphiques « Demandes par région » et tendance des demandes, « Activité récente », période « Personnalisé » (sélecteur de dates : soit une dépendance, soit un champ AAAA-MM-JJ, à décider). La fonction de calcul accepte déjà la période personnalisée (testée).
* Liste en cartes seulement (la vue tableau du Web ne convient pas au téléphone, §2.3).
* Après une livraison confirmée : « Voir la commande » et « Rechercher une autre commande » (le Web n'a que « Fermer » dans sa fenêtre).

**Tests (2026-11-26)** :
* `npm test` (`node --test`, un fichier à la fois, sous surveillance de l'espace sur C:) : **134 tests réussis sur 134** (106 précédents conservés, 28 ajoutés ou étendus) :
  - `tests/company-orders.test.mjs` (14) : statuts suivants, livraison et annulation **identiques à `orderRules.ts` du Web pour chaque statut** (module du Web importé) ; jamais de retour en arrière ; actions rapides ; libellés de `CompanyOrderStatusOptions.tsx` ; messages et motif d'annulation comparés aux fichiers du Web ; onglets et compteurs ; recherche ; filtres ; territoire ; étapes ; identifiant de livraison comparé à l'algorithme du Web ; blocages et textes de `DeliveryConfirmationModal.tsx` ; origine et destination ; absence de jeton de QR ;
  - `tests/financials.test.mjs` (4) : **résultats identiques à `calculateCompanyFinancialMetrics` et `getDateBounds` de `realizedSales.ts`** (module du Web importé) pour chaque période ; devises séparées, annulées exclues, ventes livrées selon la date de livraison ;
  - `tests/company-dashboard.test.mjs` (7) : jours restants, ordre et textes des alertes (comparés à la page du Web), message neutre en cas de lecture en échec, premiers pas (fait, à faire, indisponible), actions à traiter, salutation, vérification ;
  - `tests/routes.test.mjs` (2 ajoutés) : écrans Société empilés et onglets ; `tests/haptics.test.mjs` : cinq fichiers ajoutés à la liste, retour léger seulement si l'onglet change ; `tests/preview.test.mjs` (1 ajouté, 2 étendus) : méthodes Société « non connectées », aucun module d'aperçu dans l'espace Société, écrans Société passant par `useServices()`.
* `tsc --noEmit` : premier essai arrêté par la surveillance (C: tombé de 1 019 à 274 Mo, fichier d'échange agrandi, RAM libre 575 Mo sur 4 Go). **Vérification ciblée du 2026-11-26 après redémarrage** (C: 2 364 Mo libres, Node portable de D:) : le premier passage a trouvé **4 erreurs, toutes dans `src/lib/utils/realizedSales.ts` du Web** (`TS2345`, `TS18048` sur `const [y, m, d] = ….split("-")`), aucune dans le code mobile. Cause : le `tsconfig` d'Expo (`allowJs`, sans `include`) inclut les tests `.mjs` et vérifie les fichiers `.ts` qu'ils importent ; l'import du module du Web par `tests/financials.test.mjs` le faisait vérifier avec l'option `noUncheckedIndexedAccess` du mobile, que le Web n'emploie pas. Correction limitée à ce test : module du Web chargé par un chemin calculé (`await import(new URL(…, import.meta.url).href)`), que `tsc` ne suit pas ; Web et `tsconfig.json` inchangés. Second passage : **code 0, aucune erreur** (127 s, C: au plus bas 1 499 Mo) ; tests : **134 sur 134**, comparaison au module du Web conservée.
* Fins de ligne (vérification en lecture seule du 2026-11-26, sans commande Git) : **les 171 fichiers texte de `mobile/` (hors `node_modules`) sont en LF, aucun ne contient de CR** ; la copie de vérification du 2026-11-23 aussi. Le « passage général en CRLF » signalé d'abord dans ce lot était une **erreur de mesure** : le motif `$'\r$'` passé à `grep -c` par l'outil de commande comptait toutes les lignes ; recompté octet par octet (`tr -cd '\015' | wc -c`). Hors de `mobile/`, les fins de ligne sont mélangées, comme avant le lot (les sauvegardes d'avant M4 donnent les mêmes valeurs) : en CRLF `business-rules.md`, `data-model.md`, `security-rules.md`, `decisions-log.md`, `changelog.md`, ce guide et 266 des 338 fichiers `.ts`/`.tsx` de `src/` ; en LF `AGENTS.md`, `PROJECT_CONTEXT.md`, `development-status.md` et quelques rapports. Les modifications de ce lot ont gardé la fin de ligne de chaque fichier. Git est réglé avec `core.autocrlf=true` (configuration système de Git pour Windows ; ni `.gitattributes`, ni réglage local ou global) : il compare et enregistre en LF, donc ce mélange ne crée pas de modification artificielle dans les différences. Seule conséquence connue : une future extraction de fichiers par Git (changement de branche, `reset`) les réécrirait en CRLF sur le disque, comme le 2026-11-20 (§7.2), sans changement de contenu pour Git. Rien n'a été modifié.
* **Non vérifié** : affichage sur téléphone. Sans session réelle, la garde d'espace ferme l'espace Société, et il n'a pas d'aperçu : **les écrans M4 ne peuvent pas encore être essayés dans Expo Go**. Le lecteur d'écran n'a pas été essayé non plus.

**Restent à faire** : lecture calculée du tableau de bord (route `/api/mobile/v1`, voie C/D) et branchement des fonctions SQL des commandes après la validation de la sécurité (ADR-076) ; scan du QR (dépendance à accepter) ; lot M4.1 si retenu ; essai sur téléphone dès qu'une session réelle sera possible.

**Validation technique (2026-11-27)** : le porteur du projet considère M4 comme techniquement validé (TypeScript sans erreur, 134 tests sur 134). Les écrans Société restent à essayer sur téléphone avec une vraie connexion.

### 7.10 Lot M5 — Espace Revendeur, priorité 2 (2026-11-27, ADR-080, essayé sur Expo Go et jugé conforme le 2026-11-27)
Lot suivant dans l'ordre validé (§7.4, ADR-072) : « Revendeur, priorité 2 : demandes, propositions, notifications » (le profil a été avancé au lot M3.1). Périmètre du Web : §2.4 R-02 (demande depuis une production), R-04 (invitation à formuler une demande hors zone), R-06 (mes demandes, formulaires, propositions, commande depuis une proposition) et R-08 (notifications). Mêmes conditions que les lots précédents : aucune connexion à Supabase, aucune donnée fictive hors de l'aperçu de développement (ADR-077), aucun changement du Web, de Supabase, d'Auth ni de Vercel, aucune migration, aucune commande Git, aucun export ni build Android, aucune dépendance ajoutée. Textes repris mot pour mot des fichiers du Web (vérifié par test).

| Écran | Fichier (`mobile/app/reseller/`) | Source Web | Contenu |
| :--- | :--- | :--- | :--- |
| Mes demandes | `(tabs)/demands.tsx` | `ResellerDemandsView.tsx`, `ResellerDemandCard.tsx` | « Exprimer une demande générale » ; compteurs après lecture réussie (Total exprimé, Demandes actives, Propositions reçues, Converties en commande) ; recherche (produit, province, ville, notes, société ciblée, production) ; filtres en feuille basse (type, statut, produit, « avec propositions ») ; cartes (vignette, catégorie, type, statut, volume recherché, accès aux propositions, lieu, période, production, société ciblée, notes) ; états vides du Web ; « Cycle de vie transparent ». Retour sur l'onglet : relecture. |
| Fiche d'une demande | `demands/[id].tsx` | `ResellerDemandDetailDrawer.tsx` | Type, statut, date et référence ; « Consulter les propositions (N) », « Modifier » (générale active), « Annuler » (active, feuille « Retirer cette demande ? ») ; volume et propositions ; territoire, calendrier, production associée (« Voir la production »), société ciblée, notes ; résumé des propositions. Message du serveur affiché en tête après un enregistrement. |
| Exprimer / modifier une demande | `demands/new.tsx`, `demands/edit/[id].tsx` (`components/reseller/DemandForm.tsx`) | `DemandFormModal.tsx` | Produit (catalogue, recherche ; figé en modification), quantité, unité (6 unités du Web), pays, province, ville, période (début, date limite), société ciblée ou « Toutes les sociétés (ouvert au marché) », spécifications ; « Publier ma demande » ou « Enregistrer les modifications » ; saisie protégée (retour confirmé). Catalogue ou listes illisibles : avis et « Réessayer », publication bloquée si le catalogue manque. |
| Propositions reçues | `demands/proposals/[id].tsx` | `DemandResponsesModal.tsx` | Société, production, badge (En attente de votre décision, Commandée, Demande refusée), quantité, prix unitaire, montant, date, message ; « Accepter et Commander » pour une proposition en attente seulement. |
| Commander depuis une proposition | `demands/accept/[demandId]/[responseId].tsx` | `DemandResponsesModal.tsx` (formulaire) | « Confirmation de commande chez … » ; récapitulatif (production, quantité, prix unitaire, total à régler) ; province de livraison (obligatoire, celle de la demande par défaut), ville, adresse, notes ; « Confirmer et Commander (montant) » ; succès : numéro et montant **renvoyés par le serveur**, « Voir la commande », « Voir mes commandes ». Proposition absente ou déjà traitée : avis, aucun bouton de commande. |
| Demande sur production | `demands/production/[productionId].tsx` | `ProductionDemandModal.tsx` | Production (statut, société, volume total) ; volume souhaité dans l'unité de la production, province de destination (celle du revendeur par défaut), ville, période, notes ; « Envoyer ma demande » ; production fermée aux demandes : avis. |
| Notifications | `notifications.tsx` | `ResellerNotificationsView.tsx` | Pastille « N non lues » ou « Tout est à jour » ; « Tout marquer comme lu (N) » ; compteurs (Total alertes, Non lues, Campagnes annoncées, Commandes) ; onglets Toutes, Non lues, Propositions, Campagnes, Commandes avec leur nombre ; groupes Aujourd'hui, Hier, Cette semaine, Plus ancien ; cartes (icône et étiquette du type, titre, point « non lue », message, date) ; « Marquer lu » ; bouton d'action du Web vers l'écran mobile correspondant (adresse limitée à l'espace Revendeur, adresses Société ramenées, comme le Web). |

Points d'entrée ajoutés aux écrans validés (sans autre changement) : fiche production — « Faire une demande sur cette production » sans campagne ouverte, « Ou formuler une demande spécifique » ou « Formuler une demande sur ce produit » sous une campagne ouverte, si le serveur autorise la demande (`demandAllowed`) ; fiche campagne hors zone — « Exprimer une demande » vers « Mes demandes » (BR-ORD-02, comme le Web).

**Règles et garde-fous** :
* Une demande n'est pas une commande (Règle 3, BR-DEM-03) : types, contrats et écrans séparés ; la commande n'est créée que par le serveur, depuis une proposition, avec réservation du stock. Le mobile ne fait que proposer les actions que le Web propose (`domain/demands.ts`) ; le serveur refait tous les contrôles.
* Le prix affiché est renvoyé au serveur (`expectedUnitPrice`), qui refuse la commande s'il a changé ; le numéro et le montant affichés après succès sont ceux du serveur, jamais recalculés. CDF et USD ne sont jamais additionnés (aucun total entre propositions).
* Contrôles de saisie avec les messages exacts des actions du Web (`domain/validation/demand.ts`, comparés par test) ; une date illisible est signalée sur son champ et n'est jamais envoyée.
* Aucun faux zéro : compteurs, onglets et pastilles n'apparaissent qu'après une lecture réussie ; une liste de formulaire illisible vaut « indisponible », jamais « vide ».
* Notifications : marquées lues seulement après la réponse favorable du serveur ; en suivant une notification non lue, le marquage part en arrière-plan et un échec la laisse simplement non lue.
* Navigation : un onglet est rejoint par `router.navigate` (aucune pile d'onglets dupliquée), une fiche est ouverte par-dessus.
* Retours haptiques (ADR-075) : succès, avertissement (saisie à corriger) ou erreur après une publication, une modification, un retrait, une demande sur production, une commande et « Tout marquer comme lu » ; erreur seulement pour « Marquer lu » ; aucun dans un effet.

**Anomalies du Web relevées** (non corrigées, arbitrage requis avant le branchement) :
* **Société ciblée** : le formulaire du Web l'envoie, mais `createGeneralDemandAction` enregistre toujours `target_company_id: null` (`src/lib/actions/demands.ts:108`) et `updateDemandAction` l'ignore. Le mobile affiche le champ comme le Web et le transmet dans son contrat ; son effet réel dépendra du serveur.
* **Période d'une demande sur production** : le Web propose « Période de livraison souhaitée », mais `createProductionDemandAction` n'enregistre pas `target_period_start`. Même traitement sur le mobile.
* **Propositions comptées** : le Web compte toutes les réponses, refusées comprises, dans « Propositions reçues » et sur les cartes ; le mobile fait de même (testé).
* **Repli du nom de production** : le Web écrit « Production réelle » ou « non précisée » selon l'écran ; le mobile écrit « non précisée » dans les cartes, et le nom du produit dans le récapitulatif de commande, comme le Web.

**Écarts assumés** (à valider) :
* Dates saisies au clavier (JJ/MM/AAAA) faute de calendrier natif (§5.7, dépendance proposée).
* Provinces du formulaire de demande générale limitées au pays choisi (le Web les propose toutes) ; listes de la commande et de la demande sur production : toutes les provinces, comme le Web.
* Filtre « Produit » construit sur les produits des demandes lues ; aucun produit présélectionné dans le formulaire.
* Actions de la carte (modifier, annuler) placées sur la fiche ; badges du résumé de la fiche en libellés plutôt qu'en codes bruts ; dates des notifications avec l'année.
* Après une demande sur production : ouverture de la fiche de la demande avec le message du serveur (le Web referme la fenêtre et affiche le message).
* Aperçu de démonstration (ADR-077) étendu aux écrans du lot (§5.4).

**Tests (2026-11-27)** :
* `npm test` (`node --test`, un fichier à la fois, sous surveillance de l'espace sur C:) : **161 tests réussis sur 161** (134 précédents conservés, 27 ajoutés) :
  - `tests/demands.test.mjs` (10) : libellés comparés aux fichiers de `src/components/demands/` du Web ; modifier, retirer, commander ; badges ; montant ; compteurs ; recherche ; filtres ; produits ; textes composés ;
  - `tests/demand-validation.test.mjs` (10) : messages comparés à `src/lib/actions/demands.ts` et `orders.ts` ; unités comparées à `DemandFormModal.tsx` ; quantité ; dates (formats, dates inexistantes, année bissextile) ; demande générale (création, modification) ; demande sur production ; province de livraison ;
  - `tests/notifications.test.mjs` (7) : libellés, étiquettes et libellés d'action comparés à `ResellerNotificationsView.tsx` ; onglets et compteurs ; pastille ; adresse limitée à l'espace Revendeur ; pages de repli ; groupes par date ;
  - `tests/routes.test.mjs` : six écrans empilés ajoutés ; `tests/haptics.test.mjs` : cinq fichiers ajoutés à la liste ; `tests/preview.test.mjs` : contrats demandes et notifications « non connectés », écritures refusées dans l'aperçu, bandeau sur les nouveaux écrans, composants Revendeur passant par `useServices()`.
* `tsc --noEmit` (Node portable de D:, tas limité à 1 Go, arrêt si C: < 450 Mo) : **code 0, aucune erreur** (15 s ; C: au plus bas 875 Mo pendant la vérification, fichier d'échange) ; les 19 fichiers du lot figurent dans le programme vérifié (`--listFilesOnly`).
* Fins de ligne : les 33 fichiers mobiles créés ou modifiés sont en LF (aucun CR).
* **Non vérifié** : affichage sur téléphone, lecteur d'écran.

**Essai sur Expo Go (aperçu de démonstration)** : accueil → « Aperçu de l'espace Revendeur (démonstration) » → onglet « Demandes » : compteurs, recherche, filtres, cinq cartes → carte « Maïs blanc » : fiche, « Consulter les propositions (3) » → « Accepter et Commander » sur la proposition en USD : formulaire, puis « Confirmer et Commander » → avis « aperçu » (rien n'est envoyé) ; même parcours en CDF ; proposition refusée : aucun bouton → « Modifier » : formulaire prérempli, produit figé ; date « 31/02/2027 » : erreur sous le champ → « Annuler » : feuille de retrait, puis avis « aperçu » → « Exprimer une demande générale » : catalogue, provinces du pays, société ciblée → fiche production « Maïs blanc » : « Ou formuler une demande spécifique » → formulaire de demande sur production ; « Haricot rouge » (campagne hors zone) : « Formuler une demande sur ce produit » ; « Riz paddy » (planifiée) : « Cette production n'est pas encore ouverte aux demandes » → fiche « Campagne de démonstration — Haricot rouge » (hors zone) : « Exprimer une demande » → menu « Plus » → « Notifications » : six notifications réparties en quatre groupes, onglets, « Marquer lu » et « Tout marquer comme lu » refusés avec un avis, bouton d'action vers « Mes demandes », « Campagnes » ou la commande `DEMO-0002`.

**Restent à faire** : arbitrage des anomalies du Web ci-dessus ; branchement après la validation de la sécurité (ADR-076) : route `/api/mobile/v1` pour la création des demandes (voie C), table `demands` sous RLS (voie B), `create_order_from_demand_response` et table `notifications` (voie A) ; notifications push (D, hors V1 mobile) ; calendrier natif si la dépendance est acceptée ; essai sur téléphone avec l'aperçu, puis avec une vraie connexion.

**Essai sur téléphone (2026-11-27)** : le porteur du projet a essayé le lot M5 dans Expo Go avec l'aperçu de démonstration : « tout fonctionne » ; il a demandé de passer au lot suivant (§7.11). Reste l'essai avec une vraie connexion.

### 7.11 Lot M6.1 — Espace Société, priorité 2 : demandes du marché, notifications, profil (2026-11-27, ADR-081, essayé sur Expo Go et jugé conforme le 2026-11-28)
Lot suivant dans l'ordre validé (§7.4, ADR-072) : M6, « Société, priorité 2 ». Le porteur du projet a retenu le 2026-11-27 une première partie, **« Demandes, notifications, profil »** (§2.3 S-04, S-07 et S-08 hors logo et mot de passe) ; productions, campagnes et catalogue (S-02, S-03, S-05 : formulaires longs, photos, voie C) restent pour la suite de M6. Il a aussi accepté d'**étendre l'aperçu de démonstration à l'espace Société** (ADR-081, modifie l'ADR-079 ; §5.4 point 7), ce qui rend essayables dans Expo Go les écrans de ce lot et ceux du lot M4. Mêmes conditions que les lots précédents : aucune connexion à Supabase, aucune donnée fictive hors de l'aperçu de développement, aucun changement du Web, de Supabase, d'Auth ni de Vercel, aucune migration, aucune commande Git, aucun export ni build Android, aucune dépendance ajoutée. Textes repris mot pour mot des fichiers du Web (vérifié par test).

| Écran | Fichier (`mobile/app/company/`) | Source Web | Contenu |
| :--- | :--- | :--- | :--- |
| Demandes du marché | `demands.tsx` | `app/dashboard/company/demands/page.tsx`, `MarketDemandsAnalysisView.tsx` | Description au nom de la société ; avis distincts si l'analyse ou le catalogue, les productions ou les provinces sont illisibles ; indicateurs après lecture réussie (Volume total recherché **par unité**, Provinces en demande, Produits ciblés) ; onglets « Demandes générales » et « Analyse territoriale » avec leur nombre ; recherche ; filtres produit et province de livraison en feuille basse ; nombre de résultats et « Voir toutes les demandes ». Cartes : vignette, catégorie, « Demande exprimée », volume recherché, province et ville, période, « Ciblé : … », notes, productions compatibles (ou « Productions non vérifiées », ou aucune), réponse déjà enregistrée ; « Examiner », « Répondre », refus (boîte de confirmation avec le texte du Web, demande retirée de la liste). Analyse territoriale en lignes par province (produit, catégorie, nombre de demandes, volume, « Demandes actives »), total et volume par unité ; « Prêt à lancer une campagne commerciale ? » vers les productions ; « Comment fonctionnent les demandes du marché ? ». |
| Fiche d'une demande | `demands/[id].tsx` | `demands/[id]/page.tsx`, `CompanyDemandDetailView.tsx` | Référence, titre, statut ; produit, date de publication, quantité, destination, période (« Dès disponibilité de la récolte » sans date), précisions du revendeur ; profil du revendeur (dénomination, localité, typologie) ; puis la réponse déjà enregistrée (titre, conditions, production, message, pastille selon le statut) ou l'accès au formulaire : productions compatibles, ou « Aucune production disponible pour ce produit » avec « Gérer mes productions » ; proposition bloquée si la réponse existante n'a pas pu être vérifiée ou si les productions sont illisibles. Message du serveur affiché en tête après une proposition. |
| Formuler une proposition | `demands/propose/[id].tsx` | `CompanyDemandProposalModal.tsx` | Récapitulatif (produit, demande, destination, notes) ; production réelle du produit demandé (titre, stade, volume), quantité (celle de la demande par défaut) et prix unitaire dans l'unité de la production, devise CDF ou USD (USD présélectionnée, comme le Web), montant total et détail pendant la saisie, message ; « Transmettre ma proposition » ; saisie protégée (retour confirmé). Réponse déjà enregistrée : avis factuel (le serveur décide). Aucune production compatible : avis et « Gérer mes productions ». |
| Notifications | `notifications.tsx` | `CompanyNotificationsView.tsx` | « Tout marquer comme lu (N) » ; onglets Toutes, Non lues, Demandes du marché (« exprimées par les revendeurs »), Commandes reçues (« passées par les revendeurs »), Campagnes avec leur nombre (NAV-06 du Web) ; recherche (titre, message) ; groupes Aujourd'hui, Hier, Cette semaine, Plus anciennes avec leur nombre ; cartes (icône et étiquette du type, « Non lue », titre, message, date) ; « Marquer comme lue » ; bouton d'action du Web vers l'écran mobile correspondant (adresses limitées à l'espace Société, adresses Revendeur ramenées, comme le Web) ; états vides du Web. |
| Profil de la société | `profile.tsx` | `CompanyProfileView.tsx` | En-tête (logo ou initiales, nom, « Vérifiée » ou « Société inscrite sur la plateforme », identifiant public, responsable, ville et province, « Membre depuis ») ; les quatre onglets du Web en sections : présentation, informations et statut de vérification ; coordonnées (téléphone et e-mail de la société, sinon ceux du compte, comme le Web ; appel et courriel en un appui) et implantation ; activité (productions, campagnes, commandes reçues, « Indisponible » si illisible ; transparence des données) ; responsable du compte, session, identifiant et e-mail de connexion ; « Se déconnecter de l'espace Société ». |
| Modifier le profil | `profile/edit.tsx` | `CompanyEditProfileDrawer.tsx` | Raison sociale (obligatoire, 2 caractères au moins), présentation, téléphone, e-mail, ville, adresse ; « Enregistrer les modifications » ; saisie protégée. |

**Règles et garde-fous** :
* Une demande n'est pas une commande (Règle 3, BR-DEM-03) ; une proposition lie la demande à une production réelle de la société, aucun stock n'est réservé avant qu'un revendeur la commande. Le serveur refait tous les contrôles (production de la société, même produit, demande ouverte) ; ses messages sont affichés tels quels.
* Contrôles de saisie avec les messages exacts de `createDemandProposalAction` (`domain/validation/proposal.ts`, comparés par test) ; la saisie accepte « 12,5 » comme « 12.5 » et envoie un nombre.
* Volumes jamais additionnés entre unités (BR-FIN-04) : `groupQuantitiesByUnit`, copie testée de `unitSeries.ts` du Web.
* Aucun faux zéro : indicateurs, onglets, compteurs et activité du profil n'apparaissent qu'après une lecture réussie ; chaque lecture secondaire illisible a son avis.
* Productions compatibles : filtrage strict sur le produit demandé, comme le Web ; « Répondre » désactivé si les productions n'ont pas pu être lues.
* Droits de modification du profil : décidés par le serveur (propriétaire, administrateur ou créateur, SEC-15), rappelés sans rôle supposé.
* Notifications : mêmes règles que le lot M5 (marquées lues après réponse favorable du serveur, marquage en arrière-plan en suivant une notification).
* Retours haptiques (ADR-075) : succès ou erreur après un refus, une proposition, « Tout marquer comme lu » et une modification du profil ; avertissement pour une saisie à corriger ; erreur seulement pour « Marquer comme lue » ; léger quand l'onglet change (pastilles) ; aucun dans un effet.

**Anomalies du Web relevées** (non corrigées, arbitrage requis avant le branchement ; traitées le 2026-11-29 par l'ADR-083, §7.15) :
* **Date de livraison estimée** : le formulaire de proposition du Web la demande (`estimated_delivery_date`), mais `createDemandProposalAction` ne l'enregistre pas. Le mobile ne l'affiche pas.
* **Refus qui revient** : le Web retire la demande refusée de la liste affichée, mais `getCompanyGeneralDemands` n'exclut pas les demandes refusées par la société : elle réapparaît au rechargement. Le mobile fait de même pendant la visite et affiche « Vous avez refusé cette demande » sur la carte quand elle revient.
* **Typologie supposée** : la fiche du Web affiche « Grossiste » quand la typologie du revendeur manque (`reseller_type || "wholesaler"`) ; le mobile affiche « Revendeur ».
* **Rôle écrit en dur** : la section Sécurité du profil Web affiche « Propriétaire du compte » sans le lire ; le mobile rappelle que le serveur vérifie les droits.
* **Pays de repli** : le Web affiche « RDC » (fiche d'une demande) ou « République Démocratique du Congo » (profil) quand le pays manque ; le mobile n'affiche rien sur la fiche et « Non renseigné » sur le profil.

**Écarts assumés** (à valider) :
* Analyse territoriale en lignes plutôt qu'en tableau (§2.3 S-04) ; fiche et proposition en écrans plutôt qu'en fenêtres.
* Logo et mot de passe : sur le Web pour l'instant (§5.7), signalés sans bouton factice ; « Copier l'identifiant » remplacé par la sélection à l'appui long.
* Après une proposition : ouverture de la fiche de la demande avec le message du serveur (le Web referme la fenêtre).
* Onglets en pastilles (`ChipTabs`, lot M4) : légende facultative sous le libellé, pour les puces NAV-06.

**Tests (2026-11-27)** :
* `npm test` (`node --test`, un fichier à la fois, sous surveillance de l'espace sur C:) : **185 tests réussis sur 185** (161 précédents conservés, 24 ajoutés) :
  - `tests/market-demands.test.mjs` (11) : textes comparés aux fichiers du Web (liste, fiche, proposition, pages) ; messages, plafond et devises de `createDemandProposalAction` ; recherche et filtres ; **totaux par unité identiques à `groupQuantitiesByUnit` de `unitSeries.ts`** (module du Web chargé par un chemin calculé, §7.9) ; indicateurs ; productions compatibles ; période ; typologie ; affichage des réponses ; saisie des nombres ; contrôles de la proposition ; montant pendant la saisie ;
  - `tests/company-notifications.test.mjs` (8) : libellés, onglets et légendes, étiquettes et libellés d'action comparés à `CompanyNotificationsView.tsx` ; compteurs ; recherche ; groupes « Plus anciennes » ; adresse ramenée à l'espace Société et pages de repli du Web ; adresse du Web vers l'écran mobile ;
  - `tests/company-profile.test.mjs` (5) : textes du profil et du formulaire comparés au Web (hors textes propres au mobile) ; vérification ; coordonnées de repli ; raison sociale ;
  - `tests/routes.test.mjs` : trois écrans empilés ajoutés ; `tests/haptics.test.mjs` : quatre fichiers ajoutés ; `tests/preview.test.mjs` : aperçu limité à l'espace choisi, écritures Société refusées, contrats « non connectés » (demandes du marché, profil Société), bandeau sur les dix écrans Société, écrans Société sans autre module d'aperçu que le bandeau.
* `tsc --noEmit` (Node portable de D:, tas limité à 1 Go, arrêt si C: < 450 Mo) : premier passage, 6 erreurs **dans `src/lib/utils/unitSeries.ts` du Web** seulement (même cause qu'au lot M4 : module importé par un test et vérifié avec `noUncheckedIndexedAccess`) ; import du test remplacé par un chemin calculé ; second passage : **code 0, aucune erreur** (C: au plus bas 673 Mo).
* Fins de ligne : les 38 fichiers mobiles créés ou modifiés sont en LF (comptage des octets CR).
* **Non vérifié** : affichage sur téléphone, lecteur d'écran.

**Essai sur Expo Go (aperçu de démonstration)** : accueil → « Aperçu de l'espace Société (démonstration) » → tableau de bord de « Société de démonstration A » (bandeau d'aperçu) → onglet « Commandes » : commandes `DEMO-…`, fiche, « Changer le statut » refusé avec un avis ; livraison : `DEMO-0003` (prête) trouvée, confirmation refusée avec un avis ; `DEMO-0001` (en attente) : message du Web, aucun bouton ; autre numéro : réponse neutre → menu « Plus » → « Demandes du marché » : indicateurs (volume par unité), quatre cartes (dont « Ciblé : Société de démonstration A », une proposition en attente, une demande refusée), recherche, filtres, onglet « Analyse territoriale » (cinq lignes) ; refus d'une carte : boîte de confirmation, puis avis « aperçu » → « Examiner » sur « Maïs blanc » (Kinshasa) : fiche, deux productions compatibles → « Formuler une proposition commerciale » : production, quantité, prix (ex. 430), devise, montant calculé ; « Transmettre ma proposition » → avis « aperçu » ; retour : confirmation d'abandon → fiche « Maïs blanc » (Kwilu) : proposition transmise et ses conditions → fiche « Haricot rouge » : revendeur sans dénomination ni typologie (« Revendeur ») → « Notifications » : six notifications en quatre groupes, onglets avec légendes, recherche ; « Marquer comme lue » et « Tout marquer comme lu » refusés avec un avis ; boutons d'action vers une commande, une demande ou la liste → « Profil de la société » : sections, e-mail de repli (celui du compte, en `.invalid`), téléphone « Non renseigné », « Indisponible » pour les campagnes → « Modifier le profil » : raison sociale d'un caractère refusée sous le champ ; enregistrement refusé avec un avis.

**Restent à faire** : arbitrage des anomalies du Web ci-dessus ; branchement après la validation de la sécurité (ADR-076) : lectures des demandes du marché, de l'analyse territoriale et du profil, refus (voie B), proposition (voie C, notification par le serveur), modification du profil (voie à arbitrer) ; logo et mot de passe (voie C, dépendance `expo-image-picker`) ; suite de M6 (productions, campagnes, catalogue) ; essai sur téléphone avec l'aperçu, puis avec une vraie connexion.

**Essai sur téléphone (2026-11-28)** : le porteur du projet a essayé le lot M6.1 dans Expo Go avec l'aperçu de démonstration : « Tous les parcours essayés fonctionnent correctement » ; il a demandé de réaliser ensemble M6.2 et M6.3 (§7.12 à §7.14). Reste l'essai avec une vraie connexion.

### 7.12 Lot M6.2 — Espace Société, priorité 2 : catalogue produits et productions (2026-11-28, ADR-082, en attente de validation)
Suite de M6 (§7.4), demandée le 2026-11-28 avec M6.3 en une seule mission : « catalogue, productions et campagnes ». Périmètre du Web : §2.3 S-02 (catalogue produits) et S-03 (productions et récoltes, cycles, statuts, visibilité, analyse des demandes). Mêmes conditions que les lots précédents : aucune connexion à Supabase, aucune donnée fictive hors de l'aperçu de développement, aucun changement du Web, de Supabase (migrations, RPC, RLS, données), d'Auth ni de Vercel, aucune opération Git, aucun export ni build Android, aucune dépendance ajoutée, Node portable de D:. Textes repris mot pour mot des fichiers du Web (vérifié par test ; textes propres au mobile listés dans les tests).

| Écran | Fichier (`mobile/app/company/`) | Source Web | Contenu |
| :--- | :--- | :--- | :--- |
| Catalogue produits | `products.tsx` (ouvert depuis « Plus », le tableau de bord et les productions) | `CompanyProductsView.tsx`, `CompanyProductCard.tsx`, `products/page.tsx` | Description au nom de la société, « Associer un produit » ; indicateurs après lecture réussie (Productions liées, Volume total déclaré **par unité**, sans conversion) ; pastilles Tous / Actifs / Archivés avec leur nombre ; recherche (produit, variété, catégorie, unité) ; filtre de catégorie en feuille basse. Carte : vignette, nom propre ou du référentiel, « Réf. catalogue », Actif ou Archivé, produit privé, unité, nombre de cycles et volume déclaré cumulé ; « Modifier », « Archiver » ou « Réactiver », « Supprimer » (boîte de confirmation avec le texte du Web, différent si des cycles sont rattachés). États vides du Web ; avis « Photo et notes internes » (indisponibles sur le mobile). |
| Ajouter un produit | `products/add.tsx` | `AddProductDrawer.tsx` | Deux étapes (BR-PROD-05) : recherche dans le référentiel national (catégories en pastilles, nombre de références, « Aucun produit correspondant dans le catalogue officiel ») → configuration (dénomination propre, unité obligatoire parmi les six du Web, description) ; ou produit personnalisé strictement privé (nom, catégorie, unité par défaut, dénomination, description générale). Message du serveur affiché après l'envoi. |
| Modifier un produit | `products/edit/[id].tsx` | `EditProductDrawer.tsx` | Référence officielle (lecture seule), unité du catalogue, cycles rattachés et volume cumulé ; dénomination, unité, description ; « Enregistrer » ; saisie protégée. |
| Productions & récoltes | `(tabs)/productions.tsx` | `CompanyProductionsView.tsx`, `ProductionCard.tsx`, `productions/page.tsx` | Description, nombre enregistré, « Nouvelle production », « Catalogue produits » ; pastilles Toutes / En champ / Récoltées / Avec campagne avec leur nombre ; recherche (titre, produit, variété, localisation) ; filtres statut et produit en feuille basse. Carte : vignette, statut, Public / Privé, produit, lieu, volume, semis et récolte (ou « Calendrier saisonnier non renseigné »), campagnes et demandes rattachées, « Prête pour commercialisation » (récoltée, sans campagne active) ; « Modifier », « Campagne » (récoltée seulement). Vides du Web (« Configurez d'abord votre catalogue produits », « Aucune production enregistrée pour le moment. ») ; produits illisibles : avis du Web, et sans production, écran en panne (« Lecture des produits de la société impossible »), comme la page du Web. |
| Fiche d'une production | `productions/[id].tsx` | `ProductionDetailView.tsx` | Photo, statut, « Campagne active », produit, titre, lieu ; visibilité (case et ligne d'état, verrou expliqué) ; volume, saison, conditions culturales ; cycle de vie (Planifiée, En culture, Récoltée ; bouton du statut courant désactivé, messages des verrous) ; « Créer une campagne commerciale » (récoltée) ou la règle de mise en vente ; analyse des demandes actives (par unité, provinces avec leur part ; « indisponible » si illisible) ; « Modifier », « Archiver » (masqué si déjà archivée, désactivé si engagée), « Supprimer » (confirmation du Web). Message du serveur affiché en tête après une déclaration. |
| Déclarer / modifier une production | `productions/new.tsx`, `productions/edit/[id].tsx` (`components/company/ProductionFormView.tsx`) | `ProductionForm.tsx`, `productions/new` et `[id]/edit` | Produit cultivé (produits actifs ; figé en modification, produit archivé conservé), intitulé et site de culture préremplis comme le Web, volume prévisionnel, unité (cinq unités du Web ; unité inconnue conservée), statut, visibilité publique, conditions culturales, mois de plantation et de récolte (aperçu de la saison) ; verrous de l'unité, du statut et de la visibilité avec les messages du Web ; photo : avis (sur le Web pour l'instant ; photo existante conservée) ; sans produit : avis et accès au catalogue ; saisie protégée (textes du garde du Web). |

**Règles et garde-fous** :
* Produit ≠ production ≠ campagne (Règle 3, BR-PRD-02) : types, contrats et écrans séparés ; une production se déclare depuis l'espace Société, jamais à l'inscription (Règle 1).
* Verrous d'une production (BR-PRD-04-bis, BR-PRD-06, BR-PRD-07) : copiés de `getProductionChangeBlocker` (`productionRules.ts`, comparé par test) — statut, archivage et visibilité figés tant qu'une campagne active ou suspendue en dépend ; unité figée tant qu'une campagne non annulée, une réservation en cours ou une proposition ouverte y est rattachée ; produit jamais changé après la création. Les drapeaux d'engagement viennent du serveur ; le déclencheur `guard_production_commitments` reste l'autorité.
* Archivage = statut « annulée » et retrait du flux public, comme `archiveProductionAction` ; suppression refusée par le serveur s'il existe un historique commercial (texte de confirmation du Web).
* Mise en vente : « Créer une campagne commerciale » seulement pour une production récoltée (BR-CMP-10).
* Volumes par unité, jamais additionnés entre unités (BR-FIN-04) ; analyse des demandes d'une production présentée par unité.
* Notes internes d'un produit : jamais lues ni écrites (`company_products.notes`, ADR-076 ; table privée de la migration 035, non appliquée) ; la recherche du catalogue ne les parcourt donc pas.
* Aucun faux zéro : indicateurs, pastilles et compteurs après une lecture réussie seulement ; listes du formulaire illisibles signalées.
* Retours haptiques (ADR-075) : succès, avertissement (saisie à corriger) ou erreur après une écriture ; jamais dans un effet.

**Anomalies du Web relevées** (non corrigées, arbitrage requis avant le branchement ; traitées le 2026-11-29 par l'ADR-083, §7.15) :
* **Analyse des demandes d'une production** : `getProductionDemandsAnalysis` (`src/lib/queries/demands.ts:393-424`) additionne les quantités de toutes les demandes, quelles que soient leurs unités, pour le total et les parts par province (contraire à BR-FIN-04). Le mobile présente l'analyse par unité.
* **Archiver depuis la carte** : `ProductionCard.tsx` reçoit `onArchive` (l.30, 39) et `CompanyProductionsView.tsx` le fournit (l.437), mais la carte n'affiche aucun bouton « Archiver ». Le mobile place « Archiver » et « Supprimer » sur la fiche.
* **Unités différentes** entre le catalogue (Tonne, Sac de 100, 50 ou 25 kg, Kilogramme, Carton, Panier) et les productions (Tonne(s), Sac(s) de 50 ou 100 kg, Kilogramme(s), Cageot(s), Carton(s)) : reprises telles quelles ; une unité enregistrée hors liste est affichée et conservée.

**Écarts assumés** (à valider) :
* Photos d'un produit et d'une production laissées sur le Web, signalées sans bouton factice (§5.7).
* Ajout d'un produit en écran plein (deux étapes) au lieu d'un tiroir ; actions « Archiver » et « Supprimer » d'une production sur la fiche.
* Recherche du catalogue sans les notes internes (non lues).

### 7.13 Lot M6.3 — Espace Société, priorité 2 : campagnes (2026-11-28, ADR-082, en attente de validation)
Périmètre du Web : §2.3 S-05 (liste, détail, assistant en cinq étapes, modification, statut, réouverture, report des dates, partage). Mêmes conditions que §7.12.

| Écran | Fichier (`mobile/app/company/`) | Source Web | Contenu |
| :--- | :--- | :--- | :--- |
| Campagnes | `(tabs)/campaigns.tsx` (remplace la rubrique « en préparation ») | `CompanyCampaignsView.tsx`, `CompanyCampaignCard.tsx` | Titre et description ; indicateurs après lecture réussie (Total, Actives, Volume actif **par unité**, Brouillons) ; recherche (titre, produit, production) ; « Nouvelle Campagne » ; pastilles Toutes, Actives, Brouillons, Suspendues, Clôturées, Annulées (statut **effectif**) avec leur nombre. Carte : catégorie, produit, titre, statut effectif, stock (total, réservé, disponible, taux), prix et devise, dates, destinations. Rappel du Web en pied de liste ; vides du Web (« Lancer ma première campagne », « Réinitialiser les filtres »). |
| Fiche d'une campagne | `campaigns/[id].tsx` | `CompanyCampaignDetailDrawer.tsx`, `CampaignShareActions.tsx` | Catégorie, produit, titre, statut effectif (« Statut calculé ») ; encadré « arrivée à échéance » ou « clôturée » avec l'aide du Web si la réouverture est possible ; partage (campagne effectivement active) ; stock (total, réservé, disponible, taux) ; tarification (prix par unité, quantité minimale si supérieure à 1) ; validité ; production rattachée (vers sa fiche) ; destinations (résumé actives, expirées, sans date limite ; ville, province, dates, dépôts ; « Reporter la date → » si permis) ; description ; « Voir les commandes de cette campagne » ; actions « Modifier », « Rouvrir », « Ouvrir » ou « Réactiver », « Suspendre », « Clôturer », « Annuler la campagne », chacune confirmée avec le texte du Web. Message du serveur affiché après une création. |
| Nouvelle campagne / modifier | `campaigns/new.tsx`, `campaigns/edit/[id].tsx` (`components/company/CampaignWizard.tsx`) | `CampaignForm.tsx`, `campaigns/new/page.tsx`, `campaigns/[id]/edit/page.tsx` | Assistant en cinq étapes, une par écran, barre de progression : 1. production récoltée (présélectionnée depuis une production ; figée en modification), disponibilité (disponible, engagé ; illisible : envoi bloqué), titre, quantité (≤ disponible, campagne modifiée exclue), prix unitaire, devise ; 2. ouverture, clôture (JJ/MM/AAAA), période de disponibilité, description ; 3. provinces desservies (« Tout sélectionner », « Effacer », demandes observées par province ; illisibles : avis) ; 4. par destination : ville, date d'arrivée, date limite, dépôts (nom, commune, quartier, adresse, complément ; ajout et retrait) ; 5. récapitulatif et, à la création seulement, statut initial (brouillon ou publication). Contrôles par étape avec les messages du Web ; saisie protégée. Modification refusée (avis et retour à la fiche) pour une campagne annulée, clôturée ou à rouvrir, comme le Web. |
| Rouvrir la campagne | `campaigns/reopen/[id].tsx` | `ReopenCampaignDialog.tsx` | Règles de réouverture du Web ; nouvelle date de fin générale (obligatoire si l'ancienne est dépassée) ; dates limites par destination (au moins une à reporter si toutes sont expirées) ; contrôles de `campaignReopenRules.ts` ; seules les dates limites changées sont envoyées. |
| Reporter la date | `campaigns/dates/[id].tsx` | `CompanyCampaignDetailDrawer.tsx` (report d'une destination) | Nouvelle date d'arrivée et date limite (préremplies), impact sur les revendeurs ; dates non passées. |

Point d'entrée ajouté à un écran validé : l'onglet « Commandes » (lot M4) accepte un filtre de campagne présélectionné par « Voir les commandes de cette campagne » ; une campagne sans commande reçue reste dans le filtre (liste vide, jamais un autre filtre).

**Règles et garde-fous** :
* Campagne ≠ production ≠ commande (Règle 3, BR-CMP-01, BR-PRD-02) ; une campagne naît d'une production récoltée seulement, même en brouillon (BR-CMP-10).
* Statut affiché = statut effectif (BR-CMP-06) : `effectiveCampaignStatus`, copie de `getEffectiveCampaignStatus` (`campaignStatus.ts`, comparée par test) ; actions selon le statut **enregistré**, comme le Web : « Ouvrir » (brouillon) ou « Réactiver » (suspendue), « Suspendre » et « Clôturer » (active), « Annuler » (ni clôturée ni annulée), report des dates (ni clôturée ni annulée), partage (effectivement active).
* Réouverture (BR-CMP-05-bis, BR-CMP-09, BR-CMP-14, BR-CMP-15) : jamais pour une campagne annulée ou encore ouverte ; date de fin obligatoire si dépassée, strictement postérieure à l'ancienne et au moins égale à aujourd'hui ; au moins une destination rouverte si toutes sont expirées (copie testée de `campaignReopenRules.ts`). Le serveur (`reopen_campaign`) revérifie la production récoltée, le volume et les droits.
* Volume (BR-CMP-03, BR-CMP-03-bis, BR-CMP-11) : quantité plafonnée au disponible renvoyé par le serveur (quantité − volume engagé, campagne modifiée exclue) ; jamais calculé sur le téléphone ; disponibilité illisible : envoi bloqué. Unité de la campagne = celle de la production (BR-CMP-13), jamais saisie.
* Quantité minimale : sans champ sur le Web ; 1 à la création, conservée en modification, comme `CampaignForm.tsx`.
* Partage : adresse publique renvoyée par le service (`publicLink`), jamais construite sur le téléphone ; feuille de partage du système.
* Aucun faux zéro ; CDF et USD jamais additionnés ; volumes par unité.
* Retours haptiques (ADR-075) : succès, avertissement ou erreur après une écriture, un partage échoué ou une saisie à corriger ; jamais dans un effet.

**Anomalies du Web relevées** (non corrigées, arbitrage requis avant le branchement ; traitées le 2026-11-29 par l'ADR-083, §7.15) :
* **Confirmation d'ouverture** : `CompanyCampaignDetailDrawer.tsx:182-187` affiche toujours « Réactiver la campagne ? », même pour « Ouvrir » un brouillon (l.531). Le mobile reprend le texte du Web.
* **Quantité minimale de commande** : enregistrée par `createCampaignAction` et `updateCampaignAction` (`campaigns.ts:313`, `:634`), mais `CampaignForm.tsx` n'offre aucun champ (valeur 1 ou valeur existante, l.85, 190, 624). Même comportement sur le mobile.

**Écarts assumés** (à valider) :
* Assistant en une étape par écran, y compris en modification (la page de modification du Web présente des sections) ; fiche, réouverture et report en écrans plutôt qu'en tiroir et fenêtres.
* Dates saisies au clavier (JJ/MM/AAAA), faute de calendrier natif (§5.7).
* Partage par la feuille du système ; « Copier le lien » et « Voir la page publique » non repris (pas d'`expo-clipboard`, aucune adresse du site configurée dans l'application). L'adresse publique viendra du service au branchement.
* « Voir les commandes de cette campagne » (texte propre au mobile) : accès direct au filtre de campagne qui existe dans les commandes reçues du Web.

### 7.14 Lots M6.2 et M6.3 — cohérence, non-régression, tests et essai (2026-11-28)
**Cohérence vérifiée** (données de l'aperçu et règles) :
* Catalogue ↔ productions : nombre de productions et volume déclaré par produit identiques aux productions (maïs blanc : 2 productions, 65 t ; haricot rouge : 1, 12 t ; arachide privée archivée : 0) ; un produit archivé n'est plus proposé pour déclarer une production, mais reste affiché sur une production existante.
* Productions ↔ campagnes : seule la production récoltée est proposée dans l'assistant ; ses trois campagnes, son volume engagé (38 t : campagne ouverte 30 t et brouillon 8 t ; la campagne clôturée n'engage plus) et son disponible (2 t) sont cohérents avec la règle A3 ; en modification, plafond de 32 t pour la campagne ouverte et de 10 t pour le brouillon (campagne modifiée exclue) ; verrous de la production engagée affichés.
* Campagnes ↔ commandes : réservé de la campagne ouverte (15,5 t) = commandes de démonstration non annulées ; disponible 14,5 t ; même chiffre au tableau de bord (corrigé : il indiquait 12,5 t) ; « Voir les commandes de cette campagne » ouvre les commandes `DEMO-…`.
* Statuts et transitions : statut effectif et actions par statut comparés au Web (matrice de cas dans `tests/company-campaigns.test.mjs`) ; verrous et cycle de vie des productions comparés à `productionRules.ts`.
* Navigation : onglets « Productions » et « Campagnes » rejoints par `router.navigate` ; fiches, formulaires et assistant empilés avec en-tête et retour (`app/company/_layout.tsx`) ; relecture au retour sur un écran ; liens du tableau de bord (lot M4) et des demandes du marché (lot M6.1) vers les productions inchangés.
* Notifications (lot M6.1, inchangé) : l'adresse d'une notification de campagne ou de production ouvre la liste correspondante, pas la fiche (`companyWebPathToTarget` ne relie que les commandes et les demandes ; comportement validé, verrouillé par `tests/company-notifications.test.mjs`). Relier ces adresses aux nouvelles fiches est une évolution possible, à décider.

**Tests (2026-11-28)** :
* `npm test` (`node --test`, un fichier à la fois, sous surveillance de l'espace sur C:) : **215 tests réussis sur 215** (185 précédents conservés, 30 ajoutés ; non-régression des lots M1 à M6.1 comprise) :
  - `tests/company-catalog.test.mjs` (6) : textes comparés aux fichiers du Web (vue, carte, ajout, modification, page, actions) hors textes propres au mobile ; unités ; nom affiché ; indicateurs et volume par unité ; recherche et filtres ; saisie ;
  - `tests/company-productions.test.mjs` (12) : textes comparés au Web (liste, carte, formulaire, fiche, page, actions, analyse, garde de saisie) ; messages des verrous et verrous comparés à `getProductionChangeBlocker` ; unités, statuts, filtres, cycle de vie, mois comparés à `MONTHS_FR` ; unité inconnue conservée ; valeurs par défaut ; contrôles de saisie ; préremplissage ; mise en vente ; indicateurs et filtres ; saisons comparées à `formatSeasonalPeriod` ; analyse par unité ;
  - `tests/company-campaigns.test.mjs` (12) : textes comparés à onze fichiers du Web (pluriels vérifiés avec des nombres réels) ; statut effectif et résumé des destinations comparés à `campaignStatus.ts` ; ouverture, réouverture et date de fin comparées à `campaignReopenRules.ts` (matrice de cas) ; actions ; indicateurs et pastilles ; assistant (valeurs par défaut, contrôles par étape, charge envoyée, préremplissage) ; report et réouverture ;
  - `tests/helpers/aliases.mjs` : alias `@/` et imports sans extension, pour charger `src/domain/` sous Node sans dépendance ;
  - `tests/routes.test.mjs` : dix écrans empilés ajoutés ; `tests/haptics.test.mjs` : neuf fichiers ajoutés ; `tests/preview.test.mjs` : contrats « non connectés » (catalogue, productions, campagnes), écritures et partage refusés dans l'aperçu, bandeau sur les nouveaux écrans et composants, espace Revendeur sans service Société.
* `tsc --noEmit` (Node portable de D:, tas limité, arrêt si C: < 450 Mo) : **code 0, aucune erreur** (dernier passage après les corrections des données de l'aperçu ; C: au plus bas 1 413 Mo).
* Fins de ligne : les 40 fichiers mobiles créés ou modifiés sont en LF (comptage des octets CR).
* Incident : pendant le développement, un remplacement de texte (`node -e`) a été lancé une fois avec le Node du système (C:) au lieu du Node portable ; sans effet sur le projet (aucune installation, aucun cache), signalé au porteur du projet.
* **Non vérifié** : affichage sur téléphone, lecteur d'écran, feuille de partage du système.

**Essai sur Expo Go (aperçu de démonstration)** : accueil → « Aperçu de l'espace Société (démonstration) » → menu « Plus » → « Catalogue produits » : indicateurs (3 productions liées, 77 tonnes), pastilles Tous / Actifs / Archivés, recherche « haricot », filtre de catégorie ; « Archiver » sur le maïs : avis « aperçu » ; « Supprimer » sur le maïs : texte « rattaché à 2 cycle(s) » ; « Réactiver » sur l'arachide : avis « aperçu » → « Associer un produit » : recherche, catégories, choix « Manioc doux », configuration (unité obligatoire), envoi refusé avec un avis ; « Créer un produit personnalisé privé » : encadré privé ; « Modifier » sur le maïs : référence, 2 cycles, enregistrement refusé → onglet « Productions » : pastilles (Toutes 3, En champ 2, Récoltées 1, Avec campagne 1), recherche, filtres → carte « Maïs blanc de démonstration — récolte 2026 » : fiche, verrous (statut et visibilité), « Campagne active », analyse des demandes par unité, « Archiver » désactivé ; « Supprimer » : confirmation, avis « aperçu » → carte « Haricot rouge de démonstration » (privée, en culture) : changer le statut ou rendre publique → avis « aperçu » ; « Créer une campagne commerciale » remplacé par la règle de mise en vente → « Nouvelle production » : produits actifs seulement, intitulé prérempli au choix du produit, mois de plantation et de récolte, retour : confirmation d'abandon ; envoi refusé → « Modifier » la production récoltée : produit figé, unité et statut verrouillés → onglet « Campagnes » : indicateurs, pastilles, recherche → « Campagne de démonstration — Maïs blanc » : statut, stock 30 / 15,5 / 14,5 t, destinations, « Partager » refusé avec un avis, « Voir les commandes de cette campagne » → commandes `DEMO-…` filtrées ; « Suspendre » : confirmation, avis « aperçu » ; « Reporter la date → » : formulaire prérempli, date passée refusée par un avis d'erreur, envoi refusé → brouillon « Kwilu » : « Ouvrir » (confirmation « Réactiver la campagne ? », texte du Web), « Modifier » : assistant prérempli, plafond 10 t (« 12 » refusé), étapes 1 à 5, envoi refusé → campagne clôturée « saison précédente » : encadré, « Modifier » indisponible, « Rouvrir » : règles, nouvelle date obligatoire, envoi refusé → « Nouvelle Campagne » : production récoltée seule, disponible 2 t, « 3 » refusé, cinq étapes, statut initial, envoi refusé ; même assistant ouvert depuis la carte de la production récoltée (« Campagne ») avec la production présélectionnée.

**Restent à faire** : validation du porteur du projet et essai sur téléphone ; arbitrage des anomalies du Web (§7.12, §7.13) ; décision sur les liens des notifications de campagne et de production ; branchement après la validation de la sécurité (ADR-076) : lectures sous RLS (catalogue, productions, campagnes, analyse), `get_productions_campaign_availability`, voies B (statut, visibilité, archivage des produits et des productions), C (produits et productions avec photo, suppression, création et statut des campagnes avec notification) et A (`update_campaign_with_destinations`, `reopen_campaign`, `update_destination_arrival_date`), adresse publique des campagnes ; photos (`expo-image-picker`) et calendrier natif si les dépendances sont acceptées ; notes internes après la migration 035.

### 7.15 Mission corrective transversale Web + Mobile (2026-11-29, ADR-083, en attente de validation)
Correction des dix anomalies relevées aux lots M6.1 à M6.3 (§7.12, §7.13), côté Web et côté mobile, sans migration ni changement de Supabase. Causes, arbitrages et propositions de migration : ADR-083.

**Côté mobile** :
* **A2** : `visibleMarketDemands` (`src/domain/marketDemands.ts`) exclut à chaque lecture une demande que la Société a refusée (`myResponse.status = "refused"`), comme `getCompanyGeneralDemands` du Web, et celles refusées pendant la visite ; écran `app/company/demands.tsx`. Aperçu : la demande refusée (manioc, 120 sac 50kg) n'apparaît plus ; tableau de bord de démonstration aligné (3 demandes actives, 23 t).
* **A5** : `resellerLocationLabel` (`src/domain/companyOrders.ts`) n'affiche plus « RDC » par défaut, mais « Localisation non renseignée », comme `formatLocation` du Web.
* **B1** : analyse des demandes d'une production déjà ventilée par unité ; tri par nom aligné sur le Web (insensible à la casse) et test de parité avec `buildDemandAnalysisByUnit`.
* **B3** : liste unique `src/domain/units.ts` (copie de `src/lib/utils/units.ts` du Web, comparée par test) pour le catalogue, les productions et les demandes : `tonne`, `sac_100kg`, `sac_50kg`, `sac_25kg`, `kg`, `carton`, `panier`, `cageot`. Une valeur hors liste reste proposée en tête, telle quelle.
* **B4** : action `open` et confirmation « Ouvrir la campagne ? » pour un brouillon (`openingAction`, `CAMPAIGN_CONFIRMS.open`) ; « Réactiver la campagne ? » réservée à une campagne suspendue.
* **B5** : champ « Quantité minimale par commande » à l'étape 1 de l'assistant (`CampaignWizard.tsx`), ligne au récapitulatif, valeur reprise en modification ; contrôle `parseMinOrderQuantity` (copie du Web comparée par test) ; `CampaignDraft.minOrderQuantity` devient `minOrderQuantityText`.
* **A1, A3, A4** : rien à corriger sur le mobile (aucun champ de date, typologie et rôle déjà neutres) ; tests existants conservés.

**Vérifications (2026-11-29)** :
* `npm test` (Node 24 portable, `--test-concurrency=1`) : **218 tests réussis sur 218** (215 précédents ; 3 ajoutés : A2 dans `market-demands`, B1 dans `company-productions`, B5 dans `company-campaigns` ; tests des unités, des commandes et des campagnes mis à jour, dont celui qui verrouillait la confirmation commune corrigée par B4).
* `tsc --noEmit` (tas limité, arrêt si C: < 450 Mo) : **code 0, aucune erreur**.
* Fins de ligne : fichiers mobiles créés ou modifiés en LF (0 octet CR).
* **Non vérifié** : affichage sur téléphone (Expo Go non lancé, à la demande de la mission).

**Essai sur Expo Go (aperçu de démonstration, à faire par le porteur du projet)** :
1. Accueil → « Aperçu de l'espace Société (démonstration) » → tableau de bord, carte « Demandes reçues » : 3 active(s), 2 sans proposition, « Volume exprimé » 23 t seulement (plus de « sac 50kg »).
2. Menu « Plus » → « Demandes du marché » : 3 demandes (maïs blanc 10 t, haricot rouge 8 t, maïs blanc 5 t avec proposition) ; la demande de manioc refusée n'apparaît plus, ni après un retour sur l'écran.
3. Onglet « Commandes » → une commande → « Territoire d'activité » : ville et province du revendeur (aucun « RDC » ajouté).
4. Onglet « Productions » → « Maïs blanc de démonstration — récolte 2026 » → analyse des demandes : un total par unité, parts par province seulement quand une seule unité est en jeu.
5. « Nouvelle production » → choisir un produit → liste « Unité » : 8 unités (Tonne (t), Sac de 100 kg, Sac de 50 kg, Sac de 25 kg, Kilogramme (kg), Carton, Panier, Cageot), unité du produit présélectionnée.
6. Menu « Plus » → « Catalogue produits » → « Associer un produit » puis « Modifier » : même liste de 8 unités.
7. Onglet « Campagnes » → brouillon « Kwilu » → « Ouvrir » : titre « Ouvrir la campagne ? », texte « Le brouillon sera publié… », bouton « Ouvrir la campagne » ; confirmer : avis « aperçu » (aucune écriture).
8. Même brouillon → « Modifier » → étape 1 : « Quantité minimale par commande (tonne) » à 1 ; saisir 0 → « La quantité minimale de commande doit être strictement positive. » ; saisir 9 (quantité 8) → « … ne peut pas dépasser la quantité mise en vente. » ; vider le champ → étape suivante acceptée ; étape 5 : « Quantité minimale par commande : 1 t ».
9. « Nouvelle Campagne » : champ à 1 par défaut ; campagne ouverte → « Modifier » : champ prérempli à 2.
10. Accueil → aperçu de l'espace Revendeur → « Mes demandes » → nouvelle demande : liste « Unité » de 8 unités.

**Restent à faire** : validation du porteur du projet, essai sur Expo Go (étapes ci-dessus) et sur le Web avec de vrais comptes ; décision sur la migration de la date de livraison estimée (A1) et sur l'harmonisation éventuelle des anciennes unités (ADR-083).

**Clôture (2026-11-29)** : essais physiques réussis par le porteur du projet sur Expo Go et sur le Web (comptes de test), fonctionnement confirmé ; TypeScript Web complet : 0 erreur. Restent : la migration et la reprise de A1 sur les deux plateformes, et les arbitrages A5, inscrits au plan d'intégration (§4.1). *Arbitrages A5 rendus et appliqués le même jour : §7.16.*

### 7.16 Mission A5 — pays et type de revendeur (2026-11-29, ADR-083, en attente de validation)
Décisions du porteur du projet appliquées au Web et au mobile, sans intervention sur Supabase (business-rules.md BR-DEM-05, BR-RES-04, BR-GEO-04).
* **Type de revendeur** : `DEFAULT_RESELLER_TYPE` et `normalizeResellerType` retirés de `src/domain/validation/access.ts` ; `parseResellerType` et `RESELLER_TYPE_REQUIRED` (texte du Web) : `buildOnboardingSubmission` refuse un type absent ou invalide après le contrôle du pays et de la province, comme `completeOnboardingAction`. `OnboardingForm` : aucun choix coché au départ. `app/reseller/profile/edit.tsx` : type enregistré repris, sinon « Sélectionner un type d'activité » ; `validateGeneralProfile` refuse l'état vide (`PROFILE_MESSAGES.resellerTypeRequired`, identique au Web).
* **Pays et province** : `src/domain/territorySelection.ts` (textes « Sélectionner un pays », « Sélectionner une province », mentions de provenance, `savedSelection`), copie du module du Web comparée par test. `GeographyFields` : plus de présélection du pays « COD » ni de la première province ; `DEFAULT_COUNTRY_CODE` retiré de `src/domain/geography.ts`. `DemandForm` : territoire de la demande modifiée, sinon celui du profil s'il figure dans les listes (mention « Prérempli avec le territoire enregistré dans votre profil »), sinon vide ; province vidée au changement de pays et désactivée tant qu'aucun pays n'est choisi. Demande sur production : province du profil ou vide, avec mention. Commande depuis une proposition : province de la demande, avec mention « Prérempli avec la province de votre demande ».
* **Demande sur production** : `ProductionDemandInput` n'envoie aucun pays ; le serveur prend celui de la société et refuse s'il manque (commentaire du contrat).
* **Tests** : `tests/territory-reseller-type.test.mjs` (9 tests : parité des textes et des verdicts avec `src/lib/utils/resellerType.ts` et `territorySelection.ts`, refus à l'onboarding et dans le profil, absence des présélections dans les sources) ; `tests/access-validation.test.mjs` : test du repli « wholesaler » remplacé par des tests de refus. 228 tests réussis ; TypeScript : 0 erreur. Aucun export ni build Android ; Expo Go non lancé.

**Essai sur Expo Go proposé** (aperçu de démonstration ; non réalisé) :
1. Aperçu Revendeur → « Mes demandes » → nouvelle demande : pays et province du profil de démonstration préremplis, mention de provenance sous le territoire ; choisir un autre pays → province vide (« Sélectionner une province ») et mention retirée.
2. Fiche d'une production → « Faire une demande » : province du profil préremplie, mention sous le champ.
3. Proposition reçue sur une demande → écran de commande depuis la proposition : province de la demande préremplie, mention « Prérempli avec la province de votre demande ».
4. Profil → « Modifier » : type « Demi-grossiste » repris du profil de démonstration.
5. L'onboarding (type sans choix coché, pays et province neutres) n'est pas essayable dans l'aperçu (services non connectés) : à vérifier au branchement, ou sur le Web (`/onboarding`).

---

### 7.17 Intégration Supabase du mobile : état du socle, modèle de configuration et fiche d'essai de la première connexion (2026-12-10, ADR-090 ; mis à jour le 2026-12-12, ADR-094)

**État du socle (réalisé du 2026-12-03 au 2026-12-07, détail au pilotage § 15 à § 17 ; ADR-086 et ADR-087)** : `@supabase/supabase-js` 2.120.0 et `expo-secure-store` ~58.0.3 (D-15) ; client unique en PKCE (`src/services/supabase/client.ts`, `realClient.ts`, `pkce.ts`) ; configuration publique lue dans `EXPO_PUBLIC_*`, clé secrète refusée au démarrage (`config.ts`) ; session dans SecureStore, découpée en morceaux de 600 caractères, effacée si incomplète (`sessionStorage.ts`) ; rafraîchissement suspendu et repris selon `AppState` (`sessionLifecycle.ts`) ; erreurs ramenées aux codes des contrats (`errors.ts`) ; 16 contrats sur 16 écrits, 15 activables (l'onboarding attend MP-2) ; écritures des demandes (MP-3a) et création de campagne (MP-4) **par fonction seulement** : si la fonction est absente de la base, le mobile répond « pas encore disponible » (`NOT_CONNECTED`) et n'écrit rien, **sans aucun chemin direct** (`demands.ts`, `companyCampaigns.ts`). Le repli « fonction d'abord, chemin direct si absente » n'existe que sur le Web (W2, publié avec W1). Sans valeur de configuration, tout reste « non connecté ». Restent soumis à décision ou à la production : `expo-crypto` (pilotage § 5.3 n° 1 : inscription et mot de passe oublié refusés proprement d'ici là ; aucune dépendance modifiée), diagnostic PKCE en build de production (n° 6), modification de campagne (MP-5), photos (MP-7, D-14), date de livraison estimée (MP-1, D-12). La première connexion (porte G2) est traitée plus bas (lot G2 du 2026-12-12).

*Correction du 2026-12-12 (ADR-094).* La version du 2026-12-10 de ce paragraphe attribuait au mobile des chemins « fonction d'abord, chemin direct si absente » pour les demandes et les campagnes. C'est faux : le mobile n'a jamais eu de chemin direct pour ces écritures. L'audit du schéma du 2026-12-12 le confirme. Les 5 fonctions absentes en production (les 4 de MP-3a et `create_campaign_with_destinations` de MP-4) donnent « pas encore disponible », et rien n'est écrit. Depuis le lot G2, ces appels sont de toute façon refusés sur le téléphone par le verrou des écritures, avant tout envoi.

**Lot du 2026-12-10 (sans connexion, sans dépendance nouvelle)** :

* `mobile/.env.example` : modèle **sans valeur** des trois variables lues par l'application (`EXPO_PUBLIC_SUPABASE_URL`, `EXPO_PUBLIC_SUPABASE_ANON_KEY`, `EXPO_PUBLIC_WEB_URL` facultative). Les valeurs, publiques, ne sont fournies qu'à G2, dans `mobile/.env.local` (ignoré par Git).
* `mobile/.gitignore` : ajout du motif `.env`, pour qu'un fichier de valeurs créé sous ce nom par erreur reste hors de Git (le motif `.env*.local` existait).
* `mobile/tests/env-exemple.test.mjs` (5 tests) : le modèle ne contient que des variables `EXPO_PUBLIC_*` vides, exactement celles que lit `src/services/index.ts`, aucune clé ni adresse réelle (commentaires compris) ; les fichiers de valeurs sont ignorés par Git et le modèle ne l'est pas ; le modèle tel quel laisse l'application non connectée.
* Vérification : suite mobile **345 / 345** (`node --test`, un fichier à la fois). Aucun fichier TypeScript modifié.

**Lot G2 du 2026-12-12 (code mobile seulement, aucune opération en base ; ADR-094).** G2 a été autorisée par le porteur du projet le 2026-12-12 pour une première connexion contrôlée, avec les comptes et les données d'essai existants :

* **Verrou des écritures** (`src/services/supabase/writeGate.ts`, branché dans `bootstrap.ts`). Le client remis aux services ne transmet que :
  * les lectures (`select`) ;
  * la connexion, la session, son rafraîchissement et la déconnexion de l'appareil ;
  * 3 fonctions de lecture, vérifiées sans écriture dans leur dernière définition : `get_campaigns_available_quantity`, `get_productions_campaign_availability`, `lookup_order_for_delivery`.

  Tout le reste est refusé **sur le téléphone, avant tout envoi réseau** : `insert`, `update`, `upsert`, `delete`, toute autre fonction, `signUp`, `resetPasswordForEmail`. Message affiché : « Action pas encore disponible dans l'application : la première connexion est ouverte en consultation seulement. Utilisez le site Web Radiza. »

  La politique `MOBILE_WRITE_POLICY` est vide et figée. Ouvrir une écriture demandera de modifier cette constante et son test, dans un lot autorisé. Le verrou reste actif pendant toute la première séance (décision du 2026-12-12).
* **Messages d'erreur** : `UNMASKED_CODES` (`errors.ts`) fait remonter tel quel le refus du verrou dans les commandes (Revendeur et Société) et les propositions. Sans lui, ce refus serait présenté comme une erreur de saisie. Le mot de passe oublié n'affiche plus de faux « e-mail envoyé ».
* **D-21, validée le 2026-12-12** (`preview/store.ts`, `SessionProvider.tsx`, `SpaceGuard.tsx`, `welcome.tsx`) :
  * l'aperçu de démonstration se ferme dès qu'une session réelle existe, et ne peut plus s'ouvrir tant qu'elle existe ;
  * il reste accessible sans session ;
  * le bouton retour d'Android ne ramène pas un utilisateur connecté à l'aperçu.
* **Audit du schéma** (types de production générés le 2026-12-12, structure seulement) :
  * les 110 appels du mobile sont conformes (tables, colonnes, relations, arguments) ;
  * 46 relations embarquées, aucune ambiguë ni manquante ;
  * seules 5 fonctions manquent, comme attendu (les 4 de MP-3a, 1 de MP-4).
* **Configuration** : `mobile/.env.local` a été créé le 2026-12-12 par script, sur autorisation, à partir du `.env.local` du Web.
  * Correspondances : `NEXT_PUBLIC_SUPABASE_URL` → `EXPO_PUBLIC_SUPABASE_URL` ; `NEXT_PUBLIC_SUPABASE_ANON_KEY` → `EXPO_PUBLIC_SUPABASE_ANON_KEY` ; ajout de `EXPO_PUBLIC_WEB_URL=https://march-agricole.vercel.app`.
  * Exactement trois variables. Aucune variable Cloudinary, aucun secret serveur. Valeurs jamais affichées.
  * Le fichier du Web est inchangé. Le nouveau fichier est ignoré par Git (`mobile/.gitignore`, motif `.env*.local`).
  * Le vérificateur hors dépôt `D:\radiza-mobile-env\verifier-env-mobile.mjs` ne signale aucune alerte : la clé est la clé publique `anon` du projet attendu, identique à celle que sert le site de production.
* **Vérification** :
  * suite mobile **360 / 360**, dont 15 tests nouveaux (`supabase-verrou-ecritures.test.mjs`, `apercu-session-reelle.test.mjs`) ;
  * TypeScript : 0 erreur ;
  * contre-épreuve hors dépôt : sans le verrou, les écritures atteignent bien le client, donc les tests mesurent quelque chose.

**États de G2** (à distinguer, décision du 2026-12-12) :

| État | Contenu | Situation au 2026-12-12 |
| :--- | :--- | :--- |
| 1. G2 préparée côté code | Verrou, D-21, audit du schéma, tests | **Atteint** |
| 2. G2 en attente de la configuration locale et des essais réels | `mobile/.env.local` créé et vérifié ; séance d'essai sur le téléphone, par le porteur du projet | Atteint : configuration faite ; séance faite le 2026-12-12 |
| 3. G2 validée | Séance d'essai faite, journaux Supabase de sa fenêtre analysés, rapport de recette G2 remis et validé | **Atteint le 2026-12-12** (ADR-095, pilotage § 24.1) : recette de consultation terminée ; écritures toujours verrouillées |

**Démarrage, par le porteur du projet seulement.** L'agent ne lance ni Expo ni la séance d'essai.

```powershell
# Fenêtre 1
. D:\radiza-mobile-env\Activer-RadizaMobile.ps1
node D:\radiza-mobile-env\verifier-env-mobile.mjs
npx expo start --clear

# Fenêtre 2 : garde-fou
powershell -ExecutionPolicy Bypass -File D:\radiza-mobile-verif\_controle\garde-expo-go.ps1
```

* `Activer-RadizaMobile.ps1` agit sur la fenêtre en cours seulement : Node 24.22.3 portable en tête du `PATH`, cache npm et fichiers temporaires sur D:, télémétrie d'Expo désactivée, puis ouverture du dossier `mobile/`.
* Si le vérificateur signale une alerte, ne pas lancer Expo.
* Expo charge `mobile/.env.local` au démarrage. `--clear` empêche Metro de garder d'anciennes valeurs en cache.
* Le garde-fou arrête Expo si C: passe sous 1 000 Mo ou la marge de mémoire sous 500 Mo.

**Fiche d'essai de la première connexion réelle (lot 4.2), à n'utiliser qu'après G2** (comptes d'essai existants uniquement ; **aucun compte créé** ; lectures seulement ; verrou des écritures actif) :

| N° | Essai | Attendu |
| :---: | :--- | :--- |
| 0 | Préalables | G2 autorisée (ADR-094) ; `mobile/.env.local` créé et vérifié le 2026-12-12 (vérificateur sans alerte) ; Expo Go du SDK 58 sur le téléphone Android ; C: au moins 1 000 Mo libres ; démarrage par le porteur du projet, garde-fou lancé ; heure de début notée |
| 1 | Démarrage, puis connexion d'un compte Société d'essai | Espace Société ; tableau de bord et listes alimentés par la base, sans donnée de démonstration |
| 2 | Connexion d'un compte Revendeur d'essai | Espace Revendeur ; flux, campagnes, commandes et notifications réels |
| 3 | Connexion du compte administrateur | Message « administration sur le Web » ; aucun espace ouvert |
| 4 | Connexion d'un compte sans rôle (`unassigned`), seulement si un tel compte existe déjà (n'en créer aucun) | Écran d'onboarding ; enregistrement « pas encore disponible » tant que MP-2 n'est pas appliquée (aucune écriture) |
| 5 | Mot de passe erroné (une seule tentative) | Message clair ; aucune session ouverte |
| 6 | Fermeture complète de l'application, puis réouverture | Session reprise depuis le stockage sécurisé, même espace |
| 7 | Application en arrière-plan plus longtemps que la durée du jeton, puis retour | Session rafraîchie sans action |
| 8 | Mode avion pendant une lecture | Erreur réseau claire ; session conservée ; reprise au retour du réseau |
| 9 | Déconnexion | Retour à la connexion ; le bouton retour n'ouvre aucun écran protégé ; réouverture sans session |
| A | Comparaison avec le Web, même compte, même moment | Chiffres et listes identiques ; capture de tout écart. Société : tableau de bord, commandes reçues, catalogue, productions, campagnes, demandes du marché, notifications, profil. Revendeur : flux, campagnes, commandes, demandes, propositions, notifications, territoire |
| B | Verrou : une seule tentative, « Marquer comme lue » sur une notification | Message de consultation ; la notification reste non lue sur le Web. Ouvrir une notification la laisse aussi non lue : effet voulu en G2 |
| C | Bouton retour d'Android juste après la connexion, dans chacun des deux espaces | Aucun écran ni bouton de l'aperçu de démonstration (D-21) ; noter l'écran affiché |
| D | Heures de début et de fin de la séance, avec le fuseau | Transmises à l'agent pour l'analyse des journaux Supabase |

Hors de cette fiche :
* l'inscription, qui créerait un compte ;
* le mot de passe oublié (`expo-crypto`, SMTP, D-16) ;
* toute écriture (commande, demande, campagne, profil) : le verrou la refuse, et seul l'essai B en fait une tentative ;
* une clé secrète : le refus est prouvé par les tests ; ne jamais essayer avec une vraie clé secrète ;
* le profil et l'adresse publique de la Société, dont les essais sur le Web restent en réserve (décision du 2026-12-12), sans effet sur cette séance.

Résultats à transmettre à l'agent : essai, heure, attendu, obtenu, et une capture du message en cas d'écart. L'agent relit ensuite les journaux Supabase de la fenêtre de la séance. Il y attend des lectures, les 3 fonctions de lecture, la connexion, le rafraîchissement et la déconnexion, mais aucune écriture de table et aucune erreur 5xx. Il remet enfin le rapport de recette G2 (pilotage § 23). G2 n'est « validée » (état 3) qu'après ce rapport et sa validation.

### 7.18 Phase Mobile : lots M7 et M8 (2026-12-19, ADR-107 ; code local, non essayé sur Expo Go)

Détail et preuves : pilotage § 29.

* **Lot M7, accès et compte (parité avec le Web)** :
  * mot de passe de 8 caractères ; refus de Supabase Auth traduits comme sur le Web (`src/domain/authErrors.ts`) ;
  * écran « Renvoyer l'e-mail de confirmation » (`app/(auth)/resend-confirmation.tsx`) ;
  * « Se déconnecter » ferme l'appareil seul ; « Fermer toutes les sessions » est une action distincte ;
  * onglet « Sécurité et session » dans les deux profils (`src/components/account/AccountSecuritySection.tsx`), avec la demande de suppression de compte (D-23) ;
  * contrat `onboarding` branché sur Supabase, écriture verrouillée par G2.
* **Lot M8, écritures de la Société** :
  * modification de campagne (MP-5) ;
  * catalogue et productions, sans photo (photos : `expo-image-picker` non installé) ;
  * date de livraison estimée des propositions (MP-1, D-12), contrôlée avec `company_local_today`, affichée des deux côtés ;
  * `delete()` ajouté au client et au verrou.
* **Politique de recette « essai seulement »** : `RECETTE_ESSAI_WRITE_POLICY` (préparée, non branchée) et garde-fou `effectiveWritePolicy` dans `bootstrap.ts`, qui la remplace par G2 hors de radiza-essai.
* **Dépendance** : aucune version visant la production avant la 045 en production.
* **Vérifications** : suite mobile 399 / 399 ; TypeScript 0 erreur.
* **Reste** : dépendances à autoriser (rendu du QR, `expo-camera`, `expo-image-picker`, `expo-crypto`) ; recette complète sur Expo Go, politique de recette activée temporairement sur autorisation.

### 7.19 Phase Mobile, suite : photos, QR, scanner, mot de passe (2026-12-19, ADR-107 suite ; code local, recette Expo Go à venir)

* **Dépendances (D-M6), autorisées et installées une par une** : `react-native-qrcode-svg` ^6.3.59 (JavaScript, sur `react-native-svg` 15.16.0), `expo-camera` ~58.0.15, `expo-image-picker` ~58.0.10, `expo-crypto` ~58.0.9. Toutes incluses dans Expo Go du SDK 58 : aucun build natif nécessaire pour la recette. Plugins `expo-camera` et `expo-image-picker` dans `app.json`, avec les textes d'autorisation en français et le micro désactivé.
* **PKCE natif** : `src/services/supabase/nativeCrypto.ts` adapte `expo-crypto` ; `bootstrap.ts` le pose avant la porte PKCE.
* **QR de retrait** (`app/reseller/orders/pickup/[id].tsx`) dessiné, correction d'erreur H ; **scanner de livraison** (`src/components/company/QrScannerModal.tsx`) : autorisation demandée à l'ouverture, refus définitif → réglages, aucune image enregistrée.
* **Photos** : `src/domain/photo.ts` (contrôles du Web : signature binaire, 5 Mo, JPEG, PNG ou WebP ; messages du Web), `src/services/supabase/photoUpload.ts` (chemin `{dossier}/{société}/{uuid}.{ext}`, envoi sans écrasement dans `public-assets`), `src/components/company/PhotoPickerField.tsx` (galerie ou appareil photo, recadrage, compression à 70 %, sans EXIF). Branchées dans l'ajout et la modification d'un produit, le formulaire de production et la modification du profil de la société (logo).
* **Verrou** : le client mobile expose `storage` ; `createWriteGatedClient` refuse l'envoi hors politique (G2 : aucun envoi), l'adresse publique reste calculée localement.
* **Mot de passe** : `src/domain/passwordChange.ts`, `createSupabaseAuthService` (`getPasswordStatus`, `requestPasswordSetupCode`, `changePassword`), `createPasswordVerifier` dans `realClient.ts` (client temporaire sans session persistée, refermé aussitôt), carte `src/components/account/PasswordChangeCard.tsx`. `updateUser` et `reauthenticate` ajoutés au client et au verrou ; `auth_user_has_password` ajoutée aux lectures transmises. Le vérificateur n'est créé que si la politique effective ouvre `updateUser`.
* **Hors parité** : photo de profil du Revendeur et notes internes du catalogue, sur le Web seulement.
* **Tests** : `tests/photos.test.mjs` (14), `tests/crypto-natif.test.mjs` (3), `tests/mot-de-passe.test.mjs` (9) ; suite **425 / 425**, TypeScript 0 erreur.
* **Recette Expo Go** : procédure et écritures de test au pilotage § 29.9, à accepter avant de commencer ; `MOBILE_WRITE_POLICY` reste G2 jusque-là.
* **Recette faite le 2026-12-19 au 2026-12-20** (pilotage § 29.10) : W1 à W15 prouvées dans l'essai ; renvoi réussi et fin d'inscription depuis l'application non prouvés ; G2 rétablie et contrôlée sur le téléphone (écriture refusée sans requête). Dans Expo Go, les demandes d'autorisation (caméra, photos) portent les textes d'Expo Go ; ceux de `app.json` n'apparaîtront qu'avec un build.

### 7.20 Modernisation de Radiza Mobile (2026-12-27, ADR-110 à ADR-112 ; essayée sur Expo Go, derniers ajustements à essayer)

Radiza Essai seulement. Les règles à suivre pour toute modification d'écran sont dans `CLAUDE.md`, à la racine.

**Où se trouve quoi**

| Sujet | Emplacement |
| :--- | :--- |
| Couleurs, tailles, arrondis, ombres, durées | `src/theme` ; contrôlé par `tests/theme.test.mjs` |
| Formulaires : écran, champs, date, quantité, choix | `src/components/ui` : `FormScreen`, `FormSection`, `DateField`, `CalendarSheet`, `NumberField`, `SelectField` ; `src/hooks/useDirtyForm` |
| Listes et filtres | `DataList`, `FilterBar` ; `src/hooks/useListMemory` garde les filtres et la position |
| Fiches | `DetailScreen` (Société), `DetailPage` (Revendeur), `DangerZone` |
| Confirmations et messages courts | `confirmAction`, `showToast`, `BottomSheet` (échec d'un envoi : propriété `notice`, visible au-dessus des boutons) |
| Barre d'onglets | `src/navigation/tabBarOptions.ts`, `TabLabel.tsx`, `TabIcon.tsx` |
| Tableau de bord Société | `src/components/company/DashboardOverview`, `DemandTrendCard`, `DemandRegionsCard`, `RecentActivity` ; calculs : `src/domain/companyInsights.ts`, `unitSeries.ts` |
| Tableau de bord Revendeur | `src/components/reseller/HomeHeader` ; `src/domain/resellerDashboard.ts` |
| Photo de profil ou logo | `Avatar` : initiales tant que la photo n'est pas affichée, ou si elle manque |
| Refus d'une proposition et propositions successives | règles : `src/services/supabase/rules/demandResponses.ts`, au texte identique à `src/lib/utils/demandResponses.ts` du Web ; Revendeur : `RefuseProposalSheet`, `ProposalCard` ; Société : `src/components/company/CompanyProposalCard.tsx` ; services `supabase/demands.ts` et `supabase/marketDemands.ts` ; migration 054 |
| Notifications du téléphone | `src/notifications`, `src/domain/push.ts` ; notice `docs/mobile-notifications-android.md` |
| Pastille de l'onglet « Commandes » (Revendeur) | règles : `src/domain/orderChanges.ts` ; suivi et mémoire du téléphone : `src/orders` ; aspect : `src/navigation/tabBadge.ts` |
| Essai du son (Radiza Essai installée) | `src/domain/soundTrial.ts`, `src/components/account/SoundTrialCard.tsx` ; fichiers : `assets/variants/essai/sons`, déclarés dans `config/appVariants.ts` |

**À savoir**

* **Refus d'une proposition.** Sans la migration 054, l'application fonctionne et « Refuser » n'apparaît pas. Une fois la 054 appliquée, fermer puis rouvrir l'application. Elle l'est sur l'essai depuis le 2026-12-27.
* **Propositions successives (ADR-112).** Une ligne par proposition : une proposition terminée n'est jamais réécrite, la suivante est une nouvelle ligne. Ne jamais écrire par « upsert » dans `demand_responses` : passer par `planProposal` et `planDecline`. Après la 054, l'APK Radiza Essai 0.2.0 (3) ne peut plus proposer ni décliner ; Expo Go et l'APK 0.3.0 (4) le peuvent.
* **Notifications.** Expo Go ne les reçoit pas sur Android. L'application le dit dans Mon profil. Elles demandent l'APK 0.3.0 (4), Firebase et la migration 055.
* **Accueil Revendeur (ADR-111).** Ni raccourcis, ni bloc « À suivre », ni pastille. La cloche ouvre la page des notifications, sans nombre.
* **Pastille « Commandes » (ADR-111).** Elle compte les commandes dont le statut a avancé depuis la dernière consultation sur ce téléphone, ou qui ont une notification non lue. La première ouverture sert de départ : pour l'essayer, ouvrir l'application en revendeur, puis faire avancer une commande avec la société.
* **Essai du son (ADR-111).** Visible seulement dans l'APK Radiza Essai. Expo Go ne contient pas ces sons.
* **Unités.** `formatQuantityWithUnit` accorde l'unité et écrit `sac_50kg` en clair (« 40 sacs de 50 kg »). La valeur envoyée au serveur reste la clé d'origine.
* **Bibliothèques ajoutées** : `expo-notifications` ~58.1.12 et `expo-network` ~58.0.6, natives. Aucune autre : calendrier, messages, panneaux et validation viennent du code du projet.
* **Composant retiré** : `src/components/reseller/ProfileAvatar.tsx`, remplacé par `Avatar`.
* **Administrateur** : inchangé. L'application renvoie vers le site Web (ADR-067).

**Lancer sur Expo Go** (téléphone et ordinateur sur le même Wi-Fi), dans PowerShell :

```
. D:\radiza-mobile-env\Activer-RadizaMobile.ps1
npx expo start --clear
```

Forcer l'arrêt d'Expo Go sur le téléphone, le rouvrir, puis scanner le code (SDK 58) : sans cet arrêt, l'ancien code peut rester chargé. Le premier chargement prend 4 à 5 minutes sur cet ordinateur. L'application vise radiza-essai (`mobile/.env.development.local`), avec les écritures d'essai ouvertes.

**Voir les écrans sans téléphone.** `D:\radiza-apercu-web` contient un banc d'essai hors du projet : l'application s'affiche dans un navigateur, avec les données de démonstration, et un pilote prend des captures. Il a servi à régler les écrans en 360 × 640 et 320 × 568. Il ne remplace pas un essai sur téléphone : le clavier, les vibrations, les animations natives et les notifications n'y sont pas visibles.

**Vérifications** : mobile 563/563, Web 289/289, TypeScript 0. Pas de contrôle de style (« lint ») : il n'est configuré ni pour le mobile, ni pour le Web.

**Essai sur Expo Go** : terminé le 2026-12-27 d'après le porteur du projet, qui juge le résultat général convenable. Le détail des écrans essayés n'a pas été relevé. Après un essai suivant, il demande seulement le retrait du bloc « À suivre ».

**Reste** : coup d'œil sur l'accueil Revendeur sans « À suivre » ; essai des propositions successives sur Expo Go, la 054 étant appliquée sur l'essai (pilotage § 30.14) ; autres autorisations des ADR-110 et ADR-111 ; APK Radiza Essai 0.3.0 (4), avec la recette du son et celle des notifications.

## 8. JOURNAL DU DOCUMENT
* **2026-11-19** — Création. Étapes A et B réalisées en lecture seule. Aucun fichier mobile, aucune installation, aucune modification du Web, de Supabase, de Vercel ni des variables d'environnement ; aucune commande Git. Seul ce document a été créé.
* **2026-11-20** — Décisions D-M1 à D-M8 consignées (§1.3, ADR-067). Node 24 portable et cache npm sur D: (§6.1), exclusion de `mobile` dans le `tsconfig.json` racine (§6.2), Expo Go du SDK 58 (§6.3). Socle créé dans `mobile/` (§5.2, §5.7). Contrôles : §7.1 ; incident Git : §7.2. Aucune modification de Supabase, de Vercel, des variables d'environnement ni des données de production ; aucune commande Git ; build du Web non exécuté.
* **2026-11-20 (correction)** — §7.2 réécrit après l'enquête Git en lecture seule autorisée par le porteur du projet : l'hypothèse « `git stash -u` puis `pop` » était fausse ; chronologie vérifiée, déduction et inconnue séparées. Guide ajouté au tableau de la mémoire d'`AGENTS.md` (§4). Aucune commande Git, aucune modification de code ni de configuration.
* **2026-11-23** — Vérification du socle dans une copie isolée (§7.3), validation du socle et de l'ordre M1 à M6 par le porteur du projet (§7.4, ADR-072) ; Expo Go 58.0.5 confirmé (§6.3) ; étape 1 complétée par le build du Web réussi le 2026-11-20. Aucune commande Git ; Web, Supabase et Vercel inchangés.
* **2026-11-23 (lot M1)** — Écrans d'accès et d'onboarding réalisés sans connexion (§7.5, ADR-073) ; arborescence (§5.2), contrats de services (§5.3) et étapes (§7) mis à jour. TypeScript et tests réussis ; export Android arrêté par la surveillance (espace sur C:). Aucune commande Git ; Web, Supabase et Vercel inchangés.
* **2026-11-23 (validation du lot M1 et lot M2)** — Lot M1 validé après un essai sur téléphone Android avec Expo Go (§6.3, §7.5). Lot M2 réalisé : langage d'animation, transitions, composants communs, formats fr-FR, statuts, états de lecture (§5.2, §5.5, §7, §7.6, ADR-074). TypeScript et 44 tests réussis ; aucune dépendance ajoutée. Aucune commande Git ; Web, Supabase et Vercel inchangés.
* **2026-11-23 (retours haptiques)** — `expo-haptics` ~58.0.8 ajouté avec l'accord du porteur du projet (§5.2, §5.5, §5.7, §7.6, ADR-075) : abstraction `src/haptics`, quatre retours sémantiques, réglages d'Android respectés. TypeScript et 61 tests réussis. Aucune commande Git ; aucun export ni build Android ; Web, Supabase et Vercel inchangés.
* **2026-11-24 (validation du lot M2)** — Lot M2, retours haptiques compris, validé par le porteur du projet après un essai réel sur téléphone Android avec Expo Go (§6.3, §7, §7.6). Aucune modification de code. Aucune commande Git ; Web, Supabase et Vercel inchangés.
* **2026-11-24 (sécurité Supabase, ADR-076)** — Vérifications en lecture seule et corrections préparées avant le branchement du mobile : projet Supabase unique conservé ; X4 tranché (§1.2) ; notes internes dans une table privée (§2, migration 035, non appliquée). Le lot M3 peut commencer sans connexion ; le branchement attend l'application de 034 et 035, le Web correspondant et le rapprochement de l'historique. Aucune modification du code mobile.
* **2026-11-24 (lot M3)** — Espace Revendeur, priorité 1, réalisé sans connexion à Supabase (§7.7, ADR-077, en attente de validation) : flux, fiches production, société et campagne, campagnes, formulaire de commande, mes commandes, détail et suivi, QR de retrait ; contrats Revendeur (§5.3) ; aperçu de démonstration réservé au mode développement (§5.4) ; dépendances proposées, non installées (§5.7) ; arborescence (§5.2). TypeScript sans erreur et 89 tests réussis. Aucune dépendance ajoutée ; aucun export ni build Android ; aucune commande Git ; Web, Supabase, Auth et Vercel inchangés.
* **2026-11-25 (validation du lot M3 et lot M3.1)** — Lot M3 testé sur téléphone Android avec Expo Go et validé par le porteur du projet, qui demande de conserver l'aperçu de démonstration (§5.4, §7.7, ADR-077). Lot M3.1 réalisé sans connexion (§7.8, ADR-078, en attente de validation) : bannière « À la une » en carrousel, catégories du flux, accès aux campagnes, profil Revendeur réel, modification du profil et du territoire ; contrats (§5.3), arborescence (§5.2), dépendances (§5.7, aucune ajoutée), ordre des lots (§7.4 : profil avancé de M5). TypeScript sans erreur et 106 tests réussis. Aucun export ni build Android ; aucune commande Git ; Web, Supabase, Auth et Vercel inchangés.
* **2026-11-26 (validation des lots M3 et M3.1, lot M4)** — Lots M3 et M3.1 validés par le porteur du projet après essais physiques sur Expo Go (§7.8). Lot M4 réalisé sans connexion et sans donnée de démonstration (§7.9, ADR-079, en attente de validation) : tableau de bord Société, commandes reçues, fiche, recherche et confirmation de livraison ; contrats (§5.3), arborescence (§5.2), données (§5.4 point 7), dépendances (§5.7 : `expo-camera` proposé, non installé). 134 tests réussis ; TypeScript d'abord non relancé faute d'espace sur C:, puis 0 erreur après redémarrage, une fois corrigé l'import du module du Web dans `tests/financials.test.mjs` (§7.9) ; fins de ligne de `mobile/` vérifiées en LF. Aucun export ni build Android ; aucune commande Git ; Web, Supabase, Auth et Vercel inchangés.
* **2026-11-27 (lot M5)** — Lot M4 validé techniquement par le porteur du projet (§7.9 ; essai physique en attente d'une connexion réelle). Lot M5 réalisé sans connexion (§7.10, ADR-080, en attente de validation) : mes demandes, fiche, formulaires de demande générale et sur production, propositions reçues, commande depuis une proposition, notifications ; points d'entrée sur les fiches production et campagne ; contrats (§5.3), arborescence (§5.2), aperçu de démonstration étendu (§5.4), dépendances (§5.7 : calendrier natif proposé, non installé). TypeScript sans erreur et 161 tests réussis ; anomalies du Web relevées, non corrigées. Aucun export ni build Android ; aucune commande Git ; Web, Supabase, Auth et Vercel inchangés.
* **2026-11-27 (lot M6.1)** — Lot M5 essayé sur Expo Go par le porteur du projet, « tout fonctionne » (§7.10). Lot M6.1 réalisé sans connexion (§7.11, ADR-081, en attente de validation) : demandes du marché et analyse territoriale, fiche d'une demande, proposition, notifications et profil de la Société, modification du profil (hors logo) ; aperçu de démonstration étendu à l'espace Société avec l'accord du porteur du projet (§5.4 point 7, modifie l'ADR-079) ; contrats (§5.3), arborescence (§5.2), ordre des lots (§7.4 : M6 découpé), dépendances (§5.7, aucune ajoutée). TypeScript sans erreur (après le même ajustement d'import qu'au lot M4) et 185 tests réussis ; anomalies du Web relevées, non corrigées. Aucun export ni build Android ; aucune commande Git ; Web, Supabase, Auth et Vercel inchangés.
* **2026-11-28 (lots M6.2 et M6.3)** — Lot M6.1 essayé sur Expo Go par le porteur du projet, « Tous les parcours essayés fonctionnent correctement » (§7.11). Lots M6.2 et M6.3 réalisés ensemble sans connexion (§7.12 à §7.14, ADR-082, en attente de validation) : catalogue produits (liste, ajout en deux étapes, modification), productions (liste, fiche, déclaration, modification, cycle de vie, visibilité, archivage, suppression, analyse des demandes), campagnes (liste, fiche, assistant en cinq étapes, modification, statuts, réouverture, report des dates, partage, accès aux commandes) ; aperçu de démonstration étendu (§5.4 point 8 ; chiffres du tableau de bord corrigés) ; contrats (§5.3), arborescence (§5.2), dépendances (§5.7, aucune ajoutée), ordre des lots (§7.4). TypeScript sans erreur et 215 tests réussis ; anomalies du Web relevées, non corrigées. Aucun export ni build Android ; aucune commande Git ; Web, Supabase, Auth et Vercel inchangés.
* **2026-11-29 (mission corrective transversale)** — Anomalies A1 à A5 et B1 à B5 des lots M6.1 à M6.3 corrigées côté Web et mobile sans changement de Supabase (§7.15, ADR-083, en attente de validation) : demandes refusées exclues, localisation sans pays supposé, liste d'unités unique, confirmation « Ouvrir la campagne ? », quantité minimale de commande saisie dans l'assistant ; date de livraison estimée retirée du Web en attendant une migration. 218 tests mobiles et TypeScript sans erreur. Aucun export ni build Android ; Expo Go non lancé ; aucune commande Git ; Supabase, Auth et Vercel inchangés.
* **2026-11-29 (clôture de la mission corrective)** — Essais physiques réussis par le porteur du projet (Expo Go, Web avec les comptes de test) ; TypeScript Web complet sans erreur. Plan d'intégration Supabase ajouté (§4.1) : reprise de la date de livraison estimée (A1) sur le Web et le mobile après migration, arbitrages A5. Pointeurs vers l'ADR-083 ajoutés aux anomalies des §7.11 à §7.13. Aucune modification de code ; aucune commande Git ; Supabase, Auth et Vercel inchangés.
* **2026-11-29 (mission A5)** — Arbitrages A5 rendus et appliqués au Web et au mobile (§7.16, §4.1, ADR-083, en attente de validation) : type de revendeur choisi explicitement, aucun pays ni province présélectionné, mention de provenance pour une valeur enregistrée, demande sur production sans pays envoyé. 228 tests mobiles et TypeScript sans erreur. Migration proposée pour retirer le repli « wholesaler » de la base, non exécutée. Aucun export ni build Android ; Expo Go non lancé ; aucune commande Git ; Supabase, Auth et Vercel inchangés.
* **2026-11-29 (audit d'intégration Supabase)** — Audit en lecture seule et feuille de route d'intégration (ADR-084) : `docs/supabase-integration-audit.md`, `docs/supabase-integration-roadmap.md` ; pointeur ajouté au §4.1. Aucun fichier mobile modifié ; aucune dépendance ajoutée ; aucune opération Supabase ; aucune commande Git.
* **2026-11-30 (révision de la feuille de route Supabase)** — Feuille de route d'intégration révisée et consolidée, mission documentaire sans décision nouvelle : pointeur du §4.1 mis à jour ; contradiction du §5.8 avec l'ADR-076 signalée, à arbitrer (décision D-06 de la feuille de route). Aucun fichier mobile modifié ; aucune dépendance ajoutée ; aucune opération Supabase ; aucune commande Git.
* **2026-11-30 (mission complémentaire sur la feuille de route)** — Quatre corrections documentaires de la feuille de route : fuseau de référence de la date de livraison estimée (D-12, à décider), restauration locale R1, scénarios W2 et MP-1, limite de l'environnement unique. Note du §5.8 et étape 1 de A1 (§4.1) mises à jour en conséquence. Aucun fichier mobile modifié ; aucune dépendance ajoutée ; aucune opération Supabase ; aucune commande Git.
* **2026-12-10 (intégration Supabase : état et préparation de la première connexion)** — §7.17 ajouté : état du socle Supabase réalisé du 2026-12-03 au 2026-12-07 (détail au pilotage § 15 à § 17) ; modèle sans valeur `mobile/.env.example`, motif `.env` ajouté à `mobile/.gitignore`, test `env-exemple.test.mjs` (5 tests) ; suite mobile 345 / 345 ; fiche d'essai de la première connexion réelle, à n'utiliser qu'après G2, sans création de compte. Aucune dépendance modifiée, aucune connexion à Supabase depuis le mobile (ADR-090).
* **2026-12-12 (lot G2)** — §7.17 mis à jour (ADR-094) :
  * correction : le mobile n'a **aucun chemin direct** quand une fonction de MP-3a ou de MP-4 est absente ; la mention « chemin direct si absente » ne vaut que pour le Web ;
  * lot G2 : verrou des écritures, messages d'erreur, D-21 validée, audit du schéma, `mobile/.env.local` créé et vérifié sans affichage des valeurs ;
  * trois états de G2 distingués, commandes de démarrage réservées au porteur du projet ;
  * essais A à D ajoutés à la fiche ; suite mobile 360 / 360, TypeScript 0 erreur.

  Aucune dépendance modifiée ; Expo non lancé par l'agent ; aucune opération en base ; aucun commit.
* **2026-12-12 (G2 validée)** — séance d'essai faite par le porteur du projet (Société et Revendeur, « Tout fonctionne comme prévu »). Journaux Supabase analysés en lecture seule : lectures, connexions, déconnexions de portée locale et 2 des 3 fonctions autorisées seulement ; aucune écriture ; aucune erreur. G2 à l'état 3 sur 3 (ADR-095, pilotage § 24.1). `lookup_order_for_delivery` reste à essayer en réel (O-2). Verrou des écritures maintenu ; aucun fichier mobile modifié.
* **2026-12-19 (lots M7 et M8, ADR-107)** — §7.18 ajouté : accès et compte alignés sur le Web, écritures de la Société (campagnes, catalogue, productions, date de livraison estimée), politique de recette « essai seulement » préparée avec son garde-fou ; suite mobile 399 / 399, TypeScript 0 erreur. Aucune dépendance modifiée ; Expo non lancé par l'agent ; aucune opération en base ; aucun commit.
* **2026-12-19 (suite, ADR-107)** — §7.19 ajouté : dépendances QR, caméra, photos et `expo-crypto` installées sur autorisation ; photos, QR de retrait, scanner de livraison et changement du mot de passe ; suite mobile 425 / 425, TypeScript 0 erreur. Expo non lancé par l'agent ; recette Expo Go préparée (pilotage § 29.9) ; aucun commit.
* **2026-12-20 (recette Expo Go, ADR-107 suite)** — §7.19 complété : résultats de la recette sur radiza-essai (pilotage § 29.10), retour à G2 ; aucun commit.
* **2026-12-27 (modernisation, ADR-110)** — Interface, saisie, filtres, tableaux de bord et profils repris (§7.20) ; refus d'une proposition et notifications du téléphone écrits, en attente des migrations 054 et 055. `expo-notifications` et `expo-network` ajoutés. TypeScript sans erreur et 521 tests réussis. Écrans vus dans un navigateur, aucun essai sur téléphone, aucun APK ; aucune commande Git ; Supabase, Auth et Vercel inchangés.
* **2026-12-27 (ajustements, ADR-111)** — Essais sur Expo Go déclarés terminés par le porteur du projet. Raccourcis de l'accueil Revendeur, nombre de sa cloche et bloc « À suivre » retirés ; pastille des commandes qui ont changé sur l'onglet « Commandes » ; essai du son préparé pour l'APK d'essai, aucun son choisi (§7.20). TypeScript sans erreur et 545 tests réussis. Aucune dépendance ajoutée ; aucun APK ; aucune commande Git ; Supabase, Auth et Vercel inchangés.
* **2026-12-27 (propositions successives, ADR-112)** — Règle corrigée par le porteur du projet : une société peut proposer de nouveau après un refus. Migration 054 reprise, écriture sans « upsert », fiche de la demande avec l'historique des propositions (§7.20). TypeScript sans erreur et 563 tests réussis. Aucune dépendance ajoutée ; aucun APK ; aucune commande Git ; Supabase, Auth et Vercel inchangés.
