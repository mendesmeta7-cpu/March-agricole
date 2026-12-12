-- ============================================================================
-- ⚠️  CORRECTION DE DONNÉES NON APPLIQUÉE — AUTORISATION EXPLICITE REQUISE
-- ============================================================================
-- Proposition du 2026-12-03, refondue le 2026-12-06 (garanties demandées par le propriétaire).
-- À n'exécuter qu'après : (1) MP-2 appliquée (sinon chaque nouvel onboarding recopie encore les
-- coordonnées du compte), (2) l'inventaire supabase/pending/inventaire_contacts_societes.sql,
-- (3) la décision du propriétaire sur la variante, (4) une sauvegarde du jour.
--
-- PÉRIMÈTRE EXACT : deux colonnes de public.companies, et seulement quand leur valeur est égale à la
-- coordonnée privée du CRÉATEUR de la société :
--   companies.email → NULL si égale à l'adresse de connexion du créateur (sans casse ni espaces) ;
--   companies.phone → NULL si égal au numéro du compte du créateur (chiffres et « + » seulement).
-- Variante V1 : seulement les sociétés jamais modifiées depuis leur création (updated_at au plus une
--   minute après created_at), c'est-à-dire la copie automatique la plus certaine.
-- Variante V2 : toutes les sociétés, modifiées ou non.
-- Rien d'autre n'est touché : ni les autres colonnes, ni profiles.phone (numéro privé du compte), ni
-- auth.users. updated_at sera rafraîchi par trg_companies_updated_at (comportement normal).
--
-- GARANTIES CONTRE LA SUPPRESSION D'UNE COORDONNÉE RÉELLEMENT RENSEIGNÉE :
--   1. Une valeur différente de celle du compte du créateur n'est jamais visée (inventaire,
--      lignes 12 et 13), même si la société n'a qu'une des deux coordonnées recopiée.
--   2. Une valeur égale à celle d'un AUTRE membre n'est pas visée (inventaire, lignes 10 et 11).
--   3. V1 écarte toute société dont la fiche a changé depuis sa création.
--   4. Nombres attendus obligatoires : la correction ne s'applique que si les nombres de lignes
--      corrigées sont exactement ceux de l'inventaire (lignes 3, 4 et 8, colonne « jamais
--      modifiées » pour V1, « total » pour V2). Le moindre écart (donnée modifiée entre-temps,
--      mauvaise variante) annule tout, avec un message qui n'affiche que des nombres.
--   5. UNE SEULE INSTRUCTION de mise à jour : les conditions sont lues sur la ligne AVANT toute
--      écriture (deux mises à jour successives seraient fausses : la première rafraîchit updated_at
--      et la seconde croirait la société modifiée ; défaut trouvé au banc le 2026-12-03, corrigé).
--   6. Le script se termine par ROLLBACK : il ne change rien tant que cette dernière ligne n'est pas
--      remplacée par COMMIT, sur décision du propriétaire.
--   Limite qui demeure : une société qui avait VOLONTAIREMENT saisi, ou gardé préremplie, la même
--   valeur que celle de son compte ne peut pas être distinguée d'une copie automatique ; V1 réduit
--   ce cas, sans l'exclure. Elle verra « Non renseigné » et pourra ressaisir sa coordonnée publique
--   depuis son profil (Web et mobile).
--
-- MODE APERÇU : tant que les trois nombres attendus valent NULL, rien n'est modifié ; le script
-- affiche seulement combien de lignes la variante choisie corrigerait.
-- Retour arrière : aucun automatique (les valeurs vidées ne sont pas conservées ici) ; la sauvegarde
-- du jour fait foi.
-- ============================================================================
BEGIN;

DO $$
DECLARE
    -- ── À renseigner par le propriétaire ─────────────────────────────────────
    v_variante          CONSTANT text    := 'V1';   -- 'V1' ou 'V2'
    v_attendu_emails    CONSTANT integer := NULL;   -- inventaire, ligne 3
    v_attendu_numeros   CONSTANT integer := NULL;   -- inventaire, ligne 4
    v_attendu_societes  CONSTANT integer := NULL;   -- inventaire, ligne 8
    -- ─────────────────────────────────────────────────────────────────────────
    v_emails   integer;
    v_numeros  integer;
    v_societes integer;
