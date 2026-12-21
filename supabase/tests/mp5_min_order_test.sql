-- ============================================================================
-- MP-5 (S-08, B5) : quantité minimale de commande bornée par la quantité mise en vente — BASE LOCALE SEULEMENT
-- ============================================================================
-- À exécuter sur une base locale jetable reconstruite depuis les migrations du dépôt (banc du kit
-- D:\radiza-kits-supabase, base « depot »), avec un superutilisateur local. JAMAIS sur Supabase :
-- lignes d'essai (identifiants 00000000-0405-…), toutes annulées par le ROLLBACK final.
--
-- Joué dans l'état « 038 appliquée » (avant MP-5 : les contrôles B5 échouent) puis « 038 + MP-6 +
-- MP-5 » (attendu 12/12). Le contrôle OBS-1 de la 038 doit rester premier : une autre société
-- reçoit le refus d'appartenance, pas le message de MP-5 ni les volumes de la production.
-- Sortie : une ligne « OK » ou « ECHEC » par contrôle, puis « BILAN : n/N ».
-- ============================================================================
BEGIN;
SET LOCAL session_replication_role = replica;
INSERT INTO public.profiles (id, role, full_name, onboarding_status) VALUES
  ('00000000-0405-4000-8000-0000000000a1', 'company', 'Essai MP-5 société A', 'completed'),
  ('00000000-0405-4000-8000-0000000000b1', 'company', 'Essai MP-5 société B', 'completed');
INSERT INTO public.companies (id, name, slug, country_id, province_id, created_by)
SELECT x.id::uuid, x.nom, x.nom, p.country_id, p.id, x.auteur::uuid
FROM (SELECT * FROM public.provinces ORDER BY id LIMIT 1) AS p,
     (VALUES ('00000000-0405-4000-9000-0000000000a1', 'essai-mp5-a', '00000000-0405-4000-8000-0000000000a1'),
             ('00000000-0405-4000-9000-0000000000b1', 'essai-mp5-b', '00000000-0405-4000-8000-0000000000b1')) AS x(id, nom, auteur);
INSERT INTO public.company_members (company_id, user_id, role) VALUES
  ('00000000-0405-4000-9000-0000000000a1', '00000000-0405-4000-8000-0000000000a1', 'owner'),
  ('00000000-0405-4000-9000-0000000000b1', '00000000-0405-4000-8000-0000000000b1', 'owner');
INSERT INTO public.products (id, name, category) VALUES ('00000000-0405-4000-b000-000000000001', 'Produit d''essai MP-5', 'essai');
INSERT INTO public.company_products (id, company_id, product_id)
VALUES ('00000000-0405-4000-b000-0000000000a1', '00000000-0405-4000-9000-0000000000a1', '00000000-0405-4000-b000-000000000001');
INSERT INTO public.productions (id, company_id, product_id, company_product_id, title, location_name, main_image_url,
                                period_start, expected_quantity, unit, status, is_public)
VALUES ('00000000-0405-4000-c000-0000000000a1', '00000000-0405-4000-9000-0000000000a1', '00000000-0405-4000-b000-000000000001',
        '00000000-0405-4000-b000-0000000000a1', 'Production de A', 'essai', 'essai', '2026-01-01', 100, 'tonne', 'harvested', TRUE);
-- Campagnes existantes de A (quantité 20) : c1 active (minimum 1), c2 brouillon (minimum 15),
-- c3 brouillon (modifiée par update_campaign_with_destinations).
INSERT INTO public.campaigns (id, company_id, production_id, product_id, title, marketable_quantity, min_order_quantity,
                              unit, unit_price, start_date, status)
SELECT x.id::uuid, '00000000-0405-4000-9000-0000000000a1', '00000000-0405-4000-c000-0000000000a1',
       '00000000-0405-4000-b000-000000000001', x.titre, 20, x.minimum, 'tonne', 1, current_date, x.statut
FROM (VALUES ('00000000-0405-4000-f000-0000000000c1', 'Campagne active MP-5', 1, 'active'),
             ('00000000-0405-4000-f000-0000000000c2', 'Campagne brouillon MP-5', 15, 'draft'),
             ('00000000-0405-4000-f000-0000000000c3', 'Campagne modifiée MP-5', 1, 'draft')) AS x(id, titre, minimum, statut);
SET LOCAL session_replication_role = origin;

CREATE TEMP TABLE resultats (n serial, controle text, obtenu text, ok boolean);
GRANT ALL ON resultats TO PUBLIC;
GRANT USAGE ON SEQUENCE resultats_n_seq TO PUBLIC;
SELECT set_config('essai.message', 'La quantité minimale de commande ne peut pas dépasser la quantité mise en vente.', true) IS NOT NULL;
-- D-26 (047) : les insertions directes ci-dessous visent les déclencheurs de campagne ; le chemin de
-- create_campaign_with_destinations est simulé (réglage local), sans effet avant la 047.
SELECT set_config('radiza.creation_campagne', 'mp4', true) IS NOT NULL;

