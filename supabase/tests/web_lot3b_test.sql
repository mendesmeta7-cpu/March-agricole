-- ============================================================================
-- LOT WEB 3b (ADR-106) : migrations 045 à 052 — BASE LOCALE SEULEMENT
-- ============================================================================
-- À exécuter sur une base locale jetable reconstruite depuis les migrations du dépôt (banc du kit
-- D:\radiza-kits-supabase, base « depot »), avec un superutilisateur local, APRÈS les migrations
-- 045 à 052 de supabase/pending/. JAMAIS sur Supabase : lignes d'essai (identifiants
-- 00000000-0450-…), colonnes et table d'authentification imitées, tout est annulé par le ROLLBACK.
--
-- Couvre : MP-1 et D-12 (fuseau de la province de la société, instants T1 à T8 du § 8.9 de la feuille
-- de route, fuseau de session sans effet), 046 (fuseaux des 26 provinces), D-26 (insertion directe
-- refusée, ouverture et notification dans la même transaction, idempotence, atomicité), 048 (accents),
-- 049 (défaut retiré), lot 4B (agrégats, périmètre, droits, plus de 500 demandes), D-23 (demande,
-- annulation, refus, traitement, blocages, droits), MP-7b (dossier de la société).
-- Sortie : une ligne « OK » ou « ECHEC » par contrôle, puis « BILAN : n/N ».
-- ============================================================================
BEGIN;
SET LOCAL radiza.technical_reason = 'tests-lot3b';

-- ── Imitation des objets d'authentification absents du banc (présents sur Supabase) ────────────
ALTER TABLE auth.users ADD COLUMN IF NOT EXISTS banned_until timestamptz;
ALTER TABLE auth.users ADD COLUMN IF NOT EXISTS email_change varchar(255) DEFAULT '';
ALTER TABLE auth.users ADD COLUMN IF NOT EXISTS phone_change text DEFAULT '';
CREATE TABLE IF NOT EXISTS auth.sessions (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), user_id uuid NOT NULL);
GRANT ALL ON auth.sessions TO postgres;

-- ── Données d'essai ────────────────────────────────────────────────────────────────────────────
SET LOCAL session_replication_role = replica;
-- Province TSU sans fuseau pour l'essai « fuseau manquant » (annulé par le ROLLBACK).
UPDATE public.provinces SET timezone = NULL WHERE code = 'TSU';

INSERT INTO public.profiles (id, role, full_name, phone, onboarding_status) VALUES
  ('00000000-0450-4000-8000-0000000000a1', 'company',  'Essai 3b société A', NULL, 'completed'),
  ('00000000-0450-4000-8000-0000000000b1', 'company',  'Essai 3b société B', NULL, 'completed'),
  ('00000000-0450-4000-8000-0000000000c1', 'company',  'Essai 3b société C (sans fuseau)', NULL, 'completed'),
  ('00000000-0450-4000-8000-0000000000d1', 'company',  'Essai 3b société X (dernier membre)', '+243000000001', 'completed'),
  ('00000000-0450-4000-8000-000000000011', 'reseller', 'Essai 3b revendeur R1', NULL, 'completed'),
  ('00000000-0450-4000-8000-000000000012', 'reseller', 'Essai 3b revendeur R2', '+243000000002', 'completed'),
  ('00000000-0450-4000-8000-000000000013', 'reseller', 'Essai 3b revendeur R3 (commande en cours)', NULL, 'completed'),
  ('00000000-0450-4000-8000-0000000000e1', 'admin',    'Essai 3b administration', NULL, 'completed');

INSERT INTO auth.users (id, email, phone, raw_user_meta_data, email_change, phone_change) VALUES
  ('00000000-0450-4000-8000-000000000012', 'r2.essai3b@example.invalid', '+243000000002', '{"full_name":"R2"}', '', ''),
  ('00000000-0450-4000-8000-0000000000d1', 'x1.essai3b@example.invalid', '+243000000001', '{"full_name":"X1"}', '', ''),
  ('00000000-0450-4000-8000-000000000013', 'r3.essai3b@example.invalid', NULL, '{"full_name":"R3"}', '', '');
INSERT INTO auth.identities (provider_id, provider, user_id, identity_data) VALUES
  ('00000000-0450-4000-8000-000000000012', 'email', '00000000-0450-4000-8000-000000000012',
   '{"sub":"00000000-0450-4000-8000-000000000012","email":"r2.essai3b@example.invalid"}');
INSERT INTO auth.sessions (user_id) VALUES ('00000000-0450-4000-8000-000000000012'), ('00000000-0450-4000-8000-000000000012');
INSERT INTO auth.refresh_tokens (token, user_id, revoked) VALUES ('jeton-essai-3b', '00000000-0450-4000-8000-000000000012', false);

INSERT INTO public.resellers (id, business_name, country_id, province_id, reseller_type, city, delivery_address)
SELECT x.id::uuid, x.nom, p.country_id, p.id, 'retailer', 'Kinshasa', x.adresse
FROM public.provinces p,
     (VALUES ('00000000-0450-4000-8000-000000000011', 'Revendeur 3b R1', NULL),
             ('00000000-0450-4000-8000-000000000012', 'Revendeur 3b R2', '12 avenue de l''essai'),
             ('00000000-0450-4000-8000-000000000013', 'Revendeur 3b R3', NULL)) AS x(id, nom, adresse)
WHERE p.code = 'KIN';

INSERT INTO public.companies (id, name, slug, country_id, province_id, created_by, is_active, phone)
SELECT x.id::uuid, x.nom, x.nom, p.country_id, p.id, x.auteur::uuid, TRUE, '+243000000099'
FROM public.provinces p
JOIN (VALUES ('00000000-0450-4000-9000-0000000000a1', 'essai-3b-a', '00000000-0450-4000-8000-0000000000a1', 'KIN'),
             ('00000000-0450-4000-9000-0000000000b1', 'essai-3b-b', '00000000-0450-4000-8000-0000000000b1', 'HKT'),
             ('00000000-0450-4000-9000-0000000000c1', 'essai-3b-c', '00000000-0450-4000-8000-0000000000c1', 'TSU'),
             ('00000000-0450-4000-9000-0000000000d1', 'essai-3b-x', '00000000-0450-4000-8000-0000000000d1', 'KIN')) AS x(id, nom, auteur, code)
  ON x.code = p.code;
INSERT INTO public.company_members (company_id, user_id, role) VALUES
  ('00000000-0450-4000-9000-0000000000a1', '00000000-0450-4000-8000-0000000000a1', 'owner'),
  ('00000000-0450-4000-9000-0000000000b1', '00000000-0450-4000-8000-0000000000b1', 'owner'),
  ('00000000-0450-4000-9000-0000000000c1', '00000000-0450-4000-8000-0000000000c1', 'owner'),
  ('00000000-0450-4000-9000-0000000000d1', '00000000-0450-4000-8000-0000000000d1', 'owner');

INSERT INTO public.products (id, name, category, is_global, is_active, created_by_company_id) VALUES
  ('00000000-0450-4000-b000-000000000001', 'Produit 3b', 'essai', TRUE, TRUE, NULL),
  ('00000000-0450-4000-b000-000000000002', 'Produit 4B', 'essai', TRUE, TRUE, NULL);
INSERT INTO public.company_products (id, company_id, product_id, is_active)
SELECT ('00000000-0450-4000-b000-0000000000' || s.suffixe)::uuid, ('00000000-0450-4000-9000-0000000000' || s.soc)::uuid,
       ('00000000-0450-4000-b000-00000000000' || s.prod)::uuid, TRUE
