-- ============================================================================
-- ⚠️  MIGRATION NON APPLIQUÉE — AUTORISATION EXPLICITE REQUISE AVANT TOUTE EXÉCUTION
-- ============================================================================
-- MP-2 de la feuille de route (§ 8.2), préparée le 2026-12-03. Rangée dans supabase/pending/ : ni
-- `supabase db push` ni `supabase migration up` ne la lisent. Numéro de version provisoire : à
-- renuméroter au moment de l'application pour suivre l'ordre réel (voir docs/pilotage-missions-A-B.md).
--
-- Objet (redéfinition de complete_user_onboarding, sans autre changement) :
--   1. S-05 / BR-RES-04 : un onboarding revendeur sans type, ou avec un type invalide, est REFUSÉ avec
--      le message du Web ; le défaut du paramètre p_reseller_type passe de 'wholesaler' à NULL ;
--   2. décision du propriétaire du 2026-12-03 : companies.email (adresse publique de contact) n'est
--      plus alimentée avec l'adresse de connexion ; elle reste vide jusqu'à sa saisie par la Société.
--   3. décision du propriétaire du 2026-12-03 : companies.phone (numéro public de contact) n'est plus
--      rempli avec le numéro privé du compte (profiles.phone) quand la Société n'en saisit pas ;
--      profiles.phone n'est pas touché (usages privés du compte inchangés).
-- Hors de cette migration (décisions non prises) : retrait du DEFAULT 'wholesaler' de la colonne
-- resellers.reseller_type (facultatif au § 8.2) ; adresses et numéros déjà copiés dans companies.email
-- et companies.phone (données de production : inventaire préparé, correction sur décision distincte).
--
-- Place dans l'ordre (feuille de route § 9.3, n° 9) : après W1 déployé (le Web transmet toujours le
-- type depuis la mission A5) et avant l'onboarding mobile (lot 4.3). Vérifier d'abord les autres
-- chemins d'insertion dans resellers (handle_new_user_registration, parcours Google, scripts).
--
-- Application, une fois l'autorisation donnée : sauvegarde du jour ; relire la définition en
-- production (relevé 04) et vérifier qu'elle est toujours celle de la 027 ; appliquer en une
-- transaction ; exécuter supabase/tests/mp2_onboarding_type_explicite_test.sql sur une base locale
-- seulement ; puis onboarding d'un compte d'essai sur le Web (propriétaire).
-- Retour arrière : 20261203000039_mp2_onboarding_type_explicite.rollback.sql (définition de la 027).
-- ============================================================================

