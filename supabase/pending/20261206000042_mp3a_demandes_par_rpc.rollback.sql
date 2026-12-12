-- ============================================================================
-- ⚠️  RETOUR ARRIÈRE NON APPLIQUÉ — AUTORISATION EXPLICITE REQUISE
-- ============================================================================
-- Retour arrière de MP-3a (20261206000042_mp3a_demandes_par_rpc.sql) : retire les quatre fonctions.
-- À N'EXÉCUTER QUE si aucun client déployé ne les appelle (Web W1 seulement, mobile sans écriture de
-- demandes) et si MP-3b n'est pas appliquée (sinon, plus aucun chemin d'écriture : annuler MP-3b
-- d'abord). Aucune donnée touchée : les demandes créées par ces fonctions restent en place.
-- ============================================================================
DROP FUNCTION IF EXISTS public.create_general_demand(uuid, numeric, text, uuid, uuid, text, date, date, text);
DROP FUNCTION IF EXISTS public.create_production_demand(uuid, numeric, uuid, text, text);
DROP FUNCTION IF EXISTS public.update_demand(uuid, numeric, text, uuid, uuid, text, date, date, text);
DROP FUNCTION IF EXISTS public.cancel_demand(uuid);
