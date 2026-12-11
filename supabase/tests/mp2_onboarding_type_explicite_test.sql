-- ============================================================================
-- Test de MP-2 (supabase/pending/20261203000039_mp2_onboarding_type_explicite.sql) — BASE LOCALE SEULEMENT
-- ============================================================================
-- À exécuter sur une base locale jetable reconstruite depuis les migrations du dépôt (banc du kit
-- D:\radiza-kits-supabase, base « depot »), avec un superutilisateur local. JAMAIS sur Supabase :
-- le test crée des comptes d'essai (identifiants 00000000-0039-…, adresses en .invalid), tous
-- annulés par le ROLLBACK final.
--
-- Les comptes passent par le vrai chemin : insertion dans auth.users, le déclencheur
-- handle_new_user_registration crée le profil (rôle 'unassigned', onboarding 'pending',
-- intended_role tiré de preferred_role), puis complete_user_onboarding est appelée sous le rôle
-- authenticated avec l'identité du compte.
--
-- Sortie : une ligne « OK » ou « ECHEC » par contrôle, puis « BILAN : n/N ».
--   Avant MP-2 : les contrôles « MP-2 » sont en ECHEC (repli 'wholesaler', adresse de connexion et
--   numéro du compte copiés dans la société), les contrôles de non-régression (préfixe NR) sont OK.
--   Après MP-2 : tout est OK (16/16).
-- ============================================================================
BEGIN;

-- Territoire : une province d'un pays actif (données de référence des migrations).
SELECT set_config('essai.pays', p.country_id::text, true) IS NOT NULL,
       set_config('essai.province', p.id::text, true) IS NOT NULL
FROM public.provinces p JOIN public.countries c ON c.id = p.country_id AND c.is_active
ORDER BY p.id LIMIT 1;

-- Comptes d'essai (le déclencheur crée les profils).
INSERT INTO auth.users (instance_id, id, aud, role, email, raw_user_meta_data, is_sso_user, is_anonymous)
SELECT '00000000-0000-0000-0000-000000000000', x.id::uuid, 'authenticated', 'authenticated',
       'essai-mp2-' || x.cas || '@exemple.invalid',
       jsonb_build_object('full_name', 'Essai MP-2 ' || x.cas, 'preferred_role', x.intention, 'phone', '0000000039'),
       false, false
FROM (VALUES
  ('r-absent',    '00000000-0039-4000-8000-000000000001', 'reseller'),
  ('r-null',      '00000000-0039-4000-8000-000000000002', 'reseller'),
  ('r-vide',      '00000000-0039-4000-8000-000000000003', 'reseller'),
  ('r-espaces',   '00000000-0039-4000-8000-000000000004', 'reseller'),
  ('r-invalide',  '00000000-0039-4000-8000-000000000005', 'reseller'),
  ('r-casse',     '00000000-0039-4000-8000-000000000006', 'reseller'),
  ('r-grossiste', '00000000-0039-4000-8000-000000000007', 'reseller'),
  ('r-demi',      '00000000-0039-4000-8000-000000000008', 'reseller'),
  ('r-detail',    '00000000-0039-4000-8000-000000000009', 'reseller'),
  ('r-transfo',   '00000000-0039-4000-8000-00000000000a', 'reseller'),
  ('r-autour',    '00000000-0039-4000-8000-00000000000b', 'reseller'),
  ('s-societe',   '00000000-0039-4000-8000-0000000000c1', 'company'),
  ('s-tel',       '00000000-0039-4000-8000-0000000000c2', 'company'),
  ('x-intention', '00000000-0039-4000-8000-0000000000d1', 'company')
) AS x(cas, id, intention);

-- Cas : (cas, identifiant, rôle demandé, type transmis, le type est-il transmis ?, résultat attendu après MP-2)
CREATE TEMP TABLE cas_essai (cas text PRIMARY KEY, uid uuid, role_demande text, type_transmis text, transmis boolean, attendu text);
INSERT INTO cas_essai VALUES
  ('r-absent',    '00000000-0039-4000-8000-000000000001', 'reseller', NULL,           false, 'refus'),
  ('r-null',      '00000000-0039-4000-8000-000000000002', 'reseller', NULL,           true,  'refus'),
  ('r-vide',      '00000000-0039-4000-8000-000000000003', 'reseller', '',             true,  'refus'),
  ('r-espaces',   '00000000-0039-4000-8000-000000000004', 'reseller', '   ',          true,  'refus'),
  ('r-invalide',  '00000000-0039-4000-8000-000000000005', 'reseller', 'grossiste',    true,  'refus'),
  ('r-casse',     '00000000-0039-4000-8000-000000000006', 'reseller', 'Wholesaler',   true,  'refus'),
  ('r-grossiste', '00000000-0039-4000-8000-000000000007', 'reseller', 'wholesaler',      true, 'wholesaler'),
  ('r-demi',      '00000000-0039-4000-8000-000000000008', 'reseller', 'semi_wholesaler', true, 'semi_wholesaler'),
  ('r-detail',    '00000000-0039-4000-8000-000000000009', 'reseller', 'retailer',        true, 'retailer'),
  ('r-transfo',   '00000000-0039-4000-8000-00000000000a', 'reseller', 'processor',       true, 'processor'),
  ('r-autour',    '00000000-0039-4000-8000-00000000000b', 'reseller', ' processor ',     true, 'processor'),
  ('s-societe',   '00000000-0039-4000-8000-0000000000c1', 'company',  NULL,           false, 'societe'),
  ('s-tel',       '00000000-0039-4000-8000-0000000000c2', 'company',  NULL,           false, 'societe'),
  ('x-intention', '00000000-0039-4000-8000-0000000000d1', 'reseller', 'retailer',     true,  'intention');
