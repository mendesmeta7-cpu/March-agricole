-- ============================================================================
-- 055 (notifications sur le téléphone) — BASE LOCALE SEULEMENT
-- ============================================================================
-- À exécuter sur une base locale jetable reconstruite depuis les migrations du dépôt (banc du kit
-- D:\radiza-kits-supabase, base « depot »), APRÈS la 055 de supabase/pending/. JAMAIS sur Supabase :
-- lignes d'essai (identifiants 00000000-0550-…) et imitations locales du coffre (vault), des sessions
-- (auth.sessions) et de pg_net (net.http_post) ; tout est annulé par le ROLLBACK. Aucun appel réseau.
-- Couvre : droits, enregistrement d'un téléphone, changement de compte, jeton renouvelé, plafond,
-- désactivation, déclencheur (destinataires, un appel par instruction, identifiants seulement, coupure,
-- panne sans effet sur l'opération), réservation unique, sessions fermées, anciennes notifications,
-- résultats d'Expo, accusés, ménage, tâche programmée.
-- Sortie : une ligne « OK » ou « ECHEC » par contrôle, puis « BILAN : n/N ».
-- ============================================================================
BEGIN;

-- Imitations locales -------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS auth.sessions (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), user_id uuid NOT NULL);
ALTER TABLE auth.sessions ADD COLUMN IF NOT EXISTS not_after timestamptz;
GRANT ALL ON auth.sessions TO postgres;
CREATE SCHEMA IF NOT EXISTS vault;
CREATE TABLE IF NOT EXISTS vault.decrypted_secrets (name text, decrypted_secret text);
GRANT USAGE ON SCHEMA vault TO postgres;
GRANT ALL ON vault.decrypted_secrets TO postgres;
CREATE SCHEMA IF NOT EXISTS net;
CREATE TABLE net.appels (n serial, url text, body jsonb, headers jsonb);
CREATE TABLE net.panne (active boolean);
INSERT INTO net.panne VALUES (false);
CREATE FUNCTION net.http_post(url text, body jsonb DEFAULT '{}'::jsonb, params jsonb DEFAULT '{}'::jsonb,
                              headers jsonb DEFAULT '{}'::jsonb, timeout_milliseconds int DEFAULT 2000)
RETURNS bigint LANGUAGE plpgsql SECURITY DEFINER AS $$
BEGIN
    IF (SELECT active FROM net.panne) THEN RAISE EXCEPTION 'panne imitée du réseau'; END IF;
    INSERT INTO net.appels (url, body, headers) VALUES (http_post.url, http_post.body, http_post.headers);
    RETURN 1;
END $$;
GRANT USAGE ON SCHEMA net TO postgres;

-- Comptes et sessions ------------------------------------------------------------------------
SET LOCAL session_replication_role = replica;
INSERT INTO public.profiles (id, role, full_name, onboarding_status) VALUES
  ('00000000-0550-4000-8000-0000000000a1', 'company',  'Essai 055 société', 'completed'),
  ('00000000-0550-4000-8000-0000000000c1', 'reseller', 'Essai 055 revendeur R1', 'completed'),
  ('00000000-0550-4000-8000-0000000000d1', 'reseller', 'Essai 055 revendeur R2', 'completed');
INSERT INTO auth.sessions (id, user_id, not_after) VALUES
  ('00000000-0550-4000-9000-0000000000a1', '00000000-0550-4000-8000-0000000000a1', NULL),
  ('00000000-0550-4000-9000-0000000000c1', '00000000-0550-4000-8000-0000000000c1', NULL),
  ('00000000-0550-4000-9000-0000000000c2', '00000000-0550-4000-8000-0000000000c1', now() + interval '30 days'),
  ('00000000-0550-4000-9000-0000000000d1', '00000000-0550-4000-8000-0000000000d1', NULL);
SET LOCAL session_replication_role = origin;

CREATE TEMP TABLE resultats (n serial, controle text, obtenu text, ok boolean);
CREATE FUNCTION pg_temp.verifier(p_controle text, p_obtenu text, p_attendu text) RETURNS void LANGUAGE sql AS $$
    INSERT INTO resultats (controle, obtenu, ok) VALUES (p_controle, p_obtenu, p_obtenu IS NOT DISTINCT FROM p_attendu)
