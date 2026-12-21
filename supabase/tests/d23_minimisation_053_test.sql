-- ============================================================================
-- 053 (D-23, minimisation) — BASE LOCALE SEULEMENT
-- ============================================================================
-- À exécuter sur une base locale jetable reconstruite depuis les migrations du dépôt (banc du kit
-- D:\radiza-kits-supabase, base « depot »), APRÈS les migrations 045 à 052 puis 053 de
-- supabase/pending/. JAMAIS sur Supabase : lignes d'essai (identifiants 00000000-0530-…), colonnes
-- et table d'authentification imitées, tout est annulé par le ROLLBACK.
-- Couvre : effacement des coordonnées de la société dont l'utilisateur était le dernier membre
-- (désactivée à l'instant ou déjà inactive), société conservée intacte quand un autre membre reste,
-- effacement de l'adresse de livraison et de la note du revendeur dans ses commandes passées,
-- conservation de tout le reste (historique), droits et message inchangés.
-- Sortie : une ligne « OK » ou « ECHEC » par contrôle, puis « BILAN : n/N ».
-- ============================================================================
BEGIN;
SET LOCAL radiza.technical_reason = 'tests-053';

ALTER TABLE auth.users ADD COLUMN IF NOT EXISTS banned_until timestamptz;
ALTER TABLE auth.users ADD COLUMN IF NOT EXISTS email_change varchar(255) DEFAULT '';
ALTER TABLE auth.users ADD COLUMN IF NOT EXISTS phone_change text DEFAULT '';
CREATE TABLE IF NOT EXISTS auth.sessions (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), user_id uuid NOT NULL);
GRANT ALL ON auth.sessions TO postgres;

SET LOCAL session_replication_role = replica;
INSERT INTO public.profiles (id, role, full_name, phone, onboarding_status) VALUES
  ('00000000-0530-4000-8000-0000000000a1', 'company',  'Essai 053 X (dernier membre de X et de W)', '+243000000531', 'completed'),
  ('00000000-0530-4000-8000-0000000000b1', 'company',  'Essai 053 Y1', NULL, 'completed'),
  ('00000000-0530-4000-8000-0000000000b2', 'company',  'Essai 053 Y2', NULL, 'completed'),
  ('00000000-0530-4000-8000-000000000011', 'reseller', 'Essai 053 revendeur R', '+243000000532', 'completed'),
  ('00000000-0530-4000-8000-000000000012', 'reseller', 'Essai 053 revendeur R2', NULL, 'completed'),
  ('00000000-0530-4000-8000-0000000000e1', 'admin',    'Essai 053 administration', NULL, 'completed');
INSERT INTO auth.users (id, email, phone, raw_user_meta_data, email_change, phone_change) VALUES
  ('00000000-0530-4000-8000-0000000000a1', 'x.essai053@example.invalid', NULL, '{}', '', ''),
  ('00000000-0530-4000-8000-0000000000b1', 'y1.essai053@example.invalid', NULL, '{}', '', ''),
  ('00000000-0530-4000-8000-000000000011', 'r.essai053@example.invalid', NULL, '{}', '', '');
INSERT INTO public.resellers (id, business_name, country_id, province_id, reseller_type, city, delivery_address)
SELECT x.id::uuid, x.nom, p.country_id, p.id, 'retailer', 'Kinshasa', 'Adresse ' || x.nom
FROM public.provinces p,
     (VALUES ('00000000-0530-4000-8000-000000000011', 'Revendeur 053 R'),
             ('00000000-0530-4000-8000-000000000012', 'Revendeur 053 R2')) AS x(id, nom)
WHERE p.code = 'KIN';
INSERT INTO public.companies (id, name, slug, description, logo_url, country_id, province_id, city, address, phone, email,
                              verification_status, created_by, is_active)
SELECT x.id::uuid, x.nom, x.nom, 'Présentation ' || x.nom, 'https://exemple.invalid/' || x.nom || '.png', p.country_id, p.id,
       'Kinshasa', 'Adresse ' || x.nom, '+24300000' || x.tel, x.nom || '@example.invalid', 'verified', x.auteur::uuid, x.active
