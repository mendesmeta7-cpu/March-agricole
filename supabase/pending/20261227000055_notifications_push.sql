-- ============================================================================
-- ⚠️  MIGRATION NON APPLIQUÉE — AUTORISATION EXPLICITE REQUISE AVANT TOUTE EXÉCUTION
-- ============================================================================
-- 055 — Notifications sur le téléphone (Android).
-- Préparée le 2026-12-27 (chantier mobile, ADR-110), sur la demande du propriétaire du même jour :
-- « Je souhaite que les notifications déjà créées par Radiza puissent également apparaître dans la barre
-- d'état Android et sur l'écran du téléphone, même lorsque l'application est en arrière-plan ou fermée. »
-- Rangée dans supabase/pending/ : ni `supabase db push` ni `supabase migration up` ne la lisent.
--
-- POURQUOI UNE MIGRATION
--   Un téléphone ne peut être prévenu que par un serveur qui connaît son adresse d'envoi (jeton Expo) et
--   qui apprend la création d'une notification. Aucune de ces deux informations n'existe dans la base.
--
-- PRINCIPE
--   notifications (inchangée) → déclencheur → appel asynchrone (pg_net) → fonction Edge
--   « push-notifications » → service d'envoi d'Expo → Google → téléphone.
--   La page des notifications reste la source de vérité : un envoi perdu n'enlève rien.
--
-- AUCUN ÉVÉNEMENT NOUVEAU : seules les notifications que Radiza crée déjà sont annoncées.
-- AUCUNE DONNÉE EXISTANTE MODIFIÉE : deux tables techniques nouvelles, un déclencheur en plus.
--
-- OBJETS
--   1. Extension pg_net (schéma extensions) : appels HTTPS asynchrones, envoyés après la validation de la
--      transaction. Elle crée son propre schéma « net ».
--   2. push_devices : un téléphone par ligne (jeton d'envoi unique, compte, session, canal Android).
--      push_deliveries : un envoi par notification et par téléphone (unicité = jamais deux fois).
--      RLS activée SANS politique et droits retirés à tous : accès par les fonctions ci-dessous seulement.
--   3. register_push_device / unregister_push_device — compte connecté : son propre téléphone seulement.
--      Le téléphone est lié à la SESSION qui l'enregistre.
--   4. claim_push_deliveries / record_push_results / pending_push_receipts — service_role seulement
--      (fonction Edge).
--   5. push_on_notifications_created (déclencheur après insertion, par instruction) : transmet les seuls
--      IDENTIFIANTS des notifications dont le destinataire a un téléphone. Une panne d'envoi ne bloque et
--      n'annule JAMAIS une opération commerciale (toute erreur devient un avertissement).
--   6. Tâche « radiza_push_receipts » (toutes les 30 minutes) : accusés d'Expo, jetons périmés supprimés,
--      téléphones sans session supprimés, envois de plus de 30 jours effacés.
--
-- SÉCURITÉ DES DESTINATAIRES
--   * Le destinataire est lu dans notifications.user_id par le serveur ; l'appelant ne le choisit jamais.
--   * Un téléphone n'est servi que si la session qui l'a enregistré est encore ouverte : déconnexion,
--     « fermer toutes les sessions », changement de mot de passe et suppression de compte (D-23) coupent
--     l'envoi, même si le téléphone n'a pas pu prévenir le serveur.
--   * Un téléphone qui change de compte change de propriétaire : l'ancien compte ne l'atteint plus.
--   * Seules les notifications non lues de moins d'une heure partent : un rejeu n'envoie rien.
--
-- INTERRUPTEUR : sans les deux secrets « radiza_push_url » et « radiza_push_secret » dans le coffre
-- (Vault), le déclencheur ne fait rien. Ils se saisissent à part, jamais dans Git
-- (docs/mobile-notifications-android.md). Les retirer coupe tous les envois.
--
-- RETOUR ARRIÈRE : 20261227000055_notifications_push.rollback.sql.
-- ESSAI : supabase/tests/notifications_push_055_test.sql (base locale seulement).
-- ============================================================================

SET LOCAL lock_timeout = '5s';

-- 1. Extension réseau ---------------------------------------------------------------------
-- Création seulement si elle est absente. Une base locale sans pg_net accepte la migration : aucun
-- appel ne part alors (le déclencheur se contente d'un avertissement).
DO $ext$
BEGIN
    IF EXISTS (SELECT 1 FROM pg_catalog.pg_extension WHERE extname = 'pg_net') THEN
        RAISE NOTICE '055 : pg_net déjà active, aucune modification.';
    ELSIF EXISTS (SELECT 1 FROM pg_catalog.pg_available_extensions WHERE name = 'pg_net') THEN
        CREATE EXTENSION pg_net WITH SCHEMA extensions;
    ELSE
        RAISE NOTICE '055 : pg_net indisponible (base locale), aucun envoi ne partira.';
    END IF;
END $ext$;

-- 2. Téléphones et envois --------------------------------------------------------------------
CREATE TABLE public.push_devices (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    session_id UUID NOT NULL,
    expo_token TEXT NOT NULL,
    platform TEXT NOT NULL,
    channel_id TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    last_seen_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    CONSTRAINT uq_push_devices_token UNIQUE (expo_token),
    CONSTRAINT chk_push_devices_token CHECK (expo_token ~ '^Expo(nent)?PushToken\[[A-Za-z0-9_-]{8,200}\]$'),
    CONSTRAINT chk_push_devices_platform CHECK (platform IN ('android', 'ios')),
    CONSTRAINT chk_push_devices_channel CHECK (channel_id ~ '^[a-z0-9-]{1,40}$')
);
CREATE INDEX idx_push_devices_user_id ON public.push_devices(user_id);

CREATE TABLE public.push_deliveries (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    notification_id UUID NOT NULL REFERENCES public.notifications(id) ON DELETE CASCADE,
    device_id UUID NOT NULL REFERENCES public.push_devices(id) ON DELETE CASCADE,
    status TEXT NOT NULL DEFAULT 'claimed',
    ticket_id TEXT NULL,
    error_code TEXT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    CONSTRAINT uq_push_deliveries_once UNIQUE (notification_id, device_id),
    CONSTRAINT chk_push_deliveries_status CHECK (status IN ('claimed', 'sent', 'accepted', 'failed'))
);
CREATE INDEX idx_push_deliveries_device_id ON public.push_deliveries(device_id);
CREATE INDEX idx_push_deliveries_sent ON public.push_deliveries(updated_at) WHERE status = 'sent';

ALTER TABLE public.push_devices ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.push_deliveries ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.push_devices, public.push_deliveries FROM PUBLIC, anon, authenticated, service_role;

COMMENT ON TABLE public.push_devices IS
    '055 : téléphones à prévenir. Jeton d''envoi Expo lié au compte et à la session qui l''a enregistré. Aucun accès direct : fonctions register/unregister_push_device et claim_push_deliveries.';
COMMENT ON COLUMN public.push_devices.session_id IS
    '055 : session Auth (auth.sessions) qui a enregistré le téléphone. Session fermée = plus aucun envoi.';
COMMENT ON COLUMN public.push_devices.channel_id IS
    '055 : canal Android créé par l''application installée. Le son d''un canal ne change plus après sa création : un nouveau son = un nouveau canal.';
COMMENT ON TABLE public.push_deliveries IS
    '055 : envois techniques. claimed = réservé, sent = reçu par Expo, accepted = remis à Google, failed = refusé. Effacés après 30 jours.';

-- 3. Enregistrement du téléphone par son utilisateur -------------------------------------------
CREATE FUNCTION public.register_push_device(p_expo_token text, p_channel_id text, p_platform text DEFAULT 'android')
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $function$
DECLARE
    v_uid uuid := auth.uid();
    v_session uuid;
BEGIN
    IF v_uid IS NULL THEN
        RAISE EXCEPTION 'Vous devez être connecté pour activer les notifications.' USING ERRCODE = '42501';
    END IF;
    v_session := NULLIF(NULLIF(current_setting('request.jwt.claims', true), '')::jsonb ->> 'session_id', '')::uuid;
    IF v_session IS NULL THEN
        RAISE EXCEPTION 'Session introuvable : reconnectez-vous, puis activez les notifications.' USING ERRCODE = '42501';
    END IF;
    IF COALESCE(p_expo_token, '') !~ '^Expo(nent)?PushToken\[[A-Za-z0-9_-]{8,200}\]$'
       OR COALESCE(p_channel_id, '') !~ '^[a-z0-9-]{1,40}$'
       OR COALESCE(p_platform, '') NOT IN ('android', 'ios') THEN
        RAISE EXCEPTION 'Ce téléphone n''a pas pu être reconnu.';
    END IF;

    -- Téléphone passé à un autre compte, ou jeton renouvelé pour la même session : l'ancienne ligne disparaît.
    DELETE FROM public.push_devices d
    WHERE (d.expo_token = p_expo_token AND d.user_id <> v_uid)
       OR (d.session_id = v_session AND d.expo_token <> p_expo_token);

    INSERT INTO public.push_devices (user_id, session_id, expo_token, platform, channel_id)
    VALUES (v_uid, v_session, p_expo_token, p_platform, p_channel_id)
    ON CONFLICT (expo_token) DO UPDATE
    SET user_id = EXCLUDED.user_id, session_id = EXCLUDED.session_id, platform = EXCLUDED.platform,
        channel_id = EXCLUDED.channel_id, last_seen_at = now();

    -- Dix téléphones au plus par compte : les plus anciens cèdent la place.
    DELETE FROM public.push_devices d
    USING (
        SELECT x.id FROM public.push_devices x
        WHERE x.user_id = v_uid
        ORDER BY x.last_seen_at DESC, x.created_at DESC, x.id
        OFFSET 10
    ) AS trop
    WHERE d.id = trop.id;
END;
$function$;

COMMENT ON FUNCTION public.register_push_device(text, text, text) IS
    '055 : enregistre le téléphone du compte connecté, lié à sa session. Rejouée : met à jour la date.';

CREATE FUNCTION public.unregister_push_device(p_expo_token text DEFAULT NULL)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $function$
DECLARE
    v_uid uuid := auth.uid();
BEGIN
    IF v_uid IS NULL THEN
        RAISE EXCEPTION 'Vous devez être connecté pour désactiver les notifications.' USING ERRCODE = '42501';
    END IF;
    -- Sans jeton : tous les téléphones du compte (« Fermer toutes les sessions »).
    DELETE FROM public.push_devices d
    WHERE d.user_id = v_uid AND (p_expo_token IS NULL OR d.expo_token = p_expo_token);
END;
$function$;

COMMENT ON FUNCTION public.unregister_push_device(text) IS
    '055 : retire un téléphone du compte connecté, ou tous s''il n''est pas précisé. Sans effet sur ceux d''un autre compte.';

-- 4. Fonctions réservées à la fonction Edge -----------------------------------------------------
CREATE FUNCTION public.claim_push_deliveries(p_notification_ids uuid[])
RETURNS TABLE (
    delivery_id uuid,
    expo_token text,
    channel_id text,
    notification_id uuid,
    notification_type text,
    related_entity_type text,
    related_entity_id uuid,
    action_url text
)
LANGUAGE plpgsql
VOLATILE
SECURITY DEFINER
SET search_path = ''
AS $function$
#variable_conflict use_column
BEGIN
    RETURN QUERY
    WITH reserves AS (
        INSERT INTO public.push_deliveries AS x (notification_id, device_id)
        SELECT n.id, d.id
        FROM public.notifications n
        JOIN public.push_devices d ON d.user_id = n.user_id
        JOIN auth.sessions s ON s.id = d.session_id AND s.user_id = d.user_id
        WHERE n.id = ANY (p_notification_ids[1:1000])
          AND n.read_at IS NULL
          AND n.created_at > now() - interval '1 hour'
          AND (s.not_after IS NULL OR s.not_after > now())
        ON CONFLICT ON CONSTRAINT uq_push_deliveries_once DO NOTHING
        RETURNING x.id, x.notification_id, x.device_id
    )
    SELECT r.id, d.expo_token, d.channel_id, n.id, n.type::text, n.related_entity_type::text,
           n.related_entity_id, n.action_url::text
    FROM reserves r
    JOIN public.push_devices d ON d.id = r.device_id
    JOIN public.notifications n ON n.id = r.notification_id;
END;
$function$;

COMMENT ON FUNCTION public.claim_push_deliveries(uuid[]) IS
    '055 : réserve les envois des notifications données (non lues, de moins d''une heure, téléphone dont la session est ouverte), une seule fois par téléphone. Ne rend ni le titre ni le message.';

CREATE FUNCTION public.record_push_results(p_results jsonb)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $function$
BEGIN
    UPDATE public.push_deliveries x
    SET status = r.status, ticket_id = COALESCE(left(r.ticket_id, 200), x.ticket_id),
        error_code = left(r.error, 80), updated_at = now()
    FROM jsonb_to_recordset(p_results) AS r(delivery_id uuid, status text, ticket_id text, error text)
    WHERE x.id = r.delivery_id;

    -- Application désinstallée ou jeton périmé : Expo demande de ne plus rien envoyer à cette adresse.
    DELETE FROM public.push_devices d
    USING public.push_deliveries x
    JOIN jsonb_to_recordset(p_results) AS r(delivery_id uuid, status text, ticket_id text, error text)
      ON r.delivery_id = x.id
    WHERE d.id = x.device_id AND r.error = 'DeviceNotRegistered';
END;
$function$;

COMMENT ON FUNCTION public.record_push_results(jsonb) IS
    '055 : résultats rendus par Expo (sent, accepted, failed). « DeviceNotRegistered » supprime le téléphone.';

-- Accusés disponibles 15 minutes après l'envoi, effacés par Expo après 24 heures.
CREATE FUNCTION public.pending_push_receipts()
RETURNS TABLE (delivery_id uuid, ticket_id text)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $function$
    SELECT x.id, x.ticket_id
    FROM public.push_deliveries x
    WHERE x.status = 'sent' AND x.ticket_id IS NOT NULL
      AND x.updated_at BETWEEN now() - interval '23 hours' AND now() - interval '15 minutes'
    ORDER BY x.updated_at
    LIMIT 1000;
$function$;

COMMENT ON FUNCTION public.pending_push_receipts() IS
    '055 : envois dont l''accusé Expo est disponible (de 15 minutes à 23 heures), 1 000 au plus.';

-- 5. Appel de la fonction Edge ----------------------------------------------------------------
CREATE FUNCTION public.call_push_function(p_body jsonb)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $function$
DECLARE
    v_url text;
    v_secret text;
BEGIN
    SELECT s.decrypted_secret INTO v_url FROM vault.decrypted_secrets s WHERE s.name = 'radiza_push_url' LIMIT 1;
    SELECT s.decrypted_secret INTO v_secret FROM vault.decrypted_secrets s WHERE s.name = 'radiza_push_secret' LIMIT 1;
    IF COALESCE(v_url, '') = '' OR COALESCE(v_secret, '') = '' THEN
        RETURN; -- interrupteur : notifications du téléphone non configurées ou coupées
    END IF;
    PERFORM net.http_post(
        url := v_url,
        body := p_body,
        headers := jsonb_build_object('Content-Type', 'application/json', 'x-radiza-push-secret', v_secret),
        timeout_milliseconds := 15000
    );
END;
$function$;

COMMENT ON FUNCTION public.call_push_function(jsonb) IS
    '055 : interne. Appel asynchrone de la fonction Edge ; sans effet tant que ses deux secrets sont absents du coffre.';

CREATE FUNCTION public.push_on_notifications_created()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $function$
DECLARE
    v_ids uuid[];
BEGIN
    SELECT array_agg(DISTINCT c.id) INTO v_ids
    FROM created_notifications c
    JOIN public.push_devices d ON d.user_id = c.user_id;

    IF v_ids IS NOT NULL THEN
        FOR i IN 0 .. (cardinality(v_ids) - 1) / 500 LOOP
            PERFORM public.call_push_function(
                jsonb_build_object('notification_ids', to_jsonb(v_ids[i * 500 + 1 : (i + 1) * 500]))
            );
        END LOOP;
    END IF;
    RETURN NULL;
EXCEPTION WHEN OTHERS THEN
    -- La notification est créée, l'opération commerciale aussi : seul l'envoi au téléphone manque.
    RAISE WARNING 'Notification du téléphone non demandée (%).', SQLSTATE;
    RETURN NULL;
END;
$function$;

COMMENT ON FUNCTION public.push_on_notifications_created() IS
    '055 : interne. Transmet les identifiants des notifications créées dont le destinataire a un téléphone ; n''échoue jamais.';

CREATE TRIGGER trg_push_on_notifications_created
    AFTER INSERT ON public.notifications
    REFERENCING NEW TABLE AS created_notifications
    FOR EACH STATEMENT
    EXECUTE FUNCTION public.push_on_notifications_created();

-- 6. Accusés et ménage ----------------------------------------------------------------------
CREATE FUNCTION public.request_push_receipts()
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $function$
BEGIN
    DELETE FROM public.push_devices d
    WHERE NOT EXISTS (SELECT 1 FROM auth.sessions s WHERE s.id = d.session_id);
    DELETE FROM public.push_deliveries x WHERE x.created_at < now() - interval '30 days';

    IF EXISTS (SELECT 1 FROM public.pending_push_receipts()) THEN
        PERFORM public.call_push_function('{"receipts": true}'::jsonb);
    END IF;
END;
$function$;

COMMENT ON FUNCTION public.request_push_receipts() IS
    '055 : interne, tâche radiza_push_receipts. Retire les téléphones sans session et les envois de plus de 30 jours, puis demande les accusés.';

DO $cron$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_catalog.pg_extension WHERE extname = 'pg_cron') THEN
        RAISE EXCEPTION '055 : pg_cron doit être active (migration 033).';
    END IF;
    IF EXISTS (SELECT 1 FROM cron.job WHERE jobname = 'radiza_push_receipts') THEN
        RAISE NOTICE '055 : tâche radiza_push_receipts déjà présente, aucune modification.';
        RETURN;
    END IF;
    PERFORM cron.schedule_in_database(
        'radiza_push_receipts', '*/30 * * * *', 'SELECT public.request_push_receipts();', current_database(), NULL, true
    );
END $cron$;

-- 7. Droits ----------------------------------------------------------------------------------
REVOKE ALL ON FUNCTION
    public.register_push_device(text, text, text),
    public.unregister_push_device(text),
    public.claim_push_deliveries(uuid[]),
    public.record_push_results(jsonb),
    public.pending_push_receipts(),
    public.call_push_function(jsonb),
    public.push_on_notifications_created(),
    public.request_push_receipts()
FROM PUBLIC, anon, authenticated, service_role;

GRANT EXECUTE ON FUNCTION public.register_push_device(text, text, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.unregister_push_device(text) TO authenticated;

GRANT EXECUTE ON FUNCTION public.claim_push_deliveries(uuid[]) TO service_role;
GRANT EXECUTE ON FUNCTION public.record_push_results(jsonb) TO service_role;
GRANT EXECUTE ON FUNCTION public.pending_push_receipts() TO service_role;
