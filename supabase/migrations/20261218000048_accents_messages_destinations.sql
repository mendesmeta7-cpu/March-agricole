-- ============================================================================
-- ⚠️  MIGRATION NON APPLIQUÉE — AUTORISATION EXPLICITE REQUISE AVANT TOUTE EXÉCUTION
-- ============================================================================
-- 048 — Accents des messages de report de date et de date limite des destinations.
-- Préparée le 2026-12-18 (ADR-106). Défaut relevé pendant la recette G3-1 (T-10, 2026-12-15) : les
-- messages et notifications venaient sans accents de la base, et le Web comme le mobile les
-- affichent tels quels.
--
-- Fonctions redéfinies à l'identique, textes seuls corrigés (aucune logique, aucun droit, aucun type
-- de notification modifié ; corps d'origine vérifiés égaux à ceux de l'essai le 2026-12-18) :
--   * update_destination_arrival_date : définition de la 030 ;
--   * update_destination_order_deadline : définition de la 032.
-- Les notifications déjà envoyées gardent leur texte d'origine.
-- Tests du dépôt adaptés pour accepter les deux graphies (business_rules_032, g3_1_ecritures_mobile).
-- Retour arrière : 20261218000048_accents_messages_destinations.rollback.sql (textes d'origine).
-- ============================================================================

SET LOCAL lock_timeout = '5s';

CREATE OR REPLACE FUNCTION public.update_destination_arrival_date(
    p_destination_id uuid,
    p_new_arrival_date date,
    p_new_order_deadline date DEFAULT NULL::date
)
RETURNS TABLE(success boolean, notified_resellers_count integer, message text)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $function$
DECLARE
    v_dest RECORD; v_campaign RECORD; v_product_name VARCHAR(255); v_old_date DATE; v_order RECORD; v_count INT := 0;
BEGIN
    IF auth.uid() IS NULL THEN
        RAISE EXCEPTION 'Authentification requise.';
    END IF;

    SELECT * INTO v_dest FROM public.campaign_destinations WHERE id = p_destination_id FOR UPDATE;
    IF NOT FOUND THEN RAISE EXCEPTION 'Destination introuvable'; END IF;

    SELECT c.*, p.name AS product_name INTO v_campaign
    FROM public.campaigns c JOIN public.products p ON p.id = c.product_id
    WHERE c.id = v_dest.campaign_id;

    IF NOT (public.is_company_member_or_creator(v_campaign.company_id) OR COALESCE(public.current_user_role(), '') = 'admin') THEN
        RAISE EXCEPTION 'Action non autorisée';
    END IF;

    v_old_date := v_dest.expected_arrival_date;
    v_product_name := v_campaign.product_name;

    UPDATE public.campaign_destinations
    SET previous_arrival_date = v_old_date,
        expected_arrival_date = p_new_arrival_date,
        order_deadline_date = COALESCE(p_new_order_deadline, order_deadline_date),
        updated_at = NOW()
    WHERE id = p_destination_id;

    UPDATE public.orders
    SET expected_arrival_date_snapshot = p_new_arrival_date, updated_at = NOW()
    WHERE destination_id = p_destination_id AND status IN ('pending', 'confirmed', 'preparing', 'ready');

    FOR v_order IN
        SELECT DISTINCT o.id AS order_id, o.order_number, o.reseller_id
        FROM public.orders o
        WHERE o.destination_id = p_destination_id AND o.status IN ('pending', 'confirmed', 'preparing', 'ready')
    LOOP
        INSERT INTO public.notifications(user_id, type, title, message, related_entity_type, related_entity_id, action_url)
        VALUES (v_order.reseller_id, 'DATE_ARRIVEE_MODIFIEE',
            'Arrivée de ' || v_product_name || ' à ' || v_dest.city_name || ' modifiée',
            'La date prévue d''arrivée de votre commande ' || v_order.order_number || ' à ' || v_dest.city_name
                || ' a été reportée du ' || TO_CHAR(v_old_date, 'DD/MM/YYYY') || ' au ' || TO_CHAR(p_new_arrival_date, 'DD/MM/YYYY') || '.',
            'order', v_order.order_id, '/dashboard/reseller/orders/' || v_order.order_id);
        v_count := v_count + 1;
    END LOOP;

    INSERT INTO public.audit_logs(actor_id, action, entity_type, entity_id, details)
    VALUES (auth.uid(), 'DESTINATION_ARRIVAL_DATE_UPDATED', 'campaign_destination', p_destination_id,
        jsonb_build_object('campaign_id', v_dest.campaign_id, 'city_name', v_dest.city_name,
            'old_date', v_old_date, 'new_date', p_new_arrival_date,
            'new_order_deadline', p_new_order_deadline, 'notified_orders', v_count));

    RETURN QUERY SELECT TRUE, v_count,
        'Date d''arrivée pour ' || v_dest.city_name || ' modifiée avec succès (' || v_count || ' revendeur(s) notifié(s)).';
END;
$function$;

CREATE OR REPLACE FUNCTION public.update_destination_order_deadline(
    p_destination_id uuid,
    p_new_deadline_date date
)
RETURNS TABLE(success boolean, notified_resellers_count integer, message text)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $function$
DECLARE
    v_dest RECORD; v_campaign RECORD; v_old_deadline DATE; v_order RECORD; v_count INT := 0; v_is_closing BOOLEAN;
BEGIN
    IF auth.uid() IS NULL THEN
        RAISE EXCEPTION 'Authentification requise.';
    END IF;

    SELECT * INTO v_dest FROM public.campaign_destinations WHERE id = p_destination_id FOR UPDATE;
    IF NOT FOUND THEN RAISE EXCEPTION 'Destination introuvable'; END IF;

    SELECT c.*, p.name AS product_name INTO v_campaign
    FROM public.campaigns c JOIN public.products p ON p.id = c.product_id
    WHERE c.id = v_dest.campaign_id;

    IF NOT (public.is_company_member_or_creator(v_campaign.company_id) OR COALESCE(public.current_user_role(), '') = 'admin') THEN
        RAISE EXCEPTION 'Action non autorisée';
    END IF;

    v_old_deadline := v_dest.order_deadline_date;
    v_is_closing := (p_new_deadline_date IS NOT NULL AND p_new_deadline_date < (now() AT TIME ZONE 'UTC')::date);

    UPDATE public.campaign_destinations
    SET order_deadline_date = p_new_deadline_date, updated_at = NOW()
    WHERE id = p_destination_id;

    IF v_is_closing THEN
        FOR v_order IN
            SELECT DISTINCT o.id AS order_id, o.order_number, o.reseller_id
            FROM public.orders o
            WHERE o.destination_id = p_destination_id AND o.status IN ('pending', 'confirmed', 'preparing', 'ready')
        LOOP
            INSERT INTO public.notifications(user_id, type, title, message, related_entity_type, related_entity_id, action_url)
            VALUES (v_order.reseller_id, 'DESTINATION_FERMEE',
                'Offre commerciale fermée à ' || v_dest.city_name,
                'Les commandes pour la destination ' || v_dest.city_name || ' sur l''offre ' || v_campaign.title
                    || ' sont désormais clôturées. Votre commande ' || v_order.order_number || ' reste valide.',
                'order', v_order.order_id, '/dashboard/reseller/orders/' || v_order.order_id);
            v_count := v_count + 1;
        END LOOP;
    END IF;

    INSERT INTO public.audit_logs(actor_id, action, entity_type, entity_id, details)
    VALUES (auth.uid(), 'DESTINATION_DEADLINE_UPDATED', 'campaign_destination', p_destination_id,
        jsonb_build_object('campaign_id', v_dest.campaign_id, 'city_name', v_dest.city_name,
            'old_deadline', v_old_deadline, 'new_deadline', p_new_deadline_date,
            'is_closing', v_is_closing, 'notified_orders', v_count));

    RETURN QUERY SELECT TRUE, v_count,
        CASE WHEN v_is_closing THEN 'Destination FERMÉE. ' || v_count || ' revendeur(s) notifié(s).'
             ELSE 'Date limite mise à jour.' END;
END;
$function$;
