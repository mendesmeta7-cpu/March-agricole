-- ============================================================================
-- ⚠️  MIGRATION NON APPLIQUÉE — AUTORISATION EXPLICITE REQUISE AVANT TOUTE EXÉCUTION
-- ============================================================================
-- 050 — Lot UX 4B : tendance agrégée des demandes pour le tableau de bord d'une société.
-- Préparée le 2026-12-18 (ADR-106). Décisions du propriétaire (2026-12-18), « oui aux quatre » :
--   D1 : calcul agrégé qui lit au-delà de la RLS, avec vérification stricte du rôle, accès minimal
--        aux données et tests de sécurité avant validation ;
--   D2 : une demande dont la période souhaitée est dépassée n'est pas comptée comme active ;
--   D3 : périmètre = demandes générales non adressées à une société + demandes adressées à la
--        société (ciblées sur elle ou sur une de ses productions) ; jamais une demande adressée à
--        une autre société (plan du 07/11 : « D3 Inclure les demandes adressées à d'autres sociétés ?
--        Non ») ;
--   D4 : fenêtre de 6 mois (le mois en cours et les 5 précédents, comme le graphique actuel).
--
-- POURQUOI : le graphique lit aujourd'hui les demandes une par une, sous la RLS (au plus 500, actives
-- seulement) : l'historique des demandes générales clôturées lui est invisible, et au-delà de 500 il
-- sous-compte. La fonction renvoie des agrégats seulement.
--
-- public.company_demand_trend(p_company_id) — SECURITY DEFINER, search_path vide :
--   * appelant : compte connecté, rôle « company » (current_user_role) ET membre ou créateur de la
--     société demandée ; sinon refus 42501 (revendeur, administrateur, autre société) ; anon : aucun
--     droit d'exécution ;
--   * sortie, par périmètre (« historique » = tous statuts ; « actives » = statut active et période
--     non dépassée), mois (AAAA-MM), produit et unité : nombre de demandes et quantité totale.
--     Aucun identifiant de demande, de revendeur ni de province ; aucune conversion d'unité (BR-FIN-04) ;
--   * mois et « aujourd'hui » dans le fuseau de la province de la société (D-12, Z1). Fuseau non
--     renseigné : UTC, pour ce calcul d'affichage seulement (aucune écriture n'en dépend) — à
--     confirmer (point signalé dans le rapport du lot).
-- Retour arrière : 20261218000050_ux4b_tendance_demandes.rollback.sql (suppression de la fonction ;
-- à faire seulement si aucun Web déployé ne l'appelle).
-- ============================================================================

SET LOCAL lock_timeout = '5s';

CREATE OR REPLACE FUNCTION public.company_demand_trend(p_company_id uuid)
RETURNS TABLE (
    perimetre text,
    mois text,
    product_id uuid,
    product_name text,
    unit text,
    demand_count bigint,
    total_quantity numeric
)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $function$
#variable_conflict use_column
DECLARE
    v_uid uuid := auth.uid();
    v_timezone text;
    v_zone text;
    v_today date;
    v_debut date;
BEGIN
    IF v_uid IS NULL THEN
        RAISE EXCEPTION 'Authentification requise.' USING ERRCODE = '42501';
    END IF;
    IF p_company_id IS NULL
       OR COALESCE(public.current_user_role(), '') <> 'company'
       OR NOT public.is_company_member_or_creator(p_company_id) THEN
        RAISE EXCEPTION 'Accès réservé aux membres de la société.' USING ERRCODE = '42501';
    END IF;

    SELECT pr.timezone INTO v_timezone
    FROM public.companies c
    JOIN public.provinces pr ON pr.id = c.province_id
    WHERE c.id = p_company_id;

    v_zone := COALESCE(v_timezone, 'UTC');
    v_today := public.local_date_at(v_zone, now());
    v_debut := (date_trunc('month', v_today::timestamp) - interval '5 months')::date;

    RETURN QUERY
    WITH perimetre_societe AS (
        SELECT d.status AS statut, d.target_period_end AS fin_periode, d.product_id AS produit,
               d.unit AS unite, d.quantity AS quantite,
               to_char(d.created_at AT TIME ZONE v_zone, 'YYYY-MM') AS mois_local
        FROM public.demands d
        WHERE (d.created_at AT TIME ZONE v_zone)::date >= v_debut
          AND (
              -- Accès minimal (D1) : une demande générale adressée à une autre société est exclue,
              -- même si la politique demands_select la laisse lisible (constat consigné, ADR-106).
              (d.demand_type = 'general' AND d.target_company_id IS NULL)
              OR d.target_company_id = p_company_id
              OR EXISTS (SELECT 1 FROM public.productions p
                         WHERE p.id = d.production_id AND p.company_id = p_company_id)
          )
    )
    SELECT x.nom::text, s.mois_local, s.produit, pr.name::text, s.unite::text,
           count(*)::bigint, sum(s.quantite)
    FROM perimetre_societe s
    CROSS JOIN (VALUES ('historique'), ('actives')) AS x(nom)
    JOIN public.products pr ON pr.id = s.produit
    WHERE x.nom = 'historique'
       OR (s.statut = 'active' AND (s.fin_periode IS NULL OR s.fin_periode >= v_today))
    GROUP BY x.nom, s.mois_local, s.produit, pr.name, s.unite
    ORDER BY 1, 2, 4, 5;
END;
$function$;

REVOKE ALL ON FUNCTION public.company_demand_trend(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.company_demand_trend(uuid) TO authenticated;

COMMENT ON FUNCTION public.company_demand_trend(uuid) IS
    'Lot UX 4B (D1–D4) : agrégats mensuels des demandes du périmètre d''une société (générales + adressées à elle), 6 mois, historique et actives ; membres de la société seulement ; aucune donnée individuelle.';
