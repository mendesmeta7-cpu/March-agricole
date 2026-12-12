-- ============================================================================
-- Tests de la migration 035 (notes internes privées) — chantier C2, ADR-076
-- Entièrement encadré par BEGIN ... ROLLBACK : aucune écriture persistée.
-- À exécuter APRÈS la 035, sur l'environnement visé, avec autorisation.
-- Les tests comportementaux utilisent un produit et un membre EXISTANTS (aucune donnée
-- créée) ; s'il n'y en a pas, ils sont signalés comme non exécutés.
-- ============================================================================
BEGIN;

-- ---------------------------------------------------------------------------
-- T1 — Structure, droits et politiques
-- ---------------------------------------------------------------------------
DO $$
DECLARE
    v_qual text;
BEGIN
    IF to_regclass('public.company_product_private_notes') IS NULL THEN
        RAISE EXCEPTION 'T1 ÉCHEC : table privée absente';
    END IF;
    IF NOT (SELECT relrowsecurity FROM pg_class WHERE oid = 'public.company_product_private_notes'::regclass) THEN
        RAISE EXCEPTION 'T1 ÉCHEC : RLS inactive';
    END IF;
    IF has_table_privilege('anon', 'public.company_product_private_notes', 'SELECT')
       OR has_table_privilege('anon', 'public.company_product_private_notes', 'INSERT')
       OR has_table_privilege('anon', 'public.company_product_private_notes', 'UPDATE')
       OR has_table_privilege('anon', 'public.company_product_private_notes', 'DELETE') THEN
        RAISE EXCEPTION 'T1 ÉCHEC : anon a un droit sur la table privée';
    END IF;
    IF NOT has_table_privilege('authenticated', 'public.company_product_private_notes', 'SELECT')
       OR NOT has_table_privilege('authenticated', 'public.company_product_private_notes', 'DELETE')
       OR NOT has_column_privilege('authenticated', 'public.company_product_private_notes', 'notes', 'INSERT')
       OR NOT has_column_privilege('authenticated', 'public.company_product_private_notes', 'notes', 'UPDATE') THEN
        RAISE EXCEPTION 'T1 ÉCHEC : droits de authenticated incomplets';
    END IF;
    IF has_column_privilege('authenticated', 'public.company_product_private_notes', 'created_at', 'UPDATE')
       OR has_table_privilege('authenticated', 'public.company_product_private_notes', 'TRUNCATE') THEN
        RAISE EXCEPTION 'T1 ÉCHEC : authenticated a un droit superflu';
    END IF;
    IF (SELECT count(*) FROM pg_policies WHERE schemaname = 'public' AND tablename = 'company_product_private_notes') <> 1 THEN
        RAISE EXCEPTION 'T1 ÉCHEC : une seule politique attendue';
    END IF;
    SELECT qual INTO v_qual FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'company_product_private_notes';
    IF v_qual NOT LIKE '%is_company_member(company_id)%' OR v_qual LIKE '%admin%' THEN
        RAISE EXCEPTION 'T1 ÉCHEC : politique inattendue : %', v_qual;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_trigger WHERE tgrelid = 'public.company_products'::regclass
                   AND tgname = 'trg_company_products_divert_legacy_notes' AND tgenabled = 'O') THEN
        RAISE EXCEPTION 'T1 ÉCHEC : déclencheur de détournement absent ou désactivé';
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.company_products'::regclass
                   AND conname = 'company_products_notes_legacy_empty' AND convalidated) THEN
        RAISE EXCEPTION 'T1 ÉCHEC : contrainte de vacuité absente';
    END IF;
    IF has_function_privilege('anon', 'public.divert_company_product_legacy_notes()', 'EXECUTE')
       OR has_function_privilege('authenticated', 'public.divert_company_product_legacy_notes()', 'EXECUTE') THEN
        RAISE EXCEPTION 'T1 ÉCHEC : fonction de détournement exécutable par un client';
    END IF;
    RAISE NOTICE 'T1 OK — structure, droits et politique';
END $$;

-- ---------------------------------------------------------------------------
-- T2 — La colonne héritée est vide
-- ---------------------------------------------------------------------------
DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM public.company_products WHERE notes IS NOT NULL) THEN
        RAISE EXCEPTION 'T2 ÉCHEC : company_products.notes contient du texte';
    END IF;
    RAISE NOTICE 'T2 OK — colonne héritée vide';
END $$;

-- ---------------------------------------------------------------------------
-- T3 — Comportement : membre, visiteur, autre société, garde-fou
-- ---------------------------------------------------------------------------
DO $$
DECLARE
    v_cp uuid;
    v_company uuid;
    v_member uuid;
    v_other_member uuid;
    v_active boolean;
    v_text text;
    v_count integer;
    v_rejected boolean;
