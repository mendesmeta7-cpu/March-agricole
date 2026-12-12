-- ============================================================================
-- ⚠️  OPÉRATION NON EXÉCUTÉE — AUTORISATION EXPLICITE REQUISE AVANT TOUTE EXÉCUTION
-- ============================================================================
-- C1 — Rapprochement de l'historique des migrations : VARIANTE A (prouvées et fortement étayées)
-- Généré le 2026-11-24 par D:\radiza-securite-p0\outils\generer-rapprochement.mjs à partir de
-- supabase/migrations/ (34 fichiers) et de la cartographie C1 du 2026-11-24 (ADR-076).
--
-- OBJET
--   Aligner supabase_migrations.schema_migrations sur les noms de fichiers du dépôt, SANS
--   toucher à aucun objet applicatif ni à aucune donnée métier :
--   1. copie intégrale de la table d'historique (supabase_migrations.schema_migrations_avant_rapprochement_20261124) ;
--   2. renumérotation des 10 lignes inscrites sous un horodatage d'application (001–009 et 024)
--      vers le numéro du fichier ; texte des scripts, auteur et clés conservés ;
--   3. inscription des 15 migrations dont l'application est prouvée (14) ou fortement étayée (019),
--      avec created_by = « rapprochement-2026-11-24 : … » et statements NULL (convention ADR-040).
--   Les 5 migrations dont l'application ne peut pas être déterminée (011, 012, 013, 020, 025 :
--   effets entièrement remplacés par des migrations ultérieures) NE SONT PAS inscrites ici :
--   voir la variante B (fichier séparé), à décider par le propriétaire du projet.
--
-- INTERDITS
--   Ne pas utiliser supabase db push, supabase migration up ni supabase migration repair.
--   Avec la variante A seule, un « db push --include-all » rejouerait 011, 012, 013, 020 et 025
--   et remplacerait des fonctions actuelles par des versions anciennes.
--
-- EXÉCUTION
--   D'un seul bloc (SQL Editor, ou outil d'exécution SQL) : une seule transaction. Toute
--   précondition non remplie annule l'ensemble. Retour arrière : fichier ..._retour_arriere.sql.
--
-- RÉSULTAT ATTENDU : 29 lignes ; les 34 fichiers moins 011, 012, 013, 020, 025.
-- ============================================================================

SET LOCAL lock_timeout = '5s';

-- 1. Préconditions : l'historique est exactement celui lu le 2026-11-24.
DO $pre$
DECLARE
    v_n integer;
BEGIN
    IF to_regclass('supabase_migrations.schema_migrations_avant_rapprochement_20261124') IS NOT NULL THEN
        RAISE EXCEPTION 'C1 : la copie de sauvegarde existe déjà (rapprochement déjà commencé ?).';
    END IF;
    SELECT count(*) INTO v_n FROM supabase_migrations.schema_migrations;
    IF v_n <> 14 THEN
        RAISE EXCEPTION 'C1 : 14 lignes attendues, % trouvées.', v_n;
    END IF;
    SELECT count(*) INTO v_n FROM supabase_migrations.schema_migrations
    WHERE version IN ('20260909083739', '20260909083802', '20260909083825', '20260909083849', '20260909083909', '20260909083932', '20260909084003', '20260909084038', '20260909084102', '20260929212306', '20261011000026', '20261013000027', '20261015000028', '20261030112554');
    IF v_n <> 14 THEN
        RAISE EXCEPTION 'C1 : les 14 versions attendues ne sont pas toutes présentes (%).', v_n;
    END IF;
    SELECT count(*) INTO v_n
    FROM supabase_migrations.schema_migrations s
    JOIN (VALUES
        ('20260909083739', '169cbed4347b63787f6f053b21613513'),
        ('20260909083802', '5896a779a93ef59fe6fe5f73fb0c3b11'),
        ('20260909083825', '77dfa609f5d56fa8076b1849b0cee8ff'),
        ('20260909083849', 'b13d799cfccfe404d068a176464f0e53'),
        ('20260909083909', 'ea4d838fcbe9af5aec087e18d3f4fbbf'),
        ('20260909083932', 'd7b2391531080a84b3f99fe558c766c5'),
        ('20260909084003', '6d2f93e13189c2810c6172d6e2132d50'),
        ('20260909084038', 'fe264d9fd965426febaf71977be8711a'),
        ('20260909084102', '2c6d43f3851129c996574b55939706b1'),
        ('20260929212306', '5cccd23d408dcedd5e7d77d36fc1838f')
    ) AS e(version, empreinte) ON e.version = s.version
    WHERE md5(coalesce(array_to_string(s.statements, E'\n;\n'), '')) = e.empreinte;
    IF v_n <> 10 THEN
        RAISE EXCEPTION 'C1 : le texte enregistré de % ligne(s) sur 10 a changé depuis le 2026-11-24.', 10 - v_n;
    END IF;
END
$pre$;

-- 2. Copie intégrale de l'historique (texte des scripts compris), fermée aux clients.
CREATE TABLE supabase_migrations.schema_migrations_avant_rapprochement_20261124 AS
    SELECT * FROM supabase_migrations.schema_migrations;
REVOKE ALL ON TABLE supabase_migrations.schema_migrations_avant_rapprochement_20261124 FROM PUBLIC, anon, authenticated;
COMMENT ON TABLE supabase_migrations.schema_migrations_avant_rapprochement_20261124 IS
    'Copie de schema_migrations avant le rapprochement C1 du 2026-11-24 (ADR-076). À conserver jusqu''à validation ; suppression sur autorisation.';

