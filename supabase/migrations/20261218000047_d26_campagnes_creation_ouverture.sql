-- ============================================================================
-- ⚠️  MIGRATION NON APPLIQUÉE — AUTORISATION EXPLICITE REQUISE AVANT TOUTE EXÉCUTION
-- ============================================================================
-- 047 — D-26 : campagnes créées par la seule fonction MP-4, ouverture et notification atomiques.
-- Préparée le 2026-12-18 (ADR-106). Décision du propriétaire (2026-12-18) : « interdire les
-- insertions directes et garantir l'ouverture du brouillon et la notification dans une seule
-- opération atomique ».
--
-- POURQUOI UN DÉCLENCHEUR ET PAS UN REVOKE : create_campaign_with_destinations (MP-4, 044) est
-- SECURITY INVOKER ; elle insère avec les droits de l'appelant. Retirer INSERT à authenticated
-- (comme MP-3b pour les demandes) la casserait.
--
-- OBJETS
--   1. guard_campaign_insert_path + trg_campaign_insert_path_guard (BEFORE INSERT) : un appel client
--      (anon, authenticated) ne peut insérer une campagne que depuis MP-4, qui pose le réglage local
--      de transaction radiza.creation_campagne = 'mp4' juste avant son insertion et l'efface juste
--      après. Un client PostgREST ne peut pas poser ce réglage lui-même. Les fonctions serveur
--      (propriétaire postgres) et la maintenance ne sont pas concernées. Le nom du déclencheur le fait
--      passer avant les autres gardes BEFORE INSERT (ordre alphabétique) : une insertion directe est
--      refusée sans révéler les autres contrôles.
--   2. create_campaign_with_destinations : redéfinie à l'identique de la 044 (corps vérifié égal à
--      celui de l'essai le 2026-12-18), plus deux lignes (pose puis effacement du réglage).
--   3. notify_on_campaign_activation + trg_notify_on_campaign_activation : déclencheur de contrainte
--      DIFFÉRÉ (exécuté à la validation de la transaction), AFTER UPDATE OF status, pour toute
--      ouverture aux commandes (statut quelconque → 'active' : ouverture d'un brouillon, reprise après
--      pause, réouverture). Il appelle notify_resellers_on_campaign_opened (030, idempotente : un
--      revendeur n'est notifié qu'une fois par campagne) dans la même transaction que le changement de
--      statut : si la notification échoue, l'ouverture est annulée. Différé pour que les destinations
--      écrites dans la même transaction soient prises en compte. Appels sans utilisateur
--      (auth.uid() nul : maintenance, tâches planifiées) : aucune notification, comme aujourd'hui.
--
-- COMPATIBILITÉ : le Web (W3) et le mobile créent déjà les campagnes par MP-4 (aucune insertion
-- directe, vérifié dans le code le 2026-12-18) et appellent encore la notification après une ouverture :
-- ce second appel devient sans effet (idempotence) et pourra être retiré plus tard. Une création par
-- MP-4 au statut « active » notifie toujours dans MP-4 (insertion, pas mise à jour).
-- RETOUR ARRIÈRE : 20261218000047_d26_campagnes_creation_ouverture.rollback.sql.
-- ============================================================================

SET LOCAL lock_timeout = '5s';

-- 1. Garde du chemin d'insertion ----------------------------------------------------------
CREATE OR REPLACE FUNCTION public.guard_campaign_insert_path()
RETURNS trigger
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = ''
AS $function$
BEGIN
    IF current_user IN ('anon', 'authenticated')
       AND COALESCE(pg_catalog.current_setting('radiza.creation_campagne', true), '') <> 'mp4' THEN
        RAISE EXCEPTION 'Une campagne se crée uniquement par le formulaire de création de campagne.'
            USING ERRCODE = '42501';
    END IF;
    RETURN NEW;
END;
$function$;

DROP TRIGGER IF EXISTS trg_campaign_insert_path_guard ON public.campaigns;
CREATE TRIGGER trg_campaign_insert_path_guard
    BEFORE INSERT ON public.campaigns
    FOR EACH ROW EXECUTE FUNCTION public.guard_campaign_insert_path();

REVOKE ALL ON FUNCTION public.guard_campaign_insert_path() FROM PUBLIC, anon, authenticated;

COMMENT ON FUNCTION public.guard_campaign_insert_path() IS
    'D-26 : un appel client n''insère une campagne que par create_campaign_with_destinations (réglage local radiza.creation_campagne).';

-- 2. MP-4 : définition de la 044 + pose et effacement du réglage ----------------------------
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
    -- D-26 : seule cette fonction peut insérer une campagne (garde trg_campaign_insert_path_guard).
    PERFORM pg_catalog.set_config('radiza.creation_campagne', 'mp4', true);
    INSERT INTO public.campaigns (
        company_id, production_id, product_id, title, description, marketable_quantity, unit,
        unit_price, currency, min_order_quantity, start_date, end_date, availability_period, status
    ) VALUES (
        v_production.company_id, v_production.id, v_production.product_id, v_title, v_description,
        v_quantity, v_production.unit, v_price, v_currency, v_min_order, v_start, v_end, v_period, v_status
    )
    RETURNING id INTO v_campaign_id;
    PERFORM pg_catalog.set_config('radiza.creation_campagne', '', true);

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

-- Droits inchangés (ceux de la 044), réaffirmés.
REVOKE ALL ON FUNCTION public.create_campaign_with_destinations(uuid, jsonb, uuid[], jsonb) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.create_campaign_with_destinations(uuid, jsonb, uuid[], jsonb) TO authenticated;

-- 3. Ouverture et notification dans la même transaction -------------------------------------
CREATE OR REPLACE FUNCTION public.notify_on_campaign_activation()
RETURNS trigger
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = ''
AS $function$
BEGIN
    -- D-26 : notification à la validation de la transaction qui ouvre la campagne. INVOKER : la
    -- fonction de notification (SECURITY DEFINER) vérifie elle-même que l'appelant est membre de la
    -- société ou administrateur. Sans utilisateur (maintenance, tâche planifiée) : rien, comme avant.
    IF auth.uid() IS NOT NULL THEN
        PERFORM public.notify_resellers_on_campaign_opened(NEW.id);
    END IF;
    RETURN NULL;
END;
$function$;

DROP TRIGGER IF EXISTS trg_notify_on_campaign_activation ON public.campaigns;
CREATE CONSTRAINT TRIGGER trg_notify_on_campaign_activation
    AFTER UPDATE OF status ON public.campaigns
    DEFERRABLE INITIALLY DEFERRED
    FOR EACH ROW
    WHEN (OLD.status IS DISTINCT FROM NEW.status AND NEW.status = 'active')
    EXECUTE FUNCTION public.notify_on_campaign_activation();

REVOKE ALL ON FUNCTION public.notify_on_campaign_activation() FROM PUBLIC, anon, authenticated;

COMMENT ON FUNCTION public.notify_on_campaign_activation() IS
    'D-26 : notifie les revendeurs (notify_resellers_on_campaign_opened, idempotente) dans la transaction qui ouvre la campagne aux commandes.';