BEGIN
    SELECT cp.id, cp.company_id, cp.is_active, m.user_id
      INTO v_cp, v_company, v_active, v_member
    FROM public.company_products cp
    JOIN public.company_members m ON m.company_id = cp.company_id
    ORDER BY cp.is_active DESC, cp.created_at
    LIMIT 1;
    IF v_cp IS NULL THEN
        RAISE NOTICE 'T3 NON EXÉCUTÉ — aucun produit rattaché à un membre';
        RETURN;
    END IF;
    SELECT m.user_id INTO v_other_member
    FROM public.company_members m
    WHERE m.company_id <> v_company
      AND NOT EXISTS (SELECT 1 FROM public.company_members x WHERE x.user_id = m.user_id AND x.company_id = v_company)
    LIMIT 1;

    -- Membre : une note écrite dans la colonne héritée part dans la table privée.
    PERFORM set_config('request.jwt.claims', json_build_object('sub', v_member, 'role', 'authenticated')::text, true);
    SET LOCAL ROLE authenticated;
    UPDATE public.company_products SET notes = 'Note de test 035' WHERE id = v_cp;
    SELECT notes INTO v_text FROM public.company_products WHERE id = v_cp;
    IF v_text IS NOT NULL THEN RAISE EXCEPTION 'T3 ÉCHEC : la colonne héritée a gardé la note'; END IF;
    SELECT notes INTO v_text FROM public.company_product_private_notes WHERE company_product_id = v_cp;
    IF v_text IS DISTINCT FROM 'Note de test 035' THEN RAISE EXCEPTION 'T3 ÉCHEC : note absente de la table privée'; END IF;

    -- NULL envoyé par l'ancienne interface : la note privée est conservée.
    UPDATE public.company_products SET notes = NULL, custom_name = custom_name WHERE id = v_cp;
    SELECT notes INTO v_text FROM public.company_product_private_notes WHERE company_product_id = v_cp;
    IF v_text IS DISTINCT FROM 'Note de test 035' THEN RAISE EXCEPTION 'T3 ÉCHEC : note privée effacée par NULL'; END IF;

    -- Écriture directe par le membre (nouvelle version Web) : mise à jour puis suppression.
    UPDATE public.company_product_private_notes SET notes = 'Note modifiée 035' WHERE company_product_id = v_cp;
    GET DIAGNOSTICS v_count = ROW_COUNT;
    IF v_count <> 1 THEN RAISE EXCEPTION 'T3 ÉCHEC : le membre ne peut pas modifier sa note'; END IF;
    SET CONSTRAINTS public.company_product_private_notes_company_product_fkey IMMEDIATE;
    RESET ROLE;

    -- Visiteur : aucun accès à la table privée, colonne héritée vide.
    PERFORM set_config('request.jwt.claims', '', true);
    SET LOCAL ROLE anon;
    BEGIN
        PERFORM 1 FROM public.company_product_private_notes;
        v_rejected := false;
    EXCEPTION WHEN insufficient_privilege THEN
        v_rejected := true;
    END;
    IF NOT v_rejected THEN RAISE EXCEPTION 'T3 ÉCHEC : anon lit la table privée'; END IF;
    IF v_active THEN
        SELECT notes INTO v_text FROM public.company_products WHERE id = v_cp;
        IF v_text IS NOT NULL THEN RAISE EXCEPTION 'T3 ÉCHEC : anon lit une note héritée'; END IF;
    END IF;
    RESET ROLE;

    -- Utilisateur connecté sans lien avec la société : aucune ligne, écriture refusée.
    PERFORM set_config('request.jwt.claims',
        json_build_object('sub', coalesce(v_other_member, gen_random_uuid()), 'role', 'authenticated')::text, true);
    SET LOCAL ROLE authenticated;
    SELECT count(*) INTO v_count FROM public.company_product_private_notes WHERE company_product_id = v_cp;
    IF v_count <> 0 THEN RAISE EXCEPTION 'T3 ÉCHEC : une autre société lit la note'; END IF;
    UPDATE public.company_product_private_notes SET notes = 'intrusion' WHERE company_product_id = v_cp;
    GET DIAGNOSTICS v_count = ROW_COUNT;
    IF v_count <> 0 THEN RAISE EXCEPTION 'T3 ÉCHEC : une autre société modifie la note'; END IF;
    BEGIN
        INSERT INTO public.company_product_private_notes (company_product_id, company_id, notes)
        VALUES (v_cp, v_company, 'intrusion');
        v_rejected := false;
    EXCEPTION WHEN insufficient_privilege OR unique_violation THEN
        v_rejected := true;
    END;
    IF NOT v_rejected THEN RAISE EXCEPTION 'T3 ÉCHEC : une autre société écrit une note'; END IF;
    RESET ROLE;

    -- Garde-fou : sans le déclencheur, la colonne héritée refuse le texte.
    ALTER TABLE public.company_products DISABLE TRIGGER trg_company_products_divert_legacy_notes;
    BEGIN
        UPDATE public.company_products SET notes = 'fuite' WHERE id = v_cp;
        v_rejected := false;
    EXCEPTION WHEN check_violation THEN
        v_rejected := true;
    END;
    ALTER TABLE public.company_products ENABLE TRIGGER trg_company_products_divert_legacy_notes;
    IF NOT v_rejected THEN RAISE EXCEPTION 'T3 ÉCHEC : la contrainte de vacuité n''a pas joué'; END IF;

    RAISE NOTICE 'T3 OK — membre, visiteur, autre société et garde-fou (autre société réelle : %)', v_other_member IS NOT NULL;
END $$;

DO $$ BEGIN RAISE NOTICE '✅ TOUS LES TESTS DE LA MIGRATION 035 SONT PASSÉS'; END $$;

ROLLBACK;
