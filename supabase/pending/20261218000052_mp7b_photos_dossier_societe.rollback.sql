-- ============================================================================
-- ⚠️  RETOUR ARRIÈRE NON APPLIQUÉ — AUTORISATION EXPLICITE REQUISE AVANT TOUTE EXÉCUTION
-- ============================================================================
-- Retour arrière de la 052 (MP-7b) : politique d'insertion de la 030, recopiée à l'identique.
-- ============================================================================

SET LOCAL lock_timeout = '5s';

DROP POLICY IF EXISTS public_assets_insert_auth ON storage.objects;
CREATE POLICY public_assets_insert_auth ON storage.objects
    FOR INSERT
    WITH CHECK (
        bucket_id = 'public-assets'
        AND auth.role() = 'authenticated'
        AND (
            (storage.foldername(name))[1] IN ('logos', 'productions', 'company-products')
            OR ((storage.foldername(name))[1] = 'catalog' AND COALESCE(public.current_user_role(), '') = 'admin')
        )
    );
