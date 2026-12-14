-- ============================================================================
-- INVENTAIRE DES COORDONNÉES RECOPIÉES DANS LES SOCIÉTÉS — LECTURE SEULE, COMPTAGES SEULEMENT
-- ============================================================================
-- Préparé le 2026-12-03, refondu le 2026-12-06 (demande du propriétaire : catégories et
-- chevauchements). Lu une fois en production le 2026-12-13, sur autorisation, dans sa version du
-- 2026-12-06 (variante execute_sql), qui comportait le défaut corrigé ci-dessous.
--
-- Correction du 2026-12-13 : email_copie et tel_copie passent par coalesce(…, false), comme dans
-- correction_contacts_societes.sql. Sans elle, une société au téléphone renseigné dont le créateur
-- n'a pas de numéro (tel_createur NULL) donnait tel_copie = NULL, et non « faux » : elle disparaissait
-- des lignes 6, 7, 9, 12 et 13 (NOT NULL = NULL). Les lignes 3, 4, 5 et 8, qui fixent les nombres
-- attendus de la correction, n'étaient pas touchées : « vrai ET inconnu » et « inconnu » ne comptent
-- pas, « vrai OU inconnu » compte, exactement comme dans la correction.
--
-- Une « copie » est une coordonnée publique de la société égale à la coordonnée privée de son
-- créateur : companies.email = adresse de connexion (auth.users.email), comparée sans casse ni
-- espaces ; companies.phone = numéro du compte (profiles.phone), comparé sur les chiffres et le « + »
-- seulement. Elles viennent de complete_user_onboarding avant MP-2 (copie automatique) ou d'un
-- numéro prérempli à l'onboarding et gardé tel quel.
--
-- Résultat : 16 lignes, chacune avec trois nombres : sociétés jamais modifiées depuis leur création,
-- sociétés modifiées depuis, total. Les chevauchements se lisent directement (lignes 5 à 9).
--   « jamais modifiée » : updated_at au plus une minute après created_at.
--   Limite : le déclencheur trg_companies_updated_at met à jour updated_at à TOUTE modification de
--   la ligne (vérification par l'administration, logo, description…). « Modifiée » veut donc dire
--   « la fiche a changé », pas forcément « la Société a confirmé son adresse ou son numéro » ; aucune
--   table d'historique ne permet de savoir quelle colonne a changé.
--
-- Ce qu'elle ne renvoie jamais : aucune adresse, aucun numéro, aucun nom, aucun identifiant.
-- Aucune écriture (transaction en lecture seule, annulée à la fin).
--
-- Exécution : par le propriétaire dans l'éditeur SQL de Supabase, ou par Claude avec une
-- autorisation explicite pour cette seule lecture. Rôle requis : lecture de auth.users (éditeur SQL).
-- ============================================================================
BEGIN READ ONLY;

WITH s AS (
    SELECT c.id,
           c.is_active,
           c.created_by,
           NULLIF(lower(btrim(c.email)), '')                       AS email_societe,
           NULLIF(regexp_replace(c.phone, '[^0-9+]', '', 'g'), '') AS tel_societe,
           (c.updated_at IS NULL OR c.updated_at <= c.created_at + interval '1 minute') AS jamais_modifiee,
           NULLIF(lower(btrim(u.email)), '')                       AS email_createur,
           NULLIF(regexp_replace(p.phone, '[^0-9+]', '', 'g'), '') AS tel_createur
    FROM public.companies c
    LEFT JOIN auth.users u ON u.id = c.created_by
    LEFT JOIN public.profiles p ON p.id = c.created_by
), f AS (
    SELECT s.*,
           coalesce(email_societe IS NOT NULL AND email_societe = email_createur, false) AS email_copie,
           coalesce(tel_societe IS NOT NULL AND tel_societe = tel_createur, false)       AS tel_copie,
           EXISTS (SELECT 1 FROM public.company_members m JOIN auth.users mu ON mu.id = m.user_id
                   WHERE m.company_id = s.id AND m.user_id IS DISTINCT FROM s.created_by
                     AND lower(btrim(mu.email)) = s.email_societe)      AS email_autre_membre,
           EXISTS (SELECT 1 FROM public.company_members m JOIN public.profiles mp ON mp.id = m.user_id
                   WHERE m.company_id = s.id AND m.user_id IS DISTINCT FROM s.created_by
                     AND NULLIF(regexp_replace(mp.phone, '[^0-9+]', '', 'g'), '') = s.tel_societe) AS tel_autre_membre
    FROM s
)
SELECT i.ordre, i.indicateur, c.jamais_modifiees, c.modifiees_depuis_creation, c.total
FROM (VALUES
        (1,  'Sociétés (toutes)'),
        (2,  'dont actives'),
        (3,  'E-mail recopié (= adresse de connexion du créateur)'),
        (4,  'Téléphone recopié (= numéro du compte du créateur)'),
        (5,  'Chevauchement : e-mail ET téléphone recopiés'),
        (6,  'E-mail recopié seulement'),
        (7,  'Téléphone recopié seulement'),
        (8,  'Au moins une copie (périmètre maximal de la correction)'),
        (9,  'Aucune copie'),
        (10, 'E-mail égal à l''adresse d''un autre membre (jamais visé par la correction)'),
        (11, 'Téléphone égal au numéro d''un autre membre (jamais visé par la correction)'),
        (12, 'E-mail renseigné et propre à la société (jamais visé)'),
        (13, 'Téléphone renseigné et propre à la société (jamais visé)'),
        (14, 'E-mail vide'),
        (15, 'Téléphone vide'),
        (16, 'Contrôle : société sans compte créateur')
     ) AS i(ordre, indicateur)
CROSS JOIN LATERAL (
    SELECT count(*) FILTER (WHERE f.jamais_modifiee)     AS jamais_modifiees,
           count(*) FILTER (WHERE NOT f.jamais_modifiee) AS modifiees_depuis_creation,
           count(*)                                      AS total
    FROM f
    WHERE CASE i.ordre
            WHEN 1  THEN true
            WHEN 2  THEN f.is_active
            WHEN 3  THEN f.email_copie
            WHEN 4  THEN f.tel_copie
            WHEN 5  THEN f.email_copie AND f.tel_copie
            WHEN 6  THEN f.email_copie AND NOT f.tel_copie
            WHEN 7  THEN f.tel_copie AND NOT f.email_copie
            WHEN 8  THEN f.email_copie OR f.tel_copie
            WHEN 9  THEN NOT f.email_copie AND NOT f.tel_copie
            WHEN 10 THEN f.email_autre_membre
            WHEN 11 THEN f.tel_autre_membre
            WHEN 12 THEN f.email_societe IS NOT NULL AND NOT f.email_copie AND NOT f.email_autre_membre
            WHEN 13 THEN f.tel_societe IS NOT NULL AND NOT f.tel_copie AND NOT f.tel_autre_membre
            WHEN 14 THEN f.email_societe IS NULL
            WHEN 15 THEN f.tel_societe IS NULL
            WHEN 16 THEN f.created_by IS NULL OR f.email_createur IS NULL
          END
) AS c
ORDER BY i.ordre;

ROLLBACK;
