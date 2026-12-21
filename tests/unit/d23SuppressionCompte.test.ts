// D-23 (ADR-106, 2026-12-18) : suppression de compte sur demande, traitée par l'administration.
// Lecture des sources seulement ; le comportement en base est éprouvé par le banc
// (supabase/tests/web_lot3b_test.sql, D23-01 à D23-17).
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const lire = (chemin: string) => readFileSync(chemin, "utf8").replace(/\r\n/g, "\n");

const ACTIONS = lire("src/lib/actions/accountDeletion.ts");
// Appliquée en production pendant P2 (ADR-108, 2026-12-21), rangée dans supabase/migrations sans modification.
const MIGRATION = lire("supabase/migrations/20261218000051_d23_suppression_compte.sql");

test("écritures uniquement par les fonctions de la 051, jamais directement dans la table", () => {
  assert.match(ACTIONS, /rpc\("request_account_deletion"/);
  assert.match(ACTIONS, /rpc\("cancel_account_deletion_request"\)/);
  assert.match(ACTIONS, /rpc\("process_account_deletion"/);
  assert.doesNotMatch(ACTIONS, /from\("account_deletion_requests"\)\s*\.(insert|update|upsert|delete)/);
  assert.doesNotMatch(lire("src/app/dashboard/admin/account-deletions/page.tsx"), /\.(insert|update|upsert|delete)\(/);
});

test("les messages affichés tels quels existent dans la migration 051", () => {
  const bloc = /const USER_FACING = \[([\s\S]*?)\];/.exec(ACTIONS);
  assert.ok(bloc);
  const messages = [...bloc[1].matchAll(/"([^"]+)"/g)].map((m) => m[1]);
  assert.ok(messages.length >= 8);
  for (const m of messages) {
    assert.ok(MIGRATION.includes(m.replace(/'/g, "''")), `message absent de la 051 : ${m}`);
  }
});

test("un refus de l'administration exige un motif, côté action comme en base", () => {
  assert.match(ACTIONS, /decision === "reject" && !trimmed/);
  assert.match(MIGRATION, /Indiquez le motif du refus\./);
});

test("la carte de demande figure dans l'onglet sécurité des deux espaces", () => {
  for (const vue of ["src/components/company/profile/CompanyProfileView.tsx", "src/components/reseller/ResellerProfileView.tsx"]) {
    const source = lire(vue);
    assert.match(source, /import AccountDeletionCard from "@\/components\/security\/AccountDeletionCard";/, vue);
    assert.match(source, /<AccountDeletionCard \/>/, vue);
  }
});

test("page d'administration protégée et accessible depuis la navigation", () => {
  const page = lire("src/app/dashboard/admin/account-deletions/page.tsx");
  assert.match(page, /getAdminAccess\(\)/);
  assert.match(page, /redirect\("\/unauthorized"\)/);
  assert.match(lire("src/components/dashboard/AppSidebar.tsx"), /href: "\/dashboard\/admin\/account-deletions"/);
  assert.match(lire("src/app/dashboard/admin/page.tsx"), /href: "\/dashboard\/admin\/account-deletions"/);
});

test("règle conservée : historique commercial préservé, données personnelles anonymisées", () => {
  assert.match(MIGRATION, /Compte anonymisé et bloqué ; historique commercial conservé\./);
  assert.doesNotMatch(MIGRATION, /DELETE FROM public\.orders/i);
  assert.doesNotMatch(MIGRATION, /DELETE FROM auth\.users/i);
});