FROM (VALUES ('a1', 'a1', '1'), ('b1', 'b1', '1'), ('c1', 'c1', '1'), ('a2', 'a1', '2'), ('b2', 'b1', '2')) AS s(suffixe, soc, prod);
INSERT INTO public.productions (id, company_id, product_id, company_product_id, title, location_name, main_image_url,
                                period_start, expected_quantity, unit, status, is_public)
VALUES ('00000000-0450-4000-c000-0000000000a1', '00000000-0450-4000-9000-0000000000a1', '00000000-0450-4000-b000-000000000001', '00000000-0450-4000-b000-0000000000a1', 'A récoltée', 'essai', 'essai', '2026-01-01', 100, 'tonne', 'harvested', TRUE),
       ('00000000-0450-4000-c000-0000000000b1', '00000000-0450-4000-9000-0000000000b1', '00000000-0450-4000-b000-000000000001', '00000000-0450-4000-b000-0000000000b1', 'B récoltée', 'essai', 'essai', '2026-01-01', 80, 'tonne', 'harvested', TRUE),
       ('00000000-0450-4000-c000-0000000000c1', '00000000-0450-4000-9000-0000000000c1', '00000000-0450-4000-b000-000000000001', '00000000-0450-4000-b000-0000000000c1', 'C récoltée', 'essai', 'essai', '2026-01-01', 50, 'tonne', 'harvested', TRUE),
       ('00000000-0450-4000-c000-0000000000a2', '00000000-0450-4000-9000-0000000000a1', '00000000-0450-4000-b000-000000000002', '00000000-0450-4000-b000-0000000000a2', 'A 4B', 'essai', 'essai', '2026-01-01', 100, 'tonne', 'harvested', TRUE),
       ('00000000-0450-4000-c000-0000000000b2', '00000000-0450-4000-9000-0000000000b1', '00000000-0450-4000-b000-000000000002', '00000000-0450-4000-b000-0000000000b2', 'B 4B', 'essai', 'essai', '2026-01-01', 100, 'tonne', 'harvested', TRUE);

-- Demandes : DG1 à DG5 générales actives de R1 (propositions MP-1) ; DPA demande de R1 sur la
-- production récoltée de A (notification D-26) ; DR2 et DR2N de R2 (D-23).
INSERT INTO public.demands (id, reseller_id, demand_type, product_id, production_id, target_company_id, quantity, unit,
                            country_id, province_id, status, notes, created_at, target_period_end)
SELECT d.id::uuid, d.revendeur::uuid, d.type, d.produit::uuid, d.production::uuid, d.cible::uuid, 5, 'tonne',
       p.country_id, p.id, d.statut, d.notes, now() - d.age, d.fin
FROM public.provinces p,
     (VALUES
        ('00000000-0450-4000-d000-000000000001', '00000000-0450-4000-8000-000000000011', 'general', '00000000-0450-4000-b000-000000000001', NULL, NULL, 'active', NULL, interval '0', NULL::date),
        ('00000000-0450-4000-d000-000000000002', '00000000-0450-4000-8000-000000000011', 'general', '00000000-0450-4000-b000-000000000001', NULL, NULL, 'active', NULL, interval '0', NULL),
        ('00000000-0450-4000-d000-000000000003', '00000000-0450-4000-8000-000000000011', 'general', '00000000-0450-4000-b000-000000000001', NULL, NULL, 'active', NULL, interval '0', NULL),
        ('00000000-0450-4000-d000-000000000004', '00000000-0450-4000-8000-000000000011', 'general', '00000000-0450-4000-b000-000000000001', NULL, NULL, 'active', NULL, interval '0', NULL),
        ('00000000-0450-4000-d000-000000000005', '00000000-0450-4000-8000-000000000011', 'general', '00000000-0450-4000-b000-000000000001', NULL, NULL, 'active', NULL, interval '0', NULL),
        ('00000000-0450-4000-d000-0000000000a1', '00000000-0450-4000-8000-000000000011', 'production', '00000000-0450-4000-b000-000000000001', '00000000-0450-4000-c000-0000000000a1', NULL, 'active', NULL, interval '0', NULL),
        ('00000000-0450-4000-d000-000000000021', '00000000-0450-4000-8000-000000000012', 'general', '00000000-0450-4000-b000-000000000001', NULL, NULL, 'active', 'Appelez-moi au +243000000002', interval '0', NULL),
        ('00000000-0450-4000-d000-000000000022', '00000000-0450-4000-8000-000000000012', 'general', '00000000-0450-4000-b000-000000000001', NULL, NULL, 'converted', 'Livraison chez moi', interval '0', NULL)
     ) AS d(id, revendeur, type, produit, production, cible, statut, notes, age, fin)
WHERE p.code = 'KIN';

-- Lot 4B (produit 4B seulement) : périmètre de la société A.
INSERT INTO public.demands (id, reseller_id, demand_type, product_id, production_id, target_company_id, quantity, unit,
                            country_id, province_id, status, created_at, target_period_end)
SELECT d.id::uuid, '00000000-0450-4000-8000-000000000011', d.type, '00000000-0450-4000-b000-000000000002', d.production::uuid,
       d.cible::uuid, d.qte, 'tonne', p.country_id, p.id, d.statut, now() - d.age, d.fin
FROM public.provinces p,
     (VALUES
        ('00000000-0450-4000-e000-000000000001', 'general', NULL, NULL, 'active', 2, interval '0', NULL::date),               -- historique + actives
        ('00000000-0450-4000-e000-000000000002', 'general', NULL, NULL, 'cancelled', 3, interval '0', NULL),                 -- historique seulement
        ('00000000-0450-4000-e000-000000000003', 'general', NULL, NULL, 'active', 4, interval '0', (now() AT TIME ZONE 'Africa/Kinshasa')::date - 1), -- D2 : historique seulement
        ('00000000-0450-4000-e000-000000000004', 'general', NULL, NULL, 'active', 7, interval '7 months', NULL),              -- hors fenêtre
        ('00000000-0450-4000-e000-000000000005', 'general', NULL, '00000000-0450-4000-9000-0000000000a1', 'active', 5, interval '0', NULL), -- ciblée sur A
        ('00000000-0450-4000-e000-000000000006', 'general', NULL, '00000000-0450-4000-9000-0000000000b1', 'active', 11, interval '0', NULL), -- ciblée sur B : exclue
        ('00000000-0450-4000-e000-000000000007', 'production', '00000000-0450-4000-c000-0000000000a2', NULL, 'active', 6, interval '0', NULL), -- production de A
        ('00000000-0450-4000-e000-000000000008', 'production', '00000000-0450-4000-c000-0000000000b2', NULL, 'active', 13, interval '0', NULL)  -- production de B : exclue
     ) AS d(id, type, production, cible, statut, qte, age, fin)
WHERE p.code = 'KIN';

-- D-23 : notification de R2, commande en cours de R3.
INSERT INTO public.notifications (user_id, type, title, message, related_entity_type, related_entity_id, action_url)
VALUES ('00000000-0450-4000-8000-000000000012', 'DEMANDE_REPONSE', 'Essai', 'Essai', 'demand', '00000000-0450-4000-d000-000000000021', '/dashboard/reseller/demands');
INSERT INTO public.orders (order_number, reseller_id, company_id, total_amount, delivery_province_id, status)
SELECT 'CMD-ESSAI-3B', '00000000-0450-4000-8000-000000000013', '00000000-0450-4000-9000-0000000000a1', 100, p.id, 'pending'
FROM public.provinces p WHERE p.code = 'KIN';
SET LOCAL session_replication_role = origin;

