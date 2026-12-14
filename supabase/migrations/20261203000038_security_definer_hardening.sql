-- ============================================================================
-- ⚠️  MIGRATION NON APPLIQUÉE — AUTORISATION EXPLICITE REQUISE AVANT TOUTE EXÉCUTION
-- ============================================================================
-- Préparée le 2026-12-03 (revue des fonctions SECURITY DEFINER, mission A ; rapport :
-- docs/revue-security-definer-propositions.md). Rangée dans supabase/pending/ : ni
-- `supabase db push` ni `supabase migration up` ne la lisent.
--
-- Objet : fermer les fuites d'information relevées par la revue, sans changer aucun parcours
-- légitime du Web ni du mobile :
--   §1 S-09   reseller_has_order_* : faux pour l'identifiant d'un autre revendeur et pour anon ;
--   §2 S-10   get_campaign_stock_summary : membres de la société et administration seulement ;
--   §3 OBS-2  create_order_from_demand_response : statut et prix plus révélés à un tiers ;
--   §4 OBS-3  demand_response_target_is_valid : aucune réponse détaillée hors de la société ;
--   §5 OBS-4  lookup_order_for_delivery : jeton du QR plus renvoyé (facultatif, voir le rapport) ;
--   §6 OBS-1  guard_campaign_business_rules : appartenance vérifiée avant toute lecture.
-- Chaque fonction est redéfinie par CREATE OR REPLACE à partir de son code en production
-- (identique au dépôt, lot 0.2c) ; seules les lignes marquées « 038 » changent. Signatures,
-- types de retour, propriétaire et droits EXECUTE sont conservés.
--
-- Place dans l'ordre (feuille de route § 9.3 ; vérification : docs/pilotage-missions-A-B.md § 10.1) :
-- après G1 (G0, C1, 034, 037, 035), avec MP-6, et AVANT MP-5 : MP-5 modifie aussi
-- guard_campaign_business_rules ; appliquée après elle, la 038 effacerait sa borne B5 (et
-- inversement). Si l'ordre change, régénérer la 038 depuis la définition alors en production.
-- Avant l'option R-2 de MP-6 (search_path = '') : la 038 rétablit public, pg_temp sur ses fonctions.
-- Indépendante de W1, W2 et du mobile : aucun client ne lit le jeton renvoyé par la société ni
-- n'appelle get_campaign_stock_summary (Web : fonction getCampaignAvailableStock sans appel).
--
-- Application, une fois l'autorisation donnée :
--   1. sauvegarde du jour (kit A) ; relire les définitions (relevé 04) et conserver le résultat ;
--   2. déplacer ce fichier dans supabase/migrations/ sans le renommer, puis l'appliquer par la
--      procédure du projet (une autorisation pour cette seule migration) ; ligne d'historique (ADR-040) ;
--   3. exécuter supabase/tests/security_definer_hardening_038_test.sql sur une base locale
--      (banc du kit) — jamais sur Supabase : il crée des lignes d'essai, annulées à la fin ;
--   4. contrôles en production, lecture seule ou comptes d'essai : flux et fiches de production
--      d'un revendeur inchangés ; proposition d'une société et commande depuis une proposition ;
--      création d'une campagne ; recherche d'une commande par numéro et confirmation de livraison.
--
-- Retour arrière : 20261203000038_security_definer_hardening.rollback.sql (définitions d'origine).
-- Répétée sur le banc du kit (34 migrations du dépôt) le 2026-12-03 : voir le rapport.
-- ============================================================================

-- ---------------------------------------------------------------------------
-- §1 S-09 — reseller_has_order_on_company_product
-- (définition de départ : 20260925000021_fix_rls_infinite_recursion.sql)
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.reseller_has_order_on_company_product(p_company_product_id UUID, p_reseller_id UUID)
RETURNS BOOLEAN AS $$
    -- 038 (S-09) : réponse pour l'appelant seulement (les politiques passent auth.uid()) ;
    -- strictement faux pour l'identifiant d'un autre revendeur et pour anon (auth.uid() nul).
    SELECT COALESCE(p_reseller_id = auth.uid(), false) AND EXISTS (
        SELECT 1 FROM public.productions p
        LEFT JOIN public.campaigns c ON c.production_id = p.id
        LEFT JOIN public.orders o ON (o.production_id = p.id OR o.campaign_id = c.id)
        WHERE p.company_product_id = p_company_product_id
          AND o.reseller_id = p_reseller_id
    );
$$ LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public, pg_temp;

-- ---------------------------------------------------------------------------
-- §1 S-09 — reseller_has_order_or_demand_on_production
-- (définition de départ : 20260925000021_fix_rls_infinite_recursion.sql)
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.reseller_has_order_or_demand_on_production(p_production_id UUID, p_reseller_id UUID)
RETURNS BOOLEAN AS $$
    -- 038 (S-09) : réponse pour l'appelant seulement (les politiques passent auth.uid()) ;
    -- strictement faux pour l'identifiant d'un autre revendeur et pour anon (auth.uid() nul).
    SELECT COALESCE(p_reseller_id = auth.uid(), false) AND (
        EXISTS (
            SELECT 1 FROM public.orders o
            LEFT JOIN public.campaigns c ON c.id = o.campaign_id
            WHERE (o.production_id = p_production_id OR c.production_id = p_production_id)
              AND o.reseller_id = p_reseller_id
        )
        OR EXISTS (
            SELECT 1 FROM public.demands d
            WHERE d.production_id = p_production_id
              AND d.reseller_id = p_reseller_id
        )
    );
$$ LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public, pg_temp;

-- ---------------------------------------------------------------------------
-- §2 S-10 — get_campaign_stock_summary
-- (définition de départ : 20261102000031_business_rules_a3_a13.sql)
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.get_campaign_stock_summary(p_campaign_id uuid)
RETURNS TABLE(marketable_quantity numeric, reserved_quantity numeric, available_quantity numeric)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $function$
DECLARE
    v_marketable NUMERIC(12,2);
    v_reserved NUMERIC(12,2);
    v_company_id UUID;
BEGIN
    IF auth.uid() IS NULL THEN
        RAISE EXCEPTION 'Authentification requise.';
    END IF;

    SELECT c.marketable_quantity, c.company_id INTO v_marketable, v_company_id
    FROM public.campaigns c
    WHERE c.id = p_campaign_id;

    -- 038 (S-10) : volumes réservés aux membres de la société de la campagne et à l'administration.
    -- Même message qu'une campagne inexistante : l'existence de l'identifiant n'est pas révélée.
    IF NOT FOUND
       OR (NOT public.is_company_member(v_company_id)
           AND COALESCE(public.current_user_role(), '') <> 'admin') THEN
        RAISE EXCEPTION 'Campagne introuvable (%)', p_campaign_id;
    END IF;

    v_reserved := public.get_campaign_consumed_quantity(p_campaign_id);

    RETURN QUERY SELECT v_marketable, v_reserved, (v_marketable - v_reserved)::NUMERIC(12,2);
END;
$function$;

-- ---------------------------------------------------------------------------
-- §3 OBS-2 — create_order_from_demand_response
-- (définition de départ : 20261102000031_business_rules_a3_a13.sql)
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.create_order_from_demand_response(
    p_reseller_id uuid,
    p_demand_response_id uuid,
    p_quantity numeric,
    p_delivery_province_id uuid,
    p_delivery_city character varying DEFAULT NULL::character varying,
    p_delivery_address text DEFAULT NULL::text,
    p_notes text DEFAULT NULL::text,
    p_expected_unit_price numeric DEFAULT NULL::numeric
)
RETURNS TABLE(order_id uuid, order_number character varying, total_amount numeric, reserved_quantity numeric)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $function$
DECLARE
    v_response RECORD;
    v_demand RECORD;
    v_production RECORD;
    v_new_order_id UUID;
    v_order_number VARCHAR;
    v_total_amount NUMERIC(14,2);
    v_company_owner_id UUID;
    v_production_available NUMERIC(12,2);
BEGIN
    IF auth.uid() IS NULL THEN
        RAISE EXCEPTION 'Authentification requise pour passer commande.';
    END IF;
    IF auth.uid() <> p_reseller_id AND COALESCE(public.current_user_role(), '') <> 'admin' THEN
        RAISE EXCEPTION 'Accès refusé : vous ne pouvez pas commander pour un autre revendeur.';
    END IF;
    IF NOT EXISTS (SELECT 1 FROM public.profiles WHERE id = p_reseller_id AND role = 'reseller') THEN
        RAISE EXCEPTION 'Seuls les revendeurs enregistrés peuvent passer commande.';
    END IF;

    IF p_quantity IS NULL OR p_quantity <= 0 THEN
        RAISE EXCEPTION 'La quantité commandée doit être strictement supérieure à zéro.';
    END IF;

    SELECT * INTO v_response
    FROM public.demand_responses
    WHERE id = p_demand_response_id
    FOR UPDATE;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Proposition commerciale introuvable (ID: %).', p_demand_response_id;
    END IF;

    -- 038 (OBS-2) : appartenance de la demande contrôlée AVANT le statut et le prix de la
    -- proposition, qui ne sont donc plus révélés à un revendeur étranger à la demande.
    SELECT * INTO v_demand
    FROM public.demands
    WHERE id = v_response.demand_id;

    IF NOT FOUND OR v_demand.reseller_id <> p_reseller_id THEN
        RAISE EXCEPTION 'Cette proposition ne correspond pas à votre demande initiale.';
    END IF;

    IF v_response.status NOT IN ('proposed', 'accepted') THEN
        RAISE EXCEPTION 'Cette proposition n''est plus disponible pour commande (Statut : %).', v_response.status;
    END IF;

    IF v_response.unit_price IS NULL OR v_response.unit_price <= 0 THEN
        RAISE EXCEPTION 'Cette proposition ne comporte pas de prix unitaire valide.';
    END IF;

    -- Le revendeur commande au prix qu'il a vu : si la société a modifié sa
    -- proposition entre-temps, la commande est refusée.
    IF p_expected_unit_price IS NOT NULL AND p_expected_unit_price <> v_response.unit_price THEN
        RAISE EXCEPTION 'Le prix de cette proposition a été modifié par la société (% au lieu de %).',
            v_response.unit_price, p_expected_unit_price;
    END IF;

    SELECT * INTO v_production
    FROM public.productions
    WHERE id = v_response.production_id
    FOR UPDATE;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'La production proposée par la société est introuvable.';
    END IF;

    IF v_production.company_id <> v_response.company_id THEN
        RAISE EXCEPTION 'La production proposée n''appartient pas à la société émettrice.';
    END IF;

    IF p_quantity > v_response.proposed_quantity THEN
        RAISE EXCEPTION 'La quantité demandée (%) excède la quantité proposée par la société (%).',
            p_quantity, v_response.proposed_quantity;
    END IF;

    -- A3 : volume engagé par les campagnes ouvertes + réservations hors de ces campagnes
    v_production_available := v_production.expected_quantity - public.get_production_committed_quantity(v_production.id, NULL);
    IF p_quantity > v_production_available THEN
        RAISE EXCEPTION 'Stock disponible insuffisant sur la production (Disponible : %, Demande : %)',
            v_production_available, p_quantity;
    END IF;

    v_total_amount := ROUND(p_quantity * v_response.unit_price, 2)::NUMERIC(14,2);

    v_order_number := 'CMD-DEM-' || TO_CHAR(NOW(), 'YYYYMMDD') || '-' || UPPER(SUBSTRING(gen_random_uuid()::text, 1, 8));

    INSERT INTO public.orders (
        order_number, reseller_id, company_id, campaign_id, origin_type, demand_response_id,
        production_id, total_amount, currency, delivery_province_id, delivery_city,
        delivery_address, status, notes
    ) VALUES (
        v_order_number, p_reseller_id, v_response.company_id, NULL, 'demand_response', v_response.id,
        v_production.id, v_total_amount, COALESCE(v_response.currency, 'USD'), p_delivery_province_id, p_delivery_city,
        p_delivery_address, 'pending', p_notes
    ) RETURNING id INTO v_new_order_id;

    INSERT INTO public.order_items (order_id, product_id, quantity, unit, unit_price, subtotal)
    VALUES (v_new_order_id, v_production.product_id, p_quantity,
            COALESCE(v_response.unit, v_production.unit), v_response.unit_price, v_total_amount);

    INSERT INTO public.stock_reservations (campaign_id, production_id, order_id, quantity, status)
    VALUES (NULL, v_production.id, v_new_order_id, p_quantity, 'active');

    UPDATE public.demand_responses
    SET status = 'ordered', updated_at = NOW()
    WHERE id = v_response.id;

    UPDATE public.demands
    SET status = 'converted', updated_at = NOW()
    WHERE id = v_demand.id;

    SELECT created_by INTO v_company_owner_id
    FROM public.companies
    WHERE id = v_response.company_id;

    IF v_company_owner_id IS NOT NULL THEN
        INSERT INTO public.notifications (user_id, type, title, message, related_entity_type, related_entity_id, action_url)
        VALUES (
            v_company_owner_id,
            'COMMANDE_CREEE',
            'Nouvelle commande suite à votre proposition',
            'Le revendeur a validé une commande de ' || p_quantity || ' ' || COALESCE(v_response.unit, 'tonne') || ' sur votre production.',
            'order',
            v_new_order_id,
            '/dashboard/company/orders/' || v_new_order_id
        );
    END IF;

    INSERT INTO public.audit_logs (actor_id, action, entity_type, entity_id, details)
    VALUES (
        auth.uid(),
        'ORDER_CREATED_FROM_DEMAND_RESPONSE',
        'order',
        v_new_order_id,
        jsonb_build_object(
            'demand_response_id', v_response.id,
            'reseller_id', p_reseller_id,
            'production_id', v_production.id,
            'quantity', p_quantity,
            'unit_price', v_response.unit_price,
            'total_amount', v_total_amount
        )
    );

    RETURN QUERY SELECT v_new_order_id, v_order_number, v_total_amount, p_quantity::NUMERIC(12,2);
END;
$function$;

-- ---------------------------------------------------------------------------
-- §4 OBS-3 — demand_response_target_is_valid
-- (définition de départ : 20261101000030_security_hardening.sql)
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.demand_response_target_is_valid(
    p_production_id uuid, p_company_id uuid, p_demand_id uuid)
RETURNS text
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $function$
BEGIN
    -- 038 (OBS-3) : seul un membre ou le créateur de la société, ou l'administration, obtient une
    -- réponse détaillée. Tout autre appelant reçoit la même première réponse, quels que soient les
    -- identifiants : rien n'est révélé. Le déclencheur INVOKER guard_demand_response_write garde son
    -- droit d'exécution (la politique d'insertion exige déjà l'appartenance à la société).
    IF auth.uid() IS NOT NULL
       AND COALESCE(public.current_user_role(), '') <> 'admin'
       AND NOT public.is_company_member_or_creator(p_company_id) THEN
        RETURN 'La production proposée doit appartenir à votre exploitation.';
    END IF;

    IF p_production_id IS NULL OR NOT EXISTS (
        SELECT 1 FROM public.productions p WHERE p.id = p_production_id AND p.company_id = p_company_id
    ) THEN
        RETURN 'La production proposée doit appartenir à votre exploitation.';
    END IF;
    IF NOT EXISTS (SELECT 1 FROM public.demands d WHERE d.id = p_demand_id AND d.status = 'active') THEN
        RETURN 'Cette demande n''est plus ouverte aux propositions.';
    END IF;
    -- Même produit que celui demandé (règle déjà appliquée par l'application)
    IF NOT EXISTS (
        SELECT 1 FROM public.demands d JOIN public.productions p ON p.id = p_production_id
        WHERE d.id = p_demand_id AND p.product_id = d.product_id
    ) THEN
        RETURN 'La production sélectionnée ne correspond pas au produit demandé.';
    END IF;
    -- Une demande ciblée (sur une production ou une société) n'accepte que la société visée
    IF NOT EXISTS (
        SELECT 1 FROM public.demands d
        WHERE d.id = p_demand_id
          AND (
                (d.target_company_id IS NULL AND d.production_id IS NULL)
             OR d.target_company_id = p_company_id
             OR EXISTS (SELECT 1 FROM public.productions dp
                        WHERE dp.id = d.production_id AND dp.company_id = p_company_id)
          )
    ) THEN
        RETURN 'Cette demande est adressée à une autre exploitation.';
    END IF;
    RETURN NULL;
END;
$function$;

-- ---------------------------------------------------------------------------
-- §5 OBS-4 (facultatif) — lookup_order_for_delivery
-- (définition de départ : 20261101000030_security_hardening.sql)
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.lookup_order_for_delivery(p_identifier text)
RETURNS TABLE(order_id uuid, order_number character varying, qr_code_token character varying, status character varying,
    total_amount numeric, currency character varying, created_at timestamp with time zone,
    delivered_at timestamp with time zone, delivered_quantity numeric, delivery_notes text,
    delivery_province_name character varying, delivery_city character varying, delivery_address text,
    reseller_id uuid, reseller_business_name character varying, company_id uuid, company_name character varying,
    campaign_title character varying, production_title character varying, total_ordered_quantity numeric,
    unit character varying, items jsonb)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $function$
DECLARE
    v_clean_identifier TEXT;
    v_order_company_id UUID;
    v_order_id UUID;
BEGIN
    IF auth.uid() IS NULL THEN
        RETURN;
    END IF;

    IF p_identifier IS NULL OR TRIM(p_identifier) = '' THEN
        RETURN;
    END IF;

    v_clean_identifier := TRIM(p_identifier);

    SELECT o.id, o.company_id
    INTO v_order_id, v_order_company_id
    FROM public.orders o
    WHERE o.order_number = v_clean_identifier
       OR o.qr_code_token = v_clean_identifier
       OR (v_clean_identifier ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' AND o.id = v_clean_identifier::UUID)
    LIMIT 1;

    IF v_order_id IS NULL THEN
        RETURN;
    END IF;

    -- Étanchéité multi-société : membre ou créateur de l'entreprise de la commande
    -- (corrige aussi la résolution « LIMIT 1 » fragile pour un utilisateur multi-entreprises)
    IF COALESCE(public.current_user_role(), '') <> 'admin'
       AND NOT public.is_company_member_or_creator(v_order_company_id) THEN
        RETURN;
    END IF;

    RETURN QUERY
    SELECT
        o.id AS order_id,
        o.order_number,
        -- 038 (OBS-4, facultatif) : le jeton du QR de retrait n'est plus renvoyé à la société
        -- (BR-ORD-07). Colonne conservée, à NULL, pour la compatibilité des clients déployés.
        NULL::character varying AS qr_code_token,
        o.status,
        o.total_amount,
        o.currency,
        o.created_at,
        o.delivered_at,
        o.delivered_quantity,
        o.delivery_notes,
        p.name AS delivery_province_name,
        o.delivery_city,
        o.delivery_address,
        r.id AS reseller_id,
        r.business_name AS reseller_business_name,
        c.id AS company_id,
        COALESCE(c.name, o.company_name_snapshot) AS company_name,
        COALESCE(camp.title, o.campaign_title_snapshot) AS campaign_title,
        COALESCE(prod.title, o.production_title_snapshot) AS production_title,
        COALESCE(SUM(oi.quantity), 0)::NUMERIC(12,2) AS total_ordered_quantity,
        COALESCE(MAX(oi.unit), 'tonne')::VARCHAR AS unit,
        COALESCE(
            jsonb_agg(
                jsonb_build_object(
                    'product_id', oi.product_id,
                    'product_name', COALESCE(pr.name, oi.product_name_snapshot, 'Produit'),
                    'quantity', oi.quantity,
                    'unit', oi.unit,
                    'unit_price', oi.unit_price,
                    'subtotal', oi.subtotal
                )
            ) FILTER (WHERE oi.id IS NOT NULL),
            '[]'::jsonb
        ) AS items
    FROM public.orders o
    JOIN public.companies c ON c.id = o.company_id
    JOIN public.resellers r ON r.id = o.reseller_id
    LEFT JOIN public.provinces p ON p.id = o.delivery_province_id
    LEFT JOIN public.campaigns camp ON camp.id = o.campaign_id
    LEFT JOIN public.productions prod ON prod.id = o.production_id OR prod.id = camp.production_id
    LEFT JOIN public.order_items oi ON oi.order_id = o.id
    LEFT JOIN public.products pr ON pr.id = oi.product_id
    WHERE o.id = v_order_id
    GROUP BY
        o.id, o.order_number, o.qr_code_token, o.status, o.total_amount, o.currency,
        o.created_at, o.delivered_at, o.delivered_quantity, o.delivery_notes,
        p.name, o.delivery_city, o.delivery_address,
        r.id, r.business_name, c.id, c.name, camp.title, prod.title,
        o.company_name_snapshot, o.campaign_title_snapshot, o.production_title_snapshot;
END;
$function$;

-- ---------------------------------------------------------------------------
-- §6 OBS-1 — guard_campaign_business_rules
-- (définition de départ : 20261103000032_business_rules_d1_d7_stock.sql)
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.guard_campaign_business_rules()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $function$
DECLARE
    v_production_status text;
    v_expected numeric;
    v_committed numeric;
    v_old_open boolean := FALSE;
    v_new_open boolean;
    v_reopening boolean := FALSE;
    v_end_date_expired boolean := FALSE;
    v_today date := (now() AT TIME ZONE 'UTC')::date;
    v_actor jsonb;
BEGIN
    -- 038 (OBS-1) : ce déclencheur passe avant trg_guard_campaign_consistency et avant le contrôle
    -- RLS (WITH CHECK). L'appartenance de l'appelant et celle de la production sont vérifiées AVANT
    -- toute lecture du statut ou des volumes de la production : ils ne sont plus révélés dans un
    -- message d'erreur à une autre société. Sans utilisateur (tâche planifiée, opération technique),
    -- le contrôle de l'appelant est sans objet.
    IF auth.uid() IS NOT NULL
       AND COALESCE(public.current_user_role(), '') <> 'admin'
       AND NOT public.is_company_member(NEW.company_id) THEN
        RAISE EXCEPTION 'Vous ne pouvez gérer que les campagnes de votre exploitation.'
            USING ERRCODE = 'insufficient_privilege';
    END IF;
    IF NOT EXISTS (SELECT 1 FROM public.productions p
                   WHERE p.id = NEW.production_id AND p.company_id = NEW.company_id) THEN
        RAISE EXCEPTION 'La production d''une campagne doit appartenir à la même exploitation.';
    END IF;

    v_new_open := public.is_campaign_effectively_open(NEW.status, NEW.end_date, NEW.id);
    IF TG_OP = 'UPDATE' THEN
        v_old_open := public.is_campaign_effectively_open(OLD.status, OLD.end_date, OLD.id);
        -- Réouverture = campagne close (completed) remise dans un statut ouvert,
        -- ou campagne au statut ouvert mais effectivement expirée qui redevient ouverte.
        v_reopening := (OLD.status = 'completed' AND NEW.status IN ('draft', 'active', 'paused'))
                    OR (OLD.status IN ('draft', 'active', 'paused') AND NOT v_old_open AND v_new_open);
    END IF;

    -- A12 — une campagne annulée n'est jamais réactivée
    IF TG_OP = 'UPDATE' AND OLD.status = 'cancelled' AND NEW.status IS DISTINCT FROM 'cancelled' THEN
        RAISE EXCEPTION 'Une campagne annulée ne peut pas être réactivée.';
    END IF;

    -- ADR-047 — une campagne terminée ne revient qu'à son statut d'origine
    IF TG_OP = 'UPDATE' AND OLD.status = 'completed' AND NEW.status IN ('draft', 'active', 'paused')
       AND NEW.status IS DISTINCT FROM COALESCE(OLD.status_before_completion, 'active') THEN
        RAISE EXCEPTION 'Une campagne terminée ne peut revenir qu''à son statut précédent (%).',
            COALESCE(OLD.status_before_completion, 'active');
    END IF;

    -- ADR-047 — statut d'origine : toute valeur transmise est ignorée
    IF TG_OP = 'INSERT' THEN
        NEW.status_before_completion := NULL;
    ELSIF NEW.status = 'completed' AND OLD.status IS DISTINCT FROM 'completed' THEN
        NEW.status_before_completion := OLD.status;
    ELSIF NEW.status = 'completed' THEN
        NEW.status_before_completion := OLD.status_before_completion;
    ELSE
        NEW.status_before_completion := NULL;
    END IF;

    -- ADR-047 — aucun administrateur, aucune opération non identifiée
    IF v_reopening THEN
        v_actor := public.authorize_campaign_reopening(NEW.company_id);
    END IF;

    -- D2 — production récoltée exigée à la création (même en brouillon), au
    --      changement de production, à toute activation / réactivation, et à toute
    --      réouverture sans changement de statut (BR-CMP-09 : ex. campagne 'active'
    --      expirée par sa date générale, rouverte par une nouvelle date)
    IF TG_OP = 'INSERT'
       OR NEW.production_id IS DISTINCT FROM OLD.production_id
       OR (NEW.status IN ('active', 'paused') AND NEW.status IS DISTINCT FROM OLD.status)
       OR v_reopening THEN
        SELECT p.status INTO v_production_status FROM public.productions p WHERE p.id = NEW.production_id;
        IF v_production_status IS DISTINCT FROM 'harvested' THEN
            RAISE EXCEPTION 'Une campagne ne peut être créée ou ouverte que sur une production récoltée (statut actuel de la production : %).',
                COALESCE(v_production_status, 'inconnu');
        END IF;
    END IF;

    IF TG_OP = 'UPDATE' THEN
        v_end_date_expired := OLD.end_date IS NOT NULL AND OLD.end_date < v_today;

        -- D5 / D6 — si l'expiration vient de la date générale, une nouvelle date est
        -- obligatoire. Toute modification de date à la réouverture, ou de la date
        -- d'une campagne déjà expirée par sa date, respecte D5. (C3 : si la date
        -- générale est encore valide, la réouverture n'exige pas de la prolonger.)
        IF (v_reopening AND v_end_date_expired)
           OR (v_reopening AND NEW.end_date IS DISTINCT FROM OLD.end_date)
           OR (v_end_date_expired AND NEW.end_date IS DISTINCT FROM OLD.end_date) THEN
            IF NEW.end_date IS NULL OR NEW.end_date < v_today THEN
                RAISE EXCEPTION 'Réouverture : la nouvelle date de fin est obligatoire et doit être au moins égale à aujourd''hui.';
            END IF;
            IF OLD.end_date IS NOT NULL AND NEW.end_date <= OLD.end_date THEN
                RAISE EXCEPTION 'Réouverture : la nouvelle date de fin doit être strictement postérieure à l''ancienne (%).',
                    to_char(OLD.end_date, 'DD/MM/YYYY');
            END IF;
        END IF;

        -- A12-bis / C3 — une réouverture doit aboutir à une campagne réellement
        -- ouverte : si toutes les destinations sont expirées, au moins une date
        -- limite doit avoir été reportée (reopen_campaign le fait dans la même
        -- transaction, avant cette mise à jour).
        IF OLD.status = 'completed' AND NEW.status IN ('draft', 'active', 'paused') AND NOT v_new_open THEN
            RAISE EXCEPTION 'Réouverture impossible : toutes les destinations sont expirées. Reportez au moins une date limite de destination.';
        END IF;
    END IF;

    -- A3 (+ C2) — volume engagé contrôlé quand la campagne devient ou reste
    -- effectivement ouverte avec un engagement nouveau ou accru.
    IF v_new_open AND (
           TG_OP = 'INSERT'
        OR NOT v_old_open
        OR NEW.production_id IS DISTINCT FROM OLD.production_id
        OR NEW.marketable_quantity > OLD.marketable_quantity) THEN
        SELECT p.expected_quantity INTO v_expected
        FROM public.productions p WHERE p.id = NEW.production_id FOR UPDATE;

        v_committed := public.get_production_committed_quantity(NEW.production_id, NEW.id);
        IF v_committed + NEW.marketable_quantity > v_expected THEN
            RAISE EXCEPTION 'Volume insuffisant sur la production : % déjà engagé(s) sur % ; disponible pour cette campagne : %.',
                v_committed, v_expected, GREATEST(v_expected - v_committed, 0);
        END IF;
    END IF;

    -- ADR-047 — journal écrit après tous les contrôles (une réouverture = une ligne ;
    -- un report qui rouvre seul est journalisé au §6, et n'arrive donc pas ici)
    IF v_reopening THEN
        INSERT INTO public.audit_logs (actor_id, action, entity_type, entity_id, details)
        VALUES (auth.uid(), 'CAMPAIGN_REOPENED', 'campaign', NEW.id,
            v_actor || jsonb_build_object('previous_status', OLD.status, 'new_status', NEW.status,
                'old_end_date', OLD.end_date, 'new_end_date', NEW.end_date));
    END IF;

    RETURN NEW;
END;
$function$;
