// Porte G3, étape G3-1 (pilotage § 24.16, 2026-12-14) : politique PRÉPARÉE, NON BRANCHÉE.
// Ce fichier prouve : (1) que G3-1 n'est en vigueur dans aucune application et que la production reste
// celle de G2 (Radiza Essai suit la politique de recette depuis le 2026-12-26) ; (2) que G3-1 n'ouvrirait que
// les écritures listées (demandes du Revendeur, campagnes de la Société sans modification) ; (3) que
// chacune existe en production avec EXECUTE pour authenticated seulement (relevé du 2026-12-14) ;
// (4) que le retour à G2 referme tout. Double du client (helpers/fakeSupabase.mjs) : aucun réseau.
// Valeurs d'essai seulement (identifiants 00000000-…, adresses en .invalid) : elles ne sortent pas
// des tests (Règle 2).
import "./helpers/aliases.mjs";
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { fakeDb } from "./helpers/fakeSupabase.mjs";

const gate = await import("../src/services/supabase/writeGate.ts");
const errors = await import("../src/services/supabase/errors.ts");
const supa = await import("../src/services/supabase/index.ts");

const read = (rel) => readFileSync(fileURLToPath(new URL(rel, import.meta.url)), "utf8");
const USER = "00000000-0000-4000-8000-0000000000f1";
const COMPANY = "00000000-0000-4000-8000-0000000000c1";
const DEMAND = "00000000-0000-4000-8000-0000000000d1";
const PRODUCTION = "00000000-0000-4000-8000-0000000000a1";
const CAMPAIGN = "00000000-0000-4000-8000-0000000000e1";
const DESTINATION = "00000000-0000-4000-8000-0000000000e2";
const session = { data: { session: { user: { id: USER, email: "compte@essai.invalid" } } }, error: null };
const many = (response, n = 6) => Array.from({ length: n }, () => response);
const WRITE_OPS = new Set(["insert", "update", "upsert", "delete"]);
const config = { url: "https://exemple-essai.supabase.co", anonKey: "sb_publishable_essai", webUrl: "https://web-essai.example" };

const G3_1_RPCS = [
  "cancel_demand",
  "create_campaign_with_destinations",
  "create_general_demand",
  "create_production_demand",
  "notify_resellers_on_campaign_opened",
  "reopen_campaign",
  "update_demand",
  "update_destination_arrival_date",
];

function writesReached(f) {
  const reads = new Set(gate.READ_ONLY_RPCS.map((n) => `rpc:${n}`));
  return f.calls
    .filter((c) => (c.key.startsWith("rpc:") && !reads.has(c.key)) || c.ops.some(([op]) => WRITE_OPS.has(op)))
    .map((c) => (c.key.startsWith("rpc:") ? c.key : `${c.key}:${c.ops.find(([op]) => WRITE_OPS.has(op))[0]}`));
}
function services(f, policy) {
  return supa.createSupabaseServices(gate.createWriteGatedClient(f.client, policy), {
    config,
    contracts: supa.MOBILE_ENABLED_CONTRACTS,
    securePkce: true,
  });
}
function assertLocked(result, label) {
  assert.equal(result.ok, false, `${label} : refusé`);
  assert.equal(result.error.code, "NOT_CONNECTED", `${label} : code`);
  assert.equal(result.error.message, errors.READ_ONLY_MESSAGE, `${label} : message`);
}
const demandInput = { productId: "pr-1", quantity: 2, unit: "tonne", countryId: "co-1", provinceId: "prov-1", city: "", periodStart: "", periodEnd: "", notes: "" };
const campaignInput = {
  productionId: PRODUCTION, title: "Campagne d'essai", description: "", marketableQuantity: 10, unitPrice: 5, currency: "USD",
  minOrderQuantity: null, startDate: "2099-01-01", endDate: "2099-12-31", availabilityPeriod: "", status: "active",
  destinations: [{ provinceId: "prov-1", cityName: "Ville d'essai", expectedArrivalDate: "2099-02-01", orderDeadlineDate: "", depots: [] }],
};