$$;
/** Appel par un compte connecté (rôle authenticated), avec ou sans session. */
CREATE FUNCTION pg_temp.essai(p_user uuid, p_session uuid, p_sql text, p_role text DEFAULT 'authenticated') RETURNS text LANGUAGE plpgsql AS $$
DECLARE v_res text;
BEGIN
    BEGIN
        PERFORM set_config('request.jwt.claims',
            CASE WHEN p_user IS NULL THEN '' ELSE json_strip_nulls(json_build_object('sub', p_user, 'role', p_role, 'session_id', p_session))::text END, true);
        EXECUTE format('SET LOCAL ROLE %I', p_role);
        EXECUTE p_sql INTO v_res;
        v_res := coalesce(nullif(v_res, ''), '∅');
    EXCEPTION WHEN OTHERS THEN
        v_res := 'ERREUR ' || SQLSTATE;
    END;
    EXECUTE 'RESET ROLE';
    PERFORM set_config('request.jwt.claims', '', true);
    RETURN v_res;
END $$;
CREATE FUNCTION pg_temp.enregistrer(p_user text, p_session text, p_jeton text) RETURNS text LANGUAGE sql AS $$
    SELECT pg_temp.essai(('00000000-0550-4000-8000-0000000000' || p_user)::uuid, ('00000000-0550-4000-9000-0000000000' || p_session)::uuid,
        format('SELECT public.register_push_device(%L, ''radiza-activite-1'')', p_jeton))
$$;
CREATE FUNCTION pg_temp.telephones() RETURNS text LANGUAGE sql AS $$
    SELECT coalesce(string_agg(right(user_id::text, 2) || '/' || right(session_id::text, 2) || '=' || substring(expo_token FROM '\[(.*)\]'), ' ' ORDER BY expo_token), '∅')
    FROM public.push_devices
$$;
CREATE FUNCTION pg_temp.notifier(p_id text, p_user text, p_type text DEFAULT 'COMMANDE_CREEE') RETURNS void LANGUAGE sql AS $$
    INSERT INTO public.notifications (id, user_id, type, title, message, related_entity_type, related_entity_id, action_url)
    VALUES (('00000000-0550-4000-a000-0000000000' || p_id)::uuid, ('00000000-0550-4000-8000-0000000000' || p_user)::uuid, p_type,
            'TITRE CONFIDENTIEL', 'MONTANT 1 200 USD', 'order', '00000000-0550-4000-b000-000000000001', '/dashboard/reseller/orders/x')
$$;
CREATE FUNCTION pg_temp.reserver(VARIADIC p_ids text[]) RETURNS text LANGUAGE plpgsql AS $$
DECLARE v_res text;
BEGIN
    EXECUTE 'SET LOCAL ROLE service_role';
    SELECT coalesce(string_agg(right(c.notification_id::text, 2) || '→' || substring(c.expo_token FROM '\[(.*)\]'), ' ' ORDER BY c.notification_id, c.expo_token), '∅')
    INTO v_res
    FROM public.claim_push_deliveries(ARRAY(SELECT ('00000000-0550-4000-a000-0000000000' || x)::uuid FROM unnest(p_ids) x)) c;
    EXECUTE 'RESET ROLE';
    RETURN v_res;
END $$;

-- 1. Droits ---------------------------------------------------------------------------------
SELECT pg_temp.verifier('01 aucun accès direct aux deux tables (anon, authenticated, service_role)',
    (SELECT string_agg(r || ':' || t || ':' || p, ' ') FROM unnest(ARRAY['anon','authenticated','service_role']) r,
        unnest(ARRAY['public.push_devices','public.push_deliveries']) t, unnest(ARRAY['SELECT','INSERT','UPDATE','DELETE']) p
     WHERE has_table_privilege(r, t, p)), NULL);
SELECT pg_temp.verifier('02 RLS active sur les deux tables, sans politique',
    (SELECT count(*) FILTER (WHERE relrowsecurity) || '/' || count(*) FROM pg_class WHERE oid IN ('public.push_devices'::regclass, 'public.push_deliveries'::regclass))
    || ' ; ' || (SELECT count(*) FROM pg_policies WHERE tablename IN ('push_devices', 'push_deliveries')), '2/2 ; 0');
