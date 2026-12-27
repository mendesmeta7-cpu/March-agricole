/**
 * Propositions successives d'une société pour une même demande (ADR-112, migration 054) : une ligne par
 * proposition, un refus jamais réécrit. Vérifie le module commun au Web et au mobile, les écritures de la
 * société, ce que lisent la société et le revendeur, et le verrou. Double du client : aucun réseau. Valeurs
 * d'essai seulement (Règle 2). Les règles de la base sont vérifiées par
 * supabase/tests/refus_proposition_054_test.sql.
 */
import "./helpers/aliases.mjs";
import assert from "node:assert/strict";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { test } from "node:test";
import { fakeDb } from "./helpers/fakeSupabase.mjs";

const rules = await import("../src/services/supabase/rules/demandResponses.ts");
const market = await import("../src/services/supabase/marketDemands.ts");
const demandService = await import("../src/services/supabase/demands.ts");
const domain = await import("../src/domain/marketDemands.ts");
const demands = await import("../src/domain/demands.ts");
const gate = await import("../src/services/supabase/writeGate.ts");

const read = (path) => readFileSync(new URL(path, import.meta.url), "utf8").replace(/\r\n/g, "\n");
const USER = "00000000-0000-4000-8000-0000000000a1";
const COMPANY = "00000000-0000-4000-9000-0000000000a1";
const OTHER_COMPANY = "00000000-0000-4000-9000-0000000000b1";
const DEMAND = "00000000-0000-4000-a000-0000000000d1";
const PRODUCTION = "00000000-0000-4000-b000-0000000000f1";
const session = { data: { session: { user: { id: USER, email: "compte@essai.invalid" } } }, error: null };
const ok = (data) => ({ data, error: null });
const member = ok({ company_id: COMPANY });

/** Ligne de demand_responses telle que la base avec la 054 la rend. */
const row = (id, status, over = {}) => ({
  id, company_id: COMPANY, status, proposed_quantity: "10", unit: "tonne", unit_price: "400", currency: "USD", message: null, production: null,
  created_at: "2026-12-20T08:00:00Z", updated_at: "2026-12-20T08:00:00Z", reseller_refused_at: null, reseller_refusal_reason: null, ...over,
});
const refused = (id, day, reason = null) =>
  row(id, "cancelled", { created_at: `2026-12-${day}T08:00:00Z`, reseller_refused_at: `2026-12-${day}T18:00:00Z`, reseller_refusal_reason: reason });
const withdrawn = (id, day) => row(id, "refused", { created_at: `2026-12-${day}T08:00:00Z` });
const declined = (id, day) => row(id, "refused", { created_at: `2026-12-${day}T08:00:00Z`, unit_price: null, proposed_quantity: null, unit: null, currency: null });
const without054 = ({ reseller_refused_at: _a, reseller_refusal_reason: _b, ...rest }) => rest;
const ids = (rows) => rows.map((r) => r.id);

const callsOf = (f, key) => f.calls.filter((c) => c.key === key);
const written = (f) =>
  callsOf(f, "demand_responses").flatMap((c) => c.ops.filter((o) => ["insert", "update", "upsert", "delete"].includes(o[0])));
const targetOf = (f) => callsOf(f, "demand_responses").at(-1).ops.filter((o) => o[0] === "eq");

// ─── Module commun ───────────────────────────────────────────────────────────

test("Web et mobile : le même module, mot pour mot", () => {
  assert.equal(read("../src/services/supabase/rules/demandResponses.ts"), read("../../src/lib/utils/demandResponses.ts"));
});

test("proposition terminée : refusée par le revendeur ou retirée par la société ; commandée ou en attente : en cours", () => {
  assert.equal(rules.isClosedProposal(refused("p1", "20")), true);
  assert.equal(rules.isClosedProposal(withdrawn("p1", "20")), true);
  assert.equal(rules.isClosedProposal(declined("p1", "20")), false, "demande déclinée sans offre : peut encore devenir une proposition");
  for (const status of ["proposed", "ordered", "accepted"]) assert.equal(rules.isClosedProposal(row("p1", status)), false, status);
  assert.equal(rules.isClosedProposal(without054(withdrawn("p1", "20"))), false, "base sans la 054 : une seule ligne, réutilisée");
});