-- ── Société A (propriétaire) ────────────────────────────────────────────────────────────────────
SELECT set_config('request.jwt.claims', '{"sub":"00000000-0405-4000-8000-0000000000a1","role":"authenticated"}', true) IS NOT NULL;
SET LOCAL ROLE authenticated;
DO $$ BEGIN
  INSERT INTO public.campaigns (company_id, production_id, product_id, title, marketable_quantity, min_order_quantity,
                                unit, unit_price, start_date, status)
  VALUES ('00000000-0405-4000-9000-0000000000a1', '00000000-0405-4000-c000-0000000000a1', '00000000-0405-4000-b000-000000000001',
          'Création au-dessus', 20, 30, 'tonne', 1, current_date, 'draft');
  PERFORM set_config('essai.a1', 'acceptée', true);
EXCEPTION WHEN OTHERS THEN PERFORM set_config('essai.a1', SQLERRM, true); END $$;
DO $$ BEGIN
  INSERT INTO public.campaigns (company_id, production_id, product_id, title, marketable_quantity, min_order_quantity,
                                unit, unit_price, start_date, status)
  VALUES ('00000000-0405-4000-9000-0000000000a1', '00000000-0405-4000-c000-0000000000a1', '00000000-0405-4000-b000-000000000001',
          'Création à égalité', 20, 20, 'tonne', 1, current_date, 'draft');
  PERFORM set_config('essai.a2', 'acceptée', true);
EXCEPTION WHEN OTHERS THEN PERFORM set_config('essai.a2', SQLERRM, true); END $$;
DO $$ BEGIN
  UPDATE public.campaigns SET min_order_quantity = 25 WHERE id = '00000000-0405-4000-f000-0000000000c1';
  PERFORM set_config('essai.a3', 'acceptée', true);
EXCEPTION WHEN OTHERS THEN PERFORM set_config('essai.a3', SQLERRM, true); END $$;
DO $$ BEGIN
  UPDATE public.campaigns SET marketable_quantity = 10 WHERE id = '00000000-0405-4000-f000-0000000000c2';
  PERFORM set_config('essai.a4', 'acceptée', true);
EXCEPTION WHEN OTHERS THEN PERFORM set_config('essai.a4', SQLERRM, true); END $$;
DO $$ BEGIN
  PERFORM public.update_campaign_with_destinations('00000000-0405-4000-f000-0000000000c3',
    jsonb_build_object('title', 'Campagne modifiée MP-5', 'description', NULL, 'marketable_quantity', 20, 'unit_price', 1,
                       'currency', 'USD', 'min_order_quantity', 50, 'start_date', current_date, 'end_date', NULL,
                       'availability_period', NULL),
    ARRAY[]::uuid[], NULL);
  PERFORM set_config('essai.a5', 'acceptée', true);
EXCEPTION WHEN OTHERS THEN PERFORM set_config('essai.a5', SQLERRM, true); END $$;
DO $$ BEGIN
  PERFORM public.update_campaign_with_destinations('00000000-0405-4000-f000-0000000000c3',
    jsonb_build_object('title', 'Campagne modifiée MP-5', 'description', NULL, 'marketable_quantity', 20, 'unit_price', 1,
                       'currency', 'USD', 'min_order_quantity', 5, 'start_date', current_date, 'end_date', NULL,
                       'availability_period', NULL),
    ARRAY[]::uuid[], NULL);
  PERFORM set_config('essai.a6', 'acceptée', true);
EXCEPTION WHEN OTHERS THEN PERFORM set_config('essai.a6', SQLERRM, true); END $$;
RESET ROLE;

