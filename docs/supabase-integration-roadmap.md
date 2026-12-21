# FEUILLE DE ROUTE D'INTÉGRATION SUPABASE — RADIZA WEB + MOBILE (docs/supabase-integration-roadmap.md)
*Memory Bank — Plateforme Agricole V1 Expérimentale*
*Établie le 2026-11-29 (ADR-084) ; **révisée et consolidée le 2026-11-30** par une mission exclusivement documentaire (aucune opération sur le code, Git, Supabase ni les déploiements). Plan de travail : rien n'y est réalisé, rien n'y est décidé à la place du propriétaire du projet. Chaque phase, chaque opération sur la base et chaque déploiement demandent son accord explicite (AGENTS.md, Règle 4).*

Document compagnon : `docs/supabase-integration-audit.md`, constat daté du 2026-11-29, **non modifié** dans son corps ; un état des constats au 2026-12-14 y est ajouté en tête (lot E, ADR-101). Pour les constats (S-01 à S-15, niveaux de preuve, état des migrations), l'audit fait foi et la feuille de route s'y adapte. Les écarts relevés entre l'audit, la version initiale de ce document, la Memory Bank et le code sont listés au §20.

---

## 0. SYNTHÈSE ET MODE D'EMPLOI

### 0.1 Situation au 2026-11-30
* Aucune recommandation de l'audit n'est appliquée. Aucune sauvegarde complète n'existe (S-13). Le seul relevé de l'état réel de la base date du 2026-11-24 [P] ; tout changement postérieur est [V].
* Le Web local (non commité, non déployé) ne peut être déployé qu'après la migration 035, car il lit `company_product_private_notes` [C].
* Le mobile n'a ni bibliothèque Supabase ni configuration de connexion [C]. Ses écrans M1 à M6.3 fonctionnent en mode « non connecté » ou dans l'aperçu de démonstration réservé au développement.

### 0.2 Enchaînement retenu
```
PHASE 0  Sauvegarde ─► preuve de restauration ─► relevé en lecture seule ─► décisions
         ═══ porte G0 : aucune écriture en base avant ce point ═══
PHASE 1  C1 (historique) ─► 034 ─► 037 ─► 035              (une autorisation par opération)
PHASE 2  Déploiement Web W1 ─► recette ─► observation ─► 036
         ═══ porte G2 : première connexion du mobile (session, lectures) ═══
PHASE 3  MP-2 ─► MP-5 ─► MP-3a ─► MP-4 ─► déploiement Web W2 ─► MP-3b
PHASE 4  Socle mobile (code préparé sans connexion dès la phase 0) ─► session ─► accès et onboarding (après MP-2)
PHASE 5  Revendeur : lectures ─► écritures ─► demandes (après MP-3a)
PHASE 6  Société : lectures ─► écritures ─► catalogue et productions ─► campagnes (après MP-4 et MP-5)
PHASE 7  Reportées : A1 (MP-1) ─► photos (MP-7) ─► dépendances natives groupées ─► liens
PHASE 8  Durcissements (MP-6, S-06, fonctions SECURITY DEFINER, Auth) ─► recette ─► builds ─► publication
```
Le lot 4.1 (socle mobile sans connexion) peut avancer pendant les phases 0 à 3. MP-6 peut être avancée à tout moment après la phase 1. Les phases 5 et 6 peuvent se chevaucher une fois la phase 4 acceptée. MP-1 (A1) se place en phase 7 (scénario A) ou en phase 3, avant W2 (scénario B) : §9.5.

### 0.3 Principales corrections apportées par la révision (détail au §20)
1. Le rapprochement C1 passe **avant** la 034 : le script C1-A exige exactement 14 lignes d'historique ; inscrire d'abord la 034 (convention ADR-040) le ferait échouer.
2. Sauvegarde et restauration sont distinguées : `pg_restore --list` ne prouve que la lisibilité de l'archive ; un test réel de restauration sur une copie locale est ajouté.
3. Les sauvegardes doivent avoir une copie hors du disque du poste : C: et D: sont deux partitions du même disque.
4. Un second projet Supabase n'est pas disponible au plan actuel (deux projets gratuits déjà pris et à conserver, constat documenté du 2026-11-06). Le projet unique de l'ADR-076 est maintenu sous conditions, complété par un banc local restauré depuis la sauvegarde.
5. Ordre sans rupture : W1 après 035 et avant 036 ; RPC MP-3a, puis W2, puis retrait MP-3b ; chemins Storage du Web avant le resserrement MP-7b.
6. S-04 : RPC retenue comme solution cible (justification au §8.8) ; le déclencheur de garde seulement comme mesure transitoire, sur décision.
7. Codes d'erreur du mobile alignés sur le contrat existant (`VALIDATION`, `CONFLICT`, `UNKNOWN`), sans en créer.
8. Liens profonds : le schéma `radiza://` ne se valide pas dans Expo Go ; tests sur un build de développement, ou parcours par le Web.
9. Missions réorganisées : 21 à 26 missions Claude au lieu de 28 à 42, sans jamais regrouper des opérations de production qui demandent des validations séparées.

### 0.4 Repères de lecture
* [P], [C], [D], [V] : niveaux de preuve de l'audit (§2.1). Les faits ajoutés par la révision portent le même repère, avec leur date.
* **[PROPRIÉTAIRE]** : étape que seul le propriétaire du projet peut accomplir ou autoriser.
* W1, W2, W3 : déploiements successifs du Web. MP-3a / MP-3b et MP-7a / MP-7b : temps « ajout » puis « retrait » d'une même proposition.
* G0 à G5 : portes de passage (§4.1).
* D-01 à D-28 : décisions attendues (§17).
* Prochaine mission recommandée : §19.13.

---

## 1. OBJET, PÉRIMÈTRE ET PRINCIPES

### 1.1 Objet
Plan de référence pour brancher Radiza Mobile sur les données réelles de Supabase, en corrigeant d'abord ce qui doit l'être dans la base et sur le Web, sans fenêtre de rupture entre la base, le Web déployé et le mobile. Chaque mission future y trouve ses prérequis, ses interdits, son ordre, ses tests et ses critères d'acceptation.

### 1.2 Périmètre
* **Inclus** : sauvegarde et restauration ; relevé de l'état réel ; rapprochement de l'historique (C1) ; migrations préparées 034 à 037 ; migrations proposées MP-1 à MP-7 ; constats S-01 à S-15 ; déploiements du Web nécessaires ; branchement des services mobiles des lots M1 à M6.3 ; authentification mobile ; photos et Storage ; recette ; préparation de la publication Android.
* **Exclus** : refonte des interfaces mobiles validées ; administration sur le mobile (elle reste sur le Web) ; fonctionnalités futures FUT-01 à FUT-10 (paiement, abonnements, quotas, PostGIS, IA, etc.) ; notifications push et écriture hors ligne tant qu'elles ne sont pas décidées ; iOS (aucun appareil de test, D-24).

### 1.3 Principes d'architecture, à préserver dans toutes les missions
1. Supabase est la source unique de vérité du Web et du mobile : mêmes comptes, mêmes données métier.
2. Les lectures mobiles passent directement par Supabase sous RLS lorsque la politique dit exactement qui voit quoi, avec des listes de colonnes explicites.
3. Les écritures sensibles (plusieurs tables, stock, statut, montant, règle à ne pas contourner, notification liée) passent par des RPC transactionnelles.
4. Une écriture directe n'est admise que si les politiques, les droits de colonnes et les déclencheurs garantissent déjà les règles métier.
5. Une route serveur (`/api/mobile/v1`) n'existe que pour un secret ou un traitement serveur réel (signature Cloudinary) ; elle crée son client Supabase avec le jeton de l'utilisateur.
6. Jamais de clé `service_role` dans le mobile, ni dans une route appelée par le mobile.
7. Aucune donnée sensible exposée par une lecture trop large.
8. Aucune écriture hors ligne tant que la synchronisation et la gestion des conflits ne sont pas définies.
9. Aucune donnée fictive (Règle 2). L'aperçu de démonstration reste réservé au développement, toutes écritures refusées.
10. Une règle qui doit valoir pour le mobile descend dans la base ; elle n'est pas recopiée dans une seconde API.

### 1.4 Interdits permanents
* `supabase db push`, `supabase migration up`, `supabase migration repair` (ADR-076, audit §3.2). La recommandation contraire de `docs/test-environment-setup.md` §6 est caduque (§20).
* Outil MCP `apply_migration` pour appliquer une migration (ADR-040 : incompatible) ; application par le SQL Editor, d'un seul bloc.
* Rejouer 011, 012, 013, 020 ou 025 sur la production.
* Écriture en base, déploiement ou commande Git sans autorisation explicite et ponctuelle du propriétaire.
* Exécuter en production une suite de tests qui crée des comptes ou des données (`business_rules_031_test.sql`, `business_rules_032_test.sql`, etc.), même annulée.
* Afficher ou recopier une adresse e-mail (`schema_migrations.created_by`, `auth.users`) ; écrire un mot de passe ou une clé dans un fichier du dépôt ou dans la conversation.
* Modifier ou désactiver la tâche `radiza_close_expired_campaigns` (activation autorisée par le propriétaire, ADR-076).

---

## 2. ÉTAT RÉEL CONNU ET NIVEAUX DE PREUVE

### 2.1 Niveaux de preuve (repris de l'audit §0)
| Repère | Signification |
| :--- | :--- |
| **[P]** | Prouvé sur la production en lecture seule le 2026-11-24 (cartographie de 296 empreintes, ADR-076). **Non revérifié depuis.** |
| **[C]** | Confirmé dans le code ou les migrations du dépôt local : ce que la base *devrait* contenir si l'historique est fidèle. |
| **[D]** | Documenté seulement (Memory Bank), sans preuve technique relevée. |
| **[V]** | **À vérifier sur Supabase** : aucune preuve disponible depuis le poste. |

Règle : un fichier de migration présent dans le dépôt ne prouve jamais son application ; un constat [C] ou [D] n'est jamais présenté comme un fait de production.

### 2.2 État connu
| Domaine | État | Preuve |
| :--- | :--- | :--- |
| Migrations 001–010, 014–018, 021–024, 026–033, `20261030112554` | Appliquées | [P] |
| 019 | Fortement étayée | [P] |
| 011, 012, 013, 020, 025 | Indéterminées, effets remplacés : ne jamais les rejouer | [P] |
| 034 à 037 | Préparées dans `supabase/pending/`, non appliquées | [P] au 2026-11-24 ; [V] depuis |
| Historique des migrations | 14 lignes pour 34 fichiers ; C1 préparé, non exécuté | [P] |
| `products_select_active` (008) | Absente de la production, présente dans le dépôt | [P] ; [C] |
| Notes internes (`company_products.notes`) | 12 lignes, 0 note | [P] au 2026-11-24 |
| Tâche de clôture | Active, `5 0 * * *` UTC, 18 exécutions réussies sur 18 | [P] |
| `public-assets` | JPEG, PNG, WebP seulement | [P] |
| Sauvegardes | Extraits partiels du 2026-11-24 (`D:\radiza-securite-p0\sauvegardes\2026-11-24`, SHA-256 consignés) ; aucune sauvegarde complète ; plan gratuit sans sauvegarde restaurable | [D] ADR-076 ; audit S-13 |
| Projets Supabase | Deux projets gratuits par organisation, tous deux pris et à conserver (2026-11-06) ; branches Supabase réservées aux offres payantes (2026-11-01) | [D] `test-environment-setup.md` §1 |
| E-mails d'Auth | Service intégré : envoi aux seuls membres de l'équipe du projet, quelques e-mails par heure | [D] 2026-11-03, `test-environment-setup.md` §2 et §8 ; [V] configuration actuelle |
| Fonctions | 50, dont 45 `SECURITY DEFINER` (analyse statique) | [C] ; [V] nombre réel |
| Web local | Non commité, non déployé ; lit la table des notes privées | [C] ; [D] |
| Middleware Web | `middleware.ts` à la racine ; `src/middleware.ts` absent : ignoré par Next (application dans `src/app`) | [C] ; constat du build du 2026-11-20 |
| Mobile | Aucune bibliothèque Supabase, aucune variable d'environnement ; `scheme: "radiza"` déclaré ; pas d'`android.package` | [C] `mobile/package.json`, `mobile/app.json` |
| Poste de développement | 3,9 Go de RAM ; C: presque plein ; C: et D: sur le même disque ; ni client PostgreSQL, ni CLI Supabase, ni Docker | [D] |

### 2.3 À établir par le relevé (phase 0)
Présence réelle des politiques, droits et définitions depuis le 2026-11-24 ; S-04 (politiques de `demands`, absence de garde) ; S-05 (définition de `complete_user_onboarding`, défaut de `reseller_type`) ; droits réels des fonctions (S-09, S-10, revue `SECURITY DEFINER`) ; politiques Storage (S-11) ; zones (S-12) ; absence de politique DELETE sur `demands` ; paramètres Auth et SMTP ; Security Advisor ; schémas et extensions présents ; volumétrie et absence d'utilisateurs réels ; inscription du schéma `public` par les rôles clients ; fuseau horaire de la base.

---

## 3. ARCHITECTURE CIBLE WEB + MOBILE

### 3.1 Principe directeur
Une seule source de vérité métier : **la base Supabase** (RLS, déclencheurs, fonctions SQL). Le Web et le mobile sont deux clients de la même base, avec la même clé publique et la session de l'utilisateur. Les actions serveur Next.js restent la couche d'appel du Web ; toute règle qui doit valoir aussi pour le mobile descend dans la base, au lieu d'être recopiée dans une seconde API.