test("réponse à montrer : celle en cours, sinon la dernière ; les autres forment l'historique, numérotées", () => {
  const rows = [refused("p1", "20"), row("p3", "proposed", { created_at: "2026-12-24T08:00:00Z" }), refused("p2", "22")];
  assert.equal(rules.shownResponse(rows).id, "p3");
  assert.deepEqual(ids(rules.earlierResponses(rows)), ["p2", "p1"], "de la plus récente à la plus ancienne");
  assert.deepEqual([...rules.proposalNumbers(rows)], [["p1", 1], ["p2", 2], ["p3", 3]]);
  assert.equal(rules.shownResponse([refused("p1", "20"), refused("p2", "22")]).id, "p2", "aucune en cours : la dernière");
  assert.equal(rules.shownResponse([]), null);
  assert.equal(rules.proposalNumbers([row("p1", "proposed")]).size, 0, "une seule proposition : pas de numéro");
  // Une demande déclinée sans offre n'est pas une proposition : elle ne prend pas de numéro.
  assert.deepEqual([...rules.proposalNumbers([refused("p1", "20"), declined("d", "21"), refused("p2", "22")])], [["p1", 1], ["p2", 2]]);
  // Chaque société a sa propre suite.
  const other = row("q1", "proposed", { company_id: OTHER_COMPANY });
  assert.deepEqual([...rules.proposalNumbers([...rows, other]).keys()].includes("q1"), false);
});

test("envoi d'une proposition : modifie celle en attente ou en ajoute une, jamais une terminée", () => {
  const { planProposal: plan } = rules;
  const pending = row("p2", "proposed", { created_at: "2026-12-22T08:00:00Z" });
  assert.deepEqual(plan([], null), { kind: "insert" }, "première proposition");
  assert.deepEqual(plan([refused("p1", "20")], null), { kind: "insert" }, "après un refus : une autre ligne");
  assert.deepEqual(plan([refused("p1", "20"), refused("p2", "22"), withdrawn("p3", "23")], null), { kind: "insert" });
  assert.deepEqual(plan([refused("p1", "20"), pending], "p2"), { kind: "update", id: "p2" }, "proposition en attente modifiée");
  assert.deepEqual(plan([declined("d", "20")], null), { kind: "update", id: "d" }, "demande déclinée sans offre : devient une proposition");
  // Écran dépassé : rien n'est écrit.
  assert.equal(plan([refused("p1", "20")], "p1").message, rules.PROPOSAL_NOT_PENDING_MESSAGE, "refusée pendant la saisie");
  assert.equal(plan([pending], null).message, rules.RESPONSE_ALREADY_SAVED_MESSAGE, "un collègue vient de proposer");
  // Base sans la 054 : l'unique ligne est réutilisée, comme avant.
  assert.deepEqual(plan([without054(withdrawn("p1", "20"))], null), { kind: "update", id: "p1" });
});

test("demande déclinée : la proposition en attente est retirée, un refus passé ne change pas", () => {
  const { planDecline: plan } = rules;
  assert.deepEqual(plan([]), { kind: "insert" });
  assert.deepEqual(plan([row("p1", "proposed")]), { kind: "update", id: "p1" });
  assert.deepEqual(plan([refused("p1", "20")]), { kind: "insert" }, "le refus du revendeur reste intact");
  assert.deepEqual(plan([declined("d", "20")]), { kind: "none" });
  assert.deepEqual(plan([refused("p1", "20"), withdrawn("p2", "22")]), { kind: "none" }, "déjà retirée");
});

// ─── Écritures de la société ─────────────────────────────────────────────────

