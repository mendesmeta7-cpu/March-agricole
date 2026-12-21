# CONTEXTE GLOBAL DU PROJET (PROJECT_CONTEXT.md)
*Plateforme Numérique B2B de Mise en Relation et d’Intelligence du Marché Agricole*
*Statut du document : Version 1.0 — Cadrage V1 Expérimentale*
*Date : 2026-09-09*
*Mise à jour du périmètre : 2026-12-18 (ADR-106) — scanner QR de livraison et application mobile Expo intégrés à la V1 ; alertes par e-mail applicatives classées futures.*

---

## 1. VISION STRATÉGIQUE GLOBALE

Le secteur agricole en Afrique subsaharienne — et particulièrement en République Démocratique du Congo (RDC) — souffre d'un manque criant de structuration de l'information entre les zones de production rurale et les bassins de consommation urbains. Cette asymétrie d'information engendre :
* D'importantes pertes post-récolte pour les producteurs faute de débouchés planifiés ;
* Des pénuries et une volatilité brutale des prix pour les distributeurs et revendeurs dans les grands centres de consommation ;
* Une incapacité pour les entreprises agricoles d'anticiper la demande solvable des marchés cibles.

**L'objectif stratégique à long terme** de la plateforme est de bâtir une infrastructure numérique de référence permettant :
1. De répertorier et valoriser l'offre agricole réelle (exploitations, productions, lots récoltés) ;
2. De centraliser et analyser la demande émanant des revendeurs, grossistes et transformateurs ;
3. De planifier et sécuriser la distribution au moyen de campagnes commerciales ciblées par zone géographique ;
4. De fiabiliser les engagements commerciaux par la commande ferme et la traçabilité des réservations ;
5. De constituer un historique structuré de données de marché afin d'alimenter, à maturité, des outils statistiques, prédictifs et d'intelligence décisionnelle.

> **Référence documentaire** : Le document *"Cahier des charges plateforme agricole.docx"* constitue la boussole stratégique et la vision cible pluriannuelle.

---

## 2. OBJECTIF ET CADRAGE STRICT DE LA V1 EXPÉRIMENTALE

Bien que le cahier des charges décrive un écosystème complet (paiements intégrés, abonnements, quotas, QR codes, logistique multi-étapes, IA prédictive, mobile natif), **l'implémentation actuelle est STRICTEMENT circonscrite à une V1 expérimentale**.

> **Mise à jour du 2026-12-18 (ADR-106, décision du porteur du projet)** : deux éléments déjà construits et validés entrent dans le périmètre V1 — le **QR code de commande avec son scanner de confirmation de livraison** (migration 016, OBS-4, ADR-068 à ADR-071, lot mobile M4) et l'**application mobile Radiza** (Expo, React Native, TypeScript, ADR-067, lots M1 à M6). Les **alertes par e-mail applicatives** sont classées futures ; les e-mails d'authentification (confirmation, réinitialisation) restent dans la V1. Voir la matrice du § 9.

### La boucle de valeur V1
La V1 vise à valider empiriquement la première boucle transactionnelle et relationnelle complète de la filière :

```mermaid
graph TD
    A[Offre Agricole<br>Production déclarée] --> C[Campagne Commerciale<br>Prix, Quantité, Zones]
    B[Demande du Marché<br>Besoins des Revendeurs par Territoire] -->|Analyse Macro| C
    C --> D[Commande Ferme<br>Revendeur éligible par Zone]
    D --> E[Réservation Transactionnelle de Stock<br>Anti-surréservation]
```

### Bénéfices mesurables de la V1 :
1. **Pour l'entreprise agricole** :
   * Créer son compte et valoriser son profil d'entreprise ;
   * Configurer son catalogue de produits agricoles ;
   * Enregistrer ses productions avec visuels et caractéristiques réelles ;
   * Publier ses productions vers le marché ;
   * Observer la demande agrégée exprimée par les revendeurs (par pays / province), y compris dans des zones non encore desservies pour orienter sa stratégie ;
   * Lancer des campagnes commerciales ciblées (quantité commercialisable, prix unitaire, période, provinces desservies) ;
   * Recevoir les commandes fermes et suivre en temps réel le stock restant versus le stock réservé.
