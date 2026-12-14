-- ============================================================================
-- ⚠️  MIGRATION NON APPLIQUÉE — AUTORISATION EXPLICITE REQUISE AVANT TOUTE EXÉCUTION
-- ============================================================================
-- MP-3b de la feuille de route (§ 8.3, S-04), préparée le 2026-12-06. Numéro provisoire.
--
-- Objet : fermer l'écriture directe des clients dans public.demands. Après elle, une demande ne se
-- crée, ne se modifie et ne s'annule que par les fonctions de MP-3a ; create_order_from_demand_response
-- (SECURITY DEFINER) continue de passer une demande à « converted ». La lecture (demands_select) et
-- les politiques ne changent pas.
--
-- CONDITIONS, toutes requises (feuille de route § 9.3, n° 14) :
--   * MP-3a appliquée et contrôlée ;
--   * Web W2 déployé et vérifié : plus aucun client déployé n'écrit directement dans demands
--     (les quatre actions de src/lib/actions/demands.ts appellent les fonctions de MP-3a) ;
--   * mobile : écritures des demandes par les mêmes fonctions (services/supabase/demands.ts).
-- Effet de bord connu : l'administration perd la modification directe des demandes par l'API
-- (politique demands_update) ; aucun écran du Web ne l'emploie (vérifié le 2026-12-06).
--
-- Contrôle à la fin : la migration s'arrête (et rien n'est appliqué) si authenticated garde l'un des
-- deux droits. Retour arrière : 20261206000043_mp3b_fermeture_ecriture_directe_demandes.rollback.sql.
-- ============================================================================
DO $$
BEGIN
    IF to_regprocedure('public.create_general_demand(uuid, numeric, text, uuid, uuid, text, date, date, text)') IS NULL
       OR to_regprocedure('public.create_production_demand(uuid, numeric, uuid, text, text)') IS NULL
       OR to_regprocedure('public.update_demand(uuid, numeric, text, uuid, uuid, text, date, date, text)') IS NULL
       OR to_regprocedure('public.cancel_demand(uuid)') IS NULL THEN
        RAISE EXCEPTION 'MP-3b bloquée : MP-3a n''est pas appliquée. Aucune modification faite.';
    END IF;
END $$;

REVOKE INSERT, UPDATE ON public.demands FROM anon, authenticated;

DO $$
BEGIN
    IF has_table_privilege('authenticated', 'public.demands', 'INSERT')
       OR has_table_privilege('authenticated', 'public.demands', 'UPDATE') THEN
        RAISE EXCEPTION 'MP-3b : authenticated garde un droit d''écriture directe sur demands.';
    END IF;
END $$;