const proposeDb = (rows, write) => fakeDb({ auth: { getSession: session }, responses: {
  company_members: [member],
  productions: [ok({ id: PRODUCTION, product_id: "p-1", unit: "tonne", company_id: COMPANY })],
  demands: [ok({ id: DEMAND, product_id: "p-1" })],
  demand_responses: [ok(rows), ...(write ? [write] : [])],
  "rpc:notify_reseller_of_demand_response": [ok(null)],
} });
const input = (over = {}) => ({ demandId: DEMAND, productionId: PRODUCTION, proposedQuantity: 9, unitPrice: 380, currency: "USD", message: null, editedProposalId: null, ...over });
const propose = (f, over) => market.createSupabaseMarketDemandService(f.client).propose(input(over));
const TERMS = { production_id: PRODUCTION, proposed_quantity: 9, unit: "tonne", unit_price: 380, currency: "USD", message: null, estimated_delivery_date: null, status: "proposed" };

test("après deux refus : la troisième proposition est une nouvelle ligne ; le revendeur est prévenu pour elle", async () => {
  const f = proposeDb([refused("p1", "20", "Trop cher"), refused("p2", "22")], ok({ id: "p3" }));
  assert.equal((await propose(f)).ok, true);
  assert.deepEqual(written(f), [["insert", { demand_id: DEMAND, company_id: COMPANY, ...TERMS }]], "aucune modification des refus");
  assert.deepEqual(callsOf(f, "demand_responses")[0].ops.slice(2), [["eq", "demand_id", DEMAND], ["eq", "company_id", COMPANY]], "ses propres réponses seulement");
  assert.deepEqual(callsOf(f, "rpc:notify_reseller_of_demand_response")[0].ops[0][2], { p_response_id: "p3" });
});

test("proposition en attente modifiée : sa ligne, ses conditions seulement ; ni la demande, ni la société, ni les dates", async () => {
  const f = proposeDb([refused("p1", "20"), row("p2", "proposed")], ok({ id: "p2" }));
  assert.equal((await propose(f, { editedProposalId: "p2" })).ok, true);
  assert.deepEqual(written(f), [["update", TERMS]]);
  assert.deepEqual(targetOf(f), [["eq", "id", "p2"]]);
});

test("écran dépassé : rien n'est écrit, la raison est dite, la saisie est gardée et la demande relue", async () => {
  const refusedMeanwhile = proposeDb([refused("p1", "20")]);
  assert.deepEqual((await propose(refusedMeanwhile, { editedProposalId: "p1" })).error, { code: "VALIDATION", message: rules.PROPOSAL_NOT_PENDING_MESSAGE });
  const colleague = proposeDb([row("p1", "proposed")]);
  assert.deepEqual((await propose(colleague)).error, { code: "VALIDATION", message: rules.RESPONSE_ALREADY_SAVED_MESSAGE });
  for (const f of [refusedMeanwhile, colleague]) {
    assert.deepEqual(written(f), []);
    assert.equal(callsOf(f, "rpc:notify_reseller_of_demand_response").length, 0, "revendeur non dérangé");
  }
  const form = read("../app/company/demands/propose/[id].tsx");
  assert.match(form, /editedProposalId: editedProposalId\(demand\)/);
  assert.match(form, /result\.error\.code === "VALIDATION"\) onOutdated\(\)/);
});

test("deux envois simultanés : la base n'en garde qu'un, le second reçoit un message clair ; garde montrée telle quelle", async () => {
  const twice = proposeDb([], { data: null, error: { code: "23505", message: 'duplicate key value violates unique constraint "uq_demand_responses_current"' } });
  assert.deepEqual((await propose(twice)).error, { code: "VALIDATION", message: rules.RESPONSE_ALREADY_SAVED_MESSAGE });
  for (const message of market.REFUSAL_GUARD_MESSAGES) {
    const f = proposeDb([row("p1", "proposed")], { data: null, error: { code: "P0001", message } });
    assert.deepEqual((await propose(f, { editedProposalId: "p1" })).error, { code: "VALIDATION", message });
  }
});