2. **Pour le revendeur** :
   * Créer son compte en déclarant avec précision son territoire d'opération (pays, province/région, ville) ;
   * Parcourir le flux (feed) des productions agricoles publiées et consulter les fiches détaillées ;
   * Découvrir les entreprises agricoles via leur profil public vérifiable ;
   * Exprimer ses besoins prévisionnels (demandes de produits et volumes par zone) ;
   * Découvrir les campagnes commerciales ouvertes ;
   * Passer commande si son territoire fait partie des zones desservies par la campagne ;
   * Suivre l'état d'avancement de ses commandes.

---

## 3. LES ACTEURS DU SYSTÈME V1

| Acteur | Rôle et Responsabilités V1 | Accès applicatif |
| :--- | :--- | :--- |
| **Entreprise Agricole (`company`)** | Structure productrice (ferme, coopérative, agro-industrie). Déclare ses produits, ses productions, consulte la demande globale, publie des campagnes, valide et prépare les commandes. | `/dashboard/company` |
| **Revendeur (`reseller`)** | Acheteur professionnel (grossiste, demi-grossiste, détaillant, transformateur). Exprime des demandes, consulte le feed d'offres, passe commande sur les campagnes éligibles. | `/dashboard/reseller` |
| **Administrateur (`admin`)** | Modérateur et garant du bon fonctionnement de la plateforme. Supervision des entreprises, revendeurs, produits, productions, campagnes et commandes (supervision simple V1). | `/dashboard/admin` |

---

## 4. LES 5 CONCEPTS MÉTIER FONDAMENTAUX (NE PAS CONFONDRE)

La plateforme repose sur 5 piliers conceptuels strictement distincts dans les modèles de données et la logique applicative :

### 1. Demande du Revendeur (`Demand`)
* **Définition** : Expression d'un besoin prévisionnel d'approvisionnement formulé par un revendeur sur un produit, un volume et un territoire donnés (ex. : *100 tonnes de Maïs blanc au Kasaï pour le mois prochain*).
* **Propriétés** :
  - N'est **pas** une commande ;
  - Ne réserve **aucun** stock ;
  - Ne crée **aucun** engagement financier ou juridique immédiat ;
  - Permet aux producteurs et à la plateforme de cartographier la demande solvable et les tensions de marché.

### 2. Production (`Production`)
* **Définition** : Déclaration agronomique par une entreprise d'une culture en cours ou récoltée (ex. : *Parcelle Nord, Maïs variété X, récolte estimée à 500 tonnes en novembre*).
* **Propriétés** :
  - Liée à une entreprise et un produit du catalogue ;
  - Comprend descriptif, photo principale, volume attendu, période et localisation de culture ;
  - N'est **pas** automatiquement une offre commerciale ;
  - Une production peut exister sans être mise en vente immédiate.