// Réponses du double pour les parcours G3-1 (Revendeur et Société).
function g31Responses() {
  return {
    company_members: many({ data: { company_id: COMPANY, role: "owner" }, error: null }),
    campaigns: [
      { data: { id: CAMPAIGN, status: "draft", production: { status: "harvested" } }, error: null },
      { data: { id: CAMPAIGN, end_date: "2099-12-31", campaign_destinations: [{ id: DESTINATION, order_deadline_date: null }] }, error: null },
      { data: [{ id: CAMPAIGN }], error: null },
    ],
    campaign_delivery_zones: [{ data: null, error: null, count: 1 }],
    "rpc:create_general_demand": [{ data: DEMAND, error: null }],
    "rpc:update_demand": [{ data: null, error: null }],
    "rpc:create_production_demand": [{ data: DEMAND, error: null }],
    "rpc:cancel_demand": [{ data: null, error: null }],
    "rpc:create_campaign_with_destinations": [{ data: CAMPAIGN, error: null }],
    "rpc:notify_resellers_on_campaign_opened": many({ data: null, error: null }),
    "rpc:reopen_campaign": [{ data: "active", error: null }],
    "rpc:update_destination_arrival_date": [{ data: [{ success: true, notified_resellers_count: 1, message: "Date modifiée (essai)." }], error: null }],
  };
}
async function runG31Writes(s) {
  return {
    createGeneral: await s.demands.createGeneral(demandInput),
    update: await s.demands.update(DEMAND, demandInput),
    createOnProduction: await s.demands.createOnProduction({ productionId: PRODUCTION, quantity: 2, provinceId: "prov-1", city: "", notes: "" }),
    cancel: await s.demands.cancel(DEMAND),
    create: await s.companyCampaigns.create(campaignInput),
    setStatus: await s.companyCampaigns.setStatus(CAMPAIGN, "active"),
    reopen: await s.companyCampaigns.reopen(CAMPAIGN, { newEndDate: "", deadlines: [{ destinationId: DESTINATION, orderDeadlineDate: "2099-03-01" }] }),
    postpone: await s.companyCampaigns.postponeDestination(DESTINATION, "2099-02-15", null),
  };
}

// ── Politique en vigueur et politique préparée ───────────────────────────────────────────────────
test("en vigueur : production en G2, essai en recette ; G3-1 référencée nulle part ailleurs que dans le verrou", () => {
  assert.equal(gate.WRITE_POLICY_BY_APP.production, gate.G2_WRITE_POLICY, "production en consultation seule (G2)");
  for (const [app, policy] of Object.entries(gate.WRITE_POLICY_BY_APP)) assert.notEqual(policy, gate.G3_1_WRITE_POLICY, app);
  const src = read("../src/services/supabase/writeGate.ts");
  assert.match(src, /= Object\.freeze\(\{\n  essai: RECETTE_ESSAI_WRITE_POLICY,\n  production: G2_WRITE_POLICY,\n\}\);/, "une seule ligne à changer par application, et à rétablir pour revenir");
  const files = [];
  const walk = (dir) => {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      const full = new URL(entry.name + (entry.isDirectory() ? "/" : ""), dir);
      if (entry.isDirectory()) walk(full);
      else if (/\.(ts|tsx)$/.test(entry.name)) files.push(full);
    }
  };
  walk(new URL("../src/", import.meta.url));
  walk(new URL("../app/", import.meta.url));
  for (const file of files) {
    const name = fileURLToPath(file).replace(/\\/g, "/");
    if (name.endsWith("/services/supabase/writeGate.ts")) continue;
    assert.doesNotMatch(readFileSync(file, "utf8"), /G3_1_WRITE_POLICY/, `${name} : G3-1 branchée hors du verrou`);
  }
  assert.match(read("../src/services/supabase/bootstrap.ts"), /effectiveWritePolicy\(WRITE_POLICY_BY_APP\[identity\.variant\], identity, reading\.config\.url\)/);
});

