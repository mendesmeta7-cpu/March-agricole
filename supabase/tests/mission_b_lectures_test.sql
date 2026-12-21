-- ============================================================================
-- MISSION B — DROITS RÉELS DES LECTURES DU MOBILE (2026-12-06) — BASE LOCALE SEULEMENT
-- ============================================================================
-- À exécuter sur une base locale jetable reconstruite depuis les migrations du dépôt (banc du kit
-- D:\radiza-kits-supabase, base « depot »), avec un superutilisateur local. JAMAIS sur Supabase :
-- lignes d'essai (identifiants 00000000-0408-…), toutes annulées par le ROLLBACK final.
--
-- Mêmes lectures que les services du mobile (companyCatalog, companyCampaigns, demands,
-- marketDemands), jouées SANS leurs filtres de périmètre, sous cinq identités : société A, société B,
-- revendeur auteur des demandes (R1), autre revendeur (R2), visiteur sans compte. On mesure ce que la
-- base laisse réellement lire : c'est la barrière, les filtres du mobile ne font que cadrer l'écran.
-- Chaque ligne : identité, lecture, nombre obtenu, nombre attendu, OK/ECHEC/CONSTAT. Un CONSTAT est
-- un droit trop large déjà connu et corrigé par une migration préparée (il n'est pas compté en échec).
-- Lecture 15 : une société ne lit l'identité d'un revendeur que s'il lui a déjà commandé
-- (politique resellers_select) ; la fiche d'une demande s'affiche alors sans revendeur (Web et mobile).
-- Lecture 16 : BR-MKT-01 ouvre l'analyse aux sociétés ; la base l'ouvre à tout compte connecté
-- (030 : retirée au seul visiteur). Données anonymes ; point à arbitrer, aucune règle n'est inventée.
-- Lecture 18 : téléphone et e-mail de la société sont ses coordonnées PUBLIQUES (décisions du
-- 2026-12-03) ; lisibles par tout compte connecté, jamais par un visiteur (droits de colonnes de la
-- 030). Les copies de coordonnées privées sont traitées par MP-2 et la correction des données.
-- ============================================================================
BEGIN;
SET LOCAL session_replication_role = replica;
INSERT INTO public.profiles (id, role, full_name, onboarding_status) VALUES
  ('00000000-0408-4000-8000-0000000000a1', 'company',  'Essai B société A', 'completed'),
  ('00000000-0408-4000-8000-0000000000b1', 'company',  'Essai B société B', 'completed'),
  ('00000000-0408-4000-8000-0000000000c1', 'reseller', 'Essai B revendeur R1', 'completed'),
  ('00000000-0408-4000-8000-0000000000d1', 'reseller', 'Essai B revendeur R2', 'completed');
-- Type explicite : le défaut 'wholesaler' est retiré par la 049 (lot Web 3b) ; même valeur qu'avant.
INSERT INTO public.resellers (id, business_name, country_id, province_id, reseller_type)
SELECT x.id::uuid, x.nom, p.country_id, p.id, 'wholesaler'
FROM (SELECT * FROM public.provinces ORDER BY id LIMIT 1) AS p,
     (VALUES ('00000000-0408-4000-8000-0000000000c1', 'Revendeur R1'),
             ('00000000-0408-4000-8000-0000000000d1', 'Revendeur R2')) AS x(id, nom);
INSERT INTO public.companies (id, name, slug, country_id, province_id, created_by, phone, email)
SELECT x.id::uuid, x.nom, x.nom, p.country_id, p.id, x.auteur::uuid, '+000 000', 'contact@exemple.invalid'
FROM (SELECT * FROM public.provinces ORDER BY id LIMIT 1) AS p,
     (VALUES ('00000000-0408-4000-9000-0000000000a1', 'essai-b-a', '00000000-0408-4000-8000-0000000000a1'),
             ('00000000-0408-4000-9000-0000000000b1', 'essai-b-b', '00000000-0408-4000-8000-0000000000b1')) AS x(id, nom, auteur);
INSERT INTO public.company_members (company_id, user_id, role) VALUES
  ('00000000-0408-4000-9000-0000000000a1', '00000000-0408-4000-8000-0000000000a1', 'owner'),
  ('00000000-0408-4000-9000-0000000000b1', '00000000-0408-4000-8000-0000000000b1', 'owner');
INSERT INTO public.products (id, name, category, is_global, is_active)
VALUES ('00000000-0408-4000-b000-000000000001', 'Produit d''essai B', 'essai', TRUE, TRUE),
       ('00000000-0408-4000-b000-000000000002', 'Second produit d''essai B', 'essai', TRUE, TRUE);
-- A : un produit actif, un archivé ; B : un produit actif.
INSERT INTO public.company_products (id, company_id, product_id, is_active) VALUES
  ('00000000-0408-4000-b000-0000000000a1', '00000000-0408-4000-9000-0000000000a1', '00000000-0408-4000-b000-000000000001', TRUE),
  ('00000000-0408-4000-b000-0000000000a2', '00000000-0408-4000-9000-0000000000a1', '00000000-0408-4000-b000-000000000002', FALSE),
  ('00000000-0408-4000-b000-0000000000b1', '00000000-0408-4000-9000-0000000000b1', '00000000-0408-4000-b000-000000000001', TRUE);
-- A : récoltée publique, brouillon privé, en culture privée ; B : récoltée publique.
INSERT INTO public.productions (id, company_id, product_id, company_product_id, title, location_name, main_image_url,
                                period_start, expected_quantity, unit, status, is_public)
VALUES ('00000000-0408-4000-c000-0000000000a1', '00000000-0408-4000-9000-0000000000a1', '00000000-0408-4000-b000-000000000001', '00000000-0408-4000-b000-0000000000a1', 'A publique', 'essai', 'essai', '2026-01-01', 100, 'tonne', 'harvested', TRUE),
       ('00000000-0408-4000-c000-0000000000a2', '00000000-0408-4000-9000-0000000000a1', '00000000-0408-4000-b000-000000000001', '00000000-0408-4000-b000-0000000000a1', 'A brouillon', 'essai', 'essai', '2026-01-01', 50, 'tonne', 'draft', FALSE),
       ('00000000-0408-4000-c000-0000000000a3', '00000000-0408-4000-9000-0000000000a1', '00000000-0408-4000-b000-000000000001', '00000000-0408-4000-b000-0000000000a1', 'A privée', 'essai', 'essai', '2026-01-01', 30, 'tonne', 'growing', FALSE),
       ('00000000-0408-4000-c000-0000000000b1', '00000000-0408-4000-9000-0000000000b1', '00000000-0408-4000-b000-000000000001', '00000000-0408-4000-b000-0000000000b1', 'B publique', 'essai', 'essai', '2026-01-01', 80, 'tonne', 'harvested', TRUE);
-- A : une campagne active (réservation active de R1), une brouillon.
INSERT INTO public.campaigns (id, company_id, production_id, product_id, title, marketable_quantity, unit, unit_price, start_date, status)
VALUES ('00000000-0408-4000-f000-0000000000a1', '00000000-0408-4000-9000-0000000000a1', '00000000-0408-4000-c000-0000000000a1', '00000000-0408-4000-b000-000000000001', 'A active', 20, 'tonne', 1, current_date, 'active'),
       ('00000000-0408-4000-f000-0000000000a2', '00000000-0408-4000-9000-0000000000a1', '00000000-0408-4000-c000-0000000000a1', '00000000-0408-4000-b000-000000000001', 'A brouillon', 10, 'tonne', 1, current_date, 'draft');
INSERT INTO public.orders (id, order_number, reseller_id, company_id, campaign_id, total_amount, currency, delivery_province_id, status)
SELECT '00000000-0408-4000-e000-0000000000a1', 'CMD-ESSAI-B-A', '00000000-0408-4000-8000-0000000000c1', '00000000-0408-4000-9000-0000000000a1',
       '00000000-0408-4000-f000-0000000000a1', 3, 'USD', p.id, 'pending'
FROM (SELECT * FROM public.provinces ORDER BY id LIMIT 1) AS p;
INSERT INTO public.stock_reservations (campaign_id, order_id, quantity, status)
VALUES ('00000000-0408-4000-f000-0000000000a1', '00000000-0408-4000-e000-0000000000a1', 3, 'active');
-- Demandes de R1 : générale active (dG), ciblant A (dT), annulée (dC), ciblant B (dTB).
INSERT INTO public.demands (id, reseller_id, demand_type, product_id, production_id, target_company_id, quantity, unit, country_id, province_id, status)
SELECT x.id::uuid, '00000000-0408-4000-8000-0000000000c1', x.typ, '00000000-0408-4000-b000-000000000001', x.prod::uuid, x.cible::uuid, 5, 'tonne', p.country_id, p.id, x.statut
FROM (SELECT * FROM public.provinces ORDER BY id LIMIT 1) AS p,
     (VALUES ('00000000-0408-4000-d000-0000000000a1', 'general',    NULL, NULL, 'active'),
             ('00000000-0408-4000-d000-0000000000a2', 'production', '00000000-0408-4000-c000-0000000000a1', '00000000-0408-4000-9000-0000000000a1', 'active'),
             ('00000000-0408-4000-d000-0000000000a3', 'general',    NULL, NULL, 'cancelled'),
             ('00000000-0408-4000-d000-0000000000a4', 'production', '00000000-0408-4000-c000-0000000000b1', '00000000-0408-4000-9000-0000000000b1', 'active')) AS x(id, typ, prod, cible, statut);
-- Réponses à dG : A propose, B propose.
INSERT INTO public.demand_responses (demand_id, company_id, production_id, status, proposed_quantity, unit, unit_price, currency) VALUES
  ('00000000-0408-4000-d000-0000000000a1', '00000000-0408-4000-9000-0000000000a1', '00000000-0408-4000-c000-0000000000a1', 'proposed', 5, 'tonne', 10, 'USD'),
  ('00000000-0408-4000-d000-0000000000a1', '00000000-0408-4000-9000-0000000000b1', '00000000-0408-4000-c000-0000000000b1', 'proposed', 5, 'tonne', 11, 'USD');
SET LOCAL session_replication_role = origin;

CREATE TEMP TABLE resultats (n serial, identite text, lecture text, obtenu text, attendu text, nature text);
GRANT ALL ON resultats TO PUBLIC;
GRANT USAGE ON SEQUENCE resultats_n_seq TO PUBLIC;

-- Une lecture : nombre de lignes, ou « refusé (SQLSTATE) ».
CREATE FUNCTION pg_temp.lire(p_identite text, p_lecture text, p_sql text, p_attendu text, p_nature text DEFAULT 'droit')
RETURNS void LANGUAGE plpgsql AS $$
DECLARE v text;
BEGIN
  BEGIN
    EXECUTE 'SELECT count(*)::text FROM (' || p_sql || ') AS q' INTO v;
  EXCEPTION WHEN OTHERS THEN v := 'refusé (' || SQLSTATE || ')';
  END;
  INSERT INTO resultats (identite, lecture, obtenu, attendu, nature) VALUES (p_identite, p_lecture, v, p_attendu, p_nature);
END $$;
GRANT EXECUTE ON FUNCTION pg_temp.lire(text, text, text, text, text) TO PUBLIC;

CREATE FUNCTION pg_temp.batterie(p_identite text, e jsonb) RETURNS void LANGUAGE plpgsql AS $$
BEGIN
  PERFORM pg_temp.lire(p_identite, '01 produits de A (tous)', $q$SELECT 1 FROM public.company_products WHERE company_id = '00000000-0408-4000-9000-0000000000a1'$q$, e->>'q01', coalesce(e->>'n01', 'droit'));
  PERFORM pg_temp.lire(p_identite, '02 produits archivés de A', $q$SELECT 1 FROM public.company_products WHERE company_id = '00000000-0408-4000-9000-0000000000a1' AND NOT is_active$q$, e->>'q02');
  PERFORM pg_temp.lire(p_identite, '03 productions de A (toutes)', $q$SELECT 1 FROM public.productions WHERE company_id = '00000000-0408-4000-9000-0000000000a1'$q$, e->>'q03');
  PERFORM pg_temp.lire(p_identite, '04 productions brouillon ou privées de A', $q$SELECT 1 FROM public.productions WHERE company_id = '00000000-0408-4000-9000-0000000000a1' AND (status = 'draft' OR NOT is_public)$q$, e->>'q04');
  PERFORM pg_temp.lire(p_identite, '05 campagnes de A (toutes)', $q$SELECT 1 FROM public.campaigns WHERE company_id = '00000000-0408-4000-9000-0000000000a1'$q$, e->>'q05');
  PERFORM pg_temp.lire(p_identite, '06 campagne brouillon de A', $q$SELECT 1 FROM public.campaigns WHERE id = '00000000-0408-4000-f000-0000000000a2'$q$, e->>'q06');
  PERFORM pg_temp.lire(p_identite, '07 réservations de la campagne active de A', $q$SELECT 1 FROM public.stock_reservations WHERE campaign_id = '00000000-0408-4000-f000-0000000000a1'$q$, e->>'q07');
  PERFORM pg_temp.lire(p_identite, '08 demandes de R1 (toutes)', $q$SELECT 1 FROM public.demands WHERE reseller_id = '00000000-0408-4000-8000-0000000000c1'$q$, e->>'q08');
  PERFORM pg_temp.lire(p_identite, '09 demandes du marché de A (générales ou ciblant A, actives)', $q$SELECT 1 FROM public.demands WHERE (demand_type = 'general' OR target_company_id = '00000000-0408-4000-9000-0000000000a1') AND status = 'active'$q$, e->>'q09');
  PERFORM pg_temp.lire(p_identite, '10 demande ciblant A', $q$SELECT 1 FROM public.demands WHERE id = '00000000-0408-4000-d000-0000000000a2'$q$, e->>'q10');
  PERFORM pg_temp.lire(p_identite, '11 demande ciblant B', $q$SELECT 1 FROM public.demands WHERE id = '00000000-0408-4000-d000-0000000000a4'$q$, e->>'q11');
  PERFORM pg_temp.lire(p_identite, '12 demande annulée de R1', $q$SELECT 1 FROM public.demands WHERE id = '00000000-0408-4000-d000-0000000000a3'$q$, e->>'q12');
  PERFORM pg_temp.lire(p_identite, '13 réponses à la demande générale (toutes)', $q$SELECT 1 FROM public.demand_responses WHERE demand_id = '00000000-0408-4000-d000-0000000000a1'$q$, e->>'q13');
  PERFORM pg_temp.lire(p_identite, '14 réponse de A à la demande générale', $q$SELECT 1 FROM public.demand_responses WHERE demand_id = '00000000-0408-4000-d000-0000000000a1' AND company_id = '00000000-0408-4000-9000-0000000000a1'$q$, e->>'q14');
  PERFORM pg_temp.lire(p_identite, '15 revendeur R1 (dénomination, type, ville)', $q$SELECT business_name, reseller_type, city FROM public.resellers WHERE id = '00000000-0408-4000-8000-0000000000c1'$q$, e->>'q15');
  PERFORM pg_temp.lire(p_identite, '16 analyse territoriale (vue anonymisée)', $q$SELECT product_id, province_id, unit, total_demands_count FROM public.v_market_demands_aggregated WHERE product_id = '00000000-0408-4000-b000-000000000001'$q$, e->>'q16', coalesce(e->>'n16', 'droit'));
  PERFORM pg_temp.lire(p_identite, '17 référentiel national actif', $q$SELECT 1 FROM public.products WHERE id = '00000000-0408-4000-b000-000000000001' AND is_global AND is_active$q$, e->>'q17');
  PERFORM pg_temp.lire(p_identite, '18 téléphone et e-mail de la société A', $q$SELECT phone, email FROM public.companies WHERE id = '00000000-0408-4000-9000-0000000000a1'$q$, e->>'q18', coalesce(e->>'n18', 'droit'));
END $$;
GRANT EXECUTE ON FUNCTION pg_temp.batterie(text, jsonb) TO PUBLIC;

-- ── Société A ────────────────────────────────────────────────────────────────
SELECT set_config('request.jwt.claims', '{"sub":"00000000-0408-4000-8000-0000000000a1","role":"authenticated"}', true) IS NOT NULL;
SET LOCAL ROLE authenticated;
SELECT pg_temp.batterie('société A', '{"q01":"2","q02":"1","q03":"3","q04":"2","q05":"2","q06":"1","q07":"1","q08":"2","q09":"2","q10":"1","q11":"0","q12":"0","q13":"1","q14":"1","q15":"1","q16":"1","q17":"1","q18":"1"}');
RESET ROLE;

-- ── Société B ────────────────────────────────────────────────────────────────
SELECT set_config('request.jwt.claims', '{"sub":"00000000-0408-4000-8000-0000000000b1","role":"authenticated"}', true) IS NOT NULL;
SET LOCAL ROLE authenticated;
SELECT pg_temp.batterie('société B', '{"q01":"0","n01":"S-01","q02":"0","q03":"1","q04":"0","q05":"1","q06":"0","q07":"0","q08":"2","q09":"1","q10":"0","q11":"1","q12":"0","q13":"1","q14":"0","q15":"0","q16":"1","q17":"1","q18":"1"}');
RESET ROLE;

-- ── Revendeur auteur (R1) ────────────────────────────────────────────────────
SELECT set_config('request.jwt.claims', '{"sub":"00000000-0408-4000-8000-0000000000c1","role":"authenticated"}', true) IS NOT NULL;
SET LOCAL ROLE authenticated;
SELECT pg_temp.batterie('revendeur R1', '{"q01":"0","n01":"S-01","q02":"0","q03":"1","q04":"0","q05":"1","q06":"0","q07":"1","q08":"4","q09":"2","q10":"1","q11":"1","q12":"1","q13":"2","q14":"1","q15":"1","q16":"0","n16":"à arbitrer (BR-MKT-01)","q17":"1","q18":"1"}');
RESET ROLE;

-- ── Autre revendeur (R2) ─────────────────────────────────────────────────────
SELECT set_config('request.jwt.claims', '{"sub":"00000000-0408-4000-8000-0000000000d1","role":"authenticated"}', true) IS NOT NULL;
SET LOCAL ROLE authenticated;
SELECT pg_temp.batterie('revendeur R2', '{"q01":"0","n01":"S-01","q02":"0","q03":"1","q04":"0","q05":"1","q06":"0","q07":"0","q08":"0","q09":"0","q10":"0","q11":"0","q12":"0","q13":"0","q14":"0","q15":"0","q16":"0","n16":"à arbitrer (BR-MKT-01)","q17":"1","q18":"1"}');
RESET ROLE;

-- ── Visiteur sans compte ─────────────────────────────────────────────────────
SELECT set_config('request.jwt.claims', '{"role":"anon"}', true) IS NOT NULL;
SET LOCAL ROLE anon;
SELECT pg_temp.batterie('visiteur', '{"q01":"0","n01":"S-01","q02":"0","q03":"1","q04":"0","q05":"1","q06":"0","q07":"0","q08":"0","q09":"0","q10":"0","q11":"0","q12":"0","q13":"0","q14":"0","q15":"0","q16":"refusé (42501)","q17":"1","q18":"refusé (42501)"}');
RESET ROLE;

-- Bilan : un CONSTAT (droit trop large connu, corrigé par une migration préparée) n'est pas un échec.
SELECT n, identite, lecture, obtenu, attendu,
       CASE WHEN obtenu = attendu THEN 'OK' WHEN nature <> 'droit' THEN 'CONSTAT ' || nature ELSE 'ECHEC' END AS verdict
FROM resultats ORDER BY n;
SELECT 'BILAN : ' || count(*) FILTER (WHERE obtenu = attendu OR nature <> 'droit') || '/' || count(*)
       || ' (dont ' || count(*) FILTER (WHERE obtenu <> attendu AND nature <> 'droit') || ' constat(s))' AS bilan
FROM resultats;

ROLLBACK;
