# Tableau de pilotage — Missions A (sauvegarde et sécurité Supabase) et B (intégration Web + Mobile)

*Memory Bank — Plateforme Agricole V1 Expérimentale*
*Créé le 2026-12-03, à la suite de la directive « Accélération parallèle des missions A et B ». Document unique de pilotage : il remplace les rapports intermédiaires. Les autres documents de la Memory Bank (`development-status.md`, `changelog.md`, feuille de route, audit) sont mis à jour une seule fois, de façon centralisée, après validation (§ 12). Mis à jour le 2026-12-03 après les décisions du propriétaire du même jour, puis le 2026-12-06 (décisions de référence du propriétaire, § 5.2 et § 5.3 ; travaux locaux, § 15 ; recentrage sur la mise en production, § 16), puis le 2026-12-07 (MP-4, W2 partie campagnes, dossier G0 et séance 1 préparée, § 17 ; consignation des décisions D-01, D-02, D-03 et D-06 de G0 dans ADR-088, complétée le même jour avec les décisions du propriétaire sur D-01 et D-06, et séance 1 rendue exécutable, § 18 ; séance 1 exécutée sur autorisation expresse, § 19 ; G0 clôturée, séance 2 préparée et répétée, mission B, checklist, § 20), puis le 2026-12-08 (séance 2 lancée : opérations préalables conformes, aucune migration, § 21), puis le 2026-12-09 (préalables renouvelés, C1-A puis C1-B appliquées par `execute_sql` et conformes, historique de 34 lignes, § 21.11 à § 21.14 ; 034 appliquée et finalisée, historique de 35 lignes, § 21.15 et § 21.16 ; 037 refusée par le connecteur, appliquée par le propriétaire dans le SQL Editor et finalisée, historique de 36 lignes, § 21.17 à § 21.19 ; fiche de la 035 préparée, § 21.20 ; questions du propriétaire et test d'accès ajouté, § 21.21 ; 035 autorisée à 23:57 UTC mais non exécutée, préalables périmés, § 21.22), puis le 2026-12-10 (préalables renouvelés, C2 sans référence à jour, exception accordée, § 21.23 ; 035 appliquée par `execute_sql` et contrôlée, test d'accès exécuté par le propriétaire dans le SQL Editor après refus du connecteur, recette Web validée par le propriétaire, 035 inscrite et finalisée, historique de 37 lignes pour 37 fichiers, séance 2 terminée, § 21.24 ; clôture : journal des sauvegardes, copie du conteneur sur D:, rapport, ADR-090, documents centralisés, G1 proposée, séance 3 préparée, lot mobile, § 22 ; G1 franchie, D-08 rendue, séance 3 ouverte, § 22.5).*

Règles qui s'appliquent aux deux missions : aucune migration appliquée, aucune donnée de production modifiée, aucune politique RLS changée en production, aucun déploiement, aucun secret touché, aucune commande Git, aucune destruction de volume (R:, S:, `S:\r1`, `S:\r2`), pas de B4, aucun démontage par l'agent ; copies supplémentaires des sauvegardes **sur D: seulement**, autorisées par D-01 le 2026-12-07 (ADR-088), D: n'étant pas un support indépendant (même disque physique que R: et C:).

---

## 1. Situation au 2026-12-03 (état de référence avant toute modification)

* **Dépôt** : branche `preparation/deploiement-v1`, nombreuses modifications locales non commitées (Web, mobile, docs), d'après le statut fourni en début de session. Aucune n'a été annulée ni réécrite.
* **Mobile** : 16 contrats de services, une seule implémentation (`unconnected`, réponse `NOT_CONNECTED` sans réseau) et l'aperçu de démonstration (`__DEV__` seulement). Aucune dépendance Supabase installée. 228 tests au 2026-11-29.
* **Web** : déjà branché sur Supabase (production `march-agricole.vercel.app`). Les lots locaux non déployés (W1) attendent G1.
* **Base** : aucune migration appliquée depuis le 2026-11-24 ; 034 à 037 préparées, non appliquées ; C1 non exécuté.
* **Poste** : C: 6,2 Go libres, D: 12,9 Go, R: et S: montés.

## 2. Mission A — Sauvegarde, restauration, audit, sécurisation

| Tâche | État | Preuve ou livrable |
| :--- | :---: | :--- |
| Sauvegarde complète (A1 à A5) | ✅ Terminé, validé | `R:\sauvegardes-radiza\2026-12-02_225833Z`, scellée |
| Restauration locale R1 (lot 0.1c) | ✅ Terminé, validé | `docs/mission-0-II-restauration-locale-report.md` |
| Relevé de production C1 (lot 0.2b) | ✅ Terminé, validé | `R:\sauvegardes-radiza\releves\2026-12-03_094708Z`, scellé |
| Comparaison B3 (critères 2 et 3 de R1) | ✅ Terminé, validé (code 0) | `docs/mission-0-II-B3-resultats-report.md` |
| Rapport consolidé 0.2c | ✅ Accepté comme résultat d'analyse (2026-12-03) | `docs/lot-0.2c-derive-consolidee-report.md` ; mises à jour préparées, constats vérifiés et propositions distingués (§ 12) |
| A — Revue des 46 fonctions `SECURITY DEFINER` | 🟡 Verdicts consolidés : 7 à durcir, 1 à justifier, 1 ouvert (OBS-4), 37 conformes ; non enregistrés dans le tableau D1 | `docs/revue-security-definer-propositions.md` |
| B — Corrections | 🟡 038 (6 fonctions, banc 19/19) et MP-2 (`complete_user_onboarding`, banc 15/15) préparées, répétées, retours arrière vérifiés ; non appliquées ; ordre vérifié (§ 10.1) | `supabase/pending/` (038, 039) |
| C — `lookup_order_for_delivery` et jeton du QR (OBS-4) | ✅ **Clos pour les vérifications locales** (2026-12-06) : option A, banc 14/14 dans les sept états ; aucune correction appliquée en production ; à rejouer sur la production à G1 | revue § 4.5 ; § 10.2 |
| D — `rls_auto_enable()` | ✅ Verdict « justifié » consigné avec ses preuves (2026-12-06) | revue § 4.7 |
| F — Mises à jour de l'audit et de la feuille de route | 🟡 Préparées (§ 12), non appliquées | — |
| G — Procédure du second support | ⏸ **Aucun support externe indépendant disponible** (propriétaire, 2026-12-07) : étapes 3 à 6 en attente ; copies supplémentaires sur D: autorisées (étape 2, reprise par la séance 1), **D: n'étant pas un support indépendant** ; risque résiduel accepté temporairement (E-01, ADR-088). § 1 corrigé le 2026-12-07 (P-04) | `docs/mission-0-II-second-support-procedure.md` ; § 18 |
| Lot 0.3 (D-01 à D-06, D-28) puis porte G0 | 🟡 D-04 (A + B), D-05 (aucun accès) et D-28 rendues le 2026-12-06 ; D-28 appliquée ; **D-01, D-03 et D-06 (a) rendues le 2026-12-07 ; D-02 rendue pour la restauration, E-02 et E-03 ouverts** (ADR-088) ; **G0 franchie le 2026-12-07** après la séance 1 (ADR-089, § 20.1) ; E-02 et E-03 maintenus comme réserves acceptées | § 5.2, § 11, § 18 ; ADR-087, ADR-088 |
| B4, destruction de S:, verrouillage des volumes | ⛔ Non autorisé | — |

## 3. Mission B — Intégration Supabase Web + Mobile

| Tâche (directive) | État | Détail |
| :--- | :---: | :--- |
| A — Socle Supabase du mobile (lot 4.1) | ✅ Prêt en local | `@supabase/supabase-js` 2.120.0 et `expo-secure-store` 58.0.3 installés (D-15) ; vrai client câblé (`bootstrap.ts`). Sans configuration, le mobile garde l'implémentation non connectée : rien ne part vers Supabase avant G2 |
| B — Authentification et sessions | ✅ Prêt en local | Connexion, profil, session chiffrée en morceaux, reprise après redémarrage, déconnexion de l'appareil, flux PKCE : éprouvés avec la vraie bibliothèque et un faux serveur. Liens d'e-mail : D-16 (§ 9) |
| C — Profils et rôles | ✅ Prêt en local | `ProfileService` (Revendeur et Société), rôle lu dans `profiles`, aucun rôle supposé |
| D — Fonctionnalités métier | 🟡 16 contrats sur 16 écrits, 15 activés (§ 3.1) | Tableau de bord Société, refus et proposition de la Société, formulaire et écritures des demandes du Revendeur (par MP-3a) écrits le 2026-12-06 (§ 16.4) ; formulaire, création (par MP-4), statut, réouverture et report des campagnes écrits le 2026-12-07 (§ 17.3). Restent non branchées : modification de campagne (MP-5), écritures du catalogue et des productions (photos MP-7), onboarding (MP-2) |
| E — Écrans branchés sur les données réelles | ⛔ Bloqué par G2 | Il ne manque que les deux valeurs publiques, fournies après G2 |
| F — Synchronisation Web et Mobile | 🟡 Continue | 5 modules de règles copiés du Web (statut effectif, éligibilité, disponibilité, recherche) avec tests de parité du code et du comportement |
| G — Contrôles de sécurité | 🟡 Continue | Clé `service_role` refusée ; jeton du QR jamais lu côté Société ; adresse publique de la société séparée de l'adresse de connexion (Web, mobile, MP-2) |
| H — Tests fonctionnels réels | ⛔ Bloqué par G2 et les comptes d'essai | Plan § 13.4 de la feuille de route |
| Web : `/auth/confirm` (D-16, architecture W) | ✅ Écrite et testée en local (2026-12-06) ; non déployée | § 15.6 |
| Web : W1 | 🟡 Prêt localement | Attend 035 (G1) puis déploiement autorisé ; inclut désormais l'affichage de l'adresse publique (§ 8) |
| Web : S-06 (middleware non compilé) | ⬜ À arbitrer | Correction connue (`src/middleware.ts`) ; active des redirections jusqu'ici inactives |
| Date de livraison estimée (A1) | ⏸ Conservée au plan | Réintroduite par MP-1 (migration dédiée et autorisée), D-12 |

### 3.1 Contrats du mobile : ce qui est écrit et ce qui attend