### 3. Campagne Commerciale (`Campaign`)
* **Définition** : Offre de mise en marché active formulée par une entreprise agricole sur la base d'une production existante.
* **Propriétés** :
  - Définit un volume commercialisable dédié (qui ne peut dépasser le stock de la production) ;
  - Fixe un prix unitaire ferme, une devise (ex. : USD) et une période de disponibilité ;
  - **Spécifie explicitement les zones géographiques desservies** (liste des pays et provinces/régions éligibles à la livraison) ainsi que les destinations par ville avec dates limites (`campaign_destinations`) ;
  - Possède des statuts stricts : `brouillon`, `active` (ouverte aux commandes), `suspendue`, `terminée` (`completed`), `annulée` ;
  - **Règle fondamentale multi-destinations (Étape 4)** : Une campagne reste active tant qu'au moins une destination reste active (`order_deadline_date >= aujourd'hui` ou non bornée). Elle bascule automatiquement à terminée dès que TOUTES ses destinations sont expirées ou que sa date de fin globale `end_date` est atteinte. Société et Revendeur partagent rigoureusement la même vérité métier (`campaignStatus.ts`).

### 4. Commande (`Order`)
* **Définition** : Engagement commercial formel et ferme passé par un revendeur sur une campagne active dont la zone géographique couvre sa localisation.
* **Propriétés** :
  - Porte sur une quantité précise à un prix unitaire figé au moment de la passation ;
  - Génère immédiatement une réservation de stock sur la campagne ;
  - Dispose d'un cycle de vie propre : `en attente`, `confirmée`, `en préparation`, `prête`, `livrée`, `annulée`.

### 5. Stock / Quantité Réservée (`Stock Reservation`)
* **Définition** : Mécanisme comptable et transactionnel garantissant la cohérence des disponibilités.
* **Propriétés** :
  $$\text{Quantité Restante (Disponible)} = \text{Quantité Commercialisable} - \sum \text{Quantités Réservées des Commandes Valides}$$
  - Toute nouvelle commande tente de réserver une quote-part du stock commercialisable ;
  - Si $\text{Quantité Restante} < \text{Quantité Commandée}$, la commande est systématiquement rejetée côté serveur ;
  - Doit être traitée de manière atomique (isolation transactionnelle PostgreSQL) pour prévenir la double réservation simultanée (race conditions).

### 6. Proposition Commerciale (`DemandResponse`) et Mécanisme Financier (Prompt 2)
* **Définition** : Offre personnalisée ferme soumise par une société agricole en réponse directe à une demande exprimée par un revendeur.
* **Propriétés & Règles Financières** :
  - Adossée obligatoirement à une production réelle de l'exploitation productrice ;
  - Fixe une quantité proposée et un prix unitaire par unité réelle de vente (`CDF/tonne`, `CDF/caisse`, `USD/tonne`, `USD/kg`) ;
  - Calcul contractuel : $\text{Montant total} = \text{Quantité} \times \text{Prix unitaire}$ ;
  - Devises autorisées : `CDF` et `USD` strictement séparées (aucun mélange ni taux de change arbitraire) ;
  - Conversion en commande : l'acceptation par le revendeur crée une commande ferme avec réservation atomique de stock sur la production en conservant intégralement les valeurs contractuelles (quantité, unité, prix, devise).

### 7. Statistiques Financières du Dashboard Société (Prompt 4)
* **Trois notions strictement distinctes** :
  - **Valeur des commandes** : engagements fermes passés sur la période sélectionnée selon leur date de création (`created_at`). Exclut les commandes annulées.
  - **Ventes livrées** : commandes officiellement réceptionnées et confirmées (`status = 'delivered'`) sur la période selon leur date de livraison (`delivered_at`).
  - **Paiements encaissés** : aucun paiement en ligne n'existant en V1, aucun indicateur d'encaissement n'est simulé.
* **Séparation étanche CDF / USD** : affichage parallèle des totaux en Franc Congolais et Dollar US sans conversion.
* **Filtres temporels réactifs** : Aujourd'hui, Cette semaine, Ce mois, Historique complet, Période personnalisée.
* **Zéro donnée fictive** : affichage transparent de 0 CDF / 0 USD si aucune transaction n'existe sur la période.
* **Garantie d'exhaustivité technique (Prompt 4.2)** : pagination serveur successive par blocs de 1 000 enregistrements (`.range(from, to)`) avec double tri déterministe pour contourner le plafond `max_rows` de PostgREST et garantir un calcul mathématique exact même pour des dizaines de milliers de commandes. En cas d'erreur de communication, affichage explicite d'une alerte bloquant les faux zéros.

---

## 5. LOGIQUE TERRITORIALE ET GÉOGRAPHIQUE V1

La territorialité est le moteur central du ciblage de la plateforme :

### A. Localisation du revendeur
Lors de son inscription, le revendeur doit obligatoirement renseigner :
* **Pays** (ex. : République Démocratique du Congo) ;
* **Province / Région** (ex. : Kinshasa, Kasaï, Kwilu, Kongo-Central) ;
* **Ville** (ex. : Tshikapa, Kananga, Matadi, etc.).

### B. Règle d'éligibilité à la commande
* Une campagne commerciale déclare une liste fermée de territoires desservis (ex. : `[Kinshasa, Kongo-Central]`).
* Le revendeur situé au `Kasaï` voit que la campagne existe mais **ne peut pas commander** : le système affiche clairement l'inadéquation géographique.
* Le revendeur peut en revanche exprimer une **Demande** pour son territoire afin de signaler son intérêt aux producteurs.

### C. Décloisonnement de l'analyse de la demande
* L'entreprise agricole a accès à la **vue agrégée de l'ensemble des demandes du marché** par province, y compris pour les provinces qu'elle ne livre pas encore.
* *Cas concret* : Une entreprise basée à Bandundu dessert actuellement Kinshasa et Kwilu. En consultant l'analyse des demandes, elle constate un volume de 1 500 tonnes de maïs demandées au Kasaï. Cette vision macro lui permet de calibrer ses futures campagnes ou d'organiser un relais logistique vers cette région.

---

## 6. PARCOURS UTILISATEURS DÉTAILLÉS V1

### 6.1 Parcours Entreprise Agricole
```text
1. Inscription & création du compte (email/password via Supabase Auth avec emailRedirectTo sécurisé vers /auth/callback)
   ↓
