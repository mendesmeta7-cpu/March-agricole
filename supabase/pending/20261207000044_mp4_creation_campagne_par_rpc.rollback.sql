-- ============================================================================
-- ⚠️  RETOUR ARRIÈRE NON APPLIQUÉ — AUTORISATION EXPLICITE REQUISE
-- ============================================================================
-- Retour arrière de MP-4 (20261207000044_mp4_creation_campagne_par_rpc.sql) : retire la fonction
-- create_campaign_with_destinations. Aucune donnée touchée : les campagnes créées par elle restent.
-- Ordre : redéployer d'abord le Web précédent si le Web W2 l'appelle. Ce n'est pas indispensable : le
-- Web W2 revient seul au chemin direct quand la fonction est absente (PGRST202 ou 42883). Le mobile
-- répond alors « pas encore disponible » pour la création, sans rien écrire.
-- ============================================================================
DROP FUNCTION IF EXISTS public.create_campaign_with_destinations(uuid, jsonb, uuid[], jsonb);
