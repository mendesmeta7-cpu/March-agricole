@AGENTS.md

# Radiza Mobile : identité et interface

Règles pour tout ce qui s'affiche dans `mobile/` (Expo, React Native). Elles complètent `AGENTS.md`, qui reste la référence du projet (ADR-110).

## Identité : ne jamais changer sans demande expresse

- Nom : Radiza. L'application d'essai s'appelle « Radiza Essai ».
- Couleur principale : `#2f563d` (`forest[700]`). Société en `forest`, Revendeur en `earth`, comme sur le Web (`tailwind.config.ts`).
- Logo et R-feuille : images existantes (`mobile/assets/brand`, `mobile/assets/variants`). Ne pas les redessiner.
- Police : celle du système.

## Le thème est la seule source des valeurs

- Toute couleur, taille de texte, arrondi, ombre, espacement ou durée vient de `@/theme` (`mobile/src/theme`).
- Interdit ailleurs : code `#…`, `rgb(…)`, `fontFamily`, ombre ou arrondi écrits à la main. `mobile/tests/theme.test.mjs` le vérifie.
- Il manque une valeur ? L'ajouter dans le thème, avec sa raison, puis l'utiliser.

## Composants à réutiliser (`@/components/ui`)

| Besoin | Composant |
| :--- | :--- |
| Écran de formulaire, titre, sections | `FormScreen`, `FormTitle`, `FormSection`, avec `useDirtyForm` |
| Date | `DateField` : calendrier et saisie guidée JJ/MM/AAAA. Le serveur reçoit toujours AAAA-MM-JJ |
| Quantité, prix | `NumberField` |
| Choix | `SelectField`, `SegmentedField`, `CheckboxField` |
| Liste | `DataList` avec `FilterBar` : filtres visibles, nombre de résultats, « Réinitialiser » |
| Page de détail | `DetailScreen` (Société), `DetailPage` (Revendeur), actions sensibles dans `DangerZone` |
| Action ordinaire réussie ou refusée | `showToast` |
| Action importante ou irréversible | `confirmAction` : ce qui se passe, la conséquence, un bouton qui nomme l'action. Jamais `Alert.alert` |
| Panneau du bas | `BottomSheet` ; échec d'un envoi dans `notice`, visible au-dessus des boutons |
| Quantité avec unité | `formatQuantityWithUnit`, `unitLabel` : jamais l'unité brute (« sac_50kg ») |
| Barre d'onglets | `useTabBarOptions` |
| Photo de profil ou logo | `Avatar` |
| Texte long | `ExpandableText`, `Collapsible` |

## Comportement attendu

- Chaque écran de données prévoit : chargement (même forme que le contenu), vide, erreur avec « Réessayer », hors connexion.
- Une erreur ne vide jamais un formulaire. Le libellé d'un champ reste visible.
- N'afficher que les actions permises par le rôle et le statut réels.
- Zone tactile : 48 dp au moins (`touchTarget`).
- Petit écran (320 dp de large) : un montant, une date ou une quantité ne se coupe jamais. Une valeur par ligne plutôt que trois colonnes.
- Animations : opacité et transformations seulement, `useReducedMotion` respecté, jamais bloquantes.
- Vibration : actions importantes, réussites et erreurs. Une par action, jamais dans un effet.
- Aucune donnée fictive hors de l'aperçu de démonstration (`src/preview`, développement seulement).
- Accueil du Revendeur : ni raccourcis, ni bloc « À suivre », ni pastille. Décision du porteur du projet (ADR-111).

## Notifications du téléphone

- Revendeur : la seule pastille est sur l'onglet « Commandes » (`src/orders`, `tabBadge`). Elle compte des changements lus sur le serveur, rien d'autre (ADR-111).
- Son : aucun n'est décidé. L'essai des trois sons (`src/domain/soundTrial.ts`) n'existe que dans l'APK Radiza Essai.
- `src/notifications/pushDevice.ts` est le seul fichier qui utilise `expo-notifications` : ce module ne se charge pas dans Expo Go.
- Texte de l'écran verrouillé : écrit dans `supabase/functions/push-notifications/core.ts`, sans montant, nom, produit ni quantité.
- Android fige le son et l'importance d'un canal : pour en changer, créer un nouveau canal (`PUSH_CHANNEL`).
- Installation, essai et arrêt : `docs/mobile-notifications-android.md`.

## Avant de rendre un travail sur `mobile/`

- `npm run typecheck` et `npm test`, depuis `mobile/`, avec l'environnement de `D:\radiza-mobile-env`.
- Une nouvelle écriture (table ou fonction) s'ouvre pour l'essai seulement, dans `src/services/supabase/writeGate.ts`. La production reste en lecture.
- Un module natif ajouté demande un nouvel APK : le signaler.