CREATE TEMP TABLE resultats (n serial, controle text, obtenu text, ok boolean);
SELECT set_config('essai.k0', to_char((now() AT TIME ZONE 'Africa/Kinshasa')::date, 'YYYY-MM-DD'), true) IS NOT NULL;
SELECT set_config('essai.km1', to_char((now() AT TIME ZONE 'Africa/Kinshasa')::date - 1, 'YYYY-MM-DD'), true) IS NOT NULL;
SELECT set_config('essai.km3', to_char((now() AT TIME ZONE 'Africa/Kinshasa')::date - 3, 'YYYY-MM-DD'), true) IS NOT NULL;
SELECT set_config('essai.k5', to_char((now() AT TIME ZONE 'Africa/Kinshasa')::date + 5, 'YYYY-MM-DD'), true) IS NOT NULL;
SELECT set_config('essai.j0', to_char((now() AT TIME ZONE 'UTC')::date, 'YYYY-MM-DD'), true) IS NOT NULL;
SELECT set_config('essai.j10', to_char((now() AT TIME ZONE 'UTC')::date + 10, 'YYYY-MM-DD'), true) IS NOT NULL;
SELECT set_config('essai.j20', to_char((now() AT TIME ZONE 'UTC')::date + 20, 'YYYY-MM-DD'), true) IS NOT NULL;
SELECT set_config('essai.j25', to_char((now() AT TIME ZONE 'UTC')::date + 25, 'YYYY-MM-DD'), true) IS NOT NULL;
SELECT set_config('essai.j30', to_char((now() AT TIME ZONE 'UTC')::date + 30, 'YYYY-MM-DD'), true) IS NOT NULL;

-- Exécute une instruction sous une identité (NULL = visiteur anon) ; renvoie son résultat, ou l'erreur.
CREATE FUNCTION pg_temp.essai(p_user uuid, p_sql text) RETURNS text LANGUAGE plpgsql AS $$
DECLARE v_res text;
BEGIN
    BEGIN
        IF p_user IS NULL THEN
            PERFORM set_config('request.jwt.claims', '{"role":"anon"}', true);
            EXECUTE 'SET LOCAL ROLE anon';
        ELSE
            PERFORM set_config('request.jwt.claims', json_build_object('sub', p_user, 'role', 'authenticated')::text, true);
            EXECUTE 'SET LOCAL ROLE authenticated';
        END IF;
        EXECUTE p_sql INTO v_res;
        v_res := coalesce(v_res, '∅');
    EXCEPTION WHEN OTHERS THEN
        v_res := 'ERREUR ' || SQLSTATE || ' : ' || SQLERRM;
    END;
    EXECUTE 'RESET ROLE';
    PERFORM set_config('request.jwt.claims', '', true);
    RETURN v_res;
END $$;

-- Ouvre une campagne (statut → active) sous une identité (NULL = sans utilisateur), puis force
-- l'exécution du déclencheur différé ; compte les notifications avant et après.
CREATE FUNCTION pg_temp.ouvrir(p_user uuid, p_campagne uuid) RETURNS text LANGUAGE plpgsql AS $$
DECLARE v_lignes int; v_avant int; v_apres int; v_res text;
BEGIN
    BEGIN
        IF p_user IS NOT NULL THEN
            PERFORM set_config('request.jwt.claims', json_build_object('sub', p_user, 'role', 'authenticated')::text, true);
            EXECUTE 'SET LOCAL ROLE authenticated';
        END IF;
        UPDATE public.campaigns SET status = 'active' WHERE id = p_campagne;
        GET DIAGNOSTICS v_lignes = ROW_COUNT;
        EXECUTE 'RESET ROLE';
        SELECT count(*) INTO v_avant FROM public.notifications WHERE type = 'CAMPAGNE_OUVERTE' AND related_entity_id = p_campagne;
        IF p_user IS NOT NULL THEN
            EXECUTE 'SET LOCAL ROLE authenticated';
        END IF;
        EXECUTE 'SET CONSTRAINTS public.trg_notify_on_campaign_activation IMMEDIATE';
        EXECUTE 'RESET ROLE';
        SELECT count(*) INTO v_apres FROM public.notifications WHERE type = 'CAMPAGNE_OUVERTE' AND related_entity_id = p_campagne;
        v_res := v_lignes || ' ligne(s) ; avant validation : ' || v_avant || ' ; après : ' || v_apres;
    EXCEPTION WHEN OTHERS THEN
        v_res := 'ERREUR : ' || SQLERRM;
    END;
    EXECUTE 'RESET ROLE';
    EXECUTE 'SET CONSTRAINTS public.trg_notify_on_campaign_activation DEFERRED';
    PERFORM set_config('request.jwt.claims', '', true);
    RETURN v_res;
END $$;

-- Création d'un brouillon par MP-4 pour la société A (production récoltée de A, destination à Kinshasa).
CREATE FUNCTION pg_temp.brouillon(p_titre text) RETURNS text LANGUAGE sql AS $$
    SELECT pg_temp.essai('00000000-0450-4000-8000-0000000000a1', format(
        'SELECT public.create_campaign_with_destinations(%L::uuid, %L::jsonb, NULL, %L::jsonb)::text || ''|'' || coalesce(current_setting(''radiza.creation_campagne'', true), ''∅'')',
        '00000000-0450-4000-c000-0000000000a1',
        jsonb_build_object('title', p_titre, 'description', 'Essai', 'marketable_quantity', 10, 'unit_price', 450,
            'currency', 'USD', 'start_date', current_setting('essai.j0'), 'end_date', current_setting('essai.j30'),
            'availability_period', 'Sous 48 h', 'status', 'draft')::text,
        jsonb_build_array(jsonb_build_object('province_id', (SELECT id FROM public.provinces WHERE code = 'KIN'),
            'city_name', 'Kinshasa', 'expected_arrival_date', current_setting('essai.j10'),
            'order_deadline_date', current_setting('essai.j20'),
            'depots', jsonb_build_array(jsonb_build_object('name', 'Dépôt Lemba', 'commune', 'Lemba', 'address', '1re rue'))))::text));
$$;

-- ══ MP-1, D-12 et 046 ═════════════════════════════════════════════════════════════════════════
INSERT INTO resultats (controle, obtenu, ok)
SELECT 'MP1-01 Colonnes provinces.timezone et demand_responses.estimated_delivery_date présentes',
       count(*)::text, count(*) = 2
FROM information_schema.columns
WHERE table_schema = 'public' AND ((table_name = 'provinces' AND column_name = 'timezone')
   OR (table_name = 'demand_responses' AND column_name = 'estimated_delivery_date' AND data_type = 'date'));

INSERT INTO resultats (controle, obtenu, ok)
SELECT 'MP1-02 046 : 25 provinces renseignées (TSU vidée par l''essai), KIN = Kinshasa, HKT = Lubumbashi',
       count(*) FILTER (WHERE timezone IS NOT NULL) || ' ; KIN ' || max(timezone) FILTER (WHERE code = 'KIN') || ' ; HKT ' || max(timezone) FILTER (WHERE code = 'HKT'),
       count(*) FILTER (WHERE timezone IS NOT NULL) = 25
       AND max(timezone) FILTER (WHERE code = 'KIN') = 'Africa/Kinshasa'
       AND max(timezone) FILTER (WHERE code = 'HKT') = 'Africa/Lubumbashi'
FROM public.provinces;

DO $$ BEGIN
  UPDATE public.provinces SET timezone = 'Mars/Olympus' WHERE code = 'KIN';
  PERFORM set_config('essai.t03', 'accepté', true);
EXCEPTION WHEN OTHERS THEN PERFORM set_config('essai.t03', SQLERRM, true); END $$;
INSERT INTO resultats (controle, obtenu, ok)
VALUES ('MP1-03 Fuseau inconnu refusé par le déclencheur', current_setting('essai.t03'), current_setting('essai.t03') LIKE 'Fuseau horaire inconnu : Mars/Olympus%');

