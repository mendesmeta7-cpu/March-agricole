# Tableau de pilotage — Missions A (sauvegarde et sécurité Supabase) et B (intégration Web + Mobile)

*Memory Bank — Plateforme Agricole V1 Expérimentale*
*Mis à jour le 2026-12-27 : **P6.5, étape en consultation, terminée avec réserves** : premier APK Radiza (production), 0.2.0 (1), installé à côté de Radiza Essai ; journaux de production lus sur autorisation : aucune écriture reçue de l'application ; écritures de production fermées (G2) ; § 30.11. 2026-12-26 : **écritures ouvertes dans Radiza Essai seulement, recette conforme** : version 0.2.0 (3), huit actions retrouvées dans la base d'essai ou ses journaux ; Radiza (production) reste en consultation seule (G2) et aucun APK de production n'existe ; § 30.11. **P6.4 terminé et recette validée** : Radiza Essai 0.2.0 (2) installée sur un téléphone, sans Expo Go, en consultation ; connexion impossible avec le premier APK, corrigée dans le second ; éléments non testés et réserves consignés ; écritures fermées (G2) ; aucun APK de production ; § 30.11. 2026-12-25 : **P6.3 terminé** : projet Expo `radiza-mobile` créé dans l'organisation `synapta-sarl`, cinq variables publiques, profils et archive contrôlés ; rien n'a été envoyé ni fabriqué ; § 30.11. **P6.2 terminé en local** : deux applications Android, Radiza Essai et Radiza, quatre barrières, images validées et intégrées, neuf dépendances Expo mises à jour ; écritures fermées (G2) ; aucun compte Expo, aucun APK ; § 30.11. 2026-12-24 : **P5.3 en service en production, réserves ouvertes** : SMTP Gmail, plafond de 15 e-mails par heure, longueur minimale du mot de passe à 8, trois modèles français installés, confirmation et récupération validées ; les e-mails arrivent en spam, cause non démontrée ; § 30.10. **P5.2 clos avec réserves** : SMTP Gmail, plafond de 5 e-mails par heure et modèles français en service sur l'essai ; récupération et confirmation d'inscription validées ; réserves : retour arrière SMTP non testé, modèle Reauthentication non testé, délivrabilité à surveiller (un premier message en spam) ; § 30.10. **P5.1 terminé** (compte Gmail dédié). **P5.0 terminé** (2026-12-22) : relevé comparatif des réglages Auth de production et d'essai, en lecture seule, sans modification ni envoi ; écarts : longueur minimale 6 en production (8 attendu), barre oblique finale de la Site URL de production, trois Redirect URLs de production sans utilité ; routes d'authentification vérifiées dans le code ; § 30.10. **Suite : P5.1** (compte Gmail dédié et deux mots de passe d'application, par le porteur du projet), après validation. **P4 terminé** (2026-12-21) : 052 appliquée en production (historique 54 = 54 fichiers du dépôt) ; photo envoyée depuis W4 par le compte Société de test, rangée dans le dossier de la société, contrôlée et conforme ; S-11 fermé, G4 franchie ; § 30.9. **Suite : P5** (Auth de production), à examiner séparément. **P3 terminé** : W4 déployé en production par le porteur du projet (Vercel « Ready ») ; contrôles anonymes conformes ; essai connecté d'un compte Société sans écriture conforme, champ « Date de livraison estimée » présent comme attendu ; aucune anomalie bloquante, § 30.8. **Suite : P4** (052 et photos), à examiner séparément. **P2 terminé** : les 9 migrations (045 à 051, 053, 036) appliquées en production, historique 53 = 53 fichiers du dépôt ; Advisor 1/45/1 (4 avertissements attendus) ; fichiers rangés dans `supabase/migrations`, référence des signatures relevée de nouveau (47 fonctions) ; Web 268/268, mobile 425/425, § 30.7. **Suite : P3** (déploiement de W4). **P1 terminé** (commit `3781f59` vérifié, synchronisé avec GitHub ; sauvegarde complète de la production `2026-12-21_005642Z`, A2/A3 0, 18/18 fichiers, configuration scellée, copie sur D: identique ; connexion par le Session pooler, le poste n'ayant plus d'IPv6), § 30.6. **Plan P0 à P8 validé** par le porteur du projet ; **P0 terminé** (essai : mot de passe 8, Site URL vérifiée ; recette « renvoi + N-3 » conforme ; modèles d'e-mail reportés à P5, Supabase exigeant un SMTP personnalisé pour les modifier), § 30.5. *Mis à jour le 2026-12-20 : **recette du mobile validée** par le porteur du projet (réserves M-R1 acceptées, sans séance R5) ; plan de préparation de la mise en production proposé, § 30. Avant, le même jour : recette du mobile sur Expo Go (radiza-essai), blocs 1 à 5, écritures W1 à W15 prouvées dans l'essai, W16 refusée (429, 60 s), fin d'inscription faite sur le Web, retour à G2 contrôlé ; § 29.10. *Créé le 2026-12-03, à la suite de la directive « Accélération parallèle des missions A et B ». Document unique de pilotage : il remplace les rapports intermédiaires. Les autres documents de la Memory Bank (`development-status.md`, `changelog.md`, feuille de route, audit) sont mis à jour une seule fois, de façon centralisée, après validation (§ 12). Mis à jour le 2026-12-03 après les décisions du propriétaire du même jour, puis le 2026-12-06 (décisions de référence du propriétaire, § 5.2 et § 5.3 ; travaux locaux, § 15 ; recentrage sur la mise en production, § 16), puis le 2026-12-07 (MP-4, W2 partie campagnes, dossier G0 et séance 1 préparée, § 17 ; consignation des décisions D-01, D-02, D-03 et D-06 de G0 dans ADR-088, complétée le même jour avec les décisions du propriétaire sur D-01 et D-06, et séance 1 rendue exécutable, § 18 ; séance 1 exécutée sur autorisation expresse, § 19 ; G0 clôturée, séance 2 préparée et répétée, mission B, checklist, § 20), puis le 2026-12-08 (séance 2 lancée : opérations préalables conformes, aucune migration, § 21), puis le 2026-12-09 (préalables renouvelés, C1-A puis C1-B appliquées par `execute_sql` et conformes, historique de 34 lignes, § 21.11 à § 21.14 ; 034 appliquée et finalisée, historique de 35 lignes, § 21.15 et § 21.16 ; 037 refusée par le connecteur, appliquée par le propriétaire dans le SQL Editor et finalisée, historique de 36 lignes, § 21.17 à § 21.19 ; fiche de la 035 préparée, § 21.20 ; questions du propriétaire et test d'accès ajouté, § 21.21 ; 035 autorisée à 23:57 UTC mais non exécutée, préalables périmés, § 21.22), puis le 2026-12-10 (préalables renouvelés, C2 sans référence à jour, exception accordée, § 21.23 ; 035 appliquée par `execute_sql` et contrôlée, test d'accès exécuté par le propriétaire dans le SQL Editor après refus du connecteur, recette Web validée par le propriétaire, 035 inscrite et finalisée, historique de 37 lignes pour 37 fichiers, séance 2 terminée, § 21.24 ; clôture : journal des sauvegardes, copie du conteneur sur D:, rapport, ADR-090, documents centralisés, G1 proposée, séance 3 préparée, lot mobile, § 22 ; G1 franchie, D-08 rendue, séance 3 ouverte, § 22.5), puis le 2026-12-12 (W1 publiée, contrôles après W1, recette Web, G2 autorisée, lot mobile G2 et `mobile/.env.local`, G2 en attente des essais réels, § 23 ; séance d'essai faite, journaux analysés, G2 validée, ADR-095, exécution de la phase 3 commencée, § 24), puis le 2026-12-13 (038 appliquée, ADR-096, § 24.3 ; validation fonctionnelle de la 038, § 24.4 ; quatre grands lots et dépendances, § 24.5 ; lot A, MP-6 préparée et vérifiée au banc v2, § 24.6 ; décisions sur le lot A, D-P3-5 rendue (option 2), lots B à D préparés, § 24.7 ; sauvegarde du jour faite par l'agent à la demande du porteur du projet, MP-6 appliquée, contrôlée et inscrite, S-12 fermé, historique de 39 lignes pour 39 fichiers, lot A terminé, ADR-097, § 24.8 ; lot B : inventaire des coordonnées lu en production en lecture seule, défaut de l'inventaire sur un créateur sans numéro corrigé en local et prouvé au banc v3 (29/29), comparaison de V1 et V2, V2 recommandée, MP-2, MP-5 et correction non autorisées, § 24.9), puis le 2026-12-14 (D-P3-4 rendue : V2 ; sauvegarde du jour `2026-12-14_014651Z` faite par l'agent ; MP-2 puis MP-5, sous sa forme sans DROP, appliquées, contrôlées et inscrites, historique de 41 lignes pour 41 fichiers ; inventaire corrigé relu en lecture seule, nombres attendus 5 / 5 / 6 ; correction V2 préparée, non autorisée ; ADR-098, § 24.10 ; banc des lots C et D sur l'image de la production après MP-5, 0 anomalie, contrôle des déclencheurs d'événements préparé, § 24.11 ; correction V2 appliquée sur autorisation, 0 copie restante, lot B terminé, § 24.12 ; lot C autorisé, nouvelle sauvegarde `2026-12-14_022501Z` faite par l'agent, MP-3a puis MP-4 appliquées, contrôlées et inscrites, historique de 43 lignes pour 43 fichiers, lot C terminé, ADR-099, § 24.13 ; messages gardés, lot D lancé, W2 vérifiée, MP-3b appliquée, contrôlée et inscrite, historique de 44 lignes pour 44 fichiers, lot D terminé, ADR-100, § 24.14 ; lot E réalisé en local : chemins directs des demandes retirés du Web, commentaires corrigés, signatures vérifiées contre la production, `security-rules.md` et audit à jour, Web 203 / 203 et mobile 360 / 360, plan d'exécution de G3, ADR-101, § 24.15 ; lot E validé, puis fusionné et déployé par le porteur du projet (`10b112f`), contrôles en ligne conformes ; G3-1 préparée sans activation : fonctions examinées, politique G3-1 préparée et non branchée, batterie SQL 39 / 39 et banc sans anomalie, banc sur copie restaurée préparé, 15 scénarios Expo Go, prérequis de l'environnement d'essai (aucune place gratuite libre), ADR-102, § 24.16 ; option A : CHARIS MINISTRIES en pause, `radiza-essai` créé, 44 migrations appliquées par `psql` sur l'essai seulement, empreinte identique à la production hors écarts connus, Web local et Expo Go branchés sur l'essai, contrôles G3-1 39 / 39 sur l'essai sans donnée résiduelle, G3-1 non activée, ADR-102 (suite), § 24.17), puis le 2026-12-15 (recette G3-1 sur l'essai, § 24.18 ; finalisation du Web, lot 1, en local, ADR-103, § 25), puis du 2026-12-16 au 2026-12-18 (recette connectée du lot 1 sur l'essai, S1 à S9 conformes, lot 1 validé par le porteur du projet, constat N-2, § 25.8), puis le 2026-12-18 (W3 déployé par le porteur du projet, vérifications en lecture seule, recette en ligne reportée aux recettes finales, § 25.9 ; finalisation du Web, lot 2, partie code, en local : liens d'e-mail en deux temps, modèles d'e-mail, mot de passe de 8 caractères, ADR-104, § 26 ; mission de finalisation Web puis mobile, lot Web 3a en local : déconnexion de l'appareil seul, « Fermer toutes les sessions », renvoi de l'e-mail de confirmation, D-26 (code), MP-7a, fiche SMTP et domaine, ADR-105, § 27 ; phase Mobile, lots M7 et M8 en local : accès et compte alignés sur le Web, écritures de la Société, date de livraison estimée, politique de recette « essai seulement », N-3 vérifié, ADR-107, § 29 ; suite : 053 sur l'essai, dépendances QR, caméra, photos et expo-crypto installées, photos, QR, scanner et changement du mot de passe sur le mobile, procédure et écritures de la recette Expo Go à accepter, § 29.8 et § 29.9).*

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

*Note du 2026-12-12 : W1 a été publiée par le propriétaire (commit `eb97573`, PR n° 5, fusion `6b7988e`). Les références locales de `main` utilisées ci-dessous étaient périmées ; les passages concernés sont corrigés en place et repris au § 23.1 (ADR-094).*

Message du propriétaire : dépôt GitHub rendu **privé** ; connexion Vercel conservée ; branche de production `main` ; environnement Preview sur toutes les branches non assignées. Mission : préparer intégralement le push et la fusion, sans les exécuter. Commandes Git **en lecture seule** uniquement, avec `GIT_OPTIONAL_LOCKS=0` ; aucune écriture Git, aucun accès au distant (privé, `gh` absent, aucun accès enregistré utilisable sans fenêtre). Détail : `docs/w1-publication-procedure.md` § 9 à 11.

* **Branches** : `HEAD` = `c0b4889` sur `preparation/deploiement-v1` ; `main` = `473d45b` (PR n° 3), d'après les références locales. Les 3 commits de fusion de `main` ont un contenu identique à `439c262` : **aucun conflit possible** si `origin/main` n'a pas bougé (à confirmer après le `git fetch` du propriétaire). ~~`c0b4889` (269 fichiers) n'a jamais été fusionné : la PR montrera environ 597 fichiers.~~
  * **Corrigé le 2026-12-12 (§ 23.1, ADR-094)** : les références locales étaient périmées depuis le 2026-11-20. Sur GitHub, `main` valait déjà `0bff73a`, fusion de la PR n° 4 qui apportait `c0b4889` (269 fichiers).
  * La PR n° 5 ne portait donc que le commit W1. Elle a été fusionnée le 2026-12-12 (`6b7988e`), avec un arbre identique à celui du commit W1.
  * Point de retour arrière : probablement `0bff73a`, à relever dans Vercel.
* **Commit W1** : 408 entrées (96 modifiées, 311 ajoutées, 1 renommée : la 034, de `pending/` vers `migrations/`, contenu identique). Liste validée de 409 chemins (`D:\radiza-build-w1\_controle\w1-liste-validee.txt`), identique à la vue de Git ; aucun chemin ignoré. 9 fichiers mobiles « modifiés » sans changement de contenu, écartés par Git lui-même.
* **Exclusions** : aucune à faire à la main ; `.env.local`, `.next/`, `node_modules/`, `scripts/tmp-reset-admin-password.mjs` et `.claude/scheduled_tasks.lock` (par `.git/info/exclude`) sont ignorés.
* **Migrations** : 37 fichiers = 37 lignes de l'historique de production, mêmes versions et noms (`list_migrations`). `pending/` : 18 fichiers, tous avec un avertissement en tête.
* **Secrets** : aucun dans les 408 fichiers. Historique déjà poussé (public jusqu'à ce jour) : jetons JWT tous `anon` ; mot de passe administrateur changé le 2026-11-06 ; **2 valeurs non identifiées dans `0a66d81` (`scripts/test-phase2.mjs`)** : à changer si elles servent encore.
* **Risque** : identité Git locale « Votre Nom » avec une adresse `@exemple.com`. Avec un dépôt privé sur l'offre Hobby, Vercel peut bloquer la prévisualisation : à régler par le propriétaire avant le commit (§ 10, étape 2). **Constat du 2026-12-12** : le commit W1 porte encore l'auteur « Votre Nom » ; la fusion `6b7988e` est signée « Mendes Meta », et le déploiement de production a eu lieu.
* **Préparé hors du dépôt** : liste validée et message du commit (`w1-message-commit.txt`) dans `D:\radiza-build-w1\_controle`.
* **Contrôle de la commande d'ajout** : essai dans un dépôt jetable hors du projet (`D:\radiza-build-w1\_controle\essai-git-add-2026-12-11`, Git 2.51.0). `git --literal-pathspecs add --pathspec-from-file=…` y prend `[id]` littéralement, enregistre la suppression dans `pending/` et donne `R100` pour le déplacement. Aucun chemin de la liste ne contient de caractère non ASCII ; 22 contiennent `[`.

## 23. W1 publiée, contrôles après W1, G2 autorisée et lot mobile G2 (2026-12-12)

### 23.0 Réalisé

| Étape | Résultat |
| :--- | :--- |
| Publication de W1 (porteur du projet) | Commit W1 `eb97573` ; PR n° 5 fusionnée dans `main` le 2026-12-12 à 00:40 UTC (commit de fusion `6b7988e`) ; déploiement Vercel « Current » sur `6b7988e`, Node.js 24.x (confirmé par le porteur du projet) |
| Contrôle après W1 (agent, lecture seule) | Conforme (§ 23.1) |
| Recette Web (porteur du projet) | Parcours principaux, notes privées et demandes validés ; profil et adresse publique en réserve (§ 23.2) |
| Analyse des risques avant G2 | Aucun blocage technique pour une connexion en lecture ; risques acceptés temporairement, non résolus (§ 23.3) |
| G2 | Autorisée par le porteur du projet (ADR-094) ; lot mobile G2 réalisé ; `mobile/.env.local` créé et vérifié ; **état 2** (§ 23.4, § 23.5) |

### 23.1 Contrôle après W1 (lecture seule)

Git a servi en lecture seule, sur l'exception du 2026-12-12 :
* commandes : `rev-parse`, `log`, `show --stat`, `diff-tree`, `ls-tree`, `hash-object` sans écriture ;
* `ls-remote` non interactif ;
* un clone jetable, sans le contenu des fichiers, hors du dépôt (`D:\radiza-controle-w1`).

Aucun `fetch` dans le dépôt : les références locales de `main` restent en retard (`473d45b`).

* **Déploiement** :
  * `main` sur GitHub vaut `6b7988e` (PR n° 5). Son contenu est identique à `eb97573`, dont les 408 entrées sont exactement la liste validée (empreinte `7837e66a…`).
  * Code publié comparé à la copie Node 24 : 582 fichiers sur 589 identiques ; les 7 écarts sont des documents modifiés après la copie.
* **Production** :
  * `/auth/confirm` répond en `no-referrer` (A-1) ; aucune erreur applicative ; en-têtes de sécurité présents ; 404 sur une route inexistante.
  * Fichiers JavaScript publics : mêmes tailles que le build local ; seuls les identifiants internes diffèrent.
* **Journaux Supabase (00:40–01:16 UTC)** :
  * aucune erreur PostgreSQL ;
  * un 404 attendu sur `create_campaign_with_destinations` (MP-4 non appliquée), suivi du repli du Web (201) ;
  * 3 refus `refresh_token_not_found` avant une connexion, compatibles avec S-06 sans le prouver.
* **Sécurité, vue d'un visiteur** :
  * notes privées : 401 (42501) ;
  * ancienne colonne `notes` : 12 produits, 0 note ; le catalogue est lu sans cette colonne ;
  * dépôts : 401 ;
  * commandes, revendeurs, profils, demandes, notifications : 0 ligne ;
  * espaces sans session : renvoi vers `/login` ;
  * seule la clé `anon` figure dans les fichiers publics.
* **Historique et alertes** : 37 migrations ; la 036 n'est pas appliquée. Security Advisor : 1 erreur, 37 avertissements, 1 information, identique au 2026-12-11.
* **`controle-035.sql`** : non exécuté. Il ne fait que lire, mais `execute_sql` demande une autorisation individuelle ; ce contrôle est facultatif.

**Correction du § 22.10 et de la procédure W1 (§ 9).**
* `c0b4889` avait déjà été fusionné dans `main` le 2026-11-20 (PR n° 4, commit de fusion `0bff73a`).
* Le § 22.10 reposait sur des références locales périmées : « jamais fusionné », environ 597 fichiers dans la PR, `main` = `473d45b`. La PR n° 5 ne portait que le commit W1.
* Le point de retour arrière de W1 est le déploiement de production précédent, **probablement `0bff73a`**, à relever dans Vercel.
* Le § 22.10 a été annoté en place, et la procédure W1 corrigée aux § 0, 3, 9, 10 et 11 (autorisations du 2026-12-12).

### 23.2 Recette Web de W1 (porteur du projet)

| Parcours | Déclaration du porteur du projet | Journaux Supabase (lus jusqu'à 01:16 UTC) |
| :--- | :--- | :--- |
| Création de campagne (Société) | Validé | Confirmé : 404 de MP-4 attendu, repli direct, ouverture avec notification |
| Commandes : création et gestion | Validé | Confirmé : 2 commandes, 3 changements de statut |
| Confirmation de livraison par QR | Validé | Postérieur à 01:16 UTC : déclaration seule |
| Annulation de commande | Validé | Postérieur à 01:16 UTC : déclaration seule |
| Connexions, espaces Société et Revendeur | Validé | Confirmé |
| Notes privées : création, rechargement, modification, suppression du contenu | Validé (recette complémentaire) | Postérieur à 01:16 UTC : non relu |
| Demandes des revendeurs : création, modification, annulation | Validé (recette complémentaire) | Postérieur à 01:16 UTC : non relu |
| Profil et adresse publique de la Société | **En réserve** (décision du 2026-12-12), sans retarder G2 ; comportement inchangé | — |

Lots P, 6B, 7, finitions et A5 (option A, ADR-092) : leur validation un à un est toujours attendue.

### 23.3 Risques avant G2 : acceptés temporairement, non résolus

Analyse détaillée présentée au porteur du projet le 2026-12-12 : S-04, S-06, S-09, S-10, S-12, vue agrégée, mots de passe, SMTP. Aucun de ces risques ne bloque une connexion **en lecture**, car le mobile utilise la même clé publique et les mêmes règles RLS que le Web. **Le verrou du mobile n'en résout aucun** : ils restent ouverts côté base et côté Web, et restent suivis jusqu'à leur correction.

| Risque | Pourquoi accepté | Conséquence possible | Lot correctif | Interdit de passer |
| :--- | :--- | :--- | :--- | :--- |
| S-04 : écriture directe dans `demands` | Données d'essai ; le mobile passe par fonction seulement, et c'est verrouillé | Un revendeur connecté peut contourner les contrôles du Web | MP-3a, puis W2, puis MP-3b | G3 sans MP-3a ni W2 ; G5 sans MP-3b |
| S-06 : middleware Web jamais compilé | Aucune donnée exposée ; le mobile n'est pas concerné | Rafraîchissement de session Web fragile | Lot S-06 (option A, ADR-092) | G5 |
| S-09, S-10 : fonctions `SECURITY DEFINER` ouvertes aux visiteurs | Fuite d'un oui ou d'un non ; données d'essai | Savoir si un revendeur a commandé sur une production | 038, en tête de la phase 3 | MP-5 ; G5 |
| S-12 : zones de livraison lisibles par tous | Peu sensible | Zones visibles hors contexte | MP-6 | G5 |
| Vue agrégée des demandes (alerte du Security Advisor) | Agrégats anonymisés | Lecture qui contourne la RLS | Décision § 5.3 n° 4 et n° 10 | G5 |
| Mots de passe : 6 caractères minimum, pas de contrôle des fuites (plan gratuit) | Comptes d'essai | Mots de passe faibles possibles | Offre Pro, ou 8 caractères et classes de caractères imposées | Premier utilisateur réel |
| SMTP intégré (2 e-mails par heure) | Aucune inscription en G2 | E-mails d'inscription peu fiables | SMTP personnalisé | Premier utilisateur réel |
| Projet unique avec données d'essai | Aucun utilisateur réel | Tout essai d'écriture crée des données en production | Environnement d'essai durable | Tout lot d'écriture sans accord ; G5 |
| Notifications ouvertes restant non lues | Effet voulu du verrou | Compteur de non-lus inchangé | Lot d'écriture des notifications | — |

### 23.4 G2 : décisions et lot mobile

* **Autorisation** (ADR-094, décision 1) : « Je valide G2, dans le cadre d'une première connexion mobile contrôlée à Supabase, avec les comptes et données de test existants ». Aucun compte ni aucune donnée créés ; Expo Go conservé ; G3 et G5 inchangées.
* **Lot G2** (code mobile seulement ; détail au guide § 7.17) :
  * verrou des écritures (`writeGate.ts`) ;
  * messages d'erreur (`UNMASKED_CODES`) ;
  * D-21 ;
  * audit du schéma ;
  * résultat : 360/360, TypeScript 0 erreur.
* **D-21 validée** le 2026-12-12 (décision 3) ; comportement et tests conservés.
* **Verrou maintenu** pendant toute la première séance (décision 2).
* **`mobile/.env.local`** créé par l'agent le 2026-12-12 (décision 5), avec le script hors dépôt `D:\radiza-mobile-env\creer-env-mobile.mjs`.
  * Le script s'arrête sans rien écrire si la source est absente, incomplète ou ambiguë, ou si la destination existe déjà.
  * Résultat : trois variables, valeurs identiques à la source, aucune variable sensible, fichier du Web inchangé, fins de ligne LF.
  * Vérificateur : aucune alerte.
  * Exclusion Git : règle `mobile/.gitignore:34` (`.env*.local`), confirmée par une seule commande en lecture seule (`git check-ignore -v --no-index`), sur demande explicite.
* **Commandes de démarrage vérifiées** (guide § 7.17) :
  * `expo` est installé localement dans `mobile/node_modules` ;
  * Expo charge `.env.local` en mode développement ;
  * le garde-fou reconnaît le processus de `npx expo start --clear`.

  Le lancement est réservé au porteur du projet.

### 23.5 États de G2

| État | Situation |
| :--- | :--- |
| 1. G2 préparée côté code | **Atteint** le 2026-12-12 |
| 2. G2 en attente de la configuration locale et des essais réels | Atteint le 2026-12-12 : configuration locale faite et vérifiée, séance d'essai faite par le porteur du projet |
| 3. G2 validée | **Atteint le 2026-12-12** (ADR-095) : journaux de la séance analysés, aucune anomalie bloquante ; validation sur l'instruction écrite du porteur du projet donnée avant l'analyse (§ 24.1) |

Mise à jour du 2026-12-12 : la recette de **consultation** du mobile est terminée et validée. La recette des **écritures** du mobile n'est pas commencée ; le verrou reste en place.

### 23.6 Après la séance d'essai (à faire)

1. **Le porteur du projet fait la séance** : guide § 7.17, essais 1 à 9 et A à D (comparaison avec le Web, verrou, bouton retour d'Android, les deux espaces). Il transmet ensuite les résultats avec les heures exactes de début et de fin.
2. **L'agent lit les journaux Supabase de la fenêtre** (`query_logs`, lecture seule : API, Auth, PostgreSQL) et relit le Security Advisor.
   * Attendu :
     * `GET` sur les tables ;
     * `POST /rest/v1/rpc/` pour les 3 fonctions de lecture seulement ;
     * jetons de connexion et de rafraîchissement ;
     * déconnexion.
   * Interdit :
     * toute écriture de table (`POST`, `PATCH` ou `DELETE` sur `/rest/v1/`) ;
     * toute autre fonction ;
     * toute erreur 5xx.
3. **Rapport de recette G2** : résultats, anomalies, corrections. G2 passe à l'état 3 quand le porteur du projet valide ce rapport.

Arrêt immédiat de la séance si :
* une écriture apparaît ;
* l'application plante ;
* une session s'ouvre avec un mauvais mot de passe ;
* un écran protégé reste accessible après la déconnexion ;
* les données diffèrent de celles du Web.

### 23.7 Phase 3 : préparation en parallèle, sans application

* **Ordre** : 038 → MP-6 → MP-2 → MP-5 → MP-3a → MP-4 → W2 → MP-3b. La 038 doit précéder MP-5.
* **Fichiers** : prêts dans `supabase/pending/` (036, 038 à 044), non appliqués.
* **Avant toute séance** : nouvelle vérification de chaque fichier contre les types de production du 2026-12-12 et sur le banc.
* **Autorisation** : chaque application demande une autorisation distincte (porte G3).
* **Suivi** : les constats S-01 à S-15 restent suivis jusqu'à leur correction.

**Préparation du 2026-12-12 (locale, aucune base distante, aucune migration appliquée)** :
* **Vérification statique : 0 alerte.** Script `D:\radiza-mission-a\phase3\verifier-phase3-statique.cjs`, résultat `2026-12-12_verification-statique.txt`.
  * 034, 035 et 037 ne touchent aucun objet de la chaîne : chaque migration part toujours de la définition en production (37 migrations).
  * 038 : 7 fonctions redéfinies, à partir des définitions de 021, 030, 031 et 032. Le retour arrière rétablit des corps et des attributs identiques.
  * MP-6 : la politique remplacée existe (008).
  * MP-2 : départ 027 ; retour identique.
  * MP-5 : part de la garde de la 038 et n'ajoute qu'un contrôle (B5). Son retour rétablit la garde de la 038 : l'ordre 038 → MP-5 est confirmé.
  * MP-3a (4 fonctions) et MP-4 (1 fonction) : fonctions nouvelles, absentes de la production ; toutes les colonnes écrites existent.
  * MP-3b : vérifie la présence de MP-3a avant d'agir. Son retour est exact, car la 030 avait déjà retiré toute écriture à `anon`.
  * Préalable de MP-2 : seul `complete_user_onboarding` insère dans `resellers`. Aucune insertion dans l'enregistrement en vigueur (027), le Web, les scripts ou le mobile.
  * W2 : le Web publié avec W1 n'emploie le chemin direct que si la fonction est absente (PGRST202, 42883). Une fois MP-3a et MP-4 appliquées, il passera par les fonctions sans nouveau déploiement. « W2 vérifié » signifiera : constater dans les journaux, avant MP-3b, que les écritures passent par les fonctions.
* **Banc complet préparé, non lancé** : `D:\radiza-mission-a\banc-phase3.ps1`, syntaxe vérifiée.
  * Contenu : image de la production (37 migrations) ; chaîne entière, avec 14 fichiers de tests à chaque état ; retours arrière comparés par empreinte.
  * Lancement après la séance d'essai G2 : Expo tournait (marge de mémoire 1 749 Mo). Le script refuse de démarrer si Expo tourne ou si la marge est faible.
* **À autoriser pour la séance de la phase 3** (lectures par `execute_sql`) :
  * relecture des définitions en production (relevé 04) ;
  * inventaire des campagnes en défaut pour MP-5 (contrôle D-10).
* **Écritures mobiles** : MP-3a et MP-4 ne les ouvrent pas. Le verrou G2 reste en place jusqu'à un lot autorisé (G3).

### 23.8 Réserves et points ouverts

* Profil et adresse publique de la Société : essais Web en réserve.
* Lots P, 6B, 7, finitions et A5 : validation un à un attendue.
* `controle-035.sql` : non exécuté (facultatif).
* Feuille de route d'intégration : § 10.5 et ligne D-21 du § 17 mis à jour le 2026-12-12, sur la seconde autorisation du même jour (D-21 rendue ; G2 à l'état 2 sur 3).
* Aucune écriture mobile avant un lot autorisé. Une proposition est attendue après la recette G2 (commandes, profils, notifications) ; ce lot créerait des données d'essai en production.

---

## 24. G2 validée, exécution de la phase 3 (2026-12-12)

### 24.0 Réalisé

| Étape | Résultat |
| :--- | :--- |
| Séance d'essai sur le téléphone (porteur du projet, Expo Go) | Connexions Société et Revendeur réussies ; tous les écrans parcourus ; « Tout fonctionne comme prévu » ; aucune écriture n'est passée |
| Analyse des journaux Supabase (agent, lecture seule) | Lectures et 2 des 3 fonctions autorisées seulement ; aucune écriture ; aucune erreur (§ 24.1) |
| G2 | **Validée, état 3 sur 3** (ADR-095) |
| Phase 3 | Exécution commencée par la 038, en local (§ 24.2) |

### 24.1 Rapport de recette G2

**Fenêtre et sources.**
* Fenêtre analysée : 2026-12-12, de 03:30 à 22:25 UTC.
* Outil : `query_logs`, en lecture seule. Sources : API (`edge_logs`, 177 lignes), Auth (21 lignes et 11 événements d'audit), PostgreSQL (21 lignes).
* Garde-fou Expo actif de 03:45 à 04:03 UTC (04:45 à 05:03, heure locale). La marge de mémoire est restée entre 1 750 et 1 990 Mo, l'espace libre de C: entre 1 786 et 2 277 Mo.
* Aucun identifiant de compte, aucune adresse e-mail et aucune clé n'ont été affichés ni consignés.

**Requêtes par client.**

| Client | Requêtes | Heures (UTC) | Nature |
| :--- | :--- | :--- | :--- |
| Mobile (`supabase-js/2.120.0`, React Native) | 144 | 03:52–04:03 et 19:46–19:53 | Lectures, connexion, déconnexion, 2 fonctions autorisées |
| Android sans en-tête client | 16 | 03:52–04:02 | `GET` d'images publiques du stockage (200) |
| Web (`supabase-ssr/0.5.2`, serveur de production) | 17 | 03:46 et 19:43 | 5 rafraîchissements et 11 lectures, puis 1 rafraîchissement refusé (O-3) ; aucune écriture |

**Sessions du mobile.** Deux comptes distincts ont été identifiés par comparaison, sans afficher leur identifiant.

| Période (UTC) | Compte | Requêtes | Fin |
| :--- | :--- | :--- | :--- |
| 03:52:15 – 03:56:55 | Revendeur | 65 : 49 `GET`, 2 `HEAD`, 12 appels `get_campaigns_available_quantity`, connexion, déconnexion | Déconnexion (204) |
| 03:57:10 – 04:03:42 | Société | 46 : 39 `GET`, 4 `HEAD`, 1 appel `get_productions_campaign_availability`, connexion, déconnexion | Déconnexion (204) |
| 19:46:05 – 19:53:02 | Revendeur | 33 : 27 `GET`, 5 appels `get_campaigns_available_quantity`, connexion | Pas de déconnexion (O-1) |

**Contrôle par rapport au § 23.6.**

| Attendu ou interdit | Constat |
| :--- | :--- |
| `GET` (et `HEAD`) sur les tables | 115 `GET`, 6 `HEAD`, tous en 200 |
| `POST /rest/v1/rpc/` pour les 3 fonctions de lecture seulement | `get_campaigns_available_quantity` 17, `get_productions_campaign_availability` 1 ; `lookup_order_for_delivery` jamais appelée (O-2) ; **aucune autre fonction** |
| Jetons de connexion et de rafraîchissement | 3 connexions par mot de passe (200) ; aucun rafraîchissement du mobile, les sessions étant courtes |
| Déconnexion | 2 déconnexions (204), de portée locale (`auth.ts:200`) : la session Web du même compte n'est pas touchée |
| Écriture de table (`POST`, `PATCH`, `PUT`, `DELETE` sur `/rest/v1/`) | **Aucune** |
| Écriture dans le stockage | **Aucune** |
| Inscription, récupération de mot de passe, modification de compte | **Aucune** (Auth : seulement connexions, déconnexions et rafraîchissements du Web) |
| Erreur 4xx ou 5xx venant du mobile | **Aucune** |
| Erreur PostgreSQL | **Aucune** : seulement des points de contrôle périodiques, et une coupure de connexion à 04:40:01 juste après un point de contrôle forcé, hors de toute activité du mobile (plateforme) |

**Base après la séance.**
* Security Advisor : 1 erreur (vue agrégée des demandes), 37 avertissements (8 fonctions `SECURITY DEFINER` ouvertes à `anon`, 28 à `authenticated`, protection des mots de passe), 1 information. Identique au 2026-12-11.
* Historique : 37 migrations (dernière : `20261124000037`).

**Observations, aucune bloquante.**
* **O-1** : la session du soir (19:46–19:53 UTC, compte Revendeur) s'est déroulée sans garde-fou et sans déconnexion. La session reste donc enregistrée sur le téléphone. Elle ne contient que des lectures. **Confirmée le 2026-12-13 par le porteur du projet** : c'était bien lui.
* **O-2** : `lookup_order_for_delivery` (recherche d'une commande par le scanner ou par une saisie) n'a pas été appelée. C'est une lecture, à essayer lors d'une prochaine séance.
* **O-3** : un rafraîchissement de session a été refusé à 19:43 UTC (`400 refresh_token_not_found`). Il vient du **Web** de production, pas du mobile, dont la déconnexion est de portée locale. Cause probable : un ancien cookie du navigateur, ou le rafraîchissement fragile lié à S-06. Ce n'est pas prouvé ; le point reste suivi avec S-06.
* **O-4** : les notifications ouvertes restent non lues. C'est l'effet voulu du verrou (§ 23.3).
* Les écritures bloquées par le verrou ne quittent pas le téléphone. Leur absence dans les journaux est donc attendue et concorde avec la déclaration du porteur du projet.

**Conclusion.**
* Le mobile n'a exécuté que des lectures, des connexions, des déconnexions et 2 des 3 fonctions autorisées. Aucune écriture non autorisée.
* **G2 est validée (état 3 sur 3, ADR-095)**, sur l'instruction écrite du porteur du projet donnée avant l'analyse.
* La validation de G2 ne résout aucun risque du § 23.3 et n'autorise rien au titre de G3 ou de G5.

### 24.2 Phase 3, lot 1 : la 038 (travail local du 2026-12-12)

**Ordre confirmé** : 038 → MP-6 → MP-2 → MP-5 → MP-3a → MP-4 → W2 → MP-3b. Le premier lot exécutable est la 038 : elle doit précéder MP-5, ne dépend d'aucun client et ne change aucun parcours légitime.

**Fait en local** (aucune base distante, aucune migration appliquée). Les fichiers sont dans `D:\radiza-mission-a\phase3\`.

| Élément | Fichier (SHA-256 abrégé) | État |
| :--- | :--- | :--- |
| Empreintes attendues : md5 du corps de chaque fonction de la chaîne, dans l'état attendu aujourd'hui (37 migrations) puis après chaque étape | `empreintes-attendues.cjs` (`e07a6624…8bd5`), résultat `2026-12-12_empreintes-attendues.txt` (`06760d48…506d`) | Fait. 8 fonctions existantes, 5 absentes attendues (MP-3a, MP-4) |
| Relecture du schéma réel des objets de toute la chaîne : 13 fonctions (empreinte, attributs, droits), politiques de `campaign_delivery_zones`, droits de `demands`, contrainte de MP-5, déclencheurs de `campaigns`, contrôle D-10 (comptage seulement), historique | `phase3-lecture-schema-reel.sql` (`bade0f5a…242b`) | Prêt, **lecture seule, non exécuté** : `execute_sql` à autoriser |
| Test d'accès de la 038 en production, avant puis après : S-09 en visiteur, S-10 pour un revendeur, non-régression pour le revendeur lui-même et pour un membre de la société. Il ne renvoie que des booléens ; dernière colonne `aucune_ecriture` | `acces-038-production.sql` (`a9c31f88…d6fe`) | Prêt, **lecture seule, non exécuté** : à autoriser, une fois avant et une fois après. Toutes les colonnes lues existent dans les types de production |
| Ligne d'historique : refuse si la 038 n'est pas effective (empreinte des 7 fonctions), si elle est déjà inscrite, ou si l'historique n'a pas 37 lignes | `historique-038.sql` (`b5e3c425…1cc7`) | Prêt, non exécuté |
| Retrait de la ligne d'historique (retour arrière ; `DELETE` refusé par le connecteur : SQL Editor) | `retour-historique-038.sql` (`383dd1dd…b924`) | Prêt, non exécuté |
| Banc complet de la chaîne | `D:\radiza-mission-a\banc-phase3.ps1` | **Non lancé** : marge de mémoire de 1 147 à 1 410 Mo, sous le seuil de 1 500 Mo du script. Aucune application du porteur du projet fermée ; seuil non abaissé |

**Fiche de la 038.**

| | |
| :--- | :--- |
| Fichier | `supabase/pending/20261203000038_security_definer_hardening.sql` (`874d91bf…9431`) |
| Effet | 7 fonctions `SECURITY DEFINER` redéfinies par `CREATE OR REPLACE`, signatures, droits et propriétaire inchangés : S-09 (`reseller_has_order_*` : faux pour un autre revendeur et pour un visiteur), S-10 (`get_campaign_stock_summary` réservée aux membres et à l'administration), OBS-1 à OBS-4. Aucune table, aucune donnée, aucune politique touchée |
| Départ attendu | Corps identiques aux définitions de 021, 030, 031 et 032 (vérification statique : 0 alerte). **À prouver sur la production** par la relecture (empreintes de l'état « aujourd'hui ») |
| Exécution | `execute_sql`, le fichier entier en un seul appel (une transaction ; méthode d'ADR-090). Le fichier ne contient ni `DROP` ni `DELETE` au premier niveau |
| Contrôles après | Relecture : les 7 empreintes « après 038 » ; attributs et droits inchangés. Test d'accès : S-09 faux, S-10 refusé, non-régressions conformes, `aucune_ecriture`. Web, par le porteur du projet : fiches de production d'un revendeur, proposition d'une société, commande depuis une proposition, création de campagne, recherche d'une commande par numéro |
| Test complet | `supabase/tests/security_definer_hardening_038_test.sql` (`f9cdfe53…65a3`) : **banc seulement**, il crée des lignes d'essai (attendu : 19/19 après la 038) |
| Historique | `historique-038.sql` → 38 lignes |
| Retour arrière | `retour-historique-038.sql` (SQL Editor), puis `20261203000038_security_definer_hardening.rollback.sql` (`32d08332…50a5`) : rétablit les définitions d'origine, donc les fuites. Seulement en cas de panne bloquante |
| Effet sur les clients | Aucun attendu : aucun client ne lit le jeton du QR renvoyé à la société ni n'appelle `get_campaign_stock_summary`. Les politiques passent `auth.uid()` aux fonctions S-09, donc un revendeur garde sa propre réponse |

**Déroulé proposé.**

| Ordre | Opération | Exécutant | Autorisation |
| :---: | :--- | :--- | :--- |
| 1 | Banc complet (37 migrations, chaîne entière, retours arrière) | Agent, en local | Marge de mémoire d'au moins 1 500 Mo (D-P3-2) |
| 2 | Relecture du schéma réel et test d'accès « avant » | Agent, `execute_sql` en lecture | Une autorisation par requête |
| 3 | Sauvegarde du jour (kit A, R: monté) | Porteur du projet (mots de passe), agent pour les contrôles | D-P3-1 |
| 4 | **038** | Agent, `execute_sql` | « J'autorise la 038 » |
| 5 | Relecture et test d'accès « après » ; contrôles Web | Agent (lecture) ; porteur du projet (Web) | Une autorisation par requête |
| 6 | Ligne d'historique, puis déplacement du fichier vers `supabase/migrations/` | Agent | Autorisation de l'inscription |

Arrêt immédiat, sans nouvel essai, si :
* une empreinte de départ diffère ;
* l'exécution renvoie une erreur ;
* un contrôle après n'est pas conforme ;
* le Web tombe en panne.

**Décisions à rendre.**
* **D-P3-1** : préalables du jour de la 038. Recommandation :
  * sauvegarde du jour (règle de fraîcheur, D-01) ;
  * relecture ciblée (`phase3-lecture-schema-reel.sql`) à la place du relevé complet et de la comparaison C2, puisque la 038 ne touche que 7 fonctions.
* **D-P3-2** : banc complet. Il faut libérer environ 400 Mo de mémoire en fermant des onglets ou des applications, ou autoriser un seuil plus bas. Recommandation : libérer de la mémoire et garder le seuil.
* **D-P3-3** : contrôles Web après la 038 :
  * soit en consultation seulement ;
  * soit avec une proposition et une commande sur les comptes d'essai existants, ce qui créerait des données d'essai.
* **D-P3-4** : correction des coordonnées des sociétés (`inventaire_contacts_societes.sql`, puis V1 ou V2). Le dossier de la séance 2 (§ 1.1) la plaçait entre MP-2 et MP-5. Elle est absente de l'ordre du 2026-12-12 : faut-il la garder à cette place ou la reporter ? Elle n'est pas bloquante pour la 038.
* **C-5** (dossier de la séance 2) : MP-2 porte le numéro 039 et MP-6 le numéro 040, mais MP-6 s'applique avant. À consigner ; aucune renumérotation sans accord.

**Lectures exécutées le 2026-12-13 vers 00:40 UTC** (autorisation du porteur du projet ; `execute_sql`, lecture seule). Résultats enregistrés dans `D:\radiza-mission-a\phase3\resultats\`.

1. **Relecture du schéma réel** (`phase3-lecture-schema-reel.sql`, `bade0f5a…242b`) : **conforme, 0 écart sur 13 fonctions**.
   * Les 8 fonctions existantes ont exactement l'empreinte de l'état « 37 migrations ». Leurs attributs concordent : `SECURITY DEFINER`, volatilité, `search_path`.
   * Les 5 fonctions de MP-3a et MP-4 sont absentes.
   * **Le point de départ de toute la chaîne est donc prouvé sur la production** : 038, MP-2 et MP-5 partent bien des définitions attendues.
   * Droits :
     * `reseller_has_order_*` : `EXECUTE` pour `PUBLIC`, `anon` et `authenticated` ; la 038 les conserve et corrige le corps ;
     * `guard_campaign_business_rules` : `postgres` et `service_role` seulement ;
     * autres fonctions : `authenticated`.
   * Contrainte de MP-5 absente. **D-10 : 0 campagne en défaut sur 18.**
   * Politiques de `campaign_delivery_zones` (`_manage` et `_select`) et 3 déclencheurs de `campaigns`, tous actifs : empreintes relevées, à comparer au banc.
   * Droits de `demands` : `anon` lecture seule ; `authenticated` lecture, insertion, mise à jour et suppression. Aucune politique `DELETE` ni `ALL` dans les migrations : la RLS refuse donc toute suppression, et MP-3b n'a pas à y toucher.
   * Historique : 37 lignes, dernière `20261124000037`.
2. **Test d'accès « avant »** (`acces-038-production.sql`, `a9c31f88…d6fe`) : données trouvées ; `aucune_ecriture` = vrai.

| Contrôle | Avant la 038 (observé) | Attendu après la 038 |
| :--- | :--- | :--- |
| S-09 : un visiteur interroge `reseller_has_order_on_company_product` sur un revendeur | **vrai (fuite confirmée)** | faux |
| S-09 : un visiteur interroge `reseller_has_order_or_demand_on_production` | **vrai (fuite confirmée)** | faux |
| NR : le revendeur sur lui-même | vrai | vrai |
| S-10 : un revendeur lit les volumes d'une campagne d'une autre société | **volumes lus (fuite confirmée)** | refus |
| NR : un membre de la société lit ses volumes | volumes lus | volumes lus |

**Constat** : les fuites que la 038 doit fermer existent bien en production, et le test sait les détecter. Le banc complet reste à faire : à 00:40 UTC, la marge de mémoire était de 1 178 Mo, sous le seuil de 1 500 Mo.

**Banc complet exécuté le 2026-12-13 vers 01:30 UTC** (`banc-phase3.ps1`, PostgreSQL 17 local jetable, aucune connexion à Supabase).
* **Conditions** : lancé à la demande du porteur du projet (« lance le banc »), avec un seuil abaissé à 800 Mo, la marge mesurée étant de 1 009 Mo puis de 836 Mo au départ. Instance légère (`shared_buffers` 32 Mo) ; fichier d'échange géré par Windows ; C: 5 Go libres ; Expo arrêté. Durée : 96 s. Marge revenue à 1 641 Mo ensuite. Banc détruit, aucun reste.
* **Résultat : conforme.** Sorties dans `D:\radiza-mission-a\sorties-phase3\` (bilan `00-bilan.txt`).

| Test | Image de la production (37 migrations) | Après sa migration, puis jusqu'à la fin de la chaîne |
| :--- | :--- | :--- |
| 038 | 10/19 (fuites présentes) | **19/19** dès la 038 |
| MP-6 | 4/9 | **9/9** dès MP-6 |
| MP-2 | 8/16 | **16/16** dès MP-2 |
| MP-5 | 3/12 (4/12 après la 038) | **12/12** dès MP-5 |
| MP-3a | 1/32 (fonctions absentes) | **34/34** dès MP-3a |
| MP-4 | 2/37 | **37/37** dès MP-4 |
| MP-3b | 4/8 (5/8 après MP-3a) | **8/8** dès MP-3b |
| OBS-4 ; lectures de la mission B ; onboarding AUTH-4.1 | 14/14 ; 90/90 ; 9/9 | 14/14 ; 90/90 ; 9/9 à chaque état |
| 030 ; 032 ; 035 ; dépôts (034) | ✅ ; ✅ ; ✅ ; ✅ | ✅ à chaque état |

* **Non-régression** : aucun test ne régresse d'un état à l'autre. Après MP-3b, aucune ligne d'échec ni d'erreur dans les 14 sorties.
* **Retours arrière** : les 7, dans l'ordre inverse, sans erreur. Chaque empreinte (fonctions, politiques, déclencheurs, contraintes, droits) est **identique** à celle de l'état d'avant. L'état final est identique à l'image de la production, et la batterie y retrouve exactement les résultats du départ.
* **Bilan** : la chaîne entière est vérifiée sur l'image à 37 migrations, et son point de départ est prouvé en production (relecture ci-dessus). **La 038 est prête à être appliquée**, sous réserve de D-P3-1 (sauvegarde du jour) et d'une autorisation explicite.

### 24.3 038 appliquée en production (2026-12-13, ADR-096)

| Étape (UTC) | Résultat |
| :--- | :--- |
| Autorisation | « Sauvegarde faite, j'autorise la 038 » (porteur du projet) |
| Recherche de la sauvegarde du jour (lecture seule) | **Non trouvée** : dernière sur R: `2026-12-11_114757Z`, rien d'écrit sur R: depuis 6 h, aucun fichier de sauvegarde ailleurs. Application suspendue et question posée |
| Exception à D-01 | Accordée par écrit : « une exception à la règle D-01 pour appliquer la 038 sans sauvegarde datée d'aujourd'hui ». Vaut pour la 038 seulement |
| ~01:45 : **038** par `execute_sql` (fichier entier, `874d91bf…9431`) | Sans erreur |
| Relecture après | **Conforme** : 7 empreintes sur 7 « après 038 » ; attributs, droits, politiques, déclencheurs, contrainte de MP-5 (absente) et D-10 (0 sur 18) inchangés |
| Test d'accès après | **Conforme** : S-09 visiteur `false` / `false` ; S-10 revendeur `refus` ; revendeur sur lui-même `true` ; membre `volumes lus` ; `aucune_ecriture` vrai |
| Historique (`historique-038.sql`) | **38 lignes** |
| Fichier | Déplacé vers `supabase/migrations/` sans renommage, empreinte identique ; **38 fichiers = 38 lignes** ; le fichier de retour arrière reste dans `pending/` |
| Security Advisor ; journaux PostgreSQL 01:30–01:50 | Inchangé (1 / 37 / 1) ; aucune erreur |

Résultats bruts : `D:\radiza-mission-a\phase3\resultats\2026-12-13_application-038.json`.

**Fermés en production** : S-09, S-10, OBS-1 à OBS-4. L'alerte « fonction `SECURITY DEFINER` exécutable » demeure, car les droits sont conservés ; sa revue reste une condition de G5.

**Reste pour la 038** :
* ~~contrôles Web par le porteur du projet (D-P3-3)~~ : faits et conformes le 2026-12-13 (§ 24.4) ;
* mise à jour centralisée de `security-rules.md` et de l'audit.

**Suite** : MP-6 (prochaine, préparée et vérifiée au banc, § 24.6), sur autorisation distincte et avec la sauvegarde du jour (D-01). D-P3-4 est rendue : la correction reste dans le lot B (§ 24.5).

### 24.4 Validation fonctionnelle de la 038 (2026-12-13)

Le porteur du projet a fait trois contrôles Web (D-P3-3) :

| Contrôle | Résultat |
| :--- | :--- |
| Consultation des fiches de production côté Revendeur | Conforme |
| Consultation d'une proposition côté Société | Conforme |
| Recherche d'une commande par son numéro | Conforme |

Ses mots : « Tout fonctionne correctement. Tu peux donc consigner cette validation fonctionnelle de la 038 et poursuivre la phase 3. » Consigné dans ADR-096.

Deux contrôles de la liste D-P3-3 n'ont pas été faits, car ils écrivent en production : la commande depuis une proposition et la création de campagne. Ils passent par deux fonctions redéfinies par la 038 : `create_order_from_demand_response` et `guard_campaign_business_rules`. Ces deux chemins ne sont couverts que par le banc (19/19). Ils seront à observer à leur premier usage réel, dans les journaux.

### 24.5 Suite de la phase 3 en quatre grands lots ; dépendances vérifiées (2026-12-13)

**Organisation demandée par le porteur du projet** :
* lot A : MP-6 et les corrections associées ;
* lot B : MP-2, MP-5 et la correction des coordonnées des sociétés (D-P3-4) ;
* lot C : MP-3a et MP-4 ;
* lot D : W2 et MP-3b.

**Limites rappelées** :
* le développement, les audits, les tests et la documentation peuvent avancer ;
* MP-6 attend la sauvegarde du jour et une autorisation explicite ;
* chaque migration suivante, et toute modification de la base de production, attend une autorisation ;
* aucun compte ni aucune donnée d'essai en production ;
* aucun commit, push, merge ni déploiement.

**Dépendances vérifiées** (en-têtes des migrations, feuille de route § 9.3, banc v2) :

| Lot | Élément | Dépend de | État du prérequis |
| :--- | :--- | :--- | :--- |
| A | MP-6 (040) | 038 | Fait (ADR-096) |
| B | MP-2 (039) | W1 déployé (le Web transmet toujours le type) | Fait (W1 publiée le 2026-12-12) |
| B | Correction des coordonnées | MP-2 appliquée, inventaire, choix V1 ou V2, sauvegarde du jour | Rien de fait ; inventaire jamais exécuté |
| B | MP-5 (041) | 038 (garde reprise) ; D-10 = 0 | Faits : 038 appliquée ; D-10 : 0 campagne en défaut sur 18 (relecture du 2026-12-13) |
| C | MP-3a (042) | Aucune migration | — |
| C | MP-4 (044) | Aucune migration ; MP-5 conseillée avant (filet en base, modification de campagne) | MP-5 dans le lot B |
| D | Vérification de W2 | MP-3a appliquée ; Web W2 déployé | Code W2 déjà déployé dans W1 (repli sur l'ancien chemin seulement si la fonction manque) |
| D | MP-3b (043) | MP-3a appliquée ; W2 vérifié : aucun client déployé n'écrit directement dans `demands` | Garde intégrée à MP-3b et à son script d'historique |

**Ordre retenu** : A → B → C → D, sans changement de fond. Deux précisions :
1. **L'inventaire des coordonnées peut être lu dès maintenant.** C'est une lecture seule, sur autorisation, qui éclaire le choix V1 ou V2. Il sera relu juste avant la correction, pour fixer les nombres attendus, puisque la correction s'arrête au moindre écart. La correction elle-même vient obligatoirement après MP-2.
2. **MP-5 ne dépend pas de la correction**, qui touche `companies` alors que MP-5 touche `campaigns`. MP-2 et MP-5 peuvent donc être appliquées dans la même séance, avec deux autorisations distinctes. La correction peut se faire à la suite ou plus tard, dès que la variante est choisie.

**Ordre de l'historique (C-5)** : après la 040, puis la 039, l'historique ne suit plus l'ordre des numéros. C'est sans effet sur notre procédure manuelle ; aucune renumérotation sans accord. Les scripts d'historique ne dépendent pas de l'ordre (§ 24.6).

**Audit des écritures directes dans `demands`** (2026-12-13, code local identique au code déployé, aucun fichier `src/` modifié depuis W1) :
* Web : quatre écritures directes seulement, toutes dans le chemin de repli de `src/lib/actions/demands.ts` (création générale, création sur une production, modification, annulation). Ce chemin ne sert que si la fonction de MP-3a manque (`isMissingRpcFunction` : PGRST202 ou 42883). Après MP-3a, il ne sert plus.
* Mobile : les demandes passent par `db.rpc` (`mobile/src/services/supabase/demands.ts`), et le verrou des écritures reste fermé.
* Campagnes : `src/lib/actions/campaigns.ts` appelle `create_campaign_with_destinations`, avec le même repli.

**Décision attendue pour le lot D (D-P3-5)** : comment vérifier W2 ?
* **Option 1** : après MP-3a, le porteur du projet crée, modifie puis annule une demande sur le Web, avec un compte existant. L'agent vérifie dans les journaux que les fonctions répondent 200 et qu'aucune écriture directe dans `demands` n'apparaît. C'est la seule vraie recette, mais elle laisse une demande annulée en production : c'est donc une donnée d'essai, à autoriser.
* **Option 2** : audit du code (fait ci-dessus), puis journaux de l'usage réel seulement. Cette option ne crée aucune donnée, mais la preuve dépend d'un usage qui peut ne pas venir.

### 24.6 Lot A : MP-6 préparée et vérifiée (2026-12-13)

**Audit des lectures de `campaign_delivery_zones`** :
* Web : `src/lib/queries/campaigns.ts`, `feed.ts` et `publicCampaign.ts` ; `src/lib/actions/campaigns.ts` (insertion à la création ; comptage avant l'ouverture, par un membre).
* Mobile : `campaigns.ts`, `companyCampaigns.ts` et `feed.ts`.
* Après MP-6, un visiteur ou un revendeur ne lit que les zones des campagnes actives, et celles des campagnes où il a commandé. Un membre lit celles de sa société. C'est la règle de `campaigns_select` (017) et de `campaign_destinations_select` (018).
* **Aucune correction du code client n'est nécessaire.** La batterie `mission_b_lectures` (90/90) couvre les lectures du mobile à chaque état.

**Correction associée : forme de MP-6.** Le fichier passe de `DROP POLICY` + `CREATE POLICY` à `ALTER POLICY ... USING (...)`, de même que son retour arrière (`USING (TRUE)`). Raisons :
* le connecteur `execute_sql` a refusé `DROP` en séance 2 (037) ;
* la forme `ALTER` échoue franchement si la politique n'existe pas ;
* elle ne laisse aucun instant sans politique.

Nom, commande, rôles et mode permissif sont conservés ; seule la condition change. Les fichiers d'origine sont gardés dans `D:\radiza-mission-a\phase3\originaux\`. Les fins de ligne restent en CRLF, comme à l'origine.

**Pièces** (empreintes SHA-256) :

| Pièce | Empreinte |
| :--- | :--- |
| `supabase/pending/20261203000040_mp6_zones_livraison_visibilite.sql` (forme `ALTER`) | `5a94a323…56c5` |
| `…040_mp6_zones_livraison_visibilite.rollback.sql` (forme `ALTER`) | `90f54e7c…c3b3` |
| `originaux\mp6-original-drop-create.sql` / `.rollback.sql` | `f63fcb9b…` / `2915d56a…` |
| `acces-mp6-production.sql` : test d'accès, lecture seule, comptages seulement | `8bf01c78…bd10` |
| `lecture-historique-garde.sql` : l'historique satisfait-il la garde ? (lecture seule) | `8cd099a1…f8ae` |
| `phase3-lecture-schema-reel.sql` : relecture, inchangée | `bade0f5a…242b` |
| `historique-040.sql` / `retour-historique-040.sql` | `b18a8723…132c` / `d7608e07…1758` |
| `historique-039`, `-041`, `-042`, `-044`, `-043.sql` (lots B à D) | `14a5c7c5…9fbc`, `4af2b0e7…71c3`, `b16ec7c1…6243`, `95dffb32…7dd4`, `ffa6777a…3711` |
| `generer-historiques.cjs` : génère les douze scripts d'historique, la lecture de garde et l'historique imité du banc | `23949cd5…4850` |
| `D:\radiza-mission-a\banc-phase3-v2.ps1` ; `empreinte-schema-droits-v2.sql` | `1d2a2c4d…6283` ; `f9a944e8…ba4c` |
| Bilan du banc : `D:\radiza-mission-a\sorties-phase3-v2\00-bilan.txt` (188 fichiers de sortie) | `09173d7f…1014` |

**Scripts d'historique : une garde qui ne dépend pas de l'ordre des lots.** Chaque script refuse d'inscrire sa ligne dans cinq cas :
* la ligne est déjà inscrite ;
* l'historique contient une ligne inconnue (versions admises : les 38 fichiers rangés et les six versions de la phase 3) ;
* une des 38 lignes rangées manque ;
* un prérequis n'est pas inscrit (038 pour la 040 et la 041 ; 042 pour la 043) ;
* la migration n'est pas effective. Les preuves :
  * 040 : condition de la politique ;
  * 039, 041, 042, 044 : empreintes des fonctions ;
  * 041 : contrainte présente et validée ;
  * 044 : `SECURITY INVOKER` ;
  * 043 : aucun droit `INSERT` ni `UPDATE` sur `demands` pour anon et authenticated.

Le marqueur reste celui de la 038. Le retrait d'une ligne passe par `DELETE` (SQL Editor), seulement en cas de retour arrière.

**Banc v2** (2026-12-13, 02:15–02:24 UTC, trois passages ; le dernier fait foi, 119 s, marge de 1 716 Mo avant et 1 805 Mo après, Expo arrêté) :

| Contrôle | Résultat |
| :--- | :--- |
| Base de départ | 38 migrations du dépôt et historique imité de 38 lignes |
| Relecture du départ comparée à la production (relecture de 00:40 UTC et 7 empreintes de la 038) | **20 objets, 0 écart** : 13 fonctions (empreinte, attributs, droits), 2 politiques des zones, droits de `demands`, contrainte, 3 déclencheurs |
| Batterie au départ | 038 19/19 ; OBS-4 14/14 ; mission B 90/90 ; AUTH-4.1 9/9 ; 030, 032, 035 et dépôts ✅ ; tests des migrations à venir en échec attendu (MP-6 4/9, MP-2 8/16, MP-5 4/12, MP-3a 1/32, MP-4 2/37, MP-3b 4/8) |
| Test d'accès MP-6, base vide | Syntaxe conforme, aucune écriture |
| Test d'accès MP-6, jeu d'essai du test MP-6 (annulé) : 3 zones, dont 1 d'une campagne active | Avant : visiteur 3, revendeur 3 (attendu 1), membre 3, donc **fuite S-12 reproduite**. Après : visiteur **1**, revendeur **1**, membre **3** : **conforme** |
| Gardes des scripts d'historique | Ligne inconnue, ligne rangée absente, prérequis absent : **3 refus conformes** ; empreinte et historique intacts |
| **Équivalence des deux formes de MP-6** | Forme d'origine, puis retour d'origine (= départ), puis forme `ALTER` : **empreinte identique** à celle de la forme d'origine ; même politique `_select` (empreinte de condition `3a7d9b54…9358`), `_manage` inchangée (`0dcf6303…`) |
| Chaîne MP-6 → MP-2 → MP-5 → MP-3a → MP-4 → MP-3b | Pour chaque migration :<br>• historique refusé avant (« n'est pas effective ») ;<br>• application en code 0 ;<br>• inscription faite (39 à 44 lignes) ;<br>• deuxième inscription refusée (« déjà inscrite ») ;<br>• test de la migration en entier : 9/9, 16/16, 12/12, 34/34, 37/37, 8/8 ;<br>• aucune régression à aucun état |
| Six retours arrière (retrait de la ligne d'historique, puis fichier de retour) | **Empreinte et historique identiques** à l'état précédent, à chaque fois ; le retour `ALTER` de MP-6 rétablit exactement le départ |
| État final | Batterie et empreinte identiques au départ ; historique 38 lignes |

**Anomalies du banc** :
* Les deux premiers passages ont buté sur deux défauts du banc lui-même, corrigés : un transtypage dans l'empreinte v2, et le jeu d'essai qui doit être chargé par le superutilisateur local.
* Une seule anomalie reste, propre au banc : le test d'accès de la 038 échoue sur une base vide (identifiant vide converti en `uuid`). Il est sans objet en production, où il a réussi deux fois. Le test de MP-6 évite ce défaut (`nullif`).

**Empreinte attendue en production après MP-6** : condition de `campaign_delivery_zones_select` = `3a7d9b5446d9a66f7240aa95f9639358`. Le banc rend la même empreinte que la production pour les deux politiques actuelles, ce qui indique un texte de condition identique.

**Fiche d'application de MP-6** (rien n'est exécuté sans autorisation) :
1. **Préalables le jour même** :
   * sauvegarde du jour faite par le porteur du projet, puis **vérifiée sur R:** par l'agent ;
   * lectures autorisées : relecture du schéma, attendue identique à l'état « après 038 » ; `lecture-historique-garde.sql`, attendu 38 / 0 / 38 / vide ; test d'accès « avant », attendu : fuite visible si des campagnes non actives ont des zones.
2. **Application** : MP-6 par `execute_sql`, fichier entier, en un seul appel, en dehors de 23:45–00:20 UTC.
3. **Contrôles après** :
   * relecture : seule l'empreinte de `_select` change, et devient `3a7d9b54…9358` ;
   * test d'accès « après » : `anon_visibles = zones_actives`, `revendeur_visibles = revendeur_attendu`, `membre_visibles = membre_attendu`, aucune écriture ;
   * Security Advisor et journaux PostgreSQL.
4. **Historique** : `historique-040.sql`, soit **39 lignes** ; le fichier rejoint `supabase/migrations/`, soit 39 fichiers.
5. **Contrôle Web suggéré** au porteur du projet, en consultation seulement : fiche d'une campagne active vue par un visiteur, avec ses zones ; tableau de bord Société, avec ses campagnes et leurs zones.

**Retour arrière, sur décision seulement** : `retour-historique-040.sql` (SQL Editor), puis le fichier de retour de MP-6 (`ALTER POLICY ... USING (TRUE)`, sans `DROP`).

### 24.7 Décisions du porteur du projet sur le lot A, et préparation des lots B à D (2026-12-13)

**Décisions du porteur du projet** (message reçu après le rapport du lot A) :
* résultats du banc jugés satisfaisants ;
* organisation A → B → C → D **validée**, de même que les précisions sur MP-2 et MP-5 (§ 24.5) ;
* **MP-6 autorisée, dans cet ordre** :
  1. attendre sa nouvelle sauvegarde du jour ;
  2. vérifier sur R: sa présence et son intégrité ;
  3. faire les trois contrôles préalables, en lecture seule ;
  4. si tous sont conformes, appliquer MP-6 ;
  5. vérifier les droits d'accès après application ;
  6. inscrire l'historique et mettre à jour la documentation ;
* à la moindre anomalie : arrêt et présentation des résultats, aucune correction non autorisée ;
* **D-P3-5 rendue : option 2**, soit relecture du code et observation de l'usage réel, sans aucune demande créée en production ;
* les migrations suivantes gardent des autorisations distinctes ; aucune autre modification de la production ; aucun commit, push, merge ni déploiement.

**État de la sauvegarde** à 02:29 UTC : aucune nouvelle sauvegarde sur R: (dernière : `2026-12-11_114757Z`). R: est monté et sain, et aucun processus de sauvegarde ne tourne. MP-6 attend.

**Vérification d'intégrité prévue (étape 2)**, à faire dès que la sauvegarde est signalée :
* nouveau dossier `AAAA-MM-JJ_HHMMSSZ` daté du jour, sans fichier `.partiel` ;
* `A3-verifier.ps1 -Dossier <dossier>` relancé par l'agent, sans connexion. Il recalcule les empreintes, lit l'archive en entier et compare les deux formats ; **code 0 exigé** ;
* fichiers Storage attendus et présents (18 / 18 lors des sauvegardes précédentes) ;
* historique de 38 lignes dans l'archive, qui doit donc contenir la 038.

Pour que A3 donne 0, la configuration doit être remplie et scellée. Le 2026-12-11, l'agent l'avait remplie à la demande du porteur du projet, avec les fonctions de lecture du connecteur (méthode D-S2-3, champs non exposés laissés « À relever », D-03). Si le dossier `configuration` n'est pas scellé à l'arrivée de la sauvegarde, la vérification s'arrête sur ce constat, en attendant l'instruction du porteur du projet.

**Lot B préparé (local)** :
* **Variantes `execute_sql`** dérivées des deux scripts du dépôt, qui restent inchangés, par `D:\radiza-mission-a\phase3\deriver-contacts-execute-sql.cjs` (`adeebd7a…67e6`). Chaque appel `execute_sql` est une seule transaction, et le résultat rendu est celui de la dernière instruction. D'où :
  * `inventaire-execute-sql.sql` (`88a5ae63…9e4d`) : `BEGIN READ ONLY` remplacé par `SET LOCAL transaction_read_only = on` (lecture seule forcée), `ROLLBACK` final retiré ;
  * `correction-apercu-V1-execute-sql.sql` (`a2003c7e…0468`) et `correction-apercu-V2-execute-sql.sql` (`acd0ed93…2428`) : mode aperçu (nombres attendus nuls), lecture seule forcée ;
  * correction réelle, générée seulement après le choix de la variante et l'inventaire : `node deriver-contacts-execute-sql.cjs correction V1|V2 <adresses> <numéros> <sociétés>`. Sans `BEGIN` ni `ROLLBACK`, elle est validée à la fin de l'appel ; sa garde des nombres attendus annule tout au moindre écart.
* **Banc des coordonnées v2** (`D:\radiza-mission-a\banc-contacts-v2.ps1`, `0945e9f3…3a60`), sur 38 migrations, MP-2 et les sept sociétés d'essai du 2026-12-06. Chaque variante est jouée en une transaction, comme `execute_sql`. Résultat : **17 / 17 conformes, aucune anomalie, 39 s** (bilan `sorties-contacts-v2\00-bilan.txt`, `004d01d9…8d9e`) :
  * inventaire de la variante identique à celui du script du dépôt (16 lignes) ;
  * aperçus V1 (2 / 1 / 2) et V2 (3 / 3 / 4) identiques au banc du 2026-12-06 ;
  * la lecture seule forcée refuse bien une écriture ;
  * des nombres faux font refuser la correction, sans aucune valeur touchée ;
  * corrections V1 puis V2 conformes, avec des valeurs et des inventaires identiques au banc du 2026-12-06.
* **Contrôles après MP-2 et MP-5** : relecture du schéma, comparée à l'état attendu par `comparer-lecture.cjs` (ci-dessous) ; historique par `historique-039.sql` et `historique-041.sql` (§ 24.6).
* **Décisions à venir** : autorisation de lire l'inventaire ; choix entre V1 et V2 ; autorisation de la correction, qui écrit des données ; autorisations de MP-2 et de MP-5, chacune avec la sauvegarde du jour.

**Comparateur des contrôles « après »** (tous les lots) : `D:\radiza-mission-a\phase3\comparer-lecture.cjs` (`401d1baa…ca20`).
* Il confronte une relecture de production, enregistrée en JSON, à l'état attendu tiré du banc v2 : `phase3\attendus\lecture-<état>.txt`, de `depart` à `apres-MP-3b`. Les données réelles (D-10) et l'historique sont affichés sans être comparés.
* Validé dans les deux sens :
  * la relecture de production d'avant la 038 donne exactement les 7 écarts de la 038 ;
  * chaque état du banc donne 0 écart contre lui-même et l'écart exact contre l'état voisin.
* Changements attendus d'un état au suivant :
  * MP-6 : la politique `_select` ;
  * MP-2 : `complete_user_onboarding` ;
  * MP-5 : `guard_campaign_business_rules`, son déclencheur et la contrainte ;
  * MP-3a : les quatre fonctions de demande ;
  * MP-4 : `create_campaign_with_destinations` ;
  * MP-3b : les droits de `demands`.

**Lot C préparé** : rien à changer dans le code client.
* Le Web déployé appelle déjà `create_general_demand`, `create_production_demand`, `update_demand`, `cancel_demand` et `create_campaign_with_destinations`. Il ne revient à l'ancien chemin que si la fonction manque.
* Le mobile reste verrouillé en écriture.
* Contrôle en lecture ajouté à la fiche de MP-3a et de MP-4 : présence du déclencheur d'événement qui recharge le cache de l'API Supabase après une création de fonction (`pg_event_trigger`). Aucune migration ne recharge ce cache elle-même, mais les fonctions créées par les migrations précédentes (035, par exemple) ont été utilisables aussitôt.

**Lot D (option 2) : plan d'observation de W2**, en lecture des journaux, sur autorisation de chaque lecture :
* dès MP-3a appliquée, relever dans les journaux de l'API :
  * les appels `/rest/v1/rpc/create_general_demand`, `create_production_demand`, `update_demand` et `cancel_demand`, avec leur statut ;
  * toute écriture directe `POST` ou `PATCH` sur `/rest/v1/demands`, qui ne devrait plus jamais apparaître ;
* même relevé pour les campagnes après MP-4 (`create_campaign_with_destinations` ; aucune insertion directe dans `campaigns`).
* **Critère proposé pour « W2 vérifié »**, à valider par le porteur du projet au moment du lot D :
  1. MP-3a appliquée et contrôlée ;
  2. audit du code déployé confirmé (§ 24.5) ;
  3. aucune écriture directe dans `demands` dans les journaux depuis MP-3a ;
  4. si un usage réel a eu lieu, appels aux fonctions en 200.

  Sans usage réel, la preuve repose sur l'audit et sur le banc (34 / 34). MP-3b garde son autorisation distincte.

### 24.8 Lot A exécuté : sauvegarde du jour et MP-6 appliquée (2026-12-13, ADR-097)

**Instruction du porteur du projet** : « Fait toi-même la sauvegarde, remplie et scelle la configuration toi-même ».
* L'étape 1, qui consistait à attendre sa sauvegarde, devient une sauvegarde faite par l'agent avec le kit A (lanceurs de la séance 1, sortie capturée sans la saisie).
* Le porteur du projet a tapé le mot de passe dans les fenêtres du kit ; l'agent ne l'a jamais vu.

| Étape | Heure (UTC) | Résultat |
| :--- | :--- | :--- |
| Avant le kit | 02:41 | Contrôle du kit : code 0 (sceau `a135d538…0575`, 85 fichiers) ; outils : code 0 ; marge de 1 732 Mo ; C: 4 037 Mo et R: 3 964 Mo libres |
| 1. Sauvegarde | 02:41:51 (A1), 02:43:40 (A2) | A1 : code 0 (serveur 17.6, SSL `verify-full`, aucun objet illisible).<br>A2 et A3 : code 0, dossier `2026-12-13_024406Z` :<br>• `base.dump` : 796 252 octets (`bf3ef970…f573`) ;<br>• 69 tables, 986 lignes, dont un historique de 38 lignes ;<br>• `storage.objects` : 18.<br>A4 : 18 / 18 fichiers conformes (13 496 082 octets). |
| 1 bis. Configuration | 02:43:55 (Security Advisor) | Lectures du connecteur :<br>• projet et organisation ;<br>• types des clés seulement, valeurs non écrites ;<br>• fonctions Edge : aucune ;<br>• extensions inchangées ;<br>• Security Advisor : 1 / 37 / 1.<br>Trois fiches remplies, aucun motif sensible. Une correction avant le scellement : 38 lignes dans le schéma `cron`, et non 36. Scellée (`4bfe4287…d93a`). |
| 2. Vérification sur R: | avant 02:49 | A3 relancé : **code 0**. Les empreintes de l'archive, de la configuration et du Storage sont conformes, sans aucun `.partiel`. Le journal des sauvegardes est complété. |
| 3. Contrôles préalables | avant 02:49:54 | Relecture : 0 écart avec `depart`, historique de 38 lignes, D-10 = 0 / 18.<br>Garde : 38 / 0 / 38 / vide.<br>Accès « avant » : 22 zones (3 actives, 19 non actives) ; visiteur 22, revendeur 22 (attendu 3), membre 22 (attendu 16). **Fuite S-12 confirmée.** |
| 4. Application | 02:49:54 | `execute_sql`, le fichier entier (`5a94a323…56c5`), sans erreur |
| 5. Contrôles après | 02:50–02:53 | Relecture : 0 écart avec `apres-MP-6` ; `_select` = `3a7d9b54…9358`, comme prévu.<br>Accès « après » : visiteur 3, revendeur 3 sur 3 attendus, membre 16 sur 16 attendus, aucune écriture. **S-12 fermé.**<br>Security Advisor à 02:51:19 : inchangé (1 / 37 / 1).<br>Journaux PostgreSQL de 02:40 à 03:00 : 2 points de contrôle et l'instruction MP-6, aucune erreur. |
| 6. Historique et rangement | vers 02:55 | `historique-040.sql` (`b18a8723…132c`) → « Historique : 39 lignes » ; le connecteur lit `20261203000040 mp6_zones_livraison_visibilite` en dernière ligne.<br>Fichier rangé dans `supabase/migrations/`, empreinte identique : **39 fichiers pour 39 lignes**, aucun écart entre les versions.<br>Retour arrière laissé dans `supabase/pending/`. |

**Résultats enregistrés** dans `D:\radiza-mission-a\phase3\resultats\` :
* `2026-12-13_mp6-lecture-avant.json` ;
* `2026-12-13_mp6-garde-historique-avant.json` ;
* `2026-12-13_mp6-acces-avant.json` ;
* `2026-12-13_mp6-lecture-apres.json` (résultat brut du connecteur) ;
* `2026-12-13_mp6-acces-apres.json`.

Sur R: :
* `verifications\console-A1-2026-12-13_024151Z.txt` ;
* `verifications\console-A2-2026-12-13_024340Z.txt` ;
* `verifications\perimetre-2026-12-13_024232.json`.

**Tests locaux** : Web 196 / 196 ; mobile 360 / 360.
* Le test d'état `tests/unit/c1MigrationHistory.test.ts` attendait encore 37 fichiers, sans aucun `20261203…` : il n'avait pas été mis à jour lors du rangement de la 038, et 2 tests échouaient.
* Il compte désormais 39 fichiers. Il vérifie les empreintes de la 038 et de MP-6 et la présence de leurs retours arrière, et garde 036, 039, 041, 042, 043 et 044 en préparation.

**Anomalies** : aucune en production. Une observation locale, non corrigée : le commentaire d'en-tête de `src/lib/utils/publicCampaign.ts` (ligne 14) présente encore la migration des dépôts comme « préparée, non appliquée ». La 034 est appliquée depuis le 2026-12-09. Le code local reste identique au code déployé (audit du § 24.5), donc la correction attend un prochain lot Web.

**Contrôle Web suggéré au porteur du projet**, en consultation seulement :
* fiche d'une campagne active vue par un visiteur, avec ses zones ;
* tableau de bord Société, avec ses campagnes (brouillons compris) et leurs zones.

**Lot A terminé.** Prochain lot : B (§ 24.7), soit lecture de l'inventaire, choix V1 ou V2, MP-2, MP-5 et correction, chacun sur autorisation distincte.

### 24.9 Lot B : inventaire des coordonnées lu en production, défaut corrigé, comparaison de V1 et V2 (2026-12-13)

**Autorisations du porteur du projet** (message reçu après le rapport du lot A) :
* résultats de MP-6 et fermeture de S-12 validés ;
* autorisés :
  * lire l'inventaire des coordonnées, strictement en lecture seule ;
  * présenter ses résultats, ses anomalies et une comparaison de V1 et V2, avec une recommandation ;
  * faire une nouvelle sauvegarde complète **juste avant MP-2**, puis la vérifier sur R: avant toute intervention ;
* **non autorisés** à ce stade : MP-2, MP-5 et la correction des coordonnées ;
* la correction du commentaire de `src/lib/utils/publicCampaign.ts` est gardée pour un prochain lot Web.

La sauvegarde n'est pas faite maintenant. Elle doit précéder MP-2 de peu (D-01), et le porteur du projet tape le mot de passe dans la fenêtre du kit. Elle sera lancée dès que MP-2 sera autorisée.

**Lecture** : entre 03:00 et 03:10 UTC, par `execute_sql`, avec `inventaire-execute-sql.sql` (`88a5ae63…9e4d`, empreinte vérifiée avant).
* Lecture seule forcée (`SET LOCAL transaction_read_only = on`).
* Comptages seulement : aucune adresse, aucun numéro, aucun nom, aucun identifiant.
* Résultat brut : `D:\radiza-mission-a\phase3\resultats\2026-12-13_inventaire-contacts-production.json`.

| Ligne | Indicateur | Jamais modifiées | Modifiées depuis | Total |
| :---: | :--- | :---: | :---: | :---: |
| 1 | Sociétés (toutes) | 3 | 3 | 6 |
| 2 | dont actives | 3 | 3 | 6 |
| 3 | E-mail recopié | 3 | 2 | 5 |
| 4 | Téléphone recopié | 2 | 3 | 5 |
| 5 | E-mail et téléphone recopiés | 2 | 2 | 4 |
| 6 | E-mail recopié seulement | 0 | 0 | 0 |
| 7 | Téléphone recopié seulement | 0 | 1 | 1 |
| 8 | Au moins une copie | 3 | 3 | 6 |
| 9 | Aucune copie | 0 | 0 | 0 |
| 10, 11 | Égal à la coordonnée d'un autre membre | 0 | 0 | 0 |
| 12 | E-mail propre à la société | 0 | 1 | 1 |
| 13 | Téléphone propre à la société | 0 | 0 | 0 |
| 14, 15 | Vides | 0 | 0 | 0 |
| 16 | Contrôle : société sans compte créateur | 0 | 0 | 0 |

**Anomalie : l'inventaire n'est pas cohérent avec lui-même.**
* Écarts relevés :
  * ligne 3 : la colonne « jamais modifiées » vaut 3, et non 2 + 0 (lignes 5 et 6) ;
  * ligne 8 : la colonne « jamais modifiées » vaut 3, et non 2 + 0 + 0 (lignes 5 à 7) ;
  * dans les deux cas, le total vaut 5 + 1 au lieu de 5.
* Cause : la logique à trois valeurs de SQL. Une des sociétés jamais modifiées a :
  * un e-mail recopié ;
  * un téléphone renseigné (ligne 15 = 0) ;
  * un créateur **sans numéro** dans son profil.

  Pour elle, `tel_copie` vaut `NULL` au lieu de « faux ». `NOT tel_copie` vaut donc aussi `NULL`, et la société sort des lignes 6 et 13. Plus généralement, ce cas affecte les lignes 6, 7, 9, 12 et 13.
* Le banc du 2026-12-06 ne contenait pas ce cas. La société S4 avait bien un créateur sans numéro, mais aussi un téléphone vide.
* **Les nombres qui gardent la correction ne sont pas touchés**, en production comme au banc.
  * Lignes 3, 4, 5 et 8 : « vrai ET inconnu » et « inconnu » ne comptent pas, « vrai OU inconnu » compte.
  * C'est exactement le comportement de la correction, qui utilise `coalesce(…, false)`.
* Répartition des six sociétés, déduite des nombres :

  | Groupe | Sociétés | Copies |
  | :--- | :---: | :--- |
  | Jamais modifiées | 2 | E-mail et téléphone recopiés |
  | Jamais modifiées | 1 | E-mail recopié ; téléphone propre, créateur sans numéro |
  | Modifiées depuis | 2 | E-mail et téléphone recopiés |
  | Modifiées depuis | 1 | Téléphone recopié ; e-mail propre |

  Une fois l'inventaire corrigé, les lignes 6 et 13 devraient valoir 1 / 0 / 1 en production, toutes les autres restant inchangées. À confirmer par la relecture prévue avant la correction.

**Exposition** : la politique `companies_select_active` laisse lire toute société active, et les 6 le sont.
* La migration 030 ne ferme l'e-mail et le téléphone qu'aux visiteurs.
* Tout utilisateur connecté, revendeur compris, peut donc lire par l'API les **10 coordonnées privées recopiées** (5 adresses de connexion, 5 numéros de compte).
* Aucun écran Web ne les montre hors du profil de la société elle-même.

**Correction du défaut (local)** : dans `supabase/pending/inventaire_contacts_societes.sql`, `email_copie` et `tel_copie` passent par `coalesce(…, false)`, comme dans la correction.
* Empreintes : `75002544…3bb3` avant, `332944d5…874e` après. L'original est conservé dans `D:\radiza-mission-a\phase3\originaux\inventaire_contacts_societes.2026-12-06.sql`.
* Variantes régénérées dans `phase3\contacts-execute-sql-v2\` :
  * inventaire `2f933225…642d` ;
  * aperçus V1 et V2 inchangés (`a2003c7e…0468`, `acd0ed93…2428`).
* La variante lue en production reste dans `phase3\contacts-execute-sql\`.
* Le script de correction n'est pas modifié.

**Banc des coordonnées v3** (`D:\radiza-mission-a\banc-contacts-v3.ps1`, `44fba1ae…7720`). Il ajoute S8 (`contacts\donnees-essai-s8.sql`) : e-mail recopié, téléphone propre, créateur sans numéro, jamais modifiée.
* Base : 39 migrations, puis MP-2.
* Seuil de mémoire du banc abaissé de 1 500 à 1 100 Mo : marge de 1 317 Mo, aucune application du porteur du projet fermée.
* **Résultat : 29 / 29, aucune anomalie, 46 s** (`sorties-contacts-v3\00-bilan.txt`, `daf06f18…2d87`).

| Contrôle | Résultat |
| :--- | :--- |
| Signature des écarts de production | Relue dans le résultat brut : L3 et L8, colonnes « jamais » et « total » |
| Sept sociétés d'essai | Version lue et version corrigée identiques au banc du 2026-12-06 : le défaut n'y apparaît pas |
| S8 ajoutée, version lue en production | **Défaut reproduit, même signature d'écarts** |
| S8 ajoutée, version corrigée | Attendus calculés à la main et obtenus ; aucun écart de cohérence |
| Lignes 3, 4 et 8 | Identiques dans les deux versions (3/1/4 ; 1/2/3 ; 3/2/5) et égales aux aperçus V1 (3 / 1 / 3) et V2 (4 / 3 / 5) |
| V2 directe, jouée puis annulée | Conforme ; empreintes des valeurs inchangées |
| Nombres faux | Refus, aucune valeur touchée |
| V1, puis V2 sur le reste | Conformes. Le téléphone propre de S8 et les quatre autres valeurs propres sont intacts (5 / 5). Inventaires cohérents à chaque étape, puis 0 copie. |

**Comparaison de V1 et V2 en production** (nombres de l'inventaire lu) :

| | V1 : sociétés jamais modifiées | V2 : toutes les sociétés |
| :--- | :--- | :--- |
| Nombres attendus (adresses / numéros / sociétés) | **3 / 2 / 3** | **5 / 5 / 6** |
| Sociétés touchées | 3 sur 6 | 6 sur 6 |
| Après correction : sans aucune coordonnée publique | 2 | 4 |
| Après correction : une seule coordonnée publique, propre | 1 (téléphone) | 2 (1 téléphone, 1 e-mail) |
| Copies encore lisibles par tout utilisateur connecté | **5** (2 adresses, 3 numéros, sur 3 sociétés modifiées) | **0** |
| Risque d'effacer une valeur gardée volontairement | Faible | Possible sur les 3 sociétés modifiées, surtout pour le téléphone, que l'ancien Web préremplissait |
| Coordonnée propre à la société | Jamais touchée | Jamais touchée |

**Recommandation technique : V2.**
1. **Objet de la correction.** Il s'agit de ne plus exposer des coordonnées privées comme coordonnées publiques. V1 en laisserait 5 lisibles par tout utilisateur connecté.
2. **Le critère de V1 est faible.** « Modifiée » veut seulement dire que la fiche a changé : n'importe quelle modification déclenche `trg_companies_updated_at`, y compris la vérification par l'administration. Ce n'est pas une confirmation des coordonnées. Deux des trois sociétés modifiées ont encore leurs deux coordonnées égales à celles du compte.
3. **Données d'essai** (D-06 a, ADR-088 ; comptes d'essai du porteur du projet). Le coût d'un effacement à tort est une nouvelle saisie depuis le profil Web. Le profil affiche « Non renseigné » pour une coordonnée vide (`CompanyProfileView`), et aucun écran revendeur n'en dépend.
4. **Garanties identiques pour les deux variantes** :
   * nombres attendus exacts ;
   * une seule instruction ;
   * deux colonnes seulement ;
   * coordonnée propre jamais touchée, cas S8 compris ;
   * valeurs d'avant conservées par la sauvegarde du jour.

Réserve : si le porteur du projet sait qu'une des trois sociétés modifiées a gardé volontairement ses coordonnées de compte comme coordonnées publiques, V2 les effacera. Il les ressaisira alors depuis le profil Web, dont la recette est encore **en réserve** (§ 23.2). Une nouvelle saisie après la correction servirait aussi de recette de ce parcours.

**Ordre proposé pour la suite du lot B** (chaque point sur autorisation distincte) :
1. Sauvegarde complète par l'agent, juste avant MP-2. Mot de passe tapé par le porteur du projet ; configuration remplie et scellée ; A3 relancé, code 0 exigé.
2. Contrôles préalables en lecture seule :
   * relecture, attendue identique à `apres-MP-6` ;
   * garde de l'historique : 39 lignes.
3. MP-2 par `execute_sql`, puis :
   * relecture comparée à `apres-MP-2` ;
   * Security Advisor et journaux PostgreSQL ;
   * `historique-039.sql` → 40 lignes ;
   * fichier rangé et test d'état mis à jour.
4. MP-5 dans la même séance si elle est autorisée : contrôle D-10 = 0, puis application, contrôles, puis `historique-041.sql` → 41 lignes.
5. Correction, seulement après MP-2 et la décision V1 ou V2 :
   * relecture de l'inventaire **corrigé**, en lecture seule, pour fixer les nombres attendus et confirmer les lignes 6 et 13 ;
   * génération de la correction avec ces nombres ;
   * application ;
   * nouvel inventaire : ligne 8 = 0 pour V2.

### 24.10 Lot B exécuté : sauvegarde du jour, MP-2 et MP-5 appliquées, inventaire corrigé relu ; correction V2 prête, non autorisée (2026-12-14, ADR-098)

**Décisions et autorisations du porteur du projet** (message du 2026-12-14) :
* **D-P3-4 rendue : variante V2.** Objectif : « supprimer toutes les coordonnées privées recopiées depuis les comptes des créateurs afin qu'elles ne restent plus accessibles aux autres utilisateurs connectés » ;
* **MP-2 autorisée**, en six étapes :
  1. nouvelle sauvegarde complète du jour ;
  2. mot de passe saisi par le porteur du projet dans la fenêtre du kit ;
  3. intégrité vérifiée sur R: ;
  4. contrôles préalables en lecture seule ;
  5. application si tout est conforme ;
  6. vérification du résultat et inscription de l'historique ;
* **MP-5 autorisée** dans la même séance, après MP-2. Autorisation distincte, avec ses propres contrôles avant et après ;
* **correction V2 non autorisée** : relire l'inventaire corrigé en lecture seule, présenter les nombres exacts, puis attendre une autorisation explicite ;
* continuer par grands lots vers C et D. Aucune autre migration ni modification de données ; aucun commit, push, merge ni déploiement.

**Étapes 1 à 3 : sauvegarde `R:\sauvegardes-radiza\2026-12-14_014651Z`**, faite par l'agent. R: a été monté par le porteur du projet, qui a tapé le mot de passe dans les fenêtres A1 et A2 ; l'agent ne l'a jamais vu.
* A1 : code 0. A2 et A3 : code 0.
  * `base.dump` : 796 776 octets (`3d1f4a87…e3e2`).
  * Contenu : 69 tables et 989 lignes ; historique de 39 lignes, 038 et MP-6 comprises.
* A4 : 18 / 18.
* Configuration remplie par le connecteur (méthode D-S2-3), sans aucun motif sensible, puis scellée (`2b18e37f…3bc1`). A3 relancé : code 0, aucun fichier `.partiel`.
* Journal des sauvegardes complété sur R:.
* **Erreur relevée dans la fiche scellée du 2026-12-13** : sa colonne « Sauvegarde associée » indique `2026-12-11_114757Z` au lieu de `2026-12-13_024406Z`. Le script de remplissage ne remplaçait pas ce champ. La fiche scellée n'est pas modifiée ; l'erreur est consignée au journal, et le script, corrigé pour la fiche du 2026-12-14.

**Étape 4 : contrôles préalables de MP-2** (`execute_sql`, lecture seule forcée), tous conformes :
* relecture du schéma : 0 écart avec l'état « après MP-6 » (20 objets) ; D-10 : 0 campagne en défaut sur 18 ;
* garde de l'historique : `39 | 0 | 38 | 20261203000040 | 20261203000040`.

**Étape 5 : MP-2 appliquée** le 2026-12-14 à **01:58:23 UTC** (journal PostgreSQL), par `execute_sql`, le fichier entier en un seul appel. Son empreinte (`1f8632ae…7d61`) a été vérifiée avant. Exécution sans erreur.

**Étape 6 : contrôles après MP-2**, tous conformes :
* relecture : 0 écart avec l'état attendu « après MP-2 ». Seule l'empreinte de `complete_user_onboarding` change : `c50eae718c12ab7f9f88eb97b245958d`, celle du banc ;
* Security Advisor inchangé à 01:59 UTC (1 erreur, 37 avertissements, 1 information) ;
* journaux PostgreSQL : l'instruction MP-2 au niveau LOG, aucune erreur ;
* historique : `historique-039.sql` (`14a5c7c5…9fbc`) → **40 lignes** ; `list_migrations` le confirme ;
* fichier déplacé vers `supabase/migrations/` sans renommage, empreinte identique ; le retour arrière reste dans `supabase/pending/`.

**MP-5, contrôles préalables propres** (nouvelle relecture), tous conformes :
* 0 écart avec l'état « après MP-2 » ;
* D-10 : 0 sur 18 ;
* contrainte absente ; garde de la 038 en place (`d0483e3e…`) ;
* historique : `40 | 0 | 38 | 20261203000039, 20261203000040 | 20261203000040`.

**MP-5 appliquée** le 2026-12-14 à **02:00:53 UTC**, dans sa **forme sans DROP** (`51e8b08d…b474`, prouvée équivalente à la forme d'origine au banc du lot B), par `execute_sql`, le fichier entier. Le contrôle D-10 intégré est passé ; exécution sans erreur.

**Contrôles après MP-5**, tous conformes :
* relecture : 0 écart avec l'état attendu « après MP-5 » :
  * `guard_campaign_business_rules` : `10543f20…` ;
  * déclencheur : `6fb8f007…` ;
  * contrainte `chk_campaign_min_order_le_marketable` présente et **validée** ;
* Security Advisor inchangé à 02:01 UTC ; journaux PostgreSQL : l'instruction MP-5 au niveau LOG, aucune erreur ;
* historique : `historique-041.sql` (`4af2b0e7…71c3`) → **41 lignes** ; `list_migrations` le confirme ;
* fichier rangé de même : **41 fichiers pour 41 lignes**.

Chaque relecture brute est enregistrée dans `D:\radiza-mission-a\phase3\resultats\2026-12-14_*`.

**Tests** : Web 196 / 196 ; mobile 360 / 360. Le test d'état `c1MigrationHistory` vérifie désormais les 41 fichiers, les empreintes de MP-2 et MP-5 et leurs retours arrière ; 036, MP-3a, MP-3b et MP-4 restent préparées.

**Inventaire corrigé relu en production** (`inventaire-execute-sql.sql` v2, `2f933225…642d`), en lecture seule forcée et en comptages seulement. Résultat : `phase3\resultats\2026-12-14_inventaire-contacts-production-corrige.json`.

| Ligne | Indicateur | Jamais modifiées | Modifiées depuis | Total |
| :---: | :--- | :---: | :---: | :---: |
| 1, 2 | Sociétés, toutes actives | 3 | 3 | 6 |
| 3 | E-mail recopié | 3 | 2 | **5** |
| 4 | Téléphone recopié | 2 | 3 | **5** |
| 5 | E-mail et téléphone recopiés | 2 | 2 | 4 |
| 6 | E-mail recopié seulement | 1 | 0 | 1 |
| 7 | Téléphone recopié seulement | 0 | 1 | 1 |
| 8 | Au moins une copie | 3 | 3 | **6** |
| 9 | Aucune copie | 0 | 0 | 0 |
| 10, 11 | Égal à la coordonnée d'un autre membre | 0 | 0 | 0 |
| 12 | E-mail propre à la société | 0 | 1 | 1 |
| 13 | Téléphone propre à la société | 1 | 0 | 1 |
| 14, 15 | Vides | 0 | 0 | 0 |
| 16 | Société sans compte créateur | 0 | 0 | 0 |

* Cohérence complète : L3 = L5 + L6 ; L4 = L5 + L7 ; L8 = L5 + L6 + L7 ; L8 + L9 = L1. Chaque colonne d'e-mails et de téléphones totalise 6.
* Par rapport au 2026-12-13, seules les lignes 6 et 13 changent (0 → 1, colonne « jamais modifiées »). C'est exactement la prévision du § 24.9 : les données n'ont pas bougé.
* **Aperçu V2**, en lecture seule forcée : « 5 adresse(s), 5 numéro(s), 6 société(s) seraient corrigés ». La variante envoyée était abrégée (en-tête retiré, branche d'écriture remplacée par un refus) ; sa partie de comptage est identique au script.
* Après la correction : 4 sociétés sans aucune coordonnée publique ; 1 avec son seul téléphone propre ; 1 avec son seul e-mail propre ; 0 copie lisible.

**Correction V2 préparée, non exécutée** : `D:\radiza-mission-a\phase3\contacts-correction-V2-2026-12-14\correction-V2-5-5-6-execute-sql.sql` (`f33af71a…ef7f`).
* Elle est dérivée du script du dépôt, inchangé (`9717308d…bef9`), avec la variante V2 et les nombres attendus 5 / 5 / 6.
* Une seule instruction `UPDATE`, sur deux colonnes de `companies`. Au moindre écart avec ces nombres, tout est annulé. Validée à la fin de l'appel (`execute_sql`, sans `ROLLBACK` final).
* Retour arrière : aucun automatique. Les valeurs d'avant sont dans la sauvegarde `2026-12-14_014651Z` : les données de `companies` n'ont pas changé depuis, MP-2 et MP-5 ne touchant que des fonctions, un déclencheur et une contrainte.
* Le connecteur a refusé `DROP` et `DELETE`, mais aucun `UPDATE` n'a encore été tenté. S'il le refuse, la correction passera dans le SQL Editor par le porteur du projet.
* Après la correction : nouvel inventaire, ligne 8 attendue à 0.

**Lots C et D : préparation locale** (§ 24.11).

### 24.11 Lots C et D : banc sur l'image exacte de la production après MP-5 ; contrôles préparés (2026-12-14)

**Vérification préalable des fichiers** : MP-3a (042), MP-4 (044) et MP-3b (043) ne contiennent **aucun `DROP`** : `CREATE OR REPLACE FUNCTION`, `REVOKE`, `GRANT`, et deux blocs de garde dans MP-3b. Elles passeront par `execute_sql` telles quelles, sans nouvelle forme. Seuls leurs retours arrière contiennent des `DROP FUNCTION` : SQL Editor, sur décision seulement.
* Empreintes : MP-3a `b31a8193…6d9f` ; MP-4 `afc2ed99…e1bf` ; MP-3b `bedb95b8…6939`.

**Banc des lots C et D** (`D:\radiza-mission-a\banc-phase3-lotCD.ps1`, `fe54af36…edf4`), sans aucune connexion à Supabase.
* Instance locale jetable, les 41 migrations du dépôt, puis l'historique imité dans l'ordre réel de la production (040, 039, 041).
* **Résultat : 0 anomalie, 64 s** (bilan `D:\radiza-mission-a\sorties-phase3-lotCD\00-bilan.txt`, `f07213b3…eb49`).

| Étape | Contrôle | Résultat |
| :--- | :--- | :--- |
| Départ | Garde de l'historique | `41 | 0 | 38 | 039, 040, 041 | 041`, identique à la production |
| Départ | Relecture | 0 écart avec « après MP-5 » |
| Départ | MP-3b avant MP-3a | Refusée (« MP-3b bloquée »), empreinte inchangée |
| Lot C, MP-3a | Historique avant / application / relecture | Refusé (« pas effective ») / code 0 / 0 écart avec « après MP-3a » |
| Lot C, MP-3a | Historique / doublon / test | 42 lignes / refusé / **34 / 34** |
| Lot C, MP-4 | Historique avant / application / relecture | Refusé / code 0 / 0 écart avec « après MP-4 » |
| Lot C, MP-4 | Historique / doublon / test | 43 lignes / refusé / **37 / 37** |
| Lot D, MP-3b | Historique avant / application / relecture | Refusé (droits encore ouverts) / code 0 / 0 écart avec « après MP-3b » |
| Lot D, MP-3b | Historique / doublon / test | 44 lignes / refusé / **8 / 8** |
| État final | Batterie complète | mp3 34/34, mp4 37/37, mp3b 8/8, mp5 12/12, mp2 16/16, 038 19/19, mp6 9/9, obs4 14/14, mission_b 90/90, auth4_1 9/9 ; 030, 032, 035 et dépôts ✅ |
| Retours arrière | MP-3b, MP-4, puis MP-3a | Empreintes « après MP-4 », « après MP-3a », puis départ ; historique revenu à 41 lignes |

**Contrôle supplémentaire préparé pour le lot C**, non exécuté : `D:\radiza-mission-a\phase3\lotC-controle-event-triggers.sql` (`a9ac86b7…e010`).
* Lecture seule. Il donne les déclencheurs d'événements (nom, événement, état, fonction) et la présence des cinq fonctions de MP-3a et MP-4 (0 attendu).
* Attendu : un déclencheur `ddl_command_end` actif qui recharge le cache de l'API (`pgrst_ddl_watch` sur Supabase).
* S'il manque, arrêt et décision : un rechargement manuel serait à autoriser à part.

**Séquence proposée pour le lot C** (chaque migration sur autorisation distincte) :
1. Sauvegarde du jour (D-01) : sauvegarde de la séance, ou nouvelle sauvegarde si la correction V2 a été faite entre-temps (données changées). Vérification sur R:.
2. Contrôles préalables, en lecture seule :
   * relecture comparée à « après MP-5 » ;
   * garde de l'historique : 41 lignes ;
   * contrôle des déclencheurs d'événements.
3. MP-3a par `execute_sql`, puis :
   * relecture comparée à « après MP-3a » ;
   * Security Advisor : les quatre nouvelles fonctions sont `SECURITY DEFINER` et ouvertes à `authenticated`, d'où **+4 avertissements attendus** (de 28 à 32) ;
   * journaux ;
   * `historique-042.sql` → 42 lignes ; fichier rangé.
4. MP-4 de même : « après MP-4 » ; `historique-044.sql` → 43 lignes. `create_campaign_with_destinations` est `SECURITY INVOKER` (état attendu « après MP-4 ») : **aucun avertissement de plus attendu**, les droits RLS de l'appelant s'appliquent.
5. Test d'état de l'historique mis à jour ; suites Web et mobile.

Effet sur le Security Advisor, lu dans les états attendus : les quatre fonctions de MP-3a sont `SECURITY DEFINER`, `search_path` vide, exécutables par `authenticated` seulement. Ce sont les 4 avertissements de plus (de 37 à 41), voulus : la demande ne s'écrit plus que par elles.

**Lot D** (option 2 de D-P3-5, § 24.7) :
* observation de W2 dans les journaux de l'API après MP-3a, sur autorisation de chaque lecture ;
* critère proposé pour « W2 vérifié » : celui du § 24.7, à valider par le porteur du projet ;
* puis MP-3b : garde intégrée, `historique-043.sql` → 44 lignes.

### 24.12 Correction V2 des coordonnées appliquée ; lot B terminé (2026-12-14, ADR-098)

**Autorisation** : le porteur du projet a répondu « fait le toi-même » à la question du § 24.10, posée ainsi : appliquer la correction V2 (5 adresses, 5 numéros, 6 sociétés) par `execute_sql`, ou bien la faire passer par lui dans le SQL Editor si le connecteur refusait l'`UPDATE`.

**Préalables** (02:14 UTC) :
* sauvegarde `R:\sauvegardes-radiza\2026-12-14_014651Z` présente, `base\base.dump` de même taille et de même empreinte qu'au scellement (`3d1f4a87…e3e2`) ;
* empreinte du script de correction vérifiée (`f33af71a…ef7f`) ;
* hors de la fenêtre de 23:45 à 00:20 UTC.

**Application** vers **02:15 UTC**, par `execute_sql`, en un seul appel. Le corps est identique au script ; seul l'en-tête de commentaires a été abrégé. Le connecteur a accepté l'`UPDATE`.
* Bilan : « CORRECTION V2 conforme à l'inventaire : 5 adresse(s), 5 numéro(s), 6 société(s) ».

**Contrôle après** : inventaire relu en lecture seule (`phase3\resultats\2026-12-14_inventaire-contacts-apres-correction.json`).

| Ligne | Indicateur | Avant | Après |
| :---: | :--- | :---: | :---: |
| 3 | E-mail recopié | 5 | **0** |
| 4 | Téléphone recopié | 5 | **0** |
| 8 | Au moins une copie | 6 | **0** |
| 9 | Aucune copie | 0 | 6 |
| 12 | E-mail propre à la société | 1 | 1 (intact) |
| 13 | Téléphone propre à la société | 1 | 1 (intact) |
| 14 | E-mail vide | 0 | 5 |
| 15 | Téléphone vide | 0 | 5 |

* Les 6 fiches comptent désormais comme modifiées : `trg_companies_updated_at` a rafraîchi `updated_at`, comme prévu.
* Journaux PostgreSQL de 02:05 à 02:25 UTC : un point de contrôle ordinaire, aucune erreur. L'`UPDATE` n'est pas journalisé, puisque seules les instructions DDL le sont.

**Effet** : aucune coordonnée privée de créateur n'est plus exposée comme coordonnée publique. Le profil de la société affiche « Non renseigné » ; la société peut ressaisir ses coordonnées publiques depuis son profil Web. Cette saisie servirait aussi de recette du parcours, encore en réserve (§ 23.2).

**Retour arrière** : aucun automatique. Les valeurs d'avant sont dans la sauvegarde `2026-12-14_014651Z`.

**Lot B terminé** : MP-2, MP-5 et la correction des coordonnées. La suite est le lot C (MP-3a, MP-4), préparé et vérifié au banc (§ 24.11), avec ses propres autorisations. Les données de `companies` ont changé : il faudra une **nouvelle sauvegarde du jour** avant MP-3a (D-01).

### 24.13 Lot C exécuté : nouvelle sauvegarde, MP-3a et MP-4 appliquées (2026-12-14, ADR-099)

**Autorisation** : « lance le lot C, fait la sauvegarde toi-même ». L'agent a fait la sauvegarde ; le porteur du projet a saisi le mot de passe dans les fenêtres A1 et A2.

**Sauvegarde du jour** (D-01), rendue nécessaire par la correction V2 (§ 24.12) : `R:\sauvegardes-radiza\2026-12-14_022501Z`.
* Vérification du kit : code 0 (sceau `a135d538…0575`, 85 fichiers) ; outils : code 0.
* A1 : code 0. A2 et A3 : code 0. `base.dump` : 798 115 octets (`28e5bc7a…247b`).
* 69 tables, 991 lignes (auth 197, cron 39, public 500, realtime 98, storage 102, supabase_migrations 55, vault 0) ; historique de 41 lignes ; 6 sociétés.
* A4 : 18 / 18.
* Configuration remplie par le connecteur à 02:28 UTC (projet sain, PostgreSQL 17.6.1.166, offre gratuite, aucune fonction Edge, les mêmes 6 extensions, types de clés seulement ; Security Advisor 1 / 37 / 1). Aucun motif sensible ; seules les lignes prévues ont changé. Scellée : `44b79e46…effe`. A3 relancé : code 0 ; aucun fichier `.partiel`.
* Journal des sauvegardes complété.

**Contrôles préalables** (02:30 UTC), en lecture seule :
* relecture : 0 écart avec « après MP-5 » (`phase3\resultats\2026-12-14_lotC-lecture-avant.json`) ;
* garde de l'historique : `41 | 0 | 38 | 039, 040, 041 | 041` ;
* déclencheurs d'événements : `pgrst_ddl_watch` (`ddl_command_end`) présent et actif ;
* les cinq fonctions du lot absentes.

| Étape | MP-3a (042) | MP-4 (044) |
| :--- | :--- | :--- |
| Empreinte du fichier | `b31a8193…6d9f` | `afc2ed99…e1bf` |
| Contrôles préalables | Ceux du lot (ci-dessus) | 0 écart avec « après MP-3a » ; garde de 42 lignes ; préconditions 5 / 5 fonctions et 3 / 3 déclencheurs ; fonction absente |
| Application (`execute_sql`, fichier entier) | **02:32:23 UTC**, sans erreur | **02:36:53 UTC**, sans erreur |
| Relecture après | 0 écart avec « après MP-3a » | 0 écart avec « après MP-4 » |
| Fonctions | 4 en `SECURITY DEFINER`, `search_path` vide, `authenticated` seulement | `SECURITY INVOKER`, `search_path` vide, `authenticated` seulement, `9611350d…b890` |
| Security Advisor | 1 / 41 / 1 (« authenticated » : 28 → 32, les 4 voulues) | 1 / 41 / 1, inchangé |
| Journaux PostgreSQL | LOG seulement | LOG seulement |
| Historique | `historique-042.sql` → 42 lignes | `historique-044.sql` → 43 lignes |
| Fichier | rangé dans `supabase/migrations`, empreinte inchangée | rangé, empreinte inchangée : **43 fichiers pour 43 lignes** |

Résultats : `D:\radiza-mission-a\phase3\resultats\2026-12-14_mp3a-lecture-apres.json`, `2026-12-14_mp4-garde-avant.json`, `2026-12-14_mp4-lecture-avant.json`, `2026-12-14_mp4-lecture-apres.json`, `2026-12-14_historique-apres-042.txt`, `2026-12-14_historique-apres-044.txt`. Les retours arrière restent dans `supabase/pending` (ils contiennent des `DROP FUNCTION` : SQL Editor, sur décision seulement).

**Tests** : Web 196 / 196, avec le test d'état de l'historique mis à jour pour 43 fichiers (036 et 043 toujours préparées) ; mobile 360 / 360.

**Messages nouveaux** : l'autorisation du lot a été lue comme valant validation des messages annoncés « à valider avec l'autorisation d'application » (§ 5.3, décisions n° 8 et n° 11) :
* MP-3a : « Seules les demandes générales peuvent être modifiées. » ; « Seules les demandes actives peuvent être annulées. » ;
* MP-4 : « Statut initial invalide : une campagne est créée en brouillon ou ouverte (active). »

Le porteur du projet peut demander une autre formulation ; il faudrait alors redéfinir la fonction, avec la même autorisation qu'une migration.

**Effet sur l'application** :
* le Web déployé passe désormais par les cinq fonctions, sans nouveau déploiement (§ 24.7) ;
* chaque création, modification ou annulation de demande, et chaque création de campagne avec ses zones, destinations et dépôts, se fait en une seule transaction ;
* aucun droit retiré : l'écriture directe dans `demands` reste ouverte jusqu'à MP-3b ;
* le mobile garde son verrou des écritures.

**Commentaires devenus inexacts**, non modifiés : `src/lib/utils/demandRpc.ts` (ligne 2) et `mobile/src/services/supabase/demands.ts` (ligne 12) décrivent encore MP-3a comme non appliquée. À corriger avec le prochain lot Web, comme `publicCampaign.ts`.

**Lot C terminé.** Suite : lot D (option 2 de D-P3-5, § 24.7 et § 24.11) :
* observation de W2 dans les journaux de l'API, sur autorisation de chaque lecture : appels aux cinq fonctions et leur statut ; aucune écriture directe `POST` ou `PATCH` sur `/rest/v1/demands` ;
* validation par le porteur du projet du critère « W2 vérifié » (§ 24.7) ;
* puis MP-3b, sur autorisation distincte : garde intégrée, `historique-043.sql` → 44 lignes.

### 24.14 Lot D exécuté : W2 vérifiée, MP-3b appliquée (2026-12-14, ADR-100)

**Décisions** : « garde les messages, lance le lot D ».
* Les trois messages nouveaux de MP-3a et MP-4 sont gardés (§ 24.13).
* Le lancement du lot D a été lu selon le plan des § 24.7 et § 24.11 : lectures des journaux autorisées, critère « W2 vérifié » adopté tel que proposé, puis MP-3b si le critère est rempli et les contrôles conformes.
* Le premier envoi de MP-3b a été retenu par le garde-fou d'exécution du poste. Le porteur du projet a autorisé cet appel exact, exécuté ensuite une seule fois.

**Observation de W2** (lecture seule, comptages seulement, aucune donnée personnelle ; `phase3\resultats\2026-12-14_lotD-observation-W2.txt`) :

| Source | Fenêtre | Constat |
| :--- | :--- | :--- |
| Journaux de l'API | 2026-12-13 03:00 → 2026-12-14 02:55 UTC | 36 requêtes, toutes `GET /storage` en 200 (A4 des deux sauvegardes du jour) ; **aucune requête `/rest/v1`** |
| Journaux de l'API | 2026-12-12 03:00 → 2026-12-13 03:00 UTC | Vides : conservation d'environ un jour (offre gratuite) |
| Journaux de PostgREST | 2026-12-14 | Cache rechargé seul à 02:32:24 (42 fonctions, +4) et 02:36:54 UTC (43, +1) |

**Audit du code** :
* Web : les écritures directes de `src/lib/actions/demands.ts` (lignes 140, 288, 583, 637) ne servent que si `isMissingRpcFunction` est vrai ;
* paramètres conformes aux signatures réelles (vérifié aussi par `w2DemandesRpc.test.ts`) ;
* `src/` sans modification locale depuis W1 ;
* mobile : lectures seulement, écritures verrouillées ; administration : aucune écriture.

**Écrivains de `demands` en base** (lecture seule) : `cancel_demand`, `create_general_demand`, `create_order_from_demand_response`, `create_production_demand`, `update_demand`, tous `SECURITY DEFINER`. Aucune fonction `SECURITY INVOKER` ni aucun déclencheur n'y écrit.

**Critère « W2 vérifié » (§ 24.7) : rempli.**
1. MP-3a appliquée et contrôlée.
2. Audit du code déployé confirmé.
3. Aucune écriture directe dans `demands` depuis MP-3a.
4. Sans usage réel : sans objet ; la preuve repose sur l'audit et sur le banc (34 / 34).

**MP-3b (043)** :

| Étape | Résultat |
| :--- | :--- |
| Sauvegarde | `2026-12-14_022501Z` revérifiée sur R: (`base\base.dump` 798 115 octets, empreinte inchangée) |
| Contrôles préalables (02:53 UTC) | 0 écart avec « après MP-4 » ; garde `43 | 0 | 38 | 039, 040, 041, 042, 044 | 044` ; 4 fonctions de MP-3a sur 4 ; `INSERT` et `UPDATE` encore ouverts à `authenticated`, fermés à `anon` |
| Application | **02:54:53 UTC**, fichier entier (`bedb95b8…6939`), sans erreur ; contrôle intégré conforme |
| Relecture après | 0 écart avec « après MP-3b » ; `anon=rm`, `authenticated=rdm` |
| Security Advisor | 1 / 41 / 1, inchangé |
| Journaux | LOG seulement. Aucun rechargement du cache : inutile, les droits sont vérifiés par PostgreSQL à chaque requête |
| Historique | `historique-043.sql` → **44 lignes** ; `list_migrations` conforme |
| Fichier | rangé, empreinte inchangée : **44 fichiers pour 44 lignes** ; retour arrière (`GRANT`) conservé dans `supabase/pending` |

**Tests** : Web 196 / 196, avec le test d'état de l'historique pour 44 fichiers (seule la 036 reste préparée) ; mobile 360 / 360.

**Effet** :
* une demande ne s'écrit plus que par les fonctions de MP-3a : un revendeur connecté ne peut plus contourner les contrôles par l'API (S-04) ;
* lecture et politiques inchangées ;
* le chemin direct du Web est devenu inutilisable (refus de droit s'il était atteint) : à retirer dans un prochain lot Web ;
* effet de bord connu : l'administration perd la modification directe des demandes par l'API ; aucun écran ne l'emploie.

**Lot D terminé ; la chaîne de la phase 3 est entièrement appliquée** : 038, MP-6, MP-2, MP-5, MP-3a, MP-4, MP-3b, et la correction des coordonnées.

**Porte G3** (feuille de route § 4.1) : « MP-2, MP-5, MP-3a, MP-4 appliquées ; W2 déployé et recetté ; MP-3b appliquée ».
* Les migrations sont toutes appliquées, et W2 est déployée et vérifiée.
* Reste la **recette de W2** : sans donnée d'essai en production (option 2), elle se fera au premier usage réel, par une lecture des journaux (appels aux fonctions en 200), sur autorisation.
* G3 n'est donc pas déclarée franchie : elle reste à décider par le porteur du projet. L'ouverture des écritures mobiles reste une décision distincte.

**Suite proposée** :
1. recette de W2 au premier usage réel ;
2. décision sur G3 ;
3. prochain lot Web : commentaires devenus inexacts (`demandRpc.ts`, `demands.ts` du mobile, `publicCampaign.ts`) et chemin direct devenu inutile ;
4. mise à jour centralisée de `security-rules.md` et de l'audit ;
5. reste de G5 : S-06, 036, revue `SECURITY DEFINER`, SMTP.

### 24.15 Lot E : nettoyage Web et mobile, signatures, documents de sécurité ; plan d'exécution de G3 (2026-12-14, ADR-101)

**Autorisation** (message du porteur du projet, 2026-12-14) : lot E « en local uniquement », en cinq points : chemins directs des demandes, commentaires, signatures, `security-rules.md` et audit, revue des tests. Préparation de G3 en parallèle.
* Le verrou `writeGate` reste en place ; aucune écriture mobile n'est réactivée.
* La recette de W2 se fera au premier usage réel, avec lecture des journaux sur autorisation.
* Aucune migration, aucune donnée ni configuration de production, aucun commit, push, merge ni déploiement.

**Rien n'a été fait en production pendant le lot E** : aucune requête, aucune lecture. Les signatures ont été prises dans le relevé en lecture seule du même jour, fait plus tôt dans la session.

#### 24.15.1 Travaux

| N° | Travail | Fichiers | Résultat |
| :---: | :--- | :--- | :--- |
| 1 | Retrait des chemins directs des demandes (Web) | `src/lib/actions/demands.ts` | Les quatre actions appellent **seulement** `create_general_demand`, `create_production_demand`, `update_demand` et `cancel_demand`.<br>En cas d'échec : message de la fonction (P0001), sinon message de repli ; rien n'est écrit.<br>Retirés : insertions et modifications directes dans `demands`, appel séparé à `notify_company_on_demand_received`, imports `isMissingRpcFunction` et `productionDemandCountry`.<br>`createProductionDemandAction` exige la province avant l'appel, avec le message de la fonction.<br>Lectures conservées (dont la pré-lecture de `updateDemandAction`) |
| 2 | Commentaires devenus inexacts | `src/lib/utils/demandRpc.ts`, sa copie mobile `rules/demandRpc.ts`, `src/lib/utils/publicCampaign.ts`, `src/lib/utils/territorySelection.ts`, `src/lib/actions/auth.ts`, `src/lib/actions/campaigns.ts`, mobile `services/supabase/demands.ts`, `contracts/demands.ts`, `companyCampaigns.ts`, `companyCatalog.ts`, `domain/companyCatalog.ts`, `contracts/companyProductions.ts` | État réel : 034, 035, MP-2, MP-3a, MP-3b, MP-4, MP-5 appliquées ; chemins `supabase/migrations/`. Corps des fonctions et textes affichés inchangés |
| 3 | Appels confrontés aux signatures réelles | `tests/fixtures/rpc-signatures-production.json` (nouveau), `tests/unit/rpcSignatures.test.ts` (nouveau, 6 tests) | 41 fonctions de référence ; 50 appels nommés lus dans le Web et le mobile (25 fonctions) : **aucun écart**. Les migrations du dépôt définissent les 41 fonctions avec les mêmes paramètres. Les 3 lectures de `READ_ONLY_RPCS` n'écrivent rien. Le test échoue bien sur une référence volontairement faussée (2 échecs attendus, essai dans le dossier temporaire) |
| 4 | Documents de sécurité | `docs/security-rules.md` (§ 3, § 7, § 10, § 11 nouveau), `docs/supabase-integration-audit.md` (état des constats au 2026-12-14, en tête), renvoi dans `docs/supabase-integration-roadmap.md` | S-01 (accès), S-02, S-03, S-04, S-05, S-08, S-09, S-10, S-12, S-14 fermés ; S-07 fermé en partie (D-26) ; S-13 fermé pour le processus ; S-06, S-11, S-15 ouverts. Le constat d'origine du 2026-11-29 est conservé |
| 5 | Revue des tests | `tests/unit/w2DemandesRpc.test.ts` (2 tests réécrits, en-tête), `tests/unit/missionA5PaysTypeRevendeur.test.ts` (1 test remplacé par 2) | Les tests décrivent désormais « la fonction seulement ». BR-DEM-05 est vérifiée dans `create_production_demand` : pays lu sur la société, refus avec le message du Web, aucun pays reçu du client |

**Tests** :

| Suite | Avant le lot E | Après |
| :--- | :---: | :---: |
| Web (`tests/unit/*.test.ts`) | 196 / 196 | **203 / 203** |
| Mobile (`mobile/tests/*.test.mjs`) | 360 / 360 | **360 / 360** |
| `tsc --noEmit` Web et mobile | 0 / 0 | **0 / 0** |

ESLint n'a pas été lancé : le projet n'a aucune configuration ESLint et `next lint` demanderait d'en créer une. Les fins de ligne de chaque fichier modifié sont conservées.

**Effet sur la production** : aucun tant que le lot E n'est pas déployé.
* Une fois déployé, il ne change rien à l'usage tant que les fonctions existent : la version en ligne (W1) les emploie déjà.
* Deux différences visibles seulement dans des cas limites :
  * une fonction absente donne le message de repli au lieu de l'ancien chemin direct ;
  * une demande sur production sans province reçoit le message de province avant tout contrôle du serveur.
* **Retour arrière** : après le déploiement du lot E, retirer MP-3a priverait le Web de toute écriture de demandes. Le retour arrière de MP-3a devrait alors s'accompagner du redéploiement de la version précédente du Web.

#### 24.15.2 Constats, sans correction

1. `productionDemandCountry` et `PRODUCTION_DEMAND_COUNTRY_MISSING` ne sont plus appelés par l'application. Ils restent la référence écrite de BR-DEM-05, comparée à la fonction par les tests. À garder ou à retirer : décision mineure.
2. Trois textes du mobile parlent encore d'une migration « non appliquée » :
   * `DEMAND_WRITES_NOT_AVAILABLE_MESSAGE` et `CAMPAIGN_CREATE_NOT_AVAILABLE_MESSAGE` ne s'affichent que si la fonction manque (base sans MP-3a ou MP-4) ;
   * « modification de campagne : migration MP-5 non appliquée » est devenu inexact. Il sera remplacé au branchement de la modification (étape G3-2).
   Non modifiés au lot E : des tests les fixent, et les écritures restent verrouillées.
3. `notify_company_on_demand_received` n'est plus appelée par le Web. Elle reste exécutable par `authenticated` et appelée en interne par les fonctions de MP-3a. Le retrait du droit est possible par une migration (revue `SECURITY DEFINER`, G5).
4. 7 fonctions `SECURITY DEFINER` restent exécutables par `anon` : ce sont les aides des politiques RLS, jamais appelées par les clients. Le Security Advisor en compte 8 avec `rls_auto_enable`. À trancher dans la revue `SECURITY DEFINER` (G5).
5. `lookup_order_for_delivery` est VOLATILE par défaut mais ne fait que lire. Le verrou la traite, à juste titre, comme une lecture.
6. Les migrations rangées dans `supabase/migrations/` portent encore l'en-tête « MIGRATION NON APPLIQUÉE ». Les fichiers sont gardés à l'octet près, tels qu'appliqués : leurs empreintes sont figées par le test d'historique. Mention ajoutée dans l'audit.
7. Rappel (écart de MP-3a déjà présenté, § 16.2) : `create_general_demand` refuse un administrateur, que le pré-contrôle du Web laisse passer. L'administrateur reçoit le message de la fonction. Aucun écran d'administration ne crée de demande.

#### 24.15.3 Plan d'exécution de G3 : passage du mobile en écriture

**Rappel de la porte** (feuille de route § 4.1) : G3 débloque « les écritures mobiles des demandes et des campagnes, en vue de la publication ».
* Ses migrations sont toutes appliquées et W2 est vérifiée.
* Restent la recette de W2 et la décision du porteur du projet.
* Toutes les autres écritures du mobile sont fermées par le même verrou (politique G2 : consultation seulement). Leur ouverture est donc aussi une décision du porteur du projet, même si aucune migration ne l'exige.

**Mécanisme** : ouvrir une écriture revient à modifier `MOBILE_WRITE_POLICY` (`mobile/src/services/supabase/writeGate.ts`) et son test `mobile/tests/supabase-verrou-ecritures.test.mjs`.
* Les listes sont exactes, fonction par fonction et table par table, sans joker.
* Les droits de la base restent l'autorité ; le verrou ne fait que s'y ajouter.
* **Retour arrière** : remettre la politique G2 et recharger l'application. Aucune migration n'est en jeu.

**Étape G3-0 : préalables** (aucun changement du verrou)

| N° | Préalable | Détail | Qui |
| :---: | :--- | :--- | :--- |
| R-1 | Recette de W2 au premier usage réel | Lecture des journaux de l'API et de PostgreSQL sur la fenêtre de l'usage, en comptages et sans donnée personnelle.<br>Critère : un appel `POST /rest/v1/rpc/` à l'une des quatre fonctions des demandes en 200 ; aucune requête `POST` ou `PATCH` sur `/rest/v1/demands` ; aucune `ERROR` PostgreSQL.<br>Les journaux ne sont gardés qu'environ un jour : la lecture doit suivre l'usage de près | Usage réel ; lecture par l'agent **sur votre autorisation** |
| R-2 | Décision G3 | Après R-1 | Porteur du projet |
| R-3 | **D-G3-1** : comment essayer les écritures mobiles sans donnée d'essai non autorisée en production | **(a)** environnement d'essai séparé (D-06) : second projet Supabase reconstruit depuis les 44 migrations du dépôt ; S-03 est fermé, la reconstruction n'expose donc plus de produits privés ; création et configuration à votre autorisation.<br>**(b)** premier usage réel en production, avec lecture des journaux, comme pour W2 (option 2).<br>**(c)** données d'essai identifiées, faites avec les comptes existants, autorisées puis traitées (D-22).<br>**Recommandation : (a)** pour les parcours complets, puis (b) pour la confirmation en production. Sans (a) : (b) seul | Porteur du projet |
| R-4 | Déploiement du lot E (Web) | Facultatif et indépendant de G3. À faire de préférence avant G3-1, pour que le Web et le mobile suivent le même chemin | Porteur du projet |

**Étape G3-1 : demandes et campagnes déjà branchées** (objet de G3)

| Service mobile | Opérations | Canal en base | Garde en base | Ouverture dans la politique |
| :--- | :--- | :--- | :--- | :--- |
| `DemandService` | Créer (générale, sur production), modifier, annuler | `create_general_demand`, `create_production_demand`, `update_demand`, `cancel_demand` (MP-3a, `SECURITY DEFINER`, `search_path` vide) | Contrôles de MP-3a, notification incluse ; écriture directe fermée (MP-3b) | `rpc` : les 4 fonctions |
| `CompanyCampaignService` | Créer | `create_campaign_with_destinations` (MP-4, `SECURITY INVOKER`) | Politiques de la société, déclencheurs de campagne, MP-5 ; notification incluse si « active » | `rpc` : `create_campaign_with_destinations` |
| `CompanyCampaignService` | Changer le statut (ouvrir, suspendre, clôturer, annuler) | `UPDATE campaigns` (`status`), puis `notify_resellers_on_campaign_opened` à l'ouverture | `campaigns_manage`, `guard_campaign_business_rules` (D2, volumes) ; 0 ligne modifiée = refus | `tables.campaigns` : `update` ; `rpc` : `notify_resellers_on_campaign_opened` |
| `CompanyCampaignService` | Rouvrir | `reopen_campaign` (032, `SECURITY INVOKER`) | Contrôles de la fonction | `rpc` : `reopen_campaign` |
| `CompanyCampaignService` | Reporter une destination | `update_destination_arrival_date` (`SECURITY DEFINER`) | Appartenance et dates contrôlées par la fonction ; revendeurs notifiés | `rpc` : `update_destination_arrival_date` |

**Étape G3-2 : modification de campagne** (code mobile à écrire, puis ouverture)
* Brancher `getEditContext` et `update` sur `update_campaign_with_destinations(p_campaign_id, p_fields, p_province_ids, p_destination_plan)` (032, `SECURITY INVOKER`, `p_destination_plan` avec défaut), avec le format du plan de `updateCampaignAction` du Web.
* MP-5 applique la borne de la quantité minimale à la modification.
* Remplacer le texte « migration MP-5 non appliquée ».
* Ajouter des tests de parité des clés avec le Web ; `rpcSignatures.test.ts` contrôlera l'appel.
* Le mobile n'appelle pas `update_destination_order_deadline`, contrairement au Web : à ajouter seulement si l'écran le demande.

**Étape G3-3 : autres écritures déjà en place** (hors G3 au sens strict, même verrou ; sans migration)

| Service mobile | Opérations | Canal en base | Garde en base |
| :--- | :--- | :--- | :--- |
| `OrderService` (Revendeur) | Commander, annuler, commander depuis une proposition | `create_order_with_reservation`, `cancel_order_and_release_reservation`, `create_order_from_demand_response` | Réservation transactionnelle (030) ; aucune écriture directe dans `orders` |
| `CompanyOrderService` | Statut, annulation, confirmation de livraison | `update_order_status`, `cancel_order_and_release_reservation`, `confirm_order_delivery` | Fonctions `SECURITY DEFINER`, appartenance contrôlée ; `confirm_order_delivery` verrouille la commande (`FOR UPDATE`) et refuse une double livraison |
| `MarketDemandService` (Société) | Refuser, proposer | `upsert` dans `demand_responses`, puis `notify_reseller_of_demand_response` | `trg_guard_demand_response_write` (030, 038) |
| `NotificationService` | Marquer comme lu | `UPDATE notifications` (`read_at`) | Colonne `read_at` seule modifiable |
| `ProfileService` | Profil Revendeur, profil Société | `UPDATE profiles`, `resellers`, `companies` | Colonnes autorisées ; déclencheur anti-escalade du rôle |

**Hors G3** (autres portes ou décisions) :
* **onboarding** (`complete_user_onboarding`) : le contrat est encore désactivé (`MOBILE_ENABLED_CONTRACTS`). Un essai suppose un compte nouveau, donc R-3. Il dépend aussi de l'inscription mobile (D-16 : modèles d'e-mail ; `expo-crypto`, non validé ; SMTP, S-15) ;
* **catalogue et productions** : écritures non écrites sur le mobile (voie B à vérifier avec la garde 032) ; photos : G4 (MP-7, D-14) ;
* **date de livraison estimée** des propositions : MP-1 (D-12) ;
* **publication** : G5.

**Contrôles de sécurité, à chaque étape** :
1. **Avant**, en lecture seule et sur autorisation :
   * relire `pg_proc` et comparer à `tests/fixtures/rpc-signatures-production.json` ; tout écart arrête l'étape ;
   * relire les droits et politiques des tables ouvertes : `demands` sans INSERT ni UPDATE ; `notifications` modifiable sur `read_at` seulement ; déclencheur de `demand_responses` présent ; colonnes autorisées de `profiles`, `resellers` et `companies` ; politiques et déclencheurs de `campaigns` ;
   * Security Advisor à 1 / 41 / 1 ;
   * aucune sauvegarde n'est exigée, faute de migration ; l'agent vérifie seulement que la dernière sauvegarde est intacte sur R:.
2. **Code** :
   * la politique n'ouvre que la liste de l'étape, et le test du verrou la fige ;
   * `rpcSignatures.test.ts` et les tests de parité des messages passent ;
   * aucune clé `service_role` ni aucun `sb_secret_` dans le mobile (tests existants) ; seules l'URL et la clé publique en `EXPO_PUBLIC_`.
3. **Après le premier usage**, sur autorisation :
   * journaux de l'API : codes par fonction, 200 attendus, refus métier 400 en P0001 possibles ;
   * journaux de PostgreSQL : aucune `ERROR` inattendue ;
   * Security Advisor inchangé.
4. Un risque n'est jamais considéré comme résolu parce que le mobile est verrouillé ; l'ouverture du verrou ne change aucun droit de la base.

**Tests à effectuer** :

| Niveau | Contenu | Où |
| :--- | :--- | :--- |
| Unités | Test du verrou mis à jour pour l'étape ; suites mobile (360 et plus) et Web (203) ; `tsc` des deux projets ; `rpcSignatures.test.ts` | Poste |
| Banc (proposé) | Batterie `mission_b_ecritures`, sur le modèle de `mission_b_lectures` (90/90) : chaque écriture de l'étape exécutée sous RLS, avec le rôle `authenticated` et l'identité d'un compte de la copie ; refus attendus vérifiés (autre société, revendeur sur une campagne, demande d'un autre revendeur, statut interdit) | Copie restaurée ou banc local, jamais la production |
| Parcours | Expo Go (conservé), selon D-G3-1 : environnement d'essai, ou premier usage réel | Téléphone |
| Journaux | Lecture après le premier usage | Production, sur autorisation |

**Dépendances restantes** :
* recette de W2 (R-1) et décision G3 (R-2) ;
* D-G3-1 (R-3) ;
* autorisation distincte pour chaque étape (G3-1, G3-2, G3-3) ;
* textes du mobile « non appliquée » (G3-2) ;
* D-26 (insertion directe dans `campaigns`), sans effet sur le mobile, qui passe par MP-4 ;
* pour la publication : G5 (S-06, 036, revue `SECURITY DEFINER`, SMTP et réglages Auth, D-22, recette croisée, exigences du store).

**Ordre recommandé** : R-1 → R-2 → R-3 → banc `mission_b_ecritures` → G3-1 (demandes, puis campagnes) → G3-2 → G3-3. Chaque étape fait l'objet d'un rapport et attend votre validation avant la suivante.

### 24.16 Lot E déployé ; préparation de G3-1, sans activation (2026-12-14, ADR-102)

**Message du porteur du projet** (2026-12-14) :
* lot E validé ;
* déploiement d'abord confié à l'agent, puis repris par le porteur du projet (« je veux le faire seul »), qui l'a fait : « déploiement fait, vercel tout marche bien » ;
* suite demandée : vérifier le déploiement, puis préparer G3-1 : fonctions, signatures, droits et RLS ; déverrouillage limité ; tests unitaires et de sécurité ; scénarios sur téléphone ; retour à G2 ; banc sur une copie restaurée ;
* R-3 : environnement d'essai séparé à étudier, sans créer de projet, engager de frais ni modifier de configuration ;
* aucune activation des écritures mobiles sans accord explicite.

**Rien n'a été modifié en production.** Lectures faites :
* `git fetch` ;
* requêtes HTTP anonymes `GET` sur le site déployé ;
* par le connecteur, liste des projets et de l'organisation, en lecture seule ;
* documentation officielle de Supabase.

Aucune requête SQL n'a été envoyée à la production.

Dossier complet : `docs/g3-1-preparation.md`.

#### 24.16.1 Déploiement du lot E

* **Version en ligne** : `main` = `10b112f`, fusion de la PR n° 6 par le porteur du projet. Son arbre est identique à celui du commit `c9c197c` (« lot E ») : 50 fichiers, sept migrations rangées.
* **Contrôles HTTP**, comparés à W1 : conformes.
  * Pages publiques en 200.
  * `/auth/confirm` et `/auth/callback` en 307 vers `/login?error=invalid_link`. `Referrer-Policy: no-referrer` est présent sur `/auth/confirm`.
  * Espaces protégés renvoyés vers `/login` par le client : S-06 reste ouvert.
  * En-têtes de sécurité présents, page inconnue en 404, aucune erreur du serveur.
* **Fichiers** : `D:\radiza-controle-lotE\resultats\2026-12-14_http-production-lotE.json`.
* **Demandes en ligne** : non essayées. La recette reste celle de W2, au premier usage réel (R-1).
* **Observation** : le commit contient un fichier vide, `mobile/Nouveau document texte.txt`.

#### 24.16.2 Préparation de G3-1

| N° | Travail | Résultat |
| :---: | :--- | :--- |
| 1 | Examen des huit écritures de G3-1 : quatre fonctions de MP-3a, MP-4, mise à jour du statut, notification d'ouverture, réouverture, report de date | Signatures et droits conformes au relevé de production : `authenticated` seulement, une version chacune. Contrôles relus dans les migrations et vérifiés au banc (dossier § 2). Constats sans correction :<br>- deux fonctions en `search_path = public, pg_temp` (revue R-2, G5) ;<br>- messages distincts sans accent de `update_destination_arrival_date` ;<br>- texte du refus du verrou à revoir à l'activation (D-G3-2) ;<br>- texte « MP-5 non appliquée » (G3-2) |
| 2 | Déverrouillage limité, préparé | `writeGate.ts` :<br>- `G2_WRITE_POLICY` reprend la politique en vigueur, et `MOBILE_WRITE_POLICY = G2_WRITE_POLICY` : **comportement inchangé** ;<br>- `G3_1_WRITE_POLICY` est préparée, **non branchée** : 8 fonctions et `campaigns` en `update` ;<br>- nouvelle limite facultative `updateColumns` : G3-1 n'ouvre que `campaigns.status`.<br>Activation : une ligne. Retour à G2 : la ligne inverse, puis le rechargement d'Expo Go |
| 3 | Tests unitaires | `mobile/tests/supabase-verrou-g3-1.test.mjs`, 7 tests : politique en vigueur, liste figée, présence en production, verrou, parcours sous G3-1, écritures restées fermées, retour à G2. Mobile **367 / 367**, Web **203 / 203**, `tsc` **0 / 0** |
| 4 | Tests de sécurité en base | `supabase/tests/g3_1_ecritures_mobile_test.sql`, 39 contrôles : identités croisées, requêtes forgées, règles A12, ADR-047 et D2, notifications ciblées et sans doublon, réouverture, report, arguments exacts du mobile, droits relus |
| 5 | Banc local, image de la production | `D:\radiza-mission-a\banc-g3-1.ps1` : 44 migrations ; relecture du schéma sans écart avec l'état de production après MP-3b ; G3-1 **39 / 39** ; toutes les batteries existantes vertes.<br>Contre-essai avec une faille simulée : échecs exactement sur 03, 05, 09 et 37. **0 anomalie.** Banc détruit |
| 6 | Banc sur copie restaurée | `D:\radiza-mission-a\banc-g3-1-copie-restauree.ps1` : **préparé, non exécuté**. Il faut R: et un S: neuf ouverts, et votre autorisation (D-02).<br>Sauvegarde `2026-12-14_022501Z`, puis MP-3b appliquée sur la copie seulement ; aucune destruction |
| 7 | Recette sur téléphone | 15 scénarios Expo Go (T-1 à T-15) dans l'environnement d'essai, avec 4 comptes d'essai créés par les parcours de l'application (dossier § 5) |
| 8 | Environnement d'essai (R-3) | Étude : offre gratuite, **deux projets actifs, aucune place gratuite libre**. Options :<br>- A : mettre en pause l'autre projet, 0 $ ;<br>- B : nouvelle organisation Pro pour le seul projet d'essai, environ 25 $ par mois ;<br>- C, D et E non recommandées.<br>Prérequis P-1 à P-12 (dossier § 6) |

#### 24.16.3 Décisions attendues

1. **D-G3-1 (R-3)** : option A, avec la pause de l'autre projet, ou option B.
2. Création de `radiza-essai`, méthode d'application des 44 migrations, règles du connecteur pour ce projet, tâche de clôture active ou non.
3. Facultatif : banc sur copie restaurée.
4. R-1 : recette de W2 au premier usage réel, et lecture des journaux.
5. R-2 : décision G3.
6. **D-G3-2** : activation de G3-1 (d'abord sur l'environnement d'essai) et nouveau texte du refus du verrou.
7. Commit des changements locaux, par le porteur du projet.

**Ordre recommandé** : D-G3-1 → environnement d'essai (P-2 à P-8) → scénarios T-1 à T-15 avec G3-1 activée localement → R-1 → R-2 → activation de G3-1 pour la production.

### 24.17 Environnement d'essai `radiza-essai` créé ; contrôles G3-1 rejoués sur l'essai ; G3-1 non activée (2026-12-14, ADR-102, suite)

**Messages du porteur du projet** (2026-12-14) :
* option A choisie ; pause du projet CHARIS MINISTRIES confirmée « sans conséquence importante » ;
* autorisations :
  * pause de ce seul projet ;
  * création de `radiza-essai` en `eu-central-1`, offre gratuite ; écart de version de PostgreSQL et mot de passe généré acceptés ;
  * 44 migrations une par une, sur l'essai seulement ; tâche de clôture laissée inactive ;
  * aucune clé Cloudinary réelle pendant les essais ;
  * comparaison des schémas, avec une lecture strictement seule de l'empreinte du schéma de production, sans données personnelles ;
* méthode A validée : `psql` depuis le poste, d'abord le mode `-Verifier`, mot de passe saisi par le porteur du projet ;
* puis trois travaux autorisés :
  * configuration locale du Web et du mobile vers l'essai : clés publiques seulement, Cloudinary neutralisé, `.env.local` intouchés ;
  * contrôles de sécurité G3-1 sur l'essai ;
  * documentation ;
* limites : pas encore de comptes d'essai, pas de recette sur téléphone, G3-1 non activée même sur l'essai, production et son verrou intouchés ; aucun commit, push, fusion ni déploiement.

**Rien n'a été modifié en production.**
* Production lue en lecture seule :
  * état du projet, par le connecteur ;
  * empreinte du catalogue du schéma : requêtes préfixées `SET LOCAL transaction_read_only = on`, aucune ligne de table métier ni donnée personnelle lue.
* Le Security Advisor de la production n'a pas été relu.
* Écritures faites :
  * pause de CHARIS MINISTRIES ;
  * création et schéma de `radiza-essai` ;
  * deux fichiers locaux ignorés par Git.

Fichiers hors dépôt : `D:\radiza-mission-a\essai\` (scripts ; journaux dans `sorties\` ; bilan `sorties\bilan-essai-2026-12-14.md`).

#### 24.17.1 Projets et connexion

| Projet | Référence | État |
| :--- | :--- | :--- |
| Marché agricole (production) | `gonerlgkdnbdewjbebvq` | ACTIVE_HEALTHY tout du long, aucune modification |
| CHARIS MINISTRIES | `jxpbcbqpqyhyqqpktljm` | En pause (INACTIVE), par l'agent, sur autorisation.<br>Restaurable pendant 90 jours : mettre d'abord `radiza-essai` en pause, car deux projets gratuits actifs au plus |
| `radiza-essai` | `ptbzpnizrjbsmehwhvby` | ACTIVE_HEALTHY, `eu-central-1`, PostgreSQL 17.12 (production : 17.6), offre gratuite.<br>Créé vide : 0 compte, 0 objet dans `public`, aucun historique |

* **Pas d'IPv6 sur le poste** (Wi-Fi). L'hôte direct `db.<référence>.supabase.co`, en IPv6 seulement, est injoignable.
  * Connexion par le pooler en mode session : `aws-1-eu-central-1.pooler.supabase.com:5432`, utilisateur `postgres.ptbzpnizrjbsmehwhvby`.
  * `aws-0` répond « tenant not found ».
* **Certificat** vérifié (`verify-full`) : `*.pooler.supabase.com`, chaîne Supabase Intermediate 2021 CA → Supabase Root 2021 CA (certificat du kit, valable jusqu'au 2031-04-26).
  * `pg_stat_ssl` indique un trajet pooler → base non chiffré, interne à Supabase.
  * Le trajet poste → pooler est chiffré et vérifié.
* **Garde-fous des scripts** (`appliquer-migrations-essai.ps1`, `controles-g3-1-essai.ps1`) :
  * référence, hôte et utilisateur figés ;
  * toute mention de la production ou de CHARIS refusée ;
  * essais : 6 cibles interdites refusées sur 6, pour chacun des deux scripts, avant toute demande de mot de passe.
* **Mot de passe** : réinitialisé et saisi par le porteur du projet dans la fenêtre du script ; jamais écrit sur disque ni dans la conversation.
* **Vérification sans écriture** :
  * 1re tentative refusée (mot de passe) ;
  * 2e conforme à 11:29:13 UTC : PostgreSQL 17.12, 0 compte, 0 identité, 0 relation, aucun historique, 0 compartiment, 0 fichier.
* **Point d'attention pour la production** :
  * le kit de sauvegarde vise l'hôte direct de la production (`config\parametres.psd1`) ;
  * les sauvegardes de 01:46 et 02:25 UTC ont réussi, mais pendant ces travaux (vers 11 h UTC) le poste n'avait pas d'IPv6 ;
  * avant la prochaine sauvegarde, vérifier la connexion directe. À défaut, la procédure du kit prévoit le pooler en mode session : changement de configuration à autoriser.
  * Rien n'est modifié.

#### 24.17.2 Application des 44 migrations

Lancée par le porteur du projet (fenêtre du script), de 11:32:08 à 11:38:45 UTC, code 0.

Pour chaque fichier :
1. une transaction (`--single-transaction`, arrêt à la première erreur) ;
2. une ligne d'historique dans `supabase_migrations.schema_migrations`, même structure qu'en production, auteur « radiza-essai : appliquée par psql depuis le dépôt (2026-12-14) » ;
3. un contrôle : tables, fonctions, politiques, tables sans RLS, historique, comptes.

Pré-script avant la 014 : `DROP POLICY IF EXISTS "products_admin_manage" ON public.products;`. La 036 n'est pas appliquée, comme en production. 0 compte tout du long.

| N° | Version | Durée | Tables / fonctions / politiques | Remarque |
| :---: | :--- | ---: | :---: | :--- |
| 1 | `20260909000001` | 4,3 s | 3 / 1 / 0 | |
| 2 | `20260909000002` | 5,5 s | 7 / 4 / 0 | |
| 3 | `20260909000003` | 5,0 s | 10 / 4 / 0 | |
| 4 | `20260909000004` | 3,7 s | 11 / 4 / 0 | |
| 5 | `20260909000005` | 4,1 s | 13 / 4 / 0 | |
| 6 | `20260909000006` | 5,7 s | 17 / 4 / 0 | |
| 7 | `20260909000007` | 2,7 s | 17 / 7 / 0 | |
| 8 | `20260909000008` | 13,0 s | 17 / 7 / 35 | RLS sur toutes les tables |
| 9 | `20260909000009` | 3,8 s | 17 / 7 / 35 | |
| 10 | `20260909000010` | 4,7 s | 17 / 11 / 35 | |
| 11 | `20260910000011` | 2,7 s | 17 / 12 / 36 | |
| 12 | `20260911000012` | 2,7 s | 17 / 12 / 36 | |
| 13 | `20260915000013` | 3,8 s | 17 / 12 / 36 | |
| 14 | `20260921000014` | 7,7 s | 17 / 12 / 38 | Pré-script |
| 15 | `20260922000015` | 10,0 s | 19 / 14 / 44 | |
| 16 | `20260922000016` | 4,2 s | 19 / 16 / 44 | |
| 17 | `20260922000017` | 6,5 s | 19 / 19 / 44 | |
| 18 | `20260923000018` | 8,2 s | 21 / 22 / 48 | |
| 19 | `20260923000019` | 2,7 s | 21 / 21 / 48 | |
| 20 | `20260925000020` | 2,5 s | 21 / 21 / 48 | |
| 21 | `20260925000021` | 3,8 s | 21 / 24 / 48 | |
| 22 | `20260927000022` | 7,5 s | 23 / 24 / 56 | |
| 23 | `20260929000023` | 4,7 s | 23 / 24 / 56 | |
| 24 | `20260929000024` | 3,5 s | 23 / 26 / 56 | |
| 25 | `20261008000025` | 2,4 s | 23 / 26 / 56 | |
| 26 | `20261011000026` | 5,7 s | 23 / 27 / 56 | |
| 27 | `20261013000027` | 5,2 s | 23 / 27 / 56 | |
| 28 | `20261015000028` | 3,0 s | 23 / 28 / 56 | |
| 29 | `20261030112554` | 2,8 s | 23 / 29 / 56 | |
| 30 | `20261101000029` | 2,4 s | 23 / 30 / 56 | |
| 31 | `20261101000030` | 17,2 s | 23 / 38 / 51 | |
| 32 | `20261102000031` | 6,1 s | 23 / 42 / 51 | |
| 33 | `20261103000032` | 12,4 s | 23 / 50 / 51 | |
| 34 | `20261106000033` | 2,7 s | 23 / 50 / 51 | Tâche de clôture créée, inactive |
| 35 | `20261118000034` | 2,1 s | 23 / 50 / 51 | |
| 36 | `20261124000035` | 6,6 s | 24 / 51 / 52 | |
| 37 | `20261124000037` | 2,1 s | 24 / 51 / 51 | |
| 38 | `20261203000038` | 3,5 s | 24 / 51 / 51 | |
| 39 | `20261203000039` | 2,7 s | 24 / 51 / 51 | |
| 40 | `20261203000040` | 2,0 s | 24 / 51 / 51 | |
| 41 | `20261203000041` | 3,1 s | 24 / 51 / 51 | |
| 42 | `20261206000042` | 5,1 s | 24 / 55 / 51 | |
| 43 | `20261206000043` | 2,4 s | 24 / 55 / 51 | |
| 44 | `20261207000044` | 3,0 s | 24 / 56 / 51 | |

**État final** :
* 24 tables, toutes sous RLS (depuis la 008) ;
* 56 fonctions ;
* 51 politiques dans `public` ;
* historique de 44 lignes, dernière `20261207000044`.

Journal : `sorties\application-2026-12-14_113132Z.txt`, avec la sortie brute de chaque migration.

#### 24.17.3 Empreinte comparée à la production

Même requête de catalogue des deux côtés (`empreinte-schema.sql`, hors dépôt : 15 catégories, membres des extensions exclus), plus l'empreinte des signatures des fonctions appelables. Production en lecture seule.

| Catégorie | Essai | Production | Verdict |
| :--- | :---: | :---: | :--- |
| Relations | 25 | 26 (25 sans `_backup_profiles_pre_auth4`) | Identique, hors écart connu n° 2 |
| Colonnes | 266 | 274 (266 sans la table de sauvegarde) | Identique, hors écart connu n° 2 |
| Contraintes | 133 | 133 | Identique |
| Index | 106 | 106 | Identique |
| Fonctions (corps, mode, réglages, propriétaire, droits) | 56 | 57 (56 sans `rls_auto_enable`) | 55 identiques ; la 56e ne diffère que par les commentaires de son corps (écart connu n° 4) |
| Politiques (`public` et `storage`) | 59 | 59 | Identique |
| Déclencheurs | 30 | 30 | Identique |
| Déclencheurs d'événement | 6 | 7 (`ensure_rls`) | Identique, hors écart connu n° 3 |
| Vues | 1 | 1 | Identique |
| Droits sur `public` ; droits par défaut | 1 ; 6 | 1 ; 6 | Identiques |
| Extensions | 6 | 6 | Identiques (noms) |
| Stockage (compartiments) | 2 | 2 | Identique |
| Tâche planifiée | 1, inactive | 1, active | Même tâche ; inactive par décision |
| Historique | 44, dernière `20261207000044` | 44, dernière `20261207000044` | Identique |
| Signatures des 41 fonctions appelables | `9652fed5…` | `9652fed5…` (référence du lot E) | Identiques |

**Écarts connus** (lot 0.2c ; tous expliqués, aucun nouveau) :
* n° 2 : table `_backup_profiles_pre_auth4`, en production seulement (données réelles, jamais copiées) ;
* n° 3 : fonction `rls_auto_enable()` et déclencheur d'événement `ensure_rls`, option de la plateforme sur la production ;
* n° 4 : `create_custom_product_and_associate`.
  * Le corps est rangé sans ses commentaires en production : empreinte `78445fb8…`, contre `070fc4e1…` pour le dépôt.
  * Sans les commentaires, l'empreinte est identique des deux côtés : `6eae5c8b…`. Droits, mode et paramètres sont identiques.
  * Le comparateur ne traitait pas cet écart et l'a signalé ; la lecture fonction par fonction l'a ramené à l'écart connu ;
* tâche de clôture : active en production, inactive dans l'essai, par décision.

Pour P-4, cette empreinte remplace le relevé complet du kit C. Elle couvre la structure et les droits, pas les réglages Auth ni ceux de l'API.

#### 24.17.4 Security Advisor : essai et production

| | Essai (11:40 et 12:02 UTC) | Production (dernier relevé documenté : lot D, 2026-12-14, § 24.14) |
| :--- | :---: | :---: |
| Erreurs | 1 : vue `v_market_demands_aggregated` | 1 : même vue |
| Fonctions `SECURITY DEFINER` exécutables par `anon` | 7 | 8 |
| Fonctions `SECURITY DEFINER` exécutables par `authenticated` | 31 | 32 |
| Avertissement Auth | 0 | 1 : protection contre les mots de passe divulgués désactivée (S-15) |
| **Total des avertissements** | **38** | **41** |
| **Informations** | **0** | **1** |

**Causes prouvées** :
1. L'erreur est la même : la vue `v_market_demands_aggregated`. Preuves : relevé de l'essai ; fiche 17 et relevés suivants de la production.
2. Les 38 fonctions signalées dans l'essai ont les mêmes droits en production :
   * l'empreinte « fonction » (corps, mode `SECURITY DEFINER`, réglages, propriétaire, droits `EXECUTE`) est identique pour 55 des 56 fonctions de l'essai ; la 56e ne diffère que par les commentaires de son corps (écart n° 4) ;
   * les signatures et les droits des 41 fonctions appelables sont identiques (`9652fed5…`) ;
   * les 7 fonctions `anon` de l'essai sont celles que `security-rules.md` § 11 (lot E) liste pour la production.
3. La seule fonction de `public` présente en production et absente de l'essai est `rls_auto_enable()` : empreinte du 2026-12-14, écart n° 3.
   * En production, elle est `SECURITY DEFINER` et exécutable par `PUBLIC`, `anon` et `authenticated` : lecture de `base.sql` dans la sauvegarde du 2026-12-02, revue `SECURITY DEFINER` § 4.7.
   * Le lot E a établi que le Security Advisor de la production la compte parmi les 8 fonctions `anon`.
   * Ce droit est sans effet : PostgreSQL refuse l'appel direct d'une fonction de déclencheur (verdict « justifié » du 2026-12-06).
4. L'information de la production porte sur `_backup_profiles_pre_auth4` : RLS active sans politique.
   * Preuves : fiche 17, rapport de restauration 0-II § 7.7 ; « même information » aux relevés suivants.
   * Cette table n'existe pas dans l'essai (écart n° 2) : 0 information.
5. L'avertissement Auth de la production est la protection contre les mots de passe divulgués, désactivée (S-15).

**Hypothèses, non vérifiées** :
* **H-1** : le 32e avertissement `authenticated` de la production est aussi `rls_auto_enable`.
  * Cohérent avec ses droits (cause 3) et avec le calcul : 28 au relevé de la fiche 17, plus les 4 de MP-3a, font 32 ; 31 + 1 = 32.
  * Mais la liste nominative des 32 n'a pas été relue.
* **H-2** : l'absence de l'avertissement Auth dans l'essai. Cause non établie. Pistes :
  * les réglages par défaut d'un projet neuf diffèrent de ceux de la production : protection active, ou réglage absent ;
  * ou le Security Advisor applique cette règle autrement à un projet neuf.
  * Le second relevé de 12:02 UTC, environ 2 h 30 après la création, est identique au premier : un simple délai de calcul est moins probable.
  * À vérifier par le porteur du projet dans la console de `radiza-essai` (réglages Auth des mots de passe), sans rien modifier.
* **H-3** : les nombres de la production sont inchangés depuis le lot D.
  * Probable : aucune migration ni aucun changement de configuration depuis.
  * Non relu, conformément à la consigne « ne rien exécuter sur la production ».

**Bilan** : les avertissements et l'information en plus dans la production viennent d'objets propres à la production : `rls_auto_enable`, la table de sauvegarde et un réglage Auth. Pour les objets communs, l'essai et la production sont identiques : l'essai ne masque aucun avertissement de la production. Une relecture du Security Advisor de la production, en lecture seule, confirmerait H-1 et H-3 : à autoriser si le porteur du projet le souhaite.

#### 24.17.5 Configuration locale vers l'essai

| Fichier (ignoré par Git, créé le 2026-12-14) | Contenu (noms seulement) |
| :--- | :--- |
| `.env.development.local` (racine, Web) | `NEXT_PUBLIC_SUPABASE_URL` et `NEXT_PUBLIC_SUPABASE_ANON_KEY` de l'essai (clé publique `anon`).<br>`NEXT_PUBLIC_APP_URL=http://localhost:3000`.<br>`CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` vides : Cloudinary neutralisé |
| `mobile/.env.development.local` | `EXPO_PUBLIC_SUPABASE_URL` et `EXPO_PUBLIC_SUPABASE_ANON_KEY` de l'essai (clé publique `anon`).<br>`EXPO_PUBLIC_WEB_URL` vide : aucun lien d'e-mail ne mène au Web de production |

Aucune clé secrète, aucune `service_role`. Les deux `.env.local` ne sont pas modifiés.

**Vérification des cibles**, sans afficher les clés : chargeurs installés de Next.js et d'Expo, et lecteur de configuration du mobile.

| Contrôle | Résultat |
| :--- | :--- |
| `next dev` | Lit `.env.development.local` puis `.env.local` ; la première valeur l'emporte, même vide.<br>Adresse et clé de l'essai (jeton de rôle `anon`, projet de l'essai) ; Cloudinary vide |
| `next build` | `.env.local` seul : production, inchangée. Le site déployé n'est pas concerné : ces fichiers ne sont pas dans Git |
| Expo (développement, donc Expo Go) | `.env.development.local` prioritaire sur `.env.local` : adresse et clé de l'essai.<br>Lecteur de configuration du mobile : prêt, projet de l'essai, aucune adresse Web |
| Lecture anonyme des réglages Auth publics de l'essai | HTTP 200 ; e-mail actif ; Google non configuré ; inscriptions ouvertes ; **confirmation d'e-mail active** |
| Lecture anonyme de `countries` sur l'essai | HTTP 200, 1 ligne (référence des migrations) |

**Attention** :
* tant que ces deux fichiers existent, `next dev` et Expo Go travaillent sur l'essai, pas sur la production ;
* retour à la production : supprimer les deux fichiers (P-12) ;
* au prochain démarrage d'Expo, la ligne « env: load » doit citer `.env.development.local`.

#### 24.17.6 Contrôles de sécurité G3-1 sur l'essai

* **Batterie** : `supabase/tests/g3_1_ecritures_mobile_test.sql`, inchangée (SHA-256 `7472f4b6…d871d593`).
  * Lancée par `controles-g3-1-essai.ps1` ; mot de passe saisi par le porteur du projet.
  * Elle crée ses données d'essai dans une transaction et se termine par `ROLLBACK`.
* **Résultat** (11:56:58 à 11:57:28 UTC) : **39 / 39**, code `psql` 0, aucune erreur ni avertissement.
* **Points couverts** :
  * refus du visiteur (01 à 04) et du revendeur (05 à 07) ;
  * refus de la société B, y compris par requête forgée (08 à 11, 19) ;
  * transitions A12, ADR-047 et D2 (12 à 18, 22, 23) ; refus de l'administration (21) ;
  * report de date et notification (24, 34) ;
  * demandes avec les arguments exacts du mobile (25 à 30, 35, 36) ;
  * notifications ciblées, sans doublon (32) ;
  * droits `EXECUTE` des 8 fonctions (37) ; RLS active (38) ; aucune écriture directe sur `demands` (39).
* **Données résiduelles** : aucune.
  * État avant = état après : 0 compte, 0 identité, historique 44, 0 fichier, 0 ligne d'essai, mêmes nombres par table.
  * Recompte indépendant par le connecteur : 108 lignes dans `public`, toutes de référence, venues des migrations (pays 1, provinces 26, produits 72, catégories du fil 9) ; 0 ligne métier.
* `session_replication_role = replica`, utilisé par la batterie, est accepté pour `postgres` sur Supabase.
* **Anomalie** : aucune.

#### 24.17.7 Non fait, prérequis restants, décisions attendues

**Non fait, sur instruction** :
* les quatre comptes d'essai (P-6) ;
* la recette sur téléphone (T-1 à T-15) ;
* l'activation de G3-1, même sur l'essai (P-9) : `writeGate.ts` inchangé, `MOBILE_WRITE_POLICY = G2_WRITE_POLICY`.

Rien en production. Aucun commit, push, fusion ni déploiement. Le travail Git en attente n'est pas modifié, sauf les ajouts de documentation de cette suite (ADR-102, ce paragraphe et son en-tête, `g3-1-preparation.md`).

**Prérequis restants** :
1. **P-5**, par le porteur du projet, dans la console de `radiza-essai` seulement :
   * Site URL `http://localhost:3000` ;
   * URL de redirection `http://localhost:3000/auth/callback` et `http://localhost:3000/auth/confirm` ;
   * confirmation d'e-mail désactivée sur l'essai ; sinon, le service d'e-mail par défaut n'écrit qu'aux membres de l'équipe ;
   * politique de mot de passe identique à la production ;
   * Google non configuré.
2. **P-10** : règles du connecteur pour l'essai. Pratique suivie aujourd'hui : référence de l'essai nommée à chaque appel ; écritures par script, sur autorisation.
3. **P-6**, puis **P-9** : après l'accord du porteur du projet.

**Décisions attendues** :
1. Création des quatre comptes d'essai, par le porteur du projet, par les parcours du Web local branché sur l'essai.
2. **D-G3-2** : activation de G3-1 sur l'essai seulement, ligne gardée hors commit, puis recette T-1 à T-15.
3. Facultatif : relecture en lecture seule du Security Advisor de la production (H-1, H-3).
4. Toujours ouverts : banc sur copie restaurée (facultatif), R-1, R-2, commit par le porteur du projet.

#### 24.17.8 Relecture du Security Advisor de la production (lecture seule, autorisée)

Autorisée le 2026-12-14 par le porteur du projet, « en lecture seule afin de vérifier les hypothèses H-1 et H-3 ». Un seul appel au connecteur (`get_advisors`, sécurité), à 12:24:04 UTC. Aucune correction, aucune modification.

| Élément | Production (12:24 UTC) | Essai (12:02 UTC) |
| :--- | :---: | :---: |
| Erreur : vue `v_market_demands_aggregated` | 1 | 1 |
| Fonctions `SECURITY DEFINER` exécutables par `anon` | 8 | 7 |
| Fonctions `SECURITY DEFINER` exécutables par `authenticated` | 32 | 31 |
| Protection des mots de passe divulgués désactivée | 1 | 0 |
| Information : `_backup_profiles_pre_auth4`, RLS sans politique | 1 | 0 |
| **Total** | **1 / 41 / 1** | **1 / 38 / 0** |

* **H-1 confirmée** : les listes nominatives coïncident. La production compte les 7 fonctions `anon` et les 31 fonctions `authenticated` de l'essai, plus `rls_auto_enable` dans chacune des deux listes.
* **H-3 confirmée** : 1 / 41 / 1, comme au lot D.
* **H-2 ouverte** : l'avertissement Auth reste absent de l'essai. À constater dans les deux consoles, en lecture seule, lors des réglages Auth (fiche de recette, réglage 0.5).
* L'essai ne masque aucun avertissement de la production. Aucune alerte nouvelle en production.

**Fiche de recette** préparée hors dépôt : `D:\radiza-mission-a\essai\fiche-recette-g3-1-essai.md`.
* Contenu : réglages Auth, quatre comptes, données d'essai par les parcours du Web local, activation temporaire de G3-1 limitée à l'essai, ordre des scénarios T-1 à T-15.
* Activation proposée, à confirmer : dans `bootstrap.ts`, et non dans `writeGate.ts`, seulement si l'application vise `radiza-essai` ; retirée à T-15, jamais commitée.
* Constat de préparation : sur le mobile, le bouton de demande n'apparaît pas sur une production planifiée (règle d'affichage du Web). T-5 se fait donc en deux temps : T-5a, bouton absent ; T-5b, facultatif, changement de statut sur le Web pendant la saisie, pour voir le refus de la fonction.

### 24.18 Recette G3-1 sur Expo Go dans `radiza-essai` ; retour à G2 obtenu à la troisième tentative seulement (2026-12-15, ADR-102, suite)

**Messages du porteur du projet** (2026-12-15) :
* inscriptions revendeurs refusées : diagnostic demandé avant tout scénario, sans contournement des règles de sécurité, sans création de compte en base, sans modification de la production ;
* autorisations :
  * lectures SQL en lecture seule sur `radiza-essai` (`ptbzpnizrjbsmehwhvby`) ;
  * activation temporaire de G3-1 dans `bootstrap.ts`, et non dans `writeGate.ts`, seulement si l'identifiant réellement utilisé est exactement `ptbzpnizrjbsmehwhvby` ; sinon, rien n'est activé et G2 reste en vigueur ;
  * sauvegarde du fichier et de son empreinte avant toute modification ; `writeGate.ts` de production inchangé et en G2 ;
  * scénarios T-1 à T-15 dans l'ordre, contrôles en lecture seule après chaque bloc ; T-5a, et T-5b seulement si la mémoire du poste le permet ;
  * arrêt immédiat en cas de problème de sécurité, d'écriture inattendue ou de comportement non conforme ;
  * à T-15, restauration exacte de `bootstrap.ts`, vérification de son empreinte et du retour à G2 ;
* « Confirm email » maintenu sur l'essai ; inscriptions retentées le 15/12, après retour du quota d'envoi ;
* quantités d'essai ajustées : T-6 et T-11 à 2 t ;
* limites : aucune activation de G3-1 en production ; aucune migration ; aucun commit, push, fusion ni déploiement ; aucune création de compte ou de donnée sans autorisation ; aucune correction fonctionnelle sans diagnostic préalable et accord.

**Rien n'a été modifié en production**, qui n'a pas été sollicitée ce jour.
* Toutes les lectures de l'agent ont visé `radiza-essai` : requêtes en transaction en lecture seule (`SET LOCAL transaction_read_only = on`), journaux Auth et API de l'essai. Aucune adresse ni aucun identifiant n'a été affiché.
* Les comptes et les données d'essai ont été créés par le porteur du projet, par les parcours du Web local branché sur l'essai, puis sur le téléphone pendant les scénarios.
* Seule écriture de l'agent dans le dépôt pendant la recette : les deux lignes temporaires de `bootstrap.ts`, retirées à T-15.

Rapport complet hors dépôt : `D:\radiza-mission-a\essai\sorties\rapport-recette-g3-1-2026-12-15.md`.

#### 24.18.1 Refus des inscriptions revendeurs (diagnostic)

* Constat, dans les journaux Auth de l'essai (14/12) :
  * les inscriptions des deux sociétés ont envoyé leurs e-mails de confirmation (12:52 et 13:19 UTC) ;
  * les 5 tentatives revendeurs suivantes (13:24 à 13:33 UTC) ont été refusées en 429 `over_email_send_rate_limit` ;
  * aucun compte résiduel (2 comptes en tout).
* Cause : « Confirm email » actif, avec le service d'e-mails intégré de Supabase, limité à 2 e-mails par heure pour tout le projet.
* Nature : réglage Auth et limite de la plateforme. Ce n'est ni une règle métier, ni un défaut propre aux revendeurs ; le refus est attendu avec ce réglage.
* Défaut d'affichage relevé : le Web montre le message générique « La création du compte a échoué… » pour un 429 (`src/lib/actions/auth.ts`). Correction proposée, non appliquée.
* Suite : confirmation maintenue par le porteur du projet ; R1 et R2 créés le 15/12 par le formulaire normal, sans erreur.

#### 24.18.2 Prérequis contrôlés avant l'activation (lecture seule)

* Quatre comptes confirmés et inscrits jusqu'au bout : sociétés A et B ; R1 grossiste à Kinshasa ; R2 détaillant au Haut-Katanga.
* Société A : Maïs frais récoltée et publique (100 t), Banane en culture, Carotte planifiée, Tomates passée en culture par le porteur du projet. Société B : Manioc récoltée et publique.
* C-T10 (Maïs frais, 95 t à 25 USD) ouverte, vente du 14 au 17/12, destination Kinshasa avec arrivée au 14/12 ; C-T12 (Tomates) en brouillon.
* Cohérence de C-T10 vérifiée avant toute demande de modification : aucune règle ne lie la date d'arrivée à la date de fin ; recette à mener au plus tard le 17/12.
* Commande de R1 : 1 t sur C-T10, destination Kinshasa, en attente, 1 t réservée. Demande de R2 : 2 t sur Maïs frais, Haut-Katanga, active.
* Province de la société A restée Kongo-Central : sans effet sur les scénarios.
* Les deux `.env.development.local` visent `ptbzpnizrjbsmehwhvby` ; `writeGate.ts` en G2 (`0953ab4b…`) ; `bootstrap.ts` intact (`1dc1a2f6…`).

#### 24.18.3 Activation temporaire de G3-1, sur l'essai seulement

* Sauvegarde : `D:\radiza-mission-a\essai\sauvegarde-bootstrap\bootstrap.ts.avant-g3-1`, avec son empreinte SHA-256 (`1dc1a2f6…`), contrôlée.
* Vers 13:05 UTC, deux lignes de `mobile/src/services/supabase/bootstrap.ts` modifiées :
  * l'import, pour ajouter `G3_1_WRITE_POLICY` ;
  * l'appel `createWriteGatedClient`, qui reçoit `G3_1_WRITE_POLICY` seulement si l'URL du client est exactement `https://ptbzpnizrjbsmehwhvby.supabase.co`, sinon `MOBILE_WRITE_POLICY` (G2).
* `writeGate.ts` jamais modifié : la production reste en G2, même si le fichier d'environnement disparaît.
* Garde pendant l'activation : tests du verrou à 16 réussis et 2 échecs voulus, qui signalent que G3-1 est branchée.
* Preuve de la cible : la connexion de R1 depuis le téléphone (Android, Expo Go) est enregistrée dans les journaux Auth de l'essai à 13:13:18 UTC.
* Jamais commitée.

#### 24.18.4 Scénarios T-1 à T-14 : conformes ; T-5b reporté

Contrôle de chaque scénario : lecture seule en base et journaux de l'API de l'essai, pour les requêtes d'écriture parties du téléphone. Ordre d'exécution : bloc R1 (T-1 à T-5a), bloc société A (T-6 à T-12, puis T-14 pour A), T-13 avec la société B, T-14 pour R1.

| N° | Compte | Résultat | Constat |
| :---: | :--- | :--- | :--- |
| T-1 | R1 | Conforme | 13:17:08 UTC : demande générale Maïs, 5 t, Kinshasa, active ; 1 notification « demande générale » à la société A seulement (B ne vend pas de Maïs) |
| T-2 | R1 | Conforme | 13:19:03 : la même demande passe à 8 t et Kongo-Central ; aucune nouvelle demande ; aucune notification |
| T-3 | R1 | Conforme | Double appui sur la confirmation : un seul appel `cancel_demand` (204) à 13:24:38 ; demande annulée ; aucune erreur. Le second appui est absorbé par l'écran (bouton bloqué pendant l'envoi) : le cas « déjà annulée » de la fonction n'a pas été atteint depuis le téléphone |
| T-4 | R1 | Conforme | 13:27:57 : un seul appel `create_production_demand` ; demande sur Maïs frais, 3 t, Kinshasa, active ; 1 notification « demande sur votre récolte » à A |
| T-5a | R1 | Conforme | Pas de bouton de demande sur Carotte (planifiée) ; bouton présent sur Banane (en culture) ; aucune requête d'écriture |
| T-5b | — | **Reporté** | Faire tourner le Web local et Expo ensemble était impossible dans de bonnes conditions (environ 0,5 Go de mémoire libre sur 3,9 Go). Les autres scénarios n'en dépendent pas |
| T-6 | A | Conforme | 13:43:33 : un seul appel `create_campaign_with_destinations` ; brouillon C-T6 de 2 t à 30 USD (15/12/2026 au 14/01/2027), destination Kinshasa (arrivée 29/12, date limite 25/12, un dépôt), zone Kinshasa ; Maïs frais à 97 t engagées sur 100 ; aucune notification. Titre laissé à la valeur proposée par défaut |
| T-7 | A | Conforme | 13:47:21 : mise à jour du statut (200) et notification d'ouverture (204) ; R1 notifié une fois (grâce à sa demande de T-4) ; R2 non notifié (Haut-Katanga non desservi) |
| T-8 | A | Conforme | Suspension 13:50:14, réactivation 13:50:35, clôture 13:50:55 ; aucun doublon de notification à la réactivation ; Maïs frais revenu à 95 t engagées |
| T-9 | A | Conforme | 13:53:23 : `reopen_campaign` puis notification d'ouverture ; C-T6 revenue « active » ; 97 t engagées ; R1 toujours notifié une seule fois ; une entrée d'audit « campagne rouverte » |
| T-10 | A | Conforme | 13:55:55 : un seul appel `update_destination_arrival_date` ; arrivée de C-T10 à Kinshasa reportée du 14/12 au 21/12, ancienne date conservée ; commande de R1 mise à jour ; R1 notifié une fois ; une entrée d'audit. Message et notification sans accents (défaut existant de la fonction serveur) |
| T-11 | A | Conforme | 14:04:51 : un seul appel (la fonction de création envoie elle-même la notification d'ouverture) ; « ESSAI C-T11 » ouverte, 2 t à 35 USD ; 99 t engagées sur 100 ; R1 notifié une fois ; R2 jamais. Destination restée aux dates proposées par défaut |
| T-12 | A | Conforme | Refus D2 affiché (production récoltée exigée ; statut actuel : en culture) avant tout envoi ; brouillon Tomates inchangé ; aucune notification ; aucune requête d'écriture |
| T-14 (A) | A | Conforme | Proposition, refus d'une demande, notification marquée comme lue, profil de la société : quatre refus du verrou ; 0 proposition ; toutes les notifications encore non lues ; aucune mise à jour |
| T-13 | B | Conforme | Aucune campagne de A à l'écran. En base, sous les droits de B (lecture seule) : les 3 campagnes actives de A, publiques, sont lisibles mais non affichées par l'espace Société ; 0 brouillon de A ; aucune destination de brouillon |
| T-14 (R1) | R1 | Conforme | Commande sur C-T6, notification marquée comme lue, profil du revendeur : trois refus du verrou ; toujours 1 commande et 1 réservation ; rien en base |

* Maintenance du connecteur Supabase jusqu'à 15:00 UTC : T-11 et T-12 ont été vérifiés après coup, à 15:19 UTC, avec les journaux de toute la période ; aucune écriture inattendue dans l'intervalle.
* Aucune écriture inattendue de T-1 à T-14.

#### 24.18.5 T-15 : retour à G2 non conforme à deux reprises, conforme à la troisième tentative

**Restauration du fichier** : `bootstrap.ts` recopié depuis la sauvegarde à 16:30:32 UTC. Il est identique octet pour octet à l'original (comparaison et empreinte `1dc1a2f6…`) ; la ligne 48 est rétablie, sans mention de G3-1 ; fins de ligne LF. `writeGate.ts` toujours en G2 (`0953ab4b…`).

**Le retour à G2 n'a pas fonctionné dès la première tentative.** Le fichier était correct, mais le téléphone a continué d'exécuter le code chargé sous G3-1, et des écritures ont été acceptées sur l'essai.

| Tentative | Préparation du téléphone | Résultat | Écritures acceptées (essai seulement) |
| :---: | :--- | :--- | :--- |
| 1 | Consigne : rechargement par la touche `r` dans le terminal d'Expo. Non confirmé par le porteur du projet. Expo tournait depuis 15:37:42 UTC, avant la restauration | **Non conforme** : les trois tentatives acceptées | 16:36:26 : demande générale de R1 (Maïs, 5 t, Kinshasa), avec une notification « demande générale » à A ; 16:39:55 : brouillon de 1 t sur Maïs frais créé par A ; 16:40:15 : ESSAI C-T11 suspendue par A |
| 2 | Consigne : Expo arrêté puis relancé avec `--clear` (nouveau processus à 17:05:42 UTC) ; Expo Go balayé hors des applications récentes ; projet rouvert par le QR code | **Non conforme** : la première tentative acceptée ; arrêt immédiat par le porteur du projet, comme demandé | 17:08:49 : demande générale de R1 (Maïs, 5 t, Kinshasa), avec une notification « demande générale » à A |
| 3 | Arrêt forcé d'Expo Go par les paramètres d'Android, puis réouverture du projet | **Conforme** : trois refus du verrou | Aucune |

**Diagnostic** (lecture seule, aucune correction) :
* fichiers en G2, sans variante par plateforme ; un seul client créé ; logique du verrou correcte ;
* bundle Android servi par Metro vers 16:50 UTC : en G2 (appel avec `MOBILE_WRITE_POLICY`, sans condition) ; la copie téléchargée pour ce contrôle a été supprimée après lecture ;
* après la relance, le téléphone était connecté au nouveau Metro, mais celui-ci n'avait pas encore construit de bundle Android à 17:12 UTC ;
* les services, donc le verrou, sont construits une seule fois, au chargement du JavaScript (`mobile/src/services/index.ts`) ; la session a continué sans redémarrage visible (déconnexion à 16:54, connexion à 17:07) ;
* cause la plus probable : le téléphone n'avait pas rechargé le JavaScript. Elle n'est pas prouvée directement ; les refus de la troisième tentative, après un arrêt forcé, vont dans son sens ;
* production non concernée : G3-1 n'a existé que dans la copie locale de `bootstrap.ts`, jamais commitée, et limitée à l'URL de l'essai.

**Troisième tentative** (après l'arrêt forcé). Deux actions ont été remplacées, car l'écran les aurait refusées avant d'atteindre le verrou : Maïs frais était plein (100 t engagées sur 100) et la création d'un brouillon aurait échoué faute de volume.
* R1, demande générale (Maïs, 5 t, Kinshasa) : « Demande non envoyée », avec le message du verrou.
* Société A, report de la date d'arrivée de C-T10 (Kinshasa) au 22/12 : « Impossible de mettre à jour », avec le message du verrou.
* Société A, réactivation d'ESSAI C-T11 : « Erreur », avec le message du verrou.
* Le compte rendu du porteur du projet ne décrit pas le chargement du bundle ; ce sont les trois refus qui montrent que le téléphone exécutait le code G2.

**Vérifications finales** :
* journaux de l'API de l'essai : aucune requête d'écriture depuis 17:09 UTC ; seulement des connexions et déconnexions (17:13, 17:21, 17:27 UTC) ;
* base de l'essai : 5 demandes et 5 campagnes, comme avant la troisième tentative ; ESSAI C-T11 toujours suspendue ; arrivée de C-T10 toujours au 21/12 ; 9 notifications, toutes non lues ; aucune mise à jour depuis 17:09 UTC ;
* Expo arrêté par le porteur du projet ; aucun processus Node restant ;
* tests `supabase-verrou-ecritures` et `supabase-verrou-g3-1` : code 0, 18 / 18 ;
* empreintes : `bootstrap.ts` `1dc1a2f6…` (original), `writeGate.ts` `0953ab4b…` (G2).

Procédure de retour à G2 renforcée en conséquence : `docs/g3-1-preparation.md` § 9.3.

#### 24.18.6 Données d'essai laissées en place

Sur décision du porteur du projet, aucune donnée n'est modifiée ; les écritures acceptées par erreur sont conservées comme traces de la recette :
* deux demandes générales actives de R1 (Maïs, 5 t, Kinshasa ; 16:36:26 et 17:08:49 UTC) ;
* ESSAI C-T11 suspendue (16:40:15 UTC) ;
* deux notifications « Nouvelle demande générale » à la société A (16:36 et 17:08 UTC) ;
* le brouillon de 1 t, identifié ci-dessous.

| Brouillon de 1 t | Valeur |
| :--- | :--- |
| Titre | « Campagne Production de Maïs frais » (titre proposé par défaut, porté aussi par C-T6 et C-T10) |
| Production | « Production de Maïs frais » (société A) |
| Statut | Brouillon |
| Quantité, prix, minimum | 1 t, 30 USD, 1 t |
| Période | Du 15/12/2026 au 14/01/2027 |
| Destination | Kinshasa (Kinshasa), arrivée 15/12/2026, sans date limite, dépôt principal de Gombe |
| Commandes, réservations | Aucune |
| Créé le | 15/12/2026 à 16:39:55 UTC, à la première tentative de T-15 |

* Ce brouillon porte Maïs frais à 100 t engagées sur 100 : plus aucune campagne n'est possible sur cette production tant qu'il existe.
* Le Web n'offre pas de suppression de campagne : seule l'annulation (« Annuler la campagne », irréversible) retire le brouillon du volume engagé, en gardant l'enregistrement. À faire, si le porteur du projet le souhaite, depuis le Web local branché sur l'essai, sans SQL.
* **Mise à jour du 2026-12-15, 18:03:20 UTC** : le porteur du projet a annulé ce brouillon depuis le Web local branché sur l'essai (« Annuler la campagne »). Vérifié en lecture seule : statut « annulée », enregistrement conservé ; Maïs frais revenu à 99 t engagées sur 100 ; une seule requête d'écriture, aucune notification ni entrée d'audit nouvelle.

État de l'essai à la fin de la recette : 5 demandes (4 actives, 1 annulée) ; 5 campagnes (2 actives : C-T10 et C-T6 ; 2 brouillons : Tomates et le brouillon de 1 t ; 1 suspendue : ESSAI C-T11) ; 1 commande ; 1 réservation ; 0 proposition ; 9 notifications, toutes non lues ; 3 entrées d'audit.

#### 24.18.7 Observations et propositions, aucune appliquée

Observations sans gravité :
* messages et notification du report de date sans accents : ils viennent tels quels de la fonction serveur `update_destination_arrival_date`, et le Web affiche les mêmes ;
* refus du verrou titré « Erreur » sur certains écrans, au lieu de « … non envoyée » ;
* création d'une campagne ouverte en un seul appel : la fonction envoie elle-même la notification d'ouverture, dans la même transaction ;
* trois campagnes portent le même titre « Campagne Production de Maïs frais » ; aucune règle ne l'interdit ;
* société A restée en Kongo-Central ; villes saisies librement.

Propositions :
1. Message explicite pour l'erreur 429 dans les inscriptions Web.
2. Accents dans les messages de `update_destination_arrival_date` : migration séparée.
3. Titre « … non envoyée » au lieu de « Erreur » pour les refus du verrou.
4. Procédure de retour à G2 renforcée (`docs/g3-1-preparation.md` § 9.3) : consignée dans la documentation, sans changement de code.
5. SMTP de production avant la publication (S-15, déjà suivi).

#### 24.18.8 État après la recette et suite

* G3-1 toujours **non activée en production** ; verrou mobile en G2 ; aucune écriture mobile ouverte.
* Les deux `.env.development.local` restent en place : `next dev` et Expo Go visent l'essai ; `next build` vise la production.
* `radiza-essai` conservé, jamais supprimé ; la plateforme le met en pause après 7 jours sans activité.
* Décisions à venir : propositions 1 à 3 ; annulation éventuelle du brouillon de 1 t par le porteur du projet ; R-1 (recette de W2 au premier usage réel), R-2 (décision G3), puis D-G3-2 pour la production, avec la procédure du § 9.3 de `docs/g3-1-preparation.md` à chaque activation ou retour ; commit par le porteur du projet.
* Documentation de cette recette, par ajouts seulement, sur autorisation du porteur du projet : ce paragraphe ; ADR-102 (suite) ; `docs/development-status.md` ; `docs/changelog.md` ; `docs/g3-1-preparation.md` § 9.

---

## 25. Finalisation du Web, lot 1 : S-06, refus 429, part du code de S-15 (2026-12-15, ADR-103)

### 25.1 Mandat

Mission du porteur du projet, le 2026-12-15 : finaliser le Web avant le mobile.

* Objectifs : S-06 ; message du refus 429 ; S-15 (Auth, SMTP, sécurité) ; autres anomalies Web ; vérification des parcours ; documentation des travaux réellement faits.
* Corrections locales autorisées sans validation de chaque correction.
* Développement et essais sur `radiza-essai` seulement.
* Interdits : migration, SQL modificateur, nettoyage de données, commit, push, fusion, déploiement, configuration de production. Toute intervention extérieure est expliquée et attend l'accord du porteur du projet.

### 25.2 Travaux réalisés (local, non déployé)

| Sujet | Correction | Fichiers |
| :--- | :--- | :--- |
| S-06 | Middleware compilé : fichier déplacé dans `src/`. Règles d'aiguillage reprises sans changement de fond, en logique pure. URL de redirection propres ; `?redirect=` avec la page et sa requête ; actions serveur jamais redirigées | `src/middleware.ts` (déplacé), `src/lib/auth/routeGuard.ts` (nouveau), `src/lib/supabase/middleware.ts` |
| Refus 429 et autres refus d'Auth | Messages lus d'après le code d'erreur. Le 429 n'est plus un « mot de passe incorrect » ni un « vérifiez vos informations » | `src/lib/auth/authErrors.ts` (nouveau), `src/lib/actions/auth.ts`, `src/lib/actions/security.ts` |
| Demande de réinitialisation | Réponse unique conservée (anti-énumération) ; refus journalisé (code et statut) ; la page prévient que les envois sont limités | `src/lib/actions/auth.ts`, `src/app/forgot-password/page.tsx` |
| Longueur minimale du mot de passe | Constante unique `PASSWORD_MIN_LENGTH` (6) dans les actions et les formulaires | `src/app/register/company/page.tsx`, `src/app/register/reseller/page.tsx`, `src/app/reset-password/page.tsx`, `src/components/security/SecurityPasswordDrawer.tsx` |
| Tests | 26 tests unitaires nouveaux ; deux anciens scripts adaptés au nouvel emplacement des règles | `tests/unit/routeGuard.test.ts`, `tests/unit/authErrors.test.ts`, `scripts/test-auth4-38-account-type-lock.mjs`, `scripts/test-auth5-google-oauth.mjs` |

Le contrôle préalable du diagnostic S-06 (§ 6, point 2) a été fait sans accès à la production :
* sauvegarde scellée `2026-12-14_022501Z`, comptages seulement : admin 1, company 6, reseller 7, tous `completed` ; 3 `unassigned` / `pending` ;
* essai, en lecture seule : 4 profils, tous `completed`.

### 25.3 Vérifications

| Contrôle | Résultat |
| :--- | :--- |
| Tests unitaires du Web | **229 / 229** (203 + 26) |
| `tsc` ciblé (587 fichiers, tsconfig temporaire hors dépôt) | **Code 0**, deux fois |
| Anciens scripts hors ligne | 13/14, 27/28, 39/39, 15/15 : identiques à avant le lot. Échecs antérieurs, attentes périmées : TEST-4.38-02 (ancien libellé « Revendeur Professionnel ») et SCENARIO-15 (message brut de la fonction, remplacé par un message traduit) |
| Middleware, `next dev` sur l'essai (127.0.0.1:3005, garde de C: et de la mémoire, arrêté ensuite) | Compilé pour Edge (172 modules), sans avertissement |
| Visiteur sur les espaces | 307 vers `/login?redirect=…` avec la page et sa requête (ex. `/dashboard/company/orders?statut=active`) : seul le middleware peut produire cette adresse |
| Visiteur ailleurs | `/onboarding` : 307 vers `/login` ; `/`, `/login`, `/privacy`, `/register?error=no_account_google`, image publique : 200 |
| Cookie de session invalide | Redirection propre, aucune erreur |
| Action serveur sans session | Pas de redirection (404 « action inconnue » pour l'identifiant fictif envoyé) |
| Formes réelles des erreurs d'Auth sur l'essai (adresse `example.com`, aucun compte créé, vérifié) | `invalid_credentials` 400 → « Email ou mot de passe incorrect. » ; `weak_password` 422, raison `length`, minimum 6 |
| `next build` complet | **Non lancé** : marge de mémoire de 1,3 à 2,2 Go. À faire par Vercel au déploiement de W3 (ligne « Middleware » attendue dans le journal de build), ou en local avec une marge d'au moins 3 Go |
| Mobile | Non concerné : aucun fichier mobile modifié |

### 25.4 S-15 : fiche des réglages Auth et SMTP

Aucun de ces réglages n'a été modifié. L'agent ne peut pas les lire : la fiche 16 de la sauvegarde les donne « À relever ». Ordre proposé : relever, puis régler l'essai, essayer, puis la production avec l'accord écrit du porteur du projet. Console Supabase, menu **Authentication**.

| N° | Réglage | Valeur proposée | Remarque |
| :---: | :--- | :--- | :--- |
| 1 | SMTP personnalisé (Emails › SMTP Settings) | Fournisseur transactionnel et domaine d'envoi à choisir ; SPF, DKIM et DMARC publiés ; expéditeur « Radiza » | **Décision du porteur du projet.** Sans SMTP, 2 e-mails par heure et seulement vers les adresses de l'équipe : aucun utilisateur réel ne peut s'inscrire |
| 2 | Limite d'envoi d'e-mails (Rate Limits) | Selon le volume attendu (30 par heure par défaut avec SMTP) | Modifiable seulement avec SMTP |
| 3 | Modèles d'e-mail « Confirm signup », « Reset password », « Reauthentication » | **Prêts dans `supabase/templates/` (2026-12-18, § 26)** : `type=email`, `type=recovery&next=/reset-password`, code seul ; textes en français ; objets et procédure dans `README.md`. Pas de « Change email address » : aucune fonction de changement d'adresse | Architecture W (§ 9.3). La page `/auth/confirm` à bouton (lot 2) doit être servie avant le changement de modèle. Réglage de production : accord écrit |
| 4 | Site URL et Redirect URLs (URL Configuration) | Production : adresse publique du Web ; liste limitée à `<adresse>/auth/callback**`. Essai : `http://localhost:3000/**` | Relever d'abord |
| 5 | Confirm email | Actif (décision maintenue par le porteur du projet le 14/12) | — |
| 6 | Secure email change ; Secure password change | Actifs | Avec « Secure password change », une connexion de plus de 24 h doit se refaire avant un changement de mot de passe. Le Web l'explique désormais (`reauthentication_needed`) |
| 7 | Longueur minimale et composition du mot de passe | **8, sans règle de composition** (décision du porteur du projet du 2026-12-18). 6 aujourd'hui dans les deux projets | `PASSWORD_MIN_LENGTH` = 8 dans le code local (§ 26). Console de l'essai : à régler maintenant ; production : avec le déploiement du lot 2 |
| 8 | Protection contre les mots de passe divulgués | Indisponible : réservée au plan Pro (documentation Supabase) | Avertissement du Security Advisor accepté tant que le plan est gratuit |
| 9 | Jetons : durée (JWT expiry), rotation et délai de réutilisation des jetons de rafraîchissement | Valeurs par défaut : 3 600 s, rotation active, 10 s | Relever ; le middleware rafraîchit désormais la session à chaque requête |
| 10 | CAPTCHA | **Ne pas activer** | L'application n'envoie aucun jeton CAPTCHA : inscriptions et connexions seraient toutes refusées |
| 11 | Transmission de l'adresse IP (IP Address Forwarding) | Décision (N-1 ci-dessous) | Exige une clé secrète côté serveur : changement d'architecture |

**Constat nouveau N-1 (limites par adresse IP partagées).** Les inscriptions, connexions et rafraîchissements du Web partent des serveurs de Vercel, non du navigateur. Les limites par adresse IP de Supabase (par exemple 1 800 rafraîchissements par heure, par rafales de 30) s'appliquent donc à l'ensemble des utilisateurs du Web à la fois. Sans gêne pour la V1 expérimentale. La parade documentée (en-tête `Sb-Forwarded-For`) exige une clé secrète côté serveur et l'activation du réglage n° 11. Décision à prendre avant un trafic réel.

**Security Advisor de l'essai, relu le 2026-12-15 (lecture seule)** : même profil que la production. 1 erreur (vue `v_market_demands_aggregated`) ; 7 fonctions `SECURITY DEFINER` exécutables par `anon` ; 31 par `authenticated` ; protection contre les mots de passe divulgués désactivée. Ces points relèvent de la revue `SECURITY DEFINER` (G5, migration à autoriser).

### 25.5 Recette connectée à faire par le porteur du projet sur l'essai (faite : § 25.8)

Avec `next dev` (port 3000, `.env.development.local` : essai) et les comptes de l'essai (A, B : Société ; R1, R2 : Revendeur). Aucune écriture n'est nécessaire, sauf aux points 8 à 10.

1. **Lien profond** : déconnecté, ouvrir `/dashboard/company/orders`. La connexion de A doit mener à cette page, pas à l'accueil de l'espace.
2. **Déjà connecté** (A) : `/login`, `/register` et `/onboarding` mènent à `/dashboard/company`. `/dashboard` mène à `/dashboard/company` ; `/dashboard/notifications` aux notifications de la Société.
3. **Cloisonnement** : A sur `/dashboard/reseller` ou `/dashboard/admin` → `/unauthorized`. Même essai avec R1 sur `/dashboard/company`.
4. **Session longue (point central de S-06)** : rester connecté plus d'une heure, puis naviguer sans enregistrer de formulaire. Aucun renvoi vers `/login` ne doit se produire.
5. **Action après une longue inactivité** : après le point 4, marquer une notification comme lue. L'action doit aboutir.
6. **Déconnexion** : retour à `/login`. Rouvrir ensuite une page d'espace par son adresse doit mener à `/login?redirect=…`.
7. **Mauvais mot de passe** : « Email ou mot de passe incorrect. »
8. **Mot de passe oublié** (adresse d'un compte de l'essai) : page de confirmation avec la nouvelle phrase sur les envois limités. L'e-mail n'arrive que si l'adresse appartient à l'équipe Supabase.
9. **Espace Sécurité** : nouveau mot de passe de 3 caractères → message de longueur ; mot de passe identique → « doit être différent ».
10. **Facultatif, crée un compte non confirmé sur l'essai** : inscription avec une nouvelle adresse. Attendu : un message clair (429, ou « L'envoi d'e-mails vers cette adresse n'est pas encore ouvert »), jamais « vérifiez vos informations ».

Non essayables sur l'essai : administrateur (aucun compte), Google (fournisseur non relevé sur l'essai). À voir en ligne après W3, en navigation seulement.

### 25.6 Anomalies et décisions restantes du Web

| Sujet | État | Il faut |
| :--- | :--- | :--- |
| S-06 | Corrigé ; recette connectée sur l'essai conforme, lot 1 validé le 2026-12-18 (§ 25.8) ; déployé le même jour (W3, PR n° 8, `b182ae0`) ; renvoi du middleware constaté en production par requête anonyme (§ 25.9) | Étape 0 et L1 à L6 de la recette en ligne, reportées aux recettes finales (§ 25.9) |
| S-15 | Code prêt ; réglages non faits | Choix du SMTP et du domaine ; réglages du § 25.4 sur l'essai puis en production (accord écrit) ; décisions n° 7 et N-1 |
| N-2 (liens à usage unique consommés par les aperçus des messageries) | Constaté le 2026-12-16 pendant la recette (§ 25.8) ; **corrigé dans le code local le 2026-12-18** (page à bouton, vérification en POST, § 26) | Modèles dans la console de l'essai, recette connectée, déploiement, puis modèles en production |
| Portée de « Se déconnecter » | **Corrigé le 2026-12-18 (§ 27)** : cet appareil seulement ; action distincte « Fermer toutes les sessions » | Recette connectée |
| D-26 | Insertion directe dans `campaigns` permise ; repli du Web si MP-4 manque | Décision, migration, puis retrait du repli |
| A1 (date de livraison estimée) | Non commencé | D-12, MP-1 |
| S-11 (chemins des photos) | Ouvert | D-14, MP-7a puis MP-7b (G4) |
| Suppression de compte | Absente | D-23 (règle métier à définir par le porteur du projet) |
| 036 | Préparée, non appliquée | Autorisation (G5) |
| Revue `SECURITY DEFINER` | Ouverte | Migration à autoriser (G5) |
| Accents des messages de report de date | Ouvert | Migration séparée à autoriser |
| `productionDemandCountry` | Inutilisé par l'application | Garder ou retirer : décision |
| Recette des lots P, 6B, 7, finitions, A5 ; profil et adresse publique de la Société | En ligne, non validés un à un | Validation du porteur du projet |
| Documents | Écarts 1, 2 et 4 à 9 de l'audit du 2026-12-15 non traités dans ce lot (périmètre V1 de `PROJECT_CONTEXT.md` et `AGENTS.md`, alertes e-mail, statuts périmés, `data-model.md`, registre des décisions, ADR-093, `g3-1-preparation.md` § 9.5) | Décisions sur le périmètre ; mission documentaire |

Pages publiques de campagne : elles affichent la « Quantité proposée » et ne lisent pas la disponibilité, fermée aux visiteurs par la 038. Ce n'est pas une anomalie visible.

### 25.7 Interventions qui demandent l'accord du porteur du projet

1. **Validation de ce lot** : faite le 2026-12-18, après la recette connectée (§ 25.8). Reste le **commit et le déploiement de W3** par le porteur du projet. Le commit doit inclure le déplacement (`middleware.ts` retiré de la racine, `src/middleware.ts` ajouté) et les 4 fichiers nouveaux.
2. **Réglages Auth et SMTP** du § 25.4 : en production, réglage de configuration, donc accord écrit.
3. **Facultatif** : relire en production, juste avant W3, la répartition des profils par rôle et statut (une requête en lecture seule). Utile seulement si des comptes ont été créés depuis le 14/12.
4. **Recette en ligne après W3**, par le porteur du projet, avec lecture des journaux par l'agent si le porteur du projet l'autorise. **Reportée aux recettes finales** par le porteur du projet le 2026-12-18 (§ 25.9).
5. **Build local complet**, si le porteur du projet le souhaite avant W3 : il faut fermer des applications pour dépasser 3 Go de marge de mémoire.

### 25.8 Recette connectée sur l'essai et validation du lot 1 (2026-12-16 au 2026-12-18)

Menée par le porteur du projet avec l'agent, pas à pas, sur `radiza-essai` seulement : `next dev`, port 3000, `.env.development.local` ; cookie `sb-ptbzpnizrjbsmehwhvby-auth-token` vérifié dès S1. Procédure remise le 2026-12-16 : neuf scénarios, S1 à S9, qui développent les dix points du § 25.5.

* Chaque résultat annoncé par le porteur du projet a été contrôlé par l'agent en lecture seule : base de l'essai (comptes, sessions, jetons de rafraîchissement, notifications) et journaux de l'essai (Auth et API, dont l'identifiant de session des requêtes).
* Aucun appel à la production.
* Écritures de test acceptées à l'avance par le porteur du projet.

État initial (2026-12-16, 01:55 UTC) : 4 comptes confirmés ; notifications non lues : société A 6 sur 6, R1 3 sur 3 ; 3 sessions.

| Scénario | Résultat | Preuve relevée sur l'essai (heures UTC) |
| :--- | :---: | :--- |
| S1 · Lien profond sans session (A) | Conforme | `/login?redirect=%2Fdashboard%2Fcompany%2Forders`, puis retour sur la page demandée ; connexion de A le 16/12 à 22:56:39 |
| S2 · Pages d'entrée avec une session (A) : `/login`, `/register`, `/register/company`, `/onboarding`, `/dashboard`, `/dashboard/notifications`, `/dashboard/reseller`, `/dashboard/admin`, `/` | Conforme | Navigation seulement |
| S3 · Mauvais mot de passe ; `?redirect=https://example.com` ignoré ; Revendeur ramené à son espace ; `/dashboard/company` refusé à R1 | Conforme | 23:09:50 refus `invalid_credentials` ; 23:12:27 connexion de R1 ; 23:13:10 déconnexion ; 23:18:37 connexion de R1 |
| S4 · Espace Sécurité avec une session valide : 3 caractères, mot de passe identique, mot de passe actuel faux | Conforme | 23:28:43 un refus `invalid_credentials` ; compte de A non modifié |
| S5a · Session après l'expiration du jeton, onglet fermé (R1) | Conforme | Jeton émis à 23:18:37, expiré le 17/12 à 00:18:37. À 00:34:33, renouvellement par le middleware (agent « Next.js Middleware », code 200) ; rotation propre (un jeton retiré, un actif) ; aucune erreur de réutilisation |
| S5b · Formulaire envoyé avec un jeton expiré (A) | Conforme au 2e essai | Le 17/12 à 23:03:54, jeton de A expiré depuis 01:18:15, soit environ 21 h 45 : renouvellement par le middleware, puis action « Marquer comme lue » (PATCH 204 à 23:03:58), sans page chargée avant. A passe à 5 non lues ; navigation et F5 ensuite sans erreur |
| S6 · Réinitialisation complète du mot de passe (R2) | Conforme au 2e essai | Le 17/12 : 00:52:53 demande et envoi ; 00:53:15 lien ouvert par le navigateur ; 00:53:35 échange PKCE réussi, le vérificateur a traversé le middleware ; 00:54:14 mot de passe changé, puis toutes les sessions du compte fermées ; 00:54:31 connexion de R2 avec le nouveau mot de passe |
| S7 · Refus 429 : demande de réinitialisation et inscription | Conforme | 16/12 23:59:05 demande refusée 429, page de confirmation inchangée (anti-énumération) ; 17/12 00:19:55 inscription refusée 429 `over_email_send_rate_limit`, message « Votre compte n'a pas été créé… » affiché, ligne du journal du serveur relevée ; aucun compte créé |
| S8 · Session révoquée depuis une autre fenêtre (A) | Conforme | 18/12 00:08:49 déconnexion de A dans une autre fenêtre : toutes ses sessions fermées ; 00:09:57 renouvellement refusé (400) pour l'action de la fenêtre restée ouverte : « Utilisateur non authentifié. », notification restée non lue ; tiroir du mot de passe : message de session expirée ; lien du menu vers `/login?redirect=…` ; 00:11:26 reconnexion et retour sur la page demandée |
| S8 · Variante : cookies effacés | Conforme | Plus aucun appel d'Auth ; « Utilisateur non authentifié. » ; `/login?redirect=…` pour un lien du menu et pour une adresse tapée |
| S9 · Retour Google sans compte (`/register?error=no_account_google`) avec une session | Conforme | Page d'inscription affichée ; plus aucune session présentée ensuite ; `/dashboard/company` renvoyé vers `/login?redirect=%2Fdashboard%2Fcompany` |

**Écarts de déroulement, sans défaut du code** :
* **S6, 1re tentative** (16/12, de 23:50 à 23:59 UTC) : le lien collé dans Telegram a été ouvert par son aperçu automatique (« TelegramBot », 23:51:58), qui a consommé ce lien à usage unique. Les ouvertures suivantes par le navigateur, dont deux avec le lien du premier e-mail, ont été refusées (« Email link is invalid or has expired »), et une troisième demande a reçu un 429. Aucun mot de passe changé. Refait avec le lien copié depuis la boîte ouverte sur le PC.
* **S5b, 1re annonce** : le geste avait été fait dans la fenêtre de R2, sans notification lue pour A. Refait dans la bonne fenêtre.
* **S7, première demande** : adresse sans compte, donc réponse 200 sans envoi, comme prévu (anti-énumération). Le refus 429 de cette page était déjà relevé à 23:59:05.
* **Le 17/12 à 00:18:15**, la session de A a été renouvelée par le middleware après un chargement de page dans sa fenêtre (rechargement probable de l'onglet par Chrome), 21 minutes après l'expiration du jeton. S5b a donc été décalé.
* Affichage d'un lien expiré (1re tentative de S6) : non relevé.

**Preuve supplémentaire** : la session de R2 a été reprise par le middleware après environ 22 heures d'inactivité (17/12, 22:55 et 22:59 UTC), sans erreur.

**Écritures de test sur l'essai, acceptées** :
* une notification de A marquée comme lue ;
* mot de passe de R2 changé ; le porteur du projet connaît le nouveau ;
* trois e-mails de réinitialisation envoyés à R2 ;
* sessions des comptes fermées, dont celle de A ouverte sur le téléphone le 15/12.

Aucun compte créé, aucune autre donnée modifiée.

**État final** (18/12, 00:45 UTC), après rangement : aucune session ; 4 comptes et 4 profils ; société A 5 non lues sur 6 ; R1 3 sur 3 ; serveur arrêté.

**Non essayé** : espace administrateur (aucun compte sur l'essai) ; connexion Google (non configurée sur l'essai) ; refus 429 à la connexion (couvert par les tests unitaires) ; version en ligne (après W3).

**Constats** :
* **N-2 (nouveau) : liens à usage unique consommés par les aperçus des messageries.**
  * Un lien de réinitialisation ou de confirmation collé dans Telegram, WhatsApp ou une autre messagerie est ouvert par l'aperçu automatique, qui le consomme. L'utilisateur voit ensuite « lien expiré ».
  * Risque réel pour des utilisateurs qui transfèrent leurs liens.
  * Piste, à décider avec les modèles d'e-mail de S-15 (§ 25.4, n° 3) : faire pointer le lien vers une page Radiza qui n'utilise le code qu'après un clic. Rien de corrigé.
* **Portée de « Se déconnecter ».** Le bouton appelle `supabase.auth.signOut()` dans le navigateur, de portée globale par défaut : il ferme toutes les sessions du compte, mobile compris (constaté en S8). À garder, ou à limiter à l'appareil en cours : décision de produit du porteur du projet.

**Validation** : lot 1 validé par le porteur du projet le 2026-12-18. S-06 reste ouvert jusqu'au déploiement de W3 et à sa recette en ligne (critères du diagnostic S-06, § 8). Prochaine étape : commit et W3 par le porteur du projet (§ 25.7).

### 25.9 W3 déployé ; vérifications faites ; recette en ligne reportée (2026-12-18)

**Commit et déploiement, par le porteur du projet** :
* commit `2cefb63` (« Finalisation Web - lot 1 S-06 et refus 429 ») sur `preparation/deploiement-v1` ;
* fusion de la PR n° 8 dans `main` : `b182ae0`, le 2026-12-18 à 01:06 UTC ;
* déploiement Vercel.

**Vérifications de l'agent, en lecture seule, autorisées par le porteur du projet** :

| Contrôle | Méthode | Résultat |
| :--- | :--- | :--- |
| Contenu du commit | Git en lecture seule dans la copie de travail (`log`, `show --stat`), sans `fetch` | Les 23 éléments prévus : 21 fichiers, plus le déplacement de `middleware.ts` vers `src/middleware.ts`. Aucune ligne `Co-Authored-By` |
| `main` sur GitHub | `ls-remote`, puis lecture dans le clone jetable hors du dépôt (`D:\radiza-controle-w1\clone-main-lecture.git`) ; `main` récupérée dans ce clone seulement | `main` = `b182ae0`, fusion de la PR n° 8, qui contient `2cefb63`. Arbre identique à ce commit et à la copie locale (`ec8d0e6e…`). `src/middleware.ts` présent, plus de `middleware.ts` à la racine |
| Middleware en production | Trois requêtes anonymes, sans compte et sans suivre les redirections | `/dashboard/company/orders` : 307 vers `/login?redirect=%2Fdashboard%2Fcompany%2Forders`, adresse que seul le middleware produit. `/login` et `/` : 200 |

**Non vérifié par l'agent** : statut « Current » du déploiement dans Vercel ; ligne `ƒ Middleware` du journal de build. Journaux de production non lus.

**Décision du porteur du projet (2026-12-18)** : la recette en ligne de W3 est reportée à la fin, avec les recettes finales. Ordre retenu :
1. terminer le Web ;
2. terminer le mobile ;
3. préparer la mise en production ;
4. faire les recettes finales, dont ce contrôle de S-06.

Aucune autre opération en production d'ici là.

**Restant pour fermer S-06** (procédure remise le 2026-12-18) :
* étape 0 : ligne `ƒ Middleware` du journal de build de Vercel, relevée par le porteur du projet ;
* L1 à L3, dans un navigateur, avec le compte Société de test de production :
  * L1 : lien profond sans session, déjà confirmé par requête anonyme ;
  * L2 : mauvais mot de passe ;
  * L3 : connexion et retour à la page demandée ;
* L4 à L6 :
  * L4 : pages d'entrée et cloisonnement ;
  * L5 : session de plus d'une heure, onglet fermé. Lecture des journaux Auth de production par l'agent, autorisation à reconfirmer à ce moment-là ;
  * L6 : déconnexion ;
* aucun formulaire qui écrit pendant cette recette.

S-06 reste ouvert jusque-là.

## 26. Finalisation du Web, lot 2 : authentification et e-mails, partie code (2026-12-18, ADR-104)

### 26.1 Mandat et décisions

* Lot 2 proposé le 2026-12-18 après le report de la recette en ligne de W3. Décisions du porteur du projet : « Commence la partie code, mot de passe 8 caractères, déconnexion globale ». Le SMTP attend sa décision ; la création de comptes réels sur l'essai pour la recette n'est pas encore autorisée.
* Cadre inchangé : code local, essais sur `radiza-essai` seulement, aucune migration, aucun réglage de console, aucun commit, aucune opération en production.

### 26.2 Travaux réalisés

| Sujet | Réalisation | Fichiers |
| :--- | :--- | :--- |
| N-2 : page à bouton | `/auth/confirm` contrôle la forme du lien et affiche un bouton ; n'appelle jamais Supabase ; `noindex`, `no-referrer` ; lien invalide → `/login?error=invalid_link` | `src/app/auth/confirm/page.tsx`, `src/app/auth/confirm/ConfirmLinkForm.tsx` (nouveaux) |
| N-2 : vérification en POST | Ancienne route GET déplacée et transformée : POST seulement, envoi d'un autre site refusé, redirections 303, GET direct → `/login?error=invalid_link` | `src/app/auth/confirm/verify/route.ts` (ancien `src/app/auth/confirm/route.ts`) |
| Logique pure | Lecture des champs, contrôle d'origine, textes de la page | `src/lib/auth/confirmLink.ts` |
| En-tête | `Referrer-Policy: no-referrer` étendu à `/auth/confirm/verify` | `next.config.mjs` |
| Modèles d'e-mail | Confirmation, réinitialisation, code de vérification, en français ; procédure de la console | `supabase/templates/` (nouveau dossier) |
| Mot de passe | `PASSWORD_MIN_LENGTH` = 8 ; texte du tiroir : le mélange de caractères devient un conseil | `src/lib/auth/authErrors.ts`, `src/components/security/SecurityPasswordDrawer.tsx` |
| Tests | 5 tests nouveaux (N-2 et longueur minimale) ; test A-1 pointé sur la nouvelle route ; deux attentes périmées d'anciens scripts mises à jour | `tests/unit/authConfirm.test.ts`, `tests/unit/authErrors.test.ts`, `tests/unit/w1EssaiLocalAnomalies.test.ts`, `scripts/test-auth4-38-account-type-lock.mjs`, `scripts/test-auth4-onboarding-matrix.mjs` |

« Se déconnecter » reste global : aucun changement de code.

### 26.3 Vérifications

| Contrôle | Résultat |
| :--- | :--- |
| Tests unitaires du Web | **234 / 234** (229 + 5) |
| `tsc` ciblé (592 fichiers, tsconfig temporaire hors dépôt) | **Code 0** |
| Anciens scripts hors ligne | 14/14, 28/28, 39/39, 15/15 ; aussi 41/41 (`test-auth6`, 2 non exécutés par sécurité) et 10/10 (`test-auth2`) |
| Page sur l'essai (`next dev`, 127.0.0.1:3005, sous garde, arrêté ensuite ; minimums C: 2 961 Mo, marge 1 072 Mo) | Inscription et récupération : 200, bouton et textes attendus, `Referrer-Policy: no-referrer`, `noindex, nofollow`, `Cache-Control: no-store` ; `next=https://evil.example` → champ caché `/reset-password` ; lien sans jeton ou de type `magiclink` → 307 vers `/login?error=invalid_link` |
| Route sur l'essai | `Sec-Fetch-Site: cross-site`, `Origin` étranger, type refusé, GET direct : 303 vers `/login?error=invalid_link`, sans appel à Auth ; jeton fictif d'inscription ou de récupération : 303 vers `confirmation_expired` ou `recovery_expired` |
| Journaux de l'essai (lecture seule, 01:49 à 01:53 UTC) | Deux appels à `/auth/v1/verify` seulement, les deux jetons fictifs (403) ; aucun pendant l'affichage de la page |

Non essayé : e-mail réel, lien collé dans une messagerie, lien ouvert sur un autre appareil, inscription avec un mot de passe de 6 ou 7 caractères refusée par la console. Ils demandent les réglages du § 26.5.

### 26.4 Constats

* **Mobile** : la longueur minimale reste 6 (`mobile/src/domain/validation/access.ts`, `mobile/src/services/supabase/auth.ts`, `mobile/src/components/access/RegisterForm.tsx`). Une fois la console réglée à 8, une inscription mobile de 6 ou 7 caractères serait refusée par Supabase avec un message qui annonce 6. À aligner en phase Mobile.
* **Essai** : la Site URL est `localhost` ; un lien d'e-mail ne s'ouvre donc que sur le poste qui fait tourner `next dev`. L'essai « autre appareil » demande une adresse joignable, ou se fera en production.
* **Renvoi de l'e-mail de confirmation** : aucune fonction dans le Web. Décision du porteur du projet (ajouter un lien « Renvoyer l'e-mail » sur la page de connexion, ou non).
* **Écarts de l'agent** : un fichier de sortie temporaire écrit dans le `/tmp` de Git Bash au lieu du dossier de travail de la session ; dossier `D:\radiza-mission-web-lot2` créé pour la garde (l'ancien dossier garde son fichier `ARRET`).

### 26.5 Suite du lot 2

1. **Décision** : fournisseur SMTP et domaine d'envoi (§ 25.4, n° 1).
2. **Console de l'essai, par le porteur du projet** : coller les trois modèles (`supabase/templates/README.md`), « Minimum password length » = 8, vérifier la Site URL.
3. **Autorisation** : 1 ou 2 comptes réels créés sur l'essai pendant la recette, gardés comme traces sauf décision contraire.
4. **Recette connectée** sur l'essai : inscription, confirmation par le bouton, lien collé dans une messagerie puis ouvert, réinitialisation, lien expiré, mot de passe de 7 caractères refusé.
5. **Validation**, puis commit et déploiement par le porteur du projet ; modèles et longueur minimale en production ensuite, avec son accord écrit.

## 27. Mission de finalisation Web puis mobile (2026-12-18, ADR-105)

### 27.1 Mandat

Terminer le Web (lots 2, 3 et 4), puis, après sa validation complète, le mobile. Corrections locales en autonomie ; développement et essais sur `radiza-essai` seulement ; aucune migration, requête modificatrice, configuration Auth ou opération sur les données sans présentation de l'opération et autorisation ; aucune suppression ; aucun commit ni déploiement sans accord. Corrections demandées : déconnexion limitée à l'appareil avec une action distincte pour tout fermer ; lien « Renvoyer l'e-mail de confirmation » ; préparation du SMTP et du domaine.

### 27.2 Lot Web 3a : fait en local (code sans migration)

| Sujet | Réalisation | Fichiers |
| :--- | :--- | :--- |
| Déconnexion | `logoutAction` en portée `local` ; cinq appels `signOut()` du navigateur passés en `{ scope: "local" }` ; textes de confirmation précisés | `src/lib/actions/auth.ts`, `src/components/company/CompanySidebar.tsx`, `CompanyBottomNav.tsx`, `src/components/dashboard/AppHeader.tsx`, `src/components/reseller/ResellerSidebar.tsx`, `ResellerLogoutButton.tsx` |
| « Fermer toutes les sessions » | `logoutAllDevicesAction` (portée globale) ; carte et confirmation dans les deux profils ; message sur `/login?sessions=closed` | `src/components/security/SignOutEverywhereCard.tsx` (nouveau), `CompanyProfileView.tsx`, `ResellerProfileView.tsx`, `src/app/login/page.tsx` |
| Renvoi de l'e-mail de confirmation | `resendConfirmationAction` ; page `/resend-confirmation` ; liens depuis la connexion (permanent, et dans le message d'un compte non confirmé ou d'un lien expiré) et depuis les deux inscriptions | `src/app/resend-confirmation/page.tsx` (nouveau), `src/lib/actions/auth.ts`, `src/app/login/page.tsx`, `src/app/register/company/page.tsx`, `src/app/register/reseller/page.tsx` |
| D-26 (code) | Chemin direct W1 retiré de `createCampaignAction` ; aide devenue inutile retirée | `src/lib/actions/campaigns.ts` |
| MP-7a | Six envois sous `{dossier}/{société}/{uuid}.{ext}` | `src/lib/actions/company.ts`, `productions.ts`, `products.ts` |
| SMTP et domaine | Fiche de préparation, étapes du porteur du projet | `docs/smtp-domaine-preparation.md` (nouveau) |
| Tests | `tests/unit/sessionScope.test.ts` (7), `tests/unit/storagePaths.test.ts` (2) ; test du repli W1 remplacé | `tests/unit/` |

Vérifications : **243 / 243** tests unitaires ; `tsc` ciblé code 0.

### 27.3 Ordre d'exécution de la suite

| Lot | Contenu | Dépend de |
| :--- | :--- | :--- |
| Web 3b — migrations | MP-1 (date de livraison estimée, avec la règle de D-12), fermeture de l'insertion directe des campagnes et ouverture atomique d'un brouillon (D-26), MP-7b (photos), accents des messages de report, retrait du repli `'wholesaler'` (A5), 036, revue `SECURITY DEFINER` ; chacune préparée, essayée sur banc local, puis appliquée sur l'essai seulement | Décisions D-12 et D-23 ; autorisation de chaque migration sur l'essai |
| Web 3c — code lié | Date de livraison estimée sur le Web (formulaire, lecture, affichage) ; ouverture d'un brouillon par la fonction atomique ; suppression de compte selon D-23 | Web 3b appliqué sur l'essai |
| Web 4 — finitions et recette | Lots UX 4B (graphiques : décisions D1 à D4 du 2026-11-07, migration) et 8 (accueil et administration, code mort) ; écarts documentaires ; recette complète sur l'essai (Société, Revendeur, administrateur, authentification et e-mails) ; validation des lots P, 6B, 7, finitions, A5 | SMTP et réglages de console ; comptes d'essai |
| Mobile | Après la validation complète du Web | Validation du Web |

## 28. Lots Web 3b, 3c et 4 (2026-12-18, ADR-106)

### 28.1 Décisions rendues le 2026-12-18

D-12 (option Z1, fuseau local de la société), D-23 (demande traitée par l'administration, historique conservé, données personnelles anonymisées), D-26 (aucune insertion directe, ouverture et notification atomiques), UX 4B (D1 à D4 ; D1 avec vérification stricte du rôle, accès minimal et tests de sécurité), UX 8 (suppressions après vérification des références), migrations présentées ensemble avant toute application, 1 ou 2 comptes créés pendant la recette, compte administrateur d'essai sur autorisation de la requête, SMTP reporté, QR et mobile Expo dans le périmètre V1, `productionDemandCountry` retirée, alertes par e-mail futures.

### 28.2 Migrations préparées (`supabase/pending/`, aucune appliquée)

| N° | Objet | Prérequis | Compatibilité |
| :--- | :--- | :--- | :--- |
| 045 | MP-1 : date de livraison estimée ; fuseau des provinces ; `company_local_today` | — | Avant le déploiement de ce Web (obligatoire) |
| 046 | Fuseaux des 26 provinces (données) | 045 ; **répartition validée par le porteur du projet** | Indifférente |
| 047 | D-26 : insertion directe fermée, ouverture et notification atomiques | — | Web en service et ce Web |
| 048 | Accents des messages de report des destinations | — | Indifférente |
| 049 | Retrait du défaut `'wholesaler'` | — | Indifférente |
| 050 | UX 4B : `company_demand_trend` | 045 | Avant ce Web, de préférence |
| 051 | D-23 : demandes de suppression de compte | 3 points à confirmer | Avant ce Web, de préférence |
| 052 | MP-7b : dépôt limité au dossier de sa société | **ce Web déployé** (MP-7a) | Après le déploiement |
| 036 | Retrait de `company_products.notes` | aucun autre lecteur | Indifférente |

Banc local (`D:\radiza-mission-web-lot3b`, 4e passage) : migrations et retours arrière en code 0, test du lot 60 / 60, batterie existante inchangée dans les trois états, empreinte restituée.

### 28.3 Code du Web (local, non déployé)

| Sujet | Réalisation |
| :--- | :--- |
| A1 / MP-1 | Champ de date (fiche de demande, fenêtre de proposition), contrôle serveur, affichage revendeur et société ; `estimatedDeliveryDate.ts`, `companyLocalToday.ts`, `EstimatedDeliveryDateField.tsx` |
| UX 4B | Tableau de bord par `company_demand_trend` ; bascule « Demandes actives / Historique » ; badge « Marché et votre société » ; `unitSeries.ts` (mois et poids) |
| D-23 | `accountDeletion.ts` ; `AccountDeletionCard` dans les deux profils ; `/dashboard/admin/account-deletions` ; entrée de menu et file « À traiter » |
| UX 8 | ADM-01, ADM-02, ADM-04, ADM-05, LAN-05 ; SYS-06 : 12 composants morts retirés (copie sur D:) |
| Secondaire | `productionDemandCountry` retirée |
| Documents | `PROJECT_CONTEXT.md`, `AGENTS.md`, `business-rules.md` § 17, `data-model.md` § 6, `security-rules.md` § 12 |

Vérifications : **260 / 260** tests unitaires ; `tsc` ciblé 0 erreur (80 fichiers).

### 28.4 Reste à faire pour terminer le Web

1. **Porteur du projet** : autoriser (ou corriger) le lot de migrations sur l'essai ; valider la répartition des fuseaux ; confirmer les 3 points de D-23 et le repli UTC de 4B ; arbitrer LAN-02 et LAN-03 ; autoriser la requête du compte administrateur d'essai.
2. **Agent** : appliquer sur l'essai, opération par opération, après autorisation ; contrôles.
3. **Recette connectée complète sur l'essai** : Société, Revendeur, administrateur, authentification (hors e-mails réels tant que le SMTP n'est pas choisi).
4. **Porteur du projet** : réglages de la console de l'essai (modèles d'e-mail, longueur minimale 8, Site URL) ; SMTP quand il sera choisi ; commit et déploiement.
5. Constats à décider séparément : lecture des demandes générales adressées à une autre société (`demands_select`) ; conversion des contrôles de dates UTC existants au fuseau local.

### 28.5 Application sur l'essai et retrait des graphiques (2026-12-18)

Autorisation du porteur du projet : « J'autorise les migrations sur radiza-essai, fuseaux validés, retire les graphiques. »

| Migration | Contrôle principal | Résultat |
| :--- | :--- | :--- |
| 045 | 4 empreintes de fonctions = fichier ; date locale (23:30 UTC = lendemain à Kinshasa) | Conforme |
| 046 | 10 ouest / 16 est ; date du jour des sociétés calculée | Conforme |
| 047 | 3 empreintes = fichier ; insertion directe simulée refusée (42501), rien d'écrit | Conforme |
| 048 | 2 empreintes = fichier ; droits inchangés | Conforme |
| 049 | Défaut retiré ; NOT NULL et contrainte conservés | Conforme |
| 050 | Société A = comptage direct (5 / 23) ; B, revendeur, sans utilisateur refusés | Conforme |
| 051 | 3 empreintes = fichier ; RLS, aucune écriture directe, aucun droit `anon` | Conforme |
| 052 | Politique remplacée ; 5 fichiers intacts | Conforme |
| 036 | Colonne vide puis retirée | Conforme |

Historique de l'essai : 53 lignes. Security Advisor de l'essai : seules nouveautés, les 4 fonctions de la 050 et de la 051 (attendues). Accueil : trois sections de graphiques et leurs composants retirés (copie sur D:). Tests unitaires **264 / 264**, `tsc` ciblé 0 erreur.

Suite : compte administrateur d'essai, puis recette connectée complète ; confirmations D-23 (trois points) et repli UTC de 4B.

### 28.6 Recette complète du Web sur l'essai (2026-12-18 et 2026-12-19)

Autorisations du porteur du projet : compte administrateur d'essai (créé par lui dans la console ; rôle attribué par la requête autorisée, un seul compte candidat) ; recette acceptée avec les 7 écritures énumérées et ses conditions (essai seulement, adresse contrôlée par lui pour R3, aucun des quatre comptes de test supprimé, confirmation après chaque bloc, journaux et base vérifiés après chaque opération). Procédure : `D:\radiza-mission-web-lot3b\recette-web-complete.md`. Cible vérifiée : `Environments: .env.development.local, .env.local`, cookie `sb-ptbzpnizrjbsmehwhvby-auth-token`, aucune requête vers la production.

| Bloc | Objet | Preuves relevées sur l'essai (heures UTC) | Résultat |
| :---: | :--- | :--- | :--- |
| 1 | Accueil sans graphiques (LAN-02, LAN-03) | Page servie sans les trois sections ni « Données illustratives » ; 4 écrans à 390 px ; aucun appel à Supabase | Conforme |
| 2 | Société A : tendance, proposition datée, campagne (D-26), logo (MP-7b) | `company_demand_trend` ; proposition de 2 t avec livraison le 2026-12-19 et notification de R1 (11:51:05) ; brouillon par `create_campaign_with_destinations` (11:58:00), aucune insertion directe ; ouverture (11:59:37) avec notification créée à 11:59:37.433 dans la transaction d'ouverture (déclencheur de la 047), l'appel suivant de la fonction restant sans effet ; logo dans `logos/<id de la société>/` (12:01:11) ; déconnexion `scope=local` (12:19:11) | Conforme |
| 3 | R1 : notifications et date affichée | 5 notifications non lues, une seule pour la campagne ; « Livraison estimée : 19 décembre 2026 » ; aucune écriture | Conforme |
| 4 | Demandes de suppression | B : `request_account_deletion` (13:00:38), en attente avec motif ; R2 : demande (13:04:34) puis `cancel_account_deletion_request` (13:04:58) ; aucun compte modifié | Conforme |
| 5 | Inscription de R3, mot de passe de 8 caractères | Aucune requête pour 7 caractères ; inscription et un seul e-mail (13:43:38) ; adresse confirmée (13:44:47) ; profil complété avec un type choisi (« semi-grossiste ») ; demande de suppression en attente (14:05:17) | Conforme (constat N-3) |
| 6 | Administration | Refus de B avec motif (14:53:59), compte et société intacts ; R3 traité (14:54:39) : connexion bloquée sans limite, adresse neutre (adresse d'origine libérée), nom et nom commercial « Compte supprimé », téléphone, ville, adresse, métadonnées et données d'identité effacés, sessions, jetons et notifications supprimés, trace de la demande conservée | Conforme |
| 7 | Après la suppression | Connexion avec l'adresse de R3 refusée (`invalid_credentials`, 14:59:29) ; B connectée normalement, demande de nouveau possible | Conforme |
| 8 | Sessions (lot 3a) | Déconnexion de E `scope=local` (00:00:46) ; la session de N fait ensuite 44 requêtes réussies ; « Fermer toutes les sessions » depuis N, `scope=global` (00:04:41) ; session de E refusée (403) à la navigation suivante (00:05:02) ; plus aucune session ni jeton actif | Conforme (second passage) |

Écritures sur l'essai, toutes par l'application : 1 proposition ; 1 campagne (6 au total) ; 1 logo (6 fichiers) ; 3 demandes de suppression (B refusée, R2 annulée, R3 traitée) ; compte R3 créé puis supprimé (6 comptes, dont 1 bloqué) ; sessions de R1 fermées. État final : aucune session ouverte.

Écarts de déroulement, sans effet sur les résultats : déconnexions de fin de bloc annoncées avant d'être faites (2.5, 4.5, 7.3), faites ensuite et vérifiées ; premier passage du bloc 8 incomplet, refait en entier ; lien de confirmation de R3 ouvert d'abord dans la fenêtre N.

Constats :
- **N-3** : un lien de confirmation du modèle d'origine (flux PKCE) ouvert dans un autre navigateur que celui de l'inscription confirme bien l'adresse, mais l'échange du code échoue faute de la clé gardée par le navigateur d'origine. La page de connexion affiche alors « Le lien de confirmation a expiré ou a déjà été utilisé. Si vous pouvez vous connecter, votre compte est déjà actif. » ; si un autre compte est connecté dans ce navigateur, ce message est remplacé par son espace. Réglé par N-2 (page `/auth/confirm`, `verifyOtp` par `token_hash`, indépendante du navigateur) dès que les modèles d'e-mail seront collés dans la console ; à rejouer pendant la recette N-2. Aucun changement de code.
- L'appel de `notify_resellers_on_campaign_opened` après l'ouverture d'une campagne reste nécessaire tant que la 047 n'est pas en production (il y est la seule notification) ; sur l'essai il est sans effet (idempotence). À retirer après la 047 en production.
- Observation antérieure, hors périmètre : une proposition et sa notification sont deux appels séparés, non atomiques.

Reste pour valider le Web : réglages de la console de l'essai (modèles d'e-mail, longueur minimale 8, Site URL) puis recette N-2, avec N-3 et le renvoi de l'e-mail ; SMTP (reporté) ; confirmations D-23 (trois points) et repli UTC de 4B.

### 28.7 Décisions du 2026-12-19, correction de N-3 et migration 053 (préparée)

**Décisions du porteur du projet (2026-12-19)** : les 8 blocs de la recette sont validés. Validation du Web **conditionnelle** jusqu'aux réglages de la console de l'essai et à la recette N-2. Finalisation du Mobile autorisée sans attendre le SMTP ni le domaine.
- **D-23** :
  1. les coordonnées d'une société désactivée ne sont conservées que dans la mesure strictement nécessaire à l'historique commercial et aux obligations applicables ;
  2. la suppression est refusée lorsqu'une commande ou une campagne est encore en cours et nécessite une intervention ;
  3. l'adresse e-mail d'origine redevient disponible après l'anonymisation effective, et les références historiques sont préservées.
- **UX 4B** : repli UTC validé quand le fuseau d'une société est absent (règle documentée, BR-DEM-07).

**N-3, vérification demandée** : la solution N-2 ne suffisait pas.
- Une confirmation **réussie** était sûre : la session était fermée, puis renvoi vers `/login` sans session.
- Un **échec** (lien expiré ou déjà utilisé) laissait en place la session d'un autre compte ouverte dans le navigateur, et le middleware renvoyait alors de `/login` vers l'espace de ce compte.
- La route `/auth/callback` des modèles d'origine avait le même défaut.

**Correction (code local, non déployé)** :
1. `/auth/confirm/verify` ferme toute session déjà ouverte **avant** `verifyOtp`, puis fait expirer ses cookies dans la réponse en cas d'échec ;
2. le middleware efface la session sur `/login?error=confirmation_expired|recovery_expired|invalid_link|access_denied` au lieu de renvoyer vers un espace, ce qui couvre aussi `/auth/callback` ;
3. la page `/auth/confirm` avertit qu'une session ouverte sera fermée, sans jamais lire ni afficher l'identité du compte connecté.

Fichiers modifiés : `src/lib/auth/routeGuard.ts`, `src/lib/supabase/middleware.ts` (commentaire), `src/lib/auth/confirmLink.ts`, `src/app/auth/confirm/verify/route.ts`, `src/app/auth/confirm/page.tsx`, `tests/unit/routeGuard.test.ts`, `tests/unit/authConfirm.test.ts`.

Vérifications :
- tests unitaires du Web : **268/268** ;
- `tsc` ciblé : 0 erreur ;
- anciens scripts d'authentification : 10/10, 14/14, 28/28, 39/39 et 41/41 ;
- serveur local, sans compte : l'avertissement n'apparaît qu'en présence d'un cookie de session.

L'essai réel avec une vraie session d'un autre compte est ajouté à la recette N-2.

**Migration 053 (D-23, minimisation) : préparée, NON appliquée**
- Effet :
  - téléphone, e-mail et adresse effacés pour une société dont l'utilisateur supprimé était le dernier membre ;
  - adresse de livraison et note du revendeur effacées dans ses commandes passées ;
  - tout le reste est conservé.
- Banc local `D:\radiza-mission-d23-053` (2e passage) :
  - test de la 053 : **14/14** ;
  - test du lot 3b : 60/60, avant, après et après le retour arrière ;
  - batterie identique ;
  - empreinte restituée par le retour arrière.
- Présentation : `D:\radiza-mission-d23-053\presentation-053.md`.
- Application sur l'essai : **attend l'autorisation** du porteur du projet. Trois points sont à confirmer : la liste des données conservées, le compte rendu de livraison conservé, et les obligations légales de conservation à préciser.

## 29. Phase Mobile : lots M7 et M8 (2026-12-19, ADR-107)

### 29.1 Cadre

Décision du porteur du projet du 2026-12-19 : finalisation du Mobile ouverte, selon la feuille de route existante. Mêmes règles de sécurité et de séparation entre `radiza-essai` et la production. Corrections locales sans approbation de chaque petite modification. Aucune migration, configuration, opération sur les données ni intervention en production sans autorisation explicite.

Le Web reste validé **sous condition** : réglages de la console de l'essai, puis recette N-2.

### 29.2 Lot M7 : accès et compte, parité avec le Web

| Point | Réalisation |
| :--- | :--- |
| Mot de passe | 8 caractères au moins, messages du Web |
| Refus de Supabase Auth | `mobile/src/domain/authErrors.ts`, copie du Web ; test de parité sur 19 formes d'erreur dans 3 contextes ; un refus 429 n'est jamais présenté comme un mot de passe incorrect |
| Renvoi de l'e-mail de confirmation | écran `app/(auth)/resend-confirmation.tsx`, liens depuis la connexion et depuis l'écran « e-mail envoyé » |
| Déconnexion | « Se déconnecter » : appareil seul (`scope: local`) ; « Fermer toutes les sessions » : action distincte (`scope: global`) |
| Sécurité et session | onglet dans les deux profils : fermeture de toutes les sessions, demande de suppression de compte et annulation (051, D-23) |
| Onboarding | contrat branché sur Supabase (MP-2 en production) ; écriture verrouillée par G2 |

L'inscription, le mot de passe oublié et le renvoi exigent un fournisseur PKCE natif (`expo-crypto`, non installé) : ils restent refusés proprement sur le téléphone.

### 29.3 Lot M8 : écritures de la Société et date de livraison estimée

* **Modification de campagne** : `update_campaign_with_destinations` (MP-5), après les contrôles du Web dans le même ordre (volume disponible hors de la campagne modifiée, plan des destinations, refus avant écriture si une destination ou un dépôt retiré porte des commandes).
* **Catalogue et productions, sans photo** : association, produit personnalisé, modification, archivage et suppression ; création, modification, statut, visibilité, archivage et suppression des productions. Image existante conservée ou reprise du produit ; refus si aucune image n'existe. Verrous de modification copiés du Web. Notes privées jamais lues ni écrites.
* **Date de livraison estimée (MP-1, D-12)** : champ facultatif de la proposition, contrôlé avec la date du jour de la société (`company_local_today`), indisponible si le fuseau est inconnu ; affichée côté Société et côté Revendeur. Refus de la garde de la base montrés tels quels.
* **Client mobile** : `delete()` ajouté au client et au verrou ; `company_local_today` ajoutée aux lectures transmises.

### 29.4 Politique de recette « essai seulement » (préparée, non branchée)

* `RECETTE_ESSAI_WRITE_POLICY` ouvre exactement les écritures des services : 19 fonctions, 8 tables, création de compte, mot de passe oublié et renvoi. Colonnes limitées pour les campagnes, les sociétés, les notifications, les profils et les revendeurs.
* Garde-fou `effectiveWritePolicy`, branché dans `bootstrap.ts` : hors de l'adresse exacte de radiza-essai, la politique est remplacée par G2. Une erreur de configuration ne peut donc pas ouvrir les écritures en production.
* `MOBILE_WRITE_POLICY` reste G2. Activer la recette = changer cette seule ligne (et son test), sur autorisation ; le retour à G2 est la ligne inverse.
* Configuration vérifiée sans affichage des valeurs : `mobile/.env.development.local` vise l'essai (3 variables, aucune clé secrète) ; `mobile/.env.local` vise un autre projet.

### 29.5 N-3 : vérification précise (demande du 2026-12-19)

| Chemin | Comportement vérifié |
| :--- | :--- |
| Affichage de `/auth/confirm` | Avertissement si une session est ouverte ; aucune identité lue ni affichée ; aucun appel à Supabase |
| Envoi du formulaire | Session déjà ouverte fermée (`signOut` de l'appareil) **avant** `verifyOtp` |
| Échec ou erreur imprévue | `/login?error=…` ; cookies de l'ancienne session expirés ; le middleware efface toute session restante sur cette adresse |
| Confirmation réussie | Session fermée, cookies purgés, `/login?verified=true` : connexion explicite |
| Récupération réussie | Seule la session du compte qui a suivi le lien existe, pour `/reset-password` |

Essai HTTP sur le serveur local (cookie de session factice, jeton factice) :
* la page affiche l'avertissement ;
* l'envoi renvoie (303) vers `/login?error=confirmation_expired`, sans cache, sans référent.

**Défaut trouvé** : les cookies n'étaient que vidés, pas supprimés. En fusionnant les cookies de la réponse avec ceux de `cookies()`, Next.js 15.5.28 écarte `Max-Age=0`. Une valeur vide ne donne aucune session, mais le résultat n'était pas propre.

**Correction** : `/auth/confirm/verify` pose aussi une date d'expiration passée (`EXPIRED_COOKIE`). Contre-essai avec un bocal à cookies : plus aucun cookie de session. Test unitaire ajouté.

`/auth/callback` et les actions d'authentification emploient encore `Max-Age=0` seul : au pire, des cookies vides, sans session. Non modifiés : chemins déjà validés.

L'essai réel avec la session d'un autre compte reste dans la recette N-2 (§ 29.7).

### 29.6 Vérifications

* Suite mobile : **399 / 399** (dont `proposition-date-livraison`, `supabase-verrou-recette-essai`, `supabase-societe-catalogue-ecritures`, `auth-compte-parite`).
* TypeScript du mobile : 0 erreur.
* Tests unitaires du Web : **268 / 268** (dont l'assertion d'expiration des cookies de N-3 et la lecture `company_local_today`, contrôlée dans la migration en attente).
* `tsc` ciblé du Web (fichiers de N-3) : 0 erreur.
* Fichiers mobiles en LF ; documents dans leurs fins de ligne d'origine.

**Dépendance de déploiement** : aucune version du mobile visant la production avant l'application de la 045 en production. Le mobile lit `estimated_delivery_date` et appelle `company_local_today` ; sans la 045, la lecture des propositions échoue côté Revendeur.

### 29.7 Reste à faire et autorisations attendues

1. **Recette N-2 du Web**, après les réglages de la console de l'essai par le porteur du projet (trois modèles d'e-mail en français, longueur minimale 8, Site URL `http://localhost:3000`). Elle comprend l'essai réel de N-3 : lien de confirmation ouvert dans une fenêtre où un autre compte d'essai est connecté.
2. **Migration 053 sur l'essai** : autorisation attendue, avec ses trois points.
3. **Dépendances mobiles (D-M6)**, à autoriser une par une :
   * rendu du QR de retrait ;
   * `expo-camera` (scanner de livraison) ;
   * `expo-image-picker` (photos du catalogue, des productions et du logo) ;
   * `expo-crypto` (inscription, mot de passe oublié et renvoi sur le mobile).
4. **Activation temporaire de `RECETTE_ESSAI_WRITE_POLICY`** sur Expo Go, puis recette complète du mobile sur l'essai, avec ses écritures de test, et retour à G2.
5. **SMTP et domaine** : reportés.

### 29.8 Suite du 2026-12-19 : autorisations accordées, photos, QR, scanner, mot de passe

Le porteur du projet a répondu « oui » aux quatre demandes du § 29.7 (points 2, 3 et 4 ; le point 4 se fait à l'ouverture de la recette, après acceptation de la liste du § 29.9).

| Travail | Résultat |
| :--- | :--- |
| Migration 053 sur l'essai | Appliquée par `execute_sql` (fichier exact et ligne d'historique, une seule transaction). Empreinte de la fonction = fichier (md5 `acd56b2f…`), `SECURITY DEFINER`, `search_path` vide, aucun droit pour `anon`. Historique de l'essai : 54 lignes. Données inchangées (3 demandes de suppression, 6 comptes). **Pas en production.** |
| Dépendances (D-M6) | Installées une par une par `npx expo install` : `react-native-qrcode-svg` ^6.3.59 (JavaScript, sur `react-native-svg` 15.16.0 déjà présent), `expo-camera` ~58.0.15, `expo-image-picker` ~58.0.10, `expo-crypto` ~58.0.9. Copies de `package.json` et `package-lock.json` d'avant gardées. `npm audit` : 11 alertes, toutes dans des outils de développement déjà présents ; aucune correction lancée. Plugins `expo-camera` et `expo-image-picker` ajoutés à `app.json` (textes d'autorisation en français, micro désactivé). |
| PKCE natif | `expo-crypto` posé au démarrage (`nativeCrypto.ts`) avant la porte PKCE : inscription, mot de passe oublié et renvoi possibles sur le téléphone quand la politique les ouvre. |
| QR de retrait et scanner | QR dessiné (correction d'erreur H) sur l'écran de retrait du Revendeur ; scanner de livraison de la Société (`QrScannerModal`, autorisation demandée à l'ouverture, aucune image enregistrée). |
| Photos | Champ `PhotoPickerField` (galerie ou appareil photo, recadrage, compression à 70 %, sans données EXIF) dans l'ajout et la modification d'un produit, le formulaire de production et le profil de la société (logo). Contrôles du Web (signature binaire, 5 Mo, JPEG, PNG ou WebP), chemin `{dossier}/{société}/{uuid}.{ext}` exigé par la 052, envoi sans écrasement dans `public-assets`, messages du Web. L'envoi suit les contrôles de doublon et les verrous de production : aucun fichier orphelin dans ces cas. « Supprimer » (logo) et « Rétablir visuel catalogue » (produit) comme sur le Web. |
| Verrou | Storage ajouté au client mobile et au verrou : G2 refuse l'envoi sans réseau ; la politique de recette n'ouvre que `public-assets`. |
| Mot de passe | Carte « Gestion du mot de passe » dans « Sécurité et session » (S-08 et S-12 de la cartographie). Copie de `changePasswordAction` : `auth_user_has_password` (lecture, ajoutée aux fonctions transmises) choisit le parcours ; mot de passe actuel vérifié sur un client temporaire sans session persistée, refermé aussitôt ; même compte revérifié ; `updateUser` ; autres sessions fermées (`scope: others`). Compte Google : code de réauthentification, puis `updateUser` avec ce code. Sous G2, le vérificateur n'est pas créé et les deux écritures sont refusées sans réseau. |
| Hors parité | Photo de profil du Revendeur : reste sur le Web (envoi Cloudinary côté serveur, sans équivalent sûr sur le téléphone). Notes internes du catalogue : restent sur le Web. |

**Vérifications** : suite mobile **425 / 425** ; TypeScript du mobile 0 erreur ; tests unitaires du Web **268 / 268** ; fins de ligne conservées (fichiers mobiles en LF).

### 29.9 Recette du mobile sur Expo Go (radiza-essai) : procédure et écritures de test, à accepter

Rien n'est lancé avant l'acceptation de cette liste par le porteur du projet. Même méthode que les recettes du Web : un bloc à la fois, confirmation du porteur, contrôle par l'agent dans les journaux et la base de l'essai (lectures seulement), aucune opération en production.

**Préalables**

1. L'agent passe `MOBILE_WRITE_POLICY` à `RECETTE_ESSAI_WRITE_POLICY` (une ligne de `writeGate.ts`, avec ses deux tests). Garde-fou : hors de radiza-essai, G2 s'applique quand même.
2. Le porteur lance Expo (`Activer-RadizaMobile.ps1`, puis `npx expo start --clear`), force l'arrêt d'Expo Go puis le rouvre (leçon de T-15 : sans cela, l'ancien code reste chargé).
3. L'agent vérifie dans les journaux que les premières lectures arrivent sur l'essai.

**Écritures de test sur l'essai (comptes de test existants, sauf R4)**

| Bloc | Compte | Écritures |
| :--- | :--- | :--- |
| 1 | R1 | W1 : une notification marquée lue. W2 : une demande générale créée, modifiée, puis retirée (`create_general_demand`, `update_demand`, `cancel_demand`). W3 : acceptation de la proposition de la Société A, qui crée une commande et une notification (`create_order_from_demand_response`). W4 : une commande de petite quantité sur la campagne Maïs ouverte pendant la recette du Web, avec réservation de stock vérifiée par le serveur (`create_order_with_reservation`). |
| 2 | Société A | W5 : la commande W4 passée à « confirmée » puis « prête » (`update_order_status`). W6 : livraison confirmée par le scan, avec le téléphone, du QR de W4 affiché sur le PC (Web, R1 connecté) (`confirm_order_delivery`). W7 : une photo ajoutée à un produit existant (1 fichier + `company_products.image_url`). W8 : une production créée avec photo (1 fichier + 1 ligne). W9 : le logo remplacé (1 fichier + `companies.logo_url`). W10 : une proposition avec date de livraison estimée sur une demande active, et sa notification. W11 : une campagne créée en brouillon, modifiée, puis ouverte (fonctions de création et de modification, statut, notifications de la zone). W12 : une notification marquée lue. |
| 3 | R2 | W13 : mot de passe de R2 changé ; le porteur choisit le nouveau et ne le communique pas. Les autres sessions de R2 (Web compris) sont fermées. W14 : demande de suppression du compte, puis annulation. |
| 4 | R4 (nouveau) | W15 : inscription d'un revendeur depuis le téléphone, avec une adresse du porteur (`+recette4`) : 1 compte et 1 e-mail. W16 : renvoi de l'e-mail de confirmation (1 e-mail). Confirmation sur le PC, connexion sur le téléphone, fin d'inscription (`complete_user_onboarding`, type de revendeur choisi par le porteur). R4 reste sur l'essai comme trace, sauf décision contraire. |

Limite de l'essai : 2 e-mails par heure. Le mot de passe oublié depuis le téléphone (un 3e e-mail) se fait dans l'heure suivante, ou il est sauté.

**Fin de recette** : « Se déconnecter » et « Fermer toutes les sessions » essayés ; retour à G2 par l'agent (ligne inverse et tests) ; le porteur force l'arrêt d'Expo Go et recharge ; l'agent vérifie qu'une écriture est de nouveau refusée sans rien atteindre.

### 29.10 Recette du mobile sur Expo Go (radiza-essai), 2026-12-19 au 2026-12-20 : résultats

Écritures acceptées par le porteur du projet (« oui », 2026-12-19). Politique `RECETTE_ESSAI_WRITE_POLICY` branchée par l'agent à 20:20 UTC (une ligne de `writeGate.ts`, copie conservée ; 8 tests figeant G2 volontairement en échec pendant la recette, 417 / 425), puis G2 rétablie à 01:34 UTC (fichier identique octet pour octet à la copie, 425 / 425, TypeScript 0). Chaque geste a été contrôlé par l'agent dans les journaux et la base de l'essai (lectures seulement) ; aucun appel vers la production. Fichiers `.env.development.local` du mobile : adresse et clé publique (`anon`) de radiza-essai, aucune clé secrète.

**État de départ (2026-12-19 20:21 UTC)** : 6 comptes, 4 demandes actives, 1 proposition, 1 commande en attente, 3 campagnes actives, 6 produits (aucune photo), 5 productions, 6 fichiers, aucune session.

| Bloc | Écriture | Preuve dans l'essai (heures UTC) | Résultat |
| :--- | :--- | :--- | :--- |
| 0 | — | 23:49:54 ancienne session du téléphone refusée (400, fermée en S8) ; 23:50:34 connexion de R1 ; lectures seulement, agent `okhttp` | Conforme |
| 1 | W1 | 23:54:45 notification marquée lue (R1 : 4 non lues) | Conforme |
| 1 | W2 | 23:56:41 `create_general_demand` (Ail, 3), 23:57:04 `update_demand` (4), 23:57:50 `cancel_demand` ; aucune société notifiée : aucune ne propose d'Ail (règle de `notify_company_on_demand_received`) | Conforme |
| 1 | W3 | 23:58:29 `create_order_from_demand_response` : commande CMD-DEM-20261219-2E51D345 (200 USD, QR), Société A notifiée dans la même opération | Conforme |
| 1 | W4 | 2026-12-20 00:05:23 `create_order_with_reservation` : CMD-20261220-F6DADDE2, 1 t à 30 USD (campagne Maïs du 15/12, choisie à la place de celle du 18/12 : 1 t = minimum, début le 20/12), Société A notifiée | Conforme (faite à la seconde demande) |
| 2a | W5 | 00:18:04 et 00:18:09 `update_order_status` : confirmée, prête | Conforme |
| 2a | W6 | 00:18:44 → 00:19:00 `lookup_order_for_delivery` (4 lectures) ; 00:19:10 `confirm_order_delivery` : livrée, quantité 1, par la Société A ; R1 notifié (« Commande livrée ») ; QR scanné avec l'appareil photo du téléphone (confirmé par le porteur) | Conforme |
| 2b | W7 | 00:50:15 photo du produit existant « Avocat » (`company-products/<société>/…`, mise à jour du produit) | Conforme (à la seconde demande) |
| 2b | W8 | 00:56:24 photo, 00:56:26 production « Avocat elengi » créée (`productions/<société>/…`) | Conforme (à la seconde demande) |
| 2b | W9 | 00:34:05 logo (`logos/<société>/…`), mise à jour de la société | Conforme |
| 2c | W10 | 01:02:11 proposition de 2 t, livraison estimée 2027-01-02 ; 01:02:12 `notify_reseller_of_demand_response` (R1 notifié) | Conforme |
| 2c | W11 | 01:06:37 `create_campaign_with_destinations` (brouillon, 1 t), 01:07:15 `update_campaign_with_destinations` (2 t), 01:07:21.383 ouverture et notification de R1 **à la même heure** (même transaction, 047) ; appel suivant de `notify_resellers_on_campaign_opened` sans effet | Conforme |
| 2c | W12 | 01:07:43 notification marquée lue (Société A : 6 non lues) | Conforme |
| 3 | — | 01:14:36 mot de passe actuel faux refusé (400), aucun changement | Conforme |
| 3 | W13 | 01:15:44 vérification par session temporaire puis `logout?scope=local` de celle-ci ; 01:15:45 `PUT /auth/v1/user` ; 01:15:46 `logout?scope=others` ; 01:16:11 session Web de R2 refusée par le middleware (403) ; le téléphone reste connecté | Conforme |
| 3 | W14 | 01:16:31 `request_account_deletion`, 01:17:25 `cancel_account_deletion_request` | Conforme |
| 3 | — | 01:17:39 « Fermer toutes les sessions » : `logout?scope=global` ; plus aucune session | Conforme |
| 4 | — | Mot de passe de 7 caractères : aucune requête | Conforme |
| 4 | W15 | 01:24:47 `signup` depuis le téléphone (lien PKCE : `expo-crypto` fonctionne), 1 compte, 1 e-mail ; adresse du porteur (sans `+recette4`) | Conforme |
| 4 | W16 | 01:25:43 `resend` refusé (429 `over_email_send_rate_limit` : 56 s après l'inscription, minimum 60 s) ; aucun second e-mail | **Non prouvée** (renvoi réussi) |
| 4 | — | 01:26:55 lien ouvert sur le PC, adresse confirmée à 01:26:56 ; **fin d'inscription faite sur le Web** (01:30:58 → 01:31:59 : téléphone, type « détaillant », Kinshasa, puis déconnexion locale) ; 01:32:17 connexion de R4 sur le téléphone | Fin d'inscription mobile **non prouvée** |
| 5 | — | 01:37:36 déconnexion locale de R4 ; après rechargement forcé d'Expo Go : 01:49:34 connexion de R1, 01:50:04 lecture des notifications, **aucune écriture** (refus local de G2), R1 toujours 7 non lues ; 01:50:35 déconnexion locale | Conforme |

**Écarts de déroulement (hors liste acceptée, données d'essai gardées comme traces)** : 00:12:16 et 00:12:33, deux changements de statut sur CMD-DEM-20261219-2E51D345 (désormais « prête ») ; 00:28:29 photo d'une production existante (« Production de Banane ») modifiée ; 00:32:02 produit « Feuilles de manioc » associé avec un nom personnalisé et une photo (catalogue 6 → 7). Connexions par erreur (Société A sur le Web, R1 sur le téléphone) suivies de déconnexions locales, sans effet. Le 2026-12-20 à 01:53, une session de R1 a été rouverte sur le téléphone, après la recette.

**État final (01:53 UTC)** : 7 comptes (R4 ajouté), demandes 3 actives, 2 annulées, 1 convertie ; propositions 1 proposée, 1 commandée ; commandes 1 en attente, 1 prête, 1 livrée ; campagnes 4 actives, 1 brouillon, 1 annulée, 1 suspendue ; 7 produits (2 avec photo) ; 6 productions ; 11 fichiers ; demandes de suppression 2 annulées, 1 refusée, 1 traitée ; historique 54. Expo et le Web arrêtés par le porteur.

**Constats (non corrigés)** :
* M-R1 : renvoi d'e-mail réussi et fin d'inscription depuis l'application non prouvés sur un téléphone ; exigent un nouveau compte (et un e-mail par renvoi), à autoriser.
* M-R2 : la date de livraison estimée d'une proposition n'est pas recontrôlée à l'acceptation (proposition du 19/12 acceptée le 20/12) ; règle à décider.
* M-R3 : notification « Nouvelle commande recue ! » sans accent (texte du serveur, `create_order_with_reservation`), hors du périmètre de la 048.
* M-R4 : la campagne Maïs du 14/12 (fin le 17/12) est encore « active » le 20/12 sur l'essai. Explication (lecture du 2026-12-20) : la tâche `radiza_close_expired_campaigns` existe sur l'essai mais y est **désactivée** (`active = false`) ; écart d'environnement, pas défaut du code. L'activer sur l'essai serait une modification de configuration, à décider.
* Rappels : aucune notification du revendeur aux statuts « confirmée » et « prête » (même règle sur le Web) ; appel redondant de `notify_resellers_on_campaign_opened` après l'ouverture (Web et mobile, sans effet, indispensable en production tant que la 047 n'y est pas) ; proposition et notification en deux appels séparés (Web et mobile).

**Validation (2026-12-20)** : le porteur du projet valide la recette du mobile (« j'ai validé la recette du mobile, avançons ») et refuse la séance R5 : renvoi réussi et fin d'inscription depuis l'application restent des réserves (M-R1), couvertes par les tests seulement.

## 30. PRÉPARATION DE LA MISE EN PRODUCTION (proposée le 2026-12-20, en attente de validation)

### 30.1 État de départ

| Élément | État |
| :--- | :--- |
| Web | Lots 1 à 4 terminés ; lot 1 déployé (W3, `2cefb63`) ; lots 2 à 4 et N-3 **en local, non déployés** (« W4 ») ; validé **sous condition** : réglages de la console de l'essai et recette N-2 |
| Mobile | M1 à M8 et suite terminés ; recette Expo Go **validée** le 2026-12-20, réserves M-R1 ; verrou G2 ; **aucun build** ; `app.json` sans identifiant Android |
| Production Supabase | 44 migrations (historique 44 = 44 fichiers) ; 036 et 045 à 053 **non appliquées** (10 migrations, toutes appliquées et contrôlées sur l'essai) ; configuration Auth d'origine (SMTP intégré, modèles d'origine, longueur minimale à relever) |
| Essai | radiza-essai, 54 migrations, conservé ; tâche de clôture des campagnes désactivée |
| Portes | G0, G1, G2 franchies ; G3 : migrations appliquées, recette de W2 au premier usage réel ; G4 : MP-7a non déployé, MP-7b (052) non appliquée ; G5 : non commencée |

### 30.2 Lots proposés et ordre

| Lot | Contenu | Dépend de | Exécutant | Critère de validation |
| :--- | :--- | :--- | :--- | :--- |
| **P0** Réserves du Web sur l'essai | Console de l'essai : 3 modèles d'e-mail en français, longueur minimale 8, Site URL ; recette N-2 (lien ouvert dans un autre navigateur où un autre compte est connecté, lien passé par une messagerie, renvoi) | — | Porteur (console), agent (procédure, contrôle) | N-2 et N-3 conformes dans les journaux de l'essai ; Web validé sans condition |
| **P1** Commit et sauvegarde | Commit des lots Web 2 à 4, mobile et docs (hors `mobile/Nouveau document texte.txt`) ; sauvegarde complète de la production avec le kit A, vérifiée sur R: | P0 | Porteur (commit), sauvegarde selon D-01 | Commit vérifié en lecture seule ; sauvegarde scellée, intégrité vérifiée |
| **P2** Migrations avant W4 | 045 → 046 → 047 → 048 → 049 → 050 → 051 → 053 → 036, une par une, `execute_sql` sur autorisation individuelle, contrôles du dossier du lot 3b et de la 053 | P1 | Agent, sur autorisation | Empreintes = fichiers ; historique 53 ; Web W3 toujours fonctionnel (navigation, création de campagne) ; Security Advisor sans nouveauté inattendue |
| **P3** Déploiement W4 | Web lots 2 à 4 et N-3 | P2 (045 obligatoire avant) | Porteur | Build Vercel avec middleware ; contrôle en ligne en navigation |
| **P4** Photos | 052 après W4 ; puis un envoi de photo en ligne par une société de test | P3 | Agent (052, sur autorisation), porteur (envoi) | Fichier rangé dans le dossier de la société ; G4 franchie |
| **P5** Auth de production (S-15) | Fournisseur SMTP et domaine (SPF, DKIM) ; modèles en français vers `/auth/confirm` ; longueur minimale 8 ; Site URL et URL autorisées de production ; limites d'envoi | Décision SMTP ; P3 (modèles après `/auth/confirm` en ligne) | Porteur (console, DNS), agent (fiches, contrôle) | E-mail reçu hors indésirables, SPF et DKIM validés ; recette N-2 en ligne |
| **P6** Mobile de production | D-24 (identifiant Android, nom public, Android seul ou iOS), D-17 (compte Expo, EAS, profils), politique d'écriture de production du mobile (code, à préparer : ouverte en production seulement après G3 et G4), variables de production (`EXPO_PUBLIC_WEB_URL` en https), build de prévisualisation, recette sur le build (textes d'autorisation de `app.json`), politique de confidentialité, fiche du store, formulaire de sécurité des données | P4, P5 | Agent (code, fiches), porteur (comptes, store) | Build installé ; recette croisée Web + mobile sur la production avec les comptes de test, sur autorisation |
| **P7** Données et exploitation | D-22 : inventaire et sort des données d'essai de la production ; D-06 (b) : radiza-essai comme environnement d'essai durable ; D-25 : routine de sauvegarde ; D-27 : droits de l'administrateur sur les campagnes | P6 | Porteur (décisions), agent (inventaire en lecture seule, scripts) | Décisions consignées ; nettoyage éventuel exécuté sur autorisation, après sauvegarde |
| **P8** Recettes finales et mise en service | Recette W3 en ligne L1 à L6 (S-06, session de plus d'une heure) ; recette croisée finale ; G5 ; mise en service | P7 | Porteur, agent (journaux de production, sur autorisation) | S-06 fermé ; G5 franchie ; aucune donnée d'essai résiduelle non décidée |

### 30.3 Finitions facultatives (code ou migration), à regrouper

* M-R3 : accents des notifications du serveur restants (« recue »), par une migration de textes.
* Proposition et notification en un seul appel (Web et mobile), par une fonction serveur ; aujourd'hui, si le second appel échoue, le revendeur n'est pas prévenu.
* M-R2 : contrôle éventuel de la date de livraison estimée à l'acceptation (règle à décider).
* Cookies vidés par `/auth/callback` (`Max-Age=0` seul) ; alertes `npm audit` des outils de développement.
* Retrait de l'appel redondant de `notify_resellers_on_campaign_opened` (après la 047 en production seulement).

### 30.4 Décisions et autorisations attendues

1. Validation de ce plan et de son ordre.
2. Fournisseur SMTP et domaine (bloquant pour les inscriptions réelles).
3. D-24, D-17 (identité Android, compte Expo, EAS).
4. D-22, D-06 (b), D-25, D-27.
5. M-R2 ; activation de la tâche de clôture sur l'essai (M-R4) ; regroupement des finitions du § 30.3.
6. D-20 : validation formelle de M4, M6.2, M6.3 et A5, couvertes par la recette validée le 2026-12-20.
7. Autorisations au fil des lots : sauvegarde de la production, chaque migration de production, lectures des journaux de production pendant les recettes, écritures de test en production.

### 30.5 Exécution : P0 (2026-12-20 au 2026-12-21)

**Validation du plan (2026-12-20)** : le porteur du projet valide le plan P0 à P8 et son ordre. Cette validation n'autorise ni migration, ni déploiement, ni changement de configuration sensible, ni ouverture des écritures du mobile : chacun sera présenté et autorisé au moment voulu. Accompagnement pas à pas demandé pour toute manipulation du porteur.

**Console de radiza-essai (par le porteur)** : projet vérifié ; Site URL déjà `http://localhost:3000` ; **Minimum password length passé de 6 à 8** ; Password Requirements « No required characters » ; Confirm email maintenu. **Modèles d'e-mail non modifiables** : la console affiche « Set up custom SMTP to edit the source » ; le porteur reporte modèles et SMTP à P5 (pas de nom de domaine pour l'instant).

**Conséquences du report, jusqu'à P5** : e-mails d'origine de Supabase (anglais), liens par `/auth/v1/verify` puis `/auth/callback` ; la page à bouton (N-2) n'est pas utilisée ; un lien de confirmation ouvert dans un autre navigateur affiche « lien expiré » bien que le compte soit confirmé. Le service d'envoi intégré n'écrit qu'aux adresses de l'équipe Supabase : aucune inscription d'un vrai utilisateur n'est possible avant P5. Le test du lien passé par une messagerie et la recette de la page à bouton passent à P5, en production (sur l'essai, la Site URL `localhost` est inaccessible aux messageries).

**Recette « renvoi + N-3 » sur l'essai (écritures acceptées : compte R5, 2 e-mails, session de la Société A effacée d'une fenêtre)** — heures UTC :

| Heure | Événement | Résultat |
| :--- | :--- | :--- |
| 2026-12-20 23:45 | Société A connectée sur le Web (fenêtre N) | — |
| 23:50:27 | Inscription de R5 sur le Web (adresse du porteur `+recette5`), 1er e-mail | Conforme |
| 23:54:21 | **Renvoi de l'e-mail de confirmation** (`/auth/v1/resend`, 200), 2e e-mail | **Conforme : renvoi réussi prouvé** |
| 23:54:53 | Lien ouvert dans la fenêtre de l'inscription : `verify` (303), échange PKCE réussi (23:54:56), session temporaire fermée, renvoi vers `/login?verified=true` ; adresse confirmée à 23:54:53 | Conforme |
| 23:56:26 | Même lien rouvert dans la fenêtre N où la Société A est connectée (lien déjà utilisé) : erreur, `/login?error=confirmation_expired` ; **aucune lecture de la Société A ensuite**, session effacée de la fenêtre | **N-3 conforme** |
| 23:57:05 → 23:59:26 | Connexion de R5 (une saisie refusée), fin d'inscription sur le Web (`complete_user_onboarding` : demi-grossiste, Kinshasa) | Conforme |
| 2026-12-21 00:00:09 | Déconnexion de R5, limitée à l'appareil | Conforme |

État après la recette : 8 comptes (R5 ajouté, gardé comme trace) ; sessions ouvertes : Société A (côté serveur, effacée de la fenêtre seulement) et R1 (téléphone, ouverte le 2026-12-20 à 01:53). La réserve M-R1 « renvoi réussi » est levée pour le Web ; la fin d'inscription depuis l'application mobile reste en réserve.

**P0 terminé.** Reports consignés pour P5 : modèles d'e-mail en français (3), page à bouton N-2 avec un vrai e-mail, lien passé par une messagerie, SMTP et domaine.

### 30.6 Exécution : P1 (2026-12-21)

**Commit (par le porteur)** : `3781f59` « Commit 20 dec » sur `preparation/deploiement-v1`, envoyé sur GitHub. Vérifié en lecture seule sur sa demande : 216 changements (134 modifiés, 66 nouveaux, 16 supprimés), identiques un à un à la liste relevée avant le commit ; aucune ligne « Co-Authored-By » ; branche locale = branche distante ; aucun changement restant. `main` inchangé (W3). Le fichier vide `mobile/Nouveau document texte.txt` était déjà suivi depuis le commit « lot E » et n'a pas changé. Auteur Git encore « Votre Nom » : à P3, la fusion se fera sur GitHub, comme pour W3.

**Sauvegarde complète de la production** (kit A, lecture seule) : `R:\sauvegardes-radiza\2026-12-21_005642Z`.

| Étape | Exécutant | Résultat |
| :--- | :--- | :--- |
| Kit | Claude Code | `verifier-kit.ps1` 0 (85 fichiers, sceau `a135d538…`) ; outils PostgreSQL 17 contrôlés, code 0 |
| A1 (1er essai) | Porteur | Code 1 : « could not translate host name » ; la connexion directe n'existe qu'en IPv6 et le réseau du poste n'a plus d'IPv6 |
| Paramètres | Claude Code, sur autorisation | `config\parametres.psd1` : hôte `aws-0-eu-central-1.pooler.supabase.com` (Session pooler, port 5432), utilisateur `postgres.<projet>` ; version d'origine gardée dans `parametres.connexion-directe.psd1` (fichier hors du sceau du kit) ; poignée de main TLS `verify-full` contrôlée sans mot de passe |
| A1 | Porteur | Code 0 : serveur 17.6, 15,3 Mo, 11 schémas, aucune table illisible ; « SSL : False » porte sur la liaison interne pooler → base |
| A2 + A3 | Porteur | Code 0 : 69 tables, 1 015 lignes, mêmes données dans `base.dump` et `base.sql` ; 17 comptes, 6 sociétés, historique 44 |
| A4 | Porteur | 1er passage : 16/18 (2 téléchargements interrompus, « fetch failed ») ; relancé : **18/18 conformes**, 13 496 082 octets ; `private-documents` vide |
| Configuration | Claude Code, sur autorisation | Relevés du connecteur en lecture (projet, organisation, types de clés, extensions, fonctions Edge, espaces de fichiers, Security Advisor) ; fiches remplies, aucun secret, scellées (sceau `4b452239…336e`) ; A3 : code 0 (base, configuration, storage) |
| Journal | Claude Code | Ligne et paragraphe ajoutés dans `R:\sauvegardes-radiza\journal-des-sauvegardes.md` |
| Copie sur D: | Porteur | Conteneur fermé copié dans `D:\radiza-chiffre\copies\2026-12-21-P1` : H1 = H2 = H3 (`5ffcc1d5…dea8`), 339 738 624 octets, code 0 ; même disque physique (risque accepté, ADR-088) |

**État de la production relevé** : inchangé depuis le 2026-12-14, hors données d'usage (projet actif, PostgreSQL 17.6.1.166, plan gratuit, deux types de clés actifs, 6 extensions, aucune fonction Edge). Security Advisor : 1 erreur, 41 avertissements, 1 information, soit les 4 avertissements de plus annoncés pour MP-3a (`cancel_demand`, `create_general_demand`, `create_production_demand`, `update_demand`), aucun autre écart.

**P1 terminé.** Prochain lot : P2, les migrations de production une par une, après autorisation de chacune.

### 30.7 Exécution : P2, migrations de production (2026-12-21, terminé)

Méthode, pour chaque migration et après son autorisation : préalables en lecture seule ; application en une transaction (`execute_sql`, contenu exact du fichier de `supabase/pending/`) ; contrôles en lecture seule ; ligne d'historique par un bloc séparé qui refuse d'écrire si la migration n'est pas effective. Scripts : `D:\radiza-mise-en-production\P2\<numéro>\`. Sauvegarde du jour : `2026-12-21_005642Z` (P1).

| Migration | Autorisée | Préalables | Application | Contrôles | Historique |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **045** date de livraison estimée (MP-1, D-12) | 2026-12-21 ; reprise confirmée après l'écart des préalables | Historique 44, aucune trace de la 045, 8 propositions, 26 provinces. **Écart** : empreinte de `guard_demand_response_write` `f9f343e6…` au lieu de `75f0fe04…` ; expliqué : même corps que la 030, fins de ligne Windows (35 retours chariot ; 30 des 57 fonctions de `public` sont dans ce cas) ; arrêt, rapport, reprise confirmée par le porteur | Sans erreur | Colonnes présentes, nullables, vides ; empreintes des 4 fonctions = fichier = essai ; `local_date_at` et `company_local_today` : `authenticated` seulement ; déclencheurs présents ; propositions et provinces inchangées | **45 lignes** |
| **046** fuseaux des 26 provinces (D-12) | 2026-12-21 | Historique 45, aucune ligne 046, 26 provinces, les 26 codes du fichier présents, aucun fuseau posé, 6 sociétés toutes avec province | Sans erreur, une transaction ; contrôle intégré passé | 26 fuseaux : 10 `Africa/Kinshasa` (KIN, KOC, KWA, KWL, MND, EQU, MOG, NUB, SUB, TSU), 16 `Africa/Lubumbashi` ; 0 province mal classée ; date locale calculée pour les 6 sociétés (le connecteur de lecture n'a pas le droit d'appeler `company_local_today`, réservée à `authenticated` : calcul équivalent fait directement, droit d'`authenticated` vérifié) | **46**, dernière 20261218000046 |
| **047** campagnes : création par MP-4 seulement, ouverture et notification atomiques (D-26) | 2026-12-21 | Historique 46, aucune trace de la 047 ; MP-4 = 044 (`9611350d…`) et notification = 030 (`501ce6e1…`), corps comparés sans retours chariot ; 18 campagnes, 57 notifications | Sans erreur, une transaction | 4 empreintes = fichier = essai (MP-4 `86b6ee78…`, garde `e1744b95…`, déclencheur `0c20fe24…`, notification inchangée) ; garde BEFORE INSERT active ; déclencheur de contrainte différé actif ; MP-4 : `authenticated` oui, `anon` non ; fonctions de déclencheur fermées aux clients ; campagnes et notifications inchangées | **47**, dernière 20261218000047 |
| **048** accents des messages de report des destinations (T-10) | 2026-12-21 | Historique 47, aucune ligne 048 ; report d'arrivée = 030 (`ecc98c63…`), report de date limite = 032 (`7abc2e21…`) ; `authenticated` seulement, SECURITY DEFINER | Sans erreur, une transaction | 2 empreintes = fichier = essai (`4eaf0324…`, `62ba0985…`) ; droits et SECURITY DEFINER inchangés | **48**, dernière 20261218000048 |
| **049** retrait du type « grossiste » par défaut (A5) | 2026-12-21 | Historique 48, aucune ligne 049 ; défaut `'wholesaler'` présent ; NOT NULL ; contrôle des 4 types ; fin d'inscription = 039 (`c50eae71…`) ; 7 revendeurs, tous typés | Sans erreur, une transaction | Défaut nul ; NOT NULL et contrôle des 4 types conservés ; revendeurs inchangés (2 grossistes, 1 demi-grossiste, 2 détaillants, 2 transformateurs) | **49**, dernière 20261218000049 |
| **050** tendance des demandes du tableau de bord Société (UX 4B) | 2026-12-21 | Historique 49, aucune ligne 050 ; fonction absente ; `local_date_at` (045) présente ; 26 fuseaux (046) | Sans erreur, une transaction | Empreinte = fichier = essai (`e7dc7eca…`) ; SECURITY DEFINER, STABLE, `search_path` vide ; `authenticated` oui, `anon` non (refus d'accès éprouvés sur banc et en recette du Web, bloc 2.1) | **50**, dernière 20261218000050 |
| **051** demandes de suppression de compte (D-23) | 2026-12-21 | Historique 50, aucune ligne 051 ; table et fonctions absentes ; `postgres` autorisé à modifier `auth.users`, `auth.identities` et à supprimer `auth.sessions`, `auth.refresh_tokens` ; colonnes des 9 tables touchées = essai | Sans erreur, une transaction | 3 empreintes = fichier (demande `c4f8ceea…`, annulation `c3bd66b6…` = essai ; traitement `458cec08…`, remplacé par la 053) ; SECURITY DEFINER, `search_path` vide, propriétaire `postgres`, `authenticated` seulement ; table : 8 colonnes, RLS active, une politique de lecture, 3 index ; 0 demande. Relevé des droits de table vide par `information_schema` (le rôle de lecture du connecteur ne voit pas les droits des rôles dont il n'est pas membre) ; droits réels vérifiés par `has_table_privilege` : `authenticated` lecture seule, `anon` aucun | **51**, dernière 20261218000051 |
| **053** minimisation des données après une suppression de compte (D-23) | 2026-12-21 | Historique 51, aucune ligne 053 ; traitement = 051 (`458cec08…`) ; 0 demande de suppression (aucun compte à reprendre) ; les 5 colonnes effacées présentes et facultatives | Sans erreur, une transaction | Empreinte = fichier = essai (`acd56b2f…`) ; SECURITY DEFINER, `search_path` vide, propriétaire `postgres`, `authenticated` seulement ; 0 demande | **52**, dernière 20261219000053 |
| **036** retrait de la colonne héritée `company_products.notes` (C2) | 2026-12-21, réserve acceptée : la recette en ligne des notes privées n'a jamais été faite | Historique 52, aucune ligne 036 ; table privée (035) présente ; 12 produits, 0 note héritée, 0 note privée ; aucune vue ni fonction dépendante ; 11 colonnes, 2 déclencheurs, 6 contraintes ; le code de W3 (copie W1) et de W4 ne lit pas la colonne | Sans erreur, une transaction (préconditions vérifiées par la migration elle-même) | Colonne absente ; 10 colonnes, empreinte `fb3130a9…` = essai ; 1 déclencheur, 5 contraintes ; fonction de détournement retirée ; 12 produits | **53**, dernière 20261219000053 |

Leçon : les préalables des migrations suivantes comparent les corps existants sans les retours chariot (`replace(prosrc, chr(13), '')`).

**Clôture de P2 (2026-12-21)** :

* **Advisor de sécurité de la production** : 1 erreur, 45 avertissements, 1 information (1/41/1 le 2026-12-14). Les 4 avertissements de plus sont les 4 nouvelles fonctions `SECURITY DEFINER` ouvertes aux comptes connectés, attendues : `cancel_account_deletion_request`, `company_demand_trend`, `process_account_deletion`, `request_account_deletion`.
* **Dépôt** : les 9 fichiers rangés sans modification (empreintes vérifiées) de `supabase/pending` vers `supabase/migrations` : 53 fichiers = 53 lignes d'historique. Les retours arrière restent dans `supabase/pending` ; la 036 n'en a pas (script de secours `D:\radiza-mise-en-production\P2\036\9-retour-arriere-036.sql`, tiré de la procédure de son en-tête). La 052 reste préparée (P4).
* **Référence des signatures** (`tests/fixtures/rpc-signatures-production.json`) relevée de nouveau en lecture seule : 47 fonctions ; les 41 du 2026-12-14 identiques ; 6 nouvelles (`cancel_account_deletion_request`, `company_demand_trend`, `company_local_today`, `local_date_at`, `process_account_deletion`, `request_account_deletion`), toutes fermées au visiteur.
* **Tests adaptés** : `c1MigrationHistory`, `c2PrivateNotes`, `d23SuppressionCompte`, `estimatedDeliveryDate`, `rpcSignatures`, et un commentaire du test du verrou mobile. Web **268 / 268**, `tsc` 0 ; mobile **425 / 425**, `tsc` 0 ; `MOBILE_WRITE_POLICY` toujours G2.
* **Dépendance levée** : « aucune version du Web W4 ni du mobile visant la production avant la 045 ». W3 reste en ligne et fonctionne : il n'utilise aucune des nouveautés, et la colonne retirée par la 036 n'est lue nulle part dans son code.
* **À commiter avec P3** : les fichiers rangés, les tests, la référence des signatures et la documentation.

### 30.8 Exécution : P3, déploiement de W4 (2026-12-21, terminé)

**Préparation (agent, lecture seule)** :

* W4 lit les mêmes variables d'environnement que W1/W3 et emploie les mêmes adresses de retour Auth (`/auth/callback?flow=signup`, `/auth/callback?flow=recovery…`) : aucun réglage Vercel ni Auth à changer.
* `git status` lu en lecture seule sur autorisation : branche `preparation/deploiement-v1`, synchronisée avec GitHub, 29 lignes attendues (11 modifiés, 9 retirés de `supabase/pending`, les 9 mêmes ajoutés dans `supabase/migrations`), aucun autre fichier.
* Erreur de l'Advisor expliquée au porteur du projet : vue `v_market_demands_aggregated` (« Security Definer View »), antérieure à P2 et à W4, lue par W3 et W4 à l'identique (3 pages Société) ; visiteurs refusés, comptes connectés en lecture seule, totaux sans identifiant ; vue non modifiable. Risques résiduels : lisible par les revendeurs (décision n° 4 et n° 10 de § 5.3 en attente) ; totaux d'une seule demande (3 lignes sur 3 le 2026-12-21). Sans rapport avec P3, **non corrigée** ; correction proposée pour la revue de sécurité de P8 (fonction réservée aux sociétés à la place de la vue ; `security_invoker` seul casserait l'analyse des sociétés). Décisions attendues : réserver l'analyse aux sociétés ; masquer ou non les totaux d'une seule demande.

**Étapes 3.1 à 3.4 (porteur du projet)** : vérification des fichiers, commit, envoi sur `preparation/deploiement-v1`, demande de fusion et fusion dans `main` sur GitHub, déploiement Vercel jusqu'à « Ready ». L'agent n'a lancé aucune commande Git d'écriture ; le commit et la demande de fusion n'ont pas été relevés par l'agent.

**Étape 3.5 : contrôles anonymes (agent, GET et HEAD seulement, aucun compte, aucune écriture)** :

| Contrôle | Résultat |
| :--- | :--- |
| Version en ligne | W4 : `/resend-confirmation` (propre à W4) 200 ; graphiques retirés de l'accueil absents ; seul le projet de production est visé, aucune trace de l'essai |
| Pages publiques | 11 pages en 200 (accueil, connexion, inscriptions, mot de passe oublié, renvoi de l'e-mail, nouveau mot de passe, confidentialité, conditions, accès refusé) ; page de la campagne active 200 ; page d'une société 200 ; image de l'accueil 200 ; page inexistante 404 ; `/auth/confirm` sans jeton 307 vers `/login?error=invalid_link`, avec jeton factice 200 (page à bouton, `Referrer-Policy: no-referrer`, aucune mise en cache, aucune vérification sans clic) |
| Espaces réservés | 11 adresses (tableau de bord, Société, Revendeur, administration dont les suppressions de compte, notifications) : 307 vers `/login?redirect=…` ; `/onboarding` vers `/login` (middleware actif) |
| API, données publiques | Visibles comme prévu par les règles d'accès : 73 produits, 9 catégories, 8 bannières, 1 pays, 26 provinces, 1 campagne (la seule active sur 18), 1 destination, 1 zone, 12 productions publiques, 12 produits de sociétés actifs ; sociétés : identifiant et nom seulement (6), téléphone, e-mail, adresse et `*` refusés |
| API, données des utilisateurs | 0 ligne : profils, revendeurs, demandes, propositions, commandes, lignes de commande, notifications, réservations, journal d'audit |
| API, objets fermés au visiteur | Refusés (401) : demandes de suppression de compte (051), notes privées, dépôts de campagne, sauvegarde des profils, analyse agrégée, membres des sociétés ; nouvelles fonctions de P2 fermées au visiteur (relevé des droits du jour), non appelées |
| Code envoyé au navigateur | 14 fichiers JS (829 Ko) : une seule clé, publique (`anon`) de la production ; aucune clé secrète, aucun `service_role`, aucun secret Cloudinary (la seule occurrence de `sb_secret_` est un test de format de la bibliothèque Supabase) ; aucune adresse e-mail ni numéro de téléphone dans les pages publiques lues |
| En-têtes | HSTS 2 ans, `X-Frame-Options: DENY`, `nosniff`, `Referrer-Policy`, `Permissions-Policy`, CSP `frame-ancestors 'none'` |

**Étape 3.5 : essai connecté (porteur du projet, compte Société de production, aucune écriture)** : connexion réussie ; tableau de bord accessible ; tendance des demandes affichée (050) ; formulaire de proposition accessible, productions réelles dans la liste ; champ « Date de livraison estimée » présent. Aucune proposition envoyée.

**Champ « Date de livraison estimée » : état attendu.** Il vient de MP-1 (D-12, ADR-106), livré par W4 dans les deux formulaires de proposition (`CompanyDemandProposalModal`, `CompanyDemandDetailView`, composant `EstimatedDeliveryDateField`). Il repose sur la 045 (colonne facultative `demand_responses.estimated_delivery_date`, fonction `company_local_today`, garde `guard_demand_response_write` qui refuse une date passée) et sur la 046 (fuseau des 26 provinces). Les 6 sociétés de production ont une date locale (contrôles de P2) : le champ est actif, avec le texte « À partir d'aujourd'hui, selon la date locale de votre société. » et, pour plus petite date, le jour de la société ; il ne serait grisé, avec un texte « Indisponible… », que si le fuseau manquait. La date est vérifiée trois fois : calendrier, action serveur (`checkEstimatedDeliveryDate`), garde de la base.

**Observations mineures, antérieures à W4, non bloquantes** :

* en-tête `X-Powered-By: Next.js` (révèle la technologie ; réglage d'une ligne, à prévoir au durcissement de P8) ;
* lecture anonyme de `company_members` : erreur « permission denied for table companies » au lieu d'une liste vide (aucune donnée exposée) ;
* page publique d'une société : titre d'onglet générique ;
* analyse agrégée des demandes : voir plus haut.

**Reste pour les recettes finales (P8)** : recette en ligne de S-06 (L1 à L6, dont la session de plus d'une heure) ; ligne « ƒ Middleware » du journal de construction Vercel.

**Suite** : P4 (052 puis contrôle de l'envoi des photos), présentée séparément, après examen de ce bilan par le porteur du projet.

### 30.9 Exécution : P4, migration 052 et contrôle d'un envoi de photo (2026-12-21, terminé)

**Préparation (agent, lecture seule)** :

* Les six envois de photos d'une société dans W4 utilisent déjà `{dossier}/{identifiant de la société}/{uuid}.{ext}` (logos, productions, produits) ; `catalog/` reste réservé à l'administration ; l'onboarding n'envoie aucun fichier.
* 18 fichiers existants (catalog 13, company-products 1, logos 2, productions 1, products 1), tous aux anciens chemins hors dossier de société et créés entre le 2026-09-10 et le 2026-10-19 : ils restent lisibles, la 052 ne contrôle que les nouveaux envois.
* Les 7 autres règles d'accès aux fichiers sont identiques entre l'essai et la production ; le rôle `postgres` est autorisé à gérer les règles de `storage.objects` (`supautils.policy_grants`).
* Scripts écrits dans `D:\radiza-mise-en-production\P4\052\` (0 préalables, 1 application, 2 contrôles, 3 historique, 9 retour arrière) ; contrôles essayés à blanc sur l'essai.

**Application (agent, sur autorisation explicite du porteur du projet, `execute_sql`)** :

| Étape | Résultat |
| :--- | :--- |
| 0. Préalables (lecture seule) | Historique 53 ; règle d'insertion de `public-assets` = 030 (`24b106ad…`), pas encore restreinte ; 7 autres règles conformes ; fonction `is_company_member_or_creator` présente ; `postgres` autorisé ; 18 fichiers |
| 1. Application | Contenu exact du fichier (sha256 `e15243e5…`) en une transaction : réussie |
| 2. Contrôles (lecture seule) | Règle d'insertion identique à celle de l'essai (`e2308ffa…`), INSERT pour `public` ; 8 règles ; 7 autres inchangées ; 18 fichiers inchangés |
| 3. Historique | Ligne de la 052 ajoutée par le bloc gardé : **historique 54** |
| Advisor | 1 erreur, 45 avertissements, 1 information : inchangé |

**Envoi d'une photo (porteur du projet, W4, compte Société de test)** : photo ajoutée à un produit existant de la société depuis « Catalogue produits », « Modifier », « Photo personnalisée de votre société », « Enregistrer ».

**Contrôles de l'agent (lecture seule)** :

| # | Contrôle | Résultat |
| :--- | :--- | :--- |
| 1 | Emplacement | `company-products/<société>/<uuid>.jpg` ; le 2e dossier est l'identifiant d'une société existante |
| 2 | Propriétaire | Le compte qui a créé la société, membre « owner », rattaché à cette seule société |
| 3 | Format et taille | `image/jpeg` (signature JPEG), 61 555 octets (limite 5 Mo) |
| 4 | Produit | Un seul produit, de la même société, pointe vers le fichier (adresse du stockage de production) ; seul produit de société modifié ce jour-là (sur 12) |
| 5 | Accès public | Adresse publique sans connexion : 200, `image/jpeg`, 61 555 octets, empreinte MD5 égale à l'ETag du stockage ; optimiseur d'images de W4 : 200 |
| 6 | Autres fichiers | Toujours 18, même répartition par dossier ; aucun modifié depuis sa création (dates de modification égales aux dates de création) |
| — | Règle | Toujours `e2308ffa…`, 8 règles |

Limite de la preuve : avant P4, les fichiers avaient été comptés par dossier, sans empreinte individuelle ; l'absence de changement repose sur les comptes et sur les dates de modification.

Observation sans lien avec P4 : l'adresse publique renvoie `Cache-Control: private, no-cache` pour la nouvelle photo comme pour une ancienne photo du catalogue (métadonnée `max-age=3600` enregistrée pour les 19 fichiers) ; comportement de la plateforme, rien n'a été modifié.

**Dépôt (local, aucune opération Git)** : `20261218000052_mp7b_photos_dossier_societe.sql` rangé sans modification dans `supabase/migrations` (54 fichiers, empreinte vérifiée) ; son retour arrière reste dans `supabase/pending`, où ne reste plus aucune migration préparée (seulement les retours arrière et les deux scripts des contacts des sociétés). `tests/unit/c1MigrationHistory.test.ts` : 54 migrations, groupe P4, contrôle « aucune migration préparée » ; commentaire de `tests/unit/rpcSignatures.test.ts` mis à jour. Web 268/268, TypeScript 0 ; mobile 425/425.

**Constats et portes** :

* **S-11 fermé** en production : un compte connecté ne peut plus déposer une photo de logo, de production ou de produit hors du dossier d'une société dont il est membre ou créateur.
* **G4 franchie** avec la validation de P4 par le porteur du projet (critère du § 30.2) : MP-7a déployée avec W4 et vérifiée par l'envoi, MP-7b (052) appliquée, D-14 rendue (format des chemins, ADR-105 ; photo de profil du Revendeur laissée sur le Web, ADR-107).
* G4 n'ouvre pas à elle seule les envois de photos du mobile en production : le mobile reste en `G2_WRITE_POLICY` ; la politique d'écriture de production est à préparer en P6 et attend aussi G3 (recette de W2 au premier usage réel).

**Données** : la photo ajoutée est une donnée réelle de la société de test en production ; son sort sera décidé avec les autres données d'essai en P7 (D-22).

**Suite** : P5, Auth de production (fournisseur SMTP et domaine, modèles en français vers `/auth/confirm`, longueur minimale 8, URL de production, limites d'envoi), à présenter séparément ; décision SMTP attendue.

### 30.10 Exécution : P5, Auth de production et e-mails (ouvert le 2026-12-22)

**Décisions du porteur du projet** :

* envoi des e-mails d'authentification par un compte Gmail dédié à Radiza (mot de passe d'application), à titre provisoire, puis par un domaine professionnel plus tard (2026-12-21) ;
* un seul compte Gmail, avec deux mots de passe d'application distincts, « Supabase essai » et « Supabase production », révocables séparément (2026-12-22) ;
* plafonds d'envoi de 15 e-mails par heure en production et de 5 en essai. Ce sont des **plafonds volontaires**, choisis par le porteur du projet : ils ne sont imposés ni par Gmail (environ 500 messages par jour) ni par Supabase (30 par heure par défaut une fois un serveur SMTP personnalisé configuré) (2026-12-21) ;
* déroulement P5.0 à P5.5 validé, chaque étape sensible restant soumise à une autorisation explicite (2026-12-21).

#### P5.0 Relevé comparatif des réglages Auth (2026-12-22, terminé, lecture seule)

Méthode : réglages publics des deux projets lus par l'agent (`/auth/v1/settings`, sans afficher de clé) ; réglages de la console relevés à la main par le porteur du projet, sans enregistrement. Aucune modification, aucun envoi.

| Réglage | radiza-essai | Production | Constat |
| :--- | :--- | :--- | :--- |
| Site URL | `http://localhost:3000` | `https://march-agricole.vercel.app/` | Différence attendue ; **barre oblique finale** en production, à retirer avant les modèles (voir plus bas) |
| Redirect URLs | aucune | `https://march-agricole.vercel.app/**` ; `https://march-agricole.vercel.app/auth/callback` ; `http://localhost:3000/auth/callback` | Aucune n'est nécessaire (analyse plus bas) |
| Confirm email | activé | activé | Identique |
| Connexion Google | désactivée | activée | Différence attendue (Google n'est configuré qu'en production) |
| Téléphone, anonyme, SAML, passkeys | désactivés | désactivés | Identique |
| Secure email change | activé | activé | Identique ; Radiza n'a pas de fonction de changement d'adresse |
| Secure password change | désactivé | désactivé | Identique ; observation O-P5-1 |
| Minimum password length | 8 | **6** | **Écart** : 8 en production à l'étape P5.3 |
| Password requirements | aucun caractère imposé | aucun caractère imposé | Identique |
| Email OTP Expiration | 3 600 s (1 h) | 3 600 s (1 h) | Identique ; conforme à la recommandation de Supabase (1 h au plus) |
| Email OTP Length | 8 | 8 | Identique |
| SMTP personnalisé | désactivé | désactivé | Identique (serveur d'envoi intégré) |
| Modèles d'e-mail | anglais, par défaut | anglais, par défaut | Identique ; modèles français en P5.2 et P5.3 |
| Envoi d'e-mails | 2 par heure | 2 par heure | Identique ; limite du serveur intégré, réglable seulement avec un SMTP personnalisé (5 et 15 prévus) |
| Inscriptions et connexions | 30 | 30 | Identique ; par tranche de 5 minutes et par adresse IP ; observation O-P5-2 |
| Vérifications de jetons | 30 | 30 | Identique ; par tranche de 5 minutes et par adresse IP |
| Rafraîchissements de session | 150 | 150 | Identique ; par tranche de 5 minutes et par adresse IP |
| CAPTCHA | désactivé | désactivé | Identique |
| Protection contre les mots de passe divulgués | désactivée | désactivée | Identique ; réservée aux offres payantes de Supabase |

**Routes réellement utilisées par le code** (vérifiées le 2026-12-22) :

| Parcours | Appel | Adresse de retour transmise à Supabase | Où le lien aboutit |
| :--- | :--- | :--- | :--- |
| Inscription Web (Société, Revendeur) et renvoi de la confirmation | `signUp`, `resend` (`src/lib/actions/auth.ts`) | `<site>/auth/callback?flow=signup` | Aujourd'hui `/auth/callback` ; avec les modèles français, `/auth/confirm` |
| Mot de passe oublié (Web) | `resetPasswordForEmail` (même fichier) | `<site>/auth/callback?flow=recovery&type=recovery&next=/reset-password` | Idem, puis `/reset-password` |
| Connexion Google (Web seulement) | `signInWithOAuth` (`src/components/auth/GoogleSignInButton.tsx`) | `<site>/auth/callback?flow=oauth&provider=google`, suivi de `&role=company` ou `&role=reseller` depuis les pages d'inscription | Toujours `/auth/callback` |
| Mobile : inscription, renvoi, mot de passe oublié | mêmes appels (`mobile/src/services/supabase/auth.ts`) | Adresses du Web, construites depuis `EXPO_PUBLIC_WEB_URL` (https obligatoire) ; sans cette variable, aucune adresse (Supabase utilise alors la Site URL) | Pages du Web |
| Mobile : Google | aucun | — | — |

`<site>` est l'adresse fournie par `NEXT_PUBLIC_APP_URL` : `https://march-agricole.vercel.app` en ligne (constaté le 2026-12-22 par une lecture anonyme : lien canonique de `/privacy`), `http://localhost:3000` sur le poste. Le schéma `radiza://` du mobile n'est employé par aucun parcours d'authentification.

**`/auth/callback` et `/auth/confirm`** :

* `/auth/callback` reçoit un **code** à usage unique, après que Supabase a lui-même vérifié le lien (`/auth/v1/verify`) ou terminé la connexion Google. Le serveur échange ce code contre une session (`exchangeCodeForSession`), ce qui exige un secret conservé dans le navigateur qui a fait la demande (PKCE). Conséquences : un lien de confirmation ouvert dans un autre navigateur ou sur un autre appareil aboutit à « lien expiré » ; un lien ouvert par l'aperçu d'une messagerie est consommé (N-2). C'est la route des e-mails actuels (modèles anglais) et, durablement, celle de Google.
* `/auth/confirm` reçoit directement le **jeton** du lien (`token_hash` et `type`), placé par les modèles français (`{{ .SiteURL }}/auth/confirm?…`). La page ne vérifie rien à l'ouverture : elle affiche un bouton, et seul l'envoi du formulaire (POST `/auth/confirm/verify`) vérifie le jeton auprès de Supabase (`verifyOtp`). Le lien fonctionne donc sur n'importe quel appareil et résiste aux aperçus des messageries. Cette route est en ligne depuis W4, mais aucun e-mail n'y envoie tant que les modèles français ne sont pas collés.
* Les deux routes aboutissent au même résultat : après une confirmation d'inscription, session fermée et `/login?verified=true` ; après une récupération, preuve de récupération puis `/reset-password`.
* Les liens des modèles français sont construits à partir de la Site URL : la liste des Redirect URLs ne s'applique pas à eux.

**Règle d'acceptation des adresses de retour** (code source de Supabase Auth, `internal/utilities/request.go` et `internal/conf/configuration.go`, branche `master`, lus le 2026-12-22) : une adresse est acceptée (1) si elle a le même hôte, le même protocole et le même port que la Site URL (port quelconque pour `localhost`), ou (2) si elle correspond à un motif de la liste Redirect URLs. Dans un motif, `*` ne traverse ni `/` ni `.`, et `**` traverse tout ; la comparaison porte sur l'adresse entière, paramètres compris (seul le fragment `#…` est retiré). Une adresse refusée est remplacée par la Site URL. Confirmation pratique : l'essai fonctionne sans aucune Redirect URL (recette du Web des 18 et 19 décembre).

**Analyse des Redirect URLs de production** :

* toutes les adresses de retour de Radiza en production sont sur `https://march-agricole.vercel.app`, hôte de la Site URL : la règle (1) suffit à les accepter ;
* `https://march-agricole.vercel.app/**` n'ajoute donc aucune permission tant que la Site URL reste sur cet hôte, et il n'autorise aucun autre site (le motif exige `/` juste après `vercel.app`). Il n'est pas dangereux, mais il est inutile et plus large que le besoin réel ;
* `https://march-agricole.vercel.app/auth/callback`, écrit sans motif, ne correspond à aucune adresse de Radiza, qui portent toutes des paramètres : sans effet ;
* `http://localhost:3000/auth/callback` : sans effet pour la même raison. Il date des essais `next start` faits sur le poste avec les clés de production (W1) ; depuis P0, le poste vise l'essai.

**Proposition (non appliquée, à décider)** :

| Projet | Site URL | Redirect URLs |
| :--- | :--- | :--- |
| Production | `https://march-agricole.vercel.app`, sans barre finale | Une seule entrée, `https://march-agricole.vercel.app/auth/callback**`, à la place des trois actuelles. Inutile tant que la Site URL ne change pas, elle rend le besoin explicite et maintient Google et les liens déjà envoyés si la Site URL change un jour (domaine professionnel) |
| radiza-essai | `http://localhost:3000` (inchangée) | Aucune (inchangé) |
| Mobile (P6) | — | Aucune entrée propre : le mobile emploie les adresses du Web ; `EXPO_PUBLIC_WEB_URL` devra valoir l'adresse de production dans la version Android |

Moment : avec la correction de la Site URL, au début de P5.3 (option A), ou plus tard en P8 (option B : la liste actuelle fonctionne).

**Barre oblique finale de la Site URL** : aujourd'hui sans effet visible (la règle compare l'hôte ; la Site URL ne sert que de repli). Avec les modèles français, les liens deviendraient `https://march-agricole.vercel.app//auth/confirm?…` (double barre), dont le traitement par l'hébergement n'est pas garanti. La barre doit donc être retirée **avant** de coller les modèles ; c'est déjà la première action prévue en P5.3.

**Passage de 6 à 8 caractères en production** :

* les comptes existants continuent de se connecter. Supabase ne contrôle la longueur qu'à la création et au changement d'un mot de passe. À la connexion, il ajoute seulement une indication `weakPassword` à une réponse réussie (bibliothèque installée : `@supabase/auth-js` 2.116 sur le Web, 2.120 sur le mobile), et Radiza n'utilise pas cette indication. Les écrans de connexion du Web et du mobile ne contrôlent pas la longueur ;
* aucune réinitialisation forcée, aucun message, aucune session fermée ;
* on ne peut pas savoir quels comptes ont 6 ou 7 caractères (Supabase ne conserve qu'une empreinte bcrypt), et ce n'est pas nécessaire ;
* au prochain changement ou à la prochaine réinitialisation, 8 caractères au moins : c'est déjà exigé par le Web (2026-12-18) et le mobile (2026-12-19), donc aucun changement visible ;
* comptes Google sans mot de passe : non concernés ;
* effet utile : l'écart entre le serveur (6) et l'application (8) est fermé ; aujourd'hui, un appel direct à l'API, hors de Radiza, peut encore créer un compte avec 6 ou 7 caractères ;
* réversible immédiatement dans la console.

**Observations, sans changement en P5** :

* **O-P5-1** : « Secure password change » est désactivé dans les deux projets. Supabase n'exige alors aucun code de réauthentification pour changer un mot de passe ; les contrôles (mot de passe actuel, ou code envoyé par e-mail pour un compte Google) sont faits par Radiza (`src/lib/actions/security.ts`, mobile). À examiner avec la revue de sécurité de P8.
* **O-P5-2** : limites par adresse IP. Les connexions et les inscriptions du Web sont faites par le serveur Vercel (actions serveur de `src/lib/actions/auth.ts`), de même que les rafraîchissements de session du middleware. Pour ces appels, Supabase voit donc l'adresse de Vercel, partagée entre les utilisateurs du Web, et non celle de chaque personne. Les limites de 30 et de 150 par tranche de 5 minutes peuvent ainsi être atteintes plus tôt qu'attendu au lancement. À réexaminer en P8, avant le trafic réel : relever les limites, ou transmettre l'adresse de l'utilisateur, ce qui exige une clé secrète côté serveur (décision à part).

**Suite** : P5.1, création par le porteur du projet du compte Gmail dédié, de la validation en deux étapes et des deux mots de passe d'application, après validation de ce relevé. Aucune configuration ni aucun envoi n'est autorisé à ce stade.

#### P5.1 Compte Gmail dédié (2026-12-22, terminé)

Compte Gmail à usage personnel créé par le porteur du projet, au nom de SYNAPTA : téléphone et adresse de récupération renseignés, validation en deux étapes activée, codes de secours conservés, envoi et réception manuels essayés, page des mots de passe d'application accessible, aucune alerte de Google. Aucun mot de passe d'application créé à cette étape. Adresse, mots de passe et codes n'ont été transmis ni à l'agent ni au dépôt.

#### P5.2 SMTP et modèles français sur radiza-essai (2026-12-23 et 2026-12-24, clos avec réserves)

Plan complet autorisé par le porteur du projet, qui a fait toutes les manipulations. L'agent n'a rien modifié : il a lu les journaux de l'essai (adresses masquées) et des totaux de comptes. **Clôture décidée le 2026-12-24 par le porteur du projet.**

**Configuration** :

| Élément | Prévu | Constat |
| :--- | :--- | :--- |
| SMTP personnalisé | activé | **Prouvé** : le plafond automatique passe de 2 à 30 le 23/12 à 12:49 UTC, ce qui n'arrive qu'à l'activation |
| Plafond d'envoi | 5 par heure (volontaire) | **Prouvé** : passé de 30 à 5 à 12:59 UTC ; inchangé depuis |
| Serveur et port | `smtp.gmail.com`, `465` (repli `587`) | Envois acceptés ; port retenu non communiqué |
| Expéditeur | adresse Gmail dédiée, « Radiza (essai) » | Non communiqué |
| Modèles français | Confirm signup, Reset password, Reauthentication, objets préfixés `[Essai]` | Liens français **prouvés** pour les deux premiers (vérification par `/auth/confirm`) ; objets et contenus installés non relus par l'agent |
| Inchangés | Site URL `http://localhost:3000`, aucune Redirect URL, longueur minimale 8, confirmation obligatoire, Google désactivé | Confirmation et Google relus le 24/12 (réglages publics) |

**Tests** (heures UTC) :

| Test | Trace | Résultat |
| :--- | :--- | :--- |
| Premier envoi, 23/12 à 13:02 | demande de récupération acceptée, environ 1,4 s | Envoyé |
| Récupération du mot de passe, 24/12 de 01:32 à 01:35 | demande, vérification du lien, mot de passe changé, connexion | **Validé** par le porteur du projet |
| Second envoi de récupération, 24/12 à 01:50 | demande acceptée | Envoyé ; lien non utilisé, expiré |
| Confirmation d'inscription, 24/12 de 01:56 à 01:57 | inscription, puis vérification du lien | **Validé** par le porteur du projet |
| Renvoi de la confirmation, 24/12 à 02:03 | réponse acceptée en 0,07 s, aucun compte en attente | Non concluant : aucun e-mail n'a dû partir |

Quatre e-mails envoyés au total, sans dépasser le plafond et sans erreur dans les journaux.

**Réserves acceptées à la clôture** :

* **Retour arrière SMTP non testé**, par décision du porteur du projet : étape facultative, la configuration d'essai qui fonctionne n'est pas perturbée. Reste donc inconnu ce que deviennent les modèles français et le plafond quand le SMTP personnalisé est désactivé.
* **Modèle Reauthentication non testé** : le code n'est demandé que par un compte Google sans mot de passe, et Google est désactivé sur l'essai. À tester en production (P5.4).
* **Délivrabilité à surveiller** : un premier message a été classé en spam. Résultats SPF, DKIM et DMARC non communiqués ; à relever au premier envoi de production.

**Points sans réponse, non bloquants** : la copie des modèles d'origine de l'essai n'a pas été trouvée à l'emplacement prévu sur D: (les modèles d'origine de Supabase sont publics) ; deux enregistrements de réglages, le 24/12 à 01:45 et à 02:01 UTC, ne sont pas expliqués.

**État final de l'essai** : SMTP personnalisé actif, plafond 5, modèles français en place, un compte d'essai de plus et le mot de passe d'un compte d'essai changé (données gardées). Aucune migration, aucun déploiement, aucun fichier de code modifié, production non touchée.

#### P5.3 Production : SMTP et modèles français (2026-12-24, en service, réserves ouvertes)

* **Audit préparatoire** fait le 2026-12-24. Les pages visées par les modèles sont en ligne : `/auth/confirm` répond pour les types `email` et `recovery`, `/reset-password` répond, un lien sans jeton est renvoyé vers `/login?error=invalid_link`. Comptes de production : 17, dont 14 avec mot de passe et 3 avec Google seulement ; dernier e-mail de confirmation le 2026-11-29.
* **Correction du relevé P5.0** (plus haut) : une adresse à double barre (`//auth/confirm?…`) est redirigée par le site vers la bonne adresse, paramètres conservés (308, essayé en ligne avec un jeton factice). La barre finale de la Site URL n'est donc pas bloquante ; la retirer reste préférable.
* **Conséquence de l'activation du SMTP** : avant elle, Supabase n'écrivait qu'aux adresses de l'équipe du projet ; depuis, l'inscription par e-mail est possible pour toute adresse. Le plafond de 15 par heure est commun à tout le projet et peut être épuisé par un tiers tant que le CAPTCHA est désactivé.

**Configuration** (faite et rapportée par le porteur du projet ; les réglages Auth ne sont pas lisibles par l'agent) :

| Réglage | Valeur |
| :--- | :--- |
| SMTP personnalisé | activé, `smtp.gmail.com`, port `465` ; mot de passe d'application jamais communiqué |
| Expéditeur | `Radiza`, adresse Gmail dédiée, sans mention « via » |
| Plafond d'envoi | 15 e-mails par heure (volontaire) |
| Longueur minimale du mot de passe | 8 |
| Site URL | conservée avec sa barre finale ; les liens à double barre sont redirigés par le site (308) |
| Connexion Google | activée |
| Modèles français | Confirm signup, Reset password et Reauthentication installés |
| Modèles d'origine | copiés dans `D:\radiza-mise-en-production\P5\production-avant-P5.3` ; HTML identique à celui publié par Supabase (contrôlé par l'agent) |

**Contrôles en production** (rapportés par le porteur du projet) :

| Contrôle | Résultat |
| :--- | :--- |
| Récupération : modèle français, lien ouvert depuis Gmail, `/reset-password`, nouveau mot de passe, connexion | Réussi |
| Confirmation d'inscription : modèle français, lien ouvert depuis Gmail, message de confirmation | Réussi |
| SPF, DKIM, DMARC sur les deux e-mails | PASS, PASS, PASS |
| Arrivée en boîte principale | **Échec** : les deux e-mails arrivent dans Spam |
| Reauthentication | Modèle installé, parcours complet **non testé** |
| Lien ouvert depuis WhatsApp ou Telegram | **Non testé** |

**Classement en spam : faits confirmés**

* Gmail affiche le même avertissement sur les deux e-mails : « Ce message est semblable à des messages identifiés comme spam par le passé. »
* SPF, DKIM et DMARC passent sur les deux e-mails : l'échec d'authentification est écarté.
* Avant le SMTP Gmail, les e-mails de test arrivaient en boîte principale, **à la même adresse Gmail destinataire** que les tests actuels. L'adresse destinataire n'explique donc pas la différence.
* Dans la même période, plusieurs éléments ont changé : expéditeur (domaine `supabase.io`, puis compte Gmail créé le 2026-12-22), langue et objet, présentation, domaine du lien (`supabase.co`, puis `vercel.app`).
* Les modèles d'origine étaient eux aussi en HTML partiel, avec une adresse cachée derrière un lien. Ces défauts ne suffisent donc pas à expliquer le changement.

**Classement en spam : hypothèses, aucune démontrée**

| Hypothèse | Plausibilité |
| :--- | :--- |
| L'ensemble du message ressemble à du hameçonnage (raison affichée par Gmail, trait en cause inconnu) | Forte |
| Compte expéditeur neuf, sans réputation | Moyenne à forte |
| Lien en `vercel.app`, hébergement partagé | Moyenne |
| Les premiers messages classés en spam entraînent les suivants dans la même boîte | Moyenne |
| Double barre dans le lien ; HTML partiel ou sans version texte | Faible |

La corrélation avec le changement de SMTP est constatée ; la causalité ne l'est pas.

**Classement en spam : à vérifier**, sans désactiver le SMTP de production

1. Sans envoi : où sont arrivés les quatre e-mails de l'essai (le premier, du 23/12, est très probablement parti avec le modèle anglais) et les e-mails manuels du 2026-12-22 ; si un e-mail de production est parti entre l'activation du SMTP et l'installation des modèles français ; si « Non spam » a déjà été utilisé dans cette boîte.
2. Sur autorisation : trois envois manuels au plus vers une boîte neuve, en changeant un seul élément à la fois (compte expéditeur, puis présence du lien).
3. Sur autorisation et si nécessaire : un modèle d'origine remis sur l'essai, SMTP Gmail conservé.

**Réserves ouvertes** :

* **Délivrabilité en boîte principale non résolue**, cause non démontrée. Le critère de P5 « e-mail reçu hors indésirables » (§ 30.2) n'est pas rempli.
* **Reauthentication** non testé de bout en bout.
* **Lien ouvert depuis une messagerie** (WhatsApp, Telegram) non testé : la recette N-2 en ligne reste à faire.
* **Magic Link** non modifié et non testé (non employé par Radiza).
* **CAPTCHA** toujours désactivé en production ; à activer avant l'ouverture au public.
* **Longueur du code** : Radiza annonce 6 chiffres, Supabase en envoie 8. Saisie possible, texte à corriger dans une livraison ultérieure.
* **Retour arrière SMTP** jamais essayé.
* **Connexion Google** : essai réel après les changements non communiqué ; à faire dans la recette P5.4.

**Données** : le compte créé pour le test d'inscription est une donnée de production ; son sort sera décidé en P7.

**Suite** : P5.3 n'est pas clos. Le porteur du projet prévoit de passer à P6 (application Android) ; les réserves ci-dessus restent à lever avant l'ouverture au public.

### 30.11 Exécution : P6, application Android (ouvert le 2026-12-24)

**P6.0 et P6.1, lecture seule (24 et 25 décembre 2026)** : état des lieux, puis architecture. Décisions du porteur du projet :

* **Deux applications Android distinctes**, installables ensemble, issues d'un seul code et d'un seul projet Expo : « Radiza Essai » (`cd.synapta.radiza.essai`, projet radiza-essai) et « Radiza » (`cd.synapta.radiza`, production). Version 0.2.0, numéro 1 pour chacune.
* **APK installés directement.** Google Play est reporté à une décision distincte : ni compte développeur, ni frais, ni publication pendant P6. iOS hors de P6.
* Compte Expo au nom de SYNAPTA, avec une adresse durable et une authentification sécurisée ; deux sauvegardes chiffrées des clés de signature.
* Une adresse HTTPS est à prévoir pour les e-mails de l'essai, inutilisables sur un téléphone tant que la Site URL de l'essai est `localhost`.

**P6.2, préparation locale (25 décembre 2026)**

| Barrière | Fichiers | Rôle |
| :--- | :--- | :--- |
| 1. Fabrication | `mobile/config/appVariants.ts`, `mobile/app.config.js` | arrêt si l'application n'est pas nommée, si l'adresse, la clé ou le site est d'un autre projet, si une image manque |
| 2. Démarrage | `mobile/src/config/appIdentity.ts`, `connectionGuard.ts` | aucune connexion si l'identité et la configuration ne concordent pas ; développement sur l'essai seulement |
| 3. Requêtes et écritures | `destinationGuard.ts`, `writeGate.ts` | aucune requête vers un autre projet ; politique d'écriture propre à chaque application |
| 4. Serveur | RLS des deux projets | relue sans modification : active sur toutes les tables, 52 politiques identiques |

* **Écritures** : `WRITE_POLICY_BY_APP` vaut G2 pour les deux applications. G3-1 reste non branchée et devient réservée à l'essai : auparavant, la brancher aurait ouvert ces écritures aussi en production. Aucune politique d'écriture n'existe pour la production.
* **Images** : maquettes validées le 25 décembre 2026, huit PNG de 1024 × 1024 dans `mobile/assets/variants/`. La forme de l'icône est choisie par le téléphone.
* **Dépendances** : `expo` 58.0.26 → 58.1.5, `expo-router` 58.0.32 → 58.1.2, `react-native` 0.88.1 → 0.88.2, `react-native-screens` 4.30.1 → 4.31.0, `@expo/metro-runtime` 58.0.17 → 58.0.19, `expo-image` 58.0.18 → 58.0.19, `expo-linking` 58.0.17 → 58.0.18, `expo-secure-store` 58.0.3 → 58.0.4, `expo-status-bar` 58.0.5 → 58.0.6 ; `expo-splash-screen` ajouté.
* **Écart trouvé et corrigé** : trois modules natifs indirects, compilés dans l'APK mais non utilisés par Radiza, étaient plus récents que les versions prévues par Expo, et l'outil d'Expo ne le signale pas. Ils sont ramenés à ces versions par `overrides` : `react-native-reanimated` 4.8.0 → 4.7.1, `react-native-worklets` 0.14.0 → 0.13.3, `react-native-gesture-handler` 3.5.0 → 3.3.0. Un test contrôle la concordance.
* **Vérifications** : tests mobiles 447/447, TypeScript 0 erreur ; 16 protections retirées une par une dans une copie, 16 détectées ; fabrication refusée avec les vraies valeurs croisées ; clé d'un projet refusée par l'autre serveur dans les deux sens (HTTP 401) ; lots JavaScript des deux applications produits après la mise à jour, sans adresse ni clé de production dans Radiza Essai.

**Non vérifié** : aucun APK n'existe. Icônes, écran de démarrage, mention « ESSAI » et comportement des nouvelles versions n'ont pas été vus sur un téléphone.

**Suite de P6.2** : commit `49ce438` fait par le porteur du projet, puis P6.3.

**P6.3, compte Expo et EAS (25 décembre 2026)**

| Opération | Résultat |
| :--- | :--- |
| Outil | EAS CLI 28.5.0 installé dans `D:\radiza-mobile-env\eas-cli`, hors du dépôt |
| Compte | créé et connecté par le porteur du projet : utilisateur `synapta_cd`, organisation `synapta-sarl`, offre gratuite |
| Projet | `@synapta-sarl/radiza-mobile`, un seul pour les deux applications ; l'organisation a été choisie par le porteur du projet |
| Variables | `preview` : adresse et clé publique de l'essai ; `production` : adresse et clé publique de production, adresse du site. Relues depuis Expo, identiques aux fichiers locaux |
| Profils | configuration calculée par EAS conforme pour `essai` et `production`, avec les valeurs enregistrées chez Expo |
| Archive | inspectée en local à partir du commit `0354162` : 275 fichiers, 3,3 Mo, tous dans `mobile/`, identiques au projet ; aucun secret, fichier `.env`, clé ou test |
| Protections | 9 essais sur 9 conformes depuis l'archive : 2 configurations acceptées, 7 refusées |
| Tests | mobile 448/448, TypeScript 0 |

* **Écart corrigé** : `eas init` recopie dans `app.json` la configuration calculée, donc l'identité de Radiza Essai. Seuls le propriétaire et l'identifiant du projet ont été gardés ; un test le contrôle.
* **Envoyé à Expo** : le nom du projet et les cinq variables publiques. Aucun code, aucune image, aucune clé de signature. Aucune fabrication n'existe.
* **Écritures** : G2 dans les deux applications, G3-1 non activée.

**À obtenir avant P6.4 (premier APK Radiza Essai)** — conditions relevées à la fin de P6.3 ; leur issue figure dans P6.4 ci-dessous.

1. Validation en deux étapes de `synapta_cd` active et codes de secours rangés : **non confirmé** à ce jour. Exigé avant la création de la clé de signature.
2. Accès aux liens d'installation : par défaut, toute personne qui a le lien peut télécharger l'APK. Recommandation : exiger une connexion Expo.
3. Commit de cette mise à jour des documents.
4. Autorisation explicite de fabriquer : P6.4 enverra l'archive à Expo pour la première fois.

**P6.4, premier APK Radiza Essai et recette sur téléphone (25 et 26 décembre 2026)**

**Conditions levées** : validation en deux étapes de `synapta_cd` déclarée active par le porteur du projet (rangement des codes de secours non confirmé) ; accès sans connexion aux liens d'installation désactivé ; commits et autorisations de fabriquer donnés pour Radiza Essai seulement.

| | Premier APK | Second APK |
| :--- | :--- | :--- |
| Version | 0.2.0 (1) | **0.2.0 (2)**, version de la recette |
| Commit | `a908598` | `f7b560c` |
| Fabrication EAS | `26368546-db9e-4de9-adf5-18e310d24563` | `7e1990d6-7169-426f-81ea-2ce66e4e6f5a` |
| Taille | 129 781 270 octets | 129 781 278 octets |
| SHA-256 | `58d5680a8e5425590129442a2c4ec39649dbb0640151d0acfdfcd28537de320a` | `d84746997104056baf6b6762ab5dcee5f6ec5c18ce0c301cadf68b59789774bc` |
| Résultat | installé ; **connexion impossible** | installé en mise à jour ; recette conforme |

* **Blocage corrigé avant le premier envoi** : `package-lock.json`, produit par npm 11 en P6.2, était refusé par npm 10.9.9, employé par Expo, parce que des outils `@react-native/*` étaient en 0.89.1. Versions alignées par `overrides`, fichier régénéré, test ajouté.
* **Défaut corrigé entre le premier et le second APK** : avec 0.2.0 (1), l'application refusait de se connecter (« Connexion indisponible »). Expo remplace `null` par `{}` dans la configuration embarquée ; le site Web de l'essai, qui n'existe pas, était noté `null`. La barrière 2 ne reconnaissait donc plus l'identité de l'application et laissait celle-ci non connectée : aucune requête n'est partie. Radiza (production), qui a un site, n'était pas concernée. Origine : code de P6.2 ; les tests lisaient la configuration avant sa transformation par Expo, et le contrôle de l'APK ne vérifiait pas la décision de connexion.
* **Correctif** : absence de site notée par un texte vide (`mobile/config/appVariants.ts`, `mobile/src/config/appIdentity.ts`), numéro Android 2 pour l'essai, et nouveau test qui exécute le script d'Expo écrivant la configuration embarquée. Le contrôle des APK rejoue désormais la décision de connexion ; il signale le défaut sur le premier APK et aucun écart sur le second.
* **Clé de signature** : créée par Expo pour Radiza Essai seulement ; la même pour les deux APK. Deux copies chiffrées, aux empreintes identiques : volume BitLocker du poste et carte mémoire. **Réserves** : la carte reste dans le lecteur du poste, pour d'autres usages, et ne protège donc ni du vol ni d'un sinistre ; l'ouverture de la seconde copie n'a pas été essayée (prévue en P6.6).

**Contrôles réussis, version 0.2.0 (2)**

| Contrôle | Constaté par |
| :--- | :--- |
| APK : identité, signature, aucune valeur de production, aucun secret, connexion autorisée au démarrage | agent, sur le poste |
| Tests mobiles 450/450, TypeScript 0 | agent, sur le poste |
| Six types d'écriture refusés sans envoi au serveur | agent, sur le poste |
| Installation, puis mise à jour par-dessus 0.2.0 (1) ; nom, icône, écran de démarrage, mention « ESSAI » | porteur du projet, TECNO SPARK 20 Pro+ |
| Connexion Revendeur et Société ; session Revendeur conservée après réouverture | porteur du projet |
| Écrans de consultation des deux espaces ; ouverture de l'appareil photo pour le scanner | porteur du projet |
| Modifications refusées dans les deux espaces | porteur du projet |

La base d'essai n'a pas été relue pour confirmer qu'aucune donnée n'a changé.

**Non testés**

* Écritures acceptées : demande, commande, livraison, photo.
* Lecture d'un vrai QR code : seule l'ouverture de la caméra a été vérifiée.
* « Mot de passe oublié » : l'envoi est refusé comme prévu, mais le texte affiché n'a pas été communiqué. Il dira si la fonction est prête dans l'APK.
* « Fermer toutes les sessions », laissé de côté volontairement.
* Absence d'Internet, mode sombre, autres téléphones et autres versions d'Android.

**Réserves et points à traiter**

| Point | Échéance |
| :--- | :--- |
| Texte affiché par « Mot de passe oublié » | avant d'ouvrir cette fonction |
| Site HTTPS de l'essai : les liens des e-mails ne s'ouvrent que sur le poste | avant de tester l'inscription sur téléphone |
| APK de 124 Mo, quatre familles de processeurs : à alléger | prochaine fabrication |
| E-mails classés en spam (P5.3, § 30.10) | avant l'ouverture au public |
| Vérification des développeurs Android par Google, y compris hors du Play Store ; extension mondiale annoncée à partir de 2027 | avant une diffusion large |

* **Lien de l'APK** : la page de fabrication exige une connexion, mais l'adresse directe du fichier se télécharge sans connexion. Ne pas la partager. Les fichiers de décembre 2026 expirent chez Expo le 8 janvier 2027 ; des copies sont dans `D:\radiza-mise-en-production\P6\apk`.
* **Autorisations de stockage** : elles viennent d'`expo-image-picker` et d'`expo-file-system` et sont limitées par ces paquets aux anciennes versions d'Android (API 32 au plus). Aucun changement proposé.

**État à la fin de P6.4** : écritures fermées dans les deux applications (G2), G3-1 non branchée ; aucun APK et aucune clé de production ; aucun changement Supabase ou Vercel ; rien sur Google Play.

**Suite** : l'ouverture des écritures dans Radiza Essai est un **jalon distinct**, soumis à une nouvelle autorisation du porteur du projet et à une revue de sécurité. P6.5 (Radiza Production) vient ensuite. Rien n'est commencé.

**Ouverture des écritures dans Radiza Essai et recette sur téléphone (26 décembre 2026)**

**Revue de sécurité**, en lecture seule, sur radiza-essai : fonctions, règles RLS, droits des tables, déclencheurs et stockage. Protections du serveur jugées suffisantes pour l'essai ; aucune migration ni modification de RLS. Cette conclusion ne vaut pas pour la production, qui aura sa propre vérification en P6.5.

**Changement**, autorisé puis commité par le porteur du projet (`e8df6ed`, huit fichiers de `mobile/`) :

* `writeGate.ts` : `WRITE_POLICY_BY_APP.essai` vaut `RECETTE_ESSAI_WRITE_POLICY` (politique de la recette Expo Go, § 29.10) ; `production` reste `G2_WRITE_POLICY`. G3-1 reste non branchée ;
* `appVariants.ts` : numéro Android 3 pour l'essai ;
* `eas.json` : APK d'essai limité aux processeurs `arm64-v8a` et `armeabi-v7a` ;
* cinq fichiers de tests adaptés. Un nouveau test envoie la même demande depuis les deux applications : transmise dans Radiza Essai, refusée avant tout envoi dans Radiza. Mobile 451/451, TypeScript 0.

| | Troisième APK |
| :--- | :--- |
| Version | **0.2.0 (3)** |
| Commit | `e8df6ed` |
| Fabrication EAS | `08a762aa-ebea-4efb-a2cc-79771d7c8370`, terminée en 10 minutes |
| Taille | 64 417 118 octets, contre 129 781 278 pour 0.2.0 (2) |
| SHA-256 | `b22587cfef72d4eaf8eb4be1bf3fc5abca1535dee44b5b63a4be7549bff12615` |
| Contrôle | aucun écart ; même clé de signature ; aucune valeur de production, aucun secret |
| Installation | mise à jour par-dessus 0.2.0 (2), TECNO SPARK 20 Pro+ |

**Recette**, gestes du porteur du projet, contrôlés par l'agent en lecture seule dans la base d'essai et ses journaux (heures UTC du 26 décembre) :

| Écriture | Preuve | Résultat |
| :--- | :--- | :--- |
| Demande générale (Banane) | créée 01:53:48 à 3 t, modifiée à 4 t, annulée 01:55:36 ; société notifiée | Conforme |
| Commande gardée | `CMD-20261226-71E3E2AE`, 01:56:41, 1 t, 100 USD, réservation active ; société notifiée | Conforme |
| Commande annulée par le revendeur | `CMD-20261226-8A244B40`, 01:57:15, annulée 01:57:23, réservation libérée | Conforme |
| Suivi par la société | confirmée 02:03:56, en préparation 02:04:01, prête 02:04:08 | Conforme |
| Livraison par QR code | QR code lu du premier coup ; livrée 02:05:26, une seule fois ; revendeur notifié ; seconde livraison non proposée | Conforme |
| Photos de produits | Banane 02:08:43 (appareil photo), Carotte 02:10:28 (galerie), dans le dossier de la société | Conforme |
| Mot de passe oublié | un envoi accepté, 02:11:19 ; e-mail reçu ; lien non ouvert | Conforme |
| Profil de la société | présentation modifiée 02:15:21 | Conforme, au second passage |

* **Profil de la société** : au premier passage, le geste avait été déclaré conforme, mais le serveur n'avait reçu aucune demande. Il a été refait et retrouvé en base. Règle retenue : un geste n'est noté conforme qu'après contrôle dans la base ou les journaux.
* **Données d'essai** : elles sont gardées comme traces. Le texte d'essai de la présentation (4 caractères) reste à effacer par le porteur du projet.

**Points de P6.4 levés** : écritures acceptées ; lecture d'un vrai QR code ; « Mot de passe oublié », qui fonctionne dans l'APK ; APK allégé ; base d'essai relue le 26 décembre à 01:44 UTC, sans aucun changement depuis le 20 décembre dans les tables contrôlées : les refus de P6.4 n'y avaient rien écrit.

**Non testés dans cet APK**

* Propositions, campagnes, productions, changement de mot de passe, suppression de compte, création de compte : prouvés sur Expo Go les 19 et 20 décembre (§ 29.10), pas dans l'APK.
* Renvoi réussi de l'e-mail de confirmation, fin d'inscription dans l'application (M-R1) et modification du profil du revendeur : jamais prouvés sur un téléphone.
* Ouverture d'un lien d'e-mail sur le téléphone : attend le site HTTPS de l'essai.
* Coupure de réseau, mode sombre, autres téléphones, « Fermer toutes les sessions ».

**Constats, sans correction faite**

| Constat | Échéance |
| :--- | :--- |
| La société n'est pas notifiée quand un revendeur annule sa commande (inscription au journal d'audit seulement) ; aucune règle métier trouvée à ce sujet | décision du porteur du projet |
| Règle de modification de `public-assets` (030) : l'auteur d'un fichier pourrait le déplacer hors du dossier de sa société ; l'application ne le permet pas | avant l'ouverture au public |
| Coupure de réseau pendant une commande : l'application invite à réessayer alors que la commande a pu passer ; vérifier la liste avant de recommencer | à étudier avant l'ouverture au public |
| Livraison : le scan n'est pas exigé par le serveur, le numéro de commande étant aussi accepté | pour information |
| Commentaire de `bootstrap.ts` encore rédigé pour la consultation seule, sans effet | prochain changement de code mobile |

Restent ouvertes les réserves de P6.4 sur les e-mails classés en spam, le site HTTPS de l'essai, la seconde copie de la clé, les codes de secours du compte Expo et la vérification des développeurs Android.

**État** : écritures ouvertes dans Radiza Essai, vers radiza-essai seulement ; Radiza (production) en G2 ; aucun APK et aucune clé de production ; aucun changement Supabase ou Vercel ; rien sur Google Play.

**Suite proposée, non autorisée à ce jour** : P6.5, premier APK Radiza (production), d'abord en consultation seulement. L'ouverture des écritures en production demandera une politique propre à la production, la porte G3, une vérification du serveur et une autorisation distincte.

#### P6.5 Radiza (production) : premier APK, en consultation (2026-12-26 et 2026-12-27, étape terminée avec réserves)

**Périmètre** : fabriquer, contrôler et installer Radiza (production) **en consultation seulement**. L'ouverture des écritures en production n'en fait pas partie.

**Changements de code**, autorisés puis commités par le porteur du projet (`a831c92`, trois fichiers de `mobile/`) :

* `eas.json` : profil `production` limité aux processeurs `arm64-v8a` et `armeabi-v7a`, comme l'essai ;
* `bootstrap.ts` : commentaire périmé corrigé, sans effet sur l'application (constat de P6.4 levé) ;
* `variantes-identite.test.mjs` : contrôle des processeurs étendu au profil de production. Mobile 451/451, TypeScript 0.

| | Premier APK Radiza (production) |
| :--- | :--- |
| Application | Radiza, `cd.synapta.radiza` |
| Version | **0.2.0 (1)** |
| Commit | `a831c92` |
| Fabrication EAS | `28d85c12-a5a9-4089-9a5f-8497170a1a9b`, terminée en 10 minutes |
| Taille | 64 433 014 octets |
| SHA-256 | `755bfe09eb3e2cc1da59c8349ac08caf0920065041fc28e5e1025c85aebc0db2` |
| Contrôle | aucun écart : identité, signature, processeurs, décision de connexion, aucun secret |
| Écritures | G2 ; 36 types d'écriture sur 36 refusés dans une simulation avec l'identité de l'APK, aucune requête émise |

* **Adresse de l'essai** : présente dans l'APK, car le code commun la cite pour la refuser. La clé de l'essai est absente.
* **Clé de signature** : créée par Expo le 2026-12-26, propre à Radiza et différente de celle de l'essai. Deux copies chiffrées : volume BitLocker du poste, relue et conforme à l'APK ; fichier chiffré entier recopié sur la carte mémoire, dossier du 2026-12-26, empreintes SHA-256 identiques. La copie du 2026-12-25 est conservée ; elle ne contient que la clé de l'essai.

**Recette**, sur un TECNO SPARK 20 Pro+. L'agent a lu les journaux de production sur autorisation du porteur du projet, en lecture seule, sans adresse IP, e-mail ni identité. Deux lectures qui se suivent, le 27 décembre : du 26 décembre 02:30 au 27 décembre 09:20 UTC, 173 requêtes, toutes attribuables à l'application Android ou à ses images.

| Point | Déclaré par le porteur du projet | Dans les journaux |
| :--- | :--- | :--- |
| Nouvelle installation à côté de Radiza Essai, icône, écran de démarrage, absence de mention « ESSAI », version | conforme | sans objet |
| Connexion | conforme | un compte Revendeur (26 décembre, 02:49:27), puis un compte Société (02:57:30 et 27 décembre, 00:31:29), puis de nouveau le Revendeur (27 décembre, 01:27:16) |
| Session conservée | conforme | Société : trois reprises de session sans mot de passe, 07:23, 12:43 et 00:30 |
| Consultation, Société | conforme | données du tableau de bord, des productions, des campagnes, des commandes, des produits de la société, du profil et des notifications lues, sans erreur |
| Consultation, Revendeur | conforme au premier passage ; affichage du second passage non décrit | premier passage : données de l'accueil, des campagnes, des productions et des commandes lues, sans erreur. Second passage, le 27 décembre : notifications (01:27:30), liste des demandes (01:29:22) et une fiche de demande (01:29:29) lues, sans erreur |
| Deux modifications refusées : « Tout marquer comme lu » et « Mot de passe oublié » | conforme | aucune des deux n'est arrivée au serveur, ce qui est attendu : l'application refuse avant l'envoi |
| Radiza Essai inchangée | conforme | non recherché |

**Aucune écriture reçue de l'application** : aucune requête `PATCH`, `PUT` ou `DELETE` ; les seules requêtes `POST` sont la connexion, la déconnexion de l'appareil et une fonction de lecture (`get_campaigns_available_quantity`). Aucune demande de récupération de mot de passe. Sur la même période, les journaux de la base ne contiennent aucune erreur.

Trois connexions ont été refusées par le serveur (code 400) avant de réussir. Une erreur de saisie est probable, mais la cause n'est pas démontrée. Aucune autre requête n'a échoué.

**Non prouvés avec cet APK**

* Revendeur : profil détaillé, sans trace dans les journaux. Pour les Demandes et les Notifications, le serveur a bien envoyé les données, mais leur affichage n'a pas été décrit par le porteur du projet. Ces trois écrans ont été validés en consultation dans Radiza Essai 0.2.0 (2).
* Société : « Demandes du marché », sans trace propre dans les journaux.
* Refus des modifications : vu sur le téléphone par le porteur du projet ; un refus ne laisse par nature aucune trace au serveur.
* Coupure de réseau, mode sombre, autres téléphones, « Fermer toutes les sessions ».

**Limite de cette vérification** : les journaux prouvent les échanges avec le serveur, pas ce qui s'affiche à l'écran. Les journaux d'authentification détaillés n'ont pas été ouverts, car ils contiennent des identités.

**Réserves**

| Réserve | Échéance |
| :--- | :--- |
| Copie de secours des clés de signature jamais ouverte | **levée le 2026-12-27** : copie du 2026-12-26 ouverte depuis la carte mémoire, en lecture seule ; les deux clés s'ouvrent, correspondent aux certificats des APK et peuvent signer ; empreinte de la copie inchangée après fermeture |
| La seconde copie reste dans le lecteur du poste : elle ne protège ni du vol ni d'un sinistre. Une troisième copie, rangée ailleurs, est recommandée pour la clé de production | P6.6 |
| Rangement des codes de secours du compte Expo non confirmé | P6.6 |
| E-mails classés en spam (P5.3). L'e-mail « Mot de passe oublié » envoyé par l'essai le 2026-12-26 est lui aussi arrivé en spam, alors que son lien n'est pas en `vercel.app` : ce domaine n'est donc pas nécessaire au classement. Cause toujours non démontrée | avant l'ouverture au public |
| Constats de P6.4 sur la règle de modification de `public-assets` et la reprise d'une commande après une coupure de réseau | avant l'ouverture au public |
| Vérification des développeurs Android | avant une diffusion large |

**État** : Radiza (production) installée, en consultation seule (G2) ; Radiza Essai 0.2.0 (3) inchangée ; aucun changement Supabase ou Vercel ; rien sur Google Play.

**Suite** : P6.6, clôture de P6. L'ouverture d'une copie des clés est faite, sur autorisation. Restent la troisième copie de la clé de production et la procédure de maintenance, soumises à autorisation. L'ouverture des écritures en production reste une étape distincte : politique propre à la production, porte G3, vérification du serveur de production et autorisation du porteur du projet.

#### P6.6 Clôture de P6 (ouvert le 2026-12-27, en attente de validation)

| Opération | État |
| :--- | :--- |
| Ouverture d'une copie de secours des clés | faite le 2026-12-27, en lecture seule, sur autorisation ; les deux clés s'ouvrent, correspondent aux APK et peuvent signer ; copie inchangée |
| Procédure de maintenance | écrite le 2026-12-27 : `docs/mobile-android-maintenance.md` ; à valider par le porteur du projet |
| Troisième copie des clés, hors de l'ordinateur | **à faire**, soumise à autorisation |

La procédure couvre les accès, la séparation des deux applications, la fabrication, les contrôles, les clés, les sauvegardes, les versions, les erreurs connues et la reprise après une panne. Aucun code, aucune configuration, aucune sauvegarde et aucun service n'a été modifié pour l'écrire.

**Constats faits en l'écrivant**

* Le dernier commit local, `f153a3b`, est aussi sur GitHub, branche `preparation/deploiement-v1` : le code mobile survivrait à une panne de l'ordinateur.
* Les clés sont aussi conservées par Expo, qui les a utilisées pour la dernière fois le 2026-12-26. Après une panne, fabriquer depuis le compte Expo suppose qu'elles y soient toujours ; leur certificat doit être vérifié avant toute fabrication.
* Expiration des APK chez Expo, d'après les réponses d'EAS du 2026-12-26 : le 2027-01-09 à 01:32 UTC pour l'essai 0.2.0 (3) et à 02:27 UTC pour la production 0.2.0 (1). Aucune durée générale n'en est déduite. Ensuite, leurs seuls exemplaires connus seront sur `D:`, en plus des applications installées.
* Les scripts de contrôle ne sont que sur `D:` ; la procédure donne les commandes manuelles équivalentes pour l'identité et la signature.
* En mode non interactif, EAS crée une nouvelle clé sans poser de question s'il n'en trouve aucune : la procédure impose de vérifier la clé avant.

**Jamais essayés** : remise d'une clé chez Expo, fabrication depuis un autre ordinateur, ouverture du fichier chiffré sur un autre ordinateur, récupération du compte Expo avec un code de secours.

**Corrections demandées par le porteur du projet après relecture, faites le 2026-12-27** : clés chez Expo à vérifier avant toute fabrication ; mention « jamais testé » maintenue pour le compte et les clés ; commande de vérification de la clé d'essai ajoutée ; fichier ouvert à identifier avant tout démontage, `I:` restant en place ; dates d'expiration réelles. À confirmer par le porteur du projet : rangement des codes de secours Expo et du mot de passe BitLocker.

### 30.12 Modernisation de Radiza Mobile, hors P0 à P8 (2026-12-27, ADR-110)

Demande du porteur du projet du 2026-12-27, sur Radiza Essai seulement. La production n'est pas touchée. Détail : guide mobile § 7.20.

| Partie | État |
| :--- | :--- |
| Interface, tableaux de bord, profils et photos, saisie, filtres, fiches | codé et testé sur l'ordinateur ; **essayé sur Expo Go par le porteur du projet**, résultat général convenable ; ajustements au § 30.13 |
| Refus d'une proposition | codé ; règle corrigée au § 30.14 ; migration 054 appliquée sur l'essai seulement, le 2026-12-27 |
| Notifications du téléphone | codées ; migration 055 essayée sur une base locale, **non appliquée** ; fonction `push-notifications` **non déployée** |
| Radiza Essai 0.3.0 (4) | configuration prête ; APK **non fabriqué** |

**Autorisations et actions attendues du porteur du projet**

1. Essayer les écrans sur Expo Go : fait le 2026-12-27.
2. Autoriser la 054 sur radiza-essai : fait le 2026-12-27. Essayer le refus (§ 30.14).
3. Autoriser la 055 et la fonction du serveur sur radiza-essai ; créer Firebase et déposer les deux fichiers chez Expo ; poser le secret partagé (`docs/mobile-notifications-android.md`, § 4).
4. Choisir le son : après la fabrication, sur le téléphone (§ 30.13).
5. Commiter, puis autoriser la fabrication de Radiza Essai 0.3.0 (4).

**Décisions ouvertes** : bouton « Refuser » sur le Web (écrit, § 30.14 ; à publier avant la 054 en production) ; notifications qui n'existent pas aujourd'hui (annulation d'une commande, préparation et autres changements de statut, demande déclinée par une société).

**Préalables lus sur radiza-essai le 2026-12-27, en lecture seule** : historique 54, `pg_net` disponible et non installée, `pg_cron` et Vault présents, aucune fonction Edge, une proposition en attente utilisable pour l'essai du refus.

### 30.13 Ajustements après l'essai sur Expo Go (2026-12-27, ADR-111)

Demande du porteur du projet du 2026-12-27, après ses essais sur Expo Go. Radiza Essai seulement ; code local, non commité.

| Demande | Réalisé | Reste |
| :--- | :--- | :--- |
| Accueil Revendeur | raccourcis retirés, nombre retiré de la cloche ; puis bloc « À suivre » retiré, à la demande du porteur du projet après son essai sur Expo Go ; le reste inchangé | à revoir sur Expo Go |
| Pastille sur « Commandes » | nombre de commandes qui ont changé, d'après les statuts et les notifications enregistrés ; repère « Nouveau » dans la liste | à essayer sur Expo Go avec les deux comptes d'essai |
| Son des notifications | trois sons et une carte « Essai du son » prêts pour l'APK ; **aucun son choisi** | recette sur téléphone, avec l'APK (`docs/mobile-notifications-android.md`, § 8) |

**Lecture seule de radiza-essai le 2026-12-27**, avec les droits du seul revendeur d'essai qui a des commandes : ses 5 commandes, aucune d'un autre compte, 3 notifications de commande non lues (deux livraisons, une date d'arrivée modifiée) sur trois commandes. Pastille attendue à la première ouverture : 3, si elles n'ont pas été lues entre-temps.

**Ordre conseillé, chaque étape sur accord du porteur du projet**

1. Essai des ajustements sur Expo Go, puis commit par le porteur du projet.
2. Migration 054 corrigée (§ 30.14) sur radiza-essai : faite le 2026-12-27 ; essai du refus et d'une nouvelle proposition sur Expo Go.
3. Firebase et ses deux fichiers chez Expo ; puis migration 055, fonction du serveur et secret.
4. Un seul APK, Radiza Essai 0.3.0 (4), pour deux recettes : le son et les notifications. Fabriqué sans Firebase, il ne permettrait que la recette du son.
5. Choix du son, d'après la recette.

**Décision ouverte ajoutée** : créer de vraies notifications pour la confirmation, la préparation, la mise à disposition et l'annulation d'une commande. Il faudrait une migration. Elles préviendraient le téléphone, application fermée ; la pastille ne le fait pas.

### 30.14 Migration 054 corrigée : propositions successives (2026-12-27, ADR-112)

Demande du porteur du projet du 2026-12-27 : une société peut proposer de nouveau pour la même demande après un refus, et aucun refus n'est écrasé. Préparée d'abord sans rien appliquer ; **appliquée ensuite sur radiza-essai seulement**, voir la fin de ce paragraphe. Code local non commité.

| Règle demandée | Réponse préparée | Contrôle |
| :--- | :--- | :--- |
| Accepter ou refuser | deux boutons, Web et mobile ; refus par une fonction du serveur | essais 054, tests Web et mobile |
| Société prévenue, motif et date lisibles | notification au créateur et aux membres ; fiche de la demande | essais 054 |
| Refus conservé, jamais écrasé | une ligne par proposition ; ligne terminée figée | ligne entière comparée avant et après |
| Nouvelle proposition après un refus | nouvelle ligne, une seule en attente à la fois | essais 054, actions simultanées |
| Accès et modifications interdits | politiques RLS inchangées ; garde du serveur | autre société, autre revendeur, administration, visiteur |

**État de radiza-essai avant la migration, lu le 2026-12-27 en lecture seule** : deux propositions (une commandée, une en attente), aucun doublon, ancienne contrainte présente, fonction de refus absente. La 054 peut s'y appliquer telle quelle.

**Ordre conseillé, chaque étape sur accord du porteur du projet**

1. Commit par le porteur du projet.
2. Migration 054 sur radiza-essai : **faite le 2026-12-27**.
3. Essai sur Expo Go avec les deux comptes d'essai :
   - revendeur : refuser la proposition en attente, avec un motif ;
   - société : lire la notification, le motif et la date, puis envoyer une nouvelle proposition ;
   - revendeur : la refuser sans motif ;
   - société : proposer une troisième fois ;
   - revendeur : accepter la troisième. Les deux refus doivent rester visibles des deux côtés.
4. Suite du § 30.13 : Firebase, migration 055, APK.
5. Production, plus tard : ce Web en ligne **d'abord**, la 054 ensuite, jamais l'inverse.

**Pendant l'étape 3**, l'APK Radiza Essai 0.2.0 (3) ne peut plus proposer ni décliner : l'essai se fait avec Expo Go. Commander et livrer ne changent pas.

**Banc local** : `D:\radiza-mission-mobile-054-055\banc.ps1` (essais, régressions, retour arrière) et `banc-concurrence.ps1` (deux sessions au même instant) ; résultats dans `sorties`.

**Exécution sur radiza-essai (2026-12-27)**

Accord du porteur du projet : « J'autorise la migration 054 sur Radiza Essai uniquement ». Appliquée par `execute_sql`, en un seul bloc avec sa ligne d'historique ; l'en-tête de commentaires du fichier n'a pas été envoyé. Fichier : sha256 `b67d5607…`.

| Contrôle | Résultat |
| :--- | :--- |
| Historique | 54 lignes avant, 55 après ; dernière ligne : 054 |
| Fonctions | identiques au fichier : `refuse_demand_response` `2ea7921d…`, `guard_demand_response_write` `d2db47f6…` |
| Unicité | ancienne contrainte retirée ; `uq_demand_responses_current` présent et valide |
| Politiques RLS et droits de la table | identiques à avant |
| Données | deux propositions, empreinte identique à avant ; aucune date ni aucun motif de refus |
| Visiteur | lecture vide ; appel du refus : « permission denied » |
| Lecture avec les droits des comptes d'essai | auteur de la demande : 2 ; société qui a proposé : 2 ; autre revendeur : 0 ; autre société : 0 |
| Conseiller de sécurité | une ligne de plus, voulue : `refuse_demand_response` appelable par un compte connecté |

**Prêt pour l'étape 3** : une proposition en attente (maïs, 2 tonnes à 10 USD la tonne), demande toujours active, production compatible, 92 tonnes disponibles.

**Production** : aucune opération.
