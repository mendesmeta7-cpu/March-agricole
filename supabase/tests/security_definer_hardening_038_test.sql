-- ============================================================================
-- Test de la migration 038 (durcissements de la revue SECURITY DEFINER) — BASE LOCALE SEULEMENT
-- ============================================================================
-- À exécuter sur une base locale jetable reconstruite depuis les migrations du dépôt (banc du kit
-- D:\radiza-kits-supabase, base « depot »), avec un superutilisateur local. JAMAIS sur Supabase :
-- le test crée des lignes d'essai (identifiants 00000000-…-0038…), toutes annulées par le ROLLBACK
-- final. Reprend et étend l'essai des messages du kit D (essais\banc\essai-messages.sql).
--
-- Sortie : une ligne « OK » ou « ECHEC » par contrôle, puis « BILAN : n/N ».
--   Avant la 038 : les contrôles de fuite (S-09, S-10, OBS-1 à OBS-4) sont en ECHEC, les contrôles
--   de non-régression (préfixe NR) sont OK. Après la 038 : tout est OK.
-- ============================================================================
BEGIN;
SET LOCAL session_replication_role = replica;
INSERT INTO public.profiles (id, role, full_name, onboarding_status) VALUES
  ('00000000-0038-4000-8000-0000000000a1', 'company', 'Essai 038 A', 'completed'),
  ('00000000-0038-4000-8000-0000000000b1', 'company', 'Essai 038 B', 'completed'),
  ('00000000-0038-4000-8000-0000000000c1', 'reseller', 'Essai 038 C', 'completed'),
  ('00000000-0038-4000-8000-0000000000d1', 'reseller', 'Essai 038 D', 'completed');
-- Type explicite : le défaut 'wholesaler' est retiré par la 049 (lot Web 3b) ; même valeur qu'avant.
INSERT INTO public.resellers (id, business_name, country_id, province_id, reseller_type)
SELECT x.id::uuid, x.nom, p.country_id, p.id, 'wholesaler'
FROM (SELECT * FROM public.provinces ORDER BY id LIMIT 1) AS p,
     (VALUES ('00000000-0038-4000-8000-0000000000c1', 'Revendeur essai C'),
             ('00000000-0038-4000-8000-0000000000d1', 'Revendeur essai D')) AS x(id, nom);
INSERT INTO public.companies (id, name, slug, country_id, province_id, created_by)
SELECT x.id::uuid, x.nom, x.nom, p.country_id, p.id, x.auteur::uuid
FROM (SELECT * FROM public.provinces ORDER BY id LIMIT 1) AS p,
     (VALUES ('00000000-0038-4000-9000-0000000000a1', 'essai-038-a', '00000000-0038-4000-8000-0000000000a1'),
             ('00000000-0038-4000-9000-0000000000b1', 'essai-038-b', '00000000-0038-4000-8000-0000000000b1')) AS x(id, nom, auteur);
INSERT INTO public.company_members (company_id, user_id, role) VALUES
  ('00000000-0038-4000-9000-0000000000a1', '00000000-0038-4000-8000-0000000000a1', 'owner'),
  ('00000000-0038-4000-9000-0000000000b1', '00000000-0038-4000-8000-0000000000b1', 'owner');
INSERT INTO public.products (id, name, category) VALUES ('00000000-0038-4000-b000-000000000001', 'Produit d''essai 038', 'essai');
INSERT INTO public.company_products (id, company_id, product_id)
VALUES ('00000000-0038-4000-b000-0000000000a1', '00000000-0038-4000-9000-0000000000a1', '00000000-0038-4000-b000-000000000001');
INSERT INTO public.productions (id, company_id, product_id, company_product_id, title, location_name, main_image_url,
                                period_start, expected_quantity, unit, status, is_public)
VALUES ('00000000-0038-4000-c000-0000000000a1', '00000000-0038-4000-9000-0000000000a1', '00000000-0038-4000-b000-000000000001',
        '00000000-0038-4000-b000-0000000000a1', 'Production privée de A', 'essai', 'essai', '2026-01-01', 4321, 'tonne', 'harvested', FALSE);
