-- ============================================================================
-- Retour arrière de la 053 — rétablit process_account_deletion telle que créée par la 051.
-- ⚠️  Ne pas exécuter sans autorisation. Les effacements déjà faits ne sont pas réversibles.
-- ============================================================================

SET LOCAL lock_timeout = '5s';

CREATE OR REPLACE FUNCTION public.process_account_deletion(p_request_id uuid, p_decision text, p_note text DEFAULT NULL)
RETURNS text
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $function$
DECLARE
    v_admin uuid := auth.uid();
    v_note text := NULLIF(btrim(p_note), '');
    v_req public.account_deletion_requests%ROWTYPE;
    v_role text;
    v_blocages text[] := '{}';
    v_societe record;
    v_desactivees integer := 0;
BEGIN
    IF v_admin IS NULL OR COALESCE(public.current_user_role(), '') <> 'admin' THEN
        RAISE EXCEPTION 'Action réservée à l''administration.' USING ERRCODE = '42501';
    END IF;
    IF p_decision IS NULL OR p_decision NOT IN ('process', 'reject') THEN
        RAISE EXCEPTION 'Décision inconnue : choisissez « process » ou « reject ».';
    END IF;
    IF v_note IS NOT NULL AND char_length(v_note) > 1000 THEN
        RAISE EXCEPTION 'La note ne peut pas dépasser 1 000 caractères.';
    END IF;

    SELECT * INTO v_req FROM public.account_deletion_requests r WHERE r.id = p_request_id FOR UPDATE;
    IF NOT FOUND THEN
        RAISE EXCEPTION 'Demande de suppression introuvable.';
    END IF;
    IF v_req.status <> 'pending' THEN
        RAISE EXCEPTION 'Cette demande a déjà été traitée.';
    END IF;

    IF p_decision = 'reject' THEN
        IF v_note IS NULL THEN
            RAISE EXCEPTION 'Indiquez le motif du refus.';
        END IF;
        UPDATE public.account_deletion_requests
        SET status = 'rejected', processed_at = now(), processed_by = v_admin, admin_note = v_note
        WHERE id = v_req.id;
        INSERT INTO public.audit_logs (actor_id, action, entity_type, entity_id, details)
        VALUES (v_admin, 'ACCOUNT_DELETION_REJECTED', 'account_deletion_request', v_req.id, '{}'::jsonb);
        RETURN 'Demande refusée.';
    END IF;

    SELECT pr.role INTO v_role FROM public.profiles pr WHERE pr.id = v_req.user_id;
    IF v_role = 'admin' THEN
        RAISE EXCEPTION 'Un compte administrateur ne peut pas être supprimé par cette procédure.';
    END IF;

    -- Activité commerciale en cours : traitement refusé, rien n'est modifié.
    IF EXISTS (SELECT 1 FROM public.orders o
               WHERE o.reseller_id = v_req.user_id
                 AND o.status IN ('pending', 'confirmed', 'preparing', 'ready')) THEN
        v_blocages := v_blocages || 'commandes du revendeur non livrées ni annulées'::text;
    END IF;
    FOR v_societe IN
        SELECT c.id, c.name
        FROM public.companies c
        WHERE (EXISTS (SELECT 1 FROM public.company_members m WHERE m.company_id = c.id AND m.user_id = v_req.user_id)
               OR c.created_by = v_req.user_id)
          AND NOT EXISTS (SELECT 1 FROM public.company_members m
                          WHERE m.company_id = c.id AND m.user_id <> v_req.user_id)
    LOOP
        IF EXISTS (SELECT 1 FROM public.orders o
                   WHERE o.company_id = v_societe.id
                     AND o.status IN ('pending', 'confirmed', 'preparing', 'ready')) THEN
            v_blocages := v_blocages || ('commandes non livrées ni annulées de la société « ' || v_societe.name || ' »');
        END IF;
        IF EXISTS (SELECT 1 FROM public.campaigns ca
                   WHERE ca.company_id = v_societe.id AND ca.status IN ('active', 'paused')) THEN
            v_blocages := v_blocages || ('campagnes actives ou en pause de la société « ' || v_societe.name || ' »');
        END IF;
    END LOOP;
    IF array_length(v_blocages, 1) > 0 THEN
        RAISE EXCEPTION 'Suppression impossible pour le moment : %. Faites-les clôturer, puis traitez de nouveau la demande.',
            array_to_string(v_blocages, ' ; ');
    END IF;

    -- Anonymisation ; l'historique commercial est conservé.
    UPDATE public.profiles
    SET full_name = 'Compte supprimé', phone = NULL, avatar_url = NULL, avatar_cloudinary_public_id = NULL
    WHERE id = v_req.user_id;

    UPDATE public.resellers
    SET business_name = 'Compte supprimé', delivery_address = NULL, city = NULL
    WHERE id = v_req.user_id;

    UPDATE public.demands SET status = 'cancelled'
    WHERE reseller_id = v_req.user_id AND status = 'active';
    UPDATE public.demands SET notes = NULL
    WHERE reseller_id = v_req.user_id AND notes IS NOT NULL;

    -- Sociétés dont il était le dernier membre : désactivées (retirées du catalogue), conservées.
    UPDATE public.companies c
    SET is_active = false
    WHERE c.is_active
      AND (EXISTS (SELECT 1 FROM public.company_members m WHERE m.company_id = c.id AND m.user_id = v_req.user_id)
           OR c.created_by = v_req.user_id)
      AND NOT EXISTS (SELECT 1 FROM public.company_members m
                      WHERE m.company_id = c.id AND m.user_id <> v_req.user_id);
    GET DIAGNOSTICS v_desactivees = ROW_COUNT;
    DELETE FROM public.company_members WHERE user_id = v_req.user_id;

    DELETE FROM public.notifications WHERE user_id = v_req.user_id;

    -- Authentification : plus aucune connexion possible, données personnelles effacées.
    UPDATE auth.users
    SET banned_until = 'infinity',
        email = 'supprime-' || id::text || '@radiza.invalid',
        phone = NULL,
        email_change = '',
        phone_change = '',
        raw_user_meta_data = '{}'::jsonb,
        updated_at = now()
    WHERE id = v_req.user_id;
    UPDATE auth.identities
    SET identity_data = jsonb_build_object('sub', identity_data ->> 'sub')
    WHERE user_id = v_req.user_id;
    DELETE FROM auth.refresh_tokens WHERE user_id = v_req.user_id::text;
    DELETE FROM auth.sessions WHERE user_id = v_req.user_id;

    UPDATE public.account_deletion_requests
    SET status = 'processed', processed_at = now(), processed_by = v_admin, admin_note = v_note
    WHERE id = v_req.id;
    INSERT INTO public.audit_logs (actor_id, action, entity_type, entity_id, details)
    VALUES (v_admin, 'ACCOUNT_DELETION_PROCESSED', 'account_deletion_request', v_req.id,
            jsonb_build_object('role', v_role, 'companies_deactivated', v_desactivees));

    RETURN 'Compte anonymisé et bloqué ; historique commercial conservé.';
END;
$function$;

COMMENT ON FUNCTION public.process_account_deletion(uuid, text, text) IS
    'D-23 : traitement par l''administration ; anonymise et bloque le compte en conservant l''historique commercial ; refusé pendant une activité en cours.';
