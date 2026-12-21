-- ============================================================================
-- ⚠️  RETOUR ARRIÈRE NON APPLIQUÉ — AUTORISATION EXPLICITE REQUISE AVANT TOUTE EXÉCUTION
-- ============================================================================
-- Retour arrière de la 049 : rétablit la valeur par défaut d'origine (migration 002).
-- ============================================================================

SET LOCAL lock_timeout = '5s';

ALTER TABLE public.resellers ALTER COLUMN reseller_type SET DEFAULT 'wholesaler';