SELECT pg_temp.verifier('03 fonctions : qui peut les appeler',
    (SELECT string_agg(f.proname || '=' || coalesce((SELECT string_agg(r, ',' ORDER BY r) FROM unnest(ARRAY['anon','authenticated','service_role']) r
        WHERE has_function_privilege(r, f.oid, 'EXECUTE')), 'personne'), ' ' ORDER BY f.proname)
     FROM pg_proc f WHERE f.pronamespace = 'public'::regnamespace
       AND f.proname IN ('register_push_device','unregister_push_device','claim_push_deliveries','record_push_results','pending_push_receipts',
                         'call_push_function','push_on_notifications_created','request_push_receipts')),
    'call_push_function=personne claim_push_deliveries=service_role pending_push_receipts=service_role push_on_notifications_created=personne '
    || 'record_push_results=service_role register_push_device=authenticated request_push_receipts=personne unregister_push_device=authenticated');
SELECT pg_temp.verifier('04 fonctions SECURITY DEFINER : chemin de recherche vide pour toutes',
    (SELECT count(*) FILTER (WHERE f.prosecdef AND f.proconfig = ARRAY['search_path=""']) || '/' || count(*) FROM pg_proc f
     WHERE f.pronamespace = 'public'::regnamespace AND f.proname IN ('register_push_device','unregister_push_device','claim_push_deliveries',
        'record_push_results','pending_push_receipts','call_push_function','push_on_notifications_created','request_push_receipts')), '8/8');

-- 2. Enregistrement du téléphone ---------------------------------------------------------------
SELECT pg_temp.verifier('05 visiteur non connecté : refusé',
    pg_temp.essai(NULL, NULL, $q$SELECT public.register_push_device('ExponentPushToken[AAAAAAAAAAAAAAAAAAAAAA]', 'radiza-activite-1')$q$), 'ERREUR 42501');
SELECT pg_temp.verifier('06 connecté sans session identifiée : refusé',
    pg_temp.essai('00000000-0550-4000-8000-0000000000c1', NULL, $q$SELECT public.register_push_device('ExponentPushToken[AAAAAAAAAAAAAAAAAAAAAA]', 'radiza-activite-1')$q$), 'ERREUR 42501');
SELECT pg_temp.verifier('07 jeton, canal ou système non conformes : refusés',
    pg_temp.enregistrer('c1', 'c1', 'https://exemple.test/') || ' ' || pg_temp.enregistrer('c1', 'c1', 'ExponentPushToken[a b]') || ' '
    || pg_temp.essai('00000000-0550-4000-8000-0000000000c1', '00000000-0550-4000-9000-0000000000c1', $q$SELECT public.register_push_device('ExponentPushToken[AAAAAAAAAAAA]', 'Canal !')$q$) || ' '
    || pg_temp.essai('00000000-0550-4000-8000-0000000000c1', '00000000-0550-4000-9000-0000000000c1', $q$SELECT public.register_push_device('ExponentPushToken[AAAAAAAAAAAA]', 'radiza-activite-1', 'web')$q$)
    || ' ; ' || pg_temp.telephones(), 'ERREUR P0001 ERREUR P0001 ERREUR P0001 ERREUR P0001 ; ∅');
SELECT pg_temp.verifier('08 revendeur R1 : deux téléphones, deux sessions',
    pg_temp.enregistrer('c1', 'c1', 'ExponentPushToken[R1-tel-un]') || pg_temp.enregistrer('c1', 'c2', 'ExponentPushToken[R1-tel-deux]') || ' ; ' || pg_temp.telephones(),
    '∅∅ ; c1/c2=R1-tel-deux c1/c1=R1-tel-un');
SELECT pg_temp.verifier('09 rejoué : toujours deux lignes', pg_temp.enregistrer('c1', 'c1', 'ExponentPushToken[R1-tel-un]') || ' ; ' || pg_temp.telephones(),
    '∅ ; c1/c2=R1-tel-deux c1/c1=R1-tel-un');
SELECT pg_temp.verifier('10 jeton renouvelé pour la même session : l''ancien disparaît',
    pg_temp.enregistrer('c1', 'c1', 'ExponentPushToken[R1-tel-un-bis]') || ' ; ' || pg_temp.telephones(), '∅ ; c1/c2=R1-tel-deux c1/c1=R1-tel-un-bis');