test("la société décline : proposition en attente retirée ; après un refus du revendeur, une autre ligne ; déjà déclinée, rien", async () => {
  const decline = async (rows, write) => {
    const f = fakeDb({ auth: { getSession: session }, responses: { company_members: [member], demand_responses: [ok(rows), ...(write ? [write] : [])] } });
    assert.equal((await market.createSupabaseMarketDemandService(f.client).refuse(DEMAND)).ok, true);
    return f;
  };
  const pending = await decline([refused("p1", "20"), row("p2", "proposed")], ok({ id: "p2" }));
  assert.deepEqual(written(pending), [["update", { production_id: null, status: "refused" }]]);
  assert.deepEqual(targetOf(pending), [["eq", "id", "p2"]]);
  const afterRefusal = await decline([refused("p1", "20")], ok({ id: "d" }));
  assert.deepEqual(written(afterRefusal), [["insert", { demand_id: DEMAND, company_id: COMPANY, production_id: null, status: "refused" }]]);
  assert.deepEqual(written(await decline([declined("d", "20")])), []);
});

test("base sans la 054 : colonne inconnue redemandée une fois, l'unique ligne est réutilisée comme avant", async () => {
  const unknown = { data: null, error: { code: "42703", message: "column demand_responses.reseller_refused_at does not exist" } };
  const f = fakeDb({ auth: { getSession: session }, responses: {
    company_members: [member], productions: [ok({ id: PRODUCTION, product_id: "p-1", unit: "tonne", company_id: COMPANY })], demands: [ok({ id: DEMAND, product_id: "p-1" })],
    demand_responses: [unknown, ok([without054(withdrawn("p1", "20"))]), ok({ id: "p1" })], "rpc:notify_reseller_of_demand_response": [ok(null)],
  } });
  assert.equal((await propose(f)).ok, true);
  assert.deepEqual(written(f), [["update", TERMS]]);
  assert.deepEqual(targetOf(f), [["eq", "id", "p1"]]);
});

// ─── Ce que lit la société ───────────────────────────────────────────────────

const marketRow = (over = {}) => ({
  id: DEMAND, reseller_id: "rev-1", demand_type: "general", product_id: "p-1", target_company_id: null, quantity: "10", unit: "tonne", country_id: "co-1", province_id: "pv-1", city: null,
  target_period_start: null, target_period_end: null, notes: null, status: "active", created_at: "2026-12-19T08:00:00Z",
  product: { id: "p-1", name: "Maïs", category: "Céréales", image_url: null }, province: { id: "pv-1", name: "Province A" }, country: { id: "co-1", name: "Pays d'essai" }, responses: [], ...over,
});
const detailDb = (demand, responses) => fakeDb({ auth: { getSession: session }, responses: {
  company_members: [member], demands: [ok(demand)], companies: [ok({ id: COMPANY, name: "Société d'essai" })], productions: [ok([])],
  demand_responses: [ok(responses)], resellers: [ok(null)],
} });

test("fiche : réponse actuelle et toutes les précédentes, avec numéro, date et motif de chaque refus", async () => {
  const f = detailDb(marketRow(), [refused("p1", "20", "Trop cher"), refused("p2", "22", "Trop tard"), row("p3", "proposed", { created_at: "2026-12-24T08:00:00Z" })]);
  const { demand } = (await market.createSupabaseMarketDemandService(f.client).getDemand(DEMAND)).data;
  assert.deepEqual([demand.myResponse.id, demand.myResponse.proposalNumber], ["p3", 3]);
  assert.deepEqual(
    demand.earlierResponses.map((r) => [r.id, r.proposalNumber, r.refusedAt, r.refusalReason]),
    [["p2", 2, "2026-12-22T18:00:00Z", "Trop tard"], ["p1", 1, "2026-12-20T18:00:00Z", "Trop cher"]]
  );
  assert.equal(domain.editedProposalId(demand), "p3", "le formulaire modifie la proposition en attente");
  assert.equal(domain.awaitsProposal(demand), false);
});