-- Numéro PUBLIC saisi par la Société (s-tel) ; s-societe n'en saisit pas.
ALTER TABLE cas_essai ADD COLUMN tel text;
UPDATE cas_essai SET tel = '+243 81 000 0039' WHERE cas = 's-tel';
GRANT SELECT ON cas_essai TO PUBLIC;

CREATE TEMP TABLE appels (cas text PRIMARY KEY, obtenu text);
GRANT ALL ON appels TO PUBLIC;
CREATE TEMP TABLE resultats (n serial, controle text, obtenu text, ok boolean);
GRANT ALL ON resultats TO PUBLIC;
GRANT USAGE ON SEQUENCE resultats_n_seq TO PUBLIC;

-- ── Appels, sous le rôle authenticated et l'identité de chaque compte ─────────────────────────────
SET LOCAL ROLE authenticated;
DO $$
DECLARE
  c record;
  v_pays uuid := current_setting('essai.pays')::uuid;
  v_province uuid := current_setting('essai.province')::uuid;
BEGIN
  FOR c IN SELECT * FROM cas_essai ORDER BY cas LOOP
    PERFORM set_config('request.jwt.claims', json_build_object('sub', c.uid, 'role', 'authenticated')::text, true);
    BEGIN
      IF c.role_demande = 'company' THEN
        PERFORM public.complete_user_onboarding(p_role := 'company', p_country_id := v_pays, p_province_id := v_province,
                                                p_city := 'Ville d''essai', p_company_name := 'Société essai MP-2 ' || c.cas,
                                                p_company_phone := c.tel);
      ELSIF c.transmis THEN
        PERFORM public.complete_user_onboarding(p_role := 'reseller', p_country_id := v_pays, p_province_id := v_province,
                                                p_business_name := 'Revendeur essai MP-2', p_reseller_type := c.type_transmis);
      ELSE
        PERFORM public.complete_user_onboarding(p_role := 'reseller', p_country_id := v_pays, p_province_id := v_province,
                                                p_business_name := 'Revendeur essai MP-2');
      END IF;
      INSERT INTO appels VALUES (c.cas, 'accepté');
    EXCEPTION WHEN OTHERS THEN
      INSERT INTO appels VALUES (c.cas, SQLERRM);
    END;
  END LOOP;
END $$;
RESET ROLE;
SELECT set_config('request.jwt.claims', '', true) IS NOT NULL;

-- ── MP-2 : refus sans type valide, sans aucune écriture ──────────────────────────────────────────
INSERT INTO resultats (controle, obtenu, ok)
SELECT 'MP-2 ' || c.cas || ' (type ' || coalesce('« ' || c.type_transmis || ' »', CASE WHEN c.transmis THEN 'NULL' ELSE 'absent' END)
         || ') : refusé avec le message du Web, sans ligne revendeur, profil inchangé',
       a.obtenu || ' | revendeur=' || (r.id IS NOT NULL) || ' | profil=' || p.role || '/' || p.onboarding_status,
       a.obtenu = 'Veuillez sélectionner votre type d''activité de distribution (Grossiste, Demi-grossiste, Détaillant ou Transformateur agroalimentaire).'
         AND r.id IS NULL AND p.role = 'unassigned' AND p.onboarding_status = 'pending'
FROM cas_essai c
JOIN appels a USING (cas)
JOIN public.profiles p ON p.id = c.uid
LEFT JOIN public.resellers r ON r.id = c.uid
WHERE c.attendu = 'refus'
ORDER BY c.cas;