FROM public.provinces p
JOIN (VALUES ('00000000-0530-4000-9000-0000000000a1', 'essai-053-x', '0533', '00000000-0530-4000-8000-0000000000a1', TRUE),
             ('00000000-0530-4000-9000-0000000000c1', 'essai-053-w', '0534', '00000000-0530-4000-8000-0000000000a1', FALSE),
             ('00000000-0530-4000-9000-0000000000b1', 'essai-053-y', '0535', '00000000-0530-4000-8000-0000000000b1', TRUE))
     AS x(id, nom, tel, auteur, active) ON p.code = 'KIN';
INSERT INTO public.company_members (company_id, user_id, role) VALUES
  ('00000000-0530-4000-9000-0000000000a1', '00000000-0530-4000-8000-0000000000a1', 'owner'),
  ('00000000-0530-4000-9000-0000000000b1', '00000000-0530-4000-8000-0000000000b1', 'owner'),
  ('00000000-0530-4000-9000-0000000000b1', '00000000-0530-4000-8000-0000000000b2', 'member');
INSERT INTO public.orders (id, order_number, reseller_id, company_id, total_amount, delivery_province_id, delivery_city,
                           delivery_address, notes, delivery_notes, status, company_name_snapshot, delivered_quantity)
SELECT o.id::uuid, o.numero, o.revendeur::uuid, '00000000-0530-4000-9000-0000000000b1', o.montant, p.id, 'Kinshasa',
       o.adresse, o.note, o.compte_rendu, o.statut, 'essai-053-y', o.livre
FROM public.provinces p,
     (VALUES ('00000000-0530-4000-a000-000000000001', 'CMD-053-1', '00000000-0530-4000-8000-000000000011', 150, 'Chez R, rue 1', 'Appeler R au +243000000532', 'Remis au gérant', 'delivered', 3),
             ('00000000-0530-4000-a000-000000000002', 'CMD-053-2', '00000000-0530-4000-8000-000000000011', 90, NULL, 'Note annulée de R', NULL, 'cancelled', NULL),
             ('00000000-0530-4000-a000-000000000003', 'CMD-053-3', '00000000-0530-4000-8000-000000000012', 70, 'Chez R2, rue 2', 'Note de R2', 'Remis à R2', 'delivered', 2))
     AS o(id, numero, revendeur, montant, adresse, note, compte_rendu, statut, livre)
WHERE p.code = 'KIN';
SET LOCAL session_replication_role = origin;

CREATE TEMP TABLE resultats (n serial, controle text, obtenu text, ok boolean);

CREATE FUNCTION pg_temp.essai(p_user uuid, p_sql text) RETURNS text LANGUAGE plpgsql AS $$
DECLARE v_res text;
BEGIN
    BEGIN
        PERFORM set_config('request.jwt.claims', json_build_object('sub', p_user, 'role', 'authenticated')::text, true);
        EXECUTE 'SET LOCAL ROLE authenticated';
        EXECUTE p_sql INTO v_res;
        v_res := coalesce(v_res, '∅');
    EXCEPTION WHEN OTHERS THEN
        v_res := 'ERREUR ' || SQLSTATE || ' : ' || SQLERRM;
    END;
    EXECUTE 'RESET ROLE';
    PERFORM set_config('request.jwt.claims', '', true);
    RETURN v_res;
END $$;

-- Demande puis traitement « process » par l'administration ; renvoie le message du traitement.
CREATE FUNCTION pg_temp.supprimer(p_user uuid) RETURNS text LANGUAGE plpgsql AS $$
DECLARE v_demande text;
BEGIN
    v_demande := pg_temp.essai(p_user, 'SELECT public.request_account_deletion(NULL)::text');
    IF v_demande LIKE 'ERREUR%' THEN RETURN v_demande; END IF;
    RETURN pg_temp.essai('00000000-0530-4000-8000-0000000000e1',
                         format('SELECT public.process_account_deletion(%L::uuid, ''process'', NULL)', v_demande));
END $$;

-- ── Droits et forme de la fonction (inchangés par la 053) ─────────────────────────────────────
INSERT INTO resultats (controle, obtenu, ok)
SELECT 'M053-01 Fonction : SECURITY DEFINER, search_path vide, anon refusé, authenticated admis',
       p.prosecdef || ' ; ' || coalesce(array_to_string(p.proconfig, ','), '∅') || ' ; anon '
       || has_function_privilege('anon', p.oid, 'EXECUTE') || ' ; authenticated ' || has_function_privilege('authenticated', p.oid, 'EXECUTE'),
       p.prosecdef AND p.proconfig = ARRAY['search_path=""'] AND NOT has_function_privilege('anon', p.oid, 'EXECUTE')
       AND has_function_privilege('authenticated', p.oid, 'EXECUTE')
