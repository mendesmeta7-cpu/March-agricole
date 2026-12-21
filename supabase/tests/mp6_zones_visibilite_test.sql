-- ============================================================================
-- MP-6 (S-12) : visibilité des zones de livraison alignée sur celle des campagnes — BASE LOCALE SEULEMENT
-- ============================================================================
-- À exécuter sur une base locale jetable reconstruite depuis les migrations du dépôt (banc du kit
-- D:\radiza-kits-supabase, base « depot »), avec un superutilisateur local. JAMAIS sur Supabase :
-- lignes d'essai (identifiants 00000000-0406-…), toutes annulées par le ROLLBACK final.
--
-- Trois campagnes de la société A, une zone chacune : active, brouillon, terminée (le revendeur C
-- y a commandé). Pour chaque profil, le nombre de zones visibles est noté « active/brouillon/terminée ».
-- Avant MP-6 : tout est visible de tous (contrôles S-12 en échec). Après MP-6 : 9/9.
-- Sortie : une ligne « OK » ou « ECHEC » par contrôle, puis « BILAN : n/N ».
-- ============================================================================
BEGIN;
SET LOCAL session_replication_role = replica;
INSERT INTO public.profiles (id, role, full_name, onboarding_status) VALUES
  ('00000000-0406-4000-8000-0000000000a1', 'company', 'Essai MP-6 société A', 'completed'),
  ('00000000-0406-4000-8000-0000000000b1', 'company', 'Essai MP-6 société B', 'completed'),
  ('00000000-0406-4000-8000-0000000000c1', 'reseller', 'Essai MP-6 revendeur acheteur', 'completed'),
  ('00000000-0406-4000-8000-0000000000d1', 'reseller', 'Essai MP-6 autre revendeur', 'completed'),
  ('00000000-0406-4000-8000-0000000000e1', 'admin', 'Essai MP-6 administration', 'completed');
-- Type explicite : le défaut 'wholesaler' est retiré par la 049 (lot Web 3b) ; même valeur qu'avant.
INSERT INTO public.resellers (id, business_name, country_id, province_id, reseller_type)
SELECT x.id::uuid, x.nom, p.country_id, p.id, 'wholesaler'
FROM (SELECT * FROM public.provinces ORDER BY id LIMIT 1) AS p,
     (VALUES ('00000000-0406-4000-8000-0000000000c1', 'Revendeur acheteur MP-6'),
             ('00000000-0406-4000-8000-0000000000d1', 'Autre revendeur MP-6')) AS x(id, nom);
INSERT INTO public.companies (id, name, slug, country_id, province_id, created_by)
SELECT x.id::uuid, x.nom, x.nom, p.country_id, p.id, x.auteur::uuid
FROM (SELECT * FROM public.provinces ORDER BY id LIMIT 1) AS p,
     (VALUES ('00000000-0406-4000-9000-0000000000a1', 'essai-mp6-a', '00000000-0406-4000-8000-0000000000a1'),
             ('00000000-0406-4000-9000-0000000000b1', 'essai-mp6-b', '00000000-0406-4000-8000-0000000000b1')) AS x(id, nom, auteur);
INSERT INTO public.company_members (company_id, user_id, role) VALUES
  ('00000000-0406-4000-9000-0000000000a1', '00000000-0406-4000-8000-0000000000a1', 'owner'),
  ('00000000-0406-4000-9000-0000000000b1', '00000000-0406-4000-8000-0000000000b1', 'owner');
INSERT INTO public.products (id, name, category) VALUES ('00000000-0406-4000-b000-000000000001', 'Produit d''essai MP-6', 'essai');
INSERT INTO public.company_products (id, company_id, product_id)
VALUES ('00000000-0406-4000-b000-0000000000a1', '00000000-0406-4000-9000-0000000000a1', '00000000-0406-4000-b000-000000000001');
INSERT INTO public.productions (id, company_id, product_id, company_product_id, title, location_name, main_image_url,
                                period_start, expected_quantity, unit, status, is_public)