2. Confirmation d'e-mail (échange de code PKCE vers l'URL publique de l'application) & création du profil
   ↓
3. Connexion & accès au Dashboard Entreprise (/dashboard/company)
   ↓
4. Configuration des produits agricoles traités par l'entreprise
   ↓
5. Déclaration d'une production (caractéristiques, volume prévu, photos, dates)
   ↓
6. Publication de la fiche de production vers le feed public
   ↓
7. Consultation des demandes du marché & analyse territoriale par province
   ↓
8. Création d'une campagne commerciale (association à une production, quantité allouée, prix, dates, zones desservies)
   ↓
9. Ouverture de la campagne aux commandes
   ↓
10. Réception et gestion des commandes passées par les revendeurs éligibles
   ↓
11. Suivi des stocks réservés et validation des étapes de traitement
```

### 6.2 Parcours Revendeur
```text
1. Inscription & création du compte
   ↓
2. Déclaration du territoire d'activité (Pays, Province/Région, Ville) & profil
   ↓
3. Connexion & accès au Dashboard Revendeur (/dashboard/reseller)
   ↓
4. Consultation du feed des productions publiées par les entreprises
   ↓
5. Consultation détaillée d'une production & exploration du profil public de l'entreprise
   ↓
6. Expression d'une demande de produit (quantité, zone, période souhaitée)
   ↓
7. Découverte des campagnes commerciales actives
   ↓
8. Contrôle automatique d'éligibilité géographique :
   - Si zone couverte : Possibilité de passer commande ferme avec réservation
   - Si zone non couverte : Notification d'inadéquation & suggestion de formuler une demande
   ↓
