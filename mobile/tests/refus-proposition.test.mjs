/**
 * Refus d'une proposition par le revendeur (ADR-110, migration 054). Vérifie les règles affichées, l'appel de
 * la fonction du serveur, la compatibilité avec une base sans la 054, ce que voit la société, et le verrou :
 * ouvert pour Radiza Essai seulement. Double du client : aucun réseau. Valeurs d'essai seulement.
 */
import "./helpers/aliases.mjs";
import assert from "node:assert/strict";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { test } from "node:test";
import { fakeDb } from "./helpers/fakeSupabase.mjs";

const demands = await import("../src/domain/demands.ts");
const market = await import("../src/domain/marketDemands.ts");
const companyNotifications = await import("../src/domain/companyNotifications.ts");
const { companyNotificationHref } = await import("../src/navigation/companyRoutes.ts");
const service = await import("../src/services/supabase/demands.ts");
const refusal = await import("../src/services/supabase/rules/proposalRefusal.ts");
const gate = await import("../src/services/supabase/writeGate.ts");

const read = (path) => readFileSync(new URL(path, import.meta.url), "utf8").replace(/\r\n/g, "\n");
const USER = "00000000-0000-4000-8000-0000000000c1";
const DEMAND = "00000000-0000-4000-a000-0000000000d1";
const PROPOSAL = "00000000-0000-4000-a000-0000000000e1";
const session = { data: { session: { user: { id: USER, email: "compte@essai.invalid" } } }, error: null };

/** Migration 054, préparée puis appliquée : elle change de dossier, pas de contenu. */
function migration() {
  for (const dir of ["../../supabase/pending/", "../../supabase/migrations/"]) {
    if (!existsSync(new URL(dir, import.meta.url))) continue;
    const name = readdirSync(new URL(dir, import.meta.url)).find((n) => /000054_refus_proposition_revendeur\.sql$/.test(n));
    if (name) return read(dir + name);
  }
  throw new Error("Migration 054 introuvable");
}

const proposalRow = (over = {}) => ({
  id: PROPOSAL, status: "proposed", proposed_quantity: "10", unit: "tonne", unit_price: "400", currency: "USD", message: null,
  created_at: "2026-12-20T08:00:00Z", updated_at: "2026-12-20T08:00:00.123456+00:00", estimated_delivery_date: null,
  reseller_refused_at: null, reseller_refusal_reason: null, company_id: "00000000-0000-4000-9000-0000000000a1",
  company: { name: "Société d'essai" }, production: { title: "Maïs d'essai" }, ...over,
});
const demandRow = (responses, status = "active") => ({
  id: DEMAND, reseller_id: USER, demand_type: "general", product_id: "p1", quantity: "10", unit: "tonne", city: null, notes: null, status,
  target_period_start: null, target_period_end: null, created_at: "2026-12-19T08:00:00Z",
  product: { id: "p1", name: "Maïs" }, province: { id: "v1", name: "Province R" }, country: { id: "c1", name: "Pays R" },
  target_company: null, production: null, responses,
});
const without054 = (row) => {
  const { reseller_refused_at: _a, reseller_refusal_reason: _b, ...rest } = row;
  return rest;
};
const unknownColumn = { data: null, error: { code: "42703", message: "column demand_responses_1.reseller_refused_at does not exist" } };
const db = (responses) => fakeDb({ auth: { getSession: session }, responses });

// ─── Règles ──────────────────────────────────────────────────────────────────

test("« Accepter » et « Refuser » : ensemble, seulement sur une proposition en attente, si la base connaît le refus", () => {
  const can = demands.canRefuseProposal;
  assert.equal(can({ status: "proposed", refusedAt: null }), true);
  assert.equal(demands.canOrderProposal({ status: "proposed" }), true);
  for (const status of ["ordered", "accepted", "refused", "cancelled"]) {
    assert.equal(can({ status, refusedAt: null }), false, status);
    assert.equal(demands.canOrderProposal({ status }), false, status);
  }
  assert.equal(can({ status: "proposed" }), false, "base sans la 054 : non proposé");
  assert.equal(can({ status: "cancelled", refusedAt: "2026-12-27T10:00:00Z" }), false, "jamais deux fois");
});