| Contrat | Service Supabase | Lectures | Écritures | Attend encore |
| :--- | :--- | :--- | :--- | :--- |
| `AuthService` | Écrit, activé | Session, profil | Connexion, inscription, mot de passe oublié, déconnexion | G2 ; liens d'e-mail : D-16 |
| `OnboardingService` | Écrit, **désactivé** | Profil, référentiels | `complete_user_onboarding` | G2 et **MP-2** (préparée) ; D-16 pour l'inscription qui précède |
| `GeographyService` | Écrit, activé | Pays, provinces | — | G2 |
| `NotificationService` | Écrit, activé | Notifications de l'utilisateur | `read_at` seulement | G2 |
| `ProfileService` | Écrit, activé | Profil, revendeur, société, compteurs | Colonnes autorisées du profil revendeur et de la société (adresse publique saisie par la Société) | G2 |
| `FeedService` | Écrit, activé | Flux, fiche de production, filtres, bannières, disponibilité | — | G2 |
| `CampaignService` (Revendeur) | Écrit, activé | Campagnes éligibles, fiche, contexte de commande, compteur | — | G2 |
| `CompanyService` (Revendeur) | **Écrit, activé** (2026-12-03) | Fiche publique d'une société (aucune coordonnée lue), productions publiques | — | G2 |
| `OrderService` (Revendeur) | **Écrit, activé** (2026-12-03) | Commandes, fiche, passe de retrait (jeton lu pour l'acheteur seulement, une seule lecture) | `create_order_with_reservation`, `cancel_order_and_release_reservation`, `create_order_from_demand_response` (messages du Web) | G2 ; 038 (OBS-2) recommandée avant publication |
| `DemandService` | **Écrit, activé** (2026-12-06) | Demandes du revendeur (filtre `reseller_id`), fiche, propositions reçues (société : identifiant et nom seulement) ; listes du formulaire (lectures de la page du Web) | Création, modification, annulation par les fonctions de **MP-3a** seulement ; fonction absente : « pas encore disponible », rien d'écrit | Lectures : G2 ; écritures : **MP-3a** appliquée ; publication : MP-3b |
| `MarketDemandService` (Société) | **Lectures écrites, activées** (2026-12-06) | Demandes du marché (publiques et ciblées sur la société, refusées retirées), fiche, réponse de la société seule ; revendeur : nom commercial, type, ville seulement ; analyse agrégée (colonnes nommées) | Refus et proposition (écritures du Web sous la garde de la 030 ; notification par `notify_reseller_of_demand_response`) | G2 ; date estimée : MP-1 (D-12) ; analyse agrégée : § 15.5 (BR-MKT-01) |
| `CompanyDashboardService` | **Écrit, activé** (2026-12-06) | Lectures directes du Web (D-19, recommandation de la feuille de route) : produits, productions, campagnes et réservations, demandes du marché, commandes ; chaque bloc illisible signalé, jamais 0 ; chiffre d'affaires paginé | — | G2 |
| `CompanyOrderService` | **Écrit, activé** (2026-12-03) | Commandes reçues, fiche, recherche pour livraison (réponse neutre, jeton jamais recopié) | `update_order_status`, `cancel_order_and_release_reservation`, `confirm_order_delivery` | G2 |
| `CompanyProductService` | **Lectures écrites, activées** (2026-12-06) | Catalogue (colonnes du Web, **aucune note interne lue**), engagements par unité, analyse des demandes (`null` en cas de panne, jamais 0) | Produits, notes privées : message « pas encore disponible » | G2 ; notes : **035** et W1 ; photos : **MP-7** |
| `CompanyProductionService` | **Lectures écrites, activées** (2026-12-06) | Productions de la société, fiche | Création, modification : message « pas encore disponible » | G2 ; photos : **MP-7** |
| `CompanyCampaignService` | **Écrit, activé** (lectures 2026-12-06, écritures 2026-12-07) | Campagnes, destinations (ordre de création), réservations actives ou confirmées (disponibilité), lien public ; formulaire de création (productions récoltées et disponibilité, provinces du pays, demande agrégée) | Création par **MP-4** seulement (fonction absente : « pas encore disponible », rien d'écrit) ; statut, réouverture, report : écritures du Web en production. Modification : « pas encore disponible » | Lectures, statut, réouverture, report : G2 ; création : **MP-4** appliquée ; modification : **MP-5** |

Tous les contrats sont écrits (2026-12-06). `OnboardingService` reste désactivé jusqu'à MP-2. Écritures encore non branchées : modification de campagne (MP-5), catalogue et productions (voie B à vérifier avec la garde 032 ; photos : MP-7). Le tableau de bord suit D-19 dans sa recommandation (lectures directes comme le Web ; une fonction d'agrégats seulement si une lenteur est constatée).

## 4. Dépendances entre les deux missions

| Travail de la mission B | Dépend de (mission A ou décision) |
| :--- | :--- |
| Toute première connexion du mobile (session, lectures) | G0 → C1 → 034 → 037 → 035 (G1) → W1 déployé → G2 (validation de sécurité) |
| Inscription, confirmation, mot de passe oublié depuis le mobile | D-16 (§ 9) : `/auth/confirm` déployée puis modèles d'e-mail modifiés ; `expo-crypto` (§ 15.1) ; SMTP de production avant publication (S-15) |
| Onboarding mobile (écriture) | MP-2 appliquée (préparée, banc 16/16), après W1 (§ 15.2) |
| Demandes mobiles (écriture) | MP-3a (code prêt : fonction absente → « pas encore disponible ») ; publication après MP-3b |
| Création de campagne (mobile ; Web W2) | MP-4 appliquée (préparée, banc 37/37, § 17.1) ; code prêt : fonction absente → « pas encore disponible » (mobile), chemin direct d'avant (Web) |
| Modification de campagne mobile | MP-5, après 038 (§ 10.1) |
| Statut, réouverture, report d'une campagne (mobile) | Aucune migration (écritures du Web en production) ; G2 |
| Catalogue mobile avec notes | 035 |
| Photos mobiles | MP-7a, MP-7b, D-14 |
| Livraison par le mobile (`lookup_order_for_delivery`) | Aucune pour le fonctionnement ; rôle du jeton : § 10.2 |
| Propositions et commande depuis une proposition | Aucune pour le fonctionnement ; 038 (OBS-2, OBS-3) recommandée avant publication |
| Écrans de lecture (flux, campagnes, commandes, profil) | G2 seulement |

## 5. Décisions

### 5.1 Rendues le 2026-12-03

1. **D-15** autorisée ; dépendances installées et socle éprouvé (§ 7).
2. **D-16** non choisie ; comparaison et architecture demandées (§ 9).
3. **038** : préparation et tests validés ; application non validée ; placement « après G1, avec MP-6 » conservé, ordre à vérifier (§ 10.1) ; volet QR à présenter à part (§ 10.2) ; aucune suppression de la fonctionnalité sans validation.
4. **OBS-4** maintenu ouvert ; consolidation des 46 fonctions à poursuivre (revue § 2).
5. **0.2c** accepté comme résultat d'analyse ; mises à jour à préparer avec traçabilité (§ 12).
6. **Lot 0.3** à préparer, sans bloquer le travail applicatif (§ 11).
7. **Second support** : transfert reporté ; aucun démontage, aucune destruction, aucune copie supplémentaire. *(Complété le 2026-12-07, ADR-088, D-01 : aucun support indépendant disponible ; copies supplémentaires autorisées sur D: seulement, qui n'est pas un support indépendant.)*
8. **Adresse publique de la Société** : champ distinct de l'adresse de connexion, renseigné par la Société, jamais copié automatiquement (fait : § 8, MP-2).
9. **Priorité de la mission B** : profil, flux et campagnes du Revendeur (faits, § 3.1).

### 5.2 Attendues au 2026-12-03 (numérotation conservée pour le journal du § 8) et suite donnée le 2026-12-06

| N° | Décision attendue | Suite donnée le 2026-12-06 |
| :---: | :--- | :--- |
| 1 | **`expo-crypto`** pour un PKCE sûr sur le mobile | **Non validée** ; vérification demandée et faite : solution exacte, dépendances et tests au § 15.1. Dépendances inchangées |
| 2 | **OBS-4** : clôture en « accepté (option A) » | **Clos dans la revue pour les vérifications locales** ; aucune correction appliquée en production (revue § 4.5) |
| 3 | **Ordre 038 → MP-6 → MP-5** | **Conservé comme ordre technique proposé** (pas une autorisation d'application) |
| 4 | **D-04**, **D-05**, **D-28** | D-04 : **A + B** (34 lignes) ; D-05 : **aucun accès** de l'administration aux notes privées ; D-28 : **six corrections autorisées, appliquées** (§ 15.7) |
| 5 | **D-10** : variante de MP-5 | **Contrôle principal (garde) + filet en base (contrainte)** ; contrôle préalable des données existantes **obligatoire** ; migration **bloquée** si des lignes sont invalides. Fait dans MP-5 et prouvé sur banc (§ 15.4) |
| 6 | **Coordonnées recopiées** : inventaire puis V1 ou V2 | Inventaire à présenter **sans valeurs** ; aucune correction lancée ; V1 ou V2 choisie après examen de l'inventaire (§ 15.3) |
| 7 | Consignation du verdict de `rls_auto_enable` | **Dans la revue SECURITY DEFINER**, avec les preuves conservées : fait (revue § 4.7) |
| 8 | Second support | Inchangé : reporté |

Ces décisions servent de référence à la préparation locale ; **elles ne constituent pas une autorisation d'application en production** (propriétaire, 2026-12-06).

### 5.3 Encore attendues (2026-12-06)

| N° | Décision | Ce qui en dépend | Dossier |
| :---: | :--- | :--- | :--- |
| 1 | **`expo-crypto` ~58.0.8** : installation (`npx expo install expo-crypto`) et adaptateur de 6 lignes dans `bootstrap.ts` | Inscription et mot de passe oublié sur le mobile (refusés proprement d'ici là) | § 15.1 |
| 2 | **Ordre de MP-2** : confirmer W1 → MP-2 → correction des données (recommandé) | Préparation de la séance W1 | § 15.2 |
| 3 | **Exécution de l'inventaire** des coordonnées (lecture seule, par vous ou sur autorisation), puis **V1 ou V2** | Correction des données, après MP-2 | § 15.3 |
| 4 | **Analyse agrégée des demandes** (`v_market_demands_aggregated`) lisible par tout compte connecté, revendeurs compris : la réserver aux sociétés ou non (BR-MKT-01 ne tranche pas) | Rien de bloquant : le mobile Revendeur ne la lit pas | § 15.5 |
| 5 | **§ 5 facultatif de la 038** (recherche sans le jeton du QR) : l'inclure ou non | Contenu final de la 038 | § 10.2 |
| 6 | **Diagnostic PKCE en build de production** : build EAS « preview » (nuage, compte Expo) ou export local après libération de C: | Test « build de production » du § 15.1 | § 15.1 |
| 7 | ~~**Second support** : échéance ou acceptation du risque~~ **Tranché le 2026-12-07** : aucun support indépendant disponible ; copies sur D: autorisées ; risque accepté temporairement (ADR-088, P-01). **G0** : franchie le 2026-12-07 (ADR-089) ; puis G1 et suivantes | Toute écriture en base | § 11, § 18 |
| 8 | **MP-3a** : cinq écarts plus stricts que le Web et deux messages nouveaux (« Seules les demandes générales peuvent être modifiées. », « Seules les demandes actives peuvent être annulées. ») ; **D-09** : variante RPC + MP-3b (recommandée, préparée) | Application de MP-3a et MP-3b | § 16.2 |
| 9 | ~~**D-08, contenu de W1**~~ **Rendue le 2026-12-10 : contenu de W1 accepté** (ADR-091, § 22.5) ; texte d'origine : W1 contient désormais les actions des demandes « fonction MP-3a d'abord, chemin direct si elle est absente » (W2, partie demandes) | Build de W1 ; ordre MP-3a → MP-3b | § 16.3 |
| 10 | **Analyse agrégée** (n° 4) : votre directive du 2026-12-06 (« aucune fonctionnalité d'analyse accessible aux Revendeurs ») va dans le sens de la réserver aux sociétés ; migration courte à préparer sur votre accord | Facultatif, sans effet sur les écrans | § 16.5 |
| 11 | **MP-4** (ajouté le 2026-12-07) : six écarts plus stricts que le Web, sans droit nouveau, et **un message nouveau** (« Statut initial invalide : une campagne est créée en brouillon ou ouverte (active). ») | Application de MP-4 | § 17.1 |
| 12 | **Modification de campagne sur le mobile** : maintenue « pas encore disponible » jusqu'à MP-5 (décision du § 3.1 conservée) ; l'avancer avant MP-5 demanderait votre accord | Gestion complète des campagnes sur le mobile | § 17.3 |
| 13 | **D-26** (fermer ou non l'insertion directe dans `campaigns` après MP-4) et **D-27** (droits d'écriture de l'administration sur les campagnes) : toujours non tranchées ; MP-4 n'y touche pas | Une éventuelle « MP-4b » de fermeture, sur le modèle de MP-3b | § 17.1 |
| 14 | ~~**G0** (non franchie)~~ **G0 franchie le 2026-12-07 (ADR-089, § 20.1)** ; texte d'origine : D-01, D-03 et D-06 (a) **rendues le 2026-12-07** (ADR-088) ; caractère d'essai des données **confirmé** par vous. Restent : **l'autorisation expresse de la séance 1** (procédure prête, § 18.5) ; puis P-02a et P-02b (copie restaurée, fichier d'échange), ou le maintien écrit de E-02 et E-03, au plus tard à la validation de G0 | Toute écriture en base | § 17.4, § 17.5, § 18 |

## 6. Prochain résultat fonctionnel attendu

**Première connexion réelle du mobile** (lot 4.2) : connexion par mot de passe d'un compte d'essai Société et d'un compte d'essai Revendeur, orientation vers le bon espace, flux et campagnes du Revendeur, profil, notifications, déconnexion, reprise de session après redémarrage. Côté code, tout est prêt : il ne manque que `EXPO_PUBLIC_SUPABASE_URL` et `EXPO_PUBLIC_SUPABASE_ANON_KEY`, fournies après G2. Côté base : G0 → G1 → G2.

---

## 7. D-15 : dépendances installées (2026-12-03)

| Paquet | Version | Rôle | Remarque |
| :--- | :--- | :--- | :--- |
| `@supabase/supabase-js` | 2.120.0 (`^2.120.0`) | Client (Auth, PostgREST, RPC) | Option `lock` dépréciée, non employée ; flux PKCE ; aucune lecture de session dans une URL |
| `expo-secure-store` | 58.0.3 (`~58.0.3`, version du SDK 58), greffon dans `app.json` | Session chiffrée | Adaptateur en morceaux (moins de 2 048 octets par entrée) ; présence dans Expo Go à prouver au premier essai (feuille de route § 13.3) |
| `react-native-url-polyfill` | Non installé | — | React Native 0.88 fournit `URL` ; à n'ajouter que si le premier démarrage échoue |

Pas de stockage en clair (`async-storage` non installé). Configuration : `EXPO_PUBLIC_SUPABASE_URL`, `EXPO_PUBLIC_SUPABASE_ANON_KEY` (clé `anon` ou `sb_publishable_` ; toute clé secrète est refusée au démarrage), `EXPO_PUBLIC_WEB_URL` facultative. Aucun fichier `.env` créé : les valeurs arrivent après G2.

---

## 8. Journal des interventions (2026-12-03)

| Tâche | Attendu | Réalisé | Fichiers | Tests | Bloqué / dépendance | Prochaine action |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| A-A à A-E : revue des 46 fonctions | Verdicts consolidés, aucun enregistré | 7 « à durcir », 1 « à justifier », 1 « ouvert » (OBS-4), 37 « conformes » ; cinq justifications complétées (n° 14, 19, 20, 41, 42) | `docs/revue-security-definer-propositions.md` | — | Verdicts acceptés comme propositions de travail (2026-12-03), sans autorisation de production | Consigner dans le CSV D1 (voie : décision n° 7) |
| A-B : migration 038 | Préparée, répétée, non appliquée | Banc : 10/19 → **19/19** → retour 10/19 ; suites 030 et 032 identiques avant et après ; ordre vérifié : passer **avant MP-5** (§ 10.1) ; en-tête mis à jour (commentaires seulement) | `supabase/pending/20261203000038_*`, `supabase/tests/security_definer_hardening_038_test.sql`, `D:\radiza-mission-a\banc-038.ps1` | banc 19/19 | Application : après G1, sur autorisation | Décision n° 3 |
| A-B : MP-2 (S-05 et adresse publique) | Préparée, répétée, non appliquée | Redéfinition de `complete_user_onboarding` à partir de la 027 (générateur à remplacements uniques) : type de revendeur absent, vide ou invalide refusé avec le message du Web ; `companies.email` plus alimentée avec l'adresse de connexion. Seul chemin d'insertion dans `resellers` et `companies` (le déclencheur d'inscription ne crée que le profil). Banc : **8/15 → 15/15 → 8/15** après retour arrière ; suite d'onboarding existante 9/9 avant et après | `supabase/pending/20261203000039_mp2_onboarding_type_explicite.sql` (+ `.rollback.sql`), `supabase/tests/mp2_onboarding_type_explicite_test.sql`, `D:\radiza-mission-a\banc-mp2.ps1` | banc 15/15 (16/16 avec le téléphone, plus bas) | Application : après W1, sur autorisation | — |
| A-C : OBS-4 | Présentation en quatre points | Faits établis : le jeton sert à retrouver la commande, pas à prouver la remise (§ 10.2) | ce document | — | Décision n° 2 | — |
| A-G : second support | — | Reporté | — | — | Décision du propriétaire | — |
| B-A à B-C : socle mobile | Vrai client, session, stockage sécurisé | D-15 installée ; client réel (`realClient.ts`), démarrage (`bootstrap.ts`), cycle de vie `AppState` ; flux **PKCE** ajouté (le flux implicite par défaut aurait renvoyé un lien d'e-mail du mobile sur le Web avec les jetons dans l'adresse) | `mobile/package.json`, `app.json`, `src/services/index.ts`, `src/services/supabase/{realClient,bootstrap,sessionLifecycle,client,index}.ts` | 5 tests du vrai client (faux serveur) | G2 ; D-16 | — |
| B-D : profil, flux, campagnes | Services réels | `ProfileService`, `FeedService`, `CampaignService` : mêmes requêtes que le Web ; règles copiées du Web avec tests de parité ; disponibilité inconnue si la RPC échoue (jamais 0) ; compteurs en panne = erreur (jamais 0) | `src/services/supabase/{profile,feed,campaigns,resellerShared}.ts`, `rules/*` | 6 + 4 tests | G2 | `CompanyService`, `OrderService` |
| Décision 8 : adresse publique | Champ distinct, jamais copié | Web : plus de repli sur l'adresse du compte dans le profil de la Société ; mobile : `companyContactEmail` sans repli ; MP-2 : plus de copie à l'onboarding | `src/components/company/profile/CompanyProfileView.tsx`, `mobile/src/domain/companyProfile.ts`, MP-2 | tests mobiles | Adresses déjà copiées : décision n° 6 | — |
| A : essai combiné 038 → MP-6 → MP-5 | Trois migrations sur une base jetable, retours arrière dans l'ordre inverse | MP-5 et MP-6 écrites ; banc combiné : à chaque état, 038, MP-6, MP-5, OBS-4, 030 et 032. Après les trois : **19/19, 9/9, 12/12, 14/14**, 030 et 032 validées ; chaque retour arrière rend un schéma **identique** (empreintes) à l'état précédent (§ 10.1) | `supabase/pending/20261203000040_*`, `20261203000041_*`, `supabase/tests/mp5_min_order_test.sql`, `mp6_zones_visibilite_test.sql`, `D:\radiza-mission-a\banc-combine.ps1` | banc combiné | Application : après G1, sur autorisation | Décisions n° 3 et 5 |
| A : OBS-4 | Preuve qu'une société ne peut rien faire avec le jeton d'une autre | `obs4_qr_token_isolation_test.sql` : **14/14** dans les sept états (avant 038, après chaque migration, après chaque retour arrière) (§ 10.2, point 5) | `supabase/tests/obs4_qr_token_isolation_test.sql` | banc | — | Décision n° 2 |
| A : PKCE (précision demandée) | Vérifier où va le `code_verifier` | Jamais dans une adresse, jamais vers le Web ; envoyé une fois, au serveur d'authentification, dans le corps d'un POST, puis effacé. Constat : sans WebCrypto, supabase-js passerait sans bruit en PKCE `plain` avec `Math.random` ; garde ajoutée (§ 9.4) | `mobile/src/services/supabase/{pkce,auth,realClient}.ts`, `mobile/tests/supabase-client-reel.test.mjs` | 6 tests du vrai client | `expo-crypto` : décision n° 1 | — |
| Décision 7 : téléphone public | Numéro public indépendant du numéro du compte | MP-2 : plus de repli sur `profiles.phone` (banc **8/16 → 16/16 → 8/16**, onboarding 9/9 identique) ; Web : profil sans repli, onboarding sans préremplissage, libellés « personnel (privé) » et « public de la société » ; mobile : `companyContactPhone` sans repli, onboarding idem (§ 14) | MP-2, `CompanyProfileView.tsx`, `OnboardingForm.tsx` (Web et mobile), `src/lib/actions/auth.ts`, `mobile/src/domain/companyProfile.ts` | banc MP-2 ; tests mobiles ; `tsc` Web 0 | Données déjà copiées : décision n° 6 | — |
| Coordonnées déjà recopiées | Inventaire et correction possible, sans toucher aux données | Requête de comptage (aucune valeur renvoyée) et correction en une instruction, terminée par `ROLLBACK` ; répétées sur banc avec quatre sociétés d'essai ; **défaut trouvé et corrigé** (deux mises à jour successives : la seconde ne voyait plus la copie, `updated_at` rafraîchi par le déclencheur) (§ 14) | `supabase/pending/inventaire_contacts_societes.sql`, `correction_contacts_societes.sql`, `D:\radiza-mission-a\banc-contacts.ps1` | banc | Exécution : propriétaire ou autorisation | Décision n° 6 |
| B : fiches des sociétés et commandes du Revendeur | Services réels | `CompanyService` (aucune coordonnée lue) ; `OrderService` : lectures, passe de retrait (jeton : une seule lecture, filtrée sur l'acheteur), commande, annulation, commande depuis une proposition, messages du Web | `mobile/src/services/supabase/{companies,orders}.ts` | 10 tests | G2 | — |
| B : commandes reçues par la Société | Service réel | `CompanyOrderService` : liste, fiche (filtre `company_id`), statut, annulation, recherche pour livraison (réponse neutre identique, jeton jamais recopié), confirmation | `mobile/src/services/supabase/companyOrders.ts` | 6 tests | G2 | Lectures Société restantes |
| Garde-fou du jeton | Aligné sur la règle écrite | Le test interdisait le jeton dans tout le service Supabase ; la règle (feuille de route § 10.3) est « jamais côté Société, le QR de retrait pour l'acheteur ». Test resserré : une seule lecture permise, dans le passe de retrait filtré sur `reseller_id` | `mobile/tests/supabase-socle.test.mjs` | — | — | — |
| Ensemble du mobile | Aucune régression | — | — | **288/288**, `tsc` 0 erreur ; `tsc` du Web 0 erreur | — | — |

---

## 9. D-16 : liens d'e-mail (inscription, confirmation, mot de passe oublié)

### 9.1 Constats

* **Web** [code lu] : les liens d'e-mail reviennent sur `/auth/callback` (`?flow=signup` ; `?flow=recovery&type=recovery&next=/reset-password`). La route n'accepte qu'un `code` PKCE (`exchangeCodeForSession`). Sans code, elle renvoie vers `/login?error=invalid_link` ; si l'échange échoue, vers `confirmation_expired` ou `recovery_expired`. Après une confirmation, elle ferme la session et affiche `/login?verified=true` ; après une récupération, elle pose la preuve de récupération (SEC-10) et ouvre `/reset-password`.
* **PKCE** : le vérificateur reste sur l'appareil qui a fait la demande. Un lien demandé depuis le mobile ne peut donc pas être échangé par le Web, ni l'inverse.
* **Mobile** : client PKCE depuis le 2026-12-03 ; redirections vers les pages du Web (`webAuthRedirects`) ; aucune lecture de session dans une URL ; aucun écran « nouveau mot de passe ». Le flux implicite (défaut de supabase-js) est écarté : les jetons de session arriveraient dans le fragment de l'adresse sur le Web, que la route ne lit pas, et resteraient dans la barre d'adresse et l'historique du navigateur.
* **Supabase** : configuration Auth commune au Web et au mobile (Site URL, URL autorisées, modèles d'e-mail, SMTP). Modèles actuels non relevés [V] (fiche de configuration 16 en grande partie « À relever »). SMTP de production obligatoire avant la publication (S-15), quelle que soit l'option.

### 9.2 Comparaison

« W tel quel » est l'option W de la feuille de route (§ 13.2) sans changement ; « W + `token_hash` » est la même option, avec un lien vérifiable par le serveur du Web.

| | W tel quel | W + `token_hash` (proposée) | L — lien `radiza://` | O — code à usage unique |
| :--- | :--- | :--- | :--- | :--- |
| **Web** | Aucun changement | Nouvelle route `/auth/confirm` (`verifyOtp` avec `token_hash`), mêmes suites que `/auth/callback` ; `/auth/callback` conservée (Google, liens déjà envoyés) | Aucun changement | Aucun si le modèle garde aussi le lien ; sinon écran de saisie du code |
| **Mobile** | Aucun nouvel écran ; « Mot de passe oublié » doit ouvrir la page du Web | Aucun nouvel écran ; demandes faites depuis l'application | Retour dans l'application, écran « nouveau mot de passe », build de développement (`expo-dev-client`, `android.package`) | Écrans de saisie du code (inscription, réinitialisation) et « nouveau mot de passe » |
| **Supabase** | Aucun changement | Modèles « Confirm signup », « Reset password » (et « Change email address » s'il sert) : lien `{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=…` ; aucune URL de redirection nouvelle | `radiza://…` ajoutée aux URL autorisées | Modèles avec `{{ .Token }}` ; longueur et durée du code [V] |
| **Lien d'inscription** | Demandé depuis le mobile : échange impossible sur le Web, message « lien expiré » alors que l'adresse est vraisemblablement confirmée [à prouver] | Adresse confirmée et message juste, quel que soit le client d'origine | Retour automatique si le lien est ouvert sur le téléphone | Code saisi dans l'application |
| **Lien de réinitialisation** | Demandé depuis le mobile : échoue (même raison) ; seul le parcours entièrement Web fonctionne | Nouveau mot de passe saisi sur la page Web existante, puis connexion dans l'application | Nouveau mot de passe dans l'application | Code et nouveau mot de passe dans l'application |
| **Expo Go** | Oui | Oui | Non (adresses `exp://`) | Oui |
| **Lien ouvert sur un autre appareil** | Comme ci-dessus | Fonctionne | Échoue (schéma inconnu de l'ordinateur ; vérificateur absent) | Fonctionne (le code se lit partout) |
| **Sécurité** | Aucun jeton dans une adresse ; message trompeur à l'inscription | Aucun jeton de session dans une adresse ; lien à usage unique ; preuve de récupération conservée | Un schéma personnalisé peut être revendiqué par une autre application (PKCE atténue) | Code court : limites de tentatives de Supabase [V] |
| **Autorisations** | Aucune | Déploiement du Web, **puis** modification des modèles (réglage de production) | Réglage de production ; build EAS (D-17, D-18) | Réglage de production ; textes communs Web et mobile |

### 9.3 Architecture unique proposée : liens https du Web vérifiés par `token_hash`

1. **Un seul point d'arrivée** pour tous les liens d'e-mail : `https://<Web>/auth/confirm`. Le serveur du Web vérifie le lien (`verifyOtp`) ; le résultat ne dépend plus de l'appareil ni du client qui a fait la demande.
2. **Un seul flux client** : PKCE partout (Web : `@supabase/ssr` ; mobile : depuis le 2026-12-03).
3. **Un seul écran de nouveau mot de passe** : celui du Web (`/reset-password`, preuve de récupération SEC-10). Le mobile n'en crée pas en V1.
4. **Le mobile ne traite aucun lien** : après une confirmation ou une réinitialisation, l'utilisateur se connecte dans l'application avec son mot de passe ; message « ouvrez le lien reçu, puis revenez vous connecter ».
5. **Évolution sans rupture** : les mêmes adresses https pourront ouvrir l'application plus tard (liens d'application Android vérifiés, fichier `assetlinks.json` publié par le Web). C'est l'option L sans schéma personnalisé et sans nouveau changement des modèles. Le code (O) peut s'ajouter au même modèle si un besoin apparaît.
6. **Déconnexion** : limitée à l'appareil (déjà en place) ; la session Web n'est pas touchée.

Ordre, chaque étape sur autorisation : (a) route `/auth/confirm` écrite et testée en local (**fait le 2026-12-06**, § 15.6) ; (b) déploiement du Web ; (c) modèles modifiés dans Supabase, essai du propriétaire avec un compte d'essai sur le Web, puis depuis Expo Go ; (d) inscription et mot de passe oublié ouverts sur le mobile, à G2. Inverser (b) et (c) casserait les liens envoyés entre-temps. À prouver par essai : vérification d'une demande PKCE faite depuis le mobile ; lien expiré ou déjà utilisé → message clair, aucune session ouverte. En attendant : aucune inscription ni réinitialisation réelle depuis le mobile (de toute façon après G2).

### 9.4 PKCE : précision demandée par le propriétaire (2026-12-03)

**Correction d'une formulation du rapport précédent.** Le « code secret » du PKCE est le **`code_verifier`** : une valeur aléatoire créée sur l'appareil au moment de la demande (inscription ou mot de passe oublié). Il n'est pas « jamais envoyé » : il est envoyé **une fois**, au serveur d'authentification de Supabase, à l'échange du code. C'est le fonctionnement normal du PKCE.

| Étape | Ce qui circule | Où | Vérifié par |
| :--- | :--- | :--- | :--- |
| Demande (`signUp`, `resetPasswordForEmail`) | Seulement le `code_challenge` = SHA-256 du vérificateur en base64url, méthode `s256` | Corps de la requête vers `/auth/v1/signup` ou `/recover` | Test : empreinte recalculée et comparée |
| Conservation | Le vérificateur (112 caractères hexadécimaux, 56 octets aléatoires) | Stockage sécurisé de l'appareil (`radiza.auth-code-verifier`), jamais dans une adresse | Test : absent de toute adresse, de tout paramètre et de tout corps avant l'échange |
| Lien d'e-mail | Un code à usage unique | Adresse du lien | — |
| Échange | Le code **et** le vérificateur | `POST /auth/v1/token?grant_type=pkce`, corps `{auth_code, code_verifier}`, en HTTPS, au serveur d'authentification seulement ; clé `anon` | Test : seul paramètre `grant_type=pkce` ; vérificateur effacé ensuite |
| Web | Jamais le vérificateur du mobile | — | Par construction : un lien demandé depuis le mobile ne peut pas être échangé par le Web (d'où l'option W, `token_hash`, § 9.3) |

**Constat nouveau (lu dans `@supabase/auth-js` 2.120.0) :** le vérificateur est tiré par `crypto.getRandomValues` et l'empreinte par `crypto.subtle.digest`. React Native 0.88 et Expo SDK 58 ne fournissent ni l'un ni l'autre. Sans eux, la bibliothèque ne s'arrête pas : elle passe **sans bruit** à `Math.random` (non cryptographique) et à la méthode `plain` (le vérificateur lui-même envoyé dans la demande). Le PKCE serait alors affaibli.

**Garde posée (locale, sans dépendance) :** `mobile/src/services/supabase/pkce.ts`. Sans WebCrypto sûr, l'inscription et le mot de passe oublié sont **refusés** avec un message clair (« utilisez le site Web Radiza, puis connectez-vous ici ») ; la connexion par mot de passe, qui n'emploie pas le PKCE, reste intacte. `installWebCrypto` est prêt pour brancher un fournisseur sans jamais écraser un `crypto` existant.

**Correction proposée (décision n° 1) :** `expo-crypto` (module Expo officiel, version du SDK 58), installé par `npx expo install`, branché par `installWebCrypto` avant la création du client. Vérification complète demandée le 2026-12-06 : **§ 15.1** (solution exacte, dépendances, tests sur Expo Go et en build de production).

---

## 10. Migration 038

### 10.1 Dépendances et ordre d'application

| 038 | Fonction | Autre migration qui la touche | Conséquence |
| :--- | :--- | :--- | :--- |
| § 1 S-09 | `reseller_has_order_on_company_product`, `reseller_has_order_or_demand_on_production` | MP-6 (même correction prévue) ; option R-2 de MP-6 (`search_path = ''`) | MP-6 se réduit à S-12 et aux options D-11 ; R-2 après la 038 (la 038 rétablit `public, pg_temp` sur ses fonctions) |
| § 2 S-10 | `get_campaign_stock_summary` | MP-6 ; R-2 | Idem |
| § 3 OBS-2 | `create_order_from_demand_response` | MP-3a la laisse inchangée (un de ses tests vérifie qu'elle passe la demande à `converted`) | Aucun conflit ; MP-3a testée sur une base avec 038 |
| § 4 OBS-3 | `demand_response_target_is_valid` | MP-1 modifie `guard_demand_response_write`, qui l'appelle | Aucun conflit de texte ; MP-1 répétée sur une base avec 038 |
| § 5 OBS-4 (facultatif) | `lookup_order_for_delivery` | Aucune | Dépend du § 10.2 |
| § 6 OBS-1 | `guard_campaign_business_rules` | **MP-5** (n° 10 : sa recommandation place la borne B5 dans cette fonction) ; MP-4 (n° 12) ne la redéfinit pas mais en dépend (précondition « gardes réelles = 031 et 032 ») | **Conflit** : chaque `CREATE OR REPLACE` efface la version précédente |

Vérifié : 034 à 037 ne touchent aucune de ces fonctions ; MP-2 ne redéfinit que `complete_user_onboarding` ; MP-3a ajoute des fonctions nouvelles ; MP-7 ne touche que Storage.

**Le conflit** : placée « avec MP-6 » au n° 17, donc après MP-5, la 038 telle qu'elle est écrite (à partir de la 032) retirerait sans bruit la borne B5 de la garde ; seule la contrainte `NOT VALID` resterait comme filet, sans le message du Web. Dans l'ordre inverse, une MP-5 écrite à partir de la 032 retirerait le contrôle d'OBS-1.

**Recommandation**, qui conserve « après G1, avec MP-6 » (MP-6 peut s'appliquer à tout moment après G1, feuille de route § 8.6) : bloc « 038 puis MP-6 (S-12 ; R-2 en option) » **après G1 et avant MP-5**, au plus tôt juste après 035, au plus tard juste avant MP-5. MP-5 et MP-4 sont alors préparées à partir de la définition « 032 + 038 § 6 », relue en production (relevé 04) avant leur écriture. Autre voie, non recommandée : laisser la 038 au n° 17 et la régénérer depuis la définition alors en production (le générateur s'arrête si le texte attendu a changé, mais il faudrait le faire lire le relevé au lieu de la 032).

**Essai combiné réalisé le 2026-12-03 (décision du propriétaire n° 3).** MP-6 (`20261203000040`, S-12 seulement : la 038 couvre déjà S-09 et S-10) et MP-5 (`20261203000041`, garde reprise de la 038 § 6 + borne B5, `min_order_quantity` ajoutée aux colonnes du déclencheur, contrainte `chk_campaign_min_order_le_marketable` `NOT VALID` puis validée s'il n'y a aucune ligne en défaut) sont écrites, avec leurs retours arrière. Banc jetable (`D:\radiza-mission-a\banc-combine.ps1`, 74 s), même batterie à chaque état :

| État | 038 | MP-6 | MP-5 | OBS-4 | 030 | 032 | Empreinte du schéma |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :--- |
| Initial | 10/19 | 4/9 | 3/12 | 14/14 | ✅ | ✅ | — |
| Après 038 | 19/19 | 4/9 | 4/12 | 14/14 | ✅ | ✅ | — |
| Après 038 + MP-6 | 19/19 | 9/9 | 4/12 | 14/14 | ✅ | ✅ | — |
| **Après 038 + MP-6 + MP-5** | **19/19** | **9/9** | **12/12** | **14/14** | ✅ | ✅ | — |
| Retour MP-5 | 19/19 | 9/9 | 4/12 | 14/14 | ✅ | ✅ | = « après 038 + MP-6 » |
| Retour MP-6 | 19/19 | 4/9 | 4/12 | 14/14 | ✅ | ✅ | = « après 038 » |
| Retour 038 | 10/19 | 4/9 | 3/12 | 14/14 | ✅ | ✅ | = « initial » |

* **Contrôle de quantité minimale présent et fonctionnel après les trois** : création au-dessus de la quantité refusée avec le message du Web ; égalité acceptée ; modification du seul minimum refusée (sans l'ajout de la colonne au déclencheur, elle passait) ; baisse de la quantité sous le minimum refusée ; même refus par `update_campaign_with_destinations` ; filet de la contrainte actif même hors déclencheurs.
* **OBS-1 conservé** : une autre société reçoit le refus d'appartenance, ni le message de MP-5 ni les volumes (sans la 038 : « Volume insuffisant… 90 déjà engagés sur 100 », la fuite d'origine).
* Empreinte = fonctions et droits, politiques, déclencheurs, contraintes du schéma `public` : chaque retour arrière rend exactement l'état précédent.
* Contrôles en échec avant application : exactement les fuites et absences attendues (aucun échec de non-régression). Aucune connexion à Supabase.

### 10.2 Jeton du QR (OBS-4), en quatre points

**1. Comportement actuel** [code lu ; relevé du 2026-12-03]
* À la création de chaque commande, `qr_code_token` reçoit 24 octets aléatoires en hexadécimal (48 caractères), unique et obligatoire (migration 016 ; relevé 07). Il est distinct du numéro de commande (`CMD-…`) et de l'identifiant.
* **Revendeur** : son QR contient le jeton (à défaut, le numéro), affiché dans ses commandes (Web : `ResellerOrderCard`, `ResellerOrderDetailView`, `ResellerOrdersView` ; mobile : passe de retrait, rendu du QR en attente de la dépendance D-M6).
* **Société** : elle retrouve la commande par scan ou par saisie du numéro (`lookup_order_for_delivery` : jeton, numéro ou identifiant ; commande d'une autre société → aucune ligne). Elle confirme par `confirm_order_delivery(p_order_id, p_notes)`, qui ne demande pas le jeton. Le Web propose aussi « Confirmer la livraison » directement depuis une commande « prête » (`CompanyOrderDetailDrawer`), sans scan ni saisie.
* Ce que la Société lit : la politique `orders_select` lui ouvre la ligne entière, jeton compris ; le Web le sélectionne (`getCompanyOrders`, `getCompanyOrderById`) sans l'afficher ; la recherche le renvoie ; `DeliveryConfirmationModal` ne s'en sert pas. Le mobile Société ne le lit jamais (test).
* Règles écrites : BR-ORD-06 (jeton opaque), BR-ORD-07 (le QR n'est jamais présenté côté Société), BR-ORD-08 (recherche cloisonnée) ; **FUT-04** (`decisions-log.md` § 19) : « QR Codes de sécurisation » reportés, « remplacé en V1 par mise à jour manuelle des statuts logistiques » ; `AGENTS.md` § 3.5 range les « QR codes de livraison » parmi les fonctionnalités futures.
* **En V1, le QR sert à identifier la commande au retrait ; il ne prouve ni la présence du revendeur ni son accord.**

**2. Risque de sécurité**
* Exposition du jeton à la Société : **aucune capacité nouvelle**. Elle retrouve déjà ses commandes par le numéro et les confirme par l'identifiant ; le jeton n'ouvre aucune autre commande ni aucune autre société (recherche cloisonnée, RLS). Risque nul en capacité, faible en hygiène : une donnée destinée à l'acheteur circule chez le vendeur.
* Hors de la société vendeuse : le jeton n'est lisible que par le revendeur acheteur, la société vendeuse et l'administration ; un QR photographié ne sert à personne d'autre.
* **Le risque réel ne dépend pas du jeton** : la confirmation de livraison repose sur la seule déclaration de la Société. Un membre de la société peut marquer « livrée » une commande « prête » sans remise effective : réservation confirmée, vente réalisée comptée (BR-ORD-12), revendeur notifié (`COMMANDE_LIVREE`), sans moyen de contester dans l'application. Cacher le jeton à la Société ne réduit pas ce risque. Traces existantes : `delivered_by`, `delivered_at`, `audit_logs` (`ORDER_DELIVERED`), notification.

**3. Effet sur le flux de livraison, selon la correction**
* **A — identification (rôle V1), hygiène** : la recherche ne renvoie plus le jeton (038 § 5). Aucun effet sur la livraison : la fenêtre de confirmation ne l'emploie pas, le mobile ne le lit pas. `orders_select` l'expose toujours ; le retirer de la lecture de la Société demanderait une vue ou une RPC propre au revendeur (le même rôle `authenticated` sert aux deux) et des changements du Web, pour un risque nul en capacité.
* **B — preuve de remise** : `confirm_order_delivery` exigerait le jeton présenté par le revendeur ; la Société ne pourrait plus le lire (lecture retirée, jeton fourni au seul revendeur par RPC) ; « Confirmer la livraison » sans scan disparaîtrait. Effets : livraison impossible si le revendeur n'a ni téléphone, ni réseau, ni batterie ; scanner obligatoire sur le mobile Société (`expo-camera`, D-M6, D-18) ou code court à créer (48 caractères ne se saisissent pas à la main) ; procédure de secours à définir (règle métier nouvelle) ; changements de la base, du Web et du mobile. C'est l'avancement de FUT-04.

**4. Comportement proposé après correction**
* **Recommandation : A.** Le jeton, le QR et la recherche restent tels quels ; rien n'est supprimé. BR-ORD-07 est précisée : « le jeton est lisible par la Société par construction (lecture de la commande), sans usage ni affichage ; il n'est pas une preuve de remise (FUT-04) ». Le § 5 de la 038 est alors une hygiène sans effet, à inclure ou non ; OBS-4 se clôt en « à justifier : accepté ».
* Si vous voulez une preuve de remise (B) : c'est FUT-04 avancé, à cadrer comme un lot dédié (procédure de secours, code court, caméra), pas comme une correction de sécurité ; le § 5 de la 038 serait alors retiré, la séparation se faisant autrement.
* Décision rendue le 2026-12-03 : **A** ; OBS-4 clos dans la revue le 2026-12-06 pour les vérifications locales (aucune correction appliquée en production).

**5. Preuve demandée par le propriétaire (option A retenue le 2026-12-03).** `supabase/tests/obs4_qr_token_isolation_test.sql` met une société B en possession du jeton, du numéro et de l'identifiant d'une commande « prête » de la société A, et essaie tout :

| Essai de la société B | Résultat |
| :--- | :--- |
| Recherche par le jeton, le numéro, l'identifiant | Aucune ligne, même réponse qu'un jeton inexistant |
| Lecture directe (API) de la commande, de ses lignes, de ses réservations | Rien |
| Confirmation de livraison, changement de statut, annulation | « Accès refusé » |
| Écriture directe du statut ou du jeton | Refusée (droits retirés par la 030) |
| Commande de A après les essais | Intacte (statut, jeton, aucune livraison enregistrée) |

Autre revendeur : rien ; visiteur sans compte : refusé. Non-régression : l'acheteur lit son jeton ; la société A retrouve sa commande par le jeton et confirme la livraison. **14/14 dans les sept états de l'essai combiné** (avant la 038, après chaque migration, après chaque retour arrière). Le critère posé pour clore OBS-4 est rempli : le jeton ne permet à une société ni de consulter les commandes d'une autre, ni d'effectuer une opération non autorisée. Le mobile Société ne lit ni ne recopie jamais le jeton (tests). FUT-04 n'est pas lancé.

---

## 11. Lot 0.3 : fiche de décision D-01 à D-06 et D-28

| D | Objet | Recommandation de la feuille de route | Déjà décidé ou fait (preuve) | Reste à décider |
| :--- | :--- | :--- | :--- | :--- |
| D-01 | Sauvegarde : exécutant, client PostgreSQL 17, supports, chiffrement, fraîcheur | Kit préparé par Claude, exécution par le propriétaire, deux supports chiffrés | Kit A ; lancé dans une fenêtre dédiée, mot de passe tapé par le propriétaire ; PostgreSQL 17.11 portable sur D: ; conteneur R: (BitLocker) ; copie du conteneur sur D: vérifiée (A5), sur le même disque physique, empreinte recalculée conforme le 2026-12-07 ; **décidé le 2026-12-07 (ADR-088)** : règle de fraîcheur (« Une sauvegarde du jour doit être réalisée avant toute séance qui écrit en base de données. ») ; aucun support indépendant disponible ; copies supplémentaires sur D: autorisées, **D: n'étant pas un support indépendant** ; risque résiduel accepté temporairement | — (rendue). E-01 reste ouvert : support indépendant, amélioration ultérieure sans échéance |
| D-02 | Restauration | R1 complète sur volume chiffré ; sorties limitées ; copie détruite à la fin de chaque séance | R1 complète sur S: (BitLocker), validée (0.1c) ; B3 code 0 (critères 2 et 3) ; sorties limitées ; conservation de `S:\r1`, `S:\r2` décidée par le propriétaire jusqu'après G0 ; effacement du fichier d'échange non autorisé ; **écarts E-02 (copie conservée) et E-03 (fichier d'échange) consignés (ADR-088)** | Condition de destruction de la copie (P-02a) et fichier d'échange (P-02b) : *non décidés* ; E-02 et E-03 restent ouverts (vous, 2026-12-07) ; rien n'est supprimé |
| D-03 | Relevé : autorisation et outil | SQL Editor ou MCP en lecture seule vérifiée | psql et kit C, transaction `READ ONLY` (17/17), autorisation explicite (C1) ; connecteur claude.ai non retenu (pas en lecture seule vérifiée) ; **décidé (ADR-088)** : séance 1 avec la même procédure que C1, lanceur inchangé ; fiches de configuration remplies de nouveau le jour même, par vous (P-03 tranchée) | — (rendue) |
| D-04 | C1 : variante A ou A + B ; C1 avant 034 | A + B, avant 034 | Ordre corrigé dans la feuille de route (C1 avant 034) ; **A + B retenue le 2026-12-06** (34 lignes) | Exécution : sur autorisation, avant la 034 |
| D-05 | Accès de l'administration aux notes privées | Aucun, tant qu'aucune règle métier ne le prévoit | La 035 est écrite ainsi ; **« aucun accès » confirmé le 2026-12-06** | — (mention « à préciser » de l'en-tête de la 035 à remplacer par la décision, à la préparation de G1) |
| D-06 | Environnement d'essai | (a) projet unique et banc local ; (b) environnement durable avant la mise en service | (a) confirmée le 2026-12-01 (ADR-085 : projet actuel utilisable sans restriction ajoutée, réexamen au signal du propriétaire) ; banc local en service (038, MP-2) ; **déclaration du propriétaire consignée (ADR-088, 2026-12-07)** : les comptes présents sont ses comptes de test (ceux des essais de Radiza Web), les données sont des données de test, aucun utilisateur réel n'est onboardé, aucun nouveau compte de test n'est créé ; le relevé (nombres seulement) ne le prouve pas à lui seul | (b) environnement d'essai durable : avant la mise en service (au plus tard G5), avec le traitement des données d'essai (D-22) ; guide mobile § 5.8 (D-28) |
| D-28 | Corrections documentaires | Corriger au lot 0.3 | Constats vérifiés (tableau suivant) ; **six corrections autorisées le 2026-12-06 et appliquées** | — |

Corrections de D-28 (autorisées et appliquées le 2026-12-06, mention « correction D-28, ADR-087 » dans chaque document) :

| Document | Texte actuel | Correction proposée | Preuve |
| :--- | :--- | :--- | :--- |
| `test-environment-setup.md` § 6, l. 94 | « Enregistrer les versions dans le registre des migrations (`supabase migration repair --status applied <version>`) » | « Inscrire la ligne d'historique selon la procédure du projet (ADR-040) ; `supabase migration repair` est interdit (ADR-076) » | ADR-076 ; audit |
| `security-rules.md` § 3, `demands`, DELETE | « Revendeur auteur OU Admin » | « Aucune politique : aucun client ne supprime une demande » | Relevé 01 [P 2026-12-03] : `demands_insert`, `demands_select`, `demands_update` seulement |
| `security-rules.md` § 4, `public-assets` | « `image/jpeg`, `image/png`, `image/webp`, `image/svg+xml` » | « `image/jpeg`, `image/png`, `image/webp` » | Migration 030 ; fiche de configuration de la sauvegarde |
| `mobile-development-guide.md` § 5.8 | « jamais la production pendant le développement » et note « À arbitrer » | « Projet unique pendant l'intégration (D-06 a, ADR-085), tant qu'il ne contient ni utilisateur réel ni donnée métier réelle ; environnement d'essai durable décidé avant la mise en service (D-06 b) ; aucune valeur de configuration avant G2 » | ADR-076, ADR-085 |
| *Ajout proposé* : `security-rules.md` § 4, point 1 | « 32 octets (`gen_random_bytes(32)`) » | « 24 octets (`gen_random_bytes(24)`), 48 caractères hexadécimaux » | Migration 016 ; relevé 07 [P 2026-12-03] |
| *Ajout proposé* : `security-rules.md` § 4, point 2 | « membre propriétaire de l'exploitation vendeuse » | « membre ou créateur de l'exploitation vendeuse, ou administrateur » | Migration 030 (`is_company_member_or_creator`) |

Rendu : ADR-087 pour le lot 0.3 (ADR-086 consigne les décisions du 2026-12-03) ; **ADR-088 (2026-12-07)** consigne D-01, D-02, D-03 et D-06 avec vos décisions du même jour (§ 18). **G0 n'est pas franchie pour autant** : restent la séance 1 sur votre autorisation expresse, l'arbitrage de ses résultats, P-02a et P-02b (ou le maintien écrit de E-02 et E-03) et votre validation écrite (§ 17.4, § 18.4).

---

## 12. Mises à jour documentaires préparées (traçabilité)

À appliquer en une fois, après validation, avec la mention de leur source. Les constats vérifiés ([P 2026-12-03], [V] levés) restent distincts des propositions.

| Document | Mise à jour | Nature | Source |
| :--- | :--- | :--- | :--- |
| Audit § 2.1 | S-09, S-10 : « correction préparée (038) » ; OBS-1 à OBS-3 « à durcir (038) » ; OBS-4 « ouvert » ; S-05 « correction préparée (MP-2) » | Proposition | Revue ; § 10 |
| Audit et feuille de route | Repères [P] redatés et 13 [V] levés | Constat vérifié | Rapport 0.2c § 5 |
| Feuille de route § 2.2 | « 51 fonctions, dont 46 `SECURITY DEFINER` » | Constat vérifié [P 2026-12-03] | Relevé 04 |
| Feuille de route § 5.11 | Revue : « verdicts consolidés » ; clôture à la validation | Proposition | Revue |
| Feuille de route § 8.2 | MP-2 préparée et répétée ; ajoute l'adresse publique (décision du 2026-12-03) | Fait | § 8 |
| Feuille de route § 8.6 | MP-6 réduite à S-12 et aux options D-11 ; R-2 après la 038 | Proposition | § 10.1 |
| Feuille de route § 9.3 | Bloc « 038 puis MP-6 » après G1 et avant MP-5 ; préconditions de MP-5 et MP-4 : « garde réelle = 032 + 038 § 6 » | Proposition (décision n° 3) | § 10.1 |
| Feuille de route § 10.3 | Règle « jamais `qr_code_token` côté Société » vérifiée par les tests du mobile | Fait | Tests mobiles |
| Feuille de route § 13 | Flux PKCE du mobile ; architecture D-16 proposée | Fait / proposition | § 9 |
| `business-rules.md` BR-ORD-07 | Précision sur la lisibilité du jeton par la Société | Proposition (selon décision n° 2) | § 10.2 |
| `decisions-log.md` | ADR-086 : décisions du propriétaire du 2026-12-03 (§ 5.1) et travaux qui en découlent | **Inscrit le 2026-12-03** (décisions rendues ; travaux en attente de validation) | § 5.1, § 8 |
| `decisions-log.md` | ADR-087 : décisions de référence du 2026-12-06 (sans autorisation de production) et travaux qui en découlent | **Inscrit le 2026-12-06** | § 5.2, § 15 |
| `development-status.md`, `changelog.md` | Une entrée pour la journée : D-15, services, 038, MP-2, adresse publique | Fait | § 8 |
| `docs/supabase-integration-roadmap.md` § 19 | État de la phase 0 : 0.2c accepté ; 0.3 préparé | Fait | § 2 |

---

## 13. Lot 0.3 : synthèse pour décider D-04, D-05 et D-28 (2026-12-03)

### 13.1 D-04 — Rapprochement de l'historique des migrations (C1) : variante A ou A + B

**De quoi il s'agit.** La table d'historique des migrations de Supabase (`supabase_migrations.schema_migrations`) ne compte que 14 lignes pour 34 fichiers. Les deux variantes ne touchent **que cette table** : aucun objet applicatif, aucune donnée métier. Scripts prêts et répétés sur banc (20/20), non exécutés ; copie intégrale de l'historique faite avant toute modification ; retour arrière prêt.

| | **A** | **A + B** |
| :--- | :--- | :--- |
| Ce qui est inscrit | Les 15 migrations prouvées (14) ou fortement étayées (019) ; les 10 lignes existantes renumérotées sous leur numéro de fichier | A, plus les 5 migrations indéterminées (011, 012, 013, 020, 025), marquées « remplacée, application non prouvée » |
| Historique obtenu | 29 lignes ; 5 fichiers sans ligne | 34 lignes, une par fichier |
| Ce qu'un outil Supabase en conclut | Les 5 semblent « à appliquer » : un `db push --include-all` (interdit) les rejouerait et remplacerait des fonctions actuelles par d'anciennes versions | Rien à appliquer : aucun rejeu possible par erreur |
| Ce que l'historique affirme | Uniquement des faits prouvés | Aussi que les 5 ne doivent plus être appliquées, sans affirmer qu'elles l'ont été (marqueur) |
| Protection restante contre le rejeu | La seule règle « jamais `db push`, `migration up`, `migration repair` » | La règle **et** l'historique |
| Retour arrière | Script prêt : restaure les 14 lignes depuis la copie | B seule : suppression des 5 lignes marquées ; A + B : même script |

**Conséquences concrètes.** Avec A, toute personne ou tout outil qui lance un jour `db push` sur ce projet risque de réinstaller d'anciennes fonctions (prix, stock, commandes) : la sécurité repose sur la discipline. Avec A + B, cette erreur devient sans effet ; le seul inconvénient est qu'un lecteur pressé pourrait croire les 5 migrations appliquées s'il ignore le marqueur.

**Recommandation : A + B**, exécutée **avant la 034** (sinon les scripts doivent être régénérés), par vous dans le SQL Editor, d'un seul bloc, après la sauvegarde du jour.

### 13.2 D-05 — Accès de l'administration aux notes privées des produits

**De quoi il s'agit.** Les « Notes internes » qu'une Société écrit sur ses produits (`company_products.notes`) sont aujourd'hui lisibles par tout visiteur pour les produits actifs (S-01, élevée). La 035 (préparée) les déplace dans une table privée lisible et modifiable par les seuls membres de la Société. Reste à dire si un compte administrateur de Radiza peut les lire.

| Variante | Concrètement | Ce qu'il faut changer | Conséquences |
| :--- | :--- | :--- | :--- |
| **(a) Aucun accès** (035 telle qu'écrite) | Un compte « admin » de l'application ne lit ni ne modifie aucune note, ni par écran ni par l'API | Rien | Le support ne voit pas le contenu d'une note (la Société peut le lui dicter). Vous gardez, comme propriétaire du projet, l'accès technique par le tableau de bord Supabase : à réserver aux incidents |
| (b) Lecture par l'administration | Un compte « admin » lit les notes de toutes les sociétés | Politique de lecture de la table privée + test de la 035 ; règle métier à écrire (quand et pourquoi) ; mention dans la politique de confidentialité ; écran d'administration à créer (aucun n'affiche les notes aujourd'hui, vérifié) | Les notes peuvent contenir des informations commerciales (prix d'achat, fournisseurs) : la confiance des sociétés en dépend |
| (c) Lecture et écriture | L'administration peut aussi modifier les notes d'une société | Idem (b), plus la politique d'écriture | Modifier la donnée privée d'une société sans elle : déconseillé |

**Recommandation : (a) « aucun »** : aucune règle métier ne prévoit cet accès (on n'invente pas de règle), aucun écran ne l'utilise, et (b) reste possible plus tard par une migration dédiée si un besoin réel apparaît.

### 13.3 D-28 — Corrections documentaires : ce qui est purement documentaire, ce qui changerait la technique

Les six corrections du § 11 **alignent les documents sur ce qui existe déjà** en base et dans le code : aucune ne modifie la base, le Web ni le mobile.

| Correction | Nature si vous l'acceptez | Ce qui deviendrait technique |
| :--- | :--- | :--- |
| `test-environment-setup.md` § 6 : `migration repair` interdit | Documentaire | — |
| `security-rules.md` § 3 : aucune suppression de demande par un client | Documentaire (comportement actuel : annulation par statut, aucune politique `DELETE`) | Si vous voulez que l'auteur ou l'administration **supprime** une demande : nouvelle politique, migration, test, écrans |
| `security-rules.md` § 4 : pas d'`image/svg+xml` | Documentaire (la 030 le refuse déjà) | Réadmettre le SVG : migration du bucket, risque de script dans une image (déconseillé) |
| Guide mobile § 5.8 : projet unique pendant l'intégration (D-06 a) | Documentaire | — |
| `security-rules.md` § 4 : jeton de 24 octets | Documentaire (migration 016, relevé 07) | — |
| `security-rules.md` § 4 : « membre ou créateur » de la société vendeuse | Documentaire (030) | — |

**Recommandation : autoriser les six corrections telles quelles** (une passe sur les documents, ADR-087), sans changement technique.

---

## 14. Coordonnées publiques de la Société : e-mail et téléphone (décisions du 2026-12-03)

### 14.1 Ce qui change

| | Avant | Après (préparé en local) |
| :--- | :--- | :--- |
| `companies.email` (contact public) | Rempli à l'onboarding avec l'adresse de **connexion** | Vide jusqu'à sa saisie par la Société (MP-2) |
| `companies.phone` (contact public) | Rempli à l'onboarding avec le numéro **privé** du compte si la Société n'en saisit pas | Vide si la Société n'en saisit pas (MP-2) |
| `profiles.phone` (numéro privé du compte) | Mis à jour à l'onboarding s'il était vide | **Inchangé** : mêmes usages privés (l'authentification se fait par e-mail et mot de passe, aucun SMS) |

### 14.2 Conséquences à l'écran

* **Profil de la Société (Web et mobile)** : « Téléphone du Siège » et « Email Professionnel » montrent la valeur publique seule, sinon « Non renseigné » ; le numéro personnel reste dans la carte du compte (« Téléphone personnel »). La Société saisit ses coordonnées publiques depuis « Modifier » (Web et mobile, déjà en place).
* **Onboarding Société (Web et mobile)** : deux champs distincts, « Votre numéro de téléphone personnel » (privé, non affiché sur la fiche) et « Téléphone public de la société » (vide, plus prérempli). Onboarding Revendeur inchangé.
* **Revendeur** : aucun changement ; aucun écran ne montre aujourd'hui les coordonnées d'une société à un revendeur (vérifié, Web et mobile).
* **Tant que MP-2 n'est pas appliquée**, la fonction en production recopie encore l'adresse et le numéro du compte : la copie s'affiche alors comme coordonnée de la société. Ordre recommandé : Web (W1), MP-2, puis correction des données ; explication au § 15.2.

### 14.3 Exposition actuelle (lecture du code et des migrations ; aucune donnée de production lue)

* Visiteur sans compte : aucun accès à `phone`, `email`, `address` (droits de colonnes de la 030).
* **Tout utilisateur connecté** (revendeur ou autre société) : peut lire par l'API l'adresse, le numéro et l'e-mail de toute société active (`companies_select_active`, droit de lecture de la table). Aucun écran ne les montre, mais une adresse de connexion recopiée est ainsi lisible par n'importe quel compte. C'est ce que l'inventaire mesure et ce que la correction retire.
* Administration : lecture de tout.

### 14.4 Inventaire (lecture seule) et correction (sur décision)

Réécrits le 2026-12-06 à la demande du propriétaire (catégories demandées, chevauchements, correction refusée si les nombres diffèrent de l'inventaire) : **§ 15.3**. Rien n'a été exécuté sur Supabase.

---

## 15. Travaux locaux du 2026-12-06 (message du propriétaire du même jour)

Aucune connexion à Supabase, aucune migration appliquée, aucune donnée de production lue ou modifiée, aucun déploiement, aucune commande Git, R: et S: non touchés, aucune destruction. Dépendances du mobile et du Web inchangées.

### 15.1 PKCE du mobile : vérification complète et solution exacte (aucune dépendance installée)

**Faits établis** (lecture de `@supabase/auth-js` 2.120.0 dans `node_modules`, `lib/helpers.js` ; du runtime d'Expo SDK 58.0.26 ; du paquet `expo-crypto` 58.0.8 tel que publié) :

| Question du propriétaire | Réponse |
| :--- | :--- |
| Version de Supabase Auth côté client | `@supabase/supabase-js` 2.120.0, donc `@supabase/auth-js` 2.120.0 ; client en flux PKCE (`flowType: "pkce"`) |
| Génération du `code_verifier` | `crypto.getRandomValues(new Uint32Array(56))`, octet de poids faible de chaque case → 112 caractères hexadécimaux, 56 octets d'aléa. **Si `crypto` n'existe pas : repli sans avertissement sur `Math.random`** |
| Calcul du `code_challenge` | `crypto.subtle.digest('SHA-256', new TextEncoder().encode(verifier))`, puis `btoa` et base64url. **Si `crypto.subtle` ou `TextEncoder` manque : simple `console.warn`, et le « défi » est le vérificateur lui-même** ; méthode `plain` si défi = vérificateur, sinon `s256` (une empreinte fausse partirait donc étiquetée `s256`) |
| Comportement réel sans WebCrypto | React Native 0.88 (Hermes) et le runtime d'Expo SDK 58 ne posent **aucun** objet `crypto` (vérifié dans `node_modules/expo/src/winter`). Sans fournisseur : vérificateur tiré par `Math.random` et méthode `plain`. Prouvé par le test du vrai client avec une portée sans `crypto` |
| `expo-crypto` suffit-il seul ? | **Non, pas tel quel.** Il fournit `getRandomValues` (générateur natif du système : `SecureRandom` sur Android, `SecRandomCopyBytes` sur iOS) et `digest(SHA256, données)`, mais **ne pose pas** `globalThis.crypto.subtle`, que lit auth-js. Il faut un adaptateur. Il est déjà écrit, sans dépendance : `installWebCrypto` (`mobile/src/services/supabase/pkce.ts`) |
| Faut-il un polyfill tiers ? | **Non.** Ni `react-native-get-random-values`, ni polyfill WebCrypto : l'adaptateur pose `getRandomValues` et `subtle.digest('SHA-256')` à partir d'`expo-crypto`. `TextEncoder` et `btoa` sont fournis par Hermes (React Native 0.74 et suivants) ; la garde les exige, et leur présence sur un appareil réel reste à constater au premier essai |
| Garantie d'un aléa cryptographique et d'un S256 sans repli faible | Garde `verifySecurePkce`, exécutée une fois avant toute inscription ou demande de réinitialisation : (1) présence de `getRandomValues`, `subtle.digest`, `TextEncoder`, `btoa` ; (2) sur le téléphone, `crypto` doit porter la marque posée par `installWebCrypto` (un polyfill tiers fondé sur `Math.random` est refusé) ; (3) vecteur de l'annexe B de la RFC 7636 recalculé avec les mêmes primitives qu'auth-js (empreinte exacte exigée) ; (4) deux tirages de 56 valeurs distincts et non constants. **Tout échec → inscription et mot de passe oublié refusés avec un message clair** ; la connexion par mot de passe n'emploie pas le PKCE et reste intacte |

**Solution exacte proposée (à autoriser, décision § 5.3 n° 1)**

1. Dépendance : **`expo-crypto` ~58.0.8** (module officiel du SDK 58, inclus dans Expo Go), par `npx expo install expo-crypto`. Aucune autre dépendance ; aucun greffon `app.json`.
2. Code, dans `mobile/src/services/supabase/bootstrap.ts`, **avant** la création du client :
   ```ts
   import * as ExpoCrypto from "expo-crypto";
   installWebCrypto(
     {
       getRandomValues: (a) => ExpoCrypto.getRandomValues(a),
       digestSha256: (d) => ExpoCrypto.digest(ExpoCrypto.CryptoDigestAlgorithm.SHA256, d),
     },
     globalThis,
     { replace: true },
   );
   ```
   `bootstrap.ts` exige déjà le fournisseur natif (`requireNativeProvider: true`) : tant que ce code n'est pas posé, la garde refuse.
3. Rien ne change dans la connexion par mot de passe, dans les sessions ni dans le Web.

**Tests**

| Où | Quoi | État |
| :--- | :--- | :--- |
| Unitaires (Node) | Vecteur RFC 7636 ; présence exigée des quatre primitives ; empreinte fausse, aléa dégénéré, `TextEncoder` absent refusés ; polyfill tiers refusé sur le téléphone, fournisseur marqué accepté ; porte vérifiée une seule fois, refus si échec ; vrai client : défi `s256` recalculé, vérificateur absent de toute adresse | **Faits** : `supabase-pkce-garde.test.mjs` (5), `supabase-client-reel.test.mjs` |
| Expo Go (après installation) | Écran de diagnostic réservé au développement : `verifySecurePkce({ requireNativeProvider: true })` → `ok` ; inscription d'essai interceptée par un `fetch` local (aucun envoi à Supabase) : `code_challenge_method = s256`, défi de 43 caractères, vérificateur de 112 caractères dont le SHA-256 égale le défi | À faire après autorisation |
| Build de production | Même diagnostic dans un build *release* (Hermes optimisé, minification R8) : profil EAS « preview » interne, diagnostic activé par un drapeau de build ; ou export Android local, aujourd'hui bloqué par la place sur C: | Décision § 5.3 n° 6 (le build EAS se fait dans le nuage, avec le compte Expo du propriétaire) |
| De bout en bout | Après G2, sur le projet d'essai : inscription depuis Expo Go, lien ouvert sur le Web (`/auth/confirm`), connexion dans l'application | Après G2 et les modèles d'e-mail (§ 9.3, étapes b et c) |

*Nuance* : avec l'architecture W, le lien d'e-mail est vérifié par le serveur du Web (`token_hash`) ; le vérificateur du mobile ne sert pas à l'échange. Le PKCE sûr reste exigé : c'est lui qui part dans la demande, et il protège le cas où un modèle d'e-mail n'aurait pas été modifié. Une autre voie, sans dépendance, consisterait à passer ces demandes du mobile en flux implicite. Elle est **écartée** : si un modèle restait en `{{ .ConfirmationURL }}`, des jetons de session arriveraient dans une adresse (§ 9.1).

### 15.2 Ordre de MP-2 : explication et recommandation

**Correction d'une incohérence.** Le rapport du 2026-12-03 plaçait MP-2 avant le déploiement du Web, contrairement à la feuille de route (W1 puis MP-2) et au § 14.2 du présent document. Les deux ordres sont examinés ci-dessous.

**Faits vérifiés** :
* MP-2 ne change pas la signature de `complete_user_onboarding` : même nom, mêmes paramètres.
* Elle refuse un type de revendeur absent ou invalide, et ne recopie plus ni l'adresse de connexion ni le numéro du compte.
* **Ancien Web** (copies du code du 2026-11-01 et du 2026-11-20 sur D:, en lecture) :
  * il présélectionne « wholesaler », donc envoie toujours un type valide ;
  * il **préremplit le téléphone public de la société avec le numéro du compte** (`companyPhone = initialPhone`) et l'envoie tel quel ;
  * son profil de Société affiche l'adresse du compte à défaut d'adresse publique.
* **Nouveau Web (W1)** :
  * il exige un choix explicite du type ;
  * il ne préremplit plus rien et affiche la valeur publique seule ;
  * il met encore à jour `profiles.phone` avant l'appel, ce que l'ancienne fonction recopie.

| Combinaison | Fonctionne ? | Copies de coordonnées | Affichage |
| :--- | :---: | :--- | :--- |
| Ancien Web + base actuelle | Oui (état de la production) | Adresse et numéro recopiés par la base ; numéro aussi par le préremplissage | Adresse du compte montrée comme adresse publique |
| **Nouveau Web + base actuelle** (après W1, avant MP-2) | Oui | Encore recopiées par la base | Juste : la copie s'affiche comme valeur publique, mais elle se voit et se corrige depuis « Modifier » |
| **Ancien Web + MP-2** (MP-2 avant W1, ou retour arrière du Web) | Oui : type toujours envoyé | Adresse : plus de copie. Numéro : **toujours copié**, par le préremplissage du formulaire | **Trompeur** : le profil montre l'adresse du compte alors que l'adresse publique est vide |
| Nouveau Web + MP-2 | Oui | **Aucune** | Juste |

**Conséquences des deux ordres**

* **W1 → MP-2** (feuille de route) :
  * le client est déployé avant que la base se durcisse : chaque étape est compatible avec la suivante ;
  * le retour arrière de MP-2 seule revient à l'état « nouveau Web + base actuelle » ;
  * les copies s'arrêtent dès MP-2 ;
  * la correction des données se fait ensuite, une seule fois.
* **MP-2 → W1** :
  * techniquement compatible, mais l'arrêt est incomplet : le numéro reste recopié par l'ancien formulaire jusqu'à W1 ;
  * pendant ce temps, le profil de la Société affiche une adresse qui n'est plus en base ;
  * une correction faite avant W1 serait à refaire.

**Recommandation : W1 → MP-2 → correction des données** (inventaire, choix V1 ou V2, puis correction). C'est le seul ordre où chaque état intermédiaire est à la fois compatible et affiché fidèlement. La correction n'a de sens qu'une fois les deux côtés corrigés. L'ordre sera fixé à votre confirmation (§ 5.3 n° 2).

### 15.3 Coordonnées recopiées : inventaire en lecture seule, correction préparée (rien exécuté sur Supabase)

**Inventaire** : `supabase/pending/inventaire_contacts_societes.sql`.
* Transaction `READ ONLY` terminée par `ROLLBACK`.
* **Aucune valeur affichée** : seize lignes de nombres. Chaque ligne donne « jamais modifiées », « modifiées depuis la création » et « total ».
* Une société est « jamais modifiée » si `updated_at` est au plus une minute après `created_at`.
* « Recopié » : égal à la coordonnée privée du créateur. Pour l'e-mail, sans casse ni espaces ; pour le téléphone, sur les chiffres et le « + » seulement.

| Ligne | Indicateur |
| :---: | :--- |
| 1, 2 | Sociétés ; dont actives |
| 3, 4 | **E-mail recopié** ; **téléphone recopié** |
| 5, 6, 7 | **Chevauchements** : les deux ; e-mail seul ; téléphone seul |
| 8, 9 | Au moins une copie (périmètre maximal de la correction) ; aucune copie |
| 10, 11 | Égal à la coordonnée d'un **autre** membre (jamais visé) |
| 12, 13 | Renseigné et propre à la société (jamais visé) |
| 14, 15 | Vides |
| 16 | Contrôle : société sans compte créateur |

**Correction** : `supabase/pending/correction_contacts_societes.sql`.
* Périmètre exact : `companies.email` et `companies.phone` mis à `NULL`, **seulement** quand la valeur est égale à la coordonnée privée du **créateur**. V1 : sociétés jamais modifiées. V2 : toutes.
* Rien d'autre n'est touché : ni `profiles.phone`, ni `auth.users`, ni les autres colonnes.
* Garanties :
  1. Une valeur propre à la société n'est jamais visée.
  2. La valeur d'un autre membre n'est pas visée.
  3. V1 écarte toute fiche modifiée.
  4. Les **nombres attendus sont obligatoires** (lignes 3, 4 et 8 de l'inventaire) ; le moindre écart annule tout, avec un message qui ne contient que des nombres.
  5. **Une seule instruction** de mise à jour : les conditions sont lues avant toute écriture.
  6. Le script se termine par **`ROLLBACK`**.
  7. **Mode aperçu** tant que les nombres attendus ne sont pas renseignés.
* Limite qui demeure : une société qui a volontairement gardé la même valeur que celle de son compte ne se distingue pas d'une copie. L'ancien Web préremplissait le numéro, donc ce cas est plausible pour le téléphone. Une telle société verra « Non renseigné » et pourra ressaisir sa coordonnée.

**Banc** (`D:\radiza-mission-a\banc-contacts.ps1`, base jetable du dépôt).
* Données d'essai : sept sociétés (copies jamais modifiées, copies puis fiche modifiée, coordonnées propres, vides, coordonnée d'un autre membre, une seule coordonnée recopiée).
* Inventaire exact sur les seize lignes.
* Aperçu V1 : 2 adresses, 1 numéro, 2 sociétés. Aperçu V2 : 3 adresses, 3 numéros, 4 sociétés. Rien de modifié (empreintes des valeurs identiques).
* Nombres faux : **refus** (code 3), empreintes identiques.
* V1 validée : seules les copies visées sont vidées. V2 ensuite : inventaire final à 0 copie. Coordonnées propres et adresse d'un autre membre **intactes** à chaque étape.

À votre décision : exécution de l'inventaire (lecture seule, par vous ou sur autorisation), puis V1 ou V2 (§ 5.3 n° 3). Recommandation inchangée : V2 tant que le projet ne contient que des données d'essai (ADR-085). Si la ligne 8 « modifiées » vaut 0, V1 et V2 sont équivalentes.

### 15.4 D-10 : contrôle préalable et blocage de MP-5

`supabase/pending/20261203000041_mp5_min_order_le_marketable.sql`, section 0, avant tout changement :
* elle compte les campagnes dont `min_order_quantity` dépasse `marketable_quantity` ;
* s'il y en a, `RAISE EXCEPTION` (`check_violation`) : « MP-5 bloquée : n campagne(s)… Aucune modification faite ; correction des données sur décision du propriétaire (D-10) ».

La validation de la contrainte est désormais **inconditionnelle**. Application en une seule transaction ; retour arrière inchangé.

Banc combiné rejoué (`banc-combine.ps1`) :
* mêmes résultats aux sept états (038 19/19, MP-6 9/9, MP-5 12/12, OBS-4 14/14, 030 et 032 validées) ;
* retours arrière à empreinte identique ;
* **nouvelle phase « blocage »** : une campagne en défaut, puis MP-5 → code 3, message ci-dessus, **empreinte du schéma identique à l'état d'avant** : rien n'a été modifié.

### 15.5 Mission B : lectures de la Société et des demandes du Revendeur

**Écrit** (mobile, services Supabase activés à G2) :
* `companyCatalog.ts` (produits et productions) ;
* `companyCampaigns.ts` ;
* `marketDemands.ts` ;
* `demands.ts` ;
* `companyShared.ts` (société de l'utilisateur : membre, sinon créateur, sinon refus).

Mêmes requêtes que le Web, colonnes nommées (jamais « * ») et **aucune coordonnée privée lue** :
* notes internes jamais lues ;
* revendeur réduit à nom commercial, type et ville ;
* société réduite à identifiant et nom côté Revendeur.

Pannes : analyse ou compteurs inconnus (`null`), jamais 0. Écritures : message « pas encore disponible dans l'application… utilisez le site Web Radiza ». Tests : `supabase-lectures-societe-demandes.test.mjs`, 11 tests, dont l'accès refusé, la société introuvable, le filtre de propriétaire et l'identifiant mal formé refusé avant la requête.

**Permissions réelles vérifiées** (`supabase/tests/mission_b_lectures_test.sql`, banc `D:\radiza-mission-a\banc-mission-b.ps1`).
* 18 lectures exécutées sous cinq identités : société A, société B, revendeur R1 (a commandé chez A), revendeur R2, visiteur. Elles passent par les rôles et les politiques RLS réels.
* Base dans l'état du dépôt (image de la production), puis après 038 → MP-6 → MP-5.
* Résultat : **90/90 dans les deux états**, dont 6 constats connus.

| Vérifié | Résultat |
| :--- | :--- |
| Brouillons, produits archivés, productions privées, campagnes brouillon d'une société | Invisibles pour les autres sociétés, les revendeurs et le visiteur |
| Réservations d'une campagne | Lues par la société vendeuse (disponibilité juste) et par le revendeur qui a réservé ; personne d'autre |
| Demandes | Le revendeur lit les siennes, annulées comprises. Une société lit les demandes générales et celles qui la ciblent, jamais celles qui ciblent une autre société ni les annulées. R2 et le visiteur ne lisent rien |
| Réponses aux demandes | Une société ne lit que la sienne ; le revendeur lit celles reçues |
| Revendeur R1 | Lisible par la société A, chez qui il a commandé ; **pas par la société B** (politique `resellers_select`) |
| Coordonnées de la société (téléphone, e-mail) | **Refusées au visiteur** (42501, droits de colonnes de la 030) ; lisibles par tout compte connecté (§ 14.3, d'où la correction des copies) |

Constats (comptés à part, sans échec) :
* **S-01** (4) : les notes internes d'un produit actif sont lisibles hors de la société, visiteur compris. La correction est la 035 (G1). Le mobile ne lit jamais ces notes.
* **Analyse agrégée des demandes** (2) : `v_market_demands_aggregated` est lisible par les revendeurs R1 et R2 (droit `authenticated`), refusée au visiteur. BR-MKT-01 ne dit pas si elle est réservée aux sociétés : **à arbitrer** (§ 5.3 n° 4). Aucune règle n'est inventée, et le mobile Revendeur ne la lit pas.

Conséquence fonctionnelle vérifiée : une société qui n'a jamais reçu de commande d'un revendeur ne voit pas son nom dans la fiche d'une demande du marché. Le mobile affiche alors « Revendeur », sans identité, comme le Web.

### 15.6 Web : `/auth/confirm` (architecture W de D-16)

* `src/lib/auth/confirmLink.ts` (logique pure) :
  * types acceptés : `signup`, `email`, `email_change` (confirmation, comme `/auth/callback`) et `recovery` ; lien magique, invitation et tout autre type sont refusés ;
  * `token_hash` de forme contrôlée avant tout appel ;
  * `next` limité à `/reset-password` (anti-redirection ouverte) ;
  * mêmes codes d'erreur que `/auth/callback` (déjà compris par `/login`).
* `src/app/auth/confirm/route.ts` : `verifyOtp({ type, token_hash })` côté serveur.
  * **Inscription** : session fermée, cookies de session purgés, puis `/login?verified=true`.
  * **Récupération** : preuve de récupération (SEC-10, 15 minutes, `httpOnly`), puis `/reset-password`.
  * Lien invalide, expiré ou déjà utilisé : `/login?error=…`, sans détail technique.
  * Réponses `no-store` et `no-referrer` ; aucun jeton dans les journaux.
* `/auth/callback` est **conservée**, pour Google et les liens déjà envoyés.
* **Non déployée.** Les modèles d'e-mail ne changent qu'après le déploiement (§ 9.3, étapes b puis c).
* Tests : `tests/unit/authConfirm.test.ts`, 8 tests (types, forme du jeton, redirections refusées, codes d'erreur, cookies purgés). **Web : 180/180, `tsc` 0 erreur.**
* À prouver par essai, après déploiement : lien demandé depuis le mobile ouvert sur le Web, et lien expiré ou réutilisé.

### 15.7 Documentation et journal du 2026-12-06

| Tâche | Fichiers | Tests |
| :--- | :--- | :--- |
| OBS-4 clos pour les vérifications locales ; verdict `rls_auto_enable` consigné avec ses preuves (sauvegarde 2026-12-02_225833Z en lecture seule, empreinte B3, CSV scellé non modifié, rapport 0.2c) | `docs/revue-security-definer-propositions.md` (§ 4.5, § 4.7, synthèse) | — |
| D-28 : six corrections, chacune marquée « correction D-28, ADR-087 » | `docs/test-environment-setup.md` § 6 ; `docs/security-rules.md` (suppression de demande, jeton de 24 octets, « membre ou créateur », types MIME sans SVG) ; `docs/mobile-development-guide.md` § 5.8 | — |
| D-10 dans MP-5 | `supabase/pending/20261203000041_*` ; `D:\radiza-mission-a\banc-combine.ps1`, `combine\ligne-en-defaut.sql` | banc combiné + blocage |
| Inventaire et correction des coordonnées | `supabase/pending/inventaire_contacts_societes.sql`, `correction_contacts_societes.sql` ; `D:\radiza-mission-a\banc-contacts.ps1`, `contacts\*` | banc des contacts |
| PKCE | `mobile/src/services/supabase/{pkce,auth,bootstrap,index}.ts` | `supabase-pkce-garde.test.mjs` (5) |
| Lectures de la mission B | `mobile/src/services/supabase/{companyShared,companyCatalog,companyCampaigns,demands,marketDemands,index}.ts` ; `supabase/tests/mission_b_lectures_test.sql` ; `D:\radiza-mission-a\banc-mission-b.ps1` | 11 tests ; banc 90/90 × 2 |
| `/auth/confirm` | `src/lib/auth/confirmLink.ts`, `src/app/auth/confirm/route.ts`, `tests/unit/authConfirm.test.ts` | 8 tests |
| **Ensemble** | — | **Mobile 304/304, `tsc` 0 ; Web 180/180, `tsc` 0** |

## 16. Suite du 2026-12-06 : fin de l'intégration et convergence vers la mise en production

Directive du propriétaire du même jour : reprendre la feuille de route d'origine, sans nouvel audit ni nouvelle feuille de route, terminer la mission B puis la mission A, et converger vers la migration effective et la mise en fonctionnement simultanée du Web et du Mobile. **Travaux locaux uniquement** : aucune connexion de modification à Supabase, aucune migration appliquée, aucun déploiement, aucune commande Git, R: et S: non touchés.

### 16.1 Position dans la feuille de route d'origine

| Phase (§ 19 de la feuille de route) | État au 2026-12-06 |
| :--- | :--- |
| 0 — Sauvegarde, restauration, relevé | ✅ Sauvegarde, R1, relevé, B3 validés. Lot 0.3 : D-04 (A + B), D-05, D-28 rendues ; D-01, D-03 et D-06 (a) rendues le 2026-12-07, D-02 rendue pour la restauration avec E-02 et E-03 ouverts (ADR-088, § 18). **G0 franchie le 2026-12-07** (séance 1, ADR-089, § 20.1) |
| 1 et 2 — C1, 034, 037, 035, W1, 036 | Tout est préparé et répété ; rien n'est appliqué ni déployé |
| 3 — MP-2, MP-5, MP-3a, MP-4, W2, MP-3b | Préparés et répétés : MP-2, MP-5 (après 038 et MP-6), **MP-3a et MP-3b** (§ 16.2), **W2 partie demandes** (§ 16.3). **Reste à préparer : MP-4 et W2 partie campagnes** |
| 4 à 6 — Mobile | Code prêt pour la première connexion, les lectures, les commandes, les demandes (§ 16.4) ; attend G2 pour les deux valeurs publiques |
| 7 et 8 — MP-1, MP-7, S-06, publication | Non préparés (décisions D-12, D-14, D-13) |

Nous sommes à **la fin de la préparation locale de la phase 3, avant G0**. La prochaine étape d'exécution est G0, puis la séance 1 du § 16.6.

### 16.2 MP-3a et MP-3b (S-04) : préparées et répétées sur banc

| Fichier (`supabase/pending/`) | Contenu |
| :--- | :--- |
| `20261206000042_mp3a_demandes_par_rpc.sql` (+ retour arrière) | Ajout seulement : `create_general_demand`, `create_production_demand`, `update_demand`, `cancel_demand` (SECURITY DEFINER, `search_path` vide, EXECUTE à `authenticated` seulement). Mêmes contrôles et mêmes messages que les actions du Web ; notification des sociétés **dans la même transaction** |
| `20261206000043_mp3b_fermeture_ecriture_directe_demandes.sql` (+ retour arrière) | Retire INSERT et UPDATE sur `demands` à `anon` et `authenticated` ; **s'arrête sans rien modifier si MP-3a est absente** |

Écarts assumés, tous plus stricts que le Web et sans nouveau droit (en-tête de la migration) : rôle « reseller » seulement ; produit visible du revendeur et actif ; production visible puis publique, en culture ou récoltée ; pays de la société lu en base (BR-DEM-05) ; modification réservée aux demandes générales (le Web ne propose « Modifier » que pour elles) ; annulation par l'auteur seulement, sans effet si déjà annulée, refusée si convertie ou expirée. **Deux messages nouveaux à valider** (§ 5.3 n° 8).

Banc (`D:\radiza-mission-a\banc-mp3.ps1`, base reconstruite depuis les 34 migrations, puis 038 → MP-6 → MP-5, 58 s) :

| État | MP-3a (`mp3_demandes_rpc_test.sql`) | MP-3b (`mp3b_ecriture_directe_test.sql`) | 038 | OBS-4 | Mission B | 030 | 032 |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| MP-3b sans MP-3a | Refusée, message de blocage, empreinte identique | | | | | | |
| Après 038 + MP-6 + MP-5 | 1/32 (fonctions absentes) | 4/8 | 19/19 | 14/14 | 90/90 | ✅ | ✅ |
| + MP-3a | **34/34** | 5/8 (écriture directe encore permise : attendu) | 19/19 | 14/14 | 90/90 | ✅ | ✅ |
| + MP-3b | **34/34** | **8/8** | 19/19 | 14/14 | 90/90 | ✅ | ✅ |
| Retour MP-3b | 34/34 | 5/8 | 19/19 | 14/14 | 90/90 | ✅ | ✅ |
| Retour MP-3a | 1/32 | 4/8 | 19/19 | 14/14 | 90/90 | ✅ | ✅ |

Empreinte du schéma **avec les droits des tables** : chaque retour arrière rend exactement l'état précédent. Atomicité prouvée : une notification en panne annule la création. La proposition de la société et la commande depuis une proposition (qui passe la demande à « converted ») restent inchangées après MP-3b. Le test T9 de la 030 accepte désormais le chemin MP-3a pour l'écriture du revendeur.

### 16.3 Web W2, partie demandes (non déployé)

* `src/lib/actions/demands.ts` : les quatre actions du revendeur appellent d'abord la fonction de MP-3a. **Seulement si elle est absente** (PGRST202 ou 42883, `src/lib/utils/demandRpc.ts`), l'action suit le chemin direct d'avant, inchangé.
* Refus métier de la fonction (P0001) montré tel quel ; tout autre message remplacé par le message de repli de l'action. Plus de notification séparée sur le chemin MP-3a.
* Conséquences :
  * le même build sert de W1 avant MP-3a et de W2 (partie demandes) après, sans déploiement de plus ;
  * le retour arrière de MP-3a ramène le Web au chemin direct sans redéploiement ;
  * MP-3b ne s'applique qu'après vérification du chemin MP-3a en production ;
  * le chemin direct est retiré au déploiement qui suit MP-3b.
* À confirmer avec D-08 (§ 5.3 n° 9). La partie campagnes de W2 attend MP-4.
* Tests : `tests/unit/w2DemandesRpc.test.ts` (5) : paramètres identiques à la signature SQL, fonction appelée avant le chemin direct, notification jamais doublée, messages de MP-3a repris du Web. **Web : 185/185, `tsc` 0 erreur.**

### 16.4 Mobile : contrats terminés le 2026-12-06

| Contrat | Ce qui est écrit |
| :--- | :--- |
| `CompanyDashboardService` | Lectures directes du Web (D-19) ; chaque bloc en panne signalé sans faux zéro ; chiffre d'affaires par devise sur toutes les commandes (pagination de 1 000) ; localisation « Province, Pays » |
| `MarketDemandService` | Refus (`upsert` du Web) et proposition (production de la société, produit identique, unité de la production, devise CDF ou USD, notification du revendeur) ; messages de la garde 030 montrés tels quels ; date estimée non envoyée (MP-1) |
| `DemandService` | Formulaire (catalogue, pays, provinces, sociétés, territoire du profil ; liste illisible = `null`) ; quatre écritures par MP-3a, paramètres identiques au Web W2 ; aucune écriture directe ; société ciblée et date d'une demande sur production non envoyées, comme le Web |
| Règles copiées | `currencyTotals` et `demandRpc` (`isMissingRpcFunction`), avec tests de parité |

Tests : `supabase-societe-tableau-propositions.test.mjs` (15), `supabase-demandes-mp3a.test.mjs` (9). **Mobile : 326/326, `tsc` 0 erreur.** Dépendances inchangées.

### 16.5 État d'avancement synthétique

**État de G0 : franchie le 2026-12-07 (ADR-089, § 20.1)**, après la séance 1 (§ 19) et votre validation écrite ; E-02 et E-03 sont maintenus comme réserves acceptées, non résolues. G0 n'autorise aucune opération : la séance 2 est préparée et répétée (§ 20.2), et elle attend vos autorisations. Les décisions de G0 sont consignées dans ADR-088 : cela ne la franchit pas.

**Web — fait (local, non déployé)** : W1 complet (notes privées, campagnes B4 et B5, demandes A2 et A5, onboarding A5, adresse publique de la Société) ; `/auth/confirm` ; W2 partie demandes.

**Mobile — fait (local)** : socle Supabase, connexion, session, profils et rôles ; Revendeur complet (flux, campagnes, commandes, demandes, propositions, commande depuis une proposition, notifications, profil) ; Société en lecture complète plus commandes reçues, livraison, refus et proposition.

**Reste à intégrer** :

| Élément | Dépend de |
| :--- | :--- |
| Création de campagne (Web W2 partie campagnes, mobile) | ~~MP-4 à préparer~~ **MP-4 préparée et répétée le 2026-12-07** (§ 17) ; code Web et mobile écrit ; reste l'application |
| Modification de campagne (mobile) | MP-5 (§ 5.3 n° 12) |
| Statut, réouverture, report d'une destination de campagne (mobile) | ~~Vérification avec les gardes 032 et 038~~ **Écrits le 2026-12-07** (§ 17.3) ; G2 |
| Écritures du catalogue et des productions (mobile) | Voie B à vérifier avec la garde 032 ; photos : MP-7 (D-14) |
| Onboarding mobile | MP-2 appliquée |
| Inscription et mot de passe oublié sur le mobile | `expo-crypto` (§ 5.3 n° 1) ; `/auth/confirm` déployée puis modèles d'e-mail ; SMTP avant publication |
| Date de livraison estimée | MP-1 (D-12) |

**Migrations prêtes** (répétées sur banc, retours arrière vérifiés), dans l'ordre d'application : C1 A + B (`supabase/operations/`, 20/20) → 034 → 037 → 035 → (W1) → 038 (19/19) → MP-6 (9/9) → MP-2 (16/16) → correction des coordonnées (inventaire puis V1 ou V2) → MP-5 (12/12, contrôle préalable D-10 bloquant) → MP-3a (34/34) → **MP-4 (37/37, ajoutée le 2026-12-07)** → (W2) → MP-3b (8/8) → 036 (après observation de W1).

**Migrations à préparer** : ~~MP-4 (création de campagne par RPC, S-07)~~ (préparée le 2026-12-07) ; MP-1 (attend D-12) ; MP-7a et MP-7b (attendent D-14) ; option R-2 de MP-6 (D-11) ; restriction facultative de l'analyse agrégée (§ 5.3 n° 10).

**Incompatibilités entre le code local et la base de production** (toutes couvertes par l'ordre ci-dessus) :

| Code local | Exige |
| :--- | :--- |
| Web W1 (notes privées) | 035 appliquée avant le déploiement |
| Web : actions des demandes | Rien (chemin direct tant que MP-3a est absente) ; MP-3b seulement après vérification du chemin MP-3a |
| Mobile : onboarding | MP-2 (service désactivé d'ici là) |
| Mobile : demandes en écriture | MP-3a (sinon « pas encore disponible ») |
| Production actuelle : `complete_user_onboarding` recopie les coordonnées de connexion | MP-2 (puis correction des données) |
| MP-5 | 038 appliquée avant (sinon la borne B5 serait effacée, § 10.1) |
| `middleware.ts` à la racine, ignoré par Next (S-06) | Lot dédié, D-13 ; sans effet sur la migration |

**Prérequis avant la migration de production** : G0, **franchie le 2026-12-07** (ADR-089) ; séance 2 préparée (§ 20.2) (décisions consignées dans ADR-088 ; § 17.4 et § 18.4) ; sauvegarde du jour et relevé ; vos autorisations séance par séance ; D-08, D-09 et les messages de MP-3a (§ 5.3 n° 8 et 9) ; ordre de MP-2 (§ 5.3 n° 2) ; inventaire des coordonnées exécuté, puis V1 ou V2 (§ 5.3 n° 3). C: d'au moins 2,5 Go libres pour le build de W1 (5,0 Go aujourd'hui).

**Prérequis avant les tests réels** : G2 franchie (n° 1 à 7) ; les deux valeurs publiques du mobile ; comptes d'essai Société et Revendeur : **ils existent déjà dans le Supabase de production (propriétaire, 2026-12-07) : ce sont vos comptes de test, ceux des essais de Radiza Web, et les données présentes sont des données de test ; aucun utilisateur réel n'est onboardé ; aucun nouveau compte n'est créé** (votre déclaration, consignée dans ADR-088, D-06) ; Expo Go ; pour l'inscription mobile : `expo-crypto`, `/auth/confirm` déployée et modèles d'e-mail modifiés.

**Bloquants réels** : ~~G0~~ (franchie le 2026-12-07) ; autorisations d'exécution ; ~~MP-4~~ (préparée le 2026-12-07 : reste son autorisation d'application) ; `expo-crypto` (pour l'inscription mobile seulement). **Améliorations facultatives** : restriction de l'analyse agrégée ; § 5 de la 038 ; option R-2 ; S-06 (avant publication, pas avant la migration) ; fonction d'agrégats du tableau de bord (seulement si lenteur).

### 16.6 Plan d'exécution ordonné (à lancer séance par séance, sur votre autorisation explicite)

Chaque étape : contrôle avant, exécution par vous (SQL Editor, déploiement) ou sur votre autorisation, contrôle après, retour arrière prêt. Arrêt de la séance au premier écart.

| Séance | Étapes | Contrôles après | Retour arrière |
| :---: | :--- | :--- | :--- |
| 1 | **Sauvegarde du jour** de la production, puis **relevé** en lecture seule (kit C) ; comparaison avec le relevé du 2026-12-03 (procédure et script préparés et répétés le 2026-12-07 : `docs/seance-1-verification-production-procedure.md`, § 17.5) | Sauvegarde scellée ; dérive nulle ou expliquée | Sans objet (lecture) |
| 2 | **C1 A + B** → **034** → **037** → **035** (dossier : `docs/seance-2-migrations-production-procedure.md`, § 20.2) | Historique de 34 lignes après C1, 37 après l'inscription de 034, 037 et 035 ; dépôts refusés à `anon` ; politique périmée absente ; notes illisibles hors société (`company_product_private_notes_035_test.sql`) | Scripts de retour arrière de chaque fichier (035 : avant 036 seulement) |
| 3 | **Build et déploiement de W1** (copie sur D:, tests, TypeScript) ; recette Société et Revendeur sur le Web en service | Parcours de la recette (notes, campagnes, demandes, onboarding) ; **G2** (validation de sécurité) | Redéploiement de la version précédente |
| 4 | **038** → **MP-6** → **MP-2** (puis inventaire des coordonnées et correction V1 ou V2) → **MP-5** (contrôle préalable D-10) | Bancs rejoués en lecture sur la production quand c'est possible ; parcours Web inchangés ; onboarding avec le type explicite | Retours arrière fournis (ordre inverse) |
| 5 | **MP-3a** puis **MP-4** (ajoutée le 2026-12-07, à sa place de la feuille de route, lots 3.3 puis 3.4) ; vérification sur le Web en service (le même build passe seul par les fonctions, s'il contient W2 partie campagnes) | Création, modification, annulation d'une demande ; notification reçue par la société ; création d'une campagne en brouillon puis ouverte (zones, destinations, dépôts, notification des revendeurs) | `DROP FUNCTION` (le Web revient seul au chemin direct) |
| 6 | **MP-3b** ; puis **036** après observation de W1 | Écriture directe refusée ; parcours inchangés ; pages Produits et Productions | `GRANT INSERT, UPDATE … TO authenticated` ; 036 : colonne rajoutée |
| 7 | **Mobile** : deux valeurs publiques, essais sur Expo Go avec les comptes d'essai (connexion, rôle, lectures, commandes, demandes, propositions, livraison) | Plan § 13.4 de la feuille de route | Retrait des valeurs : le mobile redevient non connecté |
| 8 | **Parcours croisés Web et Mobile** : demande créée sur le mobile, vue et proposée sur le Web ; proposition faite sur le mobile, commandée sur le Web ; commande et livraison croisées ; notifications des deux côtés | Mêmes données des deux côtés, aucune fuite entre sociétés | Sans objet |
| Ensuite | D-26 et D-27 (campagnes) selon vos décisions ; `/auth/confirm` puis modèles d'e-mail ; `expo-crypto` sur décision ; MP-1, MP-7, S-06 selon leurs décisions | — | — |

## 17. Travaux du 2026-12-07 : MP-4, W2 partie campagnes, dossier G0 (missions A et B en parallèle)

Directive du propriétaire du même jour (« Mission A + Mission B en parallèle »). **Travaux locaux uniquement** : aucune connexion de modification à Supabase, aucune migration appliquée, aucun déploiement, aucune commande Git, aucune suppression ; R: et S: non montés et non touchés. Les comptes d'essai existent déjà dans le Supabase de production (propriétaire) : aucun compte n'est créé.

### 17.1 MP-4 (S-07) : préparée et répétée sur banc

| Fichier | Contenu |
| :--- | :--- |
| `supabase/pending/20261207000044_mp4_creation_campagne_par_rpc.sql` | Ajout seulement : `create_campaign_with_destinations(p_production_id, p_fields, p_province_ids, p_destinations)`, **SECURITY INVOKER** comme `update_campaign_with_destinations` (032) : RLS de l'appelant et tous les déclencheurs de campagne s'appliquent ; `search_path` vide ; EXECUTE à `authenticated` seulement. Campagne, zones, destinations, dépôts et notification d'ouverture **en une transaction**. Préconditions : s'arrête sans rien modifier si une fonction ou un déclencheur attendu manque |
| `…_mp4_creation_campagne_par_rpc.rollback.sql` | `DROP FUNCTION` (après retour du Web W2 ; sans retour du Web, celui-ci revient seul au chemin direct) |
| `supabase/tests/mp4_creation_campagne_test.sql` | 37 contrôles : visiteur, revendeur, administration, compte sans société refusés ; champs, B5, devise, statut, dates, destinations et dépôts ; production d'une autre société (sans volume révélé) ; D2 ; brouillon et ouverture (notification une fois, dans la transaction) ; A3 par le déclencheur ; atomicité (dépôt refusé, notification en panne : rien de créé) ; créateur non membre ; droits de la fonction ; non-régression de l'écriture directe (W1) |

Contrôles et messages : ceux de `createCampaignAction`, dans le même ordre, sans règle inventée. Restent l'autorité, par les déclencheurs déjà en production : A3 (y compris pour un brouillon), D2, cohérence production / produit / unité, appartenance (038 si appliquée), borne B5 (MP-5 si appliquée).

Écarts assumés, tous plus stricts, aucun droit nouveau (en-tête de la migration) : rôle « company » seulement (l'administration garde son écriture directe : D-27 non tranchée) ; statut initial brouillon ou ouvert seulement (**message nouveau**, § 5.3 n° 11) ; devise contrôlée avant l'écriture (message existant) ; au plus 200 destinations (message existant) ; créateur sans rattachement refusé avec le message que le Web affiche pour le refus RLS (incohérence préexistante : `campaigns_manage` n'accepte que les membres, le Web accepte aussi le créateur ; politique non modifiée) ; nombre ou date illisible : « Données de campagne invalides. » (message de la 032).

Banc (`D:\radiza-mission-a\banc-mp4.ps1`, `2095a99e…1c34` ; base reconstruite depuis les 34 migrations ; 71 s ; sorties `D:\radiza-mission-a\sorties-mp4\`) :

| État | MP-4 | MP-5 | MP-6 | MP-3a | MP-3b | 038 | OBS-4 | Mission B | MP-2 | Onboarding | 030 | 032 |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| Base nue (image de la production) | 2/37 (fonction absente) | | | | | | | | | | | |
| Base nue + MP-4 | **37/37** | | | | | | | | | | ✅ | ✅ |
| Après 038 + MP-6 + MP-2 + MP-5 + MP-3a | 2/37 | 12/12 | 9/9 | 34/34 | 5/8 (attendu) | 19/19 | 14/14 | 90/90 | 16/16 | code 0 | ✅ | ✅ |
| + MP-4 | **37/37** | 12/12 | 9/9 | 34/34 | 5/8 | 19/19 | 14/14 | 90/90 | 16/16 | code 0 | ✅ | ✅ |
| + MP-3b | **37/37** | 12/12 | 9/9 | 34/34 | **8/8** | 19/19 | 14/14 | 90/90 | 16/16 | code 0 | ✅ | ✅ |
| Retour MP-3b | 37/37 | 12/12 | 9/9 | 34/34 | 5/8 | 19/19 | 14/14 | 90/90 | 16/16 | code 0 | ✅ | ✅ |
| Retour MP-4 | 2/37 | 12/12 | 9/9 | 34/34 | 5/8 | 19/19 | 14/14 | 90/90 | 16/16 | code 0 | ✅ | ✅ |

Empreinte du schéma avec les droits : identique après chaque retour arrière (base nue ; retour MP-3b = état « + MP-4 » ; retour MP-4 = état d'avant MP-4). Les deux contrôles réussis sans la fonction sont la non-régression de l'écriture directe et l'absence de reste après le refus d'atomicité.

**Interactions vérifiées** : MP-4 ne redéfinit aucun objet de 038, MP-6, MP-2, MP-5, MP-3a ou MP-3b ; elle fonctionne seule sur l'image de la production (indépendance prouvée) comme dans l'ordre documenté. Sa place reste celle de la feuille de route (§ 19.5, lot 3.4 : après MP-3a, avant W2 et MP-3b) : **ordre de production inchangé**. Elle ne dépend pas techniquement de MP-5 (B5 contrôlée par la fonction à la création) ; MP-5 reste nécessaire pour la modification et comme filet en base.

### 17.2 Web : W2 partie campagnes (non déployé)

* `src/lib/actions/campaigns.ts`, `createCampaignAction` : après les contrôles du Web (inchangés, y compris la lecture de la disponibilité), l'action appelle `create_campaign_with_destinations`. **Seulement si elle est absente** (PGRST202 ou 42883, `isMissingRpcFunction` de `demandRpc.ts`), elle suit le chemin direct d'avant, inchangé (quatre insertions, notification séparée, message « campagne incomplète »).
* Refus métier (P0001) montré tel quel ; 42501 : « Action non autorisée sur cette campagne. » ; autre erreur : « L'enregistrement de la campagne a échoué. Aucune modification n'a été enregistrée. Veuillez réessayer. » Aucune notification séparée sur le chemin MP-4.
* Même principe que la partie demandes (§ 16.3) : le build de W1 contient ce code et sert aussi de W2 après MP-4, sans déploiement de plus ; le retour arrière de MP-4 ramène le Web au chemin direct sans redéploiement. À confirmer avec D-08 (§ 5.3 n° 9).
* Modification, statut, réouverture, report : inchangés.
* Test : `tests/unit/w2CampagnesRpc.test.ts` (5) : signature, droits et retour arrière de MP-4 ; paramètres dans l'ordre ; champs, destinations et dépôts transmis = clés lues par la fonction ; aucune écriture avant ni dans le chemin MP-4, chemin direct conservé ; messages du Web repris mot pour mot. **Web : 190/190, `tsc` 0 erreur.**

### 17.3 Mobile : campagnes de la Société

| Opération | Voie | Fonction absente ou refus |
| :--- | :--- | :--- |
| Formulaire de création | Lectures de la page du Web : productions récoltées de la société, disponibilité par `get_productions_campaign_availability` (par lots de 200), provinces du pays de la société, demande agrégée (colonnes nommées) | Disponibilité illisible : `null` (jamais de valeur de repli) ; demande illisible : `null` ; pays ou productions illisibles : erreur (pas de faux vide) |
| Création | **MP-4 seulement**, paramètres identiques au Web W2 et à la fonction SQL | MP-4 absente : « Action pas encore disponible dans l'application (création de campagne : migration MP-4 non appliquée). Utilisez le site Web Radiza. », rien d'écrit ; aucun chemin direct non atomique sur le mobile |
| Statut | `updateCampaignStatusAction` du Web : pré-contrôles (D2, provinces, date de fin, destinations ouvertes), écriture filtrée sur la société, 0 ligne = refus, notification à l'ouverture | Une lecture en panne est signalée comme telle (le Web la confondait avec « aucune province ») |
| Réouverture | `reopen_campaign` (032), qui fait les contrôles de `reopenCampaignAction` avec ses messages ; notification si la campagne est de nouveau ouverte | Messages de la fonction tels quels |
| Report d'une destination | `update_destination_arrival_date`, message du serveur | Paramètres manquants refusés sans appel |
| Modification | **Non branchée** jusqu'à MP-5 (décision du § 3.1 conservée, § 5.3 n° 12) | « pas encore disponible », aucune requête |

Règle copiée du Web : `toProductionAvailability` (test de parité du code et du comportement). L'aperçu de démonstration refuse toujours les écritures. Rôles : seul un compte rattaché à une société atteint ces écritures (`requireCompanyId`) ; le Revendeur n'a aucun accès aux contrats de la Société (test de l'aperçu inchangé) ; la base reste l'autorité (RLS, déclencheurs).

Tests : `tests/supabase-campagnes-mp4.test.mjs` (14) ; le test « écritures non branchées » de `supabase-lectures-societe-demandes.test.mjs` ne liste plus la création, le statut et le formulaire des campagnes (désormais branchés, testés à part) et vérifie le message de la modification. **Mobile : 340/340, `tsc` 0 erreur.** Dépendances inchangées.

### 17.4 Dossier G0 : ce qui est rendu, prouvé, manquant

**Définition** (feuille de route § 4.1) : *sauvegarde complète vérifiée (intégrité et restauration, ou risque accepté par écrit, D-02) ; relevé du jour comparé ; dérives arbitrées ; décisions D-01 à D-05 et D-06 (a) rendues.* G0 débloque toute écriture en base. **G0 n'est pas franchie** : ce dossier la prépare, il ne la valide pas.

| Élément | Contenu attendu (feuille de route § 21) | Rendu ou fait | Preuve | Manque |
| :--- | :--- | :--- | :--- | :--- |
| D-01 Sauvegarde | Exécutant, client PostgreSQL 17, supports dont un hors du poste, chiffrement, fraîcheur avant chaque séance | Kit A, exécuté par vous ; PostgreSQL 17.11 portable sur D: (archive `80379b2c…f82f`) ; R: BitLocker ; sauvegarde complète du 2026-12-02 (A1 à A5), copie vérifiée sur D: | `R:\sauvegardes-radiza\2026-12-02_225833Z` ; sceaux base `7f1fc22c…bed5`, configuration `54b4ae86…f3ec`, storage `50f95a28…6b6a` ; `base.dump` `62fc417f…6ba2` | **Rendue le 2026-12-07 (ADR-088)** : règle de fraîcheur ; aucun support indépendant disponible ; copies supplémentaires sur D: autorisées, **D: n'étant pas un support indépendant** (même disque physique que R: et C:) ; risque résiduel accepté temporairement. Copie A5 revérifiée le 2026-12-07 (`83ce367c…dbab`, conforme). **E-01 reste ouvert** (support indépendant : amélioration ultérieure) |
| D-02 Restauration | R1 sur volume chiffré, sorties limitées, conservation, fichier d'échange, acceptation écrite si pas de restauration | R1 complète sur S: (BitLocker), validée (0.1c) ; B3 code 0 ; critères 1 à 4 de R1 validés ; critère 5 reporté (`S:\r1`, `S:\r2` conservés par votre décision) | `docs/mission-0-II-restauration-locale-report.md` ; `docs/mission-0-II-B3-resultats-report.md` (sceau `0b7f456b…1af8`) | **Rendue pour la restauration (ADR-088)**. **Ouverts** (vous, 2026-12-07) : E-02 (copie restaurée conservée, écart au § 5.7 de la feuille de route) et E-03 (fichier d'échange non effacé). **Non décidés** : P-02a (condition de destruction) et P-02b (fichier d'échange), § 18.3 ; à trancher, ou E-02 et E-03 à maintenir par écrit, au plus tard à la validation de G0. B4 non autorisé ; rien n'est supprimé |
| D-03 Relevé | Autorisation et outil (SQL Editor ou MCP en lecture seule vérifiée) | psql et kit C, transactions `READ ONLY` (17/17), autorisation explicite (C1) ; connecteur claude.ai non retenu | Relevé `R:\sauvegardes-radiza\releves\2026-12-03_094708Z`, `SHA256SUMS.txt` `dd3ed7fd…6243` ; kit `a135d538…0575` (vérifié conforme le 2026-12-07) ; lanceur `f1d3c74c…64c3` | **Rendue (ADR-088)** : séance 1 avec la même procédure que C1, lanceur inchangé ; fiches de configuration remplies de nouveau le jour même, par vous (non reprises du 2026-12-02 ; P-03 tranchée) |
| D-04 | C1 A + B, avant 034 | Rendue le 2026-12-06 | ADR-087 | — |
| D-05 | Notes privées | « Aucun accès », rendue le 2026-12-06 | ADR-087 | — |
| D-06 (a) | Projet unique sous conditions | Confirmée le 2026-12-01 (ADR-085) ; banc local en service | ADR-085 ; guide mobile § 5.8 (D-28) | **Rendue ; déclaration consignée (ADR-088, 2026-12-07)** : les comptes présents sont vos comptes de test (ceux des essais de Radiza Web) ; les données présentes sont des données de test ; aucun utilisateur réel n'est onboardé ; aucun nouveau compte de test n'est créé. Le relevé du 2026-12-03 (17 comptes Auth, nombres seulement) ne le prouve pas à lui seul. (b) avant la mise en service |
| Sauvegarde vérifiée | Intégrité et restauration | Faites pour la sauvegarde du 2026-12-02 | Ci-dessus | Sauvegarde **du jour** : séance 1 (étape 1) |
| Relevé du jour comparé | Relevé du jour, comparé | Référence du 2026-12-03 ; script de comparaison préparé et répété (§ 17.5) | `D:\radiza-seance-1\essai\00-bilan.txt` | **Relevé du jour : séance 1 (étapes 2 et 3), sur votre autorisation** |
| Dérives arbitrées | Toute différence expliquée ou arbitrée | Dérives du 2026-12-03 classées connues par vous (5 écarts de plateforme) ; 0.2c accepté | `docs/lot-0.2b-releve-production-report.md` ; `docs/lot-0.2c-derive-consolidee-report.md` | Différences de la séance 1, s'il y en a |

**Conditions de franchissement de G0** (toutes requises) :

1. D-01, D-03 et D-06 (a) rendues : **fait le 2026-12-07 (ADR-088)** ; caractère d'essai des données confirmé par vous : **fait** ; D-02 : P-02a et P-02b tranchées, ou E-02 et E-03 maintenus par écrit (**à faire**, au plus tard à la validation de G0) ;
2. séance 1 faite sur votre autorisation : sauvegarde du jour (A2 et A3 code 0, configuration scellée), relevé du jour (code 0 ou écarts examinés), comparaison au 2026-12-03 (code 0, ou différences toutes expliquées) ;
3. toute différence de structure arbitrée par vous ; les scripts des séances suivantes revérifiés si la structure a changé ;
4. votre validation écrite de G0.

**Ce qui est préparé** (non vérifié sur la production) : procédure de la séance 1, scripts de comparaison (répété sur banc) et de copie sur D: (essayé sur un fichier fictif). **Ce qui est vérifié** : la sauvegarde, la restauration et le relevé de décembre (rapports validés) ; le 2026-12-07, l'intégrité du kit, des programmes PostgreSQL et des scripts de la séance (§ 18.5). **Ce qui manque** : l'autorisation expresse de la séance 1, la séance 1 et l'arbitrage de ses résultats, P-02a et P-02b (ou le maintien écrit de E-02 et E-03), votre validation écrite de G0. **ADR-088 ne franchit pas G0.**

### 17.5 Séance 1 préparée (non exécutée)

* Procédure : `docs/seance-1-verification-production-procedure.md` (avant la séance ; sauvegarde du jour par le kit A ; relevé par `lancer-C1.ps1`, inchangé ; comparaison ; lecture des résultats ; preuves ; interdits).
* Script de comparaison : `D:\radiza-seance-1\comparer-au-releve-de-reference.ps1` (`eb179052…fe7f`) : contrôle du kit, du chiffrement, des deux sceaux et de l'empreinte de la référence ; copies vérifiées des 17 fichiers JSON ; comparateur du kit **non modifié** en mode relevé contre relevé ; contrôles après ; non-divulgation ; bilan ; scellement d'un dossier neuf.
* Répétition locale : `D:\radiza-seance-1\repetition-locale.ps1` (`2963b655…79c3`), banc jetable, aucune connexion : relevés identiques → code 0 ; MP-4 appliquée entre deux relevés → code 3 avec exactement les deux différences attendues ; remplacement d'une comparaison refusé ; référence d'empreinte inattendue refusée avant toute copie ; non-divulgation 0. Bilan `D:\radiza-seance-1\essai\00-bilan.txt` (`d2e01167…0387`).
* ~~Décision à prendre avant la séance : fiches de configuration du jour (procédure du kit) ou reprise de celles du 2026-12-02.~~ **Décidé (ADR-088, D-03)** : fiches remplies de nouveau le jour même, par vous.
* **Procédure réécrite le 2026-12-07** après vos décisions : commandes et contrôles de chaque étape, copie supplémentaire sur D: (`D:\radiza-seance-1\copier-conteneur-sur-D.ps1`), journal des sauvegardes, preuves conservées ; état de préparation au § 18.5.

### 17.6 Coordination des deux missions

| Lien | État |
| :--- | :--- |
| MP-4 dans l'ordre de production | À sa place (après MP-3a, avant MP-3b) ; séance 5 du § 16.6 complétée ; aucun ordre changé |
| W2 partie campagnes et W1 | Le même build sert avant et après MP-4 (D-08 à confirmer) |
| Mobile et MP-4 | Création refusée proprement tant que MP-4 n'est pas appliquée ; aucune écriture incompatible ; aucun faux succès |
| G0 et mission B | Aucun travail de la mission B n'a besoin de G0 pour être préparé ; toute application en a besoin |
| Protections | Aucune contournée pour faire passer un test : RLS et déclencheurs actifs sur le banc ; le test MP-3b « 5/8 » avant son application est attendu (écriture directe encore permise) |

## 18. Consignation des décisions de G0 (ADR-088, 2026-12-07)

Deux messages du propriétaire du même jour : « Préparation d'ADR-088 — consignation des décisions G0 », puis « ADR-088 — application des décisions et finalisation de la préparation G0 » (décisions sur D-01 et D-06, corrections documentaires autorisées, séance 1 à rendre exécutable sans la lancer). **Mission documentaire et locale** : aucune connexion à Supabase, aucune sauvegarde ni aucun relevé de production, aucune migration, aucun déploiement, aucune commande Git ; rien supprimé, déplacé, démonté ni verrouillé. Texte complet : `docs/decisions-log.md`, ADR-088. **ADR-088 ne franchit pas G0 ; la séance 1 reste interdite tant qu'elle n'est pas expressément autorisée.**

Statuts : *confirmé* (rapport validé ou contrôle refait) ; *décidé* (décision du propriétaire) ; *consigné* (fait déclaré par le propriétaire) ; *proposé* (proposition de l'agent, non approuvée).

### 18.1 Les quatre décisions

| D | Décision | Faits et preuves | Écarts ouverts | Statut |
| :--- | :--- | :--- | :--- | :--- |
| D-01 | Kit A exécuté par le propriétaire, PostgreSQL 17.11 portable, volume R: chiffré ; **règle de fraîcheur** : « Une sauvegarde du jour doit être réalisée avant toute séance qui écrit en base de données. » ; **aucun support indépendant disponible ; copies supplémentaires sur D: autorisées ; D: n'est pas un support indépendant** (même disque physique que R: et C:) ; **risque résiduel accepté temporairement** ; support indépendant : amélioration ultérieure | Sauvegarde `2026-12-02_225833Z` complète (A1 à A4, configuration scellée, A3 code 0) ; copie A5 sur D: identique le 2026-12-03, **empreinte recalculée le 2026-12-07 : `83ce367c…dbab`, conforme** | E-01 (risque accepté) | **Rendue** ; faits *confirmés* ; règle et supports *décidés* (2026-12-07) |
| D-02 | R1 complète sur volume chiffré S:, sorties limitées ; conservation et fichier d'échange non tranchés | Restauration contrôlée (62 tables, 771 lignes identiques, 0 erreur) ; **B3 code 0**, sceau `0b7f456b…1af8` ; critères 1 à 4 validés, critère 5 reporté par le propriétaire | E-02, E-03 (maintenus ouverts par le propriétaire) | Restauration *confirmée* ; P-02a et P-02b *non décidées* ; **rien n'est supprimé** |
| D-03 | psql et kit C, transactions `READ ONLY`, lancement par le propriétaire sur autorisation ; **séance 1 : même procédure que C1, lanceur inchangé** (`f1d3c74c…64c3`) ; **fiches de configuration remplies de nouveau le jour même, par le propriétaire** | C1 du 2026-12-03 : 17/17 relevés en lecture seule, une connexion, non-divulgation 0, `SHA256SUMS.txt` `dd3ed7fd…6243` ; écarts C2 arbitrés « connus » ; kit `a135d538…0575` **revérifié conforme le 2026-12-07** | — | **Rendue** ; C1 *confirmé* ; méthode et fiches du jour *décidées* |
| D-06 | (a) projet unique utilisable (ADR-085) ; **déclaration du propriétaire** : comptes présents = ses comptes de test (ceux des essais de Radiza Web) ; **données présentes = données de test** ; aucun utilisateur réel onboardé ; aucun nouveau compte de test | Déclaration du propriétaire du 2026-12-07 ; relevé du 2026-12-03 : 17 comptes Auth (admin 1, company 6, reseller 7, unassigned 3), nombres seulement, qui **ne prouvent pas à eux seuls** la nature des comptes ni des données | — | (a) **rendue** ; déclaration *consignée* ; (b) *à décider avant la mise en service* |

Comptes de test et utilisateurs réels sont distincts : la présence des premiers ne remet pas en cause D-06 (a). La confirmation du 2026-12-07 ne choisit pas l'environnement d'essai durable : D-06 (b) reste à décider avant la mise en service (au plus tard G5), avec le traitement des données d'essai (D-22).

### 18.2 Écarts

| N° | Écart | Constat | Conséquence |
| :---: | :--- | :--- | :--- |
| E-01 | **Aucun support externe indépendant** (propriétaire, 2026-12-07) — **ouvert, risque résiduel accepté temporairement** | Seule copie vérifiée : `D:\radiza-chiffre\copies\2026-12-03\radiza-sauvegardes.vhdx`, sur le disque 0, qui porte aussi C:, D:, R: et S: (procédure du second support, § 4). Les copies supplémentaires sur D: autorisées le 2026-12-07 sont sur le même disque | Protection contre l'altération du conteneur, **pas contre la panne, la perte ou le vol du disque** ; critère de complétude du kit A (§ 9) non rempli ; support indépendant : amélioration ultérieure, sans échéance |
| E-02 | **Copie restaurée conservée** | `S:\r1` (sans données de la sauvegarde) et `S:\r2` (copie complète, `auth` compris), dans `D:\radiza-chiffre\radiza-restauration.vhdx` ; S: et R: non montés le 2026-12-07 | Écart à la règle « copie détruite à la fin de chaque séance » (feuille de route § 5.7) ; protection : chiffrement du conteneur |
| E-03 | **Fichier d'échange non effacé** | Des pages de mémoire des séances de restauration et de relevé ont pu être écrites dans `C:\pagefile.sys` (risque résiduel 8) | Effacement non autorisé à ce jour |
| — | ~~**Incohérence documentaire**~~ **Corrigée le 2026-12-07** (P-04) | `docs/mission-0-II-second-support-procedure.md` laissait croire que le téléphone portait la copie A5 (§ 1, § 4, § 5 étape 6, § 9) ; `changelog.md` (lot 0.1b) indique que ce transfert sera fait plus tard | Procédure corrigée : aucune copie n'a été transférée ni vérifiée hors du poste ; mise à jour datée en tête du document. `changelog.md`, exact pour son époque, n'est pas modifié |

### 18.3 Propositions de l'agent : statut au 2026-12-07

| N° | Proposition | Statut |
| :---: | :--- | :--- |
| P-01 | Second support indépendant avant la séance 2, ou acceptation écrite du risque | **Tranchée** : aucun support indépendant disponible ; copies supplémentaires sur D: autorisées ; risque résiduel accepté temporairement ; support indépendant reporté (amélioration ultérieure, sans échéance) |
| P-02a | Destruction de la copie restaurée : `B4 -Detruire`, puis suppression du conteneur S:, chaque étape sur autorisation explicite et séparée, quand la sauvegarde du jour de la séance 1 est vérifiée **et** que G0 est validée (borne du § 5.7 de la feuille de route : « jamais au-delà de la sauvegarde suivante ») ; avant, option du § 6 de la procédure du second support | **Non décidée** ; E-02 reste ouvert ; rien n'est supprimé |
| P-02b | Fichier d'échange : (A) effacement à l'arrêt de Windows (droits d'administrateur), avant la destruction de S:, puis redémarrage ; ou (B) risque accepté par écrit | **Non décidée** ; E-03 reste ouvert |
| P-03 | Fiches de configuration remplies depuis le tableau de bord par vous | **Tranchée** : remplissage le jour même de la séance 1, par vous ; la procédure A (§ 6) prévoit le tableau de bord, sans modifier aucun réglage ; l'agent ne les remplit pas |
| P-04 | Corriger la procédure du second support | **Autorisée et appliquée** le 2026-12-07 |

~~**Point à confirmer** : caractère d'essai des données.~~ **Confirmé** par votre déclaration du 2026-12-07 (consignée ; le relevé ne le prouve pas à lui seul).

### 18.4 État de G0 après ADR-088

**Non franchie.** Restent, dans l'ordre :

1. **votre autorisation expresse de la séance 1** ;
2. la séance 1 : sauvegarde du jour vérifiée (règle de fraîcheur), fiches du jour remplies par vous et scellées, relevé par le lanceur inchangé, comparaison au 2026-12-03, contrôle du nombre de comptes Auth, copie supplémentaire sur D: (`docs/seance-1-verification-production-procedure.md`) ;
3. l'arbitrage des différences éventuelles ;
4. P-02a et P-02b tranchées, ou E-02 et E-03 maintenus par écrit (G0 demande D-02 rendue) — *proposé* : au plus tard à la validation de G0 ;
5. votre validation écrite de G0.

### 18.5 Séance 1 : état de préparation (2026-12-07, contrôles locaux de l'agent, aucune connexion)

| Élément | État |
| :--- | :--- |
| Procédure | `docs/seance-1-verification-production-procedure.md`, réécrite : préparation ; sauvegarde du jour (A1, A2 et A3, A4, fiches du jour par vous, scellement, A3, empreintes des trois sceaux) ; contrôle des sceaux de la sauvegarde du 2026-12-02 ; relevé ; comparaison ; journal des sauvegardes ; copie sur D: ; lecture des résultats ; comptes Auth ; preuves ; interdits |
| Kit | `verifier-kit.ps1` : « Kit conforme : 85 fichiers », `a135d538…0575`, code 0 |
| Programmes PostgreSQL 17.11 | `preparer-outils.ps1 -ControleSeulement` : archive `80379b2c…f82f` et 1 564 fichiers conformes, code 0 |
| Lanceur C1 (inchangé) | `f1d3c74c…64c3`, empreinte recalculée identique ; exige R: monté et chiffré, **pas S:** |
| Comparaison au 2026-12-03 | `comparer-au-releve-de-reference.ps1` `eb179052…fe7f` ; bilan de la répétition `d2e01167…0387` ; empreintes recalculées identiques ; ne dépend pas de S: |
| Copie supplémentaire sur D: | `D:\radiza-seance-1\copier-conteneur-sur-D.ps1` (`556eaece…6240`), créé le 2026-12-07 d'après l'étape 2 de la procédure du second support ; essai sur un fichier fictif : 5 cas sur 5 conformes (copie neuve code 0 avec H1 = H2 = H3 ; quatre refus code 1, aucun dossier créé) ; une erreur du script (mode strict de PowerShell 5.1) trouvée par l'essai et corrigée ; branche « empreintes différentes » (code 2) non provoquée |
| Paramètres du kit | `config\parametres.psd1` présent (2026-12-02), sans mot de passe ; non relu |
| Espace libre | C: 5,08 Go (2 Go exigés) ; D: 12,5 Go (copie d'environ 0,4 Go) |
| Volumes | R: et S: non montés (normal hors séance) : R: à monter et déverrouiller par vous au début de la séance, à éjecter par vous avant la copie sur D: ; S: non nécessaire |
| Conditions non vérifiables d'avance | Accès réseau et mot de passe de la base ; certificat de Supabase inchangé (le lanceur s'arrête sinon) ; heure hors de 23:45 à 00:20 UTC ; votre réévaluation du poste |

**Blocage technique : aucun constaté.** La séance 1 est prête à être lancée sur votre autorisation expresse ; elle n'est pas lancée.

Documents modifiés par cette consignation : `docs/decisions-log.md` (ADR-088), ce pilotage (en-tête, règles, § 2, § 5.1 n° 7, § 5.3 n° 7 et n° 14, § 11, § 16.1, § 16.5, § 17.4, § 17.5, § 18), `docs/seance-1-verification-production-procedure.md` (réécrite), `docs/mission-0-II-second-support-procedure.md` (correction P-04). Hors dépôt : `D:\radiza-seance-1\copier-conteneur-sur-D.ps1` (nouveau). Feuille de route, audit, `development-status.md` et `changelog.md` non modifiés (mise à jour centralisée, § 12).

## 19. Séance 1 : exécution (autorisée le 2026-12-07)

Autorisation expresse du propriétaire du 2026-12-07 (« Autorisation d'exécution — séance 1 de vérification de production »), dans les limites de son § 7 (aucune migration, aucune donnée modifiée, aucun déploiement, aucune commande Git, S: ni détruit ni verrouillé ni démonté, pas de séance 2).

### 19.1 Première tentative : interrompue à A1 (2026-12-07)

| Heure (UTC) | Étape | Résultat |
| :--- | :--- | :--- |
| 02:30:50 | Contrôles préalables sans connexion authentifiée | Tous conformes : hors fenêtre interdite ; C: 5,07 Go, D: 12,50 Go ; kit `a135d538…0575` (85 fichiers) et programmes PostgreSQL conformes ; lanceur C1, comparateur et script de copie à leurs empreintes ; lanceurs A1 et A2 du 2026-12-02 copiés à l'identique dans `D:\radiza-seance-1\` (`63d6644b…1a36`, `b096799a…5acc`) ; certificat `807025AD…CAFA` valide jusqu'au 2031-04-26 ; paramètres : connexion directe, port 5432, `verify-full`, aucun mot de passe ; port 5432 joignable en IPv6 (connexion TCP seule) ; aucune politique de journalisation PowerShell |
| — | Poste | Jugé « suffisamment fiable » par le propriétaire pour la séance |
| 02:33:59 | R: monté et déverrouillé par le propriétaire | BitLocker code 1 ; 4 042 Mo libres ; sauvegarde du 2026-12-02 : 3 sceaux et 30 fichiers conformes ; relevé de référence : `SHA256SUMS.txt` `dd3ed7fd…6243` et 20 fichiers conformes. **S: également monté** (non nécessaire, non touché) |
| 02:34:27–02:35:35 | **A1** (fenêtre dédiée, lanceur du 2026-12-02) | **Code 1 : authentification refusée** (`FATAL: password authentication failed for user "postgres"`). Emplacement R: accepté ; aucun périmètre lu ; une seule tentative |

**Arrêt de la séance, conformément à l'autorisation** (« si un contrôle échoue… arrête-toi ») : pas de nouvel essai, pour ne pas risquer le blocage de l'adresse IP après des échecs répétés (déjà observé comme risque le 2026-12-02). A2, A4, fiches, C1, comparaison et copie sur D: **non exécutés**. Aucune connexion authentifiée n'a abouti : **rien n'a été lu ni modifié en production**. Seul fichier écrit : `R:\sauvegardes-radiza\verifications\console-A1-2026-12-07_023426.txt` (549 octets, sans mot de passe). Rien n'a été supprimé.

**Décision du propriétaire attendue** avant toute reprise : (a) mot de passe mal tapé → une nouvelle tentative d'A1, sur son accord ; (b) mot de passe changé depuis le 2026-12-03 ou inconnu → réinitialisation par lui dans le tableau de bord (réglage de production : décision distincte ; sans effet sur le Web et le mobile, qui n'utilisent pas ce mot de passe, constat du 2026-12-02), puis nouvelle tentative. La séance reprend alors au début (contrôles préalables, A1), la règle de fraîcheur demandant une sauvegarde du jour même.

**Décision rendue le 2026-12-07 : (a)**. Selon le propriétaire, le mot de passe avait été mal saisi ; il autorise une nouvelle tentative.

### 19.2 Deuxième tentative : séance complète (2026-12-07, 02:40 à 03:14 UTC)

| Heure (UTC) | Étape | Résultat |
| :--- | :--- | :--- |
| 02:40:04–02:41:20 | **A1**, deuxième tentative | **Code 0**. Même lanceur, fenêtre dédiée, mot de passe tapé par le propriétaire. Serveur 17.6, SSL `verify-full`. Périmètre écrit : `perimetre-2026-12-07_024029.json` |
| 02:42:14–02:45:12 | **A2**, puis A3 automatique | **Code 0**. Dossier `R:\sauvegardes-radiza\2026-12-07_024252Z`. Contenu : 67 tables, 908 lignes (auth 197, cron 32, public 465, realtime 98, storage 102, supabase_migrations 14, vault 0) ; 0 exclusion ; `base.dump` de 770 914 octets ; `base\SHA256SUMS.txt` sur 7 fichiers |
| 02:46:03 | **A4** : comptage, puis téléchargement | 18 fichiers sur 18 conformes, 13 496 082 octets : `public-assets` 18 fichiers, `private-documents` 0 |
| 02:52:22 | **Fiches de configuration** | Remplies **par l'agent** sur instruction du propriétaire (« tu as accès au MCP de Supabase, tu peux voir et remplir, enregistre et continue »). Sources : les seules fonctions de lecture du connecteur (`get_project`, `get_organization`, `get_advisors` sécurité, `list_extensions`, `list_edge_functions`, `get_publishable_keys`), aucun SQL ; aucune valeur de clé écrite. Les champs que le connecteur n'expose pas sont marqués « À relever », sans reprise du 2026-12-02. Contrôle des secrets : rien trouvé ; les 7 lignes signalées sont des noms de fonctions et des adresses de documentation. **Validées telles quelles par le propriétaire** |
| 03:03:31–03:03:33 | Scellement, puis **A3** | Scellement : 3 fichiers, code 0. **A3 : code 0** (base, storage et configuration conformes ; 67 tables, 908 lignes ; rapport `verification-2026-12-07_030333.json`) |
| 03:03 | Sceaux du jour | base `bf9064a8…478d` ; storage `4612bd3d…4a5b` ; configuration `39247ecc…eea2` |
| 03:03 | Sauvegarde du 2026-12-02 | 3 sceaux conformes ; 30 fichiers conformes à leurs `SHA256SUMS.txt`. Rien n'y a été écrit |
| 03:04:14–03:06:50 | **C1** | **Code final 0**. Lanceur `f1d3c74c…64c3` inchangé, fenêtre dédiée, mot de passe tapé par le propriétaire. Relevé `2026-12-07_030603Z`, pris de 03:06:05Z à 03:06:47Z : 17 fichiers JSON, tous `lecture_seule=on`. Non-divulgation : 0. **C2 : 0**, aucun écart nouveau ; les 28 écarts connus sont ceux du 2026-12-03. Mot de passe trouvé dans les fichiers : 0 ; historique PSReadLine inchangé. `SHA256SUMS.txt` `9394af64…35d7`, 20 fichiers conformes |
| 03:08:23–03:08:25 | **Comparaison au 2026-12-03** (`eb179052…fe7f`) | **Code 3** : **aucune différence de structure** ; 3 différences de nombres de lignes (§ 19.3). Relevés et copies inchangés ; non-divulgation 0. Dossier `comparaisons\2026-12-07_030603Z__contre__2026-12-03_094708Z` scellé : 37 fichiers, `39a249da…32fe` |
| ~03:11 | Journal des sauvegardes | Absent : créé depuis le gabarit, puis écrit **par l'agent avec l'accord du propriétaire** (ligne de la sauvegarde du jour et décision D-01). Empreinte `8a399052…d48a` |
| avant 03:13:58 | Éjection de R: | Faite par le propriétaire depuis l'Explorateur ; absence de R: vérifiée |
| 03:13:58–03:14:19 | **Copie sur D:** (`556eaece…6240`) | **Code 0**. H1 = H2 = H3 = `917376fc…d0f2`, avec `Get-FileHash` et `certutil` ; 339 738 624 octets. Copie : `D:\radiza-chiffre\copies\2026-12-07-seance-1\radiza-sauvegardes.vhdx` ; ligne ajoutée à `D:\radiza-seance-1\journal-copies-D.txt`. La copie A5 du 2026-12-03 est toujours en place |

### 19.3 Différences constatées

Les 12 lignes de plus dans la sauvegarde (908 contre 896 le 2026-12-02) se répartissent entièrement sur quatre tables. Le comparateur ne signale que les trois premières, car le schéma `cron` n'est pas compté dans le relevé 15. Seuls des nombres ont été lus, aucune donnée.

| Table | Référence | Jour | Explication | Statut |
| :--- | ---: | ---: | :--- | :--- |
| `auth.sessions` | 11 | 13 | 2 nouvelles connexions de comptes, entre le 2026-12-03 à 09:47Z et le 2026-12-07 à 02:42Z | *Consigné* : « connexions de test au Web », selon le propriétaire (2026-12-07). Seule une connexion au Web crée une session ; les kits, le connecteur et le mobile, non branché, n'en créent pas. Quels comptes : non vérifié, car il aurait fallu lire les données |
| `auth.mfa_amr_claims` | 11 | 13 | Une méthode d'authentification enregistrée par session | Idem |
| `auth.refresh_tokens` | 16 | 19 | Jetons des deux sessions, plus un renouvellement | Idem |
| `cron.job_run_details` | 26 (sauvegarde du 2026-12-02) | 31 | Exécutions quotidiennes de 00:05 UTC, du 3 au 7 décembre, toutes `succeeded` ; tâche connue et autorisée (ADR-076, C5) | *Confirmé* (relevé 10 ; 27 exécutions au relevé du 2026-12-03) |

Aucune de ces différences ne s'explique par les travaux locaux : rien n'a été déployé et le mobile n'est pas branché sur le projet.

**Comptes Auth** : 17 comptes (admin 1, company 6, reseller 7, unassigned 3), identiques à la référence du 2026-12-03. **Security Advisor** : mêmes alertes que le 2026-12-03 (1 erreur, 37 avertissements, 1 information).

### 19.4 Écarts à la procédure (consignés)

1. **Fiches remplies par l'agent.** La procédure (§ 2, point 4), P-03 et D-03 (ADR-088) prévoient « par vous ; l'agent ne les remplit pas ». L'agent les a remplies sur instruction expresse du propriétaire pendant la séance, et le propriétaire les a validées. Restent « À relever » : la configuration Auth (fiche 16, sauf la protection contre les mots de passe divulgués, qui est désactivée) et plusieurs réglages de l'inventaire (SSL obligatoire, restrictions réseau, API, Storage global, Realtime, webhooks, hébergement Web). **S-15 reste ouvert.** Compléter ces champs demanderait de remplacer `configuration\SHA256SUMS.txt`, de sceller de nouveau et de relancer A3 : ce serait une décision distincte, et rien n'a été supprimé.
2. **Journal des sauvegardes écrit par l'agent** (la procédure prévoit « par vous »), avec l'accord du propriétaire.
3. **Premier essai d'écriture du journal arrêté par un contrôle** : le motif de remplacement n'était pas unique. Le gabarit avait été copié, mais rien n'avait été écrit dedans. La copie a été vérifiée identique au gabarit, puis remplie.
4. **S:** était monté par le propriétaire au début de la séance. L'agent ne l'a ni utilisé ni touché ; il l'a constaté démonté à 03:12Z, éjecté par le propriétaire. `S:\r1` et `S:\r2` n'ont pas été touchés.

**Ce que la séance n'a pas fait** : aucune migration ; aucune donnée, fonction, politique ni aucun compte modifié ; les connexions ont servi à A1, A2, A4 et à C1 en `READ ONLY`, et le connecteur n'a servi qu'en lecture. Aucun déploiement, aucune commande Git, aucune suppression ; fichier d'échange non effacé ; séance 2 non commencée. E-02 et E-03 restent ouverts.

### 19.5 État de G0 après la séance 1

**Non franchie.** Conditions du § 17.4 :

| Condition | État |
| :--- | :--- |
| 1. D-01, D-03 et D-06 (a) rendues | Fait (ADR-088). **D-02 : P-02a et P-02b non décidées**, ou E-02 et E-03 à maintenir par écrit : **à faire** |
| 2. Séance 1 : sauvegarde du jour (A2 et A3 code 0, configuration scellée), relevé du jour, comparaison au 2026-12-03 | Faite. A2 0, A3 0, configuration scellée ; C1 0, C2 0 ; comparaison : code 3, différences de nombres de lignes seulement, toutes expliquées (`cron` *confirmé* ; Auth : explication du propriétaire *consignée*) |
| 3. Différence de structure arbitrée ; scripts des séances suivantes revérifiés si la structure a changé | Sans objet : aucune différence de structure ; aucune revérification nécessaire |
| 4. Validation écrite de G0 par le propriétaire | **À faire** |

**Décisions attendues du propriétaire** :

* confirmation écrite de l'explication des 3 différences Auth ;
* acceptation, pour D-03, des fiches remplies par l'agent avec leurs champs « À relever » (§ 19.4, n° 1), ou complément depuis le tableau de bord ;
* P-02a et P-02b, ou maintien écrit de E-02 et E-03 ;
* validation écrite de G0.

→ **Rendues le 2026-12-07** par le message « Reprise du pilotage Radiza » : G0 clôturée (§ 20.1, ADR-089).

## 20. Clôture de G0, séance 2 préparée, mission B (2026-12-07)

Message du propriétaire du 2026-12-07 : « Reprise du pilotage Radiza — clôture G0, séance 2 et poursuite des missions A et B ». **Aucune migration appliquée, aucune connexion authentifiée à la production, aucun déploiement, aucune commande Git, rien supprimé.**

### 20.1 G0 franchie (ADR-089)

« Nous validons la fin de la séance 1 » : les quatre décisions du § 19.5 sont rendues. Les explications des différences Auth sont validées et leur trace est conservée (§ 19.3) ; les fiches de configuration du 2026-12-07 sont validées avec leurs champs « À relever » ; E-02 et E-03 sont maintenus par écrit. **G0 est franchie le 2026-12-07.**

| Réserve | État |
| :--- | :--- |
| E-01 Aucun support indépendant | Acceptée temporairement (ADR-088), inchangée |
| E-02 Copie restaurée conservée (`S:\r1`, `S:\r2`) | **Acceptée pour le moment, non résolue.** Elle dépasse désormais la borne du § 5.7 de la feuille de route (« jamais au-delà de la sauvegarde suivante ») : la sauvegarde du 2026-12-07 est la suivante. P-02a non décidée ; rien supprimé |
| E-03 Fichier d'échange non effacé | **Acceptée pour le moment, non résolue.** P-02b non décidée |
| S-15 Configuration Auth « À relever » | Ouvert ; hors conditions de G0 |

Condition documentaire examinée, non bloquante : la feuille de route (§ 4.1) demande une sauvegarde « vérifiée (intégrité et restauration, ou risque accepté par écrit) ». La restauration a été prouvée sur la sauvegarde du 2026-12-02, avec le même kit (B3 code 0) ; celle du 2026-12-07 est vérifiée en intégrité (A3) mais n'a pas été restaurée. Les conditions du § 17.4, que vous avez validées, n'en demandaient pas davantage.

**G0 n'autorise aucune opération** : chaque migration attend votre autorisation explicite de l'étape, présentée au préalable.

### 20.2 Séance 2 : dossier préparé et répété (non exécutée)

Dossier : `docs/seance-2-migrations-production-procedure.md`. Séance 2 = **C1-A → C1-B → 034 → 037 → 035**, chaque migration suivie de ses contrôles, puis de sa ligne d'historique, dans un bloc séparé et gardé (`D:\radiza-seance-2\sql\`). L'historique passe de 14 à **37** lignes : 34 après C1, plus 034, 037 et 035. Le « 34 lignes » du § 16.6 est corrigé par le dossier.

* **Séquence vérifiée** contre les fichiers (§ 1 du dossier). La séquence du message omet C1 A + B (qui doit précéder la 034, D-04), le déploiement de W1 entre la 035 et la 038, et la correction des coordonnées après MP-2. L'ordre du projet est conservé.
* **Contradictions signalées** (dossier, § 1.2) :
  * méthode d'inscription de l'historique : le changelog AUTH-4.11 retire l'`INSERT` et prescrit `migration repair`, interdit ; C1 et les en-têtes de la 035 et de la 037 utilisent l'`INSERT`. Décision D-S2-1 ;
  * numérotation 039 (MP-2) et 040 (MP-6), appliquées dans l'ordre inverse ;
  * répétition faite sur `prod_imitee`, et non sur la copie restaurée, qui n'est plus ouvrable en SQL.
* **Répétition locale** : `D:\radiza-mission-a\banc-seance-2.ps1`, **35 contrôles conformes sur 35**, retours arrière compris (dossier, § 6). Une première exécution a montré une erreur de mon script d'empreinte (colonnes de type `"char"`), sans rapport avec les migrations ; elle a été corrigée, puis le banc a été rejoué en entier.
* **Données de production concernées** (nombres du 2026-12-07) : historique de 14 lignes, avec 10 empreintes inchangées ; `company_products` : 12 lignes, 0 note ; politique `products_select_active` absente.
* **Décisions avant la séance** : D-S2-1 (inscription de l'historique), D-S2-2 (contrôles par l'API publique), D-S2-3 (fiches du jour), D-S2-4 (déplacement des fichiers appliqués vers `supabase/migrations/`).

### 20.3 Mission B : état, déploiement du Web, prochain lot

**Tests ciblés du 2026-12-07** : Web **190/190** et mobile **340/340** (`node --test`, une suite à la fois). TypeScript n'a pas été relancé : le code Web et mobile n'a pas changé depuis le contrôle à 0 erreur du 2026-12-07 (§ 17).

**Compatibilité du Web local (W1, avec W2 demandes et campagnes) avec la production, étape par étape** (lecture du code et des fichiers SQL) :

| Moment | Web déployé (actuel) | W1 |
| :--- | :--- | :--- |
| Aujourd'hui (aucune migration) | Fonctionne | **Ne doit pas être déployé** : la page Produits lirait une table absente (« Lecture des notes internes des produits impossible ») |
| Après la 034 | Fonctionne (aucune page publique ne lit les dépôts ; contrôle visuel prévu) | — |
| Après la 035 | Fonctionne ; notes vides ; notes saisies détournées vers la table privée | **Déployable** (séance 3) |
| Après 038, MP-6, MP-2 | — | Fonctionne : `complete_user_onboarding` garde la même signature avant et après MP-2 |
| Après MP-3a et MP-4 | — | Passe seul par les fonctions (`create_general_demand`, `create_production_demand`, `update_demand`, `cancel_demand`, `create_campaign_with_destinations`) ; chemin direct si elles sont absentes |
| Après MP-3b | Écriture directe des demandes refusée | Fonctionne (passe par MP-3a) |
| Avant la 036 | **La 036 casserait la version actuelle** (colonne lue) | Ne lit plus la colonne héritée |

**Variables d'environnement** (noms seulement, lus dans le code et `.env.example`) : `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `NEXT_PUBLIC_APP_URL` (ou `NEXT_PUBLIC_SITE_URL`, ou les variables Vercel), `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`, `NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME` (repli). **Aucune variable nouvelle** pour W1, et aucune clé `service_role` dans le code. La présence de ces noms dans Vercel est à vérifier par vous (hébergement non accessible à l'agent).

**Build de production : non lancé.** La marge de mémoire est de 1,47 Go (limite de validation 9,75 Go, mémoire validée 8,28 Go, RAM 3,9 Go), sous le seuil de 3 Go fixé pour un build (contraintes du poste du 2026-11-20). C: : 5,0 Go libres. Il faut redémarrer le poste ou fermer des applications ; le build se fera ensuite dans une copie sur D:, hors du dépôt.

**Plan de déploiement de W1 (séance 3, à autoriser séparément)** :

1. Prérequis : G1 franchie (035 appliquée et contrôlée) ; build de production réussi dans une copie sur D: ; tests 190/190 et TypeScript à 0 ; noms des variables vérifiés dans Vercel.
2. Publication : la méthode dépend de votre façon de publier (Git puis Vercel, ou outil Vercel). **Toute commande Git ou toute publication attend votre autorisation expresse** ; le détail des commandes vous sera présenté avant.
3. Recette sur le Web en service avec les comptes de test existants : notes privées, campagnes, demandes, onboarding (compte `unassigned` existant, voir ci-dessous), adresse publique de la Société.
4. Retour arrière : redéploiement de la version précédente dans Vercel.
5. G2 : votre validation explicite de la sécurité.

**Ce qui reste ouvert, et pourquoi** :

| Élément | Bloqué par | Remarque |
| :--- | :--- | :--- |
| MP-1 (date de livraison estimée) | D-12 (fuseau Z1 à Z4) non choisi | Aucune préparation possible sans la règle |
| MP-7 (écritures du catalogue et des productions sur le mobile, photos) | D-14 non rendue | Voie B à vérifier avec la garde 032 |
| Onboarding mobile | MP-2 (séance 4) | Avant MP-2, l'onboarding recopie les coordonnées de connexion dans les coordonnées publiques : le service reste désactivé |
| Inscription et mot de passe oublié sur le mobile | Décision `expo-crypto` (§ 5.3 n° 1, solution prête § 15.1) ; `/auth/confirm` déployée (dans W1) ; modèles d'e-mail ; SMTP | **Contradiction à arbitrer** : tester l'inscription crée un compte, or aucun compte ne doit être créé. Le mot de passe oublié peut se tester avec un compte existant, s'il reçoit les e-mails |
| Modification de campagne sur le mobile | MP-5 (séance 4) | Décision du § 5.3 n° 12 maintenue |
| D-26, D-27 | Vos décisions | MP-4 n'y touche pas |
| Analyse agrégée réservée aux sociétés | Votre accord pour préparer la migration courte (§ 5.3 n° 10) | Votre règle du 2026-12-07 (« ne pas exposer l'analyse agrégée aux Revendeurs ») : aucun écran Revendeur ne la lit ; la base la laisse lisible par tout compte connecté |

**Prochain lot réalisable sans dépendance bloquante** : **B-W1, build de production et recette locale de W1**, dans une copie sur D:. C'est le chemin critique de la séance 3, et il n'attend ni migration ni décision : seulement une marge de mémoire suffisante (redémarrage). Lots suivants possibles dès votre accord : la migration courte de l'analyse agrégée (si votre règle du 2026-12-07 vaut accord), puis l'installation d'`expo-crypto` (§ 5.3 n° 1).

**Validation sur téléphone (séance 7, après G2) avec les comptes de test existants** : 17 comptes, soit 1 admin, 6 company, 7 reseller et 3 unassigned. Plan : feuille de route § 13.4 et séances 7 et 8 du § 16.6.

| Parcours | Compte de test existant | Possible sans créer de compte ? |
| :--- | :--- | :--- |
| Connexion, rôle, espace, déconnexion, session reprise | Un Société, un Revendeur, l'admin (message « administration sur le Web ») | Oui |
| Lectures, commandes, demandes, propositions, livraison, notifications | Un Société et un Revendeur liés (commandes ou demandes existantes) | Oui |
| Parcours croisés Web et mobile (séance 8) | Les mêmes, sur les deux supports | Oui |
| Onboarding | Un compte `unassigned` existant, après MP-2 | Oui, mais le compte est consommé (son rôle devient définitif) |
| Inscription | — | **Non** : crée un compte. À arbitrer |
| Mot de passe oublié | Un compte existant dont vous recevez les e-mails | Oui, si le service d'e-mail l'atteint |

Préalables : G2 ; les deux valeurs publiques du mobile (URL et clé `anon`, jamais `service_role`) ; Expo Go. Vous choisirez les comptes ; aucune adresse n'est écrite dans le dépôt.

### 20.4 Checklist

Légende : **[x]** réalisé et vérifié ; **[~]** préparé ou testé localement, pas appliqué en production ; **[ ] A** en attente d'autorisation ou de décision ; **[ ] P** appliqué en production : pas encore ; **[ ] D** déployé et validé : pas encore.

| État | Élément | Preuve ou condition |
| :---: | :--- | :--- |
| [x] | Séance 1 : sauvegarde, relevé, comparaison, copie sur D: | § 19 ; validée le 2026-12-07 |
| [x] | **G0 franchie** | ADR-089 ; votre message du 2026-12-07 |
| [~] | Dossier de la séance 2 et répétition (35/35) | `docs/seance-2-migrations-production-procedure.md` ; `00-bilan.txt` `7da5b449…cc23` |
| [x] | Séance 2 : opérations préalables (contrôles, sauvegarde du jour, fiches scellées, relevé, comparaison au 2026-12-07) | § 21 ; 2026-12-08, aucune migration |
| [x] | Séance 2 : décisions D-S2-1 à D-S2-4 rendues ; Web vérifié par vous avec deux comptes de test | § 21.5 ; votre message du 2026-12-08 |
| [x] | Séance 2 : préalables renouvelés le 2026-12-09 (sauvegarde `2026-12-09_063028Z`, fiches scellées, relevé `2026-12-09_064010Z`, comparaison expliquée) | § 21.11 |
| [x] | **C1-A appliquée en production** (2026-12-09, `execute_sql`) : 29 lignes, « C1-A CONFORME », comparateur code 0 | § 21.12 |
| [x] | **C1-B appliquée en production** (2026-12-09, `execute_sql`) : 34 lignes, « C1-B CONFORME », comparateur code 0 | § 21.14 |
| [x] | **034 appliquée en production** (2026-12-09, `execute_sql`) : `anon` refusé (R1, test, API 401/42501), Web vérifié par vous, historique 35 lignes, fichier déplacé (D-S2-4) | § 21.15 et § 21.16 |
| [x] | **037 appliquée en production** (2026-12-09, SQL Editor par vous après trois refus ou erreurs du connecteur) : politique absente, historique 36 lignes, fichier déplacé | § 21.17 à § 21.19 |
| [x] | Séance 2 : préalables renouvelés le 2026-12-10 (sauvegarde `2026-12-10_002438Z`, fiches scellées, relevé `2026-12-10_003112Z`, comparaison expliquée) ; exception C2 accordée (C2 ni conforme ni validé) | § 21.23 |
| [x] | **035 appliquée en production** (2026-12-10, `execute_sql`, étapes 1 à 9) : « 035 CONFORME » avant et après les tests, test 035 sans erreur, test d'accès A1–A5 réussi (SQL Editor par vous, après refus du connecteur), API 401/42501, Security Advisor identique | § 21.24 |
| [x] | **035 finalisée** (2026-12-10) : recette du Web validée par vous, ligne d'historique (mention `execute_sql`), 37 lignes, Security Advisor identique, fichier déplacé (D-S2-4), 37 fichiers = 37 lignes | § 21.24 |
| [x] | Clôture de la séance 2 : journal des sauvegardes complété, copie du conteneur sur D: (H1 = H2 = H3 `a0d73b25…32af`), rapport, ADR-090, documents centralisés | § 22.0 |
| [x] | **G1 franchie** le 2026-12-10 (votre validation écrite) ; **D-08 rendue** (contenu de W1 accepté) | ADR-091 ; § 22.5 |
| [ ] A | Séance 3 (W1) : ouverte le 2026-12-10 pour ses étapes locales ; étapes locales terminées (tests 190/190, **build réussi** le 2026-12-10 à 23:23 UTC, `BUILD_ID` `btEoN_iZQ8AjrfcT_nfiK`) ; publication par vous | § 22.5 ; `docs/seance-3-deploiement-w1-procedure.md` |
| [~] | Mobile : modèle `.env.example`, motif `.env`, 5 tests (345 / 345), fiche d'essai de la première connexion | § 22.3 ; guide mobile § 7.17 |
| [~] | 038 (19/19), MP-6 (9/9), MP-2 (16/16), MP-5 (12/12), MP-3a (34/34), MP-4 (37/37), MP-3b (8/8) ; enchaînement complet sur banc (banc MP-4) | Bancs du 2026-12-03 au 2026-12-07 ; fichiers inchangés depuis |
| [~] | 036 | Après W1 recetté et observé (D-07) |
| [~] | Correction des coordonnées (inventaire, puis V1 ou V2) | Inventaire à exécuter (§ 5.3 n° 3) |
| [~] | Web : W1, `/auth/confirm`, W2 demandes et campagnes | 190/190 (2026-12-07) |
| [ ] A | Build de production de W1 | Marge de mémoire insuffisante (1,47 Go < 3 Go) : redémarrage |
| [ ] D | Déploiement de W1 (séance 3), puis G2 | G1, build, votre autorisation |
| [~] | Mobile : espaces Société et Revendeur (non connecté) | 340/340 (2026-12-07) |
| [ ] D | Mobile connecté, essais sur téléphone (séance 7), parcours croisés (séance 8) | G2 |
| [ ] A | Onboarding mobile | MP-2 |
| [ ] A | Inscription et mot de passe oublié sur le mobile | `expo-crypto`, `/auth/confirm` déployée, modèles d'e-mail, SMTP ; arbitrage « aucun nouveau compte » |
| [ ] A | Modification de campagne sur le mobile | MP-5 |
| [ ] A | MP-1 ; MP-7 ; D-26 et D-27 ; analyse agrégée | D-12 ; D-14 ; vos décisions ; votre accord |
| [ ] A | E-02, E-03 (réserves acceptées) ; P-02a, P-02b | Non décidées ; rien supprimé |

## 21. Séance 2 : opérations préalables (2026-12-08)

Message du propriétaire du 2026-12-08 : « lance maintenant la séance 2 […] Commence par les opérations préalables : vérification du kit, sauvegarde du jour et relevé de production avec comparaison au relevé précédent […] Pour le moment, ne lance aucune migration. » Réponses du même jour : R: monté et déverrouillé ; poste jugé suffisamment fiable ; D-S2-3 « Oui, comme à la séance 1 » ; fiches « Validées telles quelles » ; seconde tentative de C1 autorisée. **Aucune migration, aucune donnée modifiée, aucun déploiement, aucune commande Git, rien supprimé.** Connexions authentifiées : A1, A2, A4 et C1 (`READ ONLY`) ; connecteur en lecture seulement.

### 21.1 Résultats

| Opération | Résultat | Preuve |
| :--- | :--- | :--- |
| Contrôles préalables (heure, lecteurs, conteneurs et copies, 21 scripts et leurs empreintes, certificat, paramètres, réseau, journalisation) | Conformes, au début puis de nouveau à 19:13 UTC | `controles-prealables-s2.ps1`, code 0 |
| Kit (85 fichiers, sceau `a135d538…`) et programmes PostgreSQL | Conformes | Vérification du kit ; `preparer-outils.ps1 -ControleSeulement` |
| R: | Chiffré (BitLocker), sceaux antérieurs conformes | `controle-R-s2.ps1` |
| A1 | Code 0 ; serveur 17.6, SSL ; périmètre inchangé sauf la taille de la base | `R:\sauvegardes-radiza\verifications\console-A1-2026-12-08_163910.txt` |
| A2 + A3 | Code 0 ; sauvegarde `2026-12-08_164442Z` ; 67 tables, 912 lignes (auth 200, cron 33, public 465, realtime 98, storage 102, supabase_migrations 14, vault 0) | `console-A2-2026-12-08_164402.txt` |
| A4 | 18 fichiers sur 18 conformes, 13 496 082 octets (mêmes nombres que le 2026-12-07) | `storage\rapport.json` |
| Fiches de configuration (D-S2-3) | Remplies par le connecteur en lecture, contrôle des secrets sans signalement réel, validées telles quelles, scellées | Sceau `configuration\SHA256SUMS.txt` `88e724ee…c28d` |
| A3 après scellement | Code 0 (18:53 UTC) ; sceaux `base` `2e7b0df0…cabf`, `storage` `6dc35a91…984a` | `base\verifications\verification-2026-12-08_185323.json` |
| C1, 1re tentative | Arrêt (code 1) après le premier fichier, réussi en lecture seule : « Connexion impossible » au deuxième (le mot de passe était donc correct) | Dossier incomplet `releves\2026-12-08_185502Z` (un fichier, non scellé), conservé |
| C1, 2e tentative (autorisée) | Code 0 : 17 JSON en lecture seule, non-divulgation 0, C2 0, mot de passe absent des fichiers et de l'historique | `releves\2026-12-08_191057Z`, `SHA256SUMS.txt` `5c5a42a4…6864` (20 entrées conformes) |
| Comparaison au relevé du 2026-12-07 | Code 3 : une seule catégorie différente, la volumétrie (3 lignes Auth) ; aucune différence de structure | `releves\comparaisons\2026-12-08_191057Z__contre__2026-12-07_030603Z` (scellé, 37 fichiers) |
| Web déployé | Accueil et page de connexion : HTTP 200 | Connexion de deux comptes de test existants : à faire par vous (condition 6) |

### 21.2 Différences expliquées

* `auth.sessions`, `auth.refresh_tokens` et `auth.mfa_amr_claims` : une ligne de plus chacune, soit **une connexion** depuis le 2026-12-07. L'empreinte d'`auth.users` change à 17 lignes constantes (vraisemblablement la date de dernière connexion). Comptes Auth : 17, rôles inchangés (admin 1, société 6, revendeur 7, sans rôle 3).
* `cron.job_run_details` : une exécution de plus, celle du 2026-12-08 à 00:05 UTC, réussie ; tâche inchangée.
* Inchangés : toutes les tables `public` (empreintes de la sauvegarde), politiques, droits, fonctions, déclencheurs, contraintes, colonnes, index, vues, Storage, extensions ; historique de **14 lignes, sans copie C1** (précondition de C1-A) ; `company_products` 12 lignes, 0 note ; 16 campagnes ; Security Advisor identique (1 erreur, 37 avertissements, 1 information).

### 21.3 Anomalie

Première tentative de C1 interrompue par une perte de connexion entre le premier et le deuxième fichier. Le journal Windows ne montre aucune coupure du Wi-Fi ; la cause exacte n'est pas établie (coupure réseau ponctuelle probable). Aucun effet sur la base (transactions en lecture seule). Le dossier incomplet est conservé tel quel.

### 21.4 Avant C1-A

* Vous : connexion d'un compte de test Société et d'un compte de test Revendeur existants sur le Web (aucun compte créé).
* Décisions D-S2-1, D-S2-2 et D-S2-4 (dossier, § 2.2).
* Fenêtre : terminer avant 23:45 UTC, sinon reprendre après 00:20 UTC.
* Journal des sauvegardes et copie du conteneur sur D: : étape 10 du dossier (après la séance), ou avant la première migration si vous le préférez.
* Puis, étape par étape : « J'autorise C1-A », « J'autorise C1-B », « J'autorise la 034 », « J'autorise la 037 », « J'autorise la 035 ».

### 21.5 Décisions rendues et fiche C1-A préparée (2026-12-08, aucune migration)

Message du propriétaire du 2026-12-08 : connexions Web réussies avec les deux comptes de test existants (Société et Revendeur) ; décisions **D-S2-1** (`INSERT` manuel protégé, bloc séparé, seulement après des contrôles réussis), **D-S2-2** (contrôles par l'API publique faits par l'agent, clé publique `anon`, lecture seule), **D-S2-4** (déplacement du fichier exécuté après constat de réussite) ; journal et copie sur D: **après la séance**. « Aucune migration n'est autorisée à ce stade. » Toutes les conditions du dossier (§ 2.1) sont remplies ; il reste l'autorisation de chaque étape.

Fiche C1-A préparée et présentée pour examen :

* Script : `supabase/operations/2026-11-24_c1_rapprochement_historique_A.sql` (`bf3b1c2c…0a34`, 140 lignes, UTF-8 valide) ; retour arrière `…_retour_arriere.sql` (`42bbe099…9478`).
* Préconditions vérifiées sur le relevé `2026-12-08_191057Z` : copie absente, 14 lignes, 14 versions attendues, 10 empreintes md5 sur 10 identiques à celles du script.
* Contrôle après, nouveau, en lecture seule : `D:\radiza-seance-2\sql\controle-C1-A.sql` (`dd0a76f4…3f60`), une requête `SELECT` ; verdict « C1-A CONFORME » attendu avec 29 / 14 / 0 / 0 / 10 / 4 / 15 / 0 / false. Essai sur banc local (`D:\radiza-mission-a\banc-controle-C1-A.ps1`, `a4dc1539…7855`) : 6 conformes sur 6 (arrêt avant C1-A, conforme après C1-A, trois écarts provoqués détectés, exécution en transaction `READ ONLY`) ; bilan `sorties-controle-c1a\00-bilan.txt` `89ac7f5f…dd39`.
* D-S2-4 : sans objet pour C1-A et C1-B (fichiers d'opérations, pas de `supabase/pending/`).

### 21.6 C1-A autorisée (2026-12-08)

Message du propriétaire du 2026-12-08, 19:35 UTC environ : « J'autorise C1-A ». Autorisation limitée à C1-A (elle ne vaut pas pour C1-B). Vérifications de l'agent juste avant : empreintes de C1-A (`bf3b1c2c…0a34`), de son retour arrière (`42bbe099…9478`) et du contrôle (`dd0a76f4…3f60`) conformes ; historique lu par le connecteur (`list_migrations`, lecture) : 14 lignes, mêmes versions que le relevé de 19:11 UTC. Exécution par le propriétaire dans le SQL Editor. Résultat : à consigner.

### 21.7 Exécution SQL par l'agent : décision du propriétaire, statut de la 019, sonde préparée (2026-12-08)

**Décision du propriétaire (2026-12-08)** : l'agent peut exécuter lui-même des opérations de production par la fonction `execute_sql` du connecteur Supabase, au lieu du copier-coller dans le SQL Editor, dans ce cadre : autorisation explicite et individuelle de chaque opération ; présentation préalable du script complet, de son objet, de ses effets et de ses risques ; vérification des sauvegardes et des préconditions ; exécution du seul script autorisé, sans modification ; contrôles après exécution et résultats exacts communiqués ; arrêt immédiat au moindre écart ; `db push`, `migration up`, `migration repair`, Git, déploiement et suppression non autorisée restent interdits. « Pour C1-A, ne l'exécute pas encore. »

Contradictions à lever par un ADR (proposé après la sonde) : le dossier de la séance 2 (§ 0, interdits : « exécution de SQL par l'agent sur la production ») ; ADR-040 (« verrouillage SQL Editor ») ; la règle « connecteur en lecture seulement » appliquée depuis ADR-084. **ADR-040 reste valable pour `apply_migration`**, qui passe par un autre point d'entrée (`/database/migrations`) et inscrit sa propre ligne d'historique sous un horodatage : il ferait échouer les comptes de C1 et des lignes d'historique. Seule `execute_sql` est en cause.

**Statut de la 019 (« fortement étayée »)** :

* La 007 et la 013 ont créé `create_order_with_reservation` à 7 paramètres ; la 018 a ajouté la version à 9 paramètres, à côté ; **seule la 019** supprime la version à 7 paramètres (aucune autre suppression dans `supabase/migrations/` ni `supabase/pending/`). La production n'a que la version à 9 paramètres (relevés 03 et 04 du 2026-12-08) : la suppression a eu lieu.
* Tout le reste de la 019 a été remplacé ensuite : `create_order_with_reservation` par 024, 030, 031 et 032 ; `notify_resellers_on_campaign_opened` par 030. Son texte ne peut donc pas être reconnu en production, et la suppression aurait pu, en théorie, être faite à la main : d'où « fortement étayée », non « prouvée ».
* Sa règle (province du revendeur desservie par la campagne, destination et dépôt de sa région) est en vigueur aujourd'hui par la 032 (empreinte de production conforme, `5e717a96`).
* L'inscrire empêche qu'un outil la rejoue : elle remplacerait les fonctions actuelles (030 à 032) par une version ancienne. Le marqueur `created_by` « rapprochement-2026-11-24 : fortement étayée » garde la nuance.

**Transaction d'`execute_sql`** : la documentation Supabase du point d'entrée utilisé (`POST /v1/projects/{ref}/database/query`, « expérimental », bêta) ne décrit pas le comportement transactionnel. Règle de PostgreSQL : plusieurs instructions envoyées en un seul message sont exécutées dans une seule transaction. Banc local du 2026-12-08 (`D:\radiza-mission-a\banc-sonde-transaction.ps1`) : 6 conformes sur 6 (sonde discriminante, atomicité en un message, contre-épreuve en messages séparés, C1-A en un message puis contrôle « C1-A CONFORME », rejeu refusé). Reste à établir sur le projet : envoi en un seul message par le connecteur, connecteur non limité à la lecture, rôle et droits. Sonde en lecture seule préparée : `D:\radiza-seance-2\sql\sonde-transaction-connecteur.sql` (`22abeccc…139f`), **soumise à autorisation**.

### 21.8 Sonde de transaction exécutée (2026-12-08)

Autorisation du propriétaire du 2026-12-08 : « J'autorise la sonde de transaction via execute_sql sur la base de production « Marché agricole » », avec ces consignes : texte exact du rapport seulement, aucune autre instruction, toutes les valeurs transmises, arrêt si un écart apparaît. Un seul appel `execute_sql`, texte exact présenté. **Aucune autre instruction en production.**

| Valeur | Attendu | Obtenu |
| :--- | :--- | :--- |
| `lock_timeout_vu` | 7357ms | **7357ms** |
| `aucune_ecriture` | true | true |
| `transaction_lecture_seule` | off | off |
| `role_courant` / `role_session` | postgres | postgres / postgres |
| `base` | postgres | postgres |
| `version_serveur` | 17.6 | 17.6 |
| `historique_lignes` | 14 | 14 |
| `copie_c1_presente` | false | false |
| `proprietaire_historique` | postgres | postgres |
| `peut_creer_dans_supabase_migrations` | true | true |
| `peut_ecrire_historique` | true | true |

Conclusion : un appel `execute_sql` envoie toutes ses instructions dans **une seule transaction** (même mécanisme que le SQL Editor ; une erreur annule tout l'appel) ; le connecteur n'est pas limité à la lecture ; il agit sous le rôle `postgres`, propriétaire de l'historique, comme le SQL Editor ; l'état de l'historique est toujours celui que C1-A exige. Résultat brut : `D:\radiza-seance-2\resultats\2026-12-08_sonde-transaction-connecteur.json`. C1-A n'est pas exécutée : nouvelle autorisation requise pour son exécution par `execute_sql`.

### 21.9 Comparateur local après C1-A (2026-12-08, aucune connexion)

Parade au risque de transcription d'un script réémis par l'agent dans `execute_sql` : `D:\radiza-seance-2\comparer-historique-C1-A.ps1` (`9eeab8a0…7150`) compare l'historique relu en lecture seule après C1-A aux valeurs lues **dans les octets du fichier C1-A** (empreinte `bf3b1c2c…0a34` vérifiée : 10 empreintes, 10 renumérotations, 15 inscriptions) et, pour les 4 lignes que C1-A ne touche pas, au relevé 12 scellé du jour. Banc `D:\radiza-mission-a\banc-comparer-C1-A.ps1` : 6 conformes sur 6 (conforme ; nom, auteur, texte renuméroté altérés ; ligne manquante ; ligne en trop, chacun avec l'écart exact attendu). Essai à blanc sur l'état actuel (14 lignes) : écart attendu, aucun sur les 4 lignes inchangées. Un premier essai du banc avait révélé deux défauts de l'outil (chaîne vide perdue par `powershell -File` ; tableau JSON non énuméré par PowerShell 5.1), corrigés avant l'essai retenu.

### 21.10 C1-A autorisée via execute_sql, non exécutée : préalables périmés (2026-12-09)

Message du propriétaire reçu le **2026-12-09 à 06:14 UTC** : « J'autorise C1-A via execute_sql ». **Rien n'a été exécuté** (ni C1-A, ni aucune lecture en production). Vérifications de l'agent : empreintes de C1-A (`bf3b1c2c…0a34`), du contrôle (`dd0a76f4…3f60`) et du comparateur (`9eeab8a0…7150`) conformes ; hors de la plage 23:45–00:20 UTC. Mais :

* **sauvegarde du jour** (dossier § 2.1, condition 3 ; règle de fraîcheur, ADR-088) : la sauvegarde `2026-12-08_164442Z` n'est plus du jour ;
* **relevé du jour** (condition 4) : le relevé `2026-12-08_191057Z` n'est plus du jour ; la tâche de clôture a tourné le 2026-12-09 à 00:05 UTC (données de campagnes possiblement modifiées) ;
* **R: non monté** : le comparateur de C1-A lit le relevé 12 scellé sur R:.

Arbitrage demandé au propriétaire : renouveler les préalables le 2026-12-09 (recommandé), ou dérogation écrite à la règle de fraîcheur.

### 21.11 Préalables renouvelés le 2026-12-09 (option A)

Réponse du propriétaire du 2026-12-09 : « Option A, R: est monté, autorisation C1-A maintenue ». Puis, après présentation des résultats : fiches « Validées telles quelles » ; les deux connexions de la comparaison sont ses tests Web du 2026-12-08 (comptes Société et Revendeur). Connexions authentifiées : A1, A2, A4 et C1 (`READ ONLY`) ; connecteur en lecture seulement jusqu'à C1-A (§ 21.12).

| Opération | Résultat | Preuve |
| :--- | :--- | :--- |
| Contrôles préalables (06:26 UTC) ; kit (85 fichiers, sceau `a135d538…`) et programmes PostgreSQL ; R: chiffré, sceaux du 2026-12-08 conformes ; empreintes des lanceurs | Conformes | `controles-prealables-s2.ps1` ; vérification du kit |
| A1 | Code 0 ; serveur 17.6, SSL ; périmètre identique au 2026-12-08 sauf l'heure | `R:\sauvegardes-radiza\verifications\console-A1-2026-12-09_072657.txt` ; `perimetre-2026-12-09_062727.json` |
| A2 + A3 | Code 0 ; sauvegarde `2026-12-09_063028Z` ; 67 tables, 919 lignes (auth 206, cron 34, public 465, realtime 98, storage 102, supabase_migrations 14, vault 0) | `console-A2-2026-12-09_073005.txt` |
| A4 | 18 fichiers sur 18 conformes, aucun en trop, 13 496 082 octets (mêmes nombres que le 2026-12-08) | `storage\rapport.json` |
| Fiches de configuration (D-S2-3) | Remplies par le connecteur en lecture (Security Advisor observé à 06:33:59 UTC : 1 erreur, 37 avertissements, 1 information, identique au 2026-12-08) ; contrôle des secrets code 0 (seul signalement, comme le 2026-12-08 : noms de fonctions et adresses de la documentation Supabase) ; validées telles quelles ; scellées | `configuration\SHA256SUMS.txt` `f241f689…da6f` |
| A3 après scellement | Code 0 (06:45 UTC) ; 1 091 entrées, 67 tables, 919 lignes | `base\verifications\verification-2026-12-09_064459.json` |
| C1 | Code 0 du premier coup : 17 JSON en lecture seule, non-divulgation 0, C2 0, mot de passe absent des fichiers et de l'historique | `releves\2026-12-09_064010Z`, `SHA256SUMS.txt` `4c3afac3…166e` (20 entrées conformes) |
| Comparaison au relevé du 2026-12-08 (`191057Z`) | Code 3 : seule la volumétrie diffère (3 lignes Auth) ; aucune différence de structure | `releves\comparaisons\2026-12-09_064010Z__contre__2026-12-08_191057Z` (scellé, 37 fichiers) |

Différences expliquées : `auth.sessions` 14 → 16, `auth.refresh_tokens` 20 → 22, `auth.mfa_amr_claims` 14 → 16, soit **deux connexions**, reconnues par le propriétaire (tests Web du 2026-12-08) ; empreinte d'`auth.users` changée à 17 lignes constantes ; `cron.job_run_details` 32 → 33 (exécution du 2026-12-09 à 00:05 UTC, réussie ; tâche inchangée). Inchangés : toutes les tables `public` (empreintes de la sauvegarde), et le contenu des relevés 12, 14 et 18 ; historique de **14 lignes**, mêmes versions.

### 21.12 C1-A exécutée par `execute_sql` (2026-12-09)

Autorisation : « J'autorise C1-A via execute_sql » (2026-12-09, 06:14 UTC), maintenue par la réponse « Option A […] autorisation C1-A maintenue ». Juste avant (06:45 UTC) : empreintes de C1-A (`bf3b1c2c…0a34`), du contrôle (`dd0a76f4…3f60`) et du comparateur (`9eeab8a0…7150`) conformes ; tous les préalables du § 21.11 conformes.

| Étape | Appel | Attendu | Obtenu |
| :---: | :--- | :--- | :--- |
| 1 | `list_migrations` (lecture) | 14 lignes, versions du relevé | 14 lignes, mêmes versions |
| 2 | `execute_sql` : texte entier de C1-A (140 lignes, commentaires compris), en un seul appel | `[]`, sans erreur | **`[]`, sans erreur** : préconditions et postconditions passées (le connecteur ne renvoie pas la notice) |
| 3 | `execute_sql` : texte entier de `controle-C1-A.sql` (lecture) | « C1-A CONFORME » 29 / 14 / 0 / 0 / 10 / 4 / 15 / 0 / false | **identique** |
| 4 | `execute_sql` : lecture de l'historique (version, nom, auteur, texte absent, empreinte md5) ; comparateur local contre les octets du fichier C1-A et le relevé 12 du jour | Code 0 | **Code 0** : « historique CONFORME au fichier C1-A (29 lignes, noms, auteurs, textes) » |
| Après | `get_advisors` (sécurité, lecture) | Aucune alerte nouvelle | Identique (1 erreur, 37 avertissements, 1 information), observé à 06:47:52 UTC |

État : historique de **29 lignes** ; copie `supabase_migrations.schema_migrations_avant_rapprochement_20261124` (14 lignes, fermée aux clients), conservée. Aucun objet applicatif ni aucune donnée métier touchés. Retour arrière non utilisé. Résultat brut : `D:\radiza-seance-2\resultats\2026-12-09_historique-apres-C1-A.json` (`36652c50…e391`) ; il contient l'adresse du compte auteur des lignes d'origine (donnée déjà présente dans l'historique) : à ne pas diffuser.

Écart à la procédure, décidé par le propriétaire (§ 21.7) : exécution par l'agent via `execute_sql` au lieu du copier-coller dans le SQL Editor. ADR à rédiger (amende le dossier § 0 et précise ADR-040). D-S2-4 : sans objet pour C1-A. Suite : fiche C1-B présentée, **C1-B non autorisée**.

### 21.13 Fiche C1-B préparée (2026-12-09, rien exécuté)

* Script : `supabase/operations/2026-11-24_c1_rapprochement_historique_B.sql` (`50e2d6bb…df10`, 51 lignes, CRLF, UTF-8 sans BOM). Inscrit 011, 012, 013, 020 et 025 (`statements` NULL, marqueur « rapprochement-2026-11-24 : remplacée, application non prouvée ») ; noms identiques aux fichiers de `supabase/migrations/`. Décision D-04 (A + B) : ADR-087.
* Préconditions dans le script : 29 lignes et copie présente, état constaté après C1-A (§ 21.12). Postcondition : 34 lignes, sinon tout est annulé.
* Contrôle après, nouveau, en lecture seule : `D:\radiza-seance-2\sql\controle-C1-B.sql` (`8edaa1ee…3c4d`) → « C1-B CONFORME » 34 / 14 / 0 / 0 / 0 / 10 / 4 / 15 / 5 / false. Comparateur local : `D:\radiza-seance-2\comparer-historique-C1-B.ps1` (`014739f5…26eb`) : les 29 lignes relues après C1-A (`36652c50…e391`) doivent être inchangées, et les 5 inscriptions sont lues dans les octets du fichier C1-B ; essai à blanc sur l'état actuel : code 3 attendu (5 inscriptions absentes).
* Banc `D:\radiza-mission-a\banc-controle-C1-B.ps1` (`2b2d1bb3…78de`) : **14 conformes sur 14** (contrôle : arrêt avant C1-A, écart après C1-A, CONFORME après C1-B, ligne non prouvée altérée et retour « B seule » annulés détectés, C1-B rejouée refusée ; comparateur : conforme, nom, auteur et texte altérés, ligne manquante, ligne en trop, C1-B absente) ; bilan `sorties-controle-c1b\00-bilan.txt` `bf5bc4de…c562`.
* Retour arrière (B seule, sur décision) : `DELETE FROM supabase_migrations.schema_migrations WHERE created_by = 'rapprochement-2026-11-24 : remplacée, application non prouvée';` (essayé sur le banc dans une transaction annulée : retour exact à l'état d'après C1-A).

### 21.14 C1-B exécutée par `execute_sql` (2026-12-09)

Autorisation du propriétaire du 2026-12-09 : « J'autorise C1-B via execute_sql sur la base de production « Marché agricole » ». Juste avant (07:13 UTC) : empreintes de C1-B (`50e2d6bb…df10`), du contrôle (`8edaa1ee…3c4d`), du comparateur (`014739f5…26eb`) et de l'historique relu après C1-A (`36652c50…e391`) conformes ; préalables du jour (§ 21.11) toujours valables.

| Étape | Appel | Attendu | Obtenu |
| :---: | :--- | :--- | :--- |
| 1 | `list_migrations` (lecture) | 29 lignes (état d'après C1-A) | 29 lignes, mêmes versions |
| 2 | `execute_sql` : texte entier de C1-B (51 lignes, commentaires compris), en un seul appel | `[]`, sans erreur | **`[]`, sans erreur** : précondition et postcondition passées |
| 3 | `execute_sql` : texte entier de `controle-C1-B.sql` (lecture) | « C1-B CONFORME » 34 / 14 / 0 / 0 / 0 / 10 / 4 / 15 / 5 / false | **identique** |
| 4 | `execute_sql` : lecture de l'historique ; comparateur local | Code 0 | **Code 0** : « historique CONFORME (34 lignes : les 29 lignes après C1-A inchangées, plus les 5 inscriptions du fichier C1-B) » |
| Après | `get_advisors` (sécurité, lecture) | Aucune alerte nouvelle | Identique (1 erreur, 37 avertissements, 1 information), observé à 07:14:35 UTC |

État : **historique de 34 lignes**, une par fichier de `supabase/migrations/` (C1 terminé : 14 → 29 → 34) ; copie de l'historique d'origine conservée (14 lignes, fermée aux clients). Aucun objet applicatif ni aucune donnée métier touchés. Résultat brut : `D:\radiza-seance-2\resultats\2026-12-09_historique-apres-C1-B.json` (`c3b52523…af25`, contient l'adresse du compte auteur des lignes d'origine : à ne pas diffuser). D-S2-4 : sans objet. Suite : fiche de la 034, **non autorisée**.

### 21.15 Fiche de la 034 préparée ; contradiction sur le marqueur d'historique (2026-12-09, aucune écriture)

* Fichiers vérifiés : `supabase/pending/20261118000034_revoke_anon_select_campaign_depots.sql` (`1add1a6c…cb0a`, une seule instruction : `REVOKE SELECT ON public.campaign_depots FROM anon;`) ; test `supabase/tests/campaign_depots_anon_test.sql` (`4b26e16a…45ee`, `BEGIN … ROLLBACK`) ; ligne d'historique `historique-034.sql` (`b4f27864…337c`) ; retours `retour-historique-034.sql` (`d1a36875…667c`) et `retour-034.sql` (`11b36dc3…4709`).
* **Contradiction** : les six fichiers d'historique et de retrait de la séance 2 (034, 037, 035) écrivent le marqueur « seance-2 : appliquée dans le SQL Editor et contrôlée » (recommandation de D-S2-1, antérieure au mode `execute_sql`). Avec l'exécution par l'agent, ce marqueur serait inexact. Variante préparée sans toucher aux fichiers d'origine : `D:\radiza-seance-2\sql-marqueur-execute-sql\` (marqueur « seance-2 : appliquée par execute_sql et contrôlée », commentaire d'en-tête ajusté ; `historique-034.sql` `38501bba…baea0`, `retour-historique-034.sql` `4b1b8fd6…19ca0`, `historique-037.sql` `68b0ba8c…40eb`, `retour-historique-037.sql` `2ac8f2eb…c379`, `historique-035.sql` `05cf85cd…27b3`, `retour-historique-035.sql` `ba0840c4…996b` ; autres fichiers identiques). Répétition complète de la séance 2 avec la variante (`D:\radiza-mission-a\banc-seance-2-marqueur.ps1` `0daf34e8…4d38`, copie du banc d'origine dont seuls changent les dossiers et le port) : **35 conformes sur 35** ; bilan `sorties-seance-2-marqueur\00-bilan.txt` `881f08ae…271f`. Choix soumis au propriétaire.
* Contrôle D-S2-2 « avant » (07:18 UTC, clé publique `anon`, sans session, en-têtes seulement) : HTTP 200, `Content-Range: 0-0/1` : un visiteur lit aujourd'hui 1 dépôt (campagne active). Résultat : `D:\radiza-seance-2\resultats\2026-12-09_api-anon-depots-avant-034.json` (`0976aa8f…61a1`). Le cas D5 du test portera donc sur des données réelles (non « ignoré »).

### 21.16 034 appliquée par `execute_sql` (2026-12-09) ; ligne d'historique en attente du contrôle Web

Message du propriétaire du 2026-12-09 : « Je choisis la mention corrigée : « seance-2 : appliquée par execute_sql et contrôlée ». J'autorise la migration 034 via execute_sql sur la base de production « Marché agricole » ». Juste avant (07:22 UTC) : empreintes de la 034, du test et des fichiers d'historique de la variante corrigée conformes.

| Étape | Appel | Attendu | Obtenu |
| :---: | :--- | :--- | :--- |
| 1 | R1 avant (deux lectures) | `anon` SELECT | `anon` SELECT sur la table et ses 10 colonnes ; `authenticated` SELECT, INSERT, UPDATE, DELETE |
| 2 | `execute_sql` : texte entier de la 034 | `[]` | **`[]`, sans erreur** (07:22 UTC) |
| 3 | R1 après (deux lectures) | Aucun droit pour `anon` ; `authenticated` conservé | **Conforme** : `anon` absent des deux résultats ; `authenticated`, `postgres` et `service_role` inchangés |
| 4 | `execute_sql` : texte entier de `campaign_depots_anon_test.sql` (`BEGIN … ROLLBACK`) | Aucune erreur | **`[]`, sans erreur** : D1 à D5 passés (chaque échec lève une erreur ; les notices ne sont pas renvoyées par le connecteur) ; D5 sur données réelles |
| 5 | API publique sans session (D-S2-2) | Refus | **HTTP 401, code 42501** « permission denied for table campaign_depots », avec l'ancienne clé `anon` et avec la clé publiable ; témoin : lecture publique de `campaigns` toujours HTTP 200 |

Résultats : `D:\radiza-seance-2\resultats\2026-12-09_034-controles.json` (`571ac3df…fde1`).

**Finalisation.** Message du propriétaire du 2026-12-09 : tests faits sur le Web déployé, « tout fonctionne correctement » : page publique des campagnes normale ; avec le compte Revendeur, dépôts visibles et sélectionnables dans le parcours de commande ; aucun problème fonctionnel ; « J'autorise donc la finalisation de la 034 ».

| Étape | Appel | Attendu | Obtenu |
| :---: | :--- | :--- | :--- |
| 6 | Contrôle visuel du Web déployé (propriétaire) | Pages normales, dépôts visibles pour le revendeur connecté | **Conforme** (message ci-dessus) |
| 7 | `execute_sql` : texte entier de `sql-marqueur-execute-sql\historique-034.sql` (`38501bba…baea0`) | « Historique : 35 lignes » | **« Historique : 35 lignes »** |
| 8 | `list_migrations` ; lecture de la ligne 034 ; `get_advisors` | 35 lignes ; marqueur corrigé ; aucune alerte nouvelle | 35 lignes, la dernière `20261118000034` `revoke_anon_select_campaign_depots`, `created_by` « seance-2 : appliquée par execute_sql et contrôlée », texte absent ; Security Advisor identique (1 / 37 / 1, observé à 07:47:44 UTC) |
| 9 | D-S2-4 : déplacement local, sans Git | Fichier dans `supabase/migrations/`, même nom, même empreinte | **Fait** (07:47 UTC) : `supabase/migrations/20261118000034_revoke_anon_select_campaign_depots.sql` (`1add1a6c…cb0a`) ; 35 fichiers dans `supabase/migrations/` pour 35 lignes d'historique |

**034 terminée.** Les visiteurs ne lisent plus les dépôts (nom, commune, quartier, adresse, repère) ; les utilisateurs connectés gardent l'accès prévu. Suite : fiche de la 037, **non autorisée**.

### 21.17 Fiche de la 037 préparée (2026-12-09, rien exécuté)

Fichiers vérifiés : `supabase/pending/20261124000037_drop_stale_products_select_active.sql` (`338f253d…b431`, une instruction : `DROP POLICY IF EXISTS "products_select_active" ON public.products;`) ; ligne d'historique `sql-marqueur-execute-sql\historique-037.sql` (`68b0ba8c…40eb`, refuse si la politique existe encore, si la 037 est déjà inscrite ou si l'historique n'a pas 35 lignes) ; retrait `retour-historique-037.sql` (`2ac8f2eb…c379`). Relevé 01 du jour : `products` a 4 politiques (`products_admin_manage`, `products_company_insert_custom`, `products_company_update_custom`, `products_select_policy`), **`products_select_active` absente** : effet nul en production, la 037 aligne le dépôt. Pas de contrôle Web nécessaire.

### 21.18 037 autorisée ; exécution refusée par la plateforme, arrêt (2026-12-09)

Autorisation du propriétaire du 2026-12-09 (message collé) : 037 via `execute_sql`, périmètre en sept points (lectures préalables, script exact en un appel, lectures après, ligne d'historique avec la mention corrigée, 36 lignes et Security Advisor, comparaison, déplacement du fichier) ; « Arrête-toi immédiatement au moindre écart ou à la moindre erreur » ; aucun retour arrière, aucune autre migration, aucune autre modification. Il confirme que l'ordre 037 avant 035 est volontaire.

| Étape | Résultat |
| :---: | :--- |
| Avant (07:58 UTC) | Empreintes de la 037 (`338f253d…b431`) et de `historique-037.sql` corrigé (`68b0ba8c…40eb`) conformes ; fichier absent de `supabase/migrations/` |
| 1 | Lectures préalables : `products_select_active` : 0 ; `products` : 4 politiques (`products_admin_manage` ALL, `products_company_insert_custom` INSERT, `products_company_update_custom` UPDATE, `products_select_policy` SELECT) : conformes |
| 2 | Appel `execute_sql` avec le texte exact de la 037 : **réponse « SQL execution was declined. » (statut `declined`)** : l'instruction n'a pas été exécutée. Cause probable : la confirmation que le connecteur demande pour une instruction destructive (`DROP`) n'a pas été donnée (refus dans la fenêtre de confirmation ou refus automatique) ; non établie |
| Suite | **Arrêt immédiat** sur consigne : aucun nouvel essai, aucune lecture, aucune ligne d'historique, fichier non déplacé. État inchangé : historique de 35 lignes ; politique toujours absente (effet de la 037 nul de toute façon) |

Décision demandée au propriétaire : nouvel essai par `execute_sql` en acceptant la confirmation du connecteur, ou exécution par le propriétaire dans le SQL Editor (puis ligne d'historique), ou report.

Réponse du propriétaire : « option A ». Second envoi du même texte exact (vers 08:00 UTC) : **erreur de transport « Error 502: Bad gateway »** renvoyée par le relais du connecteur (`mcp-proxy.anthropic.com`, Cloudflare, horodatage 2026-12-09T08:00:56Z, « retryable », attente conseillée d'au moins 60 s). Il est impossible de savoir si l'instruction a atteint la base. Sans conséquence dans les deux cas : `DROP POLICY IF EXISTS` sur une politique absente ne change rien et peut être rejoué. **Arrêt immédiat** sur consigne : aucun nouvel essai, aucune lecture, aucune ligne d'historique, fichier non déplacé.

Accord du propriétaire (« oui ») pour renvoyer la 037 et reprendre le déroulé. Troisième envoi du même texte exact (vers 08:05 UTC) : **de nouveau « SQL execution was declined. »** alors que le propriétaire devait accepter la confirmation. Conclusion probable : la confirmation que le connecteur exige pour une instruction destructive n'atteint pas le propriétaire dans ce client (refus automatique) ; `execute_sql` ne peut donc pas passer un `DROP` ici. Arrêt : aucune lecture, aucune ligne d'historique, fichier non déplacé ; historique de 35 lignes. La 035 (création de table, `UPDATE`, déclencheur, contrainte) risque le même refus.

Décision du propriétaire : « option b » : il exécute lui-même la 037 dans le SQL Editor (fichier entier, un seul bloc) ; l'agent fait ensuite, par `execute_sql`, les lectures après, la ligne d'historique avec la mention **d'origine** « seance-2 : appliquée dans le SQL Editor et contrôlée » (`D:\radiza-seance-2\sql\historique-037.sql`, `584442a1…4d24`, répété sur banc le 2026-12-07), les relectures et le déplacement du fichier.

### 21.19 037 appliquée dans le SQL Editor par le propriétaire, finalisée par l'agent (2026-12-09)

Message du propriétaire (collé) : « La migration 037 a été exécutée manuellement par moi-même dans le SQL Editor de Supabase, sur le projet Marché agricole. Requête exécutée : `DROP POLICY IF EXISTS "products_select_active" ON public.products;` Résultat Supabase : Success. No rows returned. »

| Étape | Appel | Attendu | Obtenu |
| :---: | :--- | :--- | :--- |
| 037 | SQL Editor (propriétaire) | Succès | « Success. No rows returned » |
| 1 | Lectures après (deux) | 0 ; 4 politiques identiques | **0** ; `products_admin_manage` ALL, `products_company_insert_custom` INSERT, `products_company_update_custom` UPDATE, `products_select_policy` SELECT : **identiques** à la lecture d'avant (07:58) |
| 2 | `execute_sql` : texte entier de `sql\historique-037.sql` (`584442a1…4d24`, mention d'origine) | « Historique : 36 lignes » | **« Historique : 36 lignes »** |
| 3 | `list_migrations` ; lecture des lignes 034 et 037 ; `get_advisors` | 36 lignes ; mentions exactes ; aucune alerte nouvelle | 36 lignes, la dernière `20261124000037` `drop_stale_products_select_active`, « seance-2 : appliquée dans le SQL Editor et contrôlée », texte absent ; 034 : « seance-2 : appliquée par execute_sql et contrôlée » ; Security Advisor identique (1 / 37 / 1, observé à 08:18:50 UTC) |
| 4 | D-S2-4 : déplacement local, sans Git | Même nom, même empreinte | **Fait** (08:19 UTC) : `supabase/migrations/20261124000037_drop_stale_products_select_active.sql` (`338f253d…b431`) ; 36 fichiers pour 36 lignes |

**037 terminée.** Effet nul en production, comme prévu (politique déjà absente) ; le dépôt est aligné. Les deux mentions d'historique de la séance reflètent le mode réel d'application de chaque migration. Suite : fiche de la 035, **non autorisée**.

### 21.20 Fiche de la 035 préparée (2026-12-09, rien exécuté en base)

* Empreintes vérifiées (08:21 UTC) : 035 `bc294c4b…cc9c` (207 lignes, aucune instruction `DROP`) ; retour arrière `5db963ed…b1d6` (contient des `DROP`) ; test `70188215…2cca` ; `sql\historique-035.sql` `1901c1dd…3363` et `sql\retour-historique-035.sql` `30df6b7e…928f` (mention SQL Editor) ; `sql-marqueur-execute-sql\historique-035.sql` `05cf85cd…27b3` et `retour-historique-035.sql` `ba0840c4…996b` (mention `execute_sql`). Données du relevé du jour : `company_products` 12 lignes, 0 note.
* Contrôle D-S2-2 « avant » (08:23 UTC, clé publique `anon`, sans session) : `company_products` 200, `0-11/12` (un visiteur lit les 12 lignes, colonne `notes` comprise) ; filtre `notes=not.is.null` : `*/0` ; `company_product_private_notes` : 404 `PGRST205` (table absente). Résultat : `D:\radiza-seance-2\resultats\2026-12-09_api-anon-notes-avant-035.json` (`738318a6…5e6a`).
* Nouvelles requêtes en lecture seule : `sql\lecture-avant-035.sql` (`19d76de8…2661`, verdict « PRÊT POUR LA 035 » : préconditions du script, objets de la 035 absents, fonctions et déclencheur utilisés présents, rôle d'exécution = propriétaire de la table, couples produit-membre pour le test T3) ; `sql\controle-035.sql` (`e57f5617…449c`, verdict « 035 CONFORME »).
* **Précision sur la requête R1 de l'en-tête** : `information_schema.role_table_grants` ne montre que les droits de table. Après la 035, `authenticated` y apparaît avec **SELECT et DELETE seulement** ; ses droits INSERT et UPDATE, accordés sur 3 colonnes, se lisent dans `information_schema.column_privileges`. `postgres` et `service_role` gardent tous leurs droits (privilèges par défaut ; `service_role` reste réservé au serveur). Ce n'est pas un écart ; `controle-035.sql` lit les deux niveaux.
* Banc local (aucune connexion) `D:\radiza-mission-a\banc-controle-035.ps1` (`26fef7a4…bbaf`), base `prod_imitee` reconstruite depuis les 36 fichiers de `supabase/migrations/` : lecture avant « PRÊT POUR LA 035 », 035 code 0 (1 note de banc transférée), contrôle « 035 CONFORME », R1 littérale comme décrit ci-dessus, test « ✅ TOUS LES TESTS DE LA MIGRATION 035 SONT PASSÉS », contrôle inchangé après le test : **7 conformes, 0 écart** (46 s), banc détruit. Bilan `sorties-controle-035\00-bilan.txt` (`a892cde8…2620`).
* Mode d'exécution à choisir par le propriétaire : `execute_sql` (la 035 ne contient aucun `DROP`, mais le classement du connecteur n'est pas connu) ou SQL Editor. Un refus du connecteur arrête l'opération.

### 21.21 Questions du propriétaire sur la 035 : réponses et test d'accès ajouté (2026-12-09, rien exécuté en base)

Le propriétaire a demandé trois précisions avant d'autoriser la 035 : atomicité de l'appel et effet de `SET LOCAL lock_timeout` ; caractère temporaire des deux effets sur le Web déployé ; tests explicites des accès (membre, autre société, administration selon D-05). Consigne : aucune opération sur la base de production.

* **Atomicité.** La 035 ne contient aucune commande de transaction (les `BEGIN … END` trouvés délimitent des blocs PL/pgSQL). Le banc l'exécute en une seule transaction (`psql --single-transaction`) sans erreur : aucune instruction ne refuse de s'exécuter dans une transaction. La sonde du 2026-12-08 a montré qu'un appel `execute_sql` tient en une seule transaction (valeur `SET LOCAL` vue par l'instruction suivante). Ce qui reste déduit et non observé en production : l'annulation d'un appel qui échoue. Garde-fou prévu : en cas d'erreur, relire `lecture-avant-035.sql` (verdict « PRÊT POUR LA 035 » attendu, donc rien de conservé).
* **Web.** Dans W1 (code local, non déployé), les notes sont lues dans la table privée (`getCompanyProducts`, `src/lib/queries/products.ts`) et enregistrées par `saveCompanyProductPrivateNote` (`src/lib/actions/products.ts`) : une note vide supprime la note. W1 n'écrit jamais la colonne héritée. Les deux effets cessent au déploiement de W1 (séance 3, autorisation séparée ; build de production pas encore réussi sur le poste).
* **D-05, preuve de structure.** La seule politique de la table privée appelle `is_company_member`. Dans le relevé du jour, le corps de cette fonction en production a la même empreinte que dans le dépôt (`346ff2ed…1335`, normalisation du kit) : il ne vérifie que l'appartenance (`company_members`), sans clause d'administration. Aucun code de l'application n'utilise `service_role`.
* **Test d'accès ajouté** : `supabase/tests/company_product_private_notes_035_access_test.sql` (`eaf867f7…8d1f`, CRLF, `BEGIN … ROLLBACK`, comptes réels seulement, aucune création). A1 membre (écrit, lit, modifie, supprime ; note intacte après les tentatives des autres) ; A2 membre d'une autre société ; A3 revendeur ; A4 administrateur non membre (voit le produit, pas la note, aucune écriture) ; A5 visiteur. Un compte manquant lève « NON EXÉCUTABLE » : un résultat sans erreur prouve que tout a été exécuté. Seul un refus de la RLS compte pour une insertion (une erreur de doublon voudrait dire que la RLS a laissé passer) : correction faite après une brèche d'écriture que la première version ne détectait pas.
* `sql\lecture-avant-035.sql` complétée (`6594a75d…7d1c`) : colonne `test_acces` (« EXÉCUTABLE » si produit avec membre, au moins 2 sociétés avec membre, un revendeur sans société, un administrateur).
* Banc local `D:\radiza-mission-a\banc-acces-035.ps1` (`0f3b8120…32eb`), seconde société d'essai `seance-2\donnees-banc-acces.sql` (`f08160ee…ac92`) : **36 conformes, 0 écart** (48 s), dont 8 brèches volontaires, chacune détectée au bon contrôle (lecture par l'administration, par tout connecté, par un revendeur ; politique complète de l'administration ; écriture par l'administration, par tout connecté ; `SELECT` donné à `anon` ; membre d'une autre société absent). Bilan `sorties-acces-035\00-bilan.txt` (`2df06f98…6650`).
* Observation mineure, non bloquante : un membre d'une autre société qui connaît l'identifiant d'un produit peut déduire qu'une note existe, sans en lire le contenu, en tentant une insertion au nom de sa propre société (erreur de doublon si la note existe, de clé étrangère sinon). Aucune note aujourd'hui.

### 21.22 035 autorisée, non exécutée : préalables périmés et fenêtre interdite (2026-12-09, 23:57 UTC)

Message du propriétaire : « Ton rapport répond à mes trois questions. Je suis favorable à l'application de la migration 035 via execute_sql. tu peut commrncer ». Reçu à **23:57 UTC** le 2026-12-09, après l'heure limite des préalables du jour (23:45 UTC) et dans la fenêtre interdite (23:45–00:20 UTC). **Rien n'a été exécuté** : aucun appel au connecteur. Règle appliquée : une autorisation reste soumise aux préalables du jour même (précédent : § 21.10).

Pour reprendre le 2026-12-10, après 00:20 UTC : sauvegarde du jour (A1 à A4, fiches, scellement, A3), relevé du jour et comparaison au relevé du 2026-12-09, puis confirmation par le propriétaire que l'autorisation de la 035 est maintenue. Fichiers prêts et inchangés : 035 `bc294c4b…cc9c`, `lecture-avant-035.sql` `6594a75d…7d1c`, `controle-035.sql` `e57f5617…449c`, test `70188215…2cca`, test d'accès `eaf867f7…8d1f`. Historique attendu au départ : 36 lignes. Le contrôle public « avant » du 2026-12-09 (§ 21.20) sera refait.

### 21.23 Préalables renouvelés le 2026-12-10 (option A)

Réponse du propriétaire : « Option A, R: est monté. Tu peux commencer ». Début à 00:20:39 UTC (attente de la fin de la plage interdite). Connexions authentifiées : A1, A2 et C1 (`READ ONLY`), mot de passe tapé par le propriétaire dans les fenêtres ; connecteur en lecture seulement (fiches).

| Opération | Résultat | Preuve |
| :--- | :--- | :--- |
| Contrôles préalables (00:21 UTC) | Code 0 : hors plage, C: 6,6 Go, copies du conteneur conformes, 31 empreintes (dont la 035, ses tests et les deux requêtes), certificat, paramètres, réseau, journalisation. Première version du script arrêtée sur le chemin de la 034, déplacée le 2026-12-09 (D-S2-4) : version du jour `controles-prealables-s2-j3.ps1` | Dossier temporaire de la session |
| Kit, programmes, R: | Kit conforme (85 fichiers, `a135d538…`), 1 564 programmes ; R: chiffré ; sceaux des 2026-12-02, 12-07 et 12-09 conformes (base `55058f0f…`, storage `6311b95d…`, configuration `f241f689…`, relevé `4c3afac3…`, comparaison `6f7ce371…`) ; lanceurs A1, A2, C1 et comparateur conformes | `controle-R-s2.ps1` code 0 |
| A1 | Code 0 ; serveur 17.6, SSL ; périmètre identique au 2026-12-09 sauf `supabase_migrations` (2 tables : copie de C1-A) et taille (+57 Ko) | `verifications\console-A1-2026-12-10_012152.txt` ; `perimetre-2026-12-10_002229.json` |
| A2 + A3 | Code 0 ; sauvegarde `2026-12-10_002438Z` ; 68 tables, 951 lignes (auth 196, cron 35, public 470, realtime 98, storage 102, supabase_migrations 50, vault 0) | `console-A2-2026-12-10_012406.txt` |
| Comparaison des tables avec la sauvegarde du 2026-12-09 | 57 tables identiques (nombre et empreinte) ; `auth.sessions` 16 → 13, `refresh_tokens` 22 → 18, `mfa_amr_claims` 16 → 13, `auth.users` modifiée ; `cron.job_run_details` 33 → 34 (00:05 UTC) ; `campaigns` 16 → 17, `campaign_destinations` 18 → 19, `campaign_delivery_zones` 20 → 21, `campaign_depots` 18 → 20 ; historique 14 → 36 et copie de C1-A (14) ; `company_products` inchangée | Propriétaire : « Oui, c'est moi » (campagne et connexions de ses comptes de test existants) |
| A4 | 18 fichiers sur 18 conformes, 13 496 082 octets | `storage\rapport.json` |
| Fiches (D-S2-3) | Connecteur en lecture (`get_project`, `get_organization`, `get_publishable_keys`, `list_edge_functions`, `list_extensions`, `get_advisors` observé à 00:28:39 UTC : 1 / 37 / 1, identique) ; contrôle des secrets code 0 (longues suites : noms de fonctions et adresses de documentation) ; « Validées telles quelles » ; scellées | `configuration\SHA256SUMS.txt` `6078d065…247f` |
| A3 après scellement | Code 0 (00:30 UTC) | `base\verifications\verification-2026-12-10_003018.json` ; base `c4a2dae1…549d`, storage `a3d25d67…4cfd` |
| C1 | C1 code 0 (17 JSON), non-divulgation 0, mot de passe absent des fichiers et de l'historique ; **C2 code 1**, donc code final 1 | `releves\2026-12-10_003112Z`, `SHA256SUMS.txt` `1d9570d5…bc02` |
| Comparaison au relevé du 2026-12-09 (`064010Z`) | Code 3. Aucune différence sur les politiques, fonctions, déclencheurs, contraintes, colonnes, index, vues, Storage. Droits : `anon` sans SELECT sur `campaign_depots` (034) ; copie de C1-A réservée à `postgres`. Historique : 34 lignes d'après C1-B identiques (version, nom, empreinte) + 034 et 037 sans texte ; copie présente. Volumes : voir la ligne de comparaison des tables | `releves\comparaisons\2026-12-10_003112Z__contre__2026-12-09_064010Z` (37 fichiers) `c8d85674…ead2` |

**C2 (code 1) : cause établie, sans lien avec la production.** `C2-comparer.ps1` refuse de comparer quand les migrations du dépôt diffèrent de celles de sa référence (`C-releve\reference\depot-2026-12-01`, 34 migrations) ; le dépôt en compte 36 depuis le déplacement de la 034 et de la 037 (D-S2-4), seules différences constatées. Aucun dossier de comparaison n'a été écrit dans le relevé. La référence fait partie du kit scellé (85 fichiers) : la reconstruire (`reconstruire-reference.ps1`) ajouterait un dossier au kit et romprait son sceau, vérifié par le comparateur de la séance. Non fait ; décision du propriétaire demandée (proposition : C2 sans objet pour cette séance ; référence et sceau du kit à reprendre après la séance, sur décision).

**Exception C2 accordée par le propriétaire (2026-12-10)** : « J'accepte de considérer C2 comme sans objet pour cette séance, compte tenu de l'explication fournie. » Précisions consignées à sa demande :

* C2 s'est arrêté **avant la comparaison** : aucune comparaison du relevé du jour à la base reconstruite n'a eu lieu ;
* la référence de C2 contient **34 migrations**, le dépôt en contient désormais **36** ;
* cet écart provient du **déplacement volontaire** des migrations 034 et 037 vers `supabase/migrations/` (D-S2-4, 2026-12-09) ;
* C2 n'est donc **ni conforme ni validé** pour cette séance ;
* la **reconstruction de la référence et son nouveau scellement** (avec celui du kit) seront traités **séparément, après la séance et sur décision explicite** du propriétaire.

### 21.24 035 appliquée par `execute_sql`, contrôlée, puis finalisée après la recette Web (2026-12-10)

Message du propriétaire (2026-12-10, avec l'exception C2 du § 21.23) : maintien de l'autorisation d'appliquer la 035 par `execute_sql`, **étapes 1 à 9 exclusivement** (fichier exact `bc294c4b…cc9c` en un seul appel ; contrôles après migration ; test fonctionnel ; tests d'accès A1 à A5 ; nouveau contrôle ; accès public ; Security Advisor), à poursuivre seulement si les lectures préalables sont conformes, notamment l'absence de contrainte unique `(id, company_id)`. Conditions : aucun compte créé ; aucun autre script ni migration ; arrêt immédiat en cas d'écart ou d'erreur ; **aucune inscription dans `schema_migrations`** ; aucun déplacement ni modification de fichier ; aucun déploiement. Après les neuf étapes : rapport, arrêt ; recette du Web par le propriétaire avant toute autorisation de finalisation.

| Étape | Appel | Attendu | Obtenu |
| :---: | :--- | :--- | :--- |
| 1 | `list_migrations` | 36 lignes, la dernière 037 | **Conforme** : 36 lignes, la dernière `20261124000037` |
| 2 | `execute_sql` : `sql\lecture-avant-035.sql` (`6594a75d…7d1c`) | « PRÊT POUR LA 035 », `test_acces` « EXÉCUTABLE » | **Conforme** (00:42:19 UTC) : `postgres` propriétaire de `company_products` ; 12 lignes, 0 note ; seul déclencheur `trg_company_products_updated_at` ; aucun objet de la 035 ; 12 couples produit-membre, 6 sociétés avec membre, 7 revendeurs sans société, 1 administrateur. Contrainte unique `(id, company_id)` : aucune dans le relevé du jour (`id` seul est la clé primaire ; aucun objet `company_products_id_company_id_key`) |
| Avant 3 | Empreinte du fichier (00:42:31 UTC) | `bc294c4b…cc9c` | **Conforme** |
| 3 | `execute_sql` : texte entier de la 035, un seul appel | `[]` | **`[]`, sans erreur** (vers 00:43 UTC) |
| 4 | `execute_sql` : `sql\controle-035.sql` (`e57f5617…449c`) | « 035 CONFORME » | **« 035 CONFORME »** : 12 lignes, 0 note héritée, 0 note privée ; RLS active ; `anon` : aucun droit (table et colonnes) ; `authenticated` : DELETE et SELECT sur la table, INSERT et UPDATE sur `company_id`, `company_product_id`, `notes` ; une politique `company_product_private_notes_member` ALL `authenticated` ; déclencheurs de détournement et `updated_at` actifs ; contrainte de vacuité validée ; clé composite présente ; fonction de détournement non exécutable par un client |
| 5 | `execute_sql` : `company_product_private_notes_035_test.sql` (`70188215…2cca`, `BEGIN … ROLLBACK`) | `[]` | **`[]`, sans erreur** |
| 6 | `execute_sql` : `company_product_private_notes_035_access_test.sql` (`eaf867f7…8d1f`) | `[]` | **Refusé par le connecteur** (« SQL execution was declined ») : script non exécuté ; arrêt immédiat, pas de nouvel essai. Cause probable : les `DELETE` du test, classés destructifs comme le `DROP` de la 037 (§ 21.18), malgré `BEGIN … ROLLBACK` ; la 035 et le test 035, sans `DROP` ni `DELETE`, sont passés |
| 6 (repli) | SQL Editor, par le propriétaire : fichier complet, terminé par `ROLLBACK;` | Succès, aucune erreur « ÉCHEC » ni « NON EXÉCUTABLE » | **« Success. No rows returned »** (déclaration du propriétaire) : A0 à A5 exécutés sur des comptes réels et réussis (membre ; autre société ; revendeur ; administrateur non membre, D-05 ; visiteur) |
| 7 | `execute_sql` : `sql\controle-035.sql` (01:05 UTC) | « 035 CONFORME », 0 note privée | **Identique à l'étape 4** ; 0 note privée : le `ROLLBACK` du test d'accès n'a rien laissé |
| 8 | API publique, ancienne clé `anon`, sans session (D-S2-2, 01:05:20 UTC) | Table privée refusée ; `*/0` ; `0-11/12` | **Conforme** : catalogue 200 `0-11/12` ; `notes=not.is.null` 200 `*/0` ; `company_product_private_notes` **401, code 42501** « permission denied for table company_product_private_notes » (avant la 035 : 404 `PGRST205`, table absente) |
| 9 | `get_advisors` (sécurité, 01:05:27 UTC) | Aucune alerte nouvelle | **Identique** : 1 / 37 / 1, mêmes objets que la fiche 17 de la sauvegarde `2026-12-10_002438Z` (00:28:39 UTC), comparés par code (8 fonctions `anon`, 28 `authenticated`, même erreur, même information, même avertissement Auth) ; la fonction de détournement n'y figure pas |
| Lecture finale | `list_migrations` (01:06 UTC) | Aucune inscription | **36 lignes**, la dernière 037 |

Résultats : `D:\radiza-seance-2\resultats\2026-12-10_035-lecture-avant.json` (`1a4c8af8…d13f`), `2026-12-10_api-anon-notes-avant-035.json` (`945bcb13…601d`), `2026-12-10_035-controles.json` (`0902fe12…a684`), `2026-12-10_api-anon-notes-apres-035.json` (`0d0fdc78…f772`).

**État.** La 035 est en place en production : les notes internes ne sont plus lisibles hors de la société (S-01 corrigé côté base) ; l'administration n'y a aucun accès (D-05). Non fait, hors autorisation : ligne d'historique (36 lignes), déplacement du fichier (toujours dans `supabase/pending/`), déploiement ; retour arrière non utilisé. Sur le Web déployé (avant W1), comme prévu au § 21.21 et au § 20 : les notes s'affichent vides, et une note saisie est détournée vers la table privée sans être réaffichée ; ces deux effets cessent au déploiement de W1 (séance 3).

**Limite du connecteur, précisée.** `execute_sql` refuse aussi un script qui contient `DELETE`, même dans une transaction annulée. Les scripts de test qui suppriment des lignes passent donc par le SQL Editor (propriétaire), comme la 037.

**Finalisation, sur autorisation séparée après la recette Web du propriétaire** : `execute_sql` avec `sql-marqueur-execute-sql\historique-035.sql` (`05cf85cd…27b3`, mention « seance-2 : appliquée par execute_sql et contrôlée », conforme au mode réel ; refuse si l'historique n'a pas 36 lignes, si la 035 est déjà inscrite ou si la table privée est absente : préconditions vraies à 01:06 UTC) ; relecture (37 lignes) et Security Advisor ; déplacement local du fichier dans `supabase/migrations/` (D-S2-4).

**Finalisation.** Message du propriétaire du 2026-12-10 : recette fonctionnelle du Web terminée avec les comptes de test, « tout fonctionne correctement » ; validation de la recette et autorisation de finaliser la 035, limitée à cinq opérations (inscription avec la mention exacte ; vérification 36 → 37 ; Security Advisor comparé ; déplacement sans renommage ni modification ; cohérence fichiers / historique).

| Opération | Appel | Attendu | Obtenu |
| :---: | :--- | :--- | :--- |
| Avant | Empreintes (01:18:27 UTC) | Script et migration inchangés | `historique-035.sql` `05cf85cd…27b3` ; 035 `bc294c4b…cc9c` |
| 1 | `execute_sql` : texte entier de `sql-marqueur-execute-sql\historique-035.sql` | « Historique : 37 lignes » | **« Historique : 37 lignes »** (01:18 UTC) |
| 2 | `list_migrations` ; lecture des lignes 034, 035 et 037 | 37 entrées ; mention exacte | **37 entrées, 37 versions distinctes** ; `20261124000035` `private_company_product_notes`, « seance-2 : appliquée par execute_sql et contrôlée », texte absent ; 034 et 037 inchangées |
| 3 | `get_advisors` (sécurité, 01:18:50 UTC) | Aucune alerte nouvelle | **Identique** : 1 / 37 / 1, mêmes objets que l'étape 9 et que la fiche 17 de `2026-12-10_002438Z` (comparaison par code) |
| 4 | Déplacement local, sans Git (01:19:09 UTC) | Même nom, même empreinte | **Fait** : `supabase/migrations/20261124000035_private_company_product_notes.sql`, `bc294c4b…cc9c` avant et après, 11 333 octets ; plus rien dans `pending/` sous ce nom. Restent hors autorisation : le retour arrière (`pending/…035….rollback.sql`, `5db963ed…b1d6`) et les deux tests (`supabase/tests/`) |
| 5 | Fichiers de `supabase/migrations/` contre l'historique | Mêmes versions et noms | **Cohérent** : 37 fichiers, 37 lignes, même liste (version + nom) des deux côtés, aucun écart |

Résultats : `D:\radiza-seance-2\resultats\2026-12-10_035-finalisation.json` (`98a18457…19bf`).

**035 terminée. Séance 2 terminée** : C1-A, C1-B, 034, 037 et 035 appliquées, contrôlées et inscrites ; historique de 37 lignes pour 37 fichiers. Restent, chacun sur décision : journal et copie du conteneur sur D: ; rapport de séance et ADR (mode `execute_sql`, limite `DROP` / `DELETE`, exception C2) ; documents centralisés ; reconstruction de la référence de C2 et nouveau sceau du kit ; proposition de G1.

## 22. Clôture de la séance 2, proposition de G1, préparation de la séance 3 et du mobile (2026-12-10)

Message du propriétaire du 2026-12-10 : séance 2 considérée comme terminée ; dans l'ordre : journal et copie sur D:, rapport et ADR, documents centralisés, C2 sans aucune exécution, G1 et séance 3 préparées sans déploiement, mobile en parallèle sans production. Interdits rappelés : reconstruction de C2, toute écriture ou SQL de modification en production, déploiement, Git, suppression.

### 22.0 Réalisé

| Tâche | Résultat | Preuve |
| :--- | :--- | :--- |
| Sauvegarde du 2026-12-10 | A3 relancé (sans connexion) : code 0, 68 tables, 951 lignes, archive lue en entier ; sceaux base `c4a2dae1…`, storage `a3d25d67…`, configuration `6078d065…`, relevé `1d9570d5…`, comparaison `c8d85674…` conformes ; kit conforme (85 fichiers, `a135d538…`) | `base\verifications\verification-2026-12-10_014119.json` |
| Toutes les sauvegardes du conteneur | 2026-12-02, 12-07, 12-08, 12-09, 12-10 et les cinq relevés conformes à leurs empreintes | Contrôle du 2026-12-10, 01:4x UTC |
| Journal des sauvegardes (R:) | Trois lignes (12-08, 12-09, 12-10), note de séance (aucune sauvegarde après la 035), décision C2. Incident : chemins altérés par l'échappement du shell à la première écriture, bloc réécrit et contrôlé octet par octet | `R:\sauvegardes-radiza\journal-des-sauvegardes.md` (CRLF, sans BOM) |
| Copie du conteneur sur D: | Faite (aucune depuis le 2026-12-07) : R: éjecté par vous, méthode B, **code 0, H1 = H2 = H3** `a0d73b25…32af`, 272 629 760 octets ; copies du 12-03 et du 12-07 conservées | `D:\radiza-chiffre\copies\2026-12-10-seance-2` ; `D:\radiza-seance-1\journal-copies-D.txt` |
| Rapport et ADR | `docs/seance-2-migrations-production-report.md` (nouveau) ; ADR-090 ; note d'exécution en tête de la procédure de la séance 2 (texte d'origine non réécrit) | — |
| Documents centralisés | `changelog.md` (entrées SEANCE-1-G0 et SEANCE-2-MIGRATIONS-PRODUCTION) ; `development-status.md` (en-tête, deux lignes) ; `security-rules.md` (en-tête, § 9 état en vigueur et D-05, § 10) | — |
| C2 | **Rien exécuté** ; référence et sceau du kit inchangés | Kit conforme `a135d538…` |

Observations, sans blocage : le conteneur mesure 272 629 760 octets, moins que les copies précédentes (339 738 624) ; contenu intact ; cause non établie (récupération d'espace probable du disque virtuel dynamique). Le conteneur de restauration (`radiza-restauration.vhdx`, S:) était attaché (E-02, non touché).

### 22.1 Proposition de G1 (non déclarée)

* **Objet** : constater que les corrections préparées sont appliquées et contrôlées. G1 débloque **seulement** le déploiement de W1 (séance 3), qui reste soumis à son autorisation.
* **Conditions** (feuille de route § 4.1 et critères de la phase 1, § 19.3) :

| Condition | Preuve | État |
| :--- | :--- | :--- |
| C1, 034, 037, 035 appliquées et contrôlées | § 21.12 à § 21.24 ; ADR-090 | Remplie |
| Lignes d'historique inscrites | 37 lignes (34 après C1, plus 034, 037, 035), 37 fichiers | Remplie |
| `anon` refusé sur les dépôts | API 401 / 42501, deux clés (2026-12-09) | Remplie |
| Politique `products_select_active` absente | Lecture du 2026-12-09 | Remplie |
| Notes illisibles pour `anon` et pour une autre société | API 401 / 42501 ; tests A2 (autre société), A3 (revendeur), A4 (administrateur, D-05), A5 (visiteur) | Remplie |
| Web déployé toujours fonctionnel | Vos recettes du 2026-12-09 (après la 034) et du 2026-12-10 (après la 035) | Remplie |

* **Contrôles attendus** : aucun nouveau contrôle en production n'est nécessaire ; les preuves ci-dessus suffisent. Contrôle facultatif le jour de la déclaration : `list_migrations` (37 lignes) et Security Advisor, en lecture.
* **Réserves, sans effet sur les conditions** : C2 du 2026-12-10 **ni conforme ni validé** (exception) ; E-01, E-02, E-03 inchangés ; aucune sauvegarde après la 035.
* **Risques** : faibles ; G1 est un constat. Le risque serait de la lire comme une autorisation de déployer : elle ne l'est pas.

### 22.2 W1 : blocage mémoire et séance 3

Analyse et dossier complets : `docs/seance-3-deploiement-w1-procedure.md` (non exécuté). En bref : marge mesurée 1,46 Go (seuil 3 Go), alors que le poste a redémarré le 2026-12-09 à 23:46 UTC. La cause est la mémoire prise par les applications ouvertes, pas le code : VS Code 1,9 Go, Chrome 1,4 Go, Notion 0,8 Go, Telegram 0,5 Go. La correction est de fermer Chrome, Notion et Telegram avant le build (marge attendue vers 4 Go), comme le 2026-11-20 (build réussi en 147 s). Le build se fait dans une copie neuve sur D:, sous surveillance, avec le script officiel. `mobile/` est exclu du contrôle TypeScript du Web. Préalables : G1, D-08, noms des variables dans Vercel ; sauvegarde après la 035 recommandée avant la publication.

### 22.3 Mobile : état et lot du 2026-12-10

* **État vérifié dans `mobile/`** : socle Supabase réalisé du 2026-12-03 au 2026-12-07 (§ 15 à § 17) : client PKCE, configuration publique avec refus des clés secrètes, session dans SecureStore découpée en morceaux, rafraîchissement selon `AppState`, erreurs normalisées, 16 contrats (15 activables), tests. Ce que demandait le message (client, variables, SecureStore, authentification, erreurs, services, tests) est en place ; la connexion réelle attend G2.
* **Lot réalisé** (sans connexion, sans dépendance nouvelle) : `mobile/.env.example` (modèle sans valeur) ; motif `.env` ajouté à `mobile/.gitignore` ; `mobile/tests/env-exemple.test.mjs` (5 tests) ; suite mobile **345 / 345** ; guide mobile § 7.17 : état du socle, fiche d'essai de la première connexion réelle (après G2, comptes existants, aucune création de compte, lectures seulement).
* **Encore bloqué** : `expo-crypto` (§ 5.3 n° 1, dépendances non modifiées) ; diagnostic PKCE en build de production (n° 6) ; onboarding (MP-2) ; modification de campagne (MP-5) ; photos (MP-7, D-14) ; date de livraison estimée (MP-1, D-12) ; essais sur téléphone (G2).

### 22.4 Décisions attendues

1. **G1** : votre validation écrite (§ 22.1).
2. **D-08** : contenu de W1 (séance 3, § 2 du dossier).
3. **Séance 3** : autorisations successives (contrôles et fermeture des applications, copie, build, publication par vous).
4. **Sauvegarde après la 035** : avant la publication de W1 ou à la prochaine séance qui écrit en base.
5. **C2** : reconstruction de la référence et nouveau sceau du kit (décision séparée).
6. Mobile : `expo-crypto` (n° 1) et diagnostic PKCE (n° 6), inchangés ; validation du lot du 2026-12-10.

### 22.5 G1 franchie, D-08 rendue, séance 3 ouverte (2026-12-10)

Réponse du propriétaire à « Validez-vous par écrit la porte G1 et acceptez-vous le contenu de W1 (D-08) ? » : « oui , j'accepte , tu peut commencer ». **G1 franchie** et **D-08 rendue** (ADR-091). « Tu peux commencer » est lu comme l'ouverture de la séance 3 pour ses étapes locales ; la fermeture d'applications et la publication restent au propriétaire.

| Étape (dossier § 3) | Heure (UTC) | Résultat |
| :---: | :--- | :--- |
| 1 — Contrôles du poste | 09:16 | Port 3000 libre, aucun `node` en cours ; C: 6 974 Mo, D: 12 249 Mo ; **marge 997 Mo** (limite de validation tombée à 7,80 Go : fichier d'échange réduit) ; Chrome, Notion, Telegram ouverts. Build impossible en l'état (seuil 3 Go) |
| 2 — Copie neuve | 09:20–09:23 | `D:\radiza-build-w1\Marché agricole` (robocopy code 1, sans `.git`, `.next`, `mobile`), sous `surveillance.mjs` (marge minimale 1 777 Mo) ; 17 270 fichiers, 1 416 dossiers, 413 Mo ; empreintes de l'original avant et après la copie et de la copie **identiques** (`D:\radiza-build-w1\_controle\copie-et-empreintes-w1.sh`) |
| 3 — Tests unitaires (1er passage) | 09:23 | **182/190, 8 échecs**, tous dans 3 fichiers (`c1MigrationHistory`, `c2PrivateNotes`, `lot5bCoherence`) : ils vérifiaient l'état du dépôt d'avant la séance 2 (034, 035 et 037 dans `supabase/pending/`, 34 migrations). **Arrêt** (procédure § 3). Code applicatif non en cause |
| 3 — Correction des tests | 09:2x | Autorisée par le propriétaire (« Oui, corrige les tests »). Les 3 fichiers vérifient désormais l'état réel : 37 migrations = 34 rapprochées par C1 + 034, 035, 037 de la séance 2 ; empreintes SHA-256 exactes des trois fichiers rangés (034 `1add1a6c…cb0a`, 035 `bc294c4b…cc9c`, 037 `338f253d…b431`) ; absence de ces fichiers dans `supabase/pending/` ; 036, retour arrière de la 035 et migrations 038 à 044 toujours préparées. Assertions de contenu inchangées (l'en-tête d'origine « NON APPLIQUÉE » des fichiers rangés est conservé, puisqu'ils n'ont pas été modifiés). CRLF conservé. Dépôt : 17/17 sur ces 3 fichiers. Nouvelles empreintes : `c1MigrationHistory` `ad83750f…6c21`, `c2PrivateNotes` `b08bf32c…2410`, `lot5bCoherence` `fc92bbde…26ae` |
| 3 — Report et 2e passage | 09:31–09:35 | 3 fichiers recopiés dans la copie ; empreintes de l'original et de la copie **identiques** (18 686 entrées) ; seul écart de l'original depuis la copie : ces 3 fichiers. **Tests dans la copie : 190/190**, code 0, sous surveillance (marge minimale 1 264 Mo) (`D:\radiza-build-w1\_controle\report-correction-tests-w1.sh`, journaux suffixés `-correction`, ceux du 1er passage conservés) |
| 4 — Build | 09:36 | **Non lancé.** Marge 1 191 Mo (limite de validation 8 146 Mo, validé 6 955 Mo), C: 6 819 Mo, port 3000 libre. Encore ouverts : Chrome (276 Mo), Notion (720 Mo), Telegram (488 Mo) ; VS Code 2 177 Mo. Même une fois les trois fermés, marge estimée vers 2,7 Go, sous le seuil de 3 Go. En attente du propriétaire |
| 4 — Arbitrage du seuil | 2026-12-10, 23:17–23:20 | Le propriétaire ferme les fenêtres et choisit l'**option B** : lancement si marge ≥ 2 500 Mo et C: ≥ 2 500 Mo, arrêt automatique maintenu sous 1 000 Mo de marge ou de C:. Les trois applications tournent encore en arrière-plan (14 processus, environ 1,48 Go ; marge 1 601 Mo à 23:17) ; arrêtées par l'agent à la demande du propriétaire (« Arrête-les toi-même »). Mesure à 23:20 : **marge 2 878 Mo**, C: 6 635 Mo, D: 11 784 Mo, port 3000 libre, aucun `node` |
| 4 — **Build W1** | 2026-12-10, 23:20:20–23:23:38 | `npm run build` (script officiel, tas de 4 096 Mo) dans la copie, sous `surveillance.mjs` (seuils 1 000 / 1 000 / 2 000), TEMP, TMP et cache npm sur D:, télémétrie désactivée (`D:\radiza-build-w1\_controle\build-w1.sh`). **Code 0**, 198 s, aucun arrêt ; minimums : marge 1 523 Mo, C: 6 346 Mo, D: 11 437 Mo. Node 25.2.1, npm 11.6.2, Next 15.5.28, `.env.local` de la copie. Compilation 74 s ; lint et types vérifiés sans erreur (`next.config.mjs` n'ignore ni l'un ni l'autre) ; 16 pages statiques. **`BUILD_ID` : `btEoN_iZQ8AjrfcT_nfiK`** ; `.next` 347 Mo |
| 4 — Contrôles du build | 23:24–23:26 | **54 routes** = 53 issues de `src/app` + `/_not-found` ; liste **identique** aux dossiers de `src/app` (dont `/auth/confirm`, absente de la référence du 2026-11-19). Manifeste du middleware vide : S-06, comportement inchangé par W1, attendu (procédure § 6). Aucune valeur des 3 variables serveur de `.env.local` dans les 162 fichiers de `.next/static`, aucune mention de `service_role`. Original inchangé depuis le report des tests, hormis ce journal (`docs/pilotage-missions-A-B.md`) |
| Suite | — | Étapes locales de la séance 3 **terminées**. Publication de W1 (Git, Vercel) : au propriétaire. Vérification locale par `next start` : facultative, décision séparée. Contrôles en lecture après la publication : sur autorisation. Sauvegarde après la 035 : recommandée avant la publication |

Le même message maintient l'autorisation de la 035 par `execute_sql`, étapes 1 à 9 seulement (§ 21.24).
### 22.6 Suite de la séance 3 : sauvegarde après la 035, essai local, S-06, inventaire de W1 (2026-12-11)

Message du propriétaire après le rapport du build : préparer la suite « sans Git, sans déploiement et sans nouvelle écriture en production », en quatre travaux. Aucune opération Git ou Vercel ; la publication reste soumise à une autorisation explicite et distincte.

**1. Sauvegarde après la 035** (procédure autorisée, kit `D:\radiza-kits-supabase`, lanceurs `D:\radiza-seance-1`, mot de passe tapé par le propriétaire)

| Étape | Heure (UTC) | Résultat |
| :--- | :--- | :--- |
| A1 — 1er essai | Matin | Arrêté avant toute connexion : « could not translate host name » ; le Wi-Fi n'avait pas d'IPv6 (`IPv6Connectivity NoTraffic`), or l'hôte direct de la base n'est joignable qu'en IPv6. Aucun mot de passe envoyé, donc aucun risque de blocage |
| A1 — 2e essai | Vers 11:44 | Après changement de réseau par le propriétaire : **code 0** (`perimetre-2026-12-11_114415.json`) |
| A2 + A3 automatique | 11:47:57–11:50 | **Code 0** ; dossier `R:\sauvegardes-radiza\2026-12-11_114757Z` ; `base.dump` 791 836 octets, SHA-256 `7e93ef44…da57` ; `base.sql` 971 421 octets ; A3 **13/13**, 69 tables, **962 lignes** (auth 200, cron 36, public 475, realtime 98, storage 102, supabase_migrations 51, vault 0) ; historique de 37 lignes |
| A4 | Ensuite | **18/18**, 13 496 082 octets (Storage public, lecture anonyme) |
| Fiches | — | 3 fiches de configuration générées selon D-S2-3 (fiches de la sauvegarde précédente, lignes datées remplacées après lecture par les fonctions de lecture du connecteur) ; conseillers inchangés depuis la 035 (1 erreur, 37 avertissements, 1 information, mêmes objets) ; validées « telles quelles » par le propriétaire |
| Scellement + A3 | 11:55 | Sceau `ac4b8c38…c19c` ; A3 après scellement : **code 0** |
| Journal | — | Ligne 13 et note ajoutées au journal des sauvegardes sur R: |
| Copie sur D: | 11:58:54 | Méthode B (R: éjecté par le propriétaire) : `D:\radiza-chiffre\copies\2026-12-11-post-035\radiza-sauvegardes.vhdx`, 272 629 760 octets, H1 = H2 = H3 = `f5790641…e037`, **IDENTIQUE** ; ligne ajoutée à `D:\radiza-seance-1\journal-copies-D.txt`. Même disque physique que R: et C: (risque accepté, ADR-088) |

Cette sauvegarde conserve l'état « 035 appliquée, W1 non publié ». Aucun relevé C1 n'a été fait (sauvegarde seule, hors séance ; dernier relevé : `2026-12-10_003112Z`). `base.dump` et `base.sql` n'ont pas été lus par l'agent.

**2. Essai local du build** (`next start -p 3000` dans `D:\radiza-build-w1\Marché agricole`, sous `surveillance.mjs`, de 10:47:47 à 11:59:18 ; `D:\radiza-build-w1\_controle\essai-next-start.sh`, `essai-http.mjs`, résultats dans `essai-http-resultats.json`)

* **Pages publiques** (10) : 200, CSP présente, `X-Frame-Options: DENY`.
* **Pages protégées sans session** (12) : refus et renvoi vers `/login` (avec `redirect=`), `no-store` ; `/onboarding` : 307 vers `/login`.
* **`/auth/callback` et `/auth/confirm`** (6 cas) : liens incomplets, d'un type non admis ou à jeton trop court renvoyés vers `/login?error=invalid_link` ; faux jetons refusés par Supabase (`otp_expired`) puis renvoyés vers `confirmation_expired` ou `recovery_expired` ; destination extérieure `next=` ignorée ; `Cache-Control: no-store`.
* **Pages absentes** : route inconnue en 404 ; fiche de campagne ou de société inexistante en 200, avec `noindex`.
* Minimums mesurés pendant l'essai : marge 818 Mo, C: 3 521 Mo (fichier d'échange agrandi à 7 Go environ), D: 11 119 Mo. Serveur arrêté par l'agent à la fin ; le serveur de développement du propriétaire (port 3001) laissé en marche.
* **Essai connecté** : fait par le propriétaire sur `next dev` (port 3001, code source), **pas sur le build** ; résultat : « Tout fonctionne ».

Anomalies relevées, **non corrigées** (aucune modification du code source sans accord) :

| N° | Constat | Effet | Correction proposée |
| :---: | :--- | :--- | :--- |
| A-1 | `/auth/confirm` pose `Referrer-Policy: no-referrer`, mais la règle générale de `next.config.mjs` (`strict-origin-when-cross-origin`) la remplace | Faible : le jeton se trouve dans l'adresse de `/auth/confirm`, mais la page redirige aussitôt et la règle générale n'envoie que l'origine aux autres sites | Règle d'en-têtes propre à `/auth/confirm` dans `next.config.mjs` |
| A-2 | `src/app/dashboard/reseller/page.tsx:25` utilise `user!.id` sans contrôle | Visiteur sans session : erreur serveur journalisée (`TypeError`, digest `177521710`) ; le visiteur est tout de même renvoyé vers `/login` par le layout. Aucune donnée exposée | `if (!user) redirect("/login?redirect=/dashboard/reseller")` |

Observations : `next start` écoute aussi sur le réseau local (`192.168.1.76:3000`) ; pour un prochain essai, utiliser `-H 127.0.0.1`.

**3. S-06** : diagnostic dans `docs/s06-middleware-diagnostic.md`. En bref : aucune protection d'accès ne dépend du middleware (layouts, pages, actions serveur et RLS contrôlent la session) ; conséquence réelle : la session n'est pas rafraîchie de façon persistante côté serveur (risque de déconnexions, déduit, non observé) ; W1 ne crée ni n'aggrave S-06. Recommandation : option A (publier W1, puis lot S-06 dédié avant G5).

**4. Inventaire de W1** : `docs/w1-inventaire-lots.md` (53 routes de `src/app`, seule nouvelle : `/auth/confirm` ; 5 lots en attente de validation : P, 6B, 7, finitions ADR-068 à 071, A5 Web ; 5 éléments couverts par D-08 ; 14 lots déjà validés ; 3 statuts documentaires périmés). La liste des fichiers modifiés depuis la version en ligne exige Git : non établie. Recommandation : option A (publier W1 comme D-08 l'a accepté, puis valider les lots pendant la recette en ligne).

**Décisions attendues** : publication de W1 (autorisation distincte) ; option S-06 (A, B ou C) ; option de validation des lots de W1 (A, B ou C) ; corrections A-1 et A-2 (avant ou après la publication) ; essai connecté sur le build, facultatif ; liste des fichiers par Git (vous, ou une commande en lecture nommée à l'avance) ; mise à jour des 3 statuts périmés. Toujours ouverts : reconstruction de C2, `expo-crypto` et PKCE du mobile, validation du lot mobile du 2026-12-10.

### 22.7 Décisions sur S-06 et les lots de W1 ; corrections A-1 et A-2 (2026-12-11)

Réponse du propriétaire au rapport du § 22.6 : « Option A pour s-06 et les lots , corrige A-1 et A-2 » (ADR-092).

* **S-06 : option A.** W1 est publiée sans corriger S-06 ; un lot S-06 dédié suivra, après l'observation de W1 et avant G5 (contenu au § 6 du diagnostic, à autoriser séparément).
* **Lots de W1 : option A.** Publication comme D-08 l'a acceptée ; validation des 5 lots en attente un à un pendant la recette en ligne, avec les points « Non vérifié » ou « Reste » de l'inventaire ajoutés à la liste de recette.

| Étape | Heure (UTC) | Résultat |
| :--- | :--- | :--- |
| A-1 | Avant 12:15 | `next.config.mjs` : règle `{ source: "/auth/confirm", headers: [Referrer-Policy: no-referrer] }` après la règle générale (Next.js retient la dernière règle qui définit une même clé). CRLF conservé |
| A-2 | Avant 12:15 | `src/app/dashboard/reseller/page.tsx` : import de `redirect`, `if (!user) redirect("/login?redirect=/dashboard/reseller")` avant la lecture du revendeur, `user.id` au lieu de `user!.id`. CRLF conservé |
| Test | Avant 12:15 | `tests/unit/w1EssaiLocalAnomalies.test.ts` (nouveau, CRLF, 6 tests) : en-têtes effectifs calculés avec la correspondance de chemins de Next.js (`getPathMatch`) ; `/auth/confirm` en `no-referrer` avec les autres en-têtes de sécurité ; `/`, `/login`, `/auth/callback`, `/auth/confirm/autre`, `/dashboard/reseller` inchangés ; la route pose toujours `no-referrer` et `no-store` ; garde de session avant la lecture ; aucune page de `src/app/dashboard` avec `user!.`. Dépôt : 14/14 avec `authConfirm` |
| Types | Avant 12:15 | Vérification ciblée (`D:\radiza-build-w1\_tsc-a1a2\tsconfig.json`, hors dépôt) : code 0, 585 fichiers ; C: 5 864 → 5 006 Mo |
| Report dans la copie | 12:15–12:18 | Original : 8 écarts depuis le build, tous attendus (3 fichiers de la correction, 5 documents) ; copiés dans `D:\radiza-build-w1\Marché agricole` ; empreintes : **identiques** (18 689 entrées) (`D:\radiza-build-w1\_controle\report-a1a2-w1.sh`) |
| Tests dans la copie | 12:18 | **196/196**, code 0, sous surveillance (marge minimale 1 965 Mo) |
| Nouveau build | 12:19 | **Non lancé.** Marge 1 935 Mo (seuil de l'option B : 2 500 Mo), C: 5 145 Mo, ports 3000 et 3001 libres ; Chrome (950 Mo), Notion (723 Mo), Telegram (497 Mo) rouverts, VS Code 2 407 Mo. L'agent ne ferme pas ces applications sans demande |
| Fermeture des applications | 12:24 | Sur demande du propriétaire (« arrete les toi meme et lance le build ») : 14 processus Chrome, Notion et Telegram arrêtés par l'agent. Mesure à 12:24:02 : **marge 2 566 Mo**, C: 6 791 Mo, D: 11 114 Mo, ports 3000 et 3001 libres, aucun `node` |
| **Nouveau build W1** | 12:24:21–12:26:59 | Ancien `.next` renommé `.next-2026-12-10-btEoN_iZQ8AjrfcT_nfiK` (conservé, 348 Mo). `npm run build` sous `surveillance.mjs` (seuils 1 000 / 1 000 / 2 000), mêmes variables qu'au § 22.5 (`D:\radiza-build-w1\_controle\build-w1-a1a2.sh`, journaux `build-w1-a1a2.*`). **Code 0**, 159 s, aucun arrêt ; minimums : marge 1 399 Mo, C: 6 791 Mo, D: 10 767 Mo. Compilation 59 s ; lint et types vérifiés ; 16 pages statiques. **`BUILD_ID` : `rU95gk-jKMsPeJW1U0T0_`** ; `.next` 347 Mo |
| Contrôles du build | 12:27 | **54 routes** = 53 de `src/app` + `/_not-found`, aucune absente ni en trop (`routes-build-a1a2.txt`) ; `routes-manifest.json` : règle `/auth/confirm` (`Referrer-Policy: no-referrer`) après la règle générale ; manifeste du middleware vide (S-06, option A) ; aucune valeur des 3 variables serveur de `.env.local` dans les 162 fichiers de `.next/static`, aucune mention de `service_role` |
| Essai local ciblé | 12:28:13–12:28:56 | `next start -p 3000 -H 127.0.0.1` (écoute limitée à ce poste ; `essai-next-start-a1a2.sh`), sous surveillance (marge minimale 2 328 Mo) ; `essai-http.mjs`, 31 requêtes sans session (`essai-http-a1a2.json`). **A-1 conforme** : `Referrer-Policy: no-referrer` sur `/auth/confirm` dans les 5 cas, avec CSP, `X-Frame-Options`, `X-Content-Type-Options`, HSTS, `Permissions-Policy` et `no-store` ; `/auth/callback` et les autres pages toujours en `strict-origin-when-cross-origin`. **A-2 conforme** : `/dashboard/reseller` renvoie vers `/login?redirect=/dashboard/reseller`, **aucune `TypeError`** dans le journal du serveur (seulement les deux refus attendus des faux jetons). Autres résultats identiques au § 22.6 ; 0 erreur applicative. Serveur arrêté par l'agent |
| Original | 12:29 | Depuis le report de 12:18 : 6 documents modifiés (ADR-092, changelog, statut, ce journal, les deux documents de décision), **aucun fichier de code** : le build correspond au code à publier |

Le build `rU95gk-jKMsPeJW1U0T0_` remplace celui du 2026-12-10 (`btEoN_iZQ8AjrfcT_nfiK`, conservé sous un autre nom). Étapes locales de la séance 3 **terminées**. Publication de W1 (Git, Vercel) : au propriétaire, sur autorisation distincte.

Hors décision : `src/app/campaigns/[id]/page.tsx:168` contient aussi `user!.id`, mais la fonction n'y est appelée que pour un profil revendeur, donc avec une session : non corrigé.

### 22.8 Préparation de la publication de W1 (2026-12-11, rien exécuté)

Demande du propriétaire : vérifier la compatibilité de Node avec Vercel, sans rien modifier, et préparer la procédure de publication. Aucune commande Git, aucun push, aucun déploiement, aucune modification de production. Résultat : `docs/w1-publication-procedure.md`.

* **Node** : Vercel propose 26.x (par défaut pour les nouveaux projets), 24.x et 22.x, pas 25.x ; le dépôt ne fixe aucune version, donc le réglage du projet Vercel s'applique. Recommandation : **24.x**, avec un build de vérification dans la copie avec Node 24.22.3 portable (`D:\radiza-mobile-env`), sans changer l'installation du poste (option A du § 1 de la procédure).
* **Branche** : `preparation/deploiement-v1` (`c0b4889` au début de la session), fusion vers `main` ; divergence possible avec `main` (`473d45b` depuis le 2026-11-20), à vérifier par le propriétaire.
* **Commit de la production** : non déterminable par l'agent ; à relever dans Vercel avant toute opération (point de retour arrière).
* **Fichiers** : environ 416 modifiés ou créés depuis `c0b4889` (estimation par les dates, `D:\radiza-build-w1\_controle\fichiers-depuis-c0b4889.tsv`), plus la 034 déplacée et 3 retraits de `supabase/pending/`. À exclure : `.claude/scheduled_tasks.lock` (non ignoré). Recherche de secrets négative. Question ouverte : visibilité du dépôt GitHub, vu le contenu de `docs/`.
* **Vercel** : push sur la branche → prévisualisation ; fusion sur `main` → production automatique (sauf réglage contraire, non vérifiable par l'agent) ; aucune variable nouvelle ; `package-lock.json` inchangé.

### 22.9 Node 24 retenu, build de vérification avec Node 24, dépôt public (2026-12-11)

Réponse du propriétaire : « oui et le depot est public » (ADR-093). **Node 24.x retenu pour Vercel** : réglage du projet à faire par le propriétaire, sans modification du dépôt. Build de vérification autorisé (option A de la procédure, § 1).

| Étape | Heure (UTC) | Résultat |
| :--- | :--- | :--- |
| Contrôle du poste | Avant 16:38 | Marge 1 651 Mo : Chrome, Notion, Telegram rouverts. Question posée ; réponse : « Arrête-les toi-même » |
| Fermeture | 16:38:08 | 21 processus arrêtés par l'agent ; **marge 3 424 Mo**, C: 6 669 Mo, D: 10 765 Mo, ports 3000 et 3001 libres, aucun `node` |
| 1re tentative | 16:38:14–16:38:15 | Arrêt avant le build : chemin `/d/…` non converti à cause de `MSYS_NO_PATHCONV=1` (« d:\d\radiza-mobile-env\… » introuvable). Le `.next` du build Node 25 avait déjà été renommé (`.next-2026-12-11-rU95gk-jKMsPeJW1U0T0_-node25`, conservé) ; `package-lock.json` inchangé. Journaux `build-w1-node24-tentative1.*` |
| **Build Node 24** | 16:39:59–16:43:48 | Script corrigé (`D:\radiza-build-w1\_controle\build-w1-node24.sh`) : Node 24.22.3 portable en tête du `PATH` du seul processus, `npm run build` par son npm (11.19.1), aucune installation. Pendant le build, tous les processus `node` relevés étaient `D:\radiza-mobile-env\node-v24.22.3-win-x64\node.exe`, `next build` compris. **Code 0**, 229 s (compilation 98 s), aucun arrêt ; marge minimale 2 083 Mo, C: 6 665 Mo. **`BUILD_ID` : `a_PcpPeAcAUSIRz9HjLmS`**. `package-lock.json` : même empreinte avant et après |
| Contrôles | 16:44 | 54 routes, identiques à `src/app` et au build Node 25 ; règle `no-referrer` de `/auth/confirm` présente ; manifeste du middleware vide (S-06, option A) ; aucune valeur des 3 variables serveur ni mention de `service_role` dans `.next/static` (`controles-build.cjs`) |
| Essai local Node 24 | 16:45–16:47 | `next start -p 3000 -H 127.0.0.1` avec Node 24 (`essai-next-start-node24.sh`) ; `essai-http.mjs`, 31 requêtes (`essai-http-node24.json`) : **aucun écart** avec l'essai du build Node 25 (statut, destination, cache, `Referrer-Policy`, CSP, `X-Frame-Options`) ; `/auth/confirm` en `no-referrer` dans les 5 cas ; `/dashboard/reseller` renvoie vers `/login` ; aucune `TypeError` ; 0 erreur applicative. Serveur arrêté par l'agent |
| Original | 16:48 | `src`, `tests`, `supabase`, `public`, `scripts` et fichiers de configuration identiques à la copie ; seuls des documents diffèrent |

**Dépôt public.** Le prochain commit publierait les corrections de sécurité préparées et non appliquées (`supabase/pending/`, tests SQL), dont les en-têtes décrivent les fuites encore ouvertes en production (S-04, S-09, S-10, S-12, OBS-1 à OBS-4), ainsi que l'audit de sécurité. Options détaillées au § 5 de `docs/w1-publication-procedure.md` : A, rendre le dépôt privé avant le push (recommandée ; Vercel Hobby n'accepte un dépôt privé que s'il appartient au compte personnel ; identité Git locale affichée « Votre Nom », à vérifier) ; B, commit partiel ; C, tout publier (déconseillée). **Décision attendue avant tout commit.**

### 22.10 Préparation finale du push de W1 (2026-12-11, rien exécuté)

Message du propriétaire : dépôt GitHub rendu **privé** ; connexion Vercel conservée ; branche de production `main` ; environnement Preview sur toutes les branches non assignées. Mission : préparer intégralement le push et la fusion, sans les exécuter. Commandes Git **en lecture seule** uniquement, avec `GIT_OPTIONAL_LOCKS=0` ; aucune écriture Git, aucun accès au distant (privé, `gh` absent, aucun accès enregistré utilisable sans fenêtre). Détail : `docs/w1-publication-procedure.md` § 9 à 11.

* **Branches** : `HEAD` = `c0b4889` sur `preparation/deploiement-v1` ; `main` = `473d45b` (PR n° 3). Les 3 commits de fusion de `main` ont un contenu identique à `439c262` : **aucun conflit possible** si `origin/main` n'a pas bougé (à confirmer après le `git fetch` du propriétaire). `c0b4889` (269 fichiers) n'a jamais été fusionné : la PR montrera environ 597 fichiers.
* **Commit W1** : 408 entrées (96 modifiées, 311 ajoutées, 1 renommée : la 034, de `pending/` vers `migrations/`, contenu identique). Liste validée de 409 chemins (`D:\radiza-build-w1\_controle\w1-liste-validee.txt`), identique à la vue de Git ; aucun chemin ignoré. 9 fichiers mobiles « modifiés » sans changement de contenu, écartés par Git lui-même.
* **Exclusions** : aucune à faire à la main ; `.env.local`, `.next/`, `node_modules/`, `scripts/tmp-reset-admin-password.mjs` et `.claude/scheduled_tasks.lock` (par `.git/info/exclude`) sont ignorés.
* **Migrations** : 37 fichiers = 37 lignes de l'historique de production, mêmes versions et noms (`list_migrations`). `pending/` : 18 fichiers, tous avec un avertissement en tête.
* **Secrets** : aucun dans les 408 fichiers. Historique déjà poussé (public jusqu'à ce jour) : jetons JWT tous `anon` ; mot de passe administrateur changé le 2026-11-06 ; **2 valeurs non identifiées dans `0a66d81` (`scripts/test-phase2.mjs`)** : à changer si elles servent encore.
* **Risque** : identité Git locale « Votre Nom » avec une adresse `@exemple.com`. Avec un dépôt privé sur l'offre Hobby, Vercel peut bloquer la prévisualisation : à régler par le propriétaire avant le commit (§ 10, étape 2).
* **Préparé hors du dépôt** : liste validée et message du commit (`w1-message-commit.txt`) dans `D:\radiza-build-w1\_controle`.
* **Contrôle de la commande d'ajout** : essai dans un dépôt jetable hors du projet (`D:\radiza-build-w1\_controle\essai-git-add-2026-12-11`, Git 2.51.0). `git --literal-pathspecs add --pathspec-from-file=…` y prend `[id]` littéralement, enregistre la suppression dans `pending/` et donne `R100` pour le déplacement. Aucun chemin de la liste ne contient de caractère non ASCII ; 22 contiennent `[`.