CREATE TEMP TABLE instants (n int, instant timestamptz, saisie date);
INSERT INTO instants VALUES
  (1, '2026-12-01 21:59:59+00', '2026-12-01'), (2, '2026-12-01 22:00:00+00', '2026-12-01'),
  (3, '2026-12-01 22:59:59+00', '2026-12-01'), (4, '2026-12-01 23:00:00+00', '2026-12-01'),
  (5, '2026-12-01 23:00:00+00', '2026-12-02'), (6, '2026-12-31 22:00:00+00', '2026-12-31'),
  (7, '2026-12-31 23:00:00+00', '2026-12-31'), (8, '2027-01-01 00:00:00+00', '2026-12-31');
CREATE FUNCTION pg_temp.verdicts(p_zone text) RETURNS text LANGUAGE sql AS $$
    SELECT string_agg(CASE WHEN i.saisie >= public.local_date_at(p_zone, i.instant) THEN 'A' ELSE 'R' END, '' ORDER BY i.n) FROM instants i
$$;
INSERT INTO resultats (controle, obtenu, ok)
SELECT 'MP1-04 T1-T8 (fuseau UTC de session) : Kinshasa AAARAARR, Lubumbashi ARRRARRR',
       pg_temp.verdicts('Africa/Kinshasa') || ' / ' || pg_temp.verdicts('Africa/Lubumbashi'),
       pg_temp.verdicts('Africa/Kinshasa') = 'AAARAARR' AND pg_temp.verdicts('Africa/Lubumbashi') = 'ARRRARRR';
SET LOCAL TIME ZONE 'Pacific/Kiritimati';
INSERT INTO resultats (controle, obtenu, ok)
SELECT 'MP1-05 T1-T8 sous le fuseau de session UTC+14 : mêmes verdicts',
       pg_temp.verdicts('Africa/Kinshasa') || ' / ' || pg_temp.verdicts('Africa/Lubumbashi'),
       pg_temp.verdicts('Africa/Kinshasa') = 'AAARAARR' AND pg_temp.verdicts('Africa/Lubumbashi') = 'ARRRARRR';
SET LOCAL TIME ZONE 'Etc/GMT+12';
INSERT INTO resultats (controle, obtenu, ok)
SELECT 'MP1-06 T1-T8 sous le fuseau de session UTC-12 : mêmes verdicts',
       pg_temp.verdicts('Africa/Kinshasa') || ' / ' || pg_temp.verdicts('Africa/Lubumbashi'),
       pg_temp.verdicts('Africa/Kinshasa') = 'AAARAARR' AND pg_temp.verdicts('Africa/Lubumbashi') = 'ARRRARRR';
SET LOCAL TIME ZONE 'UTC';

INSERT INTO resultats (controle, obtenu, ok)
SELECT 'MP1-07 company_local_today : A = date de Kinshasa ; C (sans fuseau) = vide ; anon sans droit',
       a || ' ; ' || c || ' ; anon ' || has_function_privilege('anon', 'public.company_local_today(uuid)', 'EXECUTE'),
       a = current_setting('essai.k0') AND c = '∅' AND NOT has_function_privilege('anon', 'public.company_local_today(uuid)', 'EXECUTE')
FROM (SELECT pg_temp.essai('00000000-0450-4000-8000-0000000000a1', $q$SELECT public.company_local_today('00000000-0450-4000-9000-0000000000a1')::text$q$) AS a,
             pg_temp.essai('00000000-0450-4000-8000-0000000000c1', $q$SELECT public.company_local_today('00000000-0450-4000-9000-0000000000c1')::text$q$) AS c) s;

CREATE FUNCTION pg_temp.proposer(p_user uuid, p_demande text, p_societe text, p_production text, p_date text) RETURNS text LANGUAGE sql AS $$
    SELECT pg_temp.essai(p_user, format(
        'INSERT INTO public.demand_responses (demand_id, company_id, production_id, proposed_quantity, unit_price, status, estimated_delivery_date) VALUES (%L, %L, %L, 5, 100, ''proposed'', %L::date) RETURNING ''accepté''',
        p_demande, p_societe, p_production, p_date));
$$;
INSERT INTO resultats (controle, obtenu, ok)
SELECT 'MP1-08 Société A : date de la veille (Kinshasa) refusée', r, r LIKE '%La date de livraison estimée ne peut pas être antérieure à aujourd''hui.%'
FROM (SELECT pg_temp.proposer('00000000-0450-4000-8000-0000000000a1', '00000000-0450-4000-d000-000000000001',
        '00000000-0450-4000-9000-0000000000a1', '00000000-0450-4000-c000-0000000000a1', current_setting('essai.km1')) AS r) s;
INSERT INTO resultats (controle, obtenu, ok)
SELECT 'MP1-09 Société A : date du jour (Kinshasa) acceptée', r, r = 'accepté'
FROM (SELECT pg_temp.proposer('00000000-0450-4000-8000-0000000000a1', '00000000-0450-4000-d000-000000000001',
        '00000000-0450-4000-9000-0000000000a1', '00000000-0450-4000-c000-0000000000a1', current_setting('essai.k0')) AS r) s;
INSERT INTO resultats (controle, obtenu, ok)
SELECT 'MP1-10 Société A : sans date acceptée', r, r = 'accepté'
FROM (SELECT pg_temp.proposer('00000000-0450-4000-8000-0000000000a1', '00000000-0450-4000-d000-000000000002',
        '00000000-0450-4000-9000-0000000000a1', '00000000-0450-4000-c000-0000000000a1', NULL) AS r) s;
-- Proposition sur DG3, puis date rendue passée par une opération technique (hors client).
SELECT pg_temp.proposer('00000000-0450-4000-8000-0000000000a1', '00000000-0450-4000-d000-000000000003',
        '00000000-0450-4000-9000-0000000000a1', '00000000-0450-4000-c000-0000000000a1', current_setting('essai.k5'));
UPDATE public.demand_responses SET estimated_delivery_date = current_setting('essai.km3')::date
WHERE demand_id = '00000000-0450-4000-d000-000000000003';
INSERT INTO resultats (controle, obtenu, ok)
SELECT 'MP1-11 Date passée inchangée : modification de la quantité acceptée', r, r = '1'
FROM (SELECT pg_temp.essai('00000000-0450-4000-8000-0000000000a1', $q$WITH u AS (UPDATE public.demand_responses SET proposed_quantity = 6 WHERE demand_id = '00000000-0450-4000-d000-000000000003' RETURNING 1) SELECT count(*)::text FROM u$q$) AS r) s;
INSERT INTO resultats (controle, obtenu, ok)
SELECT 'MP1-12 Date changée vers la veille : refusée', r, r LIKE '%antérieure à aujourd''hui%'
FROM (SELECT pg_temp.essai('00000000-0450-4000-8000-0000000000a1', format($q$WITH u AS (UPDATE public.demand_responses SET estimated_delivery_date = %L::date WHERE demand_id = '00000000-0450-4000-d000-000000000003' RETURNING 1) SELECT count(*)::text FROM u$q$, current_setting('essai.km1'))) AS r) s;
INSERT INTO resultats (controle, obtenu, ok)
SELECT 'MP1-13 Société C (province sans fuseau) : date refusée avec message, sans date acceptée', r1 || ' | ' || r2,
       r1 LIKE '%le fuseau horaire de la province de votre société n''est pas renseigné%' AND r2 = 'accepté'
