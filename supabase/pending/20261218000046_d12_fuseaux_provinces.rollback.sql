-- ============================================================================
-- ⚠️  RETOUR ARRIÈRE NON APPLIQUÉ — AUTORISATION EXPLICITE REQUISE AVANT TOUTE EXÉCUTION
-- ============================================================================
-- Retour arrière de la 046 (fuseaux des provinces). Préparé le 2026-12-18.
-- Effet : les 26 fuseaux repassent à NULL. Tant que la 045 reste appliquée, une date de livraison
-- estimée ne peut alors plus être saisie (message « fuseau non renseigné ») ; la proposition reste
-- possible sans date, et company_local_today renvoie NULL.
-- ============================================================================

SET LOCAL lock_timeout = '5s';

UPDATE public.provinces SET timezone = NULL WHERE timezone IS NOT NULL;