FROM pg_proc p WHERE p.oid = 'public.process_account_deletion(uuid, text, text)'::regprocedure;
INSERT INTO resultats (controle, obtenu, ok)
SELECT 'M053-02 Utilisateur non administrateur : traitement refusé', r, r LIKE '%Action réservée à l''administration.%'
FROM (SELECT pg_temp.essai('00000000-0530-4000-8000-000000000012',
        format('SELECT public.process_account_deletion(%L::uuid, ''process'', NULL)', gen_random_uuid())) AS r) s;

-- ── X : dernier membre de X (active) et créateur de W (déjà inactive, sans membre) ───────────
SELECT set_config('essai.px', pg_temp.supprimer('00000000-0530-4000-8000-0000000000a1'), true) IS NOT NULL;
INSERT INTO resultats (controle, obtenu, ok)
SELECT 'M053-03 X traité : message inchangé', current_setting('essai.px'),
       current_setting('essai.px') = 'Compte anonymisé et bloqué ; historique commercial conservé.';
INSERT INTO resultats (controle, obtenu, ok)
SELECT 'M053-04 ' || c.slug || ' : téléphone, e-mail et adresse effacés',
       coalesce(c.phone, '∅') || ' ; ' || coalesce(c.email, '∅') || ' ; ' || coalesce(c.address, '∅') || ' ; active ' || c.is_active,
       c.phone IS NULL AND c.email IS NULL AND c.address IS NULL AND NOT c.is_active
FROM public.companies c WHERE c.id IN ('00000000-0530-4000-9000-0000000000a1', '00000000-0530-4000-9000-0000000000c1');
INSERT INTO resultats (controle, obtenu, ok)
SELECT 'M053-05 ' || c.slug || ' : nom, identifiant, province, ville, présentation, logo et vérification conservés',
       c.name || ' ; ' || c.city || ' ; ' || c.description || ' ; ' || c.logo_url || ' ; ' || c.verification_status,
       c.name = c.slug AND c.city = 'Kinshasa' AND c.description = 'Présentation ' || c.slug
       AND c.logo_url = 'https://exemple.invalid/' || c.slug || '.png' AND c.verification_status = 'verified'
       AND c.province_id = (SELECT id FROM public.provinces WHERE code = 'KIN')
FROM public.companies c WHERE c.id IN ('00000000-0530-4000-9000-0000000000a1', '00000000-0530-4000-9000-0000000000c1');
INSERT INTO resultats (controle, obtenu, ok)
SELECT 'M053-06 Journal d''audit : une seule société désactivée par ce traitement (W l''était déjà)',
       a.details::text, (a.details ->> 'companies_deactivated')::int = 1
FROM public.audit_logs a
JOIN public.account_deletion_requests r ON r.id = a.entity_id
WHERE a.action = 'ACCOUNT_DELETION_PROCESSED' AND r.user_id = '00000000-0530-4000-8000-0000000000a1';

-- ── Y1 : un autre membre reste dans Y ─────────────────────────────────────────────────────────
SELECT set_config('essai.py', pg_temp.supprimer('00000000-0530-4000-8000-0000000000b1'), true) IS NOT NULL;
INSERT INTO resultats (controle, obtenu, ok)
SELECT 'M053-07 Y (un autre membre reste) : active, coordonnées intactes, Y2 toujours membre',
       current_setting('essai.py') || ' ; active ' || c.is_active || ' ; ' || coalesce(c.phone, '∅') || ' ; ' || coalesce(c.email, '∅')
       || ' ; ' || coalesce(c.address, '∅') || ' ; membres ' || (SELECT count(*) FROM public.company_members m WHERE m.company_id = c.id),
       current_setting('essai.py') LIKE 'Compte anonymisé%' AND c.is_active AND c.phone = '+243000000535'
       AND c.email = 'essai-053-y@example.invalid' AND c.address = 'Adresse essai-053-y'
       AND (SELECT count(*) FROM public.company_members m WHERE m.company_id = c.id) = 1
