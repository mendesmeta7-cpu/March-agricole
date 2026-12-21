-- ============================================================================
-- ⚠️  MIGRATION NON APPLIQUÉE — AUTORISATION EXPLICITE REQUISE AVANT TOUTE EXÉCUTION
-- ============================================================================
-- 051 — D-23 : demande de suppression de compte, traitée par l'administration.
-- Préparée le 2026-12-18 (ADR-106). Décision du propriétaire (2026-12-18) : « demande de suppression
-- traitée par l'administrateur. Préserver l'historique commercial et anonymiser les données
-- personnelles lorsque cela est possible et approprié. »
--
-- CONSTATS (essai, lecture seule, 2026-12-18)
--   * Supprimer réellement un compte est impossible sans perdre l'historique : orders.reseller_id →
--     resellers (RESTRICT), companies.created_by → profiles (RESTRICT) ; profiles.id → auth.users
--     (CASCADE). Le compte est donc conservé, anonymisé et bloqué, jamais supprimé.
--   * Le propriétaire des fonctions (postgres) peut modifier auth.users, auth.identities et supprimer
--     auth.sessions et auth.refresh_tokens sur l'essai : aucune clé service_role n'est nécessaire.
--
-- OBJETS
--   1. Table public.account_deletion_requests (une seule demande « pending » par compte) ; RLS :
--      lecture par l'auteur et par l'administration ; aucune écriture directe (fonctions seulement).
--   2. request_account_deletion(motif) : l'utilisateur connecté (société ou revendeur) demande la
--      suppression ; trace d'audit.
--   3. cancel_account_deletion_request() : l'utilisateur annule sa demande en attente.
--   4. process_account_deletion(demande, décision, note) : administration seulement.
--      « reject » : refus motivé (note obligatoire).
--      « process » : refus tant qu'une activité commerciale est en cours (voir ci-dessous), puis :
--        - profil : nom « Compte supprimé », téléphone et avatar effacés ;
--        - revendeur : nom commercial « Compte supprimé », adresse de livraison et ville effacées ;
--          demandes actives annulées ; notes libres de ses demandes effacées ;
--        - société : rattachement de l'utilisateur retiré ; s'il en était le seul membre, la société
--          est désactivée (is_active = false : retirée du catalogue) ; nom, fiche et historique de la
--          société conservés ;
--        - notifications de l'utilisateur supprimées ;
--        - authentification : connexion bloquée (banned_until = infinity), sessions et jetons supprimés,
--          adresse e-mail remplacée par une adresse non distribuable, téléphone, changements en attente
--          et métadonnées d'inscription effacés, données d'identité réduites à l'identifiant ;
--        - commandes, livraisons, propositions, campagnes, productions et journal d'audit conservés.
--      Activité en cours qui bloque le traitement : revendeur avec des commandes non livrées ni
--      annulées ; société dont l'utilisateur est le dernier membre et qui a des commandes non livrées
--      ni annulées ou des campagnes actives ou en pause.
--   LIMITES : les fichiers (avatar Cloudinary, logo) ne peuvent pas être effacés en SQL : l'avatar
--   est seulement détaché du profil ; le logo d'une société conservée reste en place.
--
-- POINTS À CONFIRMER PAR LE PROPRIÉTAIRE AVANT APPLICATION (aucune règle inventée au-delà) :
--   a. coordonnées de la société (téléphone, e-mail, adresse) conservées quand la société est
--      désactivée ; b. blocage du traitement pendant une activité en cours ; c. adresse e-mail
--   remplacée (l'adresse d'origine redevient libre pour une nouvelle inscription).
-- Retour arrière : 20261218000051_d23_suppression_compte.rollback.sql (structure seulement ; une
-- anonymisation faite n'est pas réversible).
-- ============================================================================

SET LOCAL lock_timeout = '5s';

-- 1. Table des demandes --------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.account_deletion_requests (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    status varchar(20) NOT NULL DEFAULT 'pending'
        CHECK (status IN ('pending', 'processed', 'rejected', 'cancelled')),
    reason text NULL CHECK (reason IS NULL OR char_length(reason) <= 1000),
    requested_at timestamptz NOT NULL DEFAULT now(),
    processed_at timestamptz NULL,
    processed_by uuid NULL REFERENCES public.profiles(id) ON DELETE SET NULL,
    admin_note text NULL CHECK (admin_note IS NULL OR char_length(admin_note) <= 1000),
    CONSTRAINT chk_account_deletion_processed CHECK ((status = 'pending') = (processed_at IS NULL))
);

CREATE UNIQUE INDEX IF NOT EXISTS uq_account_deletion_requests_pending
    ON public.account_deletion_requests (user_id) WHERE status = 'pending';
CREATE INDEX IF NOT EXISTS idx_account_deletion_requests_status
    ON public.account_deletion_requests (status, requested_at);

ALTER TABLE public.account_deletion_requests ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS account_deletion_requests_select ON public.account_deletion_requests;
CREATE POLICY account_deletion_requests_select ON public.account_deletion_requests
    FOR SELECT TO authenticated
    USING (user_id = auth.uid() OR COALESCE(public.current_user_role(), '') = 'admin');

REVOKE ALL ON public.account_deletion_requests FROM PUBLIC, anon, authenticated;
GRANT SELECT ON public.account_deletion_requests TO authenticated;

COMMENT ON TABLE public.account_deletion_requests IS
    'D-23 : demandes de suppression de compte ; écritures par request_account_deletion, cancel_account_deletion_request et process_account_deletion seulement.';

-- 2. Demande par l'utilisateur ---------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.request_account_deletion(p_reason text DEFAULT NULL)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $function$
DECLARE
    v_uid uuid := auth.uid();
    v_role text;
    v_reason text := NULLIF(btrim(p_reason), '');
    v_id uuid;
BEGIN
    IF v_uid IS NULL THEN
        RAISE EXCEPTION 'Vous devez être connecté pour demander la suppression de votre compte.' USING ERRCODE = '42501';
    END IF;
    SELECT pr.role INTO v_role FROM public.profiles pr WHERE pr.id = v_uid;
    IF v_role IS NULL THEN
        RAISE EXCEPTION 'Profil introuvable.';
    END IF;
    IF v_role = 'admin' THEN
        RAISE EXCEPTION 'Un compte administrateur ne peut pas être supprimé par cette demande.';
    END IF;
    IF v_reason IS NOT NULL AND char_length(v_reason) > 1000 THEN
        RAISE EXCEPTION 'Le motif ne peut pas dépasser 1 000 caractères.';
    END IF;
    IF EXISTS (SELECT 1 FROM public.account_deletion_requests r WHERE r.user_id = v_uid AND r.status = 'pending') THEN
        RAISE EXCEPTION 'Une demande de suppression de votre compte est déjà en cours de traitement.';
    END IF;

    INSERT INTO public.account_deletion_requests (user_id, reason)
    VALUES (v_uid, v_reason)
    RETURNING id INTO v_id;

    INSERT INTO public.audit_logs (actor_id, action, entity_type, entity_id, details)
    VALUES (v_uid, 'ACCOUNT_DELETION_REQUESTED', 'account_deletion_request', v_id,
            jsonb_build_object('role', v_role));
    RETURN v_id;
END;
$function$;

-- 3. Annulation par l'utilisateur ------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.cancel_account_deletion_request()
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $function$
DECLARE
    v_uid uuid := auth.uid();
    v_id uuid;
BEGIN
    IF v_uid IS NULL THEN
        RAISE EXCEPTION 'Authentification requise.' USING ERRCODE = '42501';
    END IF;
    UPDATE public.account_deletion_requests r
    SET status = 'cancelled', processed_at = now()
    WHERE r.user_id = v_uid AND r.status = 'pending'
    RETURNING r.id INTO v_id;
    IF v_id IS NULL THEN
        RETURN false;
    END IF;
    INSERT INTO public.audit_logs (actor_id, action, entity_type, entity_id, details)
    VALUES (v_uid, 'ACCOUNT_DELETION_CANCELLED', 'account_deletion_request', v_id, '{}'::jsonb);
    RETURN true;
END;
$function$;

-- 4. Traitement par l'administration ----------------------------------------------------------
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

REVOKE ALL ON FUNCTION public.request_account_deletion(text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.request_account_deletion(text) TO authenticated;
REVOKE ALL ON FUNCTION public.cancel_account_deletion_request() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.cancel_account_deletion_request() TO authenticated;
REVOKE ALL ON FUNCTION public.process_account_deletion(uuid, text, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.process_account_deletion(uuid, text, text) TO authenticated;

COMMENT ON FUNCTION public.request_account_deletion(text) IS
    'D-23 : demande de suppression de son compte par l''utilisateur connecté (société ou revendeur).';
COMMENT ON FUNCTION public.cancel_account_deletion_request() IS
    'D-23 : annulation de sa demande en attente par l''utilisateur.';
COMMENT ON FUNCTION public.process_account_deletion(uuid, text, text) IS
    'D-23 : traitement par l''administration ; anonymise et bloque le compte en conservant l''historique commercial ; refusé pendant une activité en cours.';
