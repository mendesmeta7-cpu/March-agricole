-- ============================================================================
-- ⚠️  MIGRATION NON APPLIQUÉE — AUTORISATION EXPLICITE REQUISE AVANT TOUTE EXÉCUTION
-- ============================================================================
-- MP-3a de la feuille de route (§ 8.3, § 8.8 ; S-04 ; BR-DEM-04, BR-DEM-05, BR-GEO-04), préparée le
-- 2026-12-06. Rangée dans supabase/pending/ : ni `supabase db push` ni `supabase migration up` ne la
-- lisent. Numéro de version provisoire, à renuméroter selon l'ordre réel d'application.
--
-- Objet : toute écriture d'un revendeur sur public.demands passe par quatre fonctions qui portent
-- les règles aujourd'hui écrites dans les actions du Web (src/lib/actions/demands.ts) et dans les
-- politiques demands_insert / demands_update (008), avec les MÊMES messages, sans règle inventée :
--   create_general_demand     ← createGeneralDemandAction
--   create_production_demand  ← createProductionDemandAction (BR-DEM-05 : pays de la société lu en base)
--   update_demand             ← updateDemandAction (colonnes modifiées par le Web, et elles seules)
--   cancel_demand             ← cancelDemandAction (transition active → cancelled seulement)
-- La notification des sociétés (notify_company_on_demand_received, 030) est appelée DANS la même
-- transaction : si elle échoue, aucune demande n'est créée (la notification n'est plus un second
-- appel du client).
--
-- MIGRATION D'AJOUT SEULEMENT : aucun droit retiré, aucune politique modifiée. Le Web déployé (W1)
-- continue d'écrire directement ; le Web W2 et le mobile emploieront ces fonctions ; MP-3b retire
-- l'écriture directe après la vérification de W2 (feuille de route § 9.3, n° 11, 13, 14).
--
-- Écarts assumés avec le comportement actuel du Web (tous plus stricts, aucun nouveau droit) :
--   * rôle : « reseller » seulement. Le Web laisse passer « admin », mais la politique demands_insert
--     le refusait déjà (insertion en échec, message générique) ;
--   * produit : il doit être visible du revendeur sous la politique products_select_policy (catalogue
--     global actif, ou produit privé de sa propre société) et actif, comme la lecture faite par le Web ;
--   * production : visibilité de la politique productions_select, puis « publique, en culture ou
--     récoltée » (messages du Web : « Production introuvable. », « … n'accepte pas de demandes … ») ;
--   * pays (BR-DEM-05) : companies.country_id de la société productrice, lisible sous la politique
--     companies_select_active ; sinon le message du Web (PRODUCTION_DEMAND_COUNTRY_MISSING) ;
--   * modification : réservée aux demandes générales (le Web ne propose « Modifier » que pour elles,
--     ResellerDemandCard et ResellerDemandDetailDrawer) ; changer le pays d'une demande sur
--     production contournerait BR-DEM-05. Message nouveau : « Seules les demandes générales peuvent
--     être modifiées. » (à valider avec l'autorisation d'application) ;
--   * annulation : propriétaire seulement (le Web réussissait sans rien faire sur une demande
--     d'autrui) ; demande déjà annulée : sans effet ; convertie ou expirée : refus (message nouveau :
--     « Seules les demandes actives peuvent être annulées. », à valider).
--
-- Fonctions nouvelles : SECURITY DEFINER (l'écriture directe sera retirée par MP-3b), search_path
-- vide, noms qualifiés, EXECUTE à authenticated seulement (§ 8.0, règles 5 et 6).
--
-- DÉPENDANCES : W1 déployé ; politiques réelles de demands = 008 (relevé 01 du 2026-12-03 :
-- demands_insert, demands_select, demands_update) ; notify_company_on_demand_received = 030
-- (relevé 04). Aucune fonction existante n'est redéfinie : pas de conflit avec 038, MP-2, MP-5, MP-6
-- (create_order_from_demand_response, qui passe une demande à « converted », reste inchangée).
-- Essai sur banc local : supabase/tests/mp3_demandes_rpc_test.sql (D:\radiza-mission-a\banc-mp3.ps1 : 34/34 le 2026-12-06).
-- Retour arrière : 20261206000042_mp3a_demandes_par_rpc.rollback.sql (tant qu'aucun client ne les appelle).
-- ============================================================================

-- ---------------------------------------------------------------------------
-- 1. Demande générale (createGeneralDemandAction)
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.create_general_demand(
    p_product_id uuid,
    p_quantity numeric,
    p_unit text,
    p_country_id uuid,
    p_province_id uuid,
    p_city text DEFAULT NULL,
    p_target_period_start date DEFAULT NULL,
    p_target_period_end date DEFAULT NULL,
    p_notes text DEFAULT NULL
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $function$
DECLARE
    v_uid uuid := auth.uid();
    v_id uuid;
BEGIN
    IF v_uid IS NULL THEN
        RAISE EXCEPTION 'Vous devez être connecté pour exprimer une demande.';
    END IF;
    IF COALESCE(public.current_user_role(), '') <> 'reseller' THEN
        RAISE EXCEPTION 'Seuls les revendeurs et acheteurs professionnels peuvent publier une demande.';
    END IF;
    IF p_product_id IS NULL THEN
        RAISE EXCEPTION 'Veuillez sélectionner le produit agricole recherché.';
    END IF;
    IF p_quantity IS NULL OR p_quantity <= 0 THEN
        RAISE EXCEPTION 'La quantité recherchée doit être un nombre strictement positif.';
    END IF;
    IF p_country_id IS NULL OR p_province_id IS NULL THEN
        RAISE EXCEPTION 'Veuillez spécifier la zone géographique (Pays et Province) de livraison souhaitée.';
    END IF;
    IF p_target_period_start IS NOT NULL AND p_target_period_end IS NOT NULL
       AND p_target_period_end < p_target_period_start THEN
        RAISE EXCEPTION 'La date de fin de période souhaitée ne peut pas être antérieure à la date de début.';
    END IF;
    -- Produit visible du revendeur (products_select_policy) et actif (lecture du Web).
    IF NOT EXISTS (
        SELECT 1 FROM public.products p
        WHERE p.id = p_product_id
          AND p.is_active = TRUE
          AND (p.is_global = TRUE
               OR (p.created_by_company_id IS NOT NULL AND public.is_company_member(p.created_by_company_id)))
    ) THEN
        RAISE EXCEPTION 'Le produit sélectionné n''est pas actif dans le catalogue.';
    END IF;

    INSERT INTO public.demands (
        reseller_id, demand_type, product_id, production_id, target_company_id, quantity, unit,
        country_id, province_id, city, target_period_start, target_period_end, notes, status
    ) VALUES (
        v_uid, 'general', p_product_id, NULL, NULL, p_quantity,
        COALESCE(NULLIF(btrim(p_unit), ''), 'tonne'),
        p_country_id, p_province_id, NULLIF(btrim(p_city), ''), p_target_period_start, p_target_period_end,
        NULLIF(btrim(p_notes), ''), 'active'
    )
    RETURNING id INTO v_id;

    -- Notification des sociétés concernées, dans la même transaction.
    PERFORM public.notify_company_on_demand_received(v_id);
    RETURN v_id;
END;
$function$;

-- ---------------------------------------------------------------------------
-- 2. Demande sur une production (createProductionDemandAction ; BR-DEM-05, BR-GEO-04)
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.create_production_demand(
    p_production_id uuid,
    p_quantity numeric,
    p_province_id uuid,
    p_city text DEFAULT NULL,
    p_notes text DEFAULT NULL
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $function$
DECLARE
    v_uid uuid := auth.uid();
    v_production record;
    v_country_id uuid;
    v_id uuid;
BEGIN
    IF v_uid IS NULL THEN
        RAISE EXCEPTION 'Vous devez être connecté pour exprimer une demande.';
    END IF;
    IF COALESCE(public.current_user_role(), '') <> 'reseller' THEN
        RAISE EXCEPTION 'Seuls les revendeurs peuvent faire une demande sur une production.';
    END IF;
    IF p_production_id IS NULL THEN
        RAISE EXCEPTION 'Production de référence manquante.';
    END IF;
    IF p_quantity IS NULL OR p_quantity <= 0 THEN
        RAISE EXCEPTION 'La quantité souhaitée doit être un nombre strictement positif.';
    END IF;

    -- Production visible du revendeur (politique productions_select), sinon « introuvable ».
    SELECT pr.id, pr.company_id, pr.product_id, pr.unit, pr.status, pr.is_public
      INTO v_production
      FROM public.productions pr
     WHERE pr.id = p_production_id
       AND ((pr.is_public = TRUE AND pr.status IN ('planned', 'growing', 'harvested'))
            OR public.is_company_member(pr.company_id)
            OR public.reseller_has_order_or_demand_on_production(pr.id, v_uid));
    IF NOT FOUND THEN
        RAISE EXCEPTION 'Production introuvable.';
    END IF;
    IF NOT (v_production.is_public = TRUE AND v_production.status IN ('growing', 'harvested')) THEN
        RAISE EXCEPTION 'Cette production n''accepte pas de demandes actuellement.';
    END IF;

    -- BR-DEM-05 : pays réellement enregistré pour la société productrice (lisible sous
    -- companies_select_active), sinon refus avec le message du Web.
    SELECT c.country_id INTO v_country_id
      FROM public.companies c
     WHERE c.id = v_production.company_id
       AND (c.is_active = TRUE OR public.is_company_member(c.id));
    IF v_country_id IS NULL THEN
        RAISE EXCEPTION 'Le pays de la société productrice n''est pas renseigné : la demande ne peut pas être créée. La société doit d''abord compléter son profil (pays et province).';
    END IF;

    -- BR-GEO-04 : province choisie par le revendeur, jamais reprise du profil.
    IF p_province_id IS NULL THEN
        RAISE EXCEPTION 'Veuillez spécifier votre province de livraison.';
    END IF;

    INSERT INTO public.demands (
        reseller_id, demand_type, product_id, production_id, target_company_id, quantity, unit,
        country_id, province_id, city, notes, status
    ) VALUES (
        v_uid, 'production', v_production.product_id, v_production.id, v_production.company_id, p_quantity,
        v_production.unit, v_country_id, p_province_id, NULLIF(btrim(p_city), ''), NULLIF(btrim(p_notes), ''), 'active'
    )
    RETURNING id INTO v_id;

    PERFORM public.notify_company_on_demand_received(v_id);
    RETURN v_id;
END;
$function$;

-- ---------------------------------------------------------------------------
-- 3. Modification d'une demande générale active (updateDemandAction)
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.update_demand(
    p_demand_id uuid,
    p_quantity numeric,
    p_unit text,
    p_country_id uuid,
    p_province_id uuid,
    p_city text DEFAULT NULL,
    p_target_period_start date DEFAULT NULL,
    p_target_period_end date DEFAULT NULL,
    p_notes text DEFAULT NULL
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $function$
DECLARE
    v_uid uuid := auth.uid();
    v_demand record;
BEGIN
    IF v_uid IS NULL THEN
        RAISE EXCEPTION 'Vous devez être connecté pour modifier cette demande.';
    END IF;
    IF p_demand_id IS NULL THEN
        RAISE EXCEPTION 'Identifiant de demande manquant.';
    END IF;

    SELECT d.id, d.reseller_id, d.status, d.demand_type INTO v_demand
      FROM public.demands d WHERE d.id = p_demand_id FOR UPDATE;
    IF NOT FOUND OR v_demand.reseller_id <> v_uid THEN
        RAISE EXCEPTION 'Demande introuvable ou vous n''avez pas l''autorisation de la modifier.';
    END IF;
    IF v_demand.status <> 'active' THEN
        RAISE EXCEPTION 'Seules les demandes actives peuvent être modifiées.';
    END IF;
    IF v_demand.demand_type <> 'general' THEN
        RAISE EXCEPTION 'Seules les demandes générales peuvent être modifiées.';
    END IF;
    IF p_quantity IS NULL OR p_quantity <= 0 THEN
        RAISE EXCEPTION 'La quantité recherchée doit être un nombre strictement positif.';
    END IF;
    IF p_country_id IS NULL OR p_province_id IS NULL THEN
        RAISE EXCEPTION 'Veuillez spécifier la zone géographique.';
    END IF;
    IF p_target_period_start IS NOT NULL AND p_target_period_end IS NOT NULL
       AND p_target_period_end < p_target_period_start THEN
        RAISE EXCEPTION 'La date de fin ne peut pas être antérieure à la date de début.';
    END IF;

    -- Colonnes modifiées par le Web, et elles seules (statut, type, produit, production, société
    -- ciblée et auteur ne changent jamais ici).
    UPDATE public.demands
       SET quantity = p_quantity,
           unit = COALESCE(NULLIF(btrim(p_unit), ''), 'tonne'),
           country_id = p_country_id,
           province_id = p_province_id,
           city = NULLIF(btrim(p_city), ''),
           target_period_start = p_target_period_start,
           target_period_end = p_target_period_end,
           notes = NULLIF(btrim(p_notes), ''),
           updated_at = now()
     WHERE id = p_demand_id;
END;
$function$;

-- ---------------------------------------------------------------------------
-- 4. Annulation par l'auteur (cancelDemandAction ; BR-DEM-04 : active → cancelled)
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.cancel_demand(p_demand_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $function$
DECLARE
    v_uid uuid := auth.uid();
    v_demand record;
BEGIN
    IF v_uid IS NULL THEN
        RAISE EXCEPTION 'Non authentifié.';
    END IF;

    SELECT d.id, d.reseller_id, d.status INTO v_demand
      FROM public.demands d WHERE d.id = p_demand_id FOR UPDATE;
    IF NOT FOUND OR v_demand.reseller_id <> v_uid THEN
        RAISE EXCEPTION 'Demande introuvable ou vous n''avez pas l''autorisation de la modifier.';
    END IF;
    IF v_demand.status = 'cancelled' THEN
        RETURN; -- déjà annulée : sans effet (double appui)
    END IF;
    IF v_demand.status <> 'active' THEN
        RAISE EXCEPTION 'Seules les demandes actives peuvent être annulées.';
    END IF;

    UPDATE public.demands SET status = 'cancelled', updated_at = now() WHERE id = p_demand_id;
END;
$function$;

-- ---------------------------------------------------------------------------
-- 5. Droits : exécution réservée aux comptes connectés (§ 8.0, règle 5)
-- ---------------------------------------------------------------------------
REVOKE ALL ON FUNCTION public.create_general_demand(uuid, numeric, text, uuid, uuid, text, date, date, text) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.create_production_demand(uuid, numeric, uuid, text, text) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.update_demand(uuid, numeric, text, uuid, uuid, text, date, date, text) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.cancel_demand(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.create_general_demand(uuid, numeric, text, uuid, uuid, text, date, date, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.create_production_demand(uuid, numeric, uuid, text, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.update_demand(uuid, numeric, text, uuid, uuid, text, date, date, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.cancel_demand(uuid) TO authenticated;

COMMENT ON FUNCTION public.create_general_demand(uuid, numeric, text, uuid, uuid, text, date, date, text) IS
    'MP-3a (S-04) : demande générale d''un revendeur, notification des sociétés dans la même transaction.';
COMMENT ON FUNCTION public.create_production_demand(uuid, numeric, uuid, text, text) IS
    'MP-3a (S-04, BR-DEM-05) : demande sur production, pays de la société productrice lu en base.';
COMMENT ON FUNCTION public.update_demand(uuid, numeric, text, uuid, uuid, text, date, date, text) IS
    'MP-3a (S-04) : modification d''une demande générale active par son auteur, colonnes du Web seulement.';
COMMENT ON FUNCTION public.cancel_demand(uuid) IS
    'MP-3a (S-04, BR-DEM-04) : annulation par l''auteur, active vers cancelled seulement.';
