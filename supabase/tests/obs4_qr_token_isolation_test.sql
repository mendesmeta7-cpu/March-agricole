-- ============================================================================
-- OBS-4 : le jeton du QR ne donne à une Société aucun accès à la commande d'une autre — BASE LOCALE SEULEMENT
-- ============================================================================
-- À exécuter sur une base locale jetable reconstruite depuis les migrations du dépôt (banc du kit
-- D:\radiza-kits-supabase, base « depot »), avec un superutilisateur local. JAMAIS sur Supabase :
-- lignes d'essai (identifiants 00000000-0404-…), toutes annulées par le ROLLBACK final.
--
-- Question du propriétaire (2026-12-03) : le jeton permet-il à une Société de consulter les
-- commandes d'une autre Société ou d'effectuer une opération non autorisée ?
-- Seule `lookup_order_for_delivery` accepte le jeton en entrée ; les opérations sur une commande
-- prennent son identifiant ; aucun client n'écrit directement dans `orders` (030, SEC-03).
-- Ce test met une Société B en possession du jeton, du numéro et de l'identifiant d'une commande
-- de la Société A, et essaie tout. Il se joue à l'identique avant et après la 038.
--
-- Sortie : une ligne « OK » ou « ECHEC » par contrôle, puis « BILAN : n/N ».
-- ============================================================================
BEGIN;
SET LOCAL session_replication_role = replica;
INSERT INTO public.profiles (id, role, full_name, onboarding_status) VALUES
  ('00000000-0404-4000-8000-0000000000a1', 'company', 'Essai OBS-4 société A', 'completed'),
  ('00000000-0404-4000-8000-0000000000b1', 'company', 'Essai OBS-4 société B', 'completed'),
  ('00000000-0404-4000-8000-0000000000c1', 'reseller', 'Essai OBS-4 revendeur acheteur', 'completed'),
  ('00000000-0404-4000-8000-0000000000d1', 'reseller', 'Essai OBS-4 autre revendeur', 'completed');
-- Type explicite : le défaut 'wholesaler' est retiré par la 049 (lot Web 3b) ; même valeur qu'avant.
INSERT INTO public.resellers (id, business_name, country_id, province_id, reseller_type)
SELECT x.id::uuid, x.nom, p.country_id, p.id, 'wholesaler'
FROM (SELECT * FROM public.provinces ORDER BY id LIMIT 1) AS p,
     (VALUES ('00000000-0404-4000-8000-0000000000c1', 'Revendeur acheteur'),
             ('00000000-0404-4000-8000-0000000000d1', 'Autre revendeur')) AS x(id, nom);
INSERT INTO public.companies (id, name, slug, country_id, province_id, created_by)
SELECT x.id::uuid, x.nom, x.nom, p.country_id, p.id, x.auteur::uuid
FROM (SELECT * FROM public.provinces ORDER BY id LIMIT 1) AS p,
     (VALUES ('00000000-0404-4000-9000-0000000000a1', 'essai-obs4-a', '00000000-0404-4000-8000-0000000000a1'),
             ('00000000-0404-4000-9000-0000000000b1', 'essai-obs4-b', '00000000-0404-4000-8000-0000000000b1')) AS x(id, nom, auteur);
INSERT INTO public.company_members (company_id, user_id, role) VALUES
  ('00000000-0404-4000-9000-0000000000a1', '00000000-0404-4000-8000-0000000000a1', 'owner'),
  ('00000000-0404-4000-9000-0000000000b1', '00000000-0404-4000-8000-0000000000b1', 'owner');
INSERT INTO public.products (id, name, category) VALUES ('00000000-0404-4000-b000-000000000001', 'Produit d''essai OBS-4', 'essai');
INSERT INTO public.company_products (id, company_id, product_id)
VALUES ('00000000-0404-4000-b000-0000000000a1', '00000000-0404-4000-9000-0000000000a1', '00000000-0404-4000-b000-000000000001');
INSERT INTO public.productions (id, company_id, product_id, company_product_id, title, location_name, main_image_url,
                                period_start, expected_quantity, unit, status, is_public)
VALUES ('00000000-0404-4000-c000-0000000000a1', '00000000-0404-4000-9000-0000000000a1', '00000000-0404-4000-b000-000000000001',
        '00000000-0404-4000-b000-0000000000a1', 'Production de A', 'essai', 'essai', '2026-01-01', 100, 'tonne', 'harvested', TRUE);
INSERT INTO public.campaigns (id, company_id, production_id, product_id, title, marketable_quantity, unit, unit_price, start_date, status)
VALUES ('00000000-0404-4000-f000-0000000000a1', '00000000-0404-4000-9000-0000000000a1', '00000000-0404-4000-c000-0000000000a1',
        '00000000-0404-4000-b000-000000000001', 'Campagne d''essai OBS-4', 20, 'tonne', 1, current_date, 'active');
INSERT INTO public.orders (id, order_number, reseller_id, company_id, campaign_id, total_amount, currency,
                           delivery_province_id, status, qr_code_token)