-- 3. Renumérotation des 10 lignes vers le numéro de fichier (nom = nom de fichier sans numéro).
UPDATE supabase_migrations.schema_migrations s
SET version = r.nouvelle, name = r.nom
FROM (VALUES
    ('20260909083739', '20260909000001', 'create_extensions_and_geography'),
    ('20260909083802', '20260909000002', 'create_identity_and_actors'),
    ('20260909083825', '20260909000003', 'create_products_and_productions'),
    ('20260909083849', '20260909000004', 'create_demands_and_analysis'),
    ('20260909083909', '20260909000005', 'create_campaigns_and_delivery_zones'),
    ('20260909083932', '20260909000006', 'create_orders_reservations_and_audit'),
    ('20260909084003', '20260909000007', 'create_reservation_rpc_and_logic'),
    ('20260909084038', '20260909000008', 'create_rls_policies'),
    ('20260909084102', '20260909000009', 'create_storage_buckets'),
    ('20260929212306', '20260929000024', 'campaign_destination_order_deadline')
) AS r(ancienne, nouvelle, nom)
WHERE s.version = r.ancienne;

-- 4. Inscription des migrations prouvées (et de 019, fortement étayée).
INSERT INTO supabase_migrations.schema_migrations (version, name, statements, created_by)
VALUES
    ('20260909000010', 'auth_roles_and_registration', NULL, 'rapprochement-2026-11-24 : prouvée'),
    ('20260921000014', 'catalogue_global_and_custom_products', NULL, 'rapprochement-2026-11-24 : prouvée'),
    ('20260922000015', 'demands_responses_and_notifications', NULL, 'rapprochement-2026-11-24 : prouvée'),
    ('20260922000016', 'order_qr_code_and_delivery', NULL, 'rapprochement-2026-11-24 : prouvée'),
    ('20260922000017', 'stabilization_and_historical_integrity', NULL, 'rapprochement-2026-11-24 : prouvée'),
    ('20260923000018', 'campaign_destinations_depots_and_lifecycle', NULL, 'rapprochement-2026-11-24 : prouvée'),
    ('20260923000019', 'enforce_reseller_regional_eligibility', NULL, 'rapprochement-2026-11-24 : fortement étayée'),
    ('20260925000021', 'fix_rls_infinite_recursion', NULL, 'rapprochement-2026-11-24 : prouvée'),
    ('20260927000022', 'feed_categories_banners_and_profile_avatar', NULL, 'rapprochement-2026-11-24 : prouvée'),
    ('20260929000023', 'production_seasonal_months', NULL, 'rapprochement-2026-11-24 : prouvée'),
    ('20261101000029', 'backfill_product_image_protection', NULL, 'rapprochement-2026-11-24 : prouvée'),
    ('20261101000030', 'security_hardening', NULL, 'rapprochement-2026-11-24 : prouvée'),
    ('20261102000031', 'business_rules_a3_a13', NULL, 'rapprochement-2026-11-24 : prouvée'),
    ('20261103000032', 'business_rules_d1_d7_stock', NULL, 'rapprochement-2026-11-24 : prouvée'),
    ('20261106000033', 'schedule_campaign_closure', NULL, 'rapprochement-2026-11-24 : prouvée');

-- 5. Postconditions.
DO $post$
DECLARE
    v_n integer;
BEGIN
    SELECT count(*) INTO v_n FROM supabase_migrations.schema_migrations;
    IF v_n <> 29 THEN
        RAISE EXCEPTION 'C1 : 29 lignes attendues après rapprochement, % trouvées.', v_n;
    END IF;
    SELECT count(*) INTO v_n FROM supabase_migrations.schema_migrations
    WHERE version NOT IN ('20260909000001', '20260909000002', '20260909000003', '20260909000004', '20260909000005', '20260909000006', '20260909000007', '20260909000008', '20260909000009', '20260909000010', '20260910000011', '20260911000012', '20260915000013', '20260921000014', '20260922000015', '20260922000016', '20260922000017', '20260923000018', '20260923000019', '20260925000020', '20260925000021', '20260927000022', '20260929000023', '20260929000024', '20261008000025', '20261011000026', '20261013000027', '20261015000028', '20261030112554', '20261101000029', '20261101000030', '20261102000031', '20261103000032', '20261106000033');
    IF v_n <> 0 THEN
        RAISE EXCEPTION 'C1 : % ligne(s) sans fichier correspondant.', v_n;
    END IF;
    SELECT count(*) INTO v_n
    FROM supabase_migrations.schema_migrations s
    JOIN supabase_migrations.schema_migrations_avant_rapprochement_20261124 b
      ON b.statements IS NOT DISTINCT FROM s.statements AND b.created_by IS NOT DISTINCT FROM s.created_by
    WHERE b.version IN ('20260909083739', '20260909083802', '20260909083825', '20260909083849', '20260909083909', '20260909083932', '20260909084003', '20260909084038', '20260909084102', '20260929212306')
      AND s.version IN ('20260909000001', '20260909000002', '20260909000003', '20260909000004', '20260909000005', '20260909000006', '20260909000007', '20260909000008', '20260909000009', '20260929000024');
    IF v_n <> 10 THEN
        RAISE EXCEPTION 'C1 : texte ou auteur modifié sur une ligne renumérotée.';
    END IF;
    RAISE NOTICE 'C1 : rapprochement variante A terminé (29 lignes).';
END
$post$;