FROM (SELECT pg_temp.proposer('00000000-0450-4000-8000-0000000000c1', '00000000-0450-4000-d000-000000000004',
        '00000000-0450-4000-9000-0000000000c1', '00000000-0450-4000-c000-0000000000c1', current_setting('essai.k5')) AS r1,
             pg_temp.proposer('00000000-0450-4000-8000-0000000000c1', '00000000-0450-4000-d000-000000000005',
        '00000000-0450-4000-9000-0000000000c1', '00000000-0450-4000-c000-0000000000c1', NULL) AS r2) s;
INSERT INTO resultats (controle, obtenu, ok)
SELECT 'MP1-14 Revendeur : écriture directe d''une proposition refusée', r, r LIKE 'ERREUR%'
FROM (SELECT pg_temp.proposer('00000000-0450-4000-8000-000000000011', '00000000-0450-4000-d000-000000000004',
        '00000000-0450-4000-9000-0000000000a1', '00000000-0450-4000-c000-0000000000a1', current_setting('essai.k5')) AS r) s;
SET LOCAL TIME ZONE 'Pacific/Kiritimati';
INSERT INTO resultats (controle, obtenu, ok)
SELECT 'MP1-15 Fuseau de session UTC+14 (en-tête Prefer: timezone) : veille de Kinshasa toujours refusée', r, r LIKE '%antérieure à aujourd''hui%'
FROM (SELECT pg_temp.proposer('00000000-0450-4000-8000-0000000000a1', '00000000-0450-4000-d000-000000000004',
        '00000000-0450-4000-9000-0000000000a1', '00000000-0450-4000-c000-0000000000a1', current_setting('essai.km1')) AS r) s;
SET LOCAL TIME ZONE 'UTC';

-- ══ D-26 (047) ════════════════════════════════════════════════════════════════════════════════
INSERT INTO resultats (controle, obtenu, ok)
SELECT 'D26-01 Société A : insertion directe d''une campagne refusée (42501)', r,
       r LIKE 'ERREUR 42501 : Une campagne se crée uniquement par le formulaire de création de campagne.%'
FROM (SELECT pg_temp.essai('00000000-0450-4000-8000-0000000000a1', $q$INSERT INTO public.campaigns (company_id, production_id, product_id, title, marketable_quantity, unit, unit_price, currency, start_date, status) VALUES ('00000000-0450-4000-9000-0000000000a1', '00000000-0450-4000-c000-0000000000a1', '00000000-0450-4000-b000-000000000001', 'Directe', 5, 'tonne', 10, 'USD', (now() AT TIME ZONE 'UTC')::date, 'draft') RETURNING 'accepté'$q$) AS r) s;

SELECT set_config('essai.c1', split_part(pg_temp.brouillon('Brouillon D-26 n° 1'), '|', 1), true) IS NOT NULL;
SELECT set_config('essai.c1r', pg_temp.brouillon('Brouillon D-26 n° 2'), true) IS NOT NULL;
SELECT set_config('essai.c2', split_part(current_setting('essai.c1r'), '|', 1), true) IS NOT NULL;
SELECT set_config('essai.c3', split_part(pg_temp.brouillon('Brouillon D-26 n° 3'), '|', 1), true) IS NOT NULL;
INSERT INTO resultats (controle, obtenu, ok)
SELECT 'D26-02 Création par MP-4 acceptée, réglage effacé après l''insertion', current_setting('essai.c1r'),
       current_setting('essai.c1r') ~ '^[0-9a-f-]{36}\|$'
       AND (SELECT count(*) FROM public.campaigns WHERE id::text IN (current_setting('essai.c1'), current_setting('essai.c2'), current_setting('essai.c3')) AND status = 'draft') = 3;

DO $$ BEGIN
  INSERT INTO public.campaigns (company_id, production_id, product_id, title, marketable_quantity, unit, unit_price, currency, start_date, status)
  VALUES ('00000000-0450-4000-9000-0000000000a1', '00000000-0450-4000-c000-0000000000a1', '00000000-0450-4000-b000-000000000001', 'Technique', 5, 'tonne', 10, 'USD', (now() AT TIME ZONE 'UTC')::date, 'draft');
  PERFORM set_config('essai.d03', 'accepté', true);
EXCEPTION WHEN OTHERS THEN PERFORM set_config('essai.d03', SQLERRM, true); END $$;
INSERT INTO resultats (controle, obtenu, ok)
VALUES ('D26-03 Opération technique (rôle propriétaire) : insertion directe non concernée', current_setting('essai.d03'), current_setting('essai.d03') = 'accepté');

INSERT INTO resultats (controle, obtenu, ok)
SELECT 'D26-04 Revendeur : ouverture impossible (RLS), aucune notification', r, r = '0 ligne(s) ; avant validation : 0 ; après : 0'
FROM (SELECT pg_temp.ouvrir('00000000-0450-4000-8000-000000000011', current_setting('essai.c1')::uuid) AS r) s;
INSERT INTO resultats (controle, obtenu, ok)
SELECT 'D26-05 Société A : ouverture du brouillon, notification à la validation de la transaction (0 avant, 1 après)', r,
       r = '1 ligne(s) ; avant validation : 0 ; après : 1'
FROM (SELECT pg_temp.ouvrir('00000000-0450-4000-8000-0000000000a1', current_setting('essai.c1')::uuid) AS r) s;
INSERT INTO resultats (controle, obtenu, ok)
SELECT 'D26-06 Second appel de la notification (comme le Web et le mobile) : aucun doublon', r || ' ; notifications : ' || n, n = 1
FROM (SELECT pg_temp.essai('00000000-0450-4000-8000-0000000000a1', format('SELECT public.notify_resellers_on_campaign_opened(%L::uuid)::text', current_setting('essai.c1'))) AS r,
             (SELECT count(*) FROM public.notifications WHERE type = 'CAMPAGNE_OUVERTE' AND related_entity_id = current_setting('essai.c1')::uuid) AS n) s;
INSERT INTO resultats (controle, obtenu, ok)
SELECT 'D26-07 Ouverture sans utilisateur (maintenance) : acceptée, aucune notification', r, r = '1 ligne(s) ; avant validation : 0 ; après : 0'
FROM (SELECT pg_temp.ouvrir(NULL, current_setting('essai.c2')::uuid) AS r) s;
INSERT INTO resultats (controle, obtenu, ok)
SELECT 'D26-08 Droits : gardes non exécutables par les clients ; MP-4 inchangée (authenticated seul)',
       has_function_privilege('authenticated', 'public.guard_campaign_insert_path()', 'EXECUTE') || ' ; '
       || has_function_privilege('authenticated', 'public.notify_on_campaign_activation()', 'EXECUTE') || ' ; '
       || has_function_privilege('anon', 'public.create_campaign_with_destinations(uuid, jsonb, uuid[], jsonb)', 'EXECUTE') || ' ; '
       || has_function_privilege('authenticated', 'public.create_campaign_with_destinations(uuid, jsonb, uuid[], jsonb)', 'EXECUTE'),
       NOT has_function_privilege('authenticated', 'public.guard_campaign_insert_path()', 'EXECUTE')
       AND NOT has_function_privilege('authenticated', 'public.notify_on_campaign_activation()', 'EXECUTE')
       AND NOT has_function_privilege('anon', 'public.create_campaign_with_destinations(uuid, jsonb, uuid[], jsonb)', 'EXECUTE')
       AND has_function_privilege('authenticated', 'public.create_campaign_with_destinations(uuid, jsonb, uuid[], jsonb)', 'EXECUTE');
INSERT INTO resultats (controle, obtenu, ok)
SELECT 'D26-09 Déclencheur de notification différé (DEFERRABLE INITIALLY DEFERRED)',
       tgdeferrable || ' / ' || tginitdeferred, tgdeferrable AND tginitdeferred