test("G3-1 : exactement huit fonctions, la seule table campaigns en update du seul status, aucune opération Auth ; figée", () => {
  const p = gate.G3_1_WRITE_POLICY;
  assert.match(p.phase, /^G3-1/);
  assert.deepEqual([...p.rpc].sort(), G3_1_RPCS);
  assert.deepEqual(Object.keys(p.tables), ["campaigns"]);
  assert.deepEqual([...p.tables.campaigns], ["update"]);
  assert.deepEqual(Object.keys(p.updateColumns), ["campaigns"]);
  assert.deepEqual([...p.updateColumns.campaigns], ["status"]);
  assert.deepEqual([...p.auth], []);
  for (const part of [p, p.rpc, p.tables, p.tables.campaigns, p.auth, p.updateColumns, p.updateColumns.campaigns]) assert.ok(Object.isFrozen(part));
  for (const fn of p.rpc) assert.ok(!gate.READ_ONLY_RPCS.includes(fn), `${fn} : écriture, pas lecture`);
});

test("G3-1 : chaque fonction est appelée par un service du mobile et existe en production, EXECUTE pour authenticated seulement", () => {
  const fixture = JSON.parse(read("../../tests/fixtures/rpc-signatures-production.json"));
  const byName = new Map(fixture.functions.map((f) => [f.name, f]));
  const code = ["demands.ts", "companyCampaigns.ts"].map((f) => read(`../src/services/supabase/${f}`)).join("\n");
  for (const fn of gate.G3_1_WRITE_POLICY.rpc) {
    const prod = byName.get(fn);
    assert.ok(prod, `${fn} : présente dans le relevé de production`);
    assert.equal(prod.authenticated, true, `${fn} : EXECUTE pour authenticated`);
    assert.equal(prod.anon, false, `${fn} : jamais pour anon`);
    assert.ok(code.includes(`"${fn}"`), `${fn} : appelée par demands.ts ou companyCampaigns.ts`);
  }
  // La modification de campagne (G3-2) n'est pas ouverte, même si la fonction existe en production.
  assert.ok(byName.has("update_campaign_with_destinations"));
  assert.ok(!gate.G3_1_WRITE_POLICY.rpc.includes("update_campaign_with_destinations"));
  // Le mobile ne met à jour que le statut d'une campagne : c'est la colonne ouverte.
  const campaigns = read("../src/services/supabase/companyCampaigns.ts");
  const updates = [...campaigns.matchAll(/\.update\(([^)]*)\)/g)].map((m) => m[1].trim());
  assert.deepEqual(updates, ["{ status }"]);
});

// ── Verrou réglé sur G3-1 ────────────────────────────────────────────────────────────────────────
test("verrou G3-1 : update de campaigns limité à status ; autres écritures directes et autres fonctions refusées sans réseau", async () => {
  const f = fakeDb({ responses: { campaigns: [{ data: [{ id: CAMPAIGN }], error: null }] } });
  const db = gate.createWriteGatedClient(f.client, gate.G3_1_WRITE_POLICY);
  assert.equal((await db.from("campaigns").update({ status: "paused" }).eq("id", CAMPAIGN).eq("company_id", COMPANY).select("id")).error, null);
  const before = f.calls.length;
  const blocked = [
    await db.from("campaigns").update({ status: "active", marketable_quantity: 999 }).eq("id", CAMPAIGN),
    await db.from("campaigns").update({ title: "x" }).eq("id", CAMPAIGN),
    await db.from("campaigns").update({}).eq("id", CAMPAIGN),
    await db.from("campaigns").update(null).eq("id", CAMPAIGN),
    await db.from("campaigns").insert({ id: "x" }),
    await db.from("campaigns").upsert({ id: CAMPAIGN, status: "active" }),
    await db.from("campaigns").delete().eq("id", CAMPAIGN),
    await db.from("demands").insert({ id: DEMAND }),
    await db.from("demands").update({ status: "cancelled" }).eq("id", DEMAND),
    await db.from("campaign_destinations").update({ expected_arrival_date: "2099-01-01" }).eq("id", DESTINATION),
    await db.from("notifications").update({ read_at: "2026-12-14T00:00:00Z" }).eq("id", "n-1"),
    await db.from("demand_responses").upsert({ demand_id: DEMAND }),
    await db.from("profiles").update({ phone: "" }).eq("id", USER),
    await db.rpc("update_campaign_with_destinations", { p_campaign_id: CAMPAIGN }),
    await db.rpc("create_order_with_reservation", { p_campaign_id: CAMPAIGN }),
    await db.rpc("notify_company_on_demand_received", { p_demand_id: DEMAND }),
    await db.rpc("complete_user_onboarding", {}),
    await db.rpc("fonction_inconnue"),
  ];
  for (const b of blocked) assert.equal(b.error.code, errors.READ_ONLY_CODE);
  assert.equal(f.calls.length, before, "aucune écriture refusée n'a atteint le client");
  assert.equal((await db.auth.signUp({ email: "a@essai.invalid", password: "essai-seulement" })).error.code, errors.READ_ONLY_CODE);
  assert.equal((await db.auth.resetPasswordForEmail("a@essai.invalid")).error.code, errors.READ_ONLY_CODE);
});

