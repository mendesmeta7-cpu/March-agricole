-- ============================================================================
-- ⚠️  MIGRATION NON APPLIQUÉE — AUTORISATION EXPLICITE REQUISE AVANT TOUTE EXÉCUTION
-- ============================================================================
-- 052 — MP-7b (S-11) : dépôt de photos limité au dossier de sa propre société.
-- Préparée le 2026-12-18 (ADR-106). Feuille de route § 8.7.
--
-- PRÉREQUIS IMPÉRATIF : le Web qui range les fichiers sous <dossier>/<identifiant de la société>/…
-- (MP-7a, lot Web 3a, ADR-105) est DÉPLOYÉ et vérifié. Appliquée avant, cette migration ferait
-- échouer tous les dépôts de logo, de photo de production et de photo de produit du Web en service
-- (chemins sans identifiant de société). Le mobile ne dépose aucun fichier aujourd'hui.
--
-- Effet : la politique d'insertion public_assets_insert_auth (030) exige, pour les dossiers logos,
-- productions et company-products, que le deuxième segment du chemin soit l'identifiant d'une société
-- dont l'appelant est membre ou créateur (is_company_member_or_creator, comme getCompanyIdForUser du
-- Web). Un segment qui n'est pas un identifiant est refusé sans erreur de conversion (CASE). Le dossier
-- catalog reste réservé à l'administration. Lecture publique, modification et suppression inchangées ;
-- les fichiers déjà déposés restent en place et lisibles.
-- Retour arrière : 20261218000052_mp7b_photos_dossier_societe.rollback.sql (politique de la 030).
-- ============================================================================

SET LOCAL lock_timeout = '5s';

DROP POLICY IF EXISTS public_assets_insert_auth ON storage.objects;
CREATE POLICY public_assets_insert_auth ON storage.objects
    FOR INSERT
    WITH CHECK (
        bucket_id = 'public-assets'
        AND auth.role() = 'authenticated'
        AND (
            (
                (storage.foldername(name))[1] IN ('logos', 'productions', 'company-products')
                AND CASE
                        WHEN (storage.foldername(name))[2] ~ '^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$'
                        THEN public.is_company_member_or_creator(((storage.foldername(name))[2])::uuid)
                        ELSE false
                    END
            )
            OR ((storage.foldername(name))[1] = 'catalog' AND COALESCE(public.current_user_role(), '') = 'admin')
        )
    );
