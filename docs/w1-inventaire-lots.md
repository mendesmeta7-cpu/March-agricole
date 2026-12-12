# W1 — Inventaire des lots du Web non publié et de leur validation

*Memory Bank — Plateforme Agricole V1 Expérimentale*
*Établi le 2026-12-11 à la demande du propriétaire, avant sa décision sur la publication. Sources : `docs/development-status.md`, `docs/decisions-log.md` (ADR-062 à ADR-091), `docs/pilotage-missions-A-B.md`, build et essai local de W1 (pilotage § 22.5). **Rien n'est publié**, aucune commande Git n'a été lancée.*

---

## 0. En bref

* **Définition** (ADR-091, D-08) : W1 = tout le Web local non publié.
* **D-08 rendue le 2026-12-10** : le contenu de W1 a été accepté **dans son ensemble**. Cette décision n'a pas validé un à un les lots que `development-status.md` marque encore « en attente de validation ». C'est l'objet du tableau du § 1.
* **Routes** : le build de W1 compte 53 routes. Le 2026-12-11, 52 répondent déjà sur le site en ligne (`march-agricole.vercel.app`, requêtes de visiteur). **Seule `/auth/confirm` est nouvelle** (404 en ligne). Le reste de W1 modifie des pages existantes.
* **Bilan** : 5 lots en attente de validation (§ 1), 5 éléments écrits sans validation individuelle et couverts par D-08 (§ 2), 14 lots déjà validés un à un (§ 3), 3 statuts documentaires périmés (§ 5).

## 1. Lots en attente de validation

| N° | Lot | Ce qui change sur le Web | Réf. | Vérifié | Non vérifié |
| :---: | :--- | :--- | :--- | :--- | :--- |
| 1 | UXUI-SOUS-LOT-P | Les 4 contrôles de téléversement photo (bannière, catégorie, logo de la société, photo du revendeur) s'ouvrent par un vrai bouton, atteignable au clavier (4 fichiers) | ADR-062 | Banc 126/126 sur vrai serveur et vrai Chrome (390 et 1 280 px) ; builds | Sélecteur réel sur appareil, envoi réel, lecteur d'écran |
| 2 | UXUI-LOT-6B, avec NAV-06 | Navigation, en-têtes, repères, cibles tactiles ; premier élément des listes dans le premier écran (75 fichiers modifiés, 9 créés) | ADR-063, ADR-066 | Banc 6B 959/959 de 320 à 1 280 px, sondes de 45 pages, rejeux des lots antérieurs | Essai sur téléphone réel |
| 3 | UXUI-LOT-7, avec les faux zéros | Profils Société et Revendeur en 4 sections communes, vocabulaire des rôles ; compteur en panne affiché « Indisponible », jamais 0 (6 fichiers) | ADR-064, ADR-066 | Banc 7 393/393, relevé 37/37 | Lecture par vous des profils réels |
| 4 | UXUI-FINITIONS | Pastilles de navigation sans faux zéro ; bouton Scanner dans la ligne du titre des Commandes Société ; bande « Scanner » au-dessus de la barre basse sous 640 px, un seul bouton exposé | ADR-068 à ADR-071 | Banc sur vrai serveur et vrai Chrome (282/282, 959/959, 393/393) | Essai sur téléphone réel (demandé par l'ADR-070) |
| 5 | MISSION-A5, côté Web | Demande sur production : pays réel de la société, sinon refus ; type de revendeur explicite à l'inscription et au profil ; pays et province sans présélection | ADR-083 (finalisation), BR-DEM-05, BR-RES-04, BR-GEO-04 | Tests unitaires du 2026-11-29 | Essai physique ; ne pas terminer l'onboarding d'un compte `unassigned` (rôle définitif) |

## 2. Éléments écrits sans validation individuelle, couverts par D-08

| N° | Élément | Ce qui change | Réf. | Vérifié | Reste |
| :---: | :--- | :--- | :--- | :--- | :--- |
| 6 | Notes internes privées (C2, côté Web) | Notes lues dans la table privée (`getCompanyProducts`) et enregistrées par `saveCompanyProductPrivateNote` ; une note vide supprime la note ; la colonne héritée n'est plus ni lue ni écrite | ADR-076, ADR-087 (D-05), ADR-090 | Tests `c2PrivateNotes` ; 035 appliquée et contrôlée (G1) | Recette Produits en ligne (procédure de la séance 3, § 4) |
| 7 | Adresse publique de la Société | Le profil n'affiche plus l'adresse du compte à la place de l'adresse publique | ADR-086 (décision 8) | Tests | Recette du profil ; ordre W1 → MP-2 → correction des données (pilotage § 15.2) |
| 8 | Route `/auth/confirm` | Vérification serveur des liens d'e-mail (inscription, changement d'adresse, récupération) | ADR-086, ADR-087 (D-16) | Essai local du 2026-12-11 : liens incomplets ou d'un autre type refusés, faux jetons refusés par Supabase, destination extérieure ignorée, `no-store` | Les modèles d'e-mail ne doivent pointer vers elle qu'après publication et recette (votre décision du 2026-12-03). L'essai réel de l'inscription créerait un compte : contradiction à arbitrer (pilotage § 20.3) |
| 9 | Actions des demandes (W2, partie demandes) | Fonctions MP-3a d'abord ; chemin direct si elles sont absentes (cas actuel) | Pilotage § 16.3 | Tests ; compatibilité avant et après MP-3a lue dans le code | Recette des demandes |
| 10 | Création de campagne (W2, partie campagnes) | Fonction MP-4 d'abord ; chemin direct si elle est absente (cas actuel) | Pilotage § 17 | Tests | Recette des campagnes |