test("liste : une demande dont la proposition vient d'être refusée reste affichée ; déclinée ou retirée, elle en sort", async () => {
  const f = fakeDb({ auth: { getSession: session }, responses: {
    company_members: [member], companies: [ok({ id: COMPANY, name: "Société d'essai" })],
    demands: [ok([
      marketRow({ id: "d-refus", responses: [refused("p1", "20"), row("x", "proposed", { company_id: OTHER_COMPANY })] }),
      marketRow({ id: "d-attente", responses: [refused("p1", "20"), row("p2", "proposed")] }),
      marketRow({ id: "d-retiree", responses: [refused("p1", "20"), withdrawn("p2", "22")] }),
      marketRow({ id: "d-declinee", responses: [declined("d", "20")] }),
    ])],
    v_market_demands_aggregated: [ok([])], products: [ok([])], provinces: [ok([])], productions: [ok([])],
  } });
  const { demands: list } = (await market.createSupabaseMarketDemandService(f.client).getOverview()).data;
  assert.deepEqual(list.map((d) => [d.id, d.myResponse.id, domain.awaitsProposal(d)]), [["d-refus", "p1", true], ["d-attente", "p2", false]]);
  assert.equal(list[0].earlierResponses.length, 0, "réponse d'une autre société ignorée");
});

test("demande générale terminée : la société garde ses propositions et leurs refus, sans rien d'autre", async () => {
  const f = detailDb(null, [refused("p1", "20", "Trop cher"), row("p2", "proposed", { created_at: "2026-12-22T08:00:00Z" })]);
  const r = await market.createSupabaseMarketDemandService(f.client).getDemand(DEMAND);
  assert.equal(domain.isClosedMarketDemand(r.data), true);
  assert.equal(r.data.closedDemandId, DEMAND);
  assert.deepEqual(r.data.responses.map((x) => [x.id, x.refusalReason]), [["p2", null], ["p1", "Trop cher"]]);
  assert.deepEqual(callsOf(f, "demand_responses")[0].ops.slice(2), [["eq", "demand_id", DEMAND], ["eq", "company_id", COMPANY]]);
  assert.equal(callsOf(f, "resellers").length, 0, "rien d'autre n'est lu");
  // Aucune réponse de la société : demande introuvable, comme avant.
  assert.equal((await market.createSupabaseMarketDemandService(detailDb(null, []).client).getDemand(DEMAND)).error.code, "NOT_FOUND");
});

// ─── Ce que lit le revendeur ─────────────────────────────────────────────────

test("revendeur : à décider d'abord, puis l'historique ; chaque proposition garde son statut, son numéro et son motif", async () => {
  const named = (r, name) => ({ ...r, company: { name } });
  const demand = marketRow({
    reseller_id: USER, country: { id: "co-1", name: "Pays d'essai", code: "ESS" }, target_company: null, production: null,
    responses: [
      named(refused("p1", "20", "Trop cher"), "Société A"),
      named(row("q1", "ordered", { company_id: OTHER_COMPANY, created_at: "2026-12-26T08:00:00Z" }), "Société B"),
      named(row("p2", "proposed", { created_at: "2026-12-22T08:00:00Z" }), "Société A"),
    ],
  });
  const f = fakeDb({ auth: { getSession: session }, responses: { demands: [ok(demand)] } });
  const { proposals } = (await demandService.createSupabaseDemandService(f.client).getMine(DEMAND)).data;
  assert.deepEqual(
    proposals.map((p) => [p.id, p.companyName, p.status, p.proposalNumber, demands.proposalBadge(p).label]),
    [["p2", "Société A", "proposed", 2, "En attente de votre décision"], ["q1", "Société B", "ordered", null, "Commandée"], ["p1", "Société A", "cancelled", 1, "Refusée par vous"]]
  );
  assert.equal(proposals[2].refusalReason, "Trop cher", "le refus précédent n'est pas écrasé");
  assert.deepEqual(proposals.map((p) => demands.canRefuseProposal(p)), [true, false, false]);
});

