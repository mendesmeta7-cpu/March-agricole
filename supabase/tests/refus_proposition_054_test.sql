-- ============================================================================
-- 054 (refus d'une proposition par le revendeur, propositions successives) — BASE LOCALE SEULEMENT
-- ============================================================================
-- À exécuter sur une base locale jetable reconstruite depuis les migrations du dépôt (banc du kit
-- D:\radiza-kits-supabase, base « depot »), APRÈS la 054 de supabase/pending/. JAMAIS sur Supabase :
-- lignes d'essai (identifiants 00000000-0540-…), tout est annulé par le ROLLBACK.
-- Couvre : droits et appartenance, statuts, version vue, motif, double appel, notification des bonnes
-- personnes, journal d'audit ; propositions successives (une ligne chacune, refus précédents intacts, une
-- seule en cours, commande de la bonne proposition) ; retrait et demande déclinée ; lectures et écritures
-- interdites (autre société, autre revendeur, administration, visiteur) ; ancien client refusé.
-- Sortie : une ligne « OK » ou « ECHEC » par contrôle, puis « BILAN : n/N ».
-- ============================================================================
BEGIN;
SET LOCAL session_replication_role = replica;
INSERT INTO public.profiles (id, role, full_name, onboarding_status) VALUES
  ('00000000-0540-4000-8000-0000000000a1', 'company',  'Essai 054 A, créateur', 'completed'),
  ('00000000-0540-4000-8000-0000000000a2', 'company',  'Essai 054 A, second membre', 'completed'),
  ('00000000-0540-4000-8000-0000000000b1', 'company',  'Essai 054 B', 'completed'),
  ('00000000-0540-4000-8000-0000000000c1', 'reseller', 'Essai 054 revendeur R1', 'completed'),
  ('00000000-0540-4000-8000-0000000000d1', 'reseller', 'Essai 054 revendeur R2', 'completed'),
  ('00000000-0540-4000-8000-0000000000e1', 'admin',    'Essai 054 administration', 'completed');
INSERT INTO public.resellers (id, business_name, country_id, province_id, reseller_type)
SELECT x.id::uuid, x.nom, p.country_id, p.id, 'retailer'
FROM public.provinces p,
     (VALUES ('00000000-0540-4000-8000-0000000000c1', 'Revendeur 054 R1'),
             ('00000000-0540-4000-8000-0000000000d1', 'Revendeur 054 R2')) AS x(id, nom)
WHERE p.code = 'KIN';
INSERT INTO public.companies (id, name, slug, country_id, province_id, created_by, is_active)
SELECT x.id::uuid, x.nom, x.nom, p.country_id, p.id, x.auteur::uuid, TRUE
FROM public.provinces p,
     (VALUES ('00000000-0540-4000-9000-0000000000a1', 'essai-054-a', '00000000-0540-4000-8000-0000000000a1'),
             ('00000000-0540-4000-9000-0000000000b1', 'essai-054-b', '00000000-0540-4000-8000-0000000000b1')) AS x(id, nom, auteur)
WHERE p.code = 'KIN';
INSERT INTO public.company_members (company_id, user_id, role) VALUES
  ('00000000-0540-4000-9000-0000000000a1', '00000000-0540-4000-8000-0000000000a1', 'owner'),
  ('00000000-0540-4000-9000-0000000000a1', '00000000-0540-4000-8000-0000000000a2', 'member'),
  ('00000000-0540-4000-9000-0000000000b1', '00000000-0540-4000-8000-0000000000b1', 'owner');
INSERT INTO public.products (id, name, category, is_global, is_active) VALUES
  ('00000000-0540-4000-b000-000000000001', 'Produit 054', 'essai', TRUE, TRUE);
INSERT INTO public.company_products (id, company_id, product_id, is_active) VALUES
  ('00000000-0540-4000-b000-0000000000a1', '00000000-0540-4000-9000-0000000000a1', '00000000-0540-4000-b000-000000000001', TRUE),
  ('00000000-0540-4000-b000-0000000000b1', '00000000-0540-4000-9000-0000000000b1', '00000000-0540-4000-b000-000000000001', TRUE);
INSERT INTO public.productions (id, company_id, product_id, company_product_id, title, location_name, main_image_url,
                                period_start, expected_quantity, unit, status, is_public) VALUES
  ('00000000-0540-4000-c000-0000000000a1', '00000000-0540-4000-9000-0000000000a1', '00000000-0540-4000-b000-000000000001',
   '00000000-0540-4000-b000-0000000000a1', 'Production A', 'essai', 'essai', '2026-01-01', 1000, 'tonne', 'growing', TRUE),
  ('00000000-0540-4000-c000-0000000000b1', '00000000-0540-4000-9000-0000000000b1', '00000000-0540-4000-b000-000000000001',
   '00000000-0540-4000-b000-0000000000b1', 'Production B', 'essai', 'essai', '2026-01-01', 1000, 'tonne', 'growing', TRUE);
-- Toutes les demandes sont de R1. 01 : propositions de A et de B, puis propositions successives de A.
-- 02 : A a décliné sans proposer. 03 : proposition de A déjà commandée. 04 : demande annulée, proposition
-- de A restée sans réponse. 05 : refus sans motif. 06 : A retire sa proposition. 07 : A refusée, B commandée.
INSERT INTO public.demands (id, reseller_id, demand_type, product_id, quantity, unit, country_id, province_id, status)
SELECT ('00000000-0540-4000-d000-0000000000' || x.fin)::uuid, '00000000-0540-4000-8000-0000000000c1', 'general',
       '00000000-0540-4000-b000-000000000001', 10, 'tonne', p.country_id, p.id, x.statut
FROM public.provinces p,
     (VALUES ('01', 'active'), ('02', 'active'), ('03', 'active'), ('04', 'cancelled'), ('05', 'active'),
             ('06', 'active'), ('07', 'active')) AS x(fin, statut)