INSERT INTO public.campaigns (id, company_id, production_id, product_id, title, marketable_quantity, unit, unit_price, start_date, status)
VALUES ('00000000-0038-4000-f000-0000000000a1', '00000000-0038-4000-9000-0000000000a1', '00000000-0038-4000-c000-0000000000a1',
        '00000000-0038-4000-b000-000000000001', 'Campagne d''essai 038', 20, 'tonne', 1, current_date, 'draft');
INSERT INTO public.demands (id, reseller_id, product_id, country_id, province_id, quantity, demand_type)
SELECT '00000000-0038-4000-d000-0000000000c1', '00000000-0038-4000-8000-0000000000c1', '00000000-0038-4000-b000-000000000001',
       p.country_id, p.id, 10, 'general'
FROM (SELECT * FROM public.provinces ORDER BY id LIMIT 1) AS p;
INSERT INTO public.demand_responses (id, demand_id, company_id, production_id, proposed_quantity, unit_price, status)
VALUES ('00000000-0038-4000-e000-0000000000a1', '00000000-0038-4000-d000-0000000000c1', '00000000-0038-4000-9000-0000000000a1',
        '00000000-0038-4000-c000-0000000000a1', 10, 987.65, 'proposed');
SET LOCAL session_replication_role = origin;

CREATE TEMP TABLE resultats (n serial, controle text, obtenu text, ok boolean);
GRANT ALL ON resultats TO PUBLIC;
GRANT USAGE ON SEQUENCE resultats_n_seq TO PUBLIC;

-- ── OBS-3 : demand_response_target_is_valid ──────────────────────────────────────────────────────
SELECT set_config('request.jwt.claims', '{"sub":"00000000-0038-4000-8000-0000000000d1","role":"authenticated"}', true) IS NOT NULL;
SET LOCAL ROLE authenticated;
INSERT INTO resultats (controle, obtenu, ok)
SELECT 'OBS-3 revendeur D : même réponse pour la société A (propriétaire) et pour la société B',
       coalesce(a, 'NULL') || ' | ' || coalesce(b, 'NULL'), a IS NOT DISTINCT FROM b
FROM (SELECT public.demand_response_target_is_valid('00000000-0038-4000-c000-0000000000a1', '00000000-0038-4000-9000-0000000000a1', '00000000-0038-4000-d000-0000000000c1') AS a,
             public.demand_response_target_is_valid('00000000-0038-4000-c000-0000000000a1', '00000000-0038-4000-9000-0000000000b1', '00000000-0038-4000-d000-0000000000c1') AS b) AS x;
RESET ROLE;
SELECT set_config('request.jwt.claims', '{"sub":"00000000-0038-4000-8000-0000000000a1","role":"authenticated"}', true) IS NOT NULL;
SET LOCAL ROLE authenticated;
INSERT INTO resultats (controle, obtenu, ok)
SELECT 'NR OBS-3 société A : sa propre production est valide (NULL)', coalesce(v, 'NULL'), v IS NULL
FROM (SELECT public.demand_response_target_is_valid('00000000-0038-4000-c000-0000000000a1', '00000000-0038-4000-9000-0000000000a1', '00000000-0038-4000-d000-0000000000c1') AS v) AS x;
DO $$ BEGIN
  UPDATE public.demand_responses SET unit_price = 987.65, proposed_quantity = 10 WHERE id = '00000000-0038-4000-e000-0000000000a1';
  PERFORM set_config('essai.nr3', 'acceptée', true);
EXCEPTION WHEN OTHERS THEN PERFORM set_config('essai.nr3', SQLERRM, true); END $$;
INSERT INTO resultats (controle, obtenu, ok)
SELECT 'NR OBS-3 société A : modification de sa proposition (déclencheur de garde)', current_setting('essai.nr3'), current_setting('essai.nr3') = 'acceptée';
RESET ROLE;