-- ── Société B (OBS-1 : l'appartenance passe avant MP-5) ─────────────────────────────────────────
SELECT set_config('request.jwt.claims', '{"sub":"00000000-0405-4000-8000-0000000000b1","role":"authenticated"}', true) IS NOT NULL;
SET LOCAL ROLE authenticated;
DO $$ BEGIN
  INSERT INTO public.campaigns (company_id, production_id, product_id, title, marketable_quantity, min_order_quantity,
                                unit, unit_price, start_date, status)
  VALUES ('00000000-0405-4000-9000-0000000000a1', '00000000-0405-4000-c000-0000000000a1', '00000000-0405-4000-b000-000000000001',
          'Intrusion', 500, 900, 'tonne', 1, current_date, 'draft');
  PERFORM set_config('essai.b1', 'acceptée', true);
EXCEPTION WHEN OTHERS THEN PERFORM set_config('essai.b1', SQLERRM, true); END $$;
RESET ROLE;

INSERT INTO resultats (controle, obtenu, ok) VALUES
  ('Création avec minimum (30) > quantité (20) → refusée avec le message du Web', current_setting('essai.a1'),
   current_setting('essai.a1') = current_setting('essai.message')),
  ('NR création avec minimum = quantité (20) → acceptée', current_setting('essai.a2'), current_setting('essai.a2') = 'acceptée'),
  ('Modification du SEUL minimum (25 > 20) → refusée (colonne surveillée par le déclencheur)', current_setting('essai.a3'),
   current_setting('essai.a3') = current_setting('essai.message')),
  ('Baisse de la quantité (10) sous le minimum (15) → refusée', current_setting('essai.a4'),
   current_setting('essai.a4') = current_setting('essai.message')),
  ('update_campaign_with_destinations avec minimum (50) > quantité (20) → refusée', current_setting('essai.a5'),
   current_setting('essai.a5') = current_setting('essai.message')),
  ('NR update_campaign_with_destinations avec minimum 5 ≤ 20 → acceptée', current_setting('essai.a6'),
   current_setting('essai.a6') = 'acceptée'),
  ('OBS-1 (038) conservé : autre société → refus d''appartenance, ni message MP-5 ni volumes', current_setting('essai.b1'),
   current_setting('essai.b1') = 'Vous ne pouvez gérer que les campagnes de votre exploitation.');

INSERT INTO resultats (controle, obtenu, ok)
SELECT 'Campagnes existantes inchangées après les refus (c1 minimum 1, c2 quantité 20)',
       (SELECT min_order_quantity::text FROM public.campaigns WHERE id = '00000000-0405-4000-f000-0000000000c1') || ' | ' ||
       (SELECT marketable_quantity::text FROM public.campaigns WHERE id = '00000000-0405-4000-f000-0000000000c2'),
       (SELECT min_order_quantity FROM public.campaigns WHERE id = '00000000-0405-4000-f000-0000000000c1') = 1
       AND (SELECT marketable_quantity FROM public.campaigns WHERE id = '00000000-0405-4000-f000-0000000000c2') = 20;

-- ── Structure ───────────────────────────────────────────────────────────────────────────────────
INSERT INTO resultats (controle, obtenu, ok)
SELECT 'Déclencheur : min_order_quantity parmi les colonnes surveillées', coalesce(string_agg(event_object_column, ', ' ORDER BY event_object_column), 'aucune'),
       bool_or(event_object_column = 'min_order_quantity')
FROM information_schema.triggered_update_columns
WHERE trigger_schema = 'public' AND trigger_name = 'trg_guard_campaign_business_rules';
INSERT INTO resultats (controle, obtenu, ok)
SELECT 'Contrainte chk_campaign_min_order_le_marketable présente et validée',
       coalesce((SELECT 'validée : ' || convalidated FROM pg_constraint WHERE conname = 'chk_campaign_min_order_le_marketable'), 'absente'),
       coalesce((SELECT convalidated FROM pg_constraint WHERE conname = 'chk_campaign_min_order_le_marketable'), false);
-- Filet : même sans déclencheur (session_replication_role = replica), la contrainte refuse.
DO $$ BEGIN
  SET LOCAL session_replication_role = replica;
  UPDATE public.campaigns SET min_order_quantity = 99 WHERE id = '00000000-0405-4000-f000-0000000000c1';
  PERFORM set_config('essai.filet', 'acceptée', true);
EXCEPTION WHEN OTHERS THEN PERFORM set_config('essai.filet', SQLERRM, true); END $$;
SET LOCAL session_replication_role = origin;
INSERT INTO resultats (controle, obtenu, ok) VALUES
  ('Filet : écriture hors déclencheurs refusée par la contrainte', current_setting('essai.filet'),
   current_setting('essai.filet') LIKE '%chk_campaign_min_order_le_marketable%');
INSERT INTO resultats (controle, obtenu, ok)
SELECT 'Garde : SECURITY DEFINER, search_path vide, aucun droit EXECUTE client',
       prosecdef || ' | ' || coalesce(array_to_string(proconfig, ','), 'NULL') || ' | anon ' ||
       has_function_privilege('anon', oid, 'EXECUTE') || ' authenticated ' || has_function_privilege('authenticated', oid, 'EXECUTE'),
       prosecdef AND proconfig @> ARRAY['search_path=""']
       AND NOT has_function_privilege('anon', oid, 'EXECUTE') AND NOT has_function_privilege('authenticated', oid, 'EXECUTE')
FROM pg_proc WHERE oid = 'public.guard_campaign_business_rules()'::regprocedure;

SELECT CASE WHEN ok THEN 'OK    ' ELSE 'ECHEC ' END || controle || '  →  ' || obtenu AS ligne FROM resultats ORDER BY n;
SELECT 'BILAN : ' || count(*) FILTER (WHERE ok) || '/' || count(*) AS bilan FROM resultats;
ROLLBACK;