## 3. Lots déjà validés un à un (dans W1, rien à décider)

| Lot | Validation |
| :--- | :--- |
| UXUI-LOT-4A, 2B | 2026-11-10 |
| UXUI-LOT-2D | 2026-11-12 |
| UXUI-LOT-2C, 5A, 6A-1 | 2026-11-14 |
| UXUI-LOT-6A-2 | 2026-11-15 |
| UXUI-LOT-3A | 2026-11-16 |
| UXUI-LOT-3B, 3C | 2026-11-17 |
| UXUI-LOT-5B | 2026-11-19 (la migration des dépôts, 034, est appliquée depuis le 2026-12-09) |
| Mission corrective M6, côté Web (A1 à A5, B1 à B5 ; campagnes B4 et B5, demandes A2 et A5) | Essayée sur le Web avec les comptes d'essai le 2026-11-29, fonctionnement confirmé ; A1 partielle (migration MP-1 non préparée, D-12) |
| UXUI-LOT-1, 2A | 2026-11-09, commités localement (`d51639f`, `7031bc7`) ; présence en ligne non vérifiée (ADR-065) |

## 4. Hors du site, mais dans les mêmes changements du dépôt

* `mobile/` : lots M1 à M6.3, mission A5 mobile, socle Supabase, `.env.example`. Exclu du build du Web (`tsconfig.json`).
* `supabase/` : 034, 035, 037 rangées dans `migrations/` ; 036, 038 à 044 et les retours arrière dans `pending/` ; tests SQL ; scripts C1 dans `operations/`.
* `tests/unit/` : 3 fichiers corrigés le 2026-12-11 pour l'état d'après la séance 2 (pilotage § 22.5).
* `docs/` : la documentation de référence.

## 5. Statuts documentaires périmés (à corriger après votre décision)

| Ligne de `development-status.md` | Indiqué | Constat du 2026-12-11 |
| :--- | :--- | :--- |
| LEGAL-PAGES | « En attente d'autorisation de commit » | `/privacy` et `/terms` répondent en ligne : publiées |
| AUTH-5 (AUTH-5.16) | « En attente d'autorisation de commit » | Publication probable, non vérifiable sans Git ni session |
| SÉCU-P0-2026-11-24 | « Rien n'est appliqué en production » | C1, 034, 037 et 035 appliquées (ADR-090) |
| Lignes 1 à 5 ci-dessus | « En attente de validation » | Inchangé tant que vous n'avez pas décidé |

## 6. Ce que cet inventaire ne peut pas établir

La **liste des fichiers** qui diffèrent de la version en ligne exige Git (dernier commit publié, fichiers modifiés), et l'agent n'en lance aucune commande, même en lecture. Pour l'obtenir, deux possibilités : vous lancez `git status` vous-même avant la publication, ou vous autorisez une commande Git en lecture seule, nommée à l'avance.

## 7. Décision attendue

Pour les lots 1 à 5, et si vous le souhaitez pour les éléments 6 à 10 :

| Option | Effet |
| :--- | :--- |
| **A (recommandée)** | Publier W1 comme D-08 l'a accepté, puis valider chaque lot pendant la recette en ligne, avec les points « Non vérifié » ou « Reste » ajoutés à la liste de recette |
| B | Valider dès maintenant, sur la base des vérifications faites |
| C | Retirer un lot de W1 avant publication. Ce n'est pas un simple retrait : les lots ne sont pas séparés par branche. Il faudrait défaire le code à la main, puis refaire les tests, le build et l'essai local |

**Décision rendue le 2026-12-11 : option A** (« Option A pour s-06 et les lots », ADR-092). W1 sera publiée comme D-08 l'a acceptée ; les lots 1 à 5 seront validés un à un pendant la recette en ligne, avec les points « Non vérifié » ou « Reste » ajoutés à la liste de recette. Aucun lot n'est retiré. Le même jour, les anomalies A-1 et A-2 de l'essai local ont été corrigées (`next.config.mjs`, `src/app/dashboard/reseller/page.tsx`) : elles s'ajoutent au contenu de W1.
