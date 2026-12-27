// Date de livraison estimée des propositions sur le mobile (MP-1, D-12 option Z1, 2026-12-19).
// « Aujourd'hui » = date du jour de la société dans le fuseau de sa province (company_local_today, 045),
// jamais la date du téléphone. La garde de la base (guard_demand_response_write) reste seule juge.
// Double du client (helpers/fakeSupabase.mjs) : aucun réseau ; valeurs d'essai seulement (Règle 2).
import "./helpers/aliases.mjs";
import { test } from "node:test";
import assert from "node:assert/strict";
import { fakeDb } from "./helpers/fakeSupabase.mjs";

const validation = await import("../src/domain/validation/proposal.ts");
const dates = await import("../src/domain/estimatedDeliveryDate.ts");
const market = await import("../src/services/supabase/marketDemands.ts");
const gate = await import("../src/services/supabase/writeGate.ts");

const USER = "00000000-0000-4000-8000-0000000000a1";
const COMPANY = "00000000-0000-4000-9000-0000000000a1";
const DEMAND = "00000000-0000-4000-a000-0000000000d1";
const PROD = "00000000-0000-4000-b000-0000000000f1";
const session = { data: { session: { user: { id: USER, email: "compte@essai.invalid" } } }, error: null };
const ok = (data) => ({ data, error: null });
const draft = (over = {}) => ({ demandId: DEMAND, productionId: PROD, quantityText: "5", unitPriceText: "100", currency: "USD", message: "", ...over });

test("formulaire : date facultative, jour même accepté, veille refusée, fuseau inconnu refusé (messages du Web)", () => {
  assert.equal(validation.validateProposal(draft()).value.estimatedDeliveryDate, null);
  assert.equal(validation.validateProposal(draft({ deliveryText: "19/12/2026", companyToday: "2026-12-19" })).value.estimatedDeliveryDate, "2026-12-19");
  assert.equal(validation.validateProposal(draft({ deliveryText: "18/12/2026", companyToday: "2026-12-19" })).errors.delivery, dates.ESTIMATED_DELIVERY_PAST_MESSAGE);
  assert.equal(validation.validateProposal(draft({ deliveryText: "20/12/2026", companyToday: null })).errors.delivery, dates.ESTIMATED_DELIVERY_NO_TIMEZONE_MESSAGE);
  assert.equal(validation.validateProposal(draft({ deliveryText: "31/02/2027", companyToday: "2026-12-19" })).errors.delivery, dates.ESTIMATED_DELIVERY_INVALID_MESSAGE);
});

const proposeDb = (todayResponse, writeResponse = ok({ id: "resp-1" })) => fakeDb({ auth: { getSession: session }, responses: {
  company_members: [ok({ company_id: COMPANY })],
  ...(todayResponse ? { "rpc:company_local_today": [todayResponse] } : {}),
  productions: [ok({ id: PROD, product_id: "p-1", unit: "tonne", company_id: COMPANY })],
  demands: [ok({ id: DEMAND, product_id: "p-1" })],
  demand_responses: [ok([]), writeResponse],
  "rpc:notify_reseller_of_demand_response": [ok(null)],
} });
const input = (over = {}) => ({ demandId: DEMAND, productionId: PROD, proposedQuantity: 5, unitPrice: 100, currency: "USD", message: null, ...over });
/** Première réponse de la société : nouvelle ligne, après la lecture de ses réponses. */
const savedOf = (f) => f.calls.filter((c) => c.key === "demand_responses")[1].ops.find((o) => o[0] === "insert")[1];

test("envoi : date contrôlée avec la date du jour de la SOCIÉTÉ, puis écrite avec la proposition", async () => {
  const f = proposeDb(ok("2026-12-19"));
  assert.equal((await market.createSupabaseMarketDemandService(f.client).propose(input({ estimatedDeliveryDate: "2026-12-19" }))).ok, true);
  assert.deepEqual(f.calls.find((c) => c.key === "rpc:company_local_today").ops[0][2], { p_company_id: COMPANY });
  assert.equal(savedOf(f).estimated_delivery_date, "2026-12-19");

  const veille = proposeDb(ok("2026-12-19"));
  const r = await market.createSupabaseMarketDemandService(veille.client).propose(input({ estimatedDeliveryDate: "2026-12-18" }));
  assert.deepEqual(r.error, { code: "VALIDATION", message: dates.ESTIMATED_DELIVERY_PAST_MESSAGE });
  assert.equal(veille.calls.some((c) => c.key === "demand_responses"), false, "refusée avant toute écriture");

  const sans = proposeDb(null);
  assert.equal((await market.createSupabaseMarketDemandService(sans.client).propose(input())).ok, true);
  assert.equal(sans.calls.some((c) => c.key === "rpc:company_local_today"), false, "sans date : aucune lecture");
  assert.equal(savedOf(sans).estimated_delivery_date, null);

  // Date du jour illisible : la garde de la base tranche (comme le Web) ; son refus est montré tel quel.
  const garde = proposeDb({ data: null, error: { code: "XX000", message: "panne" } }, { data: null, error: { code: "P0001", message: "La date de livraison estimée ne peut pas être antérieure à aujourd'hui." } });
  const g = await market.createSupabaseMarketDemandService(garde.client).propose(input({ estimatedDeliveryDate: "2026-12-01" }));
  assert.equal(g.error.message, "La date de livraison estimée ne peut pas être antérieure à aujourd'hui.");
  assert.ok(gate.READ_ONLY_RPCS.includes("company_local_today"), "lecture transmise par le verrou");
});
