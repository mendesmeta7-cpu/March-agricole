-- ============================================================================
-- ⚠️  MIGRATION NON APPLIQUÉE — AUTORISATION EXPLICITE REQUISE AVANT TOUTE EXÉCUTION
-- ============================================================================
-- 045 — MP-1 : date de livraison estimée d'une proposition (A1), avec la règle de D-12
-- Préparée le 2026-12-18 (lot Web 3b, ADR-106). Rangée dans supabase/pending/ : ni
-- `supabase db push` ni `supabase migration up` ne la lisent. Numéro provisoire.
--
-- DÉCISION D-12 (propriétaire, 2026-12-18) : option Z1 de la feuille de route (§ 8.9).
--   Une date de livraison estimée ne peut pas être antérieure à « aujourd'hui », et
--   « aujourd'hui » est la date locale du fuseau de la province de la société qui propose,
--   jamais la date UTC ni la date de la session. La date du jour est acceptée.
--
-- OBJETS
--   1. provinces.timezone TEXT NULL : nom IANA du fuseau de la province. Aucune valeur posée
--      ici : les fuseaux sont écrits par la migration de données 046, après validation de la
--      répartition par le propriétaire. Un déclencheur refuse un nom absent de
--      pg_timezone_names.
--   2. public.local_date_at(fuseau, instant) : calcul isolé de la date locale (§ 8.9, règle 9),
--      testable à des instants précis sans toucher à l'horloge.
--   3. public.company_local_today(société) : date du jour dans le fuseau de la province de la
--      société, ou NULL si le fuseau manque. Sert aux formulaires Web et mobile pour la date
--      minimale proposée ; la base reste seule juge.
--   4. demand_responses.estimated_delivery_date DATE NULL : facultative. Aucun droit nouveau :
--      l'écriture directe reste réservée par les politiques de la 030.
--   5. guard_demand_response_write : redéfinie à l'identique de la 030 (corps vérifié égal à
--      celui de l'essai le 2026-12-18), plus le contrôle de la date :
--        - appels clients seulement (anon, authenticated), comme les autres contrôles ;
--        - à l'insertion, et à la mise à jour seulement si la date change ;
--        - date nulle acceptée ; fuseau introuvable → refus avec message, aucun fuseau supposé ;
--        - date strictement antérieure à la date locale du jour → refus.
--
-- COMPATIBILITÉ : le Web en service (W3) et le mobile ignorent la nouvelle colonne ; elle reste
-- nulle pour eux. Aucun client qui lit ou écrit la colonne n'est déployé avant cette migration.
-- RETOUR ARRIÈRE : 20261218000045_mp1_date_livraison_estimee.rollback.sql (garde de la 030
-- restaurée ; colonne et fuseaux retirés seulement si aucun client déployé ne les lit).
-- ============================================================================

SET LOCAL lock_timeout = '5s';

-- 1. Fuseau horaire des provinces ---------------------------------------------------------
ALTER TABLE public.provinces ADD COLUMN IF NOT EXISTS timezone TEXT NULL;

COMMENT ON COLUMN public.provinces.timezone IS
    'D-12 (Z1) : nom IANA du fuseau horaire de la province (ex. Africa/Kinshasa). NULL = non renseigné : aucune date locale calculée, aucun fuseau supposé.';

CREATE OR REPLACE FUNCTION public.guard_province_timezone()
RETURNS trigger
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = ''
AS $function$
BEGIN
    IF NEW.timezone IS NOT NULL
       AND NOT EXISTS (SELECT 1 FROM pg_catalog.pg_timezone_names WHERE name = NEW.timezone) THEN
        RAISE EXCEPTION 'Fuseau horaire inconnu : %. Indiquez un nom IANA, par exemple Africa/Kinshasa.', NEW.timezone;
    END IF;
    RETURN NEW;
END;
$function$;

DROP TRIGGER IF EXISTS trg_guard_province_timezone ON public.provinces;
CREATE TRIGGER trg_guard_province_timezone
    BEFORE INSERT OR UPDATE OF timezone ON public.provinces
    FOR EACH ROW EXECUTE FUNCTION public.guard_province_timezone();

-- 2. Calcul isolé de la date locale -------------------------------------------------------
CREATE OR REPLACE FUNCTION public.local_date_at(p_timezone text, p_instant timestamptz)
RETURNS date
LANGUAGE sql
STABLE
SECURITY INVOKER
SET search_path = ''
AS $function$
    -- now() et tout timestamptz désignent un instant absolu : le résultat ne dépend ni du
    -- fuseau de la session ni de celui du client. Fuseau nul → date nulle.
    SELECT CASE WHEN p_timezone IS NULL OR p_instant IS NULL THEN NULL
                ELSE (p_instant AT TIME ZONE p_timezone)::date END;
$function$;

-- 3. Date du jour d'une société -----------------------------------------------------------
CREATE OR REPLACE FUNCTION public.company_local_today(p_company_id uuid)
RETURNS date
LANGUAGE sql
STABLE
SECURITY INVOKER
SET search_path = ''
AS $function$
    -- INVOKER : lecture soumise aux politiques de l'appelant (companies_select_active,
    -- provinces_select_all). Fuseau manquant → NULL.
    SELECT public.local_date_at(pr.timezone, now())
    FROM public.companies c
    JOIN public.provinces pr ON pr.id = c.province_id
    WHERE c.id = p_company_id;
$function$;

REVOKE ALL ON FUNCTION public.guard_province_timezone() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.local_date_at(text, timestamptz) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.local_date_at(text, timestamptz) TO authenticated;
REVOKE ALL ON FUNCTION public.company_local_today(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.company_local_today(uuid) TO authenticated;

COMMENT ON FUNCTION public.local_date_at(text, timestamptz) IS
    'D-12 (Z1) : date locale d''un instant dans un fuseau IANA ; NULL si le fuseau manque.';
COMMENT ON FUNCTION public.company_local_today(uuid) IS
    'D-12 (Z1) : date du jour dans le fuseau de la province de la société ; NULL si le fuseau manque. Date minimale des formulaires ; la garde reste seule juge.';

-- 4. Colonne de la proposition ------------------------------------------------------------
ALTER TABLE public.demand_responses ADD COLUMN IF NOT EXISTS estimated_delivery_date DATE NULL;

COMMENT ON COLUMN public.demand_responses.estimated_delivery_date IS
    'MP-1 (A1) : date de livraison estimée, facultative. Jamais antérieure à la date du jour de la société qui propose (D-12, Z1), contrôlée par guard_demand_response_write.';

-- 5. Garde des propositions : 030 + contrôle de la date --------------------------------------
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
