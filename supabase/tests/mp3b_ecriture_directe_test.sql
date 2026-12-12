-- ============================================================================
-- MP-3b (S-04) : écriture directe des demandes fermée — BASE LOCALE SEULEMENT
-- ============================================================================
-- À exécuter sur une base locale jetable reconstruite depuis les migrations du dépôt (banc du kit
-- D:\radiza-kits-supabase, base « depot »), avec un superutilisateur local. JAMAIS sur Supabase :
-- lignes d'essai (identifiants 00000000-0410-…), toutes annulées par le ROLLBACK final.
--
-- Attendu : tout vert après MP-3a + MP-3b. Après MP-3a seule, les contrôles 1, 2 et 8 échouent (l'écriture
-- directe du revendeur est encore permise : c'est l'état du Web W1 et le trou S-04) ; le visiteur est déjà
-- refusé par la 030 (contrôle 3).
-- Sortie : une ligne « OK » ou « ECHEC » par contrôle, puis « BILAN : n/N ».
-- ============================================================================
BEGIN;
SET LOCAL session_replication_role = replica;
INSERT INTO public.profiles (id, role, full_name, onboarding_status) VALUES
  ('00000000-0410-4000-8000-0000000000a1', 'company',  'Essai MP-3b société A', 'completed'),
  ('00000000-0410-4000-8000-0000000000c1', 'reseller', 'Essai MP-3b revendeur R1', 'completed');
INSERT INTO public.resellers (id, business_name, country_id, province_id, reseller_type)
SELECT '00000000-0410-4000-8000-0000000000c1', 'Revendeur MP-3b', p.country_id, p.id, 'retailer'
FROM (SELECT * FROM public.provinces ORDER BY id LIMIT 1) AS p;
INSERT INTO public.companies (id, name, slug, country_id, province_id, created_by)
SELECT '00000000-0410-4000-9000-0000000000a1', 'essai-mp3b-a', 'essai-mp3b-a', p.country_id, p.id, '00000000-0410-4000-8000-0000000000a1'
FROM (SELECT * FROM public.provinces ORDER BY id LIMIT 1) AS p;
INSERT INTO public.company_members (company_id, user_id, role)
VALUES ('00000000-0410-4000-9000-0000000000a1', '00000000-0410-4000-8000-0000000000a1', 'owner');
INSERT INTO public.products (id, name, category, is_global, is_active)
VALUES ('00000000-0410-4000-b000-000000000001', 'Produit MP-3b', 'essai', TRUE, TRUE);
INSERT INTO public.company_products (id, company_id, product_id, is_active)
VALUES ('00000000-0410-4000-b000-0000000000a1', '00000000-0410-4000-9000-0000000000a1', '00000000-0410-4000-b000-000000000001', TRUE);
INSERT INTO public.productions (id, company_id, product_id, company_product_id, title, location_name, main_image_url,
                                period_start, expected_quantity, unit, status, is_public)
VALUES ('00000000-0410-4000-c000-0000000000a1', '00000000-0410-4000-9000-0000000000a1', '00000000-0410-4000-b000-000000000001',
        '00000000-0410-4000-b000-0000000000a1', 'A publique', 'essai', 'essai', '2026-01-01', 100, 'tonne', 'harvested', TRUE);
INSERT INTO public.demands (id, reseller_id, demand_type, product_id, quantity, unit, country_id, province_id, status)
SELECT x.id::uuid, '00000000-0410-4000-8000-0000000000c1', 'general',
       '00000000-0410-4000-b000-000000000001', 10, 'tonne', p.country_id, p.id, 'active'
FROM (SELECT * FROM public.provinces ORDER BY id LIMIT 1) AS p,
     (VALUES ('00000000-0410-4000-d000-0000000000a1'), ('00000000-0410-4000-d000-0000000000a2')) AS x(id);
SET LOCAL session_replication_role = origin;

CREATE TEMP TABLE resultats (n serial, controle text, obtenu text, ok boolean);
GRANT ALL ON resultats TO PUBLIC;
GRANT USAGE ON SEQUENCE resultats_n_seq TO PUBLIC;
SELECT set_config('essai.pays', (SELECT country_id::text FROM public.provinces ORDER BY id LIMIT 1), true) IS NOT NULL;
SELECT set_config('essai.p1', (SELECT id::text FROM public.provinces ORDER BY id LIMIT 1), true) IS NOT NULL;

-- ── Revendeur R1 : écriture directe, puis fonctions ─────────────────────────────────────────────
SELECT set_config('request.jwt.claims', '{"sub":"00000000-0410-4000-8000-0000000000c1","role":"authenticated"}', true) IS NOT NULL;
SET LOCAL ROLE authenticated;
DO $$ BEGIN
  INSERT INTO public.demands (reseller_id, demand_type, product_id, quantity, unit, country_id, province_id, status)
  VALUES ('00000000-0410-4000-8000-0000000000c1', 'general', '00000000-0410-4000-b000-000000000001', 1, 'tonne',
          current_setting('essai.pays')::uuid, current_setting('essai.p1')::uuid, 'converted');
  PERFORM set_config('essai.u1', 'acceptée', true);
EXCEPTION WHEN OTHERS THEN PERFORM set_config('essai.u1', SQLSTATE, true); END $$;
DO $$ BEGIN
  UPDATE public.demands SET status = 'expired' WHERE id = '00000000-0410-4000-d000-0000000000a2';
  PERFORM set_config('essai.u2', 'acceptée', true);
