-- ============================================================================
-- ⚠️  MIGRATION NON APPLIQUÉE — AUTORISATION EXPLICITE REQUISE AVANT TOUTE EXÉCUTION
-- ============================================================================
-- 049 — A5 / MP-2 (suite) : retrait de la valeur par défaut 'wholesaler' de resellers.reseller_type.
-- Préparée le 2026-12-18 (ADR-106). Volet facultatif de MP-2 (feuille de route § 8.2), laissé de côté
-- au lot B du 2026-12-14.
--
-- Vérifications du 2026-12-18 (essai, lecture seule ; dépôt) :
--   * un seul chemin d'insertion dans public.resellers : complete_user_onboarding (039, MP-2), qui
--     fournit toujours le type et refuse un type absent ou invalide ; aucun déclencheur n'insère de
--     revendeur ; le Web et le mobile n'insèrent jamais directement ;
--   * la politique resellers_insert_own subsiste pour l'écriture directe : sans défaut, une insertion
--     directe sans type est refusée par NOT NULL au lieu de recevoir 'wholesaler' en silence.
-- Effet : NOT NULL et la contrainte CHECK des quatre types sont conservés ; seul le défaut disparaît.
-- Aucune donnée modifiée. Retour arrière : 20261218000049_a5_retrait_defaut_wholesaler.rollback.sql.
-- ============================================================================

SET LOCAL lock_timeout = '5s';

ALTER TABLE public.resellers ALTER COLUMN reseller_type DROP DEFAULT;
