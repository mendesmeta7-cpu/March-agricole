-- ============================================================================
-- ⚠️  RETOUR ARRIÈRE NON APPLIQUÉ — AUTORISATION EXPLICITE REQUISE AVANT TOUTE EXÉCUTION
-- ============================================================================
-- Retour arrière de la 045 (MP-1, date de livraison estimée ; D-12 Z1). Préparé le 2026-12-18.
--
-- PRÉREQUIS
--   1. Aucun client déployé (Web, mobile) ne lit ni n'écrit demand_responses.estimated_delivery_date
--      ni company_local_today : sinon, le retirer d'abord des clients.
--   2. La 046 (fuseaux des provinces) est annulée : provinces.timezone est vide partout.
--   3. Aucune date de livraison estimée n'est enregistrée ; sinon, leur perte est une décision
--      du propriétaire : le contrôle ci-dessous arrête le retour arrière.
-- EFFET : garde des propositions rétablie à l'identique de la 030 ; fonctions, déclencheur et
-- colonnes de la 045 retirés. Empreinte du schéma identique à celle d'avant la 045.
-- ============================================================================

SET LOCAL lock_timeout = '5s';

DO $pre$
BEGIN
    IF EXISTS (SELECT 1 FROM public.demand_responses WHERE estimated_delivery_date IS NOT NULL) THEN
        RAISE EXCEPTION 'Retour arrière 045 arrêté : des dates de livraison estimées sont enregistrées (décision du propriétaire requise).';
    END IF;
    IF EXISTS (SELECT 1 FROM public.provinces WHERE timezone IS NOT NULL) THEN
        RAISE EXCEPTION 'Retour arrière 045 arrêté : des fuseaux de provinces sont renseignés ; annulez d''abord la 046.';
    END IF;
END $pre$;

-- Garde des propositions : définition de la 030, recopiée à l'identique.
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
    END IF;

    RETURN NEW;
END;
$function$;

ALTER TABLE public.demand_responses DROP COLUMN IF EXISTS estimated_delivery_date;

DROP FUNCTION IF EXISTS public.company_local_today(uuid);
DROP FUNCTION IF EXISTS public.local_date_at(text, timestamptz);
DROP TRIGGER IF EXISTS trg_guard_province_timezone ON public.provinces;
DROP FUNCTION IF EXISTS public.guard_province_timezone();
ALTER TABLE public.provinces DROP COLUMN IF EXISTS timezone;