EXCEPTION WHEN OTHERS THEN PERFORM set_config('essai.u2', SQLSTATE, true); END $$;
DO $$ DECLARE v uuid; BEGIN
  v := public.create_general_demand('00000000-0410-4000-b000-000000000001', 2, 'tonne', current_setting('essai.pays')::uuid, current_setting('essai.p1')::uuid);
  PERFORM public.cancel_demand(v);
  PERFORM set_config('essai.u4', 'acceptée', true);
EXCEPTION WHEN OTHERS THEN PERFORM set_config('essai.u4', SQLERRM, true); END $$;
RESET ROLE;

SELECT set_config('request.jwt.claims', '{"role":"anon"}', true) IS NOT NULL;
SET LOCAL ROLE anon;
DO $$ BEGIN
  INSERT INTO public.demands (reseller_id, demand_type, product_id, quantity, unit, country_id, province_id)
  VALUES ('00000000-0410-4000-8000-0000000000c1', 'general', '00000000-0410-4000-b000-000000000001', 1, 'tonne',
          current_setting('essai.pays')::uuid, current_setting('essai.p1')::uuid);
  PERFORM set_config('essai.u3', 'acceptée', true);
EXCEPTION WHEN OTHERS THEN PERFORM set_config('essai.u3', SQLSTATE, true); END $$;
RESET ROLE;

-- ── Société A : proposition (inchangée) ; R1 : commande depuis la proposition → « converted » ───
SELECT set_config('request.jwt.claims', '{"sub":"00000000-0410-4000-8000-0000000000a1","role":"authenticated"}', true) IS NOT NULL;
SET LOCAL ROLE authenticated;
DO $$ DECLARE v uuid; BEGIN
  INSERT INTO public.demand_responses (demand_id, company_id, production_id, proposed_quantity, unit, unit_price, currency, status)
  VALUES ('00000000-0410-4000-d000-0000000000a1', '00000000-0410-4000-9000-0000000000a1', '00000000-0410-4000-c000-0000000000a1',
          5, 'tonne', 40, 'USD', 'proposed') RETURNING id INTO v;
  PERFORM set_config('essai.resp', v::text, true);
  PERFORM set_config('essai.u5', 'acceptée', true);
EXCEPTION WHEN OTHERS THEN PERFORM set_config('essai.u5', SQLERRM, true); PERFORM set_config('essai.resp', '00000000-0000-0000-0000-000000000000', true); END $$;
RESET ROLE;
SELECT set_config('request.jwt.claims', '{"sub":"00000000-0410-4000-8000-0000000000c1","role":"authenticated"}', true) IS NOT NULL;
SET LOCAL ROLE authenticated;
DO $$ BEGIN
  PERFORM public.create_order_from_demand_response('00000000-0410-4000-8000-0000000000c1', current_setting('essai.resp')::uuid, 2,
    current_setting('essai.p1')::uuid);
  PERFORM set_config('essai.u6', 'acceptée', true);
EXCEPTION WHEN OTHERS THEN PERFORM set_config('essai.u6', SQLERRM, true); END $$;
RESET ROLE;

INSERT INTO resultats (controle, obtenu, ok) VALUES
  ('1 Revendeur : INSERT direct refusé (42501)', current_setting('essai.u1'), current_setting('essai.u1') = '42501'),
  ('2 Revendeur : UPDATE direct de son statut refusé (42501)', current_setting('essai.u2'), current_setting('essai.u2') = '42501'),
  ('3 Visiteur : INSERT direct refusé (42501)', current_setting('essai.u3'), current_setting('essai.u3') = '42501'),
  ('4 NR fonctions de MP-3a : création puis annulation', current_setting('essai.u4'), current_setting('essai.u4') = 'acceptée'),
  ('5 NR proposition de la société (demand_responses inchangée)', current_setting('essai.u5'), current_setting('essai.u5') = 'acceptée'),
  ('6 NR commande depuis la proposition', current_setting('essai.u6'), current_setting('essai.u6') = 'acceptée');
INSERT INTO resultats (controle, obtenu, ok)
SELECT '7 NR create_order_from_demand_response passe la demande à « converted »', d.status, d.status = 'converted'
FROM public.demands d WHERE d.id = '00000000-0410-4000-d000-0000000000a1';
INSERT INTO resultats (controle, obtenu, ok)
SELECT '8 Droits de table : authenticated sans INSERT ni UPDATE, SELECT conservé',
       concat_ws(' ', has_table_privilege('authenticated', 'public.demands', 'INSERT'), has_table_privilege('authenticated', 'public.demands', 'UPDATE'),
                 has_table_privilege('authenticated', 'public.demands', 'SELECT')),
       NOT has_table_privilege('authenticated', 'public.demands', 'INSERT') AND NOT has_table_privilege('authenticated', 'public.demands', 'UPDATE')
       AND has_table_privilege('authenticated', 'public.demands', 'SELECT');

SELECT CASE WHEN ok THEN 'OK     ' ELSE 'ECHEC  ' END || controle || '  →  ' || coalesce(obtenu, '∅') AS resultat FROM resultats ORDER BY controle;
SELECT 'BILAN : ' || count(*) FILTER (WHERE ok) || '/' || count(*) AS bilan FROM resultats;
ROLLBACK;