-- ── OBS-2 : create_order_from_demand_response ───────────────────────────────────────────────────
SELECT set_config('request.jwt.claims', '{"sub":"00000000-0038-4000-8000-0000000000d1","role":"authenticated"}', true) IS NOT NULL;
SET LOCAL ROLE authenticated;
DO $$ BEGIN
  PERFORM * FROM public.create_order_from_demand_response('00000000-0038-4000-8000-0000000000d1', '00000000-0038-4000-e000-0000000000a1', 1, NULL, NULL, NULL, NULL, 1);
  PERFORM set_config('essai.o2', 'commande créée', true);
EXCEPTION WHEN OTHERS THEN PERFORM set_config('essai.o2', SQLERRM, true); END $$;
INSERT INTO resultats (controle, obtenu, ok)
SELECT 'OBS-2 revendeur D étranger à la demande : ni prix ni statut révélés', current_setting('essai.o2'),
       current_setting('essai.o2') = 'Cette proposition ne correspond pas à votre demande initiale.';
RESET ROLE;
SELECT set_config('request.jwt.claims', '{"sub":"00000000-0038-4000-8000-0000000000c1","role":"authenticated"}', true) IS NOT NULL;
SET LOCAL ROLE authenticated;
DO $$ BEGIN
  PERFORM * FROM public.create_order_from_demand_response('00000000-0038-4000-8000-0000000000c1', '00000000-0038-4000-e000-0000000000a1', 1, NULL, NULL, NULL, NULL, 1);
  PERFORM set_config('essai.nr2a', 'commande créée', true);
EXCEPTION WHEN OTHERS THEN PERFORM set_config('essai.nr2a', SQLERRM, true); END $$;
INSERT INTO resultats (controle, obtenu, ok)
SELECT 'NR OBS-2 revendeur C : prix modifié refusé, avec le nouveau prix de SA proposition', current_setting('essai.nr2a'),
       current_setting('essai.nr2a') LIKE 'Le prix de cette proposition a été modifié%987.65%';
DO $$ DECLARE r record; BEGIN
  SELECT * INTO r FROM public.create_order_from_demand_response('00000000-0038-4000-8000-0000000000c1', '00000000-0038-4000-e000-0000000000a1', 1,
    (SELECT id FROM public.provinces ORDER BY id LIMIT 1), 'Ville d''essai', NULL, NULL, 987.65);
  PERFORM set_config('essai.nr2b', 'commande créée', true);
  PERFORM set_config('essai.numero', r.order_number, true);
EXCEPTION WHEN OTHERS THEN PERFORM set_config('essai.nr2b', SQLERRM, true); PERFORM set_config('essai.numero', '', true); END $$;
INSERT INTO resultats (controle, obtenu, ok)
SELECT 'NR OBS-2 revendeur C : commande depuis sa proposition', current_setting('essai.nr2b'), current_setting('essai.nr2b') = 'commande créée';
RESET ROLE;

-- ── S-09 : aides de politiques ──────────────────────────────────────────────────────────────────
SELECT set_config('request.jwt.claims', '{"sub":"00000000-0038-4000-8000-0000000000d1","role":"authenticated"}', true) IS NOT NULL;
SET LOCAL ROLE authenticated;
INSERT INTO resultats (controle, obtenu, ok)
SELECT 'S-09 revendeur D interroge les commandes de C (production)', v::text, v = false
FROM (SELECT public.reseller_has_order_or_demand_on_production('00000000-0038-4000-c000-0000000000a1', '00000000-0038-4000-8000-0000000000c1') AS v) AS x;
INSERT INTO resultats (controle, obtenu, ok)
SELECT 'S-09 revendeur D interroge les commandes de C (produit de société)', v::text, v = false
FROM (SELECT public.reseller_has_order_on_company_product('00000000-0038-4000-b000-0000000000a1', '00000000-0038-4000-8000-0000000000c1') AS v) AS x;
RESET ROLE;
SELECT set_config('request.jwt.claims', '', true) IS NOT NULL;
SET LOCAL ROLE anon;
INSERT INTO resultats (controle, obtenu, ok)
SELECT 'S-09 visiteur sans compte interroge les commandes de C', v::text, v = false
FROM (SELECT public.reseller_has_order_or_demand_on_production('00000000-0038-4000-c000-0000000000a1', '00000000-0038-4000-8000-0000000000c1') AS v) AS x;
RESET ROLE;
SELECT set_config('request.jwt.claims', '{"sub":"00000000-0038-4000-8000-0000000000c1","role":"authenticated"}', true) IS NOT NULL;
SET LOCAL ROLE authenticated;
INSERT INTO resultats (controle, obtenu, ok)
SELECT 'NR S-09 revendeur C : ses propres commandes (production, produit de société)', a::text || ' / ' || b::text, a AND b
FROM (SELECT public.reseller_has_order_or_demand_on_production('00000000-0038-4000-c000-0000000000a1', '00000000-0038-4000-8000-0000000000c1') AS a,
             public.reseller_has_order_on_company_product('00000000-0038-4000-b000-0000000000a1', '00000000-0038-4000-8000-0000000000c1') AS b) AS x;
