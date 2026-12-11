-- ============================================================================
-- ⚠️  RETOUR ARRIÈRE NON APPLIQUÉ — AUTORISATION EXPLICITE REQUISE
-- ============================================================================
-- Retour arrière de MP-3b : rend l'écriture directe dans public.demands à authenticated, sous les
-- politiques inchangées demands_insert et demands_update (008). anon n'est PAS concerné : la 030 lui
-- a déjà retiré toute écriture (droits avant MP-3b : anon=rm, authenticated=arwdm ; vérifié par
-- l'empreinte des droits sur banc, 2026-12-06). Aucune donnée touchée.
-- ============================================================================
GRANT INSERT, UPDATE ON public.demands TO authenticated;
