-- ============================================================================
-- ⚠️  RETOUR ARRIÈRE DE LA MIGRATION 035 — NE PAS EXÉCUTER SANS AUTORISATION EXPLICITE
-- ============================================================================
-- À n'utiliser qu'en cas de panne bloquante causée par la 035, et seulement si la migration
-- 036 (suppression de la colonne héritée) n'a PAS été appliquée.
--
-- ATTENTION : ce retour arrière RÉTABLIT LA FUITE. Les notes privées sont recopiées dans
-- company_products.notes, de nouveau lisible par tout visiteur (produits actifs) et par les
-- autres sociétés. Sans cette recopie, les notes écrites depuis la 035 seraient perdues.
-- Avant d'exécuter : sauvegarder la table privée (SELECT * FROM public.company_product_private_notes).
--
-- Exécuter d'un seul bloc (une seule transaction).
-- ============================================================================

SET LOCAL lock_timeout = '5s';

DROP TRIGGER IF EXISTS trg_company_products_divert_legacy_notes ON public.company_products;
DROP FUNCTION IF EXISTS public.divert_company_product_legacy_notes();
ALTER TABLE public.company_products DROP CONSTRAINT IF EXISTS company_products_notes_legacy_empty;

-- Recopie des notes privées dans la colonne héritée (updated_at des produits conservé).
ALTER TABLE public.company_products DISABLE TRIGGER trg_company_products_updated_at;
UPDATE public.company_products cp
SET notes = p.notes
FROM public.company_product_private_notes p
WHERE p.company_product_id = cp.id;
ALTER TABLE public.company_products ENABLE TRIGGER trg_company_products_updated_at;

DROP TABLE public.company_product_private_notes;
ALTER TABLE public.company_products DROP CONSTRAINT IF EXISTS company_products_id_company_id_key;
COMMENT ON COLUMN public.company_products.notes IS NULL;