WHERE p.code = 'KIN';
INSERT INTO public.demand_responses (id, demand_id, company_id, production_id, status, proposed_quantity, unit, unit_price, currency, created_at, updated_at)
SELECT ('00000000-0540-4000-e000-0000000000' || x.fin)::uuid, ('00000000-0540-4000-d000-0000000000' || x.demande)::uuid,
       ('00000000-0540-4000-9000-0000000000' || x.societe)::uuid,
       CASE WHEN x.statut <> 'refused' THEN ('00000000-0540-4000-c000-0000000000' || x.societe)::uuid END, x.statut,
       CASE WHEN x.statut <> 'refused' THEN 8 END, 'tonne', CASE WHEN x.statut <> 'refused' THEN 120 END, 'USD',
       now() - interval '3 days', now() - interval '3 days'
FROM (VALUES ('a1', '01', 'a1', 'proposed'), ('b1', '01', 'b1', 'proposed'), ('a2', '02', 'a1', 'refused'),
             ('a3', '03', 'a1', 'ordered'), ('a4', '04', 'a1', 'proposed'), ('a5', '05', 'a1', 'proposed'),
             ('a6', '06', 'a1', 'proposed'), ('a7', '07', 'a1', 'proposed'), ('b7', '07', 'b1', 'proposed')) AS x(fin, demande, societe, statut);
SET LOCAL session_replication_role = origin;

CREATE TEMP TABLE resultats (n serial, controle text, obtenu text, ok boolean);

-- Exécute une requête comme un compte connecté (ou un visiteur si p_user est NULL), sous RLS.
CREATE FUNCTION pg_temp.essai(p_user uuid, p_sql text) RETURNS text LANGUAGE plpgsql AS $$
DECLARE
    v_res text;
    v_role text := CASE WHEN p_user IS NULL THEN 'anon' ELSE 'authenticated' END;
BEGIN
    BEGIN
        PERFORM set_config('request.jwt.claims', json_build_object('sub', p_user, 'role', v_role)::text, true);
        EXECUTE 'SET LOCAL ROLE ' || v_role;
        EXECUTE p_sql INTO v_res;
        v_res := coalesce(v_res, '∅');
    EXCEPTION WHEN OTHERS THEN
        v_res := 'ERREUR ' || SQLSTATE || ' : ' || SQLERRM;
    END;
    EXECUTE 'RESET ROLE';
    PERFORM set_config('request.jwt.claims', '', true);
    RETURN v_res;
END $$;
-- Identifiants : u = compte, s = société, prod = production, d = demande, p = proposition.
CREATE FUNCTION pg_temp.u(fin text) RETURNS uuid LANGUAGE sql AS $$ SELECT ('00000000-0540-4000-8000-0000000000' || fin)::uuid $$;
CREATE FUNCTION pg_temp.s(fin text) RETURNS uuid LANGUAGE sql AS $$ SELECT ('00000000-0540-4000-9000-0000000000' || fin)::uuid $$;
CREATE FUNCTION pg_temp.prod(fin text) RETURNS uuid LANGUAGE sql AS $$ SELECT ('00000000-0540-4000-c000-0000000000' || fin)::uuid $$;
CREATE FUNCTION pg_temp.d(fin text) RETURNS uuid LANGUAGE sql AS $$ SELECT ('00000000-0540-4000-d000-0000000000' || fin)::uuid $$;
CREATE FUNCTION pg_temp.p(fin text) RETURNS uuid LANGUAGE sql AS $$ SELECT ('00000000-0540-4000-e000-0000000000' || fin)::uuid $$;

CREATE FUNCTION pg_temp.refuser(p_user text, p_proposition uuid, p_motif text, p_version timestamptz DEFAULT NULL) RETURNS text LANGUAGE sql AS $$
    SELECT pg_temp.essai(pg_temp.u(p_user), format('SELECT public.refuse_demand_response(%L::uuid, %L, %L::timestamptz)', p_proposition, p_motif, p_version))
$$;
-- Proposition envoyée par un client : ses dates (2020 et 2099) doivent être ignorées.
CREATE FUNCTION pg_temp.proposer(p_user text, p_fin text, p_demande text, p_societe text, p_prix numeric, p_statut text DEFAULT 'proposed') RETURNS text LANGUAGE sql AS $$
    SELECT pg_temp.essai(pg_temp.u(p_user), format(
        'INSERT INTO public.demand_responses (id, demand_id, company_id, production_id, proposed_quantity, unit, unit_price, currency, status, created_at, updated_at)
         VALUES (%L, %L, %L, %L, 8, ''tonne'', %s, ''USD'', %L, ''2020-01-01'', ''2099-01-01'') RETURNING status',
        pg_temp.p(p_fin), pg_temp.d(p_demande), pg_temp.s(p_societe), pg_temp.prod(p_societe), p_prix, p_statut))
$$;
CREATE FUNCTION pg_temp.modifier(p_user text, p_fin text, p_valeurs text) RETURNS text LANGUAGE sql AS $$
    SELECT pg_temp.essai(pg_temp.u(p_user), format('UPDATE public.demand_responses SET %s WHERE id = %L RETURNING status', p_valeurs, pg_temp.p(p_fin)))
$$;
CREATE FUNCTION pg_temp.commander(p_user text, p_fin text) RETURNS text LANGUAGE sql AS $$
    SELECT pg_temp.essai(pg_temp.u(p_user), format(
        'SELECT order_number::text FROM public.create_order_from_demand_response(%L, %L, 1, (SELECT id FROM public.provinces WHERE code = ''KIN''))', pg_temp.u(p_user), pg_temp.p(p_fin)))