-- ── NR : les quatre types valides (et le type entouré d'espaces) restent acceptés ────────────────
INSERT INTO resultats (controle, obtenu, ok)
SELECT 'NR ' || c.cas || ' (type « ' || c.type_transmis || ' ») : accepté, type enregistré ' || c.attendu || ', profil revendeur finalisé',
       a.obtenu || ' | type=' || coalesce(r.reseller_type::text, 'aucun') || ' | profil=' || p.role || '/' || p.onboarding_status,
       a.obtenu = 'accepté' AND r.reseller_type::text = c.attendu AND p.role = 'reseller' AND p.onboarding_status = 'completed'
FROM cas_essai c
JOIN appels a USING (cas)
JOIN public.profiles p ON p.id = c.uid
LEFT JOIN public.resellers r ON r.id = c.uid
WHERE c.attendu IN ('wholesaler', 'semi_wholesaler', 'retailer', 'processor')
ORDER BY c.cas;

-- ── Société : adresse publique vide (MP-2), le reste inchangé (NR) ───────────────────────────────
INSERT INTO resultats (controle, obtenu, ok)
SELECT 'MP-2 s-societe : companies.email vide (l''adresse de connexion n''est plus copiée)',
       coalesce(co.email, 'NULL'), a.obtenu = 'accepté' AND co.email IS NULL
FROM appels a
LEFT JOIN public.companies co ON co.created_by = '00000000-0039-4000-8000-0000000000c1'
WHERE a.cas = 's-societe';

INSERT INTO resultats (controle, obtenu, ok)
SELECT 'MP-2 s-societe : société créée sans numéro public (le numéro privé du compte n''est plus repris), profil finalisé, membre propriétaire, numéro du compte conservé',
       a.obtenu || ' | profil=' || p.role || '/' || p.onboarding_status || ' | membre=' || coalesce(m.role::text, 'aucun')
         || ' | téléphone société=' || coalesce(co.phone, 'NULL') || ' | téléphone compte=' || coalesce(p.phone, 'NULL'),
       a.obtenu = 'accepté' AND p.role = 'company' AND p.onboarding_status = 'completed'
         AND m.role::text = 'owner' AND co.phone IS NULL AND p.phone = '0000000039'
FROM appels a
JOIN public.profiles p ON p.id = '00000000-0039-4000-8000-0000000000c1'
LEFT JOIN public.companies co ON co.created_by = p.id
LEFT JOIN public.company_members m ON m.company_id = co.id AND m.user_id = p.id
WHERE a.cas = 's-societe';

INSERT INTO resultats (controle, obtenu, ok)
SELECT 'NR s-tel : numéro public saisi par la Société enregistré tel quel, numéro du compte inchangé',
       a.obtenu || ' | téléphone société=' || coalesce(co.phone, 'NULL') || ' | téléphone compte=' || coalesce(p.phone, 'NULL'),
       a.obtenu = 'accepté' AND co.phone = '+243 81 000 0039' AND p.phone = '0000000039'
FROM appels a
JOIN public.profiles p ON p.id = '00000000-0039-4000-8000-0000000000c2'
LEFT JOIN public.companies co ON co.created_by = p.id
WHERE a.cas = 's-tel';

-- ── NR : verrouillage du type de compte et droits de la fonction ────────────────────────────────
INSERT INTO resultats (controle, obtenu, ok)
SELECT 'NR x-intention : compte inscrit « société » refusé comme revendeur (AUTH-4.38), même avec un type valide',
       a.obtenu, a.obtenu LIKE 'Action interdite : le type de compte demandé%' AND r.id IS NULL
FROM appels a LEFT JOIN public.resellers r ON r.id = '00000000-0039-4000-8000-0000000000d1'
WHERE a.cas = 'x-intention';

INSERT INTO resultats (controle, obtenu, ok)
SELECT 'NR droits : anon sans EXECUTE, authenticated avec EXECUTE, SECURITY DEFINER, search_path figé',
       'anon=' || has_function_privilege('anon', f.oid, 'EXECUTE') || ' | authenticated=' || has_function_privilege('authenticated', f.oid, 'EXECUTE')
         || ' | definer=' || f.prosecdef || ' | config=' || coalesce(array_to_string(f.proconfig, ','), 'NULL'),
       NOT has_function_privilege('anon', f.oid, 'EXECUTE') AND has_function_privilege('authenticated', f.oid, 'EXECUTE')
         AND f.prosecdef AND f.proconfig = ARRAY['search_path=public, pg_temp']
FROM pg_proc f
WHERE f.oid = 'public.complete_user_onboarding(varchar, uuid, uuid, varchar, varchar, text, text, varchar, varchar, varchar, text)'::regprocedure;

SELECT CASE WHEN ok THEN 'OK    ' ELSE 'ECHEC ' END || controle || '  →  ' || obtenu AS ligne FROM resultats ORDER BY n;
SELECT 'BILAN : ' || count(*) FILTER (WHERE ok) || '/' || count(*) AS bilan FROM resultats;
ROLLBACK;