SELECT pg_temp.verifier('11 téléphone repris par un autre compte : il change de propriétaire',
    pg_temp.enregistrer('d1', 'd1', 'ExponentPushToken[R1-tel-deux]') || ' ; ' || pg_temp.telephones(), '∅ ; d1/d1=R1-tel-deux c1/c1=R1-tel-un-bis');
SELECT pg_temp.verifier('12 désactiver le téléphone d''un autre : sans effet',
    pg_temp.essai('00000000-0550-4000-8000-0000000000c1', '00000000-0550-4000-9000-0000000000c1', $q$SELECT public.unregister_push_device('ExponentPushToken[R1-tel-deux]')$q$)
    || ' ; ' || pg_temp.telephones(), '∅ ; d1/d1=R1-tel-deux c1/c1=R1-tel-un-bis');
DO $$
BEGIN
    -- Douze sessions du même compte : les dix téléphones les plus récents restent. L'heure est figée dans
    -- une transaction : chaque téléphone enregistré est vieilli avant le suivant.
    FOR i IN 1 .. 12 LOOP
        INSERT INTO auth.sessions (id, user_id) VALUES (('00000000-0550-4000-9100-0000000000' || lpad(i::text, 2, '0'))::uuid, '00000000-0550-4000-8000-0000000000a1');
        PERFORM pg_temp.essai('00000000-0550-4000-8000-0000000000a1', ('00000000-0550-4000-9100-0000000000' || lpad(i::text, 2, '0'))::uuid,
            format('SELECT public.register_push_device(%L, ''radiza-activite-1'')', 'ExponentPushToken[societe-' || lpad(i::text, 2, '0') || ']'));
        UPDATE public.push_devices SET last_seen_at = now() - interval '1 day' + make_interval(secs => i) WHERE expo_token = 'ExponentPushToken[societe-' || lpad(i::text, 2, '0') || ']';
    END LOOP;
END $$;
SELECT pg_temp.verifier('13 dix téléphones au plus par compte, les plus récents',
    (SELECT count(*) || ' ; ' || min(expo_token) FROM public.push_devices WHERE user_id = '00000000-0550-4000-8000-0000000000a1'), '10 ; ExponentPushToken[societe-03]');
SELECT pg_temp.verifier('14 « fermer toutes les sessions » : tous les téléphones du compte, et seulement eux',
    pg_temp.essai('00000000-0550-4000-8000-0000000000a1', '00000000-0550-4000-9100-000000000012', 'SELECT public.unregister_push_device()') || ' ; ' || pg_temp.telephones(),
    '∅ ; d1/d1=R1-tel-deux c1/c1=R1-tel-un-bis');

-- 3. Déclencheur ------------------------------------------------------------------------------
SELECT pg_temp.notifier('01', 'c1');
SELECT pg_temp.verifier('15 interrupteur : sans secret dans le coffre, aucun appel, notification créée',
    (SELECT count(*) FROM net.appels) || ' ; ' || (SELECT count(*) FROM public.notifications WHERE id = '00000000-0550-4000-a000-000000000001'), '0 ; 1');
INSERT INTO vault.decrypted_secrets VALUES ('radiza_push_url', 'https://exemple.test/functions/v1/push-notifications'), ('radiza_push_secret', 'secret-du-banc');
SELECT pg_temp.notifier('02', 'a1');
SELECT pg_temp.verifier('16 destinataire sans téléphone : aucun appel', (SELECT count(*)::text FROM net.appels), '0');
INSERT INTO public.notifications (id, user_id, type, title, message, related_entity_type, related_entity_id, action_url)
SELECT ('00000000-0550-4000-a000-0000000000' || x.id)::uuid, ('00000000-0550-4000-8000-0000000000' || x.u)::uuid, 'CAMPAGNE_OUVERTE',
       'TITRE CONFIDENTIEL', 'MONTANT 1 200 USD', 'campaign', '00000000-0550-4000-b000-000000000002', '/dashboard/reseller/campaigns'