INSERT INTO resultats (controle, obtenu, ok)
SELECT 'NR S-09 revendeur C voit la production privée sur laquelle il a commandé (politique)', count(*)::text, count(*) = 1
FROM public.productions WHERE id = '00000000-0038-4000-c000-0000000000a1';
RESET ROLE;

-- ── S-10 : get_campaign_stock_summary ───────────────────────────────────────────────────────────
SELECT set_config('request.jwt.claims', '{"sub":"00000000-0038-4000-8000-0000000000d1","role":"authenticated"}', true) IS NOT NULL;
SET LOCAL ROLE authenticated;
DO $$ BEGIN
  PERFORM * FROM public.get_campaign_stock_summary('00000000-0038-4000-f000-0000000000a1');
  PERFORM set_config('essai.s10', 'volumes lus', true);
EXCEPTION WHEN OTHERS THEN PERFORM set_config('essai.s10', SQLERRM, true); END $$;
INSERT INTO resultats (controle, obtenu, ok)
SELECT 'S-10 revendeur D lit les volumes d''une campagne de A', current_setting('essai.s10'), current_setting('essai.s10') LIKE 'Campagne introuvable%';
RESET ROLE;
SELECT set_config('request.jwt.claims', '{"sub":"00000000-0038-4000-8000-0000000000a1","role":"authenticated"}', true) IS NOT NULL;
SET LOCAL ROLE authenticated;
INSERT INTO resultats (controle, obtenu, ok)
SELECT 'NR S-10 société A lit les volumes de sa campagne', coalesce(marketable_quantity::text, 'NULL'), marketable_quantity = 20
FROM public.get_campaign_stock_summary('00000000-0038-4000-f000-0000000000a1');

-- ── OBS-4 : lookup_order_for_delivery (société A, commande de C) ─────────────────────────────────
INSERT INTO resultats (controle, obtenu, ok)
SELECT 'OBS-4 société A : commande trouvée par son numéro, sans jeton du QR', count(*)::text || ' ligne(s), jeton ' ||
       coalesce(max(CASE WHEN qr_code_token IS NULL THEN 'absent' ELSE 'renvoyé' END), '-'),
       count(*) = 1 AND bool_and(qr_code_token IS NULL)
FROM public.lookup_order_for_delivery(current_setting('essai.numero'));
RESET ROLE;
SELECT set_config('request.jwt.claims', '{"sub":"00000000-0038-4000-8000-0000000000b1","role":"authenticated"}', true) IS NOT NULL;
SET LOCAL ROLE authenticated;
INSERT INTO resultats (controle, obtenu, ok)
SELECT 'NR OBS-4 société B : commande de A introuvable', count(*)::text, count(*) = 0
FROM public.lookup_order_for_delivery(current_setting('essai.numero'));

