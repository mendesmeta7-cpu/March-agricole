-- ============================================================================
-- ⚠️  RETOUR ARRIÈRE NON APPLIQUÉ — AUTORISATION EXPLICITE REQUISE AVANT TOUTE EXÉCUTION
-- ============================================================================
-- Retour arrière de la 055 (notifications sur le téléphone). Préparé le 2026-12-27.
--
-- AVANT D'EN ARRIVER LÀ : retirer du coffre les secrets « radiza_push_url » et « radiza_push_secret »
-- coupe déjà tous les envois, sans toucher au schéma.
--
-- EFFET : déclencheur, fonctions, tâche programmée et deux tables techniques retirés. Les jetons des
-- téléphones sont perdus : chaque application les enregistre de nouveau à son ouverture si la 055 est
-- réappliquée. Les notifications elles-mêmes ne changent pas. L'application mobile supporte l'absence de
-- ces fonctions (la page des notifications continue de fonctionner).
-- L'extension pg_net n'est PAS retirée (un autre usage peut en dépendre). Si elle ne sert qu'à la 055 :
--     DROP EXTENSION pg_net;
-- ============================================================================

SET LOCAL lock_timeout = '5s';

DROP TRIGGER trg_push_on_notifications_created ON public.notifications;

DO $cron$
BEGIN
    IF EXISTS (SELECT 1 FROM cron.job WHERE jobname = 'radiza_push_receipts') THEN
        PERFORM cron.unschedule('radiza_push_receipts');
    END IF;
END $cron$;

DROP FUNCTION public.request_push_receipts();
DROP FUNCTION public.push_on_notifications_created();
DROP FUNCTION public.call_push_function(jsonb);
DROP FUNCTION public.pending_push_receipts();
DROP FUNCTION public.record_push_results(jsonb);
DROP FUNCTION public.claim_push_deliveries(uuid[]);
DROP FUNCTION public.unregister_push_device(text);
DROP FUNCTION public.register_push_device(text, text, text);

DROP TABLE public.push_deliveries;
DROP TABLE public.push_devices;
