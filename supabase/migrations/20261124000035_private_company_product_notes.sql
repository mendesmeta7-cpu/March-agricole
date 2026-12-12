-- ============================================================================
-- ⚠️  MIGRATION NON APPLIQUÉE — AUTORISATION EXPLICITE REQUISE AVANT TOUTE EXÉCUTION
-- ============================================================================
-- 035 — Notes internes des produits d'une société : table privée (chantier C2, ADR-076)
-- Préparée le 2026-11-24. Rangée dans supabase/pending/ : `supabase db push` et
-- `supabase migration up` ne lisent que supabase/migrations/.
--
-- PROBLÈME CORRIGÉ
--   company_products.notes (« Notes internes », migration 014) est lisible par tout visiteur
--   (rôle anon, clé publique) et par toute autre société, pour chaque produit actif :
--   la politique company_products_select ouvre les lignes actives sans condition de rôle et
--   anon a le droit SELECT sur toute la table. Au 2026-11-24 : 12 lignes, 0 note renseignée.
--
-- PRINCIPE (protection effective dès cette étape, sans casser la version Web déployée)
--   1. Les notes vivent désormais dans public.company_product_private_notes : RLS, lecture et
--      écriture réservées aux membres de la société (is_company_member), aucun droit pour anon.
--   2. Les notes existantes y sont transférées, puis la colonne héritée est vidée.
--   3. La colonne héritée reste en place pour la version Web déployée, mais ne peut plus
--      jamais contenir de texte :
--        - un déclencheur BEFORE INSERT/UPDATE détourne toute note écrite dans la colonne
--          héritée vers la table privée (droits de l'appelant : RLS de la table privée
--          appliquée), puis remet la colonne à NULL ;
--        - une contrainte CHECK (notes IS NULL) refuse l'écriture si le déclencheur venait à
--          manquer (échec franc plutôt que fuite).
--   Effet sur la version Web déployée : ses lectures de `notes` renvoient NULL (aucune
--   erreur) ; une note saisie est conservée dans la table privée mais ne s'affiche plus tant
--   que la nouvelle version Web n'est pas déployée ; une valeur vide n'efface pas la note
--   privée (NULL = « pas de changement », car l'ancienne interface renvoie toujours un champ
--   vide).
--   Étape suivante (migration 036, séparée) : supprimer la colonne héritée, UNIQUEMENT après
--   déploiement et vérification de la version Web qui lit la table privée.
--
-- ACCÈS ADMINISTRATEUR : AUCUN (à préciser par le propriétaire du produit)
--   La matrice RLS documentée (docs/security-rules.md §3) réserve company_products aux
--   membres de la société ; la base accorde en plus l'accès à l'administrateur. Aucune règle
--   métier ne dit si l'administration doit lire les notes internes : par prudence, la table
--   privée ne l'autorise pas. Si l'accès administrateur est décidé, ajouter une politique
--   SELECT dédiée (une ligne) dans une migration ultérieure.
--
-- APPLICATION (après autorisation ; procédure complète : ADR-076)
--   1. Lire l'état (requête R1 ci-dessous) et conserver le résultat.
--   2. Déplacer ce fichier dans supabase/migrations/ sans changer son nom, puis l'exécuter
--      d'un seul bloc (SQL Editor ou outil de migration : une seule transaction ; ne pas
--      exécuter les instructions une par une).
--   3. Relire l'état (R1) et exécuter supabase/tests/company_product_private_notes_035_test.sql.
--   4. Vérifier par l'API publique (clé anon, sans session) que la table privée est refusée et
--      que company_products renvoie notes = NULL.
--   5. Inscrire la ligne d'historique (convention ADR-040), puis déployer la version Web
--      qui lit la table privée.
--   Retour arrière : supabase/pending/20261124000035_private_company_product_notes.rollback.sql
--   (rétablit l'exposition : à n'utiliser qu'en cas de panne bloquante).
--
-- R1 — lecture seule, avant et après :
--   SELECT count(*) AS lignes, count(notes) AS notes_heritees FROM public.company_products;
--   SELECT to_regclass('public.company_product_private_notes') AS table_privee;
--   SELECT grantee, privilege_type FROM information_schema.role_table_grants
--    WHERE table_schema = 'public' AND table_name = 'company_product_private_notes'
--    ORDER BY grantee, privilege_type;
-- Attendu après : notes_heritees = 0 ; table présente ; aucune ligne pour anon ; authenticated :
-- SELECT, INSERT, UPDATE, DELETE (INSERT et UPDATE limités à 3 colonnes).
-- ============================================================================

-- Ne pas rester bloqué derrière une longue transaction de l'application.
SET LOCAL lock_timeout = '5s';

-- 0. Préconditions
DO $pre$
BEGIN
    IF to_regclass('public.company_product_private_notes') IS NOT NULL THEN
        RAISE EXCEPTION '035 : la table public.company_product_private_notes existe déjà.';
    END IF;
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_schema = 'public' AND table_name = 'company_products' AND column_name = 'notes'
    ) THEN
        RAISE EXCEPTION '035 : la colonne public.company_products.notes est absente.';
    END IF;
END
$pre$;

-- 1. Clé de référence composite : une note appartient toujours à la société de son produit.
ALTER TABLE public.company_products
    ADD CONSTRAINT company_products_id_company_id_key UNIQUE (id, company_id);