-- ── OBS-1 : guard_campaign_business_rules (société B) ───────────────────────────────────────────
-- D-26 (047) : les insertions directes ci-dessous visent les déclencheurs de campagne ; le chemin de
-- create_campaign_with_destinations est simulé (réglage local), sans effet avant la 047.
SELECT set_config('radiza.creation_campagne', 'mp4', true) IS NOT NULL;
DO $$ BEGIN
  INSERT INTO public.campaigns (company_id, production_id, product_id, title, marketable_quantity, unit, unit_price, start_date, status)
  VALUES ('00000000-0038-4000-9000-0000000000b1', '00000000-0038-4000-c000-0000000000a1', '00000000-0038-4000-b000-000000000001',
          'essai', 999999, 'tonne', 1, current_date, 'active');
  PERFORM set_config('essai.c1', 'insertion acceptée', true);
EXCEPTION WHEN OTHERS THEN PERFORM set_config('essai.c1', SQLERRM, true); END $$;
INSERT INTO resultats (controle, obtenu, ok)
SELECT 'OBS-1 société B sur la production privée de A : ni volume ni statut révélés', current_setting('essai.c1'),
       current_setting('essai.c1') = 'La production d''une campagne doit appartenir à la même exploitation.';
DO $$ BEGIN
  INSERT INTO public.campaigns (company_id, production_id, product_id, title, marketable_quantity, unit, unit_price, start_date, status)
  VALUES ('00000000-0038-4000-9000-0000000000a1', '00000000-0038-4000-c000-0000000000a1', '00000000-0038-4000-b000-000000000001',
          'essai', 999999, 'tonne', 1, current_date, 'active');
  PERFORM set_config('essai.c2', 'insertion acceptée', true);
EXCEPTION WHEN OTHERS THEN PERFORM set_config('essai.c2', SQLERRM, true); END $$;
INSERT INTO resultats (controle, obtenu, ok)
SELECT 'OBS-1 société B au nom de A : refus avant toute lecture de la production', current_setting('essai.c2'),
       current_setting('essai.c2') = 'Vous ne pouvez gérer que les campagnes de votre exploitation.';
RESET ROLE;
SELECT set_config('request.jwt.claims', '{"sub":"00000000-0038-4000-8000-0000000000a1","role":"authenticated"}', true) IS NOT NULL;
SET LOCAL ROLE authenticated;
DO $$ BEGIN
  INSERT INTO public.campaigns (company_id, production_id, product_id, title, marketable_quantity, unit, unit_price, start_date, status)
  VALUES ('00000000-0038-4000-9000-0000000000a1', '00000000-0038-4000-c000-0000000000a1', '00000000-0038-4000-b000-000000000001',
          'essai', 10, 'tonne', 1, current_date, 'draft');
  PERFORM set_config('essai.nr1a', 'insertion acceptée', true);
EXCEPTION WHEN OTHERS THEN PERFORM set_config('essai.nr1a', SQLERRM, true); END $$;
INSERT INTO resultats (controle, obtenu, ok)
SELECT 'NR OBS-1 société A : campagne sur sa production récoltée', current_setting('essai.nr1a'), current_setting('essai.nr1a') = 'insertion acceptée';
DO $$ BEGIN
  INSERT INTO public.campaigns (company_id, production_id, product_id, title, marketable_quantity, unit, unit_price, start_date, status)
  VALUES ('00000000-0038-4000-9000-0000000000a1', '00000000-0038-4000-c000-0000000000a1', '00000000-0038-4000-b000-000000000001',
          'essai', 999999, 'tonne', 1, current_date, 'active');
  PERFORM set_config('essai.nr1b', 'insertion acceptée', true);
EXCEPTION WHEN OTHERS THEN PERFORM set_config('essai.nr1b', SQLERRM, true); END $$;
INSERT INTO resultats (controle, obtenu, ok)
SELECT 'NR OBS-1 société A : volume excessif refusé avec SES volumes', current_setting('essai.nr1b'),
       current_setting('essai.nr1b') LIKE '%4321%';
RESET ROLE;

SELECT CASE WHEN ok THEN 'OK    ' ELSE 'ECHEC ' END || controle || ' → ' || coalesce(obtenu, 'NULL') FROM resultats ORDER BY n;
SELECT 'BILAN : ' || count(*) FILTER (WHERE ok) || '/' || count(*) FROM resultats;
ROLLBACK;
