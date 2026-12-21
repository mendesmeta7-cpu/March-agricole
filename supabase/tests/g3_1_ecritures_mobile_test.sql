-- ============================================================================
-- G3-1 : écritures des demandes et des campagnes du mobile — BASE LOCALE SEULEMENT
-- ============================================================================
-- À exécuter sur une base locale jetable : base « depot » reconstruite depuis les 44 migrations du
-- dépôt (banc du kit D:\radiza-kits-supabase), ou copie restaurée d'une sauvegarde (kit B, volume
-- chiffré dédié), avec un superutilisateur local. JAMAIS sur Supabase : lignes d'essai (identifiants
-- 00000000-0411-…), toutes annulées par le ROLLBACK final.
--
-- Rejoue les écritures que la politique G3-1 du verrou mobile ouvrirait (G3_1_WRITE_POLICY,
-- mobile/src/services/supabase/writeGate.ts), avec les arguments exacts du mobile (notation nommée,
-- comme PostgREST) et sous plusieurs identités :
--   - changement de statut d'une campagne : UPDATE direct filtré sur id + company_id (setStatus) ;
--   - notify_resellers_on_campaign_opened (second appel après une ouverture) ;
--   - reopen_campaign, update_destination_arrival_date ;
--   - create_general_demand, update_demand, create_production_demand, cancel_demand.
-- Complète, sans les remplacer, mp3_demandes_rpc_test.sql (34), mp4_creation_campagne_test.sql (37),
-- mp3b_ecriture_directe_test.sql (8) et business_rules_032_test.sql (réouverture).
-- Attendu : tout vert après MP-3b (état de la production depuis le 2026-12-14). Les messages attendus
-- sont ceux des fonctions et du déclencheur tels qu'ils sont écrits dans les migrations.
-- Sortie : une ligne « OK » ou « ECHEC » par contrôle, puis « BILAN : n/N ».
-- ============================================================================
BEGIN;
SET LOCAL session_replication_role = replica;
INSERT INTO public.profiles (id, role, full_name, onboarding_status) VALUES
  ('00000000-0411-4000-8000-0000000000a1', 'company',  'Essai G3-1 société A', 'completed'),
  ('00000000-0411-4000-8000-0000000000b1', 'company',  'Essai G3-1 société B', 'completed'),
  ('00000000-0411-4000-8000-0000000000c1', 'reseller', 'Essai G3-1 revendeur R1', 'completed'),
  ('00000000-0411-4000-8000-0000000000d1', 'reseller', 'Essai G3-1 revendeur R2', 'completed'),
  ('00000000-0411-4000-8000-0000000000e1', 'admin',    'Essai G3-1 administration', 'completed');
-- R1 dans la première province (desservie par les campagnes de A), R2 dans la dernière (non desservie).
INSERT INTO public.resellers (id, business_name, country_id, province_id, reseller_type)
SELECT '00000000-0411-4000-8000-0000000000c1', 'Revendeur G3-1 R1', p.country_id, p.id, 'retailer'
FROM (SELECT * FROM public.provinces ORDER BY id LIMIT 1) AS p;
INSERT INTO public.resellers (id, business_name, country_id, province_id, reseller_type)
SELECT '00000000-0411-4000-8000-0000000000d1', 'Revendeur G3-1 R2', p.country_id, p.id, 'retailer'
FROM (SELECT * FROM public.provinces ORDER BY id DESC LIMIT 1) AS p;
INSERT INTO public.companies (id, name, slug, country_id, province_id, created_by, is_active)
SELECT x.id::uuid, x.nom, x.nom, p.country_id, p.id, x.auteur::uuid, TRUE
FROM (SELECT * FROM public.provinces ORDER BY id LIMIT 1) AS p,
     (VALUES ('00000000-0411-4000-9000-0000000000a1', 'essai-g31-a', '00000000-0411-4000-8000-0000000000a1'),
             ('00000000-0411-4000-9000-0000000000b1', 'essai-g31-b', '00000000-0411-4000-8000-0000000000b1')) AS x(id, nom, auteur);
INSERT INTO public.company_members (company_id, user_id, role) VALUES
  ('00000000-0411-4000-9000-0000000000a1', '00000000-0411-4000-8000-0000000000a1', 'owner'),
  ('00000000-0411-4000-9000-0000000000b1', '00000000-0411-4000-8000-0000000000b1', 'owner');
INSERT INTO public.products (id, name, category, is_global, is_active, created_by_company_id) VALUES
  ('00000000-0411-4000-b000-000000000001', 'Produit G3-1 global', 'essai', TRUE, TRUE, NULL);
INSERT INTO public.company_products (id, company_id, product_id, is_active) VALUES
  ('00000000-0411-4000-b000-0000000000a1', '00000000-0411-4000-9000-0000000000a1', '00000000-0411-4000-b000-000000000001', TRUE),
  ('00000000-0411-4000-b000-0000000000b1', '00000000-0411-4000-9000-0000000000b1', '00000000-0411-4000-b000-000000000001', TRUE);
-- A : récoltée 100 t, en culture 50 t ; B : récoltée 80 t. Toutes publiques.
INSERT INTO public.productions (id, company_id, product_id, company_product_id, title, location_name, main_image_url,
                                period_start, expected_quantity, unit, status, is_public)
