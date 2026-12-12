-- ============================================================================
-- RETOUR ARRIÈRE DE 20261203000040_mp6_zones_livraison_visibilite.sql — NON APPLIQUÉ
-- ============================================================================
-- Rétablit la politique de la 008 (lecture des zones ouverte à tous). Dans l'ordre combiné,
-- à exécuter APRÈS le retour arrière de MP-5 et AVANT celui de la 038. Autorisation explicite requise.
-- ============================================================================

DROP POLICY IF EXISTS "campaign_delivery_zones_select" ON public.campaign_delivery_zones;
CREATE POLICY "campaign_delivery_zones_select" ON public.campaign_delivery_zones
    FOR SELECT USING (TRUE);
