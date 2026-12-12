-- ============================================================================
-- Tests d'accès de la migration 035 (notes internes privées) — chantier C2, ADR-076, décision D-05
-- Complément de company_product_private_notes_035_test.sql, demandé par le propriétaire le 2026-12-09.
-- Entièrement encadré par BEGIN ... ROLLBACK : aucune écriture persistée.
-- À exécuter APRÈS la 035, sur l'environnement visé, avec autorisation.
-- Comptes, sociétés et produits EXISTANTS uniquement : aucun compte ni aucune donnée créés.
-- Le connecteur Supabase ne renvoie pas les NOTICE : un contrôle impossible faute de compte réel lève
-- une erreur « NON EXÉCUTABLE », un échec une erreur « ÉCHEC ». Un résultat SANS ERREUR signifie donc
-- que A1 à A5 ont tous été exécutés sur des comptes réels et réussis.
--   A1 Membre de la société : écrit, lit et modifie sa note ; à la fin, la supprime.
--   A2 Membre d'une AUTRE société : ne lit, ne modifie, ne supprime ni n'écrit la note ; colonne héritée vide.
--   A3 Revendeur (connecté, sans lien avec la société) : aucun accès à la note.
--   A4 Administrateur de la plateforme (profiles.role = 'admin'), non membre : voit le produit, PAS la
--      note ; aucune écriture (D-05 : aucun accès de l'administration).
--   A5 Visiteur (anon) : table privée refusée.
-- ============================================================================
BEGIN;

DO $$
DECLARE
    v_cp uuid;
    v_company uuid;
    v_member uuid;
    v_other uuid;
    v_other_company uuid;
    v_reseller uuid;
    v_admin uuid;
    v_text text;
    v_count integer;
    v_rejected boolean;
    c_note constant text := 'Note d''essai des accès 035';
BEGIN
    -- A0 — Comptes réels nécessaires
    SELECT cp.id, cp.company_id, m.user_id INTO v_cp, v_company, v_member
    FROM public.company_products cp
    JOIN public.company_members m ON m.company_id = cp.company_id
    ORDER BY cp.is_active DESC, cp.created_at, m.user_id
    LIMIT 1;
    IF v_cp IS NULL THEN
        RAISE EXCEPTION 'A0 NON EXÉCUTABLE : aucun produit rattaché à un membre de sa société';
    END IF;

    SELECT m.user_id, m.company_id INTO v_other, v_other_company
    FROM public.company_members m
    WHERE m.company_id <> v_company
      AND NOT EXISTS (SELECT 1 FROM public.company_members x WHERE x.user_id = m.user_id AND x.company_id = v_company)
    ORDER BY m.company_id, m.user_id
    LIMIT 1;
    IF v_other IS NULL THEN
        RAISE EXCEPTION 'A0 NON EXÉCUTABLE : aucun membre d''une autre société';
    END IF;

    SELECT p.id INTO v_reseller
    FROM public.profiles p
    WHERE p.role = 'reseller'
      AND NOT EXISTS (SELECT 1 FROM public.company_members x WHERE x.user_id = p.id)
    ORDER BY p.id
    LIMIT 1;
    IF v_reseller IS NULL THEN
        RAISE EXCEPTION 'A0 NON EXÉCUTABLE : aucun revendeur sans lien avec une société';
    END IF;

    SELECT p.id INTO v_admin
    FROM public.profiles p
    WHERE p.role = 'admin'
      AND NOT EXISTS (SELECT 1 FROM public.company_members x WHERE x.user_id = p.id AND x.company_id = v_company)
    ORDER BY p.id
    LIMIT 1;
    IF v_admin IS NULL THEN
        RAISE EXCEPTION 'A0 NON EXÉCUTABLE : aucun compte administrateur extérieur à la société';
    END IF;

    -- A1 — Membre : écrit, lit et modifie sa note (chemin de la nouvelle version Web)
    PERFORM set_config('request.jwt.claims', json_build_object('sub', v_member, 'role', 'authenticated')::text, true);
    SET LOCAL ROLE authenticated;
    INSERT INTO public.company_product_private_notes (company_product_id, company_id, notes)
    VALUES (v_cp, v_company, c_note)
    ON CONFLICT (company_product_id) DO UPDATE SET notes = EXCLUDED.notes;
    SET CONSTRAINTS public.company_product_private_notes_company_product_fkey IMMEDIATE;
    SELECT notes INTO v_text FROM public.company_product_private_notes WHERE company_product_id = v_cp;
    IF v_text IS DISTINCT FROM c_note THEN
        RAISE EXCEPTION 'A1 ÉCHEC : le membre ne lit pas sa note';
    END IF;
    UPDATE public.company_product_private_notes SET notes = c_note || ' (modifiée)' WHERE company_product_id = v_cp;
    GET DIAGNOSTICS v_count = ROW_COUNT;
    IF v_count <> 1 THEN
        RAISE EXCEPTION 'A1 ÉCHEC : le membre ne modifie pas sa note';
    END IF;
    RESET ROLE;

    -- A2 — Membre d'une autre société
    PERFORM set_config('request.jwt.claims', json_build_object('sub', v_other, 'role', 'authenticated')::text, true);
    SET LOCAL ROLE authenticated;
    SELECT count(*) INTO v_count FROM public.company_product_private_notes WHERE company_product_id = v_cp;
    IF v_count <> 0 THEN RAISE EXCEPTION 'A2 ÉCHEC : une autre société lit la note'; END IF;
    UPDATE public.company_product_private_notes SET notes = 'intrusion' WHERE company_product_id = v_cp;
    GET DIAGNOSTICS v_count = ROW_COUNT;
    IF v_count <> 0 THEN RAISE EXCEPTION 'A2 ÉCHEC : une autre société modifie la note'; END IF;
    DELETE FROM public.company_product_private_notes WHERE company_product_id = v_cp;
    GET DIAGNOSTICS v_count = ROW_COUNT;
    IF v_count <> 0 THEN RAISE EXCEPTION 'A2 ÉCHEC : une autre société supprime la note'; END IF;
    -- Seul un refus de la sécurité (RLS) compte : une erreur de doublon voudrait dire que la RLS a laissé passer.
    BEGIN
        INSERT INTO public.company_product_private_notes (company_product_id, company_id, notes)
        VALUES (v_cp, v_company, 'intrusion');
        v_rejected := false;
    EXCEPTION
        WHEN insufficient_privilege THEN v_rejected := true;
        WHEN unique_violation THEN v_rejected := false;
    END;
    IF NOT v_rejected THEN RAISE EXCEPTION 'A2 ÉCHEC : une autre société écrit une note au nom de la société'; END IF;
    BEGIN
        INSERT INTO public.company_product_private_notes (company_product_id, company_id, notes)
        VALUES (v_cp, v_other_company, 'intrusion');
        v_rejected := false;
    EXCEPTION WHEN insufficient_privilege OR unique_violation OR foreign_key_violation THEN
        v_rejected := true;
    END;
    IF NOT v_rejected THEN RAISE EXCEPTION 'A2 ÉCHEC : une autre société rattache sa note au produit'; END IF;
    SELECT notes INTO v_text FROM public.company_products WHERE id = v_cp;
    IF v_text IS NOT NULL THEN RAISE EXCEPTION 'A2 ÉCHEC : une note est lisible dans la colonne héritée'; END IF;
    RESET ROLE;

    -- A3 — Revendeur connecté, sans lien avec la société
    PERFORM set_config('request.jwt.claims', json_build_object('sub', v_reseller, 'role', 'authenticated')::text, true);
    SET LOCAL ROLE authenticated;
    SELECT count(*) INTO v_count FROM public.company_product_private_notes WHERE company_product_id = v_cp;
    IF v_count <> 0 THEN RAISE EXCEPTION 'A3 ÉCHEC : un revendeur lit la note'; END IF;
    UPDATE public.company_product_private_notes SET notes = 'intrusion' WHERE company_product_id = v_cp;
    GET DIAGNOSTICS v_count = ROW_COUNT;
    IF v_count <> 0 THEN RAISE EXCEPTION 'A3 ÉCHEC : un revendeur modifie la note'; END IF;
    RESET ROLE;

    -- A4 — Administrateur de la plateforme, non membre (D-05)
    PERFORM set_config('request.jwt.claims', json_build_object('sub', v_admin, 'role', 'authenticated')::text, true);
    SET LOCAL ROLE authenticated;
    IF public.current_user_role() IS DISTINCT FROM 'admin' THEN
        RAISE EXCEPTION 'A4 NON EXÉCUTABLE : le compte choisi n''est pas reconnu comme administrateur';
    END IF;
    SELECT count(*) INTO v_count FROM public.company_products WHERE id = v_cp;
    IF v_count <> 1 THEN
        RAISE EXCEPTION 'A4 NON EXÉCUTABLE : l''administrateur ne voit pas le produit (contrôle sans portée)';
    END IF;
    SELECT count(*) INTO v_count FROM public.company_product_private_notes WHERE company_product_id = v_cp;
    IF v_count <> 0 THEN RAISE EXCEPTION 'A4 ÉCHEC : l''administration lit la note (D-05)'; END IF;
    UPDATE public.company_product_private_notes SET notes = 'intrusion' WHERE company_product_id = v_cp;
    GET DIAGNOSTICS v_count = ROW_COUNT;
    IF v_count <> 0 THEN RAISE EXCEPTION 'A4 ÉCHEC : l''administration modifie la note (D-05)'; END IF;
    DELETE FROM public.company_product_private_notes WHERE company_product_id = v_cp;
    GET DIAGNOSTICS v_count = ROW_COUNT;
    IF v_count <> 0 THEN RAISE EXCEPTION 'A4 ÉCHEC : l''administration supprime la note (D-05)'; END IF;
    BEGIN
        INSERT INTO public.company_product_private_notes (company_product_id, company_id, notes)
        VALUES (v_cp, v_company, 'intrusion');
        v_rejected := false;
    EXCEPTION
        WHEN insufficient_privilege THEN v_rejected := true;
        WHEN unique_violation THEN v_rejected := false;
    END;
    IF NOT v_rejected THEN RAISE EXCEPTION 'A4 ÉCHEC : l''administration écrit une note (D-05)'; END IF;
    RESET ROLE;

    -- A5 — Visiteur sans session
    PERFORM set_config('request.jwt.claims', '', true);
    SET LOCAL ROLE anon;
    BEGIN
        PERFORM 1 FROM public.company_product_private_notes;
        v_rejected := false;
    EXCEPTION WHEN insufficient_privilege THEN
        v_rejected := true;
    END;
    RESET ROLE;
    IF NOT v_rejected THEN RAISE EXCEPTION 'A5 ÉCHEC : un visiteur lit la table privée'; END IF;

    -- A1 (fin) — La note du membre est intacte après les tentatives, puis il la supprime
    PERFORM set_config('request.jwt.claims', json_build_object('sub', v_member, 'role', 'authenticated')::text, true);
    SET LOCAL ROLE authenticated;
    SELECT notes INTO v_text FROM public.company_product_private_notes WHERE company_product_id = v_cp;
    IF v_text IS DISTINCT FROM c_note || ' (modifiée)' THEN
        RAISE EXCEPTION 'A1 ÉCHEC : la note du membre a changé après les tentatives des autres comptes';
    END IF;
    DELETE FROM public.company_product_private_notes WHERE company_product_id = v_cp;
    GET DIAGNOSTICS v_count = ROW_COUNT;
    IF v_count <> 1 THEN RAISE EXCEPTION 'A1 ÉCHEC : le membre ne supprime pas sa note'; END IF;
    RESET ROLE;

    RAISE NOTICE 'A1 à A5 OK — membre, autre société, revendeur, administration (D-05), visiteur';
END $$;

DO $$ BEGIN RAISE NOTICE '✅ TESTS D''ACCÈS DE LA MIGRATION 035 PASSÉS'; END $$;

ROLLBACK;