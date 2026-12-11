-- ============================================================================
-- RETOUR ARRIÈRE DE 20261203000041_mp5_min_order_le_marketable.sql — NON APPLIQUÉ
-- ============================================================================
-- Rétablit l'état « 038 appliquée » : garde de la 038 § 6, déclencheur de la 032, sans la
-- contrainte. À exécuter AVANT les retours arrière de MP-6 et de la 038 (ordre inverse de
-- l'application). Autorisation explicite requise.
-- ============================================================================

ALTER TABLE public.campaigns DROP CONSTRAINT IF EXISTS chk_campaign_min_order_le_marketable;

DROP TRIGGER IF EXISTS trg_guard_campaign_business_rules ON public.campaigns;
CREATE TRIGGER trg_guard_campaign_business_rules
    BEFORE INSERT OR UPDATE OF status, production_id, marketable_quantity, end_date, status_before_completion ON public.campaigns
    FOR EACH ROW EXECUTE FUNCTION public.guard_campaign_business_rules();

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

REVOKE ALL ON FUNCTION public.guard_campaign_business_rules() FROM PUBLIC, anon, authenticated;