$$;
-- Lectures faites dans des fonctions VOLATILES : elles voient ce que l'appel précédent de la même requête a
-- écrit (une sous-requête ordinaire lirait l'état d'avant l'appel et ne prouverait rien).
CREATE FUNCTION pg_temp.etat(p_fin text) RETURNS text LANGUAGE sql AS $$
    SELECT coalesce((SELECT status || ' ; ' || (reseller_refused_at IS NOT NULL) || ' ; ' || coalesce(reseller_refusal_reason, '∅')
                     FROM public.demand_responses WHERE id = pg_temp.p(p_fin)), 'aucune ligne')
$$;
-- Toute la ligne, dates comprises : prouve qu'un refus n'a pas changé d'un caractère.
CREATE FUNCTION pg_temp.photo(p_fin text) RETURNS text LANGUAGE sql AS $$
    SELECT to_jsonb(r)::text FROM public.demand_responses r WHERE id = pg_temp.p(p_fin)
$$;
CREATE FUNCTION pg_temp.reponses(p_demande text, p_societe text) RETURNS text LANGUAGE sql AS $$
    SELECT coalesce(string_agg(status || ' ' || coalesce(unit_price::text, 'sans prix') || ' ' || coalesce(reseller_refusal_reason, '∅'), ' / ' ORDER BY id), 'aucune')
    FROM public.demand_responses WHERE demand_id = pg_temp.d(p_demande) AND company_id = pg_temp.s(p_societe)
$$;
CREATE FUNCTION pg_temp.notifications_refus(p_demande text) RETURNS bigint LANGUAGE sql AS $$
    SELECT count(*) FROM public.notifications WHERE type = 'DEMANDE_REFUSEE' AND related_entity_id = pg_temp.d(p_demande)
$$;
CREATE FUNCTION pg_temp.texte_refus(p_demande text) RETURNS text LANGUAGE sql AS $$
    SELECT message FROM public.notifications WHERE type = 'DEMANDE_REFUSEE' AND related_entity_id = pg_temp.d(p_demande) LIMIT 1
$$;
CREATE FUNCTION pg_temp.journal(p_fin text) RETURNS bigint LANGUAGE sql AS $$
    SELECT count(*) FROM public.audit_logs WHERE entity_id = pg_temp.p(p_fin)
$$;
CREATE FUNCTION pg_temp.commandes(p_fin text) RETURNS bigint LANGUAGE sql AS $$
    SELECT count(*) FROM public.orders WHERE demand_response_id = pg_temp.p(p_fin)
$$;
-- Date d'envoi vue par rapport à maintenant, et production liée.
CREATE FUNCTION pg_temp.envoi(p_fin text) RETURNS text LANGUAGE sql AS $$
    SELECT CASE created_at WHEN now() THEN 'maintenant' WHEN now() - interval '3 days' THEN 'il y a 3 jours' ELSE created_at::text END
           || ' ; ' || CASE WHEN production_id IS NULL THEN 'sans production' ELSE 'production liée' END
    FROM public.demand_responses WHERE id = pg_temp.p(p_fin)
$$;
CREATE FUNCTION pg_temp.propositions_recues(p_fin text) RETURNS text LANGUAGE sql AS $$
    SELECT coalesce(string_agg(n.user_id::text, ','), 'aucune')
    FROM public.notifications n WHERE n.type = 'DEMANDE_REPONSE' AND n.related_entity_id = pg_temp.p(p_fin)
$$;

-- ── Droits ────────────────────────────────────────────────────────────────────────────────────
INSERT INTO resultats (controle, obtenu, ok)
SELECT 'R054-01 Fonction : SECURITY DEFINER, search_path vide, anon refusé, authenticated admis',
       p.prosecdef || ' ; ' || coalesce(array_to_string(p.proconfig, ','), '∅') || ' ; anon '
       || has_function_privilege('anon', p.oid, 'EXECUTE') || ' ; authenticated ' || has_function_privilege('authenticated', p.oid, 'EXECUTE'),
       p.prosecdef AND p.proconfig = ARRAY['search_path=""'] AND NOT has_function_privilege('anon', p.oid, 'EXECUTE')
       AND has_function_privilege('authenticated', p.oid, 'EXECUTE')
FROM pg_proc p WHERE p.oid = 'public.refuse_demand_response(uuid, text, timestamptz)'::regprocedure;
INSERT INTO resultats (controle, obtenu, ok)
SELECT 'R054-02 Politiques RLS de demand_responses : celles d''avant la 054 (lecture, ajout, modification)',
       string_agg(policyname || ' ' || cmd, ', ' ORDER BY policyname),
       count(*) = 3 AND bool_and(policyname IN ('demand_responses_select_policy', 'demand_responses_insert_policy', 'demand_responses_update_policy'))
FROM pg_policies WHERE schemaname = 'public' AND tablename = 'demand_responses';
INSERT INTO resultats (controle, obtenu, ok)
SELECT 'R054-03 Refus demandé par la société : refusé, rien n''est écrit', r || ' | ' || pg_temp.etat('a1'),
       r LIKE 'ERREUR 42501%' AND pg_temp.etat('a1') = 'proposed ; false ; ∅'
FROM (SELECT pg_temp.refuser('a1', pg_temp.p('a1'), NULL) AS r) s;
INSERT INTO resultats (controle, obtenu, ok)
SELECT 'R054-04 Autre revendeur : même message qu''une proposition inexistante, rien n''est écrit',
       r1 || ' | ' || r2 || ' | ' || pg_temp.etat('a1'),
       r1 = 'ERREUR P0001 : Proposition introuvable.' AND r1 = r2 AND pg_temp.etat('a1') = 'proposed ; false ; ∅'
FROM (SELECT pg_temp.refuser('d1', pg_temp.p('a1'), NULL) AS r1, pg_temp.refuser('d1', gen_random_uuid(), NULL) AS r2) s;
INSERT INTO resultats (controle, obtenu, ok)
SELECT 'R054-05 Revendeur : ni modification ni ajout direct dans la table (garde, puis RLS inchangée)', r1 || ' | ' || r2 || ' | ' || r3 || ' | ' || pg_temp.etat('a1'),
       r1 = '∅' AND r2 LIKE '%doit appartenir à votre exploitation.' AND r3 LIKE 'ERREUR 42501%'
       AND pg_temp.etat('f1') = 'aucune ligne' AND pg_temp.etat('a1') = 'proposed ; false ; ∅'
FROM (SELECT pg_temp.modifier('c1', 'a1', 'unit_price = 1') AS r1, pg_temp.proposer('c1', 'f1', '05', 'a1', 1) AS r2,
             pg_temp.proposer('c1', 'f1', '05', 'b1', 1, 'refused') AS r3) s;
INSERT INTO resultats (controle, obtenu, ok)
SELECT 'R054-06 Visiteur : ni refus, ni ajout, ni lecture', r1 || ' | ' || r2 || ' | ' || r3,
       r1 LIKE 'ERREUR 42501%' AND r2 LIKE 'ERREUR 42501%' AND r3 IN ('0', '∅')
FROM (SELECT pg_temp.essai(NULL, format('SELECT public.refuse_demand_response(%L::uuid)', pg_temp.p('a1'))) AS r1,
             pg_temp.essai(NULL, format('INSERT INTO public.demand_responses (demand_id, company_id, status) VALUES (%L, %L, ''refused'') RETURNING status', pg_temp.d('05'), pg_temp.s('b1'))) AS r2,
             pg_temp.essai(NULL, 'SELECT count(*)::text FROM public.demand_responses WHERE id::text LIKE ''00000000-0540-%''') AS r3) s;
INSERT INTO resultats (controle, obtenu, ok)
SELECT 'R054-07 Motif de plus de 500 caractères : refusé', r, r LIKE '%ne peut pas dépasser 500 caractères.'
FROM (SELECT pg_temp.refuser('c1', pg_temp.p('a1'), repeat('a', 501)) AS r) s;

-- ── Ce qui ne peut pas être refusé ──────────────────────────────────────────────────────────────
INSERT INTO resultats (controle, obtenu, ok)
SELECT 'R054-08 Proposition déjà commandée : refus impossible', r || ' | ' || pg_temp.etat('a3'),
       r LIKE '%déjà été acceptée : une commande a été créée.' AND pg_temp.etat('a3') = 'ordered ; false ; ∅'
FROM (SELECT pg_temp.refuser('c1', pg_temp.p('a3'), NULL) AS r) s;
INSERT INTO resultats (controle, obtenu, ok)
SELECT 'R054-09 Demande déclinée par la société : sa réponse n''est pas modifiée', r || ' | ' || pg_temp.etat('a2'),
       r LIKE '%n''attend plus de réponse.' AND pg_temp.etat('a2') = 'refused ; false ; ∅'
FROM (SELECT pg_temp.refuser('c1', pg_temp.p('a2'), NULL) AS r) s;
INSERT INTO resultats (controle, obtenu, ok)
SELECT 'R054-10 Proposition modifiée depuis l''affichage : rien n''est écrit', r || ' | ' || pg_temp.etat('a1'),
       r LIKE '%La société vient de modifier cette proposition. Vérifiez ses nouvelles conditions avant de la refuser.'
       AND pg_temp.etat('a1') = 'proposed ; false ; ∅'
FROM (SELECT pg_temp.refuser('c1', pg_temp.p('a1'), 'Trop cher', now() - interval '4 days') AS r) s;

-- ── Refus par l'auteur de la demande ────────────────────────────────────────────────────────────
INSERT INTO resultats (controle, obtenu, ok)
SELECT 'R054-11 Auteur, version affichée : proposition refusée, motif sans espaces autour', r || ' | ' || pg_temp.etat('a1'),
       r = 'Proposition refusée. La société en est informée.' AND pg_temp.etat('a1') = 'cancelled ; true ; Prix trop élevé'
FROM (SELECT pg_temp.refuser('c1', pg_temp.p('a1'), '  Prix trop élevé ', (SELECT updated_at FROM public.demand_responses WHERE id = pg_temp.p('a1'))) AS r) s;
INSERT INTO resultats (controle, obtenu, ok)
SELECT 'R054-12 Conditions refusées, proposition de l''autre société et demande : inchangées',
       r.proposed_quantity || ' ; ' || r.unit_price || ' ; ' || b.status || ' ; ' || d.status,
       r.proposed_quantity = 8 AND r.unit_price = 120 AND b.status = 'proposed' AND d.status = 'active'
FROM public.demand_responses r, public.demand_responses b, public.demands d
WHERE r.id = pg_temp.p('a1') AND b.id = pg_temp.p('b1') AND d.id = pg_temp.d('01');
INSERT INTO resultats (controle, obtenu, ok)
SELECT 'R054-13 Société prévenue : créateur et second membre, une fois chacun, personne d''autre',
       string_agg(p.full_name, ', ' ORDER BY p.full_name), count(*) = 2 AND count(DISTINCT n.user_id) = 2
       AND bool_and(n.user_id IN (pg_temp.u('a1'), pg_temp.u('a2')))
FROM public.notifications n JOIN public.profiles p ON p.id = n.user_id
WHERE n.type = 'DEMANDE_REFUSEE' AND n.related_entity_id = pg_temp.d('01');
INSERT INTO resultats (controle, obtenu, ok)
SELECT 'R054-14 Notification : titre, invitation à proposer de nouveau, motif, adresse de la demande, aucun montant',
       n.title || ' | ' || n.message || ' | ' || n.action_url,
       n.title = 'Proposition refusée par le revendeur'
       AND n.message = 'Le revendeur a refusé votre proposition pour « Produit 054 ». Vous pouvez lui envoyer une nouvelle proposition. Motif : Prix trop élevé'
       AND n.action_url = '/dashboard/company/demands/' || pg_temp.d('01') AND n.related_entity_type = 'demand' AND n.read_at IS NULL
FROM public.notifications n
WHERE n.type = 'DEMANDE_REFUSEE' AND n.user_id = pg_temp.u('a1') AND n.related_entity_id = pg_temp.d('01');
INSERT INTO resultats (controle, obtenu, ok)
SELECT 'R054-15 Journal d''audit : auteur, conditions refusées, sans copie du motif', a.details::text,
       a.actor_id = pg_temp.u('c1') AND (a.details ->> 'unit_price')::numeric = 120
       AND (a.details ->> 'proposed_quantity')::numeric = 8 AND a.details::text NOT LIKE '%Prix trop élevé%'
FROM public.audit_logs a
WHERE a.action = 'DEMAND_RESPONSE_REFUSED_BY_RESELLER' AND a.entity_id = pg_temp.p('a1');
INSERT INTO resultats (controle, obtenu, ok)
SELECT 'R054-16 Second appel (même avec l''ancienne version) : même message, rien d''autre ne change',
       r || ' | ' || pg_temp.etat('a1') || ' | ' || pg_temp.notifications_refus('01') || ' | ' || pg_temp.journal('a1'),
       r = 'Proposition refusée. La société en est informée.' AND pg_temp.etat('a1') = 'cancelled ; true ; Prix trop élevé'
       AND pg_temp.notifications_refus('01') = 2 AND pg_temp.journal('a1') = 1
FROM (SELECT pg_temp.refuser('c1', pg_temp.p('a1'), 'Autre motif', now() - interval '3 days') AS r) s;
INSERT INTO resultats (controle, obtenu, ok)
SELECT 'R054-17 Refus sans motif : accepté, texte sans « Motif »', r || ' | ' || pg_temp.etat('a5') || ' | ' || coalesce(pg_temp.texte_refus('05'), '∅'),
       r = 'Proposition refusée. La société en est informée.' AND pg_temp.etat('a5') = 'cancelled ; true ; ∅'
       AND pg_temp.texte_refus('05') = 'Le revendeur a refusé votre proposition pour « Produit 054 ». Vous pouvez lui envoyer une nouvelle proposition.'
FROM (SELECT pg_temp.refuser('c1', pg_temp.p('a5'), '   ') AS r) s;
INSERT INTO resultats (controle, obtenu, ok)
SELECT 'R054-18 Proposition en attente d''une demande annulée : refusable (comme elle est commandable), sans invitation à proposer',
       r || ' | ' || pg_temp.etat('a4') || ' | ' || coalesce(pg_temp.texte_refus('04'), '∅'),
       r = 'Proposition refusée. La société en est informée.' AND pg_temp.etat('a4') = 'cancelled ; true ; Trop tard'
       AND pg_temp.texte_refus('04') = 'Le revendeur a refusé votre proposition pour « Produit 054 ». Motif : Trop tard'
FROM (SELECT pg_temp.refuser('c1', pg_temp.p('a4'), 'Trop tard') AS r) s;

-- ── Un refus enregistré est figé ────────────────────────────────────────────────────────────────
CREATE TEMP TABLE photos AS SELECT 'a1'::text AS fin, pg_temp.photo('a1') AS avant;
INSERT INTO resultats (controle, obtenu, ok)
SELECT 'R054-19 Commander depuis une proposition refusée : impossible, aucune commande', r || ' | ' || pg_temp.commandes('a1'),
       r LIKE '%n''est plus disponible pour commande%' AND pg_temp.commandes('a1') = 0
FROM (SELECT pg_temp.commander('c1', 'a1') AS r) s;
INSERT INTO resultats (controle, obtenu, ok)
SELECT 'R054-20 Société : une proposition refusée ne peut être ni relancée ni nettoyée', r1 || ' | ' || r2 || ' | ' || r3,
       r1 LIKE '%a été refusée par le revendeur et ne peut plus être modifiée.' AND r2 = r1 AND r3 = r1
       AND pg_temp.photo('a1') = (SELECT avant FROM photos WHERE fin = 'a1')
FROM (SELECT pg_temp.modifier('a1', 'a1', 'status = ''proposed'', unit_price = 90, reseller_refused_at = NULL, reseller_refusal_reason = NULL') AS r1,
             pg_temp.modifier('a1', 'a1', 'status = ''refused''') AS r2,
             pg_temp.modifier('a2', 'a1', 'unit_price = 1') AS r3) s;
INSERT INTO resultats (controle, obtenu, ok)
SELECT 'R054-21 Administration par l''application : même refus, rien n''est écrit', r,
       r LIKE '%a été refusée par le revendeur et ne peut plus être modifiée.' AND pg_temp.photo('a1') = (SELECT avant FROM photos WHERE fin = 'a1')
FROM (SELECT pg_temp.modifier('e1', 'a1', 'reseller_refusal_reason = ''Autre motif''') AS r) s;
INSERT INTO resultats (controle, obtenu, ok)
SELECT 'R054-22 Effacer une proposition : interdit à la société, au revendeur et à l''administration', r1 || ' | ' || r2 || ' | ' || r3,
       r1 LIKE 'ERREUR 42501%' AND r2 LIKE 'ERREUR 42501%' AND r3 LIKE 'ERREUR 42501%' AND pg_temp.photo('a1') = (SELECT avant FROM photos WHERE fin = 'a1')
FROM (SELECT pg_temp.essai(pg_temp.u('a1'), format('DELETE FROM public.demand_responses WHERE id = %L RETURNING status', pg_temp.p('a1'))) AS r1,
             pg_temp.essai(pg_temp.u('c1'), format('DELETE FROM public.demand_responses WHERE id = %L RETURNING status', pg_temp.p('a1'))) AS r2,
             pg_temp.essai(pg_temp.u('e1'), format('DELETE FROM public.demand_responses WHERE id = %L RETURNING status', pg_temp.p('a1'))) AS r3) s;
INSERT INTO resultats (controle, obtenu, ok)
SELECT 'R054-23 Effacer la demande (donc son historique) : impossible pour le revendeur et la société', r1 || ' | ' || r2 || ' | ' || pg_temp.etat('a1'),
       (r1 = '∅' OR r1 LIKE 'ERREUR 42501%') AND (r2 = '∅' OR r2 LIKE 'ERREUR 42501%') AND pg_temp.photo('a1') = (SELECT avant FROM photos WHERE fin = 'a1')
FROM (SELECT pg_temp.essai(pg_temp.u('c1'), format('DELETE FROM public.demands WHERE id = %L RETURNING status', pg_temp.d('01'))) AS r1,
             pg_temp.essai(pg_temp.u('a1'), format('DELETE FROM public.demands WHERE id = %L RETURNING status', pg_temp.d('01'))) AS r2) s;
INSERT INTO resultats (controle, obtenu, ok)
SELECT 'R054-24 Société : ni date ni motif de refus, ni statut « cancelled » écrits par elle', r1 || ' | ' || r2 || ' | ' || r3 || ' | ' || pg_temp.etat('b1'),
       r1 LIKE '%Le refus d''une proposition appartient au revendeur.' AND r2 LIKE '%Statut de proposition non autorisé : cancelled'
       AND r3 LIKE '%Statut de proposition non autorisé : cancelled' AND pg_temp.etat('b1') = 'proposed ; false ; ∅'
FROM (SELECT pg_temp.modifier('b1', 'b1', 'reseller_refused_at = now()') AS r1, pg_temp.modifier('b1', 'b1', 'status = ''cancelled''') AS r2,
             pg_temp.proposer('a1', 'f2', '01', 'a1', 50, 'cancelled') AS r3) s;

-- ── Propositions successives ────────────────────────────────────────────────────────────────────
INSERT INTO resultats (controle, obtenu, ok)
SELECT 'R054-25 Proposition n° 2 après un refus : une autre ligne, avec son statut', r || ' | ' || pg_temp.reponses('01', 'a1'),
       r = 'proposed' AND pg_temp.reponses('01', 'a1') = 'cancelled 120.00 Prix trop élevé / proposed 100.00 ∅'
FROM (SELECT pg_temp.proposer('a1', 'a8', '01', 'a1', 100) AS r) s;
INSERT INTO resultats (controle, obtenu, ok)
SELECT 'R054-26 Dates de la proposition n° 2 : celles du serveur, pas celles envoyées par le client', created_at || ' | ' || updated_at,
       created_at = now() AND updated_at = now()
FROM public.demand_responses WHERE id = pg_temp.p('a8');
INSERT INTO resultats (controle, obtenu, ok)
SELECT 'R054-27 Le premier refus n''a pas changé (ligne entière, dates comprises)', pg_temp.etat('a1'),
       pg_temp.photo('a1') = (SELECT avant FROM photos WHERE fin = 'a1');
INSERT INTO resultats (controle, obtenu, ok)
SELECT 'R054-28 Une seule proposition en attente à la fois : le second envoi est refusé', r || ' | ' || pg_temp.reponses('01', 'a1'),
       r LIKE 'ERREUR 23505%uq_demand_responses_current%' AND pg_temp.etat('f3') = 'aucune ligne'
FROM (SELECT pg_temp.proposer('a2', 'f3', '01', 'a1', 95) AS r) s;
INSERT INTO resultats (controle, obtenu, ok)
SELECT 'R054-29 Revendeur prévenu de la proposition n° 2, une seule fois', r1 || ' | ' || r2 || ' | ' || pg_temp.propositions_recues('a8'),
       r1 = '' AND r2 = '' AND pg_temp.propositions_recues('a8') = pg_temp.u('c1')::text
FROM (SELECT pg_temp.essai(pg_temp.u('a1'), format('SELECT public.notify_reseller_of_demand_response(%L)::text', pg_temp.p('a8'))) AS r1,
             pg_temp.essai(pg_temp.u('a2'), format('SELECT public.notify_reseller_of_demand_response(%L)::text', pg_temp.p('a8'))) AS r2) s;
INSERT INTO resultats (controle, obtenu, ok)
SELECT 'R054-30 Proposition en attente : modifiable par la société, date d''envoi conservée (045 inchangée)',
       r1 || ' | ' || r2 || ' | ' || pg_temp.reponses('01', 'a1') || ' | ' || pg_temp.envoi('a8') || ' | ' || pg_temp.envoi('b1'),
       r1 = 'proposed' AND r2 = 'proposed' AND pg_temp.reponses('01', 'a1') = 'cancelled 120.00 Prix trop élevé / proposed 98.00 ∅'
       AND pg_temp.envoi('a8') = 'maintenant ; production liée' AND pg_temp.envoi('b1') = 'il y a 3 jours ; production liée'
FROM (SELECT pg_temp.modifier('a2', 'a8', 'unit_price = 98, created_at = ''2020-01-01''') AS r1,
             pg_temp.modifier('b1', 'b1', 'unit_price = 118, created_at = ''2020-01-01''') AS r2) s;
INSERT INTO resultats (controle, obtenu, ok)
SELECT 'R054-31 Refus de la proposition n° 2 : son propre motif, sa propre notification, la n° 1 intacte',
       r || ' | ' || pg_temp.reponses('01', 'a1') || ' | ' || pg_temp.notifications_refus('01'),
       r = 'Proposition refusée. La société en est informée.' AND pg_temp.notifications_refus('01') = 4
       AND pg_temp.reponses('01', 'a1') = 'cancelled 120.00 Prix trop élevé / cancelled 98.00 Livraison trop tardive'
       AND pg_temp.photo('a1') = (SELECT avant FROM photos WHERE fin = 'a1') AND pg_temp.journal('a8') = 1
FROM (SELECT pg_temp.refuser('c1', pg_temp.p('a8'), 'Livraison trop tardive') AS r) s;
INSERT INTO photos SELECT 'a8', pg_temp.photo('a8');
INSERT INTO resultats (controle, obtenu, ok)
SELECT 'R054-32 Proposition n° 3 : possible elle aussi', r || ' | ' || pg_temp.reponses('01', 'a1'),
       r = 'proposed' AND pg_temp.reponses('01', 'a1') = 'cancelled 120.00 Prix trop élevé / cancelled 98.00 Livraison trop tardive / proposed 90.00 ∅'
FROM (SELECT pg_temp.proposer('a2', 'a9', '01', 'a1', 90) AS r) s;
INSERT INTO resultats (controle, obtenu, ok)
SELECT 'R054-33 Commande : impossible sur une ancienne proposition, possible sur la proposition en attente',
       r1 || ' | ' || r2 || ' | ' || pg_temp.commandes('a1') || pg_temp.commandes('a8') || pg_temp.commandes('a9') || ' | ' || pg_temp.reponses('01', 'a1'),
       r1 LIKE '%n''est plus disponible pour commande%' AND r2 LIKE 'CMD-DEM-%'
       AND pg_temp.commandes('a1') = 0 AND pg_temp.commandes('a8') = 0 AND pg_temp.commandes('a9') = 1
       AND pg_temp.reponses('01', 'a1') = 'cancelled 120.00 Prix trop élevé / cancelled 98.00 Livraison trop tardive / ordered 90.00 ∅'
FROM (SELECT pg_temp.commander('c1', 'a8') AS r1, pg_temp.commander('c1', 'a9') AS r2) s;
INSERT INTO resultats (controle, obtenu, ok)
SELECT 'R054-34 Après la commande : l''historique des deux refus est intact', pg_temp.etat('a1') || ' | ' || pg_temp.etat('a8'),
       NOT EXISTS (SELECT 1 FROM photos f WHERE f.avant IS DISTINCT FROM pg_temp.photo(f.fin));
INSERT INTO resultats (controle, obtenu, ok)
SELECT 'R054-35 Demande convertie : plus de nouvelle proposition, et la proposition commandée est figée', r1 || ' | ' || r2 || ' | ' || r3,
       r1 LIKE 'ERREUR%' AND pg_temp.etat('f4') = 'aucune ligne' AND r2 LIKE '%Cette demande n''est plus ouverte aux propositions.'
       AND r3 LIKE '%déjà été convertie en commande et ne peut plus être modifiée.'
FROM (SELECT pg_temp.proposer('a1', 'f4', '01', 'a1', 80) AS r1, pg_temp.proposer('a1', 'f5', '04', 'a1', 80) AS r2,
             pg_temp.modifier('a1', 'a9', 'unit_price = 1') AS r3) s;

-- ── Cloisonnement ───────────────────────────────────────────────────────────────────────────────
INSERT INTO resultats (controle, obtenu, ok)
SELECT 'R054-36 Historique lu par la société qui a proposé (tout membre), l''auteur de la demande et l''administration ; ni l''autre société, ni un autre revendeur',
       a || ' | ' || r1 || ' | ' || adm || ' | ' || b || ' | ' || r2,
       a = 'Prix trop élevé, Livraison trop tardive' AND r1 = a AND adm = a AND b = '∅' AND r2 = '∅'
FROM (SELECT pg_temp.essai(pg_temp.u('a2'), q) AS a, pg_temp.essai(pg_temp.u('c1'), q) AS r1, pg_temp.essai(pg_temp.u('e1'), q) AS adm,
             pg_temp.essai(pg_temp.u('b1'), q) AS b, pg_temp.essai(pg_temp.u('d1'), q) AS r2
      FROM (SELECT format('SELECT string_agg(reseller_refusal_reason, '', '' ORDER BY id) FROM public.demand_responses WHERE demand_id = %L AND company_id = %L AND reseller_refused_at IS NOT NULL',
                          pg_temp.d('01'), pg_temp.s('a1')) AS q) x) s;
INSERT INTO resultats (controle, obtenu, ok)
SELECT 'R054-37 Notifications de refus : lues par leurs destinataires seulement', a || ' | ' || b || ' | ' || c,
       a = '2' AND b = '0' AND c = '0'
FROM (SELECT pg_temp.essai(pg_temp.u('a1'), q) AS a, pg_temp.essai(pg_temp.u('b1'), q) AS b, pg_temp.essai(pg_temp.u('c1'), q) AS c
      FROM (SELECT format('SELECT count(*)::text FROM public.notifications WHERE type = ''DEMANDE_REFUSEE'' AND related_entity_id = %L', pg_temp.d('01')) AS q) x) s;
INSERT INTO resultats (controle, obtenu, ok)
SELECT 'R054-38 Proposer, décliner ou modifier au nom d''une autre société : impossible', r1 || ' | ' || r2 || ' | ' || r3,
       r1 LIKE '%doit appartenir à votre exploitation.' AND r2 LIKE 'ERREUR 42501%' AND r3 = '∅'
       AND pg_temp.etat('f6') = 'aucune ligne' AND pg_temp.etat('a7') = 'proposed ; false ; ∅'
FROM (SELECT pg_temp.proposer('b1', 'f6', '05', 'a1', 10) AS r1, pg_temp.proposer('b1', 'f6', '05', 'a1', 10, 'refused') AS r2,
             pg_temp.modifier('b1', 'a7', 'unit_price = 1') AS r3) s;
INSERT INTO resultats (controle, obtenu, ok)
SELECT 'R054-39 Déplacer une proposition vers une autre demande ou une autre société : impossible', r1 || ' | ' || r2,
       r1 LIKE '%ne peuvent pas être modifiées.' AND r2 LIKE 'ERREUR%'
FROM (SELECT pg_temp.modifier('a1', 'a7', format('demand_id = %L', pg_temp.d('05'))) AS r1, pg_temp.modifier('a1', 'a7', format('company_id = %L', pg_temp.s('b1'))) AS r2) s;

-- ── Plusieurs sociétés sur la même demande ──────────────────────────────────────────────────────
INSERT INTO resultats (controle, obtenu, ok)
SELECT 'R054-40 A refusée, B commandée : l''une ne change pas l''autre', r1 || ' | ' || r2 || ' | ' || pg_temp.etat('a7') || ' | ' || pg_temp.etat('b7'),
       r1 = 'Proposition refusée. La société en est informée.' AND r2 LIKE 'CMD-DEM-%'
       AND pg_temp.etat('a7') = 'cancelled ; true ; ∅' AND pg_temp.etat('b7') = 'ordered ; false ; ∅'
FROM (SELECT pg_temp.refuser('c1', pg_temp.p('a7'), NULL) AS r1, pg_temp.commander('c1', 'b7') AS r2) s;

-- ── Retrait par la société, demande déclinée ────────────────────────────────────────────────────
INSERT INTO resultats (controle, obtenu, ok)
SELECT 'R054-41 Proposition retirée par la société : ses conditions restent, quoi que le client envoie', r || ' | ' || pg_temp.reponses('06', 'a1') || ' | ' || pg_temp.envoi('a6'),
       r = 'refused' AND pg_temp.reponses('06', 'a1') = 'refused 120.00 ∅' AND pg_temp.envoi('a6') = 'il y a 3 jours ; production liée'
FROM (SELECT pg_temp.modifier('a1', 'a6', 'status = ''refused'', production_id = NULL, unit_price = NULL, proposed_quantity = 1') AS r) s;
INSERT INTO photos SELECT 'a6', pg_temp.photo('a6');
INSERT INTO resultats (controle, obtenu, ok)
SELECT 'R054-42 Proposition retirée : figée ; la suivante est une autre ligne', r1 || ' | ' || r2 || ' | ' || pg_temp.reponses('06', 'a1'),
       r1 LIKE '%Votre société a retiré cette proposition : elle ne peut plus être modifiée.' AND r2 = 'proposed'
       AND pg_temp.reponses('06', 'a1') = 'refused 120.00 ∅ / proposed 110.00 ∅'
       AND pg_temp.photo('a6') = (SELECT avant FROM photos WHERE fin = 'a6')
FROM (SELECT pg_temp.modifier('a1', 'a6', 'status = ''proposed'', unit_price = 110') AS r1, pg_temp.proposer('a1', 'aa', '06', 'a1', 110) AS r2) s;
INSERT INTO resultats (controle, obtenu, ok)
SELECT 'R054-43 Demande déclinée sans proposition, puis proposition : même ligne, datée de son envoi', r || ' | ' || pg_temp.reponses('02', 'a1') || ' | ' || pg_temp.envoi('a2'),
       r = 'proposed' AND pg_temp.reponses('02', 'a1') = 'proposed 70.00 ∅' AND pg_temp.envoi('a2') = 'maintenant ; production liée'
FROM (SELECT pg_temp.modifier('a1', 'a2', format('status = ''proposed'', production_id = %L, proposed_quantity = 5, unit_price = 70', pg_temp.prod('a1'))) AS r) s;
INSERT INTO resultats (controle, obtenu, ok)
SELECT 'R054-44 Décliner après un refus du revendeur : réponse à part, sans conditions, une seule fois ; le refus reste',
       r1 || ' | ' || r2 || ' | ' || pg_temp.reponses('05', 'a1'),
       r1 = 'refused' AND r2 LIKE 'ERREUR 23505%' AND pg_temp.reponses('05', 'a1') = 'cancelled 120.00 ∅ / refused sans prix ∅'
FROM (SELECT pg_temp.proposer('a1', 'ab', '05', 'a1', 33, 'refused') AS r1, pg_temp.proposer('a1', 'f7', '05', 'a1', 33, 'refused') AS r2) s;

-- ── Contraintes et ancien client ────────────────────────────────────────────────────────────────
DO $$ BEGIN
  UPDATE public.demand_responses SET reseller_refused_at = now() WHERE id = '00000000-0540-4000-e000-0000000000b1';
  INSERT INTO resultats (controle, obtenu, ok) VALUES ('R054-45 Contrainte : date de refus sans statut « cancelled » impossible, même pour le serveur', 'accepté', FALSE);
EXCEPTION WHEN check_violation THEN
  INSERT INTO resultats (controle, obtenu, ok) VALUES ('R054-45 Contrainte : date de refus sans statut « cancelled » impossible, même pour le serveur', SQLERRM, TRUE);
END $$;
INSERT INTO resultats (controle, obtenu, ok)
SELECT 'R054-46 Ancien client (écriture « upsert » d''avant la 054) : refusé, rien n''est écrit', r || ' | ' || pg_temp.reponses('05', 'b1'),
       r LIKE 'ERREUR 42P10%' AND pg_temp.reponses('05', 'b1') = 'aucune'
FROM (SELECT pg_temp.essai(pg_temp.u('b1'), format(
        'INSERT INTO public.demand_responses (demand_id, company_id, status) VALUES (%L, %L, ''refused'') ON CONFLICT (demand_id, company_id) DO UPDATE SET status = EXCLUDED.status RETURNING status',
        pg_temp.d('05'), pg_temp.s('b1'))) AS r) s;

SELECT CASE WHEN ok THEN 'OK    ' ELSE 'ECHEC ' END || controle || CASE WHEN ok THEN '' ELSE ' → ' || coalesce(obtenu, '∅') END
FROM resultats ORDER BY n;
SELECT 'BILAN : ' || count(*) FILTER (WHERE ok) || '/' || count(*) FROM resultats;
ROLLBACK;