FROM pg_trigger WHERE tgname = 'trg_notify_on_campaign_activation';

-- ══ 048 : accents ══════════════════════════════════════════════════════════════════════════════
SELECT set_config('essai.dest1', (SELECT id::text FROM public.campaign_destinations WHERE campaign_id = current_setting('essai.c1')::uuid LIMIT 1), true) IS NOT NULL;
INSERT INTO resultats (controle, obtenu, ok)
SELECT 'ACC-01 Date limite modifiée : « Date limite mise à jour. »', r, r = 'Date limite mise à jour.'
FROM (SELECT pg_temp.essai('00000000-0450-4000-8000-0000000000a1', format('SELECT r.message FROM public.update_destination_order_deadline(%L::uuid, %L::date) r', current_setting('essai.dest1'), current_setting('essai.j25'))) AS r) s;
INSERT INTO resultats (controle, obtenu, ok)
SELECT 'ACC-02 Revendeur : report de date refusé « Action non autorisée »', r, r LIKE '%Action non autorisée'
FROM (SELECT pg_temp.essai('00000000-0450-4000-8000-000000000011', format('SELECT r.message FROM public.update_destination_arrival_date(%L::uuid, %L::date) r', current_setting('essai.dest1'), current_setting('essai.j20'))) AS r) s;
INSERT INTO resultats (controle, obtenu, ok)
SELECT 'ACC-03 Plus aucun texte sans accent dans les deux fonctions', count(*)::text, count(*) = 0
FROM pg_proc p
WHERE p.pronamespace = 'public'::regnamespace
  AND p.proname IN ('update_destination_arrival_date', 'update_destination_order_deadline')
  -- « DESTINATION_FERMEE » est un code de type de notification (contrainte de la table), pas un texte.
  AND (p.prosrc ~ '(autorisee|Arrivee|prevue|reportee|modifiee|succes \(|notifie\(s\)|fermee a |desormais|cloturees|Destination FERMEE|mise a jour)');

-- ══ 049 ════════════════════════════════════════════════════════════════════════════════════════
INSERT INTO resultats (controle, obtenu, ok)
SELECT 'A5-01 resellers.reseller_type : plus de défaut, NOT NULL conservé', coalesce(column_default, '∅') || ' ; ' || is_nullable,
       column_default IS NULL AND is_nullable = 'NO'
FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'resellers' AND column_name = 'reseller_type';

-- ══ Lot 4B (050) ═══════════════════════════════════════════════════════════════════════════════
CREATE FUNCTION pg_temp.tendance(p_user uuid, p_societe text) RETURNS text LANGUAGE sql AS $$
    SELECT pg_temp.essai(p_user, format(
        $f$SELECT coalesce(string_agg(t.perimetre || ':' || t.demand_count || ':' || trim_scale(t.total_quantity), ',' ORDER BY t.perimetre), 'aucune') FROM public.company_demand_trend(%L::uuid) t WHERE t.product_id = '00000000-0450-4000-b000-000000000002' AND t.mois = to_char(now() AT TIME ZONE 'Africa/Kinshasa', 'YYYY-MM')$f$, p_societe));
$$;
INSERT INTO resultats (controle, obtenu, ok)
SELECT 'UX4B-01 Société A : actives 3 demandes (13 t), historique 5 (20 t) ; ciblées sur B, production de B, hors fenêtre exclues', r,
       r = 'actives:3:13,historique:5:20'
FROM (SELECT pg_temp.tendance('00000000-0450-4000-8000-0000000000a1', '00000000-0450-4000-9000-0000000000a1') AS r) s;
INSERT INTO resultats (controle, obtenu, ok)
SELECT 'UX4B-02 Revendeur refusé', r, r LIKE 'ERREUR 42501 : Accès réservé aux membres de la société.%'
FROM (SELECT pg_temp.tendance('00000000-0450-4000-8000-000000000011', '00000000-0450-4000-9000-0000000000a1') AS r) s;
INSERT INTO resultats (controle, obtenu, ok)
SELECT 'UX4B-03 Administration refusée', r, r LIKE 'ERREUR 42501 : Accès réservé aux membres de la société.%'
FROM (SELECT pg_temp.tendance('00000000-0450-4000-8000-0000000000e1', '00000000-0450-4000-9000-0000000000a1') AS r) s;
INSERT INTO resultats (controle, obtenu, ok)
SELECT 'UX4B-04 Société B sur la société A refusée', r, r LIKE 'ERREUR 42501 : Accès réservé aux membres de la société.%'
FROM (SELECT pg_temp.tendance('00000000-0450-4000-8000-0000000000b1', '00000000-0450-4000-9000-0000000000a1') AS r) s;
INSERT INTO resultats (controle, obtenu, ok)
SELECT 'UX4B-05 Visiteur : aucun droit d''exécution', r || ' ; ' || has_function_privilege('anon', 'public.company_demand_trend(uuid)', 'EXECUTE'),
       r LIKE 'ERREUR 42501%' AND NOT has_function_privilege('anon', 'public.company_demand_trend(uuid)', 'EXECUTE')
FROM (SELECT pg_temp.tendance(NULL, '00000000-0450-4000-9000-0000000000a1') AS r) s;
INSERT INTO resultats (controle, obtenu, ok)
SELECT 'UX4B-06 Sortie minimale : périmètre, mois, produit, unité, nombre, quantité ; SECURITY DEFINER, search_path vide',
       array_to_string(p.proargnames, ',') || ' ; ' || p.prosecdef || ' ; ' || array_to_string(p.proconfig, ','),
       array_to_string(p.proargnames, ',') = 'p_company_id,perimetre,mois,product_id,product_name,unit,demand_count,total_quantity'
       AND p.prosecdef AND array_to_string(p.proconfig, ',') = 'search_path=""'
FROM pg_proc p WHERE p.oid = 'public.company_demand_trend(uuid)'::regprocedure;
INSERT INTO resultats (controle, obtenu, ok)
SELECT 'UX4B-07 Société C (province sans fuseau) : calcul possible', r, r NOT LIKE 'ERREUR%'
FROM (SELECT pg_temp.tendance('00000000-0450-4000-8000-0000000000c1', '00000000-0450-4000-9000-0000000000c1') AS r) s;
SET LOCAL session_replication_role = replica;
INSERT INTO public.demands (reseller_id, demand_type, product_id, quantity, unit, country_id, province_id, status)
SELECT '00000000-0450-4000-8000-000000000011', 'general', '00000000-0450-4000-b000-000000000002', 1, 'tonne', p.country_id, p.id, 'cancelled'
FROM public.provinces p, generate_series(1, 600) WHERE p.code = 'KIN';
SET LOCAL session_replication_role = origin;
INSERT INTO resultats (controle, obtenu, ok)
SELECT 'UX4B-08 Plus de 500 demandes : historique 605 (620 t), actives inchangées', r, r = 'actives:3:13,historique:605:620'
FROM (SELECT pg_temp.tendance('00000000-0450-4000-8000-0000000000a1', '00000000-0450-4000-9000-0000000000a1') AS r) s;

-- ══ MP-7b (052) ════════════════════════════════════════════════════════════════════════════════
CREATE FUNCTION pg_temp.deposer(p_user uuid, p_chemin text) RETURNS text LANGUAGE sql AS $$
    SELECT pg_temp.essai(p_user, format('INSERT INTO storage.objects (bucket_id, name, owner) VALUES (''public-assets'', %L, %L::uuid) RETURNING ''accepté''', p_chemin, p_user));
