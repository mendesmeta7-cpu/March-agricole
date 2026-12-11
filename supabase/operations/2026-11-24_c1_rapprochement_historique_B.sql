-- ============================================================================
-- ⚠️  OPÉRATION NON EXÉCUTÉE — AUTORISATION EXPLICITE REQUISE AVANT TOUTE EXÉCUTION
-- ============================================================================
-- C1 — Rapprochement de l'historique : VARIANTE B (complément, après la variante A)
-- Généré le 2026-11-24 par D:\radiza-securite-p0\outils\generer-rapprochement.mjs à partir de
-- supabase/migrations/ (34 fichiers) et de la cartographie C1 du 2026-11-24 (ADR-076).
--
-- OBJET
--   Inscrire les 5 migrations dont l'application NE PEUT PAS être prouvée, parce que tous leurs
--   effets ont été remplacés par des migrations ultérieures : 011, 012, 013, 020, 025.
--   Elles sont marquées created_by = « rapprochement-2026-11-24 : remplacée, application non prouvée » :
--   l'inscription ne signifie pas qu'elles ont été appliquées, mais qu'elles ne doivent plus
--   jamais l'être (les rejouer remplacerait des fonctions actuelles par des versions anciennes).
--   DÉCISION DU PROPRIÉTAIRE DU PROJET REQUISE avant exécution.
--
-- PRÉREQUIS : variante A exécutée (29 lignes). RÉSULTAT ATTENDU : 34 lignes.
-- Retour arrière : DELETE FROM supabase_migrations.schema_migrations WHERE created_by = 'rapprochement-2026-11-24 : remplacée, application non prouvée';
-- ============================================================================

SET LOCAL lock_timeout = '5s';

DO $pre$
DECLARE
    v_n integer;
BEGIN
    SELECT count(*) INTO v_n FROM supabase_migrations.schema_migrations;
    IF v_n <> 29 OR to_regclass('supabase_migrations.schema_migrations_avant_rapprochement_20261124') IS NULL THEN
        RAISE EXCEPTION 'C1-B : la variante A doit être exécutée d''abord (% lignes).', v_n;
    END IF;
END
$pre$;

INSERT INTO supabase_migrations.schema_migrations (version, name, statements, created_by)
VALUES
    ('20260910000011', 'products_company_management', NULL, 'rapprochement-2026-11-24 : remplacée, application non prouvée'),
    ('20260911000012', 'secure_demands_rls_and_aggregation', NULL, 'rapprochement-2026-11-24 : remplacée, application non prouvée'),
    ('20260915000013', 'enhance_orders_and_reservations_rpc', NULL, 'rapprochement-2026-11-24 : remplacée, application non prouvée'),
    ('20260925000020', 'link_demand_notifications_and_detail', NULL, 'rapprochement-2026-11-24 : remplacée, application non prouvée'),
    ('20261008000025', 'fix_campaign_expiration_and_destinations', NULL, 'rapprochement-2026-11-24 : remplacée, application non prouvée');

DO $post$
DECLARE
    v_n integer;
BEGIN
    SELECT count(*) INTO v_n FROM supabase_migrations.schema_migrations;
    IF v_n <> 34 THEN
        RAISE EXCEPTION 'C1-B : 34 lignes attendues, % trouvées.', v_n;
    END IF;
    RAISE NOTICE 'C1-B : historique complet (34 lignes, dont 5 marquées non prouvées).';
END
$post$;
