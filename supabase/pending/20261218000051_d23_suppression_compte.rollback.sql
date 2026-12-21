-- ============================================================================
-- ⚠️  RETOUR ARRIÈRE NON APPLIQUÉ — AUTORISATION EXPLICITE REQUISE AVANT TOUTE EXÉCUTION
-- ============================================================================
-- Retour arrière de la 051 (D-23). Préparé le 2026-12-18.
-- Retire les trois fonctions et la table des demandes. Une anonymisation déjà faite n'est PAS annulée
-- (données effacées) ; les traces restent dans audit_logs. Prérequis : aucun Web déployé n'appelle
-- ces fonctions ; s'il existe des demandes, leur perte est une décision du propriétaire.
-- ============================================================================

SET LOCAL lock_timeout = '5s';

DO $pre$
BEGIN
    IF to_regclass('public.account_deletion_requests') IS NOT NULL
       AND EXISTS (SELECT 1 FROM public.account_deletion_requests) THEN
        RAISE EXCEPTION 'Retour arrière 051 arrêté : des demandes de suppression existent (décision du propriétaire requise).';
    END IF;
END $pre$;

DROP FUNCTION IF EXISTS public.process_account_deletion(uuid, text, text);
DROP FUNCTION IF EXISTS public.cancel_account_deletion_request();
DROP FUNCTION IF EXISTS public.request_account_deletion(text);
DROP TABLE IF EXISTS public.account_deletion_requests;