VALUES ('00000000-0411-4000-c000-0000000000a1', '00000000-0411-4000-9000-0000000000a1', '00000000-0411-4000-b000-000000000001', '00000000-0411-4000-b000-0000000000a1', 'A récoltée', 'essai', 'essai', '2026-01-01', 100, 'tonne', 'harvested', TRUE),
       ('00000000-0411-4000-c000-0000000000a2', '00000000-0411-4000-9000-0000000000a1', '00000000-0411-4000-b000-000000000001', '00000000-0411-4000-b000-0000000000a1', 'A en culture', 'essai', 'essai', '2026-01-01', 50, 'tonne', 'growing', TRUE),
       ('00000000-0411-4000-c000-0000000000b1', '00000000-0411-4000-9000-0000000000b1', '00000000-0411-4000-b000-000000000001', '00000000-0411-4000-b000-0000000000b1', 'B récoltée', 'essai', 'essai', '2026-01-01', 80, 'tonne', 'harvested', TRUE);
-- Demandes actives de R1 et R2 sur la production récoltée de A (cibles de la notification d'ouverture).
INSERT INTO public.demands (id, reseller_id, demand_type, product_id, production_id, quantity, unit, country_id, province_id, status)
SELECT x.id::uuid, x.revendeur::uuid, 'production', '00000000-0411-4000-b000-000000000001',
       '00000000-0411-4000-c000-0000000000a1', 5, 'tonne', r.country_id, r.province_id, 'active'
FROM (VALUES ('00000000-0411-4000-d000-0000000000c1', '00000000-0411-4000-8000-0000000000c1'),
             ('00000000-0411-4000-d000-0000000000d1', '00000000-0411-4000-8000-0000000000d1')) AS x(id, revendeur)
JOIN public.resellers r ON r.id = x.revendeur::uuid;
-- Campagnes de A : brouillon (parcours complet), ouverte (avec une commande), annulée, sur production en culture.
INSERT INTO public.campaigns (id, company_id, production_id, product_id, title, marketable_quantity, unit, unit_price,
                              currency, min_order_quantity, start_date, end_date, status)
VALUES ('00000000-0411-4000-f000-0000000000a1', '00000000-0411-4000-9000-0000000000a1', '00000000-0411-4000-c000-0000000000a1', '00000000-0411-4000-b000-000000000001', 'G3-1 brouillon', 20, 'tonne', 100, 'USD', 1, (now() AT TIME ZONE 'UTC')::date, (now() AT TIME ZONE 'UTC')::date + 30, 'draft'),
       ('00000000-0411-4000-f000-0000000000a2', '00000000-0411-4000-9000-0000000000a1', '00000000-0411-4000-c000-0000000000a1', '00000000-0411-4000-b000-000000000001', 'G3-1 ouverte', 10, 'tonne', 100, 'USD', 1, (now() AT TIME ZONE 'UTC')::date, (now() AT TIME ZONE 'UTC')::date + 30, 'active'),
       ('00000000-0411-4000-f000-0000000000a3', '00000000-0411-4000-9000-0000000000a1', '00000000-0411-4000-c000-0000000000a1', '00000000-0411-4000-b000-000000000001', 'G3-1 annulée', 5, 'tonne', 100, 'USD', 1, (now() AT TIME ZONE 'UTC')::date, (now() AT TIME ZONE 'UTC')::date + 30, 'cancelled'),
       ('00000000-0411-4000-f000-0000000000a4', '00000000-0411-4000-9000-0000000000a1', '00000000-0411-4000-c000-0000000000a2', '00000000-0411-4000-b000-000000000001', 'G3-1 en culture', 5, 'tonne', 100, 'USD', 1, (now() AT TIME ZONE 'UTC')::date, (now() AT TIME ZONE 'UTC')::date + 30, 'draft');
INSERT INTO public.campaign_destinations (id, campaign_id, province_id, city_name, expected_arrival_date, order_deadline_date)
SELECT x.id::uuid, x.campagne::uuid, p.id, x.ville, (now() AT TIME ZONE 'UTC')::date + x.arrivee, (now() AT TIME ZONE 'UTC')::date + x.limite
FROM (SELECT * FROM public.provinces ORDER BY id LIMIT 1) AS p,
     (VALUES ('00000000-0411-4000-e000-0000000000a1', '00000000-0411-4000-f000-0000000000a1', 'Ville G3-1 un', 25, 20),
             ('00000000-0411-4000-e000-0000000000a2', '00000000-0411-4000-f000-0000000000a2', 'Ville G3-1 deux', 12, 8),
             ('00000000-0411-4000-e000-0000000000a4', '00000000-0411-4000-f000-0000000000a4', 'Ville G3-1 trois', 25, 20)) AS x(id, campagne, ville, arrivee, limite);
INSERT INTO public.campaign_delivery_zones (campaign_id, country_id, province_id)
SELECT x.campagne::uuid, p.country_id, p.id
FROM (SELECT * FROM public.provinces ORDER BY id LIMIT 1) AS p,
     (VALUES ('00000000-0411-4000-f000-0000000000a1'), ('00000000-0411-4000-f000-0000000000a2'),
             ('00000000-0411-4000-f000-0000000000a4')) AS x(campagne);
-- Commande confirmée de R1 sur la destination « deux » (cible du report de date).
INSERT INTO public.orders (id, order_number, reseller_id, company_id, campaign_id, total_amount, currency,
                           delivery_province_id, status, qr_code_token, destination_id, expected_arrival_date_snapshot, origin_type)
SELECT '00000000-0411-4000-a000-0000000000a2', 'CMD-ESSAI-G31-A', '00000000-0411-4000-8000-0000000000c1',
       '00000000-0411-4000-9000-0000000000a1', '00000000-0411-4000-f000-0000000000a2', 100, 'USD', p.id, 'confirmed',
       'a411a411a411a411a411a411a411a411a411a411a411a411', '00000000-0411-4000-e000-0000000000a2',
       (now() AT TIME ZONE 'UTC')::date + 12, 'campaign'
FROM (SELECT * FROM public.provinces ORDER BY id LIMIT 1) AS p;
SET LOCAL session_replication_role = origin;

CREATE TEMP TABLE resultats (n serial, controle text, obtenu text, ok boolean);
GRANT ALL ON resultats TO PUBLIC;
GRANT USAGE ON SEQUENCE resultats_n_seq TO PUBLIC;
SELECT set_config('essai.pays', (SELECT country_id::text FROM public.provinces ORDER BY id LIMIT 1), true) IS NOT NULL;
SELECT set_config('essai.p1', (SELECT id::text FROM public.provinces ORDER BY id LIMIT 1), true) IS NOT NULL;
SELECT set_config('essai.p2', (SELECT id::text FROM public.provinces ORDER BY id DESC LIMIT 1), true) IS NOT NULL;
SELECT set_config('essai.j12', to_char((now() AT TIME ZONE 'UTC')::date + 12, 'YYYY-MM-DD'), true) IS NOT NULL;
SELECT set_config('essai.j15', to_char((now() AT TIME ZONE 'UTC')::date + 15, 'YYYY-MM-DD'), true) IS NOT NULL;
SELECT set_config('essai.j30', to_char((now() AT TIME ZONE 'UTC')::date + 30, 'YYYY-MM-DD'), true) IS NOT NULL;

-- ── Visiteur sans compte ────────────────────────────────────────────────────────────────────────
SELECT set_config('request.jwt.claims', '{"role":"anon"}', true) IS NOT NULL;
SET LOCAL ROLE anon;
DO $$ DECLARE n int; BEGIN
  WITH u AS (UPDATE public.campaigns SET status = 'paused'
             WHERE id = '00000000-0411-4000-f000-0000000000a2' AND company_id = '00000000-0411-4000-9000-0000000000a1' RETURNING id)
  SELECT count(*) INTO n FROM u;
  PERFORM set_config('essai.t01', n || ' ligne(s)', true);
EXCEPTION WHEN OTHERS THEN PERFORM set_config('essai.t01', SQLSTATE, true); END $$;
DO $$ BEGIN
  PERFORM public.notify_resellers_on_campaign_opened(p_campaign_id => '00000000-0411-4000-f000-0000000000a2');
  PERFORM set_config('essai.t02', 'accepté', true);
EXCEPTION WHEN OTHERS THEN PERFORM set_config('essai.t02', SQLSTATE, true); END $$;
DO $$ BEGIN
  PERFORM public.reopen_campaign(p_campaign_id => '00000000-0411-4000-f000-0000000000a1', p_new_end_date => NULL, p_destination_deadlines => '[]'::jsonb);
  PERFORM set_config('essai.t03', 'accepté', true);
EXCEPTION WHEN OTHERS THEN PERFORM set_config('essai.t03', SQLSTATE, true); END $$;
DO $$ BEGIN
  PERFORM public.update_destination_arrival_date(p_destination_id => '00000000-0411-4000-e000-0000000000a2',
    p_new_arrival_date => current_setting('essai.j15')::date, p_new_order_deadline => NULL);
  PERFORM set_config('essai.t04', 'accepté', true);
EXCEPTION WHEN OTHERS THEN PERFORM set_config('essai.t04', SQLSTATE, true); END $$;
RESET ROLE;

-- ── Revendeur R1 : aucune écriture sur les campagnes (même sur une campagne ouverte, qu'il voit) ──
SELECT set_config('request.jwt.claims', '{"sub":"00000000-0411-4000-8000-0000000000c1","role":"authenticated"}', true) IS NOT NULL;
SET LOCAL ROLE authenticated;
DO $$ DECLARE n int; BEGIN
  WITH u AS (UPDATE public.campaigns SET status = 'paused'
             WHERE id = '00000000-0411-4000-f000-0000000000a2' AND company_id = '00000000-0411-4000-9000-0000000000a1' RETURNING id)
  SELECT count(*) INTO n FROM u;
  PERFORM set_config('essai.t05', n || ' ligne(s)', true);
EXCEPTION WHEN OTHERS THEN PERFORM set_config('essai.t05', SQLSTATE || ' ' || SQLERRM, true); END $$;
DO $$ BEGIN
  PERFORM public.notify_resellers_on_campaign_opened(p_campaign_id => '00000000-0411-4000-f000-0000000000a2');
  PERFORM set_config('essai.t06', 'accepté', true);
EXCEPTION WHEN OTHERS THEN PERFORM set_config('essai.t06', SQLERRM, true); END $$;
DO $$ BEGIN
  PERFORM public.update_destination_arrival_date(p_destination_id => '00000000-0411-4000-e000-0000000000a2',
    p_new_arrival_date => current_setting('essai.j15')::date, p_new_order_deadline => NULL);
  PERFORM set_config('essai.t07', 'accepté', true);
EXCEPTION WHEN OTHERS THEN PERFORM set_config('essai.t07', SQLERRM, true); END $$;
RESET ROLE;

-- ── Société B : aucune écriture sur les campagnes de A ──────────────────────────────────────────
SELECT set_config('request.jwt.claims', '{"sub":"00000000-0411-4000-8000-0000000000b1","role":"authenticated"}', true) IS NOT NULL;
SET LOCAL ROLE authenticated;
DO $$ DECLARE n int; BEGIN
  -- Filtre du mobile avec la société de B (requireCompanyId) : aucune ligne.
  WITH u AS (UPDATE public.campaigns SET status = 'paused'
             WHERE id = '00000000-0411-4000-f000-0000000000a2' AND company_id = '00000000-0411-4000-9000-0000000000b1' RETURNING id)
  SELECT count(*) INTO n FROM u;
  PERFORM set_config('essai.t08', n || ' ligne(s)', true);
EXCEPTION WHEN OTHERS THEN PERFORM set_config('essai.t08', SQLSTATE || ' ' || SQLERRM, true); END $$;
DO $$ DECLARE n int; BEGIN
  -- Requête forgée avec la société de A : la RLS (campaigns_manage) ne laisse rien modifier.
  WITH u AS (UPDATE public.campaigns SET status = 'paused'
             WHERE id = '00000000-0411-4000-f000-0000000000a2' AND company_id = '00000000-0411-4000-9000-0000000000a1' RETURNING id)
  SELECT count(*) INTO n FROM u;
  PERFORM set_config('essai.t09', n || ' ligne(s)', true);
EXCEPTION WHEN OTHERS THEN PERFORM set_config('essai.t09', SQLSTATE || ' ' || SQLERRM, true); END $$;
DO $$ BEGIN
  PERFORM public.notify_resellers_on_campaign_opened(p_campaign_id => '00000000-0411-4000-f000-0000000000a2');
  PERFORM set_config('essai.t10', 'accepté', true);
EXCEPTION WHEN OTHERS THEN PERFORM set_config('essai.t10', SQLERRM, true); END $$;
DO $$ BEGIN
  PERFORM public.update_destination_arrival_date(p_destination_id => '00000000-0411-4000-e000-0000000000a2',
    p_new_arrival_date => current_setting('essai.j15')::date, p_new_order_deadline => NULL);
  PERFORM set_config('essai.t11', 'accepté', true);
EXCEPTION WHEN OTHERS THEN PERFORM set_config('essai.t11', SQLERRM, true); END $$;
RESET ROLE;

-- ── Société A : parcours de statut du mobile (setStatus), refus du déclencheur ──────────────────
SELECT set_config('request.jwt.claims', '{"sub":"00000000-0411-4000-8000-0000000000a1","role":"authenticated"}', true) IS NOT NULL;
SET LOCAL ROLE authenticated;
DO $$ DECLARE n int; BEGIN
  WITH u AS (UPDATE public.campaigns SET status = 'active'
             WHERE id = '00000000-0411-4000-f000-0000000000a1' AND company_id = '00000000-0411-4000-9000-0000000000a1' RETURNING id)
  SELECT count(*) INTO n FROM u;
  PERFORM set_config('essai.t12', n || ' ligne(s)', true);
EXCEPTION WHEN OTHERS THEN PERFORM set_config('essai.t12', SQLERRM, true); END $$;
DO $$ BEGIN
  PERFORM public.notify_resellers_on_campaign_opened(p_campaign_id => '00000000-0411-4000-f000-0000000000a1');
  PERFORM public.notify_resellers_on_campaign_opened(p_campaign_id => '00000000-0411-4000-f000-0000000000a1');
  PERFORM set_config('essai.t13', 'accepté', true);
EXCEPTION WHEN OTHERS THEN PERFORM set_config('essai.t13', SQLERRM, true); END $$;
DO $$ DECLARE n int; BEGIN
  WITH u AS (UPDATE public.campaigns SET status = 'paused'
             WHERE id = '00000000-0411-4000-f000-0000000000a1' AND company_id = '00000000-0411-4000-9000-0000000000a1' RETURNING id)
  SELECT count(*) INTO n FROM u;
  PERFORM set_config('essai.t14', n || ' ligne(s)', true);
EXCEPTION WHEN OTHERS THEN PERFORM set_config('essai.t14', SQLERRM, true); END $$;
DO $$ DECLARE n int; BEGIN
  WITH u AS (UPDATE public.campaigns SET status = 'completed'
             WHERE id = '00000000-0411-4000-f000-0000000000a1' AND company_id = '00000000-0411-4000-9000-0000000000a1' RETURNING id)
  SELECT count(*) INTO n FROM u;
  PERFORM set_config('essai.t15', n || ' ligne(s)', true);
EXCEPTION WHEN OTHERS THEN PERFORM set_config('essai.t15', SQLERRM, true); END $$;
DO $$ DECLARE n int; BEGIN
  WITH u AS (UPDATE public.campaigns SET status = 'active'
             WHERE id = '00000000-0411-4000-f000-0000000000a1' AND company_id = '00000000-0411-4000-9000-0000000000a1' RETURNING id)
  SELECT count(*) INTO n FROM u;
  PERFORM set_config('essai.t16', n || ' ligne(s)', true);
EXCEPTION WHEN OTHERS THEN PERFORM set_config('essai.t16', SQLERRM, true); END $$;
DO $$ DECLARE n int; BEGIN
  WITH u AS (UPDATE public.campaigns SET status = 'active'
             WHERE id = '00000000-0411-4000-f000-0000000000a3' AND company_id = '00000000-0411-4000-9000-0000000000a1' RETURNING id)
  SELECT count(*) INTO n FROM u;
  PERFORM set_config('essai.t17', n || ' ligne(s)', true);
EXCEPTION WHEN OTHERS THEN PERFORM set_config('essai.t17', SQLERRM, true); END $$;
DO $$ DECLARE n int; BEGIN
  WITH u AS (UPDATE public.campaigns SET status = 'active'
             WHERE id = '00000000-0411-4000-f000-0000000000a4' AND company_id = '00000000-0411-4000-9000-0000000000a1' RETURNING id)
  SELECT count(*) INTO n FROM u;
  PERFORM set_config('essai.t18', n || ' ligne(s)', true);
EXCEPTION WHEN OTHERS THEN PERFORM set_config('essai.t18', SQLERRM, true); END $$;
RESET ROLE;

-- ── Réouverture : B, R1 et l'administration refusés ; A rouvre au statut d'origine ──────────────
SELECT set_config('request.jwt.claims', '{"sub":"00000000-0411-4000-8000-0000000000b1","role":"authenticated"}', true) IS NOT NULL;
SET LOCAL ROLE authenticated;
DO $$ BEGIN
  PERFORM public.reopen_campaign(p_campaign_id => '00000000-0411-4000-f000-0000000000a1', p_new_end_date => NULL, p_destination_deadlines => '[]'::jsonb);
  PERFORM set_config('essai.t19', 'accepté', true);
EXCEPTION WHEN OTHERS THEN PERFORM set_config('essai.t19', SQLERRM, true); END $$;
RESET ROLE;
SELECT set_config('request.jwt.claims', '{"sub":"00000000-0411-4000-8000-0000000000c1","role":"authenticated"}', true) IS NOT NULL;
SET LOCAL ROLE authenticated;
DO $$ BEGIN
  PERFORM public.reopen_campaign(p_campaign_id => '00000000-0411-4000-f000-0000000000a1', p_new_end_date => NULL, p_destination_deadlines => '[]'::jsonb);
  PERFORM set_config('essai.t20', 'accepté', true);
EXCEPTION WHEN OTHERS THEN PERFORM set_config('essai.t20', SQLERRM, true); END $$;
RESET ROLE;
SELECT set_config('request.jwt.claims', '{"sub":"00000000-0411-4000-8000-0000000000e1","role":"authenticated"}', true) IS NOT NULL;
SET LOCAL ROLE authenticated;
DO $$ BEGIN
  PERFORM public.reopen_campaign(p_campaign_id => '00000000-0411-4000-f000-0000000000a1', p_new_end_date => NULL, p_destination_deadlines => '[]'::jsonb);
  PERFORM set_config('essai.t21', 'accepté', true);
EXCEPTION WHEN OTHERS THEN PERFORM set_config('essai.t21', SQLERRM, true); END $$;
RESET ROLE;
SELECT set_config('request.jwt.claims', '{"sub":"00000000-0411-4000-8000-0000000000a1","role":"authenticated"}', true) IS NOT NULL;
SET LOCAL ROLE authenticated;
DO $$ DECLARE s text; BEGIN
  s := public.reopen_campaign(p_campaign_id => '00000000-0411-4000-f000-0000000000a1', p_new_end_date => NULL, p_destination_deadlines => '[]'::jsonb);
  PERFORM set_config('essai.t22', 'rendu : ' || coalesce(s, '∅'), true);
EXCEPTION WHEN OTHERS THEN PERFORM set_config('essai.t22', SQLERRM, true); END $$;
DO $$ BEGIN
  PERFORM public.reopen_campaign(p_campaign_id => '00000000-0411-4000-f000-0000000000a1', p_new_end_date => NULL, p_destination_deadlines => '[]'::jsonb);
  PERFORM set_config('essai.t23', 'accepté', true);
EXCEPTION WHEN OTHERS THEN PERFORM set_config('essai.t23', SQLERRM, true); END $$;

-- ── Report de date d'arrivée par A (postponeDestination) ────────────────────────────────────────
DO $$ DECLARE ok boolean; nb integer; BEGIN
  SELECT r.success, r.notified_resellers_count INTO ok, nb
  FROM public.update_destination_arrival_date(p_destination_id => '00000000-0411-4000-e000-0000000000a2',
    p_new_arrival_date => current_setting('essai.j15')::date, p_new_order_deadline => NULL) AS r;
  PERFORM set_config('essai.t24', ok || ' / ' || nb, true);
EXCEPTION WHEN OTHERS THEN PERFORM set_config('essai.t24', SQLERRM, true); END $$;

-- ── Société A : les fonctions des demandes lui restent refusées ─────────────────────────────────
DO $$ BEGIN
  PERFORM public.create_general_demand(p_product_id => '00000000-0411-4000-b000-000000000001', p_quantity => 5, p_unit => NULL,
    p_country_id => current_setting('essai.pays')::uuid, p_province_id => current_setting('essai.p1')::uuid, p_city => NULL,
    p_target_period_start => NULL, p_target_period_end => NULL, p_notes => NULL);
  PERFORM set_config('essai.t25', 'accepté', true);
EXCEPTION WHEN OTHERS THEN PERFORM set_config('essai.t25', SQLERRM, true); END $$;
RESET ROLE;

-- ── Revendeur R1 : les quatre fonctions des demandes, arguments exacts du mobile ────────────────
SELECT set_config('request.jwt.claims', '{"sub":"00000000-0411-4000-8000-0000000000c1","role":"authenticated"}', true) IS NOT NULL;
SET LOCAL ROLE authenticated;
DO $$ DECLARE v uuid; BEGIN
  v := public.create_general_demand(p_product_id => '00000000-0411-4000-b000-000000000001', p_quantity => 5, p_unit => NULL,
    p_country_id => current_setting('essai.pays')::uuid, p_province_id => current_setting('essai.p1')::uuid, p_city => NULL,
    p_target_period_start => NULL, p_target_period_end => NULL, p_notes => NULL);
  PERFORM set_config('essai.d_gen', v::text, true);
  PERFORM set_config('essai.t26', 'accepté', true);
EXCEPTION WHEN OTHERS THEN PERFORM set_config('essai.t26', SQLERRM, true);
  PERFORM set_config('essai.d_gen', '00000000-0000-0000-0000-000000000000', true); END $$;
DO $$ BEGIN
  PERFORM public.update_demand(p_demand_id => current_setting('essai.d_gen')::uuid, p_quantity => 8, p_unit => 'tonne',
    p_country_id => current_setting('essai.pays')::uuid, p_province_id => current_setting('essai.p2')::uuid, p_city => 'Ville G3-1',
    p_target_period_start => NULL, p_target_period_end => NULL, p_notes => NULL);
  PERFORM set_config('essai.t27', 'accepté', true);
EXCEPTION WHEN OTHERS THEN PERFORM set_config('essai.t27', SQLERRM, true); END $$;
DO $$ DECLARE v uuid; BEGIN
  v := public.create_production_demand(p_production_id => '00000000-0411-4000-c000-0000000000b1', p_quantity => 3,
    p_province_id => current_setting('essai.p1')::uuid, p_city => NULL, p_notes => NULL);
  PERFORM set_config('essai.d_prod', v::text, true);
  PERFORM set_config('essai.t28', 'accepté', true);
EXCEPTION WHEN OTHERS THEN PERFORM set_config('essai.t28', SQLERRM, true);
  PERFORM set_config('essai.d_prod', '00000000-0000-0000-0000-000000000000', true); END $$;
DO $$ BEGIN
  PERFORM public.cancel_demand(p_demand_id => current_setting('essai.d_gen')::uuid);
  PERFORM set_config('essai.t29', 'accepté', true);
EXCEPTION WHEN OTHERS THEN PERFORM set_config('essai.t29', SQLERRM, true); END $$;
RESET ROLE;

-- ── Revendeur R2 : ni modification ni annulation des demandes de R1 ─────────────────────────────
SELECT set_config('request.jwt.claims', '{"sub":"00000000-0411-4000-8000-0000000000d1","role":"authenticated"}', true) IS NOT NULL;
SET LOCAL ROLE authenticated;
DO $$ BEGIN
  PERFORM public.cancel_demand(p_demand_id => current_setting('essai.d_prod')::uuid);
  PERFORM set_config('essai.t30', 'accepté', true);
EXCEPTION WHEN OTHERS THEN PERFORM set_config('essai.t30', SQLERRM, true); END $$;
RESET ROLE;

INSERT INTO resultats (controle, obtenu, ok) VALUES
  ('01 Visiteur : statut d''une campagne non modifiable (refus ou 0 ligne)', current_setting('essai.t01'),
   current_setting('essai.t01') IN ('42501', '0 ligne(s)')),
  ('02 Visiteur : notification d''ouverture refusée (42501)', current_setting('essai.t02'), current_setting('essai.t02') = '42501'),
  ('03 Visiteur : réouverture refusée (42501)', current_setting('essai.t03'), current_setting('essai.t03') = '42501'),
  ('04 Visiteur : report de date refusé (42501)', current_setting('essai.t04'), current_setting('essai.t04') = '42501'),
  ('05 Revendeur : statut d''une campagne ouverte (qu''il voit) non modifiable', current_setting('essai.t05'),
   current_setting('essai.t05') = '0 ligne(s)'),
  ('06 Revendeur : notification d''ouverture refusée', current_setting('essai.t06'), current_setting('essai.t06') = 'Action non autorisée.'),
  ('07 Revendeur : report de date refusé', current_setting('essai.t07'), current_setting('essai.t07') IN ('Action non autorisee', 'Action non autorisée')),
  ('08 Société B (filtre de sa société) : aucune ligne', current_setting('essai.t08'), current_setting('essai.t08') = '0 ligne(s)'),
  ('09 Société B (requête forgée avec la société de A) : aucune ligne', current_setting('essai.t09'), current_setting('essai.t09') = '0 ligne(s)'),
  ('10 Société B : notification d''ouverture d''une campagne de A refusée', current_setting('essai.t10'),
   current_setting('essai.t10') = 'Action non autorisée.'),
  ('11 Société B : report de date d''une destination de A refusé', current_setting('essai.t11'),
   current_setting('essai.t11') IN ('Action non autorisee', 'Action non autorisée')),
  ('12 Société A : brouillon → ouverte', current_setting('essai.t12'), current_setting('essai.t12') = '1 ligne(s)'),
  ('13 Société A : notification d''ouverture, appelée deux fois', current_setting('essai.t13'), current_setting('essai.t13') = 'accepté'),
  ('14 Société A : ouverte → suspendue', current_setting('essai.t14'), current_setting('essai.t14') = '1 ligne(s)'),
  ('15 Société A : suspendue → clôturée', current_setting('essai.t15'), current_setting('essai.t15') = '1 ligne(s)'),
  ('16 Société A : clôturée → ouverte refusée (statut d''origine : suspendue, ADR-047)', current_setting('essai.t16'),
   current_setting('essai.t16') = 'Une campagne terminée ne peut revenir qu''à son statut précédent (paused).'),
  ('17 Société A : annulée → ouverte refusée (A12)', current_setting('essai.t17'),
   current_setting('essai.t17') = 'Une campagne annulée ne peut pas être réactivée.'),
  ('18 Société A : ouverture sur une production en culture refusée (D2)', current_setting('essai.t18'),
   current_setting('essai.t18') = 'Une campagne ne peut être créée ou ouverte que sur une production récoltée (statut actuel de la production : growing).'),
  ('19 Société B : réouverture d''une campagne de A refusée', current_setting('essai.t19'),
   current_setting('essai.t19') = 'Action non autorisée sur cette campagne.'),
  ('20 Revendeur : réouverture refusée', current_setting('essai.t20'), current_setting('essai.t20') = 'Action non autorisée sur cette campagne.'),
  ('21 Administration : réouverture refusée (ADR-047)', current_setting('essai.t21'),
   current_setting('essai.t21') = 'Action non autorisée sur cette campagne.'),
  ('22 Société A : réouverture → statut d''origine (paused)', current_setting('essai.t22'), current_setting('essai.t22') = 'rendu : paused'),
  ('23 Société A : seconde réouverture refusée (déjà ouverte)', current_setting('essai.t23'),
   current_setting('essai.t23') = 'Cette campagne est déjà ouverte.'),
  ('24 Société A : report de date accepté, 1 revendeur notifié', current_setting('essai.t24'), current_setting('essai.t24') = 'true / 1'),
  ('25 Société A : demande générale refusée (message du Web)', current_setting('essai.t25'),
   current_setting('essai.t25') = 'Seuls les revendeurs et acheteurs professionnels peuvent publier une demande.'),
  ('26 R1 : demande générale créée (9 arguments du mobile)', current_setting('essai.t26'), current_setting('essai.t26') = 'accepté'),
  ('27 R1 : demande modifiée (9 arguments du mobile)', current_setting('essai.t27'), current_setting('essai.t27') = 'accepté'),
  ('28 R1 : demande sur production créée (5 arguments du mobile)', current_setting('essai.t28'), current_setting('essai.t28') = 'accepté'),
  ('29 R1 : demande annulée (1 argument du mobile)', current_setting('essai.t29'), current_setting('essai.t29') = 'accepté'),
  ('30 R2 : annulation d''une demande de R1 refusée', current_setting('essai.t30'),
   current_setting('essai.t30') = 'Demande introuvable ou vous n''avez pas l''autorisation de la modifier.');

-- État après les essais (lu par le superutilisateur).
INSERT INTO resultats (controle, obtenu, ok)
SELECT '31 Campagne ouverte inchangée après les refus (visiteur, revendeur, société B)', c.status, c.status = 'active'
FROM public.campaigns c WHERE c.id = '00000000-0411-4000-f000-0000000000a2';
INSERT INTO resultats (controle, obtenu, ok)
SELECT '32 Notification d''ouverture : R1 (province desservie) 1 fois, R2 (non desservie) 0',
       'R1 ' || count(*) FILTER (WHERE n.user_id = '00000000-0411-4000-8000-0000000000c1')
       || ', R2 ' || count(*) FILTER (WHERE n.user_id = '00000000-0411-4000-8000-0000000000d1'),
       count(*) FILTER (WHERE n.user_id = '00000000-0411-4000-8000-0000000000c1') = 1
       AND count(*) FILTER (WHERE n.user_id = '00000000-0411-4000-8000-0000000000d1') = 0
FROM public.notifications n
WHERE n.type = 'CAMPAGNE_OUVERTE' AND n.related_entity_id = '00000000-0411-4000-f000-0000000000a1';
INSERT INTO resultats (controle, obtenu, ok)
SELECT '33 Campagne rouverte : suspendue, date de fin inchangée, une ligne CAMPAIGN_REOPENED',
       c.status || ' | ' || (c.end_date = current_setting('essai.j30')::date) || ' | '
       || (SELECT count(*) FROM public.audit_logs a WHERE a.action = 'CAMPAIGN_REOPENED' AND a.entity_id = c.id),
       c.status = 'paused' AND c.end_date = current_setting('essai.j30')::date AND c.status_before_completion IS NULL
       AND (SELECT count(*) FROM public.audit_logs a WHERE a.action = 'CAMPAIGN_REOPENED' AND a.entity_id = c.id) = 1
FROM public.campaigns c WHERE c.id = '00000000-0411-4000-f000-0000000000a1';
INSERT INTO resultats (controle, obtenu, ok)
SELECT '34 Report : destination (ancienne date gardée), commande et notification de R1',
       (d.expected_arrival_date = current_setting('essai.j15')::date) || ' | ' || (d.previous_arrival_date = current_setting('essai.j12')::date)
       || ' | ' || (o.expected_arrival_date_snapshot = current_setting('essai.j15')::date)
       || ' | ' || (SELECT count(*) FROM public.notifications n WHERE n.type = 'DATE_ARRIVEE_MODIFIEE' AND n.related_entity_id = o.id
                     AND n.user_id = '00000000-0411-4000-8000-0000000000c1'),
       d.expected_arrival_date = current_setting('essai.j15')::date AND d.previous_arrival_date = current_setting('essai.j12')::date
       AND o.expected_arrival_date_snapshot = current_setting('essai.j15')::date
       AND (SELECT count(*) FROM public.notifications n WHERE n.type = 'DATE_ARRIVEE_MODIFIEE' AND n.related_entity_id = o.id
             AND n.user_id = '00000000-0411-4000-8000-0000000000c1') = 1
FROM public.campaign_destinations d JOIN public.orders o ON o.destination_id = d.id
WHERE d.id = '00000000-0411-4000-e000-0000000000a2';
INSERT INTO resultats (controle, obtenu, ok)
SELECT '35 Demande générale du mobile : unité par défaut, modifiée puis annulée',
       concat_ws(' | ', d.unit, d.quantity, d.city, d.status, d.province_id = current_setting('essai.p2')::uuid),
       d.reseller_id = '00000000-0411-4000-8000-0000000000c1' AND d.demand_type = 'general' AND d.unit = 'tonne'
       AND d.quantity = 8 AND d.city = 'Ville G3-1' AND d.status = 'cancelled' AND d.province_id = current_setting('essai.p2')::uuid
FROM public.demands d WHERE d.id = current_setting('essai.d_gen')::uuid;
INSERT INTO resultats (controle, obtenu, ok)
SELECT '36 Demande sur production du mobile : société ciblée B, active, notification de B',
       concat_ws(' | ', d.demand_type, d.status, d.target_company_id = '00000000-0411-4000-9000-0000000000b1',
                 (SELECT count(*) FROM public.notifications n WHERE n.type = 'DEMANDE_PRODUCTION_RECUE' AND n.related_entity_id = d.id
                   AND n.user_id = '00000000-0411-4000-8000-0000000000b1')),
       d.demand_type = 'production' AND d.status = 'active' AND d.target_company_id = '00000000-0411-4000-9000-0000000000b1'
       AND (SELECT count(*) FROM public.notifications n WHERE n.type = 'DEMANDE_PRODUCTION_RECUE' AND n.related_entity_id = d.id
             AND n.user_id = '00000000-0411-4000-8000-0000000000b1') = 1
FROM public.demands d WHERE d.id = current_setting('essai.d_prod')::uuid;

-- Droits relus dans le catalogue.
INSERT INTO resultats (controle, obtenu, ok)
SELECT '37 Les 8 fonctions de G3-1 : EXECUTE pour authenticated, jamais pour anon',
       string_agg(p.proname || ':' || has_function_privilege('anon', p.oid, 'EXECUTE') || '/' || has_function_privilege('authenticated', p.oid, 'EXECUTE'), ' ; ' ORDER BY p.proname),
       count(*) = 8 AND NOT bool_or(has_function_privilege('anon', p.oid, 'EXECUTE')) AND bool_and(has_function_privilege('authenticated', p.oid, 'EXECUTE'))
FROM pg_proc p JOIN pg_namespace ns ON ns.oid = p.pronamespace
WHERE ns.nspname = 'public' AND p.proname IN ('create_general_demand', 'create_production_demand', 'update_demand', 'cancel_demand',
  'create_campaign_with_destinations', 'reopen_campaign', 'update_destination_arrival_date', 'notify_resellers_on_campaign_opened');
INSERT INTO resultats (controle, obtenu, ok)
SELECT '38 RLS active : campagnes, destinations, zones, demandes, commandes, notifications',
       string_agg(c.relname || ':' || c.relrowsecurity, ' ; ' ORDER BY c.relname),
       count(*) = 6 AND bool_and(c.relrowsecurity)
FROM pg_class c JOIN pg_namespace ns ON ns.oid = c.relnamespace
WHERE ns.nspname = 'public' AND c.relname IN ('campaigns', 'campaign_destinations', 'campaign_delivery_zones', 'demands', 'orders', 'notifications');
INSERT INTO resultats (controle, obtenu, ok)
SELECT '39 Demandes : ni INSERT ni UPDATE directs pour anon et authenticated (MP-3b)',
       'anon ' || has_table_privilege('anon', 'public.demands', 'INSERT') || '/' || has_table_privilege('anon', 'public.demands', 'UPDATE')
       || ', authenticated ' || has_table_privilege('authenticated', 'public.demands', 'INSERT') || '/' || has_table_privilege('authenticated', 'public.demands', 'UPDATE'),
       NOT has_table_privilege('anon', 'public.demands', 'INSERT') AND NOT has_table_privilege('anon', 'public.demands', 'UPDATE')
       AND NOT has_table_privilege('authenticated', 'public.demands', 'INSERT') AND NOT has_table_privilege('authenticated', 'public.demands', 'UPDATE');

SELECT CASE WHEN ok THEN 'OK     ' ELSE 'ECHEC  ' END || controle || '  →  ' || coalesce(obtenu, '∅') AS resultat FROM resultats ORDER BY controle;
SELECT 'BILAN : ' || count(*) FILTER (WHERE ok) || '/' || count(*) AS bilan FROM resultats;
ROLLBACK;
