// Service Supabase des commandes reçues par la Société (CompanyOrderService). Double du client
// (helpers/fakeSupabase.mjs) : aucun réseau. Valeurs d'essai seulement (Règle 2).
import "./helpers/aliases.mjs";
import { test } from "node:test";
import assert from "node:assert/strict";
import { fakeDb } from "./helpers/fakeSupabase.mjs";

const mod = await import("../src/services/supabase/companyOrders.ts");
const supa = await import("../src/services/supabase/index.ts");

const USER = "00000000-0000-4000-8000-0000000000a1";
const COMPANY = "00000000-0000-4000-9000-0000000000a1";
const session = { data: { session: { user: { id: USER, email: "societe@essai.invalid" } } }, error: null };
const member = { data: { company_id: COMPANY }, error: null };
const sqlRefusal = (message) => ({ message, code: "P0001" });

const orderRow = (over = {}) => ({
  id: "ord-1", order_number: "CMD-ESSAI-1", reseller_id: "rev-1", company_id: COMPANY, campaign_id: "camp-1", total_amount: "150", currency: "USD",
  delivery_city: "Ville saisie", delivery_address: "Adresse d'essai", status: "confirmed", notes: null, delivered_at: null, delivered_quantity: null, delivery_notes: null,
  campaign_title_snapshot: "Titre figé", expected_arrival_date_snapshot: "2026-12-20", destination_city_snapshot: null, depot_name_snapshot: null,
  destination: { id: "dest-1", city_name: "Ville D", expected_arrival_date: "2026-12-21" }, depot: null, created_at: "2026-12-01T10:00:00Z",
  reseller: { id: "rev-1", business_name: "Revendeur d'essai", city: "Ville R", delivery_address: "Rue R", provinces: [{ name: "Province R" }] },
  delivery_province: { id: "prov-1", name: "Province d'essai" },
  campaign: { id: "camp-1", title: "Campagne d'essai", unit: "tonne", unit_price: "50" },
  order_items: [{ id: "it-1", quantity: "3", unit: "tonne", unit_price: "50", subtotal: "150", product_name_snapshot: null, product: { id: "pr-1", name: "Maïs d'essai" } }, { id: "it-2", quantity: "1", unit: "tonne", unit_price: "10", subtotal: "10", product_name_snapshot: "Sorgho figé", product: null }],
  stock_reservations: [{ id: "res-1", quantity: "3", status: "active" }],
  ...over,
});

test("commandes reçues : société du compte, filtre company_id, aucun jeton du QR lu ; sans société : aucune lecture des commandes", async () => {
  const f = fakeDb({ auth: { getSession: session }, responses: {
    company_members: [member, { data: null, error: null }],
    companies: [{ data: null, error: null }],
    orders: [{ data: [orderRow()], error: null }],
  } });
  const svc = mod.createSupabaseCompanyOrderService(f.client);
  const r = await svc.listReceived();
  assert.deepEqual(r.data[0], { id: "ord-1", orderNumber: "CMD-ESSAI-1", status: "confirmed", createdAt: "2026-12-01T10:00:00Z", resellerName: "Revendeur d'essai", resellerCity: "Ville R", resellerProvince: "Province R", productName: "Maïs d'essai", productNames: ["Maïs d'essai", "Sorgho figé"], campaignId: "camp-1", campaignTitle: "Campagne d'essai", quantity: 3, unit: "tonne", unitPrice: 50, totalAmount: 150, currency: "USD", destinationCity: "Ville D", expectedArrivalDate: "2026-12-20", depotName: null, deliveryProvinceName: "Province d'essai", deliveryCity: "Ville saisie" });
  const orders = f.calls.find((c) => c.key === "orders").ops;
  assert.ok(!orders.find((o) => o[0] === "select")[1].includes("qr_code_token"));
  assert.deepEqual(orders.slice(2), [["eq", "company_id", COMPANY], ["order", "created_at", { ascending: false }]]);
  const none = await svc.listReceived();
  assert.equal(none.error.code, "FORBIDDEN");
  assert.equal(f.calls.filter((c) => c.key === "orders").length, 1, "sans société : aucune lecture des commandes");
});

test("fiche commande reçue : lignes, réservation, adresse du revendeur ; introuvable pour une autre société (filtre company_id)", async () => {
  const f = fakeDb({ auth: { getSession: session }, responses: {
    company_members: [member, member],
    orders: [{ data: orderRow(), error: null }, { data: null, error: null }],
  } });
  const svc = mod.createSupabaseCompanyOrderService(f.client);
  const d = (await svc.getReceived("ord-1")).data;
  assert.equal(d.lines.length, 2);
  assert.equal(d.lines[1].productName, "Sorgho figé");
  assert.deepEqual(d.reservation, { status: "active", quantity: 3 });
  assert.equal(d.resellerAddress, "Rue R");
  assert.deepEqual(f.calls.find((c) => c.key === "orders").ops.slice(2), [["eq", "id", "ord-1"], ["eq", "company_id", COMPANY], ["maybeSingle"]]);
  assert.equal((await svc.getReceived("ord-autre-societe")).error.code, "NOT_FOUND");
});