9. Confirmation de la commande et suivi de son statut dans l'espace personnel
```

---

## 7. ESPACES APPLICATIFS V1

L'application web est découpée en trois espaces protégés et hermétiques :

* `/dashboard/company` : Réservé aux membres d'entreprises agricoles (gestion profil, produits, productions, campagnes, commandes reçues, analyse de marché).
* `/dashboard/reseller` : Réservé aux acheteurs professionnels (feed d'offres, consultation fiches publiques, demandes déposées, commandes émises).
* `/dashboard/admin` : Supervision opérationnelle minimale (listes et modération des entreprises, revendeurs, produits, productions, campagnes, commandes).

---

## 8. STACK TECHNIQUE V1

| Composant | Technologie retenue | Rôle et Justification |
| :--- | :--- | :--- |
| **Framework Web** | **Next.js 14+ (App Router)** | Architecture moderne React, Server Components, API routes légères, rendu optimisé. |
| **Langage** | **TypeScript** | Typage strict de bout en bout garantissant l'intégrité des données et des contrats d'interface. |
| **Styling & UI** | **Tailwind CSS + Vanilla CSS** | Conception responsive Mobile-First, design épuré, mode clair prioritaire (B2B), micro-interactions subtiles. Feed revendeur avec grille marketplace compacte (2→3→4 colonnes selon breakpoint), images `aspect-ratio` responsive, animations légères avec `motion-safe:` pour respect `prefers-reduced-motion`. |
| **Backend & BaaS** | **Supabase** | Authentification JWT, base PostgreSQL managée, Storage S3-compatible pour les médias. |
| **Base de Données** | **PostgreSQL** | Moteur relationnel robuste, transactions ACID pour les réservations, contraintes CHECK et triggers. |
| **Sécurité** | **Row Level Security (RLS)** | Cloisonnement strict des données au niveau des lignes de table SQL. |

---

## 9. MATRICE DE CADRAGE : PÉRIMÈTRE V1 VS FONCTIONNALITÉS FUTURES

Pour garantir le respect des délais et la solidité de la V1, les fonctionnalités du cahier des charges sont classifiées sans ambiguïté :

| Fonctionnalité / Module | Statut V1 | Statut Futur / Reporté | Commentaire / Justification |
| :--- | :---: | :---: | :--- |
| **Inscription & Profils Entreprise / Revendeur** | ✅ INCLUS | - | Fondations indispensables des acteurs. |
| **Configuration Produits & Productions** | ✅ INCLUS | - | Structuration de l'offre agricole réelle. |
| **Expression & Agrégation des Demandes** | ✅ INCLUS | - | Mesure de la demande par territoire. |
| **Campagnes Commerciales avec Zones Desservies** | ✅ INCLUS | - | Offre commerciale géographiquement ciblée. |
| **Commandes & Réservation Transactionnelle** | ✅ INCLUS | - | Validation de la transaction ferme anti-surréservation. |
| **Feed Revendeur & Profils Publics** | ✅ INCLUS | - | Découverte et transparence du marché. |
| **Administration / Modération de base** | ✅ INCLUS | - | Supervision essentielle des enregistrements. |
| **Paiement pawaPay / Mobile Money des abonnements** | ❌ REPORTÉ | 🔮 FUTUR | Le modèle d'essai gratuit de lancement dispense du paiement immédiat. |
| **Système complet d'abonnement payant & facturation** | ❌ REPORTÉ | 🔮 FUTUR | Phase pilote ouverte pour générer l'adoption. |
| **Quotas bloquants d'utilisation** | ❌ REPORTÉ | 🔮 FUTUR | Non requis pour valider les premières boucles réelles. |
| **QR code de commande et scanner de confirmation de livraison** | ✅ INCLUS | - | Intégré à la V1 le 2026-12-18 (ADR-106) : déjà construit et validé (migration 016, OBS-4, scanner Web ADR-068 à ADR-071, lot mobile M4). La mise à jour manuelle des statuts reste disponible. |
| **Logistique avancée & livraisons partielles multi-étapes** | ❌ REPORTÉ | 🔮 FUTUR | V1 gère la commande avec statut de livraison global. |
| **Algorithmes de notation et scores de fiabilité (0-100)** | ❌ REPORTÉ | 🔮 FUTUR | Nécessite un volume préalable d'historique transactionnel réel. |
| **IA prédictive de la demande & recommandations ML** | ❌ REPORTÉ | 🔮 FUTUR | Cahier des charges exige 6 à 24 mois de données historiques réelles. |
| **Géospatial PostGIS complexe (polygones, isochrones)** | ❌ REPORTÉ | 🔮 FUTUR | Le filtrage relationnel hiérarchique (Pays > Province > Ville) suffit en V1. |
| **Notifications multicanales externes (WhatsApp Cloud API)** | ❌ REPORTÉ | 🔮 FUTUR | En V1 : centre de notifications applicatif seulement. |
| **Alertes par e-mail applicatives (nouvelle commande, proposition, etc.)** | ❌ REPORTÉ | 🔮 FUTUR | Classées futures le 2026-12-18 (ADR-106). Les e-mails d'authentification (confirmation, réinitialisation) restent dans la V1. |
| **Application mobile Radiza (Expo, React Native, TypeScript)** | ✅ INCLUS | - | Intégrée à la V1 le 2026-12-18 (ADR-106) ; remplace l'orientation Flutter (FUT-10, ADR-067). Espaces Société et Revendeur, lots M1 à M6. |
| **Application mobile Flutter** | ❌ ABANDONNÉ | - | Remplacée par l'application Expo (ADR-067). |

---

## 10. IDENTITÉ VISUELLE — BRANDING RADIZA

**Nom officiel de la plateforme : RADIZA**

Mis à jour le : 2026-10-04

### Assets visuels
| Asset | Fichier | Dimensions | Usage |
|:--|:--|:--|:--|
| Logo horizontal | `public/brand/radiza-horizontal.svg` | viewBox 995×320 (ratio ~3.11:1) | Headers desktop/tablette, sidebars, pages publiques |
| Logo compact | `public/brand/radiza-compact.svg` | viewBox 1024×1024 (ratio 1:1) | Mobile, drawers, espaces réduits |

### Composant centralisé
- **Fichier** : `src/components/ui/BrandLogo.tsx`
- **Props** : `variant` (`"horizontal"` | `"compact"`), `height` (px), `className`, `priority`
- **Usage** : `<BrandLogo variant="horizontal" />` ou `<BrandLogo variant="compact" height={32} />`

### Règles d'utilisation
- Logo horizontal sur tablette et desktop (h ≈ 32–42 px selon le contexte)
- Logo compact sur mobile strict (ex : StickyHeader landing < sm)
- Ne jamais forcer une largeur fixe — toujours laisser `width: auto`
- Ne jamais modifier les couleurs, proportions ou ratio du logo fourni