-- ---------------------------------------------------------------------------
-- complete_user_onboarding (définition de départ : 20261013000027_enforce_intended_role_locking.sql)
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.complete_user_onboarding(
    p_role character varying,
    p_country_id uuid,
    p_province_id uuid,
    p_city character varying DEFAULT NULL::character varying,
    p_company_name character varying DEFAULT NULL::character varying,
    p_company_description text DEFAULT NULL::text,
    p_company_address text DEFAULT NULL::text,
    p_company_phone character varying DEFAULT NULL::character varying,
    p_business_name character varying DEFAULT NULL::character varying,
    p_reseller_type character varying DEFAULT NULL::character varying, -- MP-2 : plus de défaut 'wholesaler'
    p_delivery_address text DEFAULT NULL::text
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'pg_temp'
AS $function$
DECLARE
    v_caller_id UUID;
    v_profile RECORD;
    v_new_company_id UUID;
    v_company_slug VARCHAR;
    v_clean_company_name VARCHAR;
    v_clean_business_name VARCHAR;
    v_clean_city VARCHAR;
    v_reseller_type VARCHAR;
BEGIN
    -- 1. Vérification de l'authentification de l'appelant
    v_caller_id := auth.uid();
    IF v_caller_id IS NULL THEN
        RAISE EXCEPTION 'Non authentifié : une session active est requise.';
    END IF;

    -- 2. Verrouillage pessimiste de la ligne du profil (Protection anti-concurrence / anti-double clic)
    SELECT * INTO v_profile 
    FROM public.profiles 
    WHERE id = v_caller_id 
    FOR UPDATE;

    IF v_profile.id IS NULL THEN
        RAISE EXCEPTION 'Profil utilisateur introuvable.';
    END IF;

    -- 3. Vérification du statut d'onboarding (Idempotence & Anti-répétition)
    IF v_profile.onboarding_status = 'completed' OR v_profile.role <> 'unassigned' THEN
        RAISE EXCEPTION 'L''onboarding de ce compte a déjà été finalisé.';
    END IF;

    -- 3bis. Contrôle inviolable du verrouillage de type de compte (AUTH-4.38)
    -- Si un intended_role est présent, le rôle demandé DOIT lui correspondre strictement.
    IF v_profile.intended_role IS NOT NULL AND v_profile.intended_role <> p_role THEN
        RAISE EXCEPTION 'Action interdite : le type de compte demandé (%) ne correspond pas au choix initial d''inscription (%).',
            p_role, v_profile.intended_role;
    END IF;

    -- 4. Contrôle de sécurité sur le rôle demandé (Interdiction absolue du rôle admin)
    IF p_role = 'admin' THEN
        RAISE EXCEPTION 'Action interdite : auto-attribution du rôle administrateur non autorisée.';
    END IF;

    IF p_role NOT IN ('company', 'reseller') THEN
        RAISE EXCEPTION 'Rôle invalide : seuls ''company'' ou ''reseller'' sont acceptés.';
    END IF;

    -- 5. Contrôle d'intégrité territoriale (Cohérence Province ∈ Pays)
    IF p_country_id IS NULL OR p_province_id IS NULL THEN
        RAISE EXCEPTION 'Le pays et la province sont obligatoires.';
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM public.countries 
        WHERE id = p_country_id AND is_active = TRUE
    ) THEN
        RAISE EXCEPTION 'Pays invalide ou inactif.';
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM public.provinces 
        WHERE id = p_province_id AND country_id = p_country_id
    ) THEN
        RAISE EXCEPTION 'Incohérence territoriale : la province sélectionnée n''appartient pas au pays sélectionné.';
    END IF;

    v_clean_city := NULLIF(TRIM(p_city), '');

    -- 6. Détection et rejet explicite de toute entité préexistante en conflit (Sécurité anti-écrasement)
    IF EXISTS (SELECT 1 FROM public.companies WHERE created_by = v_caller_id) THEN
        RAISE EXCEPTION 'Conflit : une entreprise agricole est déjà associée à ce compte.';
    END IF;

    IF EXISTS (SELECT 1 FROM public.resellers WHERE id = v_caller_id) THEN
        RAISE EXCEPTION 'Conflit : un profil revendeur est déjà associé à ce compte.';
    END IF;

    -- 7. Branchement selon le rôle choisi
    IF p_role = 'company' THEN
        v_clean_company_name := NULLIF(TRIM(p_company_name), '');
        IF v_clean_company_name IS NULL THEN
            RAISE EXCEPTION 'La dénomination de l''entreprise est obligatoire.';
        END IF;

        -- Génération déterministe et unique du slug
        v_company_slug := LOWER(REGEXP_REPLACE(v_clean_company_name, '[^a-zA-Z0-9]+', '-', 'g'));
        v_company_slug := TRIM(BOTH '-' FROM v_company_slug);
        IF v_company_slug = '' THEN
            v_company_slug := 'entreprise';
        END IF;
        v_company_slug := v_company_slug || '-' || SUBSTRING(v_caller_id::text, 1, 6);

        -- Insertion de l'entreprise agricole (Le trigger AFTER INSERT crée automatiquement le membership 'owner')
        INSERT INTO public.companies (
            name, slug, description, address, phone, email,
            country_id, province_id, city, created_by
        ) VALUES (
            v_clean_company_name,
            v_company_slug,
            NULLIF(TRIM(p_company_description), ''),
            NULLIF(TRIM(p_company_address), ''),
            -- MP-2 (décision du propriétaire du 2026-12-03) : companies.phone est le numéro PUBLIC de la
            -- Société, indépendant du numéro privé du compte (profiles.phone) : plus aucun repli.
            NULLIF(TRIM(p_company_phone), ''),
            -- MP-2 (décision du propriétaire du 2026-12-03) : companies.email est l'adresse PUBLIQUE de
            -- contact, saisie par la Société depuis son profil ; l'adresse de connexion n'y est plus copiée.
            NULL,
            p_country_id,
            p_province_id,
            v_clean_city,
            v_caller_id
        ) RETURNING id INTO v_new_company_id;

    ELSIF p_role = 'reseller' THEN
        v_clean_business_name := COALESCE(NULLIF(TRIM(p_business_name), ''), v_profile.full_name);
        -- MP-2 (S-05, BR-RES-04) : type explicite et valide obligatoire ; aucun repli 'wholesaler'.
        -- Message du Web (src/lib/utils/resellerType.ts, RESELLER_TYPE_REQUIRED).
        v_reseller_type := NULLIF(TRIM(p_reseller_type), '');
        IF v_reseller_type IS NULL
           OR v_reseller_type NOT IN ('wholesaler', 'semi_wholesaler', 'retailer', 'processor') THEN
            RAISE EXCEPTION 'Veuillez sélectionner votre type d''activité de distribution (Grossiste, Demi-grossiste, Détaillant ou Transformateur agroalimentaire).';
        END IF;

        -- Insertion du profil revendeur professionnel (Sans écrasement silencieux)
        INSERT INTO public.resellers (
            id, business_name, country_id, province_id, city, delivery_address, reseller_type
        ) VALUES (
            v_caller_id,
            v_clean_business_name,
            p_country_id,
            p_province_id,
            v_clean_city,
            NULLIF(TRIM(p_delivery_address), ''),
            v_reseller_type
        );
    END IF;

    -- 8. Mise à jour transactionnelle du profil vers le rôle définitif et le statut completed
    -- Enregistre également intended_role = p_role si elle était NULL (cas libre finalisé)
    UPDATE public.profiles 
    SET role = p_role, 
        onboarding_status = 'completed',
        intended_role = COALESCE(intended_role, p_role)
    WHERE id = v_caller_id;

    -- 9. Retour d'information structuré
    RETURN jsonb_build_object(
        'success', TRUE,
        'role', p_role,
        'onboarding_status', 'completed',
        'intended_role', COALESCE(v_profile.intended_role, p_role),
        'company_id', v_new_company_id
    );
END;
$function$;

-- Droits inchangés (CREATE OR REPLACE les conserve ; réaffirmés comme en 027).
REVOKE ALL ON FUNCTION public.complete_user_onboarding(varchar, uuid, uuid, varchar, varchar, text, text, varchar, varchar, varchar, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.complete_user_onboarding(varchar, uuid, uuid, varchar, varchar, text, text, varchar, varchar, varchar, text) TO authenticated;