BEGIN
    IF v_variante NOT IN ('V1', 'V2') THEN
        RAISE EXCEPTION 'Variante inconnue : % (V1 ou V2).', v_variante;
    END IF;

    IF v_attendu_emails IS NULL AND v_attendu_numeros IS NULL AND v_attendu_societes IS NULL THEN
        -- Aperçu : mêmes conditions que la correction, aucune écriture.
        SELECT count(*) FILTER (WHERE t.vider_email), count(*) FILTER (WHERE t.vider_tel), count(*)
          INTO v_emails, v_numeros, v_societes
        FROM (
            SELECT coalesce(NULLIF(lower(btrim(c.email)), '') = NULLIF(lower(btrim(u.email)), ''), false) AS vider_email,
                   coalesce(NULLIF(regexp_replace(c.phone, '[^0-9+]', '', 'g'), '')
                            = NULLIF(regexp_replace(p.phone, '[^0-9+]', '', 'g'), ''), false) AS vider_tel
            FROM public.companies c
            JOIN auth.users u ON u.id = c.created_by
            LEFT JOIN public.profiles p ON p.id = c.created_by
            WHERE v_variante = 'V2' OR c.updated_at IS NULL OR c.updated_at <= c.created_at + interval '1 minute'
        ) AS t
        WHERE t.vider_email OR t.vider_tel;
        PERFORM set_config('correction.bilan',
            format('APERÇU %s, rien n''est modifié : %s adresse(s), %s numéro(s), %s société(s) seraient corrigés.',
                   v_variante, v_emails, v_numeros, v_societes), true);
        RETURN;
    END IF;

    IF v_attendu_emails IS NULL OR v_attendu_numeros IS NULL OR v_attendu_societes IS NULL THEN
        RAISE EXCEPTION 'Renseigner les trois nombres attendus (inventaire, lignes 3, 4 et 8), ou aucun pour un aperçu.';
    END IF;

    WITH cibles AS (
        SELECT c.id,
               coalesce(NULLIF(lower(btrim(c.email)), '') = NULLIF(lower(btrim(u.email)), ''), false) AS vider_email,
               coalesce(NULLIF(regexp_replace(c.phone, '[^0-9+]', '', 'g'), '')
                        = NULLIF(regexp_replace(p.phone, '[^0-9+]', '', 'g'), ''), false) AS vider_tel
        FROM public.companies c
        JOIN auth.users u ON u.id = c.created_by
        LEFT JOIN public.profiles p ON p.id = c.created_by
        WHERE v_variante = 'V2' OR c.updated_at IS NULL OR c.updated_at <= c.created_at + interval '1 minute'
    ), maj AS (
        UPDATE public.companies c
        SET email = CASE WHEN t.vider_email THEN NULL ELSE c.email END,
            phone = CASE WHEN t.vider_tel THEN NULL ELSE c.phone END
        FROM cibles t
        WHERE c.id = t.id AND (t.vider_email OR t.vider_tel)
        RETURNING t.vider_email, t.vider_tel
    )
    SELECT count(*) FILTER (WHERE vider_email), count(*) FILTER (WHERE vider_tel), count(*)
      INTO v_emails, v_numeros, v_societes
    FROM maj;

    IF (v_emails, v_numeros, v_societes) IS DISTINCT FROM (v_attendu_emails, v_attendu_numeros, v_attendu_societes) THEN
        RAISE EXCEPTION 'Écart avec l''inventaire (% adresse(s), % numéro(s), % société(s) au lieu de %, %, %) : rien n''est modifié.',
            v_emails, v_numeros, v_societes, v_attendu_emails, v_attendu_numeros, v_attendu_societes;
    END IF;

    PERFORM set_config('correction.bilan',
        format('CORRECTION %s conforme à l''inventaire : %s adresse(s), %s numéro(s), %s société(s). Validée seulement si la dernière ligne est COMMIT.',
               v_variante, v_emails, v_numeros, v_societes), true);
END $$;

SELECT current_setting('correction.bilan', true) AS bilan;

ROLLBACK;   -- remplacer par COMMIT seulement sur décision explicite du propriétaire