test("services sous G3-1 : demandes et campagnes envoyées avec les arguments attendus ; rien d'autre n'atteint le client", async () => {
  const f = fakeDb({ auth: { getSession: session }, responses: g31Responses() });
  const r = await runG31Writes(services(f, gate.G3_1_WRITE_POLICY));
  for (const [name, result] of Object.entries(r)) assert.equal(result.ok, true, `${name} : ${JSON.stringify(result.error)}`);
  assert.deepEqual(writesReached(f), [
    "rpc:create_general_demand",
    "rpc:update_demand",
    "rpc:create_production_demand",
    "rpc:cancel_demand",
    "rpc:create_campaign_with_destinations",
    "campaigns:update",
    "rpc:notify_resellers_on_campaign_opened",
    "rpc:reopen_campaign",
    "rpc:notify_resellers_on_campaign_opened",
    "rpc:update_destination_arrival_date",
  ], "création ouverte d'emblée : pas de second appel de notification (MP-4 notifie dans sa transaction)");
  const update = f.calls.find((c) => c.key === "campaigns" && c.ops.some(([op]) => op === "update"));
  assert.deepEqual(update.ops, [["from", "campaigns"], ["update", { status: "active" }], ["eq", "id", CAMPAIGN], ["eq", "company_id", COMPANY], ["select", "id"]]);
  const args = (key) => f.calls.find((c) => c.key === key).ops[0][2];
  assert.deepEqual(Object.keys(args("rpc:create_general_demand")).sort(), ["p_city", "p_country_id", "p_notes", "p_product_id", "p_province_id", "p_quantity", "p_target_period_end", "p_target_period_start", "p_unit"]);
  assert.deepEqual(Object.keys(args("rpc:create_production_demand")).sort(), ["p_city", "p_notes", "p_production_id", "p_province_id", "p_quantity"]);
  assert.deepEqual(args("rpc:cancel_demand"), { p_demand_id: DEMAND });
  assert.deepEqual(args("rpc:reopen_campaign"), { p_campaign_id: CAMPAIGN, p_new_end_date: null, p_destination_deadlines: [{ destination_id: DESTINATION, order_deadline_date: "2099-03-01" }] });
  assert.deepEqual(args("rpc:update_destination_arrival_date"), { p_destination_id: DESTINATION, p_new_arrival_date: "2099-02-15", p_new_order_deadline: null });
  assert.deepEqual(args("rpc:notify_resellers_on_campaign_opened"), { p_campaign_id: CAMPAIGN });
});

