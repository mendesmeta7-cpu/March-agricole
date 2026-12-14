-- ============================================================================
-- RETOUR ARRIÈRE DE 20261203000040_mp6_zones_livraison_visibilite.sql — NON APPLIQUÉ
-- ============================================================================
-- Rétablit la condition de la 008 (lecture des zones ouverte à tous). Dans l'ordre de la chaîne,
-- à exécuter APRÈS le retour arrière de MP-5 et de MP-2 (et AVANT celui de la 038 si elle était
-- aussi retirée). Autorisation explicite requise.
-- Forme (2026-12-13) : ALTER POLICY, sans DROP ; résultat identique à la forme d'origine
-- (DROP POLICY + CREATE POLICY ... USING (TRUE)), conservée dans D:\radiza-mission-a\phase3\originaux\.
-- ============================================================================

ALTER POLICY "campaign_delivery_zones_select" ON public.campaign_delivery_zones
    USING (TRUE);