test("statuts : le refus du revendeur se distingue de celui de la société, sans nouveau statut", () => {
  const badge = (over) => demands.proposalBadge({ unitPrice: 400, ...over })?.label;
  assert.equal(badge({ status: "cancelled", refusedAt: "2026-12-27T10:00:00Z" }), "Refusée par vous");
  assert.equal(badge({ status: "refused", refusedAt: null }), "Retirée par la société");
  assert.equal(badge({ status: "refused", refusedAt: null, unitPrice: 0 }), "Demande refusée");
  assert.notEqual(badge({ status: "cancelled", refusedAt: null }), "Refusée par vous");
  const sql = migration();
  assert.doesNotMatch(sql, /ALTER\s+TYPE|ADD\s+VALUE|CREATE\s+POLICY|DROP\s+POLICY|ALTER\s+POLICY/i, "ni statut ajouté, ni règle d'accès modifiée");
  assert.doesNotMatch(sql, /DELETE\s+FROM/i, "l'historique est conservé");
});

test("société : refus visible, daté, avec le motif et les conditions refusées ; elle peut proposer de nouveau", () => {
  const response = { id: "r-1", status: "cancelled", refusedAt: "2026-12-27T10:00:00Z", proposedQuantity: 10, unitPrice: 400 };
  assert.equal(market.responseDisplay(response).badge, "Refusée par le revendeur");
  assert.equal(market.responseHasTerms(response), true, "la société voit ce qui a été refusé");
  assert.equal(market.responseDisplay({ ...response, refusedAt: null }).title, "Proposition Annulée", "annulation ordinaire inchangée");
  assert.equal(market.awaitsProposal({ status: "active", myResponse: response }), true);
  assert.equal(market.editedProposalId({ myResponse: response }), null, "une nouvelle proposition, jamais la refusée");
  for (const status of ["converted", "cancelled", "expired"]) {
    assert.equal(market.awaitsProposal({ status, myResponse: response }), false, `demande ${status}`);
  }
  const card = read("../src/components/company/CompanyProposalCard.tsx");
  assert.match(card, /RESELLER_REFUSAL_TEXTS\.sentence\(response\.refusedAt/);
  assert.match(card, /response\.refusalReason/);
  assert.match(read("../app/company/demands/[id].tsx"), /<CompanyProposalCard/);
});

test("société prévenue : la notification du refus ouvre la demande concernée", () => {
  const n = { type: "DEMANDE_REFUSEE", relatedEntityType: "demand", relatedEntityId: DEMAND, actionUrl: `/dashboard/company/demands/${DEMAND}` };
  assert.equal(companyNotificationHref(n), `/company/demands/${DEMAND}`);
  assert.equal(companyNotifications.companyNotificationTone("DEMANDE_REFUSEE"), "refused");
  assert.match(migration(), /'DEMANDE_REFUSEE'/);
});

// ─── Appel du serveur ────────────────────────────────────────────────────────

test("envoi : la fonction de la 054, avec la proposition, le motif et la version vue ; message du serveur montré tel quel", async () => {
  const sql = migration();
  assert.match(
    sql,
    /FUNCTION public\.refuse_demand_response\(\s*p_demand_response_id uuid,\s*p_reason text DEFAULT NULL,\s*p_expected_updated_at timestamptz DEFAULT NULL\s*\)/
  );
  assert.match(sql, new RegExp(`dépasser ${demands.REFUSAL_REASON_MAX} caractères`));

  const f = db({ "rpc:refuse_demand_response": [
    { data: "Proposition refusée. La société en est informée.", error: null },
    { data: null, error: null },
  ] });
  const s = service.createSupabaseDemandService(f.client);
  const seen = "2026-12-20T08:00:00.123456+00:00";
  assert.deepEqual(await s.refuseProposal(PROPOSAL, "  Prix trop élevé  ", seen), { ok: true, data: { message: "Proposition refusée. La société en est informée." } });
  assert.deepEqual(
    f.calls[0].ops[0],
    ["rpc", "refuse_demand_response", { p_demand_response_id: PROPOSAL, p_reason: "Prix trop élevé", p_expected_updated_at: seen }],
    "version renvoyée telle quelle, à la microseconde près"
  );
  assert.equal((await s.refuseProposal(PROPOSAL, "", null)).data.message, demands.REFUSAL_TEXTS.doneFallback);
  assert.equal(f.calls[1].ops[0][2].p_reason, null, "aucun motif : rien d'inventé");
});

const STALE_MESSAGE = "La société vient de modifier cette proposition. Vérifiez ses nouvelles conditions avant de la refuser.";

test("refus impossible : raison du serveur ; base sans la 054, réseau, identifiant illisible : messages clairs", async () => {
  const cases = [
    [{ code: "P0001", message: "Cette proposition n'attend plus de réponse." }, "VALIDATION", "Cette proposition n'attend plus de réponse."],
    [{ code: "P0001", message: STALE_MESSAGE }, "VALIDATION", STALE_MESSAGE],
    [{ code: "PGRST202", message: "Could not find the function" }, "NOT_CONNECTED", service.PROPOSAL_REFUSAL_NOT_AVAILABLE_MESSAGE],
    [{ code: "22P02", message: "invalid input syntax for type uuid" }, null, service.PROPOSAL_NOT_FOUND_MESSAGE],
    [{ message: "TypeError: Network request failed" }, "NETWORK", null],
  ];
  for (const [error, code, message] of cases) {
    const f = db({ "rpc:refuse_demand_response": [{ data: null, error }] });
    const r = await service.createSupabaseDemandService(f.client).refuseProposal(PROPOSAL, "", null);
    assert.equal(r.ok, false);
    if (code) assert.equal(r.error.code, code);
    if (message) assert.equal(r.error.message, message);
    assert.equal(f.calls.length, 1, "aucun nouvel essai automatique");
  }
});

// ─── Compatibilité avec une base sans la 054 ─────────────────────────────────

test("base avec la 054 : date et motif lus ; « Refuser » proposé", async () => {
  const f = db({ demands: [{ data: demandRow([proposalRow(), proposalRow({ id: "x2", status: "cancelled", reseller_refused_at: "2026-12-27T10:00:00Z", reseller_refusal_reason: "Trop tard" })]), error: null }] });
  const r = await service.createSupabaseDemandService(f.client).getMine(DEMAND);
  const [open, refused] = [r.data.proposals.find((p) => p.id === PROPOSAL), r.data.proposals.find((p) => p.id === "x2")];
  assert.equal(demands.canRefuseProposal(open), true);
  assert.equal(open.updatedAt, "2026-12-20T08:00:00.123456+00:00", "version vue, telle que le serveur l'a écrite");
  assert.deepEqual([refused.refusedAt, refused.refusalReason], ["2026-12-27T10:00:00Z", "Trop tard"]);
});

test("base sans la 054 : la liste s'affiche comme avant, sans « Refuser », sans redemander à chaque lecture", async () => {
  const old = without054(proposalRow());
  const f = db({ demands: [unknownColumn, { data: demandRow([old]), error: null }, { data: [demandRow([old])], error: null }] });
  const s = service.createSupabaseDemandService(f.client);
  const one = await s.getMine(DEMAND);
  assert.equal(one.ok, true);
  assert.equal(demands.canRefuseProposal(one.data.proposals[0]), false);
  assert.equal((await s.listMine()).data.length, 1);
  assert.equal(f.calls.length, 3, "une seule lecture refaite");
  const columns = f.calls.map((c) => c.ops.find((o) => o[0] === "select")[1]);
  assert.match(columns[0], /reseller_refused_at/);
  for (const later of columns.slice(1)) assert.doesNotMatch(later, /reseller_refus/);
});

test("toute autre erreur de lecture est rendue telle quelle, jamais masquée", async () => {
  assert.equal(refusal.isMissingRefusalColumn({ code: "42703", message: "column demands.autre does not exist" }), false);
  assert.equal(refusal.isMissingRefusalColumn({ code: "42501", message: "reseller_refused_at" }), false);
  const f = db({ demands: [{ data: null, error: { code: "42501", message: "permission denied" } }] });
  assert.equal((await service.createSupabaseDemandService(f.client).getMine(DEMAND)).error.code, "FORBIDDEN");
  assert.equal(f.calls.length, 1);
});

test("notification d'une proposition : la demande est retrouvée par la proposition, sous l'identité du revendeur", async () => {
  const f = db({ demand_responses: [{ data: { demand_id: DEMAND }, error: null }, { data: null, error: null }], demands: [{ data: demandRow([proposalRow()]), error: null }] });
  const s = service.createSupabaseDemandService(f.client);
  assert.equal((await s.getMineByProposal(PROPOSAL)).data.id, DEMAND);
  const filters = f.calls.find((c) => c.key === "demands").ops.filter((o) => o[0] === "eq");
  assert.deepEqual(filters, [["eq", "id", DEMAND], ["eq", "reseller_id", USER]]);
  assert.equal((await s.getMineByProposal(PROPOSAL)).error.code, "NOT_FOUND", "proposition d'un autre : introuvable");
});

// ─── Verrou et écran ─────────────────────────────────────────────────────────

test("verrou : refus ouvert dans Radiza Essai, refusé avant tout envoi dans Radiza (production)", async () => {
  for (const [app, reached] of [["essai", 1], ["production", 0]]) {
    const f = db({ "rpc:refuse_demand_response": [{ data: "ok", error: null }] });
    const client = gate.createWriteGatedClient(f.client, gate.WRITE_POLICY_BY_APP[app]);
    const r = await service.createSupabaseDemandService(client).refuseProposal(PROPOSAL, "", null);
    assert.equal(f.calls.length, reached, app);
    if (!reached) assert.equal(r.error.code, "NOT_CONNECTED");
  }
});

test("écran : « Accepter » conservé, confirmation avant le refus, un seul envoi, saisie gardée après un échec", () => {
  const card = read("../src/components/reseller/ProposalCard.tsx");
  assert.match(card, /Accepter/);
  assert.match(card, /REFUSAL_TEXTS\.action/);
  const sheet = read("../src/components/reseller/RefuseProposalSheet.tsx");
  assert.match(sheet, /if \(!proposal \|\| busy\.current\) return;\s*busy\.current = true;/, "double appui sans second envoi");
  assert.match(sheet, /REFUSAL_TEXTS\.consequence\(demandActive\)/);
  assert.match(demands.REFUSAL_TEXTS.consequence(true), /nouvelle proposition/, "la suite possible est annoncée");
  assert.doesNotMatch(demands.REFUSAL_TEXTS.consequence(false), /nouvelle proposition/, "jamais pour une demande terminée");
  assert.match(sheet, /refuseProposal\(proposal\.id, reason, proposal\.updatedAt \?\? null\)/, "refus de la version affichée");
  assert.match(sheet, /result\.error\.code === "VALIDATION"\) onOutdated\(\)/, "proposition relue si elle a changé");
  assert.match(sheet, /if \(!sending\) onClose\(\);/, "fermeture impossible pendant l'envoi");
  const failure = sheet.slice(sheet.indexOf("haptics.error();"));
  assert.doesNotMatch(failure.slice(0, failure.indexOf("};")), /setReason/, "le motif reste dans le champ");
});