VALUES ('00000000-0406-4000-c000-0000000000a1', '00000000-0406-4000-9000-0000000000a1', '00000000-0406-4000-b000-000000000001',
        '00000000-0406-4000-b000-0000000000a1', 'Production de A', 'essai', 'essai', '2026-01-01', 100, 'tonne', 'harvested', TRUE);
INSERT INTO public.campaigns (id, company_id, production_id, product_id, title, marketable_quantity, unit, unit_price, start_date, status)
SELECT x.id::uuid, '00000000-0406-4000-9000-0000000000a1', '00000000-0406-4000-c000-0000000000a1',
       '00000000-0406-4000-b000-000000000001', x.titre, 10, 'tonne', 1, current_date, x.statut
FROM (VALUES ('00000000-0406-4000-f000-0000000000a1', 'Campagne active MP-6', 'active'),
             ('00000000-0406-4000-f000-0000000000a2', 'Campagne brouillon MP-6', 'draft'),
             ('00000000-0406-4000-f000-0000000000a3', 'Campagne terminée MP-6', 'completed')) AS x(id, titre, statut);
INSERT INTO public.campaign_delivery_zones (campaign_id, country_id, province_id)
SELECT c.id, p.country_id, p.id
FROM (SELECT * FROM public.provinces ORDER BY id LIMIT 1) AS p,
     (VALUES ('00000000-0406-4000-f000-0000000000a1'::uuid), ('00000000-0406-4000-f000-0000000000a2'::uuid),
             ('00000000-0406-4000-f000-0000000000a3'::uuid)) AS c(id);
INSERT INTO public.orders (id, order_number, reseller_id, company_id, campaign_id, total_amount, currency,
                           delivery_province_id, status, qr_code_token)
SELECT '00000000-0406-4000-e000-0000000000a3', 'CMD-ESSAI-MP6-C', '00000000-0406-4000-8000-0000000000c1',
       '00000000-0406-4000-9000-0000000000a1', '00000000-0406-4000-f000-0000000000a3', 10, 'USD', p.id, 'delivered',
       'a406a406a406a406a406a406a406a406a406a406a406a406'
FROM (SELECT * FROM public.provinces ORDER BY id LIMIT 1) AS p;
SET LOCAL session_replication_role = origin;

CREATE TEMP TABLE resultats (n serial, controle text, obtenu text, ok boolean);
GRANT ALL ON resultats TO PUBLIC;
GRANT USAGE ON SEQUENCE resultats_n_seq TO PUBLIC;

-- Lecture « active/brouillon/terminée » par le profil courant ; une erreur est notée telle quelle.
CREATE TEMP TABLE profils_essai (n serial, libelle text, sub text, role_pg text, attendu text);
GRANT SELECT ON profils_essai TO PUBLIC;
INSERT INTO profils_essai (libelle, sub, role_pg, attendu) VALUES
  ('Visiteur sans compte : zones du brouillon et de la campagne terminée invisibles (S-12)', NULL, 'anon', '1/0/0'),
  ('Autre revendeur : zones du brouillon et de la campagne terminée invisibles (S-12)', '00000000-0406-4000-8000-0000000000d1', 'authenticated', '1/0/0'),
  ('Autre société : zones des campagnes non actives de A invisibles (S-12)', '00000000-0406-4000-8000-0000000000b1', 'authenticated', '1/0/0'),
  ('Revendeur acheteur : zones de la campagne où il a commandé visibles, brouillon invisible', '00000000-0406-4000-8000-0000000000c1', 'authenticated', '1/0/1'),
  ('NR société A : toutes les zones de ses campagnes visibles', '00000000-0406-4000-8000-0000000000a1', 'authenticated', '1/1/1'),
  ('NR administration : toutes les zones visibles', '00000000-0406-4000-8000-0000000000e1', 'authenticated', '1/1/1');

DO $$
DECLARE
  v_profil record;
  v_obtenu text;