$$;
INSERT INTO resultats (controle, obtenu, ok)
SELECT 'MP7B-01 Société A : logo dans son dossier accepté', r, r = 'accepté'
FROM (SELECT pg_temp.deposer('00000000-0450-4000-8000-0000000000a1', 'logos/00000000-0450-4000-9000-0000000000a1/essai.png') AS r) s;
INSERT INTO resultats (controle, obtenu, ok)
SELECT 'MP7B-02 Société A : photo de production dans le dossier de B refusée', r, r LIKE 'ERREUR 42501%'
FROM (SELECT pg_temp.deposer('00000000-0450-4000-8000-0000000000a1', 'productions/00000000-0450-4000-9000-0000000000b1/essai.png') AS r) s;
INSERT INTO resultats (controle, obtenu, ok)
SELECT 'MP7B-03 Segment qui n''est pas un identifiant : refus sans erreur de conversion', r, r LIKE 'ERREUR 42501%'
FROM (SELECT pg_temp.deposer('00000000-0450-4000-8000-0000000000a1', 'company-products/pas-un-identifiant/essai.png') AS r) s;
INSERT INTO resultats (controle, obtenu, ok)
SELECT 'MP7B-04 Ancien chemin sans société (logos/fichier) refusé', r, r LIKE 'ERREUR 42501%'
FROM (SELECT pg_temp.deposer('00000000-0450-4000-8000-0000000000a1', 'logos/essai.png') AS r) s;
INSERT INTO resultats (controle, obtenu, ok)
SELECT 'MP7B-05 Catalogue : société refusée, administration acceptée', r1 || ' | ' || r2, r1 LIKE 'ERREUR 42501%' AND r2 = 'accepté'
FROM (SELECT pg_temp.deposer('00000000-0450-4000-8000-0000000000a1', 'catalog/essai-a.png') AS r1,
             pg_temp.deposer('00000000-0450-4000-8000-0000000000e1', 'catalog/essai-e.png') AS r2) s;
INSERT INTO resultats (controle, obtenu, ok)
SELECT 'MP7B-06 Revendeur : dépôt dans le dossier de A refusé', r, r LIKE 'ERREUR 42501%'
FROM (SELECT pg_temp.deposer('00000000-0450-4000-8000-000000000011', 'logos/00000000-0450-4000-9000-0000000000a1/r.png') AS r) s;

-- ══ D-23 (051) ═════════════════════════════════════════════════════════════════════════════════
INSERT INTO resultats (controle, obtenu, ok)
SELECT 'D23-01 Visiteur : aucun droit d''exécution ni de lecture',
       has_function_privilege('anon', 'public.request_account_deletion(text)', 'EXECUTE') || ' ; '
       || has_function_privilege('anon', 'public.process_account_deletion(uuid, text, text)', 'EXECUTE') || ' ; '
       || has_table_privilege('anon', 'public.account_deletion_requests', 'SELECT'),
       NOT has_function_privilege('anon', 'public.request_account_deletion(text)', 'EXECUTE')
       AND NOT has_function_privilege('anon', 'public.process_account_deletion(uuid, text, text)', 'EXECUTE')
       AND NOT has_table_privilege('anon', 'public.account_deletion_requests', 'SELECT');
SELECT set_config('essai.q1', pg_temp.essai('00000000-0450-4000-8000-000000000012', $q$SELECT public.request_account_deletion('Je cesse mon activité')::text$q$), true) IS NOT NULL;
INSERT INTO resultats (controle, obtenu, ok)
SELECT 'D23-02 R2 demande la suppression ; seconde demande refusée', current_setting('essai.q1') || ' | ' || r,
       current_setting('essai.q1') ~ '^[0-9a-f-]{36}$' AND r LIKE '%déjà en cours de traitement%'
FROM (SELECT pg_temp.essai('00000000-0450-4000-8000-000000000012', $q$SELECT public.request_account_deletion(NULL)::text$q$) AS r) s;
INSERT INTO resultats (controle, obtenu, ok)
SELECT 'D23-03 Lecture : R2 voit sa demande, R1 aucune, l''administration la voit', r2 || ' ; ' || r1 || ' ; ' || ra,
       r2 = '1' AND r1 = '0' AND ra::int >= 1
FROM (SELECT pg_temp.essai('00000000-0450-4000-8000-000000000012', 'SELECT count(*)::text FROM public.account_deletion_requests') AS r2,
             pg_temp.essai('00000000-0450-4000-8000-000000000011', 'SELECT count(*)::text FROM public.account_deletion_requests') AS r1,
             pg_temp.essai('00000000-0450-4000-8000-0000000000e1', 'SELECT count(*)::text FROM public.account_deletion_requests') AS ra) s;
