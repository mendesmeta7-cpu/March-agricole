# ÉTAT DU DÉVELOPPEMENT ET FEUILLE DE ROUTE V1 (docs/development-status.md)
*Memory Bank — Plateforme Agricole V1 Expérimentale*
*Dernière mise à jour : 2026-12-14 (ADR-102 (suite) : option A, CHARIS MINISTRIES en pause, `radiza-essai` créé et conservé pour les développements futurs, 44 migrations appliquées sur l'essai seulement, empreinte identique à la production hors écarts connus, Web local et Expo Go branchés sur l'essai, contrôles G3-1 39 / 39 sur l'essai sans donnée résiduelle, Security Advisor de la production relu en lecture seule (1 / 41 / 1, inchangé) ; G3-1 non activée. Auparavant, ADR-102 : lot E validé, puis fusionné et déployé par le porteur du projet (`10b112f`), contrôles en ligne conformes ; G3-1 préparée sans activation : politique G3-1 préparée et non branchée, mobile 367 / 367, batterie SQL G3-1 39 / 39 au banc, banc sur copie restaurée préparé, 15 scénarios Expo Go, environnement d'essai étudié (aucune place gratuite libre : option A, pause de l'autre projet, ou B, organisation Pro dédiée) ; verrou mobile toujours en G2. Auparavant, ADR-101 : lot E réalisé en local : chemins directs des demandes retirés du Web, commentaires corrigés, signatures vérifiées contre la production (aucun écart), `security-rules.md` et audit à jour, Web 203 / 203, mobile 360 / 360 ; plan d'exécution de G3 ; verrou mobile inchangé. Auparavant, ADR-100 : lot D exécuté ; W2 vérifiée (aucune écriture directe, cache de l'API rechargé) ; **MP-3b appliquée en production**, écriture directe des demandes fermée, historique 44 = 44 fichiers ; toutes les migrations de G3 appliquées, recette de W2 au premier usage réel. Auparavant, ADR-099 : lot C exécuté ; nouvelle sauvegarde `2026-12-14_022501Z` faite par l'agent ; **MP-3a et MP-4 appliquées en production**, contrôlées et inscrites, historique 43 = 43 fichiers ; Security Advisor 1 / 41 / 1, comme prévu ; lot D (observation de W2, puis MP-3b) non autorisé. Auparavant, ADR-098 : D-P3-4 rendue, V2 ; sauvegarde du jour `2026-12-14_014651Z` faite par l'agent ; **MP-2 et MP-5 appliquées en production**, MP-5 sous sa forme sans DROP, contrôlées et inscrites, historique 41 = 41 fichiers ; inventaire corrigé relu, 5 / 5 / 6 ; correction V2 appliquée sur autorisation, 0 copie restante, lot B terminé ; lots C et D vérifiés au banc sur l'image de la production, 0 anomalie) ; 2026-12-13 (ADR-096 : **038 appliquée en production** et contrôlée, S-09 et S-10 fermés, historique 38 = 38 fichiers, exception à D-01 ; banc complet de la phase 3 conforme ; **validation fonctionnelle de la 038** par le porteur du projet (3 contrôles Web conformes) ; suite de la phase 3 en quatre grands lots A à D, dépendances vérifiées ; **lot A (MP-6) préparé et vérifié** au banc v2 (forme ALTER équivalente, test d'accès, scripts d'historique des six migrations restantes) ; ADR-097 : sauvegarde du jour `2026-12-13_024406Z` faite par l'agent à la demande du porteur du projet (A1 à A4 conformes, configuration remplie et scellée, A3 code 0), **MP-6 appliquée en production** à 02:49:54 UTC et contrôlée, **S-12 fermé**, historique 39 = 39 fichiers, D-P3-5 rendue (option 2), **lot A terminé** ; lot B : **inventaire des coordonnées lu en production** en lecture seule (6 sociétés, toutes avec au moins une copie), défaut de l'inventaire corrigé en local et prouvé au banc v3 (29/29), V2 recommandée, MP-2, MP-5 et correction en attente d'autorisation ; puis 2026-12-12, ADR-095 : séance d'essai mobile faite, journaux Supabase analysés sans anomalie bloquante, **G2 validée** (état 3 sur 3), exécution de la phase 3 commencée en local ; ADR-094 : **W1 publiée** par le porteur du projet, fusion `6b7988e`, déploiement « Current » confirmé, contrôle après W1 conforme, `c0b4889` déjà fusionné le 2026-11-20 et point de retour arrière probable `0bff73a` ; recette Web validée par le porteur du projet, profil et adresse publique en réserve ; **G2 autorisée** pour une première connexion mobile en consultation : lot G2 réalisé (verrou des écritures, D-21 validée, audit du schéma), `mobile/.env.local` créé et vérifié ; **G2 en attente des essais réels, non validée**) — 2026-12-11 (séance 3, étapes locales ; ADR-092 : S-06 et lots de W1 en option A, A-1 et A-2 corrigées en local ; nouveau build `rU95gk-jKMsPeJW1U0T0_` réussi et essai ciblé conforme) — build de W1 réussi le 2026-12-10 (`BUILD_ID` `btEoN_iZQ8AjrfcT_nfiK`) ; sauvegarde après la 035 `2026-12-11_114757Z` vérifiée, scellée et copiée sur D: ; essai local, diagnostic S-06 et inventaire de W1 établis ; rien de publié ; 2026-12-10 (G1 et D-08) — **G1 franchie** sur validation écrite du porteur du projet ; contenu de W1 accepté (D-08) ; séance 3 ouverte pour ses étapes locales (copie, tests, build), publication par le porteur du projet (ADR-091) ; 2026-12-10 (séance 2) — C1-A, C1-B, 034, 037 et 035 appliquées en production, contrôlées et inscrites : historique de 37 lignes pour 37 fichiers ; exécution par `execute_sql`, sauf la 037 et le test d'accès de la 035 (SQL Editor, porteur du projet) ; C2 du 2026-12-10 **ni conforme ni validé** (exception) ; copie du conteneur sur D: identique ; G1 proposée, non déclarée ; séance 3 (W1) préparée, non commencée (ADR-090) ; 2026-12-07 (séance 1 et G0) — séance 1 exécutée et validée, **G0 franchie** avec les réserves E-01 à E-03 (ADR-088, ADR-089) ; 2026-12-03 (B3, mission 0-II) — B3 exécuté hors connexion : copie restaurée identique au relevé de la production (code 0 ; structure, 62 tables et 771 lignes). Résultat **validé par le porteur du projet** : critères 2 et 3 de R1 validés, soit **quatre critères sur cinq remplis** ; le critère 5, destruction de la copie, est reporté. B4 non lancé ; `S:\r1`, `S:\r2`, `S:` et R: conservés. Prochaines étapes : lot 0.2c et procédure du second support ; 2026-12-03 (lot 0.2b, mission 0-II) — Relevé de la production réalisé en lecture seule avec C1, sur autorisation explicite : `R:\sauvegardes-radiza\releves\2026-12-03_094708Z`, complet et scellé. C2 a signalé 5 écarts de la plateforme Supabase, antérieurs à la sauvegarde, que le porteur du projet a classés comme connus (`ecarts-connus.json` complété, kit rescellé `a135d538…0575`). B3 préparé, **non exécuté**, en attente de validation séparée ; 2026-12-03 (préparation du lot 0.2b) — Mission 0-I **validée par le porteur du projet** (lots A1 à A5 réalisés et validés). Kit C vérifié en entier et corrigé : aucun message `pg_cron` relevé. Relevé C1 **non lancé**, en attente de la réévaluation du poste et d'une autorisation explicite ; 2026-12-03 (lot 0.1c, mission 0-II) — Restauration locale R1 de la sauvegarde `2026-12-02_225833Z` réalisée avec le kit B et **validée par le porteur du projet** : 62 tables et 771 lignes identiques à l'archive, 16 contrôles structurels conformes, aucune erreur de restauration, sauvegarde et Supabase inchangés ; critères 2 et 3 de R1 encore à vérifier par le relevé de la production (lot 0.2b, kit C) puis B3 ; prochaine étape : préparation du lot 0.2b ; 2026-12-03 (lot 0.1b) — Sauvegarde complète du projet Supabase réalisée avec le kit A : A1 à A5 terminés (A5 : copie du conteneur chiffré vérifiée sur D:, transfert vers le téléphone Android du porteur du projet à effectuer ultérieurement par ses soins) ; restauration non prouvée ; prochaine étape : mission 0-II ; 2026-12-01 (mission 0-I, ADR-085) — Kits de sauvegarde, de restauration locale, de relevé et de revue préparés dans `D:\radiza-kits-supabase\` (hors dépôt), 156 essais locaux sur 156, rien d'exécuté sur Supabase, en attente de validation ; projet Supabase actuel conservé pour les développements et les essais sur décision du porteur du projet ; trois observations de sécurité nouvelles (OBS-1 à OBS-3), non corrigées ; prochaine étape : sauvegarde par le porteur du projet (lot 0.1b) ; 2026-11-30 (révision de la feuille de route Supabase, puis mission complémentaire du même jour) — Feuille de route d'intégration Supabase révisée et consolidée par une mission documentaire : rapprochement C1 placé avant la 034, sauvegarde distinguée de la preuve de restauration, portes G0 à G5, ordre de déploiement sans rupture, fiches MP-1 à MP-7 complètes, 28 décisions attendues, 21 à 26 missions ; complétée le même jour sur quatre points (fuseau de référence de la date de livraison estimée, à décider en D-12 ; périmètre et protection de la restauration locale R1 ; scénarios W2 et MP-1 ; fin de l'environnement d'essai unique dès les premières données réelles) ; en attente de validation ; prochaine mission recommandée : kits de sauvegarde, de restauration et de relevé, sans accès à la production ; aucune modification du code ni de Supabase ; 2026-11-29 (audit d'intégration Supabase, ADR-084) — Audit en lecture seule du Web, du mobile et des migrations : 15 constats de sécurité, dont un nouveau de gravité élevée (écritures directes sur `demands`), feuille de route en 9 phases et 34 lots, première mission recommandée : sauvegarde complète et relevé de l'état réel ; aucune modification du code ni de Supabase ; 2026-11-29 (mission A5) — Arbitrages A5 appliqués au Web et au mobile : type de revendeur choisi explicitement, aucun pays ni province présélectionné, demande sur production refusée si le pays de la société manque ; tests Web 172/172, mobiles 228/228, TypeScript Web et mobile 0 erreur ; en attente de validation ; migration retirant le repli « wholesaler » de la base proposée, non exécutée ; 2026-11-29 (clôture) — Mission corrective : essais physiques réussis sur le Web (comptes de test) et sur Expo Go, fonctionnement confirmé par le porteur du projet ; TypeScript Web complet 0 erreur ; A1 conservée au plan d'intégration (guide mobile §4.1), migration non exécutée ; arbitrages A5 en attente ; 2026-11-29 — Mission corrective transversale Web + Mobile (ADR-083) : anomalies A1 à A5 et B1 à B5 des lots M6.1 à M6.3 corrigées dans le code local, sans migration ni changement de Supabase (date de livraison estimée retirée du Web, migration proposée), tests Web 156/156, tests mobiles 218/218, TypeScript sans erreur, en attente de validation et d'essais ; 2026-11-28 — Lot M6.1 de Radiza Mobile essayé sur Expo Go par le porteur du projet (« Tous les parcours essayés fonctionnent correctement ») ; lots M6.2 (catalogue produits et productions) et M6.3 (campagnes) réalisés ensemble sans connexion, aperçu de démonstration complété, en attente de validation (ADR-082) ; 2026-11-27 — Lot M4 de Radiza Mobile validé techniquement ; lot M5 (Revendeur, priorité 2) réalisé (ADR-080) et essayé sur Expo Go par le porteur du projet (« tout fonctionne ») ; lot M6.1 (Société : demandes du marché, notifications, profil) réalisé sans connexion, aperçu de démonstration étendu à l'espace Société, en attente de validation (ADR-081) ; 2026-11-26 — Lots M3 et M3.1 de Radiza Mobile validés après essais sur téléphone ; lot M4 (Société, priorité 1) réalisé sans connexion, en attente de validation (ADR-079) ; 2026-11-25 — Lot M3 de Radiza Mobile validé après essai sur téléphone, lot M3.1 réalisé (ADR-078) ; 2026-11-24 — Sécurisation de Supabase avant M3 (ADR-076) : vérifications en lecture seule, migrations 029 à 033 constatées appliquées, corrections C1, C2 et C4 préparées et vérifiées localement, rien n'est appliqué en production ; Lots 1 et 2A des corrections UX/UI commités localement (ADR-048, ADR-049) ; Lots 5A, 4A et 2B réalisés localement (ADR-050, ADR-051, ADR-052) ; Lot 2D terminé techniquement et validé le 2026-11-12 (ADR-053), avec réserves ; Lot 2C réalisé localement le 2026-11-12 (ADR-054), validé le 2026-11-14 ; Lot 6A-1 terminé techniquement et validé le 2026-11-14 (ADR-055), local et non commité ; Lot 6A-2 terminé techniquement et vérifié localement le 2026-11-15 (ADR-056), build officiel réussi, contrôles différés du 6A-1 à 5/5, validé le 2026-11-15, local et non commité (ADR-065). Lot 3A (réactivation du socle visuel) terminé techniquement, vérifié localement et validé le 2026-11-16 (ADR-057), local et non commité. Lots 3B (lisibilité, ADR-059) et 3C (valeurs de base et formats, ADR-060) terminés techniquement et vérifiés localement le 2026-11-17, build officiel réussi, validés le 2026-11-17, local et non commité. Lot 5B (formulaires, fenêtres, défilement et page publique des campagnes, ADR-061) terminé techniquement et vérifié localement le 2026-11-19, build officiel réussi, validé le 2026-11-19, local et non commité ; migration de protection des dépôts préparée, non appliquée ni vérifiée en production. Sous-lot P (contrôles photo, ADR-062), Lot 6B (navigation, en-têtes, repères et cibles tactiles, ADR-063) et Lot 7 (profils et vocabulaire des rôles, ADR-064) terminés techniquement et vérifiés localement le 2026-11-19, en attente de validation finale, local et non commité ; écart NAV-06 du 6B, faux zéros des profils et hooks conditionnels corrigés et vérifiés le 2026-11-19 (ADR-066), en attente de validation finale. Statuts des lots antérieurs régularisés le 2026-11-19 (ADR-065), dont les Lots 5A et 2C, validés le 2026-11-14. Radiza Mobile : décisions D-M1 à D-M8 rendues le 2026-11-20 (ADR-067, D-M3 refusée) ; socle Expo SDK 58 réalisé le 2026-11-20 dans `mobile/`, en attente de validation ; 46 de ses fichiers inclus dans le commit `c0b4889` poussé par le porteur du projet, ajouts postérieurs non commités ; build du Web non exécuté pendant cette mission (C: insuffisant), réussi ensuite le 2026-11-20 (voir ci-dessous) ; incident Git du 2026-11-20 : guide mobile §7.2. Build officiel du Web réussi le 2026-11-20 dans une copie vérifiée sur D: (`D:\radiza-build-officiel\Marché agricole`, ADR-066) : 53 routes, 15/15 pages statiques, BUILD_ID présent, aucune erreur ni avertissement ; projet original non modifié par le build, aucun déploiement. Constat du même build : aucun middleware compilé (`middleware.ts` placé hors de `src/`), non corrigé. Finitions UX du 2026-11-20 (ADR-068) : pastilles de navigation sans faux zéro (« Indisponible ») et bouton scanner QR de 48 px (option B), terminées techniquement et vérifiées localement, en attente de validation, local et non commité ; build officiel non relancé, sur consigne. Le même jour, le bouton flottant du scanner est remplacé par un bouton « Scanner » dans la ligne du titre de la page Commandes (ADR-069) : plus aucun élément recouvert, marges NAV-06 inchangées ; vérifié localement, en attente de validation. Toujours le 2026-11-20, ce bouton disparaissant au défilement, une bande « Scanner » fixe ancrée au-dessus de la barre basse prend le relais dès qu'il sort de l'écran (option D1 choisie par le porteur du projet, ADR-070) : atténuée pendant le défilement vers le bas, sans recouvrir aucune commande, marges NAV-06 et zones de sécurité respectées, messages de confirmation relevés au-dessus d'elle ; vérifiée localement, en attente de validation et d'un essai sur téléphone. Toujours le 2026-11-20, accessibilité de cette bande finalisée (ADR-071) : un seul bouton « Scanner » exposé à la fois aux lecteurs d'écran et à la tabulation, jamais masqué sous le focus, et bande placée juste avant la barre basse au clavier ; vérifiée localement (arbre d'accessibilité de Chrome, vraies touches), en attente de validation. Radiza Mobile, 2026-11-23 : socle vérifié dans une copie isolée et validé par le porteur du projet, ordre de développement M1 à M6 validé avec ses conditions (ADR-072, guide mobile §7.3 et §7.4) ; Expo Go 58.0.5 sur le téléphone de test ; lot M1 (accès et onboarding, sans connexion) réalisé le 2026-11-23 (ADR-073), validé le même jour après un essai sur téléphone Android avec Expo Go ; lot M2 (composants communs et langage d'animation) réalisé le 2026-11-23, en attente de validation (ADR-074) ; retours haptiques (`expo-haptics`, autorisé par le porteur du projet) ajoutés le même jour (ADR-075) ; lot M2 validé le 2026-11-24 après un essai sur téléphone Android avec Expo Go ; lot M3 (espace Revendeur, priorité 1, sans connexion, aperçu de démonstration réservé au développement) réalisé le 2026-11-24 (ADR-077), testé sur téléphone Android avec Expo Go et validé par le porteur du projet le 2026-11-25, aperçu conservé à sa demande ; lot M3.1 (tableau de bord enrichi : bannières, catégories, accès aux campagnes ; profil Revendeur) réalisé le 2026-11-25 sans connexion, en attente de validation et d'essai sur téléphone (ADR-078).*


---

## 1. VUE SYNTHÉTIQUE DE L'AVANCEMENT

| Phase | Intitulé du Jalon | Statut | Livrables Principaux |
| :---: | :--- | :---: | :--- |
| **0** | **Initialisation de la Memory Bank** | 🟢 **TERMINÉ** | Cadre documentaire, règles d'or, modèle relationnel, matrice de sécurité, feuille de route. |
| **1** | **Base de Données (Database)** | 🟢 **TERMINÉ** | 9 migrations appliquées, 17 tables, RLS active, RPC de réservation atomique, buckets Storage, suite de 14 tests validée. |
| **2** | **Authentification et Rôles** | 🟢 **TERMINÉ** | Supabase Auth SSR, profils `company` / `reseller` / `admin`, migration 10 (triggers anti-escalade & auto-owner), middleware RBAC, suite de 17 tests validée. |
| **3** | **Interfaces et Espaces Applicatifs** | 🟢 **TERMINÉ** | Layouts responsive, navigation contextuelle, architecture modulaire `/dashboard/company`, `/dashboard/reseller`, `/dashboard/admin`. |
| **4** | **Gestion des Produits** | 🟢 **TERMINÉ** | Distinction `products` vs `company_products`, sélection catalogue, contribution décentralisée, archivage doux (`is_active`). |
| **5** | **Gestion des Productions** | 🟢 **TERMINÉ** | Cycle cultural complet, distinction stricte Produit != Production != Stock != Campagne, liaison obligatoire `company_products`, upload Storage `public-assets/productions`, RLS, page détail. |
| **6** | **Gestion des Demandes** | 🟢 **TERMINÉ** | Expression de besoins revendeurs, décloisonnement territorial, vue d'agrégation `v_market_demands_aggregated`, tableau de bord macro pour producteurs, anonymat RLS. |
| **7** | **Feed Revendeur** | 🟢 **TERMINÉ** | Flux de découverte des productions publiques réelles (`/dashboard/reseller/feed`), photos dominantes, filtres réactifs produit/province, pagination, états vides sans mock data. |
| **8** | **Détail Production & Profil Public** | 🟢 **TERMINÉ** | Page détaillée de production enrichie, profil public d'entreprise agricole, liste des productions actives, badges de confiance. |
| **9** | **Campagnes Commerciales** | 🟢 **TERMINÉ** | Création de campagne adossée à une production, fixation quantité/prix/dates, territoires desservis (`campaign_delivery_zones`), exploration revendeur avec badges d'éligibilité, suite de 7 tests validée. |
| **10** | **Commandes et Réservation de Stock** | 🟢 **TERMINÉ** | Contrôle d'éligibilité territoriale, réservation atomique pessimiste anti-surbooking (`create_order_with_reservation`), snapshot de prix immuable, cycle de statuts, annulation et libération de stock. |
| **11** | **Tests, Sécurité RLS et Recette V1** | 🟢 **TERMINÉ** | Recette globale automatisée (11 scénarios SQL validés), audit sécurité RLS et secrets, build Next.js certifié (30 routes), homologation intégrale de la V1 Expérimentale. |
| **12** | **Stabilisation Post-Validation V1** | 🟢 **TERMINÉ** | Harmonisation multi-tenant Server Actions (`getCompanyIdForUser`), fiabilisation messages d'erreur RPC, tests de non-régression, classification Classe A (Stable). |
| **13** | **Correction Admin, UX & Réactivité** | 🟢 **TERMINÉ** | Espace Admin MVP, skeleton screens pour navigations rapides, suppression lenteurs et fiabilisation auth. |
| **14** | **Catalogue Global, Produits Société & Flux Revendeur** | 🟢 **TERMINÉ** | Découplage strict Catalogue Global (`is_global=TRUE`) / Configurations Société (`company_products`) / Produits Privés (`is_global=FALSE`), indépendance totale des photos officielles et personnalisées, 73 produits semés, compte admin dédié `admin@marcheagricole.cd`, flux direct `/dashboard/reseller` avec pills scrollables, suite de 7 tests SQL validée. |
| **14a** | **Workflow Demandes, Notifications & Campagnes** | 🟢 **TERMINÉ** | Séparation formelle Demandes Générales / Demandes sur Production, propositions fermes & refus société (`demand_responses`), conversion en commande ferme via RPC atomique avec réservation de stock, centre de notifications internes (/notifications), analyse territoriale régionale par production, règle post-récolte stricte pour campagnes, suppression sécurisée des productions, suite de 5 tests SQL d'homologation validée. |
| **16** | **QR Code, Recherche Rapide & Confirmation de Livraison** | 🟢 **TERMINÉ** | Token QR opaque immuable généré par commande (`qr_code_token`), affichage modal QR côté revendeur (`/dashboard/reseller/orders/[id]`), widget de recherche rapide société (scan caméra `html5-qrcode` & saisie n°), contrôle d'accès strict anti-fuite multilocataire, RPC `lookup_order_for_delivery` & `confirm_order_delivery` avec verrouillage pessimiste et règle anti-double livraison, suite de 7 tests SQL validée. |
| **18** | **Stabilisation, Intégrité Historique & Cohérence Workflows** | 🟢 **TERMINÉ** | Snapshots immuables DB (`company_name_snapshot`, `campaign_title_snapshot`, `production_title_snapshot`, `product_name_snapshot`) avec triggers auto et LEFT JOINs anti-disparition, RLS revendeur étendu, blocage de suppression physique avec historique, route `/campaigns/new` opérationnelle (correction 404), bascule dynamique feed revendeur (`CAMPAGNE EN COURS` / `[ 🛒 Commander ]`), notifications d'expression de demandes et correction du broadcast, scan QR multi-format robuste (token, numéro, UUID), suite de tests validée et build 100% propre. |
| **19** | **Isolation des Comptes & Sécurité des Sessions** | 🟢 **TERMINÉ** | Élimination totale du bug de redirection inter-comptes, propagation intégrale des cookies SSR sur les redirections middleware (`redirectWithCookies`), purge atomique des cookies `sb-*` et revalidation au logout, sanitisation hermétique de `getTargetUrl` dans `NotificationsView`, passerelles universelles déterministes `/dashboard` et `/dashboard/notifications`, verrouillage `dynamic = force-dynamic`, suite de 20 tests validée à 100%. |
| **20** | **Évolution des Campagnes : Multi-Villes, Dépôts & Cycle de Vie** | 🟢 **TERMINÉ** | Destinations par ville (`campaign_destinations`), dépôts d'arrivée multiples (`campaign_depots`), report de date d'arrivée (`update_destination_arrival_date`) avec notifications ciblées `DATE_ARRIVEE_MODIFIEE`, fin automatique de campagne (`check_and_close_expired_campaigns`), snapshots d'arrivée/dépôt sur commandes, formulaires dynamiques UI et cards enrichies, suite de 8 tests SQL validée à 100%, build 36/36 routes certifié. |
| **21** | **Éligibilité Régionale Stricte des Commandes Revendeurs** | 🟢 **TERMINÉ** | Source de vérité serveur (`resellers.province_id`), contrôle inviolable dans `create_order_with_reservation`, verrouillage de la destination/dépôt sur le territoire revendeur, bouton conditionnel UI (Commander vs Non disponible dans votre région), notification ciblée régionale, suite de 10 tests SQL validée à 100%, build 36/36 certifié. |
| **22** | **Workflow Demandes, Notifications Ciblées & Consultation Détaillée** | 🟢 **TERMINÉ** | Notification ciblée par produit avec URL directe `/dashboard/company/demands/[id]`, vue détaillée `CompanyDemandDetailView` avec soumission de proposition ferme et consultation multi-propositions, décloisonnement complet de l'analyse territoriale, migration 20. |
| **23** | **Stabilisation RLS & Élimination de Récursion Infinie (42P17)** | 🟢 **TERMINÉ** | Fonctions helper `SECURITY DEFINER` (`can_company_view_demand`, `reseller_has_order_or_demand_on_production`, `reseller_has_order_on_company_product`), restauration intégrale de la visibilité des catalogues société, des productions et du flux revendeur, migration 21 appliquée via Supabase MCP, 0 régression, build 36/36 certifié. |
| **24** | **Audit & Correction Éligibilité Régionale** | 🟢 **TERMINÉ** | Audit complet du circuit d'éligibilité territoriale, diagnostic d'incohérence de données (province_id Haut-Katanga vs city Kinshasa), correction directe en base via Supabase MCP, fix UX bug `ResellerLocationEditModal` (nom province cible affiché), correction 3 erreurs TypeScript préexistantes (`feed.ts` x2 + `OrderFormModal.tsx` x3), TypeScript 0 erreur certifié. |
| **25** | **Isolation Admin, Sécurité des Sessions & Navigation** | 🟢 **TERMINÉ** | Correction critique isolation Admin/Revendeur/Société : layouts et middleware RBAC restreints strictement par rôle (admin redirigé vers `/dashboard/admin` si tentative d'accès aux espaces tiers). Désactivation du Router Cache client (`staleTimes.dynamic=0`) pour éliminer les pages privées servies en stale lors de la navigation arrière/avant. Suppression du lien mort `/dashboard/admin/audits`. TypeScript 0 erreur certifié. |
| **27** | **Saisons Agricoles Sans Année Calendaire** | 🟢 **TERMINÉ** | 4 colonnes `planting/harvest_start/end_month` (SMALLINT) sur `productions`, contraintes CHECK [1-12], migration conservative des données existantes, utilitaire `seasonalMonths.ts`, formulaire avec sélecteurs de mois et aperçu temps réel, affichage saisonnier sur toutes les vues (société + revendeur + public), TypeScript 0 erreur. |
| **26** | **Refonte UI/UX — Cartes de Productions Compactes (Marketplace Feed)** | 🟢 **TERMINÉ** | Transformation des cartes de production en Product Cards compactes style marketplace. Grille responsive `grid-cols-2 / lg:grid-cols-3 / xl:grid-cols-4`. Images `aspect-ratio: 4/3` + `object-fit: cover` (aucune hauteur fixe). Suppression des informations secondaires (localisation, longue description) de la carte. Badges statut compacts avec émojis. Typographies adaptées mobile 2 colonnes. Skeleton aligné sur la nouvelle grille. `prefers-reduced-motion` respecté. TypeScript 0 erreur certifié. |
| **28** | **Fermeture Automatique des Campagnes par Destination/Région** | 🟢 **TERMINÉ** | `order_deadline_date` sur `campaign_destinations`, RPC `create_order_with_reservation` étendue (vérification deadline par destination avant stock), RPC `update_destination_order_deadline` (fermeture + notifications), raison `DESTINATION_DEADLINE_EXPIRED` dans `campaignEligibility.ts`, UI distincte par motif dans feed et detail, TypeScript 0 erreur. |
| **LANDING** | **Refonte Interactive de la Page d'Accueil Publique** | 🟢 **TERMINÉ** | 6 nouveaux composants (`DemandTrendChart`, `DemandGeoChart`, `MarketDistributionChart`, `WorkflowJourney`, `PlatformBenefits`, `ScrollRevealObserver`), SVG natif React (sans dépendance externe), données 100% illustratives clairement labelisées, scroll-reveal CSS + IntersectionObserver, `prefers-reduced-motion` respecté, `page.tsx` restructuré en 11 sections narratives, TypeScript 0 erreur, build ✓ (`/ 14.6 kB`). |
| **HERO-LANG** | **Titre Hero Dynamique Multilingue (Landing)** | 🟢 **TERMINÉ** | Composant `HeroDynamicTitle.tsx` alternant calmement en 6 langues (Français, Anglais, Lingala, Swahili, Kikongo, Tshiluba), vérification linguistique RDC stricte, CLS = 0 avec hauteur réservée, esprit KokonutUI sans dépendance lourde, prefers-reduced-motion respecté, TypeScript 0 erreur. |
| **R1** | **Fondations UI/UX Communes (Design System, Drawers, Modales, Formulaires, Toasts)** | 🟢 **TERMINÉ** | Suite complète de composants UI normalisés (`Button`, `Drawer`/`Sheet`, `Dialog`/`Modal`, `ConfirmDialog`, `FormField`, `Input`, `Textarea`, `Select`, `Switch`, `Checkbox`, `RadioGroup`, `Toast`/`useToast`, `Alert`, `Skeleton` étendu, `Toolbar`, `Tabs`, `Tooltip`, index barrel), 0 dépendance lourde, transitions fluides KokonutUI, TypeScript 0 erreur, build 38/38 routes validé. |
| **R2** | **Navigation + Shell Revendeur** | 🟢 **TERMINÉ** | Shell Revendeur unifié (`ResellerSidebar`, `ResellerHeader`, `ResellerBottomNav`, `ResellerDashboardLayout`), 6 destinations obligatoires strictes, centrage auto mobile, tiroir Drawer R1, 0 donnée fictive, page Flux des Productions intacte, TypeScript 0 erreur, build 38/38 routes certifié. |
| **R3** | **Offres Commerciales Revendeur** | 🟢 **TERMINÉ** | Refonte interface marketplace agricole (`ResellerCampaignsView`, `ResellerCampaignCard`, `ResellerCampaignDetailDrawer`, `ResellerCampaignSkeleton`), tiroir de consultation détaillée, filtres instantanés desktop & drawer mobile, conservation intégrale du circuit de commande (`OrderFormModal`) et des contrôles d'éligibilité, 0 donnée fictive, TypeScript 0 erreur, build 38/38 routes certifié. |
| **R4** | **Mes Demandes d'Achat (Revendeur)** | 🟢 **TERMINÉ** | Refonte interface demandes d'approvisionnement (`ResellerDemandsView`, `ResellerDemandCard`, `ResellerDemandDetailDrawer`, `ResellerDemandSkeleton`), drawer de détail, tiroir de filtres mobile, compteurs réels, annulation sécurisée (`ConfirmDialog`), conservation intégrale des propositions (`DemandResponsesModal`), 0 donnée fictive, TypeScript 0 erreur, build 38/38 routes certifié. |
| **R5** | **Mes Commandes d'Achat (Revendeur)** | 🟢 **TERMINÉ** | Refonte interface commandes (`ResellerOrdersView`, `ResellerOrderCard`, `ResellerOrderDetailDrawer`, `ResellerOrderSkeleton`), stepper visuel de progression (Passée → Confirmée → Préparation → Prête → Livrée), compteurs statistiques réels, recherche multi-critères, filtres desktop + drawer mobile, QR Code modal intégré, copie numéro commande, annulation sécurisée avec libération de stock, conservation intégrale des workflows (QR, livraison, confirmations), 0 donnée fictive, TypeScript 0 erreur, build 38/38 routes certifié. |
| **R6** | **Centre de Notifications Revendeur** | 🟢 **TERMINÉ** | Refonte UI/UX centre de notifications (`ResellerNotificationsView`, `ResellerNotificationSkeleton`), filtres thématiques (Toutes, Non lues, Demandes, Offres, Commandes), groupement chronologique dynamique, actions de lecture atomiques, sanitisation des redirections anti-fuite inter-espaces, TypeScript 0 erreur, build 38/38 certifié. |
| **R7** | **Mon Profil (Revendeur)** | 🟢 **TERMINÉ** | Refonte interface profil façon application professionnelle moderne (Facebook/Twitter style avec cover banner et avatar chevauchant), Cloudinary 100% préservé (upload direct avec face crop, suppression avec confirmation), tiroir d'édition générale (`ResellerEditProfileDrawer`), tiroir d'édition de localisation (`ResellerEditLocationDrawer`) avec règle régionale et confirmation contractuelle, boutons d'actions contextuels, compteurs réels d'activité, déconnexion avec `ConfirmDialog`, 0 donnée fictive, TypeScript 0 erreur, build 38/38 routes certifié. |
| **REV-FINAL** | **Ajustement Navigation Revendeur & Nettoyage** | 🟢 **TERMINÉ** | Suppression des doublons de déconnexion et de nom dans le header Revendeur, conformité stricte 6 entrées, build certifié. |
| **S1** | **Navigation & Shell Espace Société** | 🟢 **TERMINÉ** | Shell Société dédié (`CompanyDashboardLayout`, `CompanySidebar`, `CompanyHeader`, `CompanyBottomNav`), 8 sections officielles, tiroir mobile R1 Drawer + Bottom Sheet "Plus", déconnexion ConfirmDialog, 0 donnée fictive, TypeScript 0 erreur, build ✓ 41/41 routes. |
| **S2** | **Dashboard Société (Refonte UX/UI)** | 🟢 **TERMINÉ** | Refonte complète : requêtes parallèles Promise.all, CompanyDashboardHeader accueil intelligent, CompanyOverviewMetrics KPI hiérarchisés sans texte technique, CompanyDemandGeoChart couleurs dynamiques par rang, CompanyPendingActions cartouche d'alerte & état vide soigné, CompanyRecentActivity avec OrderStatusBadge, loading.tsx squelette complet sur-mesure, 0 donnée fictive, TypeScript 0 erreur, Build ✓ 38/38 routes. |
| **S3** | **Catalogue Produits Société** | 🟢 **TERMINÉ** | `CompanyProductCard`, `AddProductDrawer`, `EditProductDrawer`, `CompanyProductsView` (métriques réelles, recherche, filtres, segmented control), `CompanyProductsSkeleton`, jointures productions (décompte + volume cumulé), 0 donnée fictive, TypeScript 0 erreur, build ✓ 41/41 routes. |
| **RADIZA** | **Intégration Branding Radiza** | 🟢 **TERMINÉ** | Composant centralisé `BrandLogo` (horizontal + compact), SVG intégrés dans `public/brand/`, 11 fichiers frontend mis à jour (sidebars, headers, login, register, landing, metadata, profil public), titres méta mis à jour, aria-labels accessibles, TypeScript 0 erreur, build ✓ 41/41 routes. |
| **S4** | **Productions & Récoltes Société** | 🟢 **TERMINÉ** | Refonte complète UI/UX (`CompanyProductionsView`, `ProductionCard`, `ProductionDrawer`, `ProductionDetailView`, `ProductionStatusBadge`, `CompanyProductionsSkeleton`), 4 métriques réelles, filtres & segmented control, suppression et archivage protégés (`ConfirmDialog`), R1 Drawer, saisons cycliques 1-12 préservées, stockage Supabase Storage `public-assets/productions/` 100% conservé (0 migration Cloudinary), 0 mock data, TypeScript 0 erreur, build ✓ (38/38 routes). |
| **S5** | **Demande du Marché Société** | 🟢 **TERMINÉ** | Refonte complète UI/UX `MarketDemandsAnalysisView` : en-tête héro dégradé, 4 cartes métriques réelles (demandes actives, volume total, provinces en demande, denrées ciblées), cartouche pédagogique métier, onglets (Demandes générales / Analyse territoriale), barre de filtres dépliable avec badge compteur, cartes de demandes avec indicateur de compatibilité productions (`eligible X production(s)`), `ConfirmDialog` R1 pour écartement, `useToast.success/error` R1, tableau agrégé enrichi avec totaux et pied de tableau, squelette de chargement amélioré (`loading.tsx`), 0 mock data, TypeScript 0 erreur, build ✓. |
| **S6** | **Campagnes de Vente Société** | 🟢 **TERMINÉ** | **Volet A — Refonte UI/UX** : héro immersif dégradé `forest-900 → earth-900`, 4 métriques réelles basées sur `effectiveStatus`, onglets de statut avec compteurs dynamiques, `CompanyCampaignDetailDrawer` (Drawer R1 xl avec stock, barre de progression, destinations par état, actions ConfirmDialog), `CompanyCampaignCard` refonte (bande colorée, barre réservation, pills destinations active/expirée, alerte auto-expiration). **Volet B — Correction bug expiration** : `getEffectiveCampaignStatus()` calcul dynamique (toutes destinations expirées → `completed`), `getCampaignDestinationsSummary()` résumé destinations par état, cohérence totale Société/Revendeur, 0 modification DB, commandes historiques intactes. TypeScript 0 erreur, build ✓. |
| **S7** | **Commandes Reçues Société** | 🟢 **TERMINÉ** | Refonte complète UI/UX (`CompanyOrdersView`, `CompanyOrderCard`, `CompanyOrderDetailDrawer`, `CompanyOrderDetailView`), héro immersif dégradé `forest-900 → earth-900`, 4 métriques réelles (Total, En attente, En cours, Livrées), onglets de statuts défilables avec compteurs dynamiques, stepper visuel 5 étapes (Passée → Confirmée → Préparation → Prête → Livrée), intégration scanning/lookup rapide (`CompanyOrderLookupWidget`), confirmation livraison RPC atomique (`confirm_order_delivery`), modal QR Code, annulation sécurisée avec libération de stock (`ConfirmDialog`), conservation intégrale des snapshots historiques, 0 donnée fictive, TypeScript 0 erreur, build ✓ (38/38 routes). |
| **CORRECTIF-S7** | **Correctif Ciblé QR Code & N° Commande** | 🟢 **TERMINÉ** | Retrait de l'affichage du QR code côté Société, discrétisation du n° de commande (`Réf. CMD-...`) sans bouton copier, validation serveur anti-fuite multi-tenant inviolable dans `lookupOrderForDeliveryAction` (messages neutres stricts par rôle), bouton caméra mobile fixed/thumb-friendly pendant le scroll sans doublon, 0 donnée fictive, TypeScript 0 erreur, Build ✓ 38/38 routes. |
| **S8** | **Notifications Espace Société** | 🟢 **TERMINÉ** | Refonte complète UI/UX du centre de notifications (`CompanyNotificationsView`, `loading.tsx`), en-tête héro immersif dégradé `forest-900 → earth-900`, 4 métriques réelles (Total, Non lues, Demandes Marché, Commandes Reçues), onglets de filtres réactifs (Toutes, Non lues, Demandes, Commandes, Campagnes), groupement chronologique (Aujourd'hui, Hier, Cette semaine, Plus anciennes), action rapide "Tout marquer comme lu", marquage unitaire par clic, sanitisation stricte des redirections anti-fuite (`getCompanyTargetUrl`), 0 mock data, TypeScript 0 erreur, Build ✓ 38/38 routes. |
| **S9** | **Profil Entreprise Société** | 🟢 **TERMINÉ** | Refonte complète UI/UX façon Facebook & YouTube Studio (`CompanyProfileView`, `CompanyEditProfileDrawer`, `loading.tsx`), cover banner dégradée avec badges, avatar chevauchant avec bouton appareil photo, onglets structurés (Identité & Fiche, Coordonnées & Siège, Activité en direct, Gouvernance & Sécurité), métriques réelles (Productions, Campagnes, Commandes), Drawer d'édition R1, ConfirmDialog déconnexion sécurisée, 0 donnée fictive, TypeScript 0 erreur, Build ✓ 38/38 routes. |
| **UX-CLEANUP** | **Audit & Nettoyage Global des Termes Techniques UI** | 🟢 **TERMINÉ** | Élimination de tout jargon technique (Supabase, Cloudinary, API, RLS, atomique, base de données, etc.) dans l'ensemble des Server Actions, modales, fiches produits et vues d'administration. Vocabulaire 100% métier et agricole, TypeScript 0 erreur, Build ✓ 38/38 routes. |
| **PROMPT 2** | **Normalisation du Mécanisme Financier** | 🟢 **TERMINÉ** | Précision monétaire NUMERIC(14,2), prix unitaires par unité de vente réelle, séparation étanche CDF/USD, validation serveur bornes positives, 11 tests validés, build 38/38. |
| **PROMPT 3** | **Audit Livraison & Ventes Réalisées** | 🟢 **TERMINÉ** | Source de vérité absolue sur `confirm_order_delivery`, élimination du contournement `delivered` dans les modales et dans `updateOrderStatusAction`, module `realizedSales.ts` avec exclusion stricte des commandes non livrées, suite d'homologation 29 tests validée, TypeScript 0 erreur, build 38/38 routes certifié. |
| **PROMPT 4** | **Statistiques Financières du Dashboard Société** | 🟢 **TERMINÉ** | Distinction absolue Valeur des commandes (created_at) vs Ventes livrées (delivered_at), séparation stricte CDF/USD, filtres temporels réactifs (Aujourd'hui, Semaine, Mois, Personnalisé), composant CompanyFinancialMetrics, suite de 33 tests validée, build 38/38 certifié. |
| **PROMPT 4.1** | **Vérification Finale des Totaux Financiers** | 🟢 **TERMINÉ** | Audit et alignement des définitions métier, découplage de la requête financière dédiée `getCompanyOrdersForFinancials`. |
| **PROMPT 4.2** | **Garantie de l'Exhaustivité des Statistiques Financières** | 🟢 **TERMINÉ** | Pagination serveur par blocs de 1 000 lignes (`.range()`), élimination du plafond PostgREST `max_rows`, double tri déterministe, gestion explicite des erreurs et alerte UI, suite de 23 tests validée, build 38/38 certifié. |
| **PROMPT 5** | **Badge Commandes À Traiter — Navigation Société** | 🟢 **TERMINÉ** | `getCompanyPendingOrdersCount` (requête HEAD optimisée, 0 surcharge), injection via `layout.tsx` serveur (Promise.all), badge amber-500 `pending` sur `CompanySidebar` (desktop) + onglet Commandes `CompanyBottomNav` (mobile), règle métier validée (status=pending uniquement), TypeScript 0 erreur, build 38/38 certifié. |
| **PROMPT 6** | **Carte de Messages Dynamiques — Dashboard Société** | 🟢 **TERMINÉ** | Composant `DashboardAlertCard` intégré dans la bannière verte de `CompanyDashboardHeader`, rotation accessible 4s (`prefers-reduced-motion` respecté), 4 niveaux de priorité (commandes pending > fin de campagne <=7j > deadline destination <=5j > campagnes actives > message neutre), dates comparées en UTC jour entier, 0 donnée fictive, 10 tests unitaires validés, TypeScript 0 erreur, build 38/38 routes certifié. |
| **CORRECTIF-MOBILE** | **Correctifs UI/UX Mobile Caméra & Catégories** | 🟢 **TERMINÉ** | Caméra de scan fixe sur viewport via React Portal (`CompanyOrderLookupWidget`) éliminant le piégeage WebKit dans la carte verte. Suppression du rognage du bouton « Toutes » dans le carrousel de catégories (`CategoryScroller` & `FeedView`) avec padding de respiration anti-clipping. TypeScript 0 erreur, Build 38/38 routes. |
| **RESPONSIVE-AVATAR** | **Affichage Avatar Responsive PC / Mobile** | 🟢 **TERMINÉ** | Différenciation responsive : sur PC ($\ge$ `lg`), avatar masqué dans l'en-tête (`lg:hidden`) et conservé dans la barre latérale permanente (cartouche logo + pied utilisateur). Sur mobile ($<$ `lg`), avatar conservé dans l'en-tête pour accès immédiat, tiroir mobile épuré sans doublon. TypeScript 0 erreur, build certifié. |
| **AUTH-2** | **Correction URLs, Callback & Redirection Connexion** | 🟢 **VALIDÉ EN PRODUCTION (3/3 contrôles vérifiés — Réserve lien expiré)** | Stratégie URL publique absolue (`getAppUrl`), paramètre `emailRedirectTo` avec `flow=signup`, échange PKCE et validation email, terminaison propre de la session temporaire (`signOut` + purge cookies), redirection vers `/login?verified=true` avec affichage du bandeau vert, préservation des flux recovery/OAuth, suite de 10 tests validée à 100%, TypeScript 0 erreur, Build ✓ 38/38 routes.<br>**VALIDÉ EN PRODUCTION** : Déploiement Ready, lien d'activation fonctionnel sans erreur localhost, redirection vers `/login?verified=true`, bandeau de succès vert affiché, connexion manuelle opérationnelle, protection directe des dashboards (`/dashboard/reseller` et `/dashboard/company` -> `/login` en navigation privée sans session active), redirection compte société vers `/dashboard/company`, gestion du lien altéré (erreur explicite, retour `/login`, 0 session, dashboard bloqué).<br>**RÉSERVE DOCUMENTAIRE** : Scénario du lien réellement expiré (token expiré dans le temps) non testé séparément. |
| **AUTH-3** | **Mot de Passe Oublié & Réinitialisation** | 🟢 **VALIDÉ EN PRODUCTION (6/6 contrôles — Tests manuels — Réserve expiration token)** | Lien « Mot de passe oublié ? » sur `/login`, page `/forgot-password` (demande anti-énumération), callback recovery sécurisé (`type=recovery` obligatoire, anti-hijack), page `/reset-password` (vérif. session serveur + `updateUser` + signOut scope:local + purge cookies), bandeau `password_updated` sur `/login`, gestion `recovery_expired`. TypeScript 0 erreur, Build ✓ 40/40 routes. **VALIDé EN PRODUCTION** : Demande fonctionnelle (message neutre), e-mail reçu, lien → `/reset-password`, mot de passe mis à jour, reconnexion et redirection tableau de bord, lien altéré rejeté, non-régression AUTH-2 confirmée. **RÉSERVE DOCUMENTAIRE** : Expiration naturelle du token non testée séparément. |
| **AUTH-4** | **Refonte Inscription & Onboarding Découplé** | 🟢 **CLÔTURÉ EN PRODUCTION (AUTH-4.46 — 2026-10-14)** | Parcours Société et Revendeur validés manuellement en production. Migrations 26 et 27 appliquées et enregistrées dans `schema_migrations`. 72/72 tests automatisés réussis (28/28 matrice AUTH-4, 14/14 AUTH-4.38, 10/10 AUTH-2, 20/20 sessions). TypeScript 0 erreur. Build 41/41 certifié. Commit de référence : `3a1ded66`. Working tree propre. Registre CLI synchronisé via MCP Supabase. |
| **AUTH-5** | **Connexion avec Google (OAuth)** | 🟢 **AUTH-5.16 VALIDÉ LOCALEMENT (2026-10-26) — En attente d'autorisation de commit** | Migration 28 (`set_user_intended_role`) appliquée en production. Callback OAuth consolidé (AUTH-5.18). **AUTH-5.16** : Séparation stricte connexion vs inscription Google — Rejet des utilisateurs inconnus arrivant via `/login` avec fermeture locale (`signOut scope:local`) et purge exhaustive des cookies de session (`maxAge: 0`, `expires: new Date(0)`), double-verrouillage dans `middleware.ts` interdisant la redirection vers `/onboarding` pour `/register?error=no_account_google` avec purge résiduelle, préservation de la connexion Google directe pour comptes avec mot de passe (0 duplication), reprise d'inscription normale sans conflit. 39/39 tests automatisés réussis. TypeScript 0 erreur. Build Next.js 43/43 routes certifié. |
| **LEGAL-PAGES** | **Pages Juridiques Publiques Google OAuth (/privacy, /terms)** | 🟢 **CRÉÉES ET VALIDÉES LOCALEMENT (2026-10-18)** | Création des pages officielles `/privacy` (Politique de confidentialité) et `/terms` (Conditions d'utilisation) pour la configuration Google OAuth de Radiza. Éditeur : Synapta SARL, hébergement Vercel/Supabase, absence de paiement en ligne en V1 (règlements et logistique de gré à gré), 0 donnée fictive, cookies strictement nécessaires (sessions Supabase + temporaire `radiza_oauth_role`), liens discrets dans le footer public, inclusion dans la liste blanche `ALLOWED_REDIRECT_PREFIXES`, accès public sans session vérifié, 11/11 tests automatisés validés, TypeScript 0 erreur, build Next.js certifié (43/43 routes statiques). En attente d'autorisation de commit. |
| **AUTH-6 (réalisé)** | **Gestion sécurisée du mot de passe** | 🟢 **COMMITÉ (a8cd7cf)** | Fail-closed, OTP, compte hybride Google, migration `20261030112554_auth_user_has_password` appliquée. *Note : l'identifiant AUTH-6 était initialement réservé à Apple OAuth, désormais AUTH-7.* |
| **AUDIT-2026-11** | **Audit global (lecture seule)** | 🟢 **TERMINÉ** | Dossier `audit-radiza` : 4 failles critiques confirmées en production, plan de correction en 5 lots, 10 arbitrages métier. |
| **SÉCU-LOTS-1-4** | **Correction et sécurisation post-audit** | 🟢 **MIGRATION 30 APPLIQUÉE EN PRODUCTION (constat du 2026-11-24, ADR-076 ; date et auteur non consignés)** | Secrets retirés, migration 30 + tests SQL préparés, Next 15.5.28 / React 19, corrections fonctionnelles et accessibilité. tsc 0 erreur, 20/20 tests unitaires, 11/11 scripts locaux, build OK. **Bloqué par** : environnement isolé pour valider la migration. Rotation du mot de passe admin faite (2026-11-06). |
| **DÉCISIONS-A3-A13** | **Intégration des décisions métier validées** | 🟢 **MIGRATION 31 APPLIQUÉE EN PRODUCTION (constat du 2026-11-24, ADR-076 ; date et auteur non consignés)** | ADR-045 ; migration 31 + tests SQL comportementaux ; règles partagées interface/base ; écrans admin (A6). À valider sur l'environnement de test avec les migrations 29 et 30. |
| **MIGRATION-032** | **Règles D1–D7, C1–C3, stock revendeur** | 🟢 **MIGRATION 32 APPLIQUÉE EN PRODUCTION (constat du 2026-11-24, ADR-076 ; date et auteur non consignés)** | ADR-046 ; migration 32 + tests SQL S0–S21 (non exécutés ; S12–S21 = corrections de la revue ciblée et finalisation : C-2, C-3/R-4 y compris date générale dépassée, D2 à toute réouverture, C-4, C-6 atomique, cascades, arbitrage C3 du 2026-11-04) ; interfaces campagnes/productions/stock/graphiques. 2026-11-04 : tsc 0 erreur, 58/58 tests unitaires, scripts locaux 11/11 (prompt4-2 : faux échec entre 00:00 et 02:00, voir changelog), build Next.js réussi, vérification statique 030/031/032 sans anomalie. Prérequis : environnement isolé, application 029→032, tests 030 → 031 → 032 dans cet ordre. |
| **CLÔTURE-ADR-047** | **Réouverture, clôture et opérations techniques** | 🟢 **MIGRATIONS 32 ET 33 APPLIQUÉES EN PRODUCTION ; TÂCHE DE CLÔTURE ACTIVE DEPUIS LE 2026-11-07, ACTIVATION AUTORISÉE PAR LE PROPRIÉTAIRE DU PROJET (constat du 2026-11-24, ADR-076)** | ADR-047 ; statut d'origine, administrateur refusé, journal, opérations techniques, tâche `pg_cron` créée inactive (active depuis le 2026-11-07, ADR-076) ; 2026-11-06 : T1–T9, R0–R7 et S0–S33 réussis sur PostgreSQL 17.11 local avec imitation de Supabase ; 18 défauts injectés sur 18 détectés. Restent non validés : PostgREST réel, vrai `pg_cron`, projet hébergé. Procédure : `test-environment-setup.md` §9 et §10. |
| **UXUI-LOT-1** | **Corrections UX/UI : mobile et lisibilité** | ✅ **VALIDÉ LE 2026-11-09 — COMMITÉ LOCALEMENT (`d51639f`) ; PRÉSENCE SUR LE DÉPÔT DISTANT NON VÉRIFIÉE (ADR-065)** | ADR-048 ; MOB-01 à 05, PRO-01, TXT-01, TXT-02, LAN-01, ADM-03. 2026-11-09 : tsc 0 erreur, 58/58 tests unitaires, `npm run build` réussi dans le dossier du projet. Vérification manuelle locale effectuée par le porteur du projet. Recette sur compte réel non réalisée. |
| **UXUI-LOT-2A** | **Corrections UX/UI : faux vides en cas de panne** | ✅ **VALIDÉ LE 2026-11-09 — COMMITÉ LOCALEMENT (`7031bc7`) ; PRÉSENCE SUR LE DÉPÔT DISTANT NON VÉRIFIÉE (ADR-065)** | ADR-049 ; RET-01, RET-02. 2026-11-09 : tsc 0 erreur, 58/58 tests unitaires, `npm run build` réussi, 186/186 scénarios sur banc hors dépôt avec base simulée. Reste à vérifier avec une vraie panne et un compte réel. |
| **UXUI-LOT-5A** | **Corrections UX/UI : accessibilité clavier des modales** | ✅ **VALIDÉ LE 2026-11-14 (LOCAL) — ÉTAT DE COMMIT NON VÉRIFIÉ (ADR-065)** | ADR-050 ; A11-01 et correctif clavier de `Select`. 2026-11-09 : tsc 0 erreur, 58/58 tests unitaires, `npm run build` réussi, 198/198 scénarios clavier et 61/61 scénarios `Select` sur banc hors dépôt avec base et caméra simulées. Restent à vérifier : compte réel, téléphone réel, lecteur d'écran. |
| **UXUI-LOT-4A** | **Corrections UX/UI : présentation des graphiques** | ✅ **VALIDÉ LE 2026-11-10 (LOCAL) — ÉTAT DE COMMIT NON VÉRIFIÉ (ADR-065)** | ADR-051 ; GRA-01 à GRA-10. 2026-11-10 : tsc 0 erreur, 63/63 tests unitaires, `npm run build` réussi, 5 037/5 037 contrôles sur vrai Chrome hors dépôt, de 320 à 1 920 px. Restent à vérifier : compte réel, téléphone réel, lecteur d'écran, unités réellement présentes en base. |
| **UXUI-LOT-2B** | **Corrections UX/UI : retours d'action** | ✅ **VALIDÉ LE 2026-11-10 (LOCAL) — ÉTAT DE COMMIT NON VÉRIFIÉ (ADR-065)** | ADR-052 ; RET-03 à 06, RET-09, RET-10. 2026-11-10 : tsc 0 erreur, 73/73 tests unitaires, `npm run build` réussi ; 243/243 contrôles simulés sur vrai Chrome hors dépôt ; 49/49 sur vrai serveur Next avec base simulée. Restent à vérifier : soumissions réelles vers Supabase, compte réel, téléphone réel, lecteur d'écran. |
| **UXUI-LOT-2D** | **Corrections UX/UI : envoi des photos** | ✅ **TERMINÉ TECHNIQUEMENT — VALIDÉ LE 2026-11-12** | ADR-053 ; 7 champs photo et `ProductionDrawer`. Typecheck sans erreur, 80/80 tests unitaires, 270/270 tests des formulaires, 243/243 contrôles de composants et 49/49 contrôles serveur du Lot 2B, 18/18 tests de coupure des actions serveur, build réussi (48 routes, 10 pages statiques). **Réserves non résolues** : envois réels Cloudinary et Supabase non testés ; erreur métier préexistante du logo dans la base simulée, indépendante de la photo ; Safari sur iPhone et lecteur d'écran non testés ; champs photo masqués à corriger au Lot 5B ; performances sur téléphones modestes avec des sources de 8 Mo à vérifier. |
| **UXUI-LOT-2C** | **Corrections UX/UI : pannes de lecture des détails et des formulaires** | ✅ **VALIDÉ LE 2026-11-14 (LOCAL) — ÉTAT DE COMMIT NON VÉRIFIÉ (ADR-065)** | ADR-054 ; points A à H (détails, société courante, analyse de production, fiche de société, listes d'administration, listes des formulaires, campagne active, proposition existante). 2026-11-12 : typecheck sans erreur, 90/90 tests unitaires, `npm run build` réussi (48 routes, 10 pages statiques) ; 160/160 contrôles sur vrai serveur Next avec base simulée et pannes ciblées ; non-régression 2A 186/186 (184/186 avec l'ancien titre de graphique modifié au Lot 4A), 2B 243/243 et 49/49, 2D 270/270 et 18/18. **Non vérifié** : vraie panne Supabase (simulations seulement), vrai PostgREST, compte réel, membre réel de plusieurs sociétés, téléphone réel, lecteur d'écran. **Constaté hors périmètre** : panne de `getCurrentProfile` redirigée vers `/unauthorized` ; profil revendeur illisible ignoré sur la fiche production. |
| **UXUI-LOT-6A-1** | **Corrections UX/UI : menus, titres et repères de navigation** | ✅ **TERMINÉ TECHNIQUEMENT — VALIDÉ LE 2026-11-14 (LOCAL, NON COMMITÉ)** | ADR-055 ; points A (menus), B (titres, sur-titres, liens de retour, fils d'Ariane, raccourcis et cartes-liens), D (badge de vérification fondé sur `verification_status`), textes du Lot 2C et casse. 2026-11-14 : typecheck sans erreur, 90/90 tests unitaires, `npm run build` réussi (48 routes, 10 pages statiques) ; banc de composants 520/521 ; banc sur vrai serveur Next avec base simulée : résultat brut 178/183, périmètre strict du Lot 6A-1 178/178, 5 contrôles différés au Lot 6A-2 (textes d'écran), conservés dans le banc et en attente ; non-régression 2C 159/160 (texte remplacé attendu), 2A 186/186, 2B 49/49, 2D 18/18, 5A 198/198. **Reporté** : « Commandes » dépasse de 1,8 px à 320 px dans la barre basse Revendeur (Lot 6B) ; textes d'écran (Lot 6A-2). **Non vérifié** : compte réel, vraie base, téléphone réel, lecteur d'écran. |
| **UXUI-LOT-6A-2** | **Corrections UX/UI : vocabulaire des textes d'écran** | ✅ **TERMINÉ TECHNIQUEMENT — VÉRIFIÉ LOCALEMENT, VALIDÉ LE 2026-11-15 (LOCAL, NON COMMITÉ ; ADR-065)** | ADR-056 ; mission 1 (contrôles différés du 6A-1 et espace Société, 35 fichiers, 192 remplacements) et mission 2 (espace Revendeur, fiches publiques, inscription, administration restante, 42 fichiers examinés, 41 modifiés, 187 remplacements), plus complément C7 (2 remplacements dans `CompanyDemandDetailView`) : 381 remplacements, 386 textes, 76 fichiers ; arbitrages C1 à C11 et F1 à F10. Complément de clôture du 2026-11-15 : 64 remplacements dans 31 fichiers (« commande ferme », « SYNAPTA Identity », 42 « offre » au sens de campagne, valeur par défaut des bannières, libellés du refus d'une demande), garde 31/31, typecheck sans erreur, 90/90 tests, build officiel réussi après redémarrage du poste (code de sortie 0, `BUILD_ID` présent, 48 routes dont 10 statiques et 38 dynamiques, aucun avertissement ni erreur, 3 013 Mo libres sur C: après le build) ; lot entier 445 remplacements, 450 modifications de textes sur 447 textes distincts, 78 fichiers. 2026-11-15 : garde « texte seul » 35/35 et 42/42 (386 textes), typecheck sans erreur, 90/90 tests unitaires, `npm run build` réussi (48 routes, 10 pages statiques) ; banc 6A-2 sur vrai serveur 359/359 ; banc 6A-1 183/183 (178/178, différés 5/5) ; copies adaptées 2A 186/186, 2C 160/160, 5A 198/198, composants 2B 243/243 et 2D 270/270 ; 2B serveur 49/49, 2D 18/18 ; échecs des bancs originaux limités aux textes remplacés. **Exclu** : messages de `src/lib`, `CompanyAccountMissing`, libellés de rôle (Lot 7). **Non résolu** : libellés des notifications `DEMANDE_ACCEPTEE` et `DEMANDE_REFUSEE`, jamais créées ; refus d'une demande compté et affiché avec les propositions côté revendeur, et non notifié ; refus d'une proposition par un revendeur non implémenté. **Non vérifié** : vraie base, compte réel, téléphone réel, lecteur d'écran. |
| **UXUI-LOT-3A** | **Corrections UX/UI : réactivation du socle visuel** | ✅ **TERMINÉ TECHNIQUEMENT — VÉRIFIÉ LOCALEMENT, VALIDÉ LE 2026-11-16 (LOCAL, NON COMMITÉ)** | ADR-057 ; SYS-01, SYS-03, RET-08, LAN-04 (sous-lot 3A du Lot 3 ; 3B lisibilité et 3C valeurs de base et formats à venir). `tailwind.config.ts` : `xs` à 480 px, ombres, flou et `font-display` (police système) réactivés, greffon local d'animations d'entrée sans dépendance npm ; 85 remplacements de classes dans 36 fichiers ; nouveau test `tailwindClasses.test.ts` (aucune classe Tailwind sans effet, environ 590 usages avant le lot). 2026-11-15/16 : garde « classes seules » 36/36, typecheck sans erreur, 95/95 tests unitaires, feuille CSS sans règle supprimée, `npm run build` réussi le 2026-11-16 (48 routes, 10 pages statiques) ; banc 3A sur vrai serveur Next avec base simulée 100/100 (réactivation 35/35, non-régression 65/65) ; rejeux identiques à la référence d'avant le lot (6A-1 183/183, 6A-2 359/359, copies 2A 186/186, 2C 160/160, 5A 198/198, 2B 49/49, 2D 18/18, composants 520/521, 243/243, 270/270). **Exceptions conservées** : `sm:animate-slide-in-down` (`Toast`, Lot 5B), `prose prose-sm` (`CompanyProfileView`), `preserve-3d` (accueil). **Non modifiés** : `Dialog`, `Drawer`, `Toast`, structures des modales maison (Lot 5B), composants inutilisés (Lot 8). **Non vérifié** : vraie base, compte réel, Safari, Firefox, téléphone réel, lecteur d'écran. |
| **UXUI-LOT-3B** | **Corrections UX/UI : lisibilité (contrastes et tailles de texte)** | ✅ **TERMINÉ TECHNIQUEMENT — VÉRIFIÉ LOCALEMENT, VALIDÉ LE 2026-11-17 (LOCAL, NON COMMITÉ)** | ADR-059 ; A11-02, A11-03. 2026-11-17 : contrastes mesurés selon WCAG sur la copie isolée instrumentée (9 307 textes, 40 pages, 16 fenêtres, 390 et 1 280 px) : 965 échecs (10,4 %) avant, 122 (1,3 %) après, tous exemptés (séparateurs décoratifs, emoji) ou non mesurables (texte sur photo) ; 118 corrections ciblées sur la balise de chaque échec et 25 manuelles ; texte d'exemple des champs en `gray-500` ; défaut « En préparation » (blanc sur gris clair, 1,1:1) corrigé. Tailles : 316 textes à 12 px, 127 badges et étiquettes en capitales à 11 px ; caractères sous 12 px à 390 px de 27,8 % à 8,9 % ; barres de navigation laissées au Lot 6B. **Non traité** : bordures des champs (critère 1.4.11), à décider. **Non vérifié** : vraie base, Safari, Firefox, téléphone réel, lecteur d'écran, textes sur photos. |
| **UXUI-LOT-3C** | **Corrections UX/UI : valeurs de base et formats des nombres** | ✅ **TERMINÉ TECHNIQUEMENT — VÉRIFIÉ LOCALEMENT, VALIDÉ LE 2026-11-17 (LOCAL, NON COMMITÉ)** | ADR-060 ; SYS-04 (composants partagés : échelle documentée, `gray` au lieu de `slate` dans `Badge` et `Button`), SYS-05 (module `numberFormat.ts` : montants à deux décimales et code devise après, quantités sans perte de précision, pluriel des unités connues ; 110 appels remplacés). Vérification combinée 3B et 3C, 2026-11-17 : garde de catégories conforme (101 fichiers modifiés, 2 créés), typecheck sans erreur, 101/101 tests unitaires, banc 3A 100/100, 12 rejeux serveur et bancs de composants identiques à la référence, `npm run build` réussi (48 routes, 10 pages statiques, aucun avertissement). **Inchangés** : compteurs, pagination, messages des actions serveur, graphiques du Lot 4A, `Dialog`, `Drawer`, `Toast`. |
| **UXUI-LOT-5B** | **Corrections UX/UI : modales, formulaires et défilement** | ✅ **TERMINÉ TECHNIQUEMENT — VÉRIFIÉ LOCALEMENT, VALIDÉ LE 2026-11-19 (LOCAL, NON COMMITÉ) ; MIGRATION DES DÉPÔTS PRÉPARÉE, NON APPLIQUÉE** | ADR-058 (décisions), ADR-061 (réalisation) ; SYS-02, MOB-08, MOB-09, MOB-12, A11-05, A11-06, A11-10, RET-07, AUT-01 et ajouts des 2026-11-16 et 17. 2026-11-17 et 18 : verrou de défilement compté (fenêtres imbriquées) et `overscroll-behavior: contain` ; 14 modales maison passées sur `Dialog` et `Drawer` partagés ; pages dédiées : création de campagne en assistant de cinq étapes, modification à sections, création et modification de production ; ancienne adresse de campagne redirigée vers la liste avec le tiroir ouvert ; protection des saisies ; page publique `/campaigns/[id]` (campagnes actives seulement, aucune donnée de dépôt lue, commande réservée au revendeur éligible, aperçu, `noindex`, partage natif et copie du lien) ; corrections MOB-08, MOB-09, MOB-12, A11-05, A11-06, A11-10, RET-07, AUT-01 ; focus sur les titres. Tests sur l'état final, 2026-11-19 (vérification finale exécutée après une première interruption par la garde disque) : typecheck sans erreur ; 128/128 tests unitaires (27 nouveaux : verrou de défilement, protection des saisies, page publique, placement des listes, cohérence de la migration des dépôts) ; banc 5B sur vrai serveur Next avec base simulée : 232/232 (assistant 29, modification 11, routes 5, productions 10, page publique 38, partage 10, défilement imbriqué 13, commande et MOB-08 15, accessibilité 18, pannes 8, largeurs 320 à 1 280 px 75) ; mesure des fenêtres : 0 fuite de défilement sur 66 mesures (jusqu'à 4 235 px avant le lot), bouton d'envoi hors écran 20 → 3 ; banc 3A adapté 100/100, banc clavier 5A adapté 198/198 ; rejeux identiques à la référence : 6A-1 original 183/183 et copie 183/183, 6A-2 359/359, 2C 154/160 et copie 160/160, 2D rejet 18/18, composants 6A-1 520/521, composants 2D copie 270/270 ; écarts attendus, tous dus aux décisions du lot (formulaires devenus des pages) : 2A original, titre et copie −5 chacun, 2B serveur 48/49, 3A non adapté 93/100, 5A original 163/170, 5A copie 183/186, composants 2B arrêtés plus tôt (détail dans l'ADR-061) ; `npm run build` officiel réussi (53 routes, 10 pages statiques, aucun avertissement). **Examens complémentaires** : les 3 boutons d'envoi hors écran restants (`EditProductDrawer`, hors ADR-058, inchangé) sont atteints en faisant défiler le tiroir, jamais masqués (15/15) ; bouton « Précédent » du navigateur : après une arrivée par un bouton de l'application, la page modifiée est quittée sans confirmation et la saisie est perdue (alerte native seulement après un chargement complet) ; écart à la décision 4 de l'ADR-058 limité à ce geste. **Validation du 2026-11-19** : lot validé ; bouton « Précédent » : limite acceptée provisoirement, point connu à traiter ultérieurement avec des tests dédiés ; `EditProductDrawer` : aucune modification dans ce lot ; aucun commit, push, merge ni déploiement autorisé. **Hors périmètre** : réserve 4 du Lot 2D (champs fichier masqués inatteignables au clavier : bannière, catégorie, logo de la société, photo du revendeur), absente des décisions de l'ADR-058, non traitée, à rattacher à un lot ultérieur. **Sécurité** : migration `supabase/pending/20261118000034_revoke_anon_select_campaign_depots.sql` et test SQL préparés, non appliqués (autorisation requise) : les adresses des dépôts des campagnes actives restent lisibles par l'API avec la clé publique tant qu'elle n'est pas appliquée et vérifiée en production ; application soumise à une autorisation distincte, après vérification préalable des privilèges PostgreSQL, des politiques RLS et des accès légitimes. **Non vérifié** : vraie base, compte réel, enregistrements réels, Safari et iPhone, Firefox, téléphone réel (dont le geste de retour), lecteur d'écran, aperçus réels des réseaux sociaux. |
| **UXUI-SOUS-LOT-P** | **Corrections UX/UI : accessibilité des contrôles de téléversement photo** | 🟡 **TERMINÉ TECHNIQUEMENT — VÉRIFIÉ LOCALEMENT, EN ATTENTE DE VALIDATION FINALE (LOCAL, NON COMMITÉ)** | ADR-062 ; réserve 4 du Lot 2D : bannière, catégorie, logo de la société et photo du revendeur s'ouvrent par un vrai bouton atteignable au clavier (4 fichiers). 2026-11-19 : typecheck sans erreur, 128/128 tests unitaires, formulaires 2D 270/270, banc P 126/126 sur vrai serveur Next et vrai Chrome (390 et 1 280 px ; Entrée, Espace et toucher ouvrent le sélecteur natif, intercepté par le banc) ; rejoué après les Lots 6B et 7 : 126/126 ; build officiel réussi (53 routes, 10 pages statiques) ; nouveau build officiel du 2026-11-20 réussi dans une copie vérifiée sur D: (53 routes, 15/15 pages statiques, BUILD_ID présent, aucune erreur ni avertissement). **Non vérifié** : sélecteur réel sur appareil, envois réels, lecteur d'écran. |
| **UXUI-LOT-6B** | **Corrections UX/UI : navigation, en-têtes, repères et cibles tactiles** | 🟡 **TERMINÉ TECHNIQUEMENT — VÉRIFIÉ LOCALEMENT, EN ATTENTE DE VALIDATION FINALE (LOCAL, NON COMMITÉ) ; NAV-06 CORRIGÉ ET VÉRIFIÉ LE 2026-11-19 (ADR-066)** | ADR-063 et ADR-066 ; décisions D1 à D5 et D9 ; NAV-01, NAV-02, NAV-04 à NAV-08, MOB-06, MOB-07, MOB-10, MOB-11, A11-04, A11-07, A11-08, A11-09, TXT-04, tailles des barres (report 3B), « Commandes » à 320 px (report 6A-1) ; 75 fichiers modifiés, 9 créés. 2026-11-19 (contrôle final n° 2) : typecheck sans erreur, 128/128 tests unitaires ; banc 6B 930/939 de 320 à 1 280 px ; sondes de 45 pages (à 390 px, cibles trop petites 551 → 397, `h1` 2 → 1) ; rejeux : 6A-1 serveur copie 184/184 (original 169/183, écarts dus aux décisions), composants 6A-1 copie 642/642 (original 448 + 5 échecs attendus), 3A adapté 100/100, 5B 232/232, 5A adapté 198/198, 2D 270/270 ; build officiel réussi (53 routes, 10 pages statiques, aucun avertissement). **NAV-06 (ADR-066, 2026-11-19)** : arbitrages A à I et deux leviers supplémentaires autorisés ; 15 fichiers modifiés et 1 créé pour la suite (NAV-06, Lot 7, hooks) ; positions réelles des 9 listes conformes à 320, 360 et 390 px, 27/27, marge la plus faible 17 px pour 16 exigés ; banc 6B v5 959/959 ; sonde « suite » 69/69 ; sonde des filtres 2/2 ; rejeux identiques aux références ; build officiel du projet non relancé (C: à 2 282 Mo), copie isolée compilée ; **build officiel réussi le 2026-11-20** dans une copie vérifiée sur D: (53 routes, 15/15 pages statiques, BUILD_ID présent, aucune erreur ni avertissement ; ADR-066, complément du 2026-11-20). **Hors périmètre** : `/companies/[id]` sans `<main>`, `h1` de `/terms` et `/privacy` dans l'en-tête. **Non vérifié** : vraie base, compte réel, Safari et iPhone, téléphone réel, lecteur d'écran. **Finitions du 2026-11-20 (ADR-068, ligne UXUI-FINITIONS)** : pastilles des barres, menus et en-têtes sans faux zéro, bouton scanner de 48 px ; rejeux NAV-06 27/27 (positions identiques), banc 6B v5 959/959. Bouton flottant remplacé le même jour par un bouton « Scanner » dans la ligne du titre de la page Commandes (ADR-069) ; rejoués : NAV-06 27/27 (positions identiques), banc 6B v5 959/959. Bande « Scanner » ancrée au-dessus de la barre basse ajoutée le même jour (ADR-070) ; rejoués : NAV-06 27/27 (positions identiques), banc 6B v5 959/959. Accessibilité de la bande finalisée (ADR-071) ; rejoués : NAV-06 27/27 (positions identiques), banc 6B v5 959/959. |
| **UXUI-LOT-7** | **Corrections UX/UI : profils Société et Revendeur, vocabulaire des rôles** | 🟡 **TERMINÉ TECHNIQUEMENT — VÉRIFIÉ LOCALEMENT, EN ATTENTE DE VALIDATION FINALE (LOCAL, NON COMMITÉ)** | ADR-064 et ADR-066 ; décisions D6 et D7 ; PRO-02, PRO-03, PRO-05, PRO-06 ; 6 fichiers. Quatre sections communes (« Identité », « Coordonnées », « Activité », « Sécurité et session »), sur 2 lignes sous 640 px ; vocabulaire validé ; « Modifier le profil » en premier ; « Règle d'or Radiza » retirée ; mot de passe dans « Compte Utilisateur ». Rôles, droits, règles d'inscription et tiroirs de modification inchangés. 2026-11-19 (contrôle final n° 2) : banc 7 374/374 (onglets 156, clavier 20, terminologie 44, ordre 8, statuts 20, modifications et sécurité 48, indisponibilité 66, inscription 12), relevé 37/37 ; build officiel réussi (53 routes, 10 pages statiques). **Faux zéros (ADR-066, 2026-11-19)** : compteur en panne affiché « Indisponible » avec « Réessayer », jamais 0 ; badge « Activité » seulement si les trois comptes sont connus ; panne de lecture de la société affichée comme panne (plus de faux « Exploitation introuvable ») ; banc 7 v4 393/393, sonde « suite » 69/69. **Build officiel (2026-11-20)** : réussi dans une copie vérifiée sur D: (53 routes, 15/15 pages statiques, BUILD_ID présent, aucune erreur ni avertissement). **Non vérifié** : vraie base, compte réel, téléphone réel, lecteur d'écran. **Finitions du 2026-11-20 (ADR-068, ligne UXUI-FINITIONS)** : même règle « Indisponible » appliquée aux pastilles des gabarits ; rejeux banc 7 v4 393/393, sonde « suite » 69/69. |
| **UXUI-FINITIONS** | **Finitions UX : pastilles de navigation sans faux zéro, bouton scanner QR** | 🟡 **TERMINÉ TECHNIQUEMENT — VÉRIFIÉ LOCALEMENT, EN ATTENTE DE VALIDATION (LOCAL, NON COMMITÉ)** | ADR-068 ; 12 fichiers modifiés, 1 créé (`ui/CompteurIndisponible.tsx`). **Vérifié le 2026-11-20** (copie de banc reconstruite, base simulée, vrai serveur Next, vrai Chrome) : pastilles Société (commandes en attente, notifications) et Revendeur (notifications) en « Indisponible » ou « ? » en cas de panne, jamais 0 ; vrai zéro sans pastille ; « Réessayer » relit aussi les pastilles ; option A du scanner simulée et écartée (marge de la 1re commande de −40 à −10 px à 320 px) ; option B appliquée : bouton rond de 48 px, nom accessible inchangé, 16 px au-dessus de la barre basse ; typecheck sans erreur, 128/128 tests unitaires, sonde de la mission 282/282, NAV-06 27/27 (positions identiques), banc 6B v5 959/959, sonde « suite » 69/69, banc 7 v4 393/393. **Troisième emplacement du bouton Scanner (ADR-069, 2026-11-20)** : le bouton flottant, qui couvrait encore la moitié droite du statut de la 1re commande, est remplacé par une pastille « Scanner » dans la ligne du titre « Commandes reçues » sous 640 px (zone tactile de 44 px, ligne de même hauteur). Quatre emplacements simulés, trois écartés car ils tronquaient un texte. Vérifié : sonde de l'emplacement 52/52 (aucun texte ni contrôle recouvert en haut, au milieu et en bas de la page ; statut entièrement visible ; « Détail » utilisable), NAV-06 27/27 (positions identiques), banc 6B v5 959/959, sonde « suite » adaptée 69/69 (originale 67/69 : elle exige un bouton fixe). **Bande « Scanner » ancrée au-dessus de la barre basse (ADR-070, 2026-11-20, option D1)** : sur téléphone, le bouton du titre disparaissait au défilement ; une bande opaque de 56 px, collée à la barre, prend le relais dès qu'il n'est plus entièrement visible (bouton atténué pendant le défilement vers le bas, retour progressif à l'arrêt, visible immédiatement vers le haut ; réserve de 56 px en bas de liste ; messages de confirmation relevés au-dessus d'elle ; erreur de recherche ramenée à l'écran). 1 fichier créé (`orders/BandeScannerMobile.tsx`), 3 modifiés (`CompanyOrderLookupWidget.tsx`, `CompanyOrdersView.tsx`, `ui/Toast.tsx`). Étude préalable : aucun bouton flottant sans chevauchement. Vérifié : sonde de la bande 102/102 (défilement image par image et vrai glisser tactile, aucun recouvrement à l'arrêt, fin de liste, messages, clavier, toucher, animations réduites, zones de sécurité simulées, performances), sonde du bouton du titre adaptée 52/52, NAV-06 27/27 (positions identiques), banc 6B v5 959/959, sonde « suite » adaptée 69/69 ; un défaut trouvé par la sonde (bande restée masquée après un saut en haut de page) corrigé. **En attente** : validation du porteur du projet. **Accessibilité de la bande (ADR-071, 2026-11-20)** : un seul bouton « Scanner » exposé à la fois (arbre d'accessibilité et tabulation), celui de la bande quand elle est affichée, celui du titre sinon ; l'autre reçoit `aria-hidden` et `tabindex="-1"` et reste cliquable. Le bouton qui a le focus n'est jamais masqué : il reste exposé (et la bande affichée) tant que le focus est sur lui ou dans le scanner qu'il a ouvert. La bande est rendue dans un emplacement placé juste avant la barre basse (ordre « liste, messages, bande, barre »). 3 fichiers modifiés (`BandeScannerMobile.tsx`, `CompanyOrderLookupWidget.tsx`, `CompanyOrdersView.tsx`). Vérifié : sonde d'accessibilité 70/70 (arbre d'accessibilité de Chrome ; Tab, Maj+Tab, Entrée, Échap, Page suivante ; toucher, transitions, image par image ; aucune perte de focus) ; sonde de la bande adaptée 102/102 (99/102 d'origine, écart dû à l'outil) ; sonde du bouton du titre 52/52 ; NAV-06 27/27 (positions identiques) ; banc 6B v5 959/959. Aucun lecteur d'écran réel. **En attente** : validation du porteur du projet. **Non vérifié** : vraie base, compte réel, téléphone réel et polices d'appareils (réserve de 20 px dans la ligne du titre à 320 px), Safari et iPhone, lecteur d'écran ; build officiel non relancé (consigne). **Hors périmètre, inchangés** : « engagements fermes », middleware, Lots 4B et 8. |
| **AUTH-7** | **Connexion avec Apple (OAuth)** | ⏳ **PLANIFIÉ (Phase ultérieure — Post AUTH-5)** | Intégration Sign in with Apple, gestion des alias privés et nom à la première connexion. |
| **MOBILE-SOCLE** | **Radiza Mobile : décisions préparatoires et socle Expo (Société et Revendeur)** | ✅ **VALIDÉ LE 2026-11-23 (EN PARTIE COMMITÉ DANS `c0b4889`, POUSSÉ PAR LE PORTEUR DU PROJET ; AJOUTS POSTÉRIEURS NON COMMITÉS)** | ADR-067, ADR-072 ; `docs/mobile-development-guide.md`. Expo SDK 58, React Native 0.88.1, TypeScript, dans `mobile/`, projet indépendant ; Node.js 24 portable sur D: ; `"mobile"` exclu du `tsconfig.json` racine. Aiguillage, connexion (« non connecté »), onglets Société et Revendeur, menu « Plus », thème, composants de base, contrats de services ; aucune donnée fictive, aucune connexion à Supabase. 2026-11-20 : Web — liste TypeScript identique hors `.next/types/`, typecheck sans erreur, 128/128 tests ; mobile — `tsc` sans erreur, export Android réussi. Build du Web réussi le 2026-11-20 dans une copie vérifiée. 2026-11-23 : vérification dans une copie isolée (dépendances conformes au SDK 58, `npm ls` sans erreur, `tsc` sans erreur, export Android réussi), validation du socle et de l'ordre M1 à M6 (guide §7.3 et §7.4) ; Expo Go 58.0.5 sur le téléphone de test. **Non vérifié** : téléphone réel, lecteur d'écran. |
| **MOBILE-M1** | **Radiza Mobile : écrans d'accès et d'onboarding (lot M1), sans connexion à Supabase** | ✅ **VALIDÉ LE 2026-11-23 APRÈS ESSAI SUR TÉLÉPHONE (LOCAL, NON COMMITÉ)** | ADR-073 ; guide mobile §7.5. Accueil, connexion, choix du compte, inscriptions Société et Revendeur, « Vérifiez votre boîte mail », mot de passe oublié, onboarding Société et Revendeur ; textes du Web ; avis « indisponible » explicites, aucune session simulée, aucune donnée fictive. Contrats `AuthService`, `OnboardingService`, `GeographyService` ; implémentation « non connectée ». `tsc` sans erreur, 14/14 tests Node, contrôle statique propre. Export Android arrêté par la surveillance (C: à 628 Mo), non relancé à la demande du porteur du projet. Essai sur téléphone Android avec Expo Go 58.0.5 le 2026-11-23 : accueil, identité visuelle, navigation et écrans conformes ; amélioration des animations demandée (lot M2). Non vérifié : lecteur d'écran. |
| **MOBILE-M2** | **Radiza Mobile : composants communs et langage d'animation (lot M2), sans connexion à Supabase** | ✅ **VALIDÉ LE 2026-11-24 APRÈS ESSAI SUR TÉLÉPHONE (LOCAL, NON COMMITÉ)** | ADR-074, ADR-075 ; guide mobile §7.6. Retours d'appui, désactivation, focus, apparitions, transitions entre écrans et onglets, feuille basse : durées et courbe du Web, pilote natif, préférence de réduction des animations respectée. Carte, ligne d'information, feuille de filtres, filtres actifs, recherche, liste avec actualisation, badge de statut ; formats fr-FR et statuts du Web ; états de lecture distincts (panne ≠ vide). Aucune donnée fictive. Retours haptiques (`expo-haptics` ~58.0.8, seule dépendance ajoutée, autorisée le 2026-11-23) : quatre retours sémantiques centralisés dans `src/haptics`, résultats d'envoi et changements de sélection seulement, réglage haptique d'Android respecté, jamais bloquant. `tsc` sans erreur, 61/61 tests Node. Essai sur téléphone Android avec Expo Go, confirmé le 2026-11-24 : animations, transitions, interactions et retours haptiques conformes. À vérifier dans les lots suivants : composants communs (employés à partir du lot M3), formats de Hermes sur Android, retour de succès et retour léger, lecteur d'écran. |
| **SÉCU-P0-2026-11-24** | **Sécurisation de Supabase avant M3 : historique des migrations (C1), notes internes privées (C2), dépôts (C4), tâche de clôture (C5)** | 🟡 **PRÉPARÉ ET VÉRIFIÉ LOCALEMENT — RIEN N'EST APPLIQUÉ EN PRODUCTION (LOCAL, NON COMMITÉ)** | ADR-076. Lecture seule sur la production : 28 migrations prouvées, 1 fortement étayée, 5 impossibles à déterminer ; tâche de clôture conforme (18/18, 5 clôtures). Préparé : rapprochement de l'historique (`supabase/operations/`, variantes A et B), migrations 034 à 037 dans `supabase/pending/`, Web des notes privées. TypeScript sans erreur, 140/140 tests unitaires, banc PGlite 49/49 et 20/20. **Décisions attendues** : application de 034, 035, 037 et du rapprochement (variante A seule ou A + B) ; accès de l'administration aux notes ; déploiement du Web puis 036. Sauvegarde complète à faire par le propriétaire du projet. |
| **MOBILE-M3** | **Radiza Mobile : espace Revendeur, priorité 1 (lot M3), sans connexion à Supabase** | ✅ **VALIDÉ LE 2026-11-25 APRÈS ESSAI SUR TÉLÉPHONE (LOCAL, NON COMMITÉ)** | ADR-077 ; guide mobile §7.7. Flux, détail production, fiche société, campagnes et détail, formulaire de commande, mes commandes, détail et suivi, QR de retrait (numéro lisible ; dessin du QR en attente d'une dépendance). Contrats Revendeur « non connectés », aucune valeur métier recalculée. Aperçu de démonstration réservé au mode développement, sans session ni écriture, données signalées : **conservé à la demande du porteur du projet** (2026-11-25). `tsc` sans erreur, 89/89 tests Node. Aucune dépendance ajoutée. Testé par le porteur du projet sur téléphone Android avec Expo Go : parcours conformes. **Décision attendue** : dépendances QR, copie et luminosité (D-M6). |
| **MOBILE-M3.1** | **Radiza Mobile : tableau de bord Revendeur enrichi et profil Revendeur (lot M3.1), sans connexion à Supabase** | ✅ **VALIDÉ LE 2026-11-26 APRÈS ESSAIS SUR TÉLÉPHONE (LOCAL, NON COMMITÉ)** | ADR-078 ; guide mobile §7.8. Tableau de bord dans l'ordre bannière, catégories, productions, accès aux campagnes ; bannière « À la une » en carrousel (5 s, balayage, points, pause, repli vert, sans nombre inventé) ; catégories en base avec icônes de repli du Web, filtre des productions ; profil Revendeur réel (identité, établissement, coordonnées, territoire, accès rapides, compte, déconnexion) ; modification du profil et du territoire avec les champs et contrôles du Web. Mot de passe et photo : depuis le Web pour le moment. Visuels de l'aperçu : trois images de la page d'accueil du Web recadrées, chargées par l'aperçu seul. `tsc` sans erreur, 106/106 tests Node. Aucune dépendance ajoutée. Essais physiques sur Expo Go du porteur du projet : tous les parcours testés fonctionnent. |
| **MOBILE-M4** | **Radiza Mobile : espace Société, priorité 1 (lot M4), sans connexion à Supabase ni données de démonstration** | 🟡 **VALIDÉ TECHNIQUEMENT LE 2026-11-27 (TYPESCRIPT 0 ERREUR, 134/134) ; ESSAI PHYSIQUE EN ATTENTE D'UNE VRAIE CONNEXION (LOCAL, NON COMMITÉ)** | ADR-079 ; guide mobile §7.9. Tableau de bord Société (alertes, premiers pas, actions à traiter, vue d'ensemble, statistiques financières par période, CDF et USD séparés), commandes reçues (onglets, recherche, filtre de campagne, actions rapides), fiche (changement de statut vers l'avant, annulation, suivi, stock réservé), recherche et confirmation de livraison par numéro (BR-ORD-07 à 10). Règles copiées de `orderRules.ts` et `realizedSales.ts` du Web et comparées par les tests ; le serveur reste seul juge. 134/134 tests Node. `tsc --noEmit` : 0 erreur (2026-11-26, après redémarrage et correction de l'import du module du Web dans un test). Non essayable sur téléphone sans session réelle (pas d'aperçu Société) ; **depuis le lot M6.1 (ADR-081, 2026-11-27), essayable sur Expo Go par l'aperçu de démonstration Société**, écritures refusées. **Décisions attendues** : `expo-camera` pour le scan du QR (D-M6), lot M4.1 (graphiques, activité récente, période personnalisée). |
| **MOBILE-M5** | **Radiza Mobile : demandes, propositions et notifications du Revendeur, priorité 2 (lot M5), sans connexion à Supabase** | ✅ **ESSAYÉ SUR TÉLÉPHONE (EXPO GO, APERÇU DE DÉMONSTRATION) LE 2026-11-27 : « TOUT FONCTIONNE » ; PASSAGE AU LOT SUIVANT DEMANDÉ (LOCAL, NON COMMITÉ)** | ADR-080 ; guide mobile §7.10. Mes demandes (compteurs, recherche, filtres, cartes), fiche d'une demande (propositions, modification, retrait), formulaires de demande générale et sur production, propositions reçues, commande depuis une proposition (prix renvoyé au serveur, numéro et montant du serveur), notifications (onglets, groupes par date, marquer lu, tout marquer, adresses limitées à l'espace Revendeur) ; points d'entrée sur les fiches production et campagne. Textes et messages comparés aux fichiers du Web par les tests ; le serveur reste seul juge. Aperçu de démonstration (ADR-077) étendu, écritures refusées. 161/161 tests Node. `tsc --noEmit` : 0 erreur (2026-11-27). Aucune dépendance ajoutée. **Décisions attendues** : anomalies du Web (société ciblée et période sur production non enregistrées), calendrier natif (`@react-native-community/datetimepicker`, D-M6). |
| **MOBILE-M6.1** | **Radiza Mobile : demandes du marché, notifications et profil de la Société (lot M6.1, première partie de M6), sans connexion à Supabase** | ✅ **ESSAYÉ SUR TÉLÉPHONE (EXPO GO, APERÇU DE DÉMONSTRATION) LE 2026-11-28 : « TOUS LES PARCOURS ESSAYÉS FONCTIONNENT CORRECTEMENT » ; M6.2 ET M6.3 DEMANDÉS (LOCAL, NON COMMITÉ)** | ADR-081 ; guide mobile §7.11. Demandes du marché (indicateurs par unité, demandes générales et analyse territoriale, recherche, filtres, compatibilité avec les productions, refus confirmé), fiche d'une demande, proposition (production réelle, quantité, prix, CDF ou USD, message), notifications (onglets NAV-06, recherche, groupes, marquage, adresses limitées à l'espace Société), profil de la société et sa modification (hors logo et mot de passe). Textes et messages comparés aux fichiers du Web, totaux par unité comparés à `unitSeries.ts` ; le serveur reste seul juge. **Aperçu de démonstration étendu à l'espace Société** (accord du porteur du projet, modifie l'ADR-079) : écrans M4 et M6.1 essayables sur Expo Go, écritures refusées. 185/185 tests Node. `tsc --noEmit` : 0 erreur (2026-11-27). Aucune dépendance ajoutée. **Décisions attendues** : anomalies du Web (date de livraison estimée non enregistrée, refus qui revient, typologie, rôle et pays de repli), voie de la modification du profil, logo et mot de passe. |
| **MOBILE-M6.2-M6.3** | **Radiza Mobile : catalogue produits, productions et campagnes de la Société (lots M6.2 et M6.3, suite de M6), sans connexion à Supabase** | 🟡 **RÉALISÉS, TESTS ET TYPESCRIPT RÉUSSIS, EN ATTENTE DE VALIDATION ET D'ESSAI SUR TÉLÉPHONE (LOCAL, NON COMMITÉ)** | ADR-082 ; guide mobile §7.12 à §7.14. Catalogue (indicateurs par unité, pastilles, recherche, filtre de catégorie, archiver, réactiver, retirer, ajout en deux étapes, produit personnalisé privé, modification) ; productions (pastilles, recherche, filtres, fiche avec visibilité, cycle de vie, verrous du Web, analyse des demandes par unité, archivage, suppression ; déclaration et modification) ; campagnes (indicateurs, pastilles par statut effectif, fiche avec stock, destinations, partage et accès aux commandes ; ouvrir, réactiver, suspendre, clôturer, annuler ; assistant en cinq étapes ; modification ; réouverture ; report des dates). Textes comparés aux fichiers du Web ; verrous, saisons, statut effectif et réouverture comparés aux modules du Web ; volume disponible et engagements lus du serveur, qui reste seul juge. Aperçu de démonstration complété (cohérent avec les commandes et le tableau de bord de démonstration, dont les chiffres de réservation sont corrigés), écritures et partage refusés. Non-régression M4, M5, M6.1 : suite complète. 215/215 tests Node. `tsc --noEmit` : 0 erreur (2026-11-28). Aucune dépendance ajoutée. **Décisions attendues** : anomalies du Web (analyse des demandes additionnant des unités, archivage absent de la carte, unités différentes catalogue / productions, confirmation d'ouverture, quantité minimale sans champ), liens des notifications de campagne et de production, photos (`expo-image-picker`) et calendrier natif, validation des lots. |
| **CORRECTIF-M6-WEB-MOBILE** | **Mission corrective transversale Web + Mobile : anomalies A1 à A5 et B1 à B5 relevées aux lots M6.1, M6.2 et M6.3** | ✅ **ESSAYÉES SUR LE WEB (COMPTES DE TEST) ET SUR EXPO GO LE 2026-11-29, FONCTIONNEMENT CONFIRMÉ ; TESTS ET TYPESCRIPT WEB ET MOBILE RÉUSSIS ; A1 PARTIELLEMENT CORRIGÉE (MIGRATION NON EXÉCUTÉE, REPRISE PRÉVUE) (LOCAL, NON COMMITÉ)** | ADR-083 ; guide mobile §7.15. A1 champ de date retiré du Web (colonne absente ; migration proposée) ; A2 demandes refusées exclues à chaque lecture (Web et mobile) ; A3 plus de « Grossiste » supposé ; A4 rôle lu dans `company_members` ; A5 plus de pays ni de province supposés à l'affichage du Web et du mobile ; B1 analyse des demandes d'une production par unité ; B2 bouton « Archiver » sur la carte de production ; B3 liste d'unités unique (catalogue, productions, demandes, Web et mobile) ; B4 confirmation « Ouvrir la campagne ? » pour un brouillon ; B5 champ « Quantité minimale par commande » (> 0, ≤ quantité mise en vente, 1 par défaut), contrôlé aussi en modification. Tests Web 156/156 (16 ajoutés), tests mobiles 218/218 (3 ajoutés). TypeScript mobile 0 erreur ; Web : 2 erreurs de la première passe corrigées, vérification ciblée 0 erreur, puis passe complète relancée à la clôture : 0 erreur. **Décisions attendues** : migration `estimated_delivery_date` puis reprise de A1 sur le Web et le mobile (enregistrement, lecture, affichage ; guide mobile §4.1) ; arbitrages A5 (identifiant de pays fixe de `createProductionDemandAction`, typologie « wholesaler » attribuée en silence à l'onboarding, présélections COD et « wholesaler ») — rendus et appliqués le 2026-11-29 (ligne MISSION-A5-PAYS-TYPE-REVENDEUR) ; harmonisation éventuelle des anciennes unités « sac 50kg ». |
| **MISSION-A5-PAYS-TYPE-REVENDEUR** | **Mission A5 : pays des demandes sur production, type de revendeur explicite, pays et province sans présélection (Web + Mobile)** | 🟡 **RÉALISÉE ET VÉRIFIÉE PAR LES TESTS LE 2026-11-29 ; EN ATTENTE DE VALIDATION ET D'ESSAI PHYSIQUE (LOCAL, NON COMMITÉ)** | ADR-083 (« Mission A5 — finalisation ») ; business-rules.md BR-DEM-05, BR-RES-04, BR-GEO-04 ; guide mobile §7.16 et §4.1. `createProductionDemandAction` : identifiant de pays fixe retiré, pays réel de la société sinon refus avant écriture, plus de reprise silencieuse de la province du profil. Inscription : type de revendeur absent ou invalide refusé avec un message (Web `completeOnboardingAction`, mobile `buildOnboardingSubmission`), aucun type présélectionné ; modification du profil : type enregistré repris, sinon choix exigé ; profils existants inchangés. Formulaires : états « Sélectionner un pays » / « Sélectionner une province », plus de COD ni de première province ; valeur enregistrée proposée avec mention de provenance (`GeographySelector`, `DemandFormModal`, `ProductionDemandModal`, `DemandResponsesModal` ; mobile `GeographyFields`, `DemandForm`, demande sur production, commande depuis une proposition). Tests Web 172/172 (16 ajoutés), mobiles 228/228 (10 ajoutés), TypeScript Web complet et mobile 0 erreur. **Reste côté base (non modifié)** : repli `'wholesaler'` dans `complete_user_onboarding` et valeur par défaut de `resellers.reseller_type` ; migration proposée, non exécutée. |
| **AUDIT-INTEGRATION-SUPABASE** | **Audit complet et préparation de l'intégration Supabase de Radiza (Web + Mobile), en lecture seule** | 🟡 **AUDIT RÉALISÉ LE 2026-11-29 ; RECOMMANDATIONS NON APPLIQUÉES ; DÉCISIONS DU PORTEUR DU PROJET ATTENDUES** | ADR-084 ; `docs/supabase-integration-audit.md`, `docs/supabase-integration-roadmap.md`. 15 constats de sécurité (S-01 à S-15), dont S-04, nouveau et de gravité élevée (écritures directes des revendeurs sur `demands`) ; tableau des migrations, état documenté et état réel séparés (seul relevé de la base : 2026-11-24) ; procédure sécurisée en sept étapes ; migrations proposées MP-1 à MP-7, non écrites ; cartographie des fonctionnalités, tables, RPC et canaux ; architecture cible (lecture sous RLS, RPC pour les écritures porteuses de règles, route `/api/mobile/v1` seulement pour un secret serveur) ; 9 phases, 34 lots, 28 à 42 missions. **Première mission recommandée** : sauvegarde complète et relevé de l'état réel en lecture seule. Aucun fichier source modifié, aucune migration, aucune opération Supabase, aucun déploiement, aucune commande Git. |
| **REVISION-FEUILLE-DE-ROUTE-SUPABASE** | **Révision et consolidation de la feuille de route d'intégration Supabase (Web + Mobile), mission documentaire** | 🟡 **RÉVISÉE ET COMPLÉTÉE LE 2026-11-30 ; EN ATTENTE DE VALIDATION ; AUCUNE RECOMMANDATION APPLIQUÉE ; DÉCISIONS D-01 À D-28 ATTENDUES** | `docs/supabase-integration-roadmap.md`, qui remplace la version du 2026-11-29 (audit ADR-084 inchangé). Corrections principales : rapprochement C1 avant la 034 (le script C1-A exige exactement 14 lignes d'historique) ; sauvegarde distinguée de la preuve de restauration (`pg_restore --list` ne prouve que la lisibilité ; restauration locale proposée) ; copie des sauvegardes hors du disque du poste ; projet unique de l'ADR-076 maintenu sous conditions pendant l'intégration, complété par un banc local restauré (second projet indisponible au plan actuel), et seulement tant que le projet ne contient ni utilisateur réel ni donnée métier réelle, l'environnement d'essai durable étant à décider avant la mise en service ; portes G0 à G5 ; séquencement sans rupture (035 → Web W1 → 036 ; MP-3a → Web W2 → MP-3b ; MP-7a → MP-7b) ; fiches MP-1 à MP-7 en neuf rubriques ; revue des fonctions `SECURITY DEFINER` ; erreurs du mobile alignées sur le contrat existant ; `radiza://` non validable dans Expo Go ; phases 0 à 8 en neuf rubriques ; 21 à 26 missions au lieu de 28 à 42 ; 25 contradictions et omissions relevées (§20), dont 6 par la mission complémentaire. **Mission complémentaire du même jour** : fuseau de référence de la date de livraison estimée (§8.9 ; décision D-12 laissée au propriétaire, aucun fuseau imposé) ; périmètre, protection et destruction de la restauration locale R1 (§5.4, §5.7, §5.8) ; scénarios W2 et MP-1 (§9.5) ; fin de l'environnement unique dès les premières données réelles (§12.3). **Prochaine mission recommandée** : 0-I, kits de sauvegarde, de restauration et de relevé, sans accès à la production. Aucun fichier source modifié, aucune migration, aucune opération Supabase, aucun déploiement, aucune commande Git. |
| **MISSION-0-I-KITS-SUPABASE** | **Kits de sauvegarde, de restauration locale, de relevé et de revue `SECURITY DEFINER`, sans accès à Supabase** | ✅ **VALIDÉE PAR LE PORTEUR DU PROJET LE 2026-12-03 (KITS ESSAYÉS EN LOCAL LE 2026-12-01 ; LOTS A1 À A5 RÉALISÉS ET VALIDÉS)** | ADR-085 ; `D:\radiza-kits-supabase\` (hors dépôt, commencer par `00-LISEZMOI.md`). PostgreSQL 17.11 portable extrait sur D:, sans installation. 156 essais locaux sur 156 (A 39, B 42, C 42, D 17, scripts communs 16) ; banc supprimé. Restent à vérifier sur les vrais systèmes : connexion, restauration de la vraie archive, SQL Editor, Storage, second support, chiffrement. Observations OBS-1 à OBS-3 non corrigées. **Blocages avant la sauvegarde** : volume chiffré à créer (D-01), second support sur un autre disque physique à choisir (C: et D: sont sur le même disque), place à libérer sur C: (0,2 Go le 2026-12-01). **Suite** : lot 0.1b par le porteur du projet, puis mission 0-II avec deux autorisations distinctes. **Validation et suivi du 2026-12-03** : les blocages ci-dessus ont été levés par le lot 0.1b, et la restauration a été prouvée par le lot 0.1c. Kit C corrigé pendant la préparation du lot 0.2b : le relevé 10 ne lit plus aucun message `pg_cron`, et une commande contenant un motif sensible est remplacée par son empreinte. Le banc crée maintenant `prod_imitee`. Kit rescellé. |
| **LOT-0.1b-SAUVEGARDE-SUPABASE** | **Sauvegarde complète du projet Supabase avec le kit A (A1 à A5)** | 🟢 **A1 À A5 TERMINÉS LE 2026-12-03 ; RESTAURATION PROUVÉE PAR LE LOT 0.1c (2026-12-03)** | Sauvegarde `2026-12-02_225833Z` dans le conteneur chiffré `D:\radiza-chiffre\radiza-sauvegardes.vhdx` (BitLocker, monté en `R:`). A1 réussi le 2026-12-02 (accès en lecture seule, `verify-full`). A2 et A3 réussis (code 0) : 67 tables, 896 lignes. A4 : 18 fichiers Storage sur 18 conformes (`public-assets`, 13 496 082 octets ; `private-documents` vide). Fiches de configuration (inventaire, Auth, Security Advisor) remplies en partie, validées par le porteur du projet puis scellées le 2026-12-03 ; A3 relancé conforme (13 contrôles sur 13). **A5** : copie du conteneur dans `D:\radiza-chiffre\copies\2026-12-03\`, SHA-256 identique à l'original (`83ce367c778d254bc5b2c33ee1b1f016ecacf7a30ee6e66d182873f12a37dbab`, 339 738 624 octets) ; le transfert vers le téléphone Android de 256 Go du porteur du projet, second support, sera effectué ultérieurement par ses soins. Aucune écriture sur Supabase. **Suite** : mission 0-II (restauration locale R1 et relevé de la production), avec deux autorisations distinctes. |
| **LOT-0.1c-RESTAURATION-LOCALE** | **Mission 0-II, volet restauration : intégrité et restauration locale R1 de la sauvegarde avec le kit B** | ✅ **VALIDÉ PAR LE PORTEUR DU PROJET LE 2026-12-03 ; CRITÈRES 2 ET 3 DE R1 VALIDÉS LE MÊME JOUR APRÈS B3 (QUATRE CRITÈRES SUR CINQ) ; CRITÈRE 5 (DESTRUCTION) REPORTÉ** | Sauvegarde `2026-12-02_225833Z` restaurée en entier (variante complète, D-02) le 2026-12-03, sur PostgreSQL 17.11 local écoutant sur `127.0.0.1:54330` seulement, dans le volume chiffré `S:` (`D:\radiza-chiffre\radiza-restauration.vhdx`, BitLocker), dossier `S:\r2`. B1 et B2 réussis (code 0) : 903 entrées sur 1 091 restaurées en une seule transaction, 0 erreur, 0 entrée non prévue ; **62 tables et 771 lignes identiques à l'archive** (nombre et contenu) et au rapport A3 ; 5 tables exclues par conception (125 lignes : `pg_cron`, Realtime, Vault) ; **16 contrôles structurels conformes** ; droits cohérents avec la fiche 17 (8 fonctions `SECURITY DEFINER` exécutables par `anon`, 28 par `authenticated`). Premier essai (`S:\r1`) arrêté en B1 par un problème d'encodage de la console (BOM sur l'entrée standard), sans aucune donnée restaurée ; kit non modifié. Aucune connexion à Supabase ; sauvegarde inchangée, vérifiée avant et après. Rapport : `docs/mission-0-II-restauration-locale-report.md`. **Décisions du porteur du projet (2026-12-03)** : `S:` reste monté et déverrouillé, `S:\r1` et `S:\r2` sont conservés jusqu'à la fin de B3 ; `B4 -Detruire`, la suppression du VHDX et l'écriture dans le journal des restaurations sur `R:` ne sont pas autorisés à ce stade ; pas d'effacement du fichier d'échange de Windows. **Reste** : critères 2 et 3 de R1 (relevé de la production avec le kit C, lot 0.2b, puis comparaison B3), puis lots 0.2c et 0.3 et porte G0. |
| **LOT-0.2b-RELEVE-PRODUCTION** | **Mission 0-II, relevé de l'état réel de la production en lecture seule (kit C, C1 puis C2)** | ✅ **RELEVÉ RÉALISÉ ET SCELLÉ LE 2026-12-03 ; 5 ÉCARTS DE PLATEFORME CLASSÉS CONNUS PAR LE PORTEUR DU PROJET ; B3 EXÉCUTÉ (CODE 0) ET VALIDÉ** | **Vérification et lancement** : kit C vérifié en entier puis corrigé à la demande du porteur du projet ; le relevé 10 ne lit plus aucun message `pg_cron`. Poste réévalué « suffisamment sain » par le porteur du projet, puis C1 autorisé explicitement. Après un redémarrage, R: et S: ont été remontés par lui. Le lanceur `D:\radiza-mission-0-II\lancer-C1.ps1` a fait ses contrôles sans connexion ; le mot de passe a été tapé par le porteur du projet. **Relevé** `R:\sauvegardes-radiza\releves\2026-12-03_094708Z` : C1 code 0 (17 relevés en transaction `READ ONLY`, une connexion, PostgreSQL 17.6) ; contrôle de non-divulgation 0 ; mot de passe absent des fichiers et de l'historique ; scellé (20 fichiers, `SHA256SUMS.txt` `dd3ed7fd…6243`). **C2** : code 3 avec 5 écarts nouveaux, tous identiques dans la copie restaurée, donc antérieurs à la sauvegarde. Ce sont 3 droits par défaut de `postgres` pour lui-même et 2 déclencheurs de Supabase Storage sur `storage.objects`. Le porteur du projet les a classés comme connus, avec leur origine et des valeurs figées dans `ecarts-connus.json` (15 règles). Après ce classement, C2 donne le code 0 sur une copie temporaire. Tous les contrôles sont conformes (C1 14/10, R-2, déclencheur d'inscription, RLS sur 24 tables, 035 absente, tâche sans échec). Essais 156/156 ; kit rescellé (85 fichiers, `a135d538…0575`). Aucune écriture en production ; sauvegarde inchangée. L'application a servi depuis la sauvegarde (déclaration du porteur du projet). Rapports : `docs/lot-0.2b-preparation-releve-report.md`, `docs/lot-0.2b-releve-production-report.md`. **Suite** : B3 (`docs/mission-0-II-B3-preparation-report.md`), sur validation séparée, puis 0.2c et 0.3 et porte G0. **B3 (2026-12-03, sans connexion)** : la copie restaurée est identique au relevé de la production, avec le code 0 et 17 catégories sans écart (structure, droits, 51 fonctions, 62 tables et 771 lignes de chaque côté, fichiers Storage). Les 22 listes `varchar` de forme équivalente sont neutralisées. B3 a reçu une copie vérifiée des 17 fichiers JSON, car le bilan du lanceur, présent dans le dossier scellé, n'est pas lisible par le comparateur. Les entrées, le relevé scellé et la sauvegarde sont inchangés. Résultat scellé (`S:\r2\sorties\rapport\comparaison-structure`, `0b7f456b…`). **Validé par le porteur du projet** : critères 2 et 3 de R1 validés. Aucune ligne n'a été ajoutée ni supprimée en production entre la sauvegarde et le relevé. Rapport : `docs/mission-0-II-B3-resultats-report.md`. **Éléments temporaires** : B4 non lancé ; `S:\r1`, `S:\r2`, `S:` et R: conservés tels quels, jusqu'à une décision après 0.2c et la vérification des éléments de G0. |
| **SEANCE-1-G0** | **Séance 1 (sauvegarde, relevé, comparaison, copie sur D:, en lecture seule) et porte G0** | ✅ **SÉANCE 1 EXÉCUTÉE ET VALIDÉE LE 2026-12-07 ; G0 FRANCHIE LE 2026-12-07 (RÉSERVES E-01 À E-03 ACCEPTÉES, NON RÉSOLUES)** | ADR-088, ADR-089 ; pilotage § 18 à § 20 ; `docs/seance-1-verification-production-procedure.md`. Sauvegarde `2026-12-07_024252Z` (A2 et A3 code 0, Storage 18 / 18, configuration scellée) ; relevé `2026-12-07_030603Z` (C1 0, C2 0) ; comparaison au 2026-12-03 : lignes Auth seulement, expliquées ; copie du conteneur sur D: (H1 = H2 = H3). D-01 : aucun support indépendant, copies sur D: non indépendantes, risque accepté. G0 n'autorise aucune opération par elle-même. |
| **SEANCE-2-MIGRATIONS-PRODUCTION** | **Séance 2 : C1-A, C1-B, 034, 037 et 035 appliquées en production** | ✅ **TERMINÉE LE 2026-12-10 (DÉCLARÉE PAR LE PORTEUR DU PROJET) ; HISTORIQUE DE 37 LIGNES POUR 37 FICHIERS ; G1 FRANCHIE LE 2026-12-10 (ADR-091) ; D-08 RENDUE ; SÉANCE 3 OUVERTE (ÉTAPES LOCALES)** | ADR-090 ; `docs/seance-2-migrations-production-report.md` ; pilotage § 21. Exécution par `execute_sql` (décision du 2026-12-08), sauf la 037 et le test d'accès de la 035, exécutés par le porteur du projet dans le SQL Editor (le connecteur refuse `DROP` et `DELETE`). Constats fermés : S-14, S-02, S-03, S-01 pour l'accès. Contrôles conformes, Web vérifié par le porteur du projet, Security Advisor inchangé. **C2 du 2026-12-10 ni conforme ni validé** (exception accordée ; référence à reconstruire sur décision séparée). Sauvegardes des 2026-12-08, 09 et 10 vérifiées ; copie du conteneur sur D: le 2026-12-10 (H1 = H2 = H3 `a0d73b25…32af`). Aucune sauvegarde après la 035. Suite : G1 (validation écrite), séance 3 (W1 : build, déploiement, recette) préparée dans `docs/seance-3-deploiement-w1-procedure.md`, non commencée. |

| **SEANCE-3-W1-LOCAL** | **Séance 3 (W1) : étapes locales, sauvegarde après la 035, essai local, diagnostic S-06, inventaire de W1** | 🟢 **ÉTAPES LOCALES TERMINÉES (2026-12-10 ET 2026-12-11) ; W1 PUBLIÉE LE 2026-12-12 PAR LE PORTEUR DU PROJET (FUSION `6b7988e`, PR N° 5) ; CONTRÔLE APRÈS W1 CONFORME ; RECETTE WEB VALIDÉE PAR LE PORTEUR DU PROJET, PROFIL ET ADRESSE PUBLIQUE EN RÉSERVE ; LOTS P, 6B, 7, FINITIONS ET A5 À VALIDER (ADR-094)** | Pilotage § 22.5 et § 22.6. Copie neuve `D:\radiza-build-w1` identique à l'original ; 3 tests corrigés pour l'état d'après la séance 2 (autorisation), 190/190 ; build officiel réussi le 2026-12-10 (23:20–23:23 UTC, option B : lancement à 2,5 Go de marge ; code 0 ; 54 routes conformes à `src/app` ; aucun secret serveur dans `.next/static`). Sauvegarde `2026-12-11_114757Z` : A1, A2, A3, A4 code 0, 69 tables, 962 lignes, historique 37 lignes, fiches validées par le porteur du projet et scellées, copie du conteneur sur D: identique (`f5790641…e037`). Essai local `next start` en visiteur conforme ; anomalies mineures non corrigées : `Referrer-Policy` de `/auth/confirm` remplacé par la configuration générale, erreur serveur sur `/dashboard/reseller` sans session ; essai connecté du porteur du projet fait sur `next dev` (port 3001), pas sur le build. `docs/s06-middleware-diagnostic.md` (recommandation : publier W1, puis lot S-06 dédié avant G5) ; `docs/w1-inventaire-lots.md` (5 lots en attente de validation ; seule route nouvelle : `/auth/confirm`). Décisions du 2026-12-11 (ADR-092, pilotage § 22.7) : S-06 option A (lot dédié avant G5), lots de W1 option A (validation pendant la recette en ligne) ; A-1 et A-2 corrigées en local (`next.config.mjs`, `src/app/dashboard/reseller/page.tsx`, test `w1EssaiLocalAnomalies`), copie resynchronisée identique, 196/196. Nouveau build le 2026-12-11 (12:24–12:27 UTC, applications fermées par l'agent sur demande) : code 0, `BUILD_ID` `rU95gk-jKMsPeJW1U0T0_`, 54 routes, aucun secret serveur ; essai local ciblé : A-1 et A-2 conformes, aucune erreur serveur ; l'ancien build est conservé. Étapes locales terminées. Procédure de publication préparée, non exécutée : `docs/w1-publication-procedure.md` (pilotage § 22.8). Node 24.x retenu pour Vercel (ADR-093) ; build de vérification avec Node 24.22.3 portable réussi (`BUILD_ID` `a_PcpPeAcAUSIRz9HjLmS`, aucun écart à l'essai local ; pilotage § 22.9). Dépôt GitHub rendu privé par le porteur du projet (2026-12-11). Push et fusion préparés, non exécutés (pilotage § 22.10, procédure § 9 à 11) : commit W1 de 408 entrées vérifié avec Git en lecture seule, aucun conflit attendu avec `main`, migrations 37 = 37, aucun secret ; identité Git locale à corriger avant le commit. Opérations Git et fusion : par le porteur du projet. **2026-12-12 (ADR-094, pilotage § 23.1 et § 23.2)** : W1 publiée (commit `eb97573`, fusion `6b7988e`, arbre identique) ; « Current » et Node.js 24.x confirmés par le porteur du projet ; contrôle après W1 conforme (A-1 en ligne, notes privées et dépôts refusés aux visiteurs, Security Advisor inchangé, 036 non appliquée). Correction : `c0b4889` avait déjà été fusionné le 2026-11-20 (PR n° 4, `0bff73a`, point de retour arrière probable). Corrigés : procédure W1 § 0, 3, 9, 10 et 11 ; pilotage § 22.10 ; feuille de route (D-21). Recette Web déclarée par le porteur du projet : campagnes, commandes, QR, annulation, notes privées, demandes. |
| **MOBILE-G2** | **Radiza Mobile : porte G2, première connexion à Supabase en consultation (verrou des écritures, D-21, configuration locale)** | 🟢 **G2 VALIDÉE (2026-12-12, ÉTAT 3 SUR 3, ADR-095) ; RECETTE DE CONSULTATION TERMINÉE ; ÉCRITURES MOBILES TOUJOURS VERROUILLÉES (LOCAL, NON COMMITÉ)** | ADR-094 ; guide mobile § 7.17 ; pilotage § 23. G2 autorisée le 2026-12-12 : « première connexion mobile contrôlée à Supabase, avec les comptes et données de test existants ». Verrou des écritures `writeGate.ts` : lectures, session et 3 fonctions de lecture ; tout le reste est refusé avant l'envoi. `UNMASKED_CODES`. D-21 validée : l'aperçu se ferme dès qu'une session réelle existe, et le retour d'Android n'y ramène pas. Audit du schéma de production : 110 appels conformes, 46 relations, 5 fonctions absentes attendues, aucun chemin direct. Suite mobile 360/360, TypeScript 0 erreur. `mobile/.env.local` créé par script depuis le `.env.local` du Web : 3 variables, valeurs jamais affichées, aucun secret ; vérificateur sans alerte ; fichier ignoré par Git. Expo non lancé par l'agent. Séance d'essai faite par le porteur du projet le 2026-12-12 (Société et Revendeur, « Tout fonctionne comme prévu ») ; journaux Supabase analysés (pilotage § 24.1) : 144 requêtes du mobile, uniquement des lectures, connexions, déconnexions et 2 fonctions autorisées, aucune écriture, aucune erreur ; G2 validée (ADR-095). Observations O-1 à O-4, aucune bloquante. Risques S-04, S-06, S-09, S-10 et S-12 non résolus par le verrou (G3, G5). |
| **PHASE3-038** | **Phase 3, lot 1 : migration 038 (S-09, S-10, OBS-1 à OBS-4) appliquée en production** | 🟢 **038 APPLIQUÉE, CONTRÔLÉE ET VALIDÉE (2026-12-13) ; HISTORIQUE 38 LIGNES = 38 FICHIERS ; 3 CONTRÔLES WEB DU PORTEUR DU PROJET CONFORMES** | ADR-096 ; pilotage § 24.2 et § 24.3. Relecture du schéma réel avant application : 0 écart sur 13 fonctions ; D-10 : 0 campagne en défaut sur 18. Banc complet de la chaîne (037 → MP-3b) : conforme, retours arrière d'empreinte identique. Exception à D-01 accordée par écrit (aucune sauvegarde datée du jour trouvée ; appui sur la sauvegarde du 2026-12-11 et sur le retour arrière). Application par `execute_sql` sans erreur ; empreintes « après 038 » 7/7 ; test d'accès : fuites S-09 et S-10 fermées, non-régressions conformes, aucune écriture ; Security Advisor et journaux sans changement ni erreur. Validation fonctionnelle (pilotage § 24.4) : fiches de production côté Revendeur, proposition côté Société, recherche d'une commande par numéro, tous conformes ; commande depuis une proposition et création de campagne non essayées (écritures), couvertes par le banc seulement. Suite : lots A à D (pilotage § 24.5). |
| **PHASE3-LOT-A** | **Phase 3, lot A : MP-6 (S-12, zones de livraison visibles de tous)** | 🟢 **MP-6 APPLIQUÉE ET CONTRÔLÉE EN PRODUCTION (2026-12-13, ADR-097) ; S-12 FERMÉ ; HISTORIQUE 39 LIGNES = 39 FICHIERS ; LOT A TERMINÉ** | Pilotage § 24.6 à § 24.8. Exécution du 2026-12-13, dans l'ordre autorisé : sauvegarde du jour `2026-12-13_024406Z` faite par l'agent (mot de passe saisi par le porteur du projet ; A1 à A4 conformes ; configuration remplie et scellée ; A3 code 0) ; trois contrôles préalables conformes (fuite confirmée : 22 zones visibles de tous, dont 19 de campagnes non actives) ; MP-6 appliquée par `execute_sql` à 02:49:54 UTC ; contrôles après conformes (relecture 0 écart avec l'état attendu ; visiteur 3 zones = zones actives, revendeur 3 = attendu, membre 16 = attendu ; Security Advisor inchangé ; aucune erreur dans les journaux) ; historique inscrit, fichier rangé dans `supabase/migrations/` sans modification. Tests : Web 196/196 (test d'état de l'historique mis à jour pour la 038 et MP-6), mobile 360/360. Préparation : audit des lectures Web et mobile : aucune correction du code client. MP-6 récrite en `ALTER POLICY` (le connecteur refuse `DROP`), équivalence prouvée au banc (empreinte identique à la forme d'origine). Banc v2 : relecture du départ = production après la 038 (20 objets, 0 écart) ; test d'accès sur jeu d'essai : fuite S-12 reproduite avant, fermée après ; chaîne MP-6 → MP-3b conforme, aucune régression, six retours arrière d'empreinte et d'historique identiques. Scripts d'historique des six migrations restantes, avec une garde indépendante de l'ordre des lots ; test d'accès MP-6 pour la production (lecture seule). |
| **PHASE3-LOT-B** | **Phase 3, lot B : MP-2, MP-5 et correction des coordonnées des sociétés (D-P3-4)** | 🟢 **MP-2 ET MP-5 APPLIQUÉES ET CONTRÔLÉES EN PRODUCTION (2026-12-14, ADR-098) ; HISTORIQUE 41 LIGNES = 41 FICHIERS ; D-P3-4 RENDUE : V2 ; CORRECTION V2 APPLIQUÉE SUR AUTORISATION (5 / 5 / 6), 0 COPIE RESTANTE ; LOT B TERMINÉ** | Pilotage § 24.9 et § 24.10. Sauvegarde du jour `2026-12-14_014651Z` faite par l'agent (mot de passe saisi par le porteur du projet ; A1 à A4 conformes ; configuration remplie et scellée ; A3 code 0). MP-2 : contrôles préalables conformes (0 écart avec « après MP-6 », historique 39), appliquée par `execute_sql` à 01:58:23 UTC, contrôles après conformes (0 écart avec « après MP-2 », Security Advisor inchangé, journaux sans erreur), historique 40. MP-5, sous sa forme sans DROP (équivalence prouvée au banc du lot B, 0 anomalie) : contrôles propres conformes (D-10 0 sur 18), appliquée à 02:00:53 UTC, contrainte présente et validée, 0 écart avec « après MP-5 », historique 41. Fichiers rangés sans modification ; retours arrière dans `supabase/pending/`. Tests : Web 196/196 (test d'état de l'historique pour 41 fichiers), mobile 360/360. Inventaire corrigé relu en lecture seule : cohérent ; 5 e-mails, 5 téléphones, 6 sociétés ; seules les lignes 6 et 13 changent, comme prévu. Aperçu V2 : 5 / 5 / 6. Correction V2 autorisée par le porteur du projet (« fait le toi-même ») et appliquée par `execute_sql` vers 02:15 UTC, après revérification de la sauvegarde sur R: : bilan conforme (5 / 5 / 6) ; inventaire relu après : 0 copie, coordonnées propres intactes (1 e-mail, 1 téléphone), 5 e-mails et 5 téléphones vides ; journaux sans erreur (pilotage § 24.12). Erreur d'une fiche scellée du 2026-12-13 consignée au journal des sauvegardes. |
| **PHASE3-LOT-CD** | **Phase 3, lots C (MP-3a, MP-4) et D (W2, MP-3b)** | 🟢 **LOTS C ET D TERMINÉS : MP-3a, MP-4 (ADR-099) ET MP-3b (ADR-100) APPLIQUÉES ET CONTRÔLÉES EN PRODUCTION LE 2026-12-14 ; W2 VÉRIFIÉE ; HISTORIQUE 44 LIGNES = 44 FICHIERS** | Pilotage § 24.11, § 24.13 et § 24.14. Préparation : MP-3a, MP-4 et MP-3b sans `DROP` ; banc `banc-phase3-lotCD.ps1` sur l'image exacte de la production après MP-5 : 0 anomalie. Lot C (« lance le lot C, fait la sauvegarde toi-même ») : sauvegarde `2026-12-14_022501Z` faite par l'agent ; MP-3a à 02:32:23 UTC (Security Advisor 1 / 41 / 1, les quatre avertissements voulus) ; MP-4 à 02:36:53 UTC (`SECURITY INVOKER`) ; relectures sans écart, journaux sans erreur, 43 lignes. Lot D (« garde les messages, lance le lot D ») : journaux de l'API sans aucune requête `/rest/v1` depuis MP-3a (pas d'usage réel) ; cache de l'API rechargé seul (42 puis 43 fonctions) ; audit : le Web n'écrit directement que si la fonction manque, les seuls écrivains de `demands` en base sont `SECURITY DEFINER` ; critère « W2 vérifié » rempli ; MP-3b à 02:54:53 UTC après revérification de la sauvegarde (0 écart avec « après MP-3b », `authenticated=rdm`, Advisor inchangé, 44 lignes). Tests : Web 196/196 (test d'état de l'historique pour 44 fichiers), mobile 360/360. Reste : recette de W2 au premier usage réel ; décision sur G3 ; prochain lot Web (commentaires et chemin direct devenus inutiles). |
| **LOT-E** | **Lot E : nettoyage Web et mobile, signatures, documents de sécurité ; plan G3** | 🟢 **VALIDÉ ET DÉPLOYÉ LE 2026-12-14 PAR LE PORTEUR DU PROJET (FUSION `10b112f`, PR N° 6) ; CONTRÔLES EN LIGNE CONFORMES (ADR-101, ADR-102)** | Pilotage § 24.15. Web : chemins directs des demandes retirés (`src/lib/actions/demands.ts`, fonctions de MP-3a seulement). Commentaires à l'état réel (12 fichiers). Signatures : référence de 41 fonctions et `rpcSignatures.test.ts`, 50 appels nommés, aucun écart. `security-rules.md` et audit à jour. Tests : Web 203 / 203, mobile 360 / 360, `tsc` 0 / 0. Plan d'exécution de G3 : R-1 recette de W2, R-2 décision, R-3 D-G3-1, puis G3-1 (demandes, campagnes), G3-2 (modification de campagne), G3-3 (autres écritures). Verrou mobile inchangé. Rien en production. |
| **G3-1-PREP** | **Préparation de G3-1 : écritures mobiles des demandes et des campagnes ; environnement d'essai** | 🟡 **PRÉPARÉE EN LOCAL LE 2026-12-14 (ADR-102), EN ATTENTE DE VALIDATION ; G3-1 NON ACTIVÉE** | `docs/g3-1-preparation.md` ; pilotage § 24.16. Fonctions de G3-1 examinées : signatures et droits conformes à la production. Politique `G3_1_WRITE_POLICY` préparée et non branchée (8 fonctions, `campaigns.status` seulement) ; politique en vigueur : G2. Tests : mobile 367 / 367, Web 203 / 203, `tsc` 0 / 0. Batterie `g3_1_ecritures_mobile_test.sql` 39 / 39 au banc de l'image de la production, faille simulée détectée, 0 anomalie. Banc sur copie restaurée préparé, non exécuté. 15 scénarios Expo Go. Environnement d'essai : aucune place gratuite libre ; option A (pause de l'autre projet, 0 $) ou B (organisation Pro dédiée, environ 25 $ par mois). Décisions attendues : D-G3-1, création du projet d'essai, R-1, R-2, D-G3-2. |
| **ESSAI-RADIZA** | **Environnement d'essai `radiza-essai` ; contrôles G3-1 sur l'essai ; préparation de la recette** | 🟡 **ENVIRONNEMENT CRÉÉ ET CONFORME LE 2026-12-14 (ADR-102, SUITE) ; CONTRÔLES G3-1 39 / 39 SUR L'ESSAI ; G3-1 NON ACTIVÉE ; COMPTES D'ESSAI ET RECETTE EN ATTENTE** | Pilotage § 24.17 ; `docs/g3-1-preparation.md` § 6.4 à § 8. CHARIS MINISTRIES en pause ; `radiza-essai` (`ptbzpnizrjbsmehwhvby`, `eu-central-1`, PostgreSQL 17.12, offre gratuite) conservé pour les développements futurs. 44 migrations appliquées par `psql` depuis le poste, historique de 44 lignes ; empreinte identique à la production hors écarts connus n° 2, 3 et 4 ; tâche de clôture inactive. `.env.development.local` du Web et du mobile : `next dev` et Expo Go visent l'essai, `next build` la production ; Cloudinary neutralisé ; `.env.local` non modifiés. Security Advisor : essai 1 / 38 / 0 ; production 1 / 41 / 1, relue en lecture seule le 2026-12-14, inchangée (H-1 et H-3 confirmées, H-2 ouverte). Fiche de recette hors dépôt. Prochaines étapes : réglages Auth et comptes d'essai par le porteur du projet, activation de G3-1 sur l'essai seulement, recette T-1 à T-15. |
| **RECETTE-G3-1-ESSAI** | **Recette G3-1 sur Expo Go dans `radiza-essai` (essai seulement)** | 🟡 **RECETTE TERMINÉE LE 2026-12-15 (ADR-102, SUITE) : T-1 À T-4, T-5a ET T-6 À T-14 CONFORMES ; T-5b REPORTÉ ; RETOUR À G2 NON CONFORME AUX DEUX PREMIÈRES TENTATIVES (ÉCRITURES D'ESSAI NON PRÉVUES), CONFORME À LA TROISIÈME ; G3-1 NON ACTIVÉE EN PRODUCTION** | Pilotage § 24.18 ; `docs/g3-1-preparation.md` § 9. Refus des inscriptions revendeurs du 14/12 expliqué : 429 du service d'e-mails intégré (2 par heure, « Confirm email » maintenu), ni règle métier ni défaut ; R1 et R2 créés le 15/12. Activation temporaire de G3-1 dans `bootstrap.ts` seulement si l'URL est celle de l'essai, après sauvegarde et empreinte ; `writeGate.ts` jamais modifié (G2). T-5b reporté faute de mémoire (Web local et Expo ensemble). T-15 : fichier restauré à l'identique à 16:30:32 UTC, mais le téléphone a gardé le code chargé sous G3-1 ; 1re tentative : demande générale de R1, brouillon de 1 t sur Maïs frais et suspension d'ESSAI C-T11 acceptés ; 2e tentative, après relance d'Expo : demande générale de R1 acceptée ; 3e tentative, après arrêt forcé d'Expo Go : trois refus du verrou, aucune requête d'écriture depuis 17:09 UTC, base inchangée. Expo arrêté ; tests du verrou 18 / 18 ; `bootstrap.ts` identique à l'original (`1dc1a2f6…`). Données d'essai laissées en place comme traces (deux demandes, ESSAI C-T11 suspendue, deux notifications, brouillon de 1 t qui sature Maïs frais). Procédure de retour à G2 renforcée. Propositions non appliquées : message du 429, accents du report de date, titre des refus du verrou. Rien en production ; aucun commit, push, fusion ni déploiement. |
| **RECETTE-G3-1-ESSAI (SUITE)** | **Annulation du brouillon de 1 t créé par erreur à T-15 (essai seulement)** | 🟢 **FAIT LE 2026-12-15 À 18:03:20 UTC PAR LE PORTEUR DU PROJET, DEPUIS LE WEB LOCAL ; VÉRIFIÉ EN LECTURE SEULE** | Pilotage § 24.18.6 ; `docs/g3-1-preparation.md` § 9.4. Brouillon « Campagne Production de Maïs frais » (1 t à 30 USD) annulé par « Annuler la campagne », sans SQL : statut « annulée », enregistrement conservé ; Maïs frais revenu à 99 t engagées sur 100 ; une seule requête d'écriture, aucune notification ni entrée d'audit nouvelle. Les autres données créées par erreur restent en place comme traces (deux demandes générales, ESSAI C-T11 suspendue, deux notifications). Rien en production. |

---

## 2. BILAN DE LA PHASE AUTH-2 (URLS, CALLBACK & REDIRECTION CONNEXION)

* **Date de validation finale en production** : 2026-10-11
* **Statut de la phase** : 🟢 **VALIDÉ EN PRODUCTION (PARCOURS PRINCIPAL ET 3 CONTRÔLES VÉRIFIÉS — AVEC RÉSERVE DOCUMENTAIRE)**
* **Livrables et résultats validés en production réelle** :
  - [x] Déploiement Vercel Ready avec variable `NEXT_PUBLIC_APP_URL`.
  - [x] Résolution de l'anomalie smartphone : le lien de confirmation pointe vers l'URL publique et ne génère plus d'erreur `localhost`.
  - [x] Redirection post-confirmation vers `/login?verified=true`.
  - [x] Affichage du message de succès vert (*"Votre adresse email a été confirmée avec succès. Vous pouvez maintenant vous connecter à votre espace."*).
  - [x] Saisie manuelle des identifiants et accès effectif à l'espace utilisateur après authentification explicite.
  - [x] **Protection directe des dashboards avant connexion (Contrôle 1/3 — VALIDÉ — test manuel en production)** : Testé en navigation privée, sans session active. Les tentatives d'accès direct à `/dashboard/reseller` et `/dashboard/company` redirigent systématiquement et obligatoirement vers la page de connexion (`/login`). Absence formelle de session résiduelle.
  - [x] **Redirection correcte d'un compte société après connexion (Contrôle 2/3 — VALIDÉ — test manuel en production)** : Testé avec un compte Société existant, confirmé et valide, via connexion manuelle avec les identifiants du compte. Redirection effective vers `/dashboard/company`.
  - [x] **Gestion d'un lien de confirmation altéré (Contrôle 3/3 — VALIDÉ — test manuel en production)** : Testé dans une nouvelle fenêtre privée, sans session active initiale. Clic sur un lien altéré : affichage d'une erreur claire indiquant que le lien est invalide ou expiré, retour propre vers `/login` sans aucune création de session authentifiée. Vérification consécutive : tentative d'accès direct à `/dashboard/reseller` sans identifiants bloquée et redirigée vers `/login`.
  - [x] Suite de 10 tests automatisés validée à 100% (`test-auth2-redirects.mjs`).
  - [x] Suite de 20 tests d'isolation de session validée à 100% (`test-session-isolation.mjs`).
  - [x] TypeScript : 0 erreur (`npx tsc --noEmit`).
  - [x] Build de production Next.js certifié (38/38 routes).
* **Réserve documentaire & distinction explicite (Périmètre non testé séparément)** :
  - ⚠️ **Lien réellement expiré (token expiré dans le temps)** : Ce cas spécifique n'a pas été testé isolément en production (seul le lien altéré a été testé). Il ne doit pas être déclaré comme formellement validé de façon indépendante, bien que la logique de rejet et de verrouillage de session soit éprouvée par le scénario du lien altéré.
* **Consignes de transition** :
  - ✅ AUTH-3 (Mot de passe oublié) peut être démarrée. AUTH-2 clôturée.

---

## 2a. BILAN DE LA PHASE AUTH-3 (MOT DE PASSE OUBLIÉ & RÉINITIALISATION)

* **Date de validation finale en production** : 2026-10-11
* **Statut de la phase** : 🟢 **VALIDÉ EN PRODUCTION (6/6 CONTRÔLES — TESTS MANUELS — AVEC RÉSERVE DOCUMENTAIRE)**
* **Livrables techniques** :
  - [x] Lien « Mot de passe oublié ? » ajouté sur `/login` (→ `/forgot-password`).
  - [x] Page `/forgot-password` : formulaire de demande de récupération par e-mail, réponse générique anti-énumération de comptes.
  - [x] `requestPasswordResetAction` : appel `resetPasswordForEmail` avec `redirectTo` incluant `flow=recovery&type=recovery`, réponse générique identique quelle que soit l'existence du compte.
  - [x] Callback `/auth/callback` : détection sécurisée du flux recovery (`type=recovery` ou `flow=recovery` obligatoire) — le seul paramètre `next=/reset-password` ne suffit jamais (anti-hijack).
  - [x] Page `/reset-password` : saisie + confirmation du nouveau mot de passe, affichage/masquage, vérification serveur de la session recovery (`getUser()`), `updateUser`, `signOut scope:local`, purge cookies, redirection vers `/login?password_updated=true`.
  - [x] Bandeau de succès vert sur `/login` pour `?password_updated=true`.
  - [x] Gestion de `?error=recovery_expired` traduit en message clair sur `/login`.
  - [x] TypeScript : 0 erreur (`npx tsc --noEmit`).
  - [x] Build de production Next.js certifié (40/40 routes, dont `/forgot-password` ○ et `/reset-password` ○).
* **Résultats des contrôles manuels en production (2026-10-11)** :
  - [x] **Contrôle 1/6 — Demande de récupération** : Formulaire `/forgot-password` fonctionnel. Message de confirmation neutre affiché, sans révéler l'existence du compte (anti-énumération confirmée en production).
  - [x] **Contrôle 2/6 — Réception de l'e-mail et ouverture du lien** : E-mail de récupération reçu en production. Lien fonctionnel, redirection effective vers `/reset-password` via `/auth/callback` avec préservation de la session PKCE recovery.
  - [x] **Contrôle 3/6 — Définition du nouveau mot de passe** : Formulaire `/reset-password` fonctionnel. Mise à jour effective du mot de passe. Redirection vers `/login?password_updated=true` avec bandeau de succès vert.
  - [x] **Contrôle 4/6 — Reconnexion avec le nouveau mot de passe** : Connexion manuelle acceptée. Redirection vers le tableau de bord approprié selon le rôle du compte.
  - [x] **Contrôle 5/6 — Lien de récupération altéré** : Un lien modifié manuellement est rejeté. Aucun accès à `/reset-password` sans session recovery valide.
  - [x] **Contrôle 6/6 — Non-régression AUTH-2** : Parcours de confirmation d'adresse e-mail à l'inscription et connexion manuelle toujours pleinement fonctionnels. Aucune régression observée.
* **Réserves documentaires** :
  - ⚠️ **Expiration naturelle du token** : Le scénario d'un lien de récupération réellement périmé par délai (token expiré selon la configuration Supabase) n'a pas été testé séparément. Seul un lien altéré manuellement a été utilisé pour le contrôle 5/6. La logique de rejet est éprouvée ; l'expiration temporelle reste une réserve documentaire.
  - ⚠️ **Absence de suite de tests automatisés AUTH-3** : Aucun script `*.mjs` n'a été produit pour cette phase. Les validations sont exclusivement des tests manuels en production.
* **Consignes de transition** :
  - ✅ AUTH-3 (Mot de passe oublié) clôturée et validée en production.
  - 📋 AUTH-4 (Inscription & Onboarding Découplé) cadrée et validée au niveau documentaire.

---

## 2b. CADRAGE DE LA PHASE AUTH-4 (INSCRIPTION & ONBOARDING DÉCOUPLÉ)

* **Date de validation du cadrage** : 2026-10-11
* **Statut de la phase** : 🟢 **AUTH-4.25 TERMINÉE — BASE DE DONNÉES HOMOLOGUÉE EN PRODUCTION (Migration 26 et 9/9 tests SQL validés à 100%) — EN ATTENTE D'AUTORISATION DÉPLOIEMENT VERCEL**
* **Décisions approuvées & Orientations retenues** :
  - **Sous-étape AUTH-4.25 (Homologation de Production — 9 Tests SQL)** : 🟢 **Exécutée et validée à 100% via MCP Supabase** — Suite `phase_auth4_1_onboarding_db_test.sql` exécutée sans erreur. 9/9 tests réussis individuellement : (1) colonne `onboarding_status` conforme ; (2) contrainte CHECK rôle avec `unassigned` ; (3) contrainte CHECK statut `pending`/`completed` ; (4) triggers inscription et anti-escalade actifs ; (5) RPC `SECURITY DEFINER` + search_path ; (6) privilège EXECUTE restreint à `authenticated` ; (7) 10/10 profils historiques préservés à `completed` ; (8) privilèges colonnes PostgREST verrouillés ; (9) appel hors session rejeté avec le message exact `'Non authentifié : une session active est requise.'`. Zéro effet de bord en base.
  - **Sous-étape AUTH-4.24 (Vérification Post-Migration 26)** : 🟢 **Exécutée et validée à 100% via MCP Supabase (lecture seule)** — Migration 26 appliquée avec succès par l'utilisateur via SQL Editor. Contrôles C1 à C6 validés sans anomalie.
  - **Sous-étape AUTH-4.22 (Exécution Directe par l'Agent & Diagnostic)** : 🟢 **Exécutée** — Tentative d'exécution directe du script via `execute_sql` du MCP Supabase. Résultat : `SQL execution was cancelled` par la politique de sécurité interne du MCP qui refuse le DDL destructif (`DROP CONSTRAINT`, `DROP TRIGGER`, `REVOKE`) dans `execute_sql` (imposant `apply_migration`). Base vérifiée en lecture seule : 100% intacte (`has_onboarding_col = 0`, 10/10 profils sauvegardés et actuels). Plus petite action de déblocage : exécution manuelle dans le SQL Editor Dashboard ou fourniture de `SUPABASE_ACCESS_TOKEN`.
  - **Sous-étape AUTH-4.21 (Préparation Opérationnelle Finale de la Migration 26)** : 🟢 **Validée** — Méthode d'application définitive retenue : SQL Editor Supabase Dashboard (garantie transactionnelle native `BEGIN;...COMMIT;`). CLI local non connecté (`AccessTokenRequiredError`) et MCP `apply_migration` incompatible (ADR-040). Précontrôles minimaux ré-exécutés en lecture seule via MCP Supabase (`gonerlgkdnbdewjbebvq`) : projet `ACTIVE_HEALTHY`, table `_backup_profiles_pre_auth4` (10 profils : 1 admin, 5 company, 4 reseller), 0 colonne `onboarding_status`, 0 migration 26 appliquée, SHA-256 certifié (`f4a47871c64c088c578439e68f5ff5482129bff6c9091e6e87026ccc405adf8f`). Procédure unique en 6 étapes ordonnée.
  - **Sous-étape AUTH-4.20 (Vérification Finale MCP Supabase)** : 🟢 **Validée** — Audit technique approfondi de l'outil `apply_migration` : conflit transactionnel avec `BEGIN/COMMIT` (rupture d'atomicité API) et altération du numéro de version dans `schema_migrations` (horodatage dynamique vs `20261011000026`). Verdict : C — MCP Incompatible consigné dans l'ADR-040.
  - **Sous-étape AUTH-4.19 (Exécution Contrôlée de la Migration 26)** : 🟡 **Jalon 1 Validé** — Précontrôles en lecture seule exécutés avec succès via MCP Supabase (`gonerlgkdnbdewjbebvq`).
  - **Parcours cible (Option B)** : Découplage strict entre la création de compte rapide (identifiants minimaux : e-mail, mot de passe, nom complet) et l'onboarding métier obligatoire avant tout accès au dashboard.
  - **Ordre de la feuille de route d'authentification** : AUTH-4 (socle onboarding), puis AUTH-5 (Google OAuth), puis AUTH-6 (Apple OAuth).
  - **Statut de Google et Apple** : Phases ultérieures distinctes. Aucun travail Google ou Apple n'est autorisé pendant AUTH-4.
  - **Sous-étape AUTH-4.1 (Schéma SQL, Rôle unassigned, RPC & Triggers)** : 🟢 **Préparation technique et corrections de sécurité locales terminées** (fichiers `20261011000026_auth_onboarding_and_provisional_role.sql` et `phase_auth4_1_onboarding_db_test.sql` corrigés avec durcissement strict du Test 9, audit de sécurité et atomicité validés). ⚠️ **Non exécuté sur la base de données de production — En attente d'homologation et d'autorisation expresse**.
  - **Sous-étape AUTH-4.2 (Middleware SSR & Verrouillage d'Accès)** : 🟢 **Implémentée et validée localement** — TypeScript 0 erreur, Build ✓ 41/41 routes. ⚠️ **Non testée en production (dépend de l'exécution préalable de la migration SQL 26)**.
  - **Sous-étape AUTH-4.3 (Interface UI/UX /onboarding & Server Action)** : 🟢 **Implémentée et validée localement** — Formulaire interactif (`OnboardingForm`), sélection Société / Revendeur avec cartes Radiza, intégration `GeographySelector` officiel, Server Action `completeOnboardingAction` appelant la RPC `complete_user_onboarding` (`SECURITY DEFINER`), protection anti-double soumission (`SubmitButton`), affichage dynamique d'erreurs, TypeScript 0 erreur, Build ✓ 41/41 routes. ⚠️ **Non testée en production (dépend de la migration SQL 26)**.
  - **Sous-étape AUTH-4.4 (Recette Intégrale Locale & Homologation)** : 🟢 **Exécutée et validée localement** — Suite automatisée `scripts/test-auth4-onboarding-matrix.mjs` validant les 15 scénarios d'audit (28/28 tests réussis à 100%), non-régression AUTH-2 validée (10/10 tests réussis), isolation des sessions validée (20/20 tests réussis), TypeScript 0 erreur, Build Next.js 41/41 routes certifié. Suite SQL de 9 contrôles prête pour la recette Supabase.
  - **Sous-étape AUTH-4.7 (Précontrôles & Sauvegarde Ciblée de Production)** : 🟢 **Exécutée et validée sur Supabase distant** — Projet `gonerlgkdnbdewjbebvq` vérifié (10 profils réels : 1 admin, 5 company, 4 reseller), table `public._backup_profiles_pre_auth4` créée avec succès (10/10 profils sauvegardés, parité 1:1 exacte).
  - **Sous-étape AUTH-4.8 (Audit Final Avant Migration)** : 🟢 **Exécutée en lecture seule** — Sauvegarde distante confirmée (10 lignes, 0 divergence), mécanisme MCP audité, compatibilité DDL vérifiée, plan de récupération sans suppression de profils formalisé, ordonnancement strict DB $\rightarrow$ Vercel validé. ⚠️ **Migration 26 NON appliquée, Vercel NON déployé, en attente de décision humaine.**
  - **Sous-étape AUTH-4.9 (Levée des Deux Dernières Réserves)** : 🟢 **Exécutée en lecture seule** — Audit technique de l'encapsulation transactionnelle de `apply_migration` (garanties Postgres DDL vs limites non documentées de l'imbrication dans l'API MCP), proposition de validation hors production, formalisation du plan de récupération à zéro perte de données (maintien de `unassigned` et `onboarding_status`), vérification formelle de la suite de 9 tests SQL (`phase_auth4_1_onboarding_db_test.sql`) sans risque de faux succès et avec zéro écriture résiduelle. ⚠️ **Aucune migration exécutée, aucune donnée modifiée, aucun déploiement.**
  - **Sous-étape AUTH-4.10 (Finalisation Plan Récupération & Procédure Dashboard)** : 🟢 **Exécutée en lecture seule** — Correction du `GRANT UPDATE` global (non nécessaire), interdiction formelle de la réactivation du trigger migration 10 en coexistence avec `onboarding_status`, analyse des conséquences de désactivation du trigger anti-escalade et de la RPC, procédure opératoire Dashboard Supabase en 9 étapes (contrôles préalables, critères succès/échec, INSERT manuel dans l'historique CLI — à remplacer par `migration repair` per AUTH-4.11, conduite à tenir sur erreur, exécution des tests SQL).
  - **Sous-étape AUTH-4.11 (Correction Finale — Historique CLI, Ordre Opératoire, Fenêtre de Transition)** : 🟢 **Exécutée en lecture seule** — (1) INSERT manuel dans `supabase_migrations.schema_migrations` retiré et remplacé par la commande officielle `supabase migration repair --status applied 20261011000026 --linked` (commande documentée Supabase CLI v2.120.0, ne modifie aucun schéma, insère uniquement la version dans le registre) ; (2) Ordre opératoire uniformisé en 7 étapes strictes (vérification → migration → contrôles → tests → rapport → autorisation Vercel → déploiement) avec barrière explicite entre tests et déploiement ; (3) Fenêtre de transition formalisée : profils `unassigned/pending` créés pendant la fenêtre sont valides, préservés intégralement, et seront servis par le middleware AUTH-4.2 vers `/onboarding` après déploiement Vercel ; (4) Vérification du script migration 26 : 300 lignes, `BEGIN` ligne 7, `COMMIT` ligne 299, aucune instruction `schema_migrations` ni boucle de synchronisation interne, protection anti-double application par `ADD COLUMN IF NOT EXISTS`, `DROP CONSTRAINT IF EXISTS`, `CREATE OR REPLACE FUNCTION`, `DROP TRIGGER IF EXISTS`. ⚠️ **PROCÉDURE PRÊTE POUR AUTORISATION HUMAINE. Aucune migration appliquée, aucune écriture distante, aucun déploiement.**
  - **Sous-étape AUTH-4.12 (Dernière Vérification — Mécanisme d'Exécution, Tests, Historique, Fenêtre)** : 🟢 **Exécutée en lecture seule** — (1) **BLOCAGE MCP confirmé** : `apply_migration` enveloppe le SQL dans sa propre transaction implicite ; les instructions `BEGIN;` / `COMMIT;` explicites du script provoqueraient une transaction imbriquée ou un conflit de protocole — MÉTHODE SÛRE UNIQUE : SQL Editor du Dashboard Supabase (copier-coller + Run) qui exécute `BEGIN;...COMMIT;` nativement en contexte PostgreSQL direct ; (2) **Audit complet des 9 tests SQL** : tests 1-8 lecture seule pure (catalogues système uniquement), test 9 exécute `PERFORM public.complete_user_onboarding(...)` dans un sous-bloc EXCEPTION — sous-bloc isolé du DO $$ externe par sa propre gestion d'erreur, aucune transaction imbrication résidu, aucune donnée persistée en cas de rejet attendu (`Non authentifié`), erreur inattendue relevée par `RAISE EXCEPTION` ; (3) Ordre opératoire définitif uniformé et barrière Vercel explicitée ; (4) Fenêtre de transition : profils `unassigned/pending` préservés intégralement, aucune suppression, aucune attribution de rôle arbitraire ; `migration repair` à autoriser distinctement après contrôles post-migration. ⚠️ **PROCÉDURE PRÊTE POUR AUTORISATION HUMAINE via SQL Editor Dashboard uniquement. Aucune migration appliquée, aucune écriture distante.**
  - **Sous-étape AUTH-4.13 (Fiche d'Exécution Finale & Procédure Opérationnelle Définitive)** : 🟢 **Exécutée en inspection locale et documentaire** — (1) Fichier `20261011000026_auth_onboarding_and_provisional_role.sql` formellement certifié (299 lignes, 12 818 octets, SHA256: `f4a47871c64c088c578439e68f5ff5482129bff6c9091e6e87026ccc405adf8f`, `BEGIN;` l.7, `COMMIT;` l.299, 0 mention `schema_migrations`) ; (2) Mode d'exécution verrouillé sur le SQL Editor Dashboard de Supabase en raison de l'incompatibilité prouvée du wrapper MCP ; (3) 6 requêtes de contrôle post-migration formalisées avec critères stricts d'arrêt ; (4) Audit complet des 9 tests SQL certifiant l'innocuité absolue (aucun effet de bord, test 9 rejeté avant toute écriture) ; (5) Procédure d'arrêt/reprise garantissant zéro perte de données et zéro altération des comptes ; (6) Séquencement d'autorisations humaines en 9 étapes étanches ; (7) Gestion de la fenêtre de transition formalisée.
  - **Sous-étape AUTH-4.14 (Corrections Finales de la Fiche d'Exécution & Réserves Documentées)** : 🟢 **Exécutée en lecture seule et analyse documentaire** — (1) Réserve explicite d'atomicité sur le SQL Editor documentée ; (2) Matrice rigoureuse des privilèges `profiles` ; (3) Contrôle 6 enrichi de parité chirurgicale ; (4) Analyse d'impact sur la transition et Vercel ; (5) Modularité et étanchéité de la suite des 9 tests SQL.
  - **Sous-étape AUTH-4.15 (Validation Finale des Critères Bloquants & Durcissement du Test 9)** : 🟢 **Exécutée en inspection locale et documentaire** — (1) Contrôle chirurgical de cohérence des 10 profils historiques enrichi avec détection explicite des nouveaux comptes (`new_unassigned_accounts`) et diagnostic individuel via `FULL OUTER JOIN` ; (2) Vérification absolue de l'adéquation entre les privilèges PostgreSQL effectifs (`has_table_privilege = FALSE`, colonnes restreintes) et la migration 26 ; (3) Distinction nette entre la garantie transactionnelle du moteur PostgreSQL et l'absence de SLA documenté sur l'API web Supabase Studio (précontrôle neutre division par zéro fourni) ; (4) Durcissement du Test 9 dans `phase_auth4_1_onboarding_db_test.sql` : filtrage d'exception resserré sur la chaîne exacte du message de la RPC (`Non authentifié : session utilisateur requise pour finaliser l'onboarding.`), rendant mathématiquement impossible la capture d'une autre erreur comme un succès.
  - **Sous-étape AUTH-4.16 (Validation du Précontrôle Transactionnel & Clôture de l'Audit)** : 🟢 **Exécutée en lecture seule et inspection locale** — (1) Analyse critique du précontrôle avec table temporaire face au pooler ; (2) Sanctuarisation des comptes provisoires ; (3) Délimitation formelle des 4 piliers de sécurité.
  - **Sous-étape AUTH-4.17 (Contrôle Final Avant Autorisation de Migration & Alignement Strict)** : 🟢 **Exécutée en inspection locale et documentaire** — (1) Examen exhaustif des 300 lignes de la migration 26 : compatibilité transactionnelle PostgreSQL complète, intégrité des contraintes, absence de risque d'escalade, search_path hermétique ; (2) Détection et correction locale chirurgicale du Test 9 dans `phase_auth4_1_onboarding_db_test.sql` : alignement strict 1:1 du message d'erreur avec la ligne 168 de la migration (`'Non authentifié : une session active est requise.'`) éliminant tout risque de faux échec lors du contrôle ; (3) Validation de l'ordre opératoire en 9 étapes étanches ; (4) Recommandations d'atténuation de la fenêtre de transition.
  - **Sous-étape AUTH-4.18 (Validation Opérationnelle Finale Avant Migration & Procédure en 10 Étapes)** : 🟢 **Exécutée en inspection locale et documentaire** — (1) Certification des fichiers locaux sur disque : migration 26 (299 lignes, 12 818 octets, SHA256: `f4a47871c64c088c578439e68f5ff5482129bff6c9091e6e87026ccc405adf8f`), tests SQL (201 lignes, 10 030 octets, SHA256: `01e84cc5becfea92f1c476ed596a27f4a568021b6efc61f2f4149b4a66ff56e3`) avec correspondance exacte 1:1 du message de rejet du test 9 et intégrité absolue des tests 1 à 8 ; (2) Plan d'exécution opérationnel en 10 étapes formalisé avec conduite déterministe en cas d'incident (aucun DELETE, aucune modification manuelle de rôle, aucun rollback improvisé) ; (3) Limites de la sauvegarde ciblée `_backup_profiles_pre_auth4` réitérées. ⚠️ **VERDICT : PRÊT POUR AUTORISATION HUMAINE POUR LA MIGRATION 26. Aucune migration appliquée, aucune écriture distante, aucun déploiement.**




### 1. Parcours Cible de l'Inscription et de l'Onboarding (Option B)
1. **Création du compte** : Saisie rapide (e-mail + mot de passe + nom complet) sur `/register`.
2. **Confirmation d'e-mail** : Réception du courriel et validation selon le parcours AUTH-2 validé (déconnexion de session temporaire $\rightarrow$ redirection `/login?verified=true`).
3. **Connexion manuelle** : L'utilisateur saisit ses identifiants sur `/login`.
4. **Interception Onboarding** : Le système détecte que le profil est incomplet et redirige obligatoirement vers `/onboarding`. Les accès directs aux URLs de dashboards (`/dashboard/company`, `/dashboard/reseller`) sont strictement bloqués.
5. **Choix du type de compte & Complétion** : Sur `/onboarding`, choix de l'acteur (Société agricole vs Revendeur) et saisie des champs obligatoires (pays, province via sélecteur hiérarchique, ville, dénomination/raison sociale, coordonnées, etc.).
6. **Validation & Enregistrement atomique** : Création de l'entité (`companies` ou `resellers`), rattachement du créateur (`company_members` owner pour société), marquage du profil comme complété, puis redirection vers le dashboard dédié.
7. **Accès ultérieur direct** : Lors des prochaines connexions, le profil étant complet, l'utilisateur accède directement à son tableau de bord.

### 2. Découpage Interne de la Phase AUTH-4
* **AUTH-4.1 — Schéma SQL, Migration & Procédure de Complétion Sécurisée** :
  - Définition de la stratégie de rôle provisoire et du drapeau de complétion.
  - Migration de rattrapage garantissant que 100% des comptes existants (Société, Revendeur, Admin) restent marqués complets sans régression.
  - Procédure RPC `complete_user_onboarding` avec privilèges `SECURITY DEFINER` vérifiant rigoureusement l'identité de l'appelant (`auth.uid()`), interdisant formellement l'élévation au rôle `admin`, et insérant l'entité de manière atomique.
* **AUTH-4.2 — Middleware SSR & Verrouillage d'Accès Hermétique** :
  - Adaptation de `updateSession` dans `middleware.ts` pour rediriger les profils incomplets vers `/onboarding`.
  - Blocage de tout contournement d'URL vers `/dashboard/*`.
  - Protection de la route `/onboarding` contre les utilisateurs déjà complétés (redirection vers leur dashboard).
  - Préservation hermétique du compte Admin (`admin@marcheagricole.cd`).
* **AUTH-4.3 — Interfaces UI/UX (`/onboarding` & Refonte `/register`)** :
  - Épuration du formulaire d'inscription `/register` (formulaire court et réactif).
  - Écran `/onboarding` moderne respectant le Design System Radiza (stepper, cartes de choix, sélecteurs géographiques officiels RDC).
* **AUTH-4.4 — Recette Intégrale, Tests de Non-Régression & Validation en Production** :
  - Exécution d'une suite de tests couvrant les 12 scénarios d'homologation.
  - Validation manuelle par l'utilisateur en conditions réelles.

### 3. Exigences de Non-Régression & Critères de Validation
- [ ] **Non-régression AUTH-2** : Confirmation d'e-mail, déconnexion post-confirmation, bandeau vert `/login?verified=true`, protection directe des dashboards sans session active intactes.
- [ ] **Non-régression AUTH-3** : Demande `/forgot-password`, callback recovery isolé, mise à jour `/reset-password`, reconnexion manuelle 100% fonctionnelles.
- [ ] **Règle d'or 1 respectée** : Aucune création de production agricole, de produit d'exploitation ou de campagne n'est permise lors de l'inscription ou de l'onboarding.
- [ ] **Préservation des comptes existants** : Zéro perturbation pour les utilisateurs actuels déjà enregistrés.
- [ ] **Préservation du compte Admin** : Accès direct ininterrompu à `/dashboard/admin`.
- [ ] **Contrôle d'accès profils incomplets** : Tout compte non complété tentant d'accéder à un dashboard est immédiatement redirigé vers `/onboarding`.
- [ ] **Reprise d'onboarding interrompu** : Un utilisateur fermant sa session avant la fin de l'onboarding est ramené à `/onboarding` à sa reconnexion.
- [ ] **Anti-escalade des rôles** : Rejet immédiat de toute tentative d'auto-attribution du rôle `admin`.

### 4. Réserves Techniques et Garde-Fous Explicites
- ⚠️ **Stratégie de rôle provisoire** : Ne pas considérer la colonne `is_onboarded` comme une réponse suffisante par elle-même. La contrainte CHECK sur `profiles.role` (`company`, `reseller`, `admin`) et le trigger `handle_new_user_registration` imposent une décision formelle sur l'état du rôle entre le moment du `signUp` et la soumission de l'onboarding.
- ⚠️ **Inviolabilité du trigger anti-escalade** : Le trigger `prevent_profile_role_escalation` ne doit en aucun cas être affaibli ou contourné.
- ⚠️ **Contrôle d'identité dans la RPC privilégiée** : La future fonction RPC `complete_user_onboarding` (`SECURITY DEFINER`) doit impérativement valider `auth.uid() = p_user_id`, rejeter toute valeur `admin`, et valider l'intégrité des clés étrangères (`country_id`, `province_id`).
- ⚠️ **Migration rétrocompatible obligatoire** : Tous les comptes en base possédant déjà une entreprise ou un profil revendeur doivent être déclarés complets dès l'application de la migration.
- ⚠️ **Interdiction de démarrer AUTH-4.1** sans autorisation expresse de l'utilisateur.

---

## 2d. BILAN DE L'IMPLÉMENTATION LOCALE AUTH-5 (GOOGLE OAUTH)

* **Date de réalisation locale** : 2026-10-14 (Jalon AUTH-5.3)
* **Statut de la phase** : 🟡 **IMPLÉMENTATION LOCALE TERMINÉE — EN ATTENTE CONFIGURATION EXTERNE & REVUE**
* **Livrables techniques réalisés** :
  - [x] Composant réutilisable `GoogleSignInButton.tsx` (`src/components/auth/GoogleSignInButton.tsx`) : icône officielle Google 4 couleurs, gestion d'état `loading`, prévention des doubles clics, accessibilité ARIA complète.
  - [x] Intégration sur `/login` avec séparateur visuel au-dessus du formulaire e-mail/mot de passe.
  - [x] Intégration sur `/register` avec séparateur visuel au-dessus du choix de profil d'inscription.
  - [x] Sécurisation de la route de callback `src/app/auth/callback/route.ts` :
    - Détection stricte du flux OAuth (`flow=oauth` ou `provider=google`).
    - Préservation intégrale de la session active sans déconnexion.
    - Contrôle en base de `role` et `onboarding_status` : redirection automatique vers `/onboarding` si `unassigned` ou `pending`.
    - Redirection directe vers le dashboard métier si le compte est complété.
    - Gestion sécurisée des erreurs OAuth (`access_denied`, `user_already_exists`, etc.) sans fuite de secrets ni de données personnelles.
    - Sanitisation stricte des redirections anti Open-Redirect (`sanitizeRedirectPath`).
  - [x] Non-régression totale des flux existants :
    - Flux classique d'inscription par email : confirmation obligatoire et déconnexion préservées (`signOut scope:local` + `/login?verified=true`).
    - Flux de mot de passe oublié (AUTH-3) : préservation du flux recovery vers `/reset-password`.
    - Verrouillage du type de compte (AUTH-4.38) : `intended_role` respecté, exclusion absolue de tout accès admin.
  - [x] Suite de tests automatisée `scripts/test-auth5-google-oauth.mjs` validant les 12 scénarios d'audit (12/12 réussis à 100%).
  - [x] Suite globale des tests automatisés au vert : 84/84 tests réussis (12/12 AUTH-5, 28/28 AUTH-4, 14/14 AUTH-4.38, 10/10 AUTH-2, 20/20 sessions).
  - [x] TypeScript : 0 erreur (`npx tsc --noEmit` code 0).
* **Limites des tests & Opérations externes requises (Intervention humaine)** :
  - ⚠️ Validation locale uniquement : aucun test de bout en bout avec un véritable compte Google n'a été exécuté en production (fournisseur Google non encore activé dans Supabase).
  - ⚠️ Configuration externe à réaliser par l'administrateur :
    1. Projet Google Cloud & Écran de consentement OAuth.
    2. Identifiant Client Web Google avec URI de redirection : `https://gonerlgkdnbdewjbebvq.supabase.co/auth/v1/callback`.
    3. Configuration de `Client ID` et `Client Secret` dans Supabase Dashboard.
    4. Vérification des URL de redirection autorisées dans Supabase.

---

## 2c. BILAN DE LA PHASE S9 (PROFIL ENTREPRISE SOCIÉTÉ)


* **Date de validation finale** : 2026-10-07
* **Statut du projet** : 🟢 **STABLE — PROFIL ENTREPRISE MODERNISÉ (STYLE FACEBOOK / YOUTUBE STUDIO), SÉCURISÉ, TYPESCRIPT 0 ERREUR, BUILD ✓ (38/38 ROUTES)**
* **Rappel crucial de périmètre** :
  - ⚠️ **Les autres pages métier de l'espace Société (Dashboard S2, Catalogue S3, Productions S4, Demande S5, Campagnes S6, Commandes S7, Notifications S8) restent STRICTEMENT intactes dans leur contenu.**
  - Aucune modification de logique métier, de schéma DB, de RLS ni des droits d'accès.
  - **Règle fondamentale respectée** : Zéro donnée fictive (0 Mock Data). 100% des informations et des compteurs proviennent de Supabase réel.
  - **Stockage logo préservé** : Stockage Supabase Storage `public-assets/logos` préservé (0 migration sauvage Cloudinary).
  - **Composants R1 mobilisés** : `Drawer` (size="lg"), `ConfirmDialog`, `FormField`, `Input`, `Textarea`, `Button`, `Badge`, `Card`, `Alert`, `useToast`.
  - **Accessibilité & Confort** : Typographies contrastées et généreuses adaptées aux gérants de 50 ans, cibles tactiles min 44px, validation immédiate et explicite.

---

## 2b. BILAN DE LA PHASE S8 (NOTIFICATIONS SOCIÉTÉ)

* **Date de validation finale** : 2026-10-07
* **Statut du projet** : 🟢 **STABLE — CENTRE DE NOTIFICATIONS SOCIÉTÉ MODERNISÉ, SÉCURISÉ, TYPESCRIPT 0 ERREUR, BUILD ✓ (38/38 ROUTES)**
* **Rappel crucial de périmètre** :
  - ⚠️ **Les autres pages métier de l'espace Société (Dashboard S2, Catalogue S3, Productions S4, Demande S5, Campagnes S6, Commandes S7, Profil S9) restent STRICTEMENT intactes dans leur contenu.**
  - Aucune modification de logique métier, de schéma DB, de RLS ni des droits d'accès.
  - **Règle fondamentale respectée** : Zéro donnée fictive (0 Mock Data). 100% des métriques et des alertes proviennent de Supabase réel.
  - **Sécurité des redirections** : Protection absolue interdisant toute redirection inter-espaces vers des vues revendeur privées.
  - **États vides soignés** : Restitution élégante quand aucune notification n'est présente ("Vous êtes à jour").
  - **Ne pas commencer S9** (Profil entreprise).
  - ⚠️ **Les autres pages métier de l'espace Société (Dashboard S2, Catalogue S3, Productions S4, Demande S5, Campagnes S6, Notifications S8, Profil S9) restent STRICTEMENT intactes dans leur contenu.**
  - Aucune modification de logique métier, de schéma DB, de RLS ni des droits d'accès.
  - **Règle fondamentale respectée** : Zéro donnée fictive (0 Mock Data). 100% des métriques et des statuts proviennent de Supabase réel.
  - **Distinction absolue** : Commande ≠ Demande ≠ Campagne ≠ Livraison ≠ Confirmation de livraison.
  - **Garantie historique** : Préservation intégrale des commandes historiques même en cas de campagne terminée ou de production désactivée (snapshots DB immuables).

* **Réalisations clés** :
  1. **En-tête Héro Immersif Radiza (`CompanyOrdersView.tsx`)** :
     - Bannière dégradée `forest-900 → forest-800 → earth-900` avec anneaux décoratifs en arrière-plan.
     - Section pill badge : `Espace Société — Commandes Reçues`.
     - Compteurs clés en lecture rapide : Total, En attente, Livrées.
  2. **4 Cartes Métriques Réelles (0 Mock Data)** :
     - Total Commandes, À Valider (`pending`), En Cours (`confirmed + preparing + ready`), Livrées (`delivered`).
     - Données calculées directement sur les enregistrements réels sans aucun placeholder statique.
  3. **Intégration du Widget Scanning & Récupération Rapide (`CompanyOrderLookupWidget`)** :
     - Scan QR Code par caméra (`html5-qrcode`) et saisie directe de numéro de commande.
     - Appel RPC sécurisé `lookup_order_for_delivery` et confirmation atomique `confirm_order_delivery`.
  4. **Onglets de Statuts Défilables avec Compteurs Réels** :
     - Onglets dynamiques : Toutes, En attente, Confirmées, En préparation, Prêtes, Livrées, Annulées.
  5. **Barre de Recherche et Filtres Dépliable** :
     - Recherche instantanée multi-critères : N° commande, acheteur revendeur, culture/produit, offre commerciale, ville de destination.
     - Filtre par campagne unique si plusieurs offres existent.
     - Bascule mode Grille de Cartes vs Tableau Dense pour grand écran.
     - Drawer de filtres mobile avec bouton de réinitialisation.
  6. **Composant Carte de Commande Moderne (`CompanyOrderCard.tsx`)** :
     - Bande supérieure colorée selon statut (`pending` ambre, `confirmed` bleu, `preparing` indigo, `ready` émeraude, `delivered` forêt, `cancelled` rose).
     - N° de commande copiable en 1 clic avec feedback visuel.
     - Cartouche acheteur revendeur avec logo boutique et territoire.
     - Vignette produit avec repli icône, quantité en gras (`Layers`), prix unitaire et montant total mis en valeur.
     - Pastille logistique destination / dépôt / date d'arrivée.
     - Bouton "Détail", bouton QR Code, bouton de transition rapide contextuelle ("Confirmer", "Préparer", "Marquer prête").
  7. **Tiroir de Consultation Détaillée R1 (`CompanyOrderDetailDrawer.tsx`)** :
     - Drawer R1 `size="xl"` avec stepper visuel de progression 5 étapes (Passée → Confirmée → Préparation → Prête → Livrée).
     - Bannière de confirmation de livraison si statut livrée (quantité remise, date, notes).
     - Détail des lignes contractuelles fermes et montant global.
     - Cartouche d'explication de la réservation atomique de stock (protection anti-surréservation).
     - Fiche acheteur revendeur et point de dépôt logistique.
     - Bouton QR Code de retrait.
     - Actions contextuelles avec notification Toast (`useToast` R1) et modal de changement de statut.
  8. **Dialogue de Confirmation d'Annulation (`ConfirmDialog`)** :
     - Avertissement clair informant que l'annulation restituera immédiatement la réservation de stock à l'offre commerciale via `cancel_order_and_release_reservation`.
  9. **Refonte de la Page Détail Dédiée (`CompanyOrderDetailView.tsx`)** :
     - Alignement 100% cohérent sur le Design System Radiza avec le même stepper et les mêmes garde-fous.
  10. **Composant Badge Statut Amélioré (`OrderStatusBadge.tsx`)** :
      - Support du mode `compact` pour affichage optimisé sur mobile et cartes denses.
  11. **Squelette de Chargement Enrichi (`loading.tsx`)** :
      - Fil d'Ariane, bannière héro, 4 cartes métriques, lookup widget, onglets, barre de filtres et cartes pulsantes.

* **Validation Technique** :
  - TypeScript : 0 erreur (`npx tsc --noEmit` code 0).
  - Next.js Build : ✓ (38/38 routes générées avec succès, code 0).

---

## 3. BILAN DE LA PHASE S5 (DEMANDE DU MARCHÉ SOCIÉTÉ)

* **Date de validation finale** : 2026-10-06
* **Statut du projet** : 🟢 **STABLE — INTERFACE DEMANDE DU MARCHÉ MODERNISÉE, TYPESCRIPT 0 ERREUR, BUILD ✓**
* **Rappel crucial de périmètre** :
  - ⚠️ **Les autres pages métier de l'espace Société (Dashboard S2, Catalogue S3, Productions S4, Campagnes S6, Commandes S7, Notifications S8, Profil S9) restent STRICTEMENT intactes.**
  - Aucune modification de logique métier, de schéma DB, de RLS ni des droits d'accès.
  - **Règle fondamentale respectée** : Zéro donnée fictive (0 Mock Data). 100% des métriques affichées proviennent de la base de données réelle.

* **Réalisations clés** :
  1. **En-tête Héro Immersive** :
     - Bannière dégradée `earth-900 → earth-800 → forest-900` avec motif de fond décoratif, identité de section et nom de l'exploitation.
     - Compteurs clés en lecture rapide : demandes générales actives et provinces couvertes.
  2. **4 Cartes Métriques Réelles (0 Mock Data)** :
     - Demandes actives, Volume total recherché (toutes demandes), Provinces en demande, Denrées ciblées.
     - Données calculées depuis `initialAggregates` et `generalDemands` (Supabase réel).
  3. **Cartouche Pédagogique Métier** :
     - Explication claire du cycle Demande → Proposition → Commande.
     - Rappel de la règle fondamentale : Demande ≠ Stock réservé.
  4. **Onglets Modernes (Demandes générales / Analyse territoriale)** :
     - Sélecteur avec compteur en temps réel sur chaque onglet.
     - Bascule fluide avec indicateur de soulignement actif.
  5. **Barre de Filtres Dépliable** :
     - Barre de recherche textuelle multi-champs (denrée, province, localité, notes) avec effacement rapide.
     - Bouton "Filtres" dépliable avec badge de comptage des filtres actifs.
     - Sélecteurs Denrée et Province dans un panneau repliable.
     - Bouton "Réinitialiser" contextuel (apparaît seulement si filtres actifs).
  6. **Cartes de Demandes Modernes** :
     - Bande colorée supérieure `earth-600 → earth-800` avec effet hover.
     - Visuel produit (image réelle ou icône Package), badges catégorie + "Besoin exprimé".
     - Bloc volume demandé mis en valeur avec dégradé `earth-50 → earth-100`.
     - Informations contextuelles : province, période souhaitée, société ciblée, notes.
     - **Indicateur de compatibilité** : badge vert si l'exploitation possède des productions correspondant au produit demandé, badge gris sinon.
     - 3 actions : "Examiner" (lien détail), "Répondre" (ouvre la modale de proposition), icône "Écarter" (ConfirmDialog).
  7. **ConfirmDialog R1 pour Écartement** :
     - `confirmText="Confirmer l'écartement"`, `variant="destructive"`, `isLoading` correct.
     - Correction du pattern `startTransition` : capture de `demand.id` avant la transition pour éviter les captures de closure.
  8. **`useToast` R1 Correct** :
     - Utilisation de `toast.success(title, { description })` et `toast.error(title, { description })` conformément à l'API réelle.
  9. **Onglet Analyse Territoriale Enrichi** :
     - Sous-titre explicatif de l'anonymisation.
     - Tableau avec `Users` icon sur le compteur acheteurs, colonnes catégorie masquée sur mobile, totaux en pied de tableau.
     - Bloc d'orientation vers `/dashboard/company/productions` pour création de campagne.
  10. **Squelette de Chargement Amélioré (`loading.tsx`)** :
      - Fil d'Ariane, bannière héro, 4 cartes métriques, cartouche, onglets, barre de filtres, grille de cartes.

* **Validation Technique** :
  - TypeScript : 0 erreur (`npx tsc --noEmit` code 0).
  - Next.js Build : ✓ (build complet certifié).

---

## 3. BILAN DE LA PHASE S4 (PRODUCTIONS & RÉCOLTES SOCIÉTÉ)

* **Date de validation finale** : 2026-10-05
* **Statut du projet** : 🟢 **STABLE — INTERFACE PRODUCTIONS & RÉCOLTES MODERNISÉE, TYPESCRIPT 0 ERREUR, BUILD ✓ (38/38 ROUTES)**
* **Rappel crucial de périmètre** :
  - ⚠️ **Les autres pages métier de l'espace Société (Dashboard S2, Catalogue S3, Demande S5, Campagnes S6, Commandes S7, Notifications S8, Profil S9) restent STRICTEMENT intactes dans leur contenu.**
  - Aucune modification de logique métier, de schéma DB, de RLS ni des droits d'accès.
  - **Règle fondamentale respectée** : Zéro donnée fictive (0 Mock Data). 100% des informations affichées proviennent de la base de données et du compte authentifié.
  - **Stockage images** : ⚠️ Les photos de productions restent hébergées sur Supabase Storage `public-assets/productions/`. Aucune migration vers Cloudinary.

* **Réalisations clés** :
  1. **Vue Principale Moderne (`CompanyProductionsView.tsx`)** :
     - En-tête de section moderne avec cartouche identitaire, compteur dynamique de cycles et bouton primaire « Nouvelle production ».
     - 4 cartes métriques réelles fondées sur Supabase : Total des cycles, En culture (`growing`), Récoltées (`harvested`), Campagnes actives en cours (`has_active_campaign`).
     - Barre de recherche textuelle instantanée multi-champs avec bouton d'effacement rapide.
     - Sélecteurs de filtres par statut et par culture d'exploitation, complétés d'un segmented control tactile d'accès rapide (« Toutes », « En champ », « Récoltées », « Avec offre »).
     - États vides soignés (absence de produits au catalogue, absence de productions déclarées, absence de résultat aux filtres).
     - Intégration de `ConfirmDialog` pour la suppression sécurisée et l'archivage doux.
  2. **Cartes de Production Compactes & Informatives (`ProductionCard.tsx`)** :
     - Zone visuelle au ratio `aspect-[16/10]` avec zoom tactile doux (`motion-safe:group-hover:scale-105`), dégradés protecteurs et fallback visuel `Tractor`.
     - Badges superposés clairs : statut agronomique (`ProductionStatusBadge`), indicateur `Campagne active` (`CampaignActiveBadge`), et badge visibilité (« Public » / « Privé »).
     - Bloc volumique prévisionnel distinctif avec mention explicite « Volume prévisionnel (déclaré) » pour proscrire toute confusion avec un stock immédiatement livrable.
     - Localisation géographique et calendrier saisonnier cyclique (semis et récolte).
     - Puces de suivi réel : nombre d'offres commerciales rattachées, nombre de demandes territoriales exprimées.
     - Barre d'action inférieure : bouton « Détail », bouton « Modifier » et bouton contextuel « Campagne » (accessible dès que la production est récoltée).
  3. **Tiroir de Création / Modification (`ProductionDrawer.tsx`)** :
     - Composant basé sur le `Drawer` R1 (`side="right"`, responsive mobile).
     - Formulaire complet reprenant l'intégralité des champs métier : sélection de la culture active, dénomination, localisation, volume prévisionnel, unité de mesure, description agronomique, statut cultural et bascule de visibilité publique.
     - Prise en charge des saisons agricoles récurrentes cycliques (mois 1 à 12 sans année calendaire) avec calcul et aperçu instantanés de la période (ex : octobre → février).
     - Téléversement d'image vers Supabase Storage `public-assets/productions/` avec validation de taille (5 Mo) et de format (JPG, PNG, WebP).
     - Primitives de formulaires R1 (`FormField`, `Input`, `Select`, `Textarea`, `Switch`, `Button`, `Alert`) et retours par `useToast`.
  4. **Fiche Détaillée Approfondie (`ProductionDetailView.tsx`)** :
     - Fil d'Ariane, bannière héro grand format avec badges dynamiques et dénomination officielle.
     - Rappel d'intégrité métier : $\text{Production} \neq \text{Stock} \neq \text{Campagne} \neq \text{Commande}$.
     - Grille des caractéristiques clés (volume déclaré, calendrier récurrent, localisation).
     - Stepper de cycle cultural interactif permettant l'évolution de statut (`draft` → `planned` → `growing` → `harvested` → `cancelled`) avec notification toast.
     - Bouton prioritaire de création de campagne commerciale adossée disponible exclusivement si la production est récoltée.
     - Section d'analyse territoriale des demandes du marché ciblées sur cette denrée (`demandsAnalysis`), avec distribution provinciale, barres de pourcentage, nombre d'acheteurs et volumes recherchés.
     - Suppression sécurisée couplée à `ConfirmDialog` R1 (rejetée si historique transactionnel présent).
  5. **Composant Squelette Dédié (`CompanyProductionsSkeleton.tsx`)** :
     - Grille de chargement calquée sur la nouvelle structure (en-tête, 4 statistiques, barre de filtres, grille de cartes).
     - Branché dans `src/app/dashboard/company/productions/loading.tsx`.
  6. **Résolution Multi-Tenant Robuste** :
     - Harmonisation de `src/app/dashboard/company/productions/page.tsx` pour résoudre l'entreprise via `company_members` d'abord puis fallback `created_by`, assurant l'accès pour tous les membres de l'exploitation.

* **Validation Technique** :
  - TypeScript : 0 erreur (`npx tsc --noEmit` code 0).
  - Next.js Build : Compilé avec succès (38/38 routes certifiées, `/dashboard/company/productions` optimisée à 6.7 kB, `/dashboard/company/productions/[id]` optimisée à 5.17 kB).
* **Rappel crucial de périmètre** :
  - ⚠️ **Les pages métier de l'espace Société (Dashboard S2, Catalogue S3, Productions S4, Demande S5, Campagnes S6, Commandes S7, Notifications S8, Profil S9) restent STRICTEMENT intactes dans leur contenu.**
  - Aucune modification de logique métier, de schéma DB, de RLS ni des droits d'accès.
  - **Règle fondamentale respectée** : Zéro donnée fictive (0 Mock Data). 100% des informations affichées proviennent de la base de données et du compte authentifié.

* **Réalisations clés** :
  1. **Sidebar Professionnelle Desktop (`CompanySidebar.tsx`)** :
     - Identité de marque avec logo Sprout végétal et libellé « Espace Entreprise ».
     - Cartouche d'identité dynamique : logo réel (Supabase Storage) ou icône `Building2`, dénomination d'entreprise, badge « Producteur Agricole » et localisation (`locationInfo`).
     - 8 sections officielles avec intitulé exact et icônes adaptées (Dashboard, Catalogue Produits, Productions & Récoltes, Demande du marché, Campagne de vente, Commandes reçues, Notifications, Profil entreprise).
     - Badge réel dynamique sur l'entrée Notifications (sans badge si 0).
     - Pied de sidebar : utilisateur connecté, raccourci profil et bouton de déconnexion sécurisée couplé au composant `ConfirmDialog` R1.
  2. **Header Supérieur Cohérent (`CompanyHeader.tsx`)** :
     - Bouton burger mobile/tablette ouvrant le Drawer de navigation latérale complet.
     - Logo végétal Sprout + salutation contextuelle personnalisée + localisation avec icône `MapPin`.
     - Cloche de notifications avec badge dynamique non lu.
     - Avatar / logo cliquable accédant directement au profil d'entreprise.
  3. **Navigation Mobile Ergonomique (`CompanyBottomNav.tsx`)** :
     - Barre inférieure compacte 5 onglets : Dashboard, Productions, Campagnes, Commandes + bouton « Plus ».
     - Tiroir coulissant inférieur (Bottom Sheet `Drawer` R1 `side="bottom"`) pour les sections Catalogue Produits, Demande du marché, Notifications (avec badge) et Profil entreprise.
     - Action de déconnexion intégrée au tiroir avec dialogue de confirmation `ConfirmDialog`.
  4. **Shell Unifié (`CompanyDashboardLayout.tsx`)** :
     - Découplage de `DashboardLayout` générique au profit d'un composant dédié à la Société.
     - Prise en charge fluide du Drawer mobile gauche via `Drawer` R1.
---

## 3. BILAN DE LA PHASE R7 (MON PROFIL REVENDEUR)

* **Date de validation finale** : 2026-10-03
* **Statut du projet** : 🟢 **STABLE — INTERFACE MON PROFIL REVENDEUR DÉPLOYÉE, TYPESCRIPT 0 ERREUR, BUILD ✓ (38/38 ROUTES)**
* **Rappel crucial de périmètre** :
  - ⚠️ **Les autres pages métier (Flux, Offres, Demandes, Commandes, Notifications, Société, Admin) restent STRICTEMENT inchangées.**
  - Aucune modification de logique métier, de schéma DB, de RLS, ni des règles d'éligibilité régionale.
  - **Règle fondamentale respectée** : Zéro donnée fictive (0 Mock Data). 100% des données proviennent du compte revendeur authentifié.

* **Réalisations clés** :
  1. **Structure Moderne Façon Application Professionnelle (`ResellerProfileView.tsx`)** :
     - Couverture (cover banner) immersive aux dégradés forest/earth avec motifs organiques discrets et badge « Espace Certifié Acheteur B2B ».
     - Avatar chevauchant (overlap) avec bordure épaisse blanche et élévation marquée.
     - Prise en charge directe de la photo Cloudinary avec bouton caméra intégré pour upload immédiat et bouton corbeille avec confirmation dialog.
     - Titre imposant avec dénomination commerciale réelle et badge de vérification SSR.
     - Sous-titre précisant le titulaire du compte si distinct de l'établissement.
     - Badges d'attachement : typologie commerciale (`Grossiste`, `Demi-grossiste`, `Détaillant`, `Transformateur agro-alimentaire`), province et pays de rattachement (`Kinshasa, COD`), ancienneté formatée en français.
  2. **Bandeau de Statistiques Réelles d'Activité (0 Mock Data)** :
     - Nombre exact de commandes fermes enregistrées (`ordersCount`).
     - Nombre exact de demandes d'approvisionnement exprimées (`demandsCount`).
     - Province pivot d'opération.
     - Statut de sécurité du compte (« Compte Actif »).
  3. **Cartes d'Informations Détaillées (Grille 2 Colonnes)** :
     - **Établissement Commercial & Coordonnées** : Dénomination commerciale, typologie avec description du mode d'approvisionnement, nom complet du titulaire, email professionnel avec lien direct, téléphone de contact (avec lien tel).
     - **Territoire d'Opération Pivot & Acheminement** : Pays, Province Clé (badge distinctif), Ville/Commune, Adresse habituelle de livraison/dépôt, cartouche explicatif de l'éligibilité régionale et de l'intégrité historique des commandes passées.
     - **Compte & Sécurité** : Titulaire & rôle système certifié, date d'inscription complète, identifiant unique UUID avec bouton de copie rapide.
     - **Accès Rapides Métier** : Raccourcis directs vers Commandes, Demandes et Offres avec compteurs en temps réel.
  4. **Tiroir d'Édition du Profil Général (`ResellerEditProfileDrawer.tsx`)** :
     - Basé sur le `Drawer` R1 (`side="right"` desktop, responsive mobile).
     - Modification du nom complet du titulaire (obligatoire), dénomination commerciale (optionnelle), typologie commerciale (select) et téléphone de contact.
     - Action serveur dédiée `updateResellerGeneralProfileAction` avec validation des rôles et revalidation de cache.
     - Feedback visuel instantané via `useToast` R1.
  5. **Tiroir d'Édition du Territoire Pivot (`ResellerEditLocationDrawer.tsx`)** :
     - Basé sur le `Drawer` R1.
     - Modification de la province pivot (select parmi les provinces réelles), ville/commune et adresse de livraison.
     - Avertissement contractuel sur l'éligibilité régionale et case à cocher obligatoire de confirmation.
     - Action serveur `updateResellerLocationAction` préservée.
  6. **Architecture Cloudinary 100% Préservée** :
     - Actions `updateResellerAvatarAction` et `deleteResellerAvatarAction` inchangées.
     - Upload avec transformation face crop (400x400), stockage dans `profiles` et suppression de l'ancien `public_id` sans laisser d'orphelins.
  7. **Déconnexion Sécurisée Ergonomique (`ResellerLogoutButton.tsx`)** :
     - Bouton placé en bas de page dans une section dédiée.
     - `ConfirmDialog` R1 pour prévenir les clics accidentels.
     - Purge complète localStorage, sessionStorage, client Supabase signOut et serveur `logoutAction`.
     - Marge inférieure (`pb-24 sm:pb-12`) garantissant un dégagement total par rapport au `ResellerBottomNav` mobile.
  8. **Composant Squelette Dédié (`ResellerProfileSkeleton.tsx`)** :
     - Squelette reproduisant fidèlement la bannière, l'avatar chevauchant, les statistiques et la grille 2 colonnes.
     - Branché directement dans `src/app/dashboard/reseller/profile/loading.tsx`.

* **Validation Technique** :
  - TypeScript : 0 erreur (`npx tsc --noEmit` code 0).
  - Next.js Build : Compilé avec succès (38/38 routes certifiées, `/dashboard/reseller/profile` optimisée à 13.7 kB).

---

## 3. BILAN DE LA PHASE R5 (MES COMMANDES D'ACHAT REVENDEUR)

* **Date de validation finale** : 2026-10-03
* **Statut du projet** : 🟢 **STABLE — INTERFACE MES COMMANDES D'ACHAT REVENDEUR DÉPLOYÉE, TYPESCRIPT 0 ERREUR, BUILD ✓ (38/38 ROUTES)**
* **Rappel crucial de périmètre** :
  - ⚠️ **La page Flux des Productions (`FeedView.tsx`) est validée et n'a STRICTEMENT PAS été touchée.**
  - ⚠️ **Les pages R3 (Offres Commerciales), R4 (Demandes), R6 (Notifications) sont strictement inchangées.**
  - Aucune modification de logique métier, de schéma DB, de RLS, des RPC de réservation atomique, ni des workflows QR/livraison.
  - **Règle fondamentale respectée** : $\text{Commande} \neq \text{Campagne} \neq \text{Livraison}$. Le statut de commande n'est modifiable que par l'entreprise agricole ou via la RPC `confirm_order_delivery`.

* **Réalisations clés** :
  1. **Interface Moderne de Suivi des Commandes B2B (`src/components/orders/ResellerOrdersView.tsx`)** :
     - En-tête de section moderne avec titre officiel « Mes Commandes d'Achat », fil d'Ariane de retour et description contextualisée.
     - Compteurs statistiques en temps réel fondés sur les données réelles Supabase : Total, En attente, En cours (confirmed + preparing + ready), Livrées, Annulées.
     - Barre de recherche multi-critères instantanée : numéro de commande, entreprise, campagne, ville de destination, dépôt, produit — avec effacement rapide.
     - Filtres de statut : Toutes, En attente, En cours, Livrées, Annulées — adaptés mobile via `Drawer` R1 `side="bottom"`.
     - Bouton rapide d'accès aux Offres Commerciales (`/dashboard/reseller/campaigns`) depuis l'en-tête.
  2. **Cartes de Commandes Modernes avec Stepper de Progression (`src/components/orders/ResellerOrderCard.tsx`)** :
     - En-tête de carte avec numéro de commande `font-mono`, bouton de copie rapide (feedback visuel `Check`), date de passage et badge de statut.
     - Bouton QR Code intégré directement sur la carte pour un accès immédiat sans ouvrir le drawer.
     - Stepper visuel horizontal (5 étapes : Passée → Confirmée → Préparation → Prête → Livrée) avec indicateurs colorés selon avancement réel et gestion du statut `cancelled`.
     - Informations produit/campagne complètes : photo ou icône fallback, culture, société productrice, quantité, prix unitaire et total.
     - Bloc de destination et d'arrivée : ville, dépôt de retrait avec adresse, date d'arrivée prévue (avec alerte si date reportée `previous_arrival_date`).
     - Actions contextuelles par statut : « Détails », QR Code (si non annulé/livré), « Annuler » (si `pending` uniquement) avec Dialog de confirmation et motif libre.
  3. **Tiroir de Consultation Détaillée (`src/components/orders/ResellerOrderDetailDrawer.tsx`)** :
     - Composant basé sur le `Drawer` R1 (`side="right"`), accessible, avec verrouillage du scroll et fermeture Échap.
     - Présentation exhaustive : visuel grand format du produit commandé, numéro de commande avec copie, stepper complet, société productrice (logo + lien profil public), détails campagne, quantité/prix immuable snapshot, destination + adresse dépôt complète, date d'arrivée (alerte si reportée), bloc QR Code sécurisé.
     - Bouton « Voir le QR Code » ouvrant le modal `QRCodeModal` existant depuis le tiroir.
     - Bouton « Annuler la commande » (si eligible) avec confirmation Dialog.
  4. **Composant Squelette Dédié (`src/components/orders/ResellerOrderSkeleton.tsx`)** :
     - Grille de chargement à 4 cartes statistiques + barre de filtres + 6 cartes de commandes, alignée pixel-perfect sur les dimensions réelles.
  5. **Workflows Métier 100% Préservés** :
     - `QRCodeModal` : token opaque immuable, affichage modal inchangé.
     - `cancelOrderAction` : libération atomique du stock réservé via RPC, inchangée.
     - Circuit de livraison : `confirm_order_delivery` RPC anti-double livraison, inchangée.
     - `ResellerOrderDetailView` (`/dashboard/reseller/orders/[id]`) : page de détail complète existante inchangée.

* **Validation Technique** :
  - TypeScript : 0 erreur (`npx tsc --noEmit` code 0).
  - Next.js Build : Compilé avec succès (38/38 routes certifiées, `/dashboard/reseller/orders` optimisée à 11.7 kB).

---

## 3. BILAN DE LA PHASE R4 (MES DEMANDES D'ACHAT REVENDEUR)

* **Date de validation finale** : 2026-10-03
* **Statut du projet** : 🟢 **STABLE — INTERFACE MES DEMANDES D'ACHAT REVendeur DÉPLOYÉE, TYPESCRIPT 0 ERREUR, BUILD ✓ (38/38 ROUTES)**
* **Rappel crucial de périmètre** :
  - ⚠️ **La page Flux des Productions (`FeedView.tsx`) est validée et n'a STRICTEMENT PAS été touchée.**
  - ⚠️ **La page Offres Commerciales R3 (`/dashboard/reseller/campaigns`) est validée et n'a STRICTEMENT PAS été touchée.**
  - Les autres pages métier (Commandes, Notifications, Profil, Société, Admin) restent strictement inchangées.
  - Aucune modification de logique métier, de schéma DB, de RLS ni des règles d'intégrité transactionnelle.
  - **Règle fondamentale respectée** : $\text{Demande} \neq \text{Proposition} \neq \text{Commande}$. Une demande n'engage aucun stock et ne crée aucune commande automatique.

* **Réalisations clés** :
  1. **Interface Moderne d'Approvisionnement B2B (`src/components/demands/ResellerDemandsView.tsx`)** :
     - En-tête de section moderne avec titre officiel « Mes Demandes d'Achat », fil d'Ariane de retour et description contextualisée.
     - Compteurs statistiques en temps réel fondés sur les données réelles Supabase : Total exprimé, Besoins actifs, Propositions reçues, Converties en commande.
     - Cartouche d'aide et de transparence explicitant le cycle de vie : besoin exprimé -> devis/offres reçues -> sélection et conversion en commande ferme.
     - Bouton d'action primaire « Exprimer un besoin général » ouvrant le formulaire modal `DemandFormModal`.
  2. **Barre de Recherche Multi-critères & Filtres Mobile-First** :
     - Recherche textuelle instantanée multi-champs (nom de denrée, province, ville, notes, exploitation ciblée, production liée) avec bouton d'effacement rapide (`clearable`).
     - Sélecteurs de filtres complets : Type (Demandes générales vs Sur production), Statut (Active, Convertie, Annulée, Expirée), Denrée agricole (extrait des denrées réelles du catalogue), et Toggle dynamique « Avec offres ».
     - Prise en charge mobile dédiée : bouton « Filtres » avec badge dynamique ouvrant un tiroir coulissant bas (`Drawer` R1 `side="bottom"`).
  3. **Cartes de Demandes Modernes (`src/components/demands/ResellerDemandCard.tsx`)** :
     - Zone visuelle élégante avec photo produit ou icône végétale sobre.
     - Badges distinctifs : catégorie de produit, badge de type (`Demande générale` vs `Sur production`), et statut officiel (`DemandStatusBadge`).
     - Bloc quantitatif mis en valeur : volume recherché en grand avec unité de référence.
     - Pastille/bouton dynamique vert émeraude interactif mettant en valeur le nombre de propositions reçues.
     - Métadonnées complètes : territoire de consommation (province, ville, pays), période souhaitée, exploitation ou production liée, citation des spécifications/notes.
     - Actions contextuelles : bouton « Détails », bouton « Offres » direct, bouton « Modifier » (si active et générale), et bouton « Annuler » avec confirmation sécurisée.
  4. **Tiroir de Consultation Détaillée (`src/components/demands/ResellerDemandDetailDrawer.tsx`)** :
     - Composant basé sur le `Drawer` R1 (`side="right"`), accessible, avec verrouillage du défilement et fermeture Échap.
     - Présentation exhaustive : grand format produit, volume, territoire, calendrier, fiche de la production liée (si applicable), fiche de l'entreprise ciblée, notes détaillées, et liste des devis/propositions reçues avec boutons d'accès direct.
  5. **Sécurité et Confirmation d'Annulation (`ConfirmDialog` R1)** :
     - Remplacement de `window.confirm` par le composant accessible et moderne `ConfirmDialog` de R1 (variante destructive, désactivation pendant le chargement, gestion des erreurs).
  6. **Notifications Visuelles Toast (`useToast` R1)** :
     - Retours utilisateurs fluides et esthétiques pour la création, la modification, l'annulation et la conversion en commande.
  7. **Composant Squelette Dédié (`src/components/demands/ResellerDemandSkeleton.tsx`)** :
     - Grille de chargement calquée sur les dimensions réelles pour éliminer tout saut d'affichage.
  8. **Garanties Métier & Anti-Mock Data** :
     - Zéro donnée fictive : 100% des cartes, compteurs et listes proviennent des requêtes authentiques Supabase.
     - Circuit des propositions (`DemandResponsesModal`) et conversion en commande ferme avec réservation atomique de stock (`createOrderFromDemandResponseAction`) 100% préservé.

* **Validation Technique** :
  - TypeScript : 0 erreur (`npx tsc --noEmit` code 0).
  - Next.js Build : Compilé avec succès (38/38 routes certifiées, `/dashboard/reseller/demands` optimisée à 17.8 kB).

---

## 3. BILAN DE LA PHASE R3 (OFFRES COMMERCIALES REVENDEUR)

* **Date de validation finale** : 2026-10-03
* **Statut du projet** : 🟢 **STABLE — INTERFACE OFFRES COMMERCIALES REVENDEUR DÉPLOYÉE, TYPESCRIPT 0 ERREUR, BUILD ✓ (38/38 ROUTES)**
* **Rappel crucial de périmètre** :
  - ⚠️ **La page Flux des Productions (`FeedView.tsx`) est validée et n'a STRICTEMENT PAS été touchée.**
  - Les autres pages métier (Demandes, Commandes, Notifications, Profil, Société, Admin) restent strictement inchangées.
  - Aucune modification de logique métier, de schéma DB, de RLS ni des règles d'éligibilité territoriale.

* **Réalisations clés** :
  1. **Interface Marketplace Agricole Professionnelle (`src/components/campaigns/ResellerCampaignsView.tsx`)** :
     - En-tête de section moderne avec titre officiel « Offres Commerciales », fil d'Ariane de retour et description contextualisée.
     - Compteurs statistiques en temps réel fondés sur les données authentiques : nombre total d'offres ouvertes et nombre d'offres éligibles dans la province du revendeur.
     - Cartouches d'aide et de transparence territoriale (cartes forest/earth) expliquant l'éligibilité régionale et invitant à formuler une demande d'achat si une offre ne dessert pas la région.
  2. **Barre de Recherche & Filtres Réactifs** :
     - Recherche textuelle instantanée multi-champs (titre d'offre, nom de culture/variété, dénomination de l'exploitation) avec bouton d'effacement rapide (`clearable`).
     - Sélecteur de catégorie dynamique extrait des offres réelles (`Toutes les catégories`, `Céréales`, `Maraîchage`, etc.).
     - Toggle d'éligibilité régionale « Desservant ma région ({eligibleCount}) » permettant d'isoler en 1 clic les campagnes immédiatement commandables.
     - Prise en charge mobile dédiée : bouton « Filtres » ouvrant un panneau coulissant bas (`Drawer` R1 `side="bottom"`) pour un ajustement ergonomique sans encombrer les petits écrans.
  3. **Cartes d'Offres Enrichies (`src/components/campaigns/ResellerCampaignCard.tsx`)** :
     - Zone image soignée avec ratio préservé (`h-48`, `object-cover`), gradient overlay et zoom tactile doux (`motion-safe:hover:scale-105`). En l'absence d'image, état neutre sobre sans faux visuel.
     - Badges superposés clairs : éligibilité territoriale (« Votre province est desservie » / « Non desservie »), badge statut de campagne et catégorie de produit.
     - Dénomination de l'exploitation avec logo ou icône `Building2`, localisation et lien vers son profil public.
     - Bloc financier & volumique distinctif : prix unitaire ferme avec devise et unité, et stock restant réel calculé.
     - Période de disponibilité formatée en français et arrivages prévus par ville de destination.
     - Deux actions distinctes : bouton « Détails » ouvrant la consultation complète, et bouton « Commander » (ou avertissement régional avec lien vers l'expression de besoin si hors zone).
  4. **Tiroir de Consultation Détaillée (`src/components/campaigns/ResellerCampaignDetailDrawer.tsx`)** :
     - Composant basé sur le `Drawer` R1 (`side="right"`), accessible, avec verrouillage du scroll et fermeture Échap.
     - Présentation exhaustive : grand visuel, culture, société, description détaillée de l'exploitant, stock total/réservé/restant, calendrier, villes d'arrivée, points de dépôts avec adresses complètes de retrait, et bouton d'action direct vers la commande.
  5. **Circuit de Commande Intact (`src/components/orders/OrderFormModal.tsx`)** :
     - 100% de la logique métier, des validations, du calcul de prix total et de la transaction atomique avec réservation de stock via `createOrderAction` conservés.
     - Contrôle strict anti-surréservation et verrouillage territorial inviolable.
  6. **États Loading & Empty Soignés** :
     - Composant squelette dédié `ResellerCampaignSkeleton` avec grille calquée sur la vraie interface.
     - État vide élégant (`PackageOpen`) avec double scénario : bouton de réinitialisation si filtrage actif, ou bouton d'expression de besoin d'approvisionnement si aucune offre n'est publiée.
  7. **Responsive & A11y** :
     - Calibré pour 320 px, 360 px, 390 px, 430 px, 768 px, 1024 px, 1280 px et 1440 px+.
     - Grille équilibrée `grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5 sm:gap-6`.
     - `prefers-reduced-motion` respecté sur l'ensemble des micro-interactions.

* **Validation Technique** :
  - TypeScript : 0 erreur (`npx tsc --noEmit` code 0).
  - Next.js Build : Compilé avec succès (38/38 routes, route `/dashboard/reseller/campaigns` optimisée à 11.1 kB).

---

## 3. BILAN DE LA PHASE R2 (NAVIGATION + SHELL REVENDEUR)

* **Date de validation finale** : 2026-10-03
* **Statut du projet** : 🟢 **STABLE — SHELL REVENDEUR MODERNE DÉPLOYÉ, TYPESCRIPT 0 ERREUR, BUILD ✓ (38/38 ROUTES)**
* **Rappel crucial de périmètre** :
  - ⚠️ **La page Flux des Productions (`FeedView.tsx`) est déjà validée et n'a STRICTEMENT PAS été modifiée ni refactorée dans R2.**
  - Aucune modification de cartes, filtres, données, catégories, ou logique métier.

* **Réalisations clés** :
  1. **Les 6 destinations obligatoires strictes** :
     - Respect absolu des libellés intégraux exigés, sans raccourcissement ni formulation générique :
       1. `Flux des Productions` (`/dashboard/reseller`)
       2. `Offres Commerciales` (`/dashboard/reseller/campaigns`)
       3. `Mes Demandes d'Achat` (`/dashboard/reseller/demands`)
       4. `Mes Commandes` (`/dashboard/reseller/orders`)
       5. `Notifications` (`/dashboard/reseller/notifications`)
       6. `Mon Profil` (`/dashboard/reseller/profile`)
  2. **Navigation Mobile — Bottom Navigation (`src/components/reseller/ResellerBottomNav.tsx`)** :
     - Barre fixe en bas d'écran (`fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-md border-t border-gray-200/90 shadow-[0_-4px_20px_rgba(0,0,0,0.06)]`).
     - Compatible avec les zones de sécurité système : `pb-[env(safe-area-inset-bottom)]`.
     - Lisibilité et ergonomie tactile sur tous les formats mobiles : 320 px, 360 px, 390 px, 430 px.
     - Conteneur défilable doux (`overflow-x-auto no-scrollbar scroll-smooth snap-x snap-mandatory`) avec largeur minimale garantie par onglet (`min-w-[68px] xs:min-w-[74px] sm:min-w-0`), permettant aux libellés complets de s'afficher sur 2 lignes nettes sans tronquage.
     - Centrage automatique fluide de l'onglet actif au chargement et lors de chaque navigation (`scrollIntoView` ciblé).
     - Micro-animations légères au clic (`active:scale-95 motion-reduce:transform-none`).
     - État actif clair : fond doux en pilule (`bg-forest-100/90 text-forest-800`), trait renforcé (`stroke-[2.4]`) et point indicateur sous le libellé.
  3. **Navigation Tablette & Desktop — Sidebar (`src/components/reseller/ResellerSidebar.tsx`)** :
     - Sidebar dédiée au Revendeur, permanente sur grand écran (>= 1024px, `lg`).
     - En-tête de marque avec logo végétal `Sprout` et sous-titre « Espace Revendeur ».
     - Cartouche d'identité contextuelle : nom de l'établissement, badge « Revendeur / Distributeur », localisation géographique (`locationInfo` avec icône `MapPin`).
     - Navigation principale avec les 6 destinations obligatoires et état actif bien tranché (`bg-earth-50 text-earth-900 border-l-4 border-earth-600 font-bold`).
     - Pied de sidebar : utilisateur connecté avec avatar ou initiale, et bouton de déconnexion direct sécurisé avec retour visuel d'état (« Déconnexion en cours... »).
  4. **Tiroir Latéral Mobile / Tablette (`Drawer` R1)** :
     - Réutilisation du composant `Drawer` développé en R1 (`side="left"`, flou de fond, fermeture Échap, tactile).
     - Déclenché via le bouton hamburger dans l'en-tête supérieur pour un accès complet sans encombrer l'écran.
  5. **En-tête Revendeur (`src/components/reseller/ResellerHeader.tsx`)** :
     - Barre supérieure adhésive (`sticky top-0 z-30`) avec fond en verre dépoli translucide (`bg-white/95 backdrop-blur-md`).
     - Salutation personnalisée bienveillante (« Bonjour, [Prénom] ») et localisation dynamique.
     - Cloche de notifications avec badge numérique dynamique réel (affiché uniquement si > 0, zéro faux badge).
     - Bouton d'accès direct au profil avec avatar Cloudinary ou initiale, et bouton de déconnexion immédiat sur tablette/desktop.
  6. **Orchestration du Shell (`src/components/reseller/ResellerDashboardLayout.tsx`)** :
     - Coordination transparente de la sidebar desktop, du drawer mobile, du header et de la bottom navigation.
     - Padding compensatoire sur la zone principale (`pb-28 lg:pb-12`), garantissant qu'aucun bouton d'action ou contenu ne soit masqué par la barre inférieure.
  7. **Profil et Déconnexion** :
     - `Mon Profil` reste accessible depuis la bottom bar, la sidebar, et l'avatar du header.
     - Déconnexion multi-accès (sidebar, header, page profil via `ResellerLogoutButton`).
     - Procédure de déconnexion sécurisée : purge du stockage local/session, appel Supabase client `signOut()`, Server Action `logoutAction()` (purge des cookies de session serveur et revalidation), redirection propre vers `/login`.
  8. **Garanties Métier & Anti-Mock Data** :
     - Zéro donnée fictive : notifications provenant de `getUnreadNotificationCount(user.id)`. Si 0, aucun badge affiché.
     - Aucune modification de schéma DB, de permissions RLS, de tables ou de règles métier.

* **Validation Technique** :
  - TypeScript : 0 erreur (`npx tsc --noEmit` code 0).
  - Next.js Build : Compilé avec succès (38/38 routes).

---

## 3. BILAN DE LA PHASE R1 (FONDATIONS UI/UX COMMUNES)

* **Date de validation finale** : 2026-10-01
* **Statut du projet** : 🟢 **STABLE — FONDATIONS UI NORMALISÉES, TYPESCRIPT 0 ERREUR, BUILD ✓ (38/38 ROUTES)**
* **Réalisations clés** :
  1. **Boutons normalisés (`src/components/ui/Button.tsx`)** : 7 variantes (`primary`, `secondary`, `earth`, `outline`, `ghost`, `destructive`, `success`), 5 tailles (`xs`, `sm`, `md`, `lg`, `icon`), état de chargement auto-bloquant (`isLoading`, `loadingText`), micro-interactions tactiles `motion-safe:active:scale-[0.98]`.
  2. **Tiroirs / Feuilles responsive (`src/components/ui/Drawer.tsx` & `src/components/ui/Sheet.tsx`)** : Panneau coulissant (droite sur desktop, feuille basse sur mobile), flou d'arrière-plan, verrouillage du défilement, gestion de la touche Échap, en-tête avec badge/icône, corps avec défilement interne et pied d'action adhésif.
  3. **Boîtes de dialogue & Modales (`src/components/ui/Dialog.tsx` & `src/components/ui/Modal.tsx`)** : Modales centrées avec animation pop feutrée, tailles adaptatives (`sm` à `full`), helper `ConfirmDialog` pour actions sensibles/destructives.
  4. **Primitives de formulaires (`src/components/ui/`)** :
     - `FormField` : Structure standardisée (label, astérisque obligatoire, description d'aide, message d'erreur avec icône, infobulle).
     - `Input` : Champ texte/numérique avec icônes gauche/droite, bouton d'effacement rapide (`clearable`), états d'erreur et de focus forest.
     - `Textarea` : Champ multiligne avec compteur de caractères optionnel et redimensionnement vertical.
     - `Select` : Menu déroulant natif habillé avec chevron SVG et support de groupes d'options.
     - `Switch` : Interrupteur à bascule fluide et accessible avec indicateur animé.
     - `Checkbox` : Case à cocher accessible avec coche SVG animée.
     - `RadioGroup` : Sélecteur d'options sous forme de cartes segmentées ou boutons radio classiques.
  5. **Système de Feedback & Toasts (`src/components/ui/Toast.tsx` & `src/components/ui/Alert.tsx`)** :
     - Provider global `ToastProvider` intégré dans `RootLayout` sans dépendance externe.
     - Hook `useToast()` avec méthodes directes `toast.success()`, `toast.error()`, `toast.warning()`, `toast.info()`.
     - Alertes contextuelles `Alert` (information, succès, avertissement, erreur, neutre).
  6. **Squelettes de chargement enrichis (`src/components/ui/Skeleton.tsx`)** : Ajout des primitives `SkeletonAvatar`, `SkeletonButton`, `SkeletonFormField`, `SkeletonDrawer` en conservant l'intégralité des squelettes existants.
  7. **Navigation & Outils (`src/components/ui/Toolbar.tsx`, `Tabs.tsx`, `Tooltip.tsx`)** :
     - `Toolbar` : En-tête de section avec navigation arrière, titre, badge, recherche et actions.
     - `Tabs` : Onglets accessibles défilables sur mobile (`no-scrollbar`) sous forme de pilules, lignes soulignées ou cartes.
     - `Tooltip` : Infobulles accessibles déclenchées au survol ou au focus clavier.
  8. **Index centralisé (`src/components/ui/index.ts`)** : Export propre de tous les composants pour une utilisation directe (`import { Button, Drawer, FormField } from "@/components/ui"`).
* **Règles métier & garde-fous respectés** :
  - ✅ **Aucune modification de la logique métier, des routes, du backend ou de Supabase**.
  - ✅ **La page Flux des Productions n'a pas été modifiée**.
  - ✅ **0 dépendance superflue ajoutée** (100% React + Tailwind natif).
  - ✅ **Respect strict de `prefers-reduced-motion`**.
  - ✅ **TypeScript 0 erreur (`tsc --noEmit` code 0)**.
  - ✅ **Build de production certifié (38/38 routes)**.

---

## 3. BILAN DE LA PHASE LANDING (REFONTE PAGE D'ACCUEIL INTERACTIVE)

* **Date de validation finale** : 2026-10-01
* **Statut du projet** : 🟢 **STABLE — LANDING PAGE INTERACTIVE DÉPLOYÉE, TYPESCRIPT 0 ERREUR, BUILD ✓**
* **Réalisations clés** :
  1. **`DemandTrendChart`** : Area/Line Chart SVG natif, sélecteur [ Maïs / Tomates / Manioc ], tooltip interactif, données illustratives.
  2. **`DemandGeoChart`** : Horizontal Bar Chart, 4 régions fictives, fiche territoire interactive, responsive.
  3. **`MarketDistributionChart`** : Donut Chart SVG, 4 filières, interactivité survol/clic, légende active.
  4. **`WorkflowJourney`** : Parcours 5 étapes (Producteur → Livraison), pastilles numérotées, ligne de connexion décorative desktop.
  5. **`PlatformBenefits`** : Refonte des 4 piliers (qualité, sécurité, logistique, croissance), grille responsive, micro-interactions hover.
  6. **`ScrollRevealObserver`** : IntersectionObserver léger, `prefers-reduced-motion` géré côté JS + CSS.
  7. **`globals.css`** : Keyframes enrichis, système `.reveal`/`.is-visible`/`.reveal-delay-*`, utilitaires complémentaires.
  8. **`src/lib/utils.ts`** : Fonction `cn()` locale (aucune dépendance npm ajoutée).
  9. **`components.json`** : Registres `@bklit` et `@kokonutui` pré-configurés (non utilisés en V1).
* **Règles métier respectées** :
  - ✅ Aucune donnée fictive dans Supabase.
  - ✅ Aucune logique métier touchée.
  - ✅ Routes `/login` et `/register` inchangées.
  - ✅ Authentification Supabase intacte.
  - ✅ Stockage images productions non migré.
  - ✅ Cloudinary : uniquement bannières flux, catégories, avatars revendeurs.

## 3. PROCHAINES ÉTAPES SUGGÉRÉES

Le périmètre de la V1 Expérimentale est entièrement couvert. Les pistes d'amélioration future (hors périmètre V1) :

| Priorité | Action | Contexte |
| :--- | :--- | :--- |
| 🟡 Haute | Graphiques réels dans l'espace Société | Utiliser les vraies données `demands`, `orders`, `productions` de Supabase pour des KPI réels |
| 🟡 Haute | Statistiques de demandes par production | Vue agrégée disponible (`v_market_demands_aggregated`) |
| 🟢 Moyenne | Optimisation images landing (lazy loading, WebP) | Les 5 images slider font ~1 Mo chacune |
| 🟢 Moyenne | Animation donut (stroke-dashoffset CSS) | Réveil visuel du graphique annulaire au scroll |
| ⚪ Basse | Intégration Bklit (charts library) | Nécessite `clsx`, `tailwind-merge`, `motion`, `@visx/*` |

---

## 4. BILAN DE LA PHASE 28 (FERMETURE AUTOMATIQUE PAR DESTINATION) — ARCHIVÉ

* **Date de validation finale** : 2026-09-29
* **Statut du projet** : 🟢 **STABLE — FERMETURE RÉGIONALE DES CAMPAGNES DÉPLOYÉE, TYPESCRIPT 0 ERREUR**
* **Réalisations clés** :
  1. **Colonne `order_deadline_date`** : sur `campaign_destinations`, nullable, avec index partiel. `NULL` = pas de limite (backward-compatible).
  2. **RPC `create_order_with_reservation`** : étape 7bis de vérification deadline avant stock. Message distinct selon le motif.
  3. **RPC `update_destination_order_deadline`** : fermeture ciblée, notification `DESTINATION_FERMEE` aux revendeurs concernés uniquement.
  4. **Service `campaignEligibility.ts`** : raison `DESTINATION_DEADLINE_EXPIRED` avec message localisé par province.
  5. **UI** : badge "Délai dépassé" (orange), "Stock épuisé" (gris), "Offre fermée" (gris foncé) distinctement rendu dans FeedProductionCard et ResellerProductionDetailActions.
  6. **CompanyCampaignCard** : affichage inline deadline + badge rouge/orange, champ "Date Limite de Commande" dans le modal de modification.
  7. **Compte à rebours Revendeur** : décompte dynamique des jours restants dans `ResellerProductionDetailActions` ciblé sur la région du revendeur connecté (alerte ambre si ≤ 3 jours, émeraude sinon).
  8. **Garde-fous anti-dates passées** : interdiction stricte de toute date passée (ouverture, clôture, arrivée destination, deadline destination) via attributs `min`, validations formulaires et contrôles serveur Server Actions.
* **Règles métier respectées** :
  - ✅ Jamais de fermeture globale si une seule destination expire.
  - ✅ Commandes existantes toujours intactes (fermeture = pas de nouvelles commandes).
  - ✅ Contrôle serveur inviolable dans la transaction SQL.
  - ✅ 0 donnée fictive — NULL = comportement inchangé.

---

## 3. BILAN DE LA PHASE 27 (SAISONS AGRICOLES SANS ANNÉE CALENDAIRE)
* **Réalisations clés** :
  1. **Schéma Base de Données (Migration 23)** :
     - 4 nouvelles colonnes `SMALLINT` nullable : `planting_start_month`, `planting_end_month`, `harvest_start_month`, `harvest_end_month`.
     - Contraintes `CHECK (value IS NULL OR (value >= 1 AND value <= 12))` sur chaque colonne.
     - Pas de contrainte `start < end` : les saisons cycliques (ex: octobre→février) sont parfaitement valides.
     - 7 productions existantes migrées automatiquement (extraction du mois depuis l'ancienne date).
     - Colonnes legacy `period_start` / `period_end` **préservées** (aucun breaking change).
  2. **Utilitaire Partagé (`src/lib/utils/seasonalMonths.ts`)** :
     - `MONTHS_FR`, `getMonthName`, `getMonthShortName`, `formatSeasonalPeriod` (gère les saisons cycliques), `formatProductionSeasonCalendar`.
  3. **Types TypeScript mis à jour** :
     - `ProductionItem`, `FeedProductionItem`, `CompanyPublicProductionItem`, `CompanyCampaignItem.production`, `EligibleProductionOption` — ajout des 4 colonnes, conservation des legacy.
  4. **Actions Serveur refactorées** :
     - `createProductionAction` et `updateProductionAction` : saisie de 4 mois entiers, `period_start` auto-géré (NOT NULL legacy).
  5. **Formulaire de Création/Édition (`ProductionFormModal.tsx`)** :
     - 4 sélecteurs de mois (plantation début/fin, récolte début/fin) remplaçant les `<input type="date">`.
     - Aperçu temps réel : "🌱 Plantation : avril–juin".
     - Note contextuelle sur les saisons cycliques.
  6. **Affichage Saisonnier sur toutes les Vues** :
     - `ProductionCard`, `ProductionDetailView`, `CompanyPublicProductionsList`, page détail revendeur `/dashboard/reseller/productions/[id]`.
     - État vide élégant : "Calendrier non renseigné" (aucune donnée fictive).
* **Validation** :
  - TypeScript (`npx tsc --noEmit`) : **0 erreur**.
  - Supabase : migration 23 appliquée, données migrées, contraintes actives.

---

## 2. BILAN DE LA PHASE 26 (REFONTE UI/UX — MARKETPLACE FEED)

* **Date de validation finale** : 2026-09-29
* **Statut du projet** : 🟢 **STABLE — CARTES COMPACTES VALIDÉES, TYPESCRIPT 0 ERREUR**
* **Réalisations clés** :
  1. **Grille Responsive Marketplace (`FeedView.tsx`)** :
     - Remplacement de `grid-cols-1 sm:grid-cols-2 lg:grid-cols-3` par `grid-cols-2 lg:grid-cols-3 xl:grid-cols-4`.
     - 2 colonnes dès 320px mobile, 3 colonnes à 1024px (lg), 4 colonnes à 1280px (xl).
     - Gaps adaptés : `gap-3 sm:gap-4 lg:gap-5`.
  2. **Carte de Production Compacte (`FeedProductionCard.tsx`)** :
     - Image `aspect-ratio: 4/3` avec `object-fit: cover` via `absolute inset-0` — aucune hauteur fixe.
     - Zoom image au survol desktop : `motion-safe:group-hover:scale-[1.04]`.
     - **Informations retirées de la carte** : localisation géographique (disponible en page détail uniquement).
     - Badges compacts : catégorie `max-w-[80px]`, statut avec émoji (`🌱`, `✓`, `📅`), campagne avec icône `Megaphone`.
     - Typographies mobiles-first : `text-[9px] sm:text-[10px]`, `text-[11px] sm:text-sm`.
     - Padding réduit : `p-2 sm:p-3` (contre `p-3.5 sm:p-4` précédemment).
     - Boutons compacts : `py-1.5 text-[9px] sm:text-[10px]`.
     - Animations préservées : `animate-fade-in-up` avec stagger `min(index*55, 330)ms`.
     - `motion-safe:` préfixé sur toutes les animations — respect `prefers-reduced-motion`.
  3. **Skeleton Aligné (`FeedSkeleton.tsx`)** :
     - Grille identique à la vraie : `grid-cols-2 lg:grid-cols-3 xl:grid-cols-4`.
     - Zone image skeleton `style={{ aspectRatio: "4/3" }}`.
     - Corps skeleton réduit : padding `p-2 sm:p-3`, bouton `h-7`.
  4. **Images des productions** :
     - Mécanisme de stockage et de récupération inchangé (Supabase Storage `public-assets/productions`).
     - **Non migrées vers Cloudinary** dans cette tâche — la migration Cloudinary concerne uniquement les images admin/bannières.
  5. **Logique métier inchangée** :
     - Boutons d'action : `Commander` (campagne active + éligible), `Faire une demande` (growing/harvested), `Hors zone` (non éligible).
     - Éligibilité régionale, RLS, Supabase, commandes, demandes — zéro modification.
  6. **Breakpoints utilisés** :
     - Mobile : 320px–430px → 2 colonnes
     - Tablette : 768px+ → 2 colonnes (lg non encore atteint)
     - Desktop : 1024px+ (lg) → 3 colonnes
     - Grand écran : 1280px+ (xl) → 4 colonnes
* **Validation** :
  - TypeScript (`npx tsc --noEmit`) : **0 erreur**.
  - Composants modifiés : `FeedProductionCard.tsx`, `FeedSkeleton.tsx`, `FeedView.tsx`.
  - Supabase, tables, RLS, logique métier : **zéro modification**.

---

## 3. BILAN DE LA PHASE 23 (STABILISATION RLS & RESTAURATION DES FLUX)

* **Date de validation finale** : 2026-09-25
* **Statut du projet** : 🟢 **STABLE — RÉCURSION RLS ÉLIMINÉE, CATALOGUES & FLUX RESTAURÉS À 100%**
* **Réalisations clés** :
  1. **Élimination définitive de l'erreur PostgreSQL 42P17** :
     - Remplacement des sous-requêtes RLS circulaires par des fonctions `SECURITY DEFINER` étanches (`can_company_view_demand`, `reseller_has_order_or_demand_on_production`, `reseller_has_order_on_company_product`).
     - Restauration de la visibilité des 73 produits du catalogue, des 2 produits configurés de Synapta (`Maïs de Matadi`, `Pastèque de la vallée`), de sa production récoltée de pastèque et du flux revendeur public.
  2. **Persistance et Visibilité Immédiate après Configuration** :
     - Les produits configurés par une exploitation réapparaissent instantanément et persistent après actualisation.
  3. **Build & Tests 100% Validés** :
     - Compilation Next.js : 36/36 routes opérationnelles avec 0 erreur.
     - Tests d'accès société, revendeur et administrateur vérifiés avec succès sur données réelles.

---

## 3. BILAN DE LA PHASE 21 (RÈGLE MÉTIER CRITIQUE — ÉLIGIBILITÉ RÉGIONALE DES COMMANDES)

* **Date de validation finale** : 2026-09-24
* **Statut du projet** : 🟢 **STABLE — RÈGLE D'ÉLIGIBILITÉ RÉGIONALE HOMOLOGUÉE & BLINDÉE**
* **Réalisations clés** :
  1. **Source de Vérité Inviolable (`public.resellers.province_id`)** :
     - Récupération de la province du revendeur exclusivement depuis son enregistrement authentifié en base, ignorant tout paramètre client URL/localStorage/input.
  2. **Contrôle Serveur Atomique (`create_order_with_reservation`)** :
     - Suppression de l'ancienne surcharge de fonction vulnérable (7 paramètres).
     - Validation d'éligibilité : correspondance obligatoire entre la province du revendeur et les destinations (`campaign_destinations`) ou zones (`campaign_delivery_zones`). Rejet catégorique avec message : `"Cette campagne n'est pas disponible dans votre région"`.
     - Verrouillage de la destination et du dépôt sur le territoire revendeur (rejet si tentative de commander sur une autre ville/destination).
     - Alignement complet du schéma : snapshots immuables, absence de colonnes erronées.
  3. **Alignement des Notifications de Campagne (`notify_resellers_on_campaign_opened`)** :
     - Filtrage des alertes de campagne pour ne notifier que les revendeurs dont le territoire actuel est effectivement couvert par l'offre.
  4. **Adaptation Visuelle de l'Interface Sans Masquage** :
     - Le flux des productions et la liste des offres maintiennent la visibilité des campagnes pour tous les revendeurs.
     - Boutons d'action contextuels : `[ 🛒 Commander ]` en vert si éligible, `[ Non disponible dans votre région ]` si non éligible avec orientation vers l'expression de besoin.
     - `OrderFormModal` verrouillé strictement sur la destination du territoire du revendeur.
     - Confirmation explicite lors de la modification de localisation dans le profil avec préservation des commandes historiques.
  5. **Homologation Complète** :
     - Suite SQL `supabase/tests/phase21_reseller_regional_eligibility_test.sql` validée à 100% (10 scénarios réussis, dont 3 campagnes x 3 revendeurs et le test de contournement malveillant repoussé côté serveur).
     - Typecheck TypeScript (`npx tsc --noEmit`) : 0 erreur.
     - Compilation Next.js de production (`npm run build`) : 36/36 routes compilées avec succès.

---

## 3. BILAN DE LA PHASE 20 (ÉVOLUTION DES CAMPAGNES & LOGISTIQUE D'ARRIVÉE)

* **Date de validation finale** : 2026-09-23
* **Statut du projet** : 🟢 **STABLE — NOUVEAU FONCTIONNEMENT DES CAMPAGNES DÉPLOYÉ & HOMOLOGUÉ**
* **Réalisations clés** :
  1. **Destinations Multi-Villes & Dépôts d'Arrivée** :
     - Modélisation relationnelle : `campaign_destinations` (ville, date d'arrivée prévue, date précédente) et `campaign_depots` (nom, commune, quartier, adresse, complément).
     - RLS hermétique : lecture publique pour toute campagne active, insertion/mise à jour strictement réservée aux membres de l'entreprise propriétaire.
  2. **Attribution & Snapshots Logistiques Immuables** :
     - Enrichissement de `orders` avec `destination_id`, `depot_id`, `expected_arrival_date_snapshot`, `destination_city_snapshot`, `depot_name_snapshot`.
     - Intégration dans la RPC transactionnelle `create_order_with_reservation` avec vérification d'appartenance du dépôt et capture immuable du snapshot complet.
  3. **Report de Date d'Arrivée & Notifications Ciblées** :
     - Procédure RPC `update_destination_arrival_date` permettant à la société de décaler la date d'arrivée pour une ville donnée.
     - Mise à jour atomique du snapshot sur toutes les commandes actives (`pending`, `confirmed`, `preparing`, `ready`) de cette ville.
     - Émission de notification ciblée `DATE_ARRIVEE_MODIFIEE` strictement circonscrite aux revendeurs ayant commandé sur cette ville (zéro fuite inter-villes).
  4. **Fin Automatique de Campagne & Réactivation des Demandes** :
     - Procédure RPC `check_and_close_expired_campaigns()` et neutralisation automatique des campagnes dont `end_date < CURRENT_DATE`.
     - Blocage transactionnel de toute nouvelle commande dès la clôture.
     - Réactivation automatique du bouton « Faire une demande » dans le flux revendeur sur la production récoltée dès la fin de campagne.
  5. **Interfaces Utilisateur Responsive** :
     - `CampaignFormModal` : création intuitive multi-villes et multi-dépôts (accordéons dynamiques, validation de dates).
     - `OrderFormModal` : sélection guidée de la ville et du dépôt lors de la commande.
     - `CompanyCampaignCard` : consultation des villes d'arrivée et modale de report de date d'arrivée.
     - `ResellerOrderCard` & `ResellerOrderDetailView` : badge logistique et fiche détaillée d'arrivée et de retrait.
     - `CompanyOrderDetailView` : affichage complet de la ville, date et coordonnées du dépôt choisi.
     - `NotificationsView` : prise en charge complète du type `DATE_ARRIVEE_MODIFIEE` avec redirection sécurisée.
  6. **Homologation Complète** :
     - Suite SQL `supabase/tests/phase20_campaign_evolution_test.sql` exécutée et validée à 100% sur Supabase (8 étapes).
     - Typecheck TypeScript (`npx tsc --noEmit`) : 0 erreur.
     - Build de production Next.js (`npm run build`) : 36/36 routes compilées avec succès.

---

## 2. BILAN DE LA PHASE 18 (STABILISATION, INTÉGRITÉ HISTORIQUE & COHÉRENCE V1)

* **Date de validation finale** : 2026-09-22
* **Statut du projet** : 🟢 **STABLE — HISTORIQUE COMMERCIAL BLINDÉ & WORKFLOWS HARMONISÉS**
* **Réalisations clés** :
  1. **Snapshots Immuables et Résolution des Commandes Disparues** :
     - Les commandes et lignes de commandes intègrent désormais des colonnes figées garantissant la persistance intégrale des libellés et entreprises historiques même si la production, le produit ou la campagne parente est archivée ou désactivée.
     - Les requêtes SQL de commandes utilisent désormais des `LEFT JOIN` sécurisés avec repli automatique sur les snapshots.
  2. **Sécurisation RLS & Accès aux Données Historiques** :
     - Les politiques RLS sur `campaigns`, `productions` et `company_products` autorisent formellement les revendeurs à lire les entités liées à leurs commandes et demandes passées.
  3. **Suppression Sécurisée & Désactivation Douce** :
     - La suppression d'une production ou d'un produit configuré d'exploitation est strictement bloquée si un historique commercial (`orders`, `campaigns`, `demands`, `stock_reservations`) existe.
     - Le catalogue global officiel (`products`) est protégé de toute altération par une exploitation.
  4. **Résolution de l'Erreur 404 Campagne** :
     - Création de la route `/dashboard/company/campaigns/new` avec pré-remplissage et ouverture automatique de la modal adossée à la production récoltée.
  5. **Bascule Dynamique du Feed Revendeur en Campagne Active** :
     - Les productions associées à une campagne de vente active affichent un badge `CAMPAGNE EN COURS`, les informations de prix/stock disponible et un bouton prioritaire `[ 🛒 Commander ]` déclenchant la commande ferme.
  6. **Centre de Notifications & Ciblage Précis** :
     - Les demandes de revendeurs génèrent automatiquement une notification interne pour les exploitants (`notify_company_on_demand_received`).
     - Les notifications d'ouverture de campagne ciblent strictement les revendeurs ayant fait une demande sur cette production.
  7. **Robustesse du Scan QR & Recherche Commande** :
     - Sélection systématique de `qr_code_token`, prise en charge transparente des URL scannées, jetons, identifiants `CMD-...` et UUIDs par la procédure `lookup_order_for_delivery`.
  8. **Homologation Complète** :
     - Suite SQL `supabase/tests/phase18_stabilization_and_coherence_test.sql` exécutée et validée avec succès sur Supabase.
     - Typecheck TypeScript (`npx tsc --noEmit`) : 0 erreur.
     - Build Next.js de production (`npm run build`) : 34/34 routes compilées avec succès.

---

## 3. BILAN DE LA PHASE 16 (QR CODE, RECHERCHE RAPIDE & LIVRAISON V1)

* **Date de validation finale** : 2026-09-22
* **Statut du projet** : 🟢 **STABLE — LIVRAISON ET SCAN QR HOMOLOGUÉS**
* **Réalisations clés** :
  1. **Token QR Opaque & Immuable** :
     - Colonne `qr_code_token` générée automatiquement par trigger à chaque nouvelle commande.
  2. **Présentation Côté Revendeur** :
     - Modale vectorielle `QRCodeModal` affichant le QR code et le numéro lisible sur le détail et les cartes de commande revendeur.
  3. **Widget Recherche Rapide Société** :
     - `CompanyOrderLookupWidget` sur `/dashboard/company/orders` avec scanner caméra (`QRScannerModal`) et saisie manuelle.
  4. **Isolation Multi-Sociétés Stricte** :
     - La procédure `lookup_order_for_delivery` filtre strictement par l'entreprise de l'utilisateur connecté (`auth.uid()`).
     - Réponse neutre ("Commande introuvable") sans fuite d'information si la commande appartient à un tiers.
  5. **Confirmation de Livraison Sécurisée & Anti-Double Livraison** :
     - Procédure RPC `confirm_order_delivery` avec verrou pessimiste `FOR UPDATE`.
     - Statut figeant `delivered`, confirmation de la réservation de stock (`stock_reservations.status = 'confirmed'`), journalisation dans `audit_logs` (`ORDER_DELIVERED`) et notification `COMMANDE_LIVREE` au revendeur.
     - Exception explicite en cas de tentative de confirmation ultérieure.
  6. **Homologation Complète** :
     - Suite SQL `supabase/tests/phase16_qr_and_delivery_test.sql` validée (7/7 scénarios).
     - Build Next.js et TypeScript 100% conformes.

---

## 3. FEUILLE DE ROUTE FUTURE (POST-V1 EXPÉRIMENTALE)

Les fonctionnalités suivantes sont officiellement documentées pour les versions ultérieures (V2+) :
1. **Paiement Mobile Money & pawaPay** : intégration transactionnelle des flux monétaires.
2. **Gestion des Abonnements Payants & Facturation**.
3. **Quotas Bloquants d'Utilisation**.
4. **Logistique Avancée & Livraisons Partielles / Bons de transport multi-étapes**.
5. **Algorithmes de Notation & Score de Fiabilité (0-100)**.
6. **IA Prédictive & Recommandations Agronomiques / Marché**.
7. **Application Mobile Native Flutter**.