test("mêmes mots sur le Web et le téléphone : refus, retrait, historique, demande terminée", () => {
  const web = ["CompanyResponseCard", "CompanyDemandDetailView", "CompanyClosedDemandView", "CompanyDemandProposalModal", "DemandResponsesModal", "ReceivedProposalBadge"]
    .map((name) => read(`../../src/components/demands/${name}.tsx`))
    .join("\n")
    .replace(/&apos;/g, "'")
    .replace(/\s+/g, " ");
  const { RESELLER_REFUSAL_TEXTS: refusal, SUCCESSIVE_TEXTS: successive, REFUSED_BY_RESELLER_DISPLAY, WITHDRAWN_DISPLAY } = domain;
  const { REFUSAL_TEXTS: ask } = demands;
  for (const text of [
    "Le revendeur a refusé cette proposition le", refusal.reasonTitle, refusal.noReason, refusal.kept,
    "Votre société a retiré cette proposition le", "Votre société a refusé cette demande le",
    successive.newTitle, successive.newDescription, successive.closedTitle, successive.closedDescription, successive.historyTitle(1), "Réponses précédentes (",
    successive.notOpen, REFUSED_BY_RESELLER_DISPLAY.title, REFUSED_BY_RESELLER_DISPLAY.badge, WITHDRAWN_DISPLAY.title, WITHDRAWN_DISPLAY.badge,
    ask.title, ask.reasonLabel, ask.reasonPlaceholder, ask.reasonHelper, ask.confirm, ask.keep, ask.consequence(false), ask.doneFallback, demands.DECLINED_WITHOUT_OFFER,
  ]) assert.ok(web.includes(text), text);
  assert.ok(ask.consequence(true).startsWith(ask.consequence(false)));
  assert.ok(web.includes(ask.consequence(true).slice(ask.consequence(false).length)), "suite annoncée si la demande est active");
});

// ─── Verrou et base ──────────────────────────────────────────────────────────

test("verrou : dans l'essai, ajouter ou modifier ses conditions ; jamais supprimer, ni écrire le refus, la société ou les dates", async () => {
  const essai = (f) => gate.createWriteGatedClient(f.client, gate.WRITE_POLICY_BY_APP.essai).from("demand_responses");
  const blocked = [
    (t) => t.delete().eq("id", "p1"),
    (t) => t.upsert({ demand_id: DEMAND }),
    ...["reseller_refused_at", "reseller_refusal_reason", "company_id", "demand_id", "created_at", "updated_at"].map(
      (column) => (t) => t.update({ status: "refused", [column]: null }).eq("id", "p1")
    ),
  ];
  for (const attempt of blocked) {
    const f = fakeDb({ responses: { demand_responses: [ok(null)] } });
    assert.notEqual((await attempt(essai(f))).error, null);
    assert.deepEqual(written(f), [], "aucune écriture transmise");
  }
  const open = fakeDb({ responses: { demand_responses: [ok({ id: "p2" }), ok({ id: "p2" })] } });
  assert.equal((await essai(open).insert({ demand_id: DEMAND, company_id: COMPANY, ...TERMS }).select("id").single()).error, null);
  assert.equal((await essai(open).update(TERMS).eq("id", "p2").select("id").single()).error, null);
  const production = fakeDb({});
  const closed = gate.createWriteGatedClient(production.client, gate.WRITE_POLICY_BY_APP.production).from("demand_responses");
  for (const op of ["insert", "update"]) assert.notEqual((await closed[op](TERMS)).error, null, op);
  assert.equal(production.calls.length, 0, "production : rien n'est transmis");
});

test("migration 054 : plusieurs propositions, une seule en cours ; mêmes messages que le téléphone ; plus aucun « upsert »", () => {
  const dir = ["../../supabase/pending/", "../../supabase/migrations/"].find(
    (d) => existsSync(new URL(d, import.meta.url)) && readdirSync(new URL(d, import.meta.url)).some((n) => /000054_refus_proposition_revendeur\.sql$/.test(n))
  );
  const sql = read(dir + readdirSync(new URL(dir, import.meta.url)).find((n) => /000054_refus_proposition_revendeur\.sql$/.test(n)));
  assert.match(sql, /DROP CONSTRAINT uq_demand_company_response/);
  assert.match(sql, /CREATE UNIQUE INDEX uq_demand_responses_current\s+ON public\.demand_responses \(demand_id, company_id\)\s+WHERE status IN \('proposed', 'accepted', 'ordered'\)/);
  for (const message of market.REFUSAL_GUARD_MESSAGES) assert.ok(sql.includes(message.replace(/'/g, "''")), message);
  assert.doesNotMatch(read("../src/services/supabase/marketDemands.ts"), /\.upsert\(/);
  assert.doesNotMatch(read("../../src/lib/actions/demands.ts"), /\.upsert\(/);
});