SELECT '00000000-0404-4000-e000-0000000000a1', 'CMD-ESSAI-OBS4-A', '00000000-0404-4000-8000-0000000000c1',
       '00000000-0404-4000-9000-0000000000a1', '00000000-0404-4000-f000-0000000000a1', 10, 'USD', p.id, 'ready',
       'a404a404a404a404a404a404a404a404a404a404a404a404'
FROM (SELECT * FROM public.provinces ORDER BY id LIMIT 1) AS p;
INSERT INTO public.order_items (order_id, product_id, quantity, unit, unit_price, subtotal)
VALUES ('00000000-0404-4000-e000-0000000000a1', '00000000-0404-4000-b000-000000000001', 2, 'tonne', 5, 10);
SET LOCAL session_replication_role = origin;

CREATE TEMP TABLE resultats (n serial, controle text, obtenu text, ok boolean);
GRANT ALL ON resultats TO PUBLIC;
GRANT USAGE ON SEQUENCE resultats_n_seq TO PUBLIC;
-- Valeurs que la Société B est réputée connaître (QR photographié, numéro, identifiant).
SELECT set_config('essai.jeton', 'a404a404a404a404a404a404a404a404a404a404a404a404', true) IS NOT NULL,
       set_config('essai.numero', 'CMD-ESSAI-OBS4-A', true) IS NOT NULL,
       set_config('essai.commande', '00000000-0404-4000-e000-0000000000a1', true) IS NOT NULL;

-- ── Société B, en possession du jeton, du numéro et de l'identifiant ────────────────────────────
SELECT set_config('request.jwt.claims', '{"sub":"00000000-0404-4000-8000-0000000000b1","role":"authenticated"}', true) IS NOT NULL;
SET LOCAL ROLE authenticated;
INSERT INTO resultats (controle, obtenu, ok)
SELECT 'B : recherche par le jeton de A → aucune ligne (même réponse qu''un jeton inexistant)',
       a || ' ligne(s) | jeton inexistant : ' || z, a = 0 AND z = 0
FROM (SELECT (SELECT count(*) FROM public.lookup_order_for_delivery(current_setting('essai.jeton'))) AS a,
             (SELECT count(*) FROM public.lookup_order_for_delivery(repeat('f', 48))) AS z) AS x;
INSERT INTO resultats (controle, obtenu, ok)
SELECT 'B : recherche par le numéro et par l''identifiant de A → aucune ligne',
       n || ' | ' || i, n = 0 AND i = 0
FROM (SELECT (SELECT count(*) FROM public.lookup_order_for_delivery(current_setting('essai.numero'))) AS n,
             (SELECT count(*) FROM public.lookup_order_for_delivery(current_setting('essai.commande'))) AS i) AS x;
INSERT INTO resultats (controle, obtenu, ok)
SELECT 'B : lecture directe (API) de la commande, de ses lignes et de ses réservations par le jeton ou l''identifiant → rien',
       o || ' | ' || l || ' | ' || r, o = 0 AND l = 0 AND r = 0
FROM (SELECT (SELECT count(*) FROM public.orders WHERE qr_code_token = current_setting('essai.jeton')
                                               OR id = current_setting('essai.commande')::uuid) AS o,
             (SELECT count(*) FROM public.order_items WHERE order_id = current_setting('essai.commande')::uuid) AS l,
             (SELECT count(*) FROM public.stock_reservations WHERE order_id = current_setting('essai.commande')::uuid) AS r) AS x;
DO $$ BEGIN
  PERFORM public.confirm_order_delivery(current_setting('essai.commande')::uuid, 'essai');
  PERFORM set_config('essai.b1', 'acceptée', true);
EXCEPTION WHEN OTHERS THEN PERFORM set_config('essai.b1', SQLERRM, true); END $$;
DO $$ BEGIN
  PERFORM public.update_order_status(current_setting('essai.commande')::uuid, 'preparing');
  PERFORM set_config('essai.b2', 'acceptée', true);
EXCEPTION WHEN OTHERS THEN PERFORM set_config('essai.b2', SQLERRM, true); END $$;
DO $$ BEGIN
  PERFORM public.cancel_order_and_release_reservation(current_setting('essai.commande')::uuid, 'essai');
  PERFORM set_config('essai.b3', 'acceptée', true);
EXCEPTION WHEN OTHERS THEN PERFORM set_config('essai.b3', SQLERRM, true); END $$;
DO $$ BEGIN
  UPDATE public.orders SET status = 'delivered' WHERE qr_code_token = current_setting('essai.jeton');
  PERFORM set_config('essai.b4', 'acceptée', true);
EXCEPTION WHEN OTHERS THEN PERFORM set_config('essai.b4', SQLERRM, true); END $$;
DO $$ BEGIN
  UPDATE public.orders SET qr_code_token = repeat('b', 48) WHERE id = current_setting('essai.commande')::uuid;
  PERFORM set_config('essai.b5', 'acceptée', true);
