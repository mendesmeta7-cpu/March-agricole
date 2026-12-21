-- ============================================================================
-- MP-4 (S-07) : création atomique d'une campagne par fonction — BASE LOCALE SEULEMENT
-- ============================================================================
-- À exécuter sur une base locale jetable reconstruite depuis les migrations du dépôt (banc du kit
-- D:\radiza-kits-supabase, base « depot »), avec un superutilisateur local. JAMAIS sur Supabase :
-- lignes d'essai (identifiants 00000000-0410-…), toutes annulées par le ROLLBACK final.
--
-- Joué avant MP-4 (fonction absente : contrôles en échec, sauf la non-régression de l'écriture
-- directe), puis après MP-4, puis après MP-3b (mêmes résultats attendus). Messages attendus : ceux de
-- createCampaignAction (src/lib/actions/campaigns.ts) et de campaignMinOrder.ts, sauf le message
-- nouveau du statut initial signalé dans l'en-tête de la migration.
-- Sortie : une ligne « OK » ou « ECHEC » par contrôle, puis « BILAN : n/N ».
-- ============================================================================
BEGIN;
SET LOCAL session_replication_role = replica;
INSERT INTO public.profiles (id, role, full_name, onboarding_status) VALUES
  ('00000000-0410-4000-8000-0000000000a1', 'company',  'Essai MP-4 société A', 'completed'),
  ('00000000-0410-4000-8000-0000000000b1', 'company',  'Essai MP-4 société B', 'completed'),
  ('00000000-0410-4000-8000-0000000000f1', 'company',  'Essai MP-4 créateur de C sans rattachement', 'completed'),
  ('00000000-0410-4000-8000-0000000000f2', 'company',  'Essai MP-4 compte société sans société', 'completed'),
  ('00000000-0410-4000-8000-0000000000c1', 'reseller', 'Essai MP-4 revendeur R1', 'completed'),
  ('00000000-0410-4000-8000-0000000000e1', 'admin',    'Essai MP-4 administration', 'completed');
INSERT INTO public.resellers (id, business_name, country_id, province_id, reseller_type)
SELECT '00000000-0410-4000-8000-0000000000c1', 'Revendeur MP-4 R1', p.country_id, p.id, 'retailer'
FROM (SELECT * FROM public.provinces ORDER BY id LIMIT 1) AS p;
INSERT INTO public.companies (id, name, slug, country_id, province_id, created_by, is_active)
SELECT x.id::uuid, x.nom, x.nom, p.country_id, p.id, x.auteur::uuid, TRUE
FROM (SELECT * FROM public.provinces ORDER BY id LIMIT 1) AS p,
     (VALUES ('00000000-0410-4000-9000-0000000000a1', 'essai-mp4-a', '00000000-0410-4000-8000-0000000000a1'),
             ('00000000-0410-4000-9000-0000000000b1', 'essai-mp4-b', '00000000-0410-4000-8000-0000000000b1'),
             ('00000000-0410-4000-9000-0000000000f1', 'essai-mp4-c', '00000000-0410-4000-8000-0000000000f1')) AS x(id, nom, auteur);
-- C n'a aucune ligne company_members (société antérieure au rattachement automatique).
INSERT INTO public.company_members (company_id, user_id, role) VALUES
  ('00000000-0410-4000-9000-0000000000a1', '00000000-0410-4000-8000-0000000000a1', 'owner'),
  ('00000000-0410-4000-9000-0000000000b1', '00000000-0410-4000-8000-0000000000b1', 'owner');
INSERT INTO public.products (id, name, category, is_global, is_active, created_by_company_id) VALUES
  ('00000000-0410-4000-b000-000000000001', 'Produit MP-4 global', 'essai', TRUE, TRUE, NULL);
INSERT INTO public.company_products (id, company_id, product_id, is_active) VALUES
  ('00000000-0410-4000-b000-0000000000a1', '00000000-0410-4000-9000-0000000000a1', '00000000-0410-4000-b000-000000000001', TRUE),
  ('00000000-0410-4000-b000-0000000000b1', '00000000-0410-4000-9000-0000000000b1', '00000000-0410-4000-b000-000000000001', TRUE),
  ('00000000-0410-4000-b000-0000000000f1', '00000000-0410-4000-9000-0000000000f1', '00000000-0410-4000-b000-000000000001', TRUE);
-- A : récoltée 100 t (publique) et en culture ; B : récoltée publique 80 t ; C : récoltée publique 50 t.
INSERT INTO public.productions (id, company_id, product_id, company_product_id, title, location_name, main_image_url,
                                period_start, expected_quantity, unit, status, is_public)
VALUES ('00000000-0410-4000-c000-0000000000a1', '00000000-0410-4000-9000-0000000000a1', '00000000-0410-4000-b000-000000000001', '00000000-0410-4000-b000-0000000000a1', 'A récoltée', 'essai', 'essai', '2026-01-01', 100, 'tonne', 'harvested', TRUE),
       ('00000000-0410-4000-c000-0000000000a2', '00000000-0410-4000-9000-0000000000a1', '00000000-0410-4000-b000-000000000001', '00000000-0410-4000-b000-0000000000a1', 'A en culture', 'essai', 'essai', '2026-01-01', 60, 'tonne', 'growing', TRUE),
       ('00000000-0410-4000-c000-0000000000b1', '00000000-0410-4000-9000-0000000000b1', '00000000-0410-4000-b000-000000000001', '00000000-0410-4000-b000-0000000000b1', 'B récoltée', 'essai', 'essai', '2026-01-01', 80, 'tonne', 'harvested', TRUE),
       ('00000000-0410-4000-c000-0000000000f1', '00000000-0410-4000-9000-0000000000f1', '00000000-0410-4000-b000-000000000001', '00000000-0410-4000-b000-0000000000f1', 'C récoltée', 'essai', 'essai', '2026-01-01', 50, 'tonne', 'harvested', TRUE);
