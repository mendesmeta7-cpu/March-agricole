-- ============================================================================
-- ⚠️  MIGRATION DE DONNÉES NON APPLIQUÉE — RÉPARTITION À VALIDER PAR LE PROPRIÉTAIRE
-- ============================================================================
-- 046 — D-12 (Z1) : fuseau horaire de chaque province de la RDC. Préparée le 2026-12-18 (ADR-106).
-- Prérequis : 045 appliquée (colonne provinces.timezone et son déclencheur de validation).
--
-- ÉTAT DE LA RÉPARTITION : PROPOSÉE, NON VALIDÉE. Aucune source consultée ne donne la liste par
-- province (vérification du 2026-12-18) :
--   * base IANA (tzdata, fichiers africa et zone.tab) : deux zones seulement,
--     Africa/Kinshasa « Dem. Rep. of Congo (west) » et Africa/Lubumbashi « Dem. Rep. of Congo (east) » ;
--   * Wikipédia (anglais) : villes de l'ouest citées Kinshasa, Boende (Tshuapa), Zongo (Sud-Ubangi) ;
--     villes de l'est citées Kindu (Maniema), Bukama (Haut-Lomami), Lubumbashi.
-- La répartition ci-dessous suit l'usage courant (ouest : Kinshasa, Kongo-Central, l'ex-Bandundu et
-- l'ex-Équateur ; est : toutes les autres provinces). Elle doit être confirmée par le propriétaire,
-- de préférence sur une source officielle, avant toute application. Corriger une province =
-- modifier sa ligne ci-dessous, rien d'autre.
--
-- Effet : renseigne provinces.timezone pour les 26 provinces (codes de la 001). Le déclencheur de la
-- 045 refuse tout nom absent de pg_timezone_names. Contrôle final : 26 provinces renseignées, aucune
-- autre valeur que les deux zones de la RDC.
-- Retour arrière : 20261218000046_d12_fuseaux_provinces.rollback.sql (remet les 26 valeurs à NULL).
-- ============================================================================

SET LOCAL lock_timeout = '5s';

UPDATE public.provinces AS p
SET timezone = v.fuseau
FROM (VALUES
    -- Ouest, UTC+1 (10 provinces)
    ('KIN', 'Africa/Kinshasa'),   -- Kinshasa
    ('KOC', 'Africa/Kinshasa'),   -- Kongo-Central
    ('KWA', 'Africa/Kinshasa'),   -- Kwango
    ('KWL', 'Africa/Kinshasa'),   -- Kwilu
    ('MND', 'Africa/Kinshasa'),   -- Mai-Ndombe
    ('EQU', 'Africa/Kinshasa'),   -- Équateur
    ('MOG', 'Africa/Kinshasa'),   -- Mongala
    ('NUB', 'Africa/Kinshasa'),   -- Nord-Ubangi
    ('SUB', 'Africa/Kinshasa'),   -- Sud-Ubangi
    ('TSU', 'Africa/Kinshasa'),   -- Tshuapa
    -- Est, UTC+2 (16 provinces)
    ('KAS', 'Africa/Lubumbashi'), -- Kasaï
    ('KAC', 'Africa/Lubumbashi'), -- Kasaï-Central
    ('KAO', 'Africa/Lubumbashi'), -- Kasaï-Oriental
    ('LOM', 'Africa/Lubumbashi'), -- Lomami
    ('SAN', 'Africa/Lubumbashi'), -- Sankuru
    ('HKT', 'Africa/Lubumbashi'), -- Haut-Katanga
    ('HKL', 'Africa/Lubumbashi'), -- Haut-Lomami
    ('LUA', 'Africa/Lubumbashi'), -- Lualaba
    ('TAN', 'Africa/Lubumbashi'), -- Tanganyika
    ('MAN', 'Africa/Lubumbashi'), -- Maniema
    ('NKV', 'Africa/Lubumbashi'), -- Nord-Kivu
    ('SKV', 'Africa/Lubumbashi'), -- Sud-Kivu
    ('ITU', 'Africa/Lubumbashi'), -- Ituri
    ('HAU', 'Africa/Lubumbashi'), -- Haut-Uele
    ('BAU', 'Africa/Lubumbashi'), -- Bas-Uele
    ('TSH', 'Africa/Lubumbashi')  -- Tshopo
) AS v(code, fuseau)
WHERE p.code = v.code;

DO $controle$
DECLARE
    v_renseignees integer;
    v_autres integer;
BEGIN
    SELECT count(*) FILTER (WHERE timezone IS NOT NULL),
           count(*) FILTER (WHERE timezone IS NOT NULL AND timezone NOT IN ('Africa/Kinshasa', 'Africa/Lubumbashi'))
    INTO v_renseignees, v_autres
    FROM public.provinces;
    IF v_renseignees <> 26 OR v_autres <> 0 THEN
        RAISE EXCEPTION '046 : contrôle en échec (provinces renseignées : %, valeurs inattendues : %).', v_renseignees, v_autres;
    END IF;
END $controle$;