BEGIN
  FOR v_profil IN SELECT * FROM profils_essai ORDER BY n LOOP
    PERFORM set_config('request.jwt.claims',
      CASE WHEN v_profil.sub IS NULL THEN '' ELSE json_build_object('sub', v_profil.sub, 'role', 'authenticated')::text END, true);
    EXECUTE format('SET LOCAL ROLE %I', v_profil.role_pg);
    BEGIN
      SELECT (SELECT count(*) FROM public.campaign_delivery_zones WHERE campaign_id = '00000000-0406-4000-f000-0000000000a1')
             || '/' || (SELECT count(*) FROM public.campaign_delivery_zones WHERE campaign_id = '00000000-0406-4000-f000-0000000000a2')
             || '/' || (SELECT count(*) FROM public.campaign_delivery_zones WHERE campaign_id = '00000000-0406-4000-f000-0000000000a3')
        INTO v_obtenu;
    EXCEPTION WHEN OTHERS THEN v_obtenu := SQLERRM;
    END;
    RESET ROLE;
    INSERT INTO resultats (controle, obtenu, ok) VALUES (v_profil.libelle, v_obtenu, v_obtenu = v_profil.attendu);
  END LOOP;
END $$;

-- NR : le propriétaire ajoute une zone à son brouillon (politique « manage », inchangée).
SELECT set_config('request.jwt.claims', '{"sub":"00000000-0406-4000-8000-0000000000a1","role":"authenticated"}', true) IS NOT NULL;
SET LOCAL ROLE authenticated;
DO $$ BEGIN
  INSERT INTO public.campaign_delivery_zones (campaign_id, country_id, province_id)
  SELECT '00000000-0406-4000-f000-0000000000a2', p.country_id, p.id
  FROM (SELECT * FROM public.provinces ORDER BY id OFFSET 1 LIMIT 1) AS p;
  PERFORM set_config('essai.ajout', 'acceptée', true);
EXCEPTION WHEN OTHERS THEN PERFORM set_config('essai.ajout', SQLERRM, true); END $$;
RESET ROLE;
-- NR : une autre société ne peut pas ajouter de zone à la campagne de A.
SELECT set_config('request.jwt.claims', '{"sub":"00000000-0406-4000-8000-0000000000b1","role":"authenticated"}', true) IS NOT NULL;
SET LOCAL ROLE authenticated;
DO $$ BEGIN
  INSERT INTO public.campaign_delivery_zones (campaign_id, country_id, province_id)
  SELECT '00000000-0406-4000-f000-0000000000a1', p.country_id, p.id
  FROM (SELECT * FROM public.provinces ORDER BY id OFFSET 2 LIMIT 1) AS p;
  PERFORM set_config('essai.ajout_b', 'acceptée', true);
EXCEPTION WHEN OTHERS THEN PERFORM set_config('essai.ajout_b', SQLERRM, true); END $$;
RESET ROLE;
INSERT INTO resultats (controle, obtenu, ok) VALUES
  ('NR société A : ajoute une zone à son brouillon', current_setting('essai.ajout'), current_setting('essai.ajout') = 'acceptée'),
  ('NR autre société : ajout d''une zone à la campagne de A refusé', current_setting('essai.ajout_b'),
   current_setting('essai.ajout_b') LIKE 'new row violates row-level security policy%');

INSERT INTO resultats (controle, obtenu, ok)
SELECT 'Politique de lecture des zones : plus de condition « true »', coalesce(qual, 'absente'),
       qual IS NOT NULL AND qual <> 'true' AND qual LIKE '%campaigns%'
FROM (SELECT (SELECT qual FROM pg_policies WHERE schemaname = 'public' AND tablename = 'campaign_delivery_zones'
                AND policyname = 'campaign_delivery_zones_select') AS qual) AS x;

SELECT CASE WHEN ok THEN 'OK    ' ELSE 'ECHEC ' END || controle || '  →  ' || obtenu AS ligne FROM resultats ORDER BY n;
SELECT 'BILAN : ' || count(*) FILTER (WHERE ok) || '/' || count(*) AS bilan FROM resultats;
ROLLBACK;