-- 2. Table privée.
--    Clé étrangère différée : le déclencheur du §4 écrit la note AVANT l'insertion du produit
--    (BEFORE INSERT) ; la présence du produit est vérifiée à la validation de la transaction.
--    Les actions ON DELETE / ON UPDATE CASCADE, elles, s'exécutent immédiatement.
CREATE TABLE public.company_product_private_notes (
    company_product_id uuid PRIMARY KEY,
    company_id uuid NOT NULL,
    notes text NOT NULL,
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now(),
    CONSTRAINT company_product_private_notes_not_blank CHECK (btrim(notes) <> ''),
    CONSTRAINT company_product_private_notes_company_product_fkey
        FOREIGN KEY (company_product_id, company_id)
        REFERENCES public.company_products (id, company_id)
        ON UPDATE CASCADE ON DELETE CASCADE
        DEFERRABLE INITIALLY DEFERRED
);

COMMENT ON TABLE public.company_product_private_notes IS
    'Notes internes d''une société sur un de ses produits (migration 035). Lecture et écriture réservées aux membres de la société (RLS). Jamais lisible par un visiteur ni par une autre société.';

ALTER TABLE public.company_product_private_notes ENABLE ROW LEVEL SECURITY;

-- Les privilèges par défaut du schéma public donnent SELECT à anon sur toute nouvelle table :
-- tout est retiré, puis seul authenticated reçoit le strict nécessaire.
REVOKE ALL ON TABLE public.company_product_private_notes FROM PUBLIC, anon, authenticated;
GRANT SELECT, DELETE ON TABLE public.company_product_private_notes TO authenticated;
GRANT INSERT (company_product_id, company_id, notes) ON TABLE public.company_product_private_notes TO authenticated;
GRANT UPDATE (company_product_id, company_id, notes) ON TABLE public.company_product_private_notes TO authenticated;

CREATE POLICY company_product_private_notes_member
    ON public.company_product_private_notes
    FOR ALL
    TO authenticated
    USING (public.is_company_member(company_id))
    WITH CHECK (public.is_company_member(company_id));

CREATE TRIGGER trg_company_product_private_notes_updated_at
    BEFORE UPDATE ON public.company_product_private_notes
    FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- 3. Transfert des notes existantes, puis colonne héritée vidée.
--    Une note faite uniquement d'espaces ne contient rien : elle n'est pas transférée.
--    updated_at des produits est conservé (le contenu visible par la société ne change pas).
DO $copy$
DECLARE
    v_attendu integer;
    v_copie integer;
BEGIN
    SELECT count(*) INTO v_attendu
    FROM public.company_products
    WHERE notes IS NOT NULL AND btrim(notes) <> '';

    INSERT INTO public.company_product_private_notes (company_product_id, company_id, notes)
    SELECT id, company_id, notes
    FROM public.company_products
    WHERE notes IS NOT NULL AND btrim(notes) <> '';
    GET DIAGNOSTICS v_copie = ROW_COUNT;

    IF v_copie <> v_attendu THEN
        RAISE EXCEPTION '035 : % note(s) à transférer, % transférée(s).', v_attendu, v_copie;
    END IF;
    RAISE NOTICE '035 : % note(s) transférée(s) vers la table privée.', v_copie;
END
$copy$;

ALTER TABLE public.company_products DISABLE TRIGGER trg_company_products_updated_at;
UPDATE public.company_products SET notes = NULL WHERE notes IS NOT NULL;
ALTER TABLE public.company_products ENABLE TRIGGER trg_company_products_updated_at;

-- 4. Détournement des écritures de la version Web déployée.
--    SECURITY INVOKER : l'écriture dans la table privée passe par sa RLS avec l'identité de
--    l'appelant (un non-membre est refusé, et l'écriture du produit avec lui).
CREATE FUNCTION public.divert_company_product_legacy_notes()
RETURNS trigger
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = ''
AS $function$
BEGIN
    IF btrim(NEW.notes) <> '' THEN
        INSERT INTO public.company_product_private_notes (company_product_id, company_id, notes)
        VALUES (NEW.id, NEW.company_id, NEW.notes)
        ON CONFLICT (company_product_id) DO UPDATE SET notes = EXCLUDED.notes;
    END IF;
    NEW.notes := NULL;
    RETURN NEW;
END;
$function$;

REVOKE ALL ON FUNCTION public.divert_company_product_legacy_notes() FROM PUBLIC, anon, authenticated;

CREATE TRIGGER trg_company_products_divert_legacy_notes
    BEFORE INSERT OR UPDATE ON public.company_products
    FOR EACH ROW
    WHEN (NEW.notes IS NOT NULL)
    EXECUTE FUNCTION public.divert_company_product_legacy_notes();

-- 5. Garde-fou : la colonne héritée ne peut plus contenir de texte.
ALTER TABLE public.company_products
    ADD CONSTRAINT company_products_notes_legacy_empty CHECK (notes IS NULL);

COMMENT ON COLUMN public.company_products.notes IS
    'Obsolète depuis la migration 035 : toujours vide. Les notes internes sont dans company_product_private_notes. Conservée pour la version Web déployée ; suppression par la migration 036.';

-- 6. Postconditions
DO $post$
BEGIN
    IF EXISTS (SELECT 1 FROM public.company_products WHERE notes IS NOT NULL) THEN
        RAISE EXCEPTION '035 : la colonne héritée contient encore du texte.';
    END IF;
    IF has_table_privilege('anon', 'public.company_product_private_notes', 'SELECT')
       OR has_table_privilege('anon', 'public.company_product_private_notes', 'INSERT')
       OR has_table_privilege('anon', 'public.company_product_private_notes', 'UPDATE')
       OR has_table_privilege('anon', 'public.company_product_private_notes', 'DELETE') THEN
        RAISE EXCEPTION '035 : anon a encore un droit sur la table privée.';
    END IF;
    IF NOT (SELECT relrowsecurity FROM pg_class WHERE oid = 'public.company_product_private_notes'::regclass) THEN
        RAISE EXCEPTION '035 : RLS inactive sur la table privée.';
    END IF;
END
$post$;