INSERT INTO resultats (controle, obtenu, ok)
SELECT 'D23-04 Écriture directe dans la table refusée', r, r LIKE 'ERREUR 42501%'
FROM (SELECT pg_temp.essai('00000000-0450-4000-8000-000000000011', $q$INSERT INTO public.account_deletion_requests (user_id) VALUES ('00000000-0450-4000-8000-000000000011') RETURNING 'accepté'$q$) AS r) s;
INSERT INTO resultats (controle, obtenu, ok)
SELECT 'D23-05 Traitement par un non-administrateur refusé', r, r LIKE 'ERREUR 42501 : Action réservée à l''administration.%'
FROM (SELECT pg_temp.essai('00000000-0450-4000-8000-0000000000a1', format('SELECT public.process_account_deletion(%L::uuid, ''process'', NULL)', current_setting('essai.q1'))) AS r) s;
-- Appels à effet enchaînés par des instructions successives (ordre garanti).
SELECT set_config('essai.r6a', pg_temp.essai('00000000-0450-4000-8000-0000000000e1', format('SELECT public.process_account_deletion(%L::uuid, ''reject'', NULL)', current_setting('essai.q1'))), true) IS NOT NULL;
SELECT set_config('essai.r6b', pg_temp.essai('00000000-0450-4000-8000-0000000000e1', format('SELECT public.process_account_deletion(%L::uuid, ''reject'', ''Commande à livrer d''''abord'')', current_setting('essai.q1'))), true) IS NOT NULL;
INSERT INTO resultats (controle, obtenu, ok)
SELECT 'D23-06 Refus sans motif refusé, refus motivé accepté', current_setting('essai.r6a') || ' | ' || current_setting('essai.r6b'),
       current_setting('essai.r6a') LIKE '%Indiquez le motif du refus.%' AND current_setting('essai.r6b') = 'Demande refusée.';
SELECT set_config('essai.q2', pg_temp.essai('00000000-0450-4000-8000-000000000012', 'SELECT public.request_account_deletion(NULL)::text'), true) IS NOT NULL;
SELECT set_config('essai.r7', pg_temp.essai('00000000-0450-4000-8000-000000000012', 'SELECT public.cancel_account_deletion_request()::text'), true) IS NOT NULL;
INSERT INTO resultats (controle, obtenu, ok)
SELECT 'D23-07 Nouvelle demande puis annulation par R2', current_setting('essai.q2') || ' | ' || current_setting('essai.r7') || ' ; statut ' || r.status,
       current_setting('essai.r7') = 'true' AND r.status = 'cancelled'
FROM public.account_deletion_requests r WHERE r.id::text = current_setting('essai.q2');
SELECT set_config('essai.q3', pg_temp.essai('00000000-0450-4000-8000-000000000012', 'SELECT public.request_account_deletion(NULL)::text'), true) IS NOT NULL;
SELECT set_config('essai.p3', pg_temp.essai('00000000-0450-4000-8000-0000000000e1', format('SELECT public.process_account_deletion(%L::uuid, ''process'', NULL)', current_setting('essai.q3'))), true) IS NOT NULL;
INSERT INTO resultats (controle, obtenu, ok)
SELECT 'D23-08 Traitement de R2 : message de réussite', current_setting('essai.p3'),
       current_setting('essai.p3') = 'Compte anonymisé et bloqué ; historique commercial conservé.';
INSERT INTO resultats (controle, obtenu, ok)
SELECT 'D23-09 R2 : profil et fiche revendeur anonymisés',
       pr.full_name || ' ; ' || coalesce(pr.phone, '∅') || ' ; ' || r.business_name || ' ; ' || coalesce(r.delivery_address, '∅') || ' ; ' || coalesce(r.city, '∅'),
       pr.full_name = 'Compte supprimé' AND pr.phone IS NULL AND r.business_name = 'Compte supprimé' AND r.delivery_address IS NULL AND r.city IS NULL
FROM public.profiles pr JOIN public.resellers r ON r.id = pr.id WHERE pr.id = '00000000-0450-4000-8000-000000000012';
INSERT INTO resultats (controle, obtenu, ok)
SELECT 'D23-10 R2 : demande active annulée, demande convertie conservée, notes effacées',
       string_agg(d.status || ':' || coalesce(d.notes, '∅'), ', ' ORDER BY d.id),
       string_agg(d.status || ':' || coalesce(d.notes, '∅'), ', ' ORDER BY d.id) = 'cancelled:∅, converted:∅'
FROM public.demands d WHERE d.reseller_id = '00000000-0450-4000-8000-000000000012';
INSERT INTO resultats (controle, obtenu, ok)
SELECT 'D23-11 R2 : notifications supprimées', count(*)::text, count(*) = 0
FROM public.notifications WHERE user_id = '00000000-0450-4000-8000-000000000012';
INSERT INTO resultats (controle, obtenu, ok)
SELECT 'D23-12 R2 : connexion bloquée, adresse remplacée, téléphone et métadonnées effacés',
       coalesce(u.banned_until::text, '∅') || ' ; ' || u.email || ' ; ' || coalesce(u.phone, '∅') || ' ; ' || u.raw_user_meta_data::text,
       u.banned_until = 'infinity' AND u.email = 'supprime-00000000-0450-4000-8000-000000000012@radiza.invalid'
       AND u.phone IS NULL AND u.raw_user_meta_data = '{}'::jsonb
FROM auth.users u WHERE u.id = '00000000-0450-4000-8000-000000000012';
INSERT INTO resultats (controle, obtenu, ok)
SELECT 'D23-13 R2 : identité réduite à l''identifiant, sessions et jetons supprimés',
       (SELECT string_agg(identity_data::text, ',') FROM auth.identities WHERE user_id = '00000000-0450-4000-8000-000000000012')
       || ' ; sessions ' || (SELECT count(*) FROM auth.sessions WHERE user_id = '00000000-0450-4000-8000-000000000012')
       || ' ; jetons ' || (SELECT count(*) FROM auth.refresh_tokens WHERE user_id = '00000000-0450-4000-8000-000000000012'),
       (SELECT bool_and(identity_data = '{"sub":"00000000-0450-4000-8000-000000000012"}'::jsonb) FROM auth.identities WHERE user_id = '00000000-0450-4000-8000-000000000012')
       AND (SELECT count(*) FROM auth.sessions WHERE user_id = '00000000-0450-4000-8000-000000000012') = 0
       AND (SELECT count(*) FROM auth.refresh_tokens WHERE user_id = '00000000-0450-4000-8000-000000000012') = 0;
INSERT INTO resultats (controle, obtenu, ok)
SELECT 'D23-14 Demande traitée et tracée dans le journal d''audit',
       r.status || ' ; ' || (SELECT count(*) FROM public.audit_logs a WHERE a.entity_id = r.id AND a.action = 'ACCOUNT_DELETION_PROCESSED'),
       r.status = 'processed' AND r.processed_by = '00000000-0450-4000-8000-0000000000e1'
       AND (SELECT count(*) FROM public.audit_logs a WHERE a.entity_id = r.id AND a.action = 'ACCOUNT_DELETION_PROCESSED') = 1
FROM public.account_deletion_requests r WHERE r.id::text = current_setting('essai.q3');
SELECT set_config('essai.q4', pg_temp.essai('00000000-0450-4000-8000-000000000013', 'SELECT public.request_account_deletion(NULL)::text'), true) IS NOT NULL;
INSERT INTO resultats (controle, obtenu, ok)
SELECT 'D23-15 R3 (commande en cours) : traitement refusé, rien modifié', r || ' ; nom ' || pr.full_name,
       r LIKE '%Suppression impossible pour le moment : commandes du revendeur non livrées ni annulées%'
       AND pr.full_name = 'Essai 3b revendeur R3 (commande en cours)'
FROM (SELECT pg_temp.essai('00000000-0450-4000-8000-0000000000e1', format('SELECT public.process_account_deletion(%L::uuid, ''process'', NULL)', current_setting('essai.q4'))) AS r) s,
     public.profiles pr WHERE pr.id = '00000000-0450-4000-8000-000000000013';
SELECT set_config('essai.q5', pg_temp.essai('00000000-0450-4000-8000-0000000000d1', 'SELECT public.request_account_deletion(NULL)::text'), true) IS NOT NULL;
SELECT set_config('essai.p5', pg_temp.essai('00000000-0450-4000-8000-0000000000e1', format('SELECT public.process_account_deletion(%L::uuid, ''process'', NULL)', current_setting('essai.q5'))), true) IS NOT NULL;
INSERT INTO resultats (controle, obtenu, ok)
SELECT 'D23-16 Société X (dernier membre, sans activité) : désactivée et conservée, rattachement retiré',
       current_setting('essai.p5') || ' ; active ' || c.is_active || ' ; nom ' || c.name || ' ; membres ' || (SELECT count(*) FROM public.company_members m WHERE m.company_id = c.id),
       current_setting('essai.p5') LIKE 'Compte anonymisé%' AND NOT c.is_active AND c.name = 'essai-3b-x'
       AND (SELECT count(*) FROM public.company_members m WHERE m.company_id = c.id) = 0
FROM public.companies c WHERE c.id = '00000000-0450-4000-9000-0000000000d1';
INSERT INTO resultats (controle, obtenu, ok)
SELECT 'D23-17 Administrateur : sa propre demande refusée', r, r LIKE '%Un compte administrateur ne peut pas être supprimé%'
FROM (SELECT pg_temp.essai('00000000-0450-4000-8000-0000000000e1', 'SELECT public.request_account_deletion(NULL)::text') AS r) s;

-- ══ D-26 : atomicité (en dernier : remplace localement la fonction de notification) ═════════════
CREATE OR REPLACE FUNCTION public.notify_resellers_on_campaign_opened(p_campaign_id uuid)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp
AS $f$ BEGIN RAISE EXCEPTION 'Panne simulée de la notification.'; END; $f$;
INSERT INTO resultats (controle, obtenu, ok)
SELECT 'D26-10 Notification en échec : ouverture annulée, brouillon conservé', r || ' ; statut ' || c.status,
       r = 'ERREUR : Panne simulée de la notification.' AND c.status = 'draft'
FROM (SELECT pg_temp.ouvrir('00000000-0450-4000-8000-0000000000a1', current_setting('essai.c3')::uuid) AS r) s,
     public.campaigns c WHERE c.id = current_setting('essai.c3')::uuid;

SELECT CASE WHEN ok THEN 'OK     ' ELSE 'ECHEC  ' END || controle || '  →  ' || coalesce(obtenu, '∅') AS resultat FROM resultats ORDER BY n;
SELECT 'BILAN : ' || count(*) FILTER (WHERE ok) || '/' || count(*) AS bilan FROM resultats;
ROLLBACK;
