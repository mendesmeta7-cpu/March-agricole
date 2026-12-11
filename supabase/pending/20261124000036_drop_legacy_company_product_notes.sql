-- ============================================================================
-- ⚠️  MIGRATION NON APPLIQUÉE — AUTORISATION EXPLICITE REQUISE AVANT TOUTE EXÉCUTION
-- ============================================================================
-- 036 — Suppression de la colonne héritée company_products.notes (chantier C2, ADR-076)
-- Préparée le 2026-11-24. Deuxième et dernière étape après la 035.
--
-- PRÉREQUIS (tous obligatoires, dans cet ordre)
--   1. La migration 035 est appliquée et vérifiée.
--   2. La version Web qui lit et écrit les notes dans company_product_private_notes, et ne
--      sélectionne plus company_products.notes, est DÉPLOYÉE et vérifiée en production.
--      Appliquée avant ce déploiement, cette migration casserait la page Produits, les pages
--      Productions et l'ajout ou la modification d'un produit de la version déployée
--      (colonne inexistante, erreur 42703).
--   3. Aucune autre lecture de company_products.notes (application mobile comprise).
--
-- EFFET : retire le déclencheur de détournement, sa fonction, la contrainte de vacuité et la
-- colonne. La colonne est toujours vide depuis la 035 : aucune donnée n'est perdue.
-- Retour arrière : ALTER TABLE public.company_products ADD COLUMN notes text; puis rejouer
-- les §4 et §5 de la 035 (déclencheur et contrainte).
-- ============================================================================

SET LOCAL lock_timeout = '5s';

DO $pre$
BEGIN
    IF to_regclass('public.company_product_private_notes') IS NULL THEN
        RAISE EXCEPTION '036 : la migration 035 n''est pas appliquée.';
    END IF;
    IF EXISTS (SELECT 1 FROM public.company_products WHERE notes IS NOT NULL) THEN
        RAISE EXCEPTION '036 : la colonne héritée contient du texte, transfert à refaire.';
    END IF;
END
$pre$;

DROP TRIGGER trg_company_products_divert_legacy_notes ON public.company_products;
DROP FUNCTION public.divert_company_product_legacy_notes();
ALTER TABLE public.company_products DROP CONSTRAINT company_products_notes_legacy_empty;
ALTER TABLE public.company_products DROP COLUMN notes;