-- Demande active de R1 sur la production récoltée de A, dans sa province (notification à l'ouverture).
INSERT INTO public.demands (id, reseller_id, demand_type, product_id, production_id, quantity, unit, country_id, province_id, status)
SELECT '00000000-0410-4000-d000-0000000000c1', '00000000-0410-4000-8000-0000000000c1', 'production',
       '00000000-0410-4000-b000-000000000001', '00000000-0410-4000-c000-0000000000a1', 5, 'tonne', p.country_id, p.id, 'active'
FROM (SELECT * FROM public.provinces ORDER BY id LIMIT 1) AS p;
SET LOCAL session_replication_role = origin;

CREATE TEMP TABLE resultats (n serial, controle text, obtenu text, ok boolean);
GRANT ALL ON resultats TO PUBLIC;
GRANT USAGE ON SEQUENCE resultats_n_seq TO PUBLIC;
SELECT set_config('essai.p1', (SELECT id::text FROM public.provinces ORDER BY id LIMIT 1), true) IS NOT NULL;
SELECT set_config('essai.p2', (SELECT id::text FROM public.provinces ORDER BY id DESC LIMIT 1), true) IS NOT NULL;
SELECT set_config('essai.p3', (SELECT id::text FROM public.provinces ORDER BY id LIMIT 1 OFFSET 1), true) IS NOT NULL;
SELECT set_config('essai.j0', to_char((now() AT TIME ZONE 'UTC')::date, 'YYYY-MM-DD'), true) IS NOT NULL;
SELECT set_config('essai.jm1', to_char((now() AT TIME ZONE 'UTC')::date - 1, 'YYYY-MM-DD'), true) IS NOT NULL;
SELECT set_config('essai.j5', to_char((now() AT TIME ZONE 'UTC')::date + 5, 'YYYY-MM-DD'), true) IS NOT NULL;
SELECT set_config('essai.j10', to_char((now() AT TIME ZONE 'UTC')::date + 10, 'YYYY-MM-DD'), true) IS NOT NULL;
SELECT set_config('essai.j20', to_char((now() AT TIME ZONE 'UTC')::date + 20, 'YYYY-MM-DD'), true) IS NOT NULL;
SELECT set_config('essai.j30', to_char((now() AT TIME ZONE 'UTC')::date + 30, 'YYYY-MM-DD'), true) IS NOT NULL;
-- Champs et destinations de référence (chaque essai n'en change qu'un point).
SELECT set_config('essai.champs', jsonb_build_object(
    'title', 'Campagne MP-4 essai', 'description', 'Essai', 'marketable_quantity', 30, 'unit_price', 450,
    'currency', 'USD', 'start_date', current_setting('essai.j0'), 'end_date', current_setting('essai.j30'),
    'availability_period', 'Sous 48 h', 'status', 'draft')::text, true) IS NOT NULL;
SELECT set_config('essai.dest', jsonb_build_array(
    jsonb_build_object('province_id', current_setting('essai.p1'), 'city_name', ' Kinshasa ',
      'expected_arrival_date', current_setting('essai.j10'), 'order_deadline_date', current_setting('essai.j20'),
      'depots', jsonb_build_array(
        jsonb_build_object('name', 'Dépôt Lemba', 'commune', 'Lemba', 'quartier', '', 'address', '1re rue', 'complement', NULL),
        jsonb_build_object('name', 'Dépôt Limete', 'commune', 'Limete', 'address', 'Boulevard Lumumba'))),
    jsonb_build_object('province_id', current_setting('essai.p2'), 'city_name', 'Matadi',
      'expected_arrival_date', current_setting('essai.j10'),
      'depots', jsonb_build_array(jsonb_build_object('name', 'Dépôt du port', 'commune', 'Matadi', 'address', 'Avenue du port')))
  )::text, true) IS NOT NULL;

-- ── Visiteur sans compte ────────────────────────────────────────────────────────────────────────
SELECT set_config('request.jwt.claims', '{"role":"anon"}', true) IS NOT NULL;
SET LOCAL ROLE anon;
DO $$ BEGIN
  PERFORM public.create_campaign_with_destinations('00000000-0410-4000-c000-0000000000a1',
    current_setting('essai.champs')::jsonb, NULL, current_setting('essai.dest')::jsonb);
  PERFORM set_config('essai.t01', 'accepté', true);
EXCEPTION WHEN OTHERS THEN PERFORM set_config('essai.t01', SQLSTATE, true); END $$;
RESET ROLE;

-- ── Revendeur, administration, compte « société » sans société : refusés ───────────────────────
SELECT set_config('request.jwt.claims', '{"sub":"00000000-0410-4000-8000-0000000000c1","role":"authenticated"}', true) IS NOT NULL;
SET LOCAL ROLE authenticated;
DO $$ BEGIN
  PERFORM public.create_campaign_with_destinations('00000000-0410-4000-c000-0000000000a1',
    current_setting('essai.champs')::jsonb, NULL, current_setting('essai.dest')::jsonb);
  PERFORM set_config('essai.t02', 'accepté', true);
EXCEPTION WHEN OTHERS THEN PERFORM set_config('essai.t02', SQLERRM, true); END $$;
RESET ROLE;
SELECT set_config('request.jwt.claims', '{"sub":"00000000-0410-4000-8000-0000000000e1","role":"authenticated"}', true) IS NOT NULL;
SET LOCAL ROLE authenticated;
DO $$ BEGIN
  PERFORM public.create_campaign_with_destinations('00000000-0410-4000-c000-0000000000a1',
    current_setting('essai.champs')::jsonb, NULL, current_setting('essai.dest')::jsonb);
  PERFORM set_config('essai.t03', 'accepté', true);
EXCEPTION WHEN OTHERS THEN PERFORM set_config('essai.t03', SQLERRM, true); END $$;
RESET ROLE;
SELECT set_config('request.jwt.claims', '{"sub":"00000000-0410-4000-8000-0000000000f2","role":"authenticated"}', true) IS NOT NULL;
SET LOCAL ROLE authenticated;
DO $$ BEGIN
  PERFORM public.create_campaign_with_destinations('00000000-0410-4000-c000-0000000000a1',
    current_setting('essai.champs')::jsonb, NULL, current_setting('essai.dest')::jsonb);
  PERFORM set_config('essai.t04', 'accepté', true);
EXCEPTION WHEN OTHERS THEN PERFORM set_config('essai.t04', SQLERRM, true); END $$;
RESET ROLE;

-- ── Société A : contrôles des champs (ordre et messages du Web) ─────────────────────────────────
SELECT set_config('request.jwt.claims', '{"sub":"00000000-0410-4000-8000-0000000000a1","role":"authenticated"}', true) IS NOT NULL;
SET LOCAL ROLE authenticated;
DO $$ BEGIN
  PERFORM public.create_campaign_with_destinations(NULL, current_setting('essai.champs')::jsonb, NULL, current_setting('essai.dest')::jsonb);
  PERFORM set_config('essai.t05', 'accepté', true);
EXCEPTION WHEN OTHERS THEN PERFORM set_config('essai.t05', SQLERRM, true); END $$;
DO $$ BEGIN
  PERFORM public.create_campaign_with_destinations('00000000-0410-4000-c000-0000000000a1',
    current_setting('essai.champs')::jsonb || '{"title":" ab "}', NULL, current_setting('essai.dest')::jsonb);
  PERFORM set_config('essai.t06', 'accepté', true);
EXCEPTION WHEN OTHERS THEN PERFORM set_config('essai.t06', SQLERRM, true); END $$;
DO $$ BEGIN
  PERFORM public.create_campaign_with_destinations('00000000-0410-4000-c000-0000000000a1',
    current_setting('essai.champs')::jsonb || '{"marketable_quantity":0}', NULL, current_setting('essai.dest')::jsonb);
  PERFORM set_config('essai.t07', 'accepté', true);
EXCEPTION WHEN OTHERS THEN PERFORM set_config('essai.t07', SQLERRM, true); END $$;
DO $$ BEGIN
  PERFORM public.create_campaign_with_destinations('00000000-0410-4000-c000-0000000000a1',
    current_setting('essai.champs')::jsonb || '{"unit_price":"abc"}', NULL, current_setting('essai.dest')::jsonb);
  PERFORM set_config('essai.t08', 'accepté', true);
EXCEPTION WHEN OTHERS THEN PERFORM set_config('essai.t08', SQLERRM, true); END $$;
DO $$ BEGIN
  PERFORM public.create_campaign_with_destinations('00000000-0410-4000-c000-0000000000a1',
    current_setting('essai.champs')::jsonb || '{"min_order_quantity":0}', NULL, current_setting('essai.dest')::jsonb);
  PERFORM set_config('essai.t09', 'accepté', true);
EXCEPTION WHEN OTHERS THEN PERFORM set_config('essai.t09', SQLERRM, true); END $$;
DO $$ BEGIN
  PERFORM public.create_campaign_with_destinations('00000000-0410-4000-c000-0000000000a1',
    current_setting('essai.champs')::jsonb || '{"min_order_quantity":31}', NULL, current_setting('essai.dest')::jsonb);
  PERFORM set_config('essai.t10', 'accepté', true);
EXCEPTION WHEN OTHERS THEN PERFORM set_config('essai.t10', SQLERRM, true); END $$;
DO $$ BEGIN
  PERFORM public.create_campaign_with_destinations('00000000-0410-4000-c000-0000000000a1',
    current_setting('essai.champs')::jsonb || '{"currency":"EUR"}', NULL, current_setting('essai.dest')::jsonb);
  PERFORM set_config('essai.t11', 'accepté', true);
EXCEPTION WHEN OTHERS THEN PERFORM set_config('essai.t11', SQLERRM, true); END $$;
DO $$ BEGIN
  PERFORM public.create_campaign_with_destinations('00000000-0410-4000-c000-0000000000a1',
    current_setting('essai.champs')::jsonb || '{"status":"paused"}', NULL, current_setting('essai.dest')::jsonb);
  PERFORM set_config('essai.t12', 'accepté', true);
EXCEPTION WHEN OTHERS THEN PERFORM set_config('essai.t12', SQLERRM, true); END $$;
DO $$ BEGIN
  PERFORM public.create_campaign_with_destinations('00000000-0410-4000-c000-0000000000a1',
    current_setting('essai.champs')::jsonb - 'start_date', NULL, current_setting('essai.dest')::jsonb);
  PERFORM set_config('essai.t13', 'accepté', true);
EXCEPTION WHEN OTHERS THEN PERFORM set_config('essai.t13', SQLERRM, true); END $$;
DO $$ BEGIN
  PERFORM public.create_campaign_with_destinations('00000000-0410-4000-c000-0000000000a1',
    current_setting('essai.champs')::jsonb || jsonb_build_object('start_date', current_setting('essai.jm1')), NULL, current_setting('essai.dest')::jsonb);
  PERFORM set_config('essai.t14', 'accepté', true);
EXCEPTION WHEN OTHERS THEN PERFORM set_config('essai.t14', SQLERRM, true); END $$;
DO $$ BEGIN
  PERFORM public.create_campaign_with_destinations('00000000-0410-4000-c000-0000000000a1',
    current_setting('essai.champs')::jsonb || jsonb_build_object('end_date', current_setting('essai.jm1')), NULL, current_setting('essai.dest')::jsonb);
  PERFORM set_config('essai.t15', 'accepté', true);
EXCEPTION WHEN OTHERS THEN PERFORM set_config('essai.t15', SQLERRM, true); END $$;
DO $$ BEGIN
  PERFORM public.create_campaign_with_destinations('00000000-0410-4000-c000-0000000000a1',
    current_setting('essai.champs')::jsonb || jsonb_build_object('start_date', current_setting('essai.j10'), 'end_date', current_setting('essai.j5')),
    NULL, current_setting('essai.dest')::jsonb);
  PERFORM set_config('essai.t16', 'accepté', true);
EXCEPTION WHEN OTHERS THEN PERFORM set_config('essai.t16', SQLERRM, true); END $$;
DO $$ BEGIN
  PERFORM public.create_campaign_with_destinations('00000000-0410-4000-c000-0000000000a1',
    current_setting('essai.champs')::jsonb || '{"start_date":"demain"}', NULL, current_setting('essai.dest')::jsonb);
  PERFORM set_config('essai.t17', 'accepté', true);
EXCEPTION WHEN OTHERS THEN PERFORM set_config('essai.t17', SQLERRM, true); END $$;

-- ── Société A : destinations et dépôts ──────────────────────────────────────────────────────────
DO $$ BEGIN
  PERFORM public.create_campaign_with_destinations('00000000-0410-4000-c000-0000000000a1', current_setting('essai.champs')::jsonb, NULL,
    jsonb_build_array(jsonb_build_object('province_id', current_setting('essai.p1'), 'city_name', '  ', 'expected_arrival_date', current_setting('essai.j10'))));
  PERFORM set_config('essai.t18', 'accepté', true);
EXCEPTION WHEN OTHERS THEN PERFORM set_config('essai.t18', SQLERRM, true); END $$;
DO $$ BEGIN
  PERFORM public.create_campaign_with_destinations('00000000-0410-4000-c000-0000000000a1', current_setting('essai.champs')::jsonb, NULL,
    jsonb_build_array(jsonb_build_object('province_id', current_setting('essai.p1'), 'city_name', 'Kinshasa', 'expected_arrival_date', current_setting('essai.j10')),
                      jsonb_build_object('province_id', current_setting('essai.p2'), 'city_name', ' Kinshasa', 'expected_arrival_date', current_setting('essai.j10'))));
  PERFORM set_config('essai.t19', 'accepté', true);
EXCEPTION WHEN OTHERS THEN PERFORM set_config('essai.t19', SQLERRM, true); END $$;
DO $$ BEGIN
  PERFORM public.create_campaign_with_destinations('00000000-0410-4000-c000-0000000000a1', current_setting('essai.champs')::jsonb, NULL,
    jsonb_build_array(jsonb_build_object('province_id', current_setting('essai.p1'), 'city_name', 'Kinshasa', 'expected_arrival_date', current_setting('essai.j10'),
      'depots', jsonb_build_array(jsonb_build_object('name', 'Dépôt', 'commune', ' ', 'address', 'Rue')))));
  PERFORM set_config('essai.t20', 'accepté', true);
EXCEPTION WHEN OTHERS THEN PERFORM set_config('essai.t20', SQLERRM, true); END $$;
DO $$ BEGIN
  PERFORM public.create_campaign_with_destinations('00000000-0410-4000-c000-0000000000a1', current_setting('essai.champs')::jsonb, NULL,
    jsonb_build_array(jsonb_build_object('province_id', current_setting('essai.p1'), 'city_name', 'Kinshasa', 'expected_arrival_date', current_setting('essai.jm1'))));
  PERFORM set_config('essai.t21', 'accepté', true);
EXCEPTION WHEN OTHERS THEN PERFORM set_config('essai.t21', SQLERRM, true); END $$;
DO $$ BEGIN
  PERFORM public.create_campaign_with_destinations('00000000-0410-4000-c000-0000000000a1', current_setting('essai.champs')::jsonb, NULL,
    jsonb_build_array(jsonb_build_object('province_id', current_setting('essai.p1'), 'city_name', 'Kinshasa', 'expected_arrival_date', current_setting('essai.j10'),
      'order_deadline_date', current_setting('essai.jm1'))));
  PERFORM set_config('essai.t22', 'accepté', true);
EXCEPTION WHEN OTHERS THEN PERFORM set_config('essai.t22', SQLERRM, true); END $$;
DO $$ BEGIN
  PERFORM public.create_campaign_with_destinations('00000000-0410-4000-c000-0000000000a1', current_setting('essai.champs')::jsonb, '{}', '[]');
  PERFORM set_config('essai.t23', 'accepté', true);
EXCEPTION WHEN OTHERS THEN PERFORM set_config('essai.t23', SQLERRM, true); END $$;
DO $$ BEGIN
  PERFORM public.create_campaign_with_destinations('00000000-0410-4000-c000-0000000000a1', current_setting('essai.champs')::jsonb, NULL,
    jsonb_build_array(jsonb_build_object('province_id', 'pas-un-uuid', 'city_name', 'Kinshasa', 'expected_arrival_date', current_setting('essai.j10'))));
  PERFORM set_config('essai.t24', 'accepté', true);
EXCEPTION WHEN OTHERS THEN PERFORM set_config('essai.t24', SQLERRM, true); END $$;

-- ── Société A : production d'une autre société, production non récoltée ─────────────────────────
DO $$ BEGIN
  PERFORM public.create_campaign_with_destinations('00000000-0410-4000-c000-0000000000b1', current_setting('essai.champs')::jsonb, NULL, current_setting('essai.dest')::jsonb);
  PERFORM set_config('essai.t25', 'accepté', true);
EXCEPTION WHEN OTHERS THEN PERFORM set_config('essai.t25', SQLERRM, true); END $$;
DO $$ BEGIN
  PERFORM public.create_campaign_with_destinations('00000000-0410-4000-c000-0000000000a2', current_setting('essai.champs')::jsonb, NULL, current_setting('essai.dest')::jsonb);
  PERFORM set_config('essai.t26', 'accepté', true);
EXCEPTION WHEN OTHERS THEN PERFORM set_config('essai.t26', SQLERRM, true); END $$;

-- ── Société A : créations réussies (brouillon puis active) ──────────────────────────────────────
DO $$ DECLARE v uuid; BEGIN
  v := public.create_campaign_with_destinations('00000000-0410-4000-c000-0000000000a1',
    current_setting('essai.champs')::jsonb - 'currency' || '{"title":"MP-4 brouillon"}',
    ARRAY[current_setting('essai.p3')::uuid, current_setting('essai.p1')::uuid], current_setting('essai.dest')::jsonb);
  PERFORM set_config('essai.c27', v::text, true);
  PERFORM set_config('essai.t27', 'accepté', true);
EXCEPTION WHEN OTHERS THEN PERFORM set_config('essai.t27', SQLERRM, true); PERFORM set_config('essai.c27', '', true); END $$;
DO $$ DECLARE v uuid; BEGIN
  v := public.create_campaign_with_destinations('00000000-0410-4000-c000-0000000000a1',
    current_setting('essai.champs')::jsonb || '{"title":"MP-4 active","marketable_quantity":40,"min_order_quantity":"2,5","currency":"CDF","status":"active"}',
    NULL, current_setting('essai.dest')::jsonb);
  PERFORM set_config('essai.c28', v::text, true);
  PERFORM set_config('essai.t28', 'accepté', true);
EXCEPTION WHEN OTHERS THEN PERFORM set_config('essai.t28', SQLERRM, true); PERFORM set_config('essai.c28', '', true); END $$;
-- Écriture directe d'un membre : permise avant D-26, refusée après la 047 (lot Web 3b).
DO $$ BEGIN
  INSERT INTO public.campaigns (company_id, production_id, product_id, title, marketable_quantity, unit, unit_price, currency, start_date, status)
  VALUES ('00000000-0410-4000-9000-0000000000a1', '00000000-0410-4000-c000-0000000000a1', '00000000-0410-4000-b000-000000000001',
          'MP-4 écriture directe', 10, 'tonne', 400, 'USD', current_setting('essai.j0')::date, 'draft');
  PERFORM set_config('essai.t29', 'accepté', true);
EXCEPTION WHEN OTHERS THEN PERFORM set_config('essai.t29', SQLERRM, true); END $$;
-- Après la 047, les 10 t de l'essai 29 sont engagées par MP-4, pour garder les volumes de l'essai 30.
DO $$ BEGIN
  IF current_setting('essai.t29') LIKE 'Une campagne se crée uniquement%' THEN
    PERFORM public.create_campaign_with_destinations('00000000-0410-4000-c000-0000000000a1',
      current_setting('essai.champs')::jsonb || '{"title":"MP-4 écriture directe (par MP-4)","marketable_quantity":10}', NULL, current_setting('essai.dest')::jsonb);
  END IF;
END $$;
-- A3 par le déclencheur : 30 + 40 + 10 = 80 engagés sur 100 ; 25 de plus refusés, rien n'est créé.
DO $$ BEGIN
  PERFORM public.create_campaign_with_destinations('00000000-0410-4000-c000-0000000000a1',
    current_setting('essai.champs')::jsonb || '{"title":"MP-4 volume refusé","marketable_quantity":25}', NULL, current_setting('essai.dest')::jsonb);
  PERFORM set_config('essai.t30', 'accepté', true);
EXCEPTION WHEN OTHERS THEN PERFORM set_config('essai.t30', SQLERRM, true); END $$;
-- Atomicité : un dépôt refusé par la base (commune de plus de 100 caractères) annule toute la création.
DO $$ BEGIN
  PERFORM public.create_campaign_with_destinations('00000000-0410-4000-c000-0000000000a1',
    current_setting('essai.champs')::jsonb || '{"title":"MP-4 atomicité dépôt","marketable_quantity":5}', NULL,
    jsonb_build_array(
      jsonb_build_object('province_id', current_setting('essai.p1'), 'city_name', 'Kinshasa', 'expected_arrival_date', current_setting('essai.j10'),
        'depots', jsonb_build_array(jsonb_build_object('name', 'Dépôt correct', 'commune', 'Lemba', 'address', 'Rue'))),
      jsonb_build_object('province_id', current_setting('essai.p2'), 'city_name', 'Matadi', 'expected_arrival_date', current_setting('essai.j10'),
        'depots', jsonb_build_array(jsonb_build_object('name', 'Dépôt trop long', 'commune', repeat('x', 101), 'address', 'Rue')))));
  PERFORM set_config('essai.t31', 'accepté', true);
EXCEPTION WHEN OTHERS THEN PERFORM set_config('essai.t31', SQLSTATE, true); END $$;
RESET ROLE;

-- ── Société B (production de A, publique) et créateur de C sans rattachement ────────────────────
SELECT set_config('request.jwt.claims', '{"sub":"00000000-0410-4000-8000-0000000000b1","role":"authenticated"}', true) IS NOT NULL;
SET LOCAL ROLE authenticated;
DO $$ BEGIN
  PERFORM public.create_campaign_with_destinations('00000000-0410-4000-c000-0000000000a1',
    current_setting('essai.champs')::jsonb || '{"marketable_quantity":95}', NULL, current_setting('essai.dest')::jsonb);
  PERFORM set_config('essai.t32', 'accepté', true);
EXCEPTION WHEN OTHERS THEN PERFORM set_config('essai.t32', SQLERRM, true); END $$;
RESET ROLE;
SELECT set_config('request.jwt.claims', '{"sub":"00000000-0410-4000-8000-0000000000f1","role":"authenticated"}', true) IS NOT NULL;
SET LOCAL ROLE authenticated;
DO $$ BEGIN
  PERFORM public.create_campaign_with_destinations('00000000-0410-4000-c000-0000000000f1', current_setting('essai.champs')::jsonb, NULL, current_setting('essai.dest')::jsonb);
  PERFORM set_config('essai.t33', 'accepté', true);
EXCEPTION WHEN OTHERS THEN PERFORM set_config('essai.t33', SQLERRM, true); END $$;
RESET ROLE;

-- ── Résultats ───────────────────────────────────────────────────────────────────────────────────
INSERT INTO resultats (controle, obtenu, ok) VALUES
  ('01 Visiteur : exécution refusée (42501)', current_setting('essai.t01'), current_setting('essai.t01') = '42501'),
  ('02 Revendeur refusé', current_setting('essai.t02'), current_setting('essai.t02') = 'Aucune entreprise agricole associée à votre compte.'),
  ('03 Administration refusée (D-27 non tranchée, aucun droit nouveau)', current_setting('essai.t03'), current_setting('essai.t03') = 'Aucune entreprise agricole associée à votre compte.'),
  ('04 Compte « société » sans société refusé', current_setting('essai.t04'), current_setting('essai.t04') = 'Aucune entreprise agricole associée à votre compte.'),
  ('05 Production absente', current_setting('essai.t05'), current_setting('essai.t05') = 'L''adossement à une production existante est obligatoire.'),
  ('06 Titre de moins de 3 caractères', current_setting('essai.t06'), current_setting('essai.t06') = 'Le titre de la campagne doit comporter au moins 3 caractères.'),
  ('07 Quantité nulle', current_setting('essai.t07'), current_setting('essai.t07') = 'La quantité commercialisée doit être un nombre strictement positif.'),
  ('08 Prix illisible', current_setting('essai.t08'), current_setting('essai.t08') = 'Le prix unitaire doit être un montant strictement positif.'),
  ('09 B5 : quantité minimale nulle', current_setting('essai.t09'), current_setting('essai.t09') = 'La quantité minimale de commande doit être strictement positive.'),
  ('10 B5 : quantité minimale au-dessus de la quantité mise en vente', current_setting('essai.t10'), current_setting('essai.t10') = 'La quantité minimale de commande ne peut pas dépasser la quantité mise en vente.'),
  ('11 Devise non prise en charge', current_setting('essai.t11'), current_setting('essai.t11') = 'Devise non prise en charge : seules les devises CDF et USD sont acceptées.'),
  ('12 Statut initial autre que brouillon ou active (message nouveau)', current_setting('essai.t12'), current_setting('essai.t12') = 'Statut initial invalide : une campagne est créée en brouillon ou ouverte (active).'),
  ('13 Date de début absente', current_setting('essai.t13'), current_setting('essai.t13') = 'La date de début de commercialisation est obligatoire.'),
  ('14 Date de début passée (UTC)', current_setting('essai.t14'), current_setting('essai.t14') = 'La date d''ouverture de vente ne peut pas être dans le passé.'),
  ('15 Date de fin passée', current_setting('essai.t15'), current_setting('essai.t15') = 'La date de clôture ne peut pas être dans le passé.'),
  ('16 Fin avant le début', current_setting('essai.t16'), current_setting('essai.t16') = 'La date de fin ne peut être antérieure à la date de début.'),
  ('17 Date illisible', current_setting('essai.t17'), current_setting('essai.t17') = 'Données de campagne invalides.'),
  ('18 Destination sans ville', current_setting('essai.t18'), current_setting('essai.t18') = 'Veuillez renseigner la ville de la destination n°1.'),
  ('19 Ville en double (après suppression des espaces)', current_setting('essai.t19'), current_setting('essai.t19') = 'La ville Kinshasa figure plusieurs fois parmi les destinations.'),
  ('20 Dépôt sans commune', current_setting('essai.t20'), current_setting('essai.t20') = 'Veuillez renseigner la commune du dépôt n°1 à Kinshasa.'),
  ('21 Arrivée passée', current_setting('essai.t21'), current_setting('essai.t21') = 'La date prévue d''arrivée pour la destination Kinshasa ne peut pas être dans le passé.'),
  ('22 Date limite passée', current_setting('essai.t22'), current_setting('essai.t22') = 'La date limite de commande pour la destination Kinshasa ne peut pas être dans le passé.'),
  ('23 Ni destination ni province', current_setting('essai.t23'), current_setting('essai.t23') = 'Veuillez configurer au moins une destination ou province desservie par cette offre.'),
  ('24 Province illisible', current_setting('essai.t24'), current_setting('essai.t24') = 'Le format des destinations transmises est invalide.'),
  ('25 Production d''une autre société (publique)', current_setting('essai.t25'), current_setting('essai.t25') = 'La production sélectionnée est introuvable ou n''appartient pas à votre exploitation.'),
  ('26 D2 : production en culture (libellé du Web)', current_setting('essai.t26'), current_setting('essai.t26') = 'Une campagne ne peut être créée ou ouverte que sur une production récoltée (statut actuel de la production : en culture).'),
  ('29 Écriture directe d''un membre : permise avant D-26, refusée après (047)', current_setting('essai.t29'),
   current_setting('essai.t29') IN ('accepté', 'Une campagne se crée uniquement par le formulaire de création de campagne.')),
  ('31 Atomicité : dépôt refusé par la base (22001)', current_setting('essai.t31'), current_setting('essai.t31') = '22001'),
  ('32 Société B sur la production publique de A : refus sans volume révélé', current_setting('essai.t32'),
   current_setting('essai.t32') = 'La production sélectionnée est introuvable ou n''appartient pas à votre exploitation.'),
  ('33 Créateur de C sans rattachement : refus de campaigns_manage (message du Web)', current_setting('essai.t33'), current_setting('essai.t33') = 'Action non autorisée sur cette campagne.');

INSERT INTO resultats (controle, obtenu, ok)
SELECT '27 Brouillon créé : société, produit, unité, valeurs par défaut (devise USD, minimum 1), zones (3), destinations (2), dépôts (3), aucune notification',
       current_setting('essai.t27') || ' ; ' || coalesce(string_agg(c.status || ':' || c.unit || ':' || c.currency || ':' || c.min_order_quantity
         || ':' || (SELECT count(*) FROM public.campaign_delivery_zones z WHERE z.campaign_id = c.id)
         || ':' || (SELECT count(*) FROM public.campaign_destinations d WHERE d.campaign_id = c.id)
         || ':' || (SELECT count(*) FROM public.campaign_depots dp WHERE dp.campaign_id = c.id)
         || ':' || (SELECT count(*) FROM public.notifications n WHERE n.related_entity_id = c.id), ','), '∅'),
       current_setting('essai.t27') = 'accepté'
       AND bool_and(c.company_id = '00000000-0410-4000-9000-0000000000a1' AND c.product_id = '00000000-0410-4000-b000-000000000001'
                    AND c.status = 'draft' AND c.unit = 'tonne' AND c.currency = 'USD' AND c.min_order_quantity = 1
                    AND c.marketable_quantity = 30 AND c.title = 'MP-4 brouillon')
       AND (SELECT count(*) FROM public.campaign_delivery_zones z JOIN public.campaigns k ON k.id = z.campaign_id WHERE k.title = 'MP-4 brouillon') = 3
       AND (SELECT count(*) FROM public.campaign_destinations d JOIN public.campaigns k ON k.id = d.campaign_id WHERE k.title = 'MP-4 brouillon') = 2
       AND (SELECT count(*) FROM public.campaign_depots dp JOIN public.campaigns k ON k.id = dp.campaign_id WHERE k.title = 'MP-4 brouillon') = 3
       AND (SELECT count(*) FROM public.notifications n JOIN public.campaigns k ON k.id = n.related_entity_id WHERE k.title = 'MP-4 brouillon') = 0
       AND count(*) = 1
FROM public.campaigns c WHERE c.title = 'MP-4 brouillon';

INSERT INTO resultats (controle, obtenu, ok)
SELECT '27b Valeurs nettoyées : ville sans espaces, quartier vide → NULL, dépôts rattachés à leur ville',
       string_agg(d.city_name || '/' || dp.name || '/' || coalesce(dp.quartier, 'NULL'), ' ; ' ORDER BY dp.name),
       bool_and(d.city_name IN ('Kinshasa', 'Matadi')) AND count(*) FILTER (WHERE dp.name = 'Dépôt Lemba' AND dp.quartier IS NULL AND d.city_name = 'Kinshasa') = 1
       AND count(*) FILTER (WHERE dp.name = 'Dépôt du port' AND d.city_name = 'Matadi') = 1
FROM public.campaign_depots dp
JOIN public.campaign_destinations d ON d.id = dp.campaign_destination_id
JOIN public.campaigns k ON k.id = dp.campaign_id
WHERE k.title = 'MP-4 brouillon';

INSERT INTO resultats (controle, obtenu, ok)
SELECT '28 Active créée (minimum « 2,5 », CDF) ; revendeur R1 notifié une fois, dans la même transaction',
       current_setting('essai.t28') || ' ; ' || coalesce(max(c.status || ':' || c.currency || ':' || c.min_order_quantity), '∅') || ' ; notifications R1 : '
       || (SELECT count(*) FROM public.notifications n JOIN public.campaigns k ON k.id = n.related_entity_id
           WHERE k.title = 'MP-4 active' AND n.user_id = '00000000-0410-4000-8000-0000000000c1' AND n.type = 'CAMPAGNE_OUVERTE'),
       current_setting('essai.t28') = 'accepté' AND max(c.status) = 'active' AND max(c.currency) = 'CDF' AND max(c.min_order_quantity) = 2.5
       AND (SELECT count(*) FROM public.notifications n JOIN public.campaigns k ON k.id = n.related_entity_id
            WHERE k.title = 'MP-4 active' AND n.user_id = '00000000-0410-4000-8000-0000000000c1' AND n.type = 'CAMPAGNE_OUVERTE') = 1
FROM public.campaigns c WHERE c.title = 'MP-4 active';

INSERT INTO resultats (controle, obtenu, ok)
SELECT '30 A3 (déclencheur) : volume insuffisant refusé, rien de créé',
       current_setting('essai.t30') || ' ; campagnes : ' || count(*),
       current_setting('essai.t30') LIKE 'Volume insuffisant sur la production : %' AND count(*) = 0
FROM public.campaigns WHERE title = 'MP-4 volume refusé';

INSERT INTO resultats (controle, obtenu, ok)
SELECT '31b Atomicité : ni campagne, ni zone, ni destination, ni dépôt restants',
       'campagnes : ' || count(*), count(*) = 0
FROM public.campaigns WHERE title = 'MP-4 atomicité dépôt';

INSERT INTO resultats (controle, obtenu, ok)
SELECT '34 Droits : SECURITY INVOKER ; search_path vide ; EXECUTE pour authenticated, pas pour anon',
       coalesce(string_agg(p.prosecdef || ':' || coalesce(array_to_string(p.proconfig, ','), '∅')
                  || ':' || has_function_privilege('anon', p.oid, 'EXECUTE') || ':' || has_function_privilege('authenticated', p.oid, 'EXECUTE'), ' ; '), '∅'),
       count(*) = 1 AND NOT bool_or(p.prosecdef) AND bool_and(array_to_string(p.proconfig, ',') = 'search_path=""')
       AND NOT bool_or(has_function_privilege('anon', p.oid, 'EXECUTE')) AND bool_and(has_function_privilege('authenticated', p.oid, 'EXECUTE'))
FROM pg_proc p JOIN pg_namespace ns ON ns.oid = p.pronamespace
WHERE ns.nspname = 'public' AND p.proname = 'create_campaign_with_destinations';

-- ── Atomicité : une notification en échec annule la campagne active ─────────────────────────────
-- (remplacement local de la fonction de notification, annulé par le ROLLBACK final)
CREATE OR REPLACE FUNCTION public.notify_resellers_on_campaign_opened(p_campaign_id uuid)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp
AS $f$ BEGIN RAISE EXCEPTION 'Panne simulée de la notification.'; END; $f$;
SELECT set_config('request.jwt.claims', '{"sub":"00000000-0410-4000-8000-0000000000a1","role":"authenticated"}', true) IS NOT NULL;
SET LOCAL ROLE authenticated;
DO $$ BEGIN
  PERFORM public.create_campaign_with_destinations('00000000-0410-4000-c000-0000000000a1',
    current_setting('essai.champs')::jsonb || '{"title":"MP-4 atomicité notification","marketable_quantity":5,"status":"active"}',
    NULL, current_setting('essai.dest')::jsonb);
  PERFORM set_config('essai.t35', 'accepté', true);
EXCEPTION WHEN OTHERS THEN PERFORM set_config('essai.t35', SQLERRM, true); END $$;
RESET ROLE;
INSERT INTO resultats (controle, obtenu, ok)
SELECT '35 Notification en échec → aucune campagne, aucune destination créées',
       current_setting('essai.t35') || ' ; campagnes : ' || count(*),
       current_setting('essai.t35') = 'Panne simulée de la notification.' AND count(*) = 0
FROM public.campaigns WHERE title = 'MP-4 atomicité notification';

SELECT CASE WHEN ok THEN 'OK     ' ELSE 'ECHEC  ' END || controle || '  →  ' || coalesce(obtenu, '∅') AS resultat FROM resultats ORDER BY controle;
SELECT 'BILAN : ' || count(*) FILTER (WHERE ok) || '/' || count(*) AS bilan FROM resultats;
ROLLBACK;
