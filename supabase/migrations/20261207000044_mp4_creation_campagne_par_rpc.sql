-- ============================================================================
-- ⚠️  MIGRATION NON APPLIQUÉE — AUTORISATION EXPLICITE REQUISE AVANT TOUTE EXÉCUTION
-- ============================================================================
-- MP-4 de la feuille de route (§ 8.4 ; S-07), préparée le 2026-12-07. Rangée dans supabase/pending/ :
-- ni `supabase db push` ni `supabase migration up` ne la lisent. Numéro de version provisoire, à
-- renuméroter selon l'ordre réel d'application.
--
-- Objet : créer une campagne, ses zones de livraison, ses destinations et leurs dépôts EN UNE SEULE
-- TRANSACTION, par une fonction commune au Web (createCampaignAction, W2) et au mobile
-- (CompanyCampaignService.create). Aujourd'hui, createCampaignAction enchaîne quatre insertions puis
-- la notification, sans transaction : une panne entre deux insertions laisse une campagne sans
-- destinations ni dépôts (S-07, audit ADR-084).
--
-- public.create_campaign_with_destinations(p_production_id, p_fields, p_province_ids, p_destinations)
--   SECURITY INVOKER, comme update_campaign_with_destinations (032) : les politiques RLS de l'appelant
--   (campaigns_manage, campaign_delivery_zones_manage, campaign_destinations_all_owner,
--   campaign_depots_all_owner) et TOUS les déclencheurs de campagne s'appliquent comme pour une
--   écriture directe ; la fonction n'ouvre donc aucun droit nouveau, elle en ajoute des contrôles.
--   search_path vide, noms qualifiés ; EXECUTE à authenticated seulement.
--
-- Contrôles (mêmes messages que createCampaignAction, src/lib/actions/campaigns.ts, sans règle
-- inventée), dans l'ordre du Web : authentification ; société de l'appelant ; production fournie ;
-- titre (3 caractères) ; quantité et prix strictement positifs ; quantité minimale (B5 : vide → 1,
-- strictement positive, au plus la quantité mise en vente ; messages de campaignMinOrder.ts) ; dates
-- (début obligatoire, ni début ni fin dans le passé, fin après le début ; date UTC comme le Web et la
-- 032, ADR-047 ; D-12 non tranchée) ; destinations et dépôts (validateDestinations) ; dates des
-- destinations ; au moins une destination ou une province ; production de la société ; production
-- récoltée (D2, libellé français du statut comme le Web) ; pays de la société.
-- Restent l'autorité, par les déclencheurs déjà en production : volume disponible (A3, y compris pour
-- un brouillon : is_campaign_effectively_open compte les brouillons), production récoltée (D2),
-- cohérence production / produit / unité (C-4), appartenance (038 § 6 si elle est appliquée), borne B5
-- (MP-5 si elle est appliquée), règles des destinations (032 § 6).
-- Notification des revendeurs (notify_resellers_on_campaign_opened, 030) DANS la même transaction
-- quand le statut initial est « active » : si elle échoue, rien n'est créé.
--
-- Écarts assumés avec le comportement actuel du Web (tous plus stricts, aucun nouveau droit) :
--   * rôle : « company » seulement. Le Web ne lit pas le rôle (un compte sans société est refusé par
--     « Aucune entreprise agricole associée à votre compte. », repris ici pour tout autre rôle).
--     L'administration garde son droit d'écriture directe actuel (campaigns_manage) : D-27 n'est pas
--     tranchée ici ;
--   * statut initial : « draft » ou « active » seulement (les deux seuls proposés par le formulaire du
--     Web et du mobile). Message nouveau, à valider avec l'autorisation d'application :
--     « Statut initial invalide : une campagne est créée en brouillon ou ouverte (active). » ;
--   * devise : contrôlée avant l'écriture, avec le message que le Web affiche déjà pour la contrainte
--     chk_campaigns_currency (030) ;
--   * au plus 200 destinations, avec le message existant de reopen_campaign (032) ;
--   * un créateur de société sans ligne company_members : refusé avec le message que le Web affiche
--     pour le refus RLS (42501) : « Action non autorisée sur cette campagne. » La politique
--     campaigns_manage n'accepte que les membres (008) ; elle n'est pas modifiée ;
--   * données illisibles (nombre ou date mal formés) : « Données de campagne invalides. » (message
--     d'update_campaign_with_destinations, 032), là où le Web échouait à l'insertion.
--
-- MIGRATION D'AJOUT SEULEMENT : aucun droit retiré, aucune politique, aucun déclencheur ni aucune
-- fonction existante modifiés. Le Web déployé (W1) continue d'écrire directement ; le Web W2 appelle
-- d'abord cette fonction (chemin direct si elle est absente) ; le mobile ne crée de campagne que par
-- elle. Fermer ou non l'insertion directe ensuite : D-26 (non proposé ici).
--
-- ORDRE (feuille de route § 9.3 ; pilotage § 16.5) : 038 → MP-6 → MP-2 → MP-5 → MP-3a → MP-4 → (W2)
-- → MP-3b. MP-4 ne redéfinit rien : aucun conflit de texte avec 038, MP-5, MP-6 (vérifié). Elle ne
-- dépend pas techniquement de MP-5 (B5 contrôlée ici à la création) ; MP-5 reste nécessaire pour la
-- modification (update_campaign_with_destinations) et comme filet en base.
-- Essai sur banc local : supabase/tests/mp4_creation_campagne_test.sql (D:\radiza-mission-a\banc-mp4.ps1).
-- Retour arrière : 20261207000044_mp4_creation_campagne_par_rpc.rollback.sql (après retour du Web W2).
-- ============================================================================

-- ---------------------------------------------------------------------------
-- 0. Préconditions : la migration s'arrête, sans rien modifier, si la base n'a pas les fonctions et
--    les déclencheurs sur lesquels la nouvelle fonction s'appuie.
-- ---------------------------------------------------------------------------
DO $$
DECLARE
    v_manque text[] := '{}';
    v_sig text;
    v_trg text;
BEGIN
    FOREACH v_sig IN ARRAY ARRAY[
        'public.current_user_role()',
        'public.is_company_member(uuid)',
        'public.is_company_member_or_creator(uuid)',
        'public.notify_resellers_on_campaign_opened(uuid)',
        'public.update_campaign_with_destinations(uuid, jsonb, uuid[], jsonb)'
    ] LOOP
        IF to_regprocedure(v_sig) IS NULL THEN
            v_manque := v_manque || v_sig;
        END IF;
    END LOOP;
    FOREACH v_trg IN ARRAY ARRAY['trg_guard_campaign_business_rules', 'trg_guard_campaign_consistency'] LOOP
        IF NOT EXISTS (SELECT 1 FROM pg_trigger t
                       WHERE t.tgrelid = 'public.campaigns'::regclass AND t.tgname = v_trg AND NOT t.tgisinternal) THEN
            v_manque := v_manque || v_trg;
        END IF;
    END LOOP;
    IF NOT EXISTS (SELECT 1 FROM pg_trigger t
                   WHERE t.tgrelid = 'public.campaign_destinations'::regclass
                     AND t.tgname = 'trg_guard_campaign_destination_reopening' AND NOT t.tgisinternal) THEN
        v_manque := v_manque || 'trg_guard_campaign_destination_reopening'::text;
    END IF;
    IF array_length(v_manque, 1) IS NOT NULL THEN
        RAISE EXCEPTION 'MP-4 bloquée : objet(s) attendu(s) absent(s) : %. Aucune modification faite.', array_to_string(v_manque, ', ')
            USING ERRCODE = 'undefined_object';
    END IF;
END $$;

-- ---------------------------------------------------------------------------
-- 1. Création atomique d'une campagne (createCampaignAction)
--    p_fields : {title, description, marketable_quantity, unit_price, currency, min_order_quantity,
--                start_date, end_date, availability_period, status}
--    p_province_ids : provinces desservies hors destinations (facultatif ; le Web les déduit aussi des
--                     destinations, comme ici)
--    p_destinations : [{province_id, city_name, expected_arrival_date, order_deadline_date?,
--                       depots: [{name, commune, quartier?, address, complement?}]}]
--    Résultat : identifiant de la campagne créée.
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.create_campaign_with_destinations(
    p_production_id uuid,
    p_fields jsonb,
    p_province_ids uuid[] DEFAULT NULL,
    p_destinations jsonb DEFAULT NULL
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = ''
AS $function$
DECLARE
    v_uid uuid := auth.uid();
    v_today date := (now() AT TIME ZONE 'UTC')::date;
    v_nombre constant text := '^[+-]?([0-9]+([.][0-9]*)?|[.][0-9]+)([eE][+-]?[0-9]+)?$';
    v_date constant text := '^[0-9]{4}-[0-9]{2}-[0-9]{2}$';
    v_raw text;
    v_title text;
    v_description text;
    v_quantity numeric;
    v_price numeric;
    v_currency text;
    v_min_order numeric;
    v_start date;
    v_end date;
    v_period text;
    v_status text;
    v_destinations jsonb;
    v_dest jsonb;
    v_depot jsonb;
    v_i integer := 0;
    v_j integer;
    v_city text;
    v_label text;
    v_cities text[] := '{}';
    v_provinces uuid[] := '{}';
    v_province uuid;
    v_arrival date;
    v_deadline date;
    v_production record;
    v_country_id uuid;
    v_campaign_id uuid;
    v_destination_id uuid;
BEGIN
    -- 1. Appelant : compte connecté, rôle « company », société (membre ou créateur, getCompanyIdForUser)
    IF v_uid IS NULL THEN
        RAISE EXCEPTION 'Vous devez être authentifié pour créer une campagne.';
    END IF;
    IF COALESCE(public.current_user_role(), '') <> 'company'
       OR (NOT EXISTS (SELECT 1 FROM public.company_members cm WHERE cm.user_id = v_uid)
           AND NOT EXISTS (SELECT 1 FROM public.companies co WHERE co.created_by = v_uid)) THEN
        RAISE EXCEPTION 'Aucune entreprise agricole associée à votre compte.';
    END IF;

    -- 2. Lecture des champs (mêmes valeurs par défaut que le Web)
    IF p_fields IS NULL OR jsonb_typeof(p_fields) <> 'object' THEN
        RAISE EXCEPTION 'Données de campagne invalides.';
    END IF;
    v_destinations := COALESCE(p_destinations, '[]'::jsonb);
    IF jsonb_typeof(v_destinations) <> 'array' THEN
        RAISE EXCEPTION 'Le format des destinations transmises est invalide.';
    END IF;
    IF jsonb_array_length(v_destinations) > 200 THEN
        RAISE EXCEPTION 'Trop de destinations transmises.';
    END IF;

    v_title := btrim(COALESCE(p_fields ->> 'title', ''));
    v_description := NULLIF(btrim(p_fields ->> 'description'), '');
    v_raw := btrim(p_fields ->> 'marketable_quantity');
    v_quantity := CASE WHEN v_raw ~ v_nombre THEN v_raw::numeric END;
    v_raw := btrim(p_fields ->> 'unit_price');
    v_price := CASE WHEN v_raw ~ v_nombre THEN v_raw::numeric END;
    v_currency := COALESCE(NULLIF(btrim(p_fields ->> 'currency'), ''), 'USD');
    v_period := NULLIF(btrim(p_fields ->> 'availability_period'), '');
    v_status := COALESCE(NULLIF(btrim(p_fields ->> 'status'), ''), 'draft');
    BEGIN
        v_raw := NULLIF(btrim(p_fields ->> 'start_date'), '');
        IF v_raw IS NOT NULL AND v_raw !~ v_date THEN RAISE invalid_datetime_format; END IF;
        v_start := v_raw::date;
        v_raw := NULLIF(btrim(p_fields ->> 'end_date'), '');
        IF v_raw IS NOT NULL AND v_raw !~ v_date THEN RAISE invalid_datetime_format; END IF;
        v_end := v_raw::date;
    EXCEPTION WHEN invalid_datetime_format OR datetime_field_overflow OR invalid_text_representation THEN
        RAISE EXCEPTION 'Données de campagne invalides.';
    END;

    -- 3. Contrôles des champs (ordre et messages de createCampaignAction)
    IF p_production_id IS NULL THEN
        RAISE EXCEPTION 'L''adossement à une production existante est obligatoire.';
    END IF;
    IF char_length(v_title) < 3 THEN
        RAISE EXCEPTION 'Le titre de la campagne doit comporter au moins 3 caractères.';
    END IF;
    IF v_quantity IS NULL OR v_quantity <= 0 THEN
        RAISE EXCEPTION 'La quantité commercialisée doit être un nombre strictement positif.';
    END IF;
    IF v_price IS NULL OR v_price <= 0 THEN
        RAISE EXCEPTION 'Le prix unitaire doit être un montant strictement positif.';
    END IF;
    -- B5 (campaignMinOrder.ts) : vide → 1 ; strictement positive ; au plus la quantité mise en vente.
    v_raw := NULLIF(btrim(replace(COALESCE(p_fields ->> 'min_order_quantity', ''), ',', '.')), '');
    IF v_raw IS NULL THEN
        v_min_order := 1;
    ELSIF v_raw !~ v_nombre OR v_raw::numeric <= 0 THEN
        RAISE EXCEPTION 'La quantité minimale de commande doit être strictement positive.';
    ELSE
        v_min_order := v_raw::numeric;
    END IF;
    IF v_min_order > v_quantity THEN
        RAISE EXCEPTION 'La quantité minimale de commande ne peut pas dépasser la quantité mise en vente.';
    END IF;
    IF v_currency NOT IN ('CDF', 'USD') THEN
        RAISE EXCEPTION 'Devise non prise en charge : seules les devises CDF et USD sont acceptées.';
    END IF;
    IF v_status NOT IN ('draft', 'active') THEN
        RAISE EXCEPTION 'Statut initial invalide : une campagne est créée en brouillon ou ouverte (active).';
    END IF;
    IF v_start IS NULL THEN
        RAISE EXCEPTION 'La date de début de commercialisation est obligatoire.';
    END IF;
    IF v_start < v_today THEN
        RAISE EXCEPTION 'La date d''ouverture de vente ne peut pas être dans le passé.';
    END IF;
    IF v_end IS NOT NULL AND v_end < v_today THEN
        RAISE EXCEPTION 'La date de clôture ne peut pas être dans le passé.';
    END IF;
    IF v_end IS NOT NULL AND v_end < v_start THEN
        RAISE EXCEPTION 'La date de fin ne peut être antérieure à la date de début.';
    END IF;

    -- 4. Destinations et dépôts (validateDestinations du Web), puis leurs dates
    FOR v_dest IN SELECT e.value FROM jsonb_array_elements(v_destinations) WITH ORDINALITY AS e(value, ord) ORDER BY e.ord LOOP
        v_i := v_i + 1;
        IF jsonb_typeof(v_dest) <> 'object' THEN
            RAISE EXCEPTION 'Le format des destinations transmises est invalide.';
        END IF;
        v_city := btrim(COALESCE(v_dest ->> 'city_name', ''));
        v_label := CASE WHEN v_city = '' THEN 'n°' || v_i ELSE v_city END;
        IF v_city = '' THEN
            RAISE EXCEPTION 'Veuillez renseigner la ville de la destination n°%.', v_i;
        END IF;
        IF btrim(COALESCE(v_dest ->> 'province_id', '')) = '' THEN
            RAISE EXCEPTION 'Veuillez sélectionner la province de la destination %.', v_label;
        END IF;
        IF btrim(COALESCE(v_dest ->> 'expected_arrival_date', '')) = '' THEN
            RAISE EXCEPTION 'Veuillez renseigner la date prévue d''arrivée pour la destination %.', v_label;
        END IF;
        -- Miroir de la contrainte uq_campaign_destinations_city (campaign_id, city_name)
        IF v_city = ANY (v_cities) THEN
            RAISE EXCEPTION 'La ville % figure plusieurs fois parmi les destinations.', v_city;
        END IF;
        v_cities := v_cities || v_city;
        IF jsonb_typeof(v_dest -> 'depots') = 'array' THEN
            v_j := 0;
            FOR v_depot IN SELECT e.value FROM jsonb_array_elements(v_dest -> 'depots') WITH ORDINALITY AS e(value, ord) ORDER BY e.ord LOOP
                v_j := v_j + 1;
                IF btrim(COALESCE(v_depot ->> 'name', '')) = '' THEN
                    RAISE EXCEPTION 'Veuillez renseigner le nom du dépôt n°% à %.', v_j, v_city;
                END IF;
                IF btrim(COALESCE(v_depot ->> 'commune', '')) = '' THEN
                    RAISE EXCEPTION 'Veuillez renseigner la commune du dépôt n°% à %.', v_j, v_city;
                END IF;
                IF btrim(COALESCE(v_depot ->> 'address', '')) = '' THEN
                    RAISE EXCEPTION 'Veuillez renseigner l''adresse (rue, avenue ou marché) du dépôt n°% à %.', v_j, v_city;
                END IF;
            END LOOP;
        END IF;
    END LOOP;

    FOR v_dest IN SELECT e.value FROM jsonb_array_elements(v_destinations) WITH ORDINALITY AS e(value, ord) ORDER BY e.ord LOOP
        v_city := btrim(v_dest ->> 'city_name');
        BEGIN
            v_raw := btrim(v_dest ->> 'expected_arrival_date');
            IF v_raw !~ v_date THEN RAISE invalid_datetime_format; END IF;
            v_arrival := v_raw::date;
            v_raw := NULLIF(btrim(v_dest ->> 'order_deadline_date'), '');
            IF v_raw IS NOT NULL AND v_raw !~ v_date THEN RAISE invalid_datetime_format; END IF;
            v_deadline := v_raw::date;
            v_province := btrim(v_dest ->> 'province_id')::uuid;
        EXCEPTION WHEN invalid_datetime_format OR datetime_field_overflow OR invalid_text_representation THEN
            RAISE EXCEPTION 'Le format des destinations transmises est invalide.';
        END;
        IF v_arrival < v_today THEN
            RAISE EXCEPTION 'La date prévue d''arrivée pour la destination % ne peut pas être dans le passé.', v_city;
        END IF;
        IF v_deadline IS NOT NULL AND v_deadline < v_today THEN
            RAISE EXCEPTION 'La date limite de commande pour la destination % ne peut pas être dans le passé.', v_city;
        END IF;
        IF NOT v_province = ANY (v_provinces) THEN
            v_provinces := v_provinces || v_province;
        END IF;
    END LOOP;

    -- Provinces transmises à part (le Web les ajoute aux provinces des destinations)
    FOREACH v_province IN ARRAY COALESCE(p_province_ids, '{}'::uuid[]) LOOP
        IF v_province IS NOT NULL AND NOT v_province = ANY (v_provinces) THEN
            v_provinces := v_provinces || v_province;
        END IF;
    END LOOP;
    IF array_length(v_provinces, 1) IS NULL THEN
        RAISE EXCEPTION 'Veuillez configurer au moins une destination ou province desservie par cette offre.';
    END IF;

    -- 5. Production : lue sous la RLS de l'appelant, de sa société, récoltée (D2)
    SELECT p.id, p.company_id, p.product_id, p.unit, p.status INTO v_production
    FROM public.productions p WHERE p.id = p_production_id;
    IF NOT FOUND OR NOT public.is_company_member_or_creator(v_production.company_id) THEN
        RAISE EXCEPTION 'La production sélectionnée est introuvable ou n''appartient pas à votre exploitation.';
    END IF;
    -- campaigns_manage (008) n'accepte que les membres : même refus que le Web (42501 traduit).
    IF NOT public.is_company_member(v_production.company_id) THEN
        RAISE EXCEPTION 'Action non autorisée sur cette campagne.';
    END IF;
    IF v_production.status IS DISTINCT FROM 'harvested' THEN
        RAISE EXCEPTION 'Une campagne ne peut être créée ou ouverte que sur une production récoltée (statut actuel de la production : %).',
            CASE v_production.status
                WHEN 'draft' THEN 'brouillon'
                WHEN 'planned' THEN 'planifiée'
                WHEN 'growing' THEN 'en culture'
                WHEN 'harvested' THEN 'récoltée'
                WHEN 'cancelled' THEN 'annulée'
                ELSE COALESCE(v_production.status, 'inconnu')
            END;
    END IF;

    SELECT co.country_id INTO v_country_id FROM public.companies co WHERE co.id = v_production.company_id;
    IF v_country_id IS NULL THEN
        RAISE EXCEPTION 'Pays de rattachement introuvable pour votre exploitation.';
    END IF;

    -- 6. Écritures, toutes dans la transaction de l'appel (déclencheurs et RLS de l'appelant)
    INSERT INTO public.campaigns (
        company_id, production_id, product_id, title, description, marketable_quantity, unit,
        unit_price, currency, min_order_quantity, start_date, end_date, availability_period, status
    ) VALUES (
        v_production.company_id, v_production.id, v_production.product_id, v_title, v_description,
        v_quantity, v_production.unit, v_price, v_currency, v_min_order, v_start, v_end, v_period, v_status
    )
    RETURNING id INTO v_campaign_id;

    INSERT INTO public.campaign_delivery_zones (campaign_id, country_id, province_id)
    SELECT v_campaign_id, v_country_id, prov FROM unnest(v_provinces) AS prov;

    -- Destinations dans l'ordre transmis (toutes ouvertes : aucune date limite passée n'est admise)
    FOR v_dest IN SELECT e.value FROM jsonb_array_elements(v_destinations) WITH ORDINALITY AS e(value, ord) ORDER BY e.ord LOOP
        INSERT INTO public.campaign_destinations (campaign_id, province_id, city_name, expected_arrival_date, order_deadline_date)
        VALUES (v_campaign_id,
                btrim(v_dest ->> 'province_id')::uuid,
                btrim(v_dest ->> 'city_name'),
                btrim(v_dest ->> 'expected_arrival_date')::date,
                NULLIF(btrim(v_dest ->> 'order_deadline_date'), '')::date)
        RETURNING id INTO v_destination_id;

        IF jsonb_typeof(v_dest -> 'depots') = 'array' THEN
            INSERT INTO public.campaign_depots (campaign_destination_id, campaign_id, name, commune, quartier, address, complement)
            SELECT v_destination_id, v_campaign_id,
                   btrim(d.value ->> 'name'), btrim(d.value ->> 'commune'), NULLIF(btrim(d.value ->> 'quartier'), ''),
                   btrim(d.value ->> 'address'), NULLIF(btrim(d.value ->> 'complement'), '')
            FROM jsonb_array_elements(v_dest -> 'depots') WITH ORDINALITY AS d(value, ord)
            ORDER BY d.ord;
        END IF;
    END LOOP;

    -- 7. Notification des revendeurs à l'ouverture, dans la même transaction
    IF v_status = 'active' THEN
        PERFORM public.notify_resellers_on_campaign_opened(v_campaign_id);
    END IF;

    RETURN v_campaign_id;
END;
$function$;

-- ---------------------------------------------------------------------------
-- 2. Droits : exécution réservée aux comptes connectés (§ 8.0, règle 5)
-- ---------------------------------------------------------------------------
REVOKE ALL ON FUNCTION public.create_campaign_with_destinations(uuid, jsonb, uuid[], jsonb) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.create_campaign_with_destinations(uuid, jsonb, uuid[], jsonb) TO authenticated;

COMMENT ON FUNCTION public.create_campaign_with_destinations(uuid, jsonb, uuid[], jsonb) IS
    'MP-4 (S-07) : création atomique d''une campagne, de ses zones, destinations et dépôts ; SECURITY INVOKER (RLS et déclencheurs de l''appelant) ; notification des revendeurs dans la même transaction si « active ».';
