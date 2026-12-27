-- ============================================================================
-- ⚠️  MIGRATION NON APPLIQUÉE — AUTORISATION EXPLICITE REQUISE AVANT TOUTE EXÉCUTION
-- ============================================================================
-- 054 — Refus d'une proposition par le revendeur, et propositions successives.
-- Préparée le 2026-12-27 (chantier mobile, ADR-110), corrigée le même jour sur la règle donnée par le
-- propriétaire (ADR-112) : « La Société peut soumettre une nouvelle proposition pour cette même demande
-- après un refus. […] Un ancien refus ne doit pas être écrasé. »
-- Rangée dans supabase/pending/ : ni `supabase db push` ni `supabase migration up` ne la lisent.
--
-- PROPOSITIONS SUCCESSIVES
--   * Une ligne de demand_responses = UNE proposition, avec son identifiant, son statut, ses conditions
--     et ses dates. La règle « une ligne par société et par demande » (uq_demand_company_response, 015)
--     est retirée.
--   * Une proposition TERMINÉE n'est jamais réécrite : refusée par le revendeur (« cancelled » daté),
--     retirée par la société (« refused » avec ses conditions) ou commandée (« ordered »). La
--     proposition suivante est une AUTRE ligne.
--   * Au plus UNE réponse en cours par société et par demande (index unique partiel
--     uq_demand_responses_current) : une proposition en attente ou commandée, ou une demande déclinée sans
--     proposition. Deux envois simultanés ne créent donc jamais deux propositions.
--   * Tant que le revendeur n'a pas décidé, la société modifie sa proposition en attente, comme avant.
--   * Aucun nombre maximal de propositions : aucune limite n'a été décidée.
--
-- POURQUOI UNE FONCTION POUR LE REFUS
--   Le revendeur ne peut rien écrire dans demand_responses : la politique de mise à jour (030) est
--   réservée à la société qui propose. Ouvrir la table au revendeur lui donnerait accès au prix et aux
--   quantités de la société. Une fonction du serveur, qui ne fait que ce refus, est donc indispensable :
--   même modèle que cancel_demand (042) et create_order_from_demand_response (038). AUCUNE POLITIQUE RLS
--   N'EST MODIFIÉE.
--
-- STATUTS : AUCUN STATUT NOUVEAU
--   * « refused » garde son sens : LA SOCIÉTÉ a décliné la demande. Le réutiliser confondrait les deux
--     refus dans l'historique.
--   * « cancelled » existe depuis la 015, est déjà affiché par le Web (« Proposition Annulée ») et n'est
--     posé par aucune fonction (aucune ligne sur l'essai, lecture du 2026-12-27). Il devient l'état final
--     d'une proposition refusée par le revendeur.
--   * reseller_refused_at (date du refus) et reseller_refusal_reason (motif facultatif) disent qui a mis
--     fin à la proposition, quand et pourquoi. Une contrainte les lie au statut « cancelled ».
--
-- OBJETS
--   1. demand_responses : deux colonnes facultatives et une contrainte de cohérence ; contrainte
--      d'unicité remplacée par l'index partiel ci-dessus. Aucune ligne existante n'est modifiée.
--   2. refuse_demand_response(proposition, motif, version vue) — SECURITY DEFINER, search_path vide :
--        - appelant : compte connecté, rôle « reseller », auteur de la demande ; sinon refus. Une
--          proposition étrangère répond comme une proposition inexistante (rien n'est révélé) ;
--        - ligne verrouillée : une acceptation et un refus simultanés ne peuvent pas aboutir tous les
--          deux (create_order_from_demand_response prend le même verrou) ;
--        - seule une proposition « proposed » peut être refusée : la même condition que pour l'accepter ;
--        - version vue (updated_at lu à l'écran, facultative) : si la société a modifié sa proposition
--          entre-temps, rien n'est écrit (même principe que p_expected_unit_price à l'acceptation) ;
--        - déjà refusée : même message, aucun effet, aucune seconde notification (double appui, réseau) ;
--        - la demande et les propositions des autres sociétés ne changent pas ;
--        - société prévenue (créateur et membres, comme notify_company_on_demand_received) par le type
--          DEMANDE_REFUSEE, prévu depuis la 015, déjà libellé sur le Web et le mobile, jamais créé ;
--        - trace dans audit_logs avec les conditions refusées (le motif, texte libre, n'y est pas recopié).
--   3. guard_demand_response_write : redéfinie à l'identique de la 045, plus, pour les appels clients
--      (société et administration comprises) :
--        - une proposition terminée ne peut plus être modifiée ;
--        - la date et le motif du refus ne peuvent pas être écrits directement ;
--        - retirer une proposition ne change que son statut : ses conditions restent dans l'historique ;
--          décliner une demande sans avoir proposé ne porte aucune condition ;
--        - les dates sont celles du serveur : ni antidatées, ni réécrites. Une proposition envoyée après
--          avoir décliné la demande (même ligne, comme avant) prend la date de son envoi.
--
-- ORDRE À RESPECTER
--   Un client qui écrit encore par « upsert » sur (demand_id, company_id) est refusé après cette
--   migration (42P10, aucune ligne écrite) : c'est le cas du Web en ligne et de l'APK Radiza Essai 0.2.0
--   au 2026-12-27. Le code du dépôt (ADR-112) lit la réponse en cours, puis la met à jour ou en crée une :
--   il fonctionne avec ou sans la 054. En production, ce Web doit donc être EN LIGNE AVANT la migration.
-- LIMITE CONNUE : le motif est un texte libre du revendeur ; la suppression d'un compte (053) efface ses
--   notes de demandes et de commandes, pas encore ce motif (décision à prendre).
-- RETOUR ARRIÈRE : 20261227000054_refus_proposition_revendeur.rollback.sql.
-- ESSAI : supabase/tests/refus_proposition_054_test.sql (base locale seulement).
-- ============================================================================

SET LOCAL lock_timeout = '5s';

-- 1. Colonnes du refus, une seule réponse en cours ---------------------------------------------
ALTER TABLE public.demand_responses
    ADD COLUMN IF NOT EXISTS reseller_refused_at TIMESTAMPTZ NULL,
    ADD COLUMN IF NOT EXISTS reseller_refusal_reason TEXT NULL;

ALTER TABLE public.demand_responses
    ADD CONSTRAINT chk_demand_responses_reseller_refusal CHECK (
        (reseller_refused_at IS NULL AND reseller_refusal_reason IS NULL)
        OR (reseller_refused_at IS NOT NULL AND status = 'cancelled'
            AND char_length(COALESCE(reseller_refusal_reason, '')) <= 500)
    );

COMMENT ON COLUMN public.demand_responses.reseller_refused_at IS
    '054 : date du refus par le revendeur, auteur de la demande. Écrite par refuse_demand_response seulement ; NULL = non refusée.';
COMMENT ON COLUMN public.demand_responses.reseller_refusal_reason IS
    '054 : motif facultatif donné par le revendeur (500 caractères au plus), lisible par la société qui a proposé.';

ALTER TABLE public.demand_responses DROP CONSTRAINT uq_demand_company_response;
CREATE UNIQUE INDEX uq_demand_responses_current
    ON public.demand_responses (demand_id, company_id)
    WHERE status IN ('proposed', 'accepted', 'ordered') OR (status = 'refused' AND unit_price IS NULL);

COMMENT ON INDEX public.uq_demand_responses_current IS
    '054 : une seule réponse en cours par société et par demande. Les propositions refusées par le revendeur ou retirées par la société restent, une ligne chacune.';

-- 2. Refus par le revendeur ----------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.refuse_demand_response(
    p_demand_response_id uuid,
    p_reason text DEFAULT NULL,
    p_expected_updated_at timestamptz DEFAULT NULL
)
RETURNS text
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $function$
DECLARE
    v_uid uuid := auth.uid();
    v_reason text := NULLIF(btrim(p_reason), '');
    v_response record;
    v_product text;
BEGIN
    IF v_uid IS NULL THEN
        RAISE EXCEPTION 'Vous devez être connecté pour refuser une proposition.' USING ERRCODE = '42501';
    END IF;
    IF COALESCE(public.current_user_role(), '') <> 'reseller' THEN
        RAISE EXCEPTION 'Seul le revendeur qui a exprimé la demande peut refuser une proposition.' USING ERRCODE = '42501';
    END IF;
    IF char_length(COALESCE(v_reason, '')) > 500 THEN
        RAISE EXCEPTION 'Le motif du refus ne peut pas dépasser 500 caractères.';
    END IF;

    SELECT dr.id, dr.demand_id, dr.company_id, dr.production_id, dr.status, dr.proposed_quantity, dr.unit,
           dr.unit_price, dr.currency, dr.estimated_delivery_date, dr.reseller_refused_at, dr.updated_at,
           d.reseller_id, d.product_id, d.status AS demand_status
    INTO v_response
    FROM public.demand_responses dr
    JOIN public.demands d ON d.id = dr.demand_id
    WHERE dr.id = p_demand_response_id
    FOR UPDATE OF dr;

    -- Appartenance contrôlée avant tout autre message : la proposition d'un autre revendeur n'existe pas
    -- pour l'appelant.
    IF NOT FOUND OR v_response.reseller_id IS DISTINCT FROM v_uid THEN
        RAISE EXCEPTION 'Proposition introuvable.';
    END IF;

    IF v_response.reseller_refused_at IS NOT NULL THEN
        RETURN 'Proposition refusée. La société en est informée.';
    END IF;
    IF v_response.status = 'ordered' THEN
        RAISE EXCEPTION 'Cette proposition a déjà été acceptée : une commande a été créée.';
    END IF;
    IF v_response.status <> 'proposed' THEN
        RAISE EXCEPTION 'Cette proposition n''attend plus de réponse.';
    END IF;
    -- Le revendeur refuse les conditions qu'il a vues, pas une offre modifiée entre-temps.
    IF p_expected_updated_at IS NOT NULL AND p_expected_updated_at <> v_response.updated_at THEN
        RAISE EXCEPTION 'La société vient de modifier cette proposition. Vérifiez ses nouvelles conditions avant de la refuser.';
    END IF;

    UPDATE public.demand_responses
    SET status = 'cancelled', reseller_refused_at = now(), reseller_refusal_reason = v_reason, updated_at = now()
    WHERE id = v_response.id;

    SELECT p.name INTO v_product FROM public.products p WHERE p.id = v_response.product_id;

    INSERT INTO public.notifications (user_id, type, title, message, related_entity_type, related_entity_id, action_url)
    SELECT destinataire.user_id,
           'DEMANDE_REFUSEE',
           'Proposition refusée par le revendeur',
           'Le revendeur a refusé votre proposition' || COALESCE(' pour « ' || v_product || ' »', '') || '.'
               || CASE WHEN v_response.demand_status = 'active' THEN ' Vous pouvez lui envoyer une nouvelle proposition.' ELSE '' END
               || COALESCE(' Motif : ' || v_reason, ''),
           'demand',
           v_response.demand_id,
           '/dashboard/company/demands/' || v_response.demand_id
    FROM (
        SELECT c.created_by AS user_id FROM public.companies c
        WHERE c.id = v_response.company_id AND c.created_by IS NOT NULL
        UNION
        SELECT m.user_id FROM public.company_members m WHERE m.company_id = v_response.company_id
    ) AS destinataire;

    INSERT INTO public.audit_logs (actor_id, action, entity_type, entity_id, details)
    VALUES (
        v_uid,
        'DEMAND_RESPONSE_REFUSED_BY_RESELLER',
        'demand_response',
        v_response.id,
        jsonb_build_object(
            'demand_id', v_response.demand_id,
            'company_id', v_response.company_id,
            'production_id', v_response.production_id,
            'proposed_quantity', v_response.proposed_quantity,
            'unit', v_response.unit,
            'unit_price', v_response.unit_price,
            'currency', v_response.currency,
            'estimated_delivery_date', v_response.estimated_delivery_date
        )
    );

    RETURN 'Proposition refusée. La société en est informée.';
END;
$function$;

REVOKE ALL ON FUNCTION public.refuse_demand_response(uuid, text, timestamptz) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.refuse_demand_response(uuid, text, timestamptz) TO authenticated;

COMMENT ON FUNCTION public.refuse_demand_response(uuid, text, timestamptz) IS
    '054 : refus d''une proposition par le revendeur, auteur de la demande. Statut « cancelled » avec date et motif, société prévenue, trace dans audit_logs. Rejouée : aucun effet.';

-- 3. Garde des propositions : 045 + propositions terminées figées, colonnes réservées, dates du serveur --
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
        -- 054 : une proposition terminée reste telle quelle dans l'historique ; la suivante est une autre ligne.
        IF OLD.status = 'cancelled' AND v_is_client THEN
            RAISE EXCEPTION '%', CASE WHEN OLD.reseller_refused_at IS NOT NULL
                THEN 'Cette proposition a été refusée par le revendeur et ne peut plus être modifiée.'
                ELSE 'Cette proposition a été annulée et ne peut plus être modifiée.' END;
        END IF;
        IF OLD.status = 'refused' AND OLD.unit_price IS NOT NULL AND v_is_client THEN
            RAISE EXCEPTION 'Votre société a retiré cette proposition : elle ne peut plus être modifiée.';
        END IF;
    END IF;

    IF v_is_client THEN
        -- Les clients ne peuvent poser que 'proposed' ou 'refused'
        -- ('accepted'/'ordered'/'cancelled' sont réservés aux fonctions serveur)
        IF NEW.status NOT IN ('proposed', 'refused') THEN
            RAISE EXCEPTION 'Statut de proposition non autorisé : %', NEW.status;
        END IF;

        -- 054 : date et motif du refus écrits par refuse_demand_response seulement.
        IF NEW.reseller_refused_at IS NOT NULL OR NEW.reseller_refusal_reason IS NOT NULL THEN
            RAISE EXCEPTION 'Le refus d''une proposition appartient au revendeur.';
        END IF;

        -- 054 : dates du serveur, jamais celles du téléphone ou du navigateur (updated_at est tenue par
        -- trg_demand_responses_updated_at à chaque modification).
        IF TG_OP = 'INSERT' THEN
            NEW.created_at := now();
            NEW.updated_at := now();
        ELSIF OLD.status = 'refused' AND NEW.status = 'proposed' THEN
            NEW.created_at := now();
        ELSE
            NEW.created_at := OLD.created_at;
        END IF;

        -- 054 : une réponse « refused » garde les conditions de la proposition retirée, ou n'en porte aucune.
        IF NEW.status = 'refused' THEN
            IF TG_OP = 'UPDATE' AND OLD.status <> 'refused' THEN
                NEW := OLD;
                NEW.status := 'refused';
                NEW.updated_at := now();
            ELSE
                NEW.production_id := NULL;
                NEW.proposed_quantity := NULL;
                NEW.unit_price := NULL;
                NEW.estimated_delivery_date := NULL;
            END IF;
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