### 3.2 Canal de chaque opération
| Canal | Quand l'utiliser | Exemples Radiza |
| :--- | :--- | :--- |
| **Lecture directe sous RLS** (PostgREST) | Listes et fiches dont la politique dit exactement qui voit quoi | Flux, productions, campagnes, commandes, demandes, propositions, notifications, profils, géographie, catalogue |
| **RPC** (`REVOKE … FROM PUBLIC, anon` ; `GRANT … TO authenticated`) | Écriture sur plusieurs tables ; écriture transactionnelle (stock, montant, statut) ; règle qui ne doit pas pouvoir être contournée ; notification dans la même transaction | Commandes, annulation, livraison, statuts de commande, création de campagne (MP-4), modification et réouverture de campagne, dates de destination, demandes (MP-3), onboarding |
| **Écriture directe sous RLS et déclencheurs** | Une seule table appartenant à l'utilisateur, déjà protégée par des colonnes autorisées et des déclencheurs | Profil et territoire du revendeur, profil de la société, statut et visibilité des productions et des produits, propositions (`guard_demand_response_write`), `notifications.read_at`, notes privées (après 035), statut d'une campagne (déclencheurs 031 et 032, notification par RPC séparée comme sur le Web) |
| **Route Web `/api/mobile/v1`** (jeton de l'utilisateur, client Supabase créé avec ce jeton, jamais `service_role`) | Seulement pour un secret serveur ou un service tiers | Signature des envois Cloudinary (photo du revendeur), si la photo reste sur Cloudinary (D-14) |

La « voie C » du guide mobile (§4) se réduit en conséquence : demandes et création de campagne deviennent des RPC partagées par le Web et le mobile ; une route `/api/mobile/v1` n'est créée que si aucun des trois premiers canaux ne convient.

### 3.3 Authentification, sessions, rôles
* Supabase Auth partagé (même projet, mêmes comptes). Web : `@supabase/ssr` et cookies ; middleware à rendre effectif (S-06, §7.3).
* Mobile : `@supabase/supabase-js`, session chiffrée sur l'appareil, rafraîchissement suspendu et repris selon `AppState`, retour des liens d'e-mail selon l'option retenue (§13).
* Rôles : `profiles.role` (`company`, `reseller`, `admin`, `unassigned`) via `current_user_role()`. Le mobile lit le profil après connexion et oriente vers l'onboarding, l'espace Société ou l'espace Revendeur ; l'administration reste sur le Web.
* Aucune session simulée ; l'aperçu de démonstration reste réservé au développement (ADR-077, ADR-081).

### 3.4 Correspondance des erreurs (contrat existant, sans code nouveau)
Le contrat `mobile/src/services/contracts/result.ts` définit `NOT_CONNECTED`, `NETWORK`, `UNAUTHENTICATED`, `FORBIDDEN`, `VALIDATION`, `NOT_FOUND`, `CONFLICT` et `UNKNOWN` [C] ; les écrans testent déjà ces valeurs. L'implémentation Supabase les produit ainsi :

| Situation | Code | Affichage |
| :--- | :--- | :--- |
| Configuration absente, ou service pas encore branché | `NOT_CONNECTED` | État « non connecté » existant |
| Réseau indisponible, délai dépassé | `NETWORK` | Message réseau ; données déjà lues conservées |
| Session absente, expirée ou refusée | `UNAUTHENTICATED` | Retour à la connexion |
| Droit ou politique refusé (SQLSTATE 42501 notamment) | `FORBIDDEN` | Message d'accès |
| Ligne absente ou invisible sous RLS | `NOT_FOUND` | « Introuvable », sans distinguer les deux cas (comme le Web) |
| Refus métier du serveur (`RAISE EXCEPTION`, contrainte nommée) | `VALIDATION` | Message français du serveur, tel quel |
| Conflit d'état prévu par un contrat (ex. livraison déjà confirmée, guide mobile §5.3) | `CONFLICT` | Message du serveur |
| Tout autre cas | `UNKNOWN` | Message générique |

Les codes SQLSTATE et PostgREST exacts sont établis par essai au lot 4.1, puis figés par des tests. Un code nouveau ne s'ajoute que sur nécessité démontrée.

### 3.5 Lectures, synchronisation, cache
* Listes de colonnes explicites ; lecture en panne ≠ liste vide ; jamais de faux zéro (ADR-049, ADR-054, ADR-066).
* Synchronisation V1 : actualisation par glissement et relecture au retour sur l'écran ; aucune écriture hors ligne, aucune persistance simulée.
* Cache de lecture (`@tanstack/react-query`) : facultatif, sur accord. Temps réel : plus tard.

### 3.6 Notifications
* V1 : table `notifications`, écrite par les RPC `notify_*`, dans la même transaction que l'action métier quand une RPC porte l'action (MP-3, MP-4).
* Notifications push (`expo-notifications`) : hors V1 tant qu'elles ne sont pas décidées.

### 3.7 Transactions et traçabilité
* Toute opération touchant au stock, au statut d'une commande ou au cycle de vie d'une campagne passe par une RPC transactionnelle (déjà le cas pour les commandes ; MP-4 pour la création de campagne).
* Les nouvelles RPC écrivent dans `audit_logs` comme les RPC de commande.
* Chaque application de migration est consignée : ligne d'historique (ADR-040), ADR, `changelog.md`, `development-status.md`.
* Double envoi depuis le mobile : bouton désactivé pendant l'envoi. Clé d'idempotence des commandes : amélioration à étudier si des doublons apparaissent.

### 3.8 Logique partagée
Les règles pures restent dans `src/lib/utils` (Web) et `mobile/src/domain` (mobile), avec tests de parité (unités, quantité minimale, territoire, type de revendeur, statut effectif). Un paquet partagé n'est pas nécessaire en V1. Le serveur reste seul juge à l'écriture.

### 3.9 Secrets et configuration
* `EXPO_PUBLIC_SUPABASE_URL`, `EXPO_PUBLIC_SUPABASE_ANON_KEY` (et `EXPO_PUBLIC_API_BASE_URL` si une route est créée) : valeurs publiques, fournies par le propriétaire au franchissement de G2 seulement, dans un fichier `.env*.local` ignoré par Git (guide mobile §5.2).
* Tout `EXPO_PUBLIC_*` est public : jamais de secret.
* `service_role` : seulement dans des outils d'administration hors application, manipulés par le propriétaire.
* Le matcher du middleware Web (une fois actif, S-06) exclut les routes `/api/mobile/` : elles n'ont pas de cookie et ne doivent pas déclencher un appel inutile à Supabase Auth.

---

## 4. CONDITIONS PRÉALABLES ET BLOCAGES

### 4.1 Portes de passage
| Porte | Conditions, toutes requises | Débloque |
| :--- | :--- | :--- |
| **G0 — Base protégée** | Sauvegarde complète vérifiée (intégrité et restauration, ou risque accepté par écrit, D-02) ; relevé du jour comparé ; dérives arbitrées ; décisions D-01 à D-05 et D-06 (a) rendues | Toute écriture en base |
| **G1 — Corrections préparées appliquées** | C1, 034, 037, 035 appliquées et contrôlées ; lignes d'historique inscrites | Déploiement W1 |
| **G2 — Sécurité validée pour le mobile** | G1 ; W1 déployé et recetté ; **validation explicite de la sécurité par le propriétaire** (ADR-072, condition 3) | Première connexion du mobile : session et lectures |
| **G3 — Règles métier en base** | MP-2, MP-5, MP-3a, MP-4 appliquées ; W2 déployé et recetté ; MP-3b appliquée | Écritures mobiles des demandes et des campagnes en vue de la publication |
| **G4 — Photos** | Web avec chemins par société (MP-7a) déployé et vérifié ; MP-7b appliquée ; D-14 rendue | Envoi de photos depuis le mobile |
| **G5 — Publication** | G3 ; MP-6 ; S-06 ; 036 ; revue `SECURITY DEFINER` close ; réglages Auth de production (SMTP) ; données d'essai traitées (D-22) ; recette croisée ; environnement d'essai durable décidé (D-06 ; avant la mise en service si elle précède la publication, §12.3) ; exigences du store (D-23, D-24) | Publication |

### 4.2 Matrice des blocages
| Action | Bloquée tant que |
| :--- | :--- |
| Toute écriture en base (migration, C1, données) | G0 n'est pas franchie |
| 034, 037, 035 | C1 n'est pas exécuté (ou ses scripts régénérés, §6.3) |
| Déploiement W1 | 035 n'est pas appliquée et contrôlée ; contenu de W1 non validé (D-08) |
| 036 | W1 n'est pas déployé, recetté et observé ; un client déployé lit encore `company_products.notes` |
| Première connexion du mobile | G2 |
| Onboarding mobile (écriture) | MP-2 |
| Demandes mobiles (écriture) | MP-3a ; publication : MP-3b |
| Création ou modification de campagne mobile | MP-4 et MP-5 |
| Catalogue mobile avec notes | 035 (lecture de la table privée seulement) |
| Photos mobiles | G4 |
| Date de livraison estimée (A1), sur le Web ou le mobile | MP-1 appliquée et contrôlée en production (§9.5) ; D-12 |
| Publication | G5 |

### 4.3 Ce qui avance sans attendre (aucune écriture en base, aucune connexion)
* Préparation et répétition des migrations sur banc (PGlite, puis copie restaurée une fois la sauvegarde faite).
* Lot 4.1 : socle mobile sans connexion, après accord sur les dépendances (D-15).
* Préparation de W1 : tests, TypeScript, build dans une copie sur D:.
* Préparation du lot S-06 (sans déploiement).
* Documentation.

---

## 5. SAUVEGARDE ET AUDIT DE L'ÉTAT RÉEL

### 5.1 Principe
Aucune écriture en base sans sauvegarde complète **vérifiée**. Une sauvegarde est refaite le jour de chaque séance d'écriture (phases 1, 2, 3, 7, 8) ; avec le kit du lot 0.1, cela prend quelques minutes au propriétaire.

### 5.2 Répartition des rôles
* **[PROPRIÉTAIRE]** : exécute `pg_dump` (il saisit le mot de passe de la base au moment de la commande ; jamais écrit dans un fichier, un script ou la conversation) ; copie les fichiers Storage ; choisit, chiffre et détient les supports ; relève les réglages Auth et le Security Advisor dans le tableau de bord ; valide.
* **Claude** : prépare la procédure et les scripts hors dépôt (sur D:) ; vérifie l'intégrité ; mène le test de restauration local sur autorisation ; compare et rédige les rapports. Il ne voit ni mot de passe ni clé.

### 5.3 Outils et connexion
* Client PostgreSQL 17 (`pg_dump`, `pg_restore`, `psql`), de version majeure au moins égale à celle du serveur (17.6 [P]), en binaires portables hors de C: (D:, ou M: si ce lecteur est toujours disponible [V]). L'empreinte de l'archive téléchargée est consignée ; l'éditeur n'en publie pas, elle identifie donc le fichier sans l'authentifier (constat du 2026-11-06).
* Chaîne de connexion relevée dans le tableau de bord : connexion directe ou pooler en mode session ; compatibilité IPv4 ou IPv6 du réseau du poste [V] ; SSL exigé.
* Moment : en dehors de l'exécution de la tâche de clôture (00:05 UTC).
* Alternative : exécution sur un autre poste du propriétaire, avec le même kit.

### 5.4 Contenu de la sauvegarde
| Élément | Format ou moyen | Remarque | Dans la restauration locale R1 (§5.7) |
| :--- | :--- | :--- | :--- |
| Base | `pg_dump` en **format personnalisé** (`-Fc`), complet : propriétaires et droits conservés (ni `--no-owner` ni `--no-acl`) | Archive principale ; sa table des matières (`pg_restore --list` : noms d'objets, aucune donnée) est conservée avec elle | Seule source de R1, restaurée depuis une table des matières filtrée |
| Base | `pg_dump` en **format SQL** (`-Fp`) | Lisible sans `pg_restore` ; contrôle indépendant | Non utilisée : pas de restauration sélective |
| Schémas couverts | `public`, `auth`, `storage`, `cron`, `supabase_migrations` au minimum, plus les schémas relevés au §5.9 (n° 14) | Un essai préalable en structure seule (`--schema-only`), puis le dump complet, signalent tout schéma ou toute table gérée que `postgres` ne peut pas lire [V] (`pg_dump` s'arrête à la première erreur) : chaque refus devient une exclusion explicite, consignée, jamais contournée | Périmètre au §5.7 |
| Fichiers Storage | Copie de tous les objets de `public-assets`, avec leur chemin complet (et de `private-documents` s'il contient des fichiers [V]) | Hors de la base ; nombre et tailles rapprochés de `storage.objects` ; outil de copie à choisir au lot 0.1 [V] | Non restaurables (aucun service Storage local) : contrôlés par nombres, tailles et empreintes |
| Configuration hors base | Inventaire écrit : Auth (Site URL, URL de redirection, fournisseurs, confirmation de l'e-mail, mots de passe, limites, SMTP, modèles d'e-mail), réglages de l'API, fonctions Edge [V], secrets du coffre (noms seulement) [V] | Aucune valeur secrète consignée | Non restaurable : sert à reconfigurer un projet |
| Rôles | Liste des rôles, de leurs attributs et de leurs appartenances (relevé) | `pg_dump` n'exporte pas les rôles | Recréés sans droit de connexion ni mot de passe, avant la restauration |

### 5.5 Intégrité (ce n'est pas une preuve de restauration)
* SHA-256 de chaque fichier (`SHA256SUMS`), recalculé sur chaque support après copie.
* `pg_restore --list` : prouve seulement que l'archive est lisible et donne sa table des matières. **Il ne prouve pas qu'une restauration réussit.**
* Fichier SQL : ligne de fin de `pg_dump` présente ; taille cohérente avec l'archive.
* Nombre d'objets Storage copiés = nombre d'objets de `storage.objects` ; tailles concordantes.

### 5.6 Conservation
* Contenu sensible : adresses, empreintes de mots de passe, jetons et sessions (`auth`), coordonnées, données métier. Chiffrement obligatoire (conteneur ou disque chiffré, au choix du propriétaire, D-01).
* Deux supports au moins, dont un **hors du disque du poste** (C: et D: sont deux partitions du même disque) : disque externe ou autre machine. Jamais dans le dépôt ; jamais dans un dossier synchronisé non chiffré (OneDrive est présent sur le poste).
* Conservation : jusqu'à la sauvegarde vérifiée suivante, et au moins jusqu'à la fin de la phase concernée.

### 5.7 Vérification de restauration, dans un environnement distinct
| Option | Environnement | Prouve | Ne prouve pas | Faisabilité |
| :--- | :--- | :--- | :--- | :--- |
| **R1 (recommandée)** | PostgreSQL 17 portable local sur un volume chiffré dédié, écoute sur 127.0.0.1 seulement, rôles Supabase simulés, comme l'environnement `M:\radiza-pg` du 2026-11-06 | Que l'archive se restaure : structure et données des schémas retenus ; nombres de lignes, empreintes de fonctions, politiques, contraintes, déclencheurs et droits identiques au relevé | Auth, Storage, PostgREST, `pg_cron` (indisponible sous Windows), Realtime, extensions propres à Supabase, restauration dans un projet Supabase | Faisable sur le poste : une instance de ce type a servi le 2026-11-06 à rejouer les migrations sur une base vierge (aucune sauvegarde de production restaurée à ce jour ; instance supprimée depuis, à recréer) ; téléchargement et volume chiffré à autoriser (D-02) |
| R2 | Second projet Supabase | Restauration la plus fidèle (Auth, Storage, PostgREST) | — | Indisponible au plan actuel [D] : libérer l'autre projet ou changer d'offre (coût à vérifier par le propriétaire) |
| R3 | Pile Supabase locale (CLI + Docker) | Comme R2, en local | — | Impossible sur le poste (RAM, WSL absent) [D]. Une machine distante (Codespaces, GitHub Actions) est **exclue pour la sauvegarde** : données personnelles hors du contrôle du propriétaire |

**Périmètre de R1.** La table des matières de l'archive (`pg_restore --list`) est filtrée avant la restauration : chaque entrée exclue y est mise en commentaire, puis `pg_restore --use-list --single-transaction` restaure le reste en une seule transaction, annulée à la première erreur. Le superutilisateur local, qui n'existe que dans cette instance, lance la restauration afin de rétablir les propriétaires d'origine.

| Catégorie | Objets | Traitement | Raison |
| :--- | :--- | :--- | :--- |
| Restaurés (structure et données) | `public`, `supabase_migrations`, `auth`, `storage` (métadonnées et politiques, sans fichiers) | Depuis l'archive | `profiles.id` référence `auth.users(id)` [C] : la contrainte exige les lignes de `auth.users` ; les politiques appellent `auth.uid()` et `storage.foldername()` ; C1 se répète sur `supabase_migrations` |
| Restaurées si PostgreSQL les fournit | Extensions de la distribution (`pgcrypto`, `uuid-ossp`, etc.) dans le schéma `extensions`, selon le relevé [V] | Créées par la restauration | Valeurs par défaut et fonctions qui en dépendent |
| Simulés | Rôles relevés (`anon`, `authenticated`, `service_role`, `authenticator`, propriétaires des schémas gérés, autres), créés sans droit de connexion ni mot de passe, avec leurs attributs relevés (`BYPASSRLS`, héritage, appartenances) ; `postgres` non superutilisateur, comme le 2026-11-06 (attributs réels à confirmer par le relevé [V]) ; contexte d'un utilisateur posé par `SET ROLE authenticated` et les réglages lus par `auth.uid()` (`request.jwt.claims` ou équivalent, selon la définition restaurée) | Script de préparation, avant la restauration ; contexte posé dans chaque test | Politiques et gardes évaluées comme pour un appel authentifié, mais sans PostgREST |
| Exclus | Extensions absentes de PostgreSQL pour Windows (`pg_cron`, `pg_graphql`, `supabase_vault`, `pg_net`, `pgsodium`, etc. [V]) et leurs schémas (`cron`, `graphql`, `graphql_public`, `vault`, `net`, `pgsodium`) ; `realtime` et autres schémas de service (aucun usage dans le code [C]) ; déclencheurs d'événement de la plateforme, dont `ensure_rls` [P 2026-11-24] ; publications | Mis en commentaire ; liste des exclusions établie d'avance depuis la table des matières et le relevé | Non installables ou sans objet en local |
| Restaurées, inutilisables | Fonctions applicatives qui appelleraient un objet exclu [V] | Créées (`pg_dump` désactive la vérification du corps des fonctions) ; échec à l'appel seulement ; listées | — |

Sans `ensure_rls`, une table créée sur la copie ne reçoit pas de RLS automatique (effet exact en production [V]) : chaque migration active RLS explicitement, et la répétition le vérifie.

**Ce que R1 ne reproduit pas.** R1 ne vérifie que la base de données :
* Auth : ni connexion, ni jetons, ni e-mails, ni fournisseurs ; les lignes de `auth` ne sont que des données ;
* Storage : ni fichiers, ni envoi, ni lecture, ni contrôle des types et des tailles par le service ;
* PostgREST : ni API HTTP, ni vérification des jetons, ni en-têtes (dont `Prefer: timezone`), ni cache du schéma ;
* `pg_cron` : aucune planification ; la fonction de clôture peut être appelée à la main pendant une répétition ;
* rôles internes et privilèges de la plateforme, extensions exclues, Realtime, fonctions Edge, clés, secret JWT et réglages du projet.

Une vraie restauration Supabase, dans un projet neuf, suivrait la procédure officielle en vigueur [V] et demanderait en plus : la configuration Auth et Storage reprise de l'inventaire (§5.4), le renvoi des fichiers, la tâche planifiée recréée sur décision, de nouvelles clés pour le Web et le mobile. Elle n'est pas testable au plan actuel, faute de second projet [D].

**Protection de la copie restaurée.** La copie contient les données de `auth` (adresses, empreintes de mots de passe, jetons, sessions) et des données personnelles de `public` (`profiles` : nom, téléphone ; `companies` : adresse, téléphone, e-mail [C]).
1. Volume chiffré dédié, monté seulement pendant la séance, au choix du propriétaire (D-02) : disque virtuel VHDX chiffré par BitLocker sur D: (inclus dans Windows 10 Entreprise ; droits d'administrateur et stratégie du poste [V]), conteneur VeraCrypt (logiciel à installer, sur accord) ou support externe chiffré.
2. Tout reste sur ce volume : binaires, répertoire de données, journaux du serveur et de `pg_restore`, table des matières filtrée, sorties des comparaisons. Rien sur C:, dans le dépôt, ni dans un dossier synchronisé (OneDrive) ou sauvegardé automatiquement ; volume exclu de l'indexation de Windows.
3. Instance isolée : écoute sur 127.0.0.1 seulement, port non standard, authentification `scram-sha-256` sans règle `trust`, aucun service Windows (démarrage et arrêt à la main) ; jamais reliée au Web ni au mobile.
4. Mot de passe de l'instance choisi et saisi par le propriétaire, jamais écrit dans le dépôt ni dans la conversation ; aucun mot de passe de la production n'est utilisé.
5. Journaux : `log_statement = 'none'`. Les lignes `DETAIL` et `CONTEXT` des erreurs, notamment pendant le chargement des données, peuvent citer des valeurs : elles ne quittent jamais le volume.
6. Seuls sortent du volume (rapport, conversation) : nombres de lignes, empreintes, définitions de schéma (fonctions, politiques, contraintes, droits) et en-têtes des erreurs (`from TOC entry` : type, schéma et nom de l'objet). Jamais une valeur de ligne. Claude n'exécute, sur autorisation, que des scripts dont la sortie est ainsi limitée ; le propriétaire peut aussi les exécuter et transmettre le résumé (D-02).
7. Variante réduite, sur décision (D-02) : `auth` en structure seule, contrainte `profiles.id → auth.users(id)` exclue et notée. Elle expose moins, mais ne prouve ni la restauration des comptes ni cette contrainte.
8. Risque résiduel : des pages de mémoire peuvent être écrites dans le fichier d'échange (sur C:) pendant la séance ; son effacement à l'arrêt est un réglage de Windows, sur décision du propriétaire.

**Conservation et destruction.**
* Durée : une séance (vérification du lot 0.1c ou répétition), à la fin de laquelle la copie est détruite ; aucune copie de la copie.
* Exception, seulement sur décision (D-02) : conservation entre les séances d'une même vérification ou répétition, au plus jusqu'à la fin de la phase et jamais au-delà de la sauvegarde suivante ; instance arrêtée et volume démonté entre les séances ; secrets d'authentification neutralisables après les comptages (sessions et jetons vidés, empreintes de mots de passe effacées), puisque les répétitions de migrations n'en ont pas besoin.
* Destruction : arrêt de l'instance ; suppression du répertoire de données, des journaux et des sorties ; démontage puis suppression du volume ou du conteneur ; contrôle que les chemins n'existent plus ; date consignée dans le journal des sauvegardes, sans donnée. Sur un SSD, réécrire un fichier ne garantit pas l'effacement de ses données : la protection repose sur le chiffrement dès la création, et la suppression du conteneur chiffré laisse une copie illisible sans sa clé.
* Hors de cette exception, chaque répétition repart d'un volume neuf et d'une restauration neuve.

Critères d'acceptation de R1 :
1. aucune erreur sur la liste filtrée ; tout objet exclu figure sur la liste d'exclusions établie d'avance ; un ajout imprévu est consigné et expliqué avant une nouvelle restauration complète ;
2. nombres de lignes par table identiques au contenu de l'archive, puis au relevé ;
3. empreintes des fonctions, définitions des politiques, contraintes, déclencheurs et droits identiques au relevé ;
4. aucune valeur de ligne sortie du volume ;
5. copie détruite selon la procédure ci-dessus, sauf décision contraire (D-02).

La copie restaurée sert aussi de **banc de répétition** des migrations (§12) : elle reflète la production, à la différence d'une base reconstruite depuis le dépôt (la 014 échoue sur une base vierge sans pré-script, constat du 2026-11-06 ; la politique `products_select_active`, absente de la production, y réapparaît tant que la 037 n'est pas jouée, constat du 2026-11-24). Elle ne remplace pas les contrôles en production pour ce qu'elle ne reproduit pas ; chaque répétition repart d'une restauration neuve, ce qui reteste la sauvegarde.

Jamais de restauration sur le projet de production. Si aucune restauration n'est possible, la sauvegarde est « intègre mais non prouvée restaurable » : le propriétaire doit accepter ce risque par écrit (D-02) avant G0.

### 5.8 Schémas gérés par Supabase et fichiers Storage : limites et précautions
| Élément | Contenu | Limite | Précaution | Dans R1 |
| :--- | :--- | :--- | :--- | :--- |
| `auth` | Utilisateurs, identités, sessions, jetons de rafraîchissement, facteurs | Structure gérée par la plateforme (propriétaire interne, version du service Auth) : elle ne se restaure pas telle quelle dans un autre projet ; données très sensibles | Sauvegarder structure et données ; restaurer seulement pour vérification (R1) ou selon la procédure officielle de Supabase en vigueur [V] ; jamais par-dessus un schéma `auth` existant ; ne jamais afficher son contenu | Structure et données restaurées sur le volume chiffré (structure seule dans la variante réduite) ; seuls des nombres de lignes en sortent ; aucun service Auth |
| `storage` | Métadonnées (`storage.buckets`, `storage.objects`) et politiques | Les fichiers ne sont pas dans la base | Copie séparée des fichiers ; rapprocher nombres et tailles ; des métadonnées restaurées sans leurs fichiers donnent des liens morts | Métadonnées et politiques restaurées ; aucun fichier, aucun service Storage |
| `cron` | Tâche `radiza_close_expired_campaigns`, historique des exécutions | Extension gérée ; `pg_cron` absent d'un PostgreSQL sous Windows | Sauvegarder la définition de la tâche ; ne jamais la recréer ni l'activer sur une copie sans décision ; ne jamais la modifier en production | Exclu ; définition de la tâche conservée en texte (relevé n° 10) |
| `supabase_migrations` | Historique des migrations | C1 dépend de son état exact (14 lignes, 10 empreintes) ; `created_by` contient une adresse | Sauvegarder ; ne jamais afficher `created_by` ; après C1, la copie `schema_migrations_avant_rapprochement_20261124` fait partie des sauvegardes suivantes | Restauré : sert à répéter C1 ; `created_by` jamais lu en sortie |
| Autres schémas gérés (`extensions`, `graphql`, `realtime`, `vault`, etc.) | Selon le relevé [V] | Gérés par la plateforme | Inventorier ; ne jamais restaurer par-dessus une installation existante ; secrets éventuels consignés par leur nom seulement | `extensions` : seulement les extensions fournies par PostgreSQL ; les autres sont exclus (§5.7) |
| Déclencheurs d'événement de la plateforme | Dont `ensure_rls` (fonction `rls_auto_enable`) [P 2026-11-24] | Créés et gérés par la plateforme | Ne jamais les modifier | Exclus ; effet compensé dans les migrations (RLS activée explicitement) |
| Rôles | `anon`, `authenticated`, `service_role`, rôles internes | Non exportés par `pg_dump` | Relevés, puis simulés dans R1 | Recréés sans droit de connexion ni mot de passe, avec les attributs relevés ; privilèges internes de la plateforme non reproduits |

### 5.9 Relevé de l'état réel, en lecture seule
Outil (D-03) : SQL Editor (le propriétaire exécute les requêtes préparées et transmet les résultats) ou outil MCP Supabase en lecture seule (Claude exécute, sur autorisation écrite ; mode lecture seule de l'outil ou transaction `READ ONLY` à vérifier [V]). Jamais `apply_migration`.

| N° | Objet | Source | Constats visés |
| :---: | :--- | :--- | :--- |
| 1 | Politiques RLS | `pg_policies` (table, commande, rôles, `qual`, `with_check`) ; `relrowsecurity` de chaque table | S-01, S-02, S-03, S-04, S-12 ; absence de politique DELETE sur `demands` [C] |
| 2 | Droits sur tables et colonnes | `information_schema.role_table_grants`, `column_privileges` (`PUBLIC`, `anon`, `authenticated`, `service_role`) ; `pg_default_acl` | S-01, S-02 ; colonnes autorisées de `profiles`, `companies`, `notifications` |
| 3 | Droits EXECUTE | `has_function_privilege` pour `PUBLIC`, `anon`, `authenticated` sur chaque fonction de `public` | S-09, S-10 ; RPC révoquées par 030 à 032 |
| 4 | Définitions et empreintes des fonctions | `md5(pg_get_functiondef(oid))`, `prosecdef`, `proconfig` (`search_path`), propriétaire, langage | Comparaison aux empreintes du 2026-11-24 ; revue du §5.11 |
| 5 | Déclencheurs | `pg_trigger` : table, moment, événements, fonction, activation | Gardes 030 à 032 ; absence de garde sur `demands` (S-04) |
| 6 | Contraintes | `pg_get_constraintdef` (CHECK, FK, UNIQUE) | `min_order_quantity` (S-08) ; non comparées le 2026-11-24 |
| 7 | Colonnes | Types, nullabilité, valeurs par défaut | `resellers.reseller_type` (S-05) ; non comparés le 2026-11-24 |
| 8 | Index | `pg_indexes.indexdef` | Non comparés le 2026-11-24 |
| 9 | Vues | Définition, `security_invoker` | `v_market_demands_aggregated` |
| 10 | Tâches `pg_cron` | `cron.job` (planification, commande, activation) ; 20 dernières exécutions | C5 (ADR-076) |
| 11 | Storage | `storage.buckets` (public, taille maximale, types MIME) ; politiques de `storage.objects` ; nombre et taille des objets par bucket et par premier dossier | S-11 ; écart X4 |
| 12 | Historique des migrations | Version, nom, `md5(statements)`, nombre de lignes ; **jamais `created_by`** | C1 (préconditions : 14 lignes, 10 empreintes) ; absence de 034 à 037 |
| 13 | Schéma `public` | `has_schema_privilege` (`anon` et `authenticated`, droit CREATE) | Revue R-2 (`search_path`) |
| 14 | Extensions, schémas, rôles | `pg_extension`, `pg_namespace`, `pg_roles` | Périmètre de la sauvegarde ; rôles à imiter (R1) |
| 15 | Volumétrie | Nombre de lignes par table ; répartition de `profiles.role` ; nombre de comptes Auth (jamais leur contenu) | Choix d'environnement (§12) ; confirmation « données d'essai seulement » par le propriétaire |
| 16 | Paramètres Auth | Tableau de bord, par le propriétaire : Site URL, URL de redirection, fournisseurs, confirmation, règles de mot de passe, limites, durée des jetons, SMTP, modèles d'e-mail | S-15 ; §13 |
| 17 | Security Advisor | Tableau de bord, ou outil de lecture autorisé | S-15 |
| 18 | Données ciblées | `count(notes)` de `company_products` ; campagnes où `min_order_quantity > marketable_quantity` ; anciennes unités « sac 50kg » (facultatif) ; fuseau horaire de la base | S-01, MP-5, B3, MP-1 |

### 5.10 Comparaison et rapport de dérive
* Références : dépôt (`supabase/migrations/`, `supabase/pending/`), cartographie du 2026-11-24 (outils et sorties dans `D:\radiza-securite-p0\`), extraits partiels.
* Classement de chaque écart :
  - identique ;
  - écart connu et accepté : absence de `products_select_active`, fonction de plateforme `rls_auto_enable` et déclencheur `ensure_rls`, table `_backup_profiles_pre_auth4` ;
  - **dérive nouvelle** : arrêt, consignation, arbitrage du propriétaire avant toute écriture.
* Sortie : rapport daté (données brutes hors dépôt, synthèse dans la Memory Bank) ; repères [P] mis à jour avec la nouvelle date ; liste des [V] levés.

### 5.11 Revue des fonctions `SECURITY DEFINER`
L'audit recense 45 fonctions `SECURITY DEFINER` sur 50 (analyse statique [C]). Ce nombre n'est pas une vulnérabilité en soi : `SECURITY DEFINER` est le moyen normal de faire porter une règle par la base (RPC de commande, aides de politiques sans récursion). La revue vérifie la cohérence de chaque fonction, sur sa **définition réelle** relevée en production.

| Contrôle | Résultat attendu | Écart et traitement |
| :--- | :--- | :--- |
| `search_path` | Fixé (`''`, ou `public, pg_temp`) dans `proconfig` | Absent : à corriger, en priorité si la fonction est exécutable par un client. `public, pg_temp` : acceptable tant que `public` n'est pas inscriptible par `anon` et `authenticated` (revue R-2, `docs/security-search-path-review.md`) ; alignement sur `''` en option (D-11) |
| Droits EXECUTE | RPC applicatives : `authenticated` seulement ; aides de politiques : rôles dont les politiques les appellent ; fonctions de déclencheur et fonctions techniques (`check_and_close_expired_campaigns`) : aucun rôle client | Droit en trop : `REVOKE` dans MP-6 ou une proposition dédiée |
| Identité | `auth.uid()` contrôlé (non nul) quand la fonction agit pour l'utilisateur | Contrôle à ajouter |
| Appartenance | `is_company_member` (ou équivalent) avant toute lecture ou écriture d'une société | Contrôle à ajouter |
| Rôle | `current_user_role()` quand la fonction est réservée à un rôle | Contrôle à ajouter |
| Paramètres | Aucun paramètre ne permet de viser un autre utilisateur ou une autre société sans contrôle (cas de S-09) ; réponse neutre en cas d'échec (modèle `lookup_order_for_delivery`) | Paramètre lié à `auth.uid()` ou contrôlé |
| Données renvoyées | Strictement nécessaires : pas de colonne privée, pas de jeton de QR côté Société | Réduction du résultat |
| SQL dynamique | Aucun `EXECUTE` construit avec une entrée non contrôlée | Réécriture |
| Propriétaire | Rôle attendu [V] | Arbitrage |

* **Résultat attendu** : un tableau d'une ligne par fonction (signature réelle, `DEFINER` oui ou non, `search_path`, droits, contrôles, verdict : conforme, à durcir, à justifier).
* **Conditions de validation** : chaque « à durcir » rattaché à MP-6 ou à une proposition nouvelle numérotée à la suite (MP-8 et suivantes), jamais corrigé hors migration ; chaque « à justifier » arbitré par le propriétaire ; tests SQL avec rôle simulé et appels PostgREST anonymes pour les fonctions exposées ; Security Advisor sans alerte de sécurité inexpliquée.
* **Calendrier** : première version au relevé (phase 0) ; clôture avant la publication (lot 8.1).

---

## 6. RAPPROCHEMENT C1

### 6.1 Constat [P]
`supabase_migrations.schema_migrations` : 14 lignes pour 34 fichiers. 001 à 009 et 024 sont inscrites sous l'horodatage de leur application ; 026, 027, 028 et `20261030112554` sous leur numéro ; 20 ne sont pas inscrites. Classement : 28 prouvées, 019 fortement étayée, 5 indéterminées (011, 012, 013, 020, 025) dont les effets ont été remplacés.

Risque (S-14) : un outil qui compare l'historique aux fichiers croirait manquantes des migrations appliquées ou dépassées ; `db push` rejouerait 011, 012, 013, 020 et 025 et remplacerait des fonctions actuelles par d'anciennes versions.

### 6.2 Variantes
Scripts préparés le 2026-11-24 dans `supabase/operations/` (`2026-11-24_c1_rapprochement_historique_A.sql`, `…_B.sql`, `…_retour_arriere.sql`), vérifiés sur banc (20/20), **non exécutés**.

| | C1-A | C1-A + B |
| :--- | :--- | :--- |
| Ce que fait le script | Copie intégrale de l'historique dans `supabase_migrations.schema_migrations_avant_rapprochement_20261124` (fermée aux clients) ; renumérotation des 10 lignes vers le numéro de fichier (texte, auteur et clés conservés) ; inscription de 15 migrations (14 prouvées, plus 019) avec `statements` à NULL et un marqueur dans `created_by` | A, puis inscription des 5 indéterminées, marquées « remplacée, application non prouvée » |
| Historique obtenu | 29 lignes ; 011, 012, 013, 020 et 025 absentes | 34 lignes, une par fichier |
| Ce que l'historique affirme | Seulement ce qui est prouvé ou fortement étayé | Aussi que les 5 ne doivent plus jamais être appliquées, sans affirmer leur application |
| Risque restant | Un `db push --include-all` (interdit) rejouerait les 5 | Lecture trompeuse de l'historique si le marqueur est ignoré ; aucun effet sur les objets |
| Prérequis | G0 ; relevé : 14 lignes, 10 empreintes inchangées, aucune ligne ajoutée depuis le 2026-11-24 ; décision D-04 ; SQL Editor, un seul bloc ; retour arrière prêt | Les mêmes, plus A exécutée (29 lignes) |
| Retour arrière | `…_retour_arriere.sql` : restaure les 14 lignes depuis la copie (précondition : copie présente, 14 lignes) ; la copie reste en place (suppression sur autorisation distincte) | B seule : `DELETE` des 5 lignes marquées ; A + B : même script de retour |
| Effet sur la base | Aucun objet applicatif ni donnée métier touché | Idem |

### 6.3 Ordre : C1 avant 034 (correction de la révision)
Les préconditions de C1-A exigent exactement 14 lignes, et ses postconditions refusent toute version absente des 34 fichiers. Or l'application de 034, 035 ou 037 s'accompagne de l'inscription de sa ligne d'historique (convention ADR-040 ; en-têtes des fichiers 035 et 037). Donc :
* **ordre recommandé** : C1 (A ou A + B) → 034 → 037 → 035, chaque migration étant ensuite inscrite sous son numéro de fichier, après déplacement du fichier dans `supabase/migrations/` sans le renommer ;
* si le propriétaire préfère appliquer 034 avant C1, les scripts C1 doivent d'abord être **régénérés** (nouvelles préconditions, nouvelle liste de versions), répétés sur banc et relus.

La formule de l'ADR-076 (« puis le rapprochement C1 ») et l'ordre de la version initiale de ce document (lots 1.1 et 1.2 avant 1.3) sont corrigés en ce sens. Toute dérive de l'historique constatée au relevé impose aussi la régénération ; à défaut, les préconditions arrêteraient le script sans dommage.

### 6.4 Exécution (hors de cette mission)
**[PROPRIÉTAIRE]** dans le SQL Editor (ADR-040), d'un seul bloc, après la sauvegarde du jour. Contrôle immédiat : 29 ou 34 lignes, aucune version sans fichier, 10 lignes renumérotées identiques à leur copie. Aucune autre opération dans le même bloc. Aucun `migration repair`, `db push` ni `migration up`.

### 6.5 Recommandation (décision D-04 du propriétaire)
A + B : l'historique sert d'abord à empêcher un outil de rejouer une migration ; inscrire les 5 migrations dépassées, marquées comme non prouvées, ferme ce risque sans rien modifier dans la base. A seule reste acceptable si le propriétaire veut un historique limité aux faits prouvés : l'interdiction de `db push`, `migration up` et `migration repair` porte alors seule la protection.

---

## 7. PLAN DE CORRECTION DE SÉCURITÉ S-01 À S-15

### 7.1 Classement
| Classe | Constats |
| :--- | :--- |
| **A. Bloquant avant toute écriture en base** | S-13 (sauvegarde), S-14 (C1, avant les migrations) |
| **B. Bloquant avant la première connexion du mobile** (G2, condition de l'ADR-076) | S-01 (035 + W1), S-02 (034), S-03 (037) |
| **C. Bloquant avant l'écriture mobile concernée** | S-05 (MP-2 → onboarding), S-04 (MP-3a → demandes), S-07 (MP-4 → création de campagne), S-08 (MP-5 → création et modification de campagne), S-11 (MP-7b → photos) |
| **D. Nécessaire avant la publication** | S-04 (MP-3b, retrait des droits), S-01 (036), S-06 (middleware), S-09, S-10 et S-12 (MP-6), revue `SECURITY DEFINER` close, S-15 (Auth de production, SMTP) |
| **E. Vérifications sur la production** (relevé, phase 0) | S-01 (nombre de notes), S-02, S-03, S-04, S-05, S-09 (droits réels), S-10, S-11, S-12, S-14 (préconditions C1), S-15 (Auth, Security Advisor) |
| **F. Améliorations complémentaires** | R-2 (`search_path = ''`), notification atomique à l'ouverture d'une campagne, idempotence des commandes, harmonisation des anciennes unités (B3), droits d'écriture de l'administrateur sur les campagnes (§7.4) |

### 7.2 Fiche par constat
| Réf. | Gravité (audit) | Correction | Ordre et compatibilité | Lot |
| :--- | :--- | :--- | :--- | :---: |
| S-01 | Élevée | 035 (table privée, détournement, CHECK) ; W1 (lit la table privée) ; 036 (suppression de la colonne) | 035 avant W1 ; 036 après W1 vérifié et observé ; aucun client ne lit la colonne héritée ; accès de l'administration : D-05 | 1.5, 2.2, 2.3 |
| S-02 | Moyenne | 034 (`REVOKE SELECT … FROM anon`) | Aucun lecteur anonyme dans le code [C] ni dans la version déployée visitée le 2026-11-24 [P] ; pages connectées à contrôler après application | 1.3 |
| S-03 | Moyenne (latente) | 037 (`DROP POLICY IF EXISTS`) | Sans effet en production ; obligatoire avant toute base reconstruite depuis le dépôt | 1.4 |
| S-04 | Élevée | MP-3 : RPC (3a), Web W2, retrait d'INSERT et UPDATE (3b) | W2 déployé et vérifié avant 3b ; choix justifié au §8.8 | 3.3, 3.5, 3.6 |
| S-05 | Moyenne | MP-2 | Après W1 ; profils existants inchangés | 3.1 |
| S-06 | Moyenne | Lot Web dédié | Vérifications du §7.3 ; déploiement W3, ou avec W2 sur décision (D-13) | 8.2 |
| S-07 | Moyenne | MP-4 | RPC ajoutée, puis W2 | 3.4, 3.5 |
| S-08 | Moyenne | MP-5 | Après W1 et inventaire | 3.2 |
| S-09 | Faible | MP-6 | Droits réels relevés d'abord [V] | 8.1 |
| S-10 | Faible | MP-6 | Aucun appel actif dans le Web [C] | 8.1 |
| S-11 | Faible | MP-7 (7a Web, 7b politique) | Chemins du Web d'abord | 7.2 |
| S-12 | Faible | MP-6 | Page publique et flux contrôlés | 8.1 |
| S-13 | Élevée (processus) | Sauvegarde et restauration | Première étape | 0.1 |
| S-14 | Moyenne (processus) | C1 | Avant 034 | 1.2 |
| S-15 | Information | Relevé (Auth, Security Advisor), puis réglages de production | Relevé en phase 0 ; réglages avant publication | 0.2, 8.1 |

### 7.3 Points d'attention
* **S-01** : la 035 protège dès son application sans casser la version déployée (lectures de `notes` à NULL, écritures détournées). Limite transitoire jusqu'à W1 : une note saisie n'est plus affichée et ne peut être effacée depuis l'ancienne interface (ADR-076). Le retour arrière de la 035 rétablit l'exposition : seulement en cas de panne bloquante, et avant la 036. Après la 036, revenir à une version du Web antérieure à W1 est impossible (erreur 42703 sur la colonne supprimée) : d'où la période d'observation.
* **S-04** : le risque existe dès aujourd'hui pour le Web (le jeton de session suffit). Actions à basculer [C] : `createGeneralDemandAction`, `createProductionDemandAction`, `updateDemandAction`, `cancelDemandAction` (`src/lib/actions/demands.ts`) ; l'audit cite `createDemandAction`, qui n'existe pas. Aucune politique DELETE sur `demands` dans les migrations [C] : la suppression directe est déjà refusée (à confirmer au relevé). Le retrait d'UPDATE touche aussi l'administrateur, qui n'a aucun écran d'écriture des demandes [C], ce qui est cohérent avec la supervision en lecture seule (BR-ADM-02).
* **S-05** : W1 (mission A5) transmet toujours le type choisi ; la version actuellement déployée présélectionnait « wholesaler » et transmet donc une valeur [D]. Le lot 3.1 vérifie tous les chemins qui appellent `complete_user_onboarding` ou insèrent dans `resellers` (`handle_new_user_registration`, parcours Google, scripts).
* **S-06** : ne pas se contenter de déplacer le fichier. Constat [C] : `middleware.ts` à la racine, matcher sur toutes les routes sauf les fichiers statiques ; `src/middleware.ts` absent ; l'alias `@/lib/supabase/middleware` désigne `src/lib/supabase/middleware.ts`. Avant toute activation :
  - relire `updateSession` : redirections `/dashboard` → `/login?redirect=`, `/onboarding`, aiguillage par rôle, `/unauthorized` ;
  - la part de l'ADR-042 confiée à `updateSession` (exception `/register?error=no_account_google`) n'a jamais tourné : elle entre dans les tests ;
  - interaction avec `src/app/auth/callback/route.ts` et les gardes des layouts ;
  - supprimer le fichier racine devenu inutile, pour éviter deux sources ;
  - exclure du matcher les futures routes `/api/mobile/` ;
  - tests : session expirée avec jeton de rafraîchissement valide, redirections par rôle, lien `?redirect=`, onboarding inachevé, retour d'e-mail et de Google, utilisateur connecté sur `/login` et `/register` ;
  - activation = déploiement à part entière (W3), retour arrière par redéploiement de la version précédente.
* **S-09** : les politiques de la 021 appellent les deux fonctions avec `auth.uid()` (l. 84 et 96) [C] : renvoyer `false` quand `p_reseller_id` diffère de `auth.uid()` ne change pas leur effet. Droits réels d'`anon` à relever d'abord.
* **S-10** : seule `getCampaignAvailableStock` (`src/lib/queries/orders.ts`) appelle `get_campaign_stock_summary`, et elle n'est appelée nulle part [C] ; aucun contrat mobile ne l'emploie. Contrôle d'appartenance ou retrait d'EXECUTE : sans effet sur les parcours (D-11).
* **S-11** : le Web écrit `logos/{identifiant utilisateur}-{horodatage}`, `productions/{uuid}`, `company-products/{uuid}`, et `catalog/{uuid}` pour l'administration [C] ; la politique actuelle ne contrôle que le premier dossier [C]. Un chemin `productions/{société}/…` est donc déjà accepté : le Web peut changer de chemins avant tout resserrement.
* **S-12** : la page publique `/campaigns/[id]` et le flux lisent les zones des campagnes actives (`src/lib/queries/campaigns.ts`, `feed.ts`) [C] : l'alignement sur `campaigns_select` doit garder lisibles les zones des campagnes actives.
* **S-15** : le service d'e-mail intégré n'envoie qu'aux membres de l'équipe du projet [D 2026-11-03]. Si c'est toujours la configuration [V], aucun utilisateur réel ne recevrait l'e-mail de confirmation : SMTP de production obligatoire avant la publication (D-16).

### 7.4 Risque documenté non repris par l'audit
`docs/security-rules.md` §8 : l'administrateur peut, par l'API, modifier titre, prix, quantité, dates et statut d'une campagne, ainsi que ses zones, destinations et dépôts (politiques `campaigns_manage`, `campaign_delivery_zones_manage`, `campaign_destinations_all_owner`, `campaign_depots_all_owner`), alors que la supervision est prévue en lecture seule (BR-ADM-02). Risque non corrigé, hors mobile (l'administration reste sur le Web). À vérifier au relevé et à arbitrer avant la publication (D-27).

---

## 8. PLAN DES MIGRATIONS MP-1 À MP-7

### 8.0 Règles communes
1. Préparation dans `supabase/pending/`, jamais directement dans `supabase/migrations/` ; numérotation fixée à la préparation, après 034 à 037.
2. Base de départ : la **définition réelle** relevée en production, empreinte comparée au dépôt ; si elle diffère : arrêt et arbitrage.
3. Répétition : banc PGlite (PostgreSQL 17.5) pour les essais rapides, puis copie restaurée depuis la sauvegarde (§5.7), plus fidèle.
4. Test SQL dans `supabase/tests/` ; script de retour arrière écrit avant l'application, à partir des définitions de production sauvegardées.
5. Droits explicites : `REVOKE ALL … FROM PUBLIC, anon`, puis `GRANT` du strict nécessaire (les privilèges par défaut du schéma `public` donnent SELECT à `anon` sur toute nouvelle table, `security-rules.md` §9).
6. Fonctions nouvelles : `SET search_path = ''`, noms qualifiés ; messages en français, identiques à ceux du Web quand la règle y existe déjà.
7. Application : **[PROPRIÉTAIRE]**, SQL Editor, un seul bloc, une migration par autorisation ; ligne d'historique (ADR-040) ; contrôles après application ; ADR, `changelog.md`, `development-status.md`.
8. Aucune migration ne retire un droit, une colonne ou une fonction encore utilisée par la version déployée du Web ou par une version du mobile en circulation.

### 8.1 MP-1 — Date de livraison estimée d'une proposition (A1)
| Rubrique | Contenu |
| :--- | :--- |
| Objectif | Enregistrer, lire et afficher une date de livraison estimée facultative sur une proposition, sur le Web et le mobile, côté Société et côté Revendeur. |
| Problème résolu | A1 : champ retiré du Web faute de colonne (ADR-083) ; fonctionnalité conservée, à réintroduire ultérieurement. |
| Objets concernés | `public.demand_responses` : `estimated_delivery_date DATE NULL` ; aucun droit nouveau : l'écriture directe (INSERT, UPDATE) reste réservée par les politiques de la 030 aux membres ou au créateur de la société et à l'administration, le revendeur n'en a aucune [C] ; `guard_demand_response_write` (030, INVOKER) : contrôle « date non passée » **seulement s'il est retenu** (D-12), selon la règle du §8.9 (une contrainte CHECK ne peut pas utiliser la date du jour) ; avec l'option Z1 ou Z2 du §8.9 : fuseau horaire de chaque province (donnée nouvelle). Web : `createDemandProposalAction`, `src/lib/queries/demands.ts`, `src/app/dashboard/company/demands/[id]/page.tsx`, `CompanyDemandProposalModal.tsx`, `CompanyDemandDetailView.tsx`, `DemandResponsesModal.tsx`, `ResellerDemandDetailDrawer.tsx`. Mobile : `app/company/demands/propose/[id].tsx`, `src/domain/validation/proposal.ts`, `MarketDemandService`, `src/domain/marketDemands.ts`, `src/domain/demands.ts`, `app/reseller/demands/[id].tsx`, `app/reseller/demands/proposals/[id].tsx` (guide mobile §4.1). |
| Dépendances | Base et Web : D-12 rendue (§8.9) ; définition réelle de la garde ; G1 franchie ; répétition sur la copie restaurée (§5.7). Mobile seulement (lot 7.1) : lots 5.3 et 6.2 acceptés (propositions branchées). Place dans la séquence : scénario A ou B (§9.5). |
| Ordre Web et base | Migration d'abord, compatible avec tout Web qui ignore la colonne (W1, W2 sans A1) → Web avec le champ : W2 en scénario B, W3 en scénario A (§9.5) → mobile (lot 7.1). Jamais un Web ni un mobile qui lit ou écrit la colonne avant qu'elle soit appliquée et contrôlée en production. |
| Tests | SQL : valeur nulle acceptée ; écriture directe par un revendeur refusée (politiques existantes) ; lecture limitée par RLS ; si le contrôle est retenu, règle et instants T1 à T8 du §8.9, pour les deux fuseaux de la RDC, quel que soit le fuseau de la session. Web et mobile : enregistrement, lecture, affichage des deux côtés, parité des messages, date minimale proposée (§8.9) ; essai physique sur les deux plateformes. |
| Validation | Tests réussis sur la copie restaurée, puis contrôles en production ; affichage vérifié par le propriétaire sur le Web et sur Expo Go. |
| Risque en cas d'échec | Une garde défaillante bloquerait toutes les propositions (impact élevé) ; la colonne seule est sans risque ; avec Z1 ou Z2, un fuseau manquant bloquerait la saisie d'une date (pas la proposition) dans la province concernée. |
| Retour arrière | Garde redéfinie à l'identique de la production (définition sauvegardée) ; colonne, et fuseaux des provinces s'ils ont été ajoutés, retirés seulement après retrait du champ de tous les clients déployés, Web compris (en scénario B, W2 lit la colonne) ; dates saisies perdues : décision. |

### 8.2 MP-2 — Onboarding sans repli `'wholesaler'` (S-05, BR-RES-04)
| Rubrique | Contenu |
| :--- | :--- |
| Objectif | La base refuse un onboarding revendeur sans type explicite et valide. |
| Problème résolu | `complete_user_onboarding` (027, `SECURITY DEFINER`, exécutable par `authenticated`) remplace un type absent ou invalide par `'wholesaler'` ; `resellers.reseller_type` a `DEFAULT 'wholesaler'` [C]. |
| Objets concernés | Redéfinition complète de la fonction (défaut du paramètre à NULL, `RAISE EXCEPTION` avec le message du Web ; proposition SQL de l'audit §2.3) ; facultatif : `ALTER TABLE public.resellers ALTER COLUMN reseller_type DROP DEFAULT` (NOT NULL et CHECK conservés). Aucun changement du Web (A5 déjà en place) ; le service mobile d'onboarding transmet le type tel quel. |
| Dépendances | W1 déployé ; vérification des autres chemins d'insertion dans `resellers` ; droits conservés (`REVOKE … FROM PUBLIC, anon`, `GRANT … TO authenticated`). |
| Ordre Web et base | W1 → MP-2 → onboarding mobile (lot 4.3). |
| Tests | SQL : type nul, vide ou invalide → refus ; quatre valeurs valides → accepté ; branche Société inchangée ; droits identiques ; nombre de revendeurs par type inchangé. Web : inscription et onboarding d'un nouveau compte d'essai (propriétaire). Mobile au lot 4.3. |
| Validation | Tests ; onboarding Web vérifié ; accord du propriétaire. |
| Risque en cas d'échec | Blocage de tout onboarding revendeur si un chemin n'envoie pas le type. |
| Retour arrière | Définition sauvegardée réappliquée (immédiat) ; défaut rétabli s'il a été retiré. |

### 8.3 MP-3 — Demandes par RPC (S-04 ; BR-DEM-04, BR-DEM-05, BR-GEO-04)
| Rubrique | Contenu |
| :--- | :--- |
| Objectif | Toute écriture d'un revendeur sur `demands` passe par des RPC transactionnelles qui portent les règles ; l'écriture directe est fermée. |
| Problème résolu | S-04 [C] : `demands_insert` (rôle et propriété) et `demands_update` (propriété) ; aucun déclencheur ; statut, type, production, société ciblée, produit, pays et province modifiables par l'API ; BR-DEM-05 contournable ; notification envoyée par un second appel, hors transaction (`src/lib/actions/demands.ts`, l. 103-129 et 225-249) [C]. |
| Objets concernés | **MP-3a** : `create_general_demand`, `create_production_demand`, `update_demand`, `cancel_demand` (noms de l'audit, signatures fixées à la préparation) ; `SECURITY DEFINER`, `search_path = ''`, EXECUTE à `authenticated` seulement. Contrôles repris des actions du Web, sans en inventer : rôle revendeur ; propriété ; transitions (revendeur : `active` → `cancelled` seulement ; `converted` reste posé par `create_order_from_demand_response`, non affectée ; aucun mécanisme d'expiration n'existe [C] et aucun n'est créé) ; colonnes modifiables = celles que modifie `updateDemandAction` aujourd'hui ; pays de la société pour une demande sur production (BR-DEM-05) ; province explicite (BR-GEO-04) ; appel de `notify_company_on_demand_received` dans la même transaction. **MP-3b** : `REVOKE INSERT, UPDATE ON public.demands FROM authenticated`. Web : les quatre actions du §7.3. Mobile : `DemandService` (`createGeneral`, `update`, `createOnProduction`, `cancel`) par RPC, sans route `/api/mobile/v1`. |
| Dépendances | W1 déployé ; définitions réelles des politiques ; D-09. |
| Ordre Web et base | MP-3a (ajout) → W2 (Web par RPC) → vérification → MP-3b (retrait). Mobile : écritures de demandes après MP-3a ; publication après MP-3b. |
| Tests | SQL : chaque refus (autre rôle, autre propriétaire, transition interdite, pays de la société absent, province manquante, quantité invalide…) avec le message du Web ; succès avec notification dans la même transaction (échec de la notification = aucune demande créée) ; après MP-3b, INSERT et PATCH directs refusés par PostgREST pour un revendeur connecté ; `create_order_from_demand_response` passe toujours la demande à `converted`. Web : demande générale, demande sur production, modification, annulation. Mobile au lot 5.3. |
| Validation | Tests ; parcours Web en production ; contournement direct refusé (compte d'essai, propriétaire) ; accord du propriétaire à chaque étape. |
| Risque en cas d'échec | Après W2, une RPC défaillante bloque les demandes du Web ; après MP-3b, il n'existe plus d'autre chemin. |
| Retour arrière | MP-3b : `GRANT INSERT, UPDATE ON public.demands TO authenticated`. W2 : redéployer la version précédente, seulement si MP-3b n'est pas appliquée ou a été annulée. MP-3a : `DROP FUNCTION` quand plus aucun client ne l'appelle. |

### 8.4 MP-4 — Création transactionnelle des campagnes (S-07)
| Rubrique | Contenu |
| :--- | :--- |
| Objectif | Créer la campagne, ses zones, destinations et dépôts (et notifier à l'ouverture) en une seule transaction, par une RPC commune au Web et au mobile. |
| Problème résolu | `createCampaignAction` enchaîne quatre insertions (`campaigns` l. 451, `campaign_delivery_zones` l. 505, `campaign_destinations` l. 520, `campaign_depots` l. 556), puis `notify_resellers_on_campaign_opened` (l. 571), sans transaction [C]. |
| Objets concernés | `create_campaign_with_destinations` en `SECURITY INVOKER`, comme `update_campaign_with_destinations` : RLS et déclencheurs 031 et 032 s'appliquent ; `search_path = ''` ; EXECUTE à `authenticated` ; notification dans la même transaction si le statut initial est `active`. Web : `createCampaignAction`. Mobile : `CompanyCampaignService.create`. Inchangés : changement de statut (écriture directe sous déclencheurs, puis notification séparée, l. 1009 et 1036), modification (`update_campaign_with_destinations`), réouverture (`reopen_campaign`), dates (`update_destination_arrival_date`, `update_destination_order_deadline`). |
| Dépendances | W1 déployé ; définitions réelles des gardes ; MP-5 de préférence avant (la RPC profite de la borne) ; D-26 (fermer ou non l'insertion directe ensuite ; non proposé par l'audit). |
| Ordre Web et base | MP-4 (ajout) → W2 → mobile (lot 6.4). Aucun retrait de droit prévu. |
| Tests | SQL : atomicité (erreur sur un dépôt → rien n'est créé) ; règles 031 et 032 (plafond A3, production récoltée, B5 après MP-5) ; non-membre refusé ; notification si et seulement si `active`. Web : création à plusieurs destinations. Mobile au lot 6.4. |
| Validation | Tests ; création Web vérifiée en production ; accord du propriétaire. |
| Risque en cas d'échec | Création de campagne du Web en panne après W2 (retour à W1 possible : aucun droit retiré). |
| Retour arrière | Redéployer le Web précédent, puis `DROP FUNCTION`. Aucune donnée touchée. |

### 8.5 MP-5 — Borne haute de la quantité minimale (S-08, B5)
| Rubrique | Contenu |
| :--- | :--- |
| Objectif | La base refuse `min_order_quantity` supérieure à `marketable_quantity`, à l'insertion comme à la modification, quel que soit le client. |
| Problème résolu | Contrôle seulement dans `createCampaignAction` et `updateCampaignAction` (ADR-083) ; `update_campaign_with_destinations` écrit la valeur reçue (032) ; base : seulement `CHECK (min_order_quantity > 0)` [C]. |
| Objets concernés | Recommandation : contrôle dans `guard_campaign_business_rules` (dernière définition : 032) avec le message du Web (« La quantité minimale de commande ne peut pas dépasser la quantité mise en vente. », `src/lib/utils/campaignMinOrder.ts`), plus la contrainte `chk_campaign_min_order_le_marketable … NOT VALID` comme filet, validée (`VALIDATE CONSTRAINT`) après inventaire. Choix définitif : D-10. Mobile : `CompanyCampaignService.create` et `update`. |
| Dépendances | Inventaire en lecture seule des campagnes en défaut (relevé) ; correction éventuelle des données sur décision du propriétaire ; W1 déployé (champ et contrôles B5 du Web). |
| Ordre Web et base | Inventaire → W1 → MP-5 → correction éventuelle → `VALIDATE` → création et modification de campagne mobiles (lot 6.4). |
| Tests | SQL : insertion et modification au-dessus de la quantité refusées avec le message ; égalité acceptée ; valeur nulle acceptée (colonne sans NOT NULL dans le dépôt [C], à confirmer au relevé) ; baisse de la quantité mise en vente sous le minimum refusée ; chemin `update_campaign_with_destinations` refusé. Web : cas B5 de l'ADR-083. |
| Validation | Aucune ligne en défaut (ou lignes corrigées) ; tests ; accord du propriétaire. |
| Risque en cas d'échec | Une campagne existante en défaut ne pourrait plus être modifiée du tout (une contrainte `NOT VALID` vérifie toute ligne modifiée) : inventaire préalable obligatoire. |
| Retour arrière | `DROP CONSTRAINT` ; garde restaurée à l'identique. |

### 8.6 MP-6 — Durcissements faibles (S-09, S-10, S-12)
| Rubrique | Contenu |
| :--- | :--- |
| Objectif | Supprimer trois fuites d'information de faible gravité. |
| Problème résolu | S-09 : `reseller_has_order_on_company_product(uuid, uuid)` et `reseller_has_order_or_demand_on_production(uuid, uuid)` exécutables par `anon` avec un identifiant arbitraire [C ; droits réels V]. S-10 : `get_campaign_stock_summary(uuid)` renvoie le stock de toute campagne à tout utilisateur connecté. S-12 : `campaign_delivery_zones_select = TRUE`, brouillons compris, lisible par `anon`. |
| Objets concernés | S-09 : signatures conservées (politiques de la 021), `false` si `p_reseller_id` diffère de `auth.uid()`. S-10 : contrôle d'appartenance, ou retrait d'EXECUTE (aucun appel actif [C]). S-12 : politique alignée sur `campaigns_select`. Options (D-11) : `ALTER FUNCTION … SET search_path = ''` pour les 18 fonctions de la revue R-2 ; écarts de la revue `SECURITY DEFINER` (§5.11). |
| Dépendances | Droits réels relevés ; aucun changement du Web attendu [C], à confirmer ; tests 030, 031 et 032 rejoués sur la copie restaurée (031 seulement sur une base antérieure à la 032). |
| Ordre Web et base | À tout moment après G1 ; au plus tard avant la publication (lot 8.1). Aucune version du Web ni du mobile n'est concernée. |
| Tests | Appels PostgREST anonymes : fonctions d'aide avec un autre identifiant → `false` ou refus ; zones d'un brouillon → aucune. Utilisateur non membre → stock refusé. Page publique, flux et campagnes du revendeur inchangés. |
| Validation | Tests ; Security Advisor ; accord du propriétaire. |
| Risque en cas d'échec | Modifier une aide de politique peut changer la visibilité du flux ou des productions : répétition et contrôle des parcours obligatoires. |
| Retour arrière | Définitions et politiques sauvegardées réappliquées. |

### 8.7 MP-7 — Chemins Storage par société (S-11)
| Rubrique | Contenu |
| :--- | :--- |
| Objectif | Ranger chaque fichier envoyé dans `public-assets` sous la société de l'utilisateur, et n'accepter l'envoi que dans le dossier d'une société dont il est membre. |
| Problème résolu | `public_assets_insert_auth` (030) : tout utilisateur connecté, revendeur compris, peut envoyer dans `logos/`, `productions/`, `company-products/` [C]. |
| Objets concernés | **MP-7a** (Web, sans migration) : chemins `{dossier}/{identifiant de société}/{uuid}.{ext}` (format exact : D-14) dans `src/lib/actions/company.ts`, `productions.ts`, `products.ts` ; `catalog/` (administration) inchangé. **MP-7b** (migration) : politique d'insertion qui contrôle le second segment par `is_company_member`, refuse le revendeur et conserve `catalog/` pour l'administration ; modification et suppression : propriétaire du fichier (inchangé) ou contrôle d'appartenance (à décider). Fichiers existants ni déplacés ni supprimés : leurs adresses publiques restent valables. Mobile : service d'envoi des photos (lot 7.2). |
| Dépendances | D-14 ; nouveaux chemins déjà acceptés par la politique actuelle [C] ; Web avec MP-7a déployé et vérifié avant MP-7b. |
| Ordre Web et base | MP-7a (W2 ou W3) → vérification → MP-7b → photos mobiles (G4). |
| Tests | Envoi par un membre dans son dossier → accepté ; dans le dossier d'une autre société → refusé ; par un revendeur → refusé ; par l'administration dans `catalog/` → accepté ; types et taille inchangés (JPEG, PNG, WebP) ; anciennes images toujours affichées ; parcours Web : logo, photo de production, photo de produit. |
| Validation | Tests en production après MP-7b ; parcours Web ; accord du propriétaire. |
| Risque en cas d'échec | Envois du Web refusés si MP-7b précède MP-7a. |
| Retour arrière | Politique précédente réappliquée ; les chemins restent valables dans les deux cas. |

### 8.8 MP-3 : RPC ou déclencheur de garde
| Critère | RPC + retrait des droits (recommandé) | Déclencheur `guard_demand_write` |
| :--- | :--- | :--- |
| Contournement | Fermé par construction : sans INSERT ni UPDATE, aucune écriture hors RPC | Ouvert pour toute colonne ou transition oubliée dans la garde |
| Notification | Dans la même transaction | Toujours un second appel, non atomique |
| BR-DEM-05 | La RPC lit le pays de la société sans dépendre de sa visibilité sous RLS | Possible, mais la garde doit alors être `SECURITY DEFINER` |
| Chemin commun Web + mobile | Oui | Oui, mais règles réparties entre la garde et les clients |
| Modèle existant | Commandes (030) | Propositions (`guard_demand_response_write`) |
| Changement du Web | Quatre actions à réécrire, puis W2 avant le retrait | Aucun |
| Coût | Plus élevé (quatre fonctions, parité des messages) | Plus faible |

**Recommandation** : RPC + MP-3b, pour la fermeture par construction et l'atomicité de la notification. Le déclencheur n'a d'intérêt que comme **mesure transitoire**, si le propriétaire veut fermer S-04 avant que W2 soit prêt (il ne demande aucun changement du Web) ; il serait alors retiré ou conservé comme défense en profondeur après MP-3b (D-09).

### 8.9 MP-1 : date du jour, fuseau de référence et règle de la garde (décision D-12)
Cette section remplace la recommandation antérieure de D-12 (comparaison à la date UTC). Elle ne choisit aucun fuseau : le choix revient au propriétaire (D-12).

**Constats.**
* Le contrôle « date non passée » est **facultatif** (ADR-083) et reste **à décider** (guide mobile §4.1, étape 1). S'il n'est pas retenu, MP-1 se limite à la colonne et à ses tests ; la suite de cette section ne s'applique pas.
* Convention en vigueur : « dates en UTC partout » (ADR-047, décision validée). La 032 compare à `(now() AT TIME ZONE 'UTC')::date`, jamais à `CURRENT_DATE` [C] ; le Web calcule ses dates du jour par `toISOString()`, donc en UTC [C].
* La RDC a deux fuseaux, sans heure d'été : `Africa/Kinshasa` (UTC+1) et `Africa/Lubumbashi` (UTC+2). La date locale y est toujours égale ou postérieure à la date UTC. Comparée à la date UTC, une date encore valable sur place n'est donc jamais refusée, mais **une date déjà passée sur place est acceptée** chaque jour, de minuit à 1 h dans le fuseau de Kinshasa et de minuit à 2 h dans celui de Lubumbashi (tests T2 à T4, T6 et T7 ci-dessous). La comparaison à la date UTC ne garantit pas « date non passée ».
* `CURRENT_DATE` et `now()::date` suivent le fuseau de la session, qu'un client peut changer (`SET TIME ZONE` ; en-tête `Prefer: timezone` de PostgREST [V]) : ni eux ni le fuseau par défaut de la base (relevé n° 18) ne conviennent.
* Données disponibles [C] : `demand_responses.company_id` (NOT NULL) → `companies.province_id` (NOT NULL) ; `demand_responses.demand_id` → `demands.province_id` (NOT NULL), province de livraison choisie par le revendeur (BR-GEO-04). Aucune table ne porte de fuseau horaire ; les migrations ne sèment que la RDC (001).
* La répartition des provinces entre les deux fuseaux n'est fixée nulle part dans le projet : elle doit être établie depuis une source officielle et validée par le propriétaire [V]. Aucune liste n'est donnée ici.

**Options pour « aujourd'hui ».**

| Option | « Aujourd'hui » est la date… | Pour la société qui saisit la date | Pour le lieu de livraison | Donnée nouvelle |
| :--- | :--- | :--- | :--- | :--- |
| **Z1** | du fuseau de la province de la société qui propose (`company_id` → `companies.province_id` → fuseau) | Exact : jamais une date déjà passée pour elle acceptée, jamais une date encore valable pour elle refusée | Livraison dans l'autre fuseau : une heure par jour où le verdict diffère du calendrier du lieu de livraison | Fuseau de chaque province |
| **Z2** | du fuseau de la province de livraison de la demande (`demand_id` → `demands.province_id` → fuseau) | Société dans l'autre fuseau : une heure par jour où une date déjà passée pour elle est acceptée (société du fuseau de Lubumbashi) ou une date encore valable refusée (société du fuseau de Kinshasa) | Exact | Fuseau de chaque province |
| **Z3** | UTC (convention de l'ADR-047) | Date déjà passée acceptée chaque jour, de minuit à 1 h (fuseau de Kinshasa) ou à 2 h (fuseau de Lubumbashi) ; aucun refus à tort | Même limite | Aucune |
| **Z4** | d'un fuseau unique pour toute la plateforme | Avec `Africa/Kinshasa` : date déjà passée acceptée pour une société du fuseau de Lubumbashi, de minuit à 1 h. Avec `Africa/Lubumbashi` : date encore valable refusée pour une société du fuseau de Kinshasa, de 23 h à minuit | Mêmes écarts, selon la province | Aucune (constante) |

Z1, Z2 et Z4 dérogent à la convention de l'ADR-047 : l'option retenue serait consignée par un ADR. Z3 la respecte, en acceptant sa limite en connaissance de cause.

**Règle de la garde** (si le contrôle est retenu ; ajoutée à la définition réelle de `guard_demand_response_write`, §8.0, règle 2).
1. Portée : à l'insertion, et à la mise à jour seulement si la date change (`NEW.estimated_delivery_date IS DISTINCT FROM OLD.estimated_delivery_date`). Une mise à jour qui laisse la date inchangée n'est jamais refusée à cause d'elle : une proposition dont la date est passée reste modifiable sur ses autres champs, et son statut peut changer.
2. Appels concernés : les appels clients (`anon`, `authenticated`), comme les autres contrôles de la garde (`v_is_client`). Les droits ne changent pas (politiques de la 030 [C]) ; les fonctions serveur qui modifient une proposition ne touchent pas la date (définitions réelles à vérifier [V]).
3. Valeur nulle acceptée (champ facultatif).
4. « Aujourd'hui » = `(now() AT TIME ZONE v_fuseau)::date`, où `v_fuseau` est le nom IANA donné par l'option retenue ; jamais `CURRENT_DATE` ni `now()::date`. `now()` désigne un instant absolu : le résultat ne dépend ni du fuseau de la session ni de celui du client.
5. Refus si la date est strictement antérieure à « aujourd'hui » ; la date du jour est acceptée ; même message sur le Web, le mobile et la base (texte fixé à la préparation).
6. (Z1, Z2) Fuseau introuvable pour la province : date refusée avec un message invitant à compléter la donnée, aucun fuseau supposé (même principe que BR-DEM-05 et BR-GEO-04) ; la proposition reste possible sans date. À confirmer (D-12 d).
7. (Z1, Z2) La garde reste `SECURITY INVOKER` : la province de la société et son fuseau doivent être lisibles par l'auteur de l'écriture (politiques réelles à vérifier [V]) ; à défaut, une fonction `SECURITY DEFINER` minimale, soumise à la revue du §5.11.
8. (Z1, Z2) Fuseaux enregistrés sous leur nom IANA, chacun vérifié dans `pg_timezone_names` avant l'écriture ; aucune valeur déduite ni posée par défaut dans le code ; forme exacte (colonne de `provinces` ou table de correspondance) fixée à la préparation.
9. Calcul isolé dans une petite fonction qui reçoit le fuseau et l'instant (la garde lui passe `now()`), pour tester des instants précis sans toucher à l'horloge ; noms et droits selon le §8.0.
10. Clients : la date minimale proposée par le formulaire est calculée dans le même fuseau, jamais par `toISOString()`, qui donne la date UTC ; la base reste seule juge. Une date (`DATE`, sans fuseau) est affichée telle quelle : jamais `new Date('AAAA-MM-JJ')` suivi d'un formatage local, qui peut afficher la veille.

**Tests de changement de jour.** Instants en UTC, écrits avec leur décalage explicite (par exemple `'2026-12-01 22:00:00+00'`), sans quoi le fuseau de la session déplacerait l'instant testé.

| Test | Instant (UTC) | Heure à Kinshasa / à Lubumbashi | Date saisie | Fuseau de Kinshasa | Fuseau de Lubumbashi | UTC (Z3) |
| :---: | :--- | :--- | :--- | :---: | :---: | :---: |
| T1 | 2026-12-01 21:59:59 | 01/12 22:59:59 / 01/12 23:59:59 | 2026-12-01 | acceptée | acceptée | acceptée |
| T2 | 2026-12-01 22:00:00 | 01/12 23:00:00 / 02/12 00:00:00 | 2026-12-01 | acceptée | **refusée** | acceptée |
| T3 | 2026-12-01 22:59:59 | 01/12 23:59:59 / 02/12 00:59:59 | 2026-12-01 | acceptée | **refusée** | acceptée |
| T4 | 2026-12-01 23:00:00 | 02/12 00:00:00 / 02/12 01:00:00 | 2026-12-01 | **refusée** | **refusée** | acceptée |
| T5 | 2026-12-01 23:00:00 | 02/12 00:00:00 / 02/12 01:00:00 | 2026-12-02 | acceptée | acceptée | acceptée |
| T6 | 2026-12-31 22:00:00 | 31/12 23:00:00 / 01/01 00:00:00 | 2026-12-31 | acceptée | **refusée** | acceptée |
| T7 | 2026-12-31 23:00:00 | 01/01 00:00:00 / 01/01 01:00:00 | 2026-12-31 | **refusée** | **refusée** | acceptée |
| T8 | 2027-01-01 00:00:00 | 01/01 01:00:00 / 01/01 02:00:00 | 2026-12-31 | **refusée** | **refusée** | **refusée** |

Lecture : avec Z1, la colonne du fuseau de la société s'applique ; avec Z2, celle du fuseau de la province de livraison ; avec Z4, celle du fuseau unique retenu, pour toutes les sociétés ; avec Z3, la dernière colonne. Les cases où les colonnes diffèrent sont exactement les heures où les options divergent.

Autres tests :
* T1 à T8 rejoués sur la fonction de calcul après `SET TIME ZONE 'Pacific/Kiritimati'` (UTC+14), puis `'Etc/GMT+12'` (UTC−12) : mêmes verdicts ;
* garde complète, à l'instant de l'essai : veille refusée, jour et lendemain acceptés, ces dates étant calculées dans le fuseau retenu ;
* valeur nulle et date future acceptées ; changement de statut, ou d'un autre champ, d'une proposition dont la date est passée : accepté ;
* écriture directe de la date par un revendeur : refusée (politiques existantes) ;
* (Z1, Z2) province sans fuseau : comportement retenu en D-12 (d) ;
* en production, après application, avec un compte d'essai : même verdict pour un appel PostgREST portant un en-tête `Prefer: timezone` [V] ;
* Web et mobile : date minimale proposée aux instants T1 à T8 (horloge simulée), parité des messages.

---

## 9. TABLEAU DE COMPATIBILITÉ ET ORDRE DE DÉPLOIEMENT

### 9.1 Règles
1. Ajouter avant de retirer : fonction, colonne ou politique nouvelle d'abord ; version du Web qui l'utilise ensuite ; retrait de l'ancien chemin en dernier.
2. Ne jamais retirer un droit, une colonne ou une fonction utilisée par la version déployée du Web, ni par une version du mobile en circulation. Aucune n'est publiée aujourd'hui ; après publication, la règle vaut aussi pour les versions installées.
3. Une opération de production par autorisation ; arrêt à la première anomalie ; sauvegarde du jour avant chaque séance.
4. Peu de déploiements du Web, chacun vérifié une fois (build dans une copie sur D:).
5. Avant chaque déploiement : contrôle de compatibilité du code avec la base réelle (tables, colonnes, RPC appelées par le Web, comparées au relevé).

### 9.2 Déploiements du Web
| Déploiement | Contenu | Prérequis en base | Ne doit pas venir après |
| :--- | :--- | :--- | :--- |
| **W1** | Tout le Web local actuel : notes privées (ADR-076 C2), mission corrective (ADR-083), mission A5, lots UX/UI locaux | 035 appliquée | 036, MP-2, MP-5 |
| **W2** | Demandes par RPC (MP-3), création de campagne par RPC (MP-4) ; si prêts et décidés : champ A1 (scénario B du §9.5), chemins Storage par société (MP-7a), middleware (S-06) | MP-3a, MP-4 ; scénario B : MP-1 appliquée et contrôlée | MP-3b, MP-7b |
| **W3** (si nécessaire) | Ce qui n'a pas rejoint W2 : champ A1 (scénario A du §9.5, après MP-1), middleware (S-06), MP-7a | Selon le contenu ; MP-1 appliquée et contrôlée si A1 inclus | MP-7b (si MP-7a) |

W1 contient aussi des lots locaux encore en attente de validation (sous-lot P, lots 6B et 7, ADR-066, ADR-068 à ADR-071, mission A5 [D] ; statuts exacts à confirmer au lot 2.1) : leur validation, ou l'acceptation explicite de leur déploiement, est un prérequis (D-08). Le retour arrière d'un déploiement consiste à redéployer la version précédente sur Vercel, tant que la base reste compatible avec elle.

### 9.3 Tableau de séquencement
| N° | Migration ou modification | Version Web requise | État préalable de la base | Tests avant et après | Autorisation |
| :---: | :--- | :--- | :--- | :--- | :--- |
| 1 | Sauvegarde complète et restauration (§5) | Version déployée actuelle | Inchangée | Après : intégrité ; restauration R1 | **[PROPRIÉTAIRE]** exécution ; accord pour le test local (D-01, D-02) |
| 2 | Relevé en lecture seule (§5.9) | Indifférente | Inchangée | Après : rapport de dérive | Lecture et outil (D-03) |
| 3 | C1-A (+ B) | Version déployée actuelle | 14 lignes, 10 empreintes (contrôlées par le script) | Avant : préconditions ; après : 29 (ou 34) lignes, aucune version sans fichier | D-04 + exécution |
| 4 | 034 | Indifférente (aucune lecture anonyme des dépôts) | C1 fait ; droits lus (requête R1 du fichier) | Après : `anon` refusé, `authenticated` servi ; page publique et parcours revendeur | Exécution (D-07) |
| 5 | 037 | Indifférente | Politique absente [P] | Après : toujours absente ; ligne d'historique | Exécution (D-07) |
| 6 | 035 | Version déployée actuelle (lectures de `notes` à NULL, écritures détournées) | Notes comptées (R1 du fichier) ; D-05 rendue | `company_product_private_notes_035_test.sql` ; `company_products?select=notes` anonyme → NULL ; table privée refusée à `anon` | Exécution (D-07) |
| 7 | Déploiement W1 | W1 | 035 appliquée | Avant : tests unitaires, TypeScript, build (copie D:), compatibilité avec le relevé ; après : recette Société et Revendeur (notes, campagnes B4 et B5, demandes A2 et A5, onboarding A5) | D-08 ; **[PROPRIÉTAIRE]** commit, push, déploiement |
| 8 | 036 | W1 vérifié et observé | 035 ; aucune note héritée | Après : pages Produits et Productions, ajout et modification d'un produit | Exécution après observation (D-07) |
| 9 | MP-2 | W1 | Définition réelle = 027 | §8.2 | Exécution |
| 10 | MP-5 | W1 | Inventaire nul ou données corrigées | §8.5 | Exécution + décision sur les données (D-10) |
| 11 | MP-3a | W1 (écriture directe encore permise) | Politiques réelles = 008 | §8.3 | Exécution (D-09) |
| 12 | MP-4 | W1 | Gardes réelles = 031 et 032 | §8.4 | Exécution |
| 13 | Déploiement W2 | W2 (avec A1 en scénario B seulement, §9.5) | N° 11 et 12 ; scénario B : n° 15 appliqué et contrôlé | Avant : tests, TypeScript, build, compatibilité (scénario B : colonne présente au relevé) ; après : demandes et campagnes sur le Web (scénario B : date de livraison saisie et affichée) | **[PROPRIÉTAIRE]** |
| 14 | MP-3b | W2 vérifié | Aucun client déployé n'écrit directement dans `demands` | Après : écriture directe refusée ; parcours W2 inchangés | Exécution |
| 15 | MP-1 (scénario A : après le n° 14 ; scénario B : avant le n° 13, §9.5) | Toute version qui ignore la colonne (W1, W2 sans A1) | Garde réelle = 030 ; D-12 rendue | §8.1, §8.9 ; après : colonne présente au relevé, garde conforme | Exécution (D-12) |
| 15 bis | Déploiement du Web avec A1 (W3 ; scénario A seulement) | W3 | N° 15 appliqué et contrôlé | Avant : tests, TypeScript, build, compatibilité (colonne présente au relevé) ; après : date saisie, lue et affichée côté Société et côté Revendeur | **[PROPRIÉTAIRE]** |
| 16 | MP-7b | Web avec MP-7a vérifié (W2 ou W3) | Politique réelle = 030 | §8.7 | Exécution (D-14) |
| 17 | MP-6 (+ R-2 en option) | Indifférente | Droits relevés | §8.6 | Exécution (D-11) |
| 18 | S-06 (middleware) | W3 (ou W2) | — | §7.3 | **[PROPRIÉTAIRE]** déploiement (D-13) |

Retour arrière de chaque étape : §6.2 (C1), en-têtes des fichiers 034 à 036 (034 : `GRANT SELECT … TO anon` ; 035 : script de retour arrière, avant 036 seulement ; 036 : colonne rajoutée puis §4 et §5 de la 035), §8 (MP).

### 9.4 Compatibilité du mobile
| Étape mobile | Exige |
| :--- | :--- |
| Socle sans connexion (4.1) | D-15 ; rien en base |
| Première connexion : session, rôle, déconnexion (4.2) | N° 1 à 7 (G2) |
| Onboarding (4.3) | N° 9 (MP-2) |
| Lectures Revendeur et Société (5.1, 6.1) | G2 |
| Commandes, profils, notifications (5.2, 6.2) | G2 |
| Demandes (5.3) | N° 11 ; publication : n° 14 |
| Catalogue et productions (6.3) | G2 (notes : table privée seulement ; le mobile ne lit jamais `company_products.notes`) |
| Campagnes (6.4) | N° 10 et 12 |
| Date de livraison estimée (7.1) | Lots 5.3 et 6.2 acceptés ; n° 15 appliqué et contrôlé, puis le Web avec A1 (n° 13 en scénario B, n° 15 bis en scénario A, §9.5) |
| Photos (7.2) | N° 16 |
| Publication (8.4) | N° 8, 14, 17, 18 (et 16 si photos) ; G5 |

### 9.5 Scénarios W2 et MP-1 (date de livraison estimée)
Règle commune : aucun Web qui lit ou écrit `estimated_delivery_date` n'est déployé avant que MP-1 soit appliquée et contrôlée en production (colonne présente au relevé) ; le contrôle de compatibilité du §9.1 (règle 5) le vérifie avant chaque déploiement. MP-1 est compatible avec W1 et avec un W2 sans A1 : la colonne est nulle, ces versions l'ignorent. Dans les deux scénarios, le mobile (lot 7.1) vient en dernier.

| | Scénario A — W2 sans A1 | Scénario B — MP-1 avant W2 |
| :--- | :--- | :--- |
| Quand | D-12 non rendue, ou MP-1 non prête, à la préparation de W2 | D-12 rendue avant la préparation de W2 ; MP-1 et le champ A1 du Web préparés et répétés aux missions 3-I ou 3-II |
| Phase 3 | N° 9 à 12 ; W2 sans la colonne (n° 13) ; MP-3b (n° 14) | N° 9 à 12 ; MP-1 appliquée et contrôlée (n° 15) ; W2 avec A1 (n° 13) ; MP-3b (n° 14) |
| Ensuite | D-12 ; MP-1 (n° 15) ; Web avec A1, W3 (n° 15 bis) ; mobile (lot 7.1) | Mobile seulement (lot 7.1) |
| Si MP-1 échoue | Le Web en service ne lit pas la colonne : aucun effet ; W3 attend | W2 avec A1 n'est pas déployé : séance arrêtée, ou W2 reconstruit sans A1 (nouveau build, nouveaux contrôles), ce qui ramène au scénario A |
| Retour arrière | Garde rétablie à tout moment ; colonne retirée seulement si aucun Web déployé ne la lit | Garde rétablie à tout moment ; colonne retirée seulement après le déploiement d'un Web sans A1 ; retour de W2 à W1 possible seulement avant MP-3b (§20, n° 19) |
| Lots | 7.1 = MP-1 + Web (W3) + mobile | 3.4 bis = MP-1 + champ A1 du Web ; 7.1 = mobile seulement |

Si D-13 retient un déploiement du middleware (S-06) seul, le W3 du champ A1 (scénario A, phase 7) et celui de S-06 (lot 8.2) sont deux déploiements distincts, soumis chacun aux contrôles du §9.1.

---

## 10. ARCHITECTURE DES SERVICES MOBILES

### 10.1 Existant [C]
* 16 interfaces de services réparties dans 11 fichiers de contrats (`mobile/src/services/contracts/`) ; `Result<T>` et `ServiceErrorCode` dans `result.ts`.
* `services/index.ts` : une seule implémentation, `unconnected` (toute fonction répond `NOT_CONNECTED`, sans réseau).
* `useServices()` : services de l'application, ou, en `__DEV__` et sur demande, ceux de l'aperçu de démonstration de l'espace choisi (`src/preview/`, écritures refusées).
* Les écrans passent par des hooks et `useServices()`, jamais par une implémentation (vérifié par test).

### 10.2 Cible
```
mobile/src/
├── lib/supabase.ts         # client unique ; URL et clé publique lues dans la configuration ; sans valeur : NOT_CONNECTED
├── session/                # SessionProvider branché sur Supabase Auth (stockage sécurisé, AppState)
└── services/
    ├── supabase/           # une implémentation par contrat (auth, onboarding, geography, feed, …)
    │   ├── errors.ts       # correspondance des erreurs (§3.4), testée
    │   └── mappers/        # lignes de la base → types du domaine, sans valeur inventée
    ├── unconnected/        # conservé : implémentation par défaut
    └── index.ts            # composition contrat par contrat
```
* **Composition progressive** : `services/index.ts` assemble l'implémentation `supabase` des contrats dont le lot est accepté, et `unconnected` pour les autres. Aucun écran ne change ; un lot se branche sans toucher aux autres.
* **Configuration** : `app.json` devient `app.config.ts`, qui lit les variables `EXPO_PUBLIC_*` (§3.9). Sans valeur, tout répond `NOT_CONNECTED`. Les valeurs ne sont fournies qu'au franchissement de G2.

### 10.3 Lectures
* Listes de colonnes explicites ; jamais `select('*')` ; jamais `company_products.notes` ; jamais `qr_code_token` côté Société (BR-ORD-07) ; le QR de retrait seulement pour l'acheteur.
* Mêmes filtres et règles que les requêtes du Web (`src/lib/queries/*`), dont A2, pagination et tri ; tout écart est une anomalie.
* Valeurs absentes conservées à `null` jusqu'à l'affichage (A3, A5) ; panne ≠ liste vide ; jamais de faux zéro.
* Valeurs calculées (statut effectif, éligibilité, disponible) : RPC de disponibilité et modules purs copiés du Web avec tests de parité ; le serveur reste seul juge à l'écriture.
* Tableau de bord Société : lectures directes multiples comme le Web, ou RPC d'agrégats (D-19).

### 10.4 Écritures
* Par RPC pour toute écriture sensible ; directes seulement sur les tables gardées (§3.2) ; message du serveur affiché tel quel.
* Bouton désactivé pendant l'envoi ; aucune nouvelle tentative automatique d'une écriture.
* Aucune écriture hors ligne, aucune file d'attente locale.

### 10.5 Aperçu de démonstration (ADR-077, ADR-081, ADR-082)
* Conservé : réservé à `__DEV__`, données marquées « démonstration » ou `DEMO-`, toutes écritures refusées, sans session ni réseau.
* Séparation stricte : l'implémentation `supabase` n'importe jamais `src/preview/` ; l'aperçu n'appelle jamais Supabase (tests).
* **D-21, validée le 2026-12-12 (ADR-094)** : aucun écran ne mélange démonstration et données réelles.
  * L'aperçu se ferme automatiquement dès qu'une session réelle existe, et ne peut plus s'ouvrir tant qu'elle existe.
  * Il reste accessible sans session.
  * Le bouton retour d'Android ne ramène pas un utilisateur connecté à l'aperçu.

  Mis en œuvre au lot G2 (`preview/store.ts`, `SessionProvider.tsx`, `SpaceGuard.tsx`, `app/(auth)/welcome.tsx`), avec les tests `apercu-session-reelle.test.mjs` ; guide mobile § 7.17. Le comportement réel sur le téléphone sera vérifié pendant la séance d'essai de G2 (essai C) : G2 est autorisée et préparée, mais pas encore validée (état 2 sur 3).
* Absence de l'aperçu dans un build hors développement : vérifiée au lot 8.4.

### 10.6 Dépendances à faire accepter (D-M6)
* **Socle (D-15)** : `@supabase/supabase-js` ; stockage de session sur l'appareil reposant sur `expo-secure-store`, selon le modèle de la documentation Supabase pour Expo en vigueur, relue au lot 4.1 (SecureStore n'est pas prévu pour des valeurs volumineuses : la session peut devoir être chiffrée dans un stockage local, la clé seule restant dans SecureStore). Liste exacte, dont un éventuel complément de compatibilité, établie au lot 4.1 et soumise avant toute installation.
* **Plus tard (D-18)** : `expo-image-picker`, `expo-image-manipulator`, `expo-camera`, rendu du QR, `@react-native-community/datetimepicker`, `expo-clipboard`, `expo-brightness`, éventuellement `expo-dev-client` : décidées ensemble, pour un seul build de développement (§13.3).

### 10.7 Tests
* Unitaires sans réseau : correspondance des erreurs, conversions (null conservé, unités non converties), composition des services, garde de l'aperçu ; tests existants conservés (228 au 2026-11-29).
* `npm test` du mobile (Node 24 portable, `--test-concurrency=1`) ; `tsc` du mobile une fois par mission, si C: a au moins 1,5 Go libres.

---

## 11. INTÉGRATION PROGRESSIVE DES FONCTIONNALITÉS M1 À M6.3

### 11.1 Principes
* Les interfaces validées ou essayées ne sont pas refaites : on branche leurs services et on n'adapte que le strict nécessaire, justifié dans le rapport du lot.
* Ordre : session → lectures → écritures, espace par espace. Chaque lot branché est essayé par le propriétaire (Expo Go, ou build de développement si nécessaire) avant le suivant.
* Toute écriture mobile attend la règle portée par la base (MP correspondante).

### 11.2 Branchement par lot mobile
| Lot mobile (statut documenté) | Contrats à brancher | Canaux | Prérequis | Lots | Terminé quand |
| :--- | :--- | :--- | :--- | :---: | :--- |
| **M1** Accès, onboarding (validé le 2026-11-23) | `AuthService`, `OnboardingService`, `GeographyService` | Supabase Auth ; RPC `complete_user_onboarding` ; lecture | G2 ; MP-2 pour l'onboarding ; D-16 | 4.2, 4.3 | Comptes d'essai Société et Revendeur créés, confirmés, connectés, orientés ; type et territoire explicites ; tests du §13.4 |
| **M2** Composants communs (validé le 2026-11-24) | — | — | — | — | Déjà terminé ; non-régression seulement |
| **M3** Revendeur, priorité 1 (validé le 2026-11-25) | `FeedService`, `CompanyService`, `CampaignService`, `OrderService` | Lecture ; RPC `get_campaigns_available_quantity`, `create_order_with_reservation`, `cancel_order_and_release_reservation` | G2 (034 appliquée) ; rendu du QR (D-18) | 5.1, 5.2 | Données identiques au Web pour le même compte ; commande réelle ; stock insuffisant et éligibilité refusés par le serveur ; annulation |
| **M3.1** Bannières, catégories, profil (validé le 2026-11-26) | `FeedService.listBanners`, `CampaignService.countOpen`, `ProfileService` (revendeur) | Lecture ; écriture directe (`profiles`, `resellers`) | G2 | 5.1, 5.2 | Profil et territoire modifiés ; type vide refusé |
| **M4** Société, priorité 1 (validé techniquement le 2026-11-27 ; essai physique en attente) | `CompanyOrderService`, `CompanyDashboardService` | Lecture ; RPC `update_order_status`, `cancel_order_and_release_reservation`, `lookup_order_for_delivery`, `confirm_order_delivery` | G2 ; D-19 | 6.1, 6.2 | Aucune commande d'une autre société visible ; transitions refusées par le serveur ; livraison par numéro ; essai physique (D-20) |
| **M5** Demandes, propositions, notifications (essayé le 2026-11-27) | `DemandService`, `NotificationService`, `OrderService.createFromProposal` | Lecture ; RPC MP-3 ; RPC `create_order_from_demand_response` ; écriture de `read_at` | MP-3a (écritures) ; MP-3b (publication) | 5.1, 5.3 | BR-DEM-05 et BR-GEO-04 tenus par la base ; prix modifié refusé ; contournement direct refusé |
| **M6.1** Demandes du marché, profil Société (essayé le 2026-11-28) | `MarketDemandService`, `ProfileService` (société), `NotificationService` | Lecture (A2) ; écriture sous garde (propositions, profil) ; RPC `notify_reseller_of_demand_response` | G2 | 6.1, 6.2 | Refus conservé après rechargement ; proposition gardée ; aucun rôle écrit en dur |
| **M6.2** Catalogue, productions (réalisé le 2026-11-28 ; corrections ADR-083 essayées le 2026-11-29) | `CompanyProductService`, `CompanyProductionService` | Lecture ; écriture sous déclencheurs ; RPC `create_custom_product_and_associate` ; table des notes privées | G2 (035 et W1) ; photos en phase 7 | 6.3 | Notes invisibles pour une autre société ; statuts verrouillés ; archivage ; unités non converties ; analyse par unité |
| **M6.3** Campagnes (même situation que M6.2) | `CompanyCampaignService` | RPC MP-4, `update_campaign_with_destinations`, `reopen_campaign`, `update_destination_*`, `notify_resellers_on_campaign_opened`, `get_productions_campaign_availability` ; statut par écriture sous déclencheurs | MP-4, MP-5 | 6.4 | Création atomique ; B4 et B5 respectées ; lien public construit |

### 11.3 Garde-fous de non-régression (A1 à A5, B1 à B5)
| Point | Protection actuelle | À ne pas réintroduire | Test exigé dans l'implémentation Supabase |
| :--- | :--- | :--- | :--- |
| A1 Date de livraison estimée | Champ retiré du Web ; colonne absente | Champ sans colonne ; oubli du mobile | MP-1 d'abord ; écriture, lecture et affichage des deux côtés (lot 7.1) |
| A2 Demande refusée | `excludeDemandsRefusedByCompany` (Web), `visibleMarketDemands` (mobile) | Lecture de `demands` sans le filtre ; demande refusée qui réapparaît après rechargement | Le service réutilise `visibleMarketDemands` ; test avec une réponse `refused` |
| A3 Type de revendeur supposé | Libellé neutre | Conversion qui remplace `null` par « Grossiste » | Test de conversion : `reseller_type` nul conservé |
| A4 Rôle écrit en dur | Rôle lu dans `company_members.role` (Web) ; aucun rôle sur le mobile | Rôle écrit en dur | Si le rôle est affiché : lecture de `company_members`, test |
| A5 / BR-GEO-04 Territoire supposé | Formulaires neutres ; `formatLocation` | Pays ou province complétés par le service | Conversions sans valeur par défaut ; tests de parité existants |
| BR-DEM-05 Pays d'une demande sur production | Action Web | Écriture mobile directe | MP-3 ; le mobile n'envoie aucun pays |
| BR-RES-04 Type explicite | Web et mobile ; repli en base | Appel direct de la RPC | MP-2 ; refus testé |
| B1 Unités différentes additionnées | Modules purs par unité | Agrégat SQL toutes unités confondues | Toute agrégation groupée par unité ; parité |
| B2 Archivage | Bouton, action et déclencheurs | — | Message de la base affiché |
| B3 Unités harmonisées | Listes partagées ; texte libre en base | Saisie hors liste ; conversion d'anciennes valeurs | Listes partagées ; « sac 50kg » affiché tel quel |
| B4 Ouvrir ≠ réactiver | `openingAction` | Confirmation « Réactiver » pour un brouillon | Test d'action par statut conservé |
| B5 Quantité minimale | Web et mobile ; base : `> 0` | Valeur supérieure à la quantité mise en vente par une RPC | MP-5 ; refus testé |

### 11.4 Validations encore attendues (D-20)
* M4 : essai physique, possible seulement après G2.
* M6.2 et M6.3 : validation formelle non consignée (les essais du 2026-11-29 portaient sur les corrections de l'ADR-083).
* Mission A5 : validation et essai physique.

### 11.5 Lots M7 et M8 (2026-12-19, ADR-107)
* **Branchés en local** : accès et compte alignés sur le Web (M7) ; modification de campagne (MP-5), catalogue et productions sans photo, date de livraison estimée (MP-1, D-12) (M8). Détail : pilotage § 29.
* **Écritures** : toujours verrouillées en G2. Une politique de recette « essai seulement » est préparée, non branchée ; hors de radiza-essai, elle est remplacée par G2.
* **Ordre de déploiement** : la 045 doit être appliquée en production avant toute version du mobile visant la production.

### 11.6 Suite des lots mobiles (2026-12-19, ADR-107 suite)
* **053** appliquée sur radiza-essai seulement (historique 54). En production : avec les autres migrations en attente, dans l'ordre de déploiement.
* **Stockage** : le mobile envoie les photos dans `public-assets` sous les règles de la 052 (chemin `{dossier}/{société}/…`) ; la 052 doit donc précéder en production toute version du mobile qui envoie des photos, comme pour le Web W4.
* **Auth** : changement du mot de passe sur le mobile (`updateUser`, `reauthenticate`, `auth_user_has_password`, déjà en production) ; aucune nouvelle migration.
* **Écritures** : toujours verrouillées en G2 ; recette Expo Go sur l'essai préparée (pilotage § 29.9).

---

## 12. GESTION DES TESTS ET ENVIRONNEMENTS

### 12.1 Faits établis
* ADR-076 (décision du propriétaire, 2026-11-24) : projet unique, données d'essai seulement ; le mobile y sera branché après les corrections de sécurité.
* Plan gratuit, sans sauvegarde restaurable [D] ; deux projets gratuits par organisation, tous deux pris et à conserver (2026-11-06) [D] ; branches Supabase réservées aux offres payantes (2026-11-01) [D]. Le coût d'une offre payante n'est pas documenté : à vérifier par le propriétaire.
* Pile Supabase locale (Docker et CLI) impossible sur le poste (RAM 3,9 Go, WSL absent) [D 2026-11-01].
* Reconstruction depuis le dépôt : la 014 échoue sur une base vierge (pré-script nécessaire) [D 2026-11-06] ; la 037 est indispensable ; écarts connus avec la production [P].
* PGlite ne prouve ni PostgREST, ni Auth, ni Storage, ni les droits réels de la plateforme [D].
* Service d'e-mail intégré limité [D 2026-11-03] ; configuration actuelle [V].
* Guide mobile §5.8 : « jamais la production pendant le développement », écrit le 2026-11-20, avant l'ADR-076 : contradiction à arbitrer (D-06).

### 12.2 Comparaison des options
| Critère | Option 1 — Projet unique, données d'essai isolées | Option 2 — Projet Supabase distinct pour les essais |
| :--- | :--- | :--- |
| Coût et limites du plan | Aucun coût supplémentaire | Indisponible au plan actuel : libérer l'autre projet gratuit (à conserver selon le constat du 2026-11-06) ou changer d'offre (coût à vérifier) |
| Fidélité | Totale : les essais portent sur la base réelle, ses politiques, ses fonctions, Auth et Storage | Dépend de la construction : restauration de la sauvegarde (fidèle, mais données personnelles copiées) ou reconstruction depuis le dépôt (écarts connus, 014, 037) |
| Mélange des données | Données d'essai mêlées aux données du Web déployé : aujourd'hui toutes d'essai [D, V] ; problème majeur dès l'arrivée d'utilisateurs réels | Aucun |
| Risque pour le Web pendant les essais mobiles | Une écriture mobile modifie les mêmes données ; une migration ratée touche le Web déployé | Aucun ; mais la recette croisée exige un Web pointé vers le projet d'essai (local ou déploiement de prévisualisation) |
| Migrations | Une application par migration, répétée d'abord sur la copie restaurée locale | Deux applications (essai, puis production) : meilleure répétition, double travail, risque de divergence |
| Comptes d'essai | Mêmes comptes que le Web | Comptes à recréer ; réglages Auth et SMTP à dupliquer |
| Sauvegardes | Avant chaque séance d'écriture | Moins critiques côté essai ; inchangées côté production |
| Maintenance | Faible | Double configuration (Auth, Storage, tâche planifiée, clés, profils mobiles) |

### 12.3 Recommandation (décision D-06 du propriétaire)
1. **Pendant l'intégration (phases 0 à 7)** : maintenir l'option 1, décision en vigueur de l'ADR-076, **à condition** que le relevé confirme l'absence d'utilisateurs réels (nombre de comptes et répartition des rôles, confirmés par le propriétaire), et avec les mesures du §12.4.
2. **La compléter par un banc local restauré** (R1, §5.7) : chaque migration est répétée sur une copie fidèle de la production avant son application.
3. **Limite impérative de l'option 1** : elle prend fin dès le premier utilisateur réel (compte absent du journal des données d'essai, §12.4, n° 4) ou la première donnée métier réelle (société, production, campagne, demande, proposition ou commande), y compris par l'inscription publique du Web déployé (ouverture effective à vérifier [V]). Dès ce moment, **aucun essai qui écrit en base, en particulier aucun essai mobile, ne peut plus être mené dans ce projet partagé** : les essais d'écriture s'arrêtent aussitôt et ne reprennent que dans un environnement d'essai distinct ; la règle du guide mobile §5.8 s'applique alors pleinement. Si cela survient pendant l'intégration, les lots qui écrivent en base attendent cet environnement. L'environnement d'essai durable (option 2 ou équivalent) est donc **décidé avant la mise en service**, c'est-à-dire l'ouverture de la plateforme, Web ou mobile, à de vrais utilisateurs, qui peut précéder la publication du mobile ; au plus tard à la porte G5 (D-06).

Justification : l'option 2 n'est pas disponible sans action du propriétaire sur son plan ; la base ne contient que des données d'essai ; l'option 1 éprouve exactement ce qui sera publié ; ses risques sont maîtrisés par la sauvegarde, la répétition locale et les mesures suivantes.

### 12.4 Mesures obligatoires avec l'option 1
1. Sauvegarde vérifiée avant chaque séance d'écriture (migrations, premières écritures mobiles).
2. Comptes d'essai dédiés et nommés clairement (dénominations « … (essai) »), créés par les parcours de l'application, jamais par script en production.
3. Chaque essai n'écrit que sur les données de ses propres comptes d'essai.
4. Journal des données d'essai créées (comptes, sociétés, productions, campagnes, demandes, propositions, commandes), tenu à chaque mission, pour l'inventaire avant publication (D-22) et pour le contrôle du n° 9.
5. Réglages Auth modifiés seulement par ajout (URL de redirection), et consignés ; tout autre changement (confirmation, modèles, SMTP) est une décision, essayée aussi sur le Web.
6. Aucune suite de tests SQL qui crée des données en production ; essais de rôle simulé seulement dans une transaction annulée, sur autorisation.
7. La tâche de clôture continue de tourner : les campagnes d'essai expirées sont closes comme les autres (dates d'essai à choisir en conséquence).
8. Un seul profil de configuration mobile tant que l'option 1 est en vigueur.
9. Avant chaque séance d'essais qui écrivent en base, mobiles en particulier, le propriétaire confirme que le projet ne contient aucun compte ni aucune donnée métier hors du journal des données d'essai (nombres comparés au journal, en lecture seule) ; tout écart arrête la séance et déclenche la limite du §12.3, point 3.

### 12.5 Niveaux de test
| Niveau | Outil | Prouve | Ne prouve pas |
| :--- | :--- | :--- | :--- |
| Unitaires Web | `npm run test:unit` | Règles pures, parité | Base, RLS |
| Unitaires mobile | `npm test` (`--test-concurrency=1`) | Domaine, contrats, conversions, garde de l'aperçu | Réseau, Supabase |
| SQL rapide | Banc PGlite (PostgreSQL 17.5) | Logique SQL, RLS simulée, droits | PostgREST, Auth, Storage, droits réels |
| Répétition fidèle | Copie locale restaurée (PostgreSQL 17) | Migration et retour arrière sur le schéma réel | PostgREST, Auth, Storage, `pg_cron` |
| Contrôles de production | Lecture seule, appels PostgREST anonymes, parcours avec comptes d'essai | Effet réel | — |
| Essai physique | Expo Go 58.0.5 sur le téléphone Android, puis build de développement si nécessaire | Parcours réel sur l'appareil | Ce qu'Expo Go ne prend pas en charge (§13.3) |
| Recette | Web + mobile, comptes d'essai | Cohérence des deux clients | — |

### 12.6 Comptes d'essai
* Société A et Société B (isolation entre sociétés) ; Revendeur 1 (province desservie) et Revendeur 2 (province non desservie), comme `test-environment-setup.md` §4 ; administrateur (Web seulement).
* Créés et détenus par le propriétaire ; Claude ne reçoit jamais de mot de passe. Adresses e-mail compatibles avec la configuration SMTP [V].

### 12.7 Ressources du poste
* Build du Web : une fois par déploiement (W1, W2, W3), dans une copie sur D:, sous surveillance (C: d'au moins 2,5 Go libres, marge mémoire suffisante).
* TypeScript Web complet : avant chaque déploiement seulement ; sinon vérification ciblée.
* TypeScript mobile : une fois par mission, si C: a au moins 1,5 Go libres.
* Expo : lancé par le propriétaire ; aucun export ni build Android local ; builds natifs dans le nuage (EAS), sur décision (D-17).
* PostgreSQL local et sauvegardes : hors de C:.

---

## 13. AUTHENTIFICATION ET LIENS PROFONDS

### 13.1 Existant [C]
* Web : inscription avec retour vers `/auth/callback?flow=signup` ; mot de passe oublié avec retour vers `/auth/callback?flow=recovery&type=recovery&next=/reset-password` (`src/lib/actions/auth.ts`, l. 117, 187, 293) ; `@supabase/ssr` et cookies ; Google par `/auth/callback` et `set_user_intended_role`.
* Mobile : `scheme: "radiza"` dans `app.json` ; écrans d'accueil, de connexion, de choix du compte, d'inscription Société et Revendeur avec « Vérifiez votre boîte mail », de mot de passe oublié (demande seulement) et d'onboarding (ADR-073) ; **aucun écran « nouveau mot de passe »** ; contrats `AuthService` (`getSession`, `signInWithPassword`, `signUp`, `requestPasswordReset`, `signOut`) et `OnboardingService`.
* La configuration Auth (Site URL, URL autorisées, confirmation, SMTP, modèles) est partagée par le Web et le mobile, le projet étant unique [V].

### 13.2 Retour vers l'application : options (D-16)
| Option | Principe | Expo Go | Changements | Points à prouver par essai |
| :--- | :--- | :--- | :--- | :--- |
| **L** — lien profond `radiza://` | Les liens d'e-mail renvoient dans l'application, qui ouvre la session sur l'appareil | **Non prouvable** : Expo Go ouvre ses propres adresses (`exp://…`), pas le schéma de l'application (à confirmer sur la documentation Expo du SDK 58 et par essai) | URL `radiza://…` à déclarer dans Supabase Auth ; build de développement (`expo-dev-client`, `android.package`) ; écran « nouveau mot de passe » à créer | Lien ouvert sur le téléphone ; sur un autre appareil ; expiré ; déjà utilisé |
| **W** — parcours par le Web | Le lien d'e-mail aboutit sur le Web ; l'utilisateur revient dans l'application et s'y connecte | Utilisable | Réinitialisation : l'écran mobile peut ouvrir la page Web « Mot de passe oublié » (parcours entièrement Web, déjà en service) ; confirmation : page d'arrivée « adresse confirmée, revenez dans l'application » si la page actuelle affiche une erreur (modification du Web, à décider) | Un parcours commencé dans l'application et terminé sur le Web peut échouer à l'ouverture de session (vérificateur PKCE resté sur l'appareil) alors que l'adresse est bien confirmée |
| **O** — code à usage unique | Code reçu par e-mail, saisi dans l'application | Utilisable | Modèles d'e-mail modifiés (partagés avec le Web) | Lisibilité des modèles pour le Web ; durée de validité |

Recommandation : **W** pendant l'intégration (essayable sur Expo Go, aucun nouvel écran, aucune URL nouvelle) ; **L** seulement si le propriétaire veut un retour automatique dans l'application, validé sur un build de développement avant la publication. La simple déclaration de `radiza://` ne valide aucun parcours.

### 13.3 Ce qu'Expo Go peut prouver
| Élément | Expo Go | Build de développement | Build de prévisualisation ou de production |
| :--- | :--- | :--- | :--- |
| Connexion par mot de passe, session, déconnexion, rafraîchissement | Oui, à essayer au lot 4.2 | Oui | Oui |
| Stockage sécurisé de la session (`expo-secure-store`) | À prouver par essai (présence du module dans Expo Go du SDK 58 à vérifier) | Oui | Oui |
| Inscription, réception de l'e-mail | Oui, selon le SMTP | Oui | Oui |
| Retour par lien `radiza://` | Non prouvé (§13.2) | À prouver | À prouver |
| Liens d'application `https` (fichier `assetlinks.json`) | Non | Selon la configuration | À prouver |
| Caméra, choix de photos | À prouver par essai | Oui | Oui |
| Notifications push | Hors périmètre V1 | — | — |
| Identifiant Android, permissions finales, icône, performances | Non | Partiel | Oui |

Règle : une fonctionnalité n'est déclarée « compatible Expo Go » qu'après un essai réel consigné ; sinon elle est essayée sur un build de développement. Ce build est produit dans le nuage (EAS, compte Expo du propriétaire, D-17), une seule fois, après le choix groupé des dépendances natives (D-18) : chaque dépendance native ajoutée ensuite impose un nouveau build.

### 13.4 Plan de tests réels (essais du propriétaire, comptes d'essai)
| Parcours | Attendu | Expo Go | Build de développement |
| :--- | :--- | :--- | :--- |
| Inscription Société et Revendeur | Compte créé, rôle prévu enregistré ; écran « Vérifiez votre boîte mail » seulement sur réponse positive | Oui | Oui |
| Confirmation de l'adresse | Adresse confirmée ; retour selon l'option ; connexion ensuite possible | Option W | Option L |
| Lien ouvert sur un autre appareil, expiré ou déjà utilisé | Message clair ; aucune session ouverte par erreur | Option W | Option L |
| Mot de passe oublié | E-mail reçu ; nouveau mot de passe enregistré ; ancien refusé ; connexion avec le nouveau | Option W | Option L |
| Retour vers l'application | Manuel (W) ou automatique (L) | W | L |
| Onboarding | Type et territoire explicites ; type absent refusé par la base (MP-2) ; orientation vers l'espace | Oui | Oui |
| Expiration de session | Application en arrière-plan au-delà de la durée du jeton [V], puis retour : session rafraîchie sans action ; hors réseau : `NETWORK`, session conservée | Oui | Oui |
| Session révoquée | Mot de passe changé ou déconnexion globale ailleurs : prochain appel `UNAUTHENTICATED`, retour à la connexion, session locale effacée | Oui | Oui |
| Redémarrage de l'application | Session reprise depuis le stockage sécurisé | À prouver | Oui |
| Déconnexion | Session effacée de l'appareil ; retour arrière sans accès aux écrans protégés ; session Web non affectée (portée à décider, D-16) | Oui | Oui |
| Rôle | Société → espace Société ; Revendeur → espace Revendeur ; `unassigned` → onboarding ; `admin` → message « administration sur le Web » | Oui | Oui |

### 13.5 Session
* Client unique ; `autoRefreshToken` actif, suspendu et repris selon `AppState` ; session persistée dans le stockage sécurisé ; lecture de session dans l'URL désactivée hors option L.
* Type de flux (PKCE ou implicite) : décidé avec l'option du §13.2 (D-16).
* Rôle lu dans `profiles` après connexion, sans valeur supposée.

### 13.6 Précautions sur la configuration Auth partagée
* Toute modification (Site URL, confirmation, modèles, SMTP, règles de mot de passe, durée des jetons) agit aussi sur le Web : décision, consignation, essai Web.
* URL de redirection : ajoutées par le propriétaire, liste consignée.
* SMTP : vérifié au relevé ; SMTP de production requis avant la publication si le service intégré reste limité aux membres de l'équipe.

### 13.7 Google
Hors de l'intégration initiale ; plus tard, sur décision (retour OAuth vers l'application, voie D du guide mobile).

---

## 14. PHOTOS ET STORAGE

### 14.1 Existant
* `public-assets` : lecture publique ; JPEG, PNG, WebP [P] ; taille maximale [V]. `private-documents` : non utilisé par le mobile.
* Chemins écrits par le Web [C] : `logos/{identifiant utilisateur}-{horodatage}.{ext}` (`src/lib/actions/company.ts`), `productions/{uuid}.{ext}` (`productions.ts`), `company-products/{uuid}.{ext}` (`products.ts`), `catalog/{uuid}.{ext}` (`admin/products.ts`). Politique d'insertion [C] : premier dossier seulement.
* Compression côté Web avant envoi ; adresses publiques enregistrées en base.
* Photo de profil du revendeur : Cloudinary, signature côté serveur (`src/lib/cloudinary.ts`) [C].
* Mobile : aucune bibliothèque d'image ; photos et logo laissés au Web, signalés sans bouton factice (lots M6.1 à M6.3).

### 14.2 Cible
* Chemins par société (MP-7) ; choix par `expo-image-picker` ; compression sur l'appareil par `expo-image-manipulator`, avec les mêmes dimensions et la même qualité que le Web (à relever au lot 7.2) ; envoi par le client Supabase avec la session de l'utilisateur ; adresse publique enregistrée comme sur le Web.
* Logo de société : même rangement par société.
* Photo du revendeur (D-14) : (a) route Web `/api/mobile/v1` de signature Cloudinary (jeton de l'utilisateur, client Supabase créé avec ce jeton, jamais `service_role`) ; ou (b) passage sur Storage (dossier propre à l'utilisateur, politique dédiée), ce qui supprime la route mais modifie le Web.
* Anciennes images conservées ; fichiers orphelins : aucun nettoyage prévu (décision ultérieure).

### 14.3 Ordre et compatibilité
MP-7a (Web) → vérification → MP-7b → lot 7.2 (mobile) ; route Cloudinary ou Storage selon D-14, avant 7.2.

### 14.4 Tests
Ceux de MP-7, plus, sur le mobile : permission galerie ou caméra refusée ; fichier trop lourd ; format refusé ; panne réseau pendant l'envoi (aucune donnée enregistrée sans fichier) ; remplacement d'une photo existante ; photo conservée lors d'une modification sans nouvelle photo.

---

## 15. TESTS DE SÉCURITÉ ET TESTS MÉTIER

### 15.1 Règles
* En production : lecture seule, ou transaction annulée explicitement autorisée ; appels PostgREST anonymes avec la clé publique, sur autorisation ; parcours connectés par le propriétaire avec les comptes d'essai.
* Jamais en production : `business_rules_031_test.sql`, `business_rules_032_test.sql` et tout script qui crée des comptes ou des données (`test-environment-setup.md` §6).
* Sur la copie restaurée : toutes les suites utiles, avant chaque application. `business_rules_031_test.sql` ne se rejoue que sur une base antérieure à la 032 (la décision C3 portée par la 032 assouplit son scénario R5, `test-environment-setup.md` §3).

### 15.2 Tests de sécurité
| Réf. | Test | Où |
| :--- | :--- | :--- |
| S-01 | `company_products?select=notes` anonyme → NULL ; table privée refusée à `anon` et à une autre société ; écriture détournée | Copie, production |
| S-02 | `campaign_depots` refusé à `anon` ; revendeur connecté servi | Production |
| S-03 | Politique absente | Copie, production |
| S-04 | INSERT et PATCH directs refusés après MP-3b ; RPC qui refusent transitions et pays invalides | Copie, production |
| S-05 | Onboarding sans type refusé | Copie, production (compte d'essai) |
| S-06 | Redirections, rafraîchissement de session, verrou de l'ADR-042 | Web déployé |
| S-07 | Création interrompue → rien en base | Copie |
| S-08 | Minimum supérieur à la quantité refusé (insertion, modification, RPC) | Copie, production |
| S-09 | Fonctions d'aide avec un autre identifiant → `false` | Copie, production (anonyme) |
| S-10 | Stock d'une campagne d'une autre société refusé | Copie, production |
| S-11 | Envoi hors de son dossier refusé | Production (comptes d'essai) |
| S-12 | Zones d'un brouillon invisibles pour `anon` | Copie, production |
| S-13 | Restauration réussie | Banc local |
| S-14 | Historique conforme | Production (lecture) |
| S-15 | Security Advisor sans alerte inexpliquée ; réglages Auth consignés | Tableau de bord |
| `SECURITY DEFINER` | Tableau de revue sans écart non traité | Relevé |
| Mobile | Aucune clé `service_role` ni secret dans le code et dans le paquet produit ; aucune donnée de démonstration hors `__DEV__` | Poste, build |

### 15.3 Tests métier
* **Commandes** : stock insuffisant ; double envoi ; éligibilité régionale ; province manquante ; annulation autorisée ou refusée selon le statut ; statuts vers l'avant seulement ; livraison une seule fois ; jeton de QR jamais exposé à la société.
* **Demandes et propositions** : BR-DEM-04 (statuts), BR-DEM-05, BR-GEO-04 ; refus conservé (A2) ; commande depuis une proposition refusée si le prix a changé ; date estimée après MP-1.
* **Campagnes** : plafond A3 ; B4 ; B5 ; règles de réouverture ; clôture par la tâche planifiée.
* **Productions et catalogue** : verrous ; archivage (B2) ; unités (B3) ; notes privées.
* **Onboarding** : BR-RES-04, BR-GEO-04 ; aucune production créée à l'inscription (Règle 1).
* **Transverses** : CDF et USD jamais additionnés ; unités différentes jamais additionnées (B1) ; aucun faux zéro ; panne ≠ liste vide.

### 15.4 Scripts SQL existants (`supabase/tests/`, 25 fichiers)
À rejouer sur la copie restaurée avant chaque application concernée : `security_hardening_030_test.sql`, `business_rules_032_test.sql`, `schedule_033_test.sql`, `campaign_depots_anon_test.sql`, `company_product_private_notes_035_test.sql`, puis les nouveaux tests des MP.

---

## 16. PUBLICATION ET PRÉPARATION À L'EXPLOITATION

### 16.1 Prérequis (porte G5)
G3 ; 036 ; MP-6 ; S-06 ; revue `SECURITY DEFINER` close ; réglages Auth de production, dont le SMTP ; données d'essai inventoriées et traitées (D-22) ; recette croisée Web + mobile réussie ; essais physiques consignés (Expo Go et build) ; exigences du store remplies (D-23, D-24) ; sauvegarde récente vérifiée ; environnement d'essai durable décidé (D-06 ; avant la mise en service si elle précède la publication, §12.3).

### 16.2 Identité et builds
* `android.package`, nom public, numéros de version : à décider (D-24) ; absent d'`app.json` aujourd'hui [C].
* Profils EAS : développement, prévisualisation, production (D-17). Aucune valeur secrète dans les profils ; `EXPO_PUBLIC_*` publiques.
* Version minimale de l'application et mise à jour forcée (voie D du guide) ; mises à jour à distance (`expo-updates`) : décisions, non installées.
* Rotation de la clé publique : elle est inscrite dans les builds ; la changer impose une nouvelle version : procédure à écrire.

### 16.3 Exigences du store [V à la date de publication]
* Suppression de compte depuis l'application (exigence de Google Play pour une application qui crée des comptes, à revérifier) : parcours, conservation de l'historique commercial (ADR-028) et traitement sans `service_role` dans une route appelée par le mobile (D-23).
* Politique de confidentialité, formulaire sur la sécurité des données, justification des permissions (caméra, photos), niveau d'API Android ciblé.

### 16.4 Exploitation
* **Sauvegardes** : le plan gratuit n'en fournit aucune de restaurable [D] ; routine manuelle par le propriétaire avec le kit du lot 0.1 (fréquence D-25) ; test de restauration périodique.
* **Incidents** : retour arrière du Web par redéploiement ; scripts de retour arrière SQL ; restauration en dernier recours, jamais par-dessus la production sans décision.
* **Surveillance** : journaux Supabase, Security Advisor, exécutions de la tâche de clôture.
* **Données d'essai** : inventaire et sort décidés par le propriétaire (suppression = intervention sur des données, D-22).
* **Environnement d'essai durable** : décidé avant la mise en service, au plus tard à la publication (D-06, §12.3, point 3) ; dès l'arrivée d'utilisateurs ou de données réels, plus aucun essai n'écrit dans le projet de production.

---

## 17. TABLEAU DES DÉCISIONS EN ATTENTE DU PROPRIÉTAIRE

| N° | Décision | Recommandation | Requise avant |
| :---: | :--- | :--- | :--- |
| D-01 | Sauvegarde : exécutant, client PostgreSQL 17 (portable sur D: ou M:, ou autre poste), supports dont un hors du disque du poste, chiffrement, fraîcheur avant chaque séance | Kit préparé par Claude, exécution par le propriétaire, deux supports chiffrés | Lot 0.1 |
| D-02 | Restauration (§5.7) : R1 (téléchargement de PostgreSQL 17 portable) ; volume chiffré (VHDX BitLocker, conteneur VeraCrypt ou support externe chiffré) ; variante complète ou réduite (`auth` en structure seule) ; exécution des contrôles (Claude, sorties limitées, ou propriétaire) ; conservation entre séances ; effacement du fichier d'échange ; acceptation écrite du risque si aucune restauration n'est possible | R1 complète sur volume chiffré dédié ; sorties limitées aux nombres, empreintes et définitions ; copie détruite à la fin de chaque séance | G0 |
| D-03 | Relevé : autorisation de lecture et outil (SQL Editor ou MCP en lecture seule) | Au choix ; MCP seulement en lecture seule vérifiée | Lot 0.2 |
| D-04 | C1 : variante A ou A + B ; C1 avant 034 | A + B, avant 034 | Lot 1.2 |
| D-05 | Accès de l'administration aux notes privées | Aucun, tant qu'aucune règle métier ne le prévoit | Lot 1.5 |
| D-06 | Environnement d'essai : (a) option 1 sous conditions et lecture du guide mobile §5.8 ; (b) environnement d'essai durable (option 2 ou équivalent) | (a) Option 1 + banc local restauré, seulement tant que le projet ne contient ni utilisateur réel ni donnée métier réelle (§12.3, point 3) ; (b) décidé avant la mise en service | (a) G0 ; (b) mise en service, au plus tard G5 |
| D-07 | Application de 034, 037, 035 (une par une) ; durée d'observation avant 036 | 036 après W1 recetté et observé | Lots 1.3 à 2.3 |
| D-08 | Contenu de W1 : validation des lots Web locaux encore en attente, ou acceptation de leur déploiement | Valider avant le lot 2.1 | Lot 2.1 |
| D-09 | Variante de MP-3 ; mesure transitoire | RPC + MP-3b ; déclencheur seulement si W2 tarde | Lot 3.3 |
| D-10 | Variante de MP-5 ; sort des campagnes en défaut | Garde + CHECK `NOT VALID`, puis `VALIDATE` | Lot 3.2 |
| D-11 | Périmètre de MP-6 : option S-10 ; extension R-2 ; écarts de la revue `SECURITY DEFINER` | Contrôle d'appartenance ; R-2 inclus | Lot 8.1 |
| D-12 | MP-1, date de livraison estimée (§8.9, §9.5) : (a) contrôle « date non passée » retenu ou non (facultatif, ADR-083) ; (b) « aujourd'hui » de référence : Z1, Z2, Z3 ou Z4 ; (c) pour Z1 ou Z2, répartition des provinces entre `Africa/Kinshasa` et `Africa/Lubumbashi`, établie depuis une source officielle ; (d) province sans fuseau ; (e) scénario A ou B ; (f) hors MP-1 : sort des autres dates comparées à la date UTC (campagnes, destinations ; ADR-047) | Aucun fuseau imposé. (a) Si retenu, portée limitée à la création et au changement de la date ; (b) si l'exigence est « jamais une date déjà passée pour la société qui la saisit » : Z1, avec un ADR pour l'exception à l'ADR-047 ; (d) refus de la date, aucun fuseau supposé ; (e) B si D-12 est rendue avant la préparation de W2, sinon A ; (f) examen séparé, sans effet sur MP-1 | Préparation de MP-1 : mission 3-I ou 3-II (scénario B), lot 7.1 (scénario A) |
| D-13 | S-06 : déploiement seul (W3) ou avec W2 ; exclusion de `/api/mobile/` du matcher | Déploiement seul | Lot 8.2 |
| D-14 | MP-7 : format des chemins ; photo du revendeur (route Cloudinary ou Storage) | `{dossier}/{société}/{uuid}` | Lot 7.2 |
| D-15 | Dépendances du socle mobile (D-M6) | Liste exacte soumise au lot 4.1 | Lot 4.1 |
| D-16 | Authentification mobile : option W, L ou O ; type de flux ; portée de la déconnexion ; URL de redirection ; SMTP | W pendant l'intégration ; L éventuelle avant publication ; SMTP de production avant publication | Lots 4.2, 4.3 ; G5 |
| D-17 | Build de développement : compte Expo, EAS, `expo-dev-client`, `android.package` | Un seul build, après D-18 | Lot 4.4 ou 7.3 |
| D-18 | Dépendances natives groupées : photos, caméra, QR, calendrier, presse-papiers, luminosité | Décision unique avant le build | Lot 7.3 |
| D-19 | Agrégats du tableau de bord Société | Lectures directes comme le Web ; RPC si lenteur constatée | Lot 6.1 |
| D-20 | Validation formelle de M4, M6.2, M6.3 et de la mission A5 | — | Lots 6.x |
| D-21 | Aperçu de démonstration inaccessible avec une session réelle. **Rendue le 2026-12-12 (ADR-094)** : validée telle que mise en œuvre au lot G2. L'aperçu se ferme dès qu'une session réelle existe, reste accessible sans session, et le retour d'Android n'y ramène pas (§10.5) | Oui (retenue) | Lot 4.2 : préparé ; G2 à l'état 2 sur 3, en attente de la séance d'essai et de l'analyse des journaux |
| D-22 | Journal, inventaire et sort des données d'essai avant publication | Journal tenu dès la phase 4 | G5 |
| D-23 | Suppression de compte : parcours, conservation de l'historique, traitement sans `service_role` côté mobile | — | G5 |
| D-24 | Identifiant Android, nom public, plateformes (Android seul ou aussi iOS), fiche du store, politique de confidentialité | — | G5 |
| D-25 | Routine de sauvegarde en exploitation | — | G5 |
| D-26 | Après MP-4 : fermer ou non l'insertion directe des campagnes ; notification atomique à l'ouverture d'un brouillon | — | Lot 3.4 ou 8.1 |
| D-27 | Droits d'écriture de l'administrateur sur les campagnes (`security-rules.md` §8) | — | G5 |
| D-28 | Corrections documentaires : `test-environment-setup.md` §6 (`migration repair`), `security-rules.md` §3 (DELETE des demandes) et §4 (types MIME), guide mobile §5.8 | Corriger au lot 0.3 | Lot 0.3 |

---

## 18. CRITÈRES DE FIN DE MISSION

### 18.1 Toute mission Claude n'est terminée que si
1. Le périmètre autorisé est respecté ; le rapport confirme explicitement ce qui n'a pas été touché (code, Git, Supabase, déploiements).
2. Les livrables du lot existent ; les fichiers créés ou modifiés sont nommés.
3. Les tests prévus ont été exécutés, résultats chiffrés à l'appui ; ce qui n'a pas pu être vérifié est dit.
4. Les niveaux de preuve sont respectés : aucun [C] ni [D] présenté comme un fait de production.
5. Aucune donnée fictive ; aucune clé ni mot de passe dans un fichier ; aucune adresse affichée.
6. Memory Bank à jour : statut des lots dans cette feuille de route, `development-status.md`, `changelog.md`, ADR si le propriétaire a décidé, guide mobile si le mobile change, `security-rules.md` si la sécurité change ; fins de ligne conservées.
7. Rapport final : fait, non fait, anomalies, décisions attendues, prochaine étape ; attente de la validation avant la suite (AGENTS.md, Règle 4).

### 18.2 Fin d'une phase
Sa porte (§4.1) est franchie et validée par le propriétaire.

### 18.3 Fin de l'intégration
* S-01 à S-15 corrigés, ou risque accepté par écrit pour chacun ; MP-1 à MP-7 appliquées et vérifiées, ou écartées par décision.
* Historique rapproché ; aucune dérive inexpliquée.
* Tous les contrats mobiles branchés sur Supabase, sauf exclusions décidées ; aucune donnée de démonstration hors développement.
* Recette croisée Web + mobile réussie ; essais physiques consignés.
* Sauvegarde récente vérifiée et routine en place ; documentation à jour.

---

## 19. PHASES ET MISSIONS (PLAN D'EXÉCUTION)

### 19.1 Vue d'ensemble
| Phase | Objectif | Lots | Missions Claude | Interventions du propriétaire | Porte |
| :---: | :--- | :---: | :---: | :--- | :---: |
| 0 | Sauvegarde, restauration, relevé, décisions | 0.1 à 0.3 | 2 | Sauvegarde ; autorisation du relevé ; Auth et Security Advisor ; décisions | G0 |
| 1 | C1 et corrections préparées | 1.1 à 1.5 | 1 (avec le lot 2.1) + 1 séance accompagnée | Quatre exécutions dans le SQL Editor, une autorisation chacune | G1 |
| 2 | Web W1, puis 036 | 2.1 à 2.3 | (avec le lot 1.1) | Validation des lots Web ; commit, push, déploiement ; recette ; 036 | G2 |
| 3 | Règles métier en base, W2, MP-3b | 3.1 à 3.6 | 2 + 1 séance accompagnée | Quatre exécutions (cinq avec MP-1 en scénario B, §9.5) ; W2 ; recette ; MP-3b | G3 |
| 4 | Socle mobile, session, accès | 4.1 à 4.4 | 2 | Dépendances ; valeurs de configuration ; essais Expo Go ; build éventuel | — |
| 5 | Espace Revendeur | 5.1 à 5.3 | 2 | Essais Expo Go | — |
| 6 | Espace Société | 6.1 à 6.4 | 3 | Essais Expo Go ; validations M4, M6.2, M6.3 | — |
| 7 | Fonctionnalités reportées | 7.1 à 7.4 | 3 (+ 1 facultative) | MP-1 et W3 (scénario A), MP-7b ; dépendances ; build ; essais | G4 |
| 8 | Durcissements, recette, publication | 8.1 à 8.5 | 4 | MP-6 ; W3 ; Auth ; recette ; store | G5 |

Une séance accompagnée est une mission Claude pendant laquelle le propriétaire exécute plusieurs opérations de production à la suite, **chacune avec son autorisation, ses contrôles et un arrêt possible** ; jamais un script unique ni une autorisation globale.

### 19.2 Phase 0 — Sauvegarde, restauration, relevé, décisions (BLOQUANTE)
* **Objectif** : pouvoir restaurer la base, et connaître son état réel, avant toute écriture.
* **Prérequis** : décisions D-01 et D-02 ; accord pour télécharger un client PostgreSQL 17 portable hors de C:.
* **Lots** :
  - 0.1 Sauvegarde et preuve de restauration : 0.1a kit (Claude) ; 0.1b **[PROPRIÉTAIRE]** exécution (mot de passe saisi par lui, copie Storage, supports chiffrés, SHA-256) ; 0.1c intégrité et restauration R1 (Claude, sur autorisation).
  - 0.2 Relevé : 0.2a requêtes préparées (avec 0.1a) ; 0.2b exécution autorisée (D-03), réglages Auth et Security Advisor relevés par le propriétaire ; 0.2c comparaison et rapport de dérive.
  - 0.3 Décisions **[PROPRIÉTAIRE]**, consignées dans un ADR.
* **Fichiers concernés** : hors dépôt (D:, ou M:) pour les scripts, sorties et sauvegardes ; dans le dépôt, la Memory Bank seulement. Aucun fichier source.
* **Missions Claude** : **0-I** kits de sauvegarde, de restauration et de relevé (0.1a, 0.2a), sans accès à la production ; **0-II** intégrité, restauration locale, relevé, comparaison, rapport et mémo de décisions (0.1c, 0.2b, 0.2c), avec deux autorisations distinctes (restauration locale ; lecture de la production).
* **Livrables** : procédure et scripts ; `SHA256SUMS` ; rapport de restauration ; rapport de relevé daté avec dérives ; première version du tableau de revue `SECURITY DEFINER` ; mémo de décisions ; ADR.
* **Tests** : intégrité sur chaque support ; critères de R1 (§5.7) ; relevé complet (§5.9).
* **Critères d'acceptation** : conditions de G0.
* **Passage** : G0 validée par le propriétaire.
* **Décisions** : D-01 à D-06, D-28.
* **État au 2026-12-03** :
  - **0.1a et 0.2a** : kits préparés et essayés (mission 0-I, ADR-085), **mission validée par le propriétaire le 2026-12-03**.
  - **0.1b** : fait (sauvegarde `2026-12-02_225833Z`, A1 à A5).
  - **0.1c** : **validé par le propriétaire le 2026-12-03**. La restauration R1 est complète : 62 tables et 771 lignes identiques à l'archive, aucune erreur (rapport `docs/mission-0-II-restauration-locale-report.md`). Critères de R1 :
    - critères 1 et 4 : remplis ;
    - critère 2 : rempli pour l'archive (lot 0.1c), puis pour le relevé (B3, 62 tables et 771 lignes identiques) ;
    - critère 3 : rempli (B3, code 0 : structure de la copie identique au relevé de la production) ;
    - **critères 2 et 3 validés par le propriétaire le 2026-12-03 : quatre critères sur cinq sont remplis** ;
    - critère 5 : reporté par décision du propriétaire. `S:\r1` et `S:\r2` sont conservés, `S:` reste monté et déverrouillé, contrairement au §5.7, et B4 n'est pas lancé. La destruction sera décidée après le lot 0.2c et la vérification des éléments de G0.
  - **0.2b** : fait le 2026-12-03, sur autorisation explicite (D-03 : psql avec C1). Le relevé `R:\sauvegardes-radiza\releves\2026-12-03_094708Z` est complet (17 relevés en transaction `READ ONLY`) et scellé. C2 a signalé 5 écarts de la plateforme Supabase, antérieurs à la sauvegarde, que le propriétaire a classés comme connus. Rapports : `docs/lot-0.2b-preparation-releve-report.md`, `docs/lot-0.2b-releve-production-report.md`.
  - **B3** (critères 2 et 3 de R1) : fait le 2026-12-03, code 0, copie identique à la production ; **validé par le propriétaire** (rapport `docs/mission-0-II-B3-resultats-report.md`).
  - **0.2c** : en préparation (rapport de dérive consolidé, tableau `SECURITY DEFINER`, kit D).
  - **0.3** : à faire.
  - **Second support** : procédure de transfert du conteneur chiffré, qui contient la sauvegarde et le relevé, à préparer ; transfert non réalisé.

### 19.3 Phase 1 — Rapprochement C1 et corrections préparées (BLOQUANTE)
* **Objectif** : rapprocher l'historique, puis fermer S-02, S-03 et S-01 (première étape).
* **Prérequis** : G0 ; sauvegarde du jour.
* **Lots** : 1.1 préparation et répétition ; 1.2 C1 ; 1.3 034 ; 1.4 037 ; 1.5 035.
* **Fichiers concernés** : `supabase/operations/2026-11-24_c1_*` ; `supabase/pending/20261118000034_…`, `20261124000037_…`, `20261124000035_…` (et son retour arrière) ; `supabase/tests/campaign_depots_anon_test.sql`, `company_product_private_notes_035_test.sql` ; chaque fichier appliqué est déplacé dans `supabase/migrations/` sans être renommé ; Memory Bank.
* **Missions Claude** : **1-I** préparation et répétition (lot 1.1) réunie avec la préparation de W1 (lot 2.1), toutes deux sans accès à la production : préconditions revérifiées contre le relevé ; scripts C1 régénérés en cas de dérive ; fiches d'exécution (pré-contrôle, script, post-contrôle, retour arrière) pour C1, 034, 037, 035 et 036 ; répétition sur la copie restaurée. **1-II** séance accompagnée : **[PROPRIÉTAIRE]** exécute C1, 034, 037, 035, dans cet ordre, une autorisation chacune ; Claude fournit les fiches et, si l'autorisation de lecture le permet, lit les contrôles.
* **Livrables** : fiches ; journal de séance ; lignes d'historique ; ADR d'application ; `changelog.md`, `development-status.md`, `security-rules.md` §9 mis à jour.
* **Tests** : ceux des fiches et du §9.3 (n° 3 à 6).
* **Critères d'acceptation** : historique à 29 ou 34 lignes plus les migrations inscrites ; `anon` refusé sur les dépôts ; politique absente ; notes illisibles pour `anon` et pour une autre société ; Web déployé toujours fonctionnel.
* **Passage** : G1.
* **Décisions** : D-04, D-05, D-07.
* **État (2026-12-10)** : phase réalisée en séance 2, du 2026-12-08 au 2026-12-10 : C1-A, C1-B, 034, 037 et 035 appliquées, contrôlées et inscrites (historique de 37 lignes pour 37 fichiers). Exécution par `execute_sql` sur décision du propriétaire du 2026-12-08, sauf la 037 et le test d'accès de la 035 (SQL Editor, propriétaire) ; C2 du 2026-12-10 ni conforme ni validé (exception). Critères d'acceptation remplis ; **G1 franchie le 2026-12-10** sur validation écrite du propriétaire (ADR-091 ; proposition : ADR-090 ; `docs/seance-2-migrations-production-report.md` ; pilotage § 22.1). Phase 2 préparée : `docs/seance-3-deploiement-w1-procedure.md`.

### 19.4 Phase 2 — Web compatible : W1, puis 036
* **Objectif** : déployer le Web local, qui lit les notes privées, puis supprimer la colonne héritée.
* **Prérequis** : G1 ; D-08.
* **Lots** : 2.1 préparation de W1 (dans la mission 1-I) ; 2.2 **[PROPRIÉTAIRE]** commit, push, fusion et déploiement selon le processus en vigueur (branche `preparation/deploiement-v1`, aucun push ni fusion sans accord), puis recette ; 2.3 036 après observation.
* **Fichiers concernés** : tout le Web local (aucune modification prévue, sauf correction d'un défaut bloquant constaté, sur accord) ; `supabase/pending/20261124000036_…`.
* **Missions Claude** : préparation dans 1-I (inventaire du contenu à partir du statut fourni en début de session et de la documentation, sans commande Git ; `npm run test:unit` ; `npm run typecheck` ; build dans une copie sur D: sous surveillance ; contrôle de compatibilité avec le relevé ; liste de recette par espace ; fiche de déploiement et de retour arrière) ; 036 dans la séance accompagnée suivante (phase 3) ou dans une courte séance dédiée.
* **Livrables** : rapport de vérification de W1 ; liste de recette remplie ; journal du déploiement ; ADR et Memory Bank.
* **Tests** : §9.3, n° 7 et 8.
* **Critères d'acceptation** : W1 en ligne ; recette Société et Revendeur réussie ; aucune erreur de lecture des notes ; 036 appliquée sans effet visible.
* **Passage** : G2, avec la validation explicite de la sécurité par le propriétaire pour le mobile (ADR-072, condition 3) ; 036 peut suivre G2.
* **Décisions** : D-07, D-08.

### 19.5 Phase 3 — Règles métier en base, W2, MP-3b
* **Objectif** : porter par la base les règles que seul le Web portait (S-04, S-05, S-07, S-08).
* **Prérequis** : G2 (W1 déployé) ; D-09, D-10 ; scénario B : D-12 rendue avant la préparation de W2 (§9.5).
* **Lots** : 3.1 MP-2 ; 3.2 MP-5 ; 3.3 MP-3a ; 3.4 MP-4 ; 3.4 bis (scénario B seulement) MP-1 et champ A1 du Web ; 3.5 W2 ; 3.6 MP-3b.
* **Fichiers concernés** : `supabase/pending/` (nouvelles migrations), `supabase/tests/` (nouveaux tests), `src/lib/actions/demands.ts`, `src/lib/actions/campaigns.ts`, tests unitaires du Web ; en scénario B, fichiers Web A1 du §8.1 ; Memory Bank.
* **Missions Claude** : **3-I** MP-2, MP-5 et MP-3 (SQL, répétition, tests, actions Web des demandes) ; **3-II** MP-4 (SQL, action Web de création de campagne), préparation de W2 (tests, TypeScript, build, compatibilité), avec A1 (scénario B : MP-1 et champ du Web, §8.9, §9.5), MP-7a ou S-06 seulement si décidés ; **3-III** séance accompagnée : **[PROPRIÉTAIRE]** exécute MP-2, MP-5, MP-3a, MP-4 (et MP-1 en scénario B), puis déploie W2, puis, après recette, MP-3b (et 036 si elle n'est pas encore faite), une autorisation par opération.
* **Livrables** : migrations, tests SQL, retours arrière ; Web modifié et testé ; journaux ; ADR ; Memory Bank.
* **Tests** : §8.2 à §8.5 ; §9.3, n° 9 à 14 ; scénario B : §8.1, §8.9 et n° 15.
* **Critères d'acceptation** : contournements directs refusés ; parcours Web inchangés pour l'utilisateur ; aucune campagne en défaut de B5.
* **Passage** : G3.
* **Décisions** : D-09, D-10, D-26 ; D-12 (scénario B).

### 19.6 Phase 4 — Socle mobile, session, accès
* **Objectif** : brancher le mobile sur Supabase Auth et l'onboarding, sans refaire les écrans M1.
* **Prérequis** : 4.1 : D-15 seulement ; 4.2 : G2 ; 4.3 : MP-2 et D-16 ; 4.4 : D-17 et D-18.
* **Lots** : 4.1 socle sans connexion (en parallèle des phases 0 à 3) ; 4.2 première connexion (session, rôle, déconnexion, expiration) ; 4.3 accès et onboarding ; 4.4 build de développement, seulement si l'option L ou une dépendance native est retenue.
* **Fichiers concernés** : `mobile/package.json`, `package-lock.json`, `app.json` → `app.config.ts`, `src/lib/supabase.ts`, `src/session/`, `src/services/supabase/`, `src/services/index.ts`, `tests/` ; guide mobile.
* **Missions Claude** : **4-I** (lot 4.1) ; **4-II** (lots 4.2 et 4.3, avec l'accompagnement des essais du propriétaire).
* **Interventions du propriétaire** : accord sur les dépendances ; valeurs de configuration après G2 ; URL de redirection selon D-16 ; essais Expo Go ; build et installation sur le téléphone si 4.4.
* **Livrables** : socle, implémentations Auth, Onboarding et Geography, correspondance des erreurs, tests ; rapport d'essai.
* **Tests** : unitaires ; §13.4.
* **Critères d'acceptation** : ligne M1 du §11.2.
* **Passage** : lots 4.2 et 4.3 acceptés.
* **Décisions** : D-15, D-16, D-17, D-21.

### 19.7 Phase 5 — Espace Revendeur sur données réelles
* **Objectif** : brancher M3, M3.1 et M5.
* **Prérequis** : phase 4 acceptée ; 5.3 : MP-3a.
* **Lots** : 5.1 lectures (flux, bannières, catégories, fiches, campagnes et disponibilité, commandes, demandes et propositions, notifications, profil) ; 5.2 écritures (commande, annulation, commande depuis une proposition, `read_at`, profil et territoire) ; 5.3 demandes par RPC.
* **Fichiers concernés** : `mobile/src/services/supabase/` (contrats Revendeur), conversions, tests ; guide mobile.
* **Missions Claude** : **5-I** (5.1) ; **5-II** (5.2 et 5.3).
* **Livrables** : implémentations Supabase de `FeedService`, `CompanyService`, `CampaignService`, `OrderService`, `ProfileService` (revendeur), `DemandService` et `NotificationService` ; conversions et tests ; rapport d'essai par lot ; guide mobile et Memory Bank à jour.
* **Tests** : unitaires (conversions, erreurs, garde-fous du §11.3) ; comparaison avec le Web pour le même compte d'essai ; tests métier du §15.3 (commandes, demandes et propositions) ; essai physique du propriétaire à chaque lot.
* **Critères d'acceptation** : lignes M3, M3.1 et M5 du §11.2.
* **Passage** : lots acceptés.
* **Décisions** : D-18 (rendu du QR).

### 19.8 Phase 6 — Espace Société sur données réelles
* **Objectif** : brancher M4, M6.1, M6.2 et M6.3.
* **Prérequis** : phase 4 acceptée ; 6.4 : MP-4 et MP-5.
* **Lots** : 6.1 lectures ; 6.2 écritures (statuts, annulation, recherche et confirmation de livraison par numéro, refus et proposition, profil) ; 6.3 catalogue et productions, sans photo ; 6.4 campagnes.
* **Fichiers concernés** : `mobile/src/services/supabase/` (contrats Société), conversions, tests ; guide mobile.
* **Missions Claude** : **6-I** (6.1) ; **6-II** (6.2) ; **6-III** (6.3 et 6.4).
* **Livrables** : implémentations Supabase de `CompanyOrderService`, `CompanyDashboardService`, `MarketDemandService`, `ProfileService` (société), `NotificationService`, `CompanyProductService`, `CompanyProductionService` et `CompanyCampaignService` ; conversions et tests ; rapport d'essai par lot ; guide mobile et Memory Bank à jour.
* **Tests** : unitaires (conversions, erreurs, garde-fous du §11.3) ; isolation entre la Société A et la Société B ; tests métier du §15.3 (commandes, campagnes, productions, catalogue) ; essai physique du propriétaire à chaque lot.
* **Critères d'acceptation** : lignes M4, M6.1, M6.2 et M6.3 du §11.2.
* **Passage** : lots acceptés ; validations D-20.
* **Décisions** : D-19, D-20.

### 19.9 Phase 7 — Fonctionnalités reportées
* **Objectif** : réintroduire A1 et ajouter ce qui demande des dépendances natives ou une migration propre.
* **Prérequis** : lots 5.3 et 6.2 acceptés et, en scénario A, D-12 rendue (A1) ; D-14 (photos) ; D-17 et D-18 (natif).
* **Lots** : 7.1 date de livraison estimée (scénario A : MP-1, Web W3 et mobile ; scénario B : mobile seulement, §9.5) ; 7.2 photos (MP-7a, MP-7b, mobile, photo du revendeur) ; 7.3 dépendances natives groupées et build de développement (scan du QR par `expo-camera`, rendu du QR, calendrier, presse-papiers, luminosité) ; 7.4 liens publics et liens d'application (facultatif). Google : plus tard, hors plan.
* **Fichiers concernés** : `supabase/pending/` et `supabase/tests/` (MP-1 en scénario A, MP-7b) ; Web : fichiers A1 du §8.1 (scénario A), `src/lib/actions/company.ts`, `productions.ts`, `products.ts` (MP-7a), `src/lib/cloudinary.ts` et une route `src/app/api/mobile/v1/` seulement si D-14 retient Cloudinary ; mobile : fichiers A1 du §8.1, services d'envoi des photos, `package.json`, `package-lock.json`, `app.config.ts`, `eas.json` (lot 7.3) ; guide mobile.
* **Missions Claude** : **7-I** (7.1) ; **7-II** (7.2) ; **7-III** (7.3) ; **7-IV** facultative (7.4).
* **Interventions du propriétaire** : en scénario A, MP-1 puis déploiement du Web avec A1 (W3) ; MP-7b ; déploiement du Web avec MP-7a (W2 ou W3) ; build ; essais.
* **Livrables** : migrations MP-1 (scénario A) et MP-7b avec tests et retours arrière ; Web modifié (champ A1 en scénario A, chemins par société) ; services mobiles de la date estimée et des photos ; build de développement et rapport d'essai ; Memory Bank à jour.
* **Tests** : §8.1, §8.9, §8.7, §14.4 ; §13.3 pour chaque module natif, essayé sur le build de développement.
* **Critères d'acceptation** : date estimée enregistrée, lue et affichée côté Société et côté Revendeur, sur le Web et le mobile ; photos acceptées dans le dossier de la société et refusées ailleurs ; chaque module natif essayé sur le téléphone.
* **Passage** : G4 pour les photos ; lots acceptés.
* **Décisions** : D-12 (scénario A), D-14, D-17, D-18.

### 19.10 Phase 8 — Durcissements, recette, publication
* **Objectif** : fermer les constats restants et préparer une publication sûre.
* **Prérequis** : phases 5 et 6 acceptées ; G3.
* **Lots** : 8.1 MP-6 (et R-2), clôture de la revue `SECURITY DEFINER`, Security Advisor, réglages Auth de production, D-26 et D-27 ; 8.2 S-06 (W3) ; 8.3 recette croisée Web + mobile et inventaire des données d'essai ; 8.4 builds EAS (prévisualisation, production) et exigences du store ; 8.5 exploitation (routine de sauvegarde, procédures d'incident, surveillance, rotation de la clé) et réexamen de l'environnement d'essai.
* **Fichiers concernés** : `supabase/pending/` et `supabase/tests/` (MP-6, R-2) ; `middleware.ts` à la racine, remplacé par `src/middleware.ts`, et `src/lib/supabase/middleware.ts` (S-06) ; `mobile/app.config.ts`, `mobile/eas.json` (builds) ; Memory Bank (`security-rules.md`, procédures d'exploitation).
* **Missions Claude** : **8-I** (8.1) ; **8-II** (8.2) ; **8-III** (8.3) ; **8-IV** (8.4 et 8.5).
* **Livrables** : MP-6 appliquée ; tableau de revue `SECURITY DEFINER` clos ; middleware actif et vérifié ; rapport de recette croisée ; inventaire des données d'essai ; builds de prévisualisation et de production ; dossier du store ; procédures d'exploitation.
* **Tests** : §15 en entier ; §13.4 sur le build de production ; absence de secret et de données de démonstration dans le paquet produit.
* **Critères d'acceptation** : §16.1 et §18.3.
* **Passage** : G5, puis publication sur décision du propriétaire.
* **Décisions** : D-11, D-13, D-16, D-22 à D-27.

### 19.11 Interventions personnelles du propriétaire
| Moment | Intervention |
| :--- | :--- |
| 0.1b | Sauvegarde (mot de passe de la base), copie Storage, supports chiffrés |
| 0.2b | Autorisation de lecture ; réglages Auth et Security Advisor relevés dans le tableau de bord |
| 0.3 | Décisions D-01 à D-06, D-28 |
| 1-II | Exécution de C1, 034, 037, 035 dans le SQL Editor, une autorisation chacune |
| 2.2 | Validation des lots Web (D-08) ; commit, push, déploiement de W1 ; recette |
| G2 | Validation explicite de la sécurité pour le mobile ; valeurs de configuration |
| 3-III | MP-2, MP-5, MP-3a, MP-4 (et MP-1 en scénario B) ; W2 ; recette ; MP-3b ; 036 |
| 4 à 6 | Dépendances ; URL de redirection ; essais physiques à chaque lot ; validations |
| 4.4, 7.3 | Compte Expo, build de développement, installation sur le téléphone |
| 7 | MP-1 et Web avec A1, W3 (scénario A) ; MP-7b |
| 8 | MP-6 ; S-06 ; SMTP et réglages Auth ; recette finale ; store ; publication |

### 19.12 Estimation prudente
| Phase | Missions Claude | Incertitudes principales |
| :---: | :---: | :--- |
| 0 | 2 | Client PostgreSQL, chaîne de connexion, dérives depuis le 2026-11-24 |
| 1 et 2 | 2 | Contenu et validation de W1 ; build limité par l'espace sur C: |
| 3 | 3 | Réécriture des actions Web ; parité des messages |
| 4 | 2 | Stockage de session ; option de retour des e-mails |
| 5 | 2 | Parité des requêtes avec le Web |
| 6 | 3 | Campagnes et productions, les flux les plus riches |
| 7 | 3 à 4 | Dépendances natives, build de développement |
| 8 | 4 | Exigences du store, SMTP |
| **Total** | **21 à 22**, jusqu'à **26** avec les aléas (régénération de C1, corrections) | Le temps réel dépend surtout des validations, des essais physiques et de l'espace libre sur C: |

### 19.13 Prochaine mission recommandée
*Suivi du 2026-12-03 : la mission 0-I et le lot 0.1b sont faits, et le volet restauration de la mission 0-II (lot 0.1c) est validé. Prochaine étape : le lot 0.2b, relevé de la production avec le kit C, en préparation ; il demande une autorisation distincte (D-03). Le texte ci-dessous est conservé pour l'historique.*

*Suivi du 2026-12-03 (suite) : le lot 0.2b et B3 sont faits et validés, et quatre critères sur cinq de R1 sont remplis. Prochaine étape : le lot 0.2c (rapport de dérive consolidé, tableau `SECURITY DEFINER`), puis le lot 0.3 (décisions du propriétaire dans un ADR) et la porte G0.*

**Mission 0-I — Kits de sauvegarde, de restauration et de relevé, sans aucun accès à la production.**
* **Objectif** : rendre la sauvegarde, sa vérification et le relevé exécutables en une séance courte et sûre.
* **Décisions préalables** : D-01 (supports, emplacement des scripts hors dépôt) ; accord pour télécharger le client PostgreSQL 17 portable hors de C: (D-02).
* **Contenu** :
  1. procédure pas à pas et script de sauvegarde : formats personnalisé et SQL, schémas couverts, empreintes, journal sans secret, mot de passe saisi par le propriétaire ;
  2. procédure de copie des fichiers Storage et de rapprochement avec `storage.objects` ;
  3. gabarit d'inventaire de la configuration hors base (Auth, Storage, tâche planifiée, API) ;
  4. procédure et script de restauration locale R1 : rôles imités, erreurs attendues listées, comparaisons ;
  5. requêtes du relevé (§5.9) en lecture seule, prêtes pour le SQL Editor ou l'outil retenu, avec gabarit de comparaison à la cartographie du 2026-11-24 ;
  6. gabarit du tableau de revue `SECURITY DEFINER` (§5.11).
* **Interdits** : aucune connexion à Supabase, aucune requête, aucune migration, aucune commande Git, aucun déploiement, aucun fichier source modifié ; aucun mot de passe ni clé demandé.
* **Livrables** : kit sur D: (hors dépôt), mention dans la Memory Bank, rapport.
* **Suite** : **[PROPRIÉTAIRE]** lot 0.1b (sauvegarde), puis mission 0-II.
* **En parallèle, si le propriétaire le souhaite** : mission 4-I (socle mobile sans connexion), après accord sur les dépendances (D-15).

---

## 20. CONTRADICTIONS ET OMISSIONS RELEVÉES (RÉVISION DU 2026-11-30)

| N° | Constat | Sources | Traitement |
| :---: | :--- | :--- | :--- |
| 1 | C1 placé après 034, 037 et 035, alors que le script C1-A exige 14 lignes d'historique et refuse toute version hors des 34 fichiers | Version initiale (lots 1.1 à 1.3) ; ADR-076 (« puis le rapprochement C1 ») ; scripts C1 ; audit §3.2 (étape 4 avant l'étape 6) | Corrigé (§6.3) ; à confirmer (D-04) |
| 2 | `pg_restore --list` présenté comme contrôle de la sauvegarde | Version initiale (lot 0.1, mission 0) ; audit §3.2 | Corrigé : intégrité ≠ restauration (§5.5, §5.7) ; audit inchangé |
| 3 | Sauvegardes « sur D: » sans copie hors du disque | Version initiale ; audit §3.2 ; poste (C: et D: sur le même disque) | Corrigé (§5.6) |
| 4 | Second projet gratuit recommandé pour les essais | Version initiale §1.9 ; `test-environment-setup.md` §1 (deux projets pris, 2026-11-06) | Corrigé (§12) |
| 5 | « Jamais la production pendant le développement » contre branchement sur le projet unique | Guide mobile §5.8 (2026-11-20) ; ADR-076 (2026-11-24) | À arbitrer (D-06) ; note ajoutée au guide |
| 6 | `supabase migration repair` recommandé | `test-environment-setup.md` §6 ; contraire à l'ADR-076 et à l'audit | Interdit maintenu ; correction du document à autoriser (D-28) |
| 7 | Codes d'erreur `BUSINESS` et `UNEXPECTED` | Version initiale §1.4 ; `mobile/src/services/contracts/result.ts` | Corrigé (§3.4) |
| 8 | Action `createDemandAction` | Audit S-04 ; code (`createGeneralDemandAction`) | Corrigé ici ; audit inchangé |
| 9 | DELETE des demandes « revendeur auteur ou administrateur » | `security-rules.md` §3 ; migrations (aucune politique DELETE) | À vérifier au relevé ; document à corriger (D-28) |
| 10 | `image/svg+xml` admis dans `public-assets` | `security-rules.md` §4 (l. 91) ; 030 et constat [P] (JPEG, PNG, WebP) | Divergence X4 tranchée par l'ADR-076 pour le guide mobile ; `security-rules.md` non corrigé (D-28) |
| 11 | Retour par `radiza://` présenté sans distinction Expo Go / build | Version initiale §1.3 | Corrigé (§13) |
| 12 | MP-6 placée avant le mobile | Version initiale (phase 2) ; audit (« recommandé avant la publication ») | Aligné sur l'audit (lot 8.1) |
| 13 | Droits d'écriture de l'administrateur sur les campagnes | `security-rules.md` §8 ; absent de l'audit | Ajouté (§7.4, D-27) |
| 14 | Part de l'ADR-042 confiée à `updateSession` décrite comme active alors que le middleware n'a jamais tourné | ADR-042 ; constat du build du 2026-11-20 | Ajoutée aux tests de S-06 (§7.3) |
| 15 | Limite du service d'e-mail intégré non explicitée dans S-15 | `test-environment-setup.md` §8 | Explicitée (§7.3, §13.6, D-16) |
| 16 | W1 contient des lots Web encore en attente de validation | `development-status.md` ; ADR-066, ADR-068 à ADR-071, mission A5 | Décision ajoutée (D-08) |
| 17 | Ordre « MP-2 à MP-5 → socle mobile » (ADR-084) et « branchement après 034, 035 + Web et C1 » (ADR-076) | ADR-084 ; ADR-076 | Conciliés : première connexion à G2 ; chaque écriture attend sa MP (§4.2, §9.4) |
| 18 | `get_campaign_stock_summary` sans appel actif | Audit S-10 ; code | Précisé (§7.3) |
| 19 | Après 036 ou MP-3b, le retour au Web précédent n'est plus possible | Fichier 036 ; §8.3 | Explicité (§7.3, §8.3) |
| 20 | Recommandation de D-12 (comparaison à la date UTC) : elle accepte chaque jour, de minuit à 1 h (fuseau de Kinshasa) ou à 2 h (fuseau de Lubumbashi), une date déjà passée sur place | Révision du 2026-11-30 (§17) ; ADR-047 ; 032 | Corrigé : options et règle au §8.9 ; décision D-12 (b) |
| 21 | Contrôle « date non passée » présenté comme acquis, alors qu'il est facultatif ; « date non modifiable par le revendeur » confiée à la garde, alors que les politiques de la 030 refusent déjà toute écriture directe du revendeur | ADR-083 ; guide mobile §4.1 ; 030 (politiques de `demand_responses`) | Corrigé (§8.1, §8.9) ; décision D-12 (a) |
| 22 | MP-1 dépendait des lots mobiles 5.3 et 6.2 et venait après W2, ce qui empêchait d'inclure A1 dans W2 comme le permettaient le §9.2 et la mission 3-II | Révision du 2026-11-30 (§8.1, §9.2, §9.3, §19.5) | Corrigé : scénarios A et B (§9.5) ; dépendance mobile limitée au lot 7.1 ; n° 15 bis |
| 23 | La même limite de la date UTC touche les dates des campagnes et des destinations | ADR-047 (« dates en UTC partout », décision validée) ; 032 ; Web (`toISOString()`) | Signalé, hors MP-1 ; aucune modification proposée ; D-12 (f) |
| 24 | Périmètre de la restauration R1 imprécis (schémas, objets exclus ou simulés, protection et destruction de la copie) ; « déjà fait le 2026-11-06 », alors que seules les migrations y avaient été rejouées sur une base vierge | Révision du 2026-11-30 (§5.4, §5.7, §5.8) ; `test-environment-setup.md` §10 ; `changelog.md` (2026-11-06) | Corrigé (§5.4, §5.7, §5.8) ; D-02 complétée |
| 25 | Fin de l'option 1 seulement implicite (« avant la publication »), alors que la mise en service peut précéder la publication du mobile | Révision du 2026-11-30 (§12.3, §16.4) ; guide mobile §5.8 | Renforcé (§4.1, §12.3, §12.4, §16.1, §16.4, D-06) |

Les n° 20 à 25 proviennent de la mission complémentaire du 2026-11-30.

---

## 21. JOURNAL DU DOCUMENT
* **2026-11-29** — Création (ADR-084) : architecture cible, 9 phases et 34 lots, statut des lots M1 à M6.3, fonctionnalités reportées, estimation de 28 à 42 missions, décisions attendues, première mission.
* **2026-11-30** — Révision et consolidation, mission exclusivement documentaire : document restructuré (sections 0 à 21) ; corrections du §20 ; phases 0 à 8 réordonnées selon l'ordre réel des opérations ; portes G0 à G5 ; fiches MP-1 à MP-7 complètes ; tableau de séquencement ; comparaison des environnements ; plan de tests de l'authentification ; 28 décisions attendues ; 21 à 26 missions. Aucune opération sur le code source, Git, Supabase ni les déploiements ; audit non modifié.
* **2026-11-30 (mission complémentaire)** — Quatre corrections, sans autre réécriture : D-12 et MP-1 (nouveau §8.9 : constats, options Z1 à Z4, règle de la garde, tests de changement de jour pour les deux fuseaux de la RDC) ; périmètre, protection, conservation et destruction de la restauration R1 (§5.4, §5.7, §5.8, D-02) ; scénarios W2 et MP-1 (nouveau §9.5 ; §0.2, §4.2, §8.1, §9.2 à §9.4, §19.1, §19.5, §19.9, §19.11) ; limite de l'environnement unique (§4.1, §12.3, §12.4, §16.1, §16.4, D-06). Constats 20 à 25 ajoutés au §20. Aucune décision prise ; aucune opération sur le code, Git, Supabase ni les déploiements ; audit ADR-084 non modifié.
* **2026-12-03** — Suivi d'avancement, sans autre réécriture : état de la phase 0 ajouté au §19.2 (lot 0.1b fait ; lot 0.1c validé par le propriétaire ; critères 2 et 3 de R1 en attente du lot 0.2b et de B3 ; destruction de la copie reportée par sa décision) ; note de suivi en tête du §19.13. Aucune opération sur Supabase.
* **2026-12-03 (suite)** — Suivi d'avancement, sans autre réécriture : état de la phase 0 au §19.2 (lot 0.2b fait, relevé en lecture seule ; B3 fait et validé ; critères 2 et 3 de R1 validés, soit quatre critères sur cinq ; destruction de la copie toujours reportée ; 0.2c en préparation) ; seconde note de suivi en tête du §19.13. Aucune écriture sur Supabase.
* **2026-12-12** — D-21 rendue (ADR-094) : §10.5 et ligne D-21 du §17 mis à jour sur autorisation du propriétaire, sans autre réécriture. G2 est autorisée et préparée côté code, à l'état 2 sur 3 : sa validation attend la séance d'essai du propriétaire et l'analyse des journaux Supabase. Aucune opération sur Supabase.