EXCEPTION WHEN OTHERS THEN PERFORM set_config('essai.b5', SQLERRM, true); END $$;
RESET ROLE;
INSERT INTO resultats (controle, obtenu, ok) VALUES
  ('B : confirmation de livraison de la commande de A → refusée', current_setting('essai.b1'), current_setting('essai.b1') LIKE 'Accès refusé%'),
  ('B : changement de statut de la commande de A → refusé', current_setting('essai.b2'), current_setting('essai.b2') LIKE 'Accès refusé%'),
  ('B : annulation de la commande de A → refusée', current_setting('essai.b3'), current_setting('essai.b3') LIKE 'Accès refusé%'),
  ('B : écriture directe du statut (API) → refusée', current_setting('essai.b4'), current_setting('essai.b4') LIKE 'permission denied%'),
  ('B : écriture directe du jeton (API) → refusée', current_setting('essai.b5'), current_setting('essai.b5') LIKE 'permission denied%');
INSERT INTO resultats (controle, obtenu, ok)
SELECT 'Commande de A intacte après les essais de B (statut, jeton, livraison)',
       status || ' | ' || (qr_code_token = current_setting('essai.jeton')) || ' | ' || coalesce(delivered_by::text, 'NULL'),
       status = 'ready' AND qr_code_token = current_setting('essai.jeton') AND delivered_by IS NULL
FROM public.orders WHERE id = current_setting('essai.commande')::uuid;

-- ── Autre revendeur et visiteur sans compte ─────────────────────────────────────────────────────
SELECT set_config('request.jwt.claims', '{"sub":"00000000-0404-4000-8000-0000000000d1","role":"authenticated"}', true) IS NOT NULL;
SET LOCAL ROLE authenticated;
INSERT INTO resultats (controle, obtenu, ok)
SELECT 'Autre revendeur : recherche et lecture directe par le jeton → rien', l || ' | ' || o, l = 0 AND o = 0
FROM (SELECT (SELECT count(*) FROM public.lookup_order_for_delivery(current_setting('essai.jeton'))) AS l,
             (SELECT count(*) FROM public.orders WHERE qr_code_token = current_setting('essai.jeton')) AS o) AS x;
RESET ROLE;
SELECT set_config('request.jwt.claims', '', true) IS NOT NULL;
SET LOCAL ROLE anon;
DO $$
DECLARE v bigint;
BEGIN
  SELECT count(*) INTO v FROM public.lookup_order_for_delivery(current_setting('essai.jeton'));
  PERFORM set_config('essai.anon', v || ' ligne(s)', true);
EXCEPTION WHEN OTHERS THEN PERFORM set_config('essai.anon', SQLERRM, true); END $$;
RESET ROLE;
INSERT INTO resultats (controle, obtenu, ok)
SELECT 'Visiteur sans compte : recherche par le jeton → refusée ou vide', current_setting('essai.anon'),
       current_setting('essai.anon') LIKE 'permission denied%' OR current_setting('essai.anon') = '0 ligne(s)';

-- ── Non-régression : usages légitimes ───────────────────────────────────────────────────────────
SELECT set_config('request.jwt.claims', '{"sub":"00000000-0404-4000-8000-0000000000c1","role":"authenticated"}', true) IS NOT NULL;
SET LOCAL ROLE authenticated;
INSERT INTO resultats (controle, obtenu, ok)
SELECT 'NR revendeur acheteur : lit sa commande et son jeton (QR de retrait)', count(*)::text, count(*) = 1
FROM public.orders WHERE qr_code_token = current_setting('essai.jeton');
RESET ROLE;
SELECT set_config('request.jwt.claims', '{"sub":"00000000-0404-4000-8000-0000000000a1","role":"authenticated"}', true) IS NOT NULL;
SET LOCAL ROLE authenticated;
INSERT INTO resultats (controle, obtenu, ok)
SELECT 'NR société A : retrouve sa commande par le jeton scanné', count(*)::text, count(*) = 1
FROM public.lookup_order_for_delivery(current_setting('essai.jeton'));
DO $$ BEGIN
  PERFORM public.confirm_order_delivery(current_setting('essai.commande')::uuid, 'remise d''essai');
  PERFORM set_config('essai.a1', 'acceptée', true);
EXCEPTION WHEN OTHERS THEN PERFORM set_config('essai.a1', SQLERRM, true); END $$;
RESET ROLE;
INSERT INTO resultats (controle, obtenu, ok)
SELECT 'NR société A : confirme la livraison de sa commande « prête »',
       current_setting('essai.a1') || ' | ' || status || ' | livrée par A : ' || (delivered_by = '00000000-0404-4000-8000-0000000000a1'),
       current_setting('essai.a1') = 'acceptée' AND status = 'delivered' AND delivered_by = '00000000-0404-4000-8000-0000000000a1'
FROM public.orders WHERE id = current_setting('essai.commande')::uuid;

SELECT CASE WHEN ok THEN 'OK    ' ELSE 'ECHEC ' END || controle || '  →  ' || obtenu AS ligne FROM resultats ORDER BY n;
SELECT 'BILAN : ' || count(*) FILTER (WHERE ok) || '/' || count(*) AS bilan FROM resultats;
ROLLBACK;
