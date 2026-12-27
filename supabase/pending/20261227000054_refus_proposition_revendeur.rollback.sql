-- ============================================================================
-- ⚠️  RETOUR ARRIÈRE NON APPLIQUÉ — AUTORISATION EXPLICITE REQUISE AVANT TOUTE EXÉCUTION
-- ============================================================================
-- Retour arrière de la 054 (refus d'une proposition par le revendeur, propositions successives).
-- Préparé le 2026-12-27.
--
-- PRÉREQUIS
--   1. Le Web et le mobile qui proposent « Refuser » supportent l'absence de la fonction (l'action
--      disparaît), et leur écriture des propositions fonctionne avec ou sans la 054.
--   2. Aucun refus ni aucune proposition successive n'est enregistré : ils seraient perdus, ou
--      empêcheraient de remettre la contrainte « une ligne par société et par demande ». Sinon, c'est une
--      décision du propriétaire : les contrôles ci-dessous arrêtent le retour arrière.
-- EFFET : fonction, contrainte, index et colonnes retirés ; contrainte d'unicité de la 015 et garde des
-- propositions de la 045 rétablies à l'identique. Empreinte du schéma identique à celle d'avant la 054.
-- Les notifications et les lignes du journal d'audit déjà écrites restent.
-- ============================================================================

SET LOCAL lock_timeout = '5s';

DO $pre$
BEGIN
    IF EXISTS (SELECT 1 FROM public.demand_responses WHERE reseller_refused_at IS NOT NULL) THEN
        RAISE EXCEPTION 'Retour arrière 054 arrêté : des propositions ont été refusées par des revendeurs (décision du propriétaire requise).';
    END IF;
    IF EXISTS (SELECT 1 FROM public.demand_responses GROUP BY demand_id, company_id HAVING count(*) > 1) THEN
        RAISE EXCEPTION 'Retour arrière 054 arrêté : des sociétés ont plusieurs propositions pour une même demande (décision du propriétaire requise).';
    END IF;
END $pre$;

DROP FUNCTION public.refuse_demand_response(uuid, text, timestamptz);

-- Garde des propositions : définition de la 045, recopiée à l'identique.
-- SECURITY INVOKER volontaire : current_user vaut 'authenticated'/'anon' pour un
-- appel client direct, et le propriétaire de la fonction lorsqu'une fonction
-- serveur SECURITY DEFINER (ex. create_order_from_demand_response) écrit.
CREATE OR REPLACE FUNCTION public.guard_demand_response_write()
RETURNS trigger
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = public, pg_temp
AS $function$
DECLARE
    v_is_client BOOLEAN := current_user IN ('anon', 'authenticated');
    v_error TEXT;
    v_timezone TEXT;
    v_today DATE;
BEGIN
    IF TG_OP = 'UPDATE' THEN
        IF NEW.demand_id IS DISTINCT FROM OLD.demand_id OR NEW.company_id IS DISTINCT FROM OLD.company_id THEN
            RAISE EXCEPTION 'La demande et la société d''une proposition ne peuvent pas être modifiées.';
        END IF;
        IF OLD.status = 'ordered' AND v_is_client THEN
            RAISE EXCEPTION 'Cette proposition a déjà été convertie en commande et ne peut plus être modifiée.';
        END IF;
    END IF;

    IF v_is_client THEN
        -- Les clients ne peuvent poser que 'proposed' ou 'refused'
        -- ('accepted'/'ordered'/'cancelled' sont réservés aux fonctions serveur)
        IF NEW.status NOT IN ('proposed', 'refused') THEN
            RAISE EXCEPTION 'Statut de proposition non autorisé : %', NEW.status;
        END IF;

        IF NEW.status = 'proposed' THEN
            IF NEW.unit_price IS NULL OR NEW.unit_price <= 0 OR NEW.proposed_quantity IS NULL OR NEW.proposed_quantity <= 0 THEN
                RAISE EXCEPTION 'Quantité et prix unitaire doivent être strictement positifs.';
            END IF;

            v_error := public.demand_response_target_is_valid(NEW.production_id, NEW.company_id, NEW.demand_id);
            IF v_error IS NOT NULL THEN
                RAISE EXCEPTION '%', v_error;
            END IF;
        END IF;

        -- MP-1 / D-12 (Z1) : date de livraison estimée, contrôlée seulement si elle est posée
        -- ou modifiée ; une mise à jour qui la laisse inchangée n'est jamais refusée à cause d'elle.
        IF NEW.estimated_delivery_date IS NOT NULL
           AND (TG_OP = 'INSERT' OR NEW.estimated_delivery_date IS DISTINCT FROM OLD.estimated_delivery_date) THEN
            SELECT pr.timezone INTO v_timezone
            FROM public.companies c
            JOIN public.provinces pr ON pr.id = c.province_id
            WHERE c.id = NEW.company_id;

            IF v_timezone IS NULL THEN
                RAISE EXCEPTION 'La date de livraison estimée ne peut pas être vérifiée : le fuseau horaire de la province de votre société n''est pas renseigné. Envoyez la proposition sans date ou contactez l''administration.';
            END IF;

            v_today := public.local_date_at(v_timezone, now());
            IF NEW.estimated_delivery_date < v_today THEN
                RAISE EXCEPTION 'La date de livraison estimée ne peut pas être antérieure à aujourd''hui.';
            END IF;
        END IF;
    END IF;

    RETURN NEW;
END;
$function$;

DROP INDEX public.uq_demand_responses_current;
ALTER TABLE public.demand_responses ADD CONSTRAINT uq_demand_company_response UNIQUE (demand_id, company_id);
ALTER TABLE public.demand_responses DROP CONSTRAINT chk_demand_responses_reseller_refusal;
ALTER TABLE public.demand_responses
    DROP COLUMN reseller_refusal_reason,
    DROP COLUMN reseller_refused_at;
