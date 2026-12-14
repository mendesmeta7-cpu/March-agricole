-- ============================================================================
-- ⚠️  MIGRATION NON APPLIQUÉE — AUTORISATION EXPLICITE REQUISE AVANT TOUTE EXÉCUTION
-- ============================================================================
-- MP-6 de la feuille de route (§ 8.6), préparée le 2026-12-03. Rangée dans supabase/pending/ :
-- ni `supabase db push` ni `supabase migration up` ne la lisent. Numéro de version provisoire.
--
-- Périmètre : S-12 seulement. S-09 et S-10, d'abord rangés dans MP-6, sont traités par la 038
-- (§ 1 et § 2) ; l'option R-2 (search_path = '') attend D-11 et n'est pas incluse.
--
-- S-12 : `campaign_delivery_zones_select` vaut TRUE depuis la 008 (relevé 01 du 2026-12-03 :
-- condition « true », rôles public). Les zones de livraison de toutes les campagnes, brouillons et
-- campagnes closes compris, sont lisibles par un visiteur sans compte. Correction : même règle que
-- `campaign_destinations_select` (018), elle-même alignée sur `campaigns_select` (017) :
--   campagne active, OU membre de la société, OU administrateur, OU revendeur ayant commandé.
-- La politique `campaign_delivery_zones_manage` (écriture du propriétaire) n'est pas modifiée.
-- Les fonctions qui lisent les zones (réservation, notifications) sont SECURITY DEFINER et ne
-- dépendent pas de cette politique ; update_campaign_with_destinations (INVOKER) écrit les zones
-- par la politique « manage », inchangée.
--
-- Forme (2026-12-13, lot A de la phase 3) : ALTER POLICY au lieu de DROP POLICY + CREATE POLICY.
-- Même résultat (nom, commande SELECT, rôles public, mode permissif conservés ; seule la condition
-- change), sans instruction DROP, que le connecteur execute_sql a refusée en séance 2 (037). Échec
-- franc si la politique n'existe pas. Équivalence prouvée au banc (empreinte identique à celle de la
-- forme d'origine, conservée dans D:\radiza-mission-a\phase3\originaux\).
--
-- ORDRE : 038 → MP-6 → MP-5 (pilotage § 10.1). MP-6 ne touche aucun objet de la 038 ni de MP-5 :
-- elle peut aussi être appliquée seule, à tout moment après G1.
-- Essai : supabase/tests/mp6_zones_visibilite_test.sql ; banc D:\radiza-mission-a\banc-phase3-v2.ps1.
-- Retour arrière : 20261203000040_mp6_zones_livraison_visibilite.rollback.sql.
-- ============================================================================

ALTER POLICY "campaign_delivery_zones_select" ON public.campaign_delivery_zones
    USING (
        EXISTS (
            SELECT 1 FROM public.campaigns c
            WHERE c.id = campaign_delivery_zones.campaign_id
              AND (
                  c.status = 'active'
                  OR public.is_company_member(c.company_id)
                  OR public.current_user_role() = 'admin'
                  OR EXISTS (
                      SELECT 1 FROM public.orders o
                      WHERE o.campaign_id = c.id AND o.reseller_id = auth.uid()
                  )
              )
        )
    );