FROM public.companies c WHERE c.id = '00000000-0530-4000-9000-0000000000b1';

-- ── R : commandes passées (livrée et annulée) ─────────────────────────────────────────────────
SELECT set_config('essai.pr', pg_temp.supprimer('00000000-0530-4000-8000-000000000011'), true) IS NOT NULL;
INSERT INTO resultats (controle, obtenu, ok)
SELECT 'M053-08 R traité : message inchangé', current_setting('essai.pr'),
       current_setting('essai.pr') = 'Compte anonymisé et bloqué ; historique commercial conservé.';
INSERT INTO resultats (controle, obtenu, ok)
SELECT 'M053-09 Commandes de R : adresse de livraison et note du revendeur effacées',
       string_agg(o.order_number || ':' || coalesce(o.delivery_address, '∅') || '/' || coalesce(o.notes, '∅'), ', ' ORDER BY o.order_number),
       bool_and(o.delivery_address IS NULL AND o.notes IS NULL) AND count(*) = 2
FROM public.orders o WHERE o.reseller_id = '00000000-0530-4000-8000-000000000011';
INSERT INTO resultats (controle, obtenu, ok)
SELECT 'M053-10 Commandes de R : historique conservé (statut, montant, ville, province, instantané, compte rendu, quantité)',
       string_agg(o.order_number || ':' || o.status || '/' || o.total_amount || '/' || o.delivery_city || '/' || o.company_name_snapshot
                  || '/' || coalesce(o.delivery_notes, '∅') || '/' || coalesce(o.delivered_quantity::text, '∅'), ', ' ORDER BY o.order_number),
       string_agg(o.order_number || ':' || o.status || '/' || o.total_amount || '/' || o.delivery_city || '/' || o.company_name_snapshot
                  || '/' || coalesce(o.delivery_notes, '∅') || '/' || coalesce(o.delivered_quantity::text, '∅'), ', ' ORDER BY o.order_number)
         = 'CMD-053-1:delivered/150.00/Kinshasa/essai-053-y/Remis au gérant/3.00, CMD-053-2:cancelled/90.00/Kinshasa/essai-053-y/∅/∅'
       AND bool_and(o.delivery_province_id = (SELECT id FROM public.provinces WHERE code = 'KIN'))
FROM public.orders o WHERE o.reseller_id = '00000000-0530-4000-8000-000000000011';
INSERT INTO resultats (controle, obtenu, ok)
SELECT 'M053-11 Commande de R2 (non supprimé) : inchangée',
       coalesce(o.delivery_address, '∅') || ' ; ' || coalesce(o.notes, '∅') || ' ; ' || coalesce(o.delivery_notes, '∅'),
       o.delivery_address = 'Chez R2, rue 2' AND o.notes = 'Note de R2' AND o.delivery_notes = 'Remis à R2'
FROM public.orders o WHERE o.id = '00000000-0530-4000-a000-000000000003';
INSERT INTO resultats (controle, obtenu, ok)
SELECT 'M053-12 R : anonymisation de la 051 toujours faite (profil, fiche, connexion bloquée)',
       pr.full_name || ' ; ' || r.business_name || ' ; ' || coalesce(r.delivery_address, '∅') || ' ; ' || coalesce(u.banned_until::text, '∅'),
       pr.full_name = 'Compte supprimé' AND pr.phone IS NULL AND r.business_name = 'Compte supprimé'
       AND r.delivery_address IS NULL AND r.city IS NULL AND u.banned_until = 'infinity'
       AND u.email = 'supprime-00000000-0530-4000-8000-000000000011@radiza.invalid'
FROM public.profiles pr JOIN public.resellers r ON r.id = pr.id JOIN auth.users u ON u.id = pr.id
WHERE pr.id = '00000000-0530-4000-8000-000000000011';

SELECT CASE WHEN ok THEN 'OK     ' ELSE 'ECHEC  ' END || controle || '  →  ' || coalesce(obtenu, '∅') AS resultat FROM resultats ORDER BY n;
SELECT 'BILAN : ' || count(*) FILTER (WHERE ok) || '/' || count(*) AS bilan FROM resultats;
ROLLBACK;
