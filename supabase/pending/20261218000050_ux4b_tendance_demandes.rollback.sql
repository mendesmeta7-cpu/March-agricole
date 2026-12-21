-- ============================================================================
-- ⚠️  RETOUR ARRIÈRE NON APPLIQUÉ — AUTORISATION EXPLICITE REQUISE AVANT TOUTE EXÉCUTION
-- ============================================================================
-- Retour arrière de la 050 (lot UX 4B). Prérequis : aucun Web déployé n'appelle company_demand_trend.
-- ============================================================================

SET LOCAL lock_timeout = '5s';

DROP FUNCTION IF EXISTS public.company_demand_trend(uuid);