test("statut et annulation : fonctions SQL du Web, motif de la Société, refus métier montré, technique masqué", async () => {
  const f = fakeDb({ auth: { getSession: session }, responses: {
    "rpc:update_order_status": [{ data: null, error: null }, { data: null, error: sqlRefusal("Transition non autorisée : confirmed → pending") }, { data: null, error: sqlRefusal("null value in column x") }],
    "rpc:cancel_order_and_release_reservation": [{ data: null, error: null }, { data: null, error: sqlRefusal("Accès refusé : commande d'une autre société.") }],
  } });
  const svc = mod.createSupabaseCompanyOrderService(f.client);
  assert.equal((await svc.updateStatus("ord-1", "preparing")).ok, true);
  assert.deepEqual(f.calls[0].ops[0][2], { p_order_id: "ord-1", p_new_status: "preparing" });
  assert.equal((await svc.updateStatus("ord-1", "preparing")).error.message, "Transition non autorisée : confirmed → pending");
  assert.equal((await svc.updateStatus("ord-1", "preparing")).error.message, mod.STATUS_UPDATE_FAILED_MESSAGE);
  assert.equal((await svc.cancel("ord-1")).ok, true);
  assert.deepEqual(f.calls.find((c) => c.key === "rpc:cancel_order_and_release_reservation").ops[0][2], { p_order_id: "ord-1", p_reason: "Annulation demandée par l'exploitation agricole" });
  assert.equal((await svc.cancel("ord-1")).error.message, "Accès refusé : commande d'une autre société.");
});

test("recherche pour livraison : réponse neutre identique (introuvable, autre société, sans société), jeton jamais recopié", async () => {
  const found = { order_id: "ord-1", order_number: "CMD-ESSAI-1", qr_code_token: "jeton-essai", status: "ready", total_amount: "150", currency: "USD", created_at: "2026-12-01T10:00:00Z", delivered_at: null, delivered_quantity: null, delivery_notes: null, delivery_province_name: "Province d'essai", delivery_city: "Ville D", delivery_address: null, reseller_id: "rev-1", reseller_business_name: "Revendeur d'essai", company_id: COMPANY, company_name: "Société A", campaign_title: "Campagne d'essai", production_title: null, total_ordered_quantity: "3", unit: "tonne", items: [{ product_id: "pr-1", product_name: "Maïs d'essai", quantity: "3", unit: "tonne", unit_price: "50", subtotal: "150" }] };
  const f = fakeDb({ auth: { getSession: session }, responses: {
    company_members: [member, member, member, { data: null, error: null }],
    companies: [{ data: null, error: null }],
    "rpc:lookup_order_for_delivery": [{ data: [found], error: null }, { data: [], error: null }, { data: [{ ...found, company_id: "autre-societe" }], error: null }],
  } });
  const svc = mod.createSupabaseCompanyOrderService(f.client);
  assert.equal((await svc.lookupForDelivery("   ")).error.message, mod.LOOKUP_EMPTY_MESSAGE);
  const r = await svc.lookupForDelivery(" CMD-ESSAI-1 ");
  assert.equal(r.ok, true);
  assert.ok(!("qrToken" in r.data) && !JSON.stringify(r.data).includes("jeton-essai"), "le jeton n'est jamais recopié côté Société");
  assert.equal(r.data.totalOrderedQuantity, 3);
  assert.deepEqual(f.calls.find((c) => c.key === "rpc:lookup_order_for_delivery").ops[0][2], { p_identifier: "CMD-ESSAI-1" });
  const absent = await svc.lookupForDelivery("CMD-INCONNUE");
  const other = await svc.lookupForDelivery("CMD-AUTRE");
  const noCompany = await svc.lookupForDelivery("CMD-ESSAI-1");
  for (const neutral of [absent, other, noCompany]) assert.deepEqual(neutral.error, { code: "NOT_FOUND", message: mod.LOOKUP_NEUTRAL_MESSAGE });
});

test("confirmation de livraison : notes nettoyées, déjà livrée signalée, réponse de la fonction SQL", async () => {
  const f = fakeDb({ auth: { getSession: session }, responses: { "rpc:confirm_order_delivery": [
    { data: [{ order_id: "ord-1", order_number: "CMD-ESSAI-1", status: "delivered", delivered_at: "2026-12-03T12:00:00Z", delivered_quantity: "3" }], error: null },
    { data: null, error: sqlRefusal("Cette commande a déjà été livrée.") },
    { data: null, error: sqlRefusal("Seule une commande prête peut être livrée.") },
  ] } });
  const svc = mod.createSupabaseCompanyOrderService(f.client);
  assert.deepEqual((await svc.confirmDelivery("ord-1", "  ")).data, { orderId: "ord-1", orderNumber: "CMD-ESSAI-1", deliveredAt: "2026-12-03T12:00:00Z", deliveredQuantity: 3 });
  assert.deepEqual(f.calls[0].ops[0][2], { p_order_id: "ord-1", p_notes: null });
  assert.equal((await svc.confirmDelivery("ord-1", null)).error.message, mod.ALREADY_DELIVERED_MESSAGE);
  assert.equal((await svc.confirmDelivery("ord-1", null)).error.message, "Seule une commande prête peut être livrée.");
});

test("composition : commandes reçues par la Société branchées sur Supabase", () => {
  assert.ok(supa.MOBILE_ENABLED_CONTRACTS.includes("companyOrders"));
  const f = fakeDb();
  const cfg = { url: "https://exemple.invalid", anonKey: "cle-essai", webUrl: "https://web.exemple.invalid" };
  assert.deepEqual(Object.keys(supa.createSupabaseServices(f.client, { config: cfg, contracts: ["companyOrders"] })), ["companyOrders"]);
});
