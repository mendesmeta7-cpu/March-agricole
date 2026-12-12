-- ============================================================================
-- ⚠️  OPÉRATION NON EXÉCUTÉE — AUTORISATION EXPLICITE REQUISE AVANT TOUTE EXÉCUTION
-- ============================================================================
-- C1 — RETOUR ARRIÈRE du rapprochement (variantes A et B)
-- Généré le 2026-11-24 par D:\radiza-securite-p0\outils\generer-rapprochement.mjs à partir de
-- supabase/migrations/ (34 fichiers) et de la cartographie C1 du 2026-11-24 (ADR-076).
--
-- Restaure exactement l'historique copié avant le rapprochement (14 lignes), à partir de
-- supabase_migrations.schema_migrations_avant_rapprochement_20261124. La copie est conservée :
-- sa suppression demande une autorisation distincte.
-- ============================================================================

SET LOCAL lock_timeout = '5s';

DO $pre$
BEGIN
    IF to_regclass('supabase_migrations.schema_migrations_avant_rapprochement_20261124') IS NULL THEN
        RAISE EXCEPTION 'C1 retour : copie de sauvegarde absente.';
    END IF;
    IF (SELECT count(*) FROM supabase_migrations.schema_migrations_avant_rapprochement_20261124) <> 14 THEN
        RAISE EXCEPTION 'C1 retour : la copie ne contient pas 14 lignes.';
    END IF;
END
$pre$;

DELETE FROM supabase_migrations.schema_migrations;
INSERT INTO supabase_migrations.schema_migrations
    SELECT * FROM supabase_migrations.schema_migrations_avant_rapprochement_20261124;

DO $post$
BEGIN
    IF EXISTS (
        (SELECT * FROM supabase_migrations.schema_migrations
         EXCEPT SELECT * FROM supabase_migrations.schema_migrations_avant_rapprochement_20261124)
        UNION ALL
        (SELECT * FROM supabase_migrations.schema_migrations_avant_rapprochement_20261124
         EXCEPT SELECT * FROM supabase_migrations.schema_migrations)
    ) THEN
        RAISE EXCEPTION 'C1 retour : l''historique restauré diffère de la copie.';
    END IF;
    RAISE NOTICE 'C1 retour : historique restauré à l''identique (14 lignes).';
END
$post$;
