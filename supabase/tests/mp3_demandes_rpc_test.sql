-- ============================================================================
-- MP-3a (S-04) : écritures des demandes par fonctions — BASE LOCALE SEULEMENT
-- ============================================================================
-- À exécuter sur une base locale jetable reconstruite depuis les migrations du dépôt (banc du kit
-- D:\radiza-kits-supabase, base « depot »), avec un superutilisateur local. JAMAIS sur Supabase :
-- lignes d'essai (identifiants 00000000-0409-…), toutes annulées par le ROLLBACK final.
--
-- Joué avant MP-3a (les fonctions n'existent pas : contrôles en échec), puis après MP-3a, puis après
-- MP-3b (mêmes résultats attendus : MP-3b ne retire que l'écriture directe). Messages attendus : ceux
-- des actions du Web (src/lib/actions/demands.ts), sauf les deux messages nouveaux signalés dans
-- l'en-tête de la migration.
-- Sortie : une ligne « OK » ou « ECHEC » par contrôle, puis « BILAN : n/N ».
-- ============================================================================
BEGIN;
SET LOCAL session_replication_role = replica;
INSERT INTO public.profiles (id, role, full_name, onboarding_status) VALUES
  ('00000000-0409-4000-8000-0000000000a1', 'company',  'Essai MP-3 société A', 'completed'),
  ('00000000-0409-4000-8000-0000000000b1', 'company',  'Essai MP-3 société B', 'completed'),
  ('00000000-0409-4000-8000-0000000000c1', 'reseller', 'Essai MP-3 revendeur R1', 'completed'),
  ('00000000-0409-4000-8000-0000000000d1', 'reseller', 'Essai MP-3 revendeur R2', 'completed'),
  ('00000000-0409-4000-8000-0000000000e1', 'admin',    'Essai MP-3 administration', 'completed');
INSERT INTO public.resellers (id, business_name, country_id, province_id, reseller_type)
SELECT x.id::uuid, x.nom, p.country_id, p.id, 'retailer'
FROM (SELECT * FROM public.provinces ORDER BY id LIMIT 1) AS p,
     (VALUES ('00000000-0409-4000-8000-0000000000c1', 'Revendeur MP-3 R1'),
             ('00000000-0409-4000-8000-0000000000d1', 'Revendeur MP-3 R2')) AS x(id, nom);
-- A active ; B INACTIVE (son pays n'est pas lisible par un revendeur : BR-DEM-05).
INSERT INTO public.companies (id, name, slug, country_id, province_id, created_by, is_active)
SELECT x.id::uuid, x.nom, x.nom, p.country_id, p.id, x.auteur::uuid, x.active
FROM (SELECT * FROM public.provinces ORDER BY id LIMIT 1) AS p,
     (VALUES ('00000000-0409-4000-9000-0000000000a1', 'essai-mp3-a', '00000000-0409-4000-8000-0000000000a1', TRUE),
             ('00000000-0409-4000-9000-0000000000b1', 'essai-mp3-b', '00000000-0409-4000-8000-0000000000b1', FALSE)) AS x(id, nom, auteur, active);
INSERT INTO public.company_members (company_id, user_id, role) VALUES
  ('00000000-0409-4000-9000-0000000000a1', '00000000-0409-4000-8000-0000000000a1', 'owner'),
  ('00000000-0409-4000-9000-0000000000b1', '00000000-0409-4000-8000-0000000000b1', 'owner');
-- P1 global actif ; P2 global inactif ; P3 produit privé de A.
INSERT INTO public.products (id, name, category, is_global, is_active, created_by_company_id) VALUES
  ('00000000-0409-4000-b000-000000000001', 'Produit MP-3 global', 'essai', TRUE, TRUE, NULL),
  ('00000000-0409-4000-b000-000000000002', 'Produit MP-3 inactif', 'essai', TRUE, FALSE, NULL),
  ('00000000-0409-4000-b000-000000000003', 'Produit MP-3 privé de A', 'essai', FALSE, TRUE, '00000000-0409-4000-9000-0000000000a1');
INSERT INTO public.company_products (id, company_id, product_id, is_active) VALUES
  ('00000000-0409-4000-b000-0000000000a1', '00000000-0409-4000-9000-0000000000a1', '00000000-0409-4000-b000-000000000001', TRUE),
  ('00000000-0409-4000-b000-0000000000b1', '00000000-0409-4000-9000-0000000000b1', '00000000-0409-4000-b000-000000000001', TRUE);
-- A : publique en culture (sac_50kg), privée en culture, publique planifiée ; B : publique récoltée.
INSERT INTO public.productions (id, company_id, product_id, company_product_id, title, location_name, main_image_url,
                                period_start, expected_quantity, unit, status, is_public)
VALUES ('00000000-0409-4000-c000-0000000000a1', '00000000-0409-4000-9000-0000000000a1', '00000000-0409-4000-b000-000000000001', '00000000-0409-4000-b000-0000000000a1', 'A publique', 'essai', 'essai', '2026-01-01', 100, 'sac_50kg', 'growing', TRUE),
       ('00000000-0409-4000-c000-0000000000a2', '00000000-0409-4000-9000-0000000000a1', '00000000-0409-4000-b000-000000000001', '00000000-0409-4000-b000-0000000000a1', 'A privée', 'essai', 'essai', '2026-01-01', 50, 'tonne', 'growing', FALSE),
       ('00000000-0409-4000-c000-0000000000a3', '00000000-0409-4000-9000-0000000000a1', '00000000-0409-4000-b000-000000000001', '00000000-0409-4000-b000-0000000000a1', 'A planifiée', 'essai', 'essai', '2026-01-01', 30, 'tonne', 'planned', TRUE),
       ('00000000-0409-4000-c000-0000000000b1', '00000000-0409-4000-9000-0000000000b1', '00000000-0409-4000-b000-000000000001', '00000000-0409-4000-b000-0000000000b1', 'B publique', 'essai', 'essai', '2026-01-01', 80, 'tonne', 'harvested', TRUE);
-- Demande convertie de R1 (statut posé par le serveur).
INSERT INTO public.demands (id, reseller_id, demand_type, product_id, quantity, unit, country_id, province_id, status)
SELECT '00000000-0409-4000-d000-0000000000f1', '00000000-0409-4000-8000-0000000000c1', 'general',
       '00000000-0409-4000-b000-000000000001', 5, 'tonne', p.country_id, p.id, 'converted'
FROM (SELECT * FROM public.provinces ORDER BY id LIMIT 1) AS p;
SET LOCAL session_replication_role = origin;

CREATE TEMP TABLE resultats (n serial, controle text, obtenu text, ok boolean);
GRANT ALL ON resultats TO PUBLIC;
GRANT USAGE ON SEQUENCE resultats_n_seq TO PUBLIC;
SELECT set_config('essai.pays', (SELECT country_id::text FROM public.provinces ORDER BY id LIMIT 1), true) IS NOT NULL;
SELECT set_config('essai.p1', (SELECT id::text FROM public.provinces ORDER BY id LIMIT 1), true) IS NOT NULL;
SELECT set_config('essai.p2', (SELECT id::text FROM public.provinces ORDER BY id DESC LIMIT 1), true) IS NOT NULL;

-- ── Visiteur sans compte ────────────────────────────────────────────────────────────────────────
SELECT set_config('request.jwt.claims', '{"role":"anon"}', true) IS NOT NULL;
SET LOCAL ROLE anon;
DO $$ BEGIN
  PERFORM public.cancel_demand('00000000-0409-4000-d000-0000000000f1');
  PERFORM set_config('essai.t01', 'accepté', true);
EXCEPTION WHEN OTHERS THEN PERFORM set_config('essai.t01', SQLSTATE, true); END $$;
RESET ROLE;

-- ── Société A et administration : rôle refusé ───────────────────────────────────────────────────
SELECT set_config('request.jwt.claims', '{"sub":"00000000-0409-4000-8000-0000000000a1","role":"authenticated"}', true) IS NOT NULL;
SET LOCAL ROLE authenticated;
DO $$ BEGIN
  PERFORM public.create_general_demand('00000000-0409-4000-b000-000000000001', 3, 'tonne',
    current_setting('essai.pays')::uuid, current_setting('essai.p1')::uuid);
  PERFORM set_config('essai.t02', 'accepté', true);
EXCEPTION WHEN OTHERS THEN PERFORM set_config('essai.t02', SQLERRM, true); END $$;
RESET ROLE;
SELECT set_config('request.jwt.claims', '{"sub":"00000000-0409-4000-8000-0000000000e1","role":"authenticated"}', true) IS NOT NULL;
SET LOCAL ROLE authenticated;
DO $$ BEGIN
  PERFORM public.create_production_demand('00000000-0409-4000-c000-0000000000a1', 3, current_setting('essai.p1')::uuid);
  PERFORM set_config('essai.t03', 'accepté', true);
EXCEPTION WHEN OTHERS THEN PERFORM set_config('essai.t03', SQLERRM, true); END $$;
RESET ROLE;

-- ── Revendeur R1 : demandes générales ───────────────────────────────────────────────────────────
SELECT set_config('request.jwt.claims', '{"sub":"00000000-0409-4000-8000-0000000000c1","role":"authenticated"}', true) IS NOT NULL;
SET LOCAL ROLE authenticated;
DO $$ BEGIN
  PERFORM public.create_general_demand(NULL, 3, 'tonne', current_setting('essai.pays')::uuid, current_setting('essai.p1')::uuid);
  PERFORM set_config('essai.t04', 'accepté', true);
EXCEPTION WHEN OTHERS THEN PERFORM set_config('essai.t04', SQLERRM, true); END $$;
DO $$ BEGIN
  PERFORM public.create_general_demand('00000000-0409-4000-b000-000000000001', 0, 'tonne', current_setting('essai.pays')::uuid, current_setting('essai.p1')::uuid);
  PERFORM set_config('essai.t05', 'accepté', true);
EXCEPTION WHEN OTHERS THEN PERFORM set_config('essai.t05', SQLERRM, true); END $$;
DO $$ BEGIN
  PERFORM public.create_general_demand('00000000-0409-4000-b000-000000000001', 3, 'tonne', current_setting('essai.pays')::uuid, NULL);
  PERFORM set_config('essai.t06', 'accepté', true);
EXCEPTION WHEN OTHERS THEN PERFORM set_config('essai.t06', SQLERRM, true); END $$;
DO $$ BEGIN
  PERFORM public.create_general_demand('00000000-0409-4000-b000-000000000001', 3, 'tonne', current_setting('essai.pays')::uuid,
    current_setting('essai.p1')::uuid, NULL, DATE '2027-02-01', DATE '2027-01-01');
  PERFORM set_config('essai.t07', 'accepté', true);
EXCEPTION WHEN OTHERS THEN PERFORM set_config('essai.t07', SQLERRM, true); END $$;
DO $$ BEGIN
  PERFORM public.create_general_demand('00000000-0409-4000-b000-000000000002', 3, 'tonne', current_setting('essai.pays')::uuid, current_setting('essai.p1')::uuid);
  PERFORM set_config('essai.t08', 'accepté', true);
EXCEPTION WHEN OTHERS THEN PERFORM set_config('essai.t08', SQLERRM, true); END $$;
DO $$ BEGIN
  PERFORM public.create_general_demand('00000000-0409-4000-b000-000000000003', 3, 'tonne', current_setting('essai.pays')::uuid, current_setting('essai.p1')::uuid);
  PERFORM set_config('essai.t09', 'accepté', true);
EXCEPTION WHEN OTHERS THEN PERFORM set_config('essai.t09', SQLERRM, true); END $$;
DO $$ DECLARE v uuid; s text; BEGIN
  v := public.create_general_demand('00000000-0409-4000-b000-000000000001', 12.5, '  ', current_setting('essai.pays')::uuid,
    current_setting('essai.p1')::uuid, '   ', DATE '2027-01-01', DATE '2027-02-01', ' Note MP-3 ');
  PERFORM set_config('essai.d_gen', v::text, true);
  PERFORM set_config('essai.t10', 'accepté', true);
  -- État à la création, lu par l'auteur lui-même (politique demands_select).
  SELECT d.unit || '|' || coalesce(d.city, '∅') || '|' || coalesce(d.notes, '∅') || '|' || d.quantity INTO s FROM public.demands d WHERE d.id = v;
  PERFORM set_config('essai.t10b', coalesce(s, 'illisible'), true);
EXCEPTION WHEN OTHERS THEN PERFORM set_config('essai.t10', SQLERRM, true); PERFORM set_config('essai.t10b', 'non créée', true);
  PERFORM set_config('essai.d_gen', '00000000-0000-0000-0000-000000000000', true); END $$;

-- ── Revendeur R1 : demandes sur production ──────────────────────────────────────────────────────
DO $$ DECLARE v uuid; BEGIN
  v := public.create_production_demand('00000000-0409-4000-c000-0000000000a1', 7, current_setting('essai.p2')::uuid, ' Ville R ', NULL);
  PERFORM set_config('essai.d_prod', v::text, true);
  PERFORM set_config('essai.t12', 'accepté', true);
EXCEPTION WHEN OTHERS THEN PERFORM set_config('essai.t12', SQLERRM, true); PERFORM set_config('essai.d_prod', '00000000-0000-0000-0000-000000000000', true); END $$;
DO $$ BEGIN
  PERFORM public.create_production_demand('00000000-0409-4000-c000-0000000000a2', 7, current_setting('essai.p1')::uuid);
  PERFORM set_config('essai.t14', 'accepté', true);
EXCEPTION WHEN OTHERS THEN PERFORM set_config('essai.t14', SQLERRM, true); END $$;
DO $$ BEGIN
  PERFORM public.create_production_demand('00000000-0409-4000-c000-0000000000a3', 7, current_setting('essai.p1')::uuid);
  PERFORM set_config('essai.t15', 'accepté', true);
EXCEPTION WHEN OTHERS THEN PERFORM set_config('essai.t15', SQLERRM, true); END $$;
DO $$ BEGIN
  PERFORM public.create_production_demand('00000000-0409-4000-c000-0000000000b1', 7, current_setting('essai.p1')::uuid);
  PERFORM set_config('essai.t16', 'accepté', true);
EXCEPTION WHEN OTHERS THEN PERFORM set_config('essai.t16', SQLERRM, true); END $$;
DO $$ BEGIN
  PERFORM public.create_production_demand('00000000-0409-4000-c000-0000000000a1', 7, NULL);
  PERFORM set_config('essai.t17', 'accepté', true);
EXCEPTION WHEN OTHERS THEN PERFORM set_config('essai.t17', SQLERRM, true); END $$;
DO $$ BEGIN
  PERFORM public.create_production_demand('00000000-0409-4000-c000-0000000000a1', -1, current_setting('essai.p1')::uuid);
  PERFORM set_config('essai.t18', 'accepté', true);
EXCEPTION WHEN OTHERS THEN PERFORM set_config('essai.t18', SQLERRM, true); END $$;
DO $$ BEGIN
  PERFORM public.create_production_demand('00000000-0409-4000-c000-0000000000ff', 7, current_setting('essai.p1')::uuid);
  PERFORM set_config('essai.t19', 'accepté', true);
EXCEPTION WHEN OTHERS THEN PERFORM set_config('essai.t19', SQLERRM, true); END $$;
RESET ROLE;

-- ── Modification et annulation ──────────────────────────────────────────────────────────────────
SELECT set_config('request.jwt.claims', '{"sub":"00000000-0409-4000-8000-0000000000d1","role":"authenticated"}', true) IS NOT NULL;
SET LOCAL ROLE authenticated;
DO $$ BEGIN
  PERFORM public.update_demand(current_setting('essai.d_gen')::uuid, 99, 'tonne', current_setting('essai.pays')::uuid, current_setting('essai.p1')::uuid);
  PERFORM set_config('essai.t20', 'accepté', true);
EXCEPTION WHEN OTHERS THEN PERFORM set_config('essai.t20', SQLERRM, true); END $$;
DO $$ BEGIN
  PERFORM public.cancel_demand(current_setting('essai.d_gen')::uuid);
  PERFORM set_config('essai.t25', 'accepté', true);
EXCEPTION WHEN OTHERS THEN PERFORM set_config('essai.t25', SQLERRM, true); END $$;
RESET ROLE;

SELECT set_config('request.jwt.claims', '{"sub":"00000000-0409-4000-8000-0000000000c1","role":"authenticated"}', true) IS NOT NULL;
SET LOCAL ROLE authenticated;
DO $$ BEGIN
  PERFORM public.update_demand(current_setting('essai.d_prod')::uuid, 9, 'tonne', current_setting('essai.pays')::uuid, current_setting('essai.p1')::uuid);
  PERFORM set_config('essai.t21', 'accepté', true);
EXCEPTION WHEN OTHERS THEN PERFORM set_config('essai.t21', SQLERRM, true); END $$;
DO $$ BEGIN
  PERFORM public.update_demand(current_setting('essai.d_gen')::uuid, 9, 'tonne', NULL, current_setting('essai.p1')::uuid);
  PERFORM set_config('essai.t22', 'accepté', true);
EXCEPTION WHEN OTHERS THEN PERFORM set_config('essai.t22', SQLERRM, true); END $$;
DO $$ BEGIN
  PERFORM public.update_demand(current_setting('essai.d_gen')::uuid, 20, 'sac_25kg', current_setting('essai.pays')::uuid,
    current_setting('essai.p2')::uuid, 'Ville M', NULL, NULL, NULL);
  PERFORM set_config('essai.t23', 'accepté', true);
EXCEPTION WHEN OTHERS THEN PERFORM set_config('essai.t23', SQLERRM, true); END $$;
DO $$ BEGIN
  PERFORM public.update_demand('00000000-0409-4000-d000-0000000000f1', 9, 'tonne', current_setting('essai.pays')::uuid, current_setting('essai.p1')::uuid);
  PERFORM set_config('essai.t24', 'accepté', true);
EXCEPTION WHEN OTHERS THEN PERFORM set_config('essai.t24', SQLERRM, true); END $$;
DO $$ BEGIN
  PERFORM public.cancel_demand(current_setting('essai.d_gen')::uuid);
  PERFORM set_config('essai.t26', 'accepté', true);
EXCEPTION WHEN OTHERS THEN PERFORM set_config('essai.t26', SQLERRM, true); END $$;
DO $$ BEGIN
  PERFORM public.cancel_demand(current_setting('essai.d_gen')::uuid);
  PERFORM set_config('essai.t27', 'accepté', true);
EXCEPTION WHEN OTHERS THEN PERFORM set_config('essai.t27', SQLERRM, true); END $$;
DO $$ BEGIN
  PERFORM public.cancel_demand('00000000-0409-4000-d000-0000000000f1');
  PERFORM set_config('essai.t28', 'accepté', true);
EXCEPTION WHEN OTHERS THEN PERFORM set_config('essai.t28', SQLERRM, true); END $$;
DO $$ BEGIN
  PERFORM public.update_demand(current_setting('essai.d_gen')::uuid, 9, 'tonne', current_setting('essai.pays')::uuid, current_setting('essai.p1')::uuid);
  PERFORM set_config('essai.t29', 'accepté', true);
EXCEPTION WHEN OTHERS THEN PERFORM set_config('essai.t29', SQLERRM, true); END $$;
RESET ROLE;

INSERT INTO resultats (controle, obtenu, ok) VALUES
  ('01 Visiteur : exécution refusée (42501)', current_setting('essai.t01'), current_setting('essai.t01') = '42501'),
  ('02 Société : demande générale refusée (message du Web)', current_setting('essai.t02'),
   current_setting('essai.t02') = 'Seuls les revendeurs et acheteurs professionnels peuvent publier une demande.'),
  ('03 Administration : demande sur production refusée (politique demands_insert)', current_setting('essai.t03'),
   current_setting('essai.t03') = 'Seuls les revendeurs peuvent faire une demande sur une production.'),
  ('04 Produit manquant', current_setting('essai.t04'), current_setting('essai.t04') = 'Veuillez sélectionner le produit agricole recherché.'),
  ('05 Quantité nulle', current_setting('essai.t05'), current_setting('essai.t05') = 'La quantité recherchée doit être un nombre strictement positif.'),
  ('06 Province manquante (BR-GEO-04)', current_setting('essai.t06'),
   current_setting('essai.t06') = 'Veuillez spécifier la zone géographique (Pays et Province) de livraison souhaitée.'),
  ('07 Période inversée', current_setting('essai.t07'),
   current_setting('essai.t07') = 'La date de fin de période souhaitée ne peut pas être antérieure à la date de début.'),
  ('08 Produit inactif', current_setting('essai.t08'), current_setting('essai.t08') = 'Le produit sélectionné n''est pas actif dans le catalogue.'),
  ('09 Produit privé d''une société (invisible du revendeur)', current_setting('essai.t09'),
   current_setting('essai.t09') = 'Le produit sélectionné n''est pas actif dans le catalogue.'),
  ('10 Demande générale créée', current_setting('essai.t10'), current_setting('essai.t10') = 'accepté'),
  ('10b Création : unité vide → tonne (Web), ville vide → NULL, notes nettoyées, quantité décimale', current_setting('essai.t10b'),
   current_setting('essai.t10b') = 'tonne|∅|Note MP-3|12.50'),
  ('12 Demande sur production créée', current_setting('essai.t12'), current_setting('essai.t12') = 'accepté'),
  ('14 Production privée → introuvable', current_setting('essai.t14'), current_setting('essai.t14') = 'Production introuvable.'),
  ('15 Production planifiée → n''accepte pas de demandes', current_setting('essai.t15'),
   current_setting('essai.t15') = 'Cette production n''accepte pas de demandes actuellement.'),
  ('16 Société inactive : pays illisible → refus BR-DEM-05 (message du Web)', current_setting('essai.t16'),
   current_setting('essai.t16') = 'Le pays de la société productrice n''est pas renseigné : la demande ne peut pas être créée. La société doit d''abord compléter son profil (pays et province).'),
  ('17 Province de livraison manquante (BR-GEO-04)', current_setting('essai.t17'), current_setting('essai.t17') = 'Veuillez spécifier votre province de livraison.'),
  ('18 Quantité négative (production)', current_setting('essai.t18'), current_setting('essai.t18') = 'La quantité souhaitée doit être un nombre strictement positif.'),
  ('19 Production inexistante', current_setting('essai.t19'), current_setting('essai.t19') = 'Production introuvable.'),
  ('20 Autre revendeur : modification refusée', current_setting('essai.t20'),
   current_setting('essai.t20') = 'Demande introuvable ou vous n''avez pas l''autorisation de la modifier.'),
  ('21 Demande sur production : modification refusée (BR-DEM-05)', current_setting('essai.t21'),
   current_setting('essai.t21') = 'Seules les demandes générales peuvent être modifiées.'),
  ('22 Modification sans pays', current_setting('essai.t22'), current_setting('essai.t22') = 'Veuillez spécifier la zone géographique.'),
  ('23 Modification acceptée', current_setting('essai.t23'), current_setting('essai.t23') = 'accepté'),
  ('24 Demande convertie : modification refusée', current_setting('essai.t24'), current_setting('essai.t24') = 'Seules les demandes actives peuvent être modifiées.'),
  ('25 Autre revendeur : annulation refusée', current_setting('essai.t25'),
   current_setting('essai.t25') = 'Demande introuvable ou vous n''avez pas l''autorisation de la modifier.'),
  ('26 Annulation par l''auteur', current_setting('essai.t26'), current_setting('essai.t26') = 'accepté'),
  ('27 Seconde annulation : sans effet, sans erreur', current_setting('essai.t27'), current_setting('essai.t27') = 'accepté'),
  ('28 Demande convertie : annulation refusée (BR-DEM-04)', current_setting('essai.t28'),
   current_setting('essai.t28') = 'Seules les demandes actives peuvent être annulées.'),
  ('29 Demande annulée : modification refusée', current_setting('essai.t29'), current_setting('essai.t29') = 'Seules les demandes actives peuvent être modifiées.');

-- Contenu des demandes créées (lu par le superutilisateur).
INSERT INTO resultats (controle, obtenu, ok)
SELECT '11 Générale : auteur, type, unité par défaut, ville vide → NULL, notes nettoyées, puis modifiée et annulée',
       concat_ws(' | ', d.reseller_id, d.demand_type, d.quantity, d.unit, coalesce(d.city, '∅'), d.notes, d.status, d.province_id = current_setting('essai.p2')::uuid),
       d.reseller_id = '00000000-0409-4000-8000-0000000000c1' AND d.demand_type = 'general' AND d.production_id IS NULL
       AND d.target_company_id IS NULL AND d.quantity = 20 AND d.unit = 'sac_25kg' AND d.city = 'Ville M' AND d.notes IS NULL
       AND d.status = 'cancelled' AND d.product_id = '00000000-0409-4000-b000-000000000001'
       AND d.province_id = current_setting('essai.p2')::uuid
FROM public.demands d WHERE d.id = current_setting('essai.d_gen')::uuid;
INSERT INTO resultats (controle, obtenu, ok)
SELECT '13 Sur production : produit, société ciblée, unité de la production, pays de la société, province choisie',
       concat_ws(' | ', d.demand_type, d.unit, d.city, d.country_id = current_setting('essai.pays')::uuid, d.province_id = current_setting('essai.p2')::uuid),
       d.demand_type = 'production' AND d.production_id = '00000000-0409-4000-c000-0000000000a1'
       AND d.product_id = '00000000-0409-4000-b000-000000000001' AND d.target_company_id = '00000000-0409-4000-9000-0000000000a1'
       AND d.unit = 'sac_50kg' AND d.city = 'Ville R' AND d.country_id = current_setting('essai.pays')::uuid
       AND d.province_id = current_setting('essai.p2')::uuid AND d.status = 'active' AND d.reseller_id = '00000000-0409-4000-8000-0000000000c1'
FROM public.demands d WHERE d.id = current_setting('essai.d_prod')::uuid;
INSERT INTO resultats (controle, obtenu, ok)
SELECT '30 Notifications dans la même transaction (générale et sur production, société A)',
       string_agg(n.type, ', ' ORDER BY n.type),
       count(*) FILTER (WHERE n.type = 'DEMANDE_GENERALE_RECUE' AND n.related_entity_id = current_setting('essai.d_gen')::uuid) = 1
       AND count(*) FILTER (WHERE n.type = 'DEMANDE_PRODUCTION_RECUE' AND n.related_entity_id = current_setting('essai.d_prod')::uuid) = 1
FROM public.notifications n WHERE n.user_id = '00000000-0409-4000-8000-0000000000a1';
INSERT INTO resultats (controle, obtenu, ok)
SELECT '31 Demande convertie inchangée après les refus', d.status, d.status = 'converted' AND d.quantity = 5
FROM public.demands d WHERE d.id = '00000000-0409-4000-d000-0000000000f1';
INSERT INTO resultats (controle, obtenu, ok)
SELECT '32 Droits : EXECUTE pour authenticated seulement ; SECURITY DEFINER ; search_path vide',
       string_agg(p.proname || ':' || p.prosecdef || ':' || coalesce(array_to_string(p.proconfig, ','), '∅')
                  || ':' || has_function_privilege('anon', p.oid, 'EXECUTE') || ':' || has_function_privilege('authenticated', p.oid, 'EXECUTE'), ' ; ' ORDER BY p.proname),
       count(*) = 4 AND bool_and(p.prosecdef) AND bool_and(array_to_string(p.proconfig, ',') = 'search_path=""')
       AND NOT bool_or(has_function_privilege('anon', p.oid, 'EXECUTE')) AND bool_and(has_function_privilege('authenticated', p.oid, 'EXECUTE'))
FROM pg_proc p JOIN pg_namespace ns ON ns.oid = p.pronamespace
WHERE ns.nspname = 'public' AND p.proname IN ('create_general_demand', 'create_production_demand', 'update_demand', 'cancel_demand');

-- ── Atomicité : une notification en échec annule la demande ─────────────────────────────────────
-- (remplacement local de la fonction de notification, annulé par le ROLLBACK final)
CREATE OR REPLACE FUNCTION public.notify_company_on_demand_received(p_demand_id uuid)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp
AS $f$ BEGIN RAISE EXCEPTION 'Panne simulée de la notification.'; END; $f$;
SELECT set_config('request.jwt.claims', '{"sub":"00000000-0409-4000-8000-0000000000c1","role":"authenticated"}', true) IS NOT NULL;
SET LOCAL ROLE authenticated;
DO $$ BEGIN
  PERFORM public.create_general_demand('00000000-0409-4000-b000-000000000001', 4, 'tonne', current_setting('essai.pays')::uuid,
    current_setting('essai.p1')::uuid, NULL, NULL, NULL, 'Marqueur atomicité MP-3');
  PERFORM set_config('essai.t33', 'accepté', true);
EXCEPTION WHEN OTHERS THEN PERFORM set_config('essai.t33', SQLERRM, true); END $$;
RESET ROLE;
INSERT INTO resultats (controle, obtenu, ok)
SELECT '33 Notification en échec → aucune demande créée', current_setting('essai.t33') || ' ; demandes : ' || count(*),
       current_setting('essai.t33') = 'Panne simulée de la notification.' AND count(*) = 0
FROM public.demands WHERE notes = 'Marqueur atomicité MP-3';

SELECT CASE WHEN ok THEN 'OK     ' ELSE 'ECHEC  ' END || controle || '  →  ' || coalesce(obtenu, '∅') AS resultat FROM resultats ORDER BY controle;
SELECT 'BILAN : ' || count(*) FILTER (WHERE ok) || '/' || count(*) AS bilan FROM resultats;
ROLLBACK;