test("services sous G3-1 : commandes, livraison, propositions, notifications, profils, Auth et modification de campagne restent fermés", async () => {
  const f = fakeDb({ auth: { getSession: session }, responses: {
    profiles: many({ data: { role: "reseller" }, error: null }),
    resellers: many({ data: { id: USER, province_id: "prov-1", city: "Ville d'essai", delivery_address: null }, error: null }),
    demand_responses: many({ data: { proposed_quantity: "7", currency: "CDF" }, error: null }),
    provinces: many({ data: { id: "prov-1", name: "Province d'essai" }, error: null }),
    company_members: many({ data: { company_id: COMPANY, role: "owner" }, error: null }),
    productions: many({ data: { id: PRODUCTION, product_id: "pr-1", unit: "tonne", company_id: COMPANY }, error: null }),
    demands: many({ data: { id: DEMAND, product_id: "pr-1" }, error: null }),
    // Modification de campagne (branchée le 2026-12-19) : lectures préalables, puis écriture par MP-5.
    campaigns: many({ data: { id: CAMPAIGN, company_id: COMPANY, production_id: PRODUCTION, status: "active", end_date: "2099-12-31", marketable_quantity: 100, campaign_destinations: [{ order_deadline_date: null }] }, error: null }),
    campaign_destinations: many({ data: [], error: null }),
    campaign_depots: many({ data: [], error: null }),
  } });
  const s = services(f, gate.G3_1_WRITE_POLICY);
  assertLocked(await s.orders.create({ campaignId: CAMPAIGN, quantity: 3, destinationId: null, depotId: null, deliveryCity: "", deliveryAddress: "", notes: "" }), "commande");
  assertLocked(await s.orders.cancel("ord-1", "Motif d'essai"), "annulation de commande");
  assertLocked(await s.orders.createFromProposal({ proposalId: "resp-1", deliveryProvinceId: "prov-1", deliveryCity: "Ville", deliveryAddress: "", notes: "", expectedUnitPrice: 40 }), "commande depuis une proposition");
  assertLocked(await s.profile.updateResellerGeneral({ fullName: "Nom d'essai", phone: "", businessName: "", resellerType: "wholesaler" }), "profil Revendeur");
  assertLocked(await s.profile.updateResellerLocation({ provinceId: "prov-1", city: "", deliveryAddress: "" }), "territoire");
  assertLocked(await s.notifications.markRead("n-1"), "notification lue");
  assertLocked(await s.notifications.markAllRead(), "tout marquer comme lu");
  assertLocked(await s.companyOrders.updateStatus("ord-1", "confirmed"), "statut de commande");
  assertLocked(await s.companyOrders.cancel("ord-1"), "annulation Société");
  assertLocked(await s.companyOrders.confirmDelivery("ord-1", ""), "confirmation de livraison");
  assertLocked(await s.marketDemands.refuse(DEMAND), "refus d'une demande");
  assertLocked(await s.marketDemands.propose({ demandId: DEMAND, productionId: PRODUCTION, proposedQuantity: 5, unitPrice: 10, currency: "USD", message: "" }), "proposition");
  assertLocked(await s.profile.updateCompanyProfile({ name: "Société d'essai", description: "", address: "", phone: "", email: "", city: "" }), "profil Société");
  assertLocked(await s.auth.signUp({ email: "nouveau@essai.invalid", password: "essai-seulement", fullName: "Nom d'essai", accountType: "reseller", phone: "" }), "inscription");
  assertLocked(await s.auth.requestPasswordReset("compte@essai.invalid"), "mot de passe oublié");
  // Modification de campagne : branchée (MP-5, 2026-12-19) mais hors G3-1 (porte G3-2) : refusée sur le téléphone.
  const edit = await s.companyCampaigns.update(CAMPAIGN, campaignInput);
  assert.equal(edit.ok, false);
  assert.equal(edit.error.code, "NOT_CONNECTED");
  assert.equal(f.calls.some((c) => c.key === "rpc:update_campaign_with_destinations"), false, "MP-5 jamais appelée sous G3-1");
  assert.deepEqual(writesReached(f), [], "aucune écriture hors G3-1 n'a atteint le client");
});

// ── Retour à G2 ──────────────────────────────────────────────────────────────────────────────────
test("retour à G2 : les mêmes parcours G3-1 sont tous refusés sur le téléphone, aucune écriture n'est envoyée", async () => {
  const f = fakeDb({ auth: { getSession: session }, responses: g31Responses() });
  const r = await runG31Writes(services(f, gate.G2_WRITE_POLICY));
  for (const [name, result] of Object.entries(r)) assertLocked(result, name);
  assert.deepEqual(writesReached(f), []);
});