FROM (VALUES ('11', 'c1'), ('12', 'd1'), ('13', 'a1')) AS x(id, u);
SELECT pg_temp.verifier('17 trois notifications en une instruction : un seul appel, les deux joignables seulement',
    (SELECT count(*) || ' ; ' || string_agg((SELECT string_agg(right(i #>> '{}', 2), ',' ORDER BY i #>> '{}') FROM jsonb_array_elements(body -> 'notification_ids') i), ' ') FROM net.appels), '1 ; 11,12');
SELECT pg_temp.verifier('18 l''appel ne transporte que des identifiants : ni titre, ni message, ni destinataire',
    (SELECT string_agg(k, ',') FROM net.appels, jsonb_object_keys(body) k) || ' ; ' || (SELECT count(*) FROM net.appels WHERE body::text ~ 'CONFIDENTIEL|MONTANT|8000')
    || ' ; ' || (SELECT headers ->> 'x-radiza-push-secret' FROM net.appels LIMIT 1), 'notification_ids ; 0 ; secret-du-banc');
UPDATE net.panne SET active = true;
SET LOCAL client_min_messages = error;
SELECT pg_temp.notifier('21', 'c1');
RESET client_min_messages;
UPDATE net.panne SET active = false;
SELECT pg_temp.verifier('19 panne d''envoi : la notification et l''opération restent',
    (SELECT count(*) FROM public.notifications WHERE id = '00000000-0550-4000-a000-000000000021') || ' ; appels ' || (SELECT count(*) FROM net.appels), '1 ; appels 1');
TRUNCATE net.appels;
INSERT INTO public.notifications (user_id, type, title, message, related_entity_type, related_entity_id, action_url)
SELECT '00000000-0550-4000-8000-0000000000c1', 'COMMANDE_CREEE', 't', 'm', 'order', gen_random_uuid(), '/x' FROM generate_series(1, 1201);
SELECT pg_temp.verifier('20 grand nombre : appels par lots de 500',
    (SELECT string_agg(jsonb_array_length(body -> 'notification_ids')::text, ',' ORDER BY n) FROM net.appels), '500,500,201');

-- 4. Réservation des envois ---------------------------------------------------------------------
SELECT pg_temp.verifier('21 chaque notification pour le téléphone de son destinataire', pg_temp.reserver('11', '12', '13'), '11→R1-tel-un-bis 12→R1-tel-deux');
SELECT pg_temp.verifier('22 rejeu : rien ne repart', pg_temp.reserver('11', '12', '13'), '∅');
SELECT pg_temp.notifier('31', 'c1'), pg_temp.notifier('32', 'c1'), pg_temp.notifier('33', 'd1');
UPDATE public.notifications SET read_at = now() WHERE id = '00000000-0550-4000-a000-000000000031';
UPDATE public.notifications SET created_at = now() - interval '61 minutes' WHERE id = '00000000-0550-4000-a000-000000000032';
SELECT pg_temp.verifier('23 déjà lue, ou de plus d''une heure : non envoyée', pg_temp.reserver('31', '32'), '∅');
DELETE FROM auth.sessions WHERE id = '00000000-0550-4000-9000-0000000000d1';
SELECT pg_temp.verifier('24 session fermée (déconnexion, compte supprimé) : plus aucun envoi', pg_temp.reserver('33'), '∅');
SELECT pg_temp.notifier('34', 'c1');
UPDATE auth.sessions SET not_after = now() - interval '1 second' WHERE id = '00000000-0550-4000-9000-0000000000c1';
SELECT pg_temp.verifier('25 session expirée : non envoyée', pg_temp.reserver('34'), '∅');
UPDATE auth.sessions SET not_after = NULL WHERE id = '00000000-0550-4000-9000-0000000000c1';
SELECT pg_temp.verifier('26 session de nouveau valable : envoyée une fois', pg_temp.reserver('34'), '34→R1-tel-un-bis');
SELECT pg_temp.verifier('27 réservation refusée à un compte connecté',
    pg_temp.essai('00000000-0550-4000-8000-0000000000c1', '00000000-0550-4000-9000-0000000000c1', 'SELECT count(*) FROM public.claim_push_deliveries(ARRAY[]::uuid[])'), 'ERREUR 42501');

-- 5. Résultats, accusés, ménage ------------------------------------------------------------------
CREATE FUNCTION pg_temp.envoi(p_notification text) RETURNS uuid LANGUAGE sql AS $$
    SELECT id FROM public.push_deliveries WHERE notification_id = ('00000000-0550-4000-a000-0000000000' || p_notification)::uuid
$$;
SELECT public.record_push_results(jsonb_build_array(
    jsonb_build_object('delivery_id', pg_temp.envoi('11'), 'status', 'sent', 'ticket_id', 'ticket-11'),
    jsonb_build_object('delivery_id', pg_temp.envoi('34'), 'status', 'failed', 'error', 'MessageTooBig')));
SELECT pg_temp.verifier('28 résultats enregistrés',
    (SELECT string_agg(right(notification_id::text, 2) || '=' || status || '/' || coalesce(ticket_id, '-') || '/' || coalesce(error_code, '-'), ' ' ORDER BY notification_id)
     FROM public.push_deliveries WHERE notification_id::text ~ '(11|34)$' AND notification_id::text LIKE '00000000-0550%'), '11=sent/ticket-11/- 34=failed/-/MessageTooBig');
SELECT pg_temp.verifier('29 accusé demandé trop tôt : rien', (SELECT count(*)::text FROM public.pending_push_receipts()), '0');
UPDATE public.push_deliveries SET updated_at = now() - interval '20 minutes' WHERE id = pg_temp.envoi('11');
SELECT pg_temp.verifier('30 accusé disponible après 15 minutes', (SELECT string_agg(ticket_id, ',') FROM public.pending_push_receipts()), 'ticket-11');
TRUNCATE net.appels;
SELECT public.request_push_receipts();
SELECT pg_temp.verifier('31 tâche : accusés demandés, téléphone sans session retiré',
    (SELECT string_agg(body::text, ' ') FROM net.appels) || ' ; ' || pg_temp.telephones(), '{"receipts": true} ; c1/c1=R1-tel-un-bis');
UPDATE public.push_deliveries SET updated_at = now() - interval '24 hours' WHERE id = pg_temp.envoi('11');
TRUNCATE net.appels;
SELECT public.request_push_receipts();
SELECT pg_temp.verifier('32 accusé de plus de 23 heures : plus demandé, aucun appel inutile', (SELECT count(*)::text FROM net.appels), '0');
UPDATE public.push_deliveries SET created_at = now() - interval '31 days' WHERE id = pg_temp.envoi('34');
SELECT public.request_push_receipts();
SELECT pg_temp.verifier('33 envoi de plus de 30 jours effacé, notification conservée',
    coalesce(pg_temp.envoi('34')::text, 'effacé') || ' ; ' || (SELECT count(*) FROM public.notifications WHERE id = '00000000-0550-4000-a000-000000000034'), 'effacé ; 1');
SELECT public.record_push_results(jsonb_build_array(jsonb_build_object('delivery_id', pg_temp.envoi('11'), 'status', 'failed', 'error', 'DeviceNotRegistered')));
SELECT pg_temp.verifier('34 application désinstallée : téléphone supprimé, notifications intactes',
    pg_temp.telephones() || ' ; ' || (SELECT count(*) FROM public.notifications WHERE id = '00000000-0550-4000-a000-000000000011'), '∅ ; 1');
SELECT pg_temp.verifier('35 tâche programmée une seule fois, toutes les 30 minutes, active',
    (SELECT string_agg(schedule || ' ' || command || ' ' || active, ' | ') FROM cron.job WHERE jobname = 'radiza_push_receipts'),
    '*/30 * * * * SELECT public.request_push_receipts(); true');
SELECT pg_temp.verifier('36 lecture et marquage d''une notification inchangés pour son destinataire',
    pg_temp.essai('00000000-0550-4000-8000-0000000000c1', '00000000-0550-4000-9000-0000000000c1',
        $q$WITH m AS (UPDATE public.notifications SET read_at = now() WHERE id = '00000000-0550-4000-a000-000000000011' RETURNING 1) SELECT count(*) FROM m$q$)
    || ' ; ' || pg_temp.essai('00000000-0550-4000-8000-0000000000d1', '00000000-0550-4000-9000-0000000000d1',
        $q$SELECT count(*) FROM public.notifications WHERE id = '00000000-0550-4000-a000-000000000011'$q$), '1 ; 0');

SELECT CASE WHEN ok THEN 'OK    ' ELSE 'ECHEC ' END || controle || CASE WHEN ok THEN '' ELSE ' — obtenu : ' || coalesce(obtenu, 'NULL') END AS resultat
FROM resultats ORDER BY n;
SELECT 'BILAN : ' || count(*) FILTER (WHERE ok) || '/' || count(*) AS bilan FROM resultats;
ROLLBACK;
